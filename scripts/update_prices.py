#!/usr/bin/env python3
"""
Brahmos Capital — Daily Price Updater
Runs via GitHub Action at 16:00 IST (30 min after NSE close).
Fetches closing prices from Yahoo Finance and patches src/App.jsx.
"""

import os
import re
import time
import json
import urllib.request
import urllib.error
import urllib.parse
from datetime import date, datetime, timezone, timedelta

# ── Config ────────────────────────────────────────────────────────────────────
APP_JSX = "src/App.jsx"
IST = timezone(timedelta(hours=5, minutes=30))

# A quote whose day change rounds to 0.00% is "flat". One or two flat names on a normal
# session are plausible; a snapshot where many are flat is Yahoo serving the previous
# session's close as the new session's bar. That is what wrote wrong prices on 28 Dec 2026
# (25/25 flat, Dec 24 closes labelled 28 Dec) and 1 Jan 2027 (24/24 flat, Dec 31 closes
# labelled 1 Jan): both came from the per-ticker chart fallback after spark was 429'd, and
# both passed the timestamp staleness check because regularMarketTime was current.
FLAT_EPS = 0.005          # |day| in percent below which the change prints as 0.00%
FLAT_MIN = 3              # a snapshot is suspect when at least this many quotes are flat...
FLAT_FRAC = 0.20          # ...and they are at least this share of the quotes fetched

# First line above `const STOCKS=[`: the NSE session whose official closes STOCKS holds.
# It lets a late or repeated run tell "same session" from "new session" (see main()).
MARKER_RE = re.compile(r"^// PX_SESSION (\d{4}-\d{2}-\d{2})\b[^\n]*$", re.M)

# NSE ticker → Yahoo Finance symbol
SYMBOL_MAP = {
    "HAL":         "HAL.NS",
    "BEL":         "BEL.NS",
    "MAZDOCK":     "MAZDOCK.NS",
    "COCHINSHIP":  "COCHINSHIP.NS",
    "GRSE":        "GRSE.NS",
    "BDL":         "BDL.NS",
    "DATAPATTNS":  "DATAPATTNS.NS",
    "PARAS":       "PARAS.NS",
    "ZENTEC":      "ZENTEC.NS",
    "SOLARINDS":   "SOLARINDS.NS",
    "MTAR":        "MTARTECH.NS",
    "BHARATFORG":  "BHARATFORG.NS",
    "ASTRAMICRO":  "ASTRAMICRO.NS",
    "BEML":        "BEML.NS",
    "APOLLOMICRO": "APOLLO.NS",
    "MIDHANI":     "MIDHANI.NS",
    "IDEAFORGE":   "IDEAFORGE.NS",
    "PREMEXPLN":   "PREMEXPLN.NS",
    "UNIMECH":     "UNIMECH.NS",
    "PTCIND":      "PTCIL.NS",
    "DCXINDIA":    "DCXINDIA.NS",
    "DYNAMATECH":  "DYNAMATECH.NS",
    "AVANTEL":     "AVANTEL.NS",
    "AXISCADES":   "AXISCADES.NS",
    "CYIENTDLM":   "CYIENTDLM.NS",
}

# Rotate user agents to avoid Yahoo Finance rate limiting
HEADERS_LIST = [
    {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
        "Accept": "application/json, */*",
        "Referer": "https://finance.yahoo.com/",
    },
    {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36",
        "Accept": "application/json, */*",
        "Referer": "https://finance.yahoo.com/",
    },
    {
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
        "Accept": "application/json, */*",
        "Referer": "https://finance.yahoo.com/",
    },
]
import random
HEADERS = random.choice(HEADERS_LIST)


