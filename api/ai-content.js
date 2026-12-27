/**
 * AI Investment Signals + Consensus  (100% free)
 * Model: Groq openai/gpt-oss-120b with a Gemini fallback. Cached 4 hours on Vercel edge.
 * Signals are grounded: the model picks a curated FACT (or the stock's data line) per ticker and adds a
 * digit-free implication; the server composes title and detail from the fact, so no figure can be invented. Consensus comes from
 * the curated CONSENSUS_STATIC in the client, so it is no longer generated here.
 */

const TICKERS = ["HAL","BEL","MAZDOCK","COCHINSHIP","GRSE","BDL","DATAPATTNS","PARAS",
  "ZENTEC","SOLARINDS","MTAR","BHARATFORG","ASTRAMICRO","BEML","APOLLOMICRO","MIDHANI",
  "IDEAFORGE","PREMEXPLN","UNIMECH","PTCIND","DCXINDIA","DYNAMATECH","AVANTEL","AXISCADES","CYIENTDLM"];

const SYMBOL_MAP = {
  HAL:"HAL.NS",BEL:"BEL.NS",MAZDOCK:"MAZDOCK.NS",COCHINSHIP:"COCHINSHIP.NS",GRSE:"GRSE.NS",
  BDL:"BDL.NS",DATAPATTNS:"DATAPATTNS.NS",PARAS:"PARAS.NS",ZENTEC:"ZENTEC.NS",SOLARINDS:"SOLARINDS.NS",
  MTAR:"MTARTECH.NS",BHARATFORG:"BHARATFORG.NS",ASTRAMICRO:"ASTRAMICRO.NS",BEML:"BEML.NS",
  APOLLOMICRO:"APOLLO.NS",MIDHANI:"MIDHANI.NS",IDEAFORGE:"IDEAFORGE.NS",PREMEXPLN:"PREMEXPLN.NS",
  UNIMECH:"UNIMECH.NS",PTCIND:"PTCIL.NS",DCXINDIA:"DCXINDIA.NS",DYNAMATECH:"DYNAMATECH.NS",
  AVANTEL:"AVANTEL.NS",AXISCADES:"AXISCADES.NS",CYIENTDLM:"CYIENTDLM.NS",
};

const ENTRIES = {
  HAL:3200,BEL:310,MAZDOCK:1800,COCHINSHIP:1100,GRSE:1900,BDL:900,DATAPATTNS:2500,
  PARAS:500,ZENTEC:900,SOLARINDS:10500,MTAR:1600,BHARATFORG:1250,ASTRAMICRO:660,BEML:1100,
  APOLLOMICRO:165,MIDHANI:280,IDEAFORGE:310,PREMEXPLN:320,UNIMECH:560,PTCIND:9500,
  DCXINDIA:150,DYNAMATECH:3800,AVANTEL:95,AXISCADES:450,CYIENTDLM:850,
};

const PE = {
  HAL:39.6, BEL:47.1, MAZDOCK:30.8, COCHINSHIP:44.7, GRSE:30.2, BDL:84.0, DATAPATTNS:120.0,
  PARAS:124.0, ZENTEC:80.6, SOLARINDS:77.7, MTAR:166.0, BHARATFORG:89.8, ASTRAMICRO:84.9, BEML:122.0,
  APOLLOMICRO:111.0, MIDHANI:49.5, IDEAFORGE:151.0, PREMEXPLN:107.3, UNIMECH:116.0, PTCIND:287.0, DCXINDIA:null,
  DYNAMATECH:132.0, AVANTEL:138.5, AXISCADES:122.0, CYIENTDLM:88.0
};

