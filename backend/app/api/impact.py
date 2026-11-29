"""Emission impact calculation endpoint."""
from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException, status

from app.schemas.impact import ImpactRequest, ImpactResponse
from app.services import emission_calculator, gemini_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/impact", tags=["impact"])


@router.post("/calculate", response_model=ImpactResponse)
async def calculate_impact(body: ImpactRequest) -> ImpactResponse:
    """Calculate transport emission impact and generate an explanation."""
    try:
        result = emission_calculator.calculate_impact(body.calculation)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.error("Emission calculation error: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Emission calculation failed.",
        ) from exc

    try:
        explanation = await gemini_service.explain_impact(result, language=body.language)
    except Exception as exc:
        logger.warning("Impact explanation error (using fallback): %s", exc)
        explanation = gemini_service.default_impact_explanation(result)

    return ImpactResponse(result=result, explanation=explanation, language=body.language)