# ── Crumb-free batched fetch (PRIMARY) ────────────────────────────────────────
# The /v7/finance/spark endpoint returns price + previous close for many symbols
# in one request WITHOUT a crumb. This matters because Yahoo blocks the crumb
# handshake from datacenter IPs (GitHub Actions runners), which forced the old
# path to fall back to per-ticker /v8/chart calls that hit 429 rate limits and
# left tickers on a stale prior-session close. Spark works from those runners.
# Symbols are chunked (a 25-symbol URL 400s) into batches of 8.
def series_quote(resp: dict) -> dict | None:
    """Session close and previous close from a spark or chart response element.

    For NSE symbols the daily bar's close is the exchange's OFFICIAL closing price,
    whereas meta.regularMarketPrice can stay frozen at the 15:30 last-traded price
    (seen 24 Dec 2026: GRSE bar ₹2,156 vs LTP ₹2,140; Paras ₹1,577 vs ₹1,583).
    Static px must carry the official close, so this reads the bars.

    Bars are keyed by IST calendar date, one per date (a repeated current bar collapses).
    px is the close of the bar dated on the session that meta.regularMarketTime belongs
    to; prev is the close of the latest EARLIER date. Returns None when that session has
    no bar yet, rather than passing an older bar off as the new session's close."""
    meta = resp.get("meta") or {}
    stamps = resp.get("timestamp") or []
    try:
        closes = resp["indicators"]["quote"][0]["close"] or []
    except (KeyError, IndexError, TypeError):
        closes = []
    by_date = {}
    for t, c in zip(stamps, closes):
        if t is None or c is None:
            continue
        by_date[datetime.fromtimestamp(t, IST).date()] = float(c)
    if not by_date:
        return None
    dates = sorted(by_date)
    rmt = int(meta.get("regularMarketTime") or 0)
    sess = datetime.fromtimestamp(rmt, IST).date() if rmt else dates[-1]
    if dates[-1] < sess:
        return None                      # the quote's session has no bar yet
    sess = max(sess, dates[-1])
    px = by_date[sess]
    earlier = [d for d in dates if d < sess]
    prev = by_date[earlier[-1]] if earlier else (meta.get("chartPreviousClose") or meta.get("previousClose"))
    if not px:
        return None
    return {
        "px": round(px, 2),
        "day": round((px - prev) / prev * 100, 2) if prev else 0.0,
        "ts": rmt,
        "sess": sess.isoformat(),
    }


def is_flat(q: dict) -> bool:
    return abs(q.get("day") or 0.0) < FLAT_EPS


def fetch_spark_quotes(only: list | None = None, chunk: int = 8) -> dict:
    """Return {ticker: {px, day, ts, sess}} via the crumb-free spark endpoint.

    range=5d (not 1d) so each symbol carries dated bars: the day change is measured
    bar-to-bar by date instead of against chartPreviousClose, and a missing bar for
    the newest session is visible instead of being papered over.

    Yahoo's spark endpoint sometimes returns HTTP 200 but silently omits some
    requested symbols from the response body (seen on 29 Jul: 16/25 with no error).
    So we check each chunk for the symbols we asked for and retry the shortfall —
    first the same chunk once, then a final sweep of any still-missing symbols in
    small pairs — before the caller falls through to the crumb/per-ticker paths.
    """
    rev = {v: k for k, v in SYMBOL_MAP.items()}
    ua = random.choice(HEADERS_LIST)["User-Agent"]
    out = {}

    def pull(symbols) -> None:
        url = (f"https://query1.finance.yahoo.com/v7/finance/spark"
               f"?symbols={urllib.parse.quote(','.join(symbols))}&range=5d&interval=1d")
        for host in ("query1", "query2"):
            u = url.replace("query1", host, 1) if host != "query1" else url
            try:
                req = urllib.request.Request(u, headers={"User-Agent": ua, "Accept": "application/json"})
                data = json.loads(urllib.request.urlopen(req, timeout=15).read())
                for r in data.get("spark", {}).get("result", []):
                    try:
                        resp = r["response"][0]
                    except (KeyError, IndexError, TypeError):
                        continue
                    t = rev.get(r.get("symbol"))
                    q = series_quote(resp) if t else None
                    if q:
                        out[t] = {"ticker": t, **q, "src": "spark"}
                return  # this host answered (even if partially)
            except Exception as e:
                if host == "query2":
                    print(f"  ⚠  spark request failed on both hosts for {len(symbols)} sym; {e}")

    syms = list(only) if only else list(SYMBOL_MAP.values())
    # First pass in chunks of 8, retrying each chunk once if it comes back short.
    for i in range(0, len(syms), chunk):
        batch = syms[i:i + chunk]
        pull(batch)
        missing_in_chunk = [s for s in batch if rev[s] not in out]
        if missing_in_chunk:
            time.sleep(1.0)
            pull(missing_in_chunk)
        time.sleep(0.3)
    # Final sweep: any symbols still missing across the whole set, in pairs.
    still = [s for s in syms if rev[s] not in out]
    if still:
        print(f"  spark: retrying {len(still)} still-missing symbol(s) in small batches…")
        for i in range(0, len(still), 2):
            pull(still[i:i + 2])
            time.sleep(0.5)
    return out


