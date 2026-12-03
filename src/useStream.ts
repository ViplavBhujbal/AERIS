import { useEffect, useState } from 'react';
import type { Reading } from './types';

/** Live SSE stream from the backend, with an initial backfill of recent history. */
export function useStream() {
  const [latest, setLatest] = useState<Reading | null>(null);
  const [history, setHistory] = useState<Reading[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch('/api/history?limit=300')
      .then((r) => r.json())
      .then((rows: Reading[]) => {
        if (alive && Array.isArray(rows)) {
          setHistory(rows);
          if (rows.length > 0) setLatest(rows[rows.length - 1]);
        }
      })
      .catch(() => {});

    const es = new EventSource('/api/stream');
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = (e) => {
      const r = JSON.parse(e.data) as Reading;
      setLatest(r);
      setHistory((h) => [...h.slice(-299), r]);
    };
    return () => {
      alive = false;
      es.close();
    };
  }, []);

  return { latest, history, connected };
}
