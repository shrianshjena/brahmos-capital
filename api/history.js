export const config = { runtime: "edge" };

// Entry prices (March 2025 purchase) and share counts for all 25 positions, matching STOCKS in App.jsx
const PORTFOLIO = [
  { ticker:"HAL",        sym:"HAL.NS",        entry:3200, shares:50 },
  { ticker:"BEL",        sym:"BEL.NS",        entry:310, shares:500 },
  { ticker:"MAZDOCK",    sym:"MAZDOCK.NS",    entry:1800, shares:80 },
  { ticker:"COCHINSHIP", sym:"COCHINSHIP.NS", entry:1100, shares:120 },
  { ticker:"GRSE",       sym:"GRSE.NS",       entry:1900, shares:60 },
  { ticker:"BDL",        sym:"BDL.NS",        entry:900, shares:150 },
  { ticker:"DATAPATTNS", sym:"DATAPATTNS.NS", entry:2500, shares:30 },
  { ticker:"PARAS",      sym:"PARAS.NS",      entry:500, shares:200 },
  { ticker:"ZENTEC",     sym:"ZENTEC.NS",     entry:900, shares:100 },
  { ticker:"SOLARINDS",  sym:"SOLARINDS.NS",  entry:10500, shares:15 },
  { ticker:"MTAR",       sym:"MTARTECH.NS",   entry:1600, shares:60 },
  { ticker:"BHARATFORG", sym:"BHARATFORG.NS", entry:1250, shares:100 },
  { ticker:"ASTRAMICRO", sym:"ASTRAMICRO.NS", entry:660, shares:180 },
  { ticker:"BEML",       sym:"BEML.NS",       entry:1100, shares:100 },
  { ticker:"APOLLOMICRO",sym:"APOLLO.NS",     entry:165, shares:500 },
  { ticker:"MIDHANI",    sym:"MIDHANI.NS",    entry:280, shares:250 },
  { ticker:"IDEAFORGE",  sym:"IDEAFORGE.NS",  entry:310, shares:300 },
  { ticker:"PREMEXPLN",  sym:"PREMEXPLN.NS",  entry:320, shares:400 },
  { ticker:"UNIMECH",    sym:"UNIMECH.NS",    entry:560, shares:350 },
  { ticker:"PTCIND",     sym:"PTCIL.NS",      entry:9500, shares:20 },
  { ticker:"DCXINDIA",   sym:"DCXINDIA.NS",   entry:150, shares:800 },
  { ticker:"DYNAMATECH", sym:"DYNAMATECH.NS", entry:3800, shares:30 },
  { ticker:"AVANTEL",    sym:"AVANTEL.NS",    entry:95, shares:600 },
  { ticker:"AXISCADES",  sym:"AXISCADES.NS",  entry:450, shares:250 },
  { ticker:"CYIENTDLM",  sym:"CYIENTDLM.NS",  entry:850, shares:200 },
];
const BENCHMARK_SYM = "MODEFENCE.NS";
const HEADERS = {
  "User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  "Accept":"application/json",
  "Referer":"https://finance.yahoo.com/",
};

async function fetchHistory(sym) {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1mo&range=2y`;
    const res = await fetch(url, { headers: HEADERS });
    if (!res.ok) return null;
    const d = await res.json();
    const result = d?.chart?.result?.[0];
    if (!result) return null;
    const ts = result.timestamp || [];
    const q = result.indicators?.quote?.[0] || {};
    const closes = q.close || [], opens = q.open || [];
    return ts.map((t, i) => ({ t, px: closes[i] ?? null, open: opens[i] ?? null }));
  } catch { return null; }
}

const MONTH_LABELS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function label(unixSec, first) {
  const d = new Date((unixSec + 19800) * 1000);
  const m = MONTH_LABELS[d.getUTCMonth()], yy = String(d.getUTCFullYear()).slice(2);
  return (first || m === "Jan") ? `${m} '${yy}` : m;
}

export default async function handler() {
  try {
    // Fetch all stocks + benchmark in parallel
    const [benchData, ...stockData] = await Promise.all([
      fetchHistory(BENCHMARK_SYM),
      ...PORTFOLIO.map(p => fetchHistory(p.sym)),
    ]);

    // Use benchmark timestamps as the x-axis spine
    if (!benchData || benchData.length < 5) throw new Error("Benchmark data missing");

    // Find the first month that is >= March 2025 (our purchase date)
    const MAR_2025 = 1740767400; // 1 Mar 2025 00:00 IST, the month the portfolio was bought
    const raw = benchData.filter(pt => pt.t >= MAR_2025 && pt.px !== null);
    // One point per IST month: Yahoo can return both the current monthly bar and a separate latest-trade point.
    const byMonth = new Map();
    for (const pt of raw) { const d = new Date((pt.t + 19800) * 1000); byMonth.set(d.getUTCFullYear() * 12 + d.getUTCMonth(), pt); }
    const spine = [...byMonth.values()];
    if (raw.length) spine[0] = { ...spine[0], open: raw[0].open };
    if (spine.length < 2) throw new Error("Not enough spine data");

    // Benchmark base: its level when March 2025 opened, the same point at which the portfolio is worth 100 (cost).
    const benchBase = spine[0].open || spine[0].px;

    const chartData = spine.map((benchPt, idx) => {
      // Portfolio value at this month-end close, value-weighted by shares (same basis as the TOTAL RETURN KPI)
      let val = 0, cost = 0;
      PORTFOLIO.forEach((p, i) => {
        const hist = stockData[i];
        if (!hist) return;
        // Find closest timestamp within ±20 days
        const closest = hist.reduce((best, pt) => {
          if (pt.px === null) return best;
          return Math.abs(pt.t - benchPt.t) < Math.abs((best?.t || Infinity) - benchPt.t) ? pt : best;
        }, null);
        if (closest && Math.abs(closest.t - benchPt.t) < 20 * 86400) {
          val += p.shares * closest.px;
          cost += p.shares * p.entry;
        }
      });
      return {
        d: label(benchPt.t, idx === 0),
        p: cost > 0 ? +((val / cost) * 100).toFixed(1) : null,
        b: +((benchPt.px / benchBase) * 100).toFixed(1),
      };
    }).filter(pt => pt.p !== null);
    chartData.unshift({ d: "Start", p: 100, b: 100 });
    const benchRet = +(chartData[chartData.length - 1].b - 100).toFixed(1);

    return new Response(JSON.stringify({ ok: true, chart: chartData, benchRet, benchmark: BENCHMARK_SYM, ts: Date.now() }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "s-maxage=3600, stale-while-revalidate=300",
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
