/**
 * AI Investment Signals + Consensus  (100% free)
 * Model: Groq Llama 70B (dedicated — Gemini reserved for Ask Shri chat)
 * Cached 4 hours on Vercel edge.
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
    const px = priceMap[t] || ENTRIES[t];
    const ret = (((px - ENTRIES[t]) / ENTRIES[t]) * 100).toFixed(1);
    return `${t}:₹${Math.round(px)} ret${ret}% pe${PE[t]??"NM"}`;
  }).join(" | ");

  const headlineStr = headlines.length > 0
    ? headlines.map((h,i) => `${i+1}. ${h}`).join("\n")
    : "No live headlines available.";

  const prompt = `Today is ${today}. NSE trades Mon–Fri, closing 15:30 IST.
You have full knowledge of events as of 27 December 2026, including:
- US-IRAN / OIL (tanker war escalating into year-end, Brent ~$91, 27 Dec): Iran has sharply stepped up attacks on Gulf shipping (at least eight tankers struck in a single day on 16-17 Dec, the most since the war began; further hits off Iraq, the UAE and Oman through Christmas, a Qatari LNG carrier damaged 22 Dec, near-daily Iranian claims of mine strikes near Hormuz on 24-27 Dec, none independently verified) to pressure the US naval blockade (175 vessels redirected since July per CENTCOM); UKMTO verified ~174 Hormuz transits in 10-16 Dec, ~80% below pre-war. Brent rebounded from a 4-month low near $84 (15 Dec) to $93.90 (22 Dec), then fell 3.5% after Trump said on 22 Dec there was no immediate plan for further US military action, settling ~$90.80 on 24 Dec; Tehran says no serious ceasefire talks are under way ('neither war nor peace'). For India, crude back near $91 adds some import-bill/rupee pressure; the structural domestic thesis stays intact and independent.
- RBI (4 Dec 2026): RAISED the repo rate 50bp to 6.00% (SDF 5.75%, MSF/Bank Rate 6.25%), stance 'calibrated tightening', a hawkish surprise vs the expected hold-or-25bp after CPI rose from 5.5% (Sep) to 6.1% (Oct) on food prices; a clear majority for 50bp with one member for 25bp and one neutral; FY27 GDP 7.5%, CPI 5.3% (Q3 ~6.3%), rate cuts off the table. November CPI (released 14 Dec) rose further to 6.17% (food 9.04%), above the 6% upper tolerance band; next review in February, December CPI due 12 Jan. Firmer oil and higher rates are a broad-market headwind; defence demand is capex/policy driven and largely rate-insensitive.
- INDIA MARKET & DEFENCE (24-27 Dec): Nifty 50 closed at 25,280.4 on 24 Dec (-0.96% on the day, ~-1.5% from mid-Dec) on US rate worries, with IT and FMCG leading losses; markets shut 25 Dec and reopen 28 Dec. Defence catalysts: the IAF cleared Tejas Mk1A induction (reported 21 Dec; HAL hit a record ₹5,967 intraday and closed 24 Dec at ₹5,678; 16 GE F404 engines received, 25+ airframes ready, DGAQA signal-out pending; management targets 16-18 Mk1A in FY27) and brokers lifted HAL targets (Jefferies ₹6,800, Citi ₹6,770, Emkay ₹6,700, CLSA ₹6,270; JM Add ₹5,210); BEL disclosed ₹1,035 Cr of fresh orders since 10 Dec (23 Dec), which likely already includes the ₹440 Cr MoD contract for two Shakti EW suites signed on 22 Dec (do not add the two figures); Jefferies (15 Dec) has HAL as its preferred pick, BEL Buy ₹490, Data Patterns Buy ₹5,545, BDL ₹1,240, Astra ₹2,075. Movers 16-24 Dec: Unimech +11.7%, Cyient DLM +11%, Astra Microwave +7.4% (+5% on 24 Dec), MTAR +6.8%; laggards DCX -4.8%, Bharat Forge -4.7%. RBI at 6.00% (next review Feb); the DAC's ~₹2.12 lakh crore clearance (late Oct) underpins the pipeline; defence demand stays capex/policy driven and largely rate-insensitive.
- INDIA DEFENCE (late Sep): BEL won fresh orders ~₹648 Cr (19 Sep; IR jammers/comms/cyber/thermal/AI), CLSA Outperform ₹522, HSBC initiated Buy on HAL ₹6,350; on 23 Sep Emkay published a constructive sector note (HAL & BEL top picks, Nifty India Defence +23% in 2026). Sector recovered from its 15 Sep dip before drifting with the broad market into early Oct.
- MACRO (16 Sep): the Fed HIKED 25bp to 3.75-4% (first hike since 2023, 12-0) citing spiralling oil-driven inflation; dot plot signals another possible in December; US 10y yield touched 5% then eased to ~4.93% as oil pulled back. Hawkish Fed + high oil pressures the rupee/FPI flows.
- INDIA DEFENCE (volatile fortnight): 8 Sep govt gave initial approval for ~$11bn of military purchases (BSE Defence +2.1%, HAL/BEL led); 11 Sep Nifty logged its 8th straight gain, defence rallied on govt talks for six next-gen submarines (P-75I follow-on); 15 Sep defence fell sharply (Defence index -5.5% to ~9,190, Solar -14%) breaching its 2-month MA amid a broad selloff (Sensex -2,200 pts in Sept); recovered up to 5% on 17 Sep on value buying. Order-pipeline thesis intact.
- SECTOR (21 Dec): the IAF cleared Tejas Mk1A induction, easing the engine bottleneck that gated deliveries for most of 2026 (only ~6 of 99 GE F404 engines had arrived by Aug; HAL now has 16 engines and 25+ airframes ready, with a DGAQA signal-out certificate the last step before handover); HAL touched a record ₹5,967. Order-book CONVERSION (BDL converted just 2.2% of its OB to revenue in Q1 vs Mazagon's 16.2%) remains the key execution variable, not just backlog size.
- SECTOR (18 Aug): MoD notified its sixth Positive Indigenisation List (SRIJAN portal — 33,000+ items offered, 15,700+ indigenised, ~₹9,000 Cr import substitution) reinforcing the Atmanirbhar/localisation theme for BEL/HAL/BDL.
- ASTRA Q1 FY27 (reported 10 Aug): consolidated PAT ₹12 Cr (-24% YoY), revenue ₹177 Cr (-11.5% YoY), EBITDA margin 18.7% on execution delays, stock -6-9%; BUT record order book ₹2,849 Cr (multi-year visibility). MD S.G. Reddy exits 30 Sep, Dr M.V. Reddy MD from 1 Oct.
- SECTOR (6 Aug): HAL/Mazagon/GRSE +up to 7% in a session on hopes of a 20-25% defence capex hike in the Union Budget. Apollo Micro won ₹213 Cr orders (DRDO/PSUs/private) + IPREK Prime Development Agency empanelment. Risk: HAL fining GE over a ~$716m engine crisis constraining Tejas Mk-1A.
- ASTRA MICROWAVE ₹2,205 Cr HAL ORDER (31 Jul): transformational order for 122 AAAU + 121 interface frames for the indigenous Uttam AESA radar (5-yr execution), larger than Astra's entire prior order book; stock +14% to record high, Q1 FY27 on 10 Aug. Mazagon Q1: PAT ₹550 Cr (+22% YoY), revenue +12%, EBITDA +48%, Antique BUY ₹3,275.
- Q1 FY27 RESULTS (27 Jul): BEL net profit ₹1,054 Cr (+8.7% YoY), revenue +25% YoY, FY27 margin guide 27%+ reiterated; Zen fell ~9% on an earnings miss. QRSAM was then expected in Q2 FY27 (still unsigned as of Dec 2026).
- CATALYST (Jul): MOFSL expected BEL to win the ~₹30,000 Cr QRSAM order within weeks (still unsigned as of Dec 2026; BEL cites documentation complexity); cascades to BDL, ASTRAMICRO, APOLLOMICRO. BROKER SPLIT: Kotak SELL Mazagon (₹1,950)/Solar (₹10,300), REDUCE BEL, ADD HAL (₹4,810); Antique Buy across the board. Stock selection > sector beta.
- DAC PROCUREMENT (3 Jul): DAC (Rajnath Singh) cleared ~₹52,000 Cr (further ~₹79,000 Cr referenced) — air-defence, unmanned/ISR, localisation — lifting the sector. Post-DAC: B&K Buy BEL (₹513)/HAL, Hold BDL; ICICI picks BEL/HAL/Astra/Solar (Buy PTC ₹21,000); Antique HAL ₹6,356, BEL ₹454, Solar ₹16,600, MDL ₹3,856. India FY26 defence production record ₹1.78L Cr.
- MARKET: defence sector rebounded sharply on 12 Jun (MTAR +13% recovering its Bloom Energy drop, PARAS +11%, DATAPATTNS +8%) after the 11 Jun profit-booking selloff. India structural drivers intact and independent of the ceasefire.
- P-75I stealth submarine programme approved by the Ministry of Finance (early Jun 2026) — only CCS sign-off left before the ~₹70,000 Cr Navy order; MAZDOCK front-runner, just delivered 6th & final P-17A frigate
- Order momentum: BEL booked ₹2,100 Cr fresh orders; GRSE launched first of 11 NG-OPVs; ZENTEC lowest bidder on AVNL weapon stations; US cleared $428M FMS to India; FY26 DAC approvals at all-time high
- ICICI Securities (8 Jun): FY27 order build-up to outpace FY26; top picks HAL, Solar Industries, Astra Microwave, BEL; Buy on PTC Industries, MIDHANI
- India–Vietnam BrahMos export deal SIGNED 30 May 2026 (~₹60,000 Cr / $629M, Block-3); Indonesia pact in final stages — bullish for BDL, HAL, BEL, DATAPATTNS, PARAS
- FY26 results: HAL record order book ₹2.54L Cr + ₹9,115 Cr PAT, FY27 guidance 10–12% rev growth / 30–31% EBITDA; BEL FY26 revenue ₹27,480 Cr / PAT ₹6,048 Cr / order book ₹73,882 Cr / ROE ~29%
- US–Iran war: TANKER WAR ESCALATING (27 Dec), Brent ~$91 after rebounding from a 4-month low near $84 (15 Dec) to $93.90 (22 Dec) on a record wave of Iranian attacks on Gulf shipping, then easing after Trump said there was no immediate plan for new US strikes; US naval blockade in force, no serious ceasefire talks; India's structural defence demand intact and independent of the oil price
- Ukraine war in year 4 — on-off ceasefire talks; continued NATO/European rearmament
- India FY27 defence budget ₹7.85L Cr (+15.2%); defence exports crossed ₹21,000+ Cr toward ₹50,000 Cr FY29 target
- Nifty India Defence index consolidated off its ~9,400 mid-Jun high as the war premium faded, still outperforming Nifty 50 YTD; sector P/E ~52–54, backed by record order books, record ₹1.78L Cr FY26 production and the 3 Jul DAC clearances
- Broker targets: HAL ₹4,800–6,360, BEL ₹450–500, MAZDOCK ~₹2,850

Analyse this NSE defence portfolio and return ONLY a valid JSON object — no markdown, no explanation, just the raw JSON.

PORTFOLIO DATA:
${stockLines}

RECENT NEWS:
${headlineStr}

Return this exact JSON structure:
{
  "signals": [
    {"id":1,"ticker":"HAL","type":"STRONG BUY","cat":"Gov","conf":88,"date":"${today}","title":"MoD Rs.5,200 Cr Helicopter Order","detail":"Ministry of Defence cleared 12 ALH Mk-IV helicopters worth Rs.5,200 Cr. Order book now exceeds Rs.1.1L Cr with 7-year revenue visibility."},
    {"id":2,"ticker":"BDL","type":"BUY","cat":"Geo","conf":81,"date":"${today}","title":"Iran Conflict Boosts Missile Demand","detail":"Escalating Middle East conflict accelerating Akash and Astra missile orders. BDL Q3 order inflows up 34% YoY with DRDO clearance for next-gen torpedoes."},
    ...generate 8-10 signals total with SPECIFIC, REAL-SOUNDING titles and details referencing actual numbers, order values, P/E levels, order book figures, and current geo-political events. Types: STRONG BUY / BUY / HOLD / REDUCE / WATCH...
  ],
  "consensus": {
    "HAL":{"buy":20,"hold":5,"sell":2,"target":5300,"brokers":["Motilal","HDFC Sec","Kotak","Nomura","CLSA"]},
    ...one entry for each of the 25 tickers...
  }
}

Rules:
- Use realistic analyst price targets grounded in actual recent broker research, NOT anchored to the current price. A target may imply upside OR downside — if a stock trades above fair value after a strong run, an honest target below the current price is correct. Do not inflate targets to manufacture upside.
- buy+hold+sell should roughly add to ~20 analysts per stock
- Brokers from: Motilal, HDFC Sec, Kotak, Emkay, ICICI Sec, Axis, Jefferies, Nomura, CLSA, Prabhudas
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
    if (!parsed.signals || !parsed.consensus) throw new Error("Invalid JSON structure");

    res.setHeader("Cache-Control", "s-maxage=14400, stale-while-revalidate=3600");
    res.setHeader("Content-Type", "application/json");
    return res.status(200).json({ ok: true, ...parsed, generatedAt: today });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
