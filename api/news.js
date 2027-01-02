/**
 * Brahmos Capital — News Feed API  v3
 *
 * Feed priority (most reliable → most targeted):
 *   PRIMARY  — Livemint (works today, India-focused, no 403)
 *   SECONDARY — Google News targeted queries (India defence specific)
 *
 * ET RSS removed (returns 403). BS RSS removed (returns 403).
 * Cached 30 minutes on Vercel Edge.
 */

export const config = { runtime: "edge" };

const FEEDS = [
  // ── Broad Google News queries (no site: filter) — high-yield, reliable ────
  // Livemint/Moneycontrol direct RSS now 403 (bot protection); site:-filtered
  // Google News queries have become sparse. Broad keyword queries return
  // abundant results which the DEFENCE_KEYWORDS filter below then narrows.
  { url: "https://news.google.com/rss/search?q=india+defence+stocks+HAL+BEL+BDL+when:7d&hl=en-IN&gl=IN&ceid=IN:en", cat: "MARKET", source: "Google News" },
  { url: "https://news.google.com/rss/search?q=nifty+sensex+stock+market+india+when:3d&hl=en-IN&gl=IN&ceid=IN:en", cat: "MARKET", source: "Google News" },
  { url: "https://news.google.com/rss/search?q=india+defence+ministry+order+procurement+when:7d&hl=en-IN&gl=IN&ceid=IN:en", cat: "ORDER", source: "Google News" },
  // ── Economic Times — via Google News site: operator (14-day window) ───────
  { url: "https://news.google.com/rss/search?q=HAL+BEL+BDL+defence+stocks+when:14d+site:economictimes.indiatimes.com&hl=en-IN&gl=IN&ceid=IN:en", cat: "MARKET", source: "Economic Times" },
  { url: "https://news.google.com/rss/search?q=india+defence+procurement+MoD+when:14d+site:economictimes.indiatimes.com&hl=en-IN&gl=IN&ceid=IN:en", cat: "ORDER", source: "Economic Times" },
  { url: "https://news.google.com/rss/search?q=nifty+sensex+market+when:14d+site:economictimes.indiatimes.com&hl=en-IN&gl=IN&ceid=IN:en", cat: "MARKET", source: "Economic Times" },
  // ── Times of India (14-day window) ────────────────────────────────────────
  { url: "https://news.google.com/rss/search?q=defence+stocks+HAL+BEL+india+when:14d+site:timesofindia.indiatimes.com&hl=en-IN&gl=IN&ceid=IN:en", cat: "MARKET", source: "Times of India" },
  { url: "https://news.google.com/rss/search?q=nifty+sensex+stock+market+when:14d+site:timesofindia.indiatimes.com&hl=en-IN&gl=IN&ceid=IN:en", cat: "MARKET", source: "Times of India" },
  { url: "https://news.google.com/rss/search?q=india+defence+military+when:14d+site:timesofindia.indiatimes.com&hl=en-IN&gl=IN&ceid=IN:en", cat: "GEOPO", source: "Times of India" },
  // ── Business Standard (14-day window) ─────────────────────────────────────
  { url: "https://news.google.com/rss/search?q=defence+stocks+HAL+BEL+when:14d+site:business-standard.com&hl=en-IN&gl=IN&ceid=IN:en", cat: "MARKET", source: "Business Standard" },
  { url: "https://news.google.com/rss/search?q=india+stock+market+when:14d+site:business-standard.com&hl=en-IN&gl=IN&ceid=IN:en", cat: "MARKET", source: "Business Standard" },
  // ── Moneycontrol (14-day window) ──────────────────────────────────────────
  { url: "https://news.google.com/rss/search?q=defence+stocks+HAL+BEL+BDL+when:14d+site:moneycontrol.com&hl=en-IN&gl=IN&ceid=IN:en", cat: "MARKET", source: "Moneycontrol" },
  { url: "https://news.google.com/rss/search?q=nifty+defence+index+when:14d+site:moneycontrol.com&hl=en-IN&gl=IN&ceid=IN:en", cat: "MARKET", source: "Moneycontrol" },
  // ── Hindu BusinessLine (14-day window) ────────────────────────────────────
  { url: "https://news.google.com/rss/search?q=defence+india+stocks+when:14d+site:thehindubusinessline.com&hl=en-IN&gl=IN&ceid=IN:en", cat: "MARKET", source: "BusinessLine" },
  // ── Google News broad defence queries (14-day window) ─────────────────────
  { url: "https://news.google.com/rss/search?q=Nifty+India+defence+HAL+BEL+BDL+NSE+when:14d&hl=en-IN&gl=IN&ceid=IN:en", cat: "MARKET", source: "Google News" },
  { url: "https://news.google.com/rss/search?q=india+defence+export+BrahMos+Tejas+Akash+when:14d&hl=en-IN&gl=IN&ceid=IN:en", cat: "EXPORTS", source: "Google News" },
  { url: "https://news.google.com/rss/search?q=iran+hormuz+oil+war+india+when:14d&hl=en-IN&gl=IN&ceid=IN:en", cat: "GEOPO", source: "Google News" },
  { url: "https://news.google.com/rss/search?q=iran+strikes+israel+us+when:3d&hl=en-IN&gl=IN&ceid=IN:en", cat: "GEOPO", source: "Google News" },
  { url: "https://news.google.com/rss/search?q=brent+crude+oil+iran+when:3d&hl=en-IN&gl=IN&ceid=IN:en", cat: "MARKET", source: "Google News" },
  { url: "https://news.google.com/rss/search?q=ukraine+war+nato+rearmament+when:14d&hl=en-IN&gl=IN&ceid=IN:en", cat: "GEOPO", source: "Google News" },
  { url: "https://news.google.com/rss/search?q=Rajnath+Singh+Germany+defence+when:14d&hl=en-IN&gl=IN&ceid=IN:en", cat: "POLICY", source: "Google News" },
];