// Calibration price for PE (24 Dec 2026 close), consensus targets (CONSENSUS_STATIC) and latest disclosed
// order books in ₹ Cr (null = not disclosed). Keep in sync with src/App.jsx; reconcile.py checks all three.
const VPX = {HAL:5678, BEL:412.4, MAZDOCK:1873.3, COCHINSHIP:1065, GRSE:2156, BDL:1119.8, DATAPATTNS:5225.6, PARAS:1577, ZENTEC:1895.8, SOLARINDS:19440, MTAR:7366.5, BHARATFORG:1840.9, ASTRAMICRO:1892.5, BEML:2383.5, APOLLOMICRO:413.65, MIDHANI:393.9, IDEAFORGE:904.5, PREMEXPLN:554.1, UNIMECH:2001.7, PTCIND:25465, DCXINDIA:146.55, DYNAMATECH:14758, AVANTEL:144.44, AXISCADES:1740.5, CYIENTDLM:931.2};
const TGT = {HAL:6125, BEL:500, MAZDOCK:2375, COCHINSHIP:1485, GRSE:2640, BDL:1250, DATAPATTNS:4750, PARAS:1440, ZENTEC:1850, SOLARINDS:18000, MTAR:6500, BHARATFORG:2390, ASTRAMICRO:1800, BEML:2200, APOLLOMICRO:450, MIDHANI:495, IDEAFORGE:865, PREMEXPLN:740, UNIMECH:1750, PTCIND:21500, DCXINDIA:155, DYNAMATECH:12000, AVANTEL:185, AXISCADES:1700, CYIENTDLM:871};
const OB = {HAL:254538, BEL:68717, MAZDOCK:16443, COCHINSHIP:21900, GRSE:44846, BDL:27706, DATAPATTNS:1724, PARAS:928, ZENTEC:1376, SOLARINDS:20178, MTAR:5977, BHARATFORG:10950, ASTRAMICRO:3937, BEML:22000, APOLLOMICRO:1765, MIDHANI:2164, IDEAFORGE:202, PREMEXPLN:1642, UNIMECH:855, PTCIND:null, DCXINDIA:3190, DYNAMATECH:null, AVANTEL:1000, AXISCADES:1000, CYIENTDLM:2814};

// Company names (first entry is the display name used in prompts and data signals).
const NAMES = {
  HAL:["HAL","Hindustan Aeronautics"], BEL:["BEL","Bharat Electronics"], MAZDOCK:["Mazagon Dock","Mazagon","MAZDOCK","MDL"],
  COCHINSHIP:["Cochin Shipyard","COCHINSHIP"], GRSE:["GRSE","Garden Reach"], BDL:["BDL","Bharat Dynamics"],
  DATAPATTNS:["Data Patterns","DATAPATTNS"], PARAS:["Paras Defence","Paras","PARAS"], ZENTEC:["Zen Technologies","Zen Tech","ZENTEC"],
  SOLARINDS:["Solar Industries","SOLARINDS"], MTAR:["MTAR Technologies","MTAR"], BHARATFORG:["Bharat Forge","BHARATFORG"],
  ASTRAMICRO:["Astra Microwave","Astra Micro","ASTRAMICRO"], BEML:["BEML"], APOLLOMICRO:["Apollo Micro Systems","Apollo Micro","APOLLOMICRO"],
  MIDHANI:["Mishra Dhatu Nigam","Mishra Dhatu","MIDHANI"], IDEAFORGE:["ideaForge","IDEAFORGE"], PREMEXPLN:["Premier Explosives","PREMEXPLN"],
  UNIMECH:["Unimech Aerospace","Unimech","UNIMECH"], PTCIND:["PTC Industries","PTC","PTCIND"], DCXINDIA:["DCX Systems","DCX","DCXINDIA"],
  DYNAMATECH:["Dynamatic Technologies","Dynamatic","DYNAMATECH"], AVANTEL:["Avantel","AVANTEL"], AXISCADES:["Axiscades","AXISCADES"],
  CYIENTDLM:["Cyient DLM","Cyient","CYIENTDLM"],
};

