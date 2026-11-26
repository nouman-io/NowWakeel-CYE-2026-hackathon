from fastapi import HTTPException
from sqlalchemy import text

from app.modules.identity.router import lock_identity_for_update
from app.modules.identity.service import read_identity

ELIGIBILITY = """
    FROM wakeelnow.lawyer_profiles p
    LEFT JOIN wakeelnow.demo_lawyers demo ON demo.user_id=p.user_id
    JOIN wakeelnow.user_profiles u ON u.id=p.user_id AND u.status='ACTIVE'
    WHERE (
        (demo.user_id IS NOT NULL AND demo.revoked_at IS NULL AND {allow_demo})
        OR (demo.user_id IS NULL AND p.services_active AND EXISTS (
            SELECT 1 FROM wakeelnow.verification_applications a
            JOIN wakeelnow.professional_credentials c ON c.application_id=a.id AND c.eligibility='ACTIVE'
            WHERE a.lawyer_id=p.user_id AND a.state='APPROVED'
        ) AND EXISTS (
            SELECT 1 FROM wakeelnow.user_roles g WHERE g.user_id=p.user_id AND g.role='lawyer'
              AND g.scope='global' AND g.effective_at<=now() AND g.revoked_at IS NULL
        ))
    ) AND NOT EXISTS (
        SELECT 1 FROM wakeelnow.account_restrictions r WHERE r.user_id=p.user_id
          AND r.scope IN ('ACCOUNT','BOOKINGS') AND r.starts_at<=now()
          AND (r.ends_at IS NULL OR r.ends_at>now()) AND r.revoked_at IS NULL
    )
"""

DISPLAY_NAME = "CASE WHEN demo.user_id IS NOT NULL THEN 'DEMO / TEST ACCOUNT' ELSE p.full_name END"


def eligibility_sql(db):
    return ELIGIBILITY.format(allow_demo="TRUE" if db.info.get("allow_demo_lawyers") else "FALSE")


OFFERING_FIELDS = """
    SELECT o.id,o.name,a.slug AS "areaSlug",a.name AS "areaName",o.coverage,o.modes,
        o.duration_minutes AS "durationMinutes",o.published,o.version,f.id AS "feeVersionId",
        f.scope,f.amount_minor AS "amountMinor",f.currency
    FROM wakeelnow.service_offerings o
    JOIN wakeelnow.practice_areas a ON a.id=o.area_id
    JOIN LATERAL (
        SELECT id,scope,amount_minor,currency,revision FROM wakeelnow.service_fee_versions
        WHERE offering_id=o.id ORDER BY revision DESC LIMIT 1
    ) f ON true
"""


def approved_owner(db, user, lock=False):
    if lock:
        lock_identity_for_update(db, user)
    identity = read_identity(db, user.id)
    if "lawyer" not in identity.permissions.roles or identity.permissions.bookingsRestricted:
        raise HTTPException(403, "LAWYER_NOT_ELIGIBLE")
    owner = db.execute(text("SELECT p.user_id,p.practice_areas,demo.user_id IS NOT NULL AS demo "
                           + eligibility_sql(db) + " AND p.user_id=:owner"),
                       {"owner": user.id}).mappings().one_or_none()
    if not owner:
        raise HTTPException(403, "LAWYER_NOT_ELIGIBLE")
    return owner


def area_for(db, slug):
    area = db.execute(text("SELECT id,slug,name FROM wakeelnow.practice_areas WHERE slug=:slug"),
                      {"slug": slug}).mappings().one_or_none()
    if not area:
        raise HTTPException(422, "PRACTICE_AREA_INVALID")
    return area


def owned_offering(db, owner, offering):
    row = db.execute(text(OFFERING_FIELDS + " WHERE o.lawyer_id=:owner AND o.id=:id"),
                     {"owner": owner, "id": offering}).mappings().one_or_none()
    if not row:
        raise HTTPException(404, "OFFERING_NOT_FOUND")
    return dict(row)


def save_offering(db, owner, data, offering=None):
    area = area_for(db, data.areaSlug)
    if area.name.casefold() not in {name.casefold() for name in owner.practice_areas}:
        raise HTTPException(422, "AREA_OUTSIDE_APPROVED_SCOPE")
    name = data.name
    if getattr(owner, "demo", False) and not name.startswith("DEMO / TEST ACCOUNT"):
        name = ("DEMO / TEST ACCOUNT · " + name)[:120]
    values = {
        "lawyer": owner.user_id, "area": area.id, "name": name, "coverage": data.coverage,
        "modes": data.modes, "duration": data.durationMinutes, "published": data.published,
        "scope": data.scope, "amount": data.amountMinor,
    }
    if offering is None:
        offering = db.scalar(text("""
            INSERT INTO wakeelnow.service_offerings (lawyer_id,area_id,name,coverage,modes,duration_minutes,published)
            VALUES (:lawyer,:area,:name,:coverage,:modes,:duration,:published) RETURNING id
        """), values)
        revision = 1
    else:
        previous = owned_offering(db, owner.user_id, offering)
        if previous["version"] != data.version:
            raise HTTPException(409, "OFFERING_VERSION_CONFLICT")
        db.execute(text("""
            UPDATE wakeelnow.service_offerings SET area_id=:area,name=:name,coverage=:coverage,modes=:modes,
                duration_minutes=:duration,published=:published,version=version+1,updated_at=now()
            WHERE id=:id AND lawyer_id=:lawyer
        """), {**values, "id": offering})
        revision = None
        if data.amountMinor != previous["amountMinor"] or data.scope != previous["scope"]:
            revision = db.scalar(text("""
                SELECT max(revision)+1 FROM wakeelnow.service_fee_versions WHERE offering_id=:id
            """), {"id": offering})
    if revision is not None:
        db.execute(text("""
            INSERT INTO wakeelnow.service_fee_versions (offering_id,revision,scope,amount_minor)
            VALUES (:id,:revision,:scope,:amount)
        """), {**values, "id": offering, "revision": revision})
    return owned_offering(db, owner.user_id, offering)


