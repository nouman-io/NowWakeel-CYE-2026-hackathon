from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from sqlalchemy import text

from app.modules.cases.router import owned
from app.modules.catalog.service import eligibility_sql
from app.modules.emergency import service as urgent
from app.modules.identity.router import CurrentUser, Db, require_admin, require_client, require_lawyer
from app.modules.identity.schemas import Me
from app.modules.non_emergency import booking_actions, booking_service as planned

router = APIRouter(prefix="/api/v1", tags=["demo finance"])
Client = Annotated[Me, Depends(require_client)]
Admin = Annotated[Me, Depends(require_admin)]
Lawyer = Annotated[Me, Depends(require_lawyer)]
Reason = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1,max_length=500)]
Kind = Literal["planned","urgent"]
DISCLOSURE = "DEMO — NO REAL MONEY"


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Attempt(Input):
    attemptId: UUID


class Outcome(Input):
    outcome: Literal["SUCCESS","FAILED","CANCELLED"]


class Refund(Attempt):
    reason: Reason
    amountMinor: int = Field(gt=0,strict=True)


class Decision(Input):
    approve: bool
    reason: Reason


class Review(Input):
    rating: int = Field(ge=1,le=5,strict=True)
    body: Annotated[str,StringConstraints(strip_whitespace=True,min_length=1,max_length=2000)]


class Explanation(Input):
    reason: Reason


class Restriction(Explanation):
    userId: UUID
    scope: Literal["ACCOUNT","BOOKINGS"]


def commission(amount, bps):
    return (amount*bps+5000)//10000


def demo_enabled(settings):
    return settings.app_environment=="development" and settings.demo_payments_enabled


def simulator(request:Request):
    settings=request.app.state.finance_settings
    if not demo_enabled(settings):
        raise HTTPException(404,"DEMO_SIMULATOR_DISABLED")
    return settings


def query(db,sql,**params):
    return [dict(row) for row in db.execute(text(sql),params).mappings()]


def audit(db,actor,subject,action,reason=None):
    db.execute(text("""
        INSERT INTO wakeelnow.demo_audit(actor_id,subject_id,action,detail)
        VALUES (:actor,:subject,:action,jsonb_build_object('reason',CAST(:reason AS text)))
    """),{"actor":actor,"subject":subject,"action":action,"reason":reason})


def engagement(db,kind,key,user,*,lock=False):
    row=(planned.booking(db,key,user.id,lock) if kind=="planned" else urgent.request_row(db,key,user.id,lock))
    if row.client_id!=user.id:
        raise HTTPException(404,"DEMO_ENGAGEMENT_NOT_FOUND")
    return row


def payable(db,kind,row,user):
    states={"ACTIVE","PAYMENT_REQUIRED"} if kind=="planned" else {"ACTIVE"}
    if row.state not in states or (kind=="planned" and row.state=="PAYMENT_REQUIRED"
            and (row.expires_at is None or row.expires_at<=planned.now(db))):
        raise HTTPException(409,"DEMO_ENGAGEMENT_NOT_PAYABLE")
    if (user.permissions.bookingsRestricted or not db.scalar(text(
        "SELECT EXISTS(SELECT 1 "+eligibility_sql(db)+" AND p.user_id=:lawyer)"
    ),{"lawyer":row.lawyer_id})):
        raise HTTPException(403,"DEMO_PAYMENT_RESTRICTED")


def payment(db,key,user,*,lock=False,admin=False):
    sql="SELECT * FROM wakeelnow.demo_payments WHERE id=:key"
    if not admin:
        sql+=" AND client_id=:actor"
    row=db.execute(text(sql+(" FOR UPDATE" if lock else "")),{"key":key,"actor":user.id}).mappings().one_or_none()
    if not row:
        raise HTTPException(404,"DEMO_PAYMENT_NOT_FOUND")
    return row


def payment_view(row):
    return {**dict(row),"receipt":f"DEMO-{row['id']}" if row["state"]=="SUCCESS" else None,"disclosure":DISCLOSURE}


@router.get("/demo-payments")
def history(user:Client,db:Db):
    return [payment_view(row) for row in query(db,"""
        SELECT * FROM wakeelnow.demo_payments WHERE client_id=:actor ORDER BY created_at DESC LIMIT 100
    """,actor=user.id)]


