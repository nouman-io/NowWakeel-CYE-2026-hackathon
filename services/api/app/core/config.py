from pathlib import Path
from urllib.parse import urlsplit

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.exc import ArgumentError

from app.core.database import postgres_url

ROOT = Path(__file__).resolve().parents[4]
DEMO_PROJECT = "pbvqgevojdidkrwtzxec"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ROOT / ".env", extra="ignore", hide_input_in_errors=True)

    database_url: SecretStr | None = None
    database_ca_file: Path | None = None
    database_connect_timeout: int = Field(default=5, ge=2, le=30)
    database_statement_timeout_ms: int = Field(default=3000, ge=100, le=30000)
    supabase_url: str | None = None
    supabase_publishable_key: SecretStr | None = None
    supabase_storage_secret: SecretStr | None = None
    verification_scan_executable: Path | None = None
    verification_scan_database_dir: Path | None = None
    maptiler_geocoding_key: SecretStr | None = None
    osrm_base_url: str | None = None
    webrtc_turn_urls: str = ""
    webrtc_turn_secret: SecretStr | None = None
    webrtc_turn_username: str | None = None
    webrtc_turn_credential: SecretStr | None = None
    planned_prepayment_required: bool = False
    app_environment: str = "production"
    demo_payments_enabled: bool = False
    demo_lawyers_enabled: bool = False
    demo_commission_bps: int = Field(default=500, ge=0, le=10000)
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:3000"])

    @property
    def allow_demo_lawyers(self) -> bool:
        if (self.app_environment != "development" or not self.demo_lawyers_enabled
                or self.supabase_url != f"https://{DEMO_PROJECT}.supabase.co" or not self.database_url):
            return False
        target = postgres_url(self.database_url.get_secret_value())
        return (target.host, target.port or 5432, target.database, target.username) == (
            "aws-1-ap-southeast-1.pooler.supabase.com", 5432, "postgres", f"postgres.{DEMO_PROJECT}",
        )

    @property
    def routing_base_url(self) -> str | None:
        if (self.osrm_base_url and self.app_environment != "development"
                and urlsplit(self.osrm_base_url).hostname.rstrip(".").lower() == "router.project-osrm.org"):
            return None
        return self.osrm_base_url

    @field_validator("database_url", "database_ca_file", "supabase_url", "supabase_publishable_key",
                     "supabase_storage_secret", "verification_scan_executable",
                     "verification_scan_database_dir", "maptiler_geocoding_key",
                     "osrm_base_url", "webrtc_turn_secret", "webrtc_turn_username",
                     "webrtc_turn_credential", mode="before")
    @classmethod
    def blank_is_unset(cls, value):
        return None if value == "" else value

    @field_validator("cors_origins")
    @classmethod
    def validate_origins(cls, values):
        for value in values:
            url = urlsplit(value)
            local_http = url.scheme == "http" and url.hostname in {"localhost", "127.0.0.1", "::1"}
            if (not url.hostname or url.username is not None or
                (url.scheme != "https" and not local_http) or
                value != f"{url.scheme}://{url.netloc}" or "*" in value):
                raise ValueError("CORS origins must be explicit HTTPS or loopback HTTP origins")
            _ = url.port
        return values

    @model_validator(mode="after")
    def validate_integrations(self):
        turn_urls = [value.strip() for value in self.webrtc_turn_urls.split(",") if value.strip()]
        has_secret = bool(self.webrtc_turn_secret)
        has_static = bool(self.webrtc_turn_username) and bool(self.webrtc_turn_credential)
        partial_static = bool(self.webrtc_turn_username) != bool(self.webrtc_turn_credential)
        if partial_static or bool(turn_urls) != (has_secret or has_static) or any(
            not value.startswith(("turn:", "turns:")) or "@" in value for value in turn_urls
        ):
            raise ValueError("Configure TURN URLs with a Coturn secret or username/credential together")
        if self.osrm_base_url:
            url = urlsplit(self.osrm_base_url)
            loopback = url.hostname in {"localhost", "127.0.0.1", "::1"} and url.scheme == "http"
            if (not url.hostname or not (url.scheme == "https" or loopback)
                    or url.username is not None or url.query or url.fragment):
                raise ValueError("OSRM_BASE_URL must be an HTTPS URL or a loopback HTTP URL")
        if bool(self.supabase_url) != bool(self.supabase_publishable_key):
            raise ValueError("Configure both Supabase URL and publishable key")
        if self.supabase_url:
            url = urlsplit(self.supabase_url)
            if url.scheme != "https" or not url.hostname or self.supabase_url.rstrip("/") != f"https://{url.hostname}":
                raise ValueError("Supabase URL must be an HTTPS project origin")
            if not self.supabase_publishable_key.get_secret_value().startswith("sb_publishable_"):
                raise ValueError("Expected a Supabase publishable key")
        if self.database_url:
            try:
                postgres_url(self.database_url.get_secret_value())
            except (ValueError, ArgumentError):
                raise ValueError("Invalid PostgreSQL URL or connection parameters") from None
        return self
