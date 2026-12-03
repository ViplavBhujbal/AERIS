import { useEffect, useState } from 'react';
import { LayoutDashboard, Radio, Box, Brain, Route, History as HistoryIcon, Network, Settings as SettingsIcon, Satellite } from 'lucide-react';
import { useStream } from './useStream';
import { Overview, Live, Twin, Analytics, Navigation, History, Architecture, SettingsPage } from './pages';

const SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'live', label: 'Live Monitoring', icon: Radio },
  { id: 'twin', label: 'Digital Twin', icon: Box },
  { id: 'analytics', label: 'AI Analytics', icon: Brain },
  { id: 'nav', label: 'Adaptive Navigation', icon: Route },
  { id: 'history', label: 'Historical Data', icon: HistoryIcon },
  { id: 'arch', label: 'System Architecture', icon: Network },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

export default function App() {
  const [section, setSection] = useState<SectionId>('overview');
  const { latest, history, connected } = useStream();
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const hotspots = history.filter((r) => r.analysis.hotspot).length;
  const mission = latest?.drone.status ?? 'AWAITING DATA';
  const props = { latest, history };

  const page = {
    overview: <Overview {...props} />,
    live: <Live {...props} />,
    twin: <Twin {...props} />,
    analytics: <Analytics {...props} />,
    nav: <Navigation {...props} />,
    history: <History {...props} />,
    arch: <Architecture />,
    settings: <SettingsPage {...props} />,
  }[section];

  return (
    <div className="flex h-full">
      <aside className="flex w-60 shrink-0 flex-col border-r border-navy-800 bg-navy-900/80">
        <div className="flex items-center gap-2 px-5 py-5">
          <Satellite className="text-cyanx" size={22} />
          <div>
            <div className="font-semibold tracking-wider text-slate-100">AERIS</div>
            <div className="text-[10px] text-slate-500">Environmental Intelligence</div>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const active = section === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSection(s.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active ? 'bg-cyanx/10 text-cyanx' : 'text-slate-400 hover:bg-navy-800 hover:text-slate-200'}`}
              >
                <Icon size={16} /> {s.label}
              </button>
            );
          })}
        </nav>
        <div className="px-5 py-4 text-[10px] text-slate-500">Demo build · no flight commands</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-6 border-b border-navy-800 bg-navy-900/60 px-6 py-3 text-xs">
          <div className="font-semibold text-slate-200">AERIS</div>
          <div><span className="text-slate-500">Mission </span><span className="font-mono text-cyanx">{mission}</span></div>
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${connected ? 'bg-teal-400' : 'bg-red-500'}`} />
            <span className="text-slate-400">{connected ? 'Stream live' : 'Stream offline'}</span>
          </div>
          <div className="text-slate-400">Data: <span className="font-mono">{latest?.source === 'cloud' ? 'CLOUD' : 'SIMULATED'}</span></div>
          <div className="ml-auto flex items-center gap-4">
            <div className="font-mono text-slate-300">{now.toLocaleTimeString()}</div>
            <div className="relative" title="Hotspot events in buffer">
              <span className="text-slate-400">Alerts</span>
              <span className={`ml-1 rounded px-1.5 font-mono ${hotspots ? 'bg-red-500/20 text-red-400' : 'text-slate-500'}`}>{hotspots}</span>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-6">
          <h1 className="mb-4 text-lg font-semibold text-slate-100">{SECTIONS.find((s) => s.id === section)?.label}</h1>
          {page}
        </main>
      </div>
    </div>
  );
}
