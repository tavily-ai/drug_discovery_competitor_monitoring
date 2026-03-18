import { useState, useCallback, useRef, useEffect } from "react";
import {
  Search,
  ArrowRight,
  ChevronLeft,
  ChevronDown,
  ExternalLink,
  Loader2,
  Beaker,
  Shield,
  BookOpen,
  Handshake,
  Check,
  Building2,
  FlaskConical,
  Briefcase,
} from "lucide-react";

/* ─── Types ─────────────────────────────────────────────────────────── */

interface Trial {
  trial_name?: string;
  drug_name?: string;
  phase?: string;
  indication?: string;
  primary_endpoints?: string;
  enrollment?: string;
  biomarkers?: string;
  status?: string;
  results_summary?: string;
  date?: string;
  source_urls?: string[];
}

interface Regulatory {
  action?: string;
  drug_name?: string;
  agency?: string;
  indication?: string;
  detail?: string;
  date?: string;
  source_urls?: string[];
}

interface ScienceIP {
  title?: string;
  type?: string;
  detail?: string;
  date?: string;
  source_urls?: string[];
}

interface Deal {
  type?: string;
  parties?: string;
  detail?: string;
  date?: string;
  source_urls?: string[];
}

interface Source { url: string; title: string }

interface Report {
  query: string;
  company_name?: string;
  summary?: string;
  clinical_trials?: Trial[];
  regulatory?: Regulatory[];
  science_ip?: ScienceIP[];
  deals?: Deal[];
  sources?: Source[];
}

type Phase = "search" | "loading" | "report" | "error";

/* ─── Constants ─────────────────────────────────────────────────────── */

const EXAMPLES = [
  "Jazz Pharmaceuticals",
  "Takeda orexin program",
  "Harmony Biosciences",
];

function host(url: string) {
  try { return new URL(url).hostname; } catch { return url; }
}

function SourcePills({ urls }: { urls?: string[] }) {
  if (!urls || urls.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {urls.map((u, i) => (
        <a key={i} href={u} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full"
          style={{ background: "var(--color-black-5)", color: "var(--color-primary-blue)" }}>
          <ExternalLink className="w-2.5 h-2.5" />{host(u)}
        </a>
      ))}
    </div>
  );
}

const STATUS_COLOR: Record<string, string> = {
  recruiting: "#2677FF",
  completed: "#22C55E",
  "results reported": "#22C55E",
  failed: "#EF4444",
  delayed: "#F97316",
};

/* ─── Collapsible Section ────────────────────────────────────────────── */