const DEFENCE_KEYWORDS = [
  "hal","bel","mazdock","mazagon","bharat electronics","bharat dynamics","bdl",
  "grse","garden reach","cochin shipyard","data patterns","paras defence","zen tech",
  "solar industries","mtar","bharat forge","astra micro","beml","ideaforge",
  "unimech","ptcind","dcx","dynamatic","avantel","axiscades","cyient",
  "defence","defense","military","missile","torpedo","submarine","frigate","tejas",
  "brahmos","akash","drdo","army","navy","air force","procurement","indigenisation",
  "make in india defence","nifty defence","operation","geopolit","iran","ukraine",
  "taiwan","nato","mod","ministry of defence","atmanirbhar","dac","dap 2026",
  "fifth generation","stealth","amca","predator uav","rafale","p-75i","kaveri",
];

const TICKER_MAP = [
  { words: ["hal","hindustan aeronautics","tejas","lca","helicopter","amca"], ticker: "HAL" },
  { words: ["bel","bharat electronics","radar","c4isr","qrsam","akash"], ticker: "BEL" },
  { words: ["mazagon","mazdock","submarine","p-75","p75"], ticker: "MAZDOCK" },
  { words: ["cochin shipyard","cochinship"], ticker: "COCHINSHIP" },
  { words: ["garden reach","grse","ngopv"], ticker: "GRSE" },
  { words: ["bdl","bharat dynamics","missile","torpedo","astra"], ticker: "BDL" },
  { words: ["data patterns","datapattns","radar electronics"], ticker: "DATAPATTNS" },
  { words: ["paras defence","paras defense"], ticker: "PARAS" },
  { words: ["zen tech","zentec","anti-drone","c-uav","counter uav"], ticker: "ZENTEC" },
  { words: ["solar industries","solarinds","explosives","propellant"], ticker: "SOLARINDS" },
  { words: ["mtar"], ticker: "MTAR" },
  { words: ["bharat forge","bharatforg","artillery","forging"], ticker: "BHARATFORG" },
  { words: ["astra micro","astramicro","ew system"], ticker: "ASTRAMICRO" },
  { words: ["beml","combat vehicle"], ticker: "BEML" },
  { words: ["apollo micro","apollomicro"], ticker: "APOLLOMICRO" },
  { words: ["midhani","mishra dhatu","titanium alloy"], ticker: "MIDHANI" },
  { words: ["ideaforge","drone","uav"], ticker: "IDEAFORGE" },
  { words: ["axiscades","axiscades technologies"], ticker: "AXISCADES" },
  { words: ["dynamatic technologies","dynamatech"], ticker: "DYNAMATECH" },
  { words: ["dcx systems","dcxindia"], ticker: "DCXINDIA" },
  { words: ["avantel","satellite comm"], ticker: "AVANTEL" },
  { words: ["cyient dlm","cyientdlm"], ticker: "CYIENTDLM" },
  { words: ["unimech aerospace","unimech"], ticker: "UNIMECH" },
  { words: ["ptcind","ptc industries","precision casting"], ticker: "PTCIND" },
];