@router.get("/demo-payments/{key}")
def details(key:UUID,request:Request,user:Client,db:Db):
    row=payment(db,key,user)
    return {**payment_view(row),"enabled":demo_enabled(request.app.state.finance_settings),"refunds":query(db,"""
        SELECT * FROM wakeelnow.demo_refunds WHERE payment_id=:id ORDER BY created_at DESC
    """,id=key)}


@router.get("/demo-checkout/{kind}/{key}")
def checkout(kind:Kind,key:UUID,request:Request,user:Client,db:Db):
    row=engagement(db,kind,key,user)
    name=db.scalar(text("SELECT full_name FROM wakeelnow.lawyer_profiles WHERE user_id=:id"),{"id":row.lawyer_id})
    field="booking_id" if kind=="planned" else "urgent_id"
    previous=db.execute(text(f"""SELECT * FROM wakeelnow.demo_payments WHERE {field}=:id
        AND state IN ('PENDING','SUCCESS')"""),{"id":key}).mappings().one_or_none()
    settings=request.app.state.finance_settings
    return {"lawyer":name,"service":row.service_name,"scope":row.scope,"amountMinor":row.amount_minor,
            "commissionMinor":commission(row.amount_minor,settings.demo_commission_bps),
            "enabled":demo_enabled(settings),
            "state":row.state,"payment":payment_view(previous) if previous else None,
            "terms":"Cancelled engagements qualify for a full demo refund. Completed engagements may request a partial refund subject to admin review.",
            "disclosure":DISCLOSURE}


@router.post("/demo-checkout/{kind}/{key}",status_code=201)
def initiate(kind:Kind,key:UUID,data:Attempt,request:Request,user:Client,db:Db):
    settings=simulator(request)
    row=engagement(db,kind,key,user,lock=True)
    field="booking_id" if kind=="planned" else "urgent_id"
    prior=db.execute(text(f"""SELECT * FROM wakeelnow.demo_payments WHERE client_id=:actor
        AND (attempt_id=:attempt OR ({field}=:key AND state IN ('PENDING','SUCCESS')))
        ORDER BY (attempt_id=:attempt) DESC LIMIT 1"""),
        {"actor":user.id,"key":key,"attempt":data.attemptId}).mappings().one_or_none()
    if prior:
        if prior[field]!=key:
            raise HTTPException(409,"DEMO_ATTEMPT_CONFLICT")
        return payment_view(prior)
    payable(db,kind,row,user)
    result=db.execute(text(f"""
        INSERT INTO wakeelnow.demo_payments({field},client_id,lawyer_id,attempt_id,service_name,scope,
            amount_minor,commission_bps,commission_minor,state)
        VALUES (:key,:actor,:lawyer,:attempt,:name,:scope,:amount,:bps,:share,'PENDING')
        ON CONFLICT(client_id,attempt_id) DO NOTHING RETURNING *
    """),{"key":key,"actor":user.id,"lawyer":row.lawyer_id,"attempt":data.attemptId,"name":row.service_name,
          "scope":row.scope,"amount":row.amount_minor,"bps":settings.demo_commission_bps,
          "share":commission(row.amount_minor,settings.demo_commission_bps)}).mappings().one_or_none()
    if not result:
        raise HTTPException(409,"DEMO_ATTEMPT_CONFLICT")
    audit(db,user.id,result.id,"DEMO_PAYMENT_PENDING")
    db.commit()
    return payment_view(result)


