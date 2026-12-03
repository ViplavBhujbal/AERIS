export interface Forecast { pm25: number; pm10: number }

export interface Reading {
  ts: number;
  source: 'simulated' | 'cloud';
  cloud_status: string;
  drone: { lat: number; lon: number; alt: number; speed: number; battery: number; status: string };
  env: { pm1: number; pm25: number; pm10: number; temp: number; hum: number; pres: number; gas: number };
  wind: { speed: number; dir: number };
  gps: { sats: number; fix: boolean };
  link: { rssi: number; latency_ms: number };
  analysis: {
    hotspot: boolean;
    z: number;
    forecast: Record<'15m' | '30m' | '60m', Forecast>;
    recommendation: 'continue_survey' | 'investigate_hotspot' | 'return_to_base';
    hotspot_center: [number, number] | null;
    method: string;
  };
}
