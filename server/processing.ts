/** Processing pipeline. Hotspot detection and forecasts here are HEURISTICS, not trained ML models. */
import type { RawReading } from './simulator';

const HOTSPOT_PM25 = 35.0;
const Z_THRESHOLD = 2.5;
const HORIZONS = {
  '15m': 15,
  '30m': 30,
  '60m': 60,
} as const;

function round(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

function slope(ys: number[]): number {
  const n = ys.length;
  if (n < 2) return 0.0;
  const xm = (n - 1) / 2;
  const ym = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - xm) * (ys[i] - ym);
    den += (i - xm) ** 2;
  }
  return num / (den || 1.0);
}

export interface AnalysisResult {
  hotspot: boolean;
  z: number;
  forecast: Record<'15m' | '30m' | '60m', { pm25: number; pm10: number }>;
  recommendation: 'continue_survey' | 'investigate_hotspot' | 'return_to_base';
  hotspot_center: [number, number] | null;
  method: string;
}

export class Processor {
  private hist: RawReading[] = [];

  process(reading: RawReading): AnalysisResult {
    this.hist.push(reading);
    if (this.hist.length > 300) {
      this.hist.shift();
    }

    const cur = reading.env.pm25;
    const window = this.hist.slice(-120).map((r) => r.env.pm25);
    const mean = window.reduce((a, b) => a + b, 0) / window.length;
    const variance = window.reduce((a, b) => a + (b - mean) ** 2, 0) / window.length;
    const sd = Math.sqrt(variance) || 1.0;
    const z = (cur - mean) / sd;
    const hotspot = cur >= HOTSPOT_PM25 || (window.length >= 20 && z >= Z_THRESHOLD);

    const recent = this.hist.slice(-30);
    const s25 = slope(recent.map((r) => r.env.pm25));
    const s10 = slope(recent.map((r) => r.env.pm10));
    const pm10Now = reading.env.pm10;

    const forecast = {
      '15m': {
        pm25: round(Math.max(0.0, cur + s25 * HORIZONS['15m']), 1),
        pm10: round(Math.max(0.0, pm10Now + s10 * HORIZONS['15m']), 1),
      },
      '30m': {
        pm25: round(Math.max(0.0, cur + s25 * HORIZONS['30m']), 1),
        pm10: round(Math.max(0.0, pm10Now + s10 * HORIZONS['30m']), 1),
      },
      '60m': {
        pm25: round(Math.max(0.0, cur + s25 * HORIZONS['60m']), 1),
        pm10: round(Math.max(0.0, pm10Now + s10 * HORIZONS['60m']), 1),
      },
    };

    const battery = reading.drone.battery;
    let rec: AnalysisResult['recommendation'];
    if (battery < 25) {
      rec = 'return_to_base';
    } else if (hotspot) {
      rec = 'investigate_hotspot';
    } else {
      rec = 'continue_survey';
    }

    return {
      hotspot,
      z: round(z, 2),
      forecast,
      recommendation: rec,
      hotspot_center: hotspot ? [reading.drone.lat, reading.drone.lon] : null,
      method: 'rolling z-score + linear trend (heuristic, not ML)',
    };
  }
}