def public_lawyers(db, *, q="", area="", city="", jurisdiction="", mode="", max_fee=None,
                   available=False, lawyer=None, limit=20, offset=0):
    rows = db.execute(text(f"""
        WITH eligible AS (
            SELECT p.user_id,{DISPLAY_NAME} AS full_name,p.city,p.jurisdiction,p.experience_years,p.practice_areas
    """ + eligibility_sql(db) + """
            AND p.user_id=COALESCE(CAST(:lawyer AS uuid),p.user_id)
        ), offers AS (
    """ + OFFERING_FIELDS + """
            JOIN eligible p ON p.user_id=o.lawyer_id
            WHERE o.published
              AND EXISTS (SELECT 1 FROM unnest(p.practice_areas) x WHERE lower(x)=lower(a.name))
              AND (:area='' OR a.slug=:area)
              AND (:city='' OR EXISTS (SELECT 1 FROM unnest(o.coverage) x WHERE lower(x)=lower(:city)))
              AND (:jurisdiction='' OR lower(p.jurisdiction)=lower(:jurisdiction))
              AND (:mode='' OR :mode=ANY(o.modes))
              AND (CAST(:max_fee AS bigint) IS NULL OR f.amount_minor<=:max_fee)
              AND (:q='' OR strpos(lower(p.full_name),lower(:q))>0
                OR strpos(lower(a.name),lower(:q))>0 OR strpos(lower(o.name),lower(:q))>0
                OR EXISTS (SELECT 1 FROM unnest(a.aliases) x WHERE strpos(lower(x),lower(:q))>0))
              AND (NOT :available OR EXISTS (
                SELECT 1 FROM wakeelnow.planned_availability v
                CROSS JOIN LATERAL generate_series(v.starts_at,
                    v.ends_at-make_interval(mins=>o.duration_minutes),
                    make_interval(mins=>o.duration_minutes)) AS s(slot)
                WHERE v.lawyer_id=o.lawyer_id AND v.active AND s.slot>clock_timestamp()
                  AND v.mode=ANY(o.modes) AND (:mode='' OR v.mode=:mode)
                  AND NOT EXISTS (
                    SELECT 1 FROM wakeelnow.planned_reservations h
                    JOIN wakeelnow.planned_requests r ON r.id=h.request_id
                    WHERE r.lawyer_id=v.lawyer_id AND h.starts_at<s.slot+make_interval(mins=>o.duration_minutes)
                      AND h.ends_at>s.slot
                      AND (h.state='BOOKED' OR (h.state='HELD' AND h.expires_at>clock_timestamp()))
                  )
              ))
        )
        SELECT p.user_id AS id,p.full_name AS "displayName",p.city,p.jurisdiction,
               p.experience_years AS "experienceYears",
               (SELECT count(*) FROM wakeelnow.engagement_reviews r JOIN wakeelnow.cases c ON c.id=r.case_id
                 WHERE c.lawyer_id=p.user_id AND NOT r.hidden) AS "reviewCount",
               (SELECT round(avg(r.rating),2)::float FROM wakeelnow.engagement_reviews r JOIN wakeelnow.cases c ON c.id=r.case_id
                 WHERE c.lawyer_id=p.user_id AND NOT r.hidden) AS "averageRating",
               jsonb_agg(to_jsonb(o) ORDER BY o."amountMinor",o.id) AS services
        FROM eligible p JOIN wakeelnow.service_offerings s ON s.lawyer_id=p.user_id
        JOIN offers o ON o.id=s.id
        GROUP BY p.user_id,p.full_name,p.city,p.jurisdiction,p.experience_years
        ORDER BY lower(p.full_name),p.user_id LIMIT :limit OFFSET :offset
    """), dict(q=q, area=area, city=city, jurisdiction=jurisdiction, mode=mode, max_fee=max_fee,
               available=available, lawyer=lawyer, limit=limit + 1, offset=offset)).mappings().all()
    return {"items": [dict(row) for row in rows[:limit]], "nextOffset": offset + limit if len(rows) > limit else None}