# ── Crumb-based batched fetch (secondary) ─────────────────────────────────────
# One /v7/finance/quote request returns all 25 symbols at once. This is the same
# endpoint used for manual pulls and is essentially never rate-limited, unlike the
# per-ticker /v8/chart calls which trip Yahoo's 429 limiter when fired 25x in a row.
def fetch_all_quotes() -> dict:
    """Return {ticker: {px, day, ts}} for as many symbols as the batch endpoint gives."""
    rev = {v: k for k, v in SYMBOL_MAP.items()}
    ua = random.choice(HEADERS_LIST)["User-Agent"]
    opener = urllib.request.build_opener(
        urllib.request.HTTPCookieProcessor(__import__("http.cookiejar", fromlist=["CookieJar"]).CookieJar())
    )
    opener.addheaders = [("User-Agent", ua), ("Accept", "*/*"), ("Accept-Language", "en-US,en;q=0.9")]
    # Seed cookies + obtain a crumb (required by /v7/finance/quote)
    for u in ("https://fc.yahoo.com/", "https://finance.yahoo.com/quote/HAL.NS/"):
        try:
            opener.open(u, timeout=12).read()
        except Exception:
            pass
    crumb = None
    for host in ("query1", "query2"):
        try:
            c = opener.open(f"https://{host}.finance.yahoo.com/v1/test/getcrumb", timeout=12).read().decode().strip()
            if c and len(c) < 20:
                crumb = c
                break
        except Exception:
            pass
    if not crumb:
        print("  ⚠  quote: could not obtain crumb — skipping to per-ticker fetch")
        return {}
    syms = ",".join(SYMBOL_MAP.values())
    url = (f"https://query1.finance.yahoo.com/v7/finance/quote"
           f"?symbols={urllib.parse.quote(syms)}&crumb={urllib.parse.quote(crumb)}")
    out = {}
    try:
        data = json.loads(opener.open(url, timeout=20).read())
        for q in data.get("quoteResponse", {}).get("result", []):
            t = rev.get(q.get("symbol"))
            px = q.get("regularMarketPrice")
            if not t or not px:
                continue
            rmt = int(q.get("regularMarketTime") or 0)
            out[t] = {
                "ticker": t,
                "px": round(float(px), 2),
                "day": round(q.get("regularMarketChangePercent", 0) or 0, 2),
                "ts": rmt,
                "sess": datetime.fromtimestamp(rmt, IST).date().isoformat() if rmt else "",
                "src": "quote",
            }
    except Exception as e:
        print(f"  ⚠  batch quote request failed: {e} — falling back to per-ticker fetch")
        return {}
    return out


# ── Fetch one stock ───────────────────────────────────────────────────────────
def fetch_price(ticker: str, symbol: str, retries: int = 3,
                hosts: tuple = ("query1", "query2")) -> dict | None:
    # range=5d with date-keyed bars (see series_quote). range=2d is what produced the
    # flat 28 Dec / 1 Jan snapshots: two bars, both carrying the previous close.
    urls = [f"https://{h}.finance.yahoo.com/v8/finance/chart/{symbol}?interval=1d&range=5d"
            for h in hosts]
    for attempt in range(retries):
        headers = random.choice(HEADERS_LIST)  # rotate per attempt
        for url in urls:
            try:
                req = urllib.request.Request(url, headers=headers)
                with urllib.request.urlopen(req, timeout=15) as r:
                    data = json.loads(r.read())
                result = data.get("chart", {}).get("result", [])
                if not result:
                    continue
                q = series_quote(result[0])
                if not q:
                    continue
                # ts (regularMarketTime) lets us detect cached/stale quotes (see the
                # staleness guard in main()); sess is the IST date of the bar used.
                return {"ticker": ticker, **q, "src": "chart"}
            except Exception as e:
                # Yahoo rate-limits (HTTP 429) when 25 symbols are fetched in quick
                # succession. A 1-5s backoff is useless against it — the limit window
                # is far longer — so back off hard on 429 and let the second pass in
                # main() pick up anything still failing.
                is_429 = "429" in str(e)
                print(f"    attempt {attempt+1} failed for {ticker} ({url[:50]}): {e}")
                time.sleep((8.0 + attempt * 7.0) if is_429 else (1.0 + attempt * 2.0))
                continue
    return None


