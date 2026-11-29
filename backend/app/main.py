"""FastAPI application entry point."""
from __future__ import annotations

import logging
import time
import uuid
from collections.abc import AsyncGenerator, Awaitable, Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from limits import RateLimitItemPerMinute
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.api import air_quality, assistant, community, health, impact, indoor, locations, routine
from app.core.config import settings
from app.core.constants import CONTENT_SECURITY_POLICY, MAX_REQUEST_BODY_BYTES
from app.core.exceptions import AirWiseError
from app.core.http_client import close_http_client, init_http_client
from app.core.logging import setup_logging

setup_logging(settings.LOG_LEVEL)
logger = logging.getLogger(__name__)

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=[f"{settings.RATE_LIMIT_PER_MINUTE}/minute"],
)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
    """Manage pooled HTTP client lifecycle across application startup and shutdown."""
    await init_http_client()
    logger.info(
        "AirWise AI backend started",
        extra={"version": "1.0.0", "gemini_configured": settings.gemini_configured},
    )
    try:
        yield
    finally:
        await close_http_client()
        logger.info("AirWise AI backend shut down")


app = FastAPI(
    title="AirWise AI Backend",
    description="Production-ready urban air quality assistant API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.state.limiter = limiter

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-Request-ID"],
)


@app.middleware("http")
async def enforce_rate_limit(
    request: Request,
    call_next: Callable[[Request], Awaitable[Response]],
) -> Response:
    """Enforce per-IP per-route rate limits across all FastAPI router endpoints."""
    if limiter.enabled:
        client_ip = get_remote_address(request)
        limit_item = RateLimitItemPerMinute(settings.RATE_LIMIT_PER_MINUTE)
        if not limiter.limiter.hit(limit_item, client_ip, request.url.path):
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={"detail": f"Rate limit exceeded ({settings.RATE_LIMIT_PER_MINUTE}/minute)."},
            )
    return await call_next(request)


@app.middleware("http")
async def enforce_request_size_limit(
    request: Request,
    call_next: Callable[[Request], Awaitable[Response]],
) -> Response:
    """Reject oversized request payloads before processing."""
    if request.method in {"POST", "PUT", "PATCH"}:
        content_length = request.headers.get("content-length")
        if content_length and content_length.isdigit() and int(content_length) > MAX_REQUEST_BODY_BYTES:
            return JSONResponse(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                content={"detail": f"Request payload exceeds {MAX_REQUEST_BODY_BYTES} bytes limit."},
            )
    return await call_next(request)


@app.middleware("http")
async def add_security_headers(
    request: Request,
    call_next: Callable[[Request], Awaitable[Response]],
) -> Response:
    """Attach defensive HTTP security headers to every API response."""
    response = await call_next(request)
    response.headers["Content-Security-Policy"] = CONTENT_SECURITY_POLICY
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    response.headers["Cache-Control"] = "no-store"
    return response


@app.middleware("http")
async def log_requests(
    request: Request,
    call_next: Callable[[Request], Awaitable[Response]],
) -> Response:
    """Emit structured request timing logs with a request correlation ID."""
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    start = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception as exc:
        logger.error(
            "Unhandled exception",
            extra={
                "request_id": request_id,
                "method": request.method,
                "path": request.url.path,
                "error": str(exc),
            },
        )
        raise
    duration_ms = round((time.perf_counter() - start) * 1000, 1)
    logger.info(
        "Request completed",
        extra={
            "request_id": request_id,
            "method": request.method,
            "path": request.url.path,
            "status_code": response.status_code,
            "duration_ms": duration_ms,
        },
    )
    response.headers["X-Request-ID"] = request_id
    return response


@app.exception_handler(AirWiseError)
async def domain_exception_handler(request: Request, exc: AirWiseError) -> JSONResponse:
    """Handle known AirWise domain exceptions cleanly without leaking stack traces."""
    logger.warning("Domain error on %s: %s", request.url.path, exc.message)
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Catch-all handler returning safe error JSON."""
    logger.error("Unhandled error on %s: %s", request.url.path, exc, exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal server error occurred. Please try again later."},
    )


app.include_router(health.router)
app.include_router(locations.router, prefix="/api")
app.include_router(air_quality.router, prefix="/api")
app.include_router(assistant.router, prefix="/api")
app.include_router(routine.router, prefix="/api")
app.include_router(indoor.router, prefix="/api")
app.include_router(impact.router, prefix="/api")
app.include_router(community.router, prefix="/api")