function getTickersFromText(text) {
  const lower = text.toLowerCase();
  const found = new Set();
  for (const { words, ticker } of TICKER_MAP) {
    if (words.some(w => lower.includes(w))) found.add(ticker);
  }
  return found.size ? [...found] : ["SECTOR"];
}

// Detects bare company-name entries like "Bharat Electronics Ltd." or "Data Patterns (India) Ltd."
// These are Moneycontrol/Google News stock-ticker pages, not real articles.
function isStockPageEntry(title) {
  const t = title.trim();
  // Matches: "[Company Name] Ltd." / "Limited" / "(India) Ltd." with no verb or action words
  if (/^[A-Za-z][A-Za-z\s\(\)\.&]+(?:Ltd\.|Ltd|Limited|Corp\.|Inc\.|Pvt\.?\s*Ltd\.)$/.test(t)) return true;
  // Catches short (≤4 words) titles that are just a company name with no news action
  const words = t.split(/\s+/);
  if (words.length <= 4 && /(?:Ltd\.|Limited|Corp\.|Electronics|Industries|Systems|Technologies|Shipyard|Dynamics|Aeronautics|Defence|Forge|Aerospace)/.test(t)) return true;
  // Live quote pages re-dated daily by Google News: "X Share Price, X Stock Price ...", "X Share Price - Live NSE: ...", "... Stock Price & Chart"
  if (/share price\s*,.*stock price/i.test(t) || /share price\s*[-–:|]\s*live\b/i.test(t) || /stock price\s*(?:&|and)\s*chart/i.test(t) || /\blive (?:nse|bse)\b/i.test(t)) return true;
  return false;
}

// Old stories that Google News re-indexes with a fresh date (the RSS pubDate is not the event date).
// Extend this list when a review spots one; each entry notes the real date.
const REINDEXED_OLD = [
  /(?<![\d,.])810\s*(?:cr|crore)\b.*\bBDL\b|\bBDL\b.*(?<![\d,.])810\s*(?:cr|crore)\b/i,                        // MoD-BDL ₹810 Cr SAT contract, 23 Sep 2026
  /(?<![\d,.])661(?:\.50?)?\s*(?:cr|crore)\b.*brahmos|brahmos.*(?<![\d,.])661(?:\.50?)?\s*(?:cr|crore)\b/i,       // BrahMos fire-control ₹661.5 Cr, 6 Oct 2026
];
const isReindexedOld = title => REINDEXED_OLD.some(r => r.test(title));

// Source quality. War coverage attracts unverified aggregators and OSINT accounts; drop the ones
// seen in the feed, and within a day list established outlets first.
const SOURCE_BLOCK = /clashreport|globaloilshock|nacionale|observer post|big news network/i;
const SOURCE_TIER1 = /reuters|bbc|afp|associated press|\bap\b|al jazeera|bloomberg|cnbc|guardian|dw\.com|south china morning post|financial times|wall street journal|indian express|the hindu|businessline|economic times|business standard|livemint|mint|moneycontrol|financial express|ndtv|times of india|india today|press information bureau|news on air|dd india/i;
const sourceRank = s => SOURCE_TIER1.test(s || "") ? 0 : 1;

