from datetime import datetime
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from database import get_db, init_db
from services import validate_dates, resolve_location, fetch_live_and_forecast, fetch_range_weather
from export_utils import to_json, to_csv, to_pdf

app = FastAPI(title="Weather Intel API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    init_db()

class RecordCreate(BaseModel):
    location: str
    start_date: str
    end_date: str
    notes: str = ""

class RecordUpdate(BaseModel):
    location: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    notes: str | None = None

@app.get("/api/health")
def health():
    return {
        "status": "online",
        "service": "Weather Intel API",
        "docs": "/docs"
    }

@app.get("/api/weather")
async def get_weather(location: str):
    loc = await resolve_location(location)
    weather = await fetch_live_and_forecast(loc["lat"], loc["lon"])
    return {"location": loc, "weather": weather}

@app.post("/api/records")
async def create_record(payload: RecordCreate):
    start, end = validate_dates(payload.start_date, payload.end_date)
    loc = await resolve_location(payload.location)
    avg_max, avg_min, summary = await fetch_range_weather(loc["lat"], loc["lon"], start, end)

    conn = get_db()
    cur = conn.execute(
        """
        INSERT INTO weather_records
        (location_input, resolved_name, latitude, longitude, start_date, end_date, avg_temp_max, avg_temp_min, daily_summary, notes, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            payload.location, loc["name"], loc["lat"], loc["lon"],
            start.isoformat(), end.isoformat(), avg_max, avg_min, summary,
            payload.notes, datetime.utcnow().isoformat()
        ),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM weather_records WHERE id = ?", (cur.lastrowid,)).fetchone()
    conn.close()
    return dict(row)

@app.get("/api/records")
def list_records():
    conn = get_db()
    rows = conn.execute("SELECT * FROM weather_records ORDER BY id DESC").fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.put("/api/records/{record_id}")
async def update_record(record_id: int, payload: RecordUpdate):
    conn = get_db()
    existing = conn.execute("SELECT * FROM weather_records WHERE id = ?", (record_id,)).fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Record not found.")

    new_loc_input = payload.location if payload.location is not None else existing["location_input"]
    new_start_str = payload.start_date if payload.start_date is not None else existing["start_date"]
    new_end_str = payload.end_date if payload.end_date is not None else existing["end_date"]
    new_notes = payload.notes if payload.notes is not None else existing["notes"]

    start, end = validate_dates(new_start_str, new_end_str)
    loc = await resolve_location(new_loc_input)
    avg_max, avg_min, summary = await fetch_range_weather(loc["lat"], loc["lon"], start, end)

    conn.execute(
        """
        UPDATE weather_records
        SET location_input=?, resolved_name=?, latitude=?, longitude=?, start_date=?, end_date=?,
            avg_temp_max=?, avg_temp_min=?, daily_summary=?, notes=?
        WHERE id=?
        """,
        (
            new_loc_input, loc["name"], loc["lat"], loc["lon"],
            start.isoformat(), end.isoformat(), avg_max, avg_min, summary, new_notes, record_id
        ),
    )
    conn.commit()
    updated = conn.execute("SELECT * FROM weather_records WHERE id = ?", (record_id,)).fetchone()
    conn.close()
    return dict(updated)

@app.delete("/api/records/{record_id}")
def delete_record(record_id: int):
    conn = get_db()
    cur = conn.execute("DELETE FROM weather_records WHERE id = ?", (record_id,))
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Record not found.")
    return {"deleted": record_id}

@app.get("/api/export/{fmt}")
def export_data(fmt: str):
    conn = get_db()
    rows = [dict(r) for r in conn.execute("SELECT * FROM weather_records ORDER BY id DESC").fetchall()]
    conn.close()

    if fmt == "json":
        return Response(content=to_json(rows), media_type="application/json",
                        headers={"Content-Disposition": "attachment; filename=weather_records.json"})
    if fmt == "csv":
        return Response(content=to_csv(rows), media_type="text/csv",
                        headers={"Content-Disposition": "attachment; filename=weather_records.csv"})
    if fmt == "pdf":
        return Response(content=to_pdf(rows), media_type="application/pdf",
                        headers={"Content-Disposition": "attachment; filename=weather_records.pdf"})
    raise HTTPException(status_code=400, detail="Unsupported format. Use json, csv, or pdf.")

# Serve compiled React frontend in production (single live URL)
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"

if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")