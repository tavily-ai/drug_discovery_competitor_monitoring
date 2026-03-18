"""
Competitor Intelligence — three focused research configs merged into one dossier.
"""

import json
import os
import sys
import time

import requests

API_BASE = "https://api.tavily.com"

# ── Domain lists ──────────────────────────────────────────────────────

PIPELINE_DOMAINS = [
    "clinicaltrials.gov",
    "fda.gov",
    "ema.europa.eu",
    "pubmed.ncbi.nlm.nih.gov",
    "endpts.com",
    "statnews.com",
    "fiercebiotech.com",
    "nature.com",
    "nejm.org",
]

COMMERCIAL_DOMAINS = [
    "seekingalpha.com",
    "biopharmadive.com",
    "fiercebiotech.com",
    "patents.google.com",
    "prnewswire.com",
    "businesswire.com",
    "globenewswire.com",
    "sec.gov",
    "reuters.com",
    "bloomberg.com",
    "evaluate.com",
]

# ── Prompts ───────────────────────────────────────────────────────────

OVERVIEW_PROMPT = (
    "Provide a concise executive summary of the pharmaceutical company {subject}. "
    "Include: official legal name, therapeutic focus areas, whether pre-clinical or "
    "commercial-stage, market cap or last known valuation, and the 2-3 most important "
    "recent developments from the last 6 months. Include real URLs for every claim."
)

PIPELINE_PROMPT = (
    "Research the clinical pipeline and regulatory status of {subject}. "
    "Prioritize the most recent data from the last 6 months.\n\n"
    "CLINICAL TRIALS: Find every trial with a meaningful update — enrollment "
    "milestones, data readouts, regulatory holds, phase transitions, terminations. "
    "For each: NCT identifier, drug name (generic + brand), phase, indication, "
    "primary endpoints with instruments and time frames, enrollment, biomarkers, "
    "status, and results summary with efficacy/safety numbers if disclosed.\n\n"
    "REGULATORY: Cover all FDA, EMA, and major-market actions — approvals, CRLs, "
    "breakthrough/fast-track/orphan/RMAT designations, PDUFA dates, AdCom meetings "
    "and votes, label expansions, clinical holds. Include drug, agency, indication, "
    "detail, and date."
)

COMMERCIAL_PROMPT = (
    "Research the business activity and scientific output of {subject}. "
    "Prioritize the last 6 months.\n\n"
    "SCIENCE & IP: Find recent peer-reviewed publications, conference presentations "
    "(ASCO, AAN, APA, ECNP, SNO), and patent filings. Focus on new MOA data, "
    "head-to-head comparisons, novel formulation tech. Include journal/DOI for "
    "publications, application number for patents.\n\n"
    "DEALS: Cover all licensing, co-development, M&A, financing, royalty deals, "
    "and strategic pivots. For each: parties, total value (upfront + milestones + "
    "royalties), assets covered, geographic rights, and rationale."
)

# ── Output schemas ────────────────────────────────────────────────────

OVERVIEW_SCHEMA = {
    "properties": {
        "company_name": {"type": "string", "description": "Official legal name."},
        "summary": {
            "type": "string",
            "description": "2-3 sentence overview: focus areas, stage, valuation, key developments.",
        },
    },
    "required": ["company_name", "summary"],
}

PIPELINE_SCHEMA = {
    "properties": {
        "clinical_trials": {
            "type": "array",
            "description": "Trials with recent updates, most recent first.",
            "items": {
                "type": "object",
                "properties": {
                    "trial_name": {"type": "string", "description": "NCT ID or sponsor trial name."},
                    "drug_name": {"type": "string", "description": "Generic name (brand if approved)."},
                    "phase": {"type": "string", "description": "Phase 1, 1/2, 2, 3, or 4."},
                    "indication": {"type": "string", "description": "Target disease."},
                    "primary_endpoints": {"type": "string", "description": "Endpoints with instruments and time frames."},
                    "enrollment": {"type": "string", "description": "Planned or actual enrollment."},
                    "biomarkers": {"type": "string", "description": "Biomarkers or N/A."},
                    "status": {"type": "string", "description": "recruiting, completed, failed, terminated, etc."},
                    "results_summary": {"type": "string", "description": "Key numbers if disclosed, or N/A."},
                    "date": {"type": "string", "description": "Most recent update (YYYY-MM-DD)."},
                    "source_urls": {"type": "array", "description": "Source URLs.", "items": {"type": "string", "description": "URL."}},
                },
            },
        },
        "regulatory": {
            "type": "array",
            "description": "Regulatory actions, most recent first.",
            "items": {
                "type": "object",
                "properties": {
                    "action": {"type": "string", "description": "Type of action."},
                    "drug_name": {"type": "string", "description": "Drug name."},
                    "agency": {"type": "string", "description": "FDA, EMA, etc."},
                    "indication": {"type": "string", "description": "Indication or population."},
                    "detail": {"type": "string", "description": "Explanation with vote tallies, CRL reasons, etc."},
                    "date": {"type": "string", "description": "Date (YYYY-MM-DD)."},
                    "source_urls": {"type": "array", "description": "Source URLs.", "items": {"type": "string", "description": "URL."}},
                },
            },
        },
    },
    "required": ["clinical_trials", "regulatory"],
}

