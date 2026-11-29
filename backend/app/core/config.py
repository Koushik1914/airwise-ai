"""Application configuration using Pydantic Settings."""
from __future__ import annotations

from typing import Annotated

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

from app.core.constants import (
    DEFAULT_CACHE_TTL_SECONDS,
    MAX_SYSTEM_CONTEXT_CHARS,
)


class Settings(BaseSettings):
    """Centralized runtime settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.1-flash-lite"

    CORS_ORIGINS: Annotated[list[str], NoDecode] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "https://airwise-ai-lemon.vercel.app",
    ]

    CACHE_TTL_SECONDS: int = DEFAULT_CACHE_TTL_SECONDS
    MAX_CHAT_CONTEXT_CHARS: int = MAX_SYSTEM_CONTEXT_CHARS
    RATE_LIMIT_PER_MINUTE: int = 30
    LOG_LEVEL: str = "INFO"
    PORT: int = 8080

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> list[str]:
        """Parse comma-separated CORS origins from env strings."""
        _ = cls
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        if isinstance(value, list):
            return [str(origin).strip() for origin in value if str(origin).strip()]
        return ["http://localhost:5173"]

    @field_validator("LOG_LEVEL")
    @classmethod
    def validate_log_level(cls, value: str) -> str:
        """Ensure LOG_LEVEL is a valid standard Python logging level."""
        _ = cls
        valid_levels = {"DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"}
        upper = value.upper()
        if upper not in valid_levels:
            raise ValueError(f"LOG_LEVEL must be one of {sorted(valid_levels)}")
        return upper

    @property
    def gemini_configured(self) -> bool:
        """Return True if a non-placeholder Gemini API key is configured."""
        return bool(
            self.GEMINI_API_KEY
            and not self.GEMINI_API_KEY.startswith("PLACEHOLDER")
            and self.GEMINI_API_KEY != "your_gemini_api_key_here"
        )


settings = Settings()