def resolve_flat(prices: dict, flat: list) -> None:
    """Re-fetch flat quotes through the other paths and keep any non-flat close for the
    same or a newer session. Spark goes first (crumb-free, in pairs), then the chart
    endpoint with query2 first, spaced wide to stay under the 429 limiter."""
    print(f"   Re-fetching {len(flat)} flat quote(s) after a 20s pause…")
    time.sleep(20)
    got = fetch_spark_quotes(only=[SYMBOL_MAP[t] for t in flat], chunk=2)
    for t, r in got.items():
        if t in prices and not is_flat(r) and r.get("sess", "") >= prices[t].get("sess", ""):
            prices[t] = {**r, "src": "spark-retry"}
    for t in [t for t in flat if is_flat(prices[t])]:
        time.sleep(2.5)
        r = fetch_price(t, SYMBOL_MAP[t], retries=2, hosts=("query2", "query1"))
        if r and not is_flat(r) and r.get("sess", "") >= prices[t].get("sess", ""):
            prices[t] = {**r, "src": "chart-retry"}
    fixed = [t for t in flat if not is_flat(prices[t])]
    for t in fixed:
        print(f"   ✅ {t:<14} ₹{prices[t]['px']:>10.2f}  {prices[t]['day']:+.2f}%  ({prices[t]['src']})")


def step_summary(lines: list) -> None:
    """Append a short markdown report to the run page (GitHub step summary)."""
    path = os.environ.get("GITHUB_STEP_SUMMARY")
    if not path:
        return
    try:
        with open(path, "a", encoding="utf-8") as fh:
            fh.write("\n".join(lines) + "\n")
    except OSError:
        pass


# ── Patch App.jsx ─────────────────────────────────────────────────────────────
def fmt_num(x: float) -> str:
    """Two-decimal number without trailing zeros: 5433.0 -> 5433, 0.10 -> 0.1, -0.0 -> 0."""
    x = round(float(x), 2)
    if x == 0:
        return "0"
    return f"{x:.2f}".rstrip("0").rstrip(".")


def stocks_bounds(code: str) -> tuple:
    start = code.find("const STOCKS=[")
    end = code.find("];", start) + 2
    if start < 0 or end < 2:
        raise ValueError("STOCKS array not found in App.jsx")
    return start, end


def existing_quotes(code: str) -> dict:
    """{ticker: (px, day)} as currently written in STOCKS."""
    start, end = stocks_bounds(code)
    return {m.group(1): (float(m.group(2)), float(m.group(3))) for m in re.finditer(
        r'ticker:"([A-Z0-9&]+)"[^\n]{0,500}?px:([\d.]+),\s*day:([+-]?[\d.]+)', code[start:end])}


def read_marker(code: str) -> date | None:
    m = MARKER_RE.search(code)
    return date.fromisoformat(m.group(1)) if m else None


def write_marker(code: str, sess: date) -> str:
    line = (f"// PX_SESSION {sess.isoformat()} · STOCKS px/day are the official NSE closes "
            "of this session (maintained by scripts/update_prices.py)")
    if MARKER_RE.search(code):
        return MARKER_RE.sub(line, code, count=1)
    return code.replace("const STOCKS=[", line + "\nconst STOCKS=[", 1)


