from __future__ import annotations

from pathlib import Path
from typing import Any

from fastapi import Body, FastAPI, Request
from fastapi.responses import HTMLResponse, Response
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from calculations import run_calculations
from pdf_generator import generate_pdf

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(title="AW Client Report Portal")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")


@app.get("/", response_class=HTMLResponse)
async def index(request: Request) -> HTMLResponse:
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={},
    )


@app.post("/generate")
async def generate(data: dict[str, Any] = Body(default_factory=dict)) -> Response:
    calculated = run_calculations(data)
    pdf_bytes = generate_pdf(data, calculated)

    last_name = (data.get("client1_last_name") or "Client").strip() or "Client"
    filename = f"AW_Report_{last_name}_Q{calculated['quarter']}_{calculated['year']}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app:app", host="127.0.0.1", port=5000, reload=True)
