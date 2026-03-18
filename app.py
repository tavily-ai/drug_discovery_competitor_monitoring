"""
FastAPI backend — Competitor Intelligence Dossier.
Three parallel Tavily /research calls, merged and streamed via SSE.
"""

import json
import os
import time

import requests as http_requests
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from competitive_intel import API_BASE, RESEARCH_CALLS

load_dotenv()

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _sse(event: dict) -> str:
    return f"data: {json.dumps(event)}\n\n"


def _start_one(cfg: dict, subject: str, api_key: str) -> str | None:
    payload = {
        "input": cfg["prompt"].format(subject=subject),
        "model": "mini",
        "output_schema": cfg["schema"],
        "citation_format": "numbered",
    }
    if cfg["domains"]:
        payload["include_domains"] = cfg["domains"]
    try:
        resp = http_requests.post(
            f"{API_BASE}/research", json=payload,
            headers={"Authorization": f"Bearer {api_key}"}, timeout=60,
        )
        resp.raise_for_status()
        body = resp.json()
        return body.get("request_id") or body.get("id")
    except http_requests.RequestException as e:
        body = e.response.text[:500] if hasattr(e, "response") and e.response is not None else ""
        print(f"[APP] start failed ({cfg['name']}): {e}\n  body: {body}", flush=True)
        return None


@app.get("/api/research/stream")
def stream_research(subject: str = Query(..., min_length=1)):
    api_key = os.environ.get("TAVILY_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="TAVILY_API_KEY not set")

    def generate():
        # Fire all 3 research calls
        jobs = {}
        for cfg in RESEARCH_CALLS:
            rid = _start_one(cfg, subject, api_key)
            if rid:
                jobs[cfg["name"]] = rid
                print(f"[APP] started {cfg['name']}: {rid}", flush=True)

        if not jobs:
            yield _sse({"type": "error", "message": "Failed to start research"})
            return

        yield _sse({"type": "status", "status": "researching", "completed": [], "total": len(jobs), "elapsed": 0})

        headers = {"Authorization": f"Bearer {api_key}"}
        elapsed = 0
        max_wait = 300
        done = {}
        all_sources = []

        while elapsed < max_wait:
            pending = [n for n in jobs if n not in done]
            if not pending:
                break

            for name in pending:
                try:
                    r = http_requests.get(
                        f"{API_BASE}/research/{jobs[name]}",
                        headers=headers, timeout=30,
                    )
                    r.raise_for_status()
                    data = r.json()
                    st = data.get("status")
                    if st == "completed":
                        content = data.get("content", {})
                        done[name] = content if isinstance(content, dict) else {}
                        all_sources.extend(data.get("sources", []))
                        print(f"[APP] {name} done at t={elapsed}s", flush=True)
                    elif st == "failed":
                        done[name] = {}
                        print(f"[APP] {name} failed at t={elapsed}s", flush=True)
                except http_requests.RequestException as e:
                    print(f"[APP] poll error {name} at t={elapsed}s: {e}", flush=True)

            yield _sse({"type": "status", "status": "researching", "completed": list(done.keys()), "total": len(jobs), "elapsed": elapsed})

            if len(done) == len(jobs):
                break
            time.sleep(5)
            elapsed += 5

        # Merge all results into one report
        merged = {"query": subject}
        for result in done.values():
            merged.update(result)
        merged["sources"] = all_sources

        yield _sse({"type": "complete", "report": merged})

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
