import asyncio
import json
import logging
from contextlib import asynccontextmanager
from time import perf_counter
from typing import Annotated, Literal
from uuid import uuid4

import httpx
from fastapi import APIRouter, Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.exc import SQLAlchemyError
from starlette.exceptions import HTTPException

from app.core.auth import SupabaseTokenVerifier
from app.core.config import Settings
from app.core.database import Database, DatabaseUnavailable, database_engine, get_database
from app.core.errors import Problem, problem
from app.modules.admin.router import router as operations_router
from app.modules.identity.router import router as identity_router
from app.modules.verification.router import router as verification_router
from app.modules.identity.client_verification import router as client_verification_router
from app.modules.verification.schemas import DOCUMENT_SIZE_ERROR
from app.modules.verification.storage import EvidenceStorage
from app.modules.catalog.router import router as catalog_router
from app.modules.non_emergency.catalog_routes import router as planned_catalog_router
from app.modules.non_emergency.booking_router import router as planned_booking_router
from app.modules.emergency.router import router as urgent_router
from app.modules.emergency.calls import inbox_router as call_inbox_router, purge_calls, router as call_router
from app.modules.cases.router import router as case_router
from app.modules.finance.router import router as finance_router
from app.modules.emergency.gps_store import purge_stale_positions
from app.modules.emergency.location_provider import LocationProviders
from app.modules.emergency.location_routes import router as location_router

logger = logging.getLogger("uvicorn.error")
router = APIRouter(prefix="/api/v1")


class Health(BaseModel):
    status: Literal["OK"] = "OK"


@router.get("/health", response_model=Health)
def health() -> Health:
    return Health()


@router.get("/ready", response_model=Health, responses={
    503: {"description": "Database unavailable", "content": {
        "application/problem+json": {"schema": Problem.model_json_schema()},
    }},
})
def ready(db: Annotated[Database, Depends(get_database)]) -> Health:
    db.probe()
    return Health()


def log_event(event: str, request: Request, **fields) -> None:
    logger.info(json.dumps({"event": event, "requestId": request.state.request_id, **fields}))