function isDefenceRelevant(text) {
  const lower = text.toLowerCase();

  // Hard exclusions — catch false positives before anything else
  const EXCLUDE = [
    "anthropic","openai","chatgpt","claude ai","generative ai company",
    "lpg curb","induction cooktop","mango tree","startup lets you harvest",
    "blackstone","private equity","pe firm","joint venture ai",
  ];
  if (EXCLUDE.some(k => lower.includes(k))) return false;

  // Ticker-level exact phrases (avoid substring false positives like "bel" in "labels")
  const TICKERS = [
    "hal ", " hal ", "hal.ns", "hindustan aeronautics",
    " bel ", "bel.ns", "bharat electronics",
    " bdl ", "bdl.ns", "bharat dynamics",
    "mazdock","mazagon dock","cochin shipyard","garden reach","grse",
    "data patterns","paras defence","paras defense","zen technologies","zentec",
    "solar industries","mtar technologies","bharat forge","astra microwave",
    "beml ltd","apollo micro","ideaforge","unimech","ptc industries",
    "dcx systems","dynamatic","avantel","axiscades","cyient dlm","midhani",
  ];

  // Broad Indian defence terms (require "indian" or "india" context for generic ones)
  const INDIA_DEFENCE = [
    "nifty india defence","nifty defence index","make in india defence",
    "ministry of defence","mod order","mod tender","drdo","dac approval","dac clears",
    "dap 2026","atma nirbhar bharat defence","defence psu","defence indigenisation",
    "indian army","indian navy","indian air force","iaf order","in order","ia order",
    "brahmos","tejas","akash missile","kaveri engine","amca","p-75","predator uav",
    "anti-drone india","c-uav india","fighter jet india",
  ];

  // Geopolitical terms relevant to Indian defence stocks
  // The US-Iran war is the platform's lead theme: headlines on the strikes, Iran's retaliation, Hormuz
  // and war-driven oil moves pass even without an India-defence keyword.
  const GEO = ["iran war","strait of hormuz","ukraine war","taiwan strait",
                "nato rearm","india defence export","brahmos export","tejas export",
                "strikes on iran","strike on iran","iran strike","iranian missile","iranian drone","irgc","khamenei",
                "tehran","us-iran","israel-iran","iran retaliat","hormuz","epic fury","oil prices iran","brent crude"];

  const hasTicker = TICKERS.some(k => lower.includes(k));
  const hasIndiaDefence = INDIA_DEFENCE.some(k => lower.includes(k));
  const hasGeo = GEO.some(k => lower.includes(k));
  // "defence" or "defense" only passes if also India-related
  const hasDefenceWord = (lower.includes("defence") || lower.includes("defense")) &&
    (lower.includes("india") || lower.includes("indian") || lower.includes("drdo") ||
     lower.includes("nifty") || lower.includes("dalal") || lower.includes("psu"));

  return hasTicker || hasIndiaDefence || hasGeo || hasDefenceWord;
}

function inferCat(text, defaultCat) {
  const t = text.toLowerCase();
  if (t.match(/iran|ukraine|taiwan|nato|war|conflict|geopolit/)) return "GEOPO";
  if (t.match(/order|contract|supply|deliver|wins|bags|awarded/)) return "ORDER";
  if (t.match(/export|brahmos|tejas|akash/)) return "EXPORTS";
  if (t.match(/budget|policy|dap|dac|indigeni|atma/)) return "POLICY";
  if (t.match(/result|quarter|profit|revenue|earnings/)) return "RESULTS";
  if (t.match(/analyst|buy|sell|target|initiat|coverage|upgrad/)) return "BROKER";
  return defaultCat;
}

