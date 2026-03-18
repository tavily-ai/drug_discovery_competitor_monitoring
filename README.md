# Drug discovery Competitive Intelligence — Tavily Research

Automated competitive intelligence research for drug discovery using [Tavily's Research API](https://docs.tavily.com/documentation/api-reference/endpoint/research) with structured output.

Fires **5 parallel mini research calls** — one per intelligence category — then merges results into a single report.

## Setup

```bash
pip install -r requirements.txt
export TAVILY_API_KEY="tvly-your-key"
```

## Usage

```bash
# Full 5-lane parallel scan
python competitive_intel.py "ALKS 2680 narcolepsy"

# Research a competitor
python competitive_intel.py "Teva Pharmaceuticals schizophrenia pipeline"

# Research a therapeutic target
python competitive_intel.py "orexin-2 receptor agonist competitive landscape"

# Run only specific lanes
python competitive_intel.py "ALKS 2680" --lanes clinical_trials regulatory

# Get raw JSON for downstream processing
python competitive_intel.py "ALKS 2680 narcolepsy" --json
```

## Research Lanes

Each lane runs as a separate Tavily mini research call, all in parallel:

| Lane | Focus | Priority Sources |
|---|---|---|
| `clinical_trials` | Trial starts, readouts, endpoints, delays, failures | clinicaltrials.gov, fda.gov, PubMed, biopharma news |
| `regulatory` | Approvals, CRLs, BTD, fast track, label changes, safety | fda.gov, ema.europa.eu, biopharma news |
| `deals` | Licensing, partnerships, M&A, financing | Company IR, SEC filings, biopharma news |
| `patents_ip` | Patent filings, grants, IPR, PTAB, expirations | patents.google.com, uspto.gov |
| `publications` | Papers, conference abstracts, new targets, preclinical | PubMed, Nature, Science, NEJM, The Lancet |

## Output

The merged report includes:

| Section | Description |
|---|---|
| **Key Developments** | Grouped by lane — pipeline, regulatory, deals, patents, publications |
| **Notable Competitors** | Deduplicated across all lanes |
| **Open Questions** | Signals to monitor going forward |
| **Sources** | Deduplicated links from all lanes |

Each finding is tagged with `category`, `source_type`, `confidence`, and `date_reported`.
