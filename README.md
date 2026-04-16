# Pharma Intelligence

Real-time drug pipeline & competitive intelligence for Big Pharma, powered by [Tavily's Research API](https://docs.tavily.com/documentation/api-reference/endpoint/research). Enter a pharma company, drug candidate, or therapeutic area and get a structured intelligence report covering clinical trials, FDA/EMA regulatory signals, deals, patents, and publications — all backed by cited sources.

Runs **3 parallel research calls** (company overview, pipeline & regulatory, commercial & IP), then merges the results into a single report.

![Demo screenshot](tavily_landscapes_edited_11.webp)

### Demo

[![Watch the demo](https://img.youtube.com/vi/uyn2Ulb5oac/maxresdefault.jpg)](https://www.youtube.com/watch?v=uyn2Ulb5oac)

## Features

- **Structured output** — JSON schemas enforce consistent report sections across runs
- **Parallel research** — all three research calls fire simultaneously for faster results
- **Web app** — React frontend with real-time SSE streaming as each research lane completes
- **CLI** — lightweight terminal interface for quick lookups
- **Source attribution** — every finding links back to its source URL

## Report Sections

| Section | What it covers |
|---|---|
| **Company Overview** | Executive summary, therapeutic focus, stage, valuation |
| **Clinical Trials** | NCT IDs, phases, endpoints, enrollment, status, results |
| **Regulatory Signals** | FDA/EMA approvals, CRLs, designations, PDUFA dates |
| **Science & IP** | Publications, conference posters, patent filings |
| **Deals & Partnerships** | Licensing, M&A, financing, royalty deals |

## Setup

```bash
# Clone the repo
git clone https://github.com/your-org/drug-discovery-competitor-monitoring.git
cd drug-discovery-competitor-monitoring

# Backend
pip install -r requirements.txt
cp .env.example .env
# Add your Tavily API key to .env

# Frontend
cd frontend
npm install
```

Get a Tavily API key at [app.tavily.com](https://app.tavily.com).

## Usage

### Web App

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — API server
uvicorn app:app --reload

# Terminal 2 — Frontend dev server
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and enter a research subject.

### CLI

```bash
python competitive_intel.py "Novo Nordisk GLP-1"
python competitive_intel.py "Keytruda immunotherapy"
python competitive_intel.py "Alzheimer's pipeline"
```

## Tech Stack

| Layer | Technology |
|---|---|
| Research | [Tavily Research API](https://tavily.com) |
| Backend | Python, FastAPI, Uvicorn |
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS |

## Project Structure

```
├── competitive_intel.py   # Prompts, schemas, domain lists, CLI
├── app.py                 # FastAPI backend with SSE streaming
├── requirements.txt
├── frontend/
│   ├── src/App.tsx         # Main UI — search, progress, report
│   ├── src/index.css       # Tailwind + glassmorphism styles
│   ├── vite.config.ts      # Dev server proxy to backend
│   └── public/             # Static assets
└── .env.example            # Template for API keys
```
