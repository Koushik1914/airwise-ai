"""Application configuration using Pydantic Settings."""

from __future__ import annotations

from typing import Annotated

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # API keys (optional at import time so fallback/test modes work cleanly)
    GEMINI_API_KEY: str = ""
    GOOGLE_MAPS_API_KEY: str = ""
    GOOGLE_AIR_QUALITY_API_KEY: str = ""

    # Gemini model (verified current supported Flash-Lite model)
    GEMINI_MODEL: str = "gemini-3.1-flash-lite"

    # CORS
    CORS_ORIGINS: Annotated[list[str], NoDecode] = ["http://localhost:5173", "http://localhost:3000"]

    # Cache
    CACHE_TTL_SECONDS: int = 300

    # Context limits
    MAX_CHAT_CONTEXT_CHARS: int = 8000

    # Rate limiting
    RATE_LIMIT_PER_MINUTE: int = 30

    # Logging
    LOG_LEVEL: str = "INFO"

    # Server
    PORT: int = 8080

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, v: object) -> list[str]:
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(",") if origin.strip()]
        return v  # type: ignore[return-value]

    @field_validator("LOG_LEVEL")
    @classmethod
    def validate_log_level(cls, v: str) -> str:
        valid_levels = {"DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"}
        upper = v.upper()
        if upper not in valid_levels:
            raise ValueError(f"LOG_LEVEL must be one of {valid_levels}")
        return upper

    @property
    def gemini_configured(self) -> bool:
        return bool(
            self.GEMINI_API_KEY
            and not self.GEMINI_API_KEY.startswith("PLACEHOLDER")
            and self.GEMINI_API_KEY != "your_gemini_api_key_here"
        )

    @property
    def maps_configured(self) -> bool:
        return bool(self.GOOGLE_MAPS_API_KEY and self.GOOGLE_MAPS_API_KEY != "your_maps_api_key_here")


settings = Settings()
