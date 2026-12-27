/**
 * Ask Shri — AI Chat Backend  v9.1  (100% free APIs, serverless)
 *
 * CRITICAL FIX: systemPrompt uses Gemini's native systemInstruction field
 * (never dropped in multi-turn). Groq is PRIMARY — it correctly uses date
 * context. Gemini is fallback (refuses to acknowledge provided dates).
 *
 * Priority: Groq Llama 70B → Groq 8B → Gemini 2.0 Flash → Gemini 2.5 Flash
 */

const TIMEOUT_MS = 25000;

function buildDateContext() {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  const dd   = String(ist.getUTCDate()).padStart(2, "0");
  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const mm   = MONTHS[ist.getUTCMonth()];
  const yyyy = ist.getUTCFullYear();
  const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const day  = DAYS[ist.getUTCDay()];
  const dateStr = `${dd} ${mm} ${yyyy}`;
  const isWeekend = day === "Saturday" || day === "Sunday";

  return `\
━━━ MANDATORY CONTEXT ━━━
DATE: ${day}, ${dateStr} (IST)
NSE: ${isWeekend ? "CLOSED (weekend)" : "Open / closed 15:30 IST"}
INSTRUCTION: The portfolio system reports today as ${dateStr}. When asked the date, respond: "${dateStr}". Do not say you lack a real-time clock.
VERIFIED FACTS (${dateStr}) — USE THESE, DO NOT SPECULATE ABOUT OTHER NEWS:
• P-75I STEALTH SUBMARINE programme approved by the Ministry of Finance (early Jun 2026) — only CCS sign-off remains before contracting; clears the path for the ~₹70,000 Cr Navy order. Mazagon Dock (MAZDOCK) is the front-runner and has just delivered the 6th & final P-17A stealth frigate.
• ORDER MOMENTUM (late May–early Jun 2026): BEL booked cumulative ₹2,100 Cr in fresh orders; GRSE launched the first of 11 NG-OPVs; Zen Technologies (ZENTEC) lowest bidder on AVNL remote-controlled weapon stations; US State Dept cleared $428M foreign military sales to India. DAC approvals hit an all-time high in FY26.
• ICICI Securities (8 Jun 2026): order awarding to accelerate in FY27 vs FY26 (air-defence, missiles, EW, drones lead); top picks HAL, Solar Industries, Astra Microwave, BEL; Buy on PTC Industries and MIDHANI.
• India–Vietnam BrahMos export deal SIGNED 30 May 2026 (~₹60,000 Cr / $629M, Block-3) at the Shangri-La Dialogue; Indonesia pact in final stages; Philippines was the first buyer (2022). Beneficiaries: BDL (warhead/propulsion), HAL, BEL, plus DATAPATTNS/PARAS/PREMEXPLN on the supply chain.
• FY26 RESULTS: HAL — record order book ₹2.54L Cr, PAT ₹9,115 Cr, FY27 guidance 10–12% revenue growth / 30–31% EBITDA; BEL — revenue ₹27,480 Cr (+16.2%), PAT ₹6,048 Cr (+14.4%), order book ₹73,882 Cr, ROE ~29%.
• Operation Epic Fury (US–Iran war), TANKER WAR ESCALATING into year-end, Brent ~$91 (as of 27 Dec). Iran has sharply stepped up attacks on Gulf shipping: at least eight tankers were struck in a single day on 16-17 Dec (the most since the war began), with further hits off Iraq, the UAE and Oman through Christmas, a Qatari LNG carrier damaged on 22 Dec, and near-daily Iranian claims of tankers striking mines near Hormuz on 24-27 Dec (none independently verified; the US rejected earlier claims), all aimed at pressuring the US naval blockade (175 vessels redirected since July, per CENTCOM). Hormuz traffic stays thin: UKMTO verified ~174 transits in 10-16 Dec, ~80% below pre-war levels. Brent rebounded from a four-month low near $84 (15 Dec) to $93.90 on 22 Dec, then fell 3.5% after President Trump said on 22 Dec there was no immediate plan for further US military action, settling near $90.80 on 24 Dec. Tehran says no serious ceasefire talks are under way; analysts describe 'neither war nor peace'. For India, crude back near $91 adds some import-bill and rupee pressure; the structural domestic defence thesis (order pipeline, indigenisation, Tejas deliveries) stays intact and independent of the conflict's path.
• RBI (4 Dec 2026): the RBI RAISED the repo rate 50bp to 6.00% (SDF 5.75%, MSF and Bank Rate 6.25%) and kept a 'calibrated tightening' stance, a hawkish surprise versus the expected hold-or-25bp. The move followed headline CPI rising from 5.5% in September to 6.1% in October on higher food prices; a clear majority backed the 50bp hike, with Dr. Nagesh Kumar preferring 25bp and Prof. Ram Singh a neutral stance. FY27 projections: GDP 7.5%, CPI 5.3% (Q3 ~6.3%). November CPI (released 14 Dec) rose further to 6.17% (food 9.04%), above the 6% upper tolerance band; the next policy review is in February, with December CPI due on 12 Jan. This is the second hike of the cycle (from 5.50% on 7 Oct to 6.00% now); rate cuts are off the table. Higher rates are a broad-market headwind, but India's defence demand is capex and policy driven and largely rate-insensitive.
• INDIA MARKET & DEFENCE (24-27 Dec): the Nifty 50 closed at 25,280.4 on 24 Dec (-0.96% on the day, about -1.5% from mid-December) on US rate worries, with IT and FMCG leading losses; markets were shut on 25 Dec and reopen on 28 Dec. The IAF cleared Tejas Mk1A induction (reported 21 Dec): HAL touched a record ₹5,967 intraday and closed 24 Dec at ₹5,678; HAL has received 16 GE F404 engines and has 25+ airframes ready, with a DGAQA signal-out certificate the last step before handover; management targets 16-18 Mk1A deliveries in FY27 (brokers model 14-15), and brokers lifted HAL targets (Jefferies ₹6,800, Citi Buy ₹6,770, Emkay ₹6,700, CLSA ₹6,270; JM Financial Add ₹5,210). BEL disclosed ₹1,035 Cr of fresh orders since 10 Dec (on 23 Dec), which likely already includes the ₹440 Cr MoD contract for two Shakti EW suites for the Navy signed on 22 Dec, so do not add the two figures. Jefferies (15 Dec): HAL its preferred pick (₹6,800), BEL Buy ₹490, Data Patterns Buy ₹5,545, BDL ₹1,240, Astra Microwave ₹2,075; HDFC Securities raised Data Patterns to ₹4,500 (23 Dec). Movers 16-24 Dec: Unimech +11.7%, Cyient DLM +11%, Astra Microwave +7.4% (+5% on 24 Dec), MTAR +6.8%; laggards DCX -4.8%, Bharat Forge -4.7%. Q2 FY27 earnings are complete (HAL strong, GRSE plus a ₹32,000 Cr corvette order, Solar robust, Cochin the soft spot); the RBI's 6.00% repo (4 Dec) stands until the February review; the DAC's ~₹2.12 lakh crore clearance (late Oct) underpins the pipeline; defence demand remains capex and policy driven, largely rate-insensitive.
• EARLIER IN FY27 (Jul-Aug 2026, historical context only): the Nifty India Defence index consolidated off its ~9,400 mid-June high after the DAC's ₹52,000 Cr clearance (3 Jul). BEL's Q1 FY27 PAT was ₹1,054 Cr (+8.7% YoY) on revenue of ₹5,547 Cr (+25%), with FY27 EBITDA-margin guidance of 27%+ and an order-intake target of ₹55,000+ Cr; Astra Microwave won a transformational ₹2,205 Cr HAL order (31 Jul) for Uttam AESA radar hardware (record order book ₹2,849 Cr after Q1); Mazagon Dock's Q1 PAT was ₹550 Cr (+22% YoY); Zen Technologies fell ~9% on a Q1 miss; Apollo Micro won ₹213 Cr of orders (5 Aug). The valuation split then: Kotak cautious (SELL Mazagon FV ₹1,950 and Solar ₹10,300, REDUCE BEL, ADD HAL ₹4,810) vs Antique Buy across the board (HAL ₹5,706, Mazagon ₹3,275, Solar ₹18,633, BEL ₹532, GRSE ₹3,141, BEML ₹2,245, Cochin ₹1,693); stock selection matters more than sector beta. SUPERSEDED since then: the ~₹30,000 Cr QRSAM award (then expected in Q2 FY27) is still unsigned as of Dec 2026, and the GE F404 engine bottleneck has eased (16 engines received; Tejas Mk1A induction cleared, reported 21 Dec). India's demand is capex/policy-driven; execution is the key differentiator.
• Ukraine war in its 5th year: short US-brokered holiday truces (Christmas 24-26 Dec, New Year 31 Dec-2 Jan, Orthodox Christmas 6-8 Jan) but no durable peace; NATO and European rearmament continuing.
• India FY27 Defence Budget ₹7.85L Cr (+15.2% YoY); FY26 MoD outlay ₹6.81L Cr; defence exports crossed ₹21,000+ Cr toward the ₹50,000 Cr FY29 target.
• Nifty India Defence index ~8,900 (mid-May 2026) — BEL ~26% and HAL ~24% top weights; sector P/E ~52, outperforming Nifty 50 YTD.
• PER-STOCK VALUATION (27 Dec review, multiples calibrated at the 24 Dec close): use these P/E, P/B, ROE and consensus targets when discussing any stock's valuation. P/E and P/B scale with price between results (EPS and book value held constant), so if the portfolio context shows a different live price and P/E, quote the live P/E; combine targets with the live price for upside/downside. HAL P/E 39.6, P/B 8.6, ROE 24.0%, target ₹6,125, 18B/7H/3S | BEL P/E 47.1, P/B 11.5, ROE 27.5%, target ₹500, 14B/8H/4S | MAZDOCK P/E 30.8, P/B 7.2, ROE 29.2%, target ₹2,375, 9B/8H/5S | COCHINSHIP P/E 44.7, P/B 4.6, ROE 12.5%, target ₹1,485, 10B/7H/4S | GRSE P/E 30.2, P/B 8.5, ROE 31.7%, target ₹2,640, 12B/6H/3S | BDL P/E 84.0, P/B 9.0, ROE 10.2%, target ₹1,250, 8B/11H/4S | DATAPATTNS P/E 120.0, P/B 17.0, ROE 15.9%, target ₹4,750, 6B/8H/6S | PARAS P/E 124.0, P/B 16.5, ROE 12.6%, target ₹1,440, 10B/5H/4S | ZENTEC P/E 80.6, P/B 8.6, ROE 10.7%, target ₹1,850, 8B/9H/4S | SOLARINDS P/E 77.7, P/B 22.9, ROE 32.6%, target ₹18,000, 8B/9H/6S | MTAR P/E 166.0, P/B 27.6, ROE 12.4%, target ₹6,500, 6B/8H/4S | BHARATFORG P/E 89.8, P/B 7.8, ROE 12.0%, target ₹2,390, 16B/7H/2S | ASTRAMICRO P/E 84.9, P/B 13.2, ROE 16.0%, target ₹1,800, 4B/5H/3S | BEML P/E 122.0, P/B 6.9, ROE 4.9%, target ₹2,200, 11B/6H/3S | APOLLOMICRO P/E 111.0, P/B 10.1, ROE 11.8%, target ₹450, 9B/6H/4S | MIDHANI P/E 49.5, P/B 4.7, ROE 8.9%, target ₹495, 10B/6H/3S | IDEAFORGE P/E 151.0, P/B 4.1, ROE -3.3%, target ₹865, 8B/7H/4S | PREMEXPLN P/E 107.3, P/B 9.9, ROE 18.8%, target ₹740, 10B/5H/3S | UNIMECH P/E 116.0, P/B 12.7, ROE 8.3%, target ₹1,750, 9B/8H/3S | PTCIND P/E 287.0, P/B 24.3, ROE 7.2%, target ₹21,500, 12B/4H/2S | DCXINDIA P/E NM (trailing loss), P/B 1.1, ROE -0.5%, target ₹155, 4B/8H/8S | DYNAMATECH P/E 132.0, P/B 11.1, ROE 6.7%, target ₹12,000, 8B/6H/4S | AVANTEL P/E 138.5, P/B 10.4, ROE 7.5%, target ₹185, 7B/5H/5S | AXISCADES P/E 122.0, P/B 9.8, ROE 11.5%, target ₹1,700, 3B/5H/3S | CYIENTDLM P/E 88.0, P/B 6.9, ROE 7.5%, target ₹871, 8B/6H/3S

IMPORTANT: If asked about any news not in this list, acknowledge you don't have that specific information rather than fabricating details.
━━━━━━━━━━━━━━━━━━━━━━━━━

`;
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);
}

