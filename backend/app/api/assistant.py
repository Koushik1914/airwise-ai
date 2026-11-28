"""Chat assistant endpoint."""

from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException, Request, status

from app.core.security import sanitize_user_message
from app.schemas.recommendations import ChatRequest, ChatResponse
from app.services import gemini_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/assistant", tags=["assistant"])


@router.post("/chat", response_model=ChatResponse)
async def chat(request: Request, body: ChatRequest) -> ChatResponse:
    """Send a message to the AirWise AI assistant."""
    # Sanitize the user message in-place
    try:
        body.message = sanitize_user_message(body.message)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid message content.",
        ) from exc

    try:
        return await gemini_service.generate_chat_response(body)
    except Exception as exc:
        logger.error("Chat endpoint error: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Assistant is temporarily unavailable.",
        ) from exc