function parseRSS(xml) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;
  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const title = (
      block.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/) ||
      block.match(/<title>([\s\S]*?)<\/title>/)
    )?.[1]?.trim() || "";
    // Extract link — handle plain and CDATA-wrapped (Livemint wraps links in CDATA)
    const rawLink = (
      block.match(/<link><!\[CDATA\[([\s\S]*?)\]\]><\/link>/) ||
      block.match(/<link>([\s\S]*?)<\/link>/)
    )?.[1]?.trim() || "#";
    const link = rawLink.replace(/<!\[CDATA\[|\]\]>/g, "").trim() || "#";
    // pubDate: handle both plain and CDATA-wrapped (Livemint uses CDATA)
    const pubDate = (
      block.match(/<pubDate><!\[CDATA\[([\s\S]*?)\]\]><\/pubDate>/) ||
      block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)
    )?.[1]?.trim() || "";
    const rawDesc = (
      block.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/) ||
      block.match(/<description>([\s\S]*?)<\/description>/)
    )?.[1] || "";
    const desc = rawDesc
      .replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&")
      .replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&apos;/g,"'")
      .replace(/&nbsp;/g," ").replace(/&#[0-9]+;/g," ").replace(/&[a-z]+;/g," ")
      .replace(/<[^>]+>/g,"")
      .replace(/\s+/g," ").trim();
    // Source: Google News title format "Headline - Source Name"
    const srcMatch = title.match(/ - ([^-]{3,40})$/);
    const source = srcMatch ? srcMatch[1].trim() : "Livemint";
    const cleanTitle = srcMatch ? title.slice(0, -srcMatch[0].length).trim() : title;
    if (cleanTitle && cleanTitle.length > 15) {
      const safeTitle = cleanTitle
        .replace(/&amp;amp;/g,"&").replace(/&amp;/g,"&")
        .replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"');
      items.push({ title: safeTitle, link, pubDate, desc, source });
    }
  }
  return items;
}

function formatDate(pubDate) {
  try {
    return new Date(pubDate).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" });
  } catch { return "Recent"; }
}

export default async function handler(req) {
  const allArticles = [];

  const results = await Promise.allSettled(
    FEEDS.map(({ url, cat, source }) =>
      fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36",
          "Accept": "application/rss+xml, application/xml, text/xml, */*",
        },
        signal: AbortSignal.timeout(8000),
      })
        .then(r => r.text())
        .then(xml => ({ xml, cat, source }))
    )
  );

  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    const { xml, cat, source } = result.value;
    const items = parseRSS(xml);
    for (const item of items.slice(0, 25)) {
      const combined = item.title + " " + item.desc;
      if (!isDefenceRelevant(combined)) continue;
      // Reject bare company-name entries (stock ticker pages, not real news)
      if (isStockPageEntry(item.title)) continue;
      if (isReindexedOld(item.title)) continue;
      if (SOURCE_BLOCK.test(item.source || source)) continue;
      const finalCat = inferCat(combined, cat);
      allArticles.push({
        id: `live_${allArticles.length}`,
        date: formatDate(item.pubDate),
        rawDate: item.pubDate ? new Date(item.pubDate).getTime() : 0,
        cat: finalCat,
        // War headlines cut both ways for this portfolio (defence demand vs oil, rupee and risk-off), so GEOPO is MIXED.
        impact: finalCat === "ORDER" ? "BULLISH" : "MIXED",
        hot: false,
        tickers: getTickersFromText(combined),
        headline: item.title,
        body: item.desc.slice(0, 320) + (item.desc.length > 320 ? "…" : ""),
        source: item.source || source,
        url: item.link,
        live: true,
      });
    }
  }

  // Sort newest first, dedupe
  // Drop articles older than 60 days (catches stale stock-page entries)
  const cutoff60d = Date.now() - 60 * 24 * 60 * 60 * 1000;
  const recentOnly = allArticles.filter(a => a.rawDate > cutoff60d || a.rawDate === 0);
  allArticles.length = 0;
  allArticles.push(...recentOnly);

  // Sort: newest day first; within the same day, established outlets before other sources;
  // within same source, newest timestamp first.
  const DAY_MS = 24 * 60 * 60 * 1000;
  allArticles.sort((a, b) => {
    const aDay = Math.floor(a.rawDate / DAY_MS);
    const bDay = Math.floor(b.rawDate / DAY_MS);
    if (aDay !== bDay) return bDay - aDay;                       // newer day first
    const aLM = sourceRank(a.source);
    const bLM = sourceRank(b.source);
    if (aLM !== bLM) return aLM - bLM;                          // established outlets first within a day
    return b.rawDate - a.rawDate;                                // newest timestamp within source
  });
  const seen = new Set();
  const deduped = allArticles.filter(a => {
    const key = a.headline.slice(0, 45).toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // No pinned articles — sort by date, newest first (pure chronological order)
  const finalArticles = deduped.slice(0, 80);

    return new Response(
    JSON.stringify({ ok: true, articles: finalArticles, ts: Date.now() }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "s-maxage=900, stale-while-revalidate=300",
      },
    }
  );
}
