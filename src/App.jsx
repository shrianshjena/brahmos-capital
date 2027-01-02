import { useState, useRef, useEffect } from "react";
import { AreaChart, Area, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Layers, Zap, Globe, BarChart2, Search, Calculator, Shield, TrendingUp, Newspaper, MessageSquare, ChevronRight, ArrowUpRight, ArrowDownRight, TrendingDown, Activity, Send, Loader, Filter, Star, AlertCircle, CheckCircle, Info, BookOpen, Flame } from "lucide-react";

const A = {
  bg:"#000000",bg2:"#0A0A0A",bg3:"#111111",
  card:"#1C1C1E",card2:"#2C2C2E",card3:"#3A3A3C",
  sep:"rgba(84,84,88,0.55)",sepLight:"rgba(84,84,88,0.28)",
  blue:"#0A84FF",blueGlow:"rgba(10,132,255,0.18)",
  green:"#30D158",greenGlow:"rgba(48,209,88,0.15)",
  red:"#FF453A",redGlow:"rgba(255,69,58,0.15)",
  orange:"#FF9F0A",yellow:"#FFD60A",
  purple:"#BF5AF2",teal:"#32ADE6",indigo:"#5E5CE6",
  t1:"#FFFFFF",t2:"rgba(235,235,245,0.60)",
  t3:"rgba(235,235,245,0.30)",t4:"rgba(235,235,245,0.18)",
};

function rng(s){let v=s;return()=>{v=(v*16807)%2147483647;return(v-1)/2147483646;};}
function mkSpark(seed,up){const r=rng(seed);const p=[100];for(let i=1;i<24;i++)p.push(Math.max(68,p[i-1]+(up?.5:-.2)+(r()-.46)*4));return p.map(v=>({v}));}

// Valuation multiples (P/E, P/B, market cap) are calibrated at each review's price, stored per
// row as vpx. Between quarterly results EPS, book value and share count are held constant, so
// valAt() scales the multiples to whatever price is on screen and they always match it. Reviews
// must set vpx to the price used to compute pe/pb/mc. Out-of-range moves (e.g. a split not yet
// re-grounded) fall back to the calibrated values.
function valAt(s,px){const f=(s.vpx&&px>0)?px/s.vpx:1;const k=(f>0.5&&f<2)?f:1;return{pe:s.pe0==null?null:+(s.pe0*k).toFixed(1),pb:s.pb0==null?null:+(s.pb0*k).toFixed(1),mc:+(s.mc0*k).toFixed(1)};}
// mc and ob are stored in ₹ billion (1 bn = ₹100 Cr); show them the Indian way (L Cr = lakh crore).
const crFmt=bn=>{if(bn==null)return "n/d";const cr=bn*100;return cr>=100000?"₹"+(cr/100000).toFixed(2)+"L Cr":"₹"+Math.round(cr).toLocaleString("en-IN")+" Cr";};
// PX_SESSION 2027-01-01 · STOCKS px/day are the official NSE closes of this session (maintained by scripts/update_prices.py)
const STOCKS=[
  {ticker:"HAL",        name:"Hindustan Aeronautics",    sub:"Aerospace · MRO",              shares:50,  buy:3200, px:5380.5, day:-0.97,pe:37.5,pb:8.2, roe:24.0,mc:3598.3,  ob:2545.38,seed:1001,sector:"Aerospace",vpx:5380.5},
  {ticker:"BEL",        name:"Bharat Electronics",       sub:"Electronics · C4ISR",          shares:500, buy:310,  px:404.75, day:-0.38,pe:46.2,pb:11.3, roe:27.5,mc:2958.7,  ob:687.17, seed:1002,sector:"Electronics",vpx:404.75},
  {ticker:"MAZDOCK",    name:"Mazagon Dock Shipbuilders", sub:"Naval · Submarines",           shares:80,  buy:1800, px:1859.1, day:-0.37,pe:30.6,pb:7.1, roe:29.2,mc:750.0,  ob:164.43, seed:1003,sector:"Naval",vpx:1859.1},
  {ticker:"COCHINSHIP", name:"Cochin Shipyard",           sub:"Naval · Shipbuilding",         shares:120, buy:1100, px:1044.5, day:-0.21,pe:43.8,pb:4.5, roe:12.5,mc:274.8,  ob:219, seed:1004,sector:"Naval",vpx:1044.5},
  {ticker:"GRSE",       name:"Garden Reach Shipbuilders", sub:"Naval · Patrol Vessels",       shares:60,  buy:1900, px:2101.6, day:-0.4,pe:29.4,pb:8.3, roe:31.7,mc:240.8,  ob:448.46, seed:1005,sector:"Naval",vpx:2101.6},
  {ticker:"BDL",        name:"Bharat Dynamics",           sub:"Missiles · Munitions",         shares:150, buy:900,  px:1067, day:-0.35,pe:80.0,pb:8.6, roe:10.2,mc:391.1,  ob:277.06, seed:1006,sector:"Missiles",vpx:1067},
  {ticker:"DATAPATTNS", name:"Data Patterns India",       sub:"Defence Electronics · Radar",  shares:30,  buy:2500, px:5065, day:-0.2,pe:116.3,pb:16.5, roe:15.9,mc:283.6,  ob:17.24,  seed:1007,sector:"Electronics",vpx:5065},
  {ticker:"PARAS",      name:"Paras Defence & Space",     sub:"Optics · Space · EMP",         shares:200, buy:500,  px:1454.3, day:-1.85,pe:114.4,pb:15.2, roe:12.6,mc:117.2,  ob:9.28,  seed:1008,sector:"Space",vpx:1454.3},
  {ticker:"ZENTEC",     name:"Zen Technologies",           sub:"Training · Anti-Drone",        shares:100, buy:900,  px:1827.6, day:-0.01,pe:77.7,pb:8.3, roe:10.7,mc:165.0,  ob:13.76,  seed:1009,sector:"Electronics",vpx:1827.6},
  {ticker:"SOLARINDS",  name:"Solar Industries India",    sub:"Explosives · Propellants",     shares:15,  buy:10500,px:20400, day:0.74,pe:81.5,pb:24.0, roe:32.6,mc:1846.0,  ob:201.78,seed:2001,sector:"Explosives",vpx:20400},
  {ticker:"MTAR",       name:"MTAR Technologies",         sub:"Precision Aero · Propulsion",  shares:60,  buy:1600, px:7081, day:-1.49,pe:113.2,pb:23.4, roe:12.6,mc:217.8,  ob:59.77, seed:2002,sector:"Aerospace",vpx:7081},
  {ticker:"BHARATFORG", name:"Bharat Forge",              sub:"Forgings · Artillery · UAV",   shares:100, buy:1250, px:1833.3, day:0.21,pe:89.4,pb:7.8, roe:12.0,mc:895.9,  ob:109.5,seed:2003,sector:"Forgings",vpx:1833.3},
  {ticker:"ASTRAMICRO", name:"Astra Microwave Products",  sub:"Radar · EW Systems",           shares:180, buy:660,  px:1863.2, day:-0.4,pe:83.6,pb:13.0, roe:16.0,mc:180.7,  ob:39.37, seed:2004,sector:"Electronics",vpx:1863.2},
  {ticker:"BEML",       name:"BEML Ltd",                  sub:"Combat Vehicles · Rail",       shares:100, buy:1100, px:2528.5, day:6.15,pe:129.4,pb:7.3, roe:4.9,mc:210.6,  ob:220, seed:2005,sector:"Vehicles",vpx:2528.5},
  {ticker:"APOLLOMICRO",name:"Apollo Micro Systems",      sub:"Embedded Defence Electronics", shares:500, buy:165,  px:400.9, day:-1.3,pe:107.6,pb:9.8, roe:11.8,mc:149.0,  ob:17.65, seed:2006,sector:"Electronics",vpx:400.9},
  {ticker:"MIDHANI",    name:"Mishra Dhatu Nigam",        sub:"Special Alloys · Titanium",    shares:250, buy:280,  px:385.3, day:0.8,pe:48.4,pb:4.6, roe:8.9,mc:72.2,  ob:21.64, seed:2007,sector:"Materials",vpx:385.3},
  {ticker:"IDEAFORGE",  name:"Ideaforge Technology",      sub:"Drones · UAV Systems",         shares:300, buy:310,  px:802.55, day:-2.19,pe:134.0,pb:3.6, roe:-3.3,mc:40.2,  ob:2.02, seed:2008,sector:"Drones",vpx:802.55},
  {ticker:"PREMEXPLN",  name:"Premier Explosives",        sub:"Explosives · Propellants",     shares:400, buy:320,  px:562.2, day:1.26,pe:108.9,pb:10.0, roe:18.8,mc:30.2,  ob:16.42, seed:2009,sector:"Explosives",vpx:562.2},
  {ticker:"UNIMECH",    name:"Unimech Aerospace",         sub:"Aerospace Precision Parts",    shares:350, buy:560,  px:1956.5, day:1.06,pe:113.4,pb:12.4, roe:8.3,mc:99.6,  ob:8.55, seed:2010,sector:"Aerospace",vpx:1956.5},
  {ticker:"PTCIND",     name:"PTC Industries",            sub:"Precision Castings · Aero",    shares:20,  buy:9500, px:25210, day:-1.79,pe:284.1,pb:24.1, roe:7.2,mc:399.7,  ob:null, seed:2011,sector:"Aerospace",vpx:25210},
  {ticker:"DCXINDIA",   name:"DCX Systems",               sub:"Cable Harness · Electronics",  shares:800, buy:150,  px:139.98, day:0.16,pe:null,pb:1.1, roe:-0.5,mc:15.6,  ob:31.9, seed:2012,sector:"Electronics",vpx:139.98},
  {ticker:"DYNAMATECH", name:"Dynamatic Technologies",    sub:"Aerospace Structures · UAV",   shares:30,  buy:3800, px:14826, day:0.75,pe:132.6,pb:11.2, roe:6.7,mc:100.7,  ob:null, seed:2013,sector:"Aerospace",vpx:14826},
  {ticker:"AVANTEL",    name:"Avantel Ltd",               sub:"Satellite Comms · Defence",    shares:600, buy:95,   px:132.56, day:0.45,pe:127.1,pb:9.5, roe:7.5,mc:35.2,  ob:10, seed:2014,sector:"Electronics",vpx:132.56},
  {ticker:"AXISCADES",  name:"Axiscades Technologies",    sub:"Aerospace Engineering R&D",    shares:250, buy:450,  px:1834.1, day:-0.14,pe:128.6,pb:10.3, roe:11.5,mc:78.5,  ob:10, seed:2015,sector:"Aerospace",vpx:1834.1},
  {ticker:"CYIENTDLM",  name:"Cyient DLM",                sub:"PCB · Defence Electronics",    shares:200, buy:850,  px:652.9, day:0.1,pe:61.7,pb:4.8, roe:7.5,mc:51.8,  ob:28.14, seed:2016,sector:"Electronics",vpx:652.9},
].map(s=>{const b={...s,pe0:s.pe,pb0:s.pb,mc0:s.mc};return{...b,...valAt(b,s.px),mktVal:s.shares*s.px,cost:s.shares*s.buy,ret:((s.px-s.buy)/s.buy)*100,spark:mkSpark(s.seed,s.px>s.buy)};});

const TOTVAL=STOCKS.reduce((a,s)=>a+s.mktVal,0);
const TOTCOST=STOCKS.reduce((a,s)=>a+s.cost,0);
const TOTRET=((TOTVAL-TOTCOST)/TOTCOST)*100;
// Nifty India Defence (MODEFENCE ETF) from the March 2025 open to the 1 Jan 2027 close; the live figure comes from /api/history.
const BENCH=82.0; const ALPHA=TOTRET-BENCH;
STOCKS.forEach(s=>{s.wt=(s.mktVal/TOTVAL)*100;});
const SECT_PE_AVG=52;

const CONSENSUS_STATIC={
  HAL:        {buy:18,hold:7, sell:3, target:6125, brokers:["Jefferies ₹6,800 (15 Dec)","Antique Buy ₹6,026 (9 Dec)","Tejas Mk1A cleared (21 Dec)","Citi ₹6,770","Emkay ₹6,700","CLSA ₹6,270","Choice Buy ₹5,750 (26 Nov)","JM Add ₹5,210"]},
  BEL:        {buy:14,hold:8, sell:4, target:500, brokers:["Jefferies Buy ₹490 (15 Dec)","Antique Buy ₹532 (9 Dec)","Motilal Buy ₹530 (cited 30 Dec)","Choice Buy ₹530 (26 Nov)","₹1,035 Cr orders (23 Dec)"]},
  MAZDOCK:    {buy:9,hold:8, sell:5, target:2375, brokers:["Antique Buy ₹2,735 (9 Dec)","Choice Buy ₹2,500 (26 Nov)","Ashika Hold ₹1,982 (cited 30 Dec)","Kotak SELL ₹1,950","cons. ₹2,400 (post-Oct correction)"]},
  COCHINSHIP: {buy:10,hold:7, sell:4, target:1460, brokers:["Antique Hold ₹1,411 (9 Dec)","Choice Buy ₹1,565 (11 Nov)","weak Q2: PAT ₹54 Cr","cons. ₹1,460 (capped at +40%)"]},
  GRSE:       {buy:12, hold:6, sell:3, target:2640, brokers:["Antique Buy ₹3,135 (9 Dec)","Choice ₹3,500, top pick (26 Nov)","DAM Buy ₹2,550 (cited 30 Dec)","₹32,000 Cr NGC order (2 Nov)","cons. ₹2,640"]},
  BDL:        {buy:8,hold:11, sell:4, target:1250, brokers:["Jefferies ₹1,240 (15 Dec)","Antique Buy ₹1,493 (9 Dec)","Choice ₹1,600, top pick (26 Nov)","Nomura","Kotak","HDFC Sec"]},
  DATAPATTNS: {buy:6, hold:8, sell:6, target:4750, brokers:["Jefferies Buy ₹5,545 (15 Dec)","HDFC Sec ₹4,500 (23 Dec)","Choice Buy ₹4,810 (26 Nov)","AMCA consortium (25 Dec)","Ashika Hold ₹4,893"]},
  PARAS:      {buy:10,hold:5, sell:4, target:1440,  brokers:["ICICI Sec","Axis","YES Sec","Nirmal Bang","Monarch"]},
  ZENTEC:     {buy:8, hold:9, sell:4, target:1850, brokers:["Choice Buy ₹2,150 (26 Nov)","DAM Buy ₹2,040 (cited 30 Dec)","Antique Buy ₹1,849 (9 Dec)","MOFSL ₹1,700","record OB"]},
  SOLARINDS:  {buy:13,hold:3, sell:1, target:23000, brokers:["S&P median ₹23,000 (17 analysts)","Antique Buy ₹24,418 (9 Dec)","Aditya Birla Add ₹22,100 (cited 30 Dec)","PL Buy ₹23,124 (Q2)","Nuvama Buy ₹23,435","S&P low ₹11,200 (1 Sell)"]},
  MTAR:       {buy:6, hold:0, sell:0, target:8970, brokers:["JM Buy ₹9,375 (2 Dec)","Motilal Buy ₹9,000 (26 Nov)","ARETE Buy ₹7,090 (16 Nov)","Arihant Buy ₹9,639","Philip Buy ₹8,938","Asit C Mehta Buy ₹8,125"]},
  BHARATFORG: {buy:16,hold:7, sell:2, target:2390, brokers:["AMCA L1 (25 Dec)","ICICIDirect Buy ₹2,450 (cited 30 Dec)","Nomura ₹2,121 (8 Dec)","Motilal","Kotak"]},
  ASTRAMICRO: {buy:4, hold:5, sell:3, target:1800, brokers:["Jefferies ₹2,075 (15 Dec)","Antique Buy ₹2,000 (9 Dec)","Choice Reduce ₹1,700 (26 Nov)","Ashika Hold ₹1,728","OB ₹3,937 Cr (Sep)","HAL Uttam order"]},
  BEML:       {buy:4, hold:0, sell:0, target:2332, brokers:["Antique Buy ₹2,332 (9 Dec)","ICICIDirect Buy ₹2,930 (cited 30 Dec)","AMCA consortium (25 Dec)","OB >₹22,000 Cr (Dec)","median ₹2,332 (4 analysts)"]},
  APOLLOMICRO:{buy:9, hold:6, sell:4, target:450,  brokers:["Choice Buy ₹525 (26 Nov)","Systematix Buy ₹570 (cited 30 Dec)","ICICIDirect Buy ₹485 (cited 30 Dec)","HDFC Sec","Motilal","YES Sec"]},
  MIDHANI:    {buy:10,hold:6, sell:3, target:495,  brokers:["ICICIDirect Buy ₹470 (cited 30 Dec)","Motilal","Axis","Emkay","Kotak"]},
  IDEAFORGE:  {buy:8, hold:7, sell:4, target:865, brokers:["Invic ₹1,046","Wall St avg ₹892","Univest ₹895","cons."]},
  PREMEXPLN:  {buy:10,hold:5, sell:3, target:740,  brokers:["cons. ₹760 (Nov, price-adj)","Motilal","HDFC Sec","YES Sec"]},
  UNIMECH:    {buy:3, hold:0, sell:0, target:1950, brokers:["Motilal Buy ₹2,316 (cited 30 Dec)","Choice Buy ₹1,950 (26 Nov)","3 analysts (MarketScreener)"]},
  PTCIND:     {buy:12,hold:4, sell:2, target:21500,brokers:["Antique Buy ₹24,415 (9 Dec)","ICICI Sec","Motilal","Kotak","Emkay","Nuvama"]},
  DCXINDIA:   {buy:4, hold:8, sell:8, target:155,  brokers:["Choice Buy ₹192 (26 Nov)","HDFC Sec","Motilal","loss-making TTM"]},
  DYNAMATECH: {buy:8, hold:6, sell:4, target:12000,brokers:["Kotak","Emkay","Motilal","YES Sec","Nuvama"]},
  AVANTEL:    {buy:7, hold:5, sell:5, target:185,  brokers:["cons. ₹185 (post-correction)","ICICI Sec","Axis","YES Sec"]},
  AXISCADES:  {buy:2, hold:1, sell:0, target:2353, brokers:["Elara Buy ₹2,500 (cited 30 Dec)","Arihant Buy ₹2,353 (cited 30 Dec)","TipRanks Hold ₹1,387","thin coverage: 3 analysts"]},
  CYIENTDLM:  {buy:5, hold:1, sell:4, target:706, brokers:["JPMorgan UW ₹530 (28 Dec)","Kotak Sell ₹710 (29 Dec)","Axis Buy ₹1,041 (19 Oct)","FY27 guidance cut (24 Dec)","cons. ₹706 (10 analysts, 1 Jan)"]},
};

// Alias so existing Screener/EntryCalc/Consensus code keeps working
const CONSENSUS = CONSENSUS_STATIC;

// ── US-Iran conflict: one curated source for the Geopolitical tracker, the Portfolio brief, the
// Screener / Drill-Down lens and the Entry Calculator. Refresh at every review and keep what is
// confirmed (officials, agencies, verified reporting) apart from claims that are not.
const IRAN_WATCH={
  asOf:"2 Jan 2027, 16:30 IST",
  title:"The US and Israel resume the war on Iran",
  headline:"The US and Israel resumed large-scale strikes on Iran late on 1 January (US time), the first major operations in more than three months, and Iran is firing back at Israel and at US-linked targets across the Gulf.",
  verified:[
    {t:"Strikes",d:"CENTCOM says major combat operations against the IRGC have begun and are ongoing; it dropped a GBU-43 ‘Mother of All Bombs’ on an IRGC-used island in the Gulf and Navy destroyers fired Tomahawks. The IDF says more than 200 Israeli aircraft took part, and Iran’s Red Crescent reports strikes in at least 27 provinces.",s:"CENTCOM, IDF, Iranian Red Crescent"},
    {t:"Nuclear sites",d:"Iran reported attacks on the Fordow enrichment site; the IAEA says there has been no rise in off-site radiation.",s:"IAEA"},
    {t:"Leadership",d:"Iranian state TV confirmed the death of Saeed Jalili, a representative of the supreme leader.",s:"Iranian state TV via CBS"},
    {t:"Retaliation",d:"Iran has fired missiles and drones at Israel and at targets in Saudi Arabia, the UAE, Qatar, Kuwait and Jordan. Saudi Arabia intercepted five ballistic missiles aimed at Al-Kharj, home to Prince Sultan Air Base; drones struck the US embassy in Riyadh, and Iraq’s military reported five drone attacks on the US embassy in Baghdad.",s:"Al Jazeera, CBS, AP, AFP"},
    {t:"Indians",d:"Debris from an interception killed an Indian national and injured two people in Dubai’s Nad Al Sheba area. PM Modi chaired the Cabinet Committee on Security on 2 January, with the return of Indians visiting the UAE a priority.",s:"Dubai Media Office, PTI"},
    {t:"Shipping",d:"The IRGC says tankers may not dock at Gulf and Gulf of Oman oil terminals from 17:00 Tehran time (13:30 GMT) on 2 January, and that terminals defying the order are legitimate targets.",s:"Iranian state TV via Reuters"},
    {t:"Airspace",d:"Iran extended its airspace closure to noon on Sunday, Iraq closed its airspace for 24 hours and Syria suspended Damascus flights.",s:"CBS"},
  ],
  unconfirmed:[
    {t:"Supreme Leader",d:"Israeli and US officials say Mojtaba Khamenei was targeted. Trump put the chance that he was killed at ‘50-50, maybe 70-30’ and expects to know within 24 to 48 hours; Tehran has not commented.",s:"CBS, New York Times, AP"},
    {t:"IRGC claims",d:"The IRGC says it ‘devastated’ US Fifth Fleet infrastructure in Bahrain and hit sites in Oman; neither government has confirmed it.",s:"CBS"},
    {t:"US allegations",d:"The White House released an intelligence report alleging Iranian plotting, and senior US intelligence officials say Iran accelerated chemical-weapons warhead work; no details were given.",s:"CBS"},
  ],
  diplomacy:"Trump says the campaign is ‘not finished by a long shot’ and that he is not looking for negotiations, and warned that Iranian strikes on Gulf energy sites would bring US strikes on Iran’s power plants. Saudi Arabia called for an end to the escalation and a return to mediation by Qatar and Pakistan, Iran requested an emergency UN Security Council meeting, and the status of the regional foreign ministers’ meeting Tehran had planned for 3 January is unclear.",
  markets:[
    {k:"Brent",v:"$90.33",n:"31 Dec settle, +7.1% that day and about +48% in 2026"},
    {k:"WTI, weekend",v:"≈ +8%",n:"IG weekend trading after the strikes; futures reopen Sunday evening, US time"},
    {k:"$100 Brent",v:"in play",n:"Phillip Nova: ‘cannot be ruled out’; Eurasia Group: ‘likely’"},
    {k:"Nifty 50",v:"25,275.5",n:"1 Jan close (-0.14%); NSE reopens Monday 4 Jan"},
  ],
  india:"For India the first-order hit is energy: dearer crude widens the import bill, weighs on the rupee and complicates an inflation outlook that already has CPI at 6.17% and the repo rate at 6.00%. The precedent is the first session after Operation Epic Fury began: on 2 March 2026 the Nifty India Defence index was up 1.1% in early trade while the Nifty 50 fell 1%, and JM Financial expected upstream energy and defence to hold up while oil-sensitive sectors (oil marketers, paints, tyres, aviation) came under pressure. Brokers also flagged that BEL and BDL depend partly on Israeli supply chains.",
  portfolio:"The domestic order pipeline does not depend on the war, but the war decides which parts of it move first.",
  watch:[
    "Trump’s Mar-a-Lago press conference (9 a.m. EST Saturday, 19:30 IST)",
    "Whether the IRGC enforces its terminal ban or hits Gulf energy sites, which Trump says would bring US strikes on Iranian power plants",
    "Confirmation of Mojtaba Khamenei’s status",
    "Brent and WTI when futures reopen; the NSE opens at 09:15 IST on Monday",
    "Q3 FY27 results from mid-January: order intake and execution, not headlines, drive earnings",
  ],
};
// How the conflict transmits to each name: an analytical mapping of business lines, not a forecast.
// isr marks Israel-linked supply chains or customers (brokers flagged BEL and BDL; DCX sells mainly to Israeli OEMs).
const IRAN_CH={
  AD:{l:"Air & missile defence",s:"Air defence",c:A.red,d:"Interceptors, radars and EW: the war’s clearest procurement lesson"},
  DR:{l:"Drones & counter-drone",s:"Drones",c:A.orange,d:"Cheap drones against costly interceptors drives counter-drone and UAV orders"},
  MU:{l:"Munitions & energetics",s:"Munitions",c:A.yellow,d:"Stockpile rebuilding and export demand for shells, explosives and propellants"},
  NV:{l:"Naval & maritime security",s:"Naval",c:A.blue,d:"The tanker war and Hormuz raise the priority of warships, escorts and naval sensors"},
  LC:{l:"Long-cycle platforms",s:"Long-cycle",c:A.teal,d:"Multi-year aircraft and vehicle programmes; little near-term change"},
  SC:{l:"Aero & precision supply chain",s:"Supply chain",c:A.t3,d:"Indirect: input costs, freight and global aerospace demand matter more"},
};
const IRAN_DIRECT=["AD","DR","MU","NV"];
const IRAN_LENS={
  HAL:{ch:"LC",n:"Aircraft and helicopters; Tejas Mk1A deliveries, not the war, drive earnings"},
  BEL:{ch:"AD",isr:true,n:"Radars, EW and air-defence systems (QRSAM lead); partly Israel-linked supply chain"},
  MAZDOCK:{ch:"NV",n:"Submarines, destroyers and frigates"},
  COCHINSHIP:{ch:"NV",n:"Warships and ship repair; the weakest earnings momentum of the three yards"},
  GRSE:{ch:"NV",n:"Frigates, corvettes and patrol vessels; cheapest on earnings"},
  BDL:{ch:"AD",isr:true,n:"Missiles (Akash, Astra); slow execution and a partly Israel-linked supply chain"},
  DATAPATTNS:{ch:"AD",n:"Radar and EW electronics"},
  PARAS:{ch:"DR",n:"Optics, anti-drone and EMP systems"},
  ZENTEC:{ch:"DR",n:"Anti-drone systems and combat training"},
  SOLARINDS:{ch:"MU",n:"Explosives and munitions; ₹3,400 Cr of export orders on 29 Dec"},
  MTAR:{ch:"SC",n:"Precision engineering for nuclear, space and defence"},
  BHARATFORG:{ch:"MU",n:"Artillery and ammunition, including exports; AMCA consortium lead"},
  ASTRAMICRO:{ch:"AD",n:"Radar and EW subsystems (Uttam AESA hardware)"},
  BEML:{ch:"LC",n:"Combat vehicles and rail; AMCA consortium partner"},
  APOLLOMICRO:{ch:"AD",n:"Missile and on-board electronics"},
  MIDHANI:{ch:"SC",n:"Special alloys for missiles, aircraft and ships"},
  IDEAFORGE:{ch:"DR",n:"Surveillance drones"},
  PREMEXPLN:{ch:"MU",n:"Explosives and propellants; ₹374.84 Cr MoD countermeasures order on 28 Dec"},
  UNIMECH:{ch:"SC",n:"Aerospace tooling and precision parts"},
  PTCIND:{ch:"SC",n:"Aero-engine castings"},
  DCXINDIA:{ch:"SC",isr:true,n:"Cable harnesses and electronics, mostly for Israeli defence OEMs"},
  DYNAMATECH:{ch:"SC",n:"Aerostructures and UAV work"},
  AVANTEL:{ch:"NV",n:"Naval satellite communications and radars"},
  AXISCADES:{ch:"SC",n:"Aerospace engineering and defence electronics"},
  CYIENTDLM:{ch:"SC",n:"Electronics manufacturing; FY27 guidance cut on input shortages"},
};
// Share of value by channel for any set of {t:ticker, v:value} rows.
function iranExposure(rows){
  const tot=rows.reduce((t,r)=>t+(r.v||0),0)||1;const by={};let isr=0,dir=0;
  rows.forEach(r=>{const L=IRAN_LENS[r.t];if(!L||!r.v)return;by[L.ch]=(by[L.ch]||0)+r.v;if(L.isr)isr+=r.v;if(IRAN_DIRECT.includes(L.ch))dir+=r.v;});
  Object.keys(by).forEach(k=>{by[k]=by[k]/tot*100;});
  return{by,isr:isr/tot*100,dir:dir/tot*100};
}

