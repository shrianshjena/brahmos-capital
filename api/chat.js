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
• India–Vietnam BrahMos export deal SIGNED 30 May 2026 (~₹6,000 Cr / $629M, Block-3) at the Shangri-La Dialogue; Indonesia pact in final stages; Philippines was the first buyer (2022). Beneficiaries: BDL (warhead/propulsion), HAL, BEL, plus DATAPATTNS/PARAS/PREMEXPLN on the supply chain.
• FY26 RESULTS: HAL — record order book ₹2.54L Cr, PAT ₹9,115 Cr, FY27 guidance 10–12% revenue growth / 30–31% EBITDA; BEL — revenue ₹27,480 Cr (+16.2%), PAT ₹6,048 Cr (+14.4%), order book ₹73,882 Cr, ROE ~29%.
• US–IRAN WAR RESUMED (as of 2 Jan 2027, 16:30 IST; NSE last traded 1 Jan, reopens Mon 4 Jan). CONFIRMED: the US and Israel launched large-scale strikes on Iran late on 1 Jan (US time), the first major operations in more than three months; CENTCOM says combat operations against the IRGC are ongoing (GBU-43 MOAB on an IRGC-used island, Tomahawks from destroyers), the IDF says 200+ Israeli aircraft took part, the IAEA says Iran reported attacks on Fordow with no rise in off-site radiation, and Iranian state TV confirmed the death of Saeed Jalili; Iran fired missiles and drones at Israel and at targets in Saudi Arabia, the UAE, Qatar, Kuwait and Jordan (Saudi Arabia intercepted five ballistic missiles aimed at Al-Kharj; drones hit the US embassies in Riyadh and Baghdad); interception debris killed an Indian national in Dubai (Dubai Media Office); PM Modi chaired the CCS on 2 Jan; the IRGC says tankers may not dock at Gulf and Gulf of Oman terminals from 13:30 GMT on 2 Jan and calls defiant terminals legitimate targets. UNCONFIRMED (always label as such): whether Supreme Leader Mojtaba Khamenei was killed (Israeli and US officials say he was targeted; Trump put it at '50-50, maybe 70-30'; Tehran silent) and IRGC claims of hits on the US Fifth Fleet in Bahrain and on Oman. Trump says the campaign is 'not finished by a long shot' and threatens Iran's power plants if Gulf energy sites are hit; Saudi Arabia urges a return to Qatar-Pakistan mediation; Iran sought an emergency UNSC meeting. OIL: Brent settled $90.33 on 31 Dec (+7.1%, ~+48% in 2026), WTI rose ~8% in weekend trading on IG, and Phillip Nova and Eurasia Group see $100 as possible when futures reopen. PRECEDENT: on 2 Mar 2026, the first session after Epic Fury began, the Nifty India Defence index rose 1.1% in early trade while the Nifty 50 fell 1% (JM Financial: upstream energy and defence relatively supported, OMCs, paints, tyres and aviation under pressure; Antique: BEL and BDL depend partly on Israeli supply chains). CHANNELS in this portfolio: air and missile defence (BEL, BDL, ASTRAMICRO, DATAPATTNS, APOLLOMICRO), drones and counter-drone (ZENTEC, PARAS, IDEAFORGE), munitions (SOLARINDS, PREMEXPLN, BHARATFORG), naval and maritime (MAZDOCK, GRSE, COCHINSHIP, AVANTEL); HAL, BEML and the aero supply chain are indirect; BEL, BDL and DCXINDIA are Israel-linked. HOW TO READ EXPOSURE: the channels are where war-driven procurement demand lands (beneficiaries); the risks are different: Israel-linked supply chains or customers (BEL and BDL per broker notes, DCXINDIA by customer base; indicative, not exhaustive, since other names may use Israeli components) and oil, rupee and risk-off pressure on the whole market. No portfolio company has Iranian supply-chain ties in these facts; do not invent any. BEFORE THE STRIKES: Trump said on 31 Dec no new strike was imminent; December was the worst month for shipping since the war began; a drone strike on MV Ocean Freedom near Hormuz killed Indian seafarer Tudar Bellarmine Fernando on 28 Dec (India's MEA condemned it); IMO counts 187 confirmed incidents and 33 seafarer deaths region-wide; the US naval blockade holds; a US offer of direct talks (Vance, co-signed by Bessent) went unanswered as Tehran restated seven conditions. For India, dearer crude widens the import bill, pressures the rupee and complicates inflation (CPI 6.17%, repo 6.00%); the structural domestic defence thesis (order pipeline, indigenisation, Tejas deliveries) stays intact, and orders and execution, not headlines, drive earnings.
• RBI (4 Dec 2026): the RBI RAISED the repo rate 50bp to 6.00% (SDF 5.75%, MSF and Bank Rate 6.25%) and kept a 'calibrated tightening' stance, a hawkish surprise versus the expected hold-or-25bp. The move followed headline CPI rising from 5.5% in September to 6.1% in October on higher food prices; a clear majority backed the 50bp hike, with Dr. Nagesh Kumar preferring 25bp and Prof. Ram Singh a neutral stance. FY27 projections: GDP 7.5%, CPI 5.3% (Q3 ~6.3%). November CPI (released 14 Dec) rose further to 6.17% (food 9.04%), above the 6% upper tolerance band; the next policy review is in February, with December CPI due on 12 Jan. This is the second hike of the cycle (from 5.50% on 7 Oct to 6.00% now); rate cuts are off the table. Higher rates are a broad-market headwind, but India's defence demand is capex and policy driven and largely rate-insensitive.
• INDIA MARKET & DEFENCE (24 Dec 2026 - 1 Jan 2027): the Nifty 50 ended 2026 at 25,309.9, down about 3.1% for the year and its first annual loss since 2015, and closed 1 Jan 2027 at 25,275.5; FPIs withdrew about ₹1.06 lakh crore from Indian equities in 2026. Defence stocks fell four straight sessions to 29 Dec on profit-taking (the Nifty India Defence touched 9,555 intraday on 29 Dec). The IAF cleared Tejas Mk1A induction (reported 21 Dec; HAL hit a record ₹5,967 that day; first jets expected to be handed over in early January; brokers: Jefferies ₹6,800, Citi ₹6,770, Emkay ₹6,700, CLSA ₹6,270, JM Add ₹5,210). BEL disclosed ₹1,035 Cr of fresh orders since 10 Dec, which likely already includes the ₹440 Cr Shakti EW contract signed 22 Dec (do not add the two), and DRDO handed BEL the QRSAM and Pralay technology licences on 12 Dec (the ~₹30,000 Cr QRSAM order is still unsigned). BEML won a ₹284 Cr MoD order for HMV 8x8 vehicles (22 Dec; order book over ₹22,000 Cr). Movers 24 Dec - 1 Jan: BEML +6.1%, Axiscades +5.4%, Solar Industries +4.9%; Cyient DLM -29.9%, ideaForge -11.3%, Avantel -8.2%, Paras -7.8%, HAL -5.2%. RBI repo 6.00% until the February review; defence demand is capex and policy driven, largely rate-insensitive. Orders: Solar Industries won ~₹3,400 Cr of defence export orders from international customers over five years (29 Dec); Premier Explosives won ₹374.84 Cr of MoD countermeasures orders for 12-month delivery (28 Dec, ~23% of its ₹1,642 Cr Oct order book).
• AMCA (25 Dec 2026): ADA notified a consortium led by Bharat Forge, with BEML and Data Patterns, as the lowest bidder (L1) to build five flying prototypes and a structural test specimen of India's fifth-generation Advanced Medium Combat Aircraft, a project of about ₹15,000 Cr; Bharat Forge disclosed it on 25 Dec. The purchase order will be placed on a new company the consortium sets up; DRDO wants work to start in early January and the first prototype is targeted for 2029. HAL failed to qualify on technical grounds; Tata Advanced Systems and an L&T-led consortium with BEL and Dynamatic lost. Nomura (8 Dec) targets Bharat Forge at ₹2,121.
• CYIENT DLM (24-29 Dec 2026): cut FY27 revenue-growth guidance to 20-25% (from 25-30%) and EBITDA-margin guidance to 7.5-8% (from 9-10%), its second cut in about ten weeks, citing raw-material shortages and supply-chain disruptions; the stock hit a 20% lower circuit on 28 Dec and closed 1 Jan at ₹652.90 (about -30% from 24 Dec). JPMorgan Underweight ₹530 (FY27 EPS estimate cut 28%), Kotak Sell ₹710 (29 Dec); consensus ₹706 from 10 analysts.
• EARLIER IN FY27 (Jul-Aug 2026, historical context only): the Nifty India Defence index consolidated off its ~9,400 mid-June high after the DAC's ₹52,000 Cr clearance (3 Jul). BEL's Q1 FY27 PAT was ₹1,054 Cr (+8.7% YoY) on revenue of ₹5,547 Cr (+25%), with FY27 EBITDA-margin guidance of 27%+ and an order-intake target of ₹55,000+ Cr; Astra Microwave won a transformational ₹2,205 Cr HAL order (31 Jul) for Uttam AESA radar hardware (record order book ₹2,849 Cr after Q1); Mazagon Dock's Q1 PAT was ₹550 Cr (+22% YoY); Zen Technologies fell ~9% on a Q1 miss; Apollo Micro won ₹213 Cr of orders (5 Aug). The valuation split then: Kotak cautious (SELL Mazagon FV ₹1,950 and Solar ₹10,300, REDUCE BEL, ADD HAL ₹4,810) vs Antique Buy across the board (HAL ₹5,706, Mazagon ₹3,275, Solar ₹18,633, BEL ₹532, GRSE ₹3,141, BEML ₹2,245, Cochin ₹1,693); stock selection matters more than sector beta. SUPERSEDED since then: the ~₹30,000 Cr QRSAM award (then expected in Q2 FY27) is still unsigned as of Dec 2026, and the GE F404 engine bottleneck has eased (16 engines received; Tejas Mk1A induction cleared, reported 21 Dec). India's demand is capex/policy-driven; execution is the key differentiator.
• Ukraine war in its 5th year: short US-brokered holiday truces (Christmas 24-26 Dec, New Year 31 Dec-2 Jan, Orthodox Christmas 6-8 Jan) but no durable peace; NATO and European rearmament continuing.
• India FY27 Defence Budget ₹7.85L Cr (+15.2% YoY); FY26 MoD outlay ₹6.81L Cr; defence exports crossed ₹21,000+ Cr toward the ₹50,000 Cr FY29 target.
• Nifty India Defence index ~8,900 (mid-May 2026) — BEL ~26% and HAL ~24% top weights; sector P/E ~52, outperforming Nifty 50 YTD.
• PER-STOCK VALUATION (1 Jan 2027 review, multiples calibrated at the 1 Jan 2027 close): use these P/E, P/B, ROE and consensus targets when discussing any stock's valuation. P/E and P/B scale with price between results (EPS and book value held constant), so if the portfolio context shows a different live price and P/E, quote the live P/E; combine targets with the live price for upside/downside. HAL P/E 37.5, P/B 8.2, ROE 24.0%, target ₹6,125, 18B/7H/3S | BEL P/E 46.2, P/B 11.3, ROE 27.5%, target ₹500, 14B/8H/4S | MAZDOCK P/E 30.6, P/B 7.1, ROE 29.2%, target ₹2,375, 9B/8H/5S | COCHINSHIP P/E 43.8, P/B 4.5, ROE 12.5%, target ₹1,460, 10B/7H/4S | GRSE P/E 29.4, P/B 8.3, ROE 31.7%, target ₹2,640, 12B/6H/3S | BDL P/E 80.0, P/B 8.6, ROE 10.2%, target ₹1,250, 8B/11H/4S | DATAPATTNS P/E 116.3, P/B 16.5, ROE 15.9%, target ₹4,750, 6B/8H/6S | PARAS P/E 114.4, P/B 15.2, ROE 12.6%, target ₹1,440, 10B/5H/4S | ZENTEC P/E 77.7, P/B 8.3, ROE 10.7%, target ₹1,850, 8B/9H/4S | SOLARINDS P/E 81.5, P/B 24.0, ROE 32.6%, target ₹23,000, 13B/3H/1S | MTAR P/E 113.2, P/B 23.4, ROE 12.6%, target ₹8,970, 6B/0H/0S | BHARATFORG P/E 89.4, P/B 7.8, ROE 12.0%, target ₹2,390, 16B/7H/2S | ASTRAMICRO P/E 83.6, P/B 13.0, ROE 16.0%, target ₹1,800, 4B/5H/3S | BEML P/E 129.4, P/B 7.3, ROE 4.9%, target ₹2,332, 4B/0H/0S | APOLLOMICRO P/E 107.6, P/B 9.8, ROE 11.8%, target ₹450, 9B/6H/4S | MIDHANI P/E 48.4, P/B 4.6, ROE 8.9%, target ₹495, 10B/6H/3S | IDEAFORGE P/E 134.0, P/B 3.6, ROE -3.3%, target ₹865, 8B/7H/4S | PREMEXPLN P/E 108.9, P/B 10.0, ROE 18.8%, target ₹740, 10B/5H/3S | UNIMECH P/E 113.4, P/B 12.4, ROE 8.3%, target ₹1,950, 3B/0H/0S | PTCIND P/E 284.1, P/B 24.1, ROE 7.2%, target ₹21,500, 12B/4H/2S | DCXINDIA P/E NM (trailing loss), P/B 1.1, ROE -0.5%, target ₹155, 4B/8H/8S | DYNAMATECH P/E 132.6, P/B 11.2, ROE 6.7%, target ₹12,000, 8B/6H/4S | AVANTEL P/E 127.1, P/B 9.5, ROE 7.5%, target ₹185, 7B/5H/5S | AXISCADES P/E 128.6, P/B 10.3, ROE 11.5%, target ₹2,353, 2B/1H/0S | CYIENTDLM P/E 61.7, P/B 4.8, ROE 7.5%, target ₹706, 5B/1H/4S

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