COMMERCIAL_SCHEMA = {
    "properties": {
        "science_ip": {
            "type": "array",
            "description": "Publications, presentations, and patents.",
            "items": {
                "type": "object",
                "properties": {
                    "title": {"type": "string", "description": "Full title."},
                    "type": {"type": "string", "description": "publication, preprint, poster, patent, etc."},
                    "detail": {"type": "string", "description": "Summary with journal/DOI or patent number."},
                    "date": {"type": "string", "description": "Date (YYYY-MM-DD)."},
                    "source_urls": {"type": "array", "description": "Source URLs.", "items": {"type": "string", "description": "URL."}},
                },
            },
        },
        "deals": {
            "type": "array",
            "description": "Business development from the last 6 months.",
            "items": {
                "type": "object",
                "properties": {
                    "type": {"type": "string", "description": "Deal category."},
                    "parties": {"type": "string", "description": "Parties with roles."},
                    "detail": {"type": "string", "description": "Summary with financials and rationale."},
                    "date": {"type": "string", "description": "Date (YYYY-MM-DD)."},
                    "source_urls": {"type": "array", "description": "Source URLs.", "items": {"type": "string", "description": "URL."}},
                },
            },
        },
    },
    "required": ["science_ip", "deals"],
}

# ── Research call configs ─────────────────────────────────────────────

RESEARCH_CALLS = [
    {"name": "overview",   "prompt": OVERVIEW_PROMPT,   "schema": OVERVIEW_SCHEMA,   "domains": []},
    {"name": "pipeline",   "prompt": PIPELINE_PROMPT,   "schema": PIPELINE_SCHEMA,   "domains": PIPELINE_DOMAINS},
    {"name": "commercial", "prompt": COMMERCIAL_PROMPT, "schema": COMMERCIAL_SCHEMA, "domains": COMMERCIAL_DOMAINS},
]

# ── CLI ───────────────────────────────────────────────────────────────

def get_api_key() -> str:
    key = os.environ.get("TAVILY_API_KEY", "")
    if not key:
        sys.exit("Error: set TAVILY_API_KEY in your environment.")
    return key


def start_research(cfg: dict, subject: str, api_key: str) -> str | None:
    payload = {
        "input": cfg["prompt"].format(subject=subject),
        "model": "mini",
        "output_schema": cfg["schema"],
        "citation_format": "numbered",
    }
    if cfg["domains"]:
        payload["include_domains"] = cfg["domains"]
    resp = requests.post(
        f"{API_BASE}/research", json=payload,
        headers={"Authorization": f"Bearer {api_key}"}, timeout=60,
    )
    resp.raise_for_status()
    body = resp.json()
    return body.get("request_id") or body.get("id")


def poll_all(jobs: dict, api_key: str, interval: int = 5, max_wait: int = 300) -> dict:
    headers = {"Authorization": f"Bearer {api_key}"}
    elapsed = 0
    results = {}
    all_sources = []

    while elapsed < max_wait:
        pending = [n for n, j in jobs.items() if n not in results]
        if not pending:
            break
        for name in pending:
            try:
                r = requests.get(f"{API_BASE}/research/{jobs[name]}", headers=headers, timeout=30)
                r.raise_for_status()
                data = r.json()
                if data.get("status") == "completed":
                    content = data.get("content", {})
                    results[name] = content if isinstance(content, dict) else {}
                    all_sources.extend(data.get("sources", []))
                    print(f"  {name} done ({elapsed}s)")
                elif data.get("status") == "failed":
                    results[name] = {}
                    print(f"  {name} failed ({elapsed}s)")
            except requests.RequestException:
                pass
        if len(results) < len(jobs):
            print(f"  waiting… {len(results)}/{len(jobs)} ({elapsed}s)")
            time.sleep(interval)
            elapsed += interval

    merged = {}
    for r in results.values():
        merged.update(r)
    merged["sources"] = all_sources
    return merged


def main():
    import argparse
    parser = argparse.ArgumentParser(description="Competitor Intelligence Dossier")
    parser.add_argument("subject", help='e.g. "Jazz Pharmaceuticals"')
    args = parser.parse_args()

    api_key = get_api_key()
    print(f"\nResearching: {args.subject}\n")

    jobs = {}
    for cfg in RESEARCH_CALLS:
        rid = start_research(cfg, args.subject, api_key)
        if rid:
            jobs[cfg["name"]] = rid
            print(f"  started {cfg['name']}: {rid}")

    result = poll_all(jobs, api_key)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
