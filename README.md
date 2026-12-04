# Weather Intel - Full-Stack Weather & Historical Analytics Platform

[![Live Demo](https://img.shields.io/badge/Live_Demo-Render_Cloud-2563EB?style=for-the-badge&logo=render&logoColor=white)](https://weather-app-pm-accelerator-bt1z.onrender.com)
[![GitHub Repository](https://img.shields.io/badge/Source_Code-GitHub-0F172A?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Harippriyasiva/Weather-app-PM-Accelerator)

**Live Application:** [https://weather-app-pm-accelerator-bt1z.onrender.com](https://weather-app-pm-accelerator-bt1z.onrender.com)  
**Developer:** [Harippriya Sivakumar](https://www.linkedin.com/in/harippriyasivakumar/)  
**Organization:** [Product Manager Accelerator (PM Accelerator)](https://www.linkedin.com/school/pmaccelerator/)

---

## Overview

**Weather Intel** is a full-stack weather intelligence and historical analytics web application built with **React 19**, **FastAPI**, and **SQLite3**. Designed around user travel planning and meteorological research workflows, it delivers real-time global conditions, 5-day hourly and daily forecasts, interactive 3D coordinate exploration, persistent date-range weather logging, and one-click report exports (CSV, JSON, PDF)-all served from a single unified domain.

### How the Frontend & Backend Work Together
* **Frontend Client (`React 19` + `Vite` + `Three.js`):** Delivers a responsive interface across desktop, tablet, and mobile screens with Light/Dark theme switching, an interactive WebGL 3D globe, OpenStreetMap regional views, and multi-format search inputs (city, postal code, landmark, or GPS coordinates) routed through internal `/api/*` endpoints.
* **Backend Engine (`Python` + `FastAPI` + `SQLite3`):** Resolves locations via a multi-tier pipeline (GPS parsing $\rightarrow$ Open-Meteo $\rightarrow$ OpenStreetMap Nominatim), fetches forecasts with in-memory TTL caching and automatic **MET Norway (`api.met.no`)** failover, validates and stores date-range CRUD records in SQLite, generates downloadable **CSV**, **JSON**, and **PDF** exports, and hosts the compiled React bundle on the same port.

---

## System Architecture & Request Workflow

```mermaid
flowchart TD
    subgraph Client ["Frontend Layer (React 19 + Vite)"]
        UI["Weather Dashboard & 3D Globe\n(App.jsx + Three.js + OpenStreetMap)"]
        CRUD_UI["Saved Queries Manager\n(Date-Range CRUD & Exports)"]
        Theme["Adaptive Light/Dark Theme Engine\n(CSS Variables + localStorage)"]
    end

    subgraph Server ["Unified Backend Layer (FastAPI + Uvicorn)"]
        Static["Static SPA Router\n(Serves frontend/dist at /)"]
        API["REST API Endpoints (/api/*)"]
        Cache["In-Memory TTL Cache\n(24h Geo Cache | 10m Weather Cache)"]
        Resolver["Multi-Tier Location Resolver\n(GPS Regex → Open-Meteo → Nominatim)"]
        WeatherEngine["Resilient Weather Engine\n(Open-Meteo Primary → MET Norway Fallback)"]
        Exporter["Report Serializer\n(CSV, JSON, fpdf2 PDF Generator)"]
    end

    subgraph Storage_External ["Persistence & Keyless External APIs"]
        DB[("SQLite3 Database\n(weather.db)")]
        OM["Open-Meteo APIs\n(Forecast, Archive, Geocoding)"]
        OSM["OpenStreetMap Nominatim\n(Forward & Reverse Geocoding)"]
        MET["MET Norway API\n(api.met.no Fallback)"]
    end

    UI -->|GET /api/weather| API
    CRUD_UI -->|POST / GET / PUT / DELETE /api/records| API
    CRUD_UI -->|GET /api/export/csv, json, pdf| API
    Static -->|Serves Compiled UI| UI

    API --> Resolver
    API --> WeatherEngine
    API --> Exporter
    API <--> DB

    Resolver <--> Cache
    Resolver -->|City / Zip| OM
    Resolver -->|Landmarks / Reverse GPS| OSM

    WeatherEngine <--> Cache
    WeatherEngine -->|Primary| OM
    WeatherEngine -->|Automatic 429 Fallback| MET
```

---

## Complete Tech Stack

| Layer | Technologies & Libraries | Role in System |
| :--- | :--- | :--- |
| **Frontend UI** | **React 19**, **Vite 8**, Vanilla CSS3 (Custom Properties) | Responsive single-page interface with Light/Dark mode toggle, custom SVG weather icons, and Bento grid layout |
| **3D & Mapping** | **`react-globe.gl`**, **Three.js**, **OpenStreetMap Embed** | Interactive WebGL 3D Earth globe with click-to-query coordinates and synchronized regional maps |
| **Backend API** | **Python 3**, **FastAPI**, **Uvicorn**, **Pydantic** | Asynchronous REST API server, input validation, and unified static asset hosting (`frontend/dist`) |
| **Async HTTP & Resilience** | **HTTPX**, **In-Memory TTL Caching** | Non-blocking API calls with 24-hour geocoding cache, 10-minute weather cache, and automatic provider failover |
| **Database** | **SQLite3** (`pathlib`-anchored) | Path-safe relational persistence for user-saved date-range weather queries and notes |
| **Reporting & Exports** | **`fpdf2`**, Python `csv` & `json` modules | On-the-fly generation of downloadable `.csv`, `.json`, and formatted `.pdf` reports |
| **External Data Providers** | **Open-Meteo**, **MET Norway (`api.met.no`)**, **OSM Nominatim** | Keyless global geocoding, real-time conditions, 5-day hourly/daily forecasts, and historical archive data |
| **Cloud Hosting** | **Render** (Unified Web Service) | Single-URL cloud deployment building React and serving FastAPI over HTTPS |

---

## Core Engineering Features

1. **Multi-Tier Global Location Resolution (`services.py`)**
   - Supports city names, postal codes, landmarks, browser geolocation, and raw `latitude, longitude` strings.
   - Chains regex coordinate parsing + Nominatim reverse geocoding for globe clicks, Open-Meteo Geocoding for cities/postal codes, and OpenStreetMap Nominatim for landmarks and addresses.
2. **Cloud-Resilient Weather Pipeline with Automatic Failover**
   - Queries **Open-Meteo** for live metrics, hourly temperature curves, and 5-day forecasts, automatically failing over to the official **MET Norway (`api.met.no`)** API if rate limits (`429`) occur.
   - Uses in-memory TTL caches (`_GEO_CACHE`, `_WEATHER_CACHE`, `_RANGE_CACHE`) to minimize latency and duplicate API calls.
3. **Date-Range Weather CRUD & Multi-Format Exports (`database.py`, `export_utils.py`)**
   - Validates date spans (up to 31 days), computes average min/max temperatures and daily summaries, and stores logs in SQLite.
   - Supports full Create, Read, Update, and Delete operations alongside one-click **CSV**, **JSON**, and **PDF** report exports.
4. **Unified Single-URL Architecture (`main.py`)**
   - Eliminates CORS and dual-server complexity by mounting `frontend/dist` inside FastAPI, routing `/api/*` to backend handlers and all UI routes to `index.html`.

---

## Project Structure

```text
weather-intel-fullstack/
├── backend/
│   ├── main.py              # FastAPI app, REST endpoints, and unified SPA static file serving
│   ├── services.py          # Location resolver, TTL caching, Open-Meteo & MET Norway weather engine
│   ├── database.py          # Path-safe SQLite3 connection and schema initialization
│   ├── export_utils.py      # CSV, JSON, and PDF report serializers
│   └── requirements.txt     # Python backend dependencies
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Main dashboard, 3D globe integration, custom SVG icons, and CRUD UI
│   │   ├── index.css        # Design tokens, Light/Dark CSS variables, and responsive grid styles
│   │   └── main.jsx         # React root mount
│   ├── index.html           # HTML entry point and typography imports
│   ├── package.json         # Node dependencies and Vite build scripts
│   └── vite.config.js       # Local dev proxy (/api -> localhost:8000)
├── .gitignore               # Excludes venv, node_modules, dist, .env, and local SQLite databases
└── README.md                # Unified project documentation and architecture guide
```

---

## REST API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check endpoint returning service status |
| `GET` | `/api/weather?location=<query>` | Resolves location and returns live, hourly, and 5-day forecast data |
| `GET` | `/api/records` | Retrieves all saved date-range weather records from SQLite |
| `POST` | `/api/records` | Validates dates, fetches range weather metrics, and saves a new record |
| `PUT` | `/api/records/{record_id}` | Updates location, date range, or notes for an existing record |
| `DELETE` | `/api/records/{record_id}` | Deletes a saved weather record by ID |
| `GET` | `/api/export/{fmt}` | Downloads all saved records as `csv`, `json`, or `pdf` |

---

## Running Locally

### Prerequisites
- **Python 3.10+**
- **Node.js 18+**

### 1. Clone the Repository
```bash
git clone [https://github.com/Harippriyasiva/Weather-app-PM-Accelerator.git](https://github.com/Harippriyasiva/Weather-app-PM-Accelerator.git)
cd Weather-app-PM-Accelerator
```

### 2. Install Backend Dependencies & Start Server
```bash
cd backend
python -m venv venv

# Windows:
venv\Scripts\activate
# macOS/Linux:
# source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 3. Build Frontend (Single-URL Mode)
Open a second terminal in the project root:
```bash
cd frontend
npm install
npm run build
```
Open **`http://127.0.0.1:8000`** in your browser. *(For hot-reload frontend development, run `npm run dev` in `frontend/` and open `http://localhost:5173`.)*
