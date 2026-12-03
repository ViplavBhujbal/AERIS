import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { CloudSource } from './server/cloud';
import { Processor, type AnalysisResult } from './server/processing';
import { Simulator, type RawReading } from './server/simulator';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLOUD_URL = (process.env.AERIS_CLOUD_URL ?? '').trim();
const parsedPoll = Number.parseFloat(process.env.AERIS_POLL_SECONDS ?? '1');
const POLL_SECONDS = Number.isFinite(parsedPoll) && parsedPoll > 0 ? parsedPoll : 1;
const PORT = 3000;
const HOST = '0.0.0.0';

interface Packet extends RawReading {
  source: 'simulated' | 'cloud';
  cloud_status: string;
  analysis: AnalysisResult;
}

const state: {
  latest: Packet | null;
  source: 'none' | 'simulated' | 'cloud';
  cloud_status: string;
} = {
  latest: null,
  source: 'none',
  cloud_status: 'not configured',
};

const history: Packet[] = [];
const subscribers = new Set<Response>();
const sim = new Simulator();
const proc = new Processor();
const cloud = CLOUD_URL ? new CloudSource(CLOUD_URL) : null;

async function tickPipeline(): Promise<void> {
  let reading: RawReading | null = null;
  if (cloud) {
    reading = await cloud.fetch();
    state.cloud_status = cloud.status;
  }

  let source: 'simulated' | 'cloud';
  if (reading === null) {
    reading = sim.read();
    source = 'simulated';
  } else {
    source = 'cloud';
  }

  if (cloud === null) {
    state.cloud_status = 'not configured (simulated demo)';
  }
  state.source = source;

  const packet: Packet = {
    ...reading,
    source,
    cloud_status: state.cloud_status,
    analysis: proc.process(reading),
  };

  state.latest = packet;
  history.push(packet);
  if (history.length > 3600) {
    history.shift();
  }

  const payload = `data: ${JSON.stringify(packet)}\n\n`;
  for (const res of Array.from(subscribers)) {
    try {
      res.write(payload);
    } catch {
      subscribers.delete(res);
    }
  }
}

async function startServer() {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/status', (_req, res) => {
    res.json({
      source: state.source,
      cloud_configured: Boolean(CLOUD_URL),
      cloud_status: state.cloud_status,
      poll_seconds: POLL_SECONDS,
      history_size: history.length,
    });
  });

  app.get('/api/latest', (_req, res) => {
    res.json(state.latest);
  });

  app.get('/api/history', (req, res) => {
    const rawLimit = Number.parseInt(String(req.query.limit ?? '300'), 10);
    const limit = Number.isFinite(rawLimit) ? Math.min(3600, Math.max(1, rawLimit)) : 300;
    res.json(history.slice(-limit));
  });

  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    subscribers.add(res);
    if (state.latest) {
      res.write(`data: ${JSON.stringify(state.latest)}\n\n`);
    }

    req.on('close', () => {
      subscribers.delete(res);
    });
  });

  // Produce initial reading immediately and schedule pipeline loop
  await tickPipeline();
  const timer = setInterval(() => {
    void tickPipeline();
  }, POLL_SECONDS * 1000);
  timer.unref?.();

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`AERIS server listening on http://${HOST}:${PORT}`);
  });
}

void startServer();
