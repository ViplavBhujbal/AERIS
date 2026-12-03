import asyncio
import json
import os
from collections import deque
from contextlib import asynccontextmanager

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from .cloud import CloudSource
from .processing import Processor
from .simulator import Simulator

CLOUD_URL = os.getenv("AERIS_CLOUD_URL", "").strip()
POLL_SECONDS = float(os.getenv("AERIS_POLL_SECONDS", "1"))

state: dict = {"latest": None, "source": "none", "cloud_status": "not configured"}
history: deque = deque(maxlen=3600)
subscribers: set[asyncio.Queue] = set()
sim = Simulator()
proc = Processor()
cloud = CloudSource(CLOUD_URL) if CLOUD_URL else None


async def pipeline() -> None:
    while True:
        reading = None
        if cloud:
            reading = await cloud.fetch()
            state["cloud_status"] = cloud.status
        if reading is None:
            reading = sim.read()
            source = "simulated"
        else:
            source = "cloud"
        if cloud is None:
            state["cloud_status"] = "not configured (simulated demo)"
        state["source"] = source

        packet = {
            **reading,
            "source": source,
            "cloud_status": state["cloud_status"],
            "analysis": proc.process(reading),
        }
        state["latest"] = packet
        history.append(packet)
        for q in list(subscribers):
            if q.full():
                q.get_nowait()
            q.put_nowait(packet)
        await asyncio.sleep(POLL_SECONDS)


@asynccontextmanager
async def lifespan(app: FastAPI):
    task = asyncio.create_task(pipeline())
    yield
    task.cancel()
    if cloud:
        await cloud.close()


app = FastAPI(title="AERIS backend", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/status")
def status():
    return {
        "source": state["source"],
        "cloud_configured": bool(CLOUD_URL),
        "cloud_status": state["cloud_status"],
        "poll_seconds": POLL_SECONDS,
        "history_size": len(history),
    }


@app.get("/api/latest")
def latest():
    return state["latest"]


@app.get("/api/history")
def get_history(limit: int = Query(300, ge=1, le=3600)):
    return list(history)[-limit:]


@app.get("/api/stream")
async def stream():
    q: asyncio.Queue = asyncio.Queue(maxsize=5)
    subscribers.add(q)

    async def gen():
        try:
            while True:
                packet = await q.get()
                yield f"data: {json.dumps(packet)}\n\n"
        finally:
            subscribers.discard(q)

    return StreamingResponse(gen(), media_type="text/event-stream", headers={"Cache-Control": "no-cache"})
