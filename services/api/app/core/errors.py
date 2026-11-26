from http import HTTPStatus

from fastapi import Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel


class Problem(BaseModel):
    type: str = "about:blank"
    title: str
    status: int
    code: str
    requestId: str


def problem(request: Request, status: int, code: str, *, title: str | None = None) -> JSONResponse:
    body = Problem(title=title or HTTPStatus(status).phrase, status=status, code=code, requestId=request.state.request_id)
    return JSONResponse(body.model_dump(), status_code=status, media_type="application/problem+json")
