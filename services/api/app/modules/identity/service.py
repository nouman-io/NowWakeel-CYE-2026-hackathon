from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.modules.identity.schemas import Consent, ConsentInput, Me, Permissions, ProfileInput, TERMS_VERSION


def bootstrap_profile(session: Session, subject: UUID) -> None:
    session.execute(text("""
        INSERT INTO wakeelnow.user_profiles (id)
        VALUES (:subject) ON CONFLICT (id) DO NOTHING
    """), {"subject": subject})


def read_identity(session: Session, subject: UUID) -> Me:
    row = session.execute(text("""
        SELECT p.id, p.display_name, c.city, c.language,
            c.mobile_number,c.district,c.province,c.street_address,c.postal_code,c.cnic_last4,
            v.state AS client_verification,
            p.status = 'SUSPENDED' OR EXISTS (
                SELECT 1 FROM wakeelnow.account_restrictions AS r
                WHERE r.user_id = p.id AND r.scope = 'ACCOUNT'
                    AND r.revoked_at IS NULL AND r.starts_at <= now()
                    AND (r.ends_at IS NULL OR r.ends_at > now())
            ) AS restricted,
            EXISTS (
                SELECT 1 FROM wakeelnow.account_restrictions AS r
                WHERE r.user_id = p.id AND r.scope = 'BOOKINGS'
                    AND r.revoked_at IS NULL AND r.starts_at <= now()
                    AND (r.ends_at IS NULL OR r.ends_at > now())
            ) AS bookings_restricted,
            EXISTS (
                SELECT 1 FROM wakeelnow.user_consents AS t
                WHERE t.user_id = p.id AND t.purpose = 'TERMS'
                    AND t.policy_version = :terms_version AND t.granted
            ) AS accepted_terms,
            EXISTS (
                SELECT 1 FROM wakeelnow.verification_applications AS a WHERE a.lawyer_id = p.id
            ) AS lawyer_application,
            (:allow_demo AND EXISTS (
                SELECT 1 FROM wakeelnow.demo_lawyers d WHERE d.user_id=p.id AND d.revoked_at IS NULL
            )) AS demo_lawyer,
            ARRAY(
                SELECT DISTINCT g.role FROM wakeelnow.user_roles AS g
                WHERE g.user_id = p.id AND g.effective_at <= now() AND g.revoked_at IS NULL
                    AND g.scope = CASE WHEN g.role = 'client' THEN 'self' ELSE 'global' END
                ORDER BY g.role
            ) AS roles
        FROM wakeelnow.user_profiles AS p
        LEFT JOIN wakeelnow.client_profiles AS c ON c.user_id = p.id
        LEFT JOIN wakeelnow.client_verifications AS v ON v.user_id = p.id
        WHERE p.id = :subject
    """), {"subject": subject, "terms_version": TERMS_VERSION,
            "allow_demo": session.info.get("allow_demo_lawyers", False)}).one()
    if row.restricted:
        raise HTTPException(403, "ACCOUNT_RESTRICTED")
    complete = bool(row.display_name and row.city and row.language and row.accepted_terms and "client" in row.roles and row.client_verification == "APPROVED")
    roles = [role for role in row.roles if role != "client" or complete]
    capabilities = ["profile:own", "consent:own"]
    if row.demo_lawyer:
        capabilities.append("lawyer:demo")
        if "lawyer" not in roles:
            roles.append("lawyer")
    if row.lawyer_application:
        capabilities.append("lawyer:onboarding")
    if complete:
        capabilities.append("client:dashboard")
        if not row.bookings_restricted:
            capabilities.append("client:intake")
    return Me(
        id=row.id, displayName=row.display_name, city=row.city, language=row.language,
        mobileNumber=row.mobile_number, district=row.district, province=row.province,
        streetAddress=row.street_address, postalCode=row.postal_code, cnicLast4=row.cnic_last4,
        verified=True, profileComplete=complete,
        permissions=Permissions(roles=roles, capabilities=capabilities, bookingsRestricted=row.bookings_restricted),
    )


