/**
 * AI Investment Signals + Consensus  (100% free)
 * Model: Groq openai/gpt-oss-120b with a Gemini fallback. Cached 4 hours on Vercel edge.
 * Signals are grounded: the model only picks a curated FACT (or the stock's data line) per ticker and rates it;
 * the server composes title, detail and category from the fact, so the model cannot add or alter any claim. Consensus comes from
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
  HAL:37.5, BEL:46.2, MAZDOCK:30.6, COCHINSHIP:43.8, GRSE:29.4, BDL:80.0, DATAPATTNS:116.3,
  PARAS:114.4, ZENTEC:77.7, SOLARINDS:81.5, MTAR:113.2, BHARATFORG:89.4, ASTRAMICRO:83.6, BEML:129.4,
  APOLLOMICRO:107.6, MIDHANI:48.4, IDEAFORGE:134.0, PREMEXPLN:108.9, UNIMECH:113.4, PTCIND:284.1, DCXINDIA:null,
  DYNAMATECH:132.6, AVANTEL:127.1, AXISCADES:128.6, CYIENTDLM:61.7
};

// Calibration price for PE (1 Jan 2027 close), consensus targets (CONSENSUS_STATIC) and latest disclosed
// order books in ₹ Cr (null = not disclosed). Keep in sync with src/App.jsx; reconcile.py checks all three.
const VPX = {HAL:5380.5, BEL:404.75, MAZDOCK:1859.1, COCHINSHIP:1044.5, GRSE:2101.6, BDL:1067, DATAPATTNS:5065, PARAS:1454.3, ZENTEC:1827.6, SOLARINDS:20400, MTAR:7081, BHARATFORG:1833.3, ASTRAMICRO:1863.2, BEML:2528.5, APOLLOMICRO:400.9, MIDHANI:385.3, IDEAFORGE:802.55, PREMEXPLN:562.2, UNIMECH:1956.5, PTCIND:25210, DCXINDIA:139.98, DYNAMATECH:14826, AVANTEL:132.56, AXISCADES:1834.1, CYIENTDLM:652.9};
const TGT = {HAL:6125, BEL:500, MAZDOCK:2375, COCHINSHIP:1460, GRSE:2640, BDL:1250, DATAPATTNS:4750, PARAS:1440, ZENTEC:1850, SOLARINDS:23000, MTAR:8970, BHARATFORG:2390, ASTRAMICRO:1800, BEML:2332, APOLLOMICRO:450, MIDHANI:495, IDEAFORGE:865, PREMEXPLN:740, UNIMECH:1950, PTCIND:21500, DCXINDIA:155, DYNAMATECH:12000, AVANTEL:185, AXISCADES:2353, CYIENTDLM:706};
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

// The review's lead geopolitical fact; the panel always carries one signal from it (see handler).
const LEAD_GEO = { fact: "iran_strikes", tickers: ["BEL","BDL","ASTRAMICRO","DATAPATTNS","SOLARINDS","ZENTEC","APOLLOMICRO","PARAS"] };

// Curated, verified facts the model may attach to a stock (refresh each review). t = tickers it applies to ("*" = any);
// tone:"neg" marks adverse facts, which the server never labels BUY; tone:"pos" marks favourable ones, never labelled REDUCE.
const FACTS = [
  { id:"tejas", t:["HAL"], cat:"Gov", tone:"pos", title:"IAF Clears Tejas Mk1A Induction", text:"The IAF cleared Tejas Mk1A induction (reported 21 Dec 2026): HAL has 16 GE F404 engines and 25+ airframes ready, with a DGAQA signal-out the last step before handover. The stock hit a record ₹5,967 intraday, management targets 16-18 Mk1A deliveries in FY27, and the first jets are expected to be handed over in early January 2027." },
  { id:"hal_targets", t:["HAL"], cat:"Market", tone:"pos", title:"Brokers Lift HAL Targets After Tejas Clearance", text:"Brokers raised HAL targets after the Tejas clearance: Jefferies ₹6,800, Citi ₹6,770, Emkay ₹6,700 and CLSA ₹6,270, with JM at Add ₹5,210. The platform consensus is ₹6,125." },
  { id:"bel_orders", t:["BEL"], cat:"Gov", tone:"pos", title:"₹1,035 Cr of Fresh Orders Since 10 Dec", text:"BEL disclosed ₹1,035 Cr of fresh orders since 10 Dec (23 Dec), which likely already includes the ₹440 Cr MoD contract for two Shakti EW suites signed on 22 Dec. Its order book was ₹68,717 Cr at Q2 FY27." },
  { id:"qrsam", t:["BEL","BDL","ASTRAMICRO","APOLLOMICRO"], cat:"Gov", title:"QRSAM Award Still Pending", text:"The ~₹30,000 Cr QRSAM air-defence order (BEL as lead) is still unsigned as of December 2026, although DRDO handed BEL the QRSAM and Pralay technology licences on 12 December. BDL, Astra Microwave and Apollo Micro are seen as beneficiaries once it is placed." },
  { id:"iran_strikes", t:["BEL","BDL","ASTRAMICRO","DATAPATTNS","APOLLOMICRO","ZENTEC","PARAS","IDEAFORGE","SOLARINDS","PREMEXPLN","BHARATFORG"], cat:"Geo", title:"US and Israel Resume Major Strikes on Iran", text:"The US and Israel resumed large-scale strikes on Iran late on 1 January and Iran retaliated against Israel and US-linked targets across the Gulf. Air and missile defence, counter-drone systems and munitions are the war's clearest procurement lessons and stay at the top of India's spending list; orders and execution, not the conflict, still drive earnings." },
  { id:"tanker", t:["MAZDOCK","COCHINSHIP","GRSE","AVANTEL"], cat:"Geo", title:"Tanker Ban Keeps Maritime Security a Priority", text:"The IRGC says tankers may not dock at Gulf and Gulf of Oman oil terminals from 2 January, as US and Israeli strikes on Iran resume, after a December in which a drone strike near Hormuz killed an Indian seafarer and IMO counted 187 attacks and 33 seafarer deaths region-wide. Naval, escort and mine-countermeasure spending stays a priority." },
  { id:"israel_link", t:["BEL","BDL","DCXINDIA"], cat:"Geo", tone:"neg", title:"Israel-Linked Supply Chain in Focus", text:"With Iran firing at Israel again, brokers' warning from March 2026 that BEL and BDL depend partly on Israeli supply chains is back in focus, and DCX Systems sells mainly to Israeli defence OEMs." },
  { id:"astra_ob", t:["ASTRAMICRO"], cat:"Gov", tone:"pos", title:"Order Book Reaches ₹3,937 Cr", text:"Astra Microwave's standalone order book reached ₹3,937 Cr at 30 Sep 2026, led by the ₹2,205 Cr HAL order (31 Jul) for Uttam AESA radar hardware, executed over five years. Jefferies' target is ₹2,075." },
  { id:"dac", t:["HAL","BEL","BDL","MAZDOCK","PARAS","APOLLOMICRO","DATAPATTNS"], cat:"Gov", tone:"pos", title:"DAC Clearances Underpin the Order Pipeline", text:"The Defence Acquisition Council cleared about ₹2.12 lakh crore of procurement in late October 2026, after ~₹52,000 Cr on 3 Jul, sustaining a multi-year domestic order pipeline that does not depend on the oil price." },
  { id:"p75i", t:["MAZDOCK"], cat:"Gov", title:"P-75I Submarines Await Final Clearance", text:"The ~₹70,000 Cr P-75I submarine programme, with Mazagon Dock as front-runner, was cleared by the Ministry of Finance in Jun 2026, with CCS approval the last step reported." },
  { id:"grse_ob", t:["GRSE"], cat:"Market", tone:"pos", title:"₹44,846 Cr Order Book at the Lowest P/E", text:"GRSE's order book stood at ₹44,846 Cr after the NGC award (Q2 FY27 call), and at about 29x trailing earnings it is the cheapest stock in the 25-name universe." },
  { id:"cochin_q2", t:["COCHINSHIP"], cat:"Market", tone:"neg", title:"Weak Q2 Earnings Momentum", text:"Cochin Shipyard reported a Q2 FY27 profit of ₹54 Cr, the weakest earnings momentum among the listed shipbuilders; Choice kept a Buy with a ₹1,565 target on 11 Nov." },
  { id:"dp_targets", t:["DATAPATTNS"], cat:"Market", title:"Brokers Split on Data Patterns", text:"Jefferies rates Data Patterns a Buy with a ₹5,545 target (15 Dec), while HDFC Securities raised its target to ₹4,500 (23 Dec). The platform consensus is ₹4,750." },
  { id:"bdl_exec", t:["BDL"], cat:"Market", tone:"neg", title:"Execution Is the Swing Factor", text:"BDL converted just 2.2% of its order book to revenue in Q1 FY27, against Mazagon Dock's 16.2%. Its order book was ₹27,706 Cr at 31 Oct 2026, and Jefferies' target is ₹1,240." },
  { id:"amca", t:["BHARATFORG", "BEML", "DATAPATTNS"], cat:"Gov", tone:"pos", title:"Named L1 for the ₹15,000 Cr AMCA Prototypes", text:"A consortium led by Bharat Forge, with BEML and Data Patterns, was notified as the lowest bidder to build five flying prototypes and a structural test specimen of the Advanced Medium Combat Aircraft (about ₹15,000 Cr; disclosed 25 December). The purchase order will be placed on a new company the consortium sets up; the first prototype is targeted for 2029, and series production is years away." },
  { id:"hal_amca", t:["HAL"], cat:"Market", tone:"neg", title:"Misses the AMCA Prototype Role", text:"HAL failed to qualify on technical grounds for the ₹15,000 Cr AMCA prototype programme, which went to a Bharat Forge-led consortium, and HAL shares fell about 5% between 24 December and 1 January; its Tejas Mk1A and helicopter backlog is unaffected." },
  { id:"cyient_cut", t:["CYIENTDLM"], cat:"Market", tone:"neg", title:"Second FY27 Guidance Cut", text:"Cyient DLM cut FY27 revenue-growth guidance to 20-25% (from 25-30%) and EBITDA-margin guidance to 7.5-8% (from 9-10%) on 24 December, citing raw-material shortages and supply-chain disruptions; the stock fell about 30% to ₹652.90 by 1 January. JPMorgan is Underweight (₹530, FY27 EPS estimate cut 28%) and Kotak Sell (₹710)." },
  { id:"beml_order", t:["BEML"], cat:"Gov", tone:"pos", title:"₹284 Cr MoD Order; Order Book Tops ₹22,000 Cr", text:"BEML won a ₹284.17 Cr Ministry of Defence order for High Mobility Vehicles (8x8) on 22 December, management says its order book has crossed ₹22,000 Cr, and the stock rose 6.1% between 24 December and 1 January." },
  { id:"solar_export", t:["SOLARINDS"], cat:"Gov", tone:"pos", title:"₹3,400 Cr of Defence Export Orders", text:"Solar Industries and a subsidiary won defence export orders worth about ₹3,400 Cr from international customers on 29 December, to be executed over five years; the customers and products were not disclosed. Earlier 2026 export awards were ₹830 Cr (January) and ₹1,076 Cr (May)." },
  { id:"premier_order", t:["PREMEXPLN"], cat:"Gov", tone:"pos", title:"₹375 Cr MoD Countermeasures Order", text:"Premier Explosives received Ministry of Defence orders worth ₹374.84 Cr (including GST) for countermeasures on 28 December, to be delivered within 12 months, equal to about 23% of its ₹1,642 Cr October order book." },
  { id:"solar_mv", t:["SOLARINDS"], cat:"Market", title:"Rating Trimmed After the Rally", text:"Solar Industries rose 4.9% between 24 December and 1 January to ₹20,400. Aditya Birla Money has cut it to Add with a ₹22,100 target (cited 30 December), while Antique's 9 December target is ₹24,418; the S&P Global median target across 17 analysts is ₹23,000." },
  { id:"mtar_targets", t:["MTAR"], cat:"Market", tone:"pos", title:"Every Named Broker Rates It Buy", text:"All six brokers with a named call on MTAR rate it Buy: JM kept ₹9,375 on 2 December, Motilal Oswal has ₹9,000 (26 Nov) and ARETE ₹7,090 (16 Nov), with Philip Capital, Asit C Mehta and Arihant between ₹8,125 and ₹9,639. Their median target is about ₹8,970, although the stock trades at about 113x trailing earnings." },
  { id:"axiscades_cov", t:["AXISCADES"], cat:"Market", title:"Thin Coverage, Bullish Named Calls", text:"Few brokers cover Axiscades: Elara (Buy, ₹2,500) and Arihant Capital (Buy, ₹2,353) were cited on 30 December, while TipRanks shows one Hold at ₹1,387. The stock trades at about 129x trailing earnings." },
  { id:"axiscades_mv", t:["AXISCADES"], cat:"Market", title:"Jumps Into Year-End", text:"Axiscades rose 5.4% between 24 December and 1 January, including a 9.4% jump on 30 December." },
  { id:"ideaforge_mv", t:["IDEAFORGE"], cat:"Market", tone:"neg", title:"Falls 11% in the Year-End Week", text:"ideaForge fell 11.3% between 24 December and 1 January, including about 9% on 28 December, with no company-specific catalyst disclosed." },
  { id:"avantel_mv", t:["AVANTEL"], cat:"Market", tone:"neg", title:"Slides in the Year-End Week", text:"Avantel fell 8.2% between 24 December and 1 January, including a 7% drop on 30 December." },
  { id:"paras_mv", t:["PARAS"], cat:"Market", tone:"neg", title:"Extends Its Decline", text:"Paras Defence fell 7.8% between 24 December and 1 January." },
  { id:"dcx_lag", t:["DCXINDIA"], cat:"Market", tone:"neg", title:"Lagging and Loss-Making", text:"DCX Systems fell 4.5% between 24 December and 1 January and is loss-making on a trailing twelve-month basis." },
  { id:"macro", t:["*"], cat:"Geo", title:"Oil, Rates and a Weak Year for the Nifty", text:"Brent ended 2026 near $90 after its biggest annual gain since 2021, November CPI is 6.17% after the RBI's 4 December hike to 6.00%, and the Nifty 50 fell about 3.1% in 2026, its first annual loss since 2015, as FPIs withdrew about ₹1.06 lakh crore; defence demand stays capex and policy driven." },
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
    base = { title: f.title, detail: f.text, cat: f.cat, tone: f.tone };
  }
  const up = (TGT[t] - px) / px;
  let ty = String(s.type || "").toUpperCase(); if (!SIG_TYPES.includes(ty)) ty = "WATCH";
  if (up < 0 && (ty === "BUY" || ty === "STRONG BUY")) ty = "HOLD";   // never BUY against a below-price consensus
  if (base.tone === "neg" && (ty === "BUY" || ty === "STRONG BUY")) ty = "HOLD";   // a negative fact cannot headline a BUY
  if (base.tone === "pos" && ty === "REDUCE") ty = "HOLD";   // nor can a favourable fact headline a REDUCE
  return { id: 0, ticker: t, type: fid === "data" ? base.type : ty, cat: base.cat || "Market",
    conf: Math.max(40, Math.min(90, Math.round(Number(s.conf) || 60))), date: today,
    title: base.title, detail: base.detail };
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

  const factLines = FACTS.map(f => `[${f.id}] (${f.t.join(",")}) ${f.title}: ${f.text}`).join("\n");
  const prompt = `Today is ${today}. NSE trades Mon-Fri, closing 15:30 IST. Background as of 2 January 2027 (NSE last traded 1 Jan):
- US-IRAN WAR RESUMED (2 Jan 2027): CONFIRMED: the US and Israel launched large-scale strikes on Iran late on 1 Jan (US time), the first major operations in more than three months; CENTCOM says combat operations against the IRGC are ongoing (GBU-43 MOAB on an IRGC-used island, Tomahawks from destroyers), the IDF says 200+ Israeli aircraft took part, the IAEA says Iran reported attacks on Fordow with no rise in off-site radiation, and Iranian state TV confirmed the death of Saeed Jalili; Iran fired missiles and drones at Israel and at targets in Saudi Arabia, the UAE, Qatar, Kuwait and Jordan (Saudi Arabia intercepted five ballistic missiles aimed at Al-Kharj; drones hit the US embassies in Riyadh and Baghdad); interception debris killed an Indian national in Dubai (Dubai Media Office); PM Modi chaired the CCS on 2 Jan; the IRGC says tankers may not dock at Gulf and Gulf of Oman terminals from 13:30 GMT on 2 Jan and calls defiant terminals legitimate targets. UNCONFIRMED (always label as such): whether Supreme Leader Mojtaba Khamenei was killed (Israeli and US officials say he was targeted; Trump put it at '50-50, maybe 70-30'; Tehran silent) and IRGC claims of hits on the US Fifth Fleet in Bahrain and on Oman. Trump says the campaign is 'not finished by a long shot' and threatens Iran's power plants if Gulf energy sites are hit; Saudi Arabia urges a return to Qatar-Pakistan mediation; Iran sought an emergency UNSC meeting. OIL: Brent settled $90.33 on 31 Dec (+7.1%, ~+48% in 2026), WTI rose ~8% in weekend trading on IG, and Phillip Nova and Eurasia Group see $100 as possible when futures reopen. PRECEDENT: on 2 Mar 2026, the first session after Epic Fury began, the Nifty India Defence index rose 1.1% in early trade while the Nifty 50 fell 1% (JM Financial: upstream energy and defence relatively supported, OMCs, paints, tyres and aviation under pressure; Antique: BEL and BDL depend partly on Israeli supply chains). For India, dearer crude pressures the rupee and inflation; the structural domestic thesis stays intact.
- RBI (4 Dec 2026): RAISED the repo rate 50bp to 6.00% (SDF 5.75%, MSF/Bank Rate 6.25%), stance 'calibrated tightening', a hawkish surprise vs the expected hold-or-25bp after CPI rose from 5.5% (Sep) to 6.1% (Oct) on food prices; a clear majority for 50bp with one member for 25bp and one neutral; FY27 GDP 7.5%, CPI 5.3% (Q3 ~6.3%), rate cuts off the table. November CPI (released 14 Dec) rose further to 6.17% (food 9.04%), above the 6% upper tolerance band; next review in February, December CPI due 12 Jan. Firmer oil and higher rates are a broad-market headwind; defence demand is capex/policy driven and largely rate-insensitive.
- INDIA MARKET & DEFENCE (24 Dec - 1 Jan): the Nifty 50 ended 2026 at 25,309.9 (-3.1% for the year, its first annual loss since 2015) and closed 1 Jan 2027 at 25,275.5; FPIs pulled ~₹1.06 lakh crore from equities in 2026; defence stocks fell four straight sessions to 29 Dec on profit-taking. AMCA: a Bharat Forge-led consortium with BEML and Data Patterns was named L1 for the ~₹15,000 Cr programme to build five prototypes (disclosed 25 Dec; HAL failed to qualify technically; Tata and an L&T-BEL-Dynamatic consortium lost). Cyient DLM cut FY27 guidance on 24 Dec and fell ~30% by 1 Jan. The IAF cleared Tejas Mk1A induction (first jets expected in early January). RBI at 6.00% (next review Feb); defence demand stays capex/policy driven and largely rate-insensitive. Orders: Solar Industries ~₹3,400 Cr of defence exports over five years (29 Dec); Premier Explosives ₹374.84 Cr MoD countermeasures (28 Dec).

FACTS (id, tickers it applies to, text):
${factLines}

PORTFOLIO DATA (fact id "data" can be used for any stock):
${stockLines}

RECENT NEWS (context only):
${headlineStr}

Choose 8-10 investment signals for different stocks. For each, pick ONE fact id that applies to that ticker (or "data" for its valuation line) and rate it. The server shows the fact text itself, so do not write any text. Return ONLY this JSON (angle brackets are placeholders):
{"signals":[{"ticker":"<ticker>","fact":"<fact id or data>","type":"<STRONG BUY|BUY|HOLD|REDUCE|WATCH>","conf":<40-90>}]}

Rules:
- Use each fact id at most once ("data" may repeat). The fact's tickers list must include the ticker.
- Prefer the newest and most material facts (the 2 Jan US-Iran escalation, AMCA, Tejas, guidance changes); use "data" for stocks without a fact.
- type: weigh the fact with the stock's consensus upside in PORTFOLIO DATA; a target below the price means HOLD, REDUCE or WATCH, never BUY. conf: how strongly the evidence supports the type.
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
    // The lead geopolitical theme always has a signal: if the model chose no Geo fact, add one from
    // LEAD_GEO on the first eligible stock not already shown, typed from its consensus upside.
    let forced = 0;
    if (!signals.some(s => s.cat === "Geo")) {
      const f = FACTS.find(x => x.id === LEAD_GEO.fact);
      const t = f && LEAD_GEO.tickers.find(k => f.t.includes(k) && !seen.has(k));
      if (t) {
        const px = priceMap[t] || VPX[t], up = ((TGT[t] - px) / px) * 100;
        signals.unshift({ id: 0, ticker: t, type: up >= 15 ? "BUY" : up >= 0 ? "HOLD" : "WATCH", cat: f.cat, conf: 60, date: today, title: f.title, detail: f.text });
        seen.add(t); forced = 1; if (signals.length > 10) signals.pop();
      }
    }
    const beforePad = signals.length;
    const pad = TICKERS.filter(t => !seen.has(t)).map(t => ({ t, px: priceMap[t] || VPX[t] }))
      .sort((a, b) => Math.abs((TGT[b.t] - b.px) / b.px) - Math.abs((TGT[a.t] - a.px) / a.px));
    for (const o of pad) { if (signals.length >= 6) break; signals.push(dataSignal(o.t, o.px, today)); }
    signals.forEach((s, n) => { s.id = n + 1; });

    res.setHeader("Cache-Control", "s-maxage=14400, stale-while-revalidate=3600");
    res.setHeader("Content-Type", "application/json");
    return res.status(200).json({ ok: true, signals, consensus: {}, generatedAt: today,
      grounding: { received: parsed.signals.length, kept, forcedGeo: forced, padded: signals.length - beforePad } });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