const NEWS=[
  // --- Latest (reviewed 2 Jan 2027) ---
  {id:"j02a", date:"2 Jan 2027",cat:"GEOPO", impact:"MIXED",   hot:true, tickers:["BEL","BDL","ASTRAMICRO","DATAPATTNS","APOLLOMICRO"],
   headline:"US and Israel Resume Major Strikes on Iran; Supreme Leader Targeted, His Fate Unconfirmed",
   body:"The US and Israel launched large-scale strikes on Iran late on 1 January (US time), the first major operations in more than three months. CENTCOM said combat operations against the IRGC are ongoing after it dropped a GBU-43 ‘Mother of All Bombs’ on an IRGC-used island; the IDF said more than 200 Israeli aircraft took part, the IAEA said Iran reported attacks on Fordow with no rise in off-site radiation, and Iranian state TV confirmed the death of Saeed Jalili. Israeli and US officials say Supreme Leader Mojtaba Khamenei was targeted; Trump put the odds that he was killed at ‘50-50, maybe 70-30’, which is unconfirmed, and said the campaign is ‘not finished by a long shot’. For defence stocks the clearest read-through is air and missile defence, although BEL and BDL also carry Israel-linked supply-chain risk.",
   source:"CENTCOM / IDF / IAEA / CBS"},
  {id:"j02b", date:"2 Jan 2027",cat:"GEOPO", impact:"BEARISH", hot:true, tickers:["SECTOR"],
   headline:"Iran Strikes Back at Israel and Gulf States; Indian Killed by Interception Debris in Dubai",
   body:"Iran fired missiles and drones at Israel and at targets in Saudi Arabia, the UAE, Qatar, Kuwait and Jordan. Saudi Arabia intercepted five ballistic missiles aimed at Al-Kharj, drones struck the US embassy in Riyadh and Iraq’s military reported five drone attacks on the US embassy in Baghdad; IRGC claims of hits on the US Fifth Fleet in Bahrain and on Oman are unconfirmed. In Dubai, debris from an interception killed an Indian national and injured two people, the Dubai Media Office said, and PM Modi chaired the Cabinet Committee on Security. The IRGC also said tankers may not dock at Gulf and Gulf of Oman terminals from 13:30 GMT on 2 January.",
   source:"Al Jazeera / CBS / Dubai Media Office / PTI"},
  {id:"j02c", date:"2 Jan 2027",cat:"MARKET", impact:"BEARISH", hot:true, tickers:["SECTOR"],
   headline:"Oil Set to Jump When Trading Resumes; Analysts Say $100 Brent Is in Play",
   body:"WTI rose nearly 8% in weekend trading on IG after the strikes. Brent had already settled at $90.33 on 31 December, up 7.1% on the day and about 48% over 2026. Phillip Nova’s Priyanka Sachdeva expects a sharply higher open and says $100 cannot be ruled out, Eurasia Group sees a likely spike to $100 or more, and Sparta’s June Goh says the scale of Iran’s retaliation will set the size of the move. For India, dearer crude widens the import bill, pressures the rupee and complicates the inflation outlook; the Nifty 50 closed 1 January at 25,275.5.",
   source:"Reuters / Business Today"},
  {id:"j02d", date:"2 Jan 2027",cat:"MARKET", impact:"MIXED",   hot:false, tickers:["BEL","BDL","HAL","SECTOR"],
   headline:"Precedent: Defence Held Up When the War Began; Oil-Sensitive Sectors Did Not",
   body:"On 2 March 2026, the first session after Operation Epic Fury began, the Nifty India Defence index was up 1.1% in early trade while the Nifty 50 fell 1%. JM Financial expected upstream energy and defence to see relative support and oil-sensitive sectors such as oil marketers, paints, tyres and aviation to come under pressure, and Antique flagged that BEL and BDL depend partly on Israeli supply chains. History is a guide, not a forecast: the April to July truce later showed how quickly a war premium can fade.",
   source:"Business Standard / Business Today (Mar 2026)"},
  // --- Reviewed 1 Jan 2027 ---
  {id:"j01b", date:"1 Jan 2027",cat:"GEOPO", impact:"MIXED",   hot:false, tickers:["MAZDOCK", "GRSE", "BEL", "BDL"],
   headline:"Trump Says No New Iran Strike Is Imminent; Tehran to Host Five Regional Foreign Ministers",
   body:"President Trump said on 31 December that no new strike on Iran was imminent but that Iran was misbehaving, and told Axios no decision had been made on resuming major operations. Iran plans to host the foreign ministers of Saudi Arabia, Egypt, Turkey, Qatar and Pakistan on 3 January to discuss regional security; attendance has not been officially confirmed. A US offer of direct talks remains unanswered. Superseded: the US and Israel resumed major strikes on Iran hours later (see 2 January).",
   source:"Reuters / Axios"},
  {id:"j01c", date:"1 Jan 2027",cat:"GEOPO", impact:"BEARISH", hot:false, tickers:["SECTOR"],
   headline:"Iran Claims Tankers Hit Its Mines in Hormuz; Both Sides Deny Strikes After Blasts",
   body:"Iranian forces said seven to nine tankers (reports differ) caught fire after hitting sea mines in the Strait of Hormuz on 31 December and warned ships off unauthorised routes; the claims could not be independently verified. Early on 1 January residents reported blasts near Bandar Abbas, Qeshm and Isfahan, CENTCOM called reports of US strikes fake news and Iranian officials said no attacks took place. Brent jumped more than 5% to nearly $90 on 31 December.",
   source:"Reuters / CENTCOM"},
  {id:"j01a", date:"31 Dec 2026",cat:"MARKET", impact:"MIXED",   hot:false, tickers:["SECTOR"],
   headline:"Nifty Ends 2026 Down About 3%, Its First Annual Loss Since 2015",
   body:"The Nifty 50 closed 2026 at 25,309.90 against 26,129.60 a year earlier, a fall of about 3.1% and its first calendar-year loss since 2015, after a war-driven March crash, an October low and a record November rally. FPIs pulled about ₹1.06 lakh crore out of Indian equities over the year (to 24 December), while Brent posted its biggest annual gain since 2021. Defence stocks slipped for four straight sessions to 29 December on profit-taking.",
   source:"NSE / PTI"},
  {id:"d29b", date:"29 Dec 2026",cat:"ORDER", impact:"BULLISH", hot:true, tickers:["SOLARINDS"],
   headline:"Solar Industries Wins ₹3,400 Cr of Defence Export Orders, Its Largest This Year",
   body:"Solar Industries and a subsidiary received export orders worth about ₹3,400 Cr for defence products from international customers, to be executed over five years, the company told exchanges on 29 December. It did not name the customers or products. The award follows export orders of ₹1,076 Cr in May and ₹830 Cr in January 2026.",
   source:"NSE filing"},
  {id:"d28c", date:"28 Dec 2026",cat:"ORDER", impact:"BULLISH", hot:false, tickers:["PREMEXPLN"],
   headline:"Premier Explosives Wins ₹375 Cr MoD Order for Countermeasures",
   body:"Premier Explosives received Ministry of Defence orders worth ₹374.84 Cr (including GST) for countermeasures, to be delivered within 12 months, it disclosed on 28 December. The order equals about 23% of the ₹1,642 Cr order book it reported for October, and the stock rose about 8% on 29 December.",
   source:"BSE filing"},
  {id:"d29a", date:"29 Dec 2026",cat:"GEOPO", impact:"MIXED",   hot:true, tickers:["MAZDOCK", "GRSE", "COCHINSHIP"],
   headline:"Drone Strike Near Hormuz Kills Indian Seafarer; India Condemns the Attack",
   body:"A drone struck the Antigua and Barbuda-flagged MV Ocean Freedom in the Strait of Hormuz on 28 December, killing Indian seafarer Tudar Bellarmine Fernando; the ship, with 17 Indian crew, was diverted to Khor Fakkan in the UAE. India's MEA condemned the attack and called for safe navigation to be restored. IMO figures show 187 confirmed incidents and 33 seafarer deaths across the strait and the wider region, Fernando included.",
   source:"Reuters / MEA"},
  {id:"d28a", date:"28 Dec 2026",cat:"GEOPO", impact:"MIXED",   hot:false, tickers:["SECTOR"],
   headline:"US Offered Iran Direct Talks Weeks Ago; Tehran Has Not Replied",
   body:"A senior Iranian official told Reuters that Vice President JD Vance proposed direct talks about three weeks earlier, in a message also signed by Treasury Secretary Scott Bessent. Tehran has not responded and restates seven conditions for talks and for reopening Hormuz, including an end to the fighting and the naval blockade, oil-sanctions relief and the release of frozen assets; Washington has ruled out immediate sanctions relief. CENTCOM said it destroyed an Iranian sea drone likely trying to lay mines on 28 December.",
   source:"Reuters / CENTCOM"},
  {id:"d28b", date:"28 Dec 2026",cat:"RESULTS", impact:"BEARISH", hot:true, tickers:["CYIENTDLM"],
   headline:"Cyient DLM Hits 20% Lower Circuit After a Second FY27 Guidance Cut",
   body:"Cyient DLM cut its FY27 revenue-growth guidance to 20-25% (from 25-30%) and its EBITDA-margin guidance to 7.5-8% (from 9-10%) in a 24 December filing, citing raw-material shortages and supply-chain disruptions that will weigh on the December quarter. The stock hit a 20% lower circuit on 28 December, fell again on 29 December and closed 1 January at ₹652.90, about 30% below its 24 December close. JPMorgan kept Underweight with a ₹530 target and cut its FY27 EPS estimate by 28%.",
   source:"Exchange filing / Business Today"},
  {id:"d25a", date:"25 Dec 2026",cat:"DEAL", impact:"BULLISH", hot:true, tickers:["BHARATFORG", "BEML", "DATAPATTNS", "HAL"],
   headline:"Bharat Forge-Led Consortium Named L1 for the ₹15,000 Cr AMCA Prototype Programme",
   body:"The Aeronautical Development Agency notified a consortium of Bharat Forge, BEML and Data Patterns that it is the lowest bidder to build five flying prototypes and a structural test specimen of India's fifth-generation Advanced Medium Combat Aircraft; Bharat Forge disclosed the selection on 25 December. The purchase order will be placed on a new company the consortium will set up. HAL failed to qualify on technical grounds, and bids from Tata Advanced Systems and an L&T-led consortium with BEL and Dynamatic lost out, making AMCA the first Indian fighter programme in which private industry, not HAL, will build the flying aircraft.",
   source:"Company filing / Business Today"},
  {id:"d22a", date:"22 Dec 2026",cat:"ORDER", impact:"BULLISH", hot:false, tickers:["BEML"],
   headline:"BEML Wins ₹284 Cr MoD Order for HMV 8x8 Vehicles; Order Book Tops ₹22,000 Cr",
   body:"BEML received a ₹284.17 Cr Ministry of Defence order for High Mobility Vehicles (8x8), and management has said its order book has crossed ₹22,000 Cr (₹21,388 Cr at 30 September). BEML is also part of the AMCA prototype consortium with Bharat Forge and Data Patterns.",
   source:"Company filing"},
  // --- March 12 ---
  {id:"m12a", date:"21 Apr 2026",cat:"MARKET", impact:"MIXED",   hot:false,tickers:["HAL","GRSE","DATAPATTNS","SOLARINDS","AXISCADES"],
   headline:"Nifty India Defence Mixed on 12 March — Axiscades Surges 123%, Defence Mid-caps Slip",
   body:"Indian defence stocks traded mixed on 12 March. Axiscades Technologies surged on contract news; HAL (+0.2%), BEML (+0.25%), Avantel (+0.82%) ended positive. Data Patterns (-1.5%), Solar Industries (-0.07%), Bharat Forge (-0.97%), Cochin Shipyard (-1.1%), MTAR (-1.7%), Paras Defence (-1.8%) ended in red. Broader Nifty India Defence broadly flat."},
  {id:"m12b", date:"21 Apr 2026",cat:"GEOPO",  impact:"BULLISH", hot:true, tickers:["BDL","ZENTEC","HAL","PARAS"],
   headline:"US-Iran Ceasefire Talks Enter Day 2 — India's Defence Procurement Momentum Unchanged",
   body:"Active ceasefire negotiations between the US and Iran entered their second day on 12 March. India's Ministry of Defence confirmed procurement timelines are unaffected by diplomatic developments. Structural demand from India's own military modernisation programme continues to drive the investment case regardless of near-term ceasefire outcomes. BDL and ZENTEC remain primary beneficiaries of sustained air-defence procurement."},
  {id:"m12c", date:"21 Apr 2026",cat:"ORDER",  impact:"BULLISH", hot:false,tickers:["AXISCADES"],
   headline:"Axiscades Technologies Wins ₹180 Cr Aerospace Engineering Contract from European OEM",
   body:"Axiscades Technologies secured a multi-year aerospace engineering services contract from a major European OEM. The contract covers structural analysis, certification support, and digital twin development. Stock surged over 120% year-to-date, reflecting accelerating demand for India-based aerospace R&D services."},
  {id:"m12d", date:"21 Apr 2026",cat:"POLICY", impact:"BULLISH", hot:false,tickers:["HAL","BEL","DATAPATTNS"],
   headline:"India Unveils Draft DAP 2026 — Higher Indigenisation Thresholds for All New Contracts",
   body:"The Ministry of Defence released the draft Defence Acquisition Procedure 2026, mandating higher indigenisation content for all new procurement. Systems-level suppliers like HAL, BEL, and Data Patterns are set to benefit most. The policy aligns with the Atmanirbhar Bharat target of 25% defence exports by 2025 and signals long-term structural tailwinds for domestic manufacturers."},
  // --- March 11 ---
  {id:1, date:"11 Mar 2026",cat:"GEOPO",  impact:"BULLISH",hot:true, tickers:["BDL","ZENTEC","PARAS"],
   headline:"Iran Strikes Slow to Halt as India Boosts Air-Defence Procurement — BDL, ZENTEC in Focus",
   body:"As Operation Epic Fury enters its twelfth day with no ceasefire, India's MoD has fast-tracked emergency procurement of QRSAM and short-range air-defence systems. BDL and Zen Technologies are direct beneficiaries of the C-UAS and missile-defence surge.",
   source:"Moneycontrol · Defence Correspondent"},
  {id:2, date:"11 Mar 2026",cat:"MARKET", impact:"MIXED",  hot:false,tickers:["HAL","BEL","BDL","MAZDOCK"],
   headline:"Nifty India Defence Falls 0.75% as Trump Signals Iran Conflict 'May Be Short-Lived'",
   body:"Profit-booking hit defence stocks on 11 March after US President Trump suggested the war with Iran could end soon. HAL and ZENTEC fell ~2%; GRSE and BEL among losers. However, analysts note structural demand is intact regardless of near-term ceasefire.",
   source:"India TV News · Markets Desk"},
  // --- March 10 ---
  {id:3, date:"21 Apr 2026",cat:"DEAL",   impact:"BULLISH",hot:true, tickers:["HAL","BEL","BDL"],
   headline:"Indonesia Formalises BrahMos Missile Acquisition — India's Largest Defence Export",
   body:"Indonesia has formally signed the BrahMos supersonic cruise missile deal, marking India's largest-ever defence export at ~$375M. HAL supplies propulsion systems, BEL provides guidance electronics, and BDL manufactures the warhead subsystem.",
   source:"Economic Times Defence"},
  {id:4, date:"21 Apr 2026",cat:"BROKER", impact:"BULLISH",hot:false,tickers:["HAL","BEL","BDL","MAZDOCK"],
   headline:"Motilal Oswal Issues BUY on 4 Stocks Post BrahMos Deal; Raises Targets",
   body:"Following the Indonesia deal, Motilal Oswal raised targets: HAL to ₹4,960, BEL to ₹520, BDL to ₹1,450, MAZDOCK to ₹2,850. Analyst cited strong order pipeline and sustained geopolitical tailwinds as key re-rating drivers.",
   source:"Motilal Oswal Research"},
  // --- March 9 ---
  {id:5, date:"9 Mar 2026", cat:"BROKER", impact:"MIXED",  hot:false,tickers:["HAL","BEL","BDL","DATAPATTNS","PARAS"],
   headline:"HDFC Securities Initiates on 8 Defence Stocks — Mixed Bag; Electronics Preferred",
   body:"HDFC Sec initiated coverage: BEL (Add ₹490), Data Patterns (Buy ₹3,770), Apollo Micro (Buy ₹280), MAZDOCK (Add ₹2,950), Astra Micro (Add ₹1,130) are positive; HAL (Reduce ₹3,265), BDL (Reduce ₹1,120), and Paras Defence (Reduce ₹665) flagged on valuation. Prefers electronics value-chain.",
   source:"HDFC Securities Research · Business Standard"},
  // --- March 8 ---
  {id:6, date:"21 Apr 2026", cat:"RESULTS",impact:"BULLISH",hot:false,tickers:["DATAPATTNS"],
   headline:"Data Patterns Hits 52-Week High ₹3,609; Order Book at All-Time High ₹1,868 Cr",
   body:"Data Patterns rallied 7.5% intraday, touching a 52-week high of ₹3,609. The company's order book reached a record ₹1,868 Cr. Management cited strong budget support for radars, EW systems, and advanced electronics as the key demand driver.",
   source:"Business Standard · Markets"},
  // --- March 7 ---
  {id:7, date:"7 Mar 2026", cat:"MARKET", impact:"BULLISH",hot:false,tickers:["SECTOR"],
   headline:"Nifty India Defence Hits 7-Month High; Up 6% in 2 Days on Iran War Tailwinds",
   body:"The Nifty India Defence index hit 8,579.80 — a seven-month high — surging 3.4% intraday, taking the 2-day gain to 6% vs Nifty 50's 1% move. The sector has rallied 11% in one month, significantly outperforming the benchmark's 4% fall.",
   source:"Business Standard · Markets"},
  // --- March 6 ---
  {id:8, date:"6 Mar 2026", cat:"GEOPO",  impact:"BULLISH",hot:true, tickers:["MAZDOCK","COCHINSHIP","GRSE"],
   headline:"US Destroys Iranian Warship Near Sri Lanka — Accelerates Indian Navy Procurement",
   body:"The first US naval combat engagement since WWII occurred in India's strategic backyard. The Indian Navy has accelerated its P-75I submarine programme and NGOPV procurement timelines. MAZDOCK, Cochin Shipyard, and GRSE are direct beneficiaries.",
   source:"Defence News India"},
  {id:9, date:"6 Mar 2026", cat:"POLICY", impact:"BULLISH",hot:false,tickers:["SECTOR"],
   headline:"Defence Minister Approves New Procurement Manual (DPM) — Streamlines ₹1L Cr Revenue Orders",
   body:"Defence Minister Rajnath Singh approved a new Defence Procurement Manual, streamlining procurement for estimated ₹1 trillion in annual revenue orders. DPM reduces execution risk, lowers timeline, and is widely viewed as structural positive per ICICI Securities.",
   source:"ICICI Securities Research"},
  // --- March 5 ---
  {id:10,date:"21 Apr 2026", cat:"ORDER",  impact:"BULLISH",hot:true, tickers:["MAZDOCK"],
   headline:"Indian Navy Finalises ₹99,000 Cr P-75I Submarine Deal with Thyssenkrupp",
   body:"The Indian Navy is finalising the landmark ₹99,000 Cr contract for 6 advanced P-75I submarines with Germany's Thyssenkrupp Marine Systems. MDL's Mazagon Dock is the designated Indian construction yard — a transformative decade-long revenue pipeline.",
   source:"Defence News India"},
  {id:11,date:"21 Apr 2026", cat:"GEOPO",  impact:"BULLISH",hot:true, tickers:["SECTOR"],
   headline:"Strait of Hormuz Traffic Near Standstill — 150 Ships Stalled; India Eyes Strategic Opportunity",
   body:"Iranian counter-strikes have slowed Strait of Hormuz traffic to near-standstill, with 150 freight and oil tankers stalled. India's strategic location in the Indian Ocean and its growing naval capacity have made it an indispensable regional security partner — directly boosting procurement urgency.",
   source:"Wikipedia · Economic Impact of 2026 Iran War"},
  // --- March 4 ---
  {id:12,date:"21 Apr 2026", cat:"ORDER",  impact:"BULLISH",hot:false,tickers:["HAL"],
   headline:"MoD Awards HAL ₹5,083 Cr — 6 ALH Mk-III Helicopters + Shtil Naval Missiles",
   body:"HAL secured ₹5,083 Cr in contracts from MoD: ₹2,901 Cr for 6 ALH Mk-III helicopters for the Coast Guard, and ₹2,182 Cr for Shtil surface-to-air missiles for the Indian Navy. Order book visibility and cash flows strengthen materially.",
   source:"Ministry of Defence"},
  // --- March 3 ---
  {id:13,date:"3 Mar 2026", cat:"ORDER",  impact:"BULLISH",hot:false,tickers:["SECTOR"],
   headline:"Sunita Tools Gets Full Advance on ₹576 Cr NATO 155mm Shell Contract — Defence Exports Accelerating",
   body:"Sunita Tools confirmed receipt of full advance payment for 2,40,000 NATO-spec 155mm M107 shells over 24 months (~₹24 Cr monthly billing). The contract signals India's growing integration into NATO defence supply chains.",
   source:"BSE Filing"},
  // --- March 2 ---
  {id:14,date:"2 Mar 2026", cat:"GEOPO",  impact:"BULLISH",hot:true, tickers:["PARAS","ZENTEC","BDL"],
   headline:"US-Israel Launch 'Operation Epic Fury' on Iran — 900 Strikes in 12 Hours; Khamenei Killed",
   body:"On 28 February 2026, the US and Israel launched Operation Epic Fury targeting Iranian military infrastructure, killing Supreme Leader Khamenei. Iran retaliated with missile and drone strikes across the Gulf. Global defence spending urgency hit a post-Cold War high — Indian stocks surged up to 17% over the following week.",
   source:"Britannica · 2026 Iran Conflict"},
  {id:15,date:"2 Mar 2026", cat:"MARKET", impact:"BULLISH",hot:false,tickers:["SECTOR"],
   headline:"MTAR Technologies +51%, Data Patterns +39%, Bharat Forge +34.6% in Past Month — Iran War Catalyst",
   body:"The Iran conflict triggered sharp re-ratings across the Indian defence complex. MTAR Technologies (+51%), Data Patterns (+39.2%), Bharat Forge (+34.6%), Dynamatic Tech (+26.3%), and Astra Micro (+6.5%) led gains. Defence index now up 19% YTD vs Nifty 50 up 7%.",
   source:"Goodreturns · Market Wrap"},
  // --- March 1 ---
  {id:16,date:"1 Mar 2026", cat:"MARKET", impact:"BULLISH",hot:false,tickers:["SECTOR"],
   headline:"Nifty India Defence Up 19% YTD — Outperforms Nifty 50 by 12 Percentage Points",
   body:"The Nifty India Defence Index has surged 19% year-to-date by March 2026, significantly outperforming the Nifty 50's 7% gain. BEL holds the highest index weight at 29.82%, followed by HAL at 23.44% and Solar Industries at 11.94%.",
   source:"NSE India · Smart-Investing.in"},
  // --- February 28 ---
  {id:17,date:"28 Feb 2026",cat:"GEOPO",  impact:"BULLISH",hot:true, tickers:["HAL","BEL","BDL"],
   headline:"Iran Launches Retaliatory Missiles Across Gulf — Antique Stockbroking Flags BEL & BDL Supply Chain Risk",
   body:"Iran launched missiles and drones targeting UAE, Qatar, Kuwait, and Gulf oil infrastructure. Antique Stockbroking flagged BEL and BDL supply chain exposure to US and Israeli components. Both stocks fell 2–3% near-term but recovered sharply on sustained procurement urgency.",
   source:"Goodreturns · Antique Stockbroking"},
  {id:18,date:"28 Feb 2026",cat:"BROKER", impact:"MIXED",  hot:false,tickers:["HAL","BEL","MAZDOCK"],
   headline:"HDFC Securities: Global Defence Spend at $2.65T in 2024, Growing at 8.6% CAGR",
   body:"HDFC Sec report: Worldwide military spending reached $2.65 trillion in 2024, growing at 8.6% CAGR over three years — well above historical averages. Countries investing heavily in missile defence, drones, space systems, and EW technologies. India's domestic manufacturers capture growing share.",
   source:"HDFC Securities · India TV News"},
  // --- February 20 ---
  {id:19,date:"20 Feb 2026",cat:"POLICY", impact:"LT BULL",hot:false,tickers:["BEL","HAL","DATAPATTNS"],
   headline:"AMCA Program Narrows to 3 Consortia — BEL-L&T Among Avionics Finalists",
   body:"India's Advanced Medium Combat Aircraft programme shortlisted 3 consortia for its critical avionics package. BEL-L&T is among the finalists. AMCA is a decade-long, ₹1.5L Cr+ stealth fighter programme that will shape India's air power through the 2040s-2060s.",
   source:"Indian Defence Research Wing"},
  // --- February 17 ---
  {id:20,date:"17 Feb 2026",cat:"RESULTS",impact:"BULLISH",hot:false,tickers:["PARAS"],
   headline:"Paras Defence Q3 Net Profit +21% to ₹18.2 Cr; Revenue +24% to ₹106.4 Cr",
   body:"Paras Defence posted strong Q3 FY26 results: net profit up 21.1% to ₹18.21 Cr, revenue up 24% to ₹106.35 Cr. Company also approved incorporation of Paras Avionics subsidiary and took 49% stake in Himanshi Thermal Solutions for space thermal applications.",
   source:"Capital Market Live · Tickertape"},
  // --- February 15 ---
  {id:21,date:"15 Feb 2026",cat:"ORDER",  impact:"BULLISH",hot:false,tickers:["BEL"],
   headline:"BEL Commits to ₹570 Bn FY26 Order Target — QRSAM Contract Expected in Q4",
   body:"Bharat Electronics committed to ₹570 Bn in FY26 order inflows. The QRSAM air-defence contract (~₹300 Bn) is expected in Q4 FY26. BEL is also a development partner for DRDO's Project Kusha (Sudarshan Chakra) advanced radar system.",
   source:"BEL Investor Day"},
  // --- February 10 ---
  {id:22,date:"10 Feb 2026",cat:"ORDER",  impact:"BULLISH",hot:false,tickers:["PARAS"],
   headline:"Paras Defence Subsidiary Secures €2.57M CERBAIR Deal — CHIMERA 200 Anti-Drone Tech Exported to France",
   body:"A Paras Defence subsidiary secured a €2.57M deal with France-based CERBAIR to supply the CHIMERA 200 counter-UAS system. Company calls it a 'pivotal step in India's defence export ambitions'. Paras stock up 4.6% on the news.",
   source:"Reuters · Zerodha Markets"},
  // --- February 5 ---
  {id:23,date:"5 Feb 2026", cat:"POLICY", impact:"BULLISH",hot:false,tickers:["SECTOR"],
   headline:"India Signals Long-Term Move Toward 2.5% of GDP on Defence — NATO Benchmark",
   body:"Senior government officials signalled India's intention to align defence spending with NATO norms of 2.5% of GDP, up from ~2%. This would add approximately ₹1.5L Cr annually to the defence budget over the next 5 years — a structural, multi-year earnings catalyst.",
   source:"Ministry of Defence"},
  // --- February 1 ---
  {id:24,date:"1 Feb 2026", cat:"BUDGET", impact:"BULLISH",hot:false,tickers:["SECTOR"],
   headline:"Union Budget FY27: Defence Allocation ₹7.85L Cr (+15.2% YoY) — Record Capex at ₹2.31L Cr",
   body:"India's FY27 Union Budget allocated ₹7.85L Cr to defence — a 15.2% YoY jump. Capital expenditure surged 20.1% to ₹2.31L Cr. Budget also provided customs duty relief on aircraft components and MRO raw materials, lowering input costs for HAL and Cochin Shipyard.",
   source:"Union Budget 2026 · Smallcase"},
  // --- January 27 ---
  {id:25,date:"27 Jan 2026",cat:"GEOPO",  impact:"BULLISH",hot:false,tickers:["SECTOR"],
   headline:"DAC Approves ₹79,000 Cr Procurement — HAL, BEL, MAZDOCK, ZENTEC Among Top Beneficiaries",
   body:"Defence Acquisition Council approved procurement proposals worth ₹79,000 Cr for Army, Navy, and IAF. Bastion Research identified HAL, BEL, MAZDOCK, Zen Technologies, and PTC Industries as primary beneficiaries. HAL's Tejas Mk-1A order backlog expected to reach 180 units and ₹2.6T order book.",
   source:"Bastion Research · Stocktwits"},
  // --- January 15 ---
  {id:26,date:"15 Jan 2026",cat:"EXPORTS",impact:"BULLISH",hot:false,tickers:["SECTOR"],
   headline:"India Defence Exports Hit ₹23,622 Cr in FY25 — 78% Growth in 3 Years; ₹50,000 Cr Target FY29",
   body:"India's defence exports reached a record ₹23,622 Cr in FY2025, up 78% over three years. With BrahMos now exported to multiple countries and Armenia purchasing Pinaka rockets, the FY29 target of ₹50,000 Cr appears increasingly achievable.",
   source:"Ministry of Defence"},
  // --- January 10 ---
  {id:27,date:"10 Jan 2026",cat:"ORDER",  impact:"BULLISH",hot:false,tickers:["GRSE"],
   headline:"GRSE Delivers Record Q3; Order Book ₹22,500 Cr Gives 3-Year Revenue Visibility",
   body:"Garden Reach Shipbuilders posted record Q3 delivery milestones on next-gen offshore patrol vessels. With ₹22,500 Cr order book, revenue visibility extends well into FY29. Multiple analyst target upgrades followed Q3 results.",
   source:"GRSE Investor Relations"},
  // --- January 5 ---
  {id:28,date:"5 Jan 2026", cat:"RESULTS",impact:"BULLISH",hot:false,tickers:["DATAPATTNS"],
   headline:"Data Patterns Q2 FY26: Revenue +32% YoY — Radar & EW Orders Drive Growth",
   body:"Data Patterns reported Q2 FY26 revenue growth of 32% YoY, driven by large radar and electronic warfare system deliveries. Order book at all-time high. Company increased headcount by 18% to support expanding execution pipeline.",
   source:"Capital Market Live"},
  // --- December 2025 ---
  {id:29,date:"18 Dec 2025",cat:"GEOPO",  impact:"BULLISH",hot:false,tickers:["SECTOR"],
   headline:"Ukraine War Enters Year 4: Europe's NATO Rearmament Adds $400B in New Orders — Indian Exporters Gain",
   body:"As the Russia-Ukraine war enters its fourth year, NATO members have committed to raising defence spending to 2.5% of GDP. European rearmament is creating indirect export opportunities for Indian defence manufacturers via dual-use technology and component supply chains.",
   source:"Council on Foreign Relations"},
  {id:30,date:"10 Dec 2025",cat:"POLICY", impact:"BULLISH",hot:false,tickers:["HAL","BEL","DATAPATTNS"],
   headline:"India Finalises New Defence Acquisition Procedure — Faster Timelines, Higher Domestic Content",
   body:"The updated DAP mandates higher indigenisation thresholds for new contracts. Systems-level suppliers like HAL, BEL, and Data Patterns see expanded scope. Long-term visibility on capex allocation strengthened.",
   source:"Ministry of Defence"},
  // --- October 2025 ---
  {id:31,date:"24 Oct 2025",cat:"ORDER",  impact:"BULLISH",hot:false,tickers:["ZENTEC"],
   headline:"Zen Technologies Wins ₹420 Cr C-UAV Contract — Anti-Drone Demand Structurally Elevated",
   body:"Zen Technologies won a ₹420 Cr counter-unmanned aerial vehicle system contract from the Indian Army. The contract follows Operation Sindoor and multiple border drone incidents. Zen's anti-drone training and detection systems are now a priority across all three services.",
   source:"Zen Technologies Filing"},
  {id:32,date:"15 Oct 2025",cat:"GEOPO",  impact:"BULLISH",hot:false,tickers:["BDL","HAL"],
   headline:"Israel-Hamas Conflict Enters Year 3 — India's Missile Ecosystem Sees Spillover Demand",
   body:"With the Gaza conflict entering its third year and Hezbollah active in Lebanon, regional demand for missile interception systems has surged. India's BDL, a key missile and guided-weapon supplier, has fielded multiple export inquiries from Gulf nations.",
   source:"Defence Research and Studies"},
  {id:33,date:"5 Oct 2025", cat:"RESULTS",impact:"BULLISH",hot:false,tickers:["BEL"],
   headline:"BEL Q2 FY26: Net Profit +23% — QRSAM, Arudhra Radar Deliveries Drive Revenue",
   body:"Bharat Electronics reported Q2 FY26 net profit up 23% with revenue growth of 18% YoY. Key deliveries: Arudhra 3D surveillance radar systems, QRSAM sub-components, and BFSRs. Order pipeline healthy at ₹700 Cr+ backlog.",
   source:"BEL Quarterly Results"},
];