def patch_stocks(code: str, prices: dict) -> tuple:
    """
    Replace px:OLD and day:OLD for each ticker in the STOCKS array and return
    (code, rows_changed). Only patches the STOCKS literal; does not touch any other
    px occurrences. A row whose values are numerically unchanged is left byte-for-byte
    as it is, so a re-run for the same session produces no diff (883d580 on 1 Jan
    2027 was a commit and a deploy for nothing but "5433" -> "5433.0").
    """
    start, end = stocks_bounds(code)
    before = code[:start]
    stocks = code[start:end]
    after  = code[end:]
    changed = 0

    for ticker, vals in prices.items():
        px  = vals["px"]
        day = vals["day"]

        # Each stock is on ONE line (minified). Pattern:
        # ticker:"TICKER",...,px:NUMBER[, ]day:NUMBER,
        # Some stocks have a space after the comma (px:453.55, day:-0.12)
        # others do not (px:4013.5,day:0.21) — handle both and keep whichever is there.
        pattern = (
            rf'(ticker:"{re.escape(ticker)}"'
            rf'[^\n]{{0,500}}?'          # same line, non-greedy
            rf'px:)([\d.]+),(\s*)(day:)([+-]?[\d.]+)'
        )
        m = re.search(pattern, stocks)
        if not m:
            print(f"  ⚠  Pattern did not match for {ticker} — manual check needed")
            continue
        if abs(float(m.group(2)) - px) < 0.005 and abs(float(m.group(5)) - day) < 0.005:
            continue
        stocks = (stocks[:m.start()] + m.group(1) + fmt_num(px) + "," + m.group(3)
                  + m.group(4) + fmt_num(day) + stocks[m.end():])
        changed += 1

    return before + stocks + after, changed


def patch_date_banner(code: str, date_str: str) -> str:
    """Update 'as of DD Month YYYY' in the geo banner."""
    return re.sub(
        r'(as of )\d{1,2} \w+ \d{4}( —)',
        rf'\g<1>{date_str}\g<2>',
        code,
        count=1,
    )


def patch_geo_event_date(code: str, date_range: str) -> str:
    """Update the first geo event's date range."""
    return re.sub(
        r'(date:"28 Feb–)\d{1,2} \w+ \d{4}(")',
        rf'\g<1>{date_range}\g<2>',
        code,
        count=1,
    )


# NSE closes at 15:30 IST; the official closing price settles shortly after.
NSE_CLOSE_SETTLED = (15, 45)


def session_is_live(session_ts: int, now_ist: datetime) -> bool:
    """True when the newest quote belongs to TODAY's session and that session has not
    yet produced a settled close, i.e. this run is executing during market hours.
    A quote stamped with an earlier session (pre-open, or a stale cached quote) is a
    completed close and is safe to write."""
    if not session_ts:
        return False
    sess_day = datetime.fromtimestamp(session_ts, now_ist.tzinfo).date()
    cutoff = now_ist.replace(hour=NSE_CLOSE_SETTLED[0], minute=NSE_CLOSE_SETTLED[1],
                             second=0, microsecond=0)
    return sess_day == now_ist.date() and now_ist < cutoff