@router.post("/demo-payments/{key}/simulate",dependencies=[Depends(simulator)])
def simulate(key:UUID,data:Outcome,request:Request,user:Client,db:Db):
    simulator(request)
    prior=payment(db,key,user)
    kind="planned" if prior.booking_id else "urgent"
    row=engagement(db,kind,prior.booking_id or prior.urgent_id,user,lock=True)
    current=payment(db,key,user,lock=True)
    if current.state==data.outcome:
        return payment_view(current)
    if current.state!="PENDING":
        raise HTTPException(409,"DEMO_PAYMENT_ALREADY_RESOLVED")
    if data.outcome=="SUCCESS":
        payable(db,kind,row,user)
        if kind=="planned" and row.state=="PAYMENT_REQUIRED":
            planned.validate_slot(db,row.lawyer_id,booking_actions.current_selection(row),
                                  booking_actions.snapshot_slot(db,row),row.id)
            reserved=db.execute(text("""
                UPDATE wakeelnow.planned_reservations SET state='BOOKED',expires_at=NULL
                WHERE request_id=:key AND kind='ORIGINAL' AND state='HELD' AND expires_at>clock_timestamp()
            """),{"key":row.id})
            if reserved.rowcount!=1:
                raise HTTPException(409,"BOOKING_HOLD_UNAVAILABLE")
            db.execute(text("UPDATE wakeelnow.planned_requests SET payment_status='VERIFIED' WHERE id=:key"),{"key":row.id})
            planned.transition(db,row,"ACTIVE",user.id)
        db.execute(text("""
            INSERT INTO wakeelnow.demo_ledger(payment_id,platform_minor,lawyer_minor)
            VALUES (:id,:share,:net)
        """),{"id":key,"share":current.commission_minor,"net":current.amount_minor-current.commission_minor})
    updated=db.execute(text("""UPDATE wakeelnow.demo_payments SET state=:state,resolved_at=clock_timestamp()
        WHERE id=:key RETURNING *"""),{"state":data.outcome,"key":key}).mappings().one()
    audit(db,user.id,key,"DEMO_PAYMENT_"+data.outcome)
    db.commit()
    return payment_view(updated)


def refund_totals(db,key):
    return db.execute(text("""
        SELECT COALESCE(sum(amount_minor),0) AS refunded FROM wakeelnow.demo_refunds
        WHERE payment_id=:key AND state='COMPLETED'
    """),{"key":key}).one().refunded


@router.post("/demo-payments/{key}/refunds",status_code=201)
def request_refund(key:UUID,data:Refund,request:Request,user:Client,db:Db):
    simulator(request)
    current=payment(db,key,user,lock=True)
    kind="planned" if current.booking_id else "urgent"
    source=engagement(db,kind,current.booking_id or current.urgent_id,user)
    previous=query(db,"SELECT * FROM wakeelnow.demo_refunds WHERE payment_id=:key AND attempt_id=:attempt",key=key,attempt=data.attemptId)
    if previous:
        if previous[0]["amount_minor"]!=data.amountMinor or previous[0]["reason"]!=data.reason:
            raise HTTPException(409,"DEMO_REFUND_CONFLICT")
        return previous[0]
    remaining=current.amount_minor-refund_totals(db,key)
    if (current.state!="SUCCESS" or source.state not in {"CANCELLED","COMPLETED"} or data.amountMinor>remaining
            or source.state=="CANCELLED" and data.amountMinor!=remaining
            or source.state=="COMPLETED" and data.amountMinor>=remaining):
        raise HTTPException(409,"DEMO_REFUND_INELIGIBLE")
    result=db.execute(text("""
        INSERT INTO wakeelnow.demo_refunds(payment_id,attempt_id,reason,amount_minor,state)
        VALUES (:key,:attempt,:reason,:amount,'REQUESTED') ON CONFLICT DO NOTHING RETURNING *
    """),{"key":key,"attempt":data.attemptId,"reason":data.reason,"amount":data.amountMinor}).mappings().one_or_none()
    if not result:
        raise HTTPException(409,"DEMO_REFUND_ALREADY_OPEN")
    audit(db,user.id,result.id,"DEMO_REFUND_REQUESTED",data.reason)
    db.commit()
    return dict(result)


