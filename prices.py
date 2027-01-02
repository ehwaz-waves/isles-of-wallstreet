#!/usr/bin/env python3
"""The share prices of the Isles of Wall Street: the last finished sessions in steps of five minutes and about a year of closes, for every company in data.json, SPY, QQQ, the corn fund and the balloon's ANT, in one
file, prices.json, beside the page. From Databento's US Equities Mini (EQUS.MINI), whose licence lets its prices be shown to anyone without a fee, with the credit "Data Provided by
Databento". Its history comes the day after, so the page replays the last finished session at the same time of day, and says which day it is.

    python3 prices.py OUT [--old URL_OR_FILE] [--most DOLLARS] [--data data.json]

The key comes from DATABENTO_API_KEY and is never printed. --old: the file the site serves now. Up to date, it's kept as it is and nothing is bought; a few sessions behind, only
what's new is fetched; else everything. --most: the most one run may spend, in dollars, 1 if not given. Databento quotes each request first, for nothing, and none is sent if they'd
come to more. Without a key, or when Databento fails, the old file is written again, or none, and the page then shows no price. A price is a trade's, in cents, and never filled in: a
step without a trade keeps the last one. A split (a price that wakes up at a half, a quarter, ... of the night before's) is found by itself, the days before it divided, and said in
the file. Standard library only."""
import argparse
import base64
import csv
import io
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
from decimal import ROUND_HALF_UP, Decimal
from zoneinfo import ZoneInfo

VERSION = 1
SET = "EQUS.MINI"
HOST = "https://hist.databento.com/v0/"
NY = ZoneInfo("America/New_York")
BELL, CLOSE, HALF, STEP = 9 * 60 + 30, 16 * 60, 13 * 60, 5        # minutes of a New York day
DAYS, PATHS, BEHIND = 260, 3, 5          # sessions of closes kept (260 since Dec 30, 2026: a year and some, for the 200-day average and 12 months of momentum in the page's rough scores); sessions kept in steps of five minutes; the most sessions a file may be behind and be brought up to date
EXTRA = ("SPY", "CORN", "QQQ")            # the fund of the whole S&P 500, for the sea; Teucrium's corn fund, for what a crop brings in the game; the Nasdaq 100's, for the rough scores' momentum against it (both since Dec 30, 2026)
BESIDE = ("ANT",)                         # Anthropic's, for the balloon alone (Jan 1, 2027). Its closes stand apart from the others', in "beside": whatever sells packs reads "close", here and on the tournament's server, and no building sells any on it
NEWER = ("CORN", "QQQ")                  # a file from before these came in is no longer carried on, but it's what the site keeps if a run fails
# the usual splits, as how many new shares one old one becomes, each with how near the night's jump must come to it to be taken for one: three for two only very near, as a real
# fall of a third overnight can happen (StoneX's of Jul 20, 2026 woke at 0.6668 of the night before's, and its fall of Nov 19 was no split)
RATIOS = ((1.5, 0.01),) + tuple((n, 0.07) for n in (2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 100))


class Failed(Exception):
    pass