# ── Main ──────────────────────────────────────────────────────────────────────
def main():
    ist = timezone(timedelta(hours=5, minutes=30))
    now = datetime.now(ist)
    date_str = now.strftime("%-d %b %Y")          # e.g. "13 Mar 2026"
    print(f"Brahmos Capital — Daily Update  {date_str}\n")

    # 1. Fetch all prices. Primary: crumb-free spark endpoint (works from GitHub
    # runners). Secondary: crumb-based batch quote (works locally). Tertiary:
    # per-ticker chart calls for any stragglers.
    prices = {}
    print("Fetching via spark endpoint (crumb-free, all symbols)…")
    prices = fetch_spark_quotes()
    if prices:
        print(f"  Spark returned {len(prices)}/{len(SYMBOL_MAP)}")

    if len(prices) < len(SYMBOL_MAP):
        print("Trying crumb-based batch quote for the remainder…")
        batch = fetch_all_quotes()
        for ticker, result in batch.items():
            prices.setdefault(ticker, result)
        if batch:
            print(f"  After batch quote: {len(prices)}/{len(SYMBOL_MAP)}")

    for ticker, result in list(prices.items()):
        sign = "+" if result["day"] >= 0 else ""
        src_tag = "batch"
        print(f"  ✅ {ticker:<14} ₹{result['px']:>10.2f}  {sign}{result['day']:.2f}%")

    # Per-ticker chart fallback for anything both batch methods missed
    fallback = [t for t in SYMBOL_MAP if t not in prices]
    if fallback:
        print(f"\nPer-ticker fallback for {len(fallback)} symbol(s): {', '.join(fallback)}")
        for ticker in fallback:
            result = fetch_price(ticker, SYMBOL_MAP[ticker])
            if result:
                prices[ticker] = result
                sign = "+" if result["day"] >= 0 else ""
                print(f"  ✅ {ticker:<14} ₹{result['px']:>10.2f}  {sign}{result['day']:.2f}%")
            else:
                print(f"  ❌ {ticker:<14} fetch failed — keeping existing value")
            # 1.5s spacing: the /v8/chart endpoint works crumb-free for every ticker
            # from GitHub runners; the ONLY failure mode is 429 from bursting requests
            # too fast. Pacing wide enough avoids the rate limit rather than fighting it.
            time.sleep(1.5)

    print(f"\nFetched {len(prices)}/{len(SYMBOL_MAP)} prices")

    # 1a. Second pass — if some tickers are still missing (e.g. all batch paths
    # failed and per-ticker calls got 429'd), wait out the rate-limit window and
    # retry. Previously these fell through to "keeping existing value", silently
    # leaving a prior-session close in App.jsx while the workflow reported success.
    missing = [t for t in SYMBOL_MAP if t not in prices]
    if missing:
        print(f"\n⚠  {len(missing)} ticker(s) still missing: {', '.join(missing)}")
        print("   Cooling down 75s to clear the rate limit, then retrying…")
        time.sleep(75)
        for ticker in missing:
            result = fetch_price(ticker, SYMBOL_MAP[ticker])
            if result:
                prices[ticker] = result
                sign = "+" if result["day"] >= 0 else ""
                print(f"   ✅ {ticker:<14} ₹{result['px']:>10.2f}  {sign}{result['day']:.2f}%  (2nd pass)")
            else:
                print(f"   ❌ {ticker:<14} still failing")
            time.sleep(2.0)
        print(f"\nAfter second pass: {len(prices)}/{len(SYMBOL_MAP)} prices")

    # 1b. Third pass — a symbol that fails two passes (BDL has been the recurring
    # straggler) gets one more attempt after a longer cooldown, spaced very wide.
    # This is the last line of defence before we accept a prior-session close.
    still_missing = [t for t in SYMBOL_MAP if t not in prices]
    if still_missing:
        print(f"\n⚠  {len(still_missing)} still missing after 2 passes: {', '.join(still_missing)}")
        print("   Final cooldown 120s, then one more spaced retry…")
        time.sleep(120)
        for ticker in still_missing:
            result = fetch_price(ticker, SYMBOL_MAP[ticker])
            if result:
                prices[ticker] = result
                sign = "+" if result["day"] >= 0 else ""
                print(f"   ✅ {ticker:<14} ₹{result['px']:>10.2f}  {sign}{result['day']:.2f}%  (3rd pass)")
            else:
                print(f"   ❌ {ticker:<14} still failing after 3 passes")
            time.sleep(3.0)
        print(f"\nAfter third pass: {len(prices)}/{len(SYMBOL_MAP)} prices")

    # Surface incomplete coverage as a GitHub Actions annotation so it is visible on
    # the run page — a "success" conclusion alone hid this failure mode before.
    unresolved = [t for t in SYMBOL_MAP if t not in prices]
    if unresolved:
        print(f"::warning title=Stale prices::{len(unresolved)} ticker(s) kept a prior-session "
              f"close (fetch failed twice): {', '.join(unresolved)}")

    if len(prices) < 10:
        print("Too few prices — aborting to avoid corrupting the file.")
        raise SystemExit(1)

    # 1b. Staleness guard — Yahoo sometimes serves a cached prior-session quote for a
    # few symbols while reporting success. Most tickers carry the latest session's
    # timestamp, so anything materially older than the newest is stale. Retry those
    # once, then report loudly so the failure is visible in the workflow log.
    STALE_TOLERANCE = 6 * 3600   # seconds behind the newest quote before we call it stale
    def stale_tickers(pr):
        stamps = [v["ts"] for v in pr.values() if v.get("ts")]
        if not stamps:
            return []
        newest = max(stamps)
        return [t for t, v in pr.items() if v.get("ts") and v["ts"] < newest - STALE_TOLERANCE]

    stale = stale_tickers(prices)
    if stale:
        print(f"\n⚠  {len(stale)} stale quote(s) detected (prior-session close): {', '.join(stale)}")
        print("   Retrying those symbols…")
        for ticker in stale:
            time.sleep(1.0)
            retry = fetch_price(ticker, SYMBOL_MAP[ticker])
            if retry and retry.get("ts", 0) > prices[ticker].get("ts", 0):
                prices[ticker] = retry
                print(f"   ✅ {ticker:<14} refreshed to ₹{retry['px']:.2f}")
            else:
                print(f"   ⚠  {ticker:<14} still stale — patching prior close (verify manually)")
        still = stale_tickers(prices)
        if still:
            print(f"\n⚠  STALE AFTER RETRY: {', '.join(still)} — these carry a prior-session close.")
        else:
            print("\n✅ All quotes now current after retry.")
    else:
        print("✅ Staleness check passed — all quotes from the latest session.")

    # 1b'. Flat-snapshot guard. A flat quote (0.00%) passes every check above, so a
    # snapshot in which many names are flat is re-fetched through the other paths, and
    # any quote that is still flat afterwards is dropped: its row keeps what App.jsx
    # already holds instead of taking the previous session's close under a new date.
    fetched_ts = max((r.get("ts") or 0) for r in prices.values()) if prices else 0
    flat = [t for t, v in prices.items() if is_flat(v)]
    dropped = []
    if len(flat) >= max(FLAT_MIN, FLAT_FRAC * len(prices)):
        print(f"\n⚠  Flat snapshot: {len(flat)}/{len(prices)} quotes show 0.00% "
              f"({', '.join(flat)}). Yahoo is likely serving the previous close as the new bar.")
        resolve_flat(prices, flat)
        dropped = [t for t in flat if is_flat(prices[t])]
        for t in dropped:
            prices.pop(t)
        if dropped:
            print(f"::warning title=Flat upstream quotes::{len(dropped)} ticker(s) returned the "
                  f"previous close as the new session on every path and were NOT written: "
                  f"{', '.join(dropped)}")
        else:
            print("   ✅ Every flat quote resolved on a second path.")

    # 1c. Derive the label date from the MARKET SESSION, not wall-clock execution
    # time. GitHub sometimes fires this scheduled job many hours late (cron drift
    # under load); when a run lands after ~18:30 UTC it is already the next calendar
    # day in IST, which previously mislabeled the commit/banner by +1 day (e.g. a
    # Fri-session run firing 21:00 UTC Fri = 02:30 IST Sat was tagged "Sat"). The
    # fetched quotes carry the exchange's own regularMarketTime ("ts"); the latest
    # of those is the true session date regardless of when the job actually runs.
    session_ts = max((r.get("ts") or 0) for r in prices.values()) if prices else fetched_ts
    if session_ts:
        session_date = datetime.fromtimestamp(session_ts, ist)
        session_str = session_date.strftime("%-d %b %Y")
        if session_str != date_str:
            print(f"   ⓘ  Label date corrected to session date {session_str} "
                  f"(wall-clock IST was {date_str} — run fired late)")
        date_str = session_str
    # Expose the resolved session date to the workflow so the commit message matches
    # the banner (and is immune to the same wall-clock drift in the YAML).
    gh_env = os.environ.get("GITHUB_ENV")
    if gh_env:
        try:
            with open(gh_env, "a", encoding="utf-8") as fh:
                fh.write(f"SESSION_DATE={date_str}\n")
        except OSError:
            pass

    # 1d. Live-session guard. GitHub often fires this job hours late; a run that lands
    # while NSE is still trading (seen 1 Dec and 11 Dec 2026, ~14:45-15:15 IST) would
    # write an intraday snapshot into STOCKS labelled as that session's close. Static
    # px must only ever hold completed-session closes, so leave App.jsx untouched (the
    # workflow then finds no diff and skips the commit) and let the post-close backup
    # run or the next day's run record the settled close.
    now_ist = datetime.now(ist)
    if session_is_live(session_ts, now_ist):
        print(f"\nⓘ  Session {date_str} is still trading ({now_ist:%H:%M} IST): skipping the "
              "intraday patch; a post-close run will record the settled close.")
        return

    # 2. Read App.jsx
    with open(APP_JSX, "r", encoding="utf-8") as f:
        code = f.read()

    # 2a. Session guard, using the PX_SESSION marker above STOCKS.
    #   * A newest quote older than the file's session is never written (a late run must
    #     not roll the file back).
    #   * A single ticker whose own quote is older than the file's session is skipped.
    #   * Within the same session, a flat quote never overwrites a non-flat one: the file
    #     already holds a verified close for this session (1 Jan 2027: the file had the
    #     correct closes and a 02:26 IST run overwrote 24 of them with Dec 31 closes).
    marker = read_marker(code)
    sess_day = datetime.fromtimestamp(session_ts, IST).date() if session_ts else None
    held = existing_quotes(code)
    skipped = []
    if marker and sess_day and sess_day < marker:
        print(f"\nⓘ  Newest quote is for {sess_day}, older than the file's session {marker}: "
              "nothing to write.")
        step_summary([f"### Daily Market Update: nothing written",
                      f"Newest quote ({sess_day}) is older than the file's session ({marker})."])
        return
    if marker:
        for t in list(prices):
            q = prices[t]
            own = date.fromisoformat(q["sess"]) if q.get("sess") else sess_day
            if own and own < marker:
                skipped.append(t); prices.pop(t); continue
            if (own == marker and is_flat(q) and t in held and abs(held[t][1]) >= FLAT_EPS):
                skipped.append(t); prices.pop(t)
        if skipped:
            print(f"   ⓘ  Kept the file's {marker} values for {len(skipped)} ticker(s) whose "
                  f"quote is older or flat: {', '.join(skipped)}")

    # 3. Patch prices (numerically unchanged rows are left as they are)
    code, changed = patch_stocks(code, prices)

    report = [f"### Daily Market Update: session {date_str}",
              f"- Quotes kept after checks: {len(prices)}/{len(SYMBOL_MAP)}"
              f" (sources: {', '.join(sorted(set(v.get('src', '?') for v in prices.values()))) or 'none'})",
              f"- Rows changed in STOCKS: {changed}"]
    if dropped:
        report.append(f"- Not written, flat on every path: {', '.join(dropped)}")
    if skipped:
        report.append(f"- Kept file values (older or flat quote): {', '.join(skipped)}")
    if unresolved:
        report.append(f"- Fetch failed: {', '.join(unresolved)}")

    if changed == 0:
        if dropped and sess_day and (marker is None or sess_day > marker):
            # A newer session exists but not one close for it could be verified. Fail the
            # run so it shows red in the Actions history instead of a quiet "success".
            print(f"::error title=No verified closes::Session {sess_day} is newer than the file's "
                  f"{marker or 'unmarked'} session, but every quote for it was flat or failed; "
                  "App.jsx left unchanged.")
            step_summary(report + ["- **Result: no verified closes, file left unchanged**"])
            raise SystemExit(1)
        if dropped or skipped:
            print(f"\n✅ No verified change: App.jsx keeps its {marker or 'current'} closes.")
        else:
            print(f"\n✅ App.jsx already holds these closes for {date_str}: nothing to change.")
        step_summary(report + ["- Result: no change, no commit"])
        return

    # 3a. Record the session the file now holds
    if sess_day:
        code = write_marker(code, max(sess_day, marker) if marker else sess_day)

    # 4. Patch geo banner date
    code = patch_date_banner(code, date_str)

    # 5. Patch geo event date range (war started 28 Feb)
    code = patch_geo_event_date(code, date_str)

    # 6. Write back
    with open(APP_JSX, "w", encoding="utf-8") as f:
        f.write(code)

    print(f"\n✅ App.jsx patched — {changed} of {len(prices)} verified stock prices changed for {date_str}")
    step_summary(report + ["- Result: App.jsx patched"])


if __name__ == "__main__":
    main()