@router.post("/admin/demo-refunds/{key}/decision")
def decide_refund(key:UUID,data:Decision,request:Request,user:Admin,db:Db):
    simulator(request)
    refund=query(db,"SELECT * FROM wakeelnow.demo_refunds WHERE id=:id",id=key)
    if not refund:
        raise HTTPException(404,"DEMO_REFUND_NOT_FOUND")
    current=payment(db,refund[0]["payment_id"],user,lock=True,admin=True)
    row=db.execute(text("SELECT * FROM wakeelnow.demo_refunds WHERE id=:id FOR UPDATE"),{"id":key}).mappings().one()
    state="COMPLETED" if data.approve else "REJECTED"
    if row.state==state:
        return dict(row)
    if row.state!="REQUESTED":
        raise HTTPException(409,"DEMO_REFUND_RESOLVED")
    if data.approve:
        refunded=refund_totals(db,current.id)
        if refunded+row.amount_minor>current.amount_minor:
            raise HTTPException(409,"DEMO_OVER_REFUND")
        share=commission(refunded+row.amount_minor,current.commission_bps)-commission(refunded,current.commission_bps)
        db.execute(text("""
            INSERT INTO wakeelnow.demo_ledger(payment_id,refund_id,platform_minor,lawyer_minor)
            VALUES (:id,:refund,:share,:net)
        """),{"id":current.id,"refund":key,"share":-share,"net":share-row.amount_minor})
    updated=db.execute(text("""
        UPDATE wakeelnow.demo_refunds SET state=:state,decided_by=:actor,decision_reason=:reason,
            resolved_at=clock_timestamp() WHERE id=:key RETURNING *
    """),{"key":key,"state":state,"actor":user.id,"reason":data.reason}).mappings().one()
    audit(db,user.id,key,"DEMO_REFUND_"+state,data.reason)
    db.commit()
    return dict(updated)


@router.get("/lawyer/demo-earnings")
def earnings(user:Lawyer,db:Db):
    return query(db,"""
        SELECT l.*,p.service_name,CASE WHEN COALESCE(b.state,u.state)='COMPLETED' THEN 'ELIGIBLE'
            WHEN COALESCE(b.state,u.state)='CANCELLED' THEN 'CANCELLED' ELSE 'PENDING' END AS eligibility
        FROM wakeelnow.demo_ledger l JOIN wakeelnow.demo_payments p ON p.id=l.payment_id
        LEFT JOIN wakeelnow.planned_requests b ON b.id=p.booking_id
        LEFT JOIN wakeelnow.urgent_requests u ON u.id=p.urgent_id WHERE p.lawyer_id=:actor
        ORDER BY l.id DESC
    """,actor=user.id)


@router.get("/cases/{key}/review")
def case_review(key:UUID,user:Client,db:Db):
    row=owned(db,key,user)
    if row.client_id!=user.id:
        raise HTTPException(404,"CASE_NOT_FOUND")
    items=query(db,"SELECT * FROM wakeelnow.engagement_reviews WHERE case_id=:id",id=key)
    return {"eligible":row.status=="COMPLETED" and (row.booking_state in {None,"COMPLETED"})
            and (row.urgent_id is None or db.scalar(text(
                "SELECT state='COMPLETED' FROM wakeelnow.urgent_requests WHERE id=:id"),{"id":row.urgent_id})),
            "review":items[0] if items else None}


@router.post("/cases/{key}/review",status_code=201)
def submit_review(key:UUID,data:Review,user:Client,db:Db):
    owned(db,key,user,lock=True)
    if not case_review(key,user,db)["eligible"]:
        raise HTTPException(409,"REVIEW_INELIGIBLE")
    review=db.scalar(text("""
        INSERT INTO wakeelnow.engagement_reviews(case_id,rating,body)
        VALUES (:id,:rating,:body) ON CONFLICT(case_id) DO NOTHING RETURNING id
    """),{"id":key,**data.model_dump()})
    if not review:
        raise HTTPException(409,"REVIEW_ALREADY_EXISTS")
    audit(db,user.id,review,"REVIEW_SUBMITTED")
    db.commit()
    return {"id":review}


@router.get("/lawyer-reviews/{key}")
def reviews(key:UUID,db:Db):
    demo = db.execute(text("SELECT revoked_at FROM wakeelnow.demo_lawyers WHERE user_id=:id"),
                      {"id":key}).one_or_none()
    if demo is not None and (demo.revoked_at is not None or not db.info.get("allow_demo_lawyers")):
        return {"items":[],"count":0,"average":None}
    items=query(db,"""
        SELECT r.id,r.rating,r.body,r.created_at FROM wakeelnow.engagement_reviews r
        JOIN wakeelnow.cases c ON c.id=r.case_id WHERE c.lawyer_id=:id AND NOT r.hidden
        ORDER BY r.created_at DESC LIMIT 30
    """,id=key)
    aggregate=db.execute(text("""
        SELECT count(*) AS count,round(avg(r.rating),2) AS average FROM wakeelnow.engagement_reviews r
        JOIN wakeelnow.cases c ON c.id=r.case_id WHERE c.lawyer_id=:id AND NOT r.hidden
    """),{"id":key}).mappings().one()
    return {"items":items,**dict(aggregate)}


