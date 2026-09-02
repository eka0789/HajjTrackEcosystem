"""
Global Error Handler Middleware
Catches and formats all exceptions consistently
"""

import logging
import traceback
from fastapi import Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger(__name__)


async def error_handler_middleware(request: Request, exc: Exception) -> JSONResponse:
    """Global exception handler"""
    
    correlation_id = getattr(request.state, "correlation_id", "unknown")
    
    # Handle validation errors
    if isinstance(exc, RequestValidationError):
        logger.warning(
            "Validation error",
            extra={
                "correlation_id": correlation_id,
                "errors": exc.errors(),
                "body": exc.body,
            }
        )
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "error": "Validation Error",
                "detail": exc.errors(),
                "correlation_id": correlation_id,
            }
        )
    
    # Handle HTTP exceptions
    if isinstance(exc, StarletteHTTPException):
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": exc.detail,
                "correlation_id": correlation_id,
            }
        )
    
    # Handle unexpected errors
    logger.error(
        "Unhandled exception",
        extra={
            "correlation_id": correlation_id,
            "error": str(exc),
            "error_type": type(exc).__name__,
            "traceback": traceback.format_exc(),
        },
        exc_info=True
    )
    
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "Internal Server Error",
            "message": "An unexpected error occurred. Please contact support.",
            "correlation_id": correlation_id,
        }
    )
