"""Simulated drone and sensors. Every value produced here is SIMULATED."""
import math
import random
import time

# Neutral demo area (not tied to a real city).
CENTER_LAT, CENTER_LON = 45.0, 10.0
# Hotspots as (dlat, dlon, strength) offsets from the centre.
HOTSPOTS = [(0.012, 0.018, 1.0), (-0.015, -0.010, 0.8), (0.004, -0.020, 0.6)]


class Simulator:
    def __init__(self) -> None:
        self.t0 = time.time()

    def read(self) -> dict:
        t = time.time() - self.t0
        ang = t * 0.05
        r = 0.02
        lat = CENTER_LAT + r * math.sin(ang)
        lon = CENTER_LON + r * math.cos(ang)

        pm25 = 11.0
        for dl, dn, s in HOTSPOTS:
            d2 = (lat - CENTER_LAT - dl) ** 2 + (lon - CENTER_LON - dn) ** 2
            pm25 += s * 40 * math.exp(-d2 / 0.00004)
        pm25 = max(0.0, pm25 + random.gauss(0, 1.2))
        pm10 = max(0.0, pm25 * 1.6 + random.gauss(0, 2))
        pm1 = max(0.0, pm25 * 0.6 + random.gauss(0, 1))

        battery = max(0.0, 100.0 - (t / 60.0) * 0.5)
        return {
            "ts": time.time(),
            "drone": {
                "lat": round(lat, 6),
                "lon": round(lon, 6),
                "alt": round(30 + 5 * math.sin(ang * 2), 1),
                "speed": round(6 + random.gauss(0, 0.3), 2),
                "battery": round(battery, 2),
                "status": "SURVEY" if battery >= 25 else "LOW BATTERY",
            },
            "env": {
                "pm1": round(pm1, 1),
                "pm25": round(pm25, 1),
                "pm10": round(pm10, 1),
                "temp": round(24 + random.gauss(0, 0.2), 1),
                "hum": round(58 + random.gauss(0, 0.5), 1),
                "pres": round(1008 + random.gauss(0, 0.2), 1),
                "gas": round(120 + 30 * pm25 / 40 + random.gauss(0, 2), 1),
            },
            "wind": {"speed": round(3 + random.gauss(0, 0.4), 2), "dir": round(240 + random.gauss(0, 5))},
            "gps": {"sats": random.choice([9, 10, 11, 12]), "fix": True},
            "link": {"rssi": random.randint(-70, -55), "latency_ms": random.randint(20, 60)},
        }
