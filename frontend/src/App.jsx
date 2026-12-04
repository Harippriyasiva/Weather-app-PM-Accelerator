import { useState, useEffect, useRef } from "react";
import Globe from "react-globe.gl";

const API = "/api";
const LINKEDIN_URL = "https://www.linkedin.com/in/harippriyasivakumar/";

/* Crisp HD Vector Weather Icons (Zero Emojis) */
function WeatherVector({ code, size = 24, light = false }) {
  const stroke = light ? "#ffffff" : "var(--text-secondary)";

  // Clear Sky / Sunny
  if (code === 0) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="7" fill="#FBBF24" />
        <g stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round">
          <line x1="16" y1="3" x2="16" y2="6" />
          <line x1="16" y1="26" x2="16" y2="29" />
          <line x1="3" y1="16" x2="6" y2="16" />
          <line x1="26" y1="16" x2="29" y2="16" />
          <line x1="6.8" y1="6.8" x2="8.9" y2="8.9" />
          <line x1="23.1" y1="23.1" x2="25.2" y2="25.2" />
          <line x1="25.2" y1="6.8" x2="23.1" y2="8.9" />
          <line x1="8.9" y1="23.1" x2="6.8" y2="25.2" />
        </g>
      </svg>
    );
  }

  // Partly Cloudy
  if ([1, 2].includes(code)) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <circle cx="12" cy="12" r="5.5" fill="#FBBF24" />
        <path
          d="M11 25h12.5a4.5 4.5 0 0 0 .4-8.98A6.5 6.5 0 0 0 11.4 14.5 4.5 4.5 0 0 0 11 25Z"
          fill={light ? "#F8FAFC" : "#CBD5E1"}
          stroke={light ? "#E2E8F0" : "#94A3B8"}
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  // Rain Showers
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path
          d="M9 20h14a4.5 4.5 0 0 0 .4-8.98A6.5 6.5 0 0 0 10.9 9.5 4.5 4.5 0 0 0 9 20Z"
          fill={light ? "#F1F5F9" : "#94A3B8"}
        />
        <g stroke={light ? "#93C5FD" : "#3B82F6"} strokeWidth="2.2" strokeLinecap="round">
          <line x1="11" y1="23" x2="9.5" y2="27" />
          <line x1="16" y1="23" x2="14.5" y2="27" />
          <line x1="21" y1="23" x2="19.5" y2="27" />
        </g>
      </svg>
    );
  }

  // Thunderstorm
  if ([95, 96, 99].includes(code)) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path
          d="M9 19h14a4.5 4.5 0 0 0 .4-8.98A6.5 6.5 0 0 0 10.9 8.5 4.5 4.5 0 0 0 9 19Z"
          fill={light ? "#E2E8F0" : "#64748B"}
        />
        <path d="M17 18l-3.5 6h3.5l-1.5 5 5-6.5H17l1.5-4.5H17Z" fill="#FBBF24" />
      </svg>
    );
  }

  // Default / Overcast / Fog / Snow
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <path
        d="M9 23h14.5a4.5 4.5 0 0 0 .4-8.98A6.5 6.5 0 0 0 11.4 12.5 4.5 4.5 0 0 0 9 23Z"
        fill={light ? "#F8FAFC" : "#CBD5E1"}
        stroke={stroke}
        strokeWidth="1.2"
      />
    </svg>
  );
}

/* Crisp UI Line Icons */
const Icons = {
  Search: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  Pin: ({ size = 15 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  Crosshair: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="22" y1="12" x2="18" y2="12" />
      <line x1="6" y1="12" x2="2" y2="12" />
      <line x1="12" y1="6" x2="12" y2="2" />
      <line x1="12" y1="22" x2="12" y2="18" />
    </svg>
  ),
  Droplet: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
    </svg>
  ),
  Wind: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
    </svg>
  ),
  Umbrella: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 12a11.05 11.05 0 0 0-22 0zm-5 7a3 3 0 0 1-6 0v-7" />
    </svg>
  ),
  Globe: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  ),
  Map: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
      <line x1="8" y1="2" x2="8" y2="18" />
      <line x1="16" y1="6" x2="16" y2="22" />
    </svg>
  ),
  Database: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
    </svg>
  ),
  Download: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  Info: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  ),
  ExternalLink: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  ),
  Sun: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  ),
  Moon: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  ),
};

