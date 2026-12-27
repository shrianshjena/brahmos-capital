export const config = { runtime: "edge" };

const SYMBOL_MAP = {
  HAL:         "HAL.NS",
  BEL:         "BEL.NS",
  MAZDOCK:     "MAZDOCK.NS",
  COCHINSHIP:  "COCHINSHIP.NS",
  GRSE:        "GRSE.NS",
  BDL:         "BDL.NS",
  DATAPATTNS:  "DATAPATTNS.NS",
  PARAS:       "PARAS.NS",
  ZENTEC:      "ZENTEC.NS",
  SOLARINDS:   "SOLARINDS.NS",
  MTAR:        "MTARTECH.NS",
  BHARATFORG:  "BHARATFORG.NS",
  ASTRAMICRO:  "ASTRAMICRO.NS",
  BEML:        "BEML.NS",
  APOLLOMICRO: "APOLLO.NS",
  MIDHANI:     "MIDHANI.NS",
  IDEAFORGE:   "IDEAFORGE.NS",
  PREMEXPLN:   "PREMEXPLN.NS",
  UNIMECH:     "UNIMECH.NS",
  PTCIND:      "PTCIL.NS",
  DCXINDIA:    "DCXINDIA.NS",
  DYNAMATECH:  "DYNAMATECH.NS",
  AVANTEL:     "AVANTEL.NS",
  AXISCADES:   "AXISCADES.NS",
  CYIENTDLM:   "CYIENTDLM.NS",
};

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  "Accept": "application/json",
  "Referer": "https://finance.yahoo.com/",
};

// IST calendar-day index of a unix timestamp (seconds).
const istDay = (t) => Math.floor((t + 19800) / 86400);

// Choose the price to show from a Yahoo v8 chart result.
// While NSE is trading, regularMarketPrice is the live quote. Once the session is
// over, the daily bar's close is the exchange's OFFICIAL closing price, whereas
// regularMarketPrice can stay frozen at the 15:30 last trade (24 Dec 2026: GRSE
// official close ₹2,156 vs LTP ₹2,140, and 16 of 25 names differed). The day change
// is measured against the previous session's bar close.
export function pickPrice(result, nowSec = Date.now() / 1000) {
  const meta = result?.meta;
  if (!meta) return null;
  const ts = result.timestamp || [];
  const cl = result.indicators?.quote?.[0]?.close || [];
  const bars = ts.map((t, i) => [t, cl[i]]).filter(([, c]) => c != null);
  const reg = meta.currentTradingPeriod?.regular;
  const live = !!reg && nowSec >= reg.start && nowSec < reg.end;
  const rmp = meta.regularMarketPrice;
  const last = bars[bars.length - 1];
  let px, prev;
  if (last && istDay(last[0]) === istDay(meta.regularMarketTime || last[0])) {
    px = live ? rmp : last[1];
    prev = bars.length >= 2 ? bars[bars.length - 2][1] : (meta.chartPreviousClose || meta.previousClose);
  } else {
    // No bar yet for the session that the quote belongs to (first minutes of trading).
    px = rmp;
    prev = last ? last[1] : (meta.chartPreviousClose || meta.previousClose);
  }
  if (!px) return null;
  const day = prev ? +(((px - prev) / prev) * 100).toFixed(2) : 0;
  return { px: +Number(px).toFixed(2), day };
}

async function fetchOne(ticker, yfSymbol) {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${yfSymbol}?interval=1d&range=5d`;
    const res = await fetch(url, { headers: HEADERS });
    if (!res.ok) return null;
    const data = await res.json();
    const picked = pickPrice(data?.chart?.result?.[0]);
    return picked ? { ticker, ...picked } : null;
  } catch {
    return null;
  }
}

export default async function handler(req) {
  try {
    const entries = Object.entries(SYMBOL_MAP);
    const results = await Promise.all(entries.map(([t, sym]) => fetchOne(t, sym)));

    const prices = {};
    for (const r of results) {
      if (r) prices[r.ticker] = { px: r.px, day: r.day };
    }

    const found = Object.keys(prices).length;
    if (found === 0) throw new Error("No prices returned from Yahoo Finance");

    return new Response(JSON.stringify({ ok: true, prices, ts: Date.now() }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "s-maxage=300, stale-while-revalidate=60",
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