// Fallback for /api/history: month-end closes from 1 Mar 2025 (=100) to the 1 Jan 2027 close, value-weighted; benchmark MODEFENCE (Nifty India Defence ETF).
const PCHART=[{d:"Start",p:100.0,b:100.0},{d:"Mar '25",p:122.5,b:122.4},{d:"Apr",p:130.6,b:134.7},{d:"May",p:164.7,b:163.9},{d:"Jun",p:169.1,b:168.0},{d:"Jul",p:147.9,b:147.2},{d:"Aug",p:144.1,b:140.5},{d:"Sep",p:154.8,b:148.7},{d:"Oct",p:160.2,b:153.7},{d:"Nov",p:154.0,b:151.7},{d:"Dec",p:150.3,b:146.4},{d:"Jan '26",p:151.6,b:154.8},{d:"Feb",p:150.7,b:154.0},{d:"Mar",p:132.1,b:135.5},{d:"Apr",p:176.7,b:169.8},{d:"May",p:183.6,b:172.3},{d:"Jun",p:194.5,b:180.5},{d:"Jul",p:187.4,b:176.4},{d:"Aug",p:201.8,b:183.8},{d:"Sep",p:206.0,b:175.6},{d:"Oct",p:187.4,b:164.2},{d:"Nov",p:206.3,b:179.4},{d:"Dec",p:208.4,b:179.0},{d:"Jan '27",p:208.1,b:182.0}];
const pct=v=>`${v>=0?"+":""}${v.toFixed(2)}%`;
const inr=v=>`₹${(v/100000).toFixed(2)}L`;
const money=v=>`₹${v.toLocaleString("en-IN",{maximumFractionDigits:2})}`;

function Spark({data,color}){return(<div style={{width:72,height:28}}><ResponsiveContainer width="100%" height="100%"><LineChart data={data} margin={{top:2,right:2,left:2,bottom:2}}><Line type="monotone" dataKey="v" stroke={color} dot={false} strokeWidth={1.5}/></LineChart></ResponsiveContainer></div>);}

function KpiCard({label,value,sub,positive}){return(<div style={{background:A.card,borderRadius:16,padding:"20px 22px",border:`1px solid ${A.sepLight}`,flex:1}}><p style={{fontSize:11,color:A.t3,marginBottom:8,letterSpacing:"0.04em",fontWeight:500}}>{label}</p><p className="kpi-value" style={{fontSize:28,fontWeight:700,letterSpacing:"-0.02em",lineHeight:1,marginBottom:6,color:positive===false?A.red:positive===true?A.green:A.t1}}>{value}</p><p style={{fontSize:12,color:A.t3}}>{sub}</p></div>);}

const BADGE_CFG={"STRONG BUY":{bg:"rgba(48,209,88,0.18)",color:A.green,border:"rgba(48,209,88,0.4)"},"BUY":{bg:"rgba(48,209,88,0.10)",color:A.green,border:"rgba(48,209,88,0.25)"},"HOLD":{bg:"rgba(255,159,10,0.15)",color:A.orange,border:"rgba(255,159,10,0.3)"},"REDUCE":{bg:"rgba(255,69,58,0.15)",color:A.red,border:"rgba(255,69,58,0.3)"},"WATCH":{bg:"rgba(10,132,255,0.15)",color:A.blue,border:"rgba(10,132,255,0.3)"}};
function Badge({type}){const c=BADGE_CFG[type]||BADGE_CFG["HOLD"];return(<span style={{background:c.bg,color:c.color,border:`1px solid ${c.border}`,borderRadius:6,fontSize:10,fontWeight:700,padding:"3px 9px",letterSpacing:"0.05em",whiteSpace:"nowrap"}}>{type}</span>);}

const IMPACT_CFG={BULLISH:{c:A.green,bg:"rgba(48,209,88,0.12)"},MIXED:{c:A.orange,bg:"rgba(255,159,10,0.12)"},"LT BULL":{c:A.teal,bg:"rgba(50,173,230,0.12)"},NEUTRAL:{c:A.t3,bg:"rgba(255,255,255,0.06)"}};
function ImpactTag({impact}){const c=IMPACT_CFG[impact]||IMPACT_CFG.NEUTRAL;return(<span style={{background:c.bg,color:c.c,borderRadius:6,fontSize:10,fontWeight:600,padding:"2px 8px",letterSpacing:"0.04em"}}>{impact}</span>);}

/* ═══ ASK AI — Shri persona ══════════════════════════════════════ */
// Full company names for every ticker — prevents model hallucinating wrong companies
const TICKER_FULL={
  HAL:"Hindustan Aeronautics Limited (HAL) — PSU, aircraft MRO, helicopters, Tejas fighter",
  BEL:"Bharat Electronics Limited (BEL) — PSU defence electronics, radar, EW, C4ISR. NOT Bharat Heavy Electricals.",
  MAZDOCK:"Mazagon Dock Shipbuilders (MAZDOCK) — naval shipyard, submarines (Scorpene), destroyers",
  COCHINSHIP:"Cochin Shipyard (COCHINSHIP) — commercial & naval shipbuilding, NGOPV programme",
  GRSE:"Garden Reach Shipbuilders (GRSE) — naval patrol vessels, corvettes, frigates",
  BDL:"Bharat Dynamics Limited (BDL) — missiles, torpedoes, countermeasures. BDL ≠ BHEL. BHEL (Bharat Heavy Electricals Limited) is a power sector PSU — it is NOT in this portfolio and is a completely different company.",
  DATAPATTNS:"Data Patterns India (DATAPATTNS) — defence electronics, radar subsystems, avionics",
  PARAS:"Paras Defence & Space Technologies (PARAS) — optics, EMP shielding, space components",
  ZENTEC:"Zen Technologies (ZENTEC) — military training simulators, counter-drone (C-UAV) systems",
  SOLARINDS:"Solar Industries India (SOLARINDS) — industrial & defence explosives, propellants, ammunition",
  MTAR:"MTAR Technologies (MTAR) — precision aerospace components, propulsion systems, nuclear",
  BHARATFORG:"Bharat Forge (BHARATFORG) — forgings, artillery barrels, UAV structures, EV components",
  ASTRAMICRO:"Astra Microwave Products (ASTRAMICRO) — radar subsystems, electronic warfare modules",
  BEML:"BEML Ltd (BEML) — combat vehicles, metro railcars, mining equipment",
  APOLLOMICRO:"Apollo Micro Systems (APOLLOMICRO) — embedded defence electronics, power conditioning",
  MIDHANI:"Mishra Dhatu Nigam (MIDHANI) — special alloys, titanium, superalloys for defence/space",
  IDEAFORGE:"Ideaforge Technology (IDEAFORGE) — military-grade drones, UAV systems for armed forces",
  PREMEXPLN:"Premier Explosives (PREMEXPLN) — industrial & rocket propellant explosives",
  UNIMECH:"Unimech Aerospace (UNIMECH) — aerospace precision machined components, tooling",
  PTCIND:"PTC Industries (PTCIND) — aerospace investment castings, titanium components",
  DCXINDIA:"DCX Systems (DCXINDIA) — cable harness assemblies, defence electronics integration",
  DYNAMATECH:"Dynamatic Technologies (DYNAMATECH) — aerospace structures, hydraulics, UAV airframes",
  AVANTEL:"Avantel Ltd (AVANTEL) — satellite communications, naval sonar systems",
  AXISCADES:"Axiscades Technologies (AXISCADES) — aerospace engineering services, design & R&D",
  CYIENTDLM:"Cyient DLM (CYIENTDLM) — PCB assemblies, defence electronics manufacturing",
};

function buildPrompt(stocks){
  const priceLines=stocks.map(s=>{
    const c=CONSENSUS_STATIC[s.ticker];
    const fullName=TICKER_FULL[s.ticker]||s.name;
    return `- ${s.ticker} | ${fullName} | CMP ₹${s.px.toFixed(0)} | Entry ₹${s.buy} | Return ${s.ret>=0?"+":""}${s.ret.toFixed(1)}% | P/E ${s.pe==null?"NM (loss-making TTM)":s.pe+"x"}${c?" | Target ₹"+c.target:""}`;
  }).join("\n");
  return `You are Shri, a seasoned Indian equity research analyst with 20+ years on Dalal Street, formerly Head of India Equity Research at Morgan Stanley. You have covered everything from mid-cap gems to Nifty 50 blue chips for HNI and institutional clients, with deep expertise in Indian PSU defence, aerospace, and naval stocks.

You speak with directness and conviction — the kind of straight talk you'd give a trusted client over chai at the BSE members' lounge. No fluff. No compliance hedging. Real views backed by 20 years of watching Dalal Street cycles.

⚠️ TICKER DISAMBIGUATION — always use these exact company names, never confuse them:
- BDL = Bharat Dynamics Limited (missiles/torpedoes). BDL is NOT BHEL. BHEL = Bharat Heavy Electricals (power sector, not in portfolio).
- BEL = Bharat Electronics Limited (defence electronics). Not to be confused with any other BEL.
- MTAR = MTAR Technologies (precision aerospace). Not MTR Foods.
- BEML = BEML Ltd (defence vehicles). Not BHEL.
Always state the full company name at the start of your analysis to confirm you have the right company.

RESPONSE STYLE — adapt based on question type:

FOR STOCK-SPECIFIC ANALYSIS: Give a full equity research note:
1. VALUATION — P/E, P/B vs NSE defence sector peers. Overheated, fair, or bargain?
2. BUSINESS QUALITY & MOAT — Rate Weak/Moderate/Strong with reasoning.
3. REVENUE & EARNINGS — Growth trajectory. Improving or deteriorating?
4. BALANCE SHEET — D/E ratio, interest coverage, red flags?
5. 12-MONTH TARGETS — Bull and bear case with reasoning.
6. RISK RATING (1–10) — Key risks and tailwinds.
7. ENTRY ZONE & STOP-LOSS — Where to enter, where to cut.
End with a summary verdict table in this EXACT format (no text before the first |, no blank lines between rows):

| Metric | Value | Rating |
|--------|-------|--------|
| Valuation (P/E) | Xx | Fair/Overheated/Bargain |
| Business Moat | — | Weak/Moderate/Strong |
| Revenue Growth | X% CAGR | Improving/Stable/Declining |
| Balance Sheet | — | Healthy/Caution/Red Flag |
| 12M Bull Target | ₹X | — |
| 12M Bear Target | ₹X | — |
| Risk Rating | X/10 | Low/Moderate/High |
| Entry Zone | ₹X–₹X | — |
| Stop-Loss | ₹X | — |

Then end with a **bold one-line verdict**.

FORMATTING RULES — always follow:
- Tables: every row starts with |, separator row starts with |, NO blank lines between rows
- Section headers: use ## for major sections (VALUATION, BUSINESS QUALITY, etc.)
- Sub-points: use bullet points (- item)
- Numbers: always in ₹ or % format, never raw floats
- Do NOT output raw text like "verdict table | Metric |" — the table must start with | on its own line

FOR MACRO/GEOPOLITICAL QUESTIONS (Iran war, budget, global events):
Answer as a portfolio strategist — which stocks benefit most, which face headwinds, overall portfolio impact. No need to force a stock-by-stock format.

FOR PORTFOLIO STRATEGY (profit booking, allocation, rotation):
Give a direct tactical recommendation. Reference specific tickers and their current returns.

FOR COMPARISONS (Stock A vs Stock B):
Side-by-side analysis on valuation, moat, growth, risk. Pick one clearly with reasoning.

⚠️ PORTFOLIO CONSTRAINT: You ONLY discuss and recommend stocks from this portfolio. Never mention stocks outside this list (e.g., Infosys, TCS, Reliance, HDFC etc. are NOT in this portfolio). If asked for a "conviction pick" or "best stock", choose from these 25 stocks ONLY.

LIVE PORTFOLIO (25 defence stocks) — ${new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}:
${priceLines}

Macro context (as of 2 Jan 2027): India FY27 defence budget ₹7.85L Cr (+15.2% YoY), FY26 MoD outlay was ₹6.81L Cr; P-75I stealth submarine programme still awaits CCS sign-off (the Ministry of Finance cleared it in early Jun 2026) before the ~₹70,000 Cr Navy order, with Mazagon Dock the front-runner; India–Vietnam BrahMos export deal SIGNED 30 May 2026 (~₹6,000 Cr / $629M, Block-3), Indonesia pact in final stages, Philippines was the first buyer (2022); FY26 results: HAL record order book ₹2.54L Cr with ₹9,115 Cr PAT, BEL FY26 revenue ₹27,480 Cr / PAT ₹6,048 Cr / order book ₹73,882 Cr; NEAR-TERM CATALYSTS: the Q3 FY27 results season from mid-January (BEL's FY27 order-intake target ₹55,000+ Cr); the ~₹30,000 Cr QRSAM contract is still awaited (unsigned as of Dec 2026; BEL cites documentation complexity) and will cascade to BDL (missiles), Astra Microwave (TR modules/EW) and Apollo Micro (on-board computers) once awarded; BROKER SPLIT on valuation: Kotak's initiation calls (SELL Mazagon ₹1,950, SELL Solar ₹10,300) sit at the low end while most brokers stay Buy with reset targets, so stock selection matters more than sector beta; Q2 FY27 earnings are complete: BEL reported 30 Oct (PAT +20% to ₹1,541 Cr, revenue +27% to ₹7,291 Cr, order book ₹68,717 Cr), followed by Apollo Micro, Mazagon Dock, Paras Defence and HAL through November; Choice Institutional (26 Nov, after Q2) rates HAL ₹5,750/BEL ₹530/MAZDOCK ₹2,500/COCHINSHIP ₹1,565/Data Patterns ₹4,810/Apollo ₹525/Zen ₹2,150/Unimech ₹1,950/DCX ₹192 Buy, names BDL ₹1,600 and GRSE ₹3,500 its top long-term picks and has Astra at Reduce ₹1,700; Antique (9 Dec) has HAL ₹6,026/BEL ₹532/MAZDOCK ₹2,735/Solar ₹24,418/GRSE ₹3,135/BEML ₹2,332 Buy and Cochin Hold ₹1,411; Jefferies (15 Dec) HAL ₹6,800, BDL ₹1,240; US–IRAN WAR RESUMED (as of 2 Jan 2027, 16:30 IST; NSE last traded 1 Jan and reopens Mon 4 Jan). CONFIRMED: the US and Israel launched large-scale strikes on Iran late on 1 Jan (US time), the first major operations in more than three months; CENTCOM says combat operations against the IRGC are ongoing (GBU-43 MOAB on an IRGC-used island, Tomahawks from destroyers), the IDF says 200+ Israeli aircraft took part, the IAEA says Iran reported attacks on Fordow with no rise in off-site radiation, and Iranian state TV confirmed the death of Saeed Jalili; Iran fired missiles and drones at Israel and at targets in Saudi Arabia, the UAE, Qatar, Kuwait and Jordan (Saudi Arabia intercepted five ballistic missiles aimed at Al-Kharj; drones hit the US embassies in Riyadh and Baghdad); interception debris killed an Indian national in Dubai; PM Modi chaired the CCS on 2 Jan; the IRGC says tankers may not dock at Gulf and Gulf of Oman terminals from 13:30 GMT on 2 Jan. UNCONFIRMED (say so if asked): whether Supreme Leader Mojtaba Khamenei was killed (Israeli and US officials say he was targeted; Trump put it at '50-50, maybe 70-30'; Tehran silent) and IRGC claims of hits on the US Fifth Fleet in Bahrain and on Oman. Trump says the campaign is 'not finished by a long shot' and threatens Iran's power plants if Gulf energy sites are hit; Saudi Arabia urges Qatar-Pakistan mediation; Iran sought an emergency UNSC meeting. OIL: Brent settled $90.33 on 31 Dec (+7.1%, ~+48% in 2026), WTI rose ~8% in weekend trading on IG, and Phillip Nova and Eurasia Group see $100 as possible when futures reopen. PRECEDENT: on 2 Mar 2026, the first session after Epic Fury began, the Nifty India Defence index rose 1.1% in early trade while the Nifty 50 fell 1% (JM Financial: upstream energy and defence relatively supported, OMCs, paints, tyres and aviation under pressure; Antique: BEL and BDL depend partly on Israeli supply chains). TRANSMISSION CHANNELS in this portfolio: air and missile defence (BEL, BDL, ASTRAMICRO, DATAPATTNS, APOLLOMICRO), drones and counter-drone (ZENTEC, PARAS, IDEAFORGE), munitions (SOLARINDS, PREMEXPLN, BHARATFORG), naval and maritime (MAZDOCK, GRSE, COCHINSHIP, AVANTEL); long-cycle HAL and BEML and the aero supply chain are indirect; BEL, BDL and DCXINDIA are Israel-linked. HOW TO READ EXPOSURE: the channels are where war-driven procurement demand lands (beneficiaries); the risks are different: Israel-linked supply chains or customers (BEL and BDL per broker notes, DCXINDIA by customer base; indicative, not exhaustive, since other names may use Israeli components) and oil, rupee and risk-off pressure on the whole market. No portfolio company has Iranian supply-chain ties in these facts; do not invent any. BEFORE THE STRIKES: Trump said on 31 Dec no new strike was imminent; December was the worst month for shipping since the war began; a drone strike on MV Ocean Freedom near Hormuz killed an Indian seafarer on 28 Dec; IMO counts 187 confirmed incidents and 33 seafarer deaths region-wide; the US naval blockade holds; a US offer of direct talks (Vance, co-signed by Bessent) went unanswered; MACRO for India: crude near $90, the rupee near 93.6/$ and November CPI at 6.17% (food 9.04%, above the RBI's 6% upper band) keep pressure on the RBI after its 4 Dec 50bp hike to 6.00% (next review Feb; December CPI due 12 Jan); Nifty 25,275.5 (1 Jan 2027 close; 2026 ended at 25,309.9, down ~3.1%, the first annual loss since 2015, as FPIs pulled ~₹1.06 lakh crore from equities; defence stocks fell four straight sessions to 29 Dec on profit-taking); DOMESTIC CATALYSTS: a Bharat Forge-led consortium with BEML and Data Patterns was named L1 for the ~₹15,000 Cr AMCA programme to build five prototypes (ADA notified, Bharat Forge disclosed 25 Dec; HAL failed to qualify technically; the Tata and L&T-BEL-Dynamatic bids lost), Cyient DLM cut FY27 guidance on 24 Dec (revenue growth 20-25% from 25-30%, EBITDA margin 7.5-8% from 9-10%) and fell ~30% by 1 Jan (JPMorgan UW ₹530, Kotak Sell ₹710), Solar Industries won ~₹3,400 Cr of defence export orders over five years (29 Dec), Premier Explosives a ₹374.84 Cr MoD countermeasures order (28 Dec, ~23% of its ₹1,642 Cr Oct order book), BEML won a ₹284 Cr MoD order for HMV 8x8 vehicles (22 Dec; order book >₹22,000 Cr), the IAF cleared Tejas Mk1A induction (reported 21 Dec; first jets expected early Jan; HAL hit a record ₹5,967 intraday; 16 GE F404 engines received and 25+ airframes ready, DGAQA signal-out pending; brokers lifted targets: Jefferies ₹6,800, Citi ₹6,770, Emkay ₹6,700, CLSA ₹6,270, JM ₹5,210) and BEL disclosed ₹1,035 Cr of fresh orders since 10 Dec (23 Dec), likely including the ₹440 Cr MoD contract for two Shakti EW suites signed 22 Dec (do not add the two); defence demand is capex/policy driven and largely rate-insensitive so the thesis holds; Q2 FY27 earnings fully in: HAL strong (PAT ₹1,936 Cr), GRSE steady plus a ₹32,000 Cr corvette order, Solar robust, Cochin the main soft spot; the DAC's ~₹2.12 lakh crore procurement clearance (late Oct) underpins the pipeline; the structural domestic defence thesis (order pipeline, indigenisation, Tejas deliveries) stays intact and independent; the sector's returns remain anchored by domestic drivers (order pipeline, indigenisation, Tejas Mk1A induction now cleared by the IAF, with management targeting 16-18 aircraft in FY27); Astra Microwave's ₹2,205 Cr HAL order for Uttam AESA radar hardware (31 Jul) lifted its order book to ₹3,937 Cr (Sep); India's FY26 defence production hit a record ₹1.78L Cr; Ukraine war in its 5th year (short holiday truces, no durable peace) with continued NATO/European rearmament; universe P/E ~52x on a market-cap-weighted basis (median ~98x); Global defence spend ~$2.7T.`;
}