# ---------------------------------------------------------------- the days the US market is open, by the NYSE's rules (the page's market.js has the same)
def easter(y):
    a, b, c = y % 19, y // 100, y % 100
    d = (19 * a + b - b // 4 - (b - (b + 8) // 25 + 1) // 3 + 15) % 30
    e = (32 + 2 * (b % 4) + 2 * (c // 4) - d - c % 4) % 7
    f = d + e - 7 * ((a + 11 * d + 22 * e) // 451) + 114
    return date(y, f // 31, f % 31 + 1)


def nth(y, m, wd, n):
    """The n-th weekday wd (Monday is 0) of a month."""
    first = date(y, m, 1)
    return first + timedelta(days=(wd - first.weekday()) % 7 + 7 * (n - 1))


_HOLIDAYS = {}


def holidays(y):
    if y not in _HOLIDAYS:
        may = date(y, 5, 31)
        out = {nth(y, 1, 0, 3), nth(y, 2, 0, 3), easter(y) - timedelta(days=2), may - timedelta(days=may.weekday()), nth(y, 9, 0, 1), nth(y, 11, 3, 4)}
        for m, d in ((1, 1), (6, 19), (7, 4), (12, 25)):     # a Sunday's holiday is kept on Monday, a Saturday's on Friday, but New Year's Day isn't made up in the old year
            x = date(y, m, d)
            if x.weekday() == 6:
                x += timedelta(days=1)
            elif x.weekday() == 5:
                if m == 1:
                    continue
                x -= timedelta(days=1)
            out.add(x)
        _HOLIDAYS[y] = out
    return _HOLIDAYS[y]


def trading(d):
    return d.weekday() < 5 and d not in holidays(d.year)


def closes(d):
    """The minute the session closes: 1 PM on the half days."""
    return HALF if (d.month, d.day) in ((7, 3), (12, 24)) or d == nth(d.year, 11, 3, 4) + timedelta(days=1) else CLOSE


def steps(d):
    return (closes(d) - BELL) // STEP


def at(d, minute):
    """The instant, in UTC, of a minute of a New York day."""
    return datetime(d.year, d.month, d.day, minute // 60, minute % 60, tzinfo=NY).astimezone(timezone.utc)


def before(d):
    d -= timedelta(days=1)
    while not trading(d):
        d -= timedelta(days=1)
    return d


def after(d):
    d += timedelta(days=1)
    while not trading(d):
        d += timedelta(days=1)
    return d


def newest(end):
    """The newest session whose close the data reaches."""
    d = end.astimezone(NY).date()
    while not trading(d) or at(d, closes(d)) > end:
        d -= timedelta(days=1)
    return d


def back(last, n):
    out = [last]
    while len(out) < n:
        out.append(before(out[-1]))
    return out[::-1]


def cents(x):
    """A price as Databento writes it, in cents: a trade at a half cent goes up to the next."""
    return int((Decimal(x) * 100).to_integral_value(ROUND_HALF_UP))


# ---------------------------------------------------------------- Databento: a quote, then the bars
class Feed:
    def __init__(self, key, get=None):
        self.key, self.get = key, get or self.http

    def http(self, path, params):
        req = urllib.request.Request(HOST + path + "?" + urllib.parse.urlencode(params), headers={"Authorization": "Basic " + base64.b64encode((self.key + ":").encode()).decode(), "User-Agent": "isles-of-wallstreet-prices"})
        for n in range(3):
            try:
                with urllib.request.urlopen(req, timeout=180) as r:
                    return r.read().decode("utf-8")
            except urllib.error.HTTPError as e:
                if e.code < 500 or n == 2:
                    raise Failed(f"{path}: HTTP {e.code}: {e.read()[:240].decode('utf-8', 'replace')}") from None
            except (urllib.error.URLError, OSError) as e:
                if n == 2:
                    raise Failed(f"{path}: {e}") from None
            time.sleep(10 * (n + 1))

    def end(self):
        """How far the history reaches now, for both kinds of bar."""
        got = json.loads(self.get("metadata.get_dataset_range", {"dataset": SET}))["schema"]
        return min(datetime.fromisoformat(got[s]["end"][:19]).replace(tzinfo=timezone.utc) for s in ("ohlcv-1m", "ohlcv-1h"))

    def cost(self, q):
        return float(self.get("metadata.get_cost", {**q, "dataset": SET, "stype_in": "raw_symbol"}))

    def bars(self, q):
        """[(instant, symbol, open, close)] in cents."""
        text = self.get("timeseries.get_range", {**q, "dataset": SET, "stype_in": "raw_symbol", "encoding": "csv", "pretty_px": "true", "pretty_ts": "true", "map_symbols": "true", "compression": "none"})
        out = []
        for row in csv.DictReader(io.StringIO(text)):
            out.append((datetime.fromisoformat(row["ts_event"][:19]).replace(tzinfo=timezone.utc), row["symbol"], cents(row["open"]), cents(row["close"])))
        return out


def ask(names, schema, start, end):
    return {"symbols": ",".join(names), "schema": schema, "start": start.strftime("%Y-%m-%dT%H:%M"), "end": end.strftime("%Y-%m-%dT%H:%M")}


# ---------------------------------------------------------------- from bars to the file's numbers
def by_day(bars):
    """{symbol: {New York day: [(minute of the day, open, close)]}}, in order."""
    out = {}
    for ts, sym, o, c in sorted(bars):
        e = ts.astimezone(NY)
        out.setdefault(sym, {}).setdefault(e.date(), []).append((e.hour * 60 + e.minute, o, c))
    return out


def close_of(hours, d):
    """The last trade before the close, from hourly bars: the close of the hour that ends at the bell, or of the last one before it from 9 AM on; None if it had no trade."""
    got = [b for b in hours.get(d, []) if 9 * 60 <= b[0] < closes(d)]
    return got[-1][2] if got else None


def path_of(minutes, d, prev):
    """The price at every step of a session, the open to the close: at 9:30 the first trade's, if it came in that minute, else the last price before it; at each step after,
    the last trade before it. None with no trade at all and no price before."""
    bars = [(m - BELL, o, c) for m, o, c in minutes.get(d, []) if BELL <= m < closes(d)]
    first = bars[0][1] if bars and bars[0][0] == 0 else prev if prev is not None else bars[0][1] if bars else None
    if first is None:
        return None
    out, i, last = [first], 0, first
    for k in range(1, steps(d) + 1):
        while i < len(bars) and bars[i][0] < STEP * k:
            last = bars[i][2]
            i += 1
        out.append(last)
    return out


def split_at(hours, p, d, prev):
    """The split between session p and session d, as how many new shares one old one became (a half is two old for one new), or None: the first trade of d's morning
    against the last of p's evening, at one of the usual ratios."""
    eve = hours.get(p) or []
    base = eve[-1][2] if eve else prev
    morning = hours.get(d) or []
    if not base or not morning:
        return None
    g = morning[0][1] / base
    for n, near in RATIOS:
        if abs(g * n - 1) < near:
            return n
        if n >= 2 and abs(g / n - 1) < near:      # a reverse split: one new share for n old
            return round(1 / n, 6)
    return None


def divide(seq, n):
    return [None if v is None else max(1, int(v / n + 0.5)) for v in seq]


def build(names, days, hours, minutes, old=None):
    """The file's numbers for these sessions, in order. old: the file this one carries on, whose last session comes right before the first of days. Every price is said as the
    shares are now: a split found on a day divides every price before it, kept or new, as it's met."""
    close = {t: list(old["close"][t]) if old else [] for t in names}
    paths = {d: dict(v) for d, v in (old or {}).get("paths", {}).items()}
    splits = list((old or {}).get("splits", []))
    have = [date.fromisoformat(x) for x in old["days"]] if old else []
    stepped = set(days[-PATHS:])
    for d in days:
        p, row = (have[-1] if have else None), {}
        for t in names:
            prev = close[t][-1] if close[t] else None
            n = split_at(hours.get(t, {}), p, d, prev) if p else None
            if n:
                close[t] = divide(close[t], n)
                for q in paths.values():
                    if q.get(t):
                        q[t] = divide(q[t], n)
                prev = close[t][-1]
                splits.append({"t": t, "day": d.isoformat(), "n": n})
            c = close_of(hours.get(t, {}), d)
            q = path_of(minutes.get(t, {}), d, prev) if d in stepped else None
            if q:
                row[t] = q
            close[t].append(q[-1] if q else c if c is not None else prev)      # a path's last price is the day's close: one number, from one kind of bar
        if d in stepped:
            paths[d.isoformat()] = row
        have.append(d)
    keep = have[-DAYS:]
    out_days, cut = [x.isoformat() for x in keep], len(have) - len(keep)
    return {"v": VERSION, "set": SET, "by": "Databento", "days": out_days, "close": {t: close[t][cut:] for t in names},
            "paths": {d: v for d, v in sorted(paths.items()) if d in out_days[-PATHS:]},
            "splits": [s for s in splits if s["t"] in names and s["day"] in out_days]}      # every split of the file's sessions: the page's game turns its bottles by them


# ---------------------------------------------------------------- what stands beside the companies
def apart(f):
    """The file as it's written: the closes of BESIDE out of "close", in a place of their own."""
    close = {t: v for t, v in f["close"].items() if t not in BESIDE}
    return {**f, "close": close, "beside": {t: f["close"][t] for t in BESIDE if t in f["close"]}}


def whole(f):
    """A written file with every close in one place again, to be carried on."""
    f = dict(f)
    return {**f, "close": {**f["close"], **f.pop("beside", {})}}


# ---------------------------------------------------------------- what a file must be
def check(f, names):
    """Raises Failed unless f is a file of this kind, for exactly these names."""
    try:
        assert f["v"] == VERSION and f["set"] == SET and f["by"] == "Databento"
        days = [date.fromisoformat(x) for x in f["days"]]
        assert 0 < len(days) <= DAYS and days == sorted(set(days)) and all(trading(d) for d in days)
        assert all(after(a) == b for a, b in zip(days, days[1:])), "a session is missing"
        assert not set(f["close"]) & set(BESIDE) and set(f.get("beside", {})) <= set(BESIDE)
        assert sorted([*f["close"], *f.get("beside", {})]) == sorted(names)
        for t, v in [*f["close"].items(), *f.get("beside", {}).items()]:
            assert len(v) == len(days) and all(x is None or (isinstance(x, int) and 0 < x < 10 ** 9) for x in v), t
        assert set(f["paths"]) <= set(f["days"][-PATHS:])
        for d, row in f["paths"].items():
            assert set(row) <= set(names)
            for t, v in row.items():
                assert len(v) == steps(date.fromisoformat(d)) + 1 and all(isinstance(x, int) and 0 < x < 10 ** 9 for x in v), (d, t)
        for s in f["splits"]:
            assert s["t"] in names and s["day"] in f["days"] and s["n"] > 0
        assert set(f) <= {"v", "set", "by", "taken", "days", "close", "beside", "paths", "splits"}
    except (AssertionError, KeyError, TypeError, ValueError) as e:
        raise Failed(f"not a prices file of this kind: {e}") from None
    return f


def load(where, names, say=print):
    """The file the site has now, if it's one of this kind, or None."""
    if not where:
        return None
    try:
        if where.startswith("https://"):
            with urllib.request.urlopen(urllib.request.Request(where, headers={"User-Agent": "isles-of-wallstreet-prices"}), timeout=60) as r:
                raw = r.read()
        else:
            with open(where, "rb") as r:
                raw = r.read()
        f = json.loads(raw)
        return check(f, [t for t in names if (t not in NEWER or t in f["close"]) and (t not in BESIDE or t in f.get("beside", {}))])
    except (Failed, OSError, ValueError, KeyError, TypeError, urllib.error.URLError) as e:      # also something else altogether at that address: {}, null, a word
        say(f"the old file can't be carried on ({str(e)[:160]}): everything is fetched")
        return None


# ---------------------------------------------------------------- a run
def update(feed, names, old, most, say=print):
    """The new file, or old as it is when it's up to date."""
    end = feed.end()
    last = newest(end)
    if old and sorted([*old["close"], *old.get("beside", {})]) != sorted(names):
        say("the old file is from before a name was added: everything is fetched")
        old = None
    if old and len(old["days"]) < DAYS:
        say(f"the old file holds {len(old['days'])} sessions, fewer than the {DAYS} kept now: everything is fetched")
        old = None
    if old and old["days"][-1] == last.isoformat():
        say(f"up to date: the newest session, {last}, is in the file already. Nothing bought")
        return old
    o = date.fromisoformat(old["days"][-1]) if old else None
    new = []
    if o and o < last:
        d = after(o)
        while d <= last and len(new) <= BEHIND:
            new.append(d)
            d = after(d)
    if new and len(new) <= BEHIND:               # carry the old one on: from its last close, for the evening's trades that tell a split
        days, base, start = new, old, at(o, closes(o))
        say(f"{len(new)} new session(s) after {o}: {new[0]} to {new[-1]}")
    else:
        days, base = back(last, DAYS), None
        start = datetime(days[0].year, days[0].month, days[0].day, tzinfo=NY).astimezone(timezone.utc)
        say(f"everything: {len(days)} sessions, {days[0]} to {last}")
    asks = [("ohlcv-1h", ask(names, "ohlcv-1h", start, at(last, closes(last))))] + [("ohlcv-1m", ask(names, "ohlcv-1m", at(d, BELL), at(d, closes(d)))) for d in days[-PATHS:]]
    price = sum(feed.cost(q) for _, q in asks)
    if price > most:
        raise Failed(f"it would cost ${price:.2f}, over the ${most:.2f} a run may spend")
    say(f"Databento's quote: ${price:.4f} for {len(asks)} requests")
    hours, minutes = by_day(feed.bars(asks[0][1])), {}
    for _, q in asks[1:]:
        for t, v in by_day(feed.bars(q)).items():
            minutes.setdefault(t, {}).update(v)
    f = apart(build(names, days, hours, minutes, whole(base) if base else None))
    for s in f["splits"]:
        if not base or s not in base["splits"]:
            say(f"a split: {s['t']} on {s['day']}, {s['n']} new for one old")
    return check(f, names)


def main(argv=None, env=os.environ, get=None, out=sys.stdout):
    a = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    a.add_argument("out")
    a.add_argument("--old")
    a.add_argument("--most", type=float, default=1.0)
    a.add_argument("--data", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "data.json"))
    args = a.parse_args(argv)
    say = lambda s: print(s, file=out, flush=True)
    with open(args.data, encoding="utf-8") as r:
        names = sorted(json.load(r)["companies"]) + list(EXTRA + BESIDE)
    old = load(args.old, names, say)
    key = env.get("DATABENTO_API_KEY", "").strip()
    try:
        if not key:
            raise Failed("no key in DATABENTO_API_KEY")
        f = update(Feed(key, get), names, old, args.most, say)
        f = {**f, "taken": f.get("taken") if f is old else datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")}
    except Failed as e:
        say(f"::warning::no new prices: {e}" + (". The old file stays" if old else ". The page goes without prices"))
        f = old
    if f is None:
        if os.path.exists(args.out):
            os.remove(args.out)
        return 0
    with open(args.out, "w", encoding="utf-8") as w:
        json.dump(f, w, separators=(",", ":"), sort_keys=True)
    say(f"{args.out}: {len(f['days'])} sessions to {f['days'][-1]}, {len(f['paths'])} in steps of five minutes, {len(f['close']) + len(f.get('beside', {}))} names")
    return 0


if __name__ == "__main__":
    sys.exit(main())