def update_profile(session: Session, subject: UUID, data: ProfileInput) -> Me:
    if (data.displayName is not None or data.cnicLast4 is not None) and session.scalar(text("""
        SELECT EXISTS(SELECT 1 FROM wakeelnow.client_verifications
            WHERE user_id=:subject AND state IN ('SUBMITTED','APPROVED') AND (legal_name<>:name OR CAST(:cnic AS text) IS NOT NULL))
    """), {"subject": subject, "name": data.displayName, "cnic": data.cnicLast4}):
        raise HTTPException(409, "VERIFIED_LEGAL_NAME_LOCKED")
    values = {"subject": subject, "name": data.displayName, "preferences": data.contactPreferences}
    session.execute(text("""
        UPDATE wakeelnow.user_profiles
        SET display_name = COALESCE(:name, display_name),
            contact_preferences = COALESCE(CAST(:preferences AS text[]), contact_preferences),
            updated_at = now()
        WHERE id = :subject
    """), values)
    current = read_identity(session, subject)
    city = data.city or current.city
    language = data.language or current.language
    if not city or not language or not current.displayName:
        raise HTTPException(422, "PROFILE_FIELDS_REQUIRED")

    session.execute(text("""
        INSERT INTO wakeelnow.client_profiles (user_id, city, language, mobile_number, district, province, street_address, postal_code, cnic_last4)
        VALUES (:subject, :city, :language, NULLIF(:mobileNumber, ''), NULLIF(:district, ''), NULLIF(:province, ''), NULLIF(:streetAddress, ''), NULLIF(:postalCode, ''), NULLIF(:cnicLast4, ''))
        ON CONFLICT (user_id) DO UPDATE
        SET city = EXCLUDED.city, language = EXCLUDED.language, updated_at = now(),
            mobile_number = CASE WHEN :mobileNumber IS NULL THEN client_profiles.mobile_number ELSE EXCLUDED.mobile_number END,
            district = CASE WHEN :district IS NULL THEN client_profiles.district ELSE EXCLUDED.district END,
            province = CASE WHEN :province IS NULL THEN client_profiles.province ELSE EXCLUDED.province END,
            street_address = CASE WHEN :streetAddress IS NULL THEN client_profiles.street_address ELSE EXCLUDED.street_address END,
            postal_code = CASE WHEN :postalCode IS NULL THEN client_profiles.postal_code ELSE EXCLUDED.postal_code END,
            cnic_last4 = CASE WHEN :cnicLast4 IS NULL THEN client_profiles.cnic_last4 ELSE EXCLUDED.cnic_last4 END
    """), {"subject": subject, "city": city, "language": language,
            **data.model_dump(include={"mobileNumber", "district", "province", "streetAddress", "postalCode", "cnicLast4"})})
    return finish_profile(session, subject)


def save_consent(session: Session, subject: UUID, data: ConsentInput) -> Consent:
    row = session.execute(text("""
        INSERT INTO wakeelnow.user_consents (user_id, purpose, policy_version, granted)
        VALUES (:subject, :purpose, :version, true)
        ON CONFLICT (user_id, purpose, policy_version) DO UPDATE
        SET granted = true
        RETURNING id, version, updated_at
    """), {"subject": subject, "purpose": data.purpose, "version": data.policyVersion}).one()
    finish_profile(session, subject)
    return Consent(**data.model_dump(), id=row.id, version=row.version, updatedAt=row.updated_at)


def finish_profile(session: Session, subject: UUID) -> Me:
    # Client access is granted only after manual verification.
    session.execute(text("""
        INSERT INTO wakeelnow.user_roles (user_id, role, scope)
        SELECT p.id, 'client', 'self'
        FROM wakeelnow.user_profiles AS p
        JOIN wakeelnow.client_profiles AS c ON c.user_id = p.id
        JOIN wakeelnow.user_consents AS t ON t.user_id = p.id
        JOIN wakeelnow.client_verifications AS v ON v.user_id = p.id AND v.state = 'APPROVED'
        WHERE p.id = :subject AND p.display_name IS NOT NULL
            AND t.purpose = 'TERMS' AND t.policy_version = :terms_version AND t.granted
            AND NOT EXISTS (
                SELECT 1 FROM wakeelnow.user_roles
                WHERE user_id = p.id AND role = 'client' AND scope = 'self'
            )
        ON CONFLICT DO NOTHING
    """), {"subject": subject, "terms_version": TERMS_VERSION})
    return read_identity(session, subject)
