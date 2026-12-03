"""Processing pipeline. Hotspot detection and forecasts here are HEURISTICS, not trained ML models."""
import statistics
from collections import deque

HOTSPOT_PM25 = 35.0
Z_THRESHOLD = 2.5
HORIZONS = {"15m": 15, "30m": 30, "60m": 60}  # 1 reading = 1 simulated minute in this demo


def _slope(ys: list[float]) -> float:
    n = len(ys)
    if n < 2:
        return 0.0
    xm = (n - 1) / 2
    ym = sum(ys) / n
    num = sum((i - xm) * (y - ym) for i, y in enumerate(ys))
    den = sum((i - xm) ** 2 for i in range(n)) or 1.0
    return num / den


class Processor:
    def __init__(self) -> None:
        self.hist: deque = deque(maxlen=300)

    def process(self, reading: dict) -> dict:
        self.hist.append(reading)
        cur = reading["env"]["pm25"]
        window = [r["env"]["pm25"] for r in list(self.hist)[-120:]]
        mean = statistics.fmean(window)
        sd = statistics.pstdev(window) or 1.0
        z = (cur - mean) / sd
        hotspot = cur >= HOTSPOT_PM25 or (len(window) >= 20 and z >= Z_THRESHOLD)

        recent = list(self.hist)[-30:]
        s25 = _slope([r["env"]["pm25"] for r in recent])
        s10 = _slope([r["env"]["pm10"] for r in recent])
        pm10_now = reading["env"]["pm10"]
        forecast = {
            k: {
                "pm25": round(max(0.0, cur + s25 * m), 1),
                "pm10": round(max(0.0, pm10_now + s10 * m), 1),
            }
            for k, m in HORIZONS.items()
        }

        battery = reading["drone"]["battery"]
        if battery < 25:
            rec = "return_to_base"
        elif hotspot:
            rec = "investigate_hotspot"
        else:
            rec = "continue_survey"

        return {
            "hotspot": hotspot,
            "z": round(z, 2),
            "forecast": forecast,
            "recommendation": rec,
            "hotspot_center": [reading["drone"]["lat"], reading["drone"]["lon"]] if hotspot else None,
            "method": "rolling z-score + linear trend (heuristic, not ML)",
        }