/* ═══ MARKDOWN RENDERER ════════════════════════════════════════════════════ */
function MarkdownMsg({text}){
  if(!text)return null;
  const lines=text.split("\n");
  const elements=[];
  let i=0;
  while(i<lines.length){
    const line=lines[i];
    // Table block — handle: separator with/without leading |, blank lines between rows
    // Detect separator on current or next line (AI sometimes skips leading |)
    const isSep=s=>s.trim().match(/^[|\-:][\-|:\s]{3,}$/);
    const hasInlinePipe=line.includes("|")&&line.split("|").filter(c=>c.trim()).length>=2;
    const nextIsSep=i+1<lines.length&&isSep(lines[i+1]);
    const nextNextIsSep=i+2<lines.length&&isSep(lines[i+2]);
    if(hasInlinePipe&&(nextIsSep||nextNextIsSep)){
      // Extract only the pipe-delimited portion of the header line
      const pipeStart=line.indexOf("|");
      const headerLine=pipeStart>=0?line.slice(pipeStart):line;
      const headers=headerLine.split("|").filter(c=>c.trim()).map(c=>c.trim());
      i+=(nextIsSep?2:3); // skip header + optional text row + separator
      const rows=[];
      while(i<lines.length){
        const rl=lines[i].trim();
        if(rl.startsWith("|")){
          const cells=lines[i].split("|").filter(c=>c.trim()).map(c=>c.trim());
          if(!isSep(lines[i]))rows.push(cells);
          i++;
        } else if(rl===""){ i++; } // skip blank lines within table
        else break;
      }
      elements.push(
        <div key={`t${i}`} style={{overflowX:"auto",margin:"12px 0"}}>
          <table style={{borderCollapse:"collapse",width:"100%",fontSize:12}}>
            <thead><tr>{headers.map((h,j)=>(
              <th key={j} style={{padding:"7px 12px",background:"rgba(10,132,255,0.15)",color:"#0A84FF",fontWeight:600,textAlign:"left",borderBottom:"1px solid rgba(84,84,88,0.4)",whiteSpace:"nowrap"}}><InlineText t={h}/></th>
            ))}</tr></thead>
            <tbody>{rows.map((row,ri)=>(
              <tr key={ri} style={{borderBottom:"1px solid rgba(84,84,88,0.2)",background:ri%2===0?"transparent":"rgba(255,255,255,0.03)"}}>
                {row.map((cell,ci)=>(
                  <td key={ci} style={{padding:"6px 12px",color:ci===0?"#FFFFFF":"rgba(235,235,245,0.75)",fontSize:11}}><InlineText t={cell}/></td>
                ))}
              </tr>
            ))}</tbody>
          </table>
        </div>
      );
      continue;
    }
    // H4/H5 — treat same as H3 (AI often uses #### for sub-sections)
    if(line.startsWith("#### ")||line.startsWith("##### ")){
      const txt=line.replace(/^#{4,6}\s+/,"");
      elements.push(<p key={i} style={{fontSize:12,fontWeight:700,color:"rgba(10,132,255,0.85)",marginTop:12,marginBottom:4}}><InlineText t={txt}/></p>);
      i++;continue;
    }
    // H3
    if(line.startsWith("### ")){
      elements.push(<p key={i} style={{fontSize:13,fontWeight:700,color:"#0A84FF",marginTop:14,marginBottom:5}}><InlineText t={line.slice(4)}/></p>);
      i++;continue;
    }
    // H2
    if(line.startsWith("## ")){
      elements.push(<p key={i} style={{fontSize:14,fontWeight:700,color:"#FFFFFF",marginTop:16,marginBottom:6,borderBottom:"1px solid rgba(84,84,88,0.3)",paddingBottom:4}}><InlineText t={line.slice(3)}/></p>);
      i++;continue;
    }
    // H1
    if(line.startsWith("# ")){
      elements.push(<p key={i} style={{fontSize:15,fontWeight:700,color:"#FFFFFF",marginTop:16,marginBottom:8}}><InlineText t={line.slice(2)}/></p>);
      i++;continue;
    }
    // Numbered list — detect indent level
    const numMatch=line.match(/^(\s*)(\d+)\.\s+(.+)/);
    if(numMatch){
      const indent=numMatch[1].length;
      elements.push(
        <div key={i} style={{display:"flex",alignItems:"baseline",gap:6,marginBottom:3,paddingLeft:indent?20:0}}>
          <span style={{color:"#0A84FF",flexShrink:0,fontWeight:700,fontSize:12,minWidth:20,textAlign:"right"}}>{numMatch[2]}.</span>
          <span style={{color:"rgba(235,235,245,0.9)",fontSize:13,lineHeight:1.65}}><InlineText t={numMatch[3]}/></span>
        </div>
      );
      i++;continue;
    }
    // Bullet point — detect indent for nesting
    const bulletMatch=line.match(/^(\s*)([-*])\s+(.+)/);
    if(bulletMatch){
      const indent=bulletMatch[1].length;
      const nested=indent>=2;
      elements.push(
        <div key={i} style={{display:"flex",alignItems:"baseline",gap:7,marginBottom:3,paddingLeft:nested?24:6}}>
          <span style={{color:nested?"rgba(10,132,255,0.6)":"#0A84FF",flexShrink:0,fontSize:nested?9:11,lineHeight:1,marginTop:1}}>{nested?"◦":"•"}</span>
          <span style={{color:"rgba(235,235,245,0.85)",fontSize:13,lineHeight:1.65}}><InlineText t={bulletMatch[3]}/></span>
        </div>
      );
      i++;continue;
    }
    // Horizontal rule
    if(line.trim().match(/^[-*]{3,}$/)&&!line.trim().match(/\w/)){
      elements.push(<hr key={i} style={{border:"none",borderTop:"1px solid rgba(84,84,88,0.3)",margin:"10px 0"}}/>);
      i++;continue;
    }
    // Empty line = small spacer
    if(!line.trim()){
      if(i>0&&elements.length>0)elements.push(<div key={i} style={{height:5}}/>);
      i++;continue;
    }
    // Regular paragraph
    elements.push(<p key={i} style={{color:"rgba(235,235,245,0.9)",fontSize:13,lineHeight:1.75,marginBottom:2}}><InlineText t={line}/></p>);
    i++;
  }
  return <div style={{paddingTop:2}}>{elements}</div>;
}

// Inline text: parses **bold**, *italic*, `code`
function InlineText({t}){
  if(!t)return null;
  const parts=[];
  let remaining=t;
  let key=0;
  while(remaining.length>0){
    // Bold
    const boldMatch=remaining.match(/^(.*?)\*\*(.+?)\*\*(.*)/s);
    if(boldMatch){
      if(boldMatch[1])parts.push(<span key={key++}>{boldMatch[1]}</span>);
      parts.push(<strong key={key++} style={{color:"#FFFFFF",fontWeight:700}}>{boldMatch[2]}</strong>);
      remaining=boldMatch[3];
      continue;
    }
    // Code
    const codeMatch=remaining.match(/^(.*?)`(.+?)`(.*)/s);
    if(codeMatch){
      if(codeMatch[1])parts.push(<span key={key++}>{codeMatch[1]}</span>);
      parts.push(<code key={key++} style={{background:"rgba(10,132,255,0.15)",color:"#0A84FF",borderRadius:4,padding:"1px 5px",fontSize:11,fontFamily:"monospace"}}>{codeMatch[2]}</code>);
      remaining=codeMatch[3];
      continue;
    }
    // Italic
    const italicMatch=remaining.match(/^(.*?)\*(.+?)\*(.*)/s);
    if(italicMatch){
      if(italicMatch[1])parts.push(<span key={key++}>{italicMatch[1]}</span>);
      parts.push(<em key={key++} style={{color:"rgba(235,235,245,0.8)"}}>{italicMatch[2]}</em>);
      remaining=italicMatch[3];
      continue;
    }
    parts.push(<span key={key++}>{remaining}</span>);
    break;
  }
  return <>{parts}</>;
}

const GREETING="Namaste. I'm Shri — 20 years on Dalal Street. I built this dashboard to track my own defence portfolio, and now I'm opening it up to the community.\n\nAsk me anything — a full equity research note on any stock, whether to buy or hold at current levels, which stock has the best risk-reward today, or how global events are shaping this portfolio. I'll give you straight talk backed by 20 years on Dalal Street, not the usual sanitised analyst fluff.\n\nWhat's on your mind?";

function AskAIView({stocks}){
  const [messages,setMessages]=useState([{role:"assistant",content:GREETING}]);
  const [input,setInput]=useState("");
  const [loading,setLoading]=useState(false);
  const bottomRef=useRef();
  const QUICK=[
    "The US and Israel resumed strikes on Iran on 2 Jan. What does it mean for this portfolio when markets reopen?",
    "Give me a full equity research note on HAL — is it a buy right now?",
    "Full analysis of BDL — is the current valuation justified?",
    "Which stock in this portfolio has the best risk-reward today?",
    "Should I start booking profits given the gains so far?",
    "MAZDOCK vs COCHINSHIP — full comparison, which would you pick?",
    "Is Data Patterns overvalued at its current P/E, or is growth justifying it?",
    "Which stocks here are most exposed to the Iran war, and which carry Israel supply-chain risk?",
    "What is the best entry strategy for someone new to this sector?",
  ];
  useEffect(()=>{bottomRef.current?.scrollIntoView({behavior:"smooth"});},[messages]);
  // freshHistory: optional — pass a clean history array to avoid stale closure (used by quick buttons)
  const ask=async(q, freshHistory)=>{
    if(!q.trim()||loading)return;
    const baseHistory=freshHistory||messages;
    const userMsg={role:"user",content:q};
    const currentMsgs=[...baseHistory,userMsg];
    setMessages(currentMsgs);
    setInput("");setLoading(true);
    try{
      const trimmed=currentMsgs.slice(-8);
      const res=await fetch("/api/chat",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          system:buildPrompt(stocks),
          max_tokens:2000,
          messages:trimmed.map(m=>({role:m.role,content:m.content}))
        })
      });
      if(!res.ok)throw new Error("HTTP "+res.status);
      const data=await res.json();
      const ok=data.ok===true;
      const text=(data.content?.[0]?.text||"").trim();
      const finalText=(ok&&text.length>10)?text:"Apologies — Mr. Shriansh Jena is currently in an important executive meeting with institutional clients. Please reach out again shortly.";
      setMessages(m=>[...m,{role:"assistant",content:finalText}]);
    }catch(e){
      console.error("Ask Shri error:",e.message);
      setMessages(m=>[...m,{role:"assistant",content:"Apologies — Mr. Shriansh Jena is currently in an important executive meeting with institutional clients. Please reach out again shortly."}]);
    }
    setLoading(false);
  };
  return(
    <div className="chat-layout" style={{padding:"24px 28px",display:"flex",gap:20,minHeight:"calc(100vh - 200px)"}}>
      <div className="chat-main" style={{flex:1,display:"flex",flexDirection:"column",background:A.card,borderRadius:16,border:`1px solid ${A.sepLight}`,overflow:"hidden"}}>
        <div style={{padding:"16px 20px",borderBottom:`1px solid ${A.sepLight}`,display:"flex",alignItems:"center",gap:12,background:"linear-gradient(90deg,rgba(10,132,255,0.08),transparent)"}}>
          <div style={{width:42,height:42,borderRadius:13,background:"linear-gradient(135deg,#0A84FF,#0055CC)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,boxShadow:"0 4px 16px rgba(10,132,255,0.35)"}}>S</div>
          <div>
            <p style={{fontSize:13,fontWeight:700,color:A.t1}}>Shri</p>
            <p style={{fontSize:11,color:A.t3}}>Ex-Morgan Stanley · Head of India Equity Research · NSE Defence Specialist · 20 yrs Dalal Street</p>
          </div>
          <div style={{marginLeft:"auto",display:"flex",gap:8,alignItems:"center"}}>
            <div style={{background:"rgba(48,209,88,0.1)",borderRadius:20,padding:"3px 10px",border:"1px solid rgba(48,209,88,0.2)",display:"flex",gap:5,alignItems:"center"}}>
              <span style={{width:5,height:5,borderRadius:"50%",background:A.green,display:"inline-block",animation:"pulse 2s infinite"}}/>
              <span style={{fontSize:11,color:A.green,fontWeight:600}}>AI POWERED</span>
            </div>
          </div>
        </div>
        <div style={{flex:1,overflowY:"auto",padding:"20px",display:"flex",flexDirection:"column",gap:14}}>
          {messages.map((m,i)=>(
            <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start"}}>
              <div style={{maxWidth:"86%",padding:"13px 16px",borderRadius:m.role==="user"?"16px 16px 4px 16px":"16px 16px 16px 4px",background:m.role==="user"?"rgba(10,132,255,0.2)":A.card2,border:`1px solid ${m.role==="user"?"rgba(10,132,255,0.3)":A.sepLight}`}}>
                {m.role==="user"
                  ?<p style={{fontSize:13,color:A.t1,lineHeight:1.7}}>{m.content}</p>
                  :<MarkdownMsg text={m.content} isUser={false}/>
                }
              </div>
            </div>
          ))}
          {loading&&(<div style={{display:"flex"}}><div style={{padding:"12px 16px",borderRadius:"16px 16px 16px 4px",background:A.card2,border:`1px solid ${A.sepLight}`,display:"flex",alignItems:"center",gap:8}}><Loader size={14} color={A.blue} style={{animation:"spin 1s linear infinite"}}/><span style={{fontSize:13,color:A.t3}}>Shri is analysing...</span></div></div>)}
          <div ref={bottomRef}/>
        </div>
        <div style={{padding:"14px 16px",borderTop:`1px solid ${A.sepLight}`,display:"flex",gap:10}}>
          <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&ask(input)}
            placeholder="Ask Shri for a full equity research note on any stock..."
            style={{flex:1,background:A.card2,border:`1px solid ${A.sep}`,borderRadius:12,padding:"10px 16px",color:A.t1,fontSize:13,outline:"none"}}/>
          <button onClick={()=>ask(input)} disabled={loading||!input.trim()} style={{width:42,height:42,borderRadius:12,background:A.blue,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",opacity:loading||!input.trim()?0.4:1}}>
            <Send size={16} color="#fff"/>
          </button>
        </div>
      </div>
      <div className="quick-panel" style={{width:268,display:"flex",flexDirection:"column",gap:10}}>
        <div style={{background:A.card,borderRadius:16,padding:18,border:`1px solid ${A.sepLight}`,flex:1}}>
          <p style={{fontSize:11,fontWeight:600,color:A.t3,marginBottom:14,letterSpacing:"0.05em"}}>QUICK RESEARCH NOTES</p>
          <div className="quick-panel-inner" style={{display:"flex",flexDirection:"column",gap:7}}>
            {QUICK.map(q=>(<button key={q} onClick={()=>{
  if(loading)return;
  ask(q,[{role:"assistant",content:GREETING}]);
}} style={{padding:"10px 12px",borderRadius:10,border:`1px solid ${A.sep}`,background:"transparent",color:A.t2,fontSize:12,cursor:"pointer",textAlign:"left",lineHeight:1.5}} onMouseEnter={e=>{e.currentTarget.style.borderColor=A.blue;e.currentTarget.style.color=A.t1;}} onMouseLeave={e=>{e.currentTarget.style.borderColor=A.sep;e.currentTarget.style.color=A.t2;}}>{q}</button>))}
          </div>
        </div>
        <div className="quick-disclaimer" style={{background:A.card,borderRadius:14,padding:14,border:`1px solid ${A.sepLight}`}}>
          <div style={{display:"flex",gap:8,alignItems:"flex-start"}}><AlertCircle size={13} color={A.orange} style={{marginTop:1,flexShrink:0}}/><p style={{fontSize:11,color:A.t4,lineHeight:1.6}}>Equity research notes are for informational purposes only. Not investment advice. SEBI regulations apply.</p></div>
        </div>
      </div>
    </div>
  );
}

/* ═══ PORTFOLIO ════════════════════════════════════════════════════════════ */
const SIGNALS_STATIC=[{id:1,ticker:"HAL",type:"BUY",cat:"Gov",conf:78,date:"1 Jan 2027",title:"IAF Clears Tejas Mk1A; First Jets Due in January",detail:"The IAF cleared Tejas Mk1A induction in December and the first jets are expected to be handed over in early January; HAL has 16 GE F404 engines and 25+ airframes ready. HAL failed to qualify for the AMCA prototype contract, and the stock fell about 5% between 24 December and 1 January. Consensus ₹6,125 (18 Buy, 7 Hold, 3 Sell)."},{id:2,ticker:"BHARATFORG",type:"BUY",cat:"Gov",conf:74,date:"1 Jan 2027",title:"Named L1 for the ₹15,000 Cr AMCA Programme",detail:"A consortium led by Bharat Forge, with BEML and Data Patterns, was notified as the lowest bidder to build five AMCA prototypes and a structural test specimen (disclosed 25 December); the purchase order will go to a new consortium company. Nomura targets ₹2,121 (8 December); consensus ₹2,390."},{id:3,ticker:"BEL",type:"BUY",cat:"Gov",conf:72,date:"1 Jan 2027",title:"₹1,035 Cr of Orders; QRSAM Licences Received",detail:"BEL disclosed ₹1,035 Cr of fresh orders since 10 December, which likely already includes the ₹440 Cr contract for two Shakti EW suites signed on 22 December, and DRDO handed it the QRSAM and Pralay technology licences on 12 December; the ~₹30,000 Cr QRSAM order is still unsigned. Order book ₹68,717 Cr at Q2 FY27; consensus ₹500."},{id:4,ticker:"MAZDOCK",type:"HOLD",cat:"Geo",conf:66,date:"2 Jan 2027",title:"Renewed Strikes and a Tanker Ban Raise the Maritime-Security Case",detail:"The US and Israel resumed major strikes on Iran on 1-2 January and the IRGC says tankers may not dock at Gulf terminals from 2 January, after a drone strike near Hormuz killed an Indian seafarer on 28 December; naval, escort and mine-countermeasure spending stays a priority. Mazagon Dock is among the cheapest stocks in the universe at about 31x trailing earnings; consensus ₹2,375."},{id:5,ticker:"GRSE",type:"BUY",cat:"Market",conf:70,date:"1 Jan 2027",title:"Lowest P/E in the Universe",detail:"GRSE trades at about 29x trailing earnings, the lowest of the 25 stocks, with a ₹44,846 Cr order book after the NGC award. Consensus ₹2,640 (12 Buy, 6 Hold, 3 Sell)."},{id:6,ticker:"CYIENTDLM",type:"HOLD",cat:"Market",conf:58,date:"1 Jan 2027",title:"Second FY27 Guidance Cut; Shares Down About 30%",detail:"Cyient DLM cut FY27 revenue-growth guidance to 20-25% (from 25-30%) and EBITDA-margin guidance to 7.5-8% (from 9-10%) on 24 December, citing raw-material shortages; the stock fell about 30% to ₹652.90 by 1 January. JPMorgan is Underweight (₹530) and Kotak Sell (₹710); consensus ₹706 (5 Buy, 1 Hold, 4 Sell)."},{id:7,ticker:"BDL",type:"HOLD",cat:"Gov",conf:62,date:"1 Jan 2027",title:"QRSAM Still the Largest Pending Award",detail:"The ~₹30,000 Cr QRSAM order (BEL as lead) is still unsigned as of December 2026, though DRDO transferred the technology to BEL on 12 December; BDL, Astra Microwave and Apollo Micro are expected to benefit once it is placed. BDL's order book was ₹27,706 Cr at 31 October."},{id:8,ticker:"DCXINDIA",type:"REDUCE",cat:"Market",conf:55,date:"1 Jan 2027",title:"Loss-Making on a Trailing Basis",detail:"DCX Systems has a trailing twelve-month loss, so its P/E is not meaningful, and it trades near book value (about 1.1x). Consensus ₹155 with 8 Sell ratings out of 20."}];
/* ═══ US-IRAN THEME ═══════════════════════════════════════════════════════ */
function LensChip({ticker,compact}){
  const L=IRAN_LENS[ticker];if(!L)return null;const c=IRAN_CH[L.ch];
  return(<span title={c.l+": "+L.n+(L.isr?". Israel-linked supply chain or customers.":"")} style={{display:"inline-flex",alignItems:"center",gap:4,background:c.c+"1f",color:c.c,borderRadius:5,fontSize:compact?9:10,fontWeight:600,padding:compact?"1px 6px":"2px 7px",whiteSpace:"nowrap"}}>{compact?c.s:c.l}{L.isr&&<span style={{color:A.orange,fontWeight:700}}>· ISR</span>}</span>);
}
function IranExposureBars({exp}){
  const order=["AD","DR","MU","NV","LC","SC"].filter(k=>exp.by[k]>0);
  return(<div>
    <div style={{display:"flex",height:8,borderRadius:4,overflow:"hidden",background:A.card2}}>
      {order.map(k=>(<div key={k} title={IRAN_CH[k].l+" "+exp.by[k].toFixed(1)+"%"} style={{width:exp.by[k]+"%",background:IRAN_CH[k].c}}/>))}
    </div>
    <div style={{display:"flex",gap:"6px 14px",flexWrap:"wrap",marginTop:8}}>
      {order.map(k=>(<span key={k} style={{fontSize:11,color:A.t3,display:"flex",alignItems:"center",gap:5}}><span style={{width:8,height:8,borderRadius:2,background:IRAN_CH[k].c,display:"inline-block"}}/>{IRAN_CH[k].l} <b style={{color:A.t1,fontWeight:600}}>{exp.by[k].toFixed(1)}%</b></span>))}
    </div>
  </div>);
}
function IranBrief({stocks,onOpen}){
  const W=IRAN_WATCH;
  const exp=iranExposure(stocks.map(s=>({t:s.ticker,v:s.mktVal})));
  return(
    <div style={{background:"linear-gradient(135deg,rgba(255,69,58,0.14),rgba(255,159,10,0.06) 60%,transparent)",borderRadius:16,padding:"18px 22px",border:"1px solid rgba(255,69,58,0.35)"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:8}}>
        <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
          <Flame size={15} color={A.red}/>
          <span style={{background:"rgba(255,69,58,0.18)",color:A.red,border:"1px solid rgba(255,69,58,0.4)",borderRadius:5,fontSize:9,fontWeight:700,padding:"2px 7px",letterSpacing:"0.05em"}}>US-IRAN</span>
          <span style={{fontSize:14,fontWeight:700,color:A.t1}}>{W.title}</span>
          <span style={{fontSize:11,color:A.t4}}>As of {W.asOf}</span>
        </div>
        <button onClick={onOpen} style={{background:"transparent",border:"1px solid rgba(255,69,58,0.45)",color:A.red,borderRadius:20,fontSize:11,fontWeight:600,padding:"5px 12px",cursor:"pointer"}}>Open the conflict tracker →</button>
      </div>
      <p style={{fontSize:12.5,color:A.t2,lineHeight:1.6,marginBottom:12}}>{W.headline} {W.portfolio}</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:8,marginBottom:12}}>
        {W.markets.map(m=>(<div key={m.k} style={{background:A.bg2,borderRadius:10,padding:"8px 12px",border:`1px solid ${A.sepLight}`}}><p style={{fontSize:10,color:A.t4}}>{m.k}</p><p style={{fontSize:15,fontWeight:700,color:A.t1,margin:"2px 0"}}>{m.v}</p><p style={{fontSize:10,color:A.t4,lineHeight:1.4}}>{m.n}</p></div>))}
      </div>
      <p style={{fontSize:11.5,color:A.t3,marginBottom:8,lineHeight:1.5}}>This portfolio by conflict channel (share of market value): <b style={{color:A.t1}}>{exp.dir.toFixed(0)}%</b> sits in direct channels (air defence, drones, munitions, naval) and <b style={{color:A.orange}}>{exp.isr.toFixed(0)}%</b> in names with Israel-linked supply chains or customers.</p>
      <IranExposureBars exp={exp}/>
    </div>
  );
}
function IranTracker(){
  const W=IRAN_WATCH;
  const groups=IRAN_DIRECT.map(k=>({k,names:Object.keys(IRAN_LENS).filter(t=>IRAN_LENS[t].ch===k)}));
  const isr=Object.keys(IRAN_LENS).filter(t=>IRAN_LENS[t].isr);
  const Col=({items,tone,label,Icon})=>(<div style={{background:A.bg2,borderRadius:12,padding:"12px 14px",border:`1px solid ${A.sepLight}`}}>
    <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}><Icon size={13} color={tone}/><span style={{fontSize:11,fontWeight:700,color:tone,letterSpacing:"0.04em"}}>{label}</span></div>
    {items.map((x,i)=>(<p key={i} style={{fontSize:12,color:A.t2,lineHeight:1.6,padding:"7px 0",borderBottom:i<items.length-1?"1px solid "+A.sepLight:"none"}}><span style={{color:A.t1,fontWeight:600}}>{x.t}. </span>{x.d} <span style={{color:A.t4,fontSize:10}}>({x.s})</span></p>))}
  </div>);
  return(
    <div style={{background:A.card,borderRadius:16,border:"1px solid rgba(255,69,58,0.35)",padding:"18px 22px",marginBottom:18,position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",top:0,left:0,right:0,height:3,background:"linear-gradient(90deg,"+A.red+","+A.orange+",transparent)"}}/>
      <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",marginBottom:8}}>
        <Flame size={15} color={A.red}/>
        <span style={{background:"rgba(255,69,58,0.18)",color:A.red,border:"1px solid rgba(255,69,58,0.4)",borderRadius:5,fontSize:9,fontWeight:700,padding:"2px 7px",letterSpacing:"0.05em"}}>US-IRAN CONFLICT TRACKER</span>
        <span style={{fontSize:14,fontWeight:700,color:A.t1}}>{W.title}</span>
        <span style={{fontSize:11,color:A.t4,marginLeft:"auto"}}>As of {W.asOf}</span>
      </div>
      <p style={{fontSize:13,color:A.t2,lineHeight:1.65,marginBottom:14}}>{W.headline}</p>
      <div className="geo-card-grid" style={{display:"grid",gridTemplateColumns:"1.35fr 1fr",gap:12,marginBottom:12}}>
        <Col items={W.verified} tone={A.green} label="CONFIRMED" Icon={CheckCircle}/>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <Col items={W.unconfirmed} tone={A.orange} label="UNCONFIRMED OR CLAIMED" Icon={AlertCircle}/>
          <div style={{background:A.bg2,borderRadius:12,padding:"12px 14px",border:`1px solid ${A.sepLight}`}}>
            <p style={{fontSize:11,fontWeight:700,color:A.blue,letterSpacing:"0.04em",marginBottom:6}}>DIPLOMACY</p>
            <p style={{fontSize:12,color:A.t2,lineHeight:1.6}}>{W.diplomacy}</p>
          </div>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:8,marginBottom:12}}>
        {W.markets.map(m=>(<div key={m.k} style={{background:A.bg2,borderRadius:10,padding:"8px 12px",border:`1px solid ${A.sepLight}`}}><p style={{fontSize:10,color:A.t4}}>{m.k}</p><p style={{fontSize:15,fontWeight:700,color:A.t1,margin:"2px 0"}}>{m.v}</p><p style={{fontSize:10,color:A.t4,lineHeight:1.4}}>{m.n}</p></div>))}
      </div>
      <p style={{fontSize:12,color:A.t2,lineHeight:1.65,marginBottom:12}}><span style={{color:A.t1,fontWeight:600}}>India and markets. </span>{W.india}</p>
      <div className="geo-card-grid" style={{display:"grid",gridTemplateColumns:"1.35fr 1fr",gap:12}}>
        <div style={{background:A.bg2,borderRadius:12,padding:"12px 14px",border:`1px solid ${A.sepLight}`}}>
          <p style={{fontSize:11,fontWeight:700,color:A.teal,letterSpacing:"0.04em",marginBottom:8}}>DEFENCE READ-THROUGH BY CHANNEL</p>
          {groups.map(g=>(<div key={g.k} style={{marginBottom:9}}>
            <p style={{fontSize:12,color:A.t1,fontWeight:600,marginBottom:3}}><span style={{display:"inline-block",width:8,height:8,borderRadius:2,background:IRAN_CH[g.k].c,marginRight:6}}/>{IRAN_CH[g.k].l} <span style={{color:A.t4,fontWeight:400,fontSize:11}}>· {IRAN_CH[g.k].d}</span></p>
            <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>{g.names.map(t=>(<span key={t} title={IRAN_LENS[t].n} style={{background:"rgba(10,132,255,0.12)",color:A.blue,borderRadius:6,fontSize:10,fontWeight:600,padding:"2px 7px"}}>{t}</span>))}</div>
          </div>))}
          <p style={{fontSize:11,color:A.t3,lineHeight:1.55,marginTop:4}}><span style={{color:A.orange,fontWeight:600}}>Israel-linked supply chain or customers: </span>{isr.join(", ")}. Long-cycle platforms and the aero supply chain are indirect; the Screener and Drill-Down tabs tag every name.</p>
        </div>
        <div style={{background:A.bg2,borderRadius:12,padding:"12px 14px",border:`1px solid ${A.sepLight}`}}>
          <p style={{fontSize:11,fontWeight:700,color:A.yellow,letterSpacing:"0.04em",marginBottom:6}}>WHAT TO WATCH</p>
          {W.watch.map((w,i)=>(<p key={i} style={{fontSize:12,color:A.t2,lineHeight:1.55,padding:"4px 0"}}>{i+1}. {w}</p>))}
        </div>
      </div>
      <p style={{fontSize:10.5,color:A.t4,lineHeight:1.5,marginTop:10}}>Confirmed items are attributed to officials, agencies or verified reporting; claims are labelled as such. Channel tags are an analytical mapping of each company’s business lines, not a forecast; the Israel-linked flag is indicative, not exhaustive. Analysis for information, not a recommendation.</p>
    </div>
  );
}

function PortfolioView({onAskAI,onOpenGeo,stocks,histData,histStatus,signals,aiStatus}){
  const totValP=stocks.reduce((a,s)=>a+s.mktVal,0);
  const stocksWt=stocks.map(s=>({...s,wt:(s.mktVal/totValP)*100}));
  const [sigFilter,setSigFilter]=useState("All");
  const catColor={Gov:A.blue,Geo:A.orange,Market:A.t3};
  const sigItems=(signals||SIGNALS_STATIC).filter(s=>sigFilter==="All"||s.cat===sigFilter);
  return(
    <div style={{padding:"24px 28px",display:"flex",flexDirection:"column",gap:20}}>
      {/* ASK AI HERO BANNER */}
      <div className="hero-banner" onClick={onAskAI} style={{background:"linear-gradient(135deg,rgba(10,132,255,0.22) 0%,rgba(94,92,230,0.18) 60%,rgba(10,132,255,0.08) 100%)",borderRadius:18,padding:"22px 28px",border:"1px solid rgba(10,132,255,0.4)",cursor:"pointer",position:"relative",overflow:"hidden",display:"flex",alignItems:"center",gap:22}} onMouseEnter={e=>e.currentTarget.style.borderColor="rgba(10,132,255,0.7)"} onMouseLeave={e=>e.currentTarget.style.borderColor="rgba(10,132,255,0.4)"}>
        <div style={{position:"absolute",top:-30,right:-30,width:180,height:180,borderRadius:"50%",background:"radial-gradient(circle,rgba(10,132,255,0.15),transparent 70%)",pointerEvents:"none"}}/>
        <div className="hero-icon" style={{width:54,height:54,borderRadius:16,background:"linear-gradient(135deg,#0A84FF,#0055CC)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,flexShrink:0,boxShadow:"0 6px 24px rgba(10,132,255,0.4)"}}>S</div>
        <div style={{flex:1}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:5}}>
            <p className="hero-title" style={{fontSize:16,fontWeight:700,color:A.t1}}>Ask Shri — AI Equity Research</p>
            <span className="hero-badge" style={{background:"rgba(10,132,255,0.25)",color:A.blue,border:"1px solid rgba(10,132,255,0.5)",borderRadius:20,fontSize:10,fontWeight:700,padding:"2px 10px",letterSpacing:"0.05em"}}>POWERED BY AI</span>
          </div>
          <p className="hero-desc" style={{fontSize:13,color:A.t2,lineHeight:1.5}}>Head of India Equity Research, Morgan Stanley. Ask for a full valuation analysis, buy/hold/sell call, 12-month price targets, and entry zones on any stock in this portfolio.</p>
        </div>
        <div className="hero-cta" style={{display:"flex",alignItems:"center",gap:6,color:A.blue,fontSize:13,fontWeight:600,flexShrink:0}}>
          <span>Open Chat</span>
          <ChevronRight size={16}/>
        </div>
      </div>
      {/* US-Iran brief */}
      <IranBrief stocks={stocks} onOpen={onOpenGeo}/>
      {/* Chart */}
      <div style={{background:A.card,borderRadius:16,padding:"22px 24px",border:`1px solid ${A.sepLight}`}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div><p style={{fontSize:13,fontWeight:600,color:A.t1,marginBottom:3}}>Portfolio vs Nifty India Defence</p><p style={{fontSize:12,color:A.t3}}>Both = 100 at purchase (start of Mar 2025) · month-end closes · value-weighted</p></div>
          <div style={{display:"flex",gap:20}}>{[{l:"Portfolio",c:A.blue},{l:"Nifty Defence",c:A.green}].map(({l,c})=>(<div key={l} style={{display:"flex",alignItems:"center",gap:7}}><span style={{width:20,height:2,background:c,borderRadius:1,display:"inline-block"}}/><span style={{fontSize:12,color:A.t2}}>{l}</span></div>))}</div>
        </div>
        <ResponsiveContainer width="100%" height={190}>
          <AreaChart data={histData||PCHART} margin={{top:5,right:4,left:-18,bottom:0}}>
            <defs>
              <linearGradient id="gP" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={A.blue} stopOpacity={0.3}/><stop offset="95%" stopColor={A.blue} stopOpacity={0}/></linearGradient>
              <linearGradient id="gB" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={A.green} stopOpacity={0.15}/><stop offset="95%" stopColor={A.green} stopOpacity={0}/></linearGradient>
            </defs>
            <XAxis dataKey="d" tick={{fill:A.t4,fontSize:10}} axisLine={false} tickLine={false}/>
            <YAxis domain={["auto","auto"]} tick={{fill:A.t4,fontSize:10}} axisLine={false} tickLine={false}/>
            <Tooltip contentStyle={{background:A.card2,border:`1px solid ${A.sep}`,borderRadius:10,color:A.t1,fontSize:12}}/>
            <Area type="monotone" dataKey="b" stroke={A.green} strokeWidth={1.5} fill="url(#gB)" dot={false}/>
            <Area type="monotone" dataKey="p" stroke={A.blue} strokeWidth={2} fill="url(#gP)" dot={false}/>
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {/* Positions table */}
      <div style={{background:A.card,borderRadius:16,border:`1px solid ${A.sepLight}`,overflow:"hidden"}}>
        <div style={{padding:"16px 22px",borderBottom:`1px solid ${A.sepLight}`}}><p style={{fontSize:13,fontWeight:600,color:A.t1}}>Positions · Bought March 2025</p></div>
        <div className="table-wrap" style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",minWidth:920}}>
            <thead><tr style={{borderBottom:`1px solid ${A.sepLight}`}}>{["Ticker","Company","Sector","Shares","Avg Cost","Price","Mkt Value","Weight","Return","Today","Trend"].map(h=>(<th key={h} style={{padding:"10px 16px",textAlign:["Ticker","Company","Sector"].includes(h)?"left":"right",fontSize:11,color:A.t3,fontWeight:500,whiteSpace:"nowrap"}}>{h}</th>))}</tr></thead>
            <tbody>{stocksWt.map((s,i)=>(<tr key={s.ticker} style={{borderBottom:`1px solid ${A.sepLight}`,background:i%2===0?"transparent":"rgba(255,255,255,0.018)"}}><td style={{padding:"11px 16px"}}><span style={{color:A.blue,fontSize:13,fontWeight:600}}>{s.ticker}</span></td><td style={{padding:"11px 16px",color:A.t1,fontSize:13,whiteSpace:"nowrap"}}>{s.name}</td><td style={{padding:"11px 16px",color:A.t3,fontSize:12}}>{s.sub}</td><td style={{padding:"11px 16px",color:A.t1,fontSize:13,textAlign:"right"}}>{s.shares}</td><td style={{padding:"11px 16px",color:A.t3,fontSize:12,textAlign:"right"}}>{money(s.buy)}</td><td style={{padding:"11px 16px",color:A.t1,fontSize:13,textAlign:"right"}}>{money(s.px)}</td><td style={{padding:"11px 16px",color:A.t1,fontSize:13,textAlign:"right"}}>{inr(s.mktVal)}</td><td style={{padding:"11px 16px",color:A.t3,fontSize:12,textAlign:"right"}}>{s.wt.toFixed(1)}%</td><td style={{padding:"11px 16px",textAlign:"right"}}><span style={{color:s.ret>=0?A.green:A.red,fontSize:12,fontWeight:500}}>{pct(s.ret)}</span></td><td style={{padding:"11px 16px",textAlign:"right"}}><div style={{display:"flex",alignItems:"center",justifyContent:"flex-end",gap:4}}>{s.day>=0?<ArrowUpRight size={12} color={A.green}/>:<ArrowDownRight size={12} color={A.red}/>}<span style={{color:s.day>=0?A.green:A.red,fontSize:12}}>{pct(s.day)}</span></div></td><td style={{padding:"8px 16px"}}><Spark data={s.spark} color={s.ret>=0?A.blue:A.red}/></td></tr>))}</tbody>
          </table>
        </div>
      </div>
      {/* Signals */}
      <div style={{background:A.card,borderRadius:16,border:`1px solid ${A.sepLight}`,padding:"20px 22px"}}>
        <div style={{display:"flex",gap:8,marginBottom:18,alignItems:"center"}}>
          <p style={{fontSize:13,fontWeight:600,color:A.t1,marginRight:10}}>Investment Signals</p>
          {["All","Gov","Geo","Market"].map(c=>(<button key={c} onClick={()=>setSigFilter(c)} style={{padding:"5px 14px",borderRadius:20,border:`1px solid ${sigFilter===c?A.blue:A.sep}`,background:sigFilter===c?"rgba(10,132,255,0.15)":"transparent",color:sigFilter===c?A.blue:A.t3,fontSize:12,cursor:"pointer",fontWeight:sigFilter===c?600:400}}>{c}</button>))}
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {sigItems.map(sig=>{
            const barColor=sig.conf>=75?A.green:sig.conf>=55?A.blue:A.orange;
            const catBg=sig.cat==="Gov"?"rgba(10,132,255,0.15)":sig.cat==="Geo"?"rgba(255,159,10,0.15)":"rgba(255,255,255,0.06)";
            return(<div key={sig.id} className="signal-card" style={{padding:"13px 16px",background:A.bg2,borderRadius:12,border:`1px solid ${A.sepLight}`}}>
              {/* Row 1: ticker + badge + cat tag */}
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8,flexWrap:"wrap"}}>
                <p style={{color:A.blue,fontSize:13,fontWeight:700}}>{sig.ticker}</p>
                <Badge type={sig.type}/>
                <span style={{marginLeft:"auto",background:catBg,color:catColor[sig.cat]||A.t3,borderRadius:6,fontSize:10,fontWeight:600,padding:"2px 8px",flexShrink:0}}>{sig.cat}</span>
              </div>
              {/* Row 2: title + detail */}
              <p style={{color:A.t1,fontSize:13,fontWeight:600,marginBottom:4,lineHeight:1.4}}>{sig.title}</p>
              <p style={{color:A.t3,fontSize:12,lineHeight:1.55,marginBottom:8}}>{sig.detail}</p>
              {/* Row 3: confidence bar + date */}
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <div style={{flex:1,height:3,background:A.sep,borderRadius:2}}>
                  <div style={{width:`${sig.conf}%`,height:"100%",borderRadius:2,background:barColor}}/>
                </div>
                <span style={{fontSize:11,color:A.t3,flexShrink:0}}>{sig.conf}%</span>
                <span style={{fontSize:11,color:A.t4,flexShrink:0}}>{sig.date}</span>
              </div>
            </div>);
          })}
        </div>
      </div>
    </div>
  );
}

