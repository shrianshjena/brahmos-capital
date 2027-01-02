/**
 * Geopolitical Event Cards  (100% free)
 * Model: Groq Llama 70B (dedicated — Gemini reserved for Ask Shri chat)
 * Cached 1 hour on Vercel edge.
 */

async function fetchGeoNews() {
  const feeds = [
    "https://news.google.com/rss/search?q=Iran+strikes+Israel+US+Gulf+when:3d&hl=en-IN&gl=IN&ceid=IN:en",
    "https://news.google.com/rss/search?q=Ukraine+Taiwan+nato+conflict+2026&hl=en&gl=US&ceid=US:en",
    "https://news.google.com/rss/search?q=India+defence+budget+export+BrahMos+Tejas&hl=en-IN&gl=IN&ceid=IN:en",
  ];
  const results = await Promise.allSettled(feeds.map(url => fetch(url).then(r => r.text()).catch(() => "")));
  const allTitles = new Set();
  for (const r of results) {
    if (r.status !== "fulfilled" || !r.value) continue;
    [...r.value.matchAll(/<title><!\[CDATA\[(.*?)\]\]><\/title>/g)]
      .forEach(m => { if (!m[1].includes("Google News") && m[1].length > 20) allTitles.add(m[1]); });
  }
  return [...allTitles].slice(0, 20);
}

