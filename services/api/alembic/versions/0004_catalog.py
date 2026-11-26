"""Seed the V6 catalog and add scoped offerings, quotes and planned schedules."""

from alembic import op

revision = "0004_catalog"
down_revision = "0003_verification"
branch_labels = None
depends_on = None

# Frozen migration data. Future changes require a new revision.
AREAS = (
    ("anti-narcotics", "Anti-Narcotics", "منشیات", "manshiyat"),
    ("anti-terrorism", "Anti-Terrorism", "انسداد دہشت گردی", "dehshat gardi"),
    ("arbitration-and-mediation", "Arbitration & Mediation", "ثالثی اور مصالحت", "salsi musalihat"),
    ("banking-and-finance", "Banking & Finance", "بینکاری اور مالیات", "bankari maliyat"),
    ("banking-recovery-and-finance-cases", "Banking Recovery & Finance Cases", "بینک قرض وصولی", "bank qarz wasooli"),
    ("child-custody-and-guardianship", "Child Custody & Guardianship", "بچوں کی حضانت", "bachon ki hizanat"),
    ("civil-litigation", "Civil Litigation", "دیوانی مقدمات", "deewani muqadmaat"),
    ("competition-law", "Competition Law", "مسابقتی قانون", "musabqat"),
    ("constitutional-law", "Constitutional Law", "آئینی قانون", "aaini qanoon"),
    ("consumer-protection", "Consumer Protection", "صارفین کا تحفظ", "sarifeen tahaffuz"),
    ("cooperative-societies", "Cooperative Societies", "تعاونی انجمنیں", "taawuni anjuman"),
    ("corporate-law", "Corporate Law", "کارپوریٹ قانون", "company qanoon"),
    ("criminal-law", "Criminal Law", "فوجداری قانون", "faujdari qanoon"),
    ("customs-and-trade-law", "Customs & Trade Law", "کسٹمز اور تجارت", "customs tijarat"),
    ("cyber-law", "Cyber Law", "سائبر قانون", "cyber qanoon"),
    ("domestic-violence", "Domestic Violence", "گھریلو تشدد", "gharelu tashaddud"),
    ("election-law", "Election Law", "انتخابی قانون", "intikhabi qanoon"),
    ("employment-and-labour", "Employment & Labour", "ملازمت اور محنت", "mulazmat mazdoori"),
    ("environmental-law", "Environmental Law", "ماحولیاتی قانون", "maholiyati qanoon"),
    ("human-rights", "Human Rights", "انسانی حقوق", "insani huqooq"),
    ("immigration-law", "Immigration Law", "امیگریشن قانون", "immigration qanoon"),
    ("inheritance-and-succession", "Inheritance & Succession", "وراثت", "warasat"),
    ("insurance-claims", "Insurance Claims", "بیمہ دعوے", "beema daway"),
    ("intellectual-property", "Intellectual Property", "دانشورانہ ملکیت", "zehni milkiyat"),
    ("juvenile-justice", "Juvenile Justice", "نابالغوں کا انصاف", "nabalg insaf"),
    ("local-government-and-municipal-law", "Local Government & Municipal Law", "بلدیاتی قانون", "baldiyati qanoon"),
    ("media-and-defamation", "Media & Defamation", "ہتک عزت", "hatak izzat"),
    ("medical-negligence", "Medical Negligence", "طبی غفلت", "tibbi ghaflat"),
    ("motor-vehicle-accident-claims", "Motor Vehicle Accident Claims", "گاڑی کے حادثات", "gaari hadsat"),
    ("nab-and-anti-corruption", "NAB & Anti-Corruption", "احتساب اور بدعنوانی", "ehtisab badunwani"),
    ("negotiable-instruments-cheque-cases", "Negotiable Instruments (Cheque Cases)", "چیک کے مقدمات", "cheque muqadmaat"),
    ("property-and-real-estate", "Property & Real Estate", "جائیداد اور زمین", "jaidad zameen"),
    ("public-interest-litigation", "Public Interest Litigation", "مفاد عامہ کی مقدمہ بازی", "mufad e amma"),
    ("rent-and-tenancy-disputes", "Rent & Tenancy Disputes", "کرایہ داری", "kiraya dari"),
    ("service-matters", "Service Matters", "سروس معاملات", "service muamlaat"),
    ("tax-law", "Tax Law", "ٹیکس قانون", "tax qanoon"),
    ("wakf-and-trust-law", "Wakf & Trust Law", "وقف اور ٹرسٹ", "waqf trust"),
    ("family-law", "Family Law", "خاندانی قانون", "khandani qanoon"),
)