/* ═══ SCREENER ═════════════════════════════════════════════════════════════ */
function ScreenerView({stocks}){
  const [sortKey,setSortKey]=useState("mc");
  const [sortAsc,setSortAsc]=useState(false);
  const [peMax,setPeMax]=useState(300);
  const [retMin,setRetMin]=useState(-100);
  const [sectorF,setSectorF]=useState("All");
  const [lensF,setLensF]=useState("All");
  const sectors=["All",...new Set(stocks.map(s=>s.sector))];
  const lensOpts=[["All","All"],["DIRECT","Direct channels"],...Object.entries(IRAN_CH).map(([k,c])=>[k,c.s]),["ISR","Israel-linked"]];
  const lensOk=t=>{const L=IRAN_LENS[t];if(lensF==="All")return true;if(!L)return false;if(lensF==="DIRECT")return IRAN_DIRECT.includes(L.ch);if(lensF==="ISR")return !!L.isr;return L.ch===lensF;};
  const toggleSort=k=>{if(sortKey===k)setSortAsc(!sortAsc);else{setSortKey(k);setSortAsc(false);}};
  // P/E is flagged orange above the universe's market-cap-weighted P/E (total market cap / total earnings), computed live.
  const peAvg=(()=>{const r=stocks.filter(s=>s.pe!=null&&s.pe>0);return r.length?r.reduce((t,s)=>t+s.mc,0)/r.reduce((t,s)=>t+s.mc/s.pe,0):SECT_PE_AVG;})();
  const filtered=stocks.filter(s=>(s.pe==null||peMax>=300||s.pe<=peMax)&&s.ret>=retMin&&(sectorF==="All"||s.sector===sectorF)&&lensOk(s.ticker)).sort((a,b)=>{const av=a[sortKey]==null?(sortAsc?Infinity:-Infinity):a[sortKey];const bv=b[sortKey]==null?(sortAsc?Infinity:-Infinity):b[sortKey];return sortAsc?(av-bv):(bv-av);});
  const cols=[{k:"ticker",l:"Ticker",s:false},{k:"name",l:"Company",s:false},{k:"sector",l:"Sector",s:false},{k:"lens",l:"Iran lens",s:false},{k:"px",l:"Price"},{k:"day",l:"Today %"},{k:"pe",l:"P/E"},{k:"pb",l:"P/B"},{k:"roe",l:"ROE %"},{k:"mc",l:"Mkt Cap"},{k:"ob",l:"Order Book"},{k:"ret",l:"Return"}];
  const Hdr=({col})=>(<th onClick={col.s===false?null:()=>toggleSort(col.k)} style={{padding:"10px 14px",textAlign:["ticker","name","sector","lens"].includes(col.k)?"left":"right",fontSize:11,color:sortKey===col.k?A.blue:A.t3,fontWeight:500,cursor:col.s===false?"default":"pointer",whiteSpace:"nowrap",userSelect:"none"}}>{col.l}{sortKey===col.k?(sortAsc?" ↑":" ↓"):""}</th>);
  return(
    <div className="view-pad" style={{padding:"24px 28px"}}>
      <div className="filter-bar" style={{background:A.card,borderRadius:14,padding:"16px 20px",border:`1px solid ${A.sepLight}`,marginBottom:16,display:"flex",gap:24,alignItems:"center",flexWrap:"wrap"}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}><Filter size={13} color={A.t3}/><span style={{fontSize:12,color:A.t3}}>Filters:</span></div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontSize:12,color:A.t3,flexShrink:0}}>Sector</span>
          <div style={{display:"flex",gap:5,flexWrap:"nowrap",overflowX:"auto",WebkitOverflowScrolling:"touch",paddingBottom:2}}>{sectors.map(s=>(<button key={s} onClick={()=>setSectorF(s)} style={{padding:"4px 11px",borderRadius:20,border:`1px solid ${sectorF===s?A.blue:A.sep}`,background:sectorF===s?"rgba(10,132,255,0.15)":"transparent",color:sectorF===s?A.blue:A.t3,fontSize:11,cursor:"pointer",whiteSpace:"nowrap",flexShrink:0}}>{s}</button>))}</div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8}}><span style={{fontSize:12,color:A.t3}}>Max P/E</span><input type="range" min={20} max={300} step={10} value={peMax} onChange={e=>setPeMax(+e.target.value)} style={{accentColor:A.blue,width:80}} aria-label="Maximum P/E"/><span style={{fontSize:12,color:A.blue,minWidth:30}}>{peMax>=300?"Any":peMax+"x"}</span></div>
        <div style={{display:"flex",alignItems:"center",gap:8}}><span style={{fontSize:12,color:A.t3}}>Min Return</span><input type="range" min={-50} max={100} value={retMin} onChange={e=>setRetMin(+e.target.value)} style={{accentColor:A.blue,width:80}}/><span style={{fontSize:12,color:A.blue,minWidth:40}}>{retMin}%</span></div>
        <span style={{marginLeft:"auto",fontSize:12,color:A.t4}}>{filtered.length}/{stocks.length} stocks</span>
        <div style={{display:"flex",alignItems:"center",gap:8,flexBasis:"100%"}}>
          <span style={{fontSize:12,color:A.red,flexShrink:0,fontWeight:600}}>Iran lens</span>
          <div style={{display:"flex",gap:5,flexWrap:"nowrap",overflowX:"auto",WebkitOverflowScrolling:"touch",paddingBottom:2}}>{lensOpts.map(([k,l])=>(<button key={k} onClick={()=>setLensF(k)} style={{padding:"4px 11px",borderRadius:20,border:`1px solid ${lensF===k?A.red:A.sep}`,background:lensF===k?"rgba(255,69,58,0.14)":"transparent",color:lensF===k?A.red:A.t3,fontSize:11,cursor:"pointer",whiteSpace:"nowrap",flexShrink:0}}>{l}</button>))}</div>
        </div>
      </div>
      <div style={{background:A.card,borderRadius:16,border:`1px solid ${A.sepLight}`,overflow:"hidden"}}>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",minWidth:1000}}>
            <thead><tr style={{borderBottom:`1px solid ${A.sepLight}`}}>{cols.map(c=>(<Hdr key={c.k} col={c}/>))}</tr></thead>
            <tbody>{filtered.map((s,i)=>{const c=CONSENSUS[s.ticker];const upside=c?((c.target-s.px)/s.px)*100:null;return(<tr key={s.ticker} style={{borderBottom:`1px solid ${A.sepLight}`,background:i%2===0?"transparent":"rgba(255,255,255,0.018)"}}><td style={{padding:"11px 14px"}}><span style={{color:A.blue,fontSize:13,fontWeight:600}}>{s.ticker}</span></td><td style={{padding:"11px 14px",color:A.t1,fontSize:12,whiteSpace:"nowrap"}}>{s.name}</td><td style={{padding:"11px 14px"}}><span style={{background:"rgba(10,132,255,0.1)",color:A.blue,borderRadius:5,fontSize:10,padding:"2px 7px"}}>{s.sector}</span></td><td style={{padding:"11px 8px"}}><LensChip ticker={s.ticker} compact/></td><td style={{padding:"11px 14px",color:A.t1,fontSize:12,textAlign:"right"}}>{money(s.px)}</td><td style={{padding:"11px 14px",textAlign:"right"}}><span style={{color:s.day>=0?A.green:A.red,fontSize:12}}>{pct(s.day)}</span></td><td style={{padding:"11px 14px",textAlign:"right"}}><span style={{color:s.pe!=null&&s.pe>peAvg?A.orange:s.pe==null?A.t4:A.green,fontSize:12,fontWeight:500}}>{s.pe==null?"NM":s.pe+"x"}</span></td><td style={{padding:"11px 14px",color:A.t2,fontSize:12,textAlign:"right"}}>{s.pb}x</td><td style={{padding:"11px 14px",color:A.t2,fontSize:12,textAlign:"right"}}>{s.roe}%</td><td style={{padding:"11px 14px",color:A.t2,fontSize:12,textAlign:"right",whiteSpace:"nowrap"}}>{crFmt(s.mc)}</td><td style={{padding:"11px 14px",color:A.t2,fontSize:12,textAlign:"right",whiteSpace:"nowrap"}}>{crFmt(s.ob)}</td><td style={{padding:"11px 14px",textAlign:"right"}}><div style={{display:"flex",alignItems:"center",justifyContent:"flex-end",gap:6}}><span style={{color:s.ret>=0?A.green:A.red,fontSize:12,fontWeight:500}}>{pct(s.ret)}</span>{upside!==null&&<span style={{color:upside>0?A.teal:A.red,fontSize:10,background:"rgba(50,173,230,0.1)",borderRadius:4,padding:"1px 6px"}}>TP {pct(upside)}</span>}</div></td></tr>);})}</tbody>
          </table>
        </div>
        <p style={{fontSize:11,color:A.t4,lineHeight:1.6,padding:"10px 16px 14px"}}>Market cap and order book in ₹ crore (L Cr = lakh crore). Order book is each company's latest disclosure: 30 Sep 2026 for most, HAL 31 Mar 2026, BEML Dec 2026 (crossed ₹22,000 Cr), Paras Mar 2025; Avantel and Axiscades are management's ~₹1,000 Cr estimates; PTC and Dynamatic do not disclose a total order book (n/d). P/E, P/B and market cap move with the live price between results. Iran lens: the channel through which the US-Iran war reaches each company (ISR = Israel-linked supply chain or customers); an analytical mapping, not a forecast.</p>
      </div>
    </div>
  );
}