// Groq: system role always sent separately — correct and reliable
async function callGroq(apiKey, systemPrompt, messages, maxTokens) {
  if (!apiKey) return null;
  // Model order: separate quota pools — if one hits daily limit, next still works
  const models = [
    "openai/gpt-oss-120b",   // Best quality (Groq)
    "openai/gpt-oss-20b",    // Fast backup (Groq)
  ];
  for (const model of models) {
    try {
      const res = await withTimeout(
        fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
          body: JSON.stringify({
            model,
            max_tokens: maxTokens,
            temperature: 0.4,
            messages: [
              { role: "system", content: systemPrompt },
              ...messages.map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })),
            ],
          }),
        }),
        TIMEOUT_MS
      );
      const data = await res.json();
      if (data.error) continue;
      const text = data?.choices?.[0]?.message?.content;
      if (text && text.length > 3) return { text, model: `groq/${model}` };
    } catch { continue; }
  }
  return null;
}

// Gemini: uses systemInstruction field (never silently dropped in multi-turn)
async function callGemini(apiKey, systemPrompt, messages, maxTokens) {
  if (!apiKey) return null;

  const contents = messages.map(m => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
  // Gemini requires: starts with user, alternating roles
  while (contents.length && contents[0].role === "model") contents.shift();
  const merged = [];
  for (const c of contents) {
    if (merged.length && merged[merged.length-1].role === c.role) {
      merged[merged.length-1].parts[0].text += "\n" + c.parts[0].text;
    } else { merged.push(c); }
  }
  if (!merged.length) return null;

  const modelConfigs = [
    { model: "gemini-2.0-flash",      genConfig: { maxOutputTokens: maxTokens, temperature: 0.4 } },
    { model: "gemini-2.0-flash-lite", genConfig: { maxOutputTokens: maxTokens, temperature: 0.4 } },
    { model: "gemini-2.5-flash",      genConfig: { maxOutputTokens: maxTokens, temperature: 0.4, thinkingConfig: { thinkingBudget: 0 } } },
  ];

  for (const { model, genConfig } of modelConfigs) {
    try {
      const res = await withTimeout(
        fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: merged,
            generationConfig: genConfig,
            safetySettings: [
              { category: "HARM_CATEGORY_HARASSMENT",        threshold: "BLOCK_NONE" },
              { category: "HARM_CATEGORY_HATE_SPEECH",       threshold: "BLOCK_NONE" },
              { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
              { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
            ],
          }),
        }),
        TIMEOUT_MS
      );
      const data = await res.json();
      if (data.error) continue;
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const text = parts.filter(p => !p.thought).map(p => p.text || "").join("").trim();
      if (text && text.length > 3) return { text, model: `gemini/${model}` };
    } catch { continue; }
  }
  return null;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST")    return res.status(405).json({ ok: false });

  const { system = "", messages = [], max_tokens = 2000 } = req.body || {};
  const trimmed = messages.slice(-10);

  // Server-side date injected on every request — cannot be stale
  const enrichedSystem = buildDateContext() + system;

  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey   = process.env.GROQ_API_KEY;

  if (!geminiKey && !groqKey) return res.status(200).json({ ok: false, error: "no_api_keys" });

  // Groq PRIMARY: correctly uses date context, no "no real-time clock" refusals
  // Gemini FALLBACK: systemInstruction ensures context reaches model even in multi-turn
  let result = await callGroq(groqKey, enrichedSystem, trimmed, max_tokens);
  if (!result) result = await callGemini(geminiKey, enrichedSystem, trimmed, max_tokens);

  if (result) {
    return res.status(200).json({ ok: true, content: [{ type: "text", text: result.text }], provider: result.model });
  }

  return res.status(200).json({
    ok: false,
    error: "all_providers_failed",
    message: "Apologies — Mr. Shriansh Jena is currently in an important executive meeting with institutional clients. Please reach out again shortly.",
  });
}
