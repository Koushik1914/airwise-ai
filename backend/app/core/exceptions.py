"""Domain-specific exception hierarchy for AirWise AI."""
from __future__ import annotations


class AirWiseError(Exception):
    """Base exception for AirWise AI domain errors."""

    def __init__(self, message: str, *, status_code: int = 500) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class ExternalServiceError(AirWiseError):
    """Raised when an upstream environmental or geocoding API fails."""

    def __init__(self, message: str, *, service: str = "external", status_code: int = 503) -> None:
        super().__init__(message, status_code=status_code)
        self.service = service


class AirQualityUnavailableError(ExternalServiceError):
    """Raised when live air quality data cannot be retrieved."""

    def __init__(self, message: str = "Air quality data is temporarily unavailable.") -> None:
        super().__init__(message, service="open-meteo-air-quality", status_code=503)


class GeminiServiceError(ExternalServiceError):
    """Raised when Gemini generation fails and cannot produce content."""

    def __init__(self, message: str = "AI service is temporarily unavailable.") -> None:
        super().__init__(message, service="google-gemini", status_code=503)


class ValidationDomainError(AirWiseError):
    """Raised when domain-level input validation fails."""

    def __init__(self, message: str, *, status_code: int = 400) -> None:
        super().__init__(message, status_code=status_code)