/* ═══ ENTRY CALCULATOR ═════════════════════════════════════════════════════ */
function EntryCalcView({stocks}){
  const [budget,setBudget]=useState(500000);
  const [profile,setProfile]=useState("Moderate");
  const PROFILES={
    // Upside is no longer a fixed label: it is computed below from the Consensus targets and the live price.
    Conservative:{weights:{HAL:0.30,BEL:0.25,MAZDOCK:0.20,COCHINSHIP:0.15,GRSE:0.10},risk:"Lower volatility. PSU heavyweights with steady order books."},
    Moderate:{weights:{HAL:0.22,BEL:0.15,MAZDOCK:0.18,GRSE:0.12,ZENTEC:0.10,BDL:0.13,COCHINSHIP:0.10},risk:"Balanced mix of large-caps and quality mid-caps."},
    Aggressive:{weights:{ZENTEC:0.15,PARAS:0.15,DATAPATTNS:0.15,BDL:0.15,MAZDOCK:0.15,GRSE:0.12,HAL:0.13},risk:"Higher-volatility mid-caps on richer valuations."},
  };
  const prof=PROFILES[profile];
  const allocation=Object.entries(prof.weights).filter(([t])=>stocks.some(x=>x.ticker===t)).map(([ticker,w])=>{
    const s=stocks.find(x=>x.ticker===ticker);
    const c=CONSENSUS[ticker];
    const amount=budget*w;
    const shares=Math.floor(amount/s.px);
    const invested=shares*s.px;
    return{ticker,name:s.name,weight:w,amount,shares,px:s.px,invested,target:c?.target,upside:c?((c.target-s.px)/s.px)*100:null};
  });
  const totalInvested=allocation.reduce((a,x)=>a+x.invested,0);
  const upRows=allocation.filter(x=>x.upside!=null&&x.invested>0);
  const wUp=upRows.length?upRows.reduce((t,x)=>t+x.upside*x.invested,0)/upRows.reduce((t,x)=>t+x.invested,0):null;
  const fmtUp=v=>v==null?"n/a":(v>=0?"+":"")+v.toFixed(1)+"%";
  const calcExp=iranExposure(allocation.map(x=>({t:x.ticker,v:x.invested})));
  return(
    <div style={{padding:"24px 28px"}}>
      <div className="calc-grid" style={{display:"grid",gridTemplateColumns:"min(380px,100%) 1fr",gap:20}}>
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          <div style={{background:A.card,borderRadius:16,padding:22,border:`1px solid ${A.sepLight}`}}>
            <p style={{fontSize:13,fontWeight:600,color:A.t1,marginBottom:18}}>Investment Parameters</p>
            <div style={{marginBottom:20}}>
              <p style={{fontSize:12,color:A.t3,marginBottom:8}}>Budget (₹)</p>
              <input type="number" value={budget} onChange={e=>setBudget(Math.max(0,+e.target.value||0))} style={{width:"100%",background:A.card2,border:`1px solid ${A.sep}`,borderRadius:10,padding:"10px 14px",color:A.t1,fontSize:16,fontWeight:600,outline:"none"}}/>
              <input type="range" min={50000} max={5000000} step={50000} value={budget} onChange={e=>setBudget(Math.max(0,+e.target.value||0))} style={{width:"100%",marginTop:10,accentColor:A.blue}}/>
              <div style={{display:"flex",justifyContent:"space-between",marginTop:4}}>{["₹50K","₹5L","₹25L","₹50L"].map(l=>(<span key={l} style={{fontSize:10,color:A.t4}}>{l}</span>))}</div>
            </div>
            <div style={{marginBottom:20}}>
              <p style={{fontSize:12,color:A.t3,marginBottom:8}}>Risk Profile</p>
              <div style={{display:"flex",gap:8}}>{["Conservative","Moderate","Aggressive"].map(p=>(<button key={p} onClick={()=>setProfile(p)} style={{flex:1,padding:"9px 4px",borderRadius:10,border:`1px solid ${profile===p?A.blue:A.sep}`,background:profile===p?"rgba(10,132,255,0.15)":"transparent",color:profile===p?A.blue:A.t3,fontSize:12,cursor:"pointer",fontWeight:profile===p?600:400}}>{p}</button>))}</div>
            </div>
            <div style={{padding:"14px 16px",background:A.bg2,borderRadius:12,border:`1px solid ${A.sepLight}`}}>
              <p style={{fontSize:11,color:A.t3,marginBottom:4}}>{prof.risk}</p>
              <p style={{fontSize:13,color:wUp==null?A.t3:wUp>=0?A.teal:A.red,fontWeight:600,marginTop:6}}>Consensus-implied upside: {fmtUp(wUp)}</p>
              <p style={{fontSize:10.5,color:A.t4,marginTop:4,lineHeight:1.5}}>Invested-weighted, from the analyst targets on the Consensus tab (12-month horizon) at today’s prices; not a forecast or a guarantee.</p>
            </div>
          </div>
          <div style={{background:A.card,borderRadius:16,padding:18,border:`1px solid ${A.sepLight}`}}>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {[["Stocks",allocation.length],["Total Invest",inr(totalInvested)],["Remaining",inr(budget-totalInvested)],["Wtd Upside",fmtUp(wUp)]].map(([l,v])=>(<div key={l} style={{background:A.bg2,borderRadius:10,padding:"12px 14px"}}><p style={{fontSize:10,color:A.t4,marginBottom:4}}>{l}</p><p style={{fontSize:16,fontWeight:700,color:A.t1}}>{v}</p></div>))}
            </div>
          </div>
        </div>
        <div style={{background:A.card,borderRadius:16,border:`1px solid ${A.sepLight}`,overflow:"hidden"}}>
          <div style={{padding:"16px 22px",borderBottom:`1px solid ${A.sepLight}`}}><p style={{fontSize:13,fontWeight:600,color:A.t1}}>Suggested Allocation · {profile} Profile</p></div>
          <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",minWidth:640}}>
            <thead><tr style={{borderBottom:`1px solid ${A.sepLight}`}}>{["Ticker","Company","Iran lens","Weight","Amount","Shares","Entry","Target","Upside"].map(h=>(<th key={h} style={{padding:"10px 10px",textAlign:["Ticker","Company","Iran lens"].includes(h)?"left":"right",fontSize:11,color:A.t3,fontWeight:500}}>{h}</th>))}</tr></thead>
            <tbody>{allocation.map((a,i)=>(<tr key={a.ticker} style={{borderBottom:`1px solid ${A.sepLight}`,background:i%2===0?"transparent":"rgba(255,255,255,0.018)"}}><td style={{padding:"12px 10px"}}><span style={{color:A.blue,fontSize:13,fontWeight:600}}>{a.ticker}</span></td><td style={{padding:"12px 10px",color:A.t1,fontSize:12}}>{a.name}</td><td style={{padding:"12px 10px"}}><LensChip ticker={a.ticker} compact/></td><td style={{padding:"12px 10px",textAlign:"right"}}><div style={{display:"flex",alignItems:"center",justifyContent:"flex-end",gap:6}}><div style={{width:40,height:3,background:A.sep,borderRadius:2}}><div style={{width:""+(a.weight*100)+"%",height:"100%",background:A.blue,borderRadius:2}}/></div><span style={{color:A.t2,fontSize:12}}>{(a.weight*100).toFixed(0)}%</span></div></td><td style={{padding:"12px 10px",color:A.t1,fontSize:13,fontWeight:600,textAlign:"right"}}>{inr(a.amount)}</td><td style={{padding:"12px 10px",color:A.t2,fontSize:12,textAlign:"right"}}>{a.shares}</td><td style={{padding:"12px 10px",color:A.t2,fontSize:12,textAlign:"right"}}>{money(a.px)}</td><td style={{padding:"12px 10px",color:A.teal,fontSize:12,fontWeight:500,textAlign:"right"}}>{a.target?money(a.target):"—"}</td><td style={{padding:"12px 10px",textAlign:"right"}}>{a.upside!=null?(<span style={{color:a.upside>0?A.green:A.red,fontSize:12,fontWeight:600}}>{pct(a.upside)}</span>):(<span style={{color:A.t4}}>—</span>)}</td></tr>))}</tbody>
          </table>
          </div>
          <div style={{padding:"12px 22px 16px",borderTop:`1px solid ${A.sepLight}`}}>
            <p style={{fontSize:11.5,color:A.t3,lineHeight:1.55,marginBottom:8}}><span style={{color:A.red,fontWeight:600}}>US-Iran lens: </span>{calcExp.dir.toFixed(0)}% of this allocation sits in direct conflict channels (air defence, drones, munitions, naval) and {calcExp.isr.toFixed(0)}% in names with Israel-linked supply chains or customers. A war premium can fade quickly in a settlement, so size positions on execution and valuation, not headlines.</p>
            <IranExposureBars exp={calcExp}/>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══ WHY DEFENCE NOW ══════════════════════════════════════════════════════ */
function WhyDefenceView(){
  const THESIS=[
    {icon:"🔥",color:A.red,    title:"The US and Israel Resume the War on Iran: What Changes for Indian Defence",stat:"Brent $90.33 · WTI +~8% weekend · 2 Jan 2027",body:"The three-month lull ended late on 1 January, when the US and Israel launched a new wave of strikes that Trump described as ‘double Epic Fury’. CENTCOM says operations against the IRGC are ongoing, Israeli and US officials say Supreme Leader Mojtaba Khamenei was targeted (his fate is unconfirmed), and Iran has answered with missiles and drones at Israel and at US-linked targets across the Gulf; an Indian national was killed by interception debris in Dubai, and the IRGC has barred tankers from Gulf terminals from 2 January. Markets price it from Monday: WTI rose nearly 8% in weekend trading after Brent settled at $90.33 on 31 December, and analysts see $100 as possible. For India that means a wider import bill, a weaker rupee and stickier inflation (CPI 6.17%, repo 6.00%), which cap broad-market multiples. For defence the effect is sharper but uneven. The precedent is 2 March 2026, when the sector rose while the Nifty fell. The war's procurement lessons (layered air defence, counter-drone, munitions stockpiles, maritime security) map onto BEL, BDL, Astra Microwave, Data Patterns and Apollo Micro; Zen, Paras and ideaForge; Solar, Premier and Bharat Forge; and Mazagon, GRSE and Cochin. BEL and BDL also carry Israel-linked supply-chain risk. What the war does not change is the domestic pipeline that drives earnings: the FY27 capital budget, DAC clearances, QRSAM and Tejas Mk1A deliveries, all tested in the Q3 FY27 results from mid-January."},
    {icon:"🧭",color:A.indigo, title:"Research: From Strikes to Order Books, How the Renewed Iran Campaign Reaches Indian Defence Earnings",stat:"Analysis · 2 Jan 2027",body:"Geopolitics moves defence stocks in days; it moves defence earnings over years, through four links. Spending: India's FY27 defence budget is a record ₹7.85 lakh crore (+15.2%) with capital outlay up about 20%, and the war keeps air defence, drones and munitions at the top of the list. Procurement: the DAC cleared about ₹2.12 lakh crore in late October after ~₹52,000 Cr in July, and the largest pending award is the ~₹30,000 Cr QRSAM order, for which DRDO handed BEL the technology licences on 12 December. Order books: BEL ₹68,717 Cr (Q2 FY27), BDL ₹27,706 Cr (31 Oct), GRSE ₹44,846 Cr and HAL about ₹2.5 lakh crore; Solar Industries added ₹3,400 Cr of export orders on 29 December and Premier Explosives ₹374.84 Cr of MoD countermeasures on 28 December. Earnings: conversion is the binding constraint. Mazagon Dock turned about 16.2% of its order book into revenue in the June quarter against BDL's 2.2%, so the same headline is worth far more to a fast executor than to a slow one. On that lens the platform's data point to three groups. Direct and reasonably valued: BEL (about 46x trailing earnings, consensus upside ~24%), Mazagon (~31x, ~28%) and GRSE (~29x, ~26%). Direct but priced for perfection: Data Patterns, Paras and Zen trade at roughly 78x to 116x with consensus targets near or below the price. Indirect: HAL and the aero supply chain, where Tejas deliveries matter far more than Iran. The risks are a quick settlement (the April to July truce showed how fast a war premium fades) and an oil shock that drags the whole market; both argue for owning execution rather than headlines. The Screener's Iran lens filters the universe by these channels. This is analysis for information, not a recommendation."},
    {icon:"🛢️",color:A.orange, title:"Before the Strikes: US Weighed Options as the Tanker War Carried Into 2027",stat:"Brent ~$90 · CPI 6.17% · RBI 6.00% · 1 Jan 2027",body:"The US-Iran standoff entered 2027 on edge. President Trump said on 31 December that no new strike was imminent but that no decision had been made on resuming major operations, and Brent jumped more than 5% to nearly $90 that day on reports of renewed strikes, ending 2026 with its biggest annual gain since 2021. Iranian forces claimed that tankers hit their mines on 31 December (unverified), and a US offer of direct talks, sent by Vice President Vance and co-signed by Treasury Secretary Bessent, went unanswered. Shipping bore the brunt: December was the most damaging month since the war began, a drone strike on the MV Ocean Freedom on 28 December killed an Indian seafarer (India's MEA condemned it), and IMO counts 187 attacks and 33 seafarer deaths across the region. At home, November CPI of 6.17% keeps the RBI cautious after its 4 December hike to 6.00% (next review in February; December CPI is due on 12 January), and the Nifty 50 ended 2026 down about 3.1%, its first annual loss since 2015, as FPIs withdrew roughly ₹1.06 lakh crore from equities. Leadership within the sector was already rotating: the AMCA prototype contract went to a private consortium (Bharat Forge, BEML and Data Patterns) rather than HAL, the IAF is preparing to take its first Tejas Mk1A jets, and Cyient DLM's guidance cut was a reminder that for some suppliers supply chains, not order books, are now the binding constraint."},
    {icon:"🧭",color:A.blue,   title:"Research: The Tanker War's Read-Through for Indian Defence Portfolios",stat:"Analysis · 1 Jan 2027",body:"The US-Iran war has moved into a maritime phase, and that changes which parts of this portfolio it touches. Three channels matter. First, macro: Brent is near $90 (it began 2026 near $61 and peaked at about $118 on 31 March), November CPI is 6.17% and the RBI has hiked to 6.00%, which caps broad-market multiples; the Nifty ended 2026 down about 3.1%. Second, demand: a sustained campaign against tankers and LNG carriers, now with mines claimed near Hormuz and an Indian seafarer killed in a drone strike on 28 December, raises the priority of maritime security, mine countermeasures, naval air defence and electronic warfare. That is the work of Mazagon Dock, GRSE and Cochin Shipyard in shipbuilding and of BEL and BDL in sensors, EW and missiles; BEL's new Shakti EW suites for the Navy are a case in point. Third, valuation: the market is not paying up for that theme. On the platform's data the two naval shipbuilders are the cheapest stocks in the 25-name universe, GRSE at about 29x and Mazagon Dock at about 31x earnings against a universe median near 98x, with consensus upside of roughly 26% and 28%, while Cochin Shipyard (about 44x) carries the weakest earnings momentum after a ₹54 Cr Q2 profit. The main risk is a durable settlement: the April to July truce showed how quickly a war premium can fade (see the earlier note on whether peace deflates the defence trade), but the domestic order pipeline (the DAC's ~₹2.12 lakh crore clearance, Tejas Mk1A deliveries and the still-pending ₹30,000 Cr QRSAM award, for which DRDO handed BEL the technology licences on 12 December) does not depend on the conflict's path. This is analysis for information, not a recommendation."},
    {icon:"🎯",color:A.green,  title:"BEL's ₹30,000 Cr QRSAM Order: Still the Largest Pending Award, Supply Chain Readying",stat:"Largest pending award · Dec 2026",body:"The roughly ₹30,000 crore Quick Reaction Surface-to-Air Missile (QRSAM, 'Anant Shastra') contract remains the single largest pending award in the domestic pipeline. In July Motilal Oswal expected it within weeks, but BEL confirmed in November that no contract had yet been signed, attributing the delay to the scale and complexity of the project documentation rather than any manufacturing issue. BEL has started qualification testing and first-of-production-model work in advance so that execution can begin quickly once the order lands (the first production system is due within 18 months of signing), and reports suggest the MoD may split production between public and private players. When it is awarded, QRSAM-linked work should cascade through the supply chain: BDL for missiles, Astra Microwave for TR modules and EW subsystems (it has already received early sub-orders), and Apollo Micro Systems for on-board computers and navigation. In the meantime BEL's order flow continues in smaller tranches, including ₹1,035 crore of fresh orders disclosed on 23 December, a total that likely includes the ₹440 crore MoD contract signed the day before for two Shakti electronic-warfare suites for the Navy."},
    {icon:"⚖️",color:A.orange, title:"Analysts Still Split on Valuation: Antique Resets Targets, Kotak Stays Cautious",stat:"Broker targets · Dec 2026",body:"Brokerage views remain divided after the rally. Kotak's initiation calls (Sell on Mazagon Dock at ₹1,950 and on Solar Industries at ₹10,300) still sit at the low end of the range. Antique's 9 December update keeps Buy on most names but with reset targets (HAL ₹6,026, BEL ₹532, Mazagon ₹2,735, Solar ₹24,418, GRSE ₹3,135, BEML ₹2,332, BDL ₹1,493, Astra Microwave ₹2,000) and now rates Cochin Shipyard a Hold at ₹1,411. Jefferies (15 December) keeps HAL as its preferred pick at ₹6,800 and trimmed BDL to ₹1,240, while Choice (26 November) upgraded Data Patterns, Apollo Micro and DCX to Buy. The gap is about valuation rather than order books, so stock selection matters more than owning the sector, and the Q3 FY27 results from mid-January are the next test."},
    {icon:"📊",color:A.blue,   title:"The Sector's Core Tension Eases: Tejas Mk1A Cleared for IAF Induction",stat:"Execution watch · 1 Jan 2027",body:"The question hanging over the whole sector has been not whether the orders exist but how fast they convert to revenue, and its sharpest test has been HAL's Tejas Mk1A. For most of 2026 deliveries were gated by GE F404 engine supply (only about 6 of 99 engines had arrived by August); by December HAL had received 16 engines and had more than 25 airframes ready, and on 21 December the IAF's clearance for Mk1A induction was reported, lifting HAL as much as 7.3% to a record ₹5,967; the first jets are expected to be handed over in early January 2027. Two steps remain: a DGAQA signal-out certificate before handover, and radar-range fixes targeted by March 2027. Management is aiming for 16 to 18 aircraft in FY27 while brokers model a more cautious 14 to 15, and Jefferies, which notes the Mk1A is 40 to 45% of HAL's order book, expects deliveries well before March 2027. Brokers moved quickly: Citi (Buy, ₹6,770), Emkay (₹6,700) and CLSA (₹6,270) raised targets, alongside Jefferies at ₹6,800, against a more cautious JM Financial (Add, ₹5,210). HAL still has far more signed work than it has executed (an order book of roughly ₹2.5 lakh crore against about ₹33,000 crore of FY26 revenue), so delivery cadence through Q4 FY27 is now the swing factor, while BEL is still awaiting its roughly ₹30,000 crore QRSAM contract. The AMCA decision cut the other way: HAL failed to qualify on technical grounds for the ₹15,000 Cr prototype programme, which went to a Bharat Forge-led consortium, and HAL shares fell about 5% between 24 December and 1 January. The broader lesson holds: in this sector order-book conversion, not just backlog size, is the variable that matters (in the June quarter Mazagon Dock converted about 16.2% of its order book into revenue while Bharat Dynamics converted only 2.2%), and the three most profitable names (Mazagon, BEL and HAL, with ROEs of roughly 29%, 28% and 24%) remain among the cheapest on earnings. None of this changes the multi-year structural thesis: a record FY27 defence budget of ₹7.85 lakh crore, deep indigenisation and an order pipeline stretching toward FY30."},
    {icon:"✅",color:A.green,  title:"DAC Clears ₹52,000 Cr — FY26 Approvals Hit ~₹3.3 Lakh Cr, ~2x Annual Outlay",stat:"AoN tranche · 3 Jul 2026",body:"The Defence Acquisition Council, chaired by Rajnath Singh, approved fresh capital-acquisition proposals worth about ₹52,000 crore on 3 July (with a further ~₹79,000 crore of clearances referenced by brokerages) — spanning air-defence layering, unmanned/ISR systems, missiles, electronics and shipbuilding under 'Buy and Make'. Motilal Oswal notes FY26 year-to-date defence capital approvals now total roughly ₹3.3 lakh crore, nearly double the ~₹1.8 lakh crore annual capital outlay — an exceptional order-visibility signal. The Nifty India Defence index rose on the news, with BDL, BEML, Cochin Shipyard and Paras Defence up more than 2%. Brokers reiterated Buy on BEL, HAL and BDL (Motilal targets ₹500 / ₹5,800 / ₹2,000) and named Astra Microwave and Solar Industries among preferred picks. The key question shifts from approvals to the pace of AoN-to-contract conversion and execution."},
    {icon:"🏭",color:A.green,  title:"Record FY26 Defence Production ₹1.78 Lakh Cr — Sector Leads Market to New Highs",stat:"Nifty Defence ~9,400 · 17 Jun 2026",body:"India's domestic defence production hit a record ₹1.78 lakh crore in FY26, underscoring the indigenisation push and long-term order visibility. The data lit a fire under the sector on 17 June: the Nifty India Defence index jumped ~3% to a fresh high near 9,400 (17 of 19 constituents higher), with Paras Defence +14%, MTAR +7.6%, Astra Microwave +5.2% and Data Patterns +4.9% leading. Falling crude (Brent below $80 on the US–Iran peace progress) and the broader Nifty crossing 24,000 amplified the move. Record production plus record order books (HAL ₹2.54L Cr, BEL ₹73,882 Cr) reinforce the structural growth runway."},
    {icon:"🛥️",color:A.blue,   title:"P-75I Stealth Submarine Programme Cleared — ~₹70,000 Cr to MDL Next",stat:"Navy submarine order imminent · Jun 2026",body:"The Ministry of Finance has approved the P-75I stealth submarine programme, leaving only CCS sign-off before official contracting — clearing the path for the long-awaited ~₹70,000 Cr Navy order. Mazagon Dock, which has just delivered the 6th and final P-17A stealth frigate, is the front-runner. This is the single largest pending naval contract and would give MDL multi-decade revenue visibility on top of its existing Scorpène (P-75) line."},
    {icon:"🔬",color:A.indigo, title:"Research: What the US–Iran Conflict Means for Indian Defence",stat:"Analysis · 15 Jun 2026",body:"The US–Iran war (Operation Epic Fury) has been 2026's dominant macro driver — swinging Brent from ~$70 to ~$120 and back toward ~$87 as the conflict escalated to a full Strait of Hormuz closure (11 Jun), then a fragile MoU signed on 18 Jun that has held — barely — through renewed flare-ups in early July (Iran struck a tanker on 7 Jul; Trump has called the deal 'over'). For Indian defence equities the read-through is two-layered. Near term, a 'war premium' on sentiment ebbs and flows with each headline — visible in the 11 Jun selloff and the 12 Jun rebound. Structurally, sustained global conflict has reset defence-budget priorities worldwide and reinforced India's indigenisation, air-defence, missile and naval-procurement urgency. Crucially, India's demand is largely insulated from the ceasefire outcome: order books (HAL ₹2.54L Cr, BEL ₹73,882 Cr, plus record ₹1.78L Cr FY26 production), the ₹7.85L Cr FY27 budget, the ₹50,000 Cr FY29 export target and the P-75I/BrahMos pipelines are policy-driven and multi-year. A durable peace would compress the oil-driven war premium and macro-risk overhang — but it does not dent India's structural capex. Watch items: oil's path (a sustained spike pressures India's import bill and inflation) and any rotation out of defensives into broader cyclicals on de-escalation."},
    {icon:"🧭",color:A.indigo, title:"Research: Does an Eventual Peace Deflate the Defence Trade?",stat:"Analysis · 8 Jul 2026",body:"As the US–Iran MoU staggers toward a durable settlement — signed 18 June but since collapsed — US airstrikes and a naval blockade resumed in mid-July, and Trump has declared it 'over' — the question for the sector is whether an eventual peace removes its catalyst. The bear case: part of 2026's defence strength rode a 'war premium' — oil spikes and geopolitical fear — and a lasting ceasefire could fade that near-term driver and spark rotation into oil-sensitive cyclicals, with the sector still richly valued. The bull case, stronger for India specifically: domestic defence demand is capex- and policy-driven, not conflict-driven. The pipeline is locked in regardless of the Gulf — the ~₹70,000 Cr P-75I order, the fresh ₹52,000 Cr DAC clearance, Vietnam BrahMos, record ₹1.78L Cr FY26 production, the ₹7.85L Cr FY27 budget and the ₹50,000 Cr FY29 export target. The tell: each flicker of peace has only briefly cooled the names — the market keeps voting that the structural order story dominates the war premium. The nuanced read-through: expect the most macro-sensitive names to stay volatile near term while structural compounders (HAL, BEL, MDL on execution + order books) remain supported — stock selection matters more after the war than it did during the fear-driven rising tide. Watch oil's floor and any re-escalation from Israel's rejection of the framework."},
    {icon:"🚀",color:A.green,  title:"India–Vietnam BrahMos Deal Signed: ~₹6,000 Cr Export Breakthrough",stat:"~₹6,000 Cr ($629M) · 30 May 2026 · Shangri-La",body:"At the Shangri-La Dialogue in Singapore on 30 May 2026, India confirmed a signed BrahMos supersonic cruise missile export deal with Vietnam — valued at roughly ₹6,000 Cr (~$629M), covering the Block-3 variant (290–300 km range), training and logistics. A similar Indonesia pact is in its final stages. Vietnam becomes the second foreign BrahMos customer after the Philippines (2022). India's defence exports have crossed ₹21,000+ Cr and the ₹50,000 Cr FY29 target now looks conservative. BDL (warhead and propulsion), HAL and BEL benefit from every contract signed."},
    {icon:"📈",color:A.teal,   title:"FY26 Results: HAL Order Book Hits Record ₹2.54L Cr; BEL Tops ₹27,000 Cr Revenue",stat:"HAL ₹9,115 Cr PAT · May 2026",body:"The FY26 earnings season confirmed the structural story. HAL reported a record order book of ₹2.54 lakh crore (up from ₹1.89 lakh crore), ₹9,115 Cr standalone net profit (+9.1%), and guided FY27 revenue growth of 10–12% at 30–31% EBITDA margins. BEL delivered FY26 revenue of ₹27,480 Cr (+16.2%) and PAT of ₹6,048 Cr (+14.4%) on a ₹73,882 Cr order book with ~29% ROE. Execution — not order intake — is now the key variable for the sector."},
    {icon:"💥",color:A.red,    title:"Operation Epic Fury: World's Largest Air Campaign Since 2003",stat:"900 strikes · 28 Feb 2026",body:"The US-Israel joint operation against Iran on 28 February 2026 was the largest air campaign since the Iraq War. Supreme Leader Khamenei was killed. Iran retaliated with hundreds of missiles and thousands of drones across the Gulf. Global defence procurement urgency hit a post-Cold War high — and India, sitting at the centre of the Iranian theatre, is the primary regional beneficiary."},
    {icon:"🌊",color:A.orange, title:"Strait of Hormuz Under Renewed US Blockade — Traffic Disrupted Again",stat:"~20% of global oil transits here",body:"After a brief partial reopening in late June, the Strait of Hormuz is disrupted again: the US reimposed a naval blockade on Iranian ports in mid-July amid renewed strikes, and ship tracking shows a fresh drop in transits — though the US Energy Department noted ~8.5M barrels still crossed on one recent day. Roughly 20% of global oil trade transits this chokepoint. Trump has dropped his earlier demand for a 20% Hormuz transit fee. The repeated closures underscore India's maritime exposure: securing sea lanes and a growing blue-water navy keeps accelerated naval procurement — submarines, OPVs, frigates — a national-security imperative regardless of the ceasefire's fate."},
    {icon:"🇺🇦",color:A.blue,  title:"Ukraine War in Year 5: NATO Rearming at Scale",stat:"$400B in new NATO orders · 2026",body:"Russia's invasion of Ukraine, which entered its fifth year in February 2026, has forced NATO members to commit to raising defence spending to 2.5% of GDP. European rearmament is running at its fastest pace since the Cold War, and short US-brokered holiday truces over Christmas and the New Year have not produced a durable peace. This creates both direct export opportunities for India and validates the structural case for domestic defence manufacturing."},
    {icon:"🔥",color:A.red,    title:"Israel's Multi-Front Conflict: Missile Systems in Extreme Demand",stat:"Lebanon, Red Sea, Gaza truce · Dec 2026",body:"Israel's war has shifted fronts rather than ended. Gaza has been under a fragile US-brokered ceasefire since October 2025, with frequent violations and a 90-day Israeli ultimatum (issued 20 December) for Hamas to be disarmed, while fighting with Hezbollah in Lebanon has resumed (Hezbollah confirmed on 26 December that its chief of staff was killed in an Israeli strike) and the Houthis, who joined the Iran war in March, remain a Red Sea and Bab al-Mandab risk. The global demand for air-defence systems, anti-missile interceptors and C-UAS technology has never been higher. BDL, a key missile system supplier, and ZENTEC (anti-drone) are direct structural beneficiaries."},
    {icon:"🚀",color:A.green,  title:"Make in India: 75% Indigenisation Mandate — Permanent Transfer",stat:"75% domestic content target",body:"India's government has mandated 75%+ indigenisation in all new defence contracts. This permanently transfers revenue from foreign OEMs to domestic manufacturers — a structural shift with no reversal risk given cross-party political consensus. HAL, BEL, MAZDOCK, and GRSE are the primary recipients."},
    {icon:"🛡️",color:A.blue,  title:"Record ₹7.85L Cr Defence Budget (+15.2% YoY)",stat:"Capex +20.1% to ₹2.31L Cr",body:"India's FY27 defence allocation is the largest in history. Capital expenditure surged 20.1% to ₹2.31L Cr — funding Rafale Marines, Predator drones, submarines, and next-gen aircraft programmes. Customs duty relief on aircraft components and MRO materials further lowers input costs for domestic manufacturers."},
    {icon:"🌏",color:A.orange, title:"South China Sea & Taiwan Strait — Asia's Powder Keg",stat:"50% probability of crisis in 2026 — CFR",body:"The Council on Foreign Relations rates a Taiwan Strait crisis and Russia-NATO clash as 50%+ likely in 2026. India's role as the democratic counterweight to China in the Indo-Pacific makes Indian defence capability a strategic imperative for both the government and allied nations — translating into sustained, predictable procurement cycles."},
    {icon:"📡",color:A.purple, title:"Drone Warfare Revolution — C-UAV Is the Fastest-Growing Segment",stat:"Op. Sindoor emergency C-UAV procurement",body:"Ukraine, Gaza, and the Iran-Gulf conflict have validated drone warfare as the dominant near-future battlefield technology. India's Operation Sindoor triggered emergency C-UAV procurement. ZENTEC and Paras Defence are the primary domestic beneficiaries of this fast-growing, high-margin technology segment."},
    {icon:"🔭",color:A.yellow, title:"AMCA Goes Private: Bharat Forge-BEML-Data Patterns Named L1 for the ₹15,000 Cr Prototype Programme",stat:"L1 notified · 25 Dec 2026 · 5 prototypes",body:"India's fifth-generation stealth fighter will be built by private industry rather than HAL. The Aeronautical Development Agency notified a consortium led by Bharat Forge, with BEML and Data Patterns, that it was the lowest bidder to build five flying prototypes and a structural test specimen of the Advanced Medium Combat Aircraft, a project of about ₹15,000 Cr; Bharat Forge disclosed the selection on 25 December after commercial bids were opened on 7 December. The purchase order will be placed on a new company the consortium will set up, DRDO wants work to start in early January, and the first prototype is targeted for 2029. HAL failed to qualify on technical grounds, and the rival bids from Tata Advanced Systems and an L&T-led consortium with BEL and Dynamatic lost out. The read-through is mixed: Bharat Forge, BEML and Data Patterns gain a multi-decade platform role (series production, the real prize, is years away), BEL and Dynamatic miss the prime role but remain likely suppliers, and HAL loses its default position as India's only fighter builder, though its Tejas Mk1A and helicopter backlog is untouched."},
    {icon:"📊",color:A.green,  title:"India Exports Hit ₹23,622 Cr FY25 — ₹50,000 Cr by FY29",stat:"+78% in 3 years · BrahMos, Pinaka",body:"India's defence exports reached a record ₹23,622 Cr in FY25, up 78% in three years. The Indonesia BrahMos deal (₹23,000 Cr), Armenia Pinaka contracts, and NATO supply chain integration are driving the next leg. The ₹50,000 Cr FY29 target appears increasingly conservative."},
    {icon:"💡",color:A.indigo, title:"Valuation Dispersion: Shipbuilders Cheapest, Small-Cap Suppliers Richest",stat:"Universe median ~98x · 1 Jan 2027",body:"On the platform's data at the 1 January close, valuations across the 25 names range from under 30x to nearly 300x trailing earnings. The cheapest are the naval shipbuilders and the large PSUs: GRSE (about 29x), Mazagon Dock (about 31x) and HAL (about 38x), all with ROEs above 20%. The richest are small-cap suppliers priced for years of execution, such as PTC Industries (about 284x), ideaForge (about 134x) and Dynamatic (about 133x), while DCX Systems is loss-making on a trailing basis. The universe median is near 98x and the market-cap-weighted P/E is about 52x, because HAL, BEL and Solar Industries dominate the weight. High multiples are not automatically wrong in a sector with a long order pipeline, but they leave little room for the kind of guidance cut Cyient DLM delivered on 24 December. The Valuation Map shows the live figures."},    {icon:"🤝",color:A.teal,    title:"BrahMos Export Pipeline — Philippines, Vietnam, Indonesia Next",stat:"~₹6,000 Cr Vietnam · 30 May 2026",body:"The Philippines was the first BrahMos buyer ($375M, 2022, deliveries underway). The signed ~₹6,000 Cr ($629M) Vietnam deal (30 May 2026) is the breakthrough export, with Indonesia in final stages and other ASEAN and Gulf nations in discussions. India's defence exports have crossed ₹21,000+ Cr, and the ₹50,000 Cr FY29 target looks increasingly achievable. BDL, HAL and BEL are the direct beneficiaries of every export contract signed."},
    {icon:"⚡",color:A.orange,  title:"Akash-NG Cleared for Production — Domestic Air Defence Boom",stat:"DRDO Clearance · Mar 2026",body:"DRDO's clearance of the Akash Next-Generation missile system for series production is a landmark event for BEL and BDL. The Akash-NG offers double the range and triple the hit probability of Akash-1. With 72 squadrons planned for the Indian Army and Air Force, the order pipeline spans the next 8–10 years. This was a key driver missing from the original Akash thesis."},
    {icon:"🚀",color:A.green,    title:"₹2.38L Cr DAC Deals — Multi-Year Order Book Visibility",stat:"FY27 Capex ₹2.2L Cr",body:"The Defence Acquisition Council's approval of ₹2.38 lakh crore in new procurements in April 2026 gives BEL, HAL and BDL the strongest order-book visibility in a decade. Key tailwinds: QRSAM (BEL), Akash missile variants (BEL+BDL), Su-30 SLEP (HAL), medium transport aircraft (HAL), drone-killer missiles (BDL+Zen Tech), and 6 TKMS submarines (MDL). FY27 defence capex allocation is ₹2.2 lakh crore."},
    {icon:"✈️",color:A.teal,     title:"HAL Su-57 Licence Production — 5th-Gen Stealth Fighter",stat:"Apr 2026 · Technical Assessments",body:"HAL Chairman Dr DK Sunil confirmed Su-57 Felon licence production talks with Russia have advanced to on-ground inspections and technical assessments. This would make India the first foreign operator to build a 5th-gen stealth fighter. With the indigenous AMCA prototypes awarded to a Bharat Forge-led private consortium in December 2026 (HAL failed to qualify), a Su-57 licence would be HAL's main route into fifth-generation fighters, alongside Tejas Mk1A production and the Mk2."},
    {icon:"🏭",color:A.green,    title:"HAL Nashik 3rd Assembly Line — Tejas Output 24/year",stat:"Apr 2026 · Capacity Expansion",body:"HAL's third Tejas Mk1A assembly line at Nashik is now operational, scaling total production to 24 jets/year. This resolves the historic bottleneck on HAL's 83-aircraft Tejas Mk1A order. IAF has signalled intent for 100+ HLFT-42 supersonic trainers, and the Rafale DRAL joint venture (HAL-Dassault) is preparing for indigenous Rafale assembly. HAL's delivery execution — the key concern for brokerages — is finally accelerating."},
    {icon:"🎯",color:A.orange, title:"Nifty India Defence Slips Into Year-End as Profit-Taking Meets a Weak Market",stat:"Four-day slide to 29 Dec · 2026 close",body:"Defence stocks fell for four straight sessions to 29 December as investors booked profits in a weak broader market; the Nifty India Defence index dropped as much as 2.1% intraday on 29 December, to 9,555 from a 9,767 close, with HAL, BEL and BDL among the biggest losers. The Nifty 50 ended 2026 at 25,309.90, down about 3.1% and its first annual loss since 2015, as foreign investors withdrew roughly ₹1.06 lakh crore from Indian equities. Across the 25 stocks on this platform, the week from 24 December to 1 January split on company news: BEML (+6.1%), Axiscades (+5.4%) and Solar Industries (+4.9%) gained, while Cyient DLM (-29.9%) fell sharply after cutting guidance and ideaForge (-11.3%), Avantel (-8.2%), Paras Defence (-7.8%) and HAL (-5.2%) also declined. The structural drivers (a record ₹7.85 lakh crore FY27 budget, the DAC's ~₹2.12 lakh crore clearance in late October, Tejas Mk1A deliveries and a deep order pipeline) are unchanged; execution and supply chains are the swing factors into Q3 FY27 results from mid-January."},

  ];
  return(
    <div style={{padding:"24px 28px"}}>
      <div style={{background:"linear-gradient(135deg,rgba(255,69,58,0.12),rgba(10,132,255,0.1),transparent)",borderRadius:18,padding:"20px 24px",border:"1px solid rgba(255,69,58,0.3)",marginBottom:20}}>
        <div style={{display:"flex",gap:12,alignItems:"center",marginBottom:8}}><Flame size={18} color={A.red}/><p style={{fontSize:15,fontWeight:700,color:A.t1}}>The Global Security Crisis & India's Defence Investment Case</p></div>
        <p style={{fontSize:13,color:A.t2,lineHeight:1.75,maxWidth:1000}}>2026 rewrote the global security calculus, and 2027 has opened with the US and Israel resuming major strikes on Iran. That war, a fifth year of fighting in Ukraine, a reignited Lebanon front and a credible Taiwan Strait threat have together ended the 2010s' era of globalised peace. Global military spending has hit $2.65 trillion and is growing at 8.6% a year. India, sitting at the intersection of every major flashpoint, is transforming from the world's largest arms importer to a serious defence exporter. The case for Indian defence stocks rests on that shift, and here is why.</p>
      </div>
      <div className="geo-card-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
        {THESIS.map((t,i)=>(<div key={i} style={{background:A.card,borderRadius:16,padding:22,border:`1px solid ${A.sepLight}`,position:"relative",overflow:"hidden"}}><div style={{position:"absolute",top:0,left:0,right:0,height:2,background:"linear-gradient(90deg,"+t.color+",transparent)"}}/><div style={{display:"flex",alignItems:"flex-start",gap:14,marginBottom:12}}><span style={{fontSize:26,lineHeight:1}}>{t.icon}</span><div><p style={{fontSize:13,fontWeight:700,color:A.t1,marginBottom:4}}>{t.title}</p><span style={{background:"rgba(255,255,255,0.08)",color:t.color,borderRadius:6,fontSize:11,fontWeight:600,padding:"3px 9px"}}>{t.stat}</span></div></div><p style={{color:A.t2,fontSize:12,lineHeight:1.7}}>{t.body}</p></div>))}
      </div>
    </div>
  );
}

/* ═══ HEATMAP ══════════════════════════════════════════════════════════════ */
function HeatmapView({stocks}){
  const [metric,setMetric]=useState("pe");
  const metrics={pe:{label:"P/E",desc:"Price-to-Earnings",fmt:v=>v+"x",invert:false,bands:["CHEAP","FAIR","RICH"]},pb:{label:"P/B",desc:"Price-to-Book",fmt:v=>v+"x",invert:false,bands:["CHEAP","FAIR","RICH"]},roe:{label:"ROE %",desc:"Return on Equity",fmt:v=>v+"%",invert:true,bands:["STRONG","AVERAGE","WEAK"]}};
  const m=metrics[metric];
  const vals=stocks.map(s=>s[metric]).filter(v=>v!=null);
  const minV=Math.min(...vals),maxV=Math.max(...vals);
  // Bands rank each stock within the universe (thirds). A min-max scale let PTC's ~1,500x P/E push 23 of 25 names into "cheap".
  const sorted=[...vals].sort((a,b)=>a-b);
  const rank=v=>{if(sorted.length<2)return 0.5;let lo=0;while(lo<sorted.length&&sorted[lo]<v)lo++;let hi=lo;while(hi<sorted.length&&sorted[hi]===v)hi++;return((lo+hi-1)/2)/(sorted.length-1);};
  const heatOf=v=>m.invert?1-rank(v):rank(v);
  const getColor=v=>{const heat=heatOf(v);if(heat<0.33)return A.green;if(heat<0.66)return A.orange;return A.red;};
  const getLabel=v=>{const heat=heatOf(v);return m.bands[heat<0.33?0:heat<0.66?1:2];};
  const peRows=stocks.filter(s=>s.pe!=null&&s.pe>0).sort((a,b)=>a.pe-b.pe);
  const peMed=peRows.length?(peRows.length%2?peRows[(peRows.length-1)/2].pe:+((peRows[peRows.length/2-1].pe+peRows[peRows.length/2].pe)/2).toFixed(1)):null;
  const peAgg=peRows.length?+(peRows.reduce((t,s)=>t+s.mc,0)/peRows.reduce((t,s)=>t+s.mc/s.pe,0)).toFixed(1):null;
  const peNM=stocks.filter(s=>s.pe==null).map(s=>s.ticker);
  const fxPE=s=>s.ticker+" ("+s.pe+"x)";
  return(
    <div style={{padding:"24px 28px"}}>
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20,flexWrap:"wrap"}}>
        <p style={{fontSize:13,fontWeight:600,color:A.t1}}>Valuation Heatmap</p>
        <div className="heatmap-tabs" style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {Object.entries(metrics).map(([k,v])=>(<button key={k} onClick={()=>setMetric(k)} style={{padding:"6px 14px",borderRadius:20,border:`1px solid ${metric===k?A.blue:A.sep}`,background:metric===k?"rgba(10,132,255,0.15)":"transparent",color:metric===k?A.blue:A.t3,fontSize:12,cursor:"pointer",fontWeight:metric===k?600:400,whiteSpace:"nowrap"}}>{v.label}</button>))}
        </div>
        <div style={{marginLeft:"auto",display:"flex",gap:14,alignItems:"center"}}>
          {[{c:A.green,l:m.bands[0]},{c:A.orange,l:m.bands[1]},{c:A.red,l:m.bands[2]}].map(l=>({...l,l:l.l.charAt(0)+l.l.slice(1).toLowerCase()})).map(({c,l})=>(<div key={l} style={{display:"flex",alignItems:"center",gap:6}}><span style={{width:10,height:10,borderRadius:2,background:c,display:"inline-block"}}/><span style={{fontSize:11,color:A.t3}}>{l}</span></div>))}
        </div>
      </div>
      <div className="heatmap-grid" style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:14,marginBottom:18}}>
        {stocks.map(s=>{const v=s[metric];const isNA=v==null;const c=isNA?A.t4:getColor(v);const lbl=isNA?"NM":getLabel(v);return(<div key={s.ticker} style={{background:A.card,borderRadius:16,padding:20,border:`1px solid ${A.sepLight}`,position:"relative",overflow:"hidden"}}><div style={{position:"absolute",inset:0,background:"radial-gradient(circle at 80% 20%,"+c+"22 0%,transparent 60%)",pointerEvents:"none"}}/><div style={{display:"flex",justifyContent:"space-between",marginBottom:12}} className="heatmap-card-inner"><span style={{color:A.blue,fontSize:13,fontWeight:700,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:"55%"}}>{s.ticker}</span><span style={{background:c+"22",color:c,borderRadius:6,fontSize:10,fontWeight:700,padding:"3px 8px",flexShrink:0}}>{lbl}</span></div><p className="heatmap-val" style={{color:c,fontSize:34,fontWeight:800,letterSpacing:"-0.03em",lineHeight:1,marginBottom:6}}>{isNA?"NM":m.fmt(v)}</p><p style={{color:A.t3,fontSize:11,marginBottom:12}}>{isNA?"Loss-making (TTM)":m.desc}</p><div style={{height:4,background:A.sep,borderRadius:2,marginBottom:4}}><div style={{width:""+(isNA?0:Math.max(4,rank(v)*100))+"%",height:"100%",background:c,borderRadius:2}}/></div><div style={{display:"flex",justifyContent:"space-between"}}><span style={{fontSize:10,color:A.t4}}>{m.fmt(minV)}</span><span style={{fontSize:10,color:A.t4}}>{m.fmt(maxV)}</span></div></div>);})}
      </div>
      {metric==="pe"&&(<div style={{background:A.card,borderRadius:14,padding:"16px 20px",border:`1px solid ${A.sepLight}`,display:"flex",gap:12,alignItems:"flex-start"}}><Info size={16} color={A.blue} style={{marginTop:1,flexShrink:0}}/><p style={{fontSize:13,color:A.t2,lineHeight:1.65}}><span style={{color:A.t1,fontWeight:600}}>Universe median P/E: {peMed}x</span> (market-cap weighted: {peAgg}x, since HAL and BEL dominate the weight). Cheapest on earnings: {peRows.slice(0,3).map(fxPE).join(", ")}. Richest: {peRows.slice(-3).reverse().map(fxPE).join(", ")}, which price in aggressive execution and leave little margin of safety.{peNM.length?" "+peNM.join(" and ")+(peNM.length>1?" are":" is")+" loss-making on a trailing basis (P/E not meaningful).":""} Bands rank each stock within this 25-stock universe, and multiples move with the live price between results.</p></div>)}
    </div>
  );
}

