"""Pulls readings from a cloud endpoint. This is the only place network data enters the system."""
import httpx

REQUIRED = ("drone", "env", "wind", "gps", "link")
DRONE_KEYS = ("lat", "lon", "alt", "speed", "battery", "status")
ENV_KEYS = ("pm1", "pm25", "pm10", "temp", "hum", "pres", "gas")


def normalize(data: dict) -> dict:
    """Validate the cloud payload against the expected schema. Raises ValueError if it does not match."""
    for k in REQUIRED:
        if k not in data:
            raise ValueError(f"missing '{k}'")
    for k in DRONE_KEYS:
        if k not in data["drone"]:
            raise ValueError(f"drone.{k} missing")
    for k in ENV_KEYS:
        if k not in data["env"]:
            raise ValueError(f"env.{k} missing")
    return {
        "ts": float(data.get("ts") or 0) or __import__("time").time(),
        "drone": data["drone"],
        "env": data["env"],
        "wind": data["wind"],
        "gps": data["gps"],
        "link": data["link"],
    }


class CloudSource:
    def __init__(self, url: str) -> None:
        self.url = url
        self.client = httpx.AsyncClient(timeout=3.0)
        self.status = "connecting"

    async def fetch(self) -> dict | None:
        try:
            r = await self.client.get(self.url)
            r.raise_for_status()
            reading = normalize(r.json())
            self.status = "connected"
            return reading
        except Exception as exc:  # network, HTTP, JSON or schema error
            self.status = f"unavailable ({type(exc).__name__}: {exc})"
            return None

    async def close(self) -> None:
        await self.client.aclose()