// Primary: Groq (gpt-oss). Falls back to Gemini if Groq is unavailable
// (e.g. a model decommission or outage) so the geo feed never goes fully dark.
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
            { role:"system", content:"You are a geopolitical risk analyst for Indian defence stocks. Return ONLY valid JSON — no markdown, no explanation." },
            { role:"user", content:prompt }
          ],
          max_tokens:4000,
          temperature:0.4,
          reasoning_effort:"low",
          stream:false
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
          systemInstruction:{ parts:[{ text:"You are a geopolitical risk analyst for Indian defence stocks. Return ONLY valid JSON — no markdown, no explanation." }] },
          contents:[{ role:"user", parts:[{ text:prompt }] }],
          generationConfig:{ maxOutputTokens:4000, temperature:0.4, thinkingConfig:{ thinkingBudget:0 } },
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

  const headlines = await fetchGeoNews();
  const today = new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
  const headlineStr = headlines.length > 0
    ? headlines.map((h,i) => `${i+1}. ${h}`).join("\n")
    : "No live headlines. Use your knowledge of current global events as of 2026.";

  const prompt = `Today is ${today}. You are operating with full knowledge of events as of 2 January 2027.

MANDATORY CURRENT EVENTS you must include as cards (order them NEWEST first):
1. US and Israel Resume Major Strikes on Iran; Tehran Fires at Israel and Gulf States (2 Jan 2027): CONFIRMED: the US and Israel launched large-scale strikes on Iran late on 1 Jan (US time), the first major operations in more than three months; CENTCOM says combat operations against the IRGC are ongoing (GBU-43 MOAB on an IRGC-used island, Tomahawks from destroyers), the IDF says 200+ Israeli aircraft took part, the IAEA says Iran reported attacks on Fordow with no rise in off-site radiation, and Iranian state TV confirmed the death of Saeed Jalili; Iran fired missiles and drones at Israel and at targets in Saudi Arabia, the UAE, Qatar, Kuwait and Jordan (Saudi Arabia intercepted five ballistic missiles aimed at Al-Kharj; drones hit the US embassies in Riyadh and Baghdad); interception debris killed an Indian national in Dubai (Dubai Media Office); PM Modi chaired the CCS on 2 Jan; the IRGC says tankers may not dock at Gulf and Gulf of Oman terminals from 13:30 GMT on 2 Jan and calls defiant terminals legitimate targets. UNCONFIRMED (always label as such): whether Supreme Leader Mojtaba Khamenei was killed (Israeli and US officials say he was targeted; Trump put it at '50-50, maybe 70-30'; Tehran silent) and IRGC claims of hits on the US Fifth Fleet in Bahrain and on Oman. Trump says the campaign is 'not finished by a long shot' and threatens Iran's power plants if Gulf energy sites are hit; Saudi Arabia urges a return to Qatar-Pakistan mediation; Iran sought an emergency UNSC meeting. OIL: Brent settled $90.33 on 31 Dec (+7.1%, ~+48% in 2026), WTI rose ~8% in weekend trading on IG, and Phillip Nova and Eurasia Group see $100 as possible when futures reopen. PRECEDENT: on 2 Mar 2026, the first session after Epic Fury began, the Nifty India Defence index rose 1.1% in early trade while the Nifty 50 fell 1% (JM Financial: upstream energy and defence relatively supported, OMCs, paints, tyres and aviation under pressure; Antique: BEL and BDL depend partly on Israeli supply chains). Report the Khamenei claim only as unconfirmed. For Indian defence: air and missile defence (BEL, BDL, ASTRAMICRO, DATAPATTNS, APOLLOMICRO), counter-drone (ZENTEC, PARAS, IDEAFORGE), munitions (SOLARINDS, PREMEXPLN, BHARATFORG) and maritime security (MAZDOCK, GRSE, COCHINSHIP) are the direct channels; BEL, BDL and DCXINDIA carry Israel-linked supply-chain risk. Context: December was the worst month for shipping since the war began and a drone strike near Hormuz killed an Indian seafarer on 28 Dec. Impact: ACTIVE WAR, colorType red, score 9, hot true.
2. AMCA Prototypes Go to a Bharat Forge-BEML-Data Patterns Consortium; HAL Fails to Qualify (25 Dec 2026): ADA notified the consortium as L1 for the ~₹15,000 Cr programme to build five flying prototypes and a structural test specimen of India's fifth-generation fighter; the purchase order goes to a new consortium company, work is to start in early January and the first prototype is targeted for 2029. Tata Advanced Systems and an L&T-BEL-Dynamatic consortium lost. Positive for BHARATFORG, BEML, DATAPATTNS; a setback for HAL's monopoly on Indian fighters.
3. IAF Clears Tejas Mk1A Induction; First Jets Due in Early January (21 Dec 2026): the Indian Air Force cleared induction of the Tejas Mk1A, easing the GE F404 engine bottleneck that gated deliveries for most of 2026 (HAL now has 16 engines and 25+ airframes ready; a DGAQA signal-out certificate is the last step before handover). HAL rose as much as 7.3% to a record ₹5,967; management targets 16-18 Mk1A deliveries in FY27, and brokers lifted targets (Jefferies ₹6,800, Citi ₹6,770, Emkay ₹6,700, CLSA ₹6,270). The Mk1A is 40-45% of HAL's order book, so delivery cadence through Q4 FY27 is now the key swing factor; supply-chain beneficiaries include BEL (avionics/EW), ASTRAMICRO (Uttam AESA radar hardware) and DATAPATTNS. colorType green, score 8, hot true.
4. DAC Clears ~₹2.12 Lakh Crore Procurement; Defence Stocks Jump Up to 9% (late Oct 2026) — the Defence Acquisition Council approved a fresh ~₹2.12 lakh crore package of capital-acquisition proposals for the Army, Navy and Air Force, reinforcing the multi-year domestic order pipeline and the Make-in-India/indigenisation drive. Defence names rallied up to 9% on the news (Data Patterns, Paras Defence, Apollo Micro, BEL, HAL among movers). A clear positive offset to the oil/macro headwind, underscoring that India's defence demand is capex- and policy-driven and largely independent of the oil price. Beneficiaries span HAL, BEL, BDL, MAZDOCK, PARAS, APOLLOMICRO, DATAPATTNS. colorType green, score 8, hot false.
5. P-75I Stealth Submarine Programme Cleared (Jun 2026) — Ministry of Finance approved; only CCS sign-off remains before the ~₹70,000 Cr Navy order. Mazagon Dock (front-runner) delivered the 6th & final P-17A frigate. colorType green, score 8.
6. India Record FY26 Defence Production ₹1.78 Lakh Cr — record domestic output underscores indigenisation and long-term order visibility; alongside record order books it anchors the structural growth runway. colorType green, score 7.
7. India–Vietnam BrahMos Deal Signed (30 May 2026): ~₹6,000 Cr ($629M) Block-3 export; Indonesia pact in final stages; Philippines first buyer (2022). Positive for BDL, HAL, BEL, DATAPATTNS, PARAS. colorType green, score 8.
8. Ukraine War Year 5 (Dec 2026): short US-brokered holiday truces (Christmas 24-26 Dec, New Year 31 Dec-2 Jan, Orthodox Christmas 6-8 Jan) but no durable peace; NATO and European rearmament continuing. colorType blue, score 7.

Additional context from today's news headlines:
${headlineStr}

Generate 8 geopolitical event cards relevant to Indian defence stocks, ordered NEWEST date first. Return ONLY a raw JSON array.

[
  {
    "id": 1,
    "title": "Concise event title",
    "region": "Middle East",
    "impact": "ACTIVE WAR",
    "score": 9,
    "date": "28 Feb 2026",
    "hot": true,
    "detail": "2-3 sentence analysis of what this means for Indian defence stocks specifically. Mention specific companies or sectors that benefit.",
    "tickers": ["BDL","HAL"],
    "colorType": "red"
  }
]

Rules:
- impact: ACTIVE WAR / ESCALATING / YEAR 4 / RISING RISK / BULLISH / LT BULL / NEUTRAL
- colorType: red=war, orange=escalating, blue=ongoing, green=India bullish, teal=long-term
- hot: true only for ACTIVE WAR or ESCALATING
- score: 1-10 impact on Indian defence stocks
- tickers from: HAL,BEL,MAZDOCK,COCHINSHIP,GRSE,BDL,DATAPATTNS,PARAS,ZENTEC,SOLARINDS,MTAR,BHARATFORG,ASTRAMICRO,BEML,APOLLOMICRO,MIDHANI,IDEAFORGE,PREMEXPLN,UNIMECH,PTCIND,DCXINDIA,DYNAMATECH,AVANTEL,AXISCADES,CYIENTDLM,SECTOR
- Include a mix: active conflicts, India policy/budget, export deals, tech programmes
- Accuracy: use only facts given above or in the headlines. Do not invent contract values, technologies or dates. Deliveries convert an order book into revenue; they do not add to it. Label any claim the list marks as unconfirmed as unconfirmed.
- Return ONLY the JSON array. Nothing else.`;

  try {
    let raw = await callGroq(groqKey, prompt);
    if (!raw) raw = await callGemini(geminiKey, prompt);   // fallback if Groq is down
    raw = raw || "";
    raw = raw.replace(/```json\s*/g,"").replace(/```\s*/g,"").trim();
    // Sanitize literal control chars that Groq/Llama sometimes emits in JSON strings
    raw = raw.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, " ");
    const start = raw.indexOf("[");
    const end   = raw.lastIndexOf("]");
    if (start === -1 || end === -1) throw new Error("No JSON array in response");
    const events = JSON.parse(raw.slice(start, end + 1));
    if (!Array.isArray(events)) throw new Error("Not an array");

    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=600");
    res.setHeader("Content-Type", "application/json");
    return res.status(200).json({ ok: true, events, generatedAt: today });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
