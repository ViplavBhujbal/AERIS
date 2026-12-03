import { useMemo, useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts';
import { Battery, Wind, AlertTriangle, Download, Navigation2 } from 'lucide-react';
import Map2D from './Map2D';
import Twin3D from './Twin3D';
import type { Reading } from './types';

const DEMO_CENTER: [number, number] = [45.0, 10.0];
const DEMO_HOTSPOT: [number, number] = [DEMO_CENTER[0] + 0.012, DEMO_CENTER[1] + 0.018];

export interface PageProps { latest: Reading | null; history: Reading[] }

function Card({ title, children, tag }: { title: string; children: React.ReactNode; tag?: string }) {
  return (
    <div className="rounded-xl border border-navy-800 bg-navy-900/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-xs uppercase tracking-wider text-slate-400">{title}</h3>
        {tag && <span className="rounded bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-300">{tag}</span>}
      </div>
      {children}
    </div>
  );
}

function Kpi({ label, value, unit, tone }: { label: string; value: string | number | undefined; unit: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-navy-800 bg-navy-900/60 p-4">
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`mt-1 font-mono text-2xl ${tone ?? 'text-cyanx'}`}>
        {value ?? '—'} <span className="text-sm text-slate-500">{unit}</span>
      </div>
    </div>
  );
}

function pmTone(pm25?: number) {
  if (pm25 === undefined) return undefined;
  if (pm25 >= 35) return 'text-red-400';
  if (pm25 >= 15) return 'text-orange-400';
  if (pm25 >= 10) return 'text-yellow-300';
  return 'text-teal-300';
}

export function Overview({ latest, history }: PageProps) {
  const e = latest?.env;
  const d = latest?.drone;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <Kpi label="PM1.0" value={e?.pm1} unit="µg/m³" />
        <Kpi label="PM2.5" value={e?.pm25} unit="µg/m³" tone={pmTone(e?.pm25)} />
        <Kpi label="PM10" value={e?.pm10} unit="µg/m³" />
        <Kpi label="Temperature" value={e?.temp} unit="°C" />
        <Kpi label="Humidity" value={e?.hum} unit="%" />
        <Kpi label="Pressure" value={e?.pres} unit="hPa" />
        <Kpi label="Gas (MQ135)" value={e?.gas} unit="idx" />
        <Kpi label="Battery" value={d?.battery?.toFixed(1)} unit="%" />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2 h-[360px]">
          <Card title="Drone map">
            <div className="h-[300px]"><Map2D history={history} latest={latest} /></div>
          </Card>
        </div>
        <Card title="Drone status" tag={latest?.source === 'cloud' ? 'CLOUD' : 'SIMULATED'}>
          <dl className="space-y-2 text-sm">
            <Row k="GPS" v={d ? `${d.lat.toFixed(5)}, ${d.lon.toFixed(5)}` : '—'} />
            <Row k="Altitude" v={d ? `${d.alt} m` : '—'} />
            <Row k="Speed" v={d ? `${d.speed} m/s` : '—'} />
            <Row k="Battery" v={d ? `${d.battery.toFixed(1)} %` : '—'} />
            <Row k="Flight status" v={d?.status ?? '—'} />
            <Row k="Satellites" v={latest ? `${latest.gps.sats}` : '—'} />
            <Row k="Wind" v={latest ? `${latest.wind.speed} m/s @ ${latest.wind.dir}°` : '—'} />
          </dl>
          <div className="mt-4 rounded-lg bg-navy-950 p-3 text-xs text-slate-300">
            <div className="mb-1 flex items-center gap-2 text-cyanx"><Navigation2 size={14} /> AI recommendation</div>
            <div className="font-mono">{latest?.analysis.recommendation ?? 'waiting for data'}</div>
            {latest?.analysis.hotspot && (
              <div className="mt-2 flex items-center gap-2 text-red-400"><AlertTriangle size={14} /> Hotspot detected</div>
            )}
          </div>
        </Card>
      </div>
      <Card title="Live PM2.5 trend" tag="MEASURED">
        <TrendChart history={history} />
      </Card>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between border-b border-navy-800 pb-1">
      <dt className="text-slate-400">{k}</dt>
      <dd className="font-mono text-slate-200">{v}</dd>
    </div>
  );
}