const weatherLabel = (code) => {
  if (code === 0) return "Clear Sky";
  if ([1, 2].includes(code)) return "Partly Cloudy";
  if (code === 3) return "Mostly Cloudy";
  if ([45, 48].includes(code)) return "Foggy";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "Rain Showers";
  if ([71, 73, 75, 85, 86].includes(code)) return "Snowfall";
  if ([95, 96, 99].includes(code)) return "Thunderstorm";
  return "Partly Clear";
};

const formatDayName = (dateStr, idx) => {
  if (idx === 0) return "Today";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
};

export default function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("weather-intel-theme");
    return saved === "dark" ? "dark" : "light";
  });

  const [activePage, setActivePage] = useState("dashboard");
  const [unit, setUnit] = useState("C");
  const [query, setQuery] = useState("Bengaluru");
  const [weatherData, setWeatherData] = useState(null);
  const [records, setRecords] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [globeWidth, setGlobeWidth] = useState(() =>
    typeof window !== "undefined" ? Math.min(440, window.innerWidth - 56) : 440
  );

  // CRUD State (Page 2)
  const [formLoc, setFormLoc] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [editingId, setEditingId] = useState(null);

  const globeRef = useRef();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("weather-intel-theme", theme);
  }, [theme]);

  useEffect(() => {
    const handleResize = () => {
      setGlobeWidth(Math.min(440, window.innerWidth - 56));
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const fmtTemp = (c) => {
    if (c === null || c === undefined) return "--";
    const val = unit === "C" ? c : (c * 9) / 5 + 32;
    return `${Math.round(val)}°`;
  };

  const fetchWeather = async (locStr) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API}/weather?location=${encodeURIComponent(locStr)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to fetch weather.");
      setWeatherData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecords = async () => {
    try {
      const res = await fetch(`${API}/records`);
      const data = await res.json();
      setRecords(data);
    } catch {
      setError("Could not load saved database records.");
    }
  };

  useEffect(() => {
    fetchWeather("Bengaluru");
    fetchRecords();
  }, []);

  useEffect(() => {
    if (globeRef.current) {
      const controls = globeRef.current.controls();
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.75;
      controls.enableZoom = true;

      if (weatherData?.location) {
        const { lat, lon } = weatherData.location;
        globeRef.current.pointOfView({ lat, lng: lon, altitude: 1.75 }, 900);
      }
    }
  }, [weatherData]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
        setQuery(coords);
        fetchWeather(coords);
      },
      () => setError("Location permission denied. Enter a city, postal code, or coordinates manually.")
    );
  };

  const handleSaveRecord = async (e) => {
    e.preventDefault();
    setError("");
    const url = editingId ? `${API}/records/${editingId}` : `${API}/records`;
    const method = editingId ? "PUT" : "POST";
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ location: formLoc, start_date: startDate, end_date: endDate, notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Validation failed.");
      setFormLoc("");
      setStartDate("");
      setEndDate("");
      setNotes("");
      setEditingId(null);
      fetchRecords();
    } catch (err) {
      setError(err.message);
    }
  };

  const startEdit = (rec) => {
    setEditingId(rec.id);
    setFormLoc(rec.location_input);
    setStartDate(rec.start_date);
    setEndDate(rec.end_date);
    setNotes(rec.notes || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    await fetch(`${API}/records/${id}`, { method: "DELETE" });
    fetchRecords();
  };

  const lat = weatherData?.location?.lat ?? 12.9716;
  const lon = weatherData?.location?.lon ?? 77.5946;
  const current = weatherData?.weather?.current;
  const daily = weatherData?.weather?.daily;
  const hourly = weatherData?.weather?.hourly;

  const globeRings = weatherData
    ? [{ lat, lng: lon, maxR: 6, propagationSpeed: 2, repeatPeriod: 900 }]
    : [];

  const getUpcomingHours = () => {
    if (!hourly?.time || !current?.time) return [];
    const currentHourPrefix = current.time.slice(0, 13);
    let startIdx = hourly.time.findIndex((t) => t.startsWith(currentHourPrefix));
    if (startIdx < 0) startIdx = 0;

    return [0, 1, 2, 3].map((offset) => {
      const idx = Math.min(startIdx + offset, hourly.time.length - 1);
      return {
        label: offset === 0 ? "Now" : hourly.time[idx].slice(11, 16),
        temp: offset === 0 ? current.temperature_2m : hourly.temperature_2m[idx],
        code: offset === 0 ? current.weather_code : hourly.weather_code[idx],
        isNow: offset === 0,
      };
    });
  };

  const hourlySlots = getUpcomingHours();

  return (
    <div className="app-shell">
      {/* Executive Top Bar */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <WeatherVector code={0} size={24} light />
          </div>
          <div>
            <h1>Weather Intel</h1>
            <span>
              Built by{" "}
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: "var(--text-accent)",
                  fontWeight: 600,
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                Harippriya Sivakumar <Icons.ExternalLink />
              </a>
            </span>
          </div>
        </div>

        <nav className="nav-tabs">
          <button
            className={`nav-tab ${activePage === "dashboard" ? "active" : ""}`}
            onClick={() => setActivePage("dashboard")}
          >
            <Icons.Globe /> Weather Forecasts
          </button>
          <button
            className={`nav-tab ${activePage === "records" ? "active" : ""}`}
            onClick={() => setActivePage("records")}
          >
            <Icons.Database /> Saved Queries (CRUD) <span className="badge">{records.length}</span>
          </button>
        </nav>

        <div className="topbar-actions">
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            <span className={`theme-icon ${theme === "light" ? "active" : ""}`}>
              <Icons.Sun />
            </span>
            <span className="theme-toggle-track">
              <span className="theme-toggle-thumb" />
            </span>
            <span className={`theme-icon ${theme === "dark" ? "active" : ""}`}>
              <Icons.Moon />
            </span>
          </button>

          <button className="btn btn-white" onClick={() => setShowInfo(!showInfo)}>
            <Icons.Info /> PM Accelerator
          </button>
        </div>
      </header>

      <main className="main-content">
        {showInfo && (
          <div className="white-card" style={{ marginBottom: 22, borderColor: "var(--border-forecast)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ color: "var(--text-accent)", fontSize: "1rem" }}>
                Product Manager Accelerator (PM Accelerator)
              </strong>
              <button className="btn btn-white" onClick={() => setShowInfo(false)} style={{ padding: "5px 12px" }}>
                Close
              </button>
            </div>
            <p style={{ marginTop: 8, color: "var(--text-muted)", lineHeight: 1.6, fontSize: "0.92rem" }}>
              Product Manager Accelerator is a global product management training and career acceleration program founded by Dr. Nancy Li that helps aspiring and current product managers, AI engineers, and designers build and launch real-world AI products.
            </p>
          </div>
        )}

        {error && (
          <div
            style={{
              background: "var(--btn-danger-bg)",
              border: "1px solid var(--btn-danger-border)",
              color: "var(--btn-danger-text)",
              padding: "12px 16px",
              borderRadius: 12,
              marginBottom: 20,
              fontSize: "0.9rem",
              fontWeight: 500,
            }}
          >
            {error}
          </div>
        )}

        {/* ==================== PAGE 1: WEATHER FORECASTS ==================== */}
        {activePage === "dashboard" && (
          <>
            <form
              className="search-bar"
              onSubmit={(e) => {
                e.preventDefault();
                fetchWeather(query);
              }}
            >
              <div className="search-input-wrap">
                <span className="search-input-icon">
                  <Icons.Search />
                </span>
                <input
                  className="search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search city, postal code, landmark, or GPS coordinates..."
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Loading..." : "Search Weather"}
              </button>
              <button type="button" className="btn btn-white" onClick={handleUseMyLocation}>
                <Icons.Crosshair /> Use My Location
              </button>
            </form>

            {weatherData && (
              <div className="dashboard-grid">
                {/* Column 1: Hero Weather Card */}
                <div className="white-card hero-widget">
                  <div className="location-header">
                    <h2>
                      <Icons.Pin size={17} /> {weatherData.location.name}
                    </h2>
                    <small>
                      {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} &bull;{" "}
                      High {fmtTemp(daily.temperature_2m_max[0])} &bull; Low {fmtTemp(daily.temperature_2m_min[0])}
                    </small>
                  </div>

                  <div className="sky-blue-box">
                    <div style={{ filter: "drop-shadow(0 10px 18px rgba(0, 0, 0, 0.2))" }}>
                      <WeatherVector code={current.weather_code} size={78} light />
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "flex-end", gap: 6 }}>
                        <span className="sky-temp">{fmtTemp(current.temperature_2m)}</span>
                        <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 8, fontSize: "1.05rem", fontWeight: 700 }}>
                          <span
                            onClick={() => setUnit("C")}
                            style={{ cursor: "pointer", opacity: unit === "C" ? 1 : 0.5 }}
                          >
                            °C
                          </span>
                          <span style={{ opacity: 0.35 }}>|</span>
                          <span
                            onClick={() => setUnit("F")}
                            style={{ cursor: "pointer", opacity: unit === "F" ? 1 : 0.5 }}
                          >
                            °F
                          </span>
                        </div>
                      </div>
                      <div className="sky-condition">{weatherLabel(current.weather_code)}</div>
                    </div>
                  </div>

                  <div className="floating-metrics">
                    <div className="metric-item">
                      <Icons.Umbrella />
                      <strong>{daily.precipitation_probability_max[0]}%</strong>
                      <small>Precipitation</small>
                    </div>
                    <div className="metric-item">
                      <Icons.Droplet />
                      <strong>{current.relative_humidity_2m}%</strong>
                      <small>Humidity</small>
                    </div>
                    <div className="metric-item">
                      <Icons.Wind />
                      <strong>{Math.round(current.wind_speed_10m)} km/h</strong>
                      <small>Wind Speed</small>
                    </div>
                  </div>

                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, fontSize: "0.86rem" }}>
                      <strong style={{ color: "var(--text-primary)" }}>Hourly Forecast</strong>
                      <span style={{ color: "var(--text-accent)", fontWeight: 600 }}>
                        Feels like {fmtTemp(current.apparent_temperature)}
                      </span>
                    </div>
                    <div className="hourly-strip">
                      {hourlySlots.map((slot) => (
                        <div key={slot.label} className={`hour-pill ${slot.isNow ? "active" : ""}`}>
                          <span style={{ fontSize: "0.78rem", fontWeight: slot.isNow ? 700 : 500, opacity: 0.9 }}>
                            {slot.label}
                          </span>
                          <WeatherVector code={slot.code} size={28} light={slot.isNow} />
                          <strong style={{ fontSize: "0.95rem" }}>{fmtTemp(slot.temp)}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Column 2: 5-Day Forecast Card */}
                <div className="white-card">
                  <div
                    className="forecast-card-header"
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}
                  >
                    <div>
                      <div style={{ fontSize: "0.74rem", fontWeight: 700, letterSpacing: "0.06em", color: "var(--text-accent)" }}>
                        5-DAY OUTLOOK
                      </div>
                      <strong style={{ fontSize: "1.15rem", color: "var(--text-primary)" }}>Forecast Summary</strong>
                    </div>
                    <button
                      className="btn btn-white"
                      style={{ padding: "7px 14px", fontSize: "0.8rem", color: "var(--text-accent)" }}
                      onClick={() => {
                        setFormLoc(weatherData.location.name);
                        setActivePage("records");
                      }}
                    >
                      + Save Location
                    </button>
                  </div>

                  <div className="forecast-list">
                    {daily.time.map((day, idx) => (
                      <div key={day} className="forecast-row">
                        <strong style={{ color: "var(--text-secondary)" }}>{formatDayName(day, idx)}</strong>
                        <div style={{ display: "flex", justifyContent: "center" }}>
                          <WeatherVector code={daily.weather_code[idx]} size={26} />
                        </div>
                        <span style={{ color: "var(--text-muted)", fontSize: "0.84rem" }}>
                          {weatherLabel(daily.weather_code[idx])}
                        </span>
                        <div style={{ textAlign: "right", fontWeight: 700 }}>
                          <span style={{ color: "var(--text-primary)" }}>{fmtTemp(daily.temperature_2m_max[idx])}</span>
                          <span style={{ color: "var(--text-muted)" }}> / {fmtTemp(daily.temperature_2m_min[idx])}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Column 3: Interactive 3D Globe + Regional Map */}
                <div className="visual-stack">
                  <div className="globe-widget">
                    <div className="pill-tag">
                      <Icons.Globe /> 3D Global Coordinates (Interactive)
                    </div>
                    <Globe
                      ref={globeRef}
                      width={globeWidth}
                      height={280}
                      backgroundColor="rgba(0,0,0,0)"
                      globeImageUrl="//unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
                      bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
                      ringsData={globeRings}
                      ringColor={() => "#38bdf8"}
                      ringMaxRadius="maxR"
                      ringPropagationSpeed="propagationSpeed"
                      ringRepeatPeriod="repeatPeriod"
                      onGlobeClick={({ lat: clickLat, lng: clickLon }) => {
                        const coords = `${clickLat.toFixed(4)}, ${clickLon.toFixed(4)}`;
                        setQuery(coords);
                        fetchWeather(coords);
                      }}
                    />
                  </div>

                  <div className="map-widget">
                    <div className="pill-tag">
                      <Icons.Map /> Regional Map View
                    </div>
                    <iframe
                      title="Location Map"
                      width="100%"
                      height="100%"
                      style={{ border: 0, minHeight: 230 }}
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.08}%2C${lat - 0.08}%2C${lon + 0.08}%2C${lat + 0.08}&layer=mapnik&marker=${lat}%2C${lon}`}
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ==================== PAGE 2: SAVED QUERIES & CRUD ==================== */}
        {activePage === "records" && (
          <section className="white-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 22 }}>
              <div>
                <h2 style={{ fontSize: "1.25rem", color: "var(--text-primary)" }}>
                  {editingId ? `Update Record #${editingId}` : "Saved Weather Queries (Date Range CRUD)"}
                </h2>
                <span style={{ color: "var(--text-muted)", fontSize: "0.86rem" }}>
                  Create, inspect, update, and export historical or forecasted date-range meteorological logs
                </span>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <a href={`${API}/export/csv`} download style={{ textDecoration: "none" }}>
                  <button type="button" className="btn btn-white"><Icons.Download /> CSV</button>
                </a>
                <a href={`${API}/export/json`} download style={{ textDecoration: "none" }}>
                  <button type="button" className="btn btn-white"><Icons.Download /> JSON</button>
                </a>
                <a href={`${API}/export/pdf`} download style={{ textDecoration: "none" }}>
                  <button type="button" className="btn btn-white"><Icons.Download /> PDF</button>
                </a>
              </div>
            </div>

            <form className="crud-form" onSubmit={handleSaveRecord}>
              <input
                className="crud-input"
                required
                value={formLoc}
                onChange={(e) => setFormLoc(e.target.value)}
                placeholder="Location (City, Zip, GPS)"
              />
              <input
                className="crud-input"
                required
                type="date"
                data-placeholder="Start Date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <input
                className="crud-input"
                required
                type="date"
                data-placeholder="End Date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
              <input
                className="crud-input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes (optional)"
              />
              <div style={{ display: "flex", gap: 8 }}>
                <button type="submit" className="btn btn-primary">{editingId ? "Update" : "Save Record"}</button>
                {editingId && (
                  <button
                    type="button"
                    className="btn btn-white"
                    onClick={() => {
                      setEditingId(null);
                      setFormLoc("");
                      setStartDate("");
                      setEndDate("");
                      setNotes("");
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Resolved Location</th>
                    <th>Date Range</th>
                    <th>Avg Min / Max</th>
                    <th>Daily Summary</th>
                    <th>Notes</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r.id}>
                      <td>#{r.id}</td>
                      <td><strong>{r.resolved_name}</strong></td>
                      <td style={{ whiteSpace: "nowrap" }}>{r.start_date} to {r.end_date}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <span style={{ color: "var(--text-accent)", fontWeight: 600 }}>{fmtTemp(r.avg_temp_min)}</span> /{" "}
                        <span style={{ color: "#f59e0b", fontWeight: 600 }}>{fmtTemp(r.avg_temp_max)}</span>
                      </td>
                      <td style={{ fontSize: "0.82rem", color: "var(--text-muted)", maxWidth: 320 }}>{r.daily_summary}</td>
                      <td>{r.notes || "-"}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <button className="btn btn-edit" onClick={() => startEdit(r)}>Edit</button>{" "}
                        <button className="btn btn-danger" onClick={() => handleDelete(r.id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                  {records.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        No saved records yet. Add a location and date range above to populate your database.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
