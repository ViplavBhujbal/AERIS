/** Pulls readings from a cloud endpoint. This is the only place network data enters the system. */
import type { RawReading } from './simulator';

const REQUIRED = ['drone', 'env', 'wind', 'gps', 'link'] as const;
const DRONE_KEYS = ['lat', 'lon', 'alt', 'speed', 'battery', 'status'] as const;
const ENV_KEYS = ['pm1', 'pm25', 'pm10', 'temp', 'hum', 'pres', 'gas'] as const;

export function normalize(data: Record<string, any>): RawReading {
  for (const k of REQUIRED) {
    if (!(k in data) || typeof data[k] !== 'object' || data[k] === null) {
      throw new Error(`missing '${k}'`);
    }
  }
  for (const k of DRONE_KEYS) {
    if (!(k in data.drone)) {
      throw new Error(`drone.${k} missing`);
    }
  }
  for (const k of ENV_KEYS) {
    if (!(k in data.env)) {
      throw new Error(`env.${k} missing`);
    }
  }

  return {
    ts: Number(data.ts) || Date.now() / 1000,
    drone: data.drone,
    env: data.env,
    wind: data.wind,
    gps: data.gps,
    link: data.link,
  };
}

export class CloudSource {
  private url: string;
  public status = 'connecting';

  constructor(url: string) {
    this.url = url;
  }

  async fetch(): Promise<RawReading | null> {
    try {
      const response = await globalThis.fetch(this.url, {
        signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const json = (await response.json()) as Record<string, any>;
      const reading = normalize(json);
      this.status = 'connected';
      return reading;
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      this.status = `unavailable (${e.name}: ${e.message})`;
      return null;
    }
  }
}