function TrendChart({ history }: { history: Reading[] }) {
  const data = history.slice(-120).map((r) => ({ t: new Date(r.ts * 1000).toLocaleTimeString(), pm25: r.env.pm25, pm10: r.env.pm10 }));
  return (
    <div className="h-64">
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid stroke="#101d31" />
          <XAxis dataKey="t" stroke="#64748b" tick={{ fontSize: 10 }} />
          <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
          <Tooltip contentStyle={{ background: '#0a1424', border: '1px solid #101d31' }} />
          <Legend />
          <Line type="monotone" dataKey="pm25" stroke="#22d3ee" dot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="pm10" stroke="#f59e0b" dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Live({ latest, history }: PageProps) {
  const age = latest ? Math.max(0, Date.now() / 1000 - latest.ts) : null;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Data freshness" tag={latest?.source === 'cloud' ? 'CLOUD' : 'SIMULATED'}>
          <div className="font-mono text-2xl text-cyanx">{age === null ? '—' : `${age.toFixed(1)} s`}</div>
          <div className="mt-1 text-xs text-slate-400">since last reading</div>
        </Card>
        <Card title="Connection health">
          <div className="text-sm">Source: <span className="font-mono">{latest?.source ?? '—'}</span></div>
          <div className="mt-1 text-xs text-slate-400">Cloud status: {latest?.cloud_status ?? '—'}</div>
          <div className="mt-1 text-xs text-slate-400">Link RSSI {latest?.link.rssi ?? '—'} dBm · latency {latest?.link.latency_ms ?? '—'} ms</div>
        </Card>
        <Card title="Readings buffered">
          <div className="font-mono text-2xl text-cyanx">{history.length}</div>
        </Card>
      </div>
      <Card title="Sensor readings" tag="MEASURED">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-slate-400">
            <tr><th className="py-2">Sensor</th><th>Measures</th><th>Value</th></tr>
          </thead>
          <tbody className="font-mono">
            <tr className="border-t border-navy-800"><td className="py-2">PMS5003</td><td>PM1.0 / PM2.5 / PM10</td><td>{latest ? `${latest.env.pm1} / ${latest.env.pm25} / ${latest.env.pm10}` : '—'}</td></tr>
            <tr className="border-t border-navy-800"><td className="py-2">MQ135</td><td>Gas index</td><td>{latest?.env.gas ?? '—'}</td></tr>
            <tr className="border-t border-navy-800"><td className="py-2">BME280</td><td>Temp / humidity / pressure</td><td>{latest ? `${latest.env.temp} °C / ${latest.env.hum} % / ${latest.env.pres} hPa` : '—'}</td></tr>
            <tr className="border-t border-navy-800"><td className="py-2">GPS</td><td>Position / fix</td><td>{latest ? `${latest.drone.lat}, ${latest.drone.lon} (${latest.gps.fix ? 'fix' : 'no fix'})` : '—'}</td></tr>
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function Twin({ latest, history }: PageProps) {
  const [mode, setMode] = useState<'2D' | '3D'>('2D');
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {(['2D', '3D'] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`rounded-lg px-4 py-1.5 text-sm ${mode === m ? 'bg-cyanx text-navy-950' : 'border border-navy-800 text-slate-300'}`}
          >
            {m === '2D' ? '2D geographic' : '3D environment'}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-500">
          {latest?.source === 'cloud' ? 'Cloud data' : 'SIMULATED data'} · {history.length} readings
        </span>
      </div>
      <div className="h-[560px] rounded-xl border border-navy-800 bg-navy-900/60 p-2">
        {mode === '2D' ? <Map2D history={history} latest={latest} /> : <Twin3D history={history} latest={latest} />}
      </div>
      <p className="text-xs text-slate-500">The 3D view is a stylised terrain model (react-three-fiber), not a CesiumJS globe.</p>
    </div>
  );
}

export function Analytics({ latest, history }: PageProps) {
  const fc = latest?.analysis.forecast;
  const rows = fc ? [
    { h: '15 min', pm25: fc['15m'].pm25, pm10: fc['15m'].pm10 },
    { h: '30 min', pm25: fc['30m'].pm25, pm10: fc['30m'].pm10 },
    { h: '1 hour', pm25: fc['60m'].pm25, pm10: fc['60m'].pm10 },
  ] : [];
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-200">
        Outputs here are heuristics, not trained ML models. Hotspot detection uses a rolling z-score; forecasts use a linear trend. Random Forest, XGBoost, LSTM and GRU are not yet trained or connected.
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Hotspot detection" tag="HEURISTIC">
          <div className="font-mono text-2xl">{latest?.analysis.hotspot ? 'HOTSPOT' : 'NORMAL'}</div>
          <div className="mt-1 text-xs text-slate-400">z-score {latest?.analysis.z ?? '—'} · {latest?.analysis.method ?? ''}</div>
        </Card>
        <Card title="Predicted PM2.5 / PM10" tag="SIMULATED FORECAST">
          <table className="w-full text-sm font-mono">
            <thead className="text-left text-xs text-slate-400"><tr><th>Horizon</th><th>PM2.5</th><th>PM10</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.h} className="border-t border-navy-800"><td className="py-1">{r.h}</td><td>{r.pm25}</td><td>{r.pm10}</td></tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
      <Card title="Historical vs current vs predicted (PM2.5)" tag="MIXED">
        <AnalyticsChart history={history} latest={latest} />
      </Card>
    </div>
  );
}

function AnalyticsChart({ history, latest }: PageProps) {
  const data = useMemo(() => {
    const past = history.slice(-60).map((r) => ({ t: new Date(r.ts * 1000).toLocaleTimeString(), measured: r.env.pm25 }));
    if (latest?.analysis.forecast) {
      const f = latest.analysis.forecast;
      past.push({ t: '+15m (sim)', predicted: f['15m'].pm25 } as any);
      past.push({ t: '+30m (sim)', predicted: f['30m'].pm25 } as any);
      past.push({ t: '+1h (sim)', predicted: f['60m'].pm25 } as any);
    }
    return past;
  }, [history, latest]);
  return (
    <div className="h-72">
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid stroke="#101d31" />
          <XAxis dataKey="t" stroke="#64748b" tick={{ fontSize: 10 }} />
          <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
          <Tooltip contentStyle={{ background: '#0a1424', border: '1px solid #101d31' }} />
          <Legend />
          <Line dataKey="measured" name="measured" stroke="#22d3ee" dot={false} isAnimationActive={false} />
          <Line dataKey="predicted" name="predicted (simulated)" stroke="#f59e0b" strokeDasharray="4 4" dot={{ r: 3 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function pathD(points: [number, number][]) {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
}

export function Navigation({ latest, history }: PageProps) {
  const [forceHotspot, setForceHotspot] = useState(false);
  const hotspotActive = forceHotspot || !!latest?.analysis.hotspot;
  const W = 400, H = 300, S = 3800;
  const cx = W / 2, cy = H / 2;
  const toXY = (lat: number, lon: number): [number, number] => [cx + (lon - DEMO_CENTER[1]) * S, cy - (lat - DEMO_CENTER[0]) * S];
  const current = history.slice(-80).map((r) => toXY(r.drone.lat, r.drone.lon));
  const survey = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 71) * Math.PI * 2;
    return toXY(DEMO_CENTER[0] + 0.02 * Math.sin(a), DEMO_CENTER[1] + 0.02 * Math.cos(a));
  });
  const adaptive = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 71) * Math.PI * 4;
    const r = 0.02 * (1 - i / 80);
    return toXY(DEMO_HOTSPOT[0] + r * Math.sin(a), DEMO_HOTSPOT[1] + r * Math.cos(a));
  });
  const proposed = hotspotActive ? adaptive : survey;
  const battery = latest?.drone.battery ?? 0;
  const rec = hotspotActive && battery >= 25 ? 'investigate_hotspot' : battery < 25 ? 'return_to_base' : 'continue_survey';

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-200">
        SIMULATION ONLY. Proposed paths are displayed and never sent to a flight controller.
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card title="Current vs proposed flight path" tag="SIMULATED">
            <svg viewBox={`0 0 ${W} ${H}`} className="h-[360px] w-full rounded-lg bg-navy-950">
              <path d={pathD(proposed)} fill="none" stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 4" />
              {current.length > 1 && <path d={pathD(current)} fill="none" stroke="#22d3ee" strokeWidth={2} />}
              <circle cx={cx} cy={cy} r={0} />
              {hotspotActive && <circle cx={toXY(DEMO_HOTSPOT[0], DEMO_HOTSPOT[1])[0]} cy={toXY(DEMO_HOTSPOT[0], DEMO_HOTSPOT[1])[1]} r={14} fill="#ef4444" fillOpacity={0.35} />}
            </svg>
            <div className="mt-2 flex gap-4 text-xs text-slate-400">
              <span><span className="text-cyanx">━</span> current</span>
              <span><span className="text-amber-400">╍</span> proposed</span>
              <span><span className="text-red-400">●</span> hotspot</span>
            </div>
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="AI decision">
            <div className="font-mono text-sm text-cyanx">{rec}</div>
            <div className="mt-2 text-xs text-slate-400">
              {hotspotActive ? 'Route tightened around the hotspot to collect denser samples.' : 'Route follows the regular survey loop.'}
            </div>
            <button
              onClick={() => setForceHotspot((v) => !v)}
              className="mt-3 rounded-lg border border-navy-800 px-3 py-1.5 text-xs text-slate-200 hover:border-cyanx"
            >
              {forceHotspot ? 'Clear simulated hotspot' : 'Simulate hotspot detection'}
            </button>
          </Card>
          <Card title="Inputs">
            <dl className="space-y-2 text-sm">
              <Row k="Battery" v={`${battery.toFixed(1)} %`} />
              <Row k="Wind" v={latest ? `${latest.wind.speed} m/s @ ${latest.wind.dir}°` : '—'} />
              <Row k="PM2.5" v={latest ? `${latest.env.pm25} µg/m³` : '—'} />
              <Row k="Obstacles" v="None reported (no LiDAR connected)" />
            </dl>
          </Card>
          <Card title="Constraints">
            <div className="text-xs text-slate-400 flex items-center gap-2"><Battery size={14} /> Return-to-base below 25 %</div>
            <div className="mt-1 text-xs text-slate-400 flex items-center gap-2"><Wind size={14} /> Weather-aware planning (demo wind only)</div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function History({ history }: PageProps) {
  const [pollutant, setPollutant] = useState<'pm25' | 'pm10' | 'pm1' | 'gas'>('pm25');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const rows = history.filter((r) => {
    const d = new Date(r.ts * 1000).toISOString().slice(0, 10);
    return (!from || d >= from) && (!to || d <= to);
  });
  const exportCsv = () => {
    const header = 'timestamp,source,lat,lon,pm1,pm25,pm10,gas,temp,hum,pres,hotspot';
    const lines = rows.map((r) =>
      [new Date(r.ts * 1000).toISOString(), r.source, r.drone.lat, r.drone.lon, r.env.pm1, r.env.pm25, r.env.pm10, r.env.gas, r.env.temp, r.env.hum, r.env.pres, r.analysis.hotspot].join(','),
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aeris_history.csv';
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-slate-400">Pollutant
          <select value={pollutant} onChange={(e) => setPollutant(e.target.value as any)} className="mt-1 block rounded-lg border border-navy-800 bg-navy-900 px-2 py-1.5 text-sm text-slate-200">
            <option value="pm1">PM1.0</option><option value="pm25">PM2.5</option><option value="pm10">PM10</option><option value="gas">Gas</option>
          </select>
        </label>
        <label className="text-xs text-slate-400">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 block rounded-lg border border-navy-800 bg-navy-900 px-2 py-1.5 text-sm text-slate-200" /></label>
        <label className="text-xs text-slate-400">To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 block rounded-lg border border-navy-800 bg-navy-900 px-2 py-1.5 text-sm text-slate-200" /></label>
        <button onClick={exportCsv} className="ml-auto flex items-center gap-2 rounded-lg bg-cyanx px-3 py-2 text-sm font-medium text-navy-950">
          <Download size={14} /> Export CSV
        </button>
      </div>
      <Card title={`Readings (${rows.length})`} tag="MEASURED + SIMULATED">
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full text-xs font-mono">
            <thead className="sticky top-0 bg-navy-900 text-left text-slate-400"><tr><th className="py-1">Time</th><th>Source</th><th>{pollutant.toUpperCase()}</th><th>Hotspot</th></tr></thead>
            <tbody>
              {rows.slice().reverse().slice(0, 500).map((r) => (
                <tr key={r.ts} className="border-t border-navy-800">
                  <td className="py-1">{new Date(r.ts * 1000).toLocaleString()}</td>
                  <td>{r.source}</td>
                  <td>{(r.env as any)[pollutant]}</td>
                  <td>{r.analysis.hotspot ? <AlertTriangle size={12} className="text-red-400" /> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export function Architecture() {
  const flow = ['Drone + Sensors', 'ESP32 / Companion Computer', 'MQTT / MAVLink', 'Backend (Node.js / Express)', 'Digital Twin', 'AI Analytics', 'Adaptive Navigation', 'Dashboard'];
  const stack = ['PX4 / ArduPilot', 'ROS2', 'Gazebo', 'Express', 'PostgreSQL (planned)', 'React', 'Leaflet', 'react-three-fiber', 'Scikit-learn / TensorFlow / PyTorch (planned)'];
  return (
    <div className="space-y-4">
      <Card title="Data flow">
        <div className="flex flex-wrap items-center gap-2">
          {flow.map((f, i) => (
            <div key={f} className="flex items-center gap-2">
              <div className="rounded-lg border border-cyanx/40 bg-navy-950 px-3 py-2 text-xs text-slate-200">{f}</div>
              {i < flow.length - 1 && <span className="text-cyanx">→</span>}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">Only the backend, cloud and dashboard are implemented here. The hardware links are planned interfaces and are not connected.</p>
      </Card>
      <Card title="Software technologies">
        <div className="flex flex-wrap gap-2">
          {stack.map((s) => <span key={s} className="rounded bg-navy-800 px-2 py-1 text-xs text-slate-300">{s}</span>)}
        </div>
      </Card>
    </div>
  );
}

export function SettingsPage({ latest }: PageProps) {
  const [info, setInfo] = useState<string>('');
  const check = async () => {
    try {
      const r = await fetch('/api/status');
      setInfo(JSON.stringify(await r.json(), null, 2));
    } catch (err) {
      setInfo(`Request failed: ${String(err)}`);
    }
  };
  return (
    <div className="space-y-4">
      <Card title="Data source">
        <p className="text-sm text-slate-300">
          Set <code className="font-mono text-cyanx">AERIS_CLOUD_URL</code> on the backend to pull readings from your cloud endpoint.
          Without it, or if the endpoint fails, the dashboard runs on clearly labelled simulated data.
        </p>
        <p className="mt-2 text-xs text-slate-400">Current source: {latest?.source ?? '—'} · {latest?.cloud_status ?? '—'}</p>
      </Card>
      <Card title="Backend status">
        <button onClick={check} className="rounded-lg bg-cyanx px-3 py-2 text-sm font-medium text-navy-950">Check backend</button>
        {info && <pre className="mt-3 overflow-auto rounded-lg bg-navy-950 p-3 text-xs text-slate-300">{info}</pre>}
      </Card>
    </div>
  );
}