@router.post("/lawyer-reviews/{key}/report",status_code=204)
def report_review(key:UUID,data:Explanation,user:CurrentUser,db:Db):
    changed=db.execute(text("""
        INSERT INTO wakeelnow.review_reports(review_id,reporter_id,reason)
        SELECT r.id,:actor,:reason FROM wakeelnow.engagement_reviews r
        JOIN wakeelnow.cases c ON c.id=r.case_id
        LEFT JOIN wakeelnow.demo_lawyers d ON d.user_id=c.lawyer_id
        WHERE r.id=:id AND NOT r.hidden
          AND (d.user_id IS NULL OR (:allow_demo AND d.revoked_at IS NULL))
        ON CONFLICT DO NOTHING
    """),{"id":key,"actor":user.id,"reason":data.reason,
          "allow_demo":db.info.get("allow_demo_lawyers",False)})
    if changed.rowcount:
        audit(db,user.id,key,"REVIEW_REPORTED",data.reason)
        db.commit()


@router.get("/cases/{key}/disputes")
def disputes(key:UUID,user:CurrentUser,db:Db):
    owned(db,key,user)
    return query(db,"SELECT * FROM wakeelnow.case_disputes WHERE case_id=:id ORDER BY created_at DESC",id=key)


@router.post("/cases/{key}/disputes",status_code=201)
def raise_dispute(key:UUID,data:Explanation,user:CurrentUser,db:Db):
    owned(db,key,user,lock=True)
    dispute=db.scalar(text("""
        INSERT INTO wakeelnow.case_disputes(case_id,raised_by,reason) VALUES(:id,:actor,:reason)
        ON CONFLICT DO NOTHING RETURNING id
    """),{"id":key,"actor":user.id,"reason":data.reason})
    if not dispute:
        raise HTTPException(409,"CASE_DISPUTE_ALREADY_OPEN")
    audit(db,user.id,dispute,"CASE_DISPUTE_OPENED",data.reason)
    db.commit()
    return {"id":dispute}


@router.get("/admin/demo-finance")
def admin_overview(user:Admin,db:Db,view:Literal["payments","reviews","disputes","accounts","audit"]|None=None):
    result = {}
    if view in (None, "payments"):
        result.update({
        "payments":query(db,"SELECT * FROM wakeelnow.demo_payments ORDER BY created_at DESC LIMIT 100"),
        "refunds":query(db,"SELECT * FROM wakeelnow.demo_refunds ORDER BY created_at DESC LIMIT 100"),
        "ledger":query(db,"SELECT * FROM wakeelnow.demo_ledger ORDER BY id DESC LIMIT 100"),
        "totals":query(db,"SELECT COALESCE(sum(platform_minor),0) AS platform_minor, COALESCE(sum(lawyer_minor),0) AS lawyer_minor FROM wakeelnow.demo_ledger")[0],
        "lawyers":query(db,"""SELECT p.lawyer_id,COALESCE(lp.full_name,'Lawyer') AS name,
          sum(l.lawyer_minor) AS lawyer_minor FROM wakeelnow.demo_ledger l
          JOIN wakeelnow.demo_payments p ON p.id=l.payment_id LEFT JOIN wakeelnow.lawyer_profiles lp ON lp.user_id=p.lawyer_id
          GROUP BY p.lawyer_id,lp.full_name ORDER BY 3 DESC"""),
        })
    if view in (None, "reviews"):
        result["reviews"] = query(db,"""SELECT r.*,(SELECT count(*) FROM wakeelnow.review_reports p WHERE p.review_id=r.id) AS reports,
          (SELECT jsonb_agg(p.reason ORDER BY p.created_at) FROM wakeelnow.review_reports p WHERE p.review_id=r.id) AS report_reasons
          FROM wakeelnow.engagement_reviews r ORDER BY r.created_at DESC LIMIT 100""")
    if view in (None, "disputes"):
        result["disputes"] = query(db,"SELECT * FROM wakeelnow.case_disputes ORDER BY created_at DESC LIMIT 100")
    if view in (None, "accounts"):
        result.update({
        "restrictions":query(db,"SELECT * FROM wakeelnow.account_restrictions WHERE revoked_at IS NULL ORDER BY created_at DESC LIMIT 100"),
        "accounts":query(db,"""SELECT u.id,u.display_name,u.status,
          ARRAY(SELECT DISTINCT r.role FROM wakeelnow.user_roles r WHERE r.user_id=u.id AND r.revoked_at IS NULL
            AND r.effective_at<=now()) AS roles
          FROM wakeelnow.user_profiles u ORDER BY u.updated_at DESC LIMIT 100"""),
        })
    if view in (None, "audit"):
        result["audit"] = query(db,"SELECT * FROM wakeelnow.demo_audit ORDER BY id DESC LIMIT 100")
    return result


