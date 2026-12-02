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
• Operation Epic Fury (US–Iran war), SIMMERING with renewed Hormuz risk, Brent ~$95 (as of 2 Dec). The conflict is unresolved and oil is range-bound in the mid-$90s, down ~8% on the month: Brent fell to a 3-month low near $89 on 23 Nov as a global surplus built, then rebounded into early December after fresh Strait of Hormuz tanker attacks (Iran says three tankers struck mines) and Houthi-Saudi exchanges restored a risk premium. The bearish counterweight is ample supply: Saudi October output 10.5M bpd (most since 2022), US inventories at their highest since early October, and a 2027 surplus expected; the US has stayed militarily restrained since the midterms. For India, crude near $95 (well below the ~$116 October peak) keeps the macro backdrop manageable; the structural domestic defence thesis (order pipeline, indigenisation, Tejas deliveries) stays intact and independent of the conflict's path.
• RBI (7 Oct, still in force): the RBI hiked the repo rate 25bp to 5.50% and shifted to "calibrated tightening" (4-2 vote), citing oil-driven inflation (Indian crude basket avg ~$116/bbl in Sept) and a weak monsoon; inflation outlook "not benign", ~6% CPI peak expected in Q3, rate cuts off the table, FY27 GDP nudged to 7.1%. With Brent range-bound near $95 (well below the ~$116 end-Oct spike), the pressure on the rupee, import bill and FPI flows stays contained, though the RBI's tightening stance remains in force. The MPC is meeting 2-4 Dec, with the rate decision due 4 Dec (the Street is split between a hold and a 25bp hike on oil-driven inflation).
• INDIA MARKET & DEFENCE (2 Dec): the market has firmed, with Nifty 50 near 25,670 and crude range-bound near $95; the defence complex has held its gains. Q2 FY27 earnings are now fully in: HAL strong (PAT ₹1,936 Cr), GRSE steady (PAT ₹172 Cr) plus a ₹32,000 Cr Next-Generation Corvette order, Solar Industries robust, Bharat Forge seeing exports bottoming, Astra Micro/Apollo Micro/Zen broadly in line, while Cochin Shipyard (PAT ₹54 Cr) was the main soft spot. The DAC's ~₹2.12 lakh crore procurement clearance (late Oct) continues to underpin the domestic order pipeline; all eyes are on the RBI decision (4 Dec).
• MARKET: the Nifty India Defence index consolidated off its ~9,400 mid-June high, supported by the 3 Jul DAC clearances (₹52,000 Cr) and the mid-July return of the Gulf war premium. Q1 FY27 earnings season is now the focus (BEL reports 27 Jul, bagged a fresh ₹572 Cr order; HAL Tejas Mk-1A deliveries begin Aug-Sep). NEAR-TERM CATALYST: BEL REPORTED Q1 FY27 (27 Jul): consolidated net profit ₹1,054 Cr (+8.7% YoY), revenue ₹5,547 Cr (+25% YoY), FY27 EBITDA-margin guidance reiterated 27%+; Zen Technologies fell ~9% on a Q1 earnings miss; FY27 order-intake target ₹55,000+ Cr; the ~₹30,000 Cr QRSAM award is now expected in Q2 FY27 (largest pending award); QRSAM-linked contracts should cascade to BDL (missiles), Astra Microwave (TR modules/EW) and Apollo Micro (on-board computers). Astra Microwave separately secured a transformational ₹2,205 Cr HAL order (31 Jul) for 122 AAAU + 121 interface frames for the indigenous Uttam AESA radar (larger than its entire prior order book; stock +14% to a record high; REPORTED Q1 FY27 (10 Aug): PAT ₹12 Cr (-24% YoY), revenue -11.5%, but record order book ₹2,849 Cr). Mazagon Dock posted in-line Q1 FY27: PAT ₹550 Cr (+22% YoY), revenue +12%, EBITDA +48%, margin 15.2%; Antique reiterated BUY ₹3,275. Defence stocks rallied up to 7% in a session on 6 Aug on hopes of a 20-25% defence capital-outlay hike in the upcoming Union Budget. Apollo Micro Systems won ₹213 Cr of new orders (5 Aug) from DRDO/PSUs/private + empanelment as Prime Development Agency for the indigenous IPREK programme. Execution risk: HAL is reportedly fining GE over a ~$716m engine supply crisis constraining Tejas Mk-1A production. BROKER SPLIT on valuation: Kotak is cautious — SELL Mazagon (FV ₹1,950) and Solar (₹10,300), REDUCE BEL, ADD HAL (₹4,810) — while Antique stays Buy across the board (HAL ₹5,706, Mazagon ₹3,275, Solar ₹18,633, BEL ₹532, GRSE ₹3,141, BEML ₹2,245, Cochin ₹1,693). It's a valuation debate, not a fundamental one; stock selection now matters more than sector beta. India's demand is capex/policy-driven — structural runway intact; execution now the key differentiator. Sector P/E ~52–54, still outperforming Nifty 50 YTD.
• Ukraine war in its 4th year — on-off ceasefire talks, durable peace distant; NATO & European rearmament continuing.
• India FY27 Defence Budget ₹7.85L Cr (+15.2% YoY); FY26 MoD outlay ₹6.81L Cr; defence exports crossed ₹21,000+ Cr toward the ₹50,000 Cr FY29 target.
• Nifty India Defence index ~8,900 (mid-May 2026) — BEL ~26% and HAL ~24% top weights; sector P/E ~52, outperforming Nifty 50 YTD.
• PER-STOCK VALUATION (as of 2 Dec review): use these EXACT P/E, P/B, ROE and consensus targets when discussing any stock's valuation; combine with the live price shown in the app for upside/downside. HAL P/E 38.1, P/B 8.3, ROE 24.0%, target ₹5,500, 18B/7H/3S | BEL P/E 47.7, P/B 12.5, ROE 28.0%, target ₹500, 14B/8H/4S | MAZDOCK P/E 31.3, P/B 7.3, ROE 29.2%, target ₹2,375, 9B/8H/5S | COCHINSHIP P/E 47.6, P/B 4.9, ROE 12.5%, target ₹1,550, 10B/7H/4S | GRSE P/E 30.5, P/B 8.6, ROE 31.6%, target ₹2,640, 12B/6H/3S | BDL P/E 84.6, P/B 9.1, ROE 10.2%, target ₹1,250, 8B/11H/4S | DATAPATTNS P/E 101.0, P/B 14.2, ROE 15.9%, target ₹4,500, 6B/8H/6S | PARAS P/E 118.0, P/B 15.0, ROE 12.2%, target ₹1,440, 10B/5H/4S | ZENTEC P/E 82.2, P/B 8.8, ROE 10.7%, target ₹1,850, 8B/9H/4S | SOLARINDS P/E 81.4, P/B 23.9, ROE 32.6%, target ₹18,000, 8B/9H/6S | MTAR P/E 159.4, P/B 26.4, ROE 12.4%, target ₹6,500, 6B/8H/4S | BHARATFORG P/E 87.4, P/B 7.6, ROE 12.0%, target ₹2,390, 16B/7H/2S | ASTRAMICRO P/E 75.4, P/B 12.0, ROE 16.0%, target ₹1,750, 4B/5H/3S | BEML P/E 122.6, P/B 6.9, ROE 5.1%, target ₹2,200, 11B/6H/3S | APOLLOMICRO P/E 113.7, P/B 10.8, ROE 12.8%, target ₹450, 9B/6H/4S | MIDHANI P/E 48.3, P/B 4.6, ROE 8.9%, target ₹495, 10B/6H/3S | IDEAFORGE P/E 121.0, P/B 3.7, ROE -1.8%, target ₹865, 8B/7H/4S | PREMEXPLN P/E 112.2, P/B 10.3, ROE 18.8%, target ₹740, 10B/5H/3S | UNIMECH P/E 536.4, P/B 17.3, ROE 3.1%, target ₹1,750, 9B/8H/3S | PTCIND P/E 1582.0, P/B 28.8, ROE 2.5%, target ₹21,500, 12B/4H/2S | DCXINDIA P/E 71.2, P/B 1.4, ROE 2.8%, target ₹155, 4B/8H/8S | DYNAMATECH P/E 273.3, P/B 13.4, ROE 7.9%, target ₹12,000, 8B/6H/4S | AVANTEL P/E 152.0, P/B 11.4, ROE 7.5%, target ₹185, 7B/5H/5S | AXISCADES P/E 117.0, P/B 19.0, ROE 3.6%, target ₹1,700, 3B/5H/3S | CYIENTDLM P/E 101.4, P/B 6.7, ROE 5.8%, target ₹871, 8B/6H/3S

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
