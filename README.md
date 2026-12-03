# AERIS – Adaptive Environmental Research and Intelligence System

Dashboard for drone-based air-quality monitoring. Backend: Python FastAPI.
Frontend: React + TypeScript + Tailwind, Recharts, Leaflet, react-three-fiber (3D digital twin).

## Data source
- **Cloud mode:** set `AERIS_CLOUD_URL` to an HTTP(S) endpoint that returns one JSON reading (schema below). The backend polls it every `AERIS_POLL_SECONDS` and pushes each result to the browser in real time.
- **Simulated fallback:** used when no cloud URL is set, or when the cloud endpoint is unreachable or returns invalid data. The UI labels this as SIMULATED.
- Nothing here connects to real hardware. ESP32, MQTT and MAVLink are not implemented; `cloud.py` is the interface where they would plug in.

### Expected cloud JSON
```json
{
  "ts": 1767456000.0,
  "drone":  {"lat": 45.02, "lon": 10.01, "alt": 32.0, "speed": 6.1, "battery": 81.5, "status": "SURVEY"},
  "env":    {"pm1": 8.2, "pm25": 14.9, "pm10": 22.4, "temp": 24.1, "hum": 58.0, "pres": 1008.2, "gas": 120.0},
  "wind":   {"speed": 3.2, "dir": 240},
  "gps":    {"sats": 10, "fix": true},
  "link":   {"rssi": -61, "latency_ms": 38}
}
```

## Run
Backend:
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
AERIS_CLOUD_URL=https://your-endpoint.example/latest uvicorn app.main:app --port 8000
```
Frontend:
```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (proxies /api to :8000)
```

## What is real and what is not
- Real: the cloud polling path, data validation, the processing pipeline, the SSE stream and the UI.
- Heuristic (labelled as such): hotspot detection is a rolling z-score rule, and forecasts are linear trends over the last 30 readings. They are not trained Random Forest, XGBoost, LSTM or GRU models. The interfaces are ready for those models to be added in `processing.py`.
- Simulated: the drone flight, sensor values and wind in demo mode.
- Flight: the navigation page only shows proposed routes. It never sends flight commands.
