/**
 * Geopolitical Event Cards  (100% free)
 * Model: Groq Llama 70B (dedicated — Gemini reserved for Ask Shri chat)
 * Cached 1 hour on Vercel edge.
 */

async function fetchGeoNews() {
  const feeds = [
    "https://news.google.com/rss/search?q=Iran+war+India+defence+2026&hl=en-IN&gl=IN&ceid=IN:en",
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

  const prompt = `Today is ${today}. You are operating with full knowledge of events as of 1 January 2027.

MANDATORY CURRENT EVENTS you must include as cards (order them NEWEST first):
1. US Weighs New Strikes as Tehran Calls Regional Talks; the Hormuz Tanker War Carries Into 2027 (1 Jan 2027): Trump said on 31 Dec no new strike was imminent but no decision had been made on resuming major operations (Iran 'misbehaving'); Brent jumped 5%+ to nearly $90 that day on strike reports. Iranian forces claimed seven to nine tankers hit their mines on 31 Dec (unverified); on 1 Jan both sides denied reports of US strikes after blasts near Bandar Abbas, Qeshm and Isfahan (CENTCOM: 'fake news'). Tehran plans to host the foreign ministers of Saudi Arabia, Egypt, Turkey, Qatar and Pakistan on 3 Jan; the US offer of direct talks (Vance, co-signed by Bessent) is still unanswered as Tehran restates seven conditions (end of fighting and the naval blockade, oil-sanctions relief, frozen assets). December was the most damaging month for shipping since the war began; a drone strike on MV Ocean Freedom on 28 Dec killed Indian seafarer Tudar Bellarmine Fernando (India's MEA condemned it); IMO counts 187 attacks and 33 seafarer deaths region-wide. For India: firm crude, a rupee near 93.6/$, the Nifty's first annual loss since 2015 (-3.1%). Maritime security, mine countermeasures and air defence stay priority lines (MAZDOCK, GRSE, COCHINSHIP, BEL, BDL). Impact: TANKER WAR, high.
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
