/** Simulated drone and sensors. Every value produced here is SIMULATED. */

const CENTER_LAT = 45.0;
const CENTER_LON = 10.0;
const HOTSPOTS: Array<[number, number, number]> = [
  [0.012, 0.018, 1.0],
  [-0.015, -0.01, 0.8],
  [0.004, -0.02, 0.6],
];

function gauss(mean = 0, std = 1): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return mean + std * Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function round(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export interface RawReading {
  ts: number;
  drone: {
    lat: number;
    lon: number;
    alt: number;
    speed: number;
    battery: number;
    status: string;
  };
  env: {
    pm1: number;
    pm25: number;
    pm10: number;
    temp: number;
    hum: number;
    pres: number;
    gas: number;
  };
  wind: {
    speed: number;
    dir: number;
  };
  gps: {
    sats: number;
    fix: boolean;
  };
  link: {
    rssi: number;
    latency_ms: number;
  };
}

export class Simulator {
  private t0: number;

  constructor() {
    this.t0 = Date.now() / 1000;
  }

  read(): RawReading {
    const now = Date.now() / 1000;
    const t = now - this.t0;
    const ang = t * 0.05;
    const r = 0.02;
    const lat = CENTER_LAT + r * Math.sin(ang);
    const lon = CENTER_LON + r * Math.cos(ang);

    let pm25 = 11.0;
    for (const [dl, dn, s] of HOTSPOTS) {
      const d2 = (lat - CENTER_LAT - dl) ** 2 + (lon - CENTER_LON - dn) ** 2;
      pm25 += s * 40 * Math.exp(-d2 / 0.00004);
    }
    pm25 = Math.max(0.0, pm25 + gauss(0, 1.2));
    const pm10 = Math.max(0.0, pm25 * 1.6 + gauss(0, 2));
    const pm1 = Math.max(0.0, pm25 * 0.6 + gauss(0, 1));

    const battery = Math.max(0.0, 100.0 - (t / 60.0) * 0.5);
    const satsChoices = [9, 10, 11, 12];

    return {
      ts: now,
      drone: {
        lat: round(lat, 6),
        lon: round(lon, 6),
        alt: round(30 + 5 * Math.sin(ang * 2), 1),
        speed: round(6 + gauss(0, 0.3), 2),
        battery: round(battery, 2),
        status: battery >= 25 ? 'SURVEY' : 'LOW BATTERY',
      },
      env: {
        pm1: round(pm1, 1),
        pm25: round(pm25, 1),
        pm10: round(pm10, 1),
        temp: round(24 + gauss(0, 0.2), 1),
        hum: round(58 + gauss(0, 0.5), 1),
        pres: round(1008 + gauss(0, 0.2), 1),
        gas: round(120 + (30 * pm25) / 40 + gauss(0, 2), 1),
      },
      wind: {
        speed: round(3 + gauss(0, 0.4), 2),
        dir: Math.round(240 + gauss(0, 5)),
      },
      gps: {
        sats: satsChoices[Math.floor(Math.random() * satsChoices.length)],
        fix: true,
      },
      link: {
        rssi: Math.floor(Math.random() * (-55 - -70 + 1)) - 70,
        latency_ms: Math.floor(Math.random() * (60 - 20 + 1)) + 20,
      },
    };
  }
}