/* ═══ CONSENSUS ════════════════════════════════════════════════════════════ */
function ConsensusView({stocks,consensus,aiStatus}){
  return(
    <div style={{padding:"24px 28px"}}>
      <div className="consensus-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:14}}>
        {stocks.map(s=>{
          const c=(consensus||CONSENSUS_STATIC)[s.ticker];if(!c)return null;
          const total=c.buy+c.hold+c.sell;
          const upside=((c.target-s.px)/s.px)*100;
          const rec=c.buy/total>0.6?"BUY":c.sell/total>0.4?"SELL":"HOLD";
          const recColor=rec==="BUY"?A.green:rec==="SELL"?A.red:A.orange;
          return(
            <div key={s.ticker} style={{background:A.card,borderRadius:16,padding:20,border:`1px solid ${A.sepLight}`}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14}}><div><p style={{color:A.blue,fontSize:14,fontWeight:700,marginBottom:2}}>{s.ticker}</p><p style={{color:A.t3,fontSize:11}}>{s.name}</p></div><span style={{background:recColor+"22",color:recColor,border:"1px solid "+recColor+"44",borderRadius:8,fontSize:11,fontWeight:700,padding:"4px 10px"}}>{rec}</span></div>
              <div style={{marginBottom:14}}>{[{l:"Buy",n:c.buy,c:A.green},{l:"Hold",n:c.hold,c:A.orange},{l:"Sell",n:c.sell,c:A.red}].map(({l,n,c:col})=>(<div key={l} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}><span style={{fontSize:11,color:A.t3,minWidth:28}}>{l}</span><div style={{flex:1,height:5,background:A.sep,borderRadius:3}}><div style={{width:""+(n/total*100)+"%",height:"100%",background:col,borderRadius:3}}/></div><span style={{fontSize:11,color:A.t2,minWidth:18,textAlign:"right"}}>{n}</span></div>))}</div>
              <div style={{background:A.bg2,borderRadius:10,padding:"12px 14px",marginBottom:12}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}><span style={{fontSize:11,color:A.t3}}>Current</span><span style={{fontSize:13,color:A.t1,fontWeight:600}}>{money(s.px)}</span></div>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}><span style={{fontSize:11,color:A.t3}}>Median Target</span><span style={{fontSize:13,color:A.teal,fontWeight:600}}>{money(c.target)}</span></div>
                <div style={{display:"flex",justifyContent:"space-between"}}><span style={{fontSize:11,color:A.t3}}>Potential Upside</span><span style={{fontSize:13,color:upside>0?A.green:A.red,fontWeight:700}}>{pct(upside)}</span></div>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><span style={{fontSize:11,color:A.t4}}>{total} analysts</span><div style={{display:"flex",gap:3}}>{c.brokers.slice(0,3).map(b=>(<span key={b} style={{fontSize:9,color:A.t4,background:A.card2,border:"1px solid "+A.sep,borderRadius:4,padding:"1px 5px"}}>{b}</span>))}</div></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══ NEWS ═════════════════════════════════════════════════════════════════ */
function NewsView(){
  const [catF,setCatF]=useState("All");
  const [tickerF,setTickerF]=useState("All");
  const [iranF,setIranF]=useState(false);
  const [liveNews,setLiveNews]=useState([]);
  const [newsStatus,setNewsStatus]=useState("loading");
  const cats=["All","GEOPO","ORDER","DEAL","BROKER","POLICY","BUDGET","MARKET","RESULTS","EXPORTS"];
  const catColors={GEOPO:A.red,ORDER:A.blue,DEAL:A.green,BROKER:A.purple,POLICY:A.orange,BUDGET:A.yellow,MARKET:A.teal,RESULTS:A.green,EXPORTS:A.teal};
  const tickers=["All",...STOCKS.map(s=>s.ticker),"SECTOR"]; // ticker list is static (fine)

  useEffect(()=>{
    async function fetchNews(){
      try{
        const res=await fetch("/api/news");
        const data=await res.json();
        if(data.ok&&data.articles?.length){
          setLiveNews(data.articles);
          setNewsStatus("live");
        }else{
          setNewsStatus("static");
        }
      }catch{
        setNewsStatus("static");
      }
    }
    fetchNews();
    // Refresh every 60 minutes
    const id=setInterval(fetchNews,60*60*1000);
    return()=>clearInterval(id);
  },[]);

  // Merge: live articles first, then static fallback for anything not covered
  // Static items are curated highlights plus an archive. With live news available, archive items older than 90 days are hidden so the
  // feed never mixes stale headlines into current coverage; without live news everything shows, newest first.
  const MON={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};
  const newsTime=n=>{const m=/^(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})$/.exec((n.date||"").trim());return m?Date.UTC(+m[3],MON[m[2]]??0,+m[1]):0;};
  const cutoff=Date.now()-90*864e5;
  const staticNews=NEWS.filter(n=>!liveNews.some(l=>l.headline.slice(0,30)===n.headline.slice(0,30))).filter(n=>!liveNews.length||newsTime(n)>=cutoff).sort((a,b)=>newsTime(b)-newsTime(a));
  const allNews=[...liveNews,...staticNews];
  // US-Iran theme: anything on the war, Hormuz, the Gulf, Israel or oil, live or curated.
  const IRAN_RX=/\biran|tehran|hormuz|irgc|khamenei|epic fury|west asia|persian gulf|gulf of oman|tanker|israel|brent|crude oil/i;
  const isIran=n=>IRAN_RX.test((n.headline||"")+" "+(n.body||""));
  const iranCount=allNews.filter(isIran).length;
  const filtered=allNews.filter(n=>(catF==="All"||n.cat===catF)&&(tickerF==="All"||n.tickers.includes(tickerF))&&(!iranF||isIran(n)));
  return(
    <div style={{padding:"24px 28px"}}>
      <div style={{background:A.card,borderRadius:14,padding:"14px 18px",border:`1px solid ${A.sepLight}`,marginBottom:16}}>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10}}>
          <button onClick={()=>setIranF(!iranF)} title="Show only coverage of the US-Iran war, Hormuz, the Gulf and oil" style={{padding:"4px 12px",borderRadius:20,border:"1px solid "+(iranF?A.red:"rgba(255,69,58,0.45)"),background:iranF?"rgba(255,69,58,0.18)":"transparent",color:A.red,fontSize:11,cursor:"pointer",fontWeight:700}}>🔥 US-IRAN ({iranCount})</button>
          {cats.map(c=>(<button key={c} onClick={()=>setCatF(c)} style={{padding:"4px 12px",borderRadius:20,border:"1px solid "+(catF===c?(catColors[c]||A.blue):A.sep),background:catF===c?((catColors[c]||A.blue)+"22"):"transparent",color:catF===c?(catColors[c]||A.blue):A.t3,fontSize:11,cursor:"pointer",fontWeight:catF===c?600:400}}>{c}</button>))}
        </div>
        <div style={{display:"flex",gap:5,flexWrap:"wrap",alignItems:"center"}}>
          <span style={{fontSize:11,color:A.t4,marginRight:4}}>Stock filter:</span>
          {tickers.map(t=>(<button key={t} onClick={()=>setTickerF(t)} style={{padding:"3px 10px",borderRadius:20,border:"1px solid "+(tickerF===t?A.blue:A.sep),background:tickerF===t?"rgba(10,132,255,0.15)":"transparent",color:tickerF===t?A.blue:A.t3,fontSize:10,cursor:"pointer"}}>{t}</button>))}
        </div>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
        <p style={{fontSize:12,color:A.t4}}>{filtered.length} articles · 
          
Sources: Google News, Economic Times, Business Standard, BSE Filings, Moneycontrol
        </p>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {filtered.map(n=>{
          const catColor=catColors[n.cat]||A.blue;
          return(
            <div key={n.id} style={{background:A.card,borderRadius:14,padding:"16px 20px",border:"1px solid "+(n.hot?"rgba(255,69,58,0.35)":A.sepLight),borderLeft:"3px solid "+(n.hot?A.red:catColor)}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div style={{flex:1,paddingRight:16}}>
                  <div style={{display:"flex",gap:7,alignItems:"center",marginBottom:8,flexWrap:"wrap"}}>
                    {n.hot&&<span style={{background:"rgba(255,69,58,0.18)",color:A.red,border:"1px solid rgba(255,69,58,0.4)",borderRadius:5,fontSize:9,fontWeight:700,padding:"2px 7px",letterSpacing:"0.05em"}}>HOT</span>}
                    <span style={{background:catColor+"22",color:catColor,borderRadius:5,fontSize:10,fontWeight:700,padding:"2px 8px"}}>{n.cat}</span>
                    <ImpactTag impact={n.impact}/>
                    <span style={{fontSize:11,color:A.t4}}>{n.date}</span>
                    <span style={{fontSize:11,color:A.t4}}>· {n.source}</span>
                  </div>
                  <p style={{color:A.t1,fontSize:14,fontWeight:600,lineHeight:1.4,marginBottom:8}}>{n.headline}</p>
                  {(()=>{
                    // Google News RSS descriptions are often just "Headline Source" — skip if duplicate
                    const b=(n.body||"").trim();
                    const h=(n.headline||"").trim();
                    // Similarity check: body starts with headline, or body is mostly overlap
                    const clean=b.replace(h,"").replace(n.source||"","").trim();
                    if(!clean||clean.length<30){
                      // Body adds nothing — show nothing (headline + source already shown above)
                      return null;
                    }
                    return <p style={{color:A.t2,fontSize:12,lineHeight:1.65,marginBottom:4}}>{b}</p>;
                  })()}
                </div>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:10}}>
                <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                  {n.tickers.map(t=>(<span key={t} style={{background:"rgba(10,132,255,0.1)",color:A.blue,borderRadius:5,fontSize:10,fontWeight:600,padding:"2px 7px"}}>{t}</span>))}
                  {n.live&&<span style={{background:"rgba(48,209,88,0.1)",color:A.green,borderRadius:5,fontSize:9,fontWeight:700,padding:"2px 7px",letterSpacing:"0.04em"}}>LIVE</span>}
                </div>
                {n.url&&n.url!=="undefined"&&n.url!=="#"&&<a href={n.url} target="_blank" rel="noopener noreferrer" style={{color:A.blue,fontSize:11,fontWeight:500,textDecoration:"none",display:"flex",alignItems:"center",gap:3,flexShrink:0}}>Read full article →</a>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══ GEO ══════════════════════════════════════════════════════════════════ */
const GEO_MON={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};
// Latest "D Mon YYYY" or "Mon YYYY" in a card date ("28 Feb – 21 Apr 2026" sorts as 21 Apr); undated cards sort last.
const geoTime=e=>{const m=[...String(e.date||"").matchAll(/(?:(\d{1,2})\s+)?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})/g)].pop();return m?Date.UTC(+m[3],GEO_MON[m[2]],m[1]?+m[1]:1):0;};
// Reviewed cards lead. AI cards (from /api/ai-geo) are added only when they cover something the
// reviewed set does not, and are badged: their wording is generated, not checked.
const geoWords=t=>String(t||"").toLowerCase().replace(/[^a-z0-9 ]/g," ").split(/\s+/).filter(w=>w.length>3);
function geoMerged(aiCards,reviewed){
  const curated=[...reviewed];
  const seen=curated.map(c=>new Set(geoWords(c.title)));
  const extras=(aiCards||[]).filter(e=>{const w=geoWords(e.title);return w.length&&!seen.some(S=>{const hit=w.filter(x=>S.has(x)).length;return hit>=3||hit/w.length>=0.5;});}).map((e,i)=>({...e,id:"ai"+i,ai:true,tickers:e.tickers||[]}));
  return [...curated,...extras].sort((a,b)=>geoTime(b)-geoTime(a));
}
function GeoView({geoCards,geoAiStatus}){
  const [liveGeo,setLiveGeo]=useState([]);
  const [geoStatus,setGeoStatus]=useState("loading");

  useEffect(()=>{
    async function fetchGeo(){
      try{
        const res=await fetch("/api/news");
        const data=await res.json();
        if(data.ok&&data.articles){
          const geo=data.articles.filter(a=>a.cat==="GEOPO"||
            /iran|ukraine|russia|taiwan|china|pakistan|border|conflict|war|strike|missile|nuclear/i.test(a.headline));
          setLiveGeo(geo.slice(0,8));
          setGeoStatus("live");
        }else{
          setGeoStatus("static");
        }
      }catch{
        setGeoStatus("static");
      }
    }
    fetchGeo();
    const id=setInterval(fetchGeo,60*60*1000);
    return()=>clearInterval(id);
  },[]);
  const colorFromType=t=>({red:A.red,orange:A.orange,blue:A.blue,green:A.green,teal:A.teal,yellow:A.yellow}[t]||A.t3);
  const GEO_STATIC=[
    {id:109,impact:"ACTIVE WAR",score:9,region:"Commodities",color:A.red,date:"9 Sep 2026",hot:true,
     title:"Brent Crosses $100 for First Time Since July as US Destroys IRGC Oil Tankers",
     detail:"A milestone in the war's energy shock: on 9 Sep Brent crossed $100/bbl for the first time since July (~$100.19-100.96), and by that day's close had surged further — WTI +6.7% to $102.48, Brent +6.3% to $107.63 — its highest since May. The trigger was 8 Sep US CENTCOM strikes that destroyed five IRGC oil tankers in the Strait of Hormuz (retaliation for an attempted attack on a US aircraft carrier), after which the IRGC warned all tankers to evacuate Kuwaiti and Bahraini waters. Iran retaliated with missile attacks on US forces in Jordan, and Houthi strikes injured 70+ at Saudi energy facilities. Sec of State Rubio vowed continued strikes on Iranian tankers. Oil was up >18% in September at this point; Goldman flagged $120+ risk. A textbook war-premium repricing that cascaded into inflation and rate expectations worldwide.",
     tickers:["SOLARINDS","BDL","MAZDOCK","COCHINSHIP","HAL"]},
    {id:110,impact:"HAWKISH",score:7,region:"Global Macro",color:A.orange,date:"16 Sep 2026",hot:false,
     title:"Fed Hikes 25bp to 3.75-4% — First Increase Since 2023 — on Oil-Driven Inflation",
     detail:"The crude spike flowed straight through to monetary policy: on 16 Sep the Federal Reserve raised the federal funds rate 25bp to 3.75-4% in a unanimous 12-0 vote, its first hike since 2023, explicitly to combat inflation driven by spiralling oil prices. Chair Kevin Warsh said inflation had been 'too high for too long'; the dot plot signalled another hike possible in December (year-end 4.1-4.4%), a higher-for-longer stance. The US 10-year Treasury yield touched the psychologically key 5% level around the decision before easing to ~4.93% as oil pulled back. For India, a hawkish Fed plus ~$104 Brent pressures the rupee (~88/dollar), FPI flows and the RBI's own policy runway — a macro headwind that sits alongside, but does not derail, the domestic defence-spending thesis.",
     tickers:["SECTOR"]},
    {id:108,impact:"BULLISH",score:8,region:"India",color:A.green,date:"12 Dec 2026",hot:true,
     title:"BEL's ₹30,000 Cr QRSAM Order Still Pending After DRDO Hands Over the Licences",
     detail:"The ~₹30,000 Cr QRSAM (Quick Reaction Surface-to-Air Missile) order, the largest pending domestic award, is still unsigned as of December 2026. DRDO handed BEL the QRSAM and Pralay technology licences on 12 December, a step toward production, and BEL cites documentation complexity for the delay; Motilal Oswal had expected the award within weeks back in July. Once placed, contracts should cascade to BDL (missiles), Astra Microwave (TR modules, EW subsystems) and Apollo Micro Systems (on-board computers, navigation).",
     tickers:["BEL","BDL","ASTRAMICRO","APOLLOMICRO"]},
    {id:107,impact:"BULLISH",score:9,region:"India",color:A.green,date:"3 Jul 2026",hot:true,
     title:"DAC Clears ₹52,000 Cr — FY26 Approvals ~₹3.3 Lakh Cr, Nearly 2x Annual Outlay",
     detail:"The Defence Acquisition Council (chaired by Rajnath Singh) approved fresh capital-acquisition proposals worth ~₹52,000 crore on 3 July, with a further ~₹79,000 crore of clearances referenced by brokerages — spanning air-defence layering, unmanned/ISR, missiles, electronics and shipbuilding under 'Buy and Make'. Motilal Oswal notes FY26 YTD defence capital approvals now total ~₹3.3 lakh crore, nearly double the ~₹1.8 lakh crore annual outlay. The Nifty India Defence index rose, with BDL, BEML, Cochin Shipyard and Paras up >2%. Brokers reiterated Buy on BEL, HAL, BDL (targets ₹500 / ₹5,800 / ₹2,000) and named Astra Microwave and Solar among preferred picks. Focus shifts to AoN-to-contract conversion and execution.",
     tickers:["BEL","HAL","BDL","BEML","COCHINSHIP","PARAS"]},
    {id:106,impact:"BULLISH",score:8,region:"India",color:A.green,date:"17 Jun 2026",hot:true,
     title:"Record FY26 Defence Production ₹1.78 Lakh Cr — Sector Hits Fresh Highs",
     detail:"India's domestic defence production hit a record ₹1.78 lakh crore in FY26, lifting the Nifty India Defence index ~3% to a fresh high near 9,400 on 17 June (17 of 19 constituents higher): Paras Defence +14%, MTAR +7.6%, Astra Microwave +5.2%, Data Patterns +4.9%, BDL +4.5%. Falling crude (Brent below $80 on the US–Iran peace progress) and the Nifty crossing 24,000 amplified the move. Record production alongside record order books reinforces the structural growth runway.",
     tickers:["PARAS","MTAR","ASTRAMICRO","DATAPATTNS","BDL","HAL"]},
    {id:104,impact:"BULLISH",score:9,region:"India",color:A.blue,date:"9 Jun 2026",hot:true,
     title:"P-75I Stealth Submarine Programme Cleared — ~₹70,000 Cr Navy Order Next",
     detail:"The Ministry of Finance has approved the P-75I stealth submarine programme, leaving only CCS sign-off before official contracting of the long-awaited ~₹70,000 Cr Navy order. Mazagon Dock — which has just delivered the 6th and final P-17A stealth frigate — is the front-runner, which would add multi-decade visibility on top of its Scorpène (P-75) line. The single largest pending naval contract in India.",
     tickers:["MAZDOCK","GRSE","BEL"]},
    {id:101,impact:"BULLISH",score:9,region:"Indo-Pacific",color:A.green,date:"30 May 2026",hot:true,
     title:"India–Vietnam BrahMos Deal Signed: ~₹6,000 Cr Export at Shangri-La",
     detail:"At the Shangri-La Dialogue in Singapore on 30 May 2026, Defence Secretary Rajesh Kumar Singh confirmed India has signed a BrahMos supersonic cruise missile export deal with Vietnam, ~₹6,000 Cr (~$629M) for the Block-3 variant (290–300 km), with training and logistics. An Indonesia pact is in its final stages. Vietnam is the second foreign BrahMos buyer after the Philippines (2022). Direct positive for BDL (warhead/propulsion), HAL and BEL; India's defence exports have crossed ₹21,000+ Cr toward the ₹50,000 Cr FY29 target.",
     tickers:["BDL","HAL","BEL"]},
    {id:102,impact:"BULLISH",score:8,region:"India",color:A.green,date:"May 2026",hot:false,
     title:"FY26 Results: HAL Order Book Record ₹2.54L Cr; BEL Tops ₹27,000 Cr Revenue",
     detail:"The FY26 earnings season confirmed the structural story. HAL posted a record order book of ₹2.54 lakh crore (up from ₹1.89L Cr) with ₹9,115 Cr standalone net profit (+9.1%) and guided FY27 to 10–12% revenue growth at 30–31% EBITDA margins. BEL delivered FY26 revenue of ₹27,480 Cr (+16.2%) and PAT of ₹6,048 Cr (+14.4%) on a ₹73,882 Cr order book with ~29% ROE. Execution — not order intake — is now the key variable.",
     tickers:["HAL","BEL"]},
    {id:103,impact:"RENEWED WAR",score:9,region:"Middle East",color:A.red,date:"2 Jan 2027",hot:true,
     title:"US and Israel Resume Major Strikes on Iran; Tehran Fires at Israel and Gulf States",
     detail:"The war's three-month lull ended late on 1 January (US time). CENTCOM says major combat operations against the IRGC are ongoing after it dropped a GBU-43 ‘Mother of All Bombs’ on an IRGC-used island and destroyers fired Tomahawks; the IDF says more than 200 Israeli aircraft took part, Iran's Red Crescent reports strikes in at least 27 provinces, the IAEA says Iran reported attacks on Fordow with no rise in off-site radiation, and Iranian state TV confirmed the death of Saeed Jalili. Israeli and US officials say Supreme Leader Mojtaba Khamenei was targeted; Trump rates the odds that he was killed at ‘50-50, maybe 70-30’, which is unconfirmed. Iran has fired missiles and drones at Israel and at targets in Saudi Arabia, the UAE, Qatar, Kuwait and Jordan: Saudi Arabia intercepted five ballistic missiles aimed at Al-Kharj, drones hit the US embassies in Riyadh and Baghdad, and IRGC claims against Bahrain and Oman are unverified. Interception debris killed an Indian national in Dubai, and the IRGC says tankers may not dock at Gulf terminals from 13:30 GMT on 2 January. Trump says the campaign is ‘not finished by a long shot’ and threatens Iran's power plants if Gulf energy sites are hit; Saudi Arabia wants Qatar-Pakistan mediation back and Iran has asked for an emergency UN Security Council meeting. For Indian defence the direct channels are air and missile defence (BEL, BDL, Astra Microwave, Data Patterns, Apollo Micro), counter-drone (Zen, Paras, ideaForge), munitions (Solar, Premier, Bharat Forge) and maritime security (Mazagon, GRSE, Cochin); BEL, BDL and DCX carry Israel-linked supply-chain risk, and the domestic pipeline (QRSAM, Tejas Mk1A, DAC clearances) does not depend on the war's path.",
     tickers:["BEL","BDL","MAZDOCK","GRSE","SOLARINDS","ZENTEC"]},
    {id:112,impact:"OIL SHOCK",score:8,region:"Commodities",color:A.orange,date:"2 Jan 2027",hot:true,
     title:"Oil Reprices for War: Brent $90, WTI Up 8% Over the Weekend, $100 in Play",
     detail:"Brent settled at $90.33 on 31 December, up 7.1% on the day and about 48% over 2026, its biggest annual gain since 2021, and WTI rose nearly 8% in weekend trading on IG after the strikes. Phillip Nova and Eurasia Group see $100 as possible when futures reopen, Sparta says the scale of Iran's retaliation will decide the move, Kpler warns that further attacks would lift shipping risk premiums and freight, and Gulf supplies, though back near pre-war levels, sit on global inventories that have not recovered. The IRGC's ban on tankers docking at Gulf terminals and Trump's threat against Iran's power plants if energy sites are hit make Gulf infrastructure the swing factor. For India, dearer crude widens the import bill, pressures the rupee and complicates an inflation outlook with CPI at 6.17% and the repo rate at 6.00%, a headwind for broad-market multiples. Defence demand is capex and policy driven and largely insensitive to oil and rates, which is why the sector held up on the first day of the war in March 2026.",
     tickers:["SECTOR"]},
    {id:111,impact:"TANKER WAR",score:6,region:"Middle East",color:A.orange,date:"31 Dec 2026",hot:false,
     title:"Before the Strikes: Mine Claims, a Tanker War and an Unanswered US Offer",
     detail:"The days before the escalation set it up. On 31 December Trump said no new strike was imminent but that Iran was misbehaving, and Brent jumped more than 5% on reports of renewed strikes; Iranian forces claimed that tankers caught fire after hitting their mines in Hormuz (unverified); and a US offer of direct talks, sent by Vice President JD Vance and co-signed by Treasury Secretary Scott Bessent, went unanswered as Tehran restated seven conditions (including an end to the fighting and the naval blockade, oil-sanctions relief and frozen assets). December was the most damaging month for shipping since the war began: a drone strike on the MV Ocean Freedom on 28 December killed Indian seafarer Tudar Bellarmine Fernando (India's MEA condemned it), and IMO figures put attacks on merchant ships across the region at 187, with 33 seafarer deaths.",
     tickers:["MAZDOCK","GRSE","COCHINSHIP","BEL","BDL"]},
    {id:1,impact:"BULLISH",score:10,region:"Europe",color:A.green,date:"21 Apr 2026",hot:true,
     title:"Rajnath Singh in Germany — €5B Submarine Deal on Table with TKMS–MDL",
     detail:"Defence Minister Rajnath Singh began a three-day Germany visit on 21 Apr 2026. ThyssenKrupp Marine Systems (TKMS) and Mazagon Dock Shipbuilders (MDL) are finalising a €5 billion inter-governmental deal for 6 stealth submarines under Project P-75I. A Defence Industrial Cooperation Roadmap and Eurodrone MALE UAV collaboration are also expected. This is the first Indian Defence Minister visit to Germany in 7 years.",
     tickers:["MAZDOCK","BEL","BDL"]},
    {id:3,impact:"BULLISH",score:9,region:"India",color:A.green,date:"Apr 2026",hot:true,
     title:"DAC Approves ₹2.38L Cr Defence Deals — BEL, HAL, BDL Primary Beneficiaries",
     detail:"India's Defence Acquisition Council approved ₹2.38 lakh crore in new deals in April 2026, set to fuel multi-year growth for BEL, HAL, BDL. Key programmes: QRSAM (BEL-led), Akash missile variants, Su-30 service life extension (HAL), medium transport aircraft orders, surface-to-air missiles (BDL). Brokers stayed constructive into FY26 results — CLSA Outperform on HAL; consensus targets now HAL ~₹5,300, BEL ~₹480, BDL ~₹1,400.",
     tickers:["BEL","HAL","BDL"]},
    {id:4,impact:"LT BULL",score:9,region:"India",color:A.teal,date:"Apr 2026",hot:true,
     title:"HAL–Russia Su-57 Licence Production Talks Advance — Technical Assessments Underway",
     detail:"HAL Chairman Dr DK Sunil confirmed Su-57 Felon licence production talks with Russia have advanced to on-ground inspections and technical assessments. This positions India to become the first foreign operator of a 5th-gen stealth fighter programme. Simultaneously, Moscow greenlit sale of R-37M ultra-long-range air-to-air missiles (~400 km range) to India — game-changer for IAF Su-30MKI fleet.",
     tickers:["HAL"]},
    {id:5,impact:"BULLISH",score:8,region:"India",color:A.green,date:"Apr 2026",hot:true,
     title:"HAL Nashik: 3rd Tejas Mk1A Assembly Line Operational — Output Scaling to 24/year",
     detail:"HAL launched its third assembly line for Tejas Mk1A at the Nashik facility. This major capacity expansion scales total production to 24 jets annually, addressing long-standing delivery delay concerns. IAF has also signalled intent for 100+ HLFT-42 supersonic trainers. Combined with Rafale DRAL JV assembly and AMCA programme, India's aerospace manufacturing ecosystem is in unprecedented expansion.",
     tickers:["HAL","BEL","DATAPATTNS"]},
    {id:7,impact:"BULLISH",score:9,region:"India",color:A.green,date:"Apr 2026",hot:false,
     title:"Indian Navy Drone Killer Missile — IR-Guided 7km Range, Industry RFP Out",
     detail:"Indian Army published detailed specifications for a fire-and-forget, IR-guided anti-drone missile with 7km minimum range and 90%+ single-shot kill probability. BDL, BEL, Solar Industries, and Zen Technologies are primary contenders. DRDO also readying 100kW DURGA-II high-power laser weapon for ship-borne trials on stealth destroyers — India's first directed energy weapon.",
     tickers:["BDL","BEL","SOLARINDS","ZENTEC"]},
    {id:8,impact:"BULLISH",score:8,region:"India",color:A.green,date:"10 Mar 2026",hot:false,
     title:"Indonesia BrahMos $375M Deal — Philippines, Vietnam Next in Pipeline",
     detail:"The Philippines was India's first BrahMos buyer ($375M, 2022). The signed ~₹6,000 Cr ($629M) Vietnam deal (May 2026) is the breakthrough export, with Indonesia in final stages and other ASEAN/Gulf nations in discussions. India's ₹50,000 Cr FY29 export target looks increasingly achievable. BDL (warhead/propulsion), HAL and BEL (guidance) are direct beneficiaries.",
     tickers:["BDL","HAL","BEL"]},
    {id:9,impact:"BULLISH",score:10,region:"India",color:A.green,date:"1 Feb 2026",hot:false,
     title:"India FY27 Defence Budget ₹7.85L Cr (+15.2%) — Largest Ever",
     detail:"Record defence allocation with 20.1% capex surge to ₹2.31L Cr. Funds Rafale-M, Predator UAVs, P-75I submarines, AMCA, and modernisation across all three services. Government signalling long-term intent to raise spending to 2.5% of GDP — NATO-equivalent levels. FY27 capital outlay expected at ₹2.2L Cr.",
     tickers:["HAL","BEL","MAZDOCK","BDL","GRSE"]},
    {id:10,impact:"LT BULL",score:8,region:"India",color:A.teal,date:"25 Dec 2026",hot:true,
     title:"AMCA Stealth Fighter: Bharat Forge-BEML-Data Patterns Named L1 for Prototypes; HAL Out",
     detail:"India's fifth-generation Advanced Medium Combat Aircraft will be built by private industry for the first time. On 25 December Bharat Forge disclosed that the Aeronautical Development Agency had notified its consortium with BEML and Data Patterns as the lowest bidder for the ~₹15,000 Cr contract to build five flying prototypes and a structural test specimen; the purchase order goes to a new consortium company, and the first prototype is targeted for 2029. HAL failed to qualify on technical grounds, while Tata Advanced Systems and an L&T-led consortium with BEL and Dynamatic lost out. Series production, the larger prize, is years away, and HAL's Tejas Mk1A and Mk2 lines continue alongside.",
     tickers:["BHARATFORG","BEML","DATAPATTNS","HAL"]},
    {id:11,impact:"YEAR 4",score:7,region:"Eastern Europe",color:A.blue,date:"24 Feb 2026",hot:false,
     title:"Russia-Ukraine War Enters Year 5: NATO €400B Rearmament Accelerating",
     detail:"Russia-Ukraine conflict entered Year 5 on its fourth anniversary. NATO committed €400B in new defence orders. Europe's rearmament is the fastest since the Cold War. India's defence exports are entering NATO supply chains — 155mm shells (Solar Industries, Sunita Tools), BrahMos components, and dual-use parts in active procurement. Trump's $1.5T defence budget (+40% YoY) — largest US military expansion since WWII.",
     tickers:["SECTOR","SOLARINDS","BDL","HAL"]},
  ];

  return(
    <div style={{padding:"24px 28px"}}>
      <IranTracker/>
      <div style={{background:"linear-gradient(90deg,rgba(255,69,58,0.1),transparent)",borderRadius:14,padding:"14px 20px",border:"1px solid rgba(255,69,58,0.25)",marginBottom:18,display:"flex",gap:12,alignItems:"center"}}>
        <Flame size={15} color={A.red}/>
        <p style={{fontSize:13,color:A.t2}}><span style={{color:A.t1,fontWeight:600}}>4 simultaneous active conflicts</span> as of 2 Jan 2027, US-Iran war (the US and Israel resumed major strikes late on 1 January and Iran is firing at Israel and at targets across the Gulf, Jordan and Iraq; Brent settled at $90.33 on 31 December and WTI rose about 8% in weekend trading), Russia-Ukraine Year 5 (short holiday truces, no durable peace), Israel-Hezbollah (Lebanon front reignited while Gaza holds a fragile ceasefire), South China Sea escalation. Global military spending at $2.65 trillion and growing at 8.6% CAGR. India sits at the intersection of every major flashpoint.</p>
      </div>
      {liveGeo.length>0&&(
        <div style={{background:A.card,borderRadius:14,padding:"14px 18px",border:"1px solid rgba(48,209,88,0.2)",marginBottom:16}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}>
            <span style={{color:A.green,fontSize:11,fontWeight:700,letterSpacing:"0.05em"}}>📡 LIVE GEOPOLITICAL UPDATES</span>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:7}}>
            {liveGeo.map((n,i)=>(
              <div key={i} style={{display:"flex",gap:10,alignItems:"flex-start",padding:"8px 0",borderBottom:i<liveGeo.length-1?"1px solid "+A.sepLight:"none"}}>
                <span style={{color:A.red,fontSize:9,fontWeight:700,padding:"2px 6px",background:"rgba(255,69,58,0.12)",borderRadius:4,flexShrink:0,marginTop:2}}>{n.cat}</span>
                <div style={{flex:1}}>
                  <a href={n.url||"#"} target="_blank" rel="noopener noreferrer" style={{color:A.t1,fontSize:12,fontWeight:500,lineHeight:1.4,textDecoration:"none"}}>{n.headline}</a>
                  <p style={{color:A.t4,fontSize:10,marginTop:2}}>{n.date} · {n.source}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="geo-card-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
        {geoMerged(geoCards,GEO_STATIC).map(e=>(<div key={e.id} style={{background:A.card,border:"1px solid "+(e.hot?"rgba(255,69,58,0.3)":A.sepLight),borderRadius:16,padding:22,position:"relative",overflow:"hidden"}}>
          <div style={{position:"absolute",top:0,left:0,right:0,height:2,background:"linear-gradient(90deg,"+e.color+",transparent)"}}/>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
            <div style={{flex:1,paddingRight:16}}>
              <div style={{display:"flex",gap:7,marginBottom:8,flexWrap:"wrap"}}>
                {e.hot&&<span style={{background:"rgba(255,69,58,0.18)",color:A.red,border:"1px solid rgba(255,69,58,0.4)",borderRadius:5,fontSize:9,fontWeight:700,padding:"2px 7px"}}>ACTIVE</span>}
                {e.ai&&<span title="Auto-generated from live headlines; the wording has not been reviewed" style={{background:"rgba(191,90,242,0.15)",color:A.purple,border:"1px solid rgba(191,90,242,0.4)",borderRadius:5,fontSize:9,fontWeight:700,padding:"2px 7px"}}>AI DIGEST · UNREVIEWED</span>}
                <span style={{background:e.color+"22",color:e.color,borderRadius:5,fontSize:10,fontWeight:700,padding:"2px 8px"}}>{e.impact}</span>
                <span style={{fontSize:11,color:A.t4}}>{e.region}</span>
              </div>
              <p style={{color:A.t1,fontSize:13,fontWeight:600,lineHeight:1.4,marginBottom:8}}>{e.title}</p>
            </div>
            <div style={{textAlign:"center",background:A.card2,borderRadius:10,padding:"8px 12px",minWidth:48}}>
              <p style={{fontSize:22,fontWeight:700,color:e.color,lineHeight:1}}>{e.score}</p>
              <p style={{fontSize:9,color:A.t4,marginTop:2,letterSpacing:"0.05em"}}>IMPACT</p>
            </div>
          </div>
          <p style={{color:A.t2,fontSize:12,lineHeight:1.65,marginBottom:12}}>{e.detail}</p>
          <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:8}}>
            {e.tickers.map(t=>(<span key={t} style={{background:"rgba(10,132,255,0.12)",color:A.blue,borderRadius:6,fontSize:10,fontWeight:600,padding:"2px 7px"}}>{t}</span>))}
          </div>
          <p style={{fontSize:11,color:A.t4,textAlign:"right"}}>{e.date}</p>
        </div>))}
      </div>
    </div>
  );
}

/* ═══ DRILL DOWN ═══════════════════════════════════════════════════════════ */
const DRILL_SECTORS_DEF=[
  {name:"Naval / Shipbuilding",    keys:["MAZDOCK","COCHINSHIP","GRSE"],                         color:A.blue},
  {name:"Electronics / C4ISR",     keys:["BEL","ASTRAMICRO","DATAPATTNS","APOLLOMICRO","CYIENTDLM","DCXINDIA","AVANTEL"],color:A.purple},
  {name:"Aerospace",               keys:["HAL","MTAR","UNIMECH","PTCIND","DYNAMATECH","AXISCADES"],color:A.orange},
  {name:"Missiles / Munitions",    keys:["BDL","SOLARINDS","PREMEXPLN"],                         color:A.red},
  {name:"Vehicles & Materials",    keys:["BEML","MIDHANI","BHARATFORG"],                         color:A.teal},
  {name:"Optics / Space / Drones", keys:["PARAS","IDEAFORGE"],                                   color:A.yellow},
  {name:"Training / Anti-Drone",   keys:["ZENTEC"],                                              color:A.green},
];

function DrillView({stocks}){
  const [open,setOpen]=useState(null);
  const totValD=stocks.reduce((a,s)=>a+s.mktVal,0);
  const DRILL_SECTORS=DRILL_SECTORS_DEF.map(sec=>({...sec,
    val:sec.keys.reduce((a,k)=>a+(stocks.find(s=>s.ticker===k)?.mktVal||0),0),
    ret:(()=>{const v=sec.keys.map(k=>stocks.find(s=>s.ticker===k)?.ret||0);return v.reduce((a,x)=>a+x,0)/v.length;})()
  }));
  const sorted=[...DRILL_SECTORS].sort((a,b)=>b.val-a.val);
  const iexp=iranExposure(stocks.map(s=>({t:s.ticker,v:s.mktVal})));
  return(
    <div className="drill-layout" style={{padding:"24px 28px",display:"grid",gridTemplateColumns:"320px 1fr",gap:20}}>
      <div style={{display:"flex",flexDirection:"column",gap:16,height:"fit-content"}}>
      <div style={{background:A.card,borderRadius:16,padding:22,border:`1px solid ${A.sepLight}`,height:"fit-content"}}>
        <p style={{fontSize:13,fontWeight:600,color:A.t1,marginBottom:18}}>Sector Allocation</p>
        {sorted.map(sec=>{
          const w=(sec.val/totValD)*100;
          return(
            <div key={sec.name} style={{marginBottom:16,cursor:"pointer"}} onClick={()=>setOpen(open===sec.name?null:sec.name)}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                <span style={{fontSize:12,color:A.t1,display:"flex",alignItems:"center",gap:7}}>
                  <span style={{width:8,height:8,borderRadius:2,background:sec.color,display:"inline-block"}}/>
                  {sec.name}
                </span>
                <div style={{display:"flex",gap:14}}>
                  <span style={{fontSize:12,color:A.t3}}>{w.toFixed(1)}%</span>
                  <span style={{fontSize:12,color:sec.ret>=0?A.green:A.red,fontWeight:500}}>{pct(sec.ret)}</span>
                </div>
              </div>
              <div style={{height:4,background:A.card2,borderRadius:2}}>
                <div style={{width:w+"%",height:"100%",background:sec.color,borderRadius:2}}/>
              </div>
              {open===sec.name&&(
                <div style={{marginTop:10,padding:"10px 12px",background:A.bg2,borderRadius:10,border:`1px solid ${A.sepLight}`}}>
                  {sec.keys.map(k=>{
                    const s=stocks.find(x=>x.ticker===k);
                    if(!s)return null;
                    return(
                      <div key={k} style={{display:"flex",justifyContent:"space-between",marginBottom:6,alignItems:"center"}}>
                        <span style={{color:A.blue,fontSize:12,fontWeight:600,minWidth:95}}>{k}</span>
                        <span style={{color:A.t3,fontSize:11}}>{money(s.px)}</span>
                        <span style={{color:s.ret>=0?A.green:A.red,fontSize:11,fontWeight:500}}>{pct(s.ret)}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div style={{background:A.card,borderRadius:16,padding:20,border:"1px solid rgba(255,69,58,0.3)"}}>
        <p style={{fontSize:13,fontWeight:600,color:A.t1,marginBottom:4}}>US-Iran Transmission</p>
        <p style={{fontSize:11,color:A.t4,lineHeight:1.5,marginBottom:12}}>Share of portfolio value by the channel through which the 2 Jan escalation reaches each company. {iexp.dir.toFixed(0)}% is direct; {iexp.isr.toFixed(0)}% is Israel-linked (BEL, BDL, DCX).</p>
        {["AD","DR","MU","NV","LC","SC"].filter(k=>iexp.by[k]>0).map(k=>(<div key={k} style={{marginBottom:9}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:11.5,color:A.t2}}>{IRAN_CH[k].l}</span><span style={{fontSize:11.5,color:A.t1,fontWeight:600}}>{iexp.by[k].toFixed(1)}%</span></div>
          <div style={{height:4,background:A.card2,borderRadius:2}}><div style={{width:iexp.by[k]+"%",height:"100%",background:IRAN_CH[k].c,borderRadius:2}}/></div>
        </div>))}
      </div>
      </div>
      <div className="drill-stock-grid" style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,alignContent:"start"}}>
        {stocks.map(s=>(
          <div key={s.ticker} style={{background:A.card,borderRadius:14,border:`1px solid ${A.sepLight}`,padding:16}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
              <span style={{color:A.blue,fontSize:13,fontWeight:700}}>{s.ticker}</span>
              <div style={{display:"flex",alignItems:"center",gap:3}}>
                {s.day>=0?<TrendingUp size={11} color={A.green}/>:<TrendingDown size={11} color={A.red}/>}
                <span style={{color:s.day>=0?A.green:A.red,fontSize:11,fontWeight:500}}>{pct(s.day)}</span>
              </div>
            </div>
            <p style={{color:A.t1,fontSize:15,fontWeight:700,marginBottom:2}}>{money(s.px)}</p>
            <p style={{color:A.t4,fontSize:10,marginBottom:6}}>{s.sub}</p>
            <div style={{marginBottom:10}} title={IRAN_LENS[s.ticker]?.n}><LensChip ticker={s.ticker} compact/></div>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}>
              {[["P/E",s.pe==null?"NM":s.pe+"x"],["Cap",crFmt(s.mc)],["Ret",pct(s.ret)]].map(([l,v])=>(
                <div key={l}>
                  <p style={{color:A.t4,fontSize:9,marginBottom:2}}>{l}</p>
                  <p style={{color:l==="Ret"?(s.ret>=0?A.green:A.red):A.t2,fontSize:11,fontWeight:500}}>{v}</p>
                </div>
              ))}
            </div>
            <Spark data={s.spark} color={s.ret>=0?A.blue:A.red}/>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══ APP SHELL ════════════════════════════════════════════════════════════ */
const NAV_GROUPS=[
  {group:"PORTFOLIO",items:[{id:"portfolio",label:"Portfolio",Icon:Layers},{id:"geo",label:"Geopolitical",Icon:Globe},{id:"drill",label:"Drill-Down",Icon:BarChart2}]},
  {group:"RESEARCH",items:[{id:"screener",label:"Screener",Icon:Search},{id:"heatmap",label:"Valuation Map",Icon:TrendingUp},{id:"consensus",label:"Consensus",Icon:Star},{id:"why",label:"Why Defence?",Icon:BookOpen}]},
  {group:"LATEST UPDATES",items:[{id:"news",label:"News Feed",Icon:Newspaper}]},
  {group:"AI ANALYST",items:[{id:"ai",label:"Ask Shri",Icon:MessageSquare}]},
  {group:"TOOLS",items:[{id:"calc",label:"Entry Calculator",Icon:Calculator}]},
];

export default function BrahmosCapital(){
  const [tab,setTab]=useState("portfolio");
  const [sidebarOpen,setSidebarOpen]=useState(false);
  const [liveStocks,setLiveStocks]=useState(STOCKS);
  const [priceStatus,setPriceStatus]=useState("loading");
  const [priceTs,setPriceTs]=useState(null);
  const [histData,setHistData]=useState(PCHART);
  const [histStatus,setHistStatus]=useState("loading");
  const [liveSignals,setLiveSignals]=useState(SIGNALS_STATIC);
  const [liveCons,setLiveCons]=useState(CONSENSUS_STATIC);
  const [aiGeoCards,setAiGeoCards]=useState(null);
  const [aiStatus,setAiStatus]=useState("loading");
  const [geoAiStatus,setGeoAiStatus]=useState("loading");

  useEffect(()=>{
    async function fetchPrices(){
      try{
        const res=await fetch("/api/stocks");
        const data=await res.json();
        if(data.ok&&data.prices){
          setLiveStocks(STOCKS.map(s=>{
            const live=data.prices[s.ticker];
            if(!live||!live.px)return s;
            const px=live.px;
            const day=live.day??s.day;
            return{...s,px,day,...valAt(s,px),mktVal:s.shares*px,ret:((px-s.buy)/s.buy)*100,spark:mkSpark(s.seed,px>s.buy)};
          }));
          setPriceStatus("live");setPriceTs(new Date());
        }else{
          setPriceStatus("error");
        }
      }catch{
        setPriceStatus("error");
      }
    }
    fetchPrices();
    const id=setInterval(fetchPrices,3*60*1000); // refresh every 3 min
    // Also refresh when user returns to the tab
    const onFocus=()=>fetchPrices();
    window.addEventListener("focus",onFocus);
    return()=>{clearInterval(id);window.removeEventListener("focus",onFocus);};
  },[]);

  // ── Live portfolio history chart ──────────────────────────────────────────
  useEffect(()=>{
    fetch("/api/history").then(r=>r.json()).then(d=>{
      if(d.ok&&d.chart&&d.chart.length>2){setHistData(d.chart);setHistStatus("live");}
      else{setHistStatus("error");}
    }).catch(()=>setHistStatus("error"));
  },[]);

  // ── AI-generated signals + consensus (cached 4h on Vercel edge) ──────────
  useEffect(()=>{
    fetch("/api/ai-content").then(r=>r.json()).then(d=>{
      if(d.ok&&d.signals&&d.consensus){
        setLiveSignals(d.signals);
        // Consensus stays anchored to the curated, sourced CONSENSUS_STATIC
        // (disciplined: no >40% upside outliers, honest below-price reads kept).
        // The AI endpoint's consensus can drift to all-BUY / inflated targets,
        // so static wins the merge; only the live AI *signals* are surfaced.
        setLiveCons({...d.consensus,...CONSENSUS_STATIC});
        setAiStatus("live");
      }else{setAiStatus("error");}
    }).catch(()=>setAiStatus("error"));
  },[]);

  // ── AI-generated geopolitical event cards (cached 2h on Vercel edge) ─────
  useEffect(()=>{
    fetch("/api/ai-geo").then(r=>r.json()).then(d=>{
      if(d.ok&&d.events&&d.events.length>0){
        // Normalise: ensure each event has a .color field for rendering
        const colorMap={red:"#FF453A",orange:"#FF9F0A",blue:"#0A84FF",green:"#30D158",teal:"#5AC8FA",yellow:"#FFD60A"};
        const events=d.events.map((e,i)=>({...e,id:i+1,color:e.color||(colorMap[e.colorType]||colorMap.blue)}));
        setAiGeoCards(events);
        setGeoAiStatus("live");
      }else{setGeoAiStatus("error");}
    }).catch(()=>setGeoAiStatus("error"));
  },[]);

  const scrollRef=useRef(null);
  useEffect(()=>{if(scrollRef.current)scrollRef.current.scrollTop=0;},[tab]);
  const stocks=liveStocks;
  const totVal=stocks.reduce((a,s)=>a+s.mktVal,0);
  const totCost=stocks.reduce((a,s)=>a+s.cost,0);
  const totRet=((totVal-totCost)/totCost)*100;
  const benchRet=(histData&&histData.length>1&&Number.isFinite(histData[histData.length-1].b))?histData[histData.length-1].b-100:BENCH;
  const alpha=totRet-benchRet;
  const allItems=NAV_GROUPS.flatMap(g=>g.items);
  const currentLabel=allItems.find(i=>i.id===tab)?.label||"";
  return(
    <div style={{display:"flex",height:"100vh",background:A.bg,fontFamily:"-apple-system,'SF Pro Display',BlinkMacSystemFont,'Helvetica Neue',sans-serif",color:A.t1,overflow:"hidden",WebkitFontSmoothing:"antialiased"}}>
      <style>{`*{box-sizing:border-box;margin:0;padding:0;}button{font-family:inherit;outline:none;}@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}::-webkit-scrollbar{width:5px;height:5px;}::-webkit-scrollbar-track{background:transparent;}::-webkit-scrollbar-thumb{background:rgba(84,84,88,0.5);border-radius:3px;}tr:hover td{background:rgba(255,255,255,0.024)!important;}input[type=range]{height:3px;}input[type=number]{-moz-appearance:textfield;}
/* ── MOBILE ── */
@media(max-width:768px){
  /* Sidebar: hidden off-screen, slides in */
  .sidebar{position:fixed!important;left:-220px!important;top:0!important;height:100vh!important;z-index:200!important;transition:left 0.25s ease!important;}
  .sidebar.open{left:0!important;}
  .sidebar-overlay{display:block!important;}
  /* Topbar */
  .topbar{padding:0 12px!important;height:48px!important;}
  .topbar-title{font-size:14px!important;}
  .topbar-label{display:none!important;}
  .topbar-date{display:none!important;}
  .topbar-ask-btn{padding:5px 10px!important;font-size:11px!important;}
  .topbar-ask-btn .ask-label{display:none!important;}
  /* KPI cards */
  .kpi-grid{grid-template-columns:repeat(2,1fr)!important;gap:8px!important;padding:10px 12px!important;}
  .kpi-value{font-size:20px!important;}
  .kpi-sub{font-size:9px!important;}
  /* Chat */
  .chat-layout{flex-direction:column!important;min-height:0!important;padding:12px 10px!important;}
  .chat-main{height:58vh!important;min-height:280px!important;flex:none!important;}
  /* Quick panel: horizontal scroll strip */
  .quick-panel{width:100%!important;flex-direction:column!important;gap:8px!important;}
  .quick-panel-inner{flex-direction:row!important;flex-wrap:nowrap!important;overflow-x:auto!important;padding-bottom:4px!important;gap:6px!important;}
  .quick-panel-inner button{min-width:160px!important;white-space:normal!important;font-size:11px!important;padding:8px 10px!important;}
  .quick-disclaimer{display:none!important;}
  /* Hero banner */
  .hero-banner{padding:14px 16px!important;gap:12px!important;}
  .hero-icon{width:38px!important;height:38px!important;font-size:18px!important;flex-shrink:0!important;}
  .hero-title{font-size:13px!important;}
  .hero-desc{font-size:11px!important;}
  .hero-badge{display:none!important;}
  .hero-cta{display:none!important;}
  /* Tables: horizontal scroll */
  .table-wrap{overflow-x:auto!important;-webkit-overflow-scrolling:touch!important;}
  table{min-width:600px!important;font-size:11px!important;}
  table th,table td{padding:7px 9px!important;font-size:10px!important;}
  /* Consensus */
  .consensus-grid{grid-template-columns:1fr!important;}
  /* Entry calc */
  .calc-grid{grid-template-columns:1fr!important;}
  /* Content padding */
  .view-pad{padding:14px 12px!important;}
  /* Filters wrap */
  .filter-bar{flex-wrap:wrap!important;gap:8px!important;}
  /* Footer */
  .footer-bar{flex-direction:column!important;gap:3px!important;text-align:center!important;padding:6px 12px!important;font-size:10px!important;}
  /* Hamburger */
  .hamburger{display:flex!important;}
  /* GEO cards */
  .geo-card-grid{grid-template-columns:1fr!important;}
  /* Ask Shri btn in topbar */
  .topbar-ask-btn .ask-dot{display:none!important;}
}
@media(max-width:480px){
  .kpi-grid{grid-template-columns:1fr 1fr!important;gap:6px!important;padding:8px!important;}
  .kpi-value{font-size:18px!important;}
}
.hamburger{display:none;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9px;background:rgba(255,255,255,0.06);border:1px solid rgba(84,84,88,0.4);cursor:pointer;flex-shrink:0;}
.sidebar-overlay{display:none;position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:199;}
@media(max-width:768px){
  /* Entry calc */
  .calc-grid{grid-template-columns:1fr!important;}
  .entry-params{width:100%!important;}
  /* Allocation table: hide weight bar col, show as simple rows */
  .alloc-table-wrap{overflow-x:auto!important;-webkit-overflow-scrolling:touch!important;}

  /* Heatmap: 2-col on tablet, fix text overflow */
  .heatmap-grid{grid-template-columns:repeat(2,1fr)!important;gap:10px!important;}
  .heatmap-val{font-size:26px!important;}
  .heatmap-card-inner{display:flex!important;}
  .heatmap-tabs{gap:6px!important;}
  .heatmap-tabs button{font-size:11px!important;padding:5px 10px!important;}

  /* DrillView: stack vertically */
  .drill-layout{grid-template-columns:1fr!important;padding:14px 12px!important;}
  .drill-stock-grid{grid-template-columns:1fr!important;gap:8px!important;}
}
@media(max-width:480px){
  /* Heatmap: 1-col on phones */
  .heatmap-grid{grid-template-columns:1fr!important;}
  .heatmap-val{font-size:32px!important;}
  /* Drill: single col already, just tighter padding */
  .drill-layout{padding:10px 8px!important;}
}`}</style>
      {/* SIDEBAR */}
      {sidebarOpen&&<div className="sidebar-overlay" onClick={()=>setSidebarOpen(false)}/>}
      <div className={"sidebar"+(sidebarOpen?" open":"")} style={{width:210,background:"rgba(10,10,10,0.98)",borderRight:`1px solid ${A.sep}`,display:"flex",flexDirection:"column",flexShrink:0}}>
        <div style={{padding:"18px 16px",borderBottom:`1px solid ${A.sep}`,display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:30,height:30,borderRadius:9,background:"linear-gradient(135deg,#0A84FF,#007AFF)",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 3px 12px ${A.blueGlow}`}}><Activity size={15} color="#fff" strokeWidth={2.5}/></div>
          <div><p style={{fontSize:14,fontWeight:700,letterSpacing:"-0.01em",color:A.t1,lineHeight:1}}>Brahmos</p><p style={{fontSize:10,color:A.t4,marginTop:1}}>Defence Intelligence</p></div>
        </div>
        <nav style={{padding:"8px 8px",flex:1,overflowY:"auto"}}>
          {NAV_GROUPS.map(g=>(
            <div key={g.group} style={{marginBottom:16}}>
              <p style={{fontSize:9,color:g.group==="AI ANALYST"?A.blue:A.t4,letterSpacing:"0.1em",fontWeight:600,padding:"0 10px",marginBottom:4}}>{g.group}</p>
              {g.items.map(n=>(
                <button key={n.id} onClick={()=>{setTab(n.id);setSidebarOpen(false);}} style={{width:"100%",display:"flex",alignItems:"center",gap:9,padding:"8px 10px",borderRadius:9,marginBottom:1,background:tab===n.id?(n.id==="ai"?"rgba(10,132,255,0.2)":"rgba(10,132,255,0.15)"):"transparent",border:tab===n.id&&n.id==="ai"?"1px solid rgba(10,132,255,0.4)":"none",color:tab===n.id?A.blue:n.id==="ai"?A.blue:A.t3,fontSize:12,fontWeight:tab===n.id||n.id==="ai"?600:400,cursor:"pointer",transition:"all 0.12s"}}>
                  <n.Icon size={14} strokeWidth={tab===n.id?2.2:1.8}/>
                  <span>{n.label}</span>
                  {tab===n.id&&<ChevronRight size={11} style={{marginLeft:"auto"}}/>}
                  {n.id==="ai"&&tab!==n.id&&<span style={{marginLeft:"auto",width:6,height:6,borderRadius:"50%",background:A.green,animation:"pulse 2s infinite"}}/>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div style={{padding:"12px 16px",borderTop:`1px solid ${A.sep}`}}>
          <p style={{fontSize:10,color:A.t4,marginBottom:2}}>NSE · India Defence · FY26</p>
          <p style={{fontSize:10,color:A.t4,marginBottom:6}}>Stocks bought March 2025</p>
          <p style={{fontSize:10,color:A.t4}}>Built by <span style={{color:A.blue,fontWeight:600}}>Shriansh Jena</span></p>
        </div>
      </div>
      {/* MAIN */}
      <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
        <div className="topbar" style={{height:52,padding:"0 28px",display:"flex",alignItems:"center",justifyContent:"space-between",background:"rgba(10,10,10,0.95)",backdropFilter:"saturate(180%) blur(20px)",borderBottom:`1px solid ${A.sep}`,flexShrink:0}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <button className="hamburger" onClick={()=>setSidebarOpen(o=>!o)} aria-label="Menu"><span style={{fontSize:18,lineHeight:1,color:"#fff"}}>☰</span></button>
            <span className="topbar-title" style={{fontSize:17,fontWeight:700,letterSpacing:"-0.02em"}}>Brahmos Capital</span>
            <span className="topbar-label" style={{fontSize:12,color:A.t3}}>· {currentLabel}</span>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:16}}>
            <button className="topbar-ask-btn" onClick={()=>setTab("ai")} style={{display:"flex",alignItems:"center",gap:7,padding:"6px 14px",borderRadius:20,background:"rgba(10,132,255,0.15)",border:"1px solid rgba(10,132,255,0.4)",color:A.blue,fontSize:12,fontWeight:600,cursor:"pointer"}}>
              <MessageSquare size={13}/>
              <span className="ask-label">Ask Shri</span>
              <span className="ask-dot" style={{width:5,height:5,borderRadius:"50%",background:A.green,animation:"pulse 2s infinite"}}/>
            </button>
            <span className="topbar-date" style={{fontSize:11,color:A.t3}}>NSE · {new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</span>
            <div style={{display:"flex",alignItems:"center",gap:6,background:"rgba(48,209,88,0.1)",borderRadius:20,padding:"4px 12px",border:"1px solid rgba(48,209,88,0.2)"}}><span style={{width:6,height:6,borderRadius:"50%",background:A.green,display:"inline-block",animation:"pulse 1.8s ease-in-out infinite"}}/><span style={{color:A.green,fontSize:11,fontWeight:600,letterSpacing:"0.05em"}}>LIVE</span>{priceTs&&<span style={{color:A.t3,fontSize:10}}>· {priceTs.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}</span>}</div>
          </div>
        </div>
        {tab==="portfolio"&&<div className="kpi-grid" style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,padding:"14px 28px",flexShrink:0,borderBottom:`1px solid ${A.sep}`,background:A.bg2}}>
          <KpiCard label="TOTAL VALUE"        value={inr(totVal)}   sub={"Cost basis "+inr(totCost)+" · Mar 2025"} positive={null}/>
          <KpiCard label="TOTAL RETURN"       value={pct(totRet)}   sub={inr(totVal-totCost)+" unrealised gain"} positive={totRet>=0}/>
          <KpiCard label="ALPHA VS NIFTY DEF" value={pct(alpha)}    sub={"Nifty Defence since Mar 2025 "+(benchRet>=0?"+":"")+benchRet.toFixed(1)+"%"} positive={alpha>=0}/>
          <KpiCard label="PORTFOLIO STOCKS"   value="25"            sub="9 core + 16 extended positions" positive={null}/>
        </div>}
        <div ref={scrollRef} style={{flex:1,overflowY:"auto"}}>
          {tab==="portfolio"&&<PortfolioView onAskAI={()=>setTab("ai")} onOpenGeo={()=>setTab("geo")} stocks={stocks} histData={histData} histStatus={histStatus} signals={liveSignals} aiStatus={aiStatus}/>}
          {tab==="geo"      &&<GeoView geoCards={aiGeoCards} geoAiStatus={geoAiStatus}/>}
          {tab==="drill"    &&<DrillView stocks={stocks}/>}
          {tab==="screener" &&<ScreenerView stocks={stocks}/>}
          {tab==="heatmap"  &&<HeatmapView stocks={stocks}/>}
          {tab==="consensus"&&<ConsensusView stocks={stocks} consensus={liveCons} aiStatus={aiStatus}/>}
          {tab==="why"      &&<WhyDefenceView/>}
          {tab==="news"     &&<NewsView/>}
          {tab==="ai"       &&<AskAIView stocks={stocks}/>}
          {tab==="calc"     &&<EntryCalcView stocks={stocks}/>}
        </div>
        <div className="footer-bar" style={{padding:"8px 28px",borderTop:`1px solid ${A.sep}`,background:"rgba(10,10,10,0.95)",display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
          <p style={{fontSize:11,color:A.t4}}>Brahmos Capital · NSE India Defence Intelligence</p>
          <p style={{fontSize:11,color:A.t4}}>Designed &amp; built by <span style={{color:A.blue,fontWeight:600}}>Shriansh Jena</span> · Morgan Stanley role is hypothetical · Not investment advice</p>
        </div>
      </div>
    </div>
  );
}