@router.post("/admin/demo-reviews/{key}/moderate",status_code=204)
def moderate(key:UUID,data:Decision,user:Admin,db:Db):
    changed=db.execute(text("UPDATE wakeelnow.engagement_reviews SET hidden=:hidden WHERE id=:id"),
                       {"id":key,"hidden":not data.approve})
    if not changed.rowcount:
        raise HTTPException(404,"REVIEW_NOT_FOUND")
    audit(db,user.id,key,"REVIEW_RESTORED" if data.approve else "REVIEW_HIDDEN",data.reason)
    db.commit()


@router.post("/admin/demo-disputes/{key}/resolve",status_code=204)
def resolve_dispute(key:UUID,data:Explanation,user:Admin,db:Db):
    changed=db.execute(text("""UPDATE wakeelnow.case_disputes SET resolution=:reason,resolved_at=clock_timestamp()
        WHERE id=:id AND resolved_at IS NULL"""),{"id":key,"reason":data.reason})
    if not changed.rowcount:
        raise HTTPException(409,"CASE_DISPUTE_UNAVAILABLE")
    audit(db,user.id,key,"CASE_DISPUTE_RESOLVED",data.reason)
    db.commit()


@router.post("/admin/demo-restrictions",status_code=201)
def restrict(data:Restriction,user:Admin,db:Db):
    target=db.scalar(text("SELECT id FROM wakeelnow.user_profiles WHERE id=:id FOR UPDATE"),{"id":data.userId})
    if not target:
        raise HTTPException(404,"USER_NOT_FOUND")
    if target==user.id:
        raise HTTPException(409,"CANNOT_RESTRICT_SELF")
    if db.scalar(text("""
        SELECT EXISTS(SELECT 1 FROM wakeelnow.account_restrictions
        WHERE user_id=:id AND scope=:scope AND revoked_at IS NULL AND starts_at<=now() AND (ends_at IS NULL OR ends_at>now()))
    """),{"id":target,"scope":data.scope}):
        raise HTTPException(409,"RESTRICTION_ALREADY_ACTIVE")
    key=db.scalar(text("""
        INSERT INTO wakeelnow.account_restrictions(user_id,actor_id,scope,reason)
        VALUES(:id,:actor,:scope,:reason) RETURNING id
    """),{"id":target,"actor":user.id,"scope":data.scope,"reason":data.reason})
    audit(db,user.id,key,"ACCOUNT_RESTRICTION_ADDED",data.reason)
    db.commit()
    return {"id":key}


@router.post("/admin/demo-restrictions/{key}/revoke",status_code=204)
def revoke_restriction(key:UUID,data:Explanation,user:Admin,db:Db):
    updated=db.execute(text("""UPDATE wakeelnow.account_restrictions SET revoked_at=clock_timestamp()
        WHERE id=:id AND revoked_at IS NULL"""),{"id":key})
    if not updated.rowcount:
        raise HTTPException(404,"RESTRICTION_NOT_FOUND")
    audit(db,user.id,key,"ACCOUNT_RESTRICTION_REVOKED",data.reason)
    db.commit()
