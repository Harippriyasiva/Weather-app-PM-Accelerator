# Weather Intel — Full-Stack Meteorological & Historical Analytics Platform

**Live Application:** [https://weather-app-pm-accelerator-bt1z.onrender.com](https://weather-app-pm-accelerator-bt1z.onrender.com)  
**Developer:** [Harippriya Sivakumar](https://www.linkedin.com/in/harippriyasivakumar/)

---

## Overview
Weather Intel is a full-stack meteorological platform built with **React**, **FastAPI**, and **SQLite**. It provides real-time global weather conditions, 5-day hourly and daily forecasts, an interactive 3D coordinate globe, regional OpenStreetMap views, and persistent date-range weather logging with multi-format exports (CSV, JSON, PDF).

---

## Core Capabilities
- **Global Location Resolution:** Search by city name, postal code, landmark, or `lat, lon` GPS coordinates (plus one-click browser geolocation) via Open-Meteo Geocoding and OpenStreetMap Nominatim.
- **Real-Time & 5-Day Forecasts:** Live temperature (°C/°F toggle), feels-like temperature, humidity, precipitation probability, wind speed, hourly outlook, and 5-day summary.
- **Interactive 3D Globe & Regional Map:** Click anywhere on the rotating 3D globe to inspect live weather at those exact coordinates alongside a synchronized regional map.
- **Date-Range CRUD Persistence:** Create, view, edit, and delete historical or forecasted date-range weather queries stored in SQLite.
- **Multi-Format Data Exports:** Download saved weather query logs in **CSV**, **JSON**, or formatted **PDF** reports.
- **Adaptive Light & Dark Themes:** Defaults to a high-contrast Light interface with an instant theme toggle persisted in `localStorage`.

---

## Architecture & Tech Stack
- **Frontend:** React 19, Vite, `react-globe.gl` / Three.js, custom SVG weather iconography, CSS Custom Properties
- **Backend:** Python, FastAPI, Uvicorn, HTTPX (async API client with automatic retry), SQLite3, `fpdf2`
- **External APIs (Keyless):** Open-Meteo Forecast & Historical Archive APIs, Open-Meteo Geocoding API, OpenStreetMap Nominatim

---

## Running Locally

### Prerequisites
- Python 3.10+
- Node.js 18+

### 1. Clone the Repository
```bash
git clone [https://github.com/](https://github.com/)<your-username>/<your-repo-name>.git
cd <your-repo-name>