// Curated, verified facts the model may attach to a stock (refresh each review). t = tickers it applies to ("*" = any).
const FACTS = [
  { id:"tejas", t:["HAL"], title:"IAF Clears Tejas Mk1A Induction", text:"The IAF cleared Tejas Mk1A induction (reported 21 Dec 2026): HAL has 16 GE F404 engines and 25+ airframes ready, with a DGAQA signal-out the last step before handover. The stock hit a record ₹5,967 intraday, and management targets 16-18 Mk1A deliveries in FY27." },
  { id:"hal_targets", t:["HAL"], title:"Brokers Lift HAL Targets After Tejas Clearance", text:"Brokers raised HAL targets after the Tejas clearance: Jefferies ₹6,800, Citi ₹6,770, Emkay ₹6,700 and CLSA ₹6,270, with JM at Add ₹5,210. The platform consensus is ₹6,125." },
  { id:"bel_orders", t:["BEL"], title:"₹1,035 Cr of Fresh Orders Since 10 Dec", text:"BEL disclosed ₹1,035 Cr of fresh orders since 10 Dec (23 Dec), which likely already includes the ₹440 Cr MoD contract for two Shakti EW suites signed on 22 Dec. Its order book was ₹68,717 Cr at Q2 FY27." },
  { id:"qrsam", t:["BEL","BDL","ASTRAMICRO","APOLLOMICRO"], title:"QRSAM Award Still Pending", text:"The ~₹30,000 Cr QRSAM air-defence order (BEL as lead) is still unsigned as of December 2026, with BEL citing documentation complexity. BDL, Astra Microwave and Apollo Micro are seen as beneficiaries once it is placed." },
  { id:"tanker", t:["MAZDOCK","COCHINSHIP","GRSE","BEL","BDL","SOLARINDS"], title:"Tanker War Raises Maritime-Security Demand", text:"Iran's attacks on Gulf shipping escalated into year-end: at least eight tankers were struck on 16-17 Dec, a Qatari LNG carrier was damaged on 22 Dec, and Iran claimed mine strikes near Hormuz on 24-27 Dec (unverified). UKMTO verified about 174 Hormuz transits in 10-16 Dec, roughly 80% below pre-war levels, which raises the priority of naval, mine-countermeasure and air-defence spending." },
  { id:"astra_ob", t:["ASTRAMICRO"], title:"Order Book Reaches ₹3,937 Cr", text:"Astra Microwave's standalone order book reached ₹3,937 Cr at 30 Sep 2026, led by the ₹2,205 Cr HAL order (31 Jul) for Uttam AESA radar hardware, executed over five years. Jefferies' target is ₹2,075." },
  { id:"dac", t:["HAL","BEL","BDL","MAZDOCK","PARAS","APOLLOMICRO","DATAPATTNS"], title:"DAC Clearances Underpin the Order Pipeline", text:"The Defence Acquisition Council cleared about ₹2.12 lakh crore of procurement in late October 2026, after ~₹52,000 Cr on 3 Jul, sustaining a multi-year domestic order pipeline that does not depend on the oil price." },
  { id:"p75i", t:["MAZDOCK"], title:"P-75I Submarines Await Final Clearance", text:"The ~₹70,000 Cr P-75I submarine programme, with Mazagon Dock as front-runner, was cleared by the Ministry of Finance in Jun 2026, with CCS approval the last step reported." },
  { id:"grse_ob", t:["GRSE"], title:"₹44,846 Cr Order Book at the Lowest P/E", text:"GRSE's order book stood at ₹44,846 Cr after the NGC award (Q2 FY27 call), and at about 30x trailing earnings it is the cheapest stock in the 25-name universe." },
  { id:"cochin_q2", t:["COCHINSHIP"], title:"Weak Q2 Earnings Momentum", text:"Cochin Shipyard reported a Q2 FY27 profit of ₹54 Cr, the weakest earnings momentum among the listed shipbuilders; Choice kept a Buy with a ₹1,565 target on 11 Nov." },
  { id:"dp_targets", t:["DATAPATTNS"], title:"Brokers Split on Data Patterns", text:"Jefferies rates Data Patterns a Buy with a ₹5,545 target (15 Dec), while HDFC Securities raised its target to ₹4,500 (23 Dec). The platform consensus is ₹4,750." },
  { id:"bdl_exec", t:["BDL"], title:"Execution Is the Swing Factor", text:"BDL converted just 2.2% of its order book to revenue in Q1 FY27, against Mazagon Dock's 16.2%. Its order book was ₹27,706 Cr at 31 Oct 2026, and Jefferies' target is ₹1,240." },
  { id:"unimech_mv", t:["UNIMECH"], title:"Led the Late-December Gainers", text:"Unimech Aerospace rose 11.7% between 16 and 24 Dec, leading the platform's gainers over that stretch." },
  { id:"cyient_mv", t:["CYIENTDLM"], title:"Strong Run Into Year-End", text:"Cyient DLM gained about 11% between 16 and 24 Dec, among the platform's top gainers." },
  { id:"mtar_mv", t:["MTAR"], title:"Gains Into Year-End", text:"MTAR Technologies rose 6.8% between 16 and 24 Dec." },
  { id:"dcx_lag", t:["DCXINDIA"], title:"Lagging and Loss-Making", text:"DCX Systems fell 4.8% between 16 and 24 Dec, among the laggards, and is loss-making on a trailing twelve-month basis." },
  { id:"bforge_lag", t:["BHARATFORG"], title:"Lagged in Late December", text:"Bharat Forge fell 4.7% between 16 and 24 Dec, among the platform's laggards." },
  { id:"macro", t:["*"], title:"Oil and Rates Cap Market Multiples", text:"Brent is back near $91 and November CPI rose to 6.17% after the RBI's 4 Dec hike to 6.00%, a headwind for broad-market multiples, while defence demand stays capex and policy driven." },
];