function Section({ title, icon: Icon, count, children, defaultOpen = true }: {
  title: string;
  icon: typeof Beaker;
  count: number;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (count === 0) return null;

  return (
    <section className="mb-8">
      <button onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2.5 pb-2.5 mb-3 cursor-pointer bg-transparent border-none text-left"
        style={{ borderBottom: "1px solid var(--color-black-10)" }}>
        <Icon className="w-4 h-4" style={{ color: "var(--color-black-40)" }} />
        <h2 className="text-base font-semibold flex-1" style={{ color: "var(--color-black)" }}>
          {title} <span className="font-normal text-xs" style={{ color: "var(--color-black-40)" }}>({count})</span>
        </h2>
        <ChevronDown className="w-4 h-4 transition-transform" style={{ color: "var(--color-black-40)", transform: open ? "rotate(180deg)" : "rotate(0)" }} />
      </button>
      {open && children}
    </section>
  );
}

/* ─── App ───────────────────────────────────────────────────────────── */

export default function App() {
  const [phase, setPhase] = useState<Phase>("search");
  const [subject, setSubject] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [appeared, setAppeared] = useState(false);
  const [progress, setProgress] = useState<{ completed: string[]; total: number; elapsed: number }>({ completed: [], total: 3, elapsed: 0 });
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => { setTimeout(() => setAppeared(true), 80); }, []);

  const run = useCallback(() => {
    const q = subject.trim();
    if (!q) return;
    setPhase("loading"); setReport(null); setError("");
    setProgress({ completed: [], total: 3, elapsed: 0 });
    const es = new EventSource(`/api/research/stream?subject=${encodeURIComponent(q)}`);
    esRef.current = es;
    es.onmessage = (e) => {
      const d = JSON.parse(e.data);
      if (d.type === "complete") { setReport(d.report); setPhase("report"); es.close(); }
      else if (d.type === "error") { setError(d.message || "Failed"); setPhase("error"); es.close(); }
      else if (d.type === "status") { setProgress({ completed: d.completed || [], total: d.total || 3, elapsed: d.elapsed || 0 }); }
    };
    es.onerror = () => { setError("Connection lost."); setPhase("error"); es.close(); };
  }, [subject]);

  const reset = useCallback(() => {
    esRef.current?.close();
    setPhase("search"); setSubject(""); setReport(null); setError("");
  }, []);

  /* ── Search ─────────────────────────────────────────────────────────── */

  if (phase === "search") {
    return (
      <div className="min-h-screen-dvh relative" style={{ background: "var(--color-background)" }}>
        <div className="fixed inset-0 pointer-events-none">
          <img src="/background.webp" alt="" className="w-full h-full object-cover" style={{ opacity: 0.5 }} />
          <div className="absolute top-0 inset-x-0 h-1/2" style={{ background: "linear-gradient(to bottom, var(--color-background) 0%, var(--color-background) 20%, transparent 100%)" }} />
          <div className="absolute bottom-0 inset-x-0 h-1/3" style={{ background: "linear-gradient(to top, var(--color-background) 0%, transparent 100%)" }} />
        </div>
        <div className="relative flex flex-col items-center justify-center min-h-screen-dvh px-4 py-12"
          style={{ opacity: appeared ? 1 : 0, transform: appeared ? "translateY(0)" : "translateY(20px)", transition: "opacity 0.6s cubic-bezier(0.4,0,0.2,1), transform 0.6s cubic-bezier(0.4,0,0.2,1)" }}>
          <img src="/logo.svg" alt="Tavily" className="h-7 mb-8 opacity-80" />
          <h1 className="text-center mb-3" style={{ color: "var(--color-black)" }}>Competitor Monitor</h1>
          <p className="text-center text-sm sm:text-base mb-10 max-w-md" style={{ color: "var(--color-black-60)" }}>
            Enter a competitor name to get a full intelligence dossier
          </p>
          <div className="w-full max-w-lg glass rounded-[18px] p-5 sm:p-7">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--color-black-40)" }} />
              <input type="text" value={subject}
                onChange={(e) => setSubject(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && run()}
                placeholder="Competitor name or drug program…"
                className="w-full pl-10 pr-4 py-3 rounded-[12px] border-none outline-none text-sm placeholder-dark"
                style={{ background: "var(--color-black-5)", color: "var(--color-black)", minHeight: 44 }} />
            </div>
            <div className="flex flex-wrap gap-2 mb-5">
              {EXAMPLES.map((ex) => (
                <button key={ex} onClick={() => setSubject(ex)}
                  className="px-3 py-1.5 rounded-full text-xs cursor-pointer transition-all"
                  style={{ background: subject === ex ? "var(--color-beige)" : "var(--color-black-5)", color: subject === ex ? "var(--color-black)" : "var(--color-black-60)", border: "none" }}>
                  {ex}
                </button>
              ))}
            </div>
            <button onClick={run} disabled={!subject.trim()}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-sm font-medium transition-all cursor-pointer"
              style={{ background: subject.trim() ? "var(--color-black)" : "var(--color-black-20)", color: subject.trim() ? "var(--color-white)" : "var(--color-black-40)", border: "none" }}>
              Run Scan <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-8 text-xs" style={{ color: "var(--color-black-40)" }}>Powered by Tavily Research API</p>
        </div>
      </div>
    );
  }

  /* ── Loading ────────────────────────────────────────────────────────── */

  if (phase === "loading" || phase === "error") {
    const streams = [
      { key: "overview",   icon: Building2,    label: "Company Overview" },
      { key: "pipeline",   icon: FlaskConical,  label: "Pipeline & Regulatory" },
      { key: "commercial", icon: Briefcase,     label: "Deals, Science & IP" },
    ];

    return (
      <div className="min-h-screen-dvh relative" style={{ background: "var(--color-background)" }}>
        <div className="fixed inset-0 pointer-events-none">
          <img src="/background.webp" alt="" className="w-full h-full object-cover" style={{ opacity: 0.3 }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, var(--color-background) 0%, rgba(254,252,245,0.85) 50%, var(--color-background) 100%)" }} />
        </div>
        <div className="relative flex flex-col items-center justify-center min-h-screen-dvh px-4 py-12">
          <img src="/logo.svg" alt="Tavily" className="h-6 mb-8 opacity-60" />

          {phase === "error" ? (
            <>
              <h2 className="text-xl font-semibold mb-2" style={{ color: "var(--color-black)" }}>Something went wrong</h2>
              <p className="text-sm mb-6 max-w-md text-center" style={{ color: "var(--color-black-60)" }}>{error}</p>
              <button onClick={reset} className="btn-primary flex items-center gap-2">
                <ChevronLeft className="w-4 h-4" /> Try Again
              </button>
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold mb-1" style={{ color: "var(--color-black)" }}>Building dossier</h2>
              <p className="text-sm mb-8" style={{ color: "var(--color-black-60)" }}>{subject}</p>

              <div className="w-full max-w-sm glass rounded-[16px] p-5 space-y-3">
                {streams.map(({ key, icon: Icon, label }) => {
                  const done = progress.completed.includes(key);
                  return (
                    <div key={key} className="flex items-center gap-3 transition-opacity" style={{ opacity: done ? 1 : 0.6 }}>
                      <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-all"
                        style={{ background: done ? "var(--color-primary-blue)" : "var(--color-black-5)" }}>
                        {done
                          ? <Check className="w-3.5 h-3.5" style={{ color: "var(--color-white)" }} />
                          : <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: "var(--color-black-40)" }} />
                        }
                      </div>
                      <Icon className="w-4 h-4 flex-shrink-0" style={{ color: done ? "var(--color-primary-blue)" : "var(--color-black-40)" }} />
                      <span className="text-sm" style={{ color: done ? "var(--color-black)" : "var(--color-black-40)" }}>{label}</span>
                    </div>
                  );
                })}
              </div>

              <p className="mt-6 text-xs tabular-nums" style={{ color: "var(--color-black-40)" }}>
                {progress.completed.length}/{progress.total} complete · {progress.elapsed}s
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  /* ── Report ─────────────────────────────────────────────────────────── */

  if (phase === "report" && report) {
    const trials = report.clinical_trials || [];
    const reg = report.regulatory || [];
    const sci = report.science_ip || [];
    const deals = report.deals || [];
    const sources = report.sources || [];

    return (
      <div className="min-h-screen" style={{ background: "var(--color-background)" }}>
        <header className="sticky top-0 z-30 px-4 sm:px-6 py-3 flex items-center justify-between"
          style={{ background: "rgba(254,252,245,0.85)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", borderBottom: "1px solid var(--color-black-10)" }}>
          <button onClick={reset} className="flex items-center gap-1.5 text-sm cursor-pointer bg-transparent border-none" style={{ color: "var(--color-black-60)" }}>
            <ChevronLeft className="w-4 h-4" /> New Search
          </button>
          <img src="/logo.svg" alt="Tavily" className="h-5" />
        </header>

        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <p className="text-xs font-medium tracking-wider uppercase mb-2" style={{ color: "var(--color-primary-blue)" }}>Competitor Dossier</p>
          <h1 className="text-2xl sm:text-3xl font-semibold mb-2" style={{ color: "var(--color-black)", letterSpacing: "-0.5px" }}>
            {report.company_name || report.query}
          </h1>
          {report.summary && (
            <p className="text-sm leading-relaxed mb-8" style={{ color: "var(--color-black-60)" }}>{report.summary}</p>
          )}

          {/* ── Clinical Trials ───────────────────────────────────── */}
          <Section title="Clinical Trials" icon={Beaker} count={trials.length}>
            <div className="space-y-2">
              {trials.map((t, i) => {
                const sc = STATUS_COLOR[(t.status || "").toLowerCase()] || "var(--color-black-40)";
                return (
                  <div key={i} className="rounded-[12px] p-4" style={{ background: "var(--color-white)", border: "1px solid var(--color-black-10)" }}>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div>
                        <span className="text-sm font-semibold" style={{ color: "var(--color-black)" }}>{t.drug_name}</span>
                        {t.phase && <span className="text-xs ml-2 px-2 py-0.5 rounded-full" style={{ background: "var(--color-black-5)", color: "var(--color-black-60)" }}>{t.phase}</span>}
                      </div>
                      {t.status && (
                        <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full flex-shrink-0" style={{ background: `${sc}18`, color: sc }}>{t.status}</span>
                      )}
                    </div>
                    {t.indication && <p className="text-xs mb-2" style={{ color: "var(--color-primary-blue)" }}>{t.indication}</p>}

                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mb-2" style={{ color: "var(--color-black-60)" }}>
                      {t.primary_endpoints && t.primary_endpoints !== "N/A" && (
                        <div className="col-span-2"><span className="font-medium" style={{ color: "var(--color-black-40)" }}>Endpoints:</span> {t.primary_endpoints}</div>
                      )}
                      {t.enrollment && t.enrollment !== "N/A" && (
                        <div><span className="font-medium" style={{ color: "var(--color-black-40)" }}>Enrollment:</span> {t.enrollment}</div>
                      )}
                      {t.biomarkers && t.biomarkers !== "N/A" && (
                        <div><span className="font-medium" style={{ color: "var(--color-black-40)" }}>Biomarkers:</span> {t.biomarkers}</div>
                      )}
                      {t.trial_name && (
                        <div><span className="font-medium" style={{ color: "var(--color-black-40)" }}>Trial:</span> {t.trial_name}</div>
                      )}
                      {t.date && (
                        <div><span className="font-medium" style={{ color: "var(--color-black-40)" }}>Updated:</span> {t.date}</div>
                      )}
                    </div>

                    {t.results_summary && t.results_summary !== "N/A" && (
                      <p className="text-xs leading-relaxed p-2 rounded-lg mb-1" style={{ background: "var(--color-black-5)", color: "var(--color-black-60)" }}>
                        {t.results_summary}
                      </p>
                    )}
                    <SourcePills urls={t.source_urls} />
                  </div>
                );
              })}
            </div>
          </Section>

          {/* ── Regulatory ────────────────────────────────────────── */}
          <Section title="Regulatory Signals" icon={Shield} count={reg.length}>
            <div className="space-y-2">
              {reg.map((r, i) => (
                <div key={i} className="rounded-[12px] p-4" style={{ background: "var(--color-white)", border: "1px solid var(--color-black-10)" }}>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold" style={{ color: "var(--color-black)" }}>{r.action}</span>
                    {r.agency && <span className="text-[10px] px-2 py-0.5 rounded-full flex-shrink-0" style={{ background: "var(--color-black-5)", color: "var(--color-black-40)" }}>{r.agency}</span>}
                  </div>
                  <div className="text-xs mb-1" style={{ color: "var(--color-primary-blue)" }}>
                    {[r.drug_name, r.indication].filter(Boolean).join(" — ")}
                  </div>
                  {r.detail && <p className="text-xs leading-relaxed" style={{ color: "var(--color-black-60)" }}>{r.detail}</p>}
                  {r.date && <p className="text-[11px] mt-1" style={{ color: "var(--color-black-40)" }}>{r.date}</p>}
                  <SourcePills urls={r.source_urls} />
                </div>
              ))}
            </div>
          </Section>

          {/* ── Science & IP ──────────────────────────────────────── */}
          <Section title="Science & IP" icon={BookOpen} count={sci.length}>
            <div className="space-y-2">
              {sci.map((s, i) => (
                <div key={i} className="rounded-[12px] p-4" style={{ background: "var(--color-white)", border: "1px solid var(--color-black-10)" }}>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold" style={{ color: "var(--color-black)" }}>{s.title}</span>
                    {s.type && <span className="text-[10px] px-2 py-0.5 rounded-full flex-shrink-0" style={{ background: "var(--color-black-5)", color: "var(--color-black-40)" }}>{s.type}</span>}
                  </div>
                  {s.detail && <p className="text-xs leading-relaxed" style={{ color: "var(--color-black-60)" }}>{s.detail}</p>}
                  {s.date && <p className="text-[11px] mt-1" style={{ color: "var(--color-black-40)" }}>{s.date}</p>}
                  <SourcePills urls={s.source_urls} />
                </div>
              ))}
            </div>
          </Section>

          {/* ── Deals ─────────────────────────────────────────────── */}
          <Section title="Deals & Partnerships" icon={Handshake} count={deals.length}>
            <div className="space-y-2">
              {deals.map((d, i) => (
                <div key={i} className="rounded-[12px] p-4" style={{ background: "var(--color-white)", border: "1px solid var(--color-black-10)" }}>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold" style={{ color: "var(--color-black)" }}>{d.parties}</span>
                    {d.type && <span className="text-[10px] px-2 py-0.5 rounded-full flex-shrink-0" style={{ background: "var(--color-black-5)", color: "var(--color-black-40)" }}>{d.type}</span>}
                  </div>
                  {d.detail && <p className="text-xs leading-relaxed" style={{ color: "var(--color-black-60)" }}>{d.detail}</p>}
                  {d.date && <p className="text-[11px] mt-1" style={{ color: "var(--color-black-40)" }}>{d.date}</p>}
                  <SourcePills urls={d.source_urls} />
                </div>
              ))}
            </div>
          </Section>

          {/* ── All Sources (collapsed) ───────────────────────────── */}
          {sources.length > 0 && (
            <Section title="All Sources" icon={ExternalLink} count={sources.length} defaultOpen={false}>
              <div className="grid gap-2 sm:grid-cols-2">
                {sources.map((s, i) => (
                  <a key={i} href={s.url} target="_blank" rel="noopener noreferrer"
                    className="block p-2.5 rounded-[10px] transition-all"
                    style={{ background: "var(--color-white)", border: "1px solid var(--color-black-10)" }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--color-primary-blue)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--color-black-10)"; }}>
                    <div className="text-sm line-clamp-1" style={{ color: "var(--color-primary-blue)" }}>{s.title || host(s.url)}</div>
                    <div className="text-[11px] mt-0.5 truncate" style={{ color: "var(--color-black-40)" }}>{host(s.url)}</div>
                  </a>
                ))}
              </div>
            </Section>
          )}

          <div className="text-center py-6 text-xs" style={{ color: "var(--color-black-40)", borderTop: "1px solid var(--color-black-10)" }}>
            Powered by Tavily Research API
          </div>
        </div>
      </div>
    );
  }

  return null;
}