def upgrade():
    op.execute("""
        CREATE TABLE wakeelnow.practice_areas (
            id integer PRIMARY KEY CHECK (id BETWEEN 1 AND 38),
            slug text NOT NULL UNIQUE, name text NOT NULL UNIQUE,
            aliases text[] NOT NULL
        )
    """)
    def literal(value):
        return "'" + value.replace("'", "''") + "'"

    for index, (slug, name, urdu, roman) in enumerate(AREAS, 1):
        aliases = ",".join(literal(alias) for alias in (slug.replace("-", " "), urdu, roman))
        op.execute(
            "INSERT INTO wakeelnow.practice_areas (id,slug,name,aliases) "
            f"VALUES ({index},{literal(slug)},{literal(name)},ARRAY[{aliases}])"
        )
    op.execute("""
        CREATE TABLE wakeelnow.service_offerings (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            lawyer_id uuid NOT NULL REFERENCES wakeelnow.lawyer_profiles(user_id),
            area_id integer NOT NULL REFERENCES wakeelnow.practice_areas(id),
            name text NOT NULL, coverage text[] NOT NULL CHECK (cardinality(coverage) BETWEEN 1 AND 10),
            modes text[] NOT NULL CHECK (cardinality(modes) BETWEEN 1 AND 3
                AND modes <@ ARRAY['PHONE','VIDEO','ON_SITE']),
            duration_minutes integer NOT NULL CHECK (duration_minutes BETWEEN 15 AND 240),
            published boolean NOT NULL, version integer NOT NULL DEFAULT 1,
            created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("CREATE INDEX service_offering_owner ON wakeelnow.service_offerings (lawyer_id,id)")
    op.execute("CREATE INDEX service_offering_area ON wakeelnow.service_offerings (area_id) WHERE published")
    op.execute("""
        CREATE TABLE wakeelnow.service_fee_versions (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            offering_id uuid NOT NULL REFERENCES wakeelnow.service_offerings(id),
            revision integer NOT NULL, scope text NOT NULL, amount_minor bigint NOT NULL
                CHECK (amount_minor BETWEEN 0 AND 100000000),
            currency text NOT NULL DEFAULT 'PKR' CHECK (currency='PKR'),
            effective_at timestamptz NOT NULL DEFAULT now(),
            UNIQUE (offering_id,revision)
        )
    """)
    op.execute("""
        CREATE TABLE wakeelnow.planned_availability (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            lawyer_id uuid NOT NULL REFERENCES wakeelnow.lawyer_profiles(user_id),
            mode text NOT NULL CHECK (mode IN ('PHONE','VIDEO','ON_SITE')),
            starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL,
            active boolean NOT NULL DEFAULT true, version integer NOT NULL DEFAULT 1,
            created_at timestamptz NOT NULL DEFAULT now(),
            CHECK (ends_at > starts_at AND ends_at <= starts_at + interval '24 hours')
        )
    """)
    op.execute("CREATE INDEX planned_availability_owner ON wakeelnow.planned_availability (lawyer_id,starts_at) WHERE active")
    op.execute("""
        CREATE TABLE wakeelnow.legal_intakes (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id uuid NOT NULL REFERENCES wakeelnow.client_profiles(user_id),
            area_id integer NOT NULL REFERENCES wakeelnow.practice_areas(id),
            summary text NOT NULL DEFAULT '', confirmed boolean NOT NULL DEFAULT false,
            version integer NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("CREATE INDEX legal_intake_owner ON wakeelnow.legal_intakes (client_id,created_at)")
    for table in ("practice_areas", "service_offerings", "service_fee_versions", "planned_availability", "legal_intakes"):
        op.execute(f"ALTER TABLE wakeelnow.{table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON TABLE wakeelnow.{table} FROM PUBLIC, anon, authenticated")


def downgrade():
    raise RuntimeError("Use a reviewed forward migration to retain catalog and pricing history.")