const SIG_TYPES = ["STRONG BUY","BUY","HOLD","REDUCE","WATCH"];
const inr = n => "₹" + Math.round(n).toLocaleString("en-IN");
function scaleK(t, px) { const f = px / VPX[t]; return (f > 0.5 && f < 2) ? f : 1; }

function checkSignal(s, px, today, used) {
  if (!s || typeof s !== "object") return null;
  const t = String(s.ticker || "").toUpperCase().replace(/[^A-Z]/g, "");
  if (!TICKERS.includes(t)) return null;
  const fid = String(s.fact || "").trim();
  let base;
  if (fid === "data") base = dataSignal(t, px, today);
  else {
    const f = FACTS.find(x => x.id === fid);
    if (!f || !(f.t.includes(t) || f.t.includes("*")) || used.has(fid)) return null;
    used.add(fid);
    base = { title: f.title, detail: f.text };
  }
  // The model's own sentence may add interpretation only: any digit in it drops the sentence (not the signal).
  let why = String(s.why || "").replace(/\s+/g, " ").trim();
  if (/\d/.test(why) || why.length > 220 || !why) why = "";
  const up = (TGT[t] - px) / px;
  let ty = String(s.type || "").toUpperCase(); if (!SIG_TYPES.includes(ty)) ty = "WATCH";
  if (up < 0 && (ty === "BUY" || ty === "STRONG BUY")) ty = "HOLD";   // never BUY against a below-price consensus
  return { id: 0, ticker: t, type: fid === "data" ? base.type : ty, cat: ["Gov","Geo","Market"].includes(s.cat) ? s.cat : "Market",
    conf: Math.max(40, Math.min(90, Math.round(Number(s.conf) || 60))), date: today,
    title: base.title, detail: why ? `${base.detail} ${why}` : base.detail };
}

// A signal built only from platform data, used to pad the panel when too few AI signals survive the check.
function dataSignal(t, px, today) {
  const up = ((TGT[t] - px) / px) * 100, pe = PE[t] == null ? null : +(PE[t] * scaleK(t, px)).toFixed(1);
  return { id: 0, ticker: t, type: up >= 15 ? "BUY" : up >= 0 ? "HOLD" : "REDUCE", cat: "Market", conf: 60, date: today,
    title: `Consensus ${inr(TGT[t])} Implies ${up >= 0 ? "+" : ""}${up.toFixed(1)}%`,
    detail: `${NAMES[t][0]} trades at ${inr(px)}${pe == null ? ", loss-making on a trailing basis" : `, ${pe}x trailing earnings`}, against a consensus target of ${inr(TGT[t])}${OB[t] == null ? "" : `; latest disclosed order book ${inr(OB[t])} Cr`}.` };
}