def create_app(settings: Settings | None = None, database: Database | None = None) -> FastAPI:
    config = settings if settings is not None else Settings()

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        engine = None
        if database is None and config.database_url:
            engine = database_engine(
                config.database_url.get_secret_value(),
                ca_file=config.database_ca_file,
                connect_timeout=config.database_connect_timeout,
                statement_timeout_ms=config.database_statement_timeout_ms,
                pool_timeout=config.database_connect_timeout,
                pool_size=4,
                max_overflow=2,
            )
        application.state.database = database if database is not None else Database(engine)
        application.state.allow_demo_lawyers = config.allow_demo_lawyers
        application.state.evidence_storage = EvidenceStorage(config)
        application.state.call_config = config
        application.state.finance_settings = config
        application.state.planned_prepayment_required = config.planned_prepayment_required
        auth_http = httpx.Client(timeout=5.0, follow_redirects=False)
        location_http = httpx.Client(timeout=httpx.Timeout(5, connect=2), follow_redirects=False)
        location_key = config.maptiler_geocoding_key
        application.state.location_providers = LocationProviders(
            location_http, location_key.get_secret_value() if location_key else None, config.routing_base_url,
        )
        application.state.token_verifier = (
            SupabaseTokenVerifier(config.supabase_url, config.supabase_publishable_key.get_secret_value(), auth_http)
            if config.supabase_url and config.supabase_publishable_key else None
        )
        stop_cleanup = asyncio.Event()

        def clean_positions():
            try:
                with application.state.database.session() as db:
                    purge_stale_positions(db)
            except (SQLAlchemyError, DatabaseUnavailable):
                logger.warning("Urgent GPS retention cleanup unavailable")
            try:
                with application.state.database.session() as db:
                    purge_calls(db)
            except (SQLAlchemyError, DatabaseUnavailable):
                logger.warning("Urgent call retention cleanup unavailable")

        async def cleanup_loop():
            while not stop_cleanup.is_set():
                try:
                    await asyncio.wait_for(stop_cleanup.wait(), timeout=60)
                except TimeoutError:
                    await asyncio.to_thread(clean_positions)

        cleanup = asyncio.create_task(cleanup_loop()) if engine is not None else None
        try:
            yield
        finally:
            if cleanup is not None:
                stop_cleanup.set()
                await cleanup
            auth_http.close()
            location_http.close()
            application.state.database.close()

    application = FastAPI(title="WakeelNow API", version="1.0.0", lifespan=lifespan)

    @application.exception_handler(DatabaseUnavailable)
    @application.exception_handler(SQLAlchemyError)
    async def database_error(request: Request, _exc: Exception):
        log_event("database_unavailable", request)
        return problem(request, 503, "DATABASE_UNAVAILABLE")

    @application.exception_handler(HTTPException)
    async def http_error(request: Request, exc: HTTPException):
        code = exc.detail if isinstance(exc.detail, str) and exc.detail.isidentifier() and exc.detail.isupper() else "HTTP_ERROR"
        title = DOCUMENT_SIZE_ERROR if code == "DOCUMENT_TOO_LARGE" else None
        response = problem(request, exc.status_code, code, title=title)
        if exc.status_code == 401:
            response.headers["WWW-Authenticate"] = "Bearer"
        return response

    @application.exception_handler(RequestValidationError)
    async def validation_error(request: Request, exc: RequestValidationError):
        if request.url.path == "/api/v1/lawyer/documents/upload-intent" and any(
            error["loc"] == ("body", "size") and error["type"] == "less_than_equal"
            for error in exc.errors()
        ):
            return problem(request, 413, "DOCUMENT_TOO_LARGE", title=DOCUMENT_SIZE_ERROR)
        return problem(request, 422, "VALIDATION_ERROR")

    @application.middleware("http")
    async def request_context(request: Request, call_next):
        started = perf_counter()
        request.state.request_id = str(uuid4())
        try:
            response = await call_next(request)
        except Exception:
            log_event("internal_error", request)
            response = problem(request, 500, "INTERNAL_ERROR")
        response.headers["X-Request-Id"] = request.state.request_id
        duration_ms = round((perf_counter() - started) * 1000, 1)
        auth_ms = getattr(request.state, "auth_duration_ms", None)
        timing = f"api;dur={duration_ms}"
        if auth_ms is not None:
            timing += f", auth;dur={auth_ms}"
        response.headers["Server-Timing"] = timing
        if request.url.path.startswith(("/api/v1/me", "/api/v1/client/", "/api/v1/lawyer/",
                                        "/api/v1/admin/", "/api/v1/verification/", "/api/v1/intakes",
                                        "/api/v1/search/", "/api/v1/non-emergency/", "/api/v1/emergency/",
                                        "/api/v1/locations/","/api/v1/cases","/api/v1/case-notifications",
                                        "/api/v1/demo-", "/api/v1/lawyer-reviews/")):
            response.headers["Cache-Control"] = "no-store"
        route = getattr(request.scope.get("route"), "path", None)
        log_event("request", request, method=request.method, route=route, status=response.status_code,
                  duration_ms=duration_ms, auth_duration_ms=auth_ms)
        return response

    application.add_middleware(
        CORSMiddleware,
        allow_origins=config.cors_origins,
        allow_methods=["GET", "PATCH", "POST"],
        allow_headers=["Accept", "Authorization", "Content-Type", "Idempotency-Key"],
        expose_headers=["X-Request-Id"],
    )
    application.include_router(router)
    application.include_router(identity_router)
    application.include_router(client_verification_router)
    application.include_router(operations_router)
    application.include_router(verification_router)
    application.include_router(catalog_router)
    application.include_router(planned_catalog_router)
    application.include_router(planned_booking_router)
    application.include_router(urgent_router)
    application.include_router(call_router)
    application.include_router(call_inbox_router)
    application.include_router(case_router)
    application.include_router(finance_router)
    application.include_router(location_router)
    return application