async function fetchPrice(sym) {
  try {
    const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${sym}?interval=1d&range=1d`, {
      headers: { "User-Agent":"Mozilla/5.0","Referer":"https://finance.yahoo.com/" }
    });
    const d = await res.json();
    return d?.chart?.result?.[0]?.meta?.regularMarketPrice || null;
  } catch { return null; }
}

async function fetchNewsHeadlines() {
  try {
    const rss = await fetch("https://news.google.com/rss/search?q=Nifty+India+defence+HAL+BEL+NSE+stocks&hl=en-IN&gl=IN&ceid=IN:en");
    const text = await rss.text();
    return [...text.matchAll(/<title><!\[CDATA\[(.*?)\]\]><\/title>/g)]
      .map(m => m[1]).filter(t => !t.includes("Google News")).slice(0, 10);
  } catch { return []; }
}

// Primary: Groq (gpt-oss). Falls back to Gemini if Groq is unavailable
// (e.g. a model decommission or outage) so signals/consensus never go fully dark.
async function callGroq(apiKey, prompt) {
  if (!apiKey) return null;
  const models = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];
  for (const model of models) {
    try {
      const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method:"POST",
        headers:{"Content-Type":"application/json","Authorization":`Bearer ${apiKey}`},
        body:JSON.stringify({
          model,
          messages:[
            { role:"system", content:"You are a senior Indian equity research analyst. Return ONLY valid JSON — no markdown, no explanation, no preamble." },
            { role:"user", content:prompt }
          ],
          max_tokens:4000,
          temperature:0.4,
          reasoning_effort:"low",
          stream:false,
          response_format: { type: "json_object" }
        }),
      });
      const d = await r.json();
      if (d.error) continue;
      const t = d?.choices?.[0]?.message?.content;
      if (t && t.length > 100) return t;
    } catch { continue; }
  }
  return null;
}

// Fallback only (used when Groq yields nothing). Kept lightweight to preserve
// Gemini quota for Ask Shri under normal operation.
async function callGemini(apiKey, prompt) {
  if (!apiKey) return null;
  const models = ["gemini-2.0-flash", "gemini-2.5-flash"];
  for (const model of models) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          systemInstruction:{ parts:[{ text:"You are a senior Indian equity research analyst. Return ONLY valid JSON — no markdown, no explanation, no preamble." }] },
          contents:[{ role:"user", parts:[{ text:prompt }] }],
          generationConfig:{ maxOutputTokens:4000, temperature:0.4, responseMimeType:"application/json", thinkingConfig:{ thinkingBudget:0 } },
        }),
      });
      const d = await r.json();
      if (d.error) continue;
      const parts = d?.candidates?.[0]?.content?.parts || [];
      const t = parts.filter(p => !p.thought).map(p => p.text || "").join("").trim();
      if (t && t.length > 100) return t;
    } catch { continue; }
  }
  return null;
}

export default async function handler(req, res) {
  const groqKey   = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!groqKey && !geminiKey) {
    return res.status(500).json({ ok: false, error: "No LLM API key configured" });
  }

  const [prices, headlines] = await Promise.all([
    Promise.all(TICKERS.map(t => fetchPrice(SYMBOL_MAP[t]).then(px => ({ t, px })))),
    fetchNewsHeadlines(),
  ]);

  const priceMap = {};
  for (const { t, px } of prices) priceMap[t] = px;
  const today = new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});

  const stockLines = TICKERS.map(t => {
    const px = priceMap[t] || VPX[t] || ENTRIES[t];
    const ret = (((px - ENTRIES[t]) / ENTRIES[t]) * 100).toFixed(1);
    const pe = PE[t] == null ? "NM (trailing loss)" : (PE[t] * scaleK(t, px)).toFixed(1);
    const up = ((TGT[t] - px) / px) * 100;
    const ob = OB[t] == null ? "not disclosed" : `₹${OB[t].toLocaleString("en-IN")} Cr`;
    return `${t} (${NAMES[t][0]}): price ₹${Math.round(px)}, return ${ret}%, P/E ${pe}, consensus target ₹${TGT[t]} (${up >= 0 ? "+" : ""}${up.toFixed(1)}%), order book ${ob}`;
  }).join("\n");

  const headlineStr = headlines.length > 0
    ? headlines.map((h,i) => `${i+1}. ${h}`).join("\n")
    : "No live headlines available.";

  const factLines = FACTS.map(f => `[${f.id}] (${f.t.join(",")}) ${f.text}`).join("\n");
  const prompt = `Today is ${today}. NSE trades Mon-Fri, closing 15:30 IST. Background as of 27 December 2026:
- US-IRAN / OIL (tanker war escalating into year-end, Brent ~$91, 27 Dec): Iran has sharply stepped up attacks on Gulf shipping (at least eight tankers struck in a single day on 16-17 Dec, the most since the war began; further hits off Iraq, the UAE and Oman through Christmas, a Qatari LNG carrier damaged 22 Dec, near-daily Iranian claims of mine strikes near Hormuz on 24-27 Dec, none independently verified) to pressure the US naval blockade (175 vessels redirected since July per CENTCOM); UKMTO verified ~174 Hormuz transits in 10-16 Dec, ~80% below pre-war. Brent rebounded from a 4-month low near $84 (15 Dec) to $93.90 (22 Dec), then fell 3.5% after Trump said on 22 Dec there was no immediate plan for further US military action, settling ~$90.80 on 24 Dec; Tehran says no serious ceasefire talks are under way ('neither war nor peace'). For India, crude back near $91 adds some import-bill/rupee pressure; the structural domestic thesis stays intact and independent.
- RBI (4 Dec 2026): RAISED the repo rate 50bp to 6.00% (SDF 5.75%, MSF/Bank Rate 6.25%), stance 'calibrated tightening', a hawkish surprise vs the expected hold-or-25bp after CPI rose from 5.5% (Sep) to 6.1% (Oct) on food prices; a clear majority for 50bp with one member for 25bp and one neutral; FY27 GDP 7.5%, CPI 5.3% (Q3 ~6.3%), rate cuts off the table. November CPI (released 14 Dec) rose further to 6.17% (food 9.04%), above the 6% upper tolerance band; next review in February, December CPI due 12 Jan. Firmer oil and higher rates are a broad-market headwind; defence demand is capex/policy driven and largely rate-insensitive.
- INDIA MARKET & DEFENCE (24-27 Dec): Nifty 50 closed at 25,280.4 on 24 Dec (-0.96% on the day, ~-1.5% from mid-Dec) on US rate worries, with IT and FMCG leading losses; markets shut 25 Dec and reopen 28 Dec. Defence catalysts: the IAF cleared Tejas Mk1A induction (reported 21 Dec; HAL hit a record ₹5,967 intraday and closed 24 Dec at ₹5,678; 16 GE F404 engines received, 25+ airframes ready, DGAQA signal-out pending; management targets 16-18 Mk1A in FY27) and brokers lifted HAL targets (Jefferies ₹6,800, Citi ₹6,770, Emkay ₹6,700, CLSA ₹6,270; JM Add ₹5,210); BEL disclosed ₹1,035 Cr of fresh orders since 10 Dec (23 Dec), which likely already includes the ₹440 Cr MoD contract for two Shakti EW suites signed on 22 Dec (do not add the two figures); Jefferies (15 Dec) has HAL as its preferred pick, BEL Buy ₹490, Data Patterns Buy ₹5,545, BDL ₹1,240, Astra ₹2,075. Movers 16-24 Dec: Unimech +11.7%, Cyient DLM +11%, Astra Microwave +7.4% (+5% on 24 Dec), MTAR +6.8%; laggards DCX -4.8%, Bharat Forge -4.7%. RBI at 6.00% (next review Feb); the DAC's ~₹2.12 lakh crore clearance (late Oct) underpins the pipeline; defence demand stays capex/policy driven and largely rate-insensitive.

FACTS (id, tickers it applies to, text):
${factLines}

PORTFOLIO DATA (fact id "data" can be used for any stock):
${stockLines}

RECENT NEWS (context only):
${headlineStr}

Choose 8-10 investment signals for different stocks. For each, pick ONE fact id that applies to that ticker (or "data" for its valuation line), rate it, and add one short sentence on what it means for that stock. Return ONLY this JSON (angle brackets are placeholders):
{"signals":[{"ticker":"<ticker>","fact":"<fact id or data>","type":"<STRONG BUY|BUY|HOLD|REDUCE|WATCH>","cat":"<Gov|Geo|Market>","conf":<40-90>,"why":"<one sentence, no digits>"}]}

Rules:
- Use each fact id at most once ("data" may repeat). The fact's tickers list must include the ticker.
- why: interpretation only, at most 25 words, no digits, no new events, orders or figures. The server shows the fact text itself.
- type: weigh the fact with the stock's consensus upside; a target below the price means HOLD, REDUCE or WATCH, never BUY.
- cat: Gov = orders and policy, Geo = geopolitics, Market = valuation, results and price moves.
- Return ONLY the JSON. No markdown fences. No text before or after.`;

  try {
    let raw = await callGroq(groqKey, prompt);
    if (!raw) raw = await callGemini(geminiKey, prompt);   // fallback if Groq is down
    raw = raw || "";
    raw = raw.replace(/```json\s*/g,"").replace(/```\s*/g,"").trim();
    // Sanitize literal control chars that Groq/Llama sometimes emits in JSON strings
    // Strip ALL control characters (including literal newlines/tabs) from raw.
    // Groq Llama sometimes emits raw \n inside JSON string values.
    // Replacing them all with spaces is safe — detail fields remain readable.
    raw = raw.replace(/[\x00-\x09\x0b\x0c\x0e-\x1f]/g, " ")  // strip ctrl except \n
             .replace(/\r\n|\r/g, " ")                              // normalise line endings
             .replace(/\n/g, " ");                                   // flatten all newlines
    const start = raw.indexOf("{");
    const end   = raw.lastIndexOf("}");
    if (start === -1 || end === -1) throw new Error("No JSON found in response");
    const parsed = JSON.parse(raw.slice(start, end + 1));
    if (!Array.isArray(parsed.signals)) throw new Error("Invalid JSON structure");

    // Compose each signal from a curated fact or the stock's data line (one per stock, max 10), then pad to six.
    const seen = new Set(), used = new Set(), signals = [];
    for (const x of parsed.signals) {
      const t = String(x && x.ticker || "").toUpperCase().replace(/[^A-Z]/g, "");
      if (seen.has(t)) continue;
      const v = checkSignal(x, priceMap[t] || VPX[t], today, used);
      if (!v) continue;
      seen.add(v.ticker); signals.push(v);
      if (signals.length >= 10) break;
    }
    const kept = signals.length;
    const pad = TICKERS.filter(t => !seen.has(t)).map(t => ({ t, px: priceMap[t] || VPX[t] }))
      .sort((a, b) => Math.abs((TGT[b.t] - b.px) / b.px) - Math.abs((TGT[a.t] - a.px) / a.px));
    for (const o of pad) { if (signals.length >= 6) break; signals.push(dataSignal(o.t, o.px, today)); }
    signals.forEach((s, n) => { s.id = n + 1; });

    res.setHeader("Cache-Control", "s-maxage=14400, stale-while-revalidate=3600");
    res.setHeader("Content-Type", "application/json");
    return res.status(200).json({ ok: true, signals, consensus: {}, generatedAt: today,
      grounding: { received: parsed.signals.length, kept, padded: signals.length - kept } });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
