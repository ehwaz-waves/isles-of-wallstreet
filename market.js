"use strict";
(function (root) {
  var MIN = 60000, DAY = 86400000, BELL = 9 * 60 + 30, CLOSE = 16 * 60, HALF = 13 * 60, STEP = 5, RATE = 0.037, FORGET = 0.94;
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  function iso(y, m, d) { return y + "-" + pad(m) + "-" + pad(d); }
  function parts(day) { return day.split("-").map(Number); }
  function utc(day) { var p = parts(day); return Date.UTC(p[0], p[1] - 1, p[2]); }
  function shift(day, n) { var d = new Date(utc(day) + n * DAY); return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); }
  function dow(day) { return new Date(utc(day)).getUTCDay(); }
  var WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function nth(y, m, wd, n) { return 1 + (wd - new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 7) % 7 + 7 * (n - 1); }

  function summer(y) { return [Date.UTC(y, 2, nth(y, 3, 0, 2), 7), Date.UTC(y, 10, nth(y, 11, 0, 1), 6)]; }
  function offset(ms) { var s = summer(new Date(ms).getUTCFullYear()); return ms >= s[0] && ms < s[1] ? -4 : -5; }
  function et(ms) { var d = new Date(ms + offset(ms) * 3600000); return { day: iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()), min: d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60 }; }
  function at(day, min) { var t = utc(day) + 5 * 3600000 + min * MIN; return offset(t - 3600000) === -4 ? t - 3600000 : t; }

  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - c % 4) % 7, f = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114;
    return iso(y, Math.floor(f / 31), f % 31 + 1);
  }
  var HOLIDAYS = {};
  function holidays(y) {
    if (HOLIDAYS[y]) return HOLIDAYS[y];
    var out = {}, may = dow(iso(y, 5, 31));
    [iso(y, 1, nth(y, 1, 1, 3)), iso(y, 2, nth(y, 2, 1, 3)), shift(easter(y), -2), iso(y, 5, 31 - (may + 6) % 7), iso(y, 9, nth(y, 9, 1, 1)), iso(y, 11, nth(y, 11, 4, 4))].forEach(function (d) { out[d] = true; });
    [[1, 1], [6, 19], [7, 4], [12, 25]].forEach(function (q) {
      var d = iso(y, q[0], q[1]), w = dow(d);
      if (w === 0) d = shift(d, 1); else if (w === 6) { if (q[0] === 1) return; d = shift(d, -1); }
      out[d] = true;
    });
    return HOLIDAYS[y] = out;
  }
  function trading(day) { var w = dow(day); return w > 0 && w < 6 && !holidays(parts(day)[0])[day]; }
  function closes(day) { var p = parts(day); return (p[1] === 7 && p[2] === 3) || (p[1] === 12 && p[2] === 24) || day === shift(iso(p[0], 11, nth(p[0], 11, 4, 4)), 1) ? HALF : CLOSE; }
  function steps(day) { return (closes(day) - BELL) / STEP; }
  function nextDay(day) { do { day = shift(day, 1); } while (!trading(day)); return day; }
  function prevDay(day) { do { day = shift(day, -1); } while (!trading(day)); return day; }

  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function stream(seed) { var a = hash(seed); return function () { a = (a + 1831565813) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function roll(seed, step) { return stream(seed + ":" + step)(); }
  function cents(x) { return Math.floor(x * 100 + 1e-6) / 100; }
  function r4(x) { return Math.round(x * 10000) / 10000; }

  function open(spec, feed) {
    var M, F = feed && feed.v === 1 && feed.days && feed.close ? feed : null, FI = {}, VAR = {}, BESIDE = F && F.beside || {};
    if (F) F.days.forEach(function (d, i) { FI[d] = i; });
    function isLive(s, ms) { var e = et(ms); return s.day === e.day && e.min >= BELL && e.min < closes(s.day); }
    function stepAt(ms) {
      var e = et(ms), day = e.day, k;
      if (trading(day) && e.min >= BELL) { k = Math.min(Math.floor((e.min - BELL) / STEP), steps(day)); } else { day = prevDay(day); k = steps(day); }
      return { day: day, k: k, at: at(day, BELL + k * STEP) };
    }
    function known(key) { return !!(F && F.close[key]); }
    function replays(day) { return prevDay(day); }
    function fi(day) { var i = F ? FI[prevDay(day)] : undefined; return i === undefined ? -1 : i; }
    function rClose(key, i) { var v = i >= 0 ? (F.close[key] || BESIDE[key])[i] : null; return v === null || v === undefined ? null : v / 100; }
    function rAt(key, day, k) {
      var i = fi(day), p;
      if (i < 0) return null;
      if (k >= steps(day)) return rClose(key, i);
      p = (F.paths[F.days[i]] || {})[key];
      return p ? p[Math.min(k, p.length - 1)] / 100 : null;
    }
    function rQuote(key, ms) {
      var s = stepAt(ms), i = fi(s.day), p = rAt(key, s.day, s.k), prev, j;
      if (p === null) {
        for (j = F.days.length - 1; j >= 0 && rClose(key, j) === null; j--) {  }
        if (j < 0) return null;
        prev = j ? rClose(key, j - 1) : null;
        return { price: rClose(key, j), open: null, prev: prev, change: prev ? rClose(key, j) / prev - 1 : null, day: null, of: F.days[j], k: null, at: null, live: false, old: true };
      }
      prev = i > 0 ? rClose(key, i - 1) : null;
      return { price: p, open: rAt(key, s.day, 0), prev: prev, change: prev ? p / prev - 1 : null, day: s.day, of: F.days[i], k: s.k, at: s.at, live: isLive(s, ms), old: false };
    }
    function rVar(key, i) {
      var at_ = key + ":" + i;
      if (VAR[at_] !== undefined) return VAR[at_];
      var c = F.close[key], v = 0, n = 0, r;
      for (var j = 1; j < i; j++) {
        if (!c[j - 1] || !c[j]) continue;
        r = Math.log(c[j] / c[j - 1]); n++;
        v = n <= 20 ? v + (r * r - v) / n : FORGET * v + (1 - FORGET) * r * r;
      }
      return VAR[at_] = n < 20 ? null : v;
    }
    function ground(key, ms) {
      var q = quote(key, ms), c, i, sum = 0, n = 0;
      if (!q) return null;
      c = F.close[key]; i = FI[q.of];
      for (var j = i - 1; j >= 0 && n < 49; j--, n++) { if (!c[j]) return null; sum += c[j] / 100; }
      return n < 49 ? null : q.price / ((sum + q.price) / 50) - 1;
    }
    function sacks(keys, ms, r, n) {
      if (!F) return [];
      var s = stepAt(ms), i = fi(s.day), out = [];
      i = i < 0 ? F.days.length - 1 : s.k >= steps(s.day) ? i : i - 1;
      keys.forEach(function (t) {
        var c = known(t) && r.never.indexOf(t) < 0 && i + 1 >= r.high ? F.close[t].slice(i + 1 - r.high, i + 1) : [], top, avg, p;
        if (!c.length || c.some(function (v) { return !v; })) return;
        p = c[c.length - 1]; top = Math.max.apply(null, c); avg = c.slice(-r.average).reduce(function (a, v) { return a + v; }, 0) / r.average;
        if (1 - p / top >= r.fall && p < avg) out.push({ t: t, price: p / 100, high: top / 100, fall: 1 - p / top, under: 1 - p / avg, day: F.days[i] });
      });
      return out.sort(function (a, b) { return b.fall - a.fall || (a.t < b.t ? -1 : 1); }).slice(0, n);
    }
    function since(key, day) {
      if (!known(key) || !F.close.SPY || day < F.days[0]) return null;
      var i = F.days.length - 1, j, c = F.close[key], s = F.close.SPY;
      while (i >= 0 && (F.days[i] > day || !c[i] || !s[i])) i--;
      for (j = F.days.length - 1; j > i && (!c[j] || !s[j]); j--) {  }
      return i < 0 ? null : { from: F.days[i], then: c[i] / 100, last: F.days[j], now: c[j] / 100, ret: c[j] / c[i] - 1, spy: s[j] / s[i] - 1 };
    }
    function corn(ms, r) {
      var s = stepAt(ms), i = fi(s.day), c = F && F.close[r.fund], move;
      if (c) {
        i = i < 0 ? F.days.length - 1 : s.k >= steps(s.day) ? i : i - 1;
        if (i > 0 && c[i] && c[i - 1] && nextDay(F.days[i - 1]) === F.days[i] && (utc(prevDay(s.day)) - utc(F.days[i])) / DAY <= r.stale) {
          move = c[i] / c[i - 1] - 1;
          if (Math.abs(move) <= r.odd) return { pays: cents(r.pays * (1 + move)), move: move, day: F.days[i] };
        }
      }
      return { pays: r.pays, move: null, day: null };
    }
    function sea(ms) {
      var q = F && F.close.SPY ? rQuote("SPY", ms) : null, i, v, before, move;
      if (!q) return null;
      i = FI[q.of]; v = rVar("SPY", i); before = i > 0 ? rClose("SPY", i - 1) : null;
      if (v === null || !before) return null;
      move = Math.log(q.price / before);
      var now = Math.sqrt((FORGET * v + (1 - FORGET) * move * move) * 252) * 100, was = Math.sqrt(v * 252) * 100;
      return { value: now, prev: move < 0 ? was : now, was: was, day: q.of, move: q.price / before - 1, live: q.live, old: q.old };
    }
    var LONG_W = [["trend", 0.23], ["volatility", 0.1]], SHORT_W = [["trigger", 0.35], ["break", 0.2], ["squeeze", 0.15], ["rally", 0.1], ["rotation", 0.1], ["longtrend", 0.2]], LOOK = 10, LEVEL = 0.005, SC = {};
    function clip(x) { return x < -1 ? -1 : x > 1 ? 1 : x; }
    function part(key, cat, w, score) { return { key: key, cat: cat, w: w, score: score === null ? null : Math.round(clip(score) * 1000) / 1000 }; }
    function avgOf(v, n, off) { off = off || 0; if (v.length < n + off) return null; for (var s = 0, j = v.length - n - off; j < v.length - off; j++) s += v[j]; return s / n; }
    function avgs(v, n) { for (var out = [], s = 0, j = 0; j < v.length; j++) { s += v[j]; if (j >= n) s -= v[j - n]; out.push(j >= n - 1 ? s / n : null); } return out; }
    function change(v, n) { return v.length <= n || !v[v.length - 1 - n] ? null : v[v.length - 1] / v[v.length - 1 - n] - 1; }
    function sigma(v, n, least) {
      var w = v.slice(-(n + 1)), r = [], m = 0, s = 0, j;
      for (j = 1; j < w.length; j++) if (w[j] > 0 && w[j - 1] > 0) r.push(Math.log(w[j] / w[j - 1]));
      if (r.length < least) return null;
      for (j = 0; j < r.length; j++) m += r[j];
      m /= r.length;
      for (j = 0; j < r.length; j++) s += (r[j] - m) * (r[j] - m);
      return Math.sqrt(s / (r.length - 1));
    }
    function rsi(v) {
      var n = 14, up = 0, dn = 0, d, j;
      if (v.length < n + 1) return null;
      for (j = 1; j <= n; j++) { up += Math.max(v[j] - v[j - 1], 0); dn += Math.max(v[j - 1] - v[j], 0); }
      up /= n; dn /= n;
      for (j = n + 1; j < v.length; j++) { d = v[j] - v[j - 1]; up = (up * (n - 1) + Math.max(d, 0)) / n; dn = (dn * (n - 1) + Math.max(-d, 0)) / n; }
      return dn === 0 ? (up > 0 ? 100 : 50) : 100 - 100 / (1 + up / dn);
    }
    function momentum(idx, v, q) {
      var tries = [[12, 252], [6, 126]], t, a, b, b0, b1;
      for (t = 0; t < tries.length; t++) {
        if (v.length <= tries[t][1]) continue;
        a = v.length - 1 - tries[t][1]; b = v.length - 1 - 21; b0 = q(idx[a]); b1 = q(idx[b]);
        if (!(v[a] && v[b] && b0 && b1)) return null;
        return { months: tries[t][0], own: v[b] / v[a] - 1, bench: b1 / b0 - 1, rel: v[b] / v[a] - 1 - (b1 / b0 - 1) };
      }
      return null;
    }
    function trendOf(idx, v, q) {
      var p = v[v.length - 1], ma2 = avgOf(v, 200), ma1 = avgOf(v, 100), n = ma2 ? 200 : 100, ma = ma2 || ma1, was = avgOf(v, n, 20), out = [], read = {}, sl, mo, m50, m50was;
      if (ma) {
        sl = was ? ma / was - 1 : null; read.lt = { n: n, dist: p / ma - 1, slope: sl };
        out.push(part("lt_trend", "trend", 1, 0.6 * clip((p / ma - 1) / 0.05) + 0.4 * (sl !== null ? clip(sl / 0.03) : 0)));
      } else out.push(part("lt_trend", "trend", 1, null));
      mo = momentum(idx, v, q); read.mom = mo;
      out.push(part("momentum", "trend", 0.75, mo ? mo.rel / 0.4 : null));
      m50 = avgOf(v, 50); m50was = avgOf(v, 50, 10);
      if (m50 && m50was) { read.mid = { dist: p / m50 - 1, slope: m50 / m50was - 1 }; out.push(part("mt_trend", "trend", 0.5, 0.6 * clip((p / m50 - 1) / 0.05) + 0.4 * clip((m50 / m50was - 1) / 0.03))); }
      return { parts: out, read: read };
    }
    function shortState(v) {
      var n = v.length, ma = avgs(v, 50), last = v[n - 1], below = 0, prior = v.slice(-253, -5), j, s;
      for (j = n - LOOK; j < n; j++) if (ma[j] !== null && v[j] < ma[j]) below++;
      s = { close: last, ma50: ma[n - 1], slope: ma[n - 1 - LOOK] ? ma[n - 1] / ma[n - 1 - LOOK] - 1 : null, dist50: last / ma[n - 1] - 1, below: below, low20: Math.min.apply(null, v.slice(-21, -1)), low63: n >= 64 ? Math.min.apply(null, v.slice(-64, -1)) : null, ma200: avgOf(v, 200), rsi: rsi(v) };
      s.dist200 = s.ma200 ? last / s.ma200 - 1 : null;
      s.newHigh = prior.length > 0 && Math.max.apply(null, v.slice(-5)) >= Math.max.apply(null, prior);
      s.nearHigh = prior.length > 0 && last >= 0.97 * Math.max.apply(null, v.slice(-253));
      return s;
    }
    function trigger(s) {
      var d = s.dist50, sl = s.slope, depth;
      if (d >= 0) return -(0.2 + 0.8 * Math.min(1, d / 0.1));
      depth = 0.4 + 0.6 * Math.min(1, -d / 0.02);
      if (sl !== null && sl < -LEVEL) return (0.6 + 0.4 * s.below / LOOK) * depth;
      if (sl !== null && sl <= LEVEL) return (0.25 + 0.25 * s.below / LOOK) * depth;
      return (0.1 + 0.1 * s.below / LOOK) * depth;
    }
    function combine(parts, weights) {
      var total = 0, tw = 0, cats = {};
      weights.forEach(function (c) {
        var w = 0, sum = 0;
        parts.forEach(function (x) { if (x.cat === c[0] && x.score !== null && x.w) { w += x.w; sum += x.w * x.score; } });
        cats[c[0]] = w ? sum / w : null; total += c[1] * (w ? sum / w : 0); tw += c[1];
      });
      return { score: Math.round((50 + 50 * (total / tw)) * 10) / 10, cats: cats };
    }
    function score(key, ms) {
      if (!known(key) || !F.close.QQQ) return null;
      var st = stepAt(ms), i = fi(st.day), idx = [], v = [], Q = F.close.QQQ, qv = [], c = F.close[key], j, k, hi = 0;
      i = i < 0 ? F.days.length - 1 : st.k >= steps(st.day) ? i : i - 1;
      if (SC[key + ":" + i] !== undefined) return SC[key + ":" + i];
      for (j = 0; j <= i; j++) { if (c[j]) { idx.push(j); v.push(c[j] / 100); } if (Q[j]) qv.push(Q[j] / 100); }
      if (v.length < 60) return SC[key + ":" + i] = null;
      var q = function (n) { for (var m = n; m >= 0; m--) if (Q[m]) return Q[m] / 100; return null; };
      var T = trendOf(idx, v, q), sg = sigma(v, 63, 20), s = shortState(v), r20 = change(v, 20), q20 = change(qv, 20), rel = r20 !== null && q20 !== null ? r20 - q20 : null, used, w = 0, sum = 0, L, S, d2 = s.dist200, r = s.rsi;
      var lp = T.parts.concat(sg ? [part("vol63", "volatility", 1, (0.35 - sg * Math.sqrt(252)) / 0.25)] : []);
      used = T.parts.filter(function (x) { return x.score !== null && x.w; });
      used.forEach(function (x) { w += x.w; sum += x.w * x.score; });
      var sp = [part("s_trigger", "trigger", 1, trigger(s)), part("s_low", "break", 1, s.low63 && s.close < s.low63 ? 1 : s.close < s.low20 ? 0.6 : s.close <= s.low20 * 1.02 ? 0.2 : 0)]
        .concat(d2 !== null ? [part("s_200", "break", 1, d2 < -0.015 ? 0.4 + 0.6 * Math.min(1, (-d2 - 0.015) / 0.05) : d2 > 0.015 ? -0.3 * Math.min(1, (d2 - 0.015) / 0.1) : 0)] : [], [part("s_rally", "rally", 1, 0)],
          r !== null ? [part("s_rsi", "squeeze", 1, r >= 70 ? -1 : r >= 60 ? -(r - 60) / 10 : r >= 45 ? 0 : r >= 30 ? 0.3 : -0.3)] : [], [part("s_high", "squeeze", 1, s.newHigh ? -1 : s.nearHigh ? -0.5 : 0)],
          rel !== null ? [part("s_rel", "rotation", 1, -rel / 0.1)] : [], [part("s_trend", "longtrend", 1, w ? -(sum / w) : null)]);
      L = combine(lp, LONG_W); S = combine(sp, SHORT_W);
      for (j = Math.max(0, v.length - 252), k = j; j < v.length; j++) if (v[j] > hi) { hi = v[j]; k = j; }
      return SC[key + ":" + i] = { long: L.score, short: S.score, day: F.days[i], n: v.length, price: v[v.length - 1], high: hi, highDay: F.days[idx[k]], under: 1 - v[v.length - 1] / hi, swing: sg ? sg * Math.sqrt(252) : null, trend: T.read.lt || null, mid: T.read.mid || null,
        mom: T.read.mom, rel: rel, cats: { long: L.cats, short: S.cats }, parts: { long: lp, short: sp }, s: { dist50: s.dist50, slope: s.slope, below: s.below, low20: s.low20, low63: s.low63, dist200: d2, rsi: r, newHigh: s.newHigh, nearHigh: s.nearHigh } };
    }
    function done(ms) { var s = stepAt(ms), i = fi(s.day); return !F ? -1 : i < 0 ? F.days.length - 1 : s.k >= steps(s.day) ? i : i - 1; }
    function gold(key, ms, r) {
      if (!known(key) || !F.close.QQQ) return null;
      var c = F.close[key], Q = F.close.QQQ, idx = [], i = done(ms), j, now;
      function by(n) {
        var a = idx[n - 1], b = idx[n - 1 - r.ahead], sum = 0, old = 0, k, over, slope, ahead;
        if (n < r.average + r.look || n <= r.ahead || !Q[a] || !Q[b]) return null;
        for (k = n - r.average; k < n; k++) { sum += c[idx[k]]; old += c[idx[k - r.look]]; }
        over = c[a] / (sum / r.average) - 1; slope = sum / old - 1; ahead = c[a] / c[b] - Q[a] / Q[b];
        return { gold: over > 0 && slope > r.flat && ahead > 0 ? r.steps.filter(function (s) { return ahead >= s.least; })[0].shine : 0, over: r4(over), slope: r4(slope), ahead: r4(ahead), day: F.days[a] };
      }
      for (j = 0; j <= i; j++) if (c[j]) idx.push(j);
      while (i >= 0 && !Q[i]) i--;
      now = idx.length && idx[idx.length - 1] === i ? by(idx.length) : null;
      if (now) now.was = (by(idx.length - 1) || { gold: 0 }).gold;
      return now;
    }
    function story(T, ms, r) {
      var Q = known("QQQ") ? F.close.QQQ : [], D = [], rows = {}, i = done(ms), today = et(ms).day, last, s0 = null, lost = {}, j, q, out;
      for (j = 0; j <= i; j++) if (Q[j]) D.push(j);
      last = D.length - 1;
      function dayOf(i) { return F.days[D[i]]; }
      function on(n, day) { return (!n.left || day < n.left) && (!n.joined || day >= n.joined); }
      out = { asof: last < 0 ? null : dayOf(last), start: null, ahead: null, breadth: null, read: 0, stage: null, panes: T.names.filter(function (n) { return on(n, today); }).map(function (n) { return { t: n.t, works: null }; }) };
      if (last < 0) return out;
      function row(t) {
        if (!rows[t]) { var x = rows[t] = { v: D.map(function (j) { return known(t) && F.close[t][j] || null; }), s: [0], c: [0] }; x.v.forEach(function (v, i) { x.s.push(x.s[i] + (v || 0)); x.c.push(x.c[i] + (v ? 1 : 0)); }); }
        return rows[t];
      }
      function ret(t, i, n) { var v = row(t).v; return i >= n && v[i] && v[i - n] ? v[i] / v[i - n] - 1 : null; }
      function move(t, i, n, alone) { var a = ret(t, i, n), b = alone ? 0 : ret("QQQ", i, n); return a === null || b === null ? null : a - b; }
      function away(t, i, n) { var x = row(t); return i + 1 < n || !x.v[i] || x.c[i + 1] - x.c[i + 1 - n] < n ? null : x.v[i] / ((x.s[i + 1] - x.s[i + 1 - n]) / n) - 1; }
      function works(t, i) { var a = away(t, i, r.average), m = move(t, i, r.look); return a === null || m === null || row(t).c[i + 1] < r.least ? null : a > 0 && m > 0; }
      function here(i) { return T.names.filter(function (n) { return on(n, dayOf(i)); }); }
      function breadth(i) { var got = here(i).map(function (n) { return works(n.t, i); }).filter(function (w) { return w !== null; }); return [got.filter(Boolean).length, got.length]; }
      function daily(i, alone) { var got = here(i).filter(function (n) { return row(n.t).c[i + 1] >= r.least; }).map(function (n) { return move(n.t, i, 1, alone); }).filter(function (m) { return m !== null; }); return got.length ? got.reduce(function (a, m) { return a + m; }, 0) / got.length : null; }
      function line(alone) { var v = 1, at = {}; at[s0] = 0; for (var i = s0 + 1; i <= last; i++) { v *= 1 + (daily(i, alone) || 0); at[i] = v - 1; } return at; }
      function stage() {
        var back = r.shown + r.hold, share = {}, now = null, off = 0, got = [], i, j, b, st, far;
        for (i = Math.max(0, last - back - r.look); i <= last; i++) { q = breadth(i); share[i] = q[1] >= r.some ? q[0] / q[1] : null; }
        for (i = Math.max(0, last - back); i <= last; i++) {
          b = share[i];
          if ((T.broke && dayOf(i) >= T.broke) || (lost[i] || 0) <= -r.loss) { now = "breaking"; off = 0; got.push([i, now]); continue; }
          if (b === null) continue;
          st = b >= r.most ? "working" : "forming";
          if (b <= r.few) for (j = i - r.look; j < i; j++) if ((share[j] || 0) >= r.most) st = "breaking";
          if (st === "working") { far = here(i).map(function (n) { return away(n.t, i, r.long); }).filter(function (a) { return a !== null; }).sort(function (a, b) { return a - b; }); if (far.length && (far[(far.length - 1) >> 1] + far[far.length >> 1]) / 2 >= r.far) st = "crowded"; }
          off = st === now ? 0 : off + 1;
          if (now === null || off >= r.hold) { now = st; off = 0; }
          got.push([i, now]);
        }
        got = got.slice(r.hold);
        return got.length && got[got.length - 1][0] === last ? got[got.length - 1][1] : null;
      }
      for (j = last; j >= 0 && dayOf(j) >= T.since; j--) s0 = j;
      if (s0 !== null) { q = line(false); var alone = line(true); Object.keys(q).forEach(function (i) { lost[i] = Math.min(q[i], alone[i]); }); out.start = dayOf(s0); out.ahead = r4(q[last]); }
      q = breadth(last); out.breadth = q[0]; out.read = q[1]; out.stage = stage();
      out.panes.forEach(function (p) { for (var i = last; i >= 0 && !row(p.t).v[i]; i--) {  } if (i >= 0 && last - i < r.gone) p.works = works(p.t, i); });
      return out;
    }
    function shields(G, ships, ms) {
      return G.of.map(function (T) {
        var s = ships.filter(function (x) { return x.key === T.ship; })[0], x = story(T, ms, G.rule), halves = x.ahead === null || x.breadth === null || !x.read ? null : (x.ahead > 0 ? 1 : 0) + (x.breadth >= G.rule.most * x.read ? 1 : 0);
        return Object.assign(x, { key: T.ship, theme: T.island, look: x.stage === "breaking" ? "cracked" : halves === null ? "unread" : ["thin", "half", "solid"][halves], press: s && typeof s.times === "number" && G.press[s.sails] ? s.sails : null });
      });
    }
    function balloon(ms, r) {
      if (!F || !BESIDE[r.of]) return null;
      var q = rQuote(r.of, ms), c = BESIDE[r.of], n = 1, past = [], i, prev;
      if (!q || q.of < r.since) return null;
      (F.splits || []).forEach(function (x) { if (x.t === r.of && x.day > r.since) n *= x.n; });
      function high(p) { return Math.round(Math.max(r.least, r.foot + r.double * Math.log(p * n * r.a_dollar) / Math.LN2) * 100) / 100; }
      for (i = FI[q.of] - 1; i >= 0 && F.days[i] >= r.since && past.length < r.trail; i--) if (c[i]) past.unshift({ day: F.days[i], price: c[i] / 100, high: high(c[i] / 100) });
      prev = past.length ? past[past.length - 1] : null;
      return { price: q.price, prev: prev && prev.price, change: prev ? q.price / prev.price - 1 : null, times: q.price * n * r.a_dollar, high: high(q.price), was: prev && prev.high, trail: past, of: q.of, at: q.at, live: q.live, old: q.old };
    }
    function next(ms) {
      var e = et(ms), day = e.day, k;
      if (trading(day) && e.min < closes(day)) k = e.min < BELL ? 0 : Math.floor((e.min - BELL) / STEP) + 1; else { day = nextDay(day); k = 0; }
      return { day: day, k: k, at: at(day, BELL + k * STEP) };
    }
    function closeOf(key, day) { return known(key) ? rAt(key, day, steps(day)) : null; }
    function quote(key, ms) { return known(key) ? rQuote(key, ms) : null; }
    function minutesTo(ms, expiry) {
      var e = et(ms), day = e.day, total = 0;
      if (expiry < day) return 0;
      if (trading(day)) total += Math.max(0, closes(day) - Math.max(e.min, BELL));
      if (expiry === day) return total;
      for (day = nextDay(day); day <= expiry; day = nextDay(day)) total += closes(day) - BELL;
      return total;
    }
    function cdf(x) { var t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989422804014327 * Math.exp(-x * x / 2), p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x >= 0 ? 1 - p : p; }
    function inside(cp, strike, spot) { return Math.max(cp === "C" ? spot - strike : strike - spot, 0); }
    function formula(cp, S, K, T, v) {
      if (T <= 0 || v <= 0) return inside(cp, K, S);
      var sq = v * Math.sqrt(T), d1 = (Math.log(S / K) + (RATE + v * v / 2) * T) / sq, d2 = d1 - sq, df = Math.exp(-RATE * T);
      return cp === "C" ? S * cdf(d1) - K * df * cdf(d2) : K * df * cdf(-d2) - S * cdf(-d1);
    }
    function swing(key, day) {
      var v = !known(key) || fi(day) < 0 ? null : rVar(key, fi(day));
      return v === null ? null : Math.max(0.08, Math.min(2.5, Math.sqrt(v * 252)));
    }
    function smile(v, S, K, T) { var m = Math.log(K / S) / Math.max(Math.sqrt(T), 0.05); return v * Math.min(2.5, 1 + 0.25 * Math.abs(m) * (m < 0 ? 1.5 : 0.8)); }
    function mid(key, cp, strike, expiry, ms) {
      if (!known(key) || ms >= at(expiry, closes(expiry))) return null;
      var s = stepAt(ms), S = rAt(key, s.day, s.k), v = swing(key, s.day), T = minutesTo(s.at, expiry) / (252 * 390);
      return S === null || v === null ? null : Math.max(0.01, formula(cp, S, strike, T, smile(v, S, strike, T)));
    }
    function settle(key, cp, strike, expiry) { var c = closeOf(key, expiry); return c === null ? null : inside(cp, strike, c); }
    function grid(S) { return S < 10 ? 0.5 : S < 50 ? 1 : S < 200 ? 2.5 : S < 500 ? 5 : S < 1000 ? 10 : S < 2500 ? 25 : 50; }
    function expiries(day) {
      var out = [], d = day, n = 0, end = shift(day, 60);
      if (!trading(d)) d = nextDay(d);
      for (; d <= end; d = nextDay(d), n++) if (n < 10 || dow(d) === 5 || !trading(shift(d, 5 - dow(d)))) out.push(d);
      return out;
    }
    function chain(key, ms) {
      if (!known(key)) return null;
      var s = stepAt(ms), S = rAt(key, s.day, s.k), today = et(ms).day, v0 = swing(key, s.day), out = { spot: S, day: s.day, at: s.at, expiries: [] };
      if (S === null || v0 === null) return null;
      expiries(today).forEach(function (x) {
        if (ms >= at(x, closes(x))) return;
        var T = minutesTo(s.at, x) / (252 * 390), g = grid(S), span = Math.max(0.08, 3 * v0 * Math.sqrt(Math.max(T, 1 / 252))), lo = Math.floor(S * (1 - span) / g) * g, hi = Math.ceil(S * (1 + span) / g) * g, rows = [];
        lo = Math.min(lo, Math.floor(S / g) * g - 4 * g); hi = Math.max(hi, Math.ceil(S / g) * g + 4 * g);
        for (var K = Math.max(g, lo); K <= hi + 1e-9; K += g) { var k = Math.round(K * 100) / 100, v = smile(v0, S, k, T); rows.push({ strike: k, call: Math.max(0.01, formula("C", S, k, T, v)), put: Math.max(0.01, formula("P", S, k, T, v)), vol: v }); }
        out.expiries.push({ day: x, days: Math.round((utc(x) - utc(today)) / DAY), T: T, rows: rows });
      });
      return out;
    }
    M = { spec: spec, trading: trading, closes: closes, steps: steps, et: et, at: at, nextDay: nextDay, prevDay: prevDay, last: stepAt, next: next, quote: quote, mid: mid, settle: settle, chain: chain, inside: inside, minutesTo: minutesTo, formula: formula, offset: offset, hash: hash, roll: roll,
      known: known, replays: replays, ground: ground, sacks: sacks, corn: corn, balloon: balloon, since: since, sea: sea, score: score, gold: gold, shields: shields, swing: swing, feed: F ? { days: F.days.length, first: F.days[0], newest: F.days[F.days.length - 1], taken: F.taken || null, by: F.by, qqq: !!F.close.QQQ } : null,
      splits: function () { return F ? (F.splits || []).slice().sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : 0; }) : []; }, newest: function () { return F ? F.days[F.days.length - 1] : null; } };
    return M;
  }

  var SAVE = 1, MOST = 16384, ENDED = 20;
  function fits(text) {
    var big = 1e9, late = 4102444800000, g;
    function num(x, lo, hi) { return typeof x === "number" && isFinite(x) && x >= lo && x <= hi; }
    function whole(x, hi) { return num(x, 0, hi === undefined ? big : hi) && Math.floor(x) === x; }
    function when(x) { return whole(x, late); }
    function none(x) { return x === undefined || x === null; }
    function yes(x) { return x === undefined || typeof x === "boolean"; }
    function day(x) { return typeof x === "string" && /^20[0-9]{2}-[01][0-9]-[0-3][0-9]$/.test(x); }
    function name(x) { return typeof x === "string" && /^([A-Z][A-Z.]{0,7}|[a-z]{1,24})$/.test(x); }
    function one(x, of) { return typeof x === "string" && of.indexOf(x) >= 0; }
    function has(x, keys) { return !!x && typeof x === "object" && !Array.isArray(x) && Object.keys(x).every(function (k) { return keys.indexOf(k) >= 0; }); }
    function list(x, most, ok) { return Array.isArray(x) && x.length <= most && x.every(ok); }
    function sums(x, keys, n) { return has(x, keys) && Object.keys(x).every(function (k) { var v = x[k]; return Array.isArray(v) && v.length === n && whole(v[0]) && whole(v[1]) && whole(v[2]) && num(v[3], -big, big) && (n < 5 || v[4] === null || num(v[4], -1, big)); }); }
    var TIERS = ["common", "uncommon", "rare", "rarest"], SIDES = ["long", "short", "surprise"];
    function bought(b) { return b === null || has(b, ["at", "price", "units", "spot"]) && when(b.at) && num(b.price, 0, big) && num(b.units, 0, big) && (none(b.spot) || num(b.spot, 0, big)); }
    function trade(x) { return typeof x === "string" && /^[0-9a-f]{20}$/.test(x); }
    function pack(p) {
      return has(p, ["id", "name", "cp", "strike", "expiry", "tier", "side", "paid", "asked", "bought", "sellAsked", "how", "ended", "got", "soldAt", "seen", "over", "lapsed", "trade", "came"]) && whole(p.id) && name(p.name) && one(p.cp, ["C", "P"]) && num(p.strike, 0, big) && day(p.expiry) && one(p.tier, TIERS) && (p.side === undefined || one(p.side, SIDES))
        && num(p.paid, 1, 1e6) && when(p.asked) && bought(p.bought === undefined ? null : p.bought) && (none(p.sellAsked) || when(p.sellAsked)) && (none(p.how) || one(p.how, ["sold", "expired", "void", "lost", "gone", "traded"]) && when(p.ended) && num(p.got, 0, big)) && (none(p.ended) || when(p.ended)) && (none(p.got) || num(p.got, 0, big)) && (none(p.soldAt) || num(p.soldAt, 0, big)) && (none(p.seen) || day(p.seen)) && yes(p.over) && yes(p.lapsed)
        && (none(p.trade) || trade(p.trade)) && (none(p.came) || trade(p.came));
    }
    if (typeof text !== "string" || text.length > MOST) return null;
    try { g = JSON.parse(text); } catch (e) { return null; }
    return has(g, ["v", "given", "packs", "broke", "crops", "corn", "falls", "bags", "fed", "sound", "old"]) && g.v === SAVE && num(g.given, -big, big) && whole(g.broke) && (g.falls === undefined || whole(g.falls)) && list(g.packs, 60, pack)
      && (g.crops === undefined || list(g.crops, 20, function (c) { return has(c, ["plot", "at", "paid"]) && whole(c.plot, 20) && when(c.at) && num(c.paid, 0, 1e6); }))
      && (g.corn === undefined || has(g.corn, ["sold", "made", "spoiled", "lost", "net", "eaten"]) && whole(g.corn.sold) && whole(g.corn.spoiled) && whole(g.corn.lost) && num(g.corn.made, -big, big) && num(g.corn.net, -big, big) && (g.corn.eaten === undefined || whole(g.corn.eaten)))
      && (g.bags === undefined || list(g.bags, 4, function (b) { return has(b, ["t", "day", "who"]) && name(b.t) && day(b.day) && name(b.who); }))
      && (g.fed === undefined || has(g.fed, ["on", "paused", "fed"]) && yes(g.fed.on) && yes(g.fed.paused) && num(g.fed.fed, 0, 3)) && (g.sound === undefined || has(g.sound, ["music", "sounds", "upside"]) && yes(g.sound.music) && yes(g.sound.sounds) && yes(g.sound.upside))
      && (g.old === undefined || has(g.old, ["good", "tier", "side"]) && whole(g.old.good) && sums(g.old.tier, TIERS, 5) && sums(g.old.side, SIDES, 4)) ? g : null;
  }
  function newer(text) { var g = null; try { g = JSON.parse(text); } catch (e) {  } return !!g && typeof g === "object" && g.v !== undefined && g.v !== SAVE; }
  function sum(text) {
    var g = null;
    try { g = JSON.parse(text); } catch (e) {  }
    if (!g || !Array.isArray(g.packs)) return "";
    delete g.fed; delete g.sound;
    if (!g.packs.length && !(g.crops || []).length && !(g.bags || []).length && !g.broke && !g.falls && !(g.corn && g.corn.sold + g.corn.spoiled + g.corn.lost + (g.corn.eaten || 0))) return "";
    text = JSON.stringify(g);
    return hash(text) + "." + hash("2" + text) + "." + text.length;
  }

  function game(M, store, may) {
    var R = M.spec.rules, S = null, VERSION = SAVE, ASK = "Answer the question at the pack first.", SHUT = "You can't buy packs here.";
    var C = R.corn, HOUR = 3600000;
    function fresh() { return { v: VERSION, given: R.start, packs: [], broke: 0, crops: [], corn: { sold: 0, made: 0, spoiled: 0, lost: 0, net: 0 } }; }
    var seen = null;
    function raw() { try { return store.get(); } catch (e) { return seen; } }
    function sync() { return raw() !== seen && ++acts > 0 && !!load(); }
    var locked = false, NEWER = "A newer version of this page keeps your game. Reload the page to go on: nothing of it is touched here.";
    function load() { seen = raw(); locked = !!seen && newer(seen); try { S = seen && !locked ? JSON.parse(seen) : fresh(); } catch (e) { S = fresh(); } if (!S || !Array.isArray(S.packs)) S = fresh(); if (!Array.isArray(S.crops) || !S.corn) { S.crops = []; S.corn = fresh().corn; } return S; }
    function save() { if (locked) return; fold(); if (!S.packs.length && !S.crops.length && !S.corn.sold && !S.corn.spoiled && !S.corn.eaten && !bags().length && S.given === R.start && !S.broke) { try { store.del(); } catch (e) {  } } else { try { store.set(JSON.stringify(S)); } catch (e) {  } } seen = raw(); }
    var acts = 0, told = false;
    function did() { acts++; save(); }
    function put(text) {
      var vol = S && S.sound && typeof S.sound.volume === "number" ? S.sound.volume : null;
      if (locked || !fits(text)) return false;
      try { store.set(text); } catch (e) { return false; }
      load(); told = true;
      if (vol !== null) { S.sound = S.sound || { music: false, sounds: true }; S.sound.volume = vol; save(); }
      return true;
    }
    function fold() {
      var ended = byEnd(), gone = ended.slice(ENDED), O;
      if (!gone.length) return;
      O = S.old = S.old || { good: 0, tier: {}, side: {} };
      gone.forEach(function (p) {
        var t = O.tier[p.tier] = O.tier[p.tier] || [0, 0, 0, 0, null], way = p.side || "surprise", w, r = p.got / p.paid - 1, no = p.got < 1 ? 1 : 0;
        if (!p.over) { S.given = Math.round((S.given + p.got - (p.came ? 0 : p.paid)) * 100) / 100; if (p.how === "sold" && p.got > p.paid && !p.came) O.good++; }
        if (p.came) return;
        t[0]++;
        if (!/^(void|lost|gone|traded)$/.test(p.how)) { t[1]++; t[2] += no; t[3] += r; t[4] = t[4] === null ? r : Math.max(t[4], r); }
        if (p.how === "void" || p.how === "gone" || p.how === "traded") return;
        w = O.side[way] = O.side[way] || [0, 0, 0, 0]; w[0]++;
        if (p.how !== "lost") { w[1]++; w[2] += no; w[3] += r; }
      });
      S.packs = S.packs.filter(function (p) { return gone.indexOf(p) < 0; });
    }
    function byEnd() { return S.packs.filter(function (p) { return p.how; }).sort(function (a, c) { return c.ended - a.ended; }); }
    function live() { return S.packs.filter(function (p) { return !p.how; }); }
    function bank() { var b = S.given; S.packs.forEach(function (p) { if (p.over) return; if (!p.came) b -= p.paid; if (p.how) b += p.got; }); S.crops.forEach(function (c) { b -= c.paid; }); return Math.round((b + S.corn.net) * 100) / 100; }
    function buyAt(p) { return p + Math.max(R.cent, R.cost * p); }
    function sellAt(p) { return Math.max(p - Math.max(R.cent, R.cost * p), 0); }
    function tierOf(days) { for (var i = 0; i < R.chances.length; i++) if (R.chances[i].days[0] <= days && days <= R.chances[i].days[1]) return R.chances[i].key; return null; }
    function sells(name) { return M.known(name); }
    function invented(p) { return /^[a-z]+$/.test(p.name); }
    function retire(ms) {
      sync();
      var old = S.packs.filter(function (p) { return !p.how && invented(p); });
      old.forEach(function (p) { p.how = "gone"; p.ended = ms; p.got = p.paid; });
      if (old.length) save();
      return old.length ? { n: old.length, back: old.reduce(function (a, p) { return a + p.got; }, 0) } : null;
    }
    function fills(ms) {
      var s = M.last(ms), live = s.day === M.et(ms).day && s.k < M.steps(s.day), of = M.replays(s.day);
      return { at: s.at, of: of, live: live, says: "at " + WEEK[dow(of)] + "'s " + (live ? clock(BELL + s.k * STEP) + " price" : "close") };
    }
    function clock(min) { var h = Math.floor(min / 60), m = min % 60; return (h > 12 ? h - 12 : h) + ":" + pad(m) + (h >= 12 ? " PM" : " AM"); }
    function shelf(name, ms) {
      var c = M.chain(name, ms), today = M.et(ms).day, out = {};
      if (!c) return out;
      c.expiries.forEach(function (x) {
        var t = tierOf(x.days);
        if (!t) return;
        x.rows.forEach(function (r) { [["C", r.call], ["P", r.put]].forEach(function (q) { if (q[1] >= R.cheapest) (out[t] = out[t] || { C: [], P: [] })[q[0]].push({ cp: q[0], strike: r.strike, expiry: x.day, mid: q[1] }); }); });
      });
      Object.keys(out).forEach(function (t) { if (!out[t].C.length) delete out[t].C; if (!out[t].P.length) delete out[t].P; });
      return out;
    }
    function chances(got) {
      var whole = 0;
      R.chances.forEach(function (q) { if (got[q.key]) whole += q.of; });
      return R.chances.map(function (q) { var n = 0; if (got[q.key]) Object.keys(got[q.key]).forEach(function (s) { n += got[q.key][s].length; }); return { key: q.key, name: q.name, days: q.days, of: q.of, p: got[q.key] ? q.of / whole : 0, n: n }; });
    }
    function sideOf(key) { return R.sides.filter(function (s) { return s.key === key; })[0] || null; }
    function cut(got, side) {
      var out = {}, may = (sideOf(side) || sideOf("surprise")).cps;
      Object.keys(got).forEach(function (t) { Object.keys(got[t]).forEach(function (cp) { if (may.indexOf(cp) >= 0) (out[t] = out[t] || {})[cp] = got[t][cp]; }); });
      return out;
    }
    function draw(seed, got) {
      var here = R.chances.filter(function (q) { return got[q.key]; }), x, kind, sides, rows;
      if (!here.length) return null;
      x = roll(seed, "rarity") * here.reduce(function (a, q) { return a + q.of; }, 0);
      for (var i = 0; i < here.length; i++) { x -= here[i].of; kind = here[i].key; if (x < 0) break; }
      sides = Object.keys(got[kind]).sort(); rows = got[kind][sides[Math.floor(roll(seed, "side") * sides.length)]];
      var c = rows[Math.floor(roll(seed, "contract") * rows.length)];
      return { cp: c.cp, strike: c.strike, expiry: c.expiry, tier: kind };
    }
    function unpriced(name, ms) {
      if (!M.known(name)) return "No price now: this visit has no file of prices.";
      var q = M.quote(name, ms);
      if (!q || q.old) return "The day's prices haven't come yet: no packs and no sales until they do.";
      return M.swing(name, M.last(ms).day) === null ? "Too new to be priced: it needs 20 days of its own prices first." : null;
    }
    function noPack(ms, name) {
      if (locked) return NEWER;
      if (!sells(name)) return M.feed ? "Only a company with a share price sells packs." : "The shop is shut: this visit has no file of prices.";
      if (unpriced(name, ms)) return unpriced(name, ms);
      if (live().length >= R.belt) return "Your belt is full: " + R.belt + " bottles. Sell one first.";
      if (bank() < R.pack) return "A pack costs $" + R.pack + ", and the bank has $" + bank().toFixed(2) + "." + (live().length || !counts(ms) ? "" : " Your corn brings more once it's ripe and sold.");
      if (may && may() !== true) return may() === false ? SHUT : ASK;
      return null;
    }
    function noSale(p, ms) {
      if (p.how) return "It's gone already.";
      if (p.trade) return "It's on a trade: take it off there first.";
      if (!p.bought) return "It isn't yours yet: the pack still waits for its price.";
      if (p.sellAsked) return "It's being sold already.";
      if (ms >= M.at(p.expiry, M.closes(p.expiry))) return "It has expired: it settles on the close of that day.";
      return unpriced(p.name, ms);
    }
    function none(side) { return "No " + ({ C: "call", P: "put" }[(sideOf(side) || {}).cps] || "contract") + " of a kind it sells is priced over " + R.cheapest + " a share now."; }
    function buy(ms, name, seed, side) {
      sync();
      var why = noPack(ms, name), m;
      side = side === undefined ? "surprise" : side;
      if (!sideOf(side)) return { why: "Long, short or a surprise." };
      if (why) return { why: why };
      var got = cut(shelf(name, ms), side), c = draw(seed, got);
      if (!c) return { why: none(side) };
      m = M.mid(name, c.cp, c.strike, c.expiry, ms);
      if (m === null) return { why: "No price now." };
      var price = r4(buyAt(m));
      var p = { id: hash(seed + "|" + ms) % 1000000 + 1, name: name, cp: c.cp, strike: c.strike, expiry: c.expiry, tier: c.tier, side: side, paid: R.pack, asked: ms, bought: { at: ms, price: price, units: R.pack / (100 * price), spot: M.quote(name, ms).price }, sellAsked: null, how: null, ended: null, got: null, soldAt: null };
      p.seen = M.newest();
      while (S.packs.some(function (q) { return q.id === p.id; })) p.id++;
      S.packs.push(p); did();
      return { pack: p };
    }
    function sell(ms, id) {
      sync();
      var p = S.packs.filter(function (q) { return q.id === id; })[0], why = p ? noSale(p, ms) : "No such bottle.", m;
      if (why) return { why: why };
      m = M.mid(p.name, p.cp, p.strike, p.expiry, ms);
      if (m === null) return { why: "No price now." };
      var q = r4(sellAt(m));
      p.sellAsked = ms; p.how = "sold"; p.ended = ms; p.soldAt = q; p.got = cents(p.bought.units * 100 * q); did();
      return { pack: p, how: p.got > p.paid ? "gain" : "loss" };
    }
    function noGive(p, ms, tid) {
      if (!p || p.how || p.over) return "It's gone already.";
      if (!p.bought) return "It isn't yours yet: the pack still waits for its price.";
      if (p.sellAsked) return "It's being sold.";
      if (invented(p)) return "Its company left the game.";
      if (M.et(ms).day >= p.expiry) return "It ends today: it settles at the close, and can't be traded.";
      if (p.trade && p.trade !== tid) return "It's on another trade.";
      return null;
    }
    function hold(tid, ids, ms) {
      sync();
      var mine = live(), why = null;
      ids.forEach(function (id) { var p = mine.filter(function (q) { return q.id === id; })[0]; why = why || noGive(p, ms, tid); });
      if (why) return { why: why };
      mine.forEach(function (p) { if (ids.indexOf(p.id) >= 0) p.trade = tid; else if (p.trade === tid) delete p.trade; });
      did();
      return { holds: ids.length };
    }
    function release(tid) {
      sync();
      var n = 0;
      live().forEach(function (p) { if (p.trade && (!tid || p.trade === tid)) { delete p.trade; n++; } });
      if (n) did();
      return n;
    }
    function offered(p) {
      var o = { id: p.id, name: p.name, cp: p.cp, strike: p.strike, expiry: p.expiry, tier: p.tier, paid: p.paid, asked: p.asked, bought: { at: p.bought.at, price: p.bought.price, units: p.bought.units, spot: p.bought.spot } };
      if (p.side) o.side = p.side;
      if (p.seen) o.seen = p.seen;
      return o;
    }
    function swap(tid, gave, got, ms) {
      sync();
      if (S.packs.some(function (p) { return p.came === tid || p.how === "traded" && p.trade === tid; })) return { gave: 0, got: 0, again: true };
      var went = 0, came = 0;
      gave.forEach(function (g) { var p = live().filter(function (q) { return q.id === g.id; })[0]; if (!p) return; p.how = "traded"; p.ended = ms; p.got = 0; p.trade = tid; went++; });
      got.forEach(function (g, i) {
        var p = { id: hash(tid + "|" + i) % 1000000 + 1, name: g.name, cp: g.cp, strike: g.strike, expiry: g.expiry, tier: g.tier, paid: g.paid, asked: g.asked, bought: { at: g.bought.at, price: g.bought.price, units: g.bought.units, spot: g.bought.spot }, sellAsked: null, how: null, ended: null, got: null, soldAt: null, came: tid };
        if (g.side) p.side = g.side;
        if (g.seen) p.seen = g.seen;
        while (S.packs.some(function (q) { return q.id === p.id; })) p.id++;
        if (!fits(JSON.stringify({ v: SAVE, given: 0, broke: 0, packs: [p] }))) return;
        S.packs.push(p); came++;
      });
      did();
      return { gave: went, got: came, again: false };
    }
    function turn(p) {
      var did = false;
      M.splits().forEach(function (x) {
        if (x.t !== p.name || !(x.day > (p.seen || ""))) return;
        p.strike = Math.round(p.strike / x.n * 100) / 100; p.seen = x.day; did = true;
        if (p.bought) { p.bought.units *= x.n; p.bought.price = r4(p.bought.price / x.n); p.bought.spot = p.bought.spot / x.n; }
      });
      return did;
    }
    function tick(ms) {
      var out = sync() || told ? [["elsewhere", null]] : [], turned = false;
      told = false;
      S.packs.forEach(function (p) {
        if (p.how || !M.known(p.name)) return;
        var s;
        if (turn(p)) turned = true;
        if (p.seen && p.seen < M.feed.first) { p.how = "void"; p.ended = ms; p.got = p.paid; out.push(["void", p]); return; }
        if (!p.bought) {
          s = M.next(p.asked);
          if (s.at > ms) return;
          var m = s.day === M.et(p.asked).day ? M.mid(p.name, p.cp, p.strike, p.expiry, s.at) : null;
          if (m === null) { p.how = "void"; p.ended = ms; p.got = p.paid; out.push(["void", p]); return; }
          var price = r4(buyAt(m));
          p.bought = { at: s.at, price: price, units: p.paid / (100 * price), spot: M.quote(p.name, s.at).price };
          out.push(["pack", p]);
        }
        if (p.sellAsked) {
          s = M.next(p.sellAsked);
          if (s.at <= ms) {
            var sm = s.day === M.et(p.sellAsked).day && s.at < M.at(p.expiry, M.closes(p.expiry)) ? M.mid(p.name, p.cp, p.strike, p.expiry, s.at) : null;
            if (sm === null) { p.sellAsked = null; p.lapsed = true; }
            else { var q = r4(sellAt(sm)); p.how = "sold"; p.ended = s.at; p.soldAt = q; p.got = cents(p.bought.units * 100 * q); out.push([p.got > p.paid ? "gain" : "loss", p]); return; }
          }
        }
        if (ms >= M.at(p.expiry, M.closes(p.expiry))) { var w = M.settle(p.name, p.cp, p.strike, p.expiry); if (w === null) return; p.how = "expired"; p.ended = M.at(p.expiry, M.closes(p.expiry)); p.soldAt = r4(w); p.got = cents(p.bought.units * 100 * w); out.push(["expired", p]); }
      });
      var have = bank() + counts(ms);
      if (!live().length && have < R.pack && S.packs.length) { S.given = Math.round((S.given + R.start - have) * 100) / 100; S.broke++; out.push(["broke", null]); }
      if (turned || out.some(function (e) { return e[0] !== "elsewhere"; })) save();
      return out;
    }
    function bottle(p, ms) {
      var today = M.et(ms).day, left = Math.max(0, Math.round((utc(p.expiry) - utc(today)) / DAY)), was = Math.max(0, Math.round((utc(p.expiry) - utc(M.et(p.asked).day)) / DAY)), out;
      out = { id: p.id, name: p.name, cp: p.cp, strike: p.strike, expiry: p.expiry, days: left, tier: p.tier, paid: p.paid, asked: p.asked, bought: p.bought, dry: Math.max(left, 0.4) / Math.max(was, 0.4), state: "kept", worth: null, ret: null, price: null, why: null, lapsed: !!p.lapsed, trade: p.trade || null, came: !!p.came };
      out.noSale = noSale(p, ms);
      if (!p.bought) return Object.assign(out, { state: "filling", worth: p.paid, why: "Waits for the first price after " + clock(Math.round(M.et(p.asked).min)) + " New York time: the next step. Until then it counts at what you paid." });
      if (p.sellAsked) out.state = "selling";
      var m = M.mid(p.name, p.cp, p.strike, p.expiry, ms);
      if (m === null && ms < M.at(p.expiry, M.closes(p.expiry))) return Object.assign(out, { why: (M.known(p.name) ? "No price now: the day's prices haven't come yet." : "No price now: this visit has no file of prices.") + " Until there is one it counts at what you paid." });
      if (m === null) return Object.assign(out, { state: "settling", why: "It expired. It settles on the close of that day." });
      out.price = m; out.worth = cents(p.bought.units * 100 * sellAt(m)); out.ret = out.worth / p.paid - 1;
      return out;
    }
    function stands(c, ms) { var age = (ms - c.at) / HOUR; return age < C.grows ? "growing" : age < C.grows + C.keeps ? "ripe" : "spoiled"; }
    function inPlot(n) { return S.crops.filter(function (c) { return c.plot === n; })[0] || null; }
    function counts(ms) { return S.crops.reduce(function (a, c) { return a + (stands(c, ms) === "spoiled" ? 0 : c.paid); }, 0); }
    function noSeed(ms, n) {
      var c = inPlot(n), have = bank();
      if (locked) return NEWER;
      if (n !== Math.floor(n) || n < 1 || n > C.plots) return "There's no such plot.";
      if (c && stands(c, ms) !== "spoiled") return "Corn stands there already.";
      if (have < C.seed) return "A seed costs $" + C.seed + ", and the bank has $" + have.toFixed(2) + ".";
      return have - C.seed < R.pack ? "That would leave less than a pack costs ($" + R.pack + ")." : null;
    }
    function plant(ms, n) {
      sync();
      var why = noSeed(ms, n), old = inPlot(n);
      if (why) return { why: why };
      if (old) { S.corn.spoiled++; S.corn.net -= old.paid; S.crops.splice(S.crops.indexOf(old), 1); }
      S.crops.push({ plot: n, at: ms, paid: C.seed }); did();
      return { plot: n };
    }
    function eat(ms, n) {
      sync();
      var c = inPlot(n);
      if (n !== Math.floor(n) || n < 1 || n > C.plots) return { why: "There's no such plot." };
      if (!c || stands(c, ms) !== "ripe") return { why: "Nothing ripe stands there." };
      S.corn.eaten = (S.corn.eaten || 0) + 1; S.corn.net -= c.paid; S.crops.splice(S.crops.indexOf(c), 1); did();
      return { ate: n };
    }
    function harvest(ms) {
      sync();
      var ripe = S.crops.filter(function (c) { return stands(c, ms) === "ripe"; }), q = M.corn(ms, C);
      if (!ripe.length) return { why: "Nothing of yours is ripe now." };
      ripe.forEach(function (c) { S.corn.sold++; S.corn.made += q.pays - c.paid; S.corn.net += q.pays - c.paid; });
      S.crops = S.crops.filter(function (c) { return ripe.indexOf(c) < 0; }); did();
      return { sold: ripe.length, got: Math.round(ripe.length * q.pays * 100) / 100 };
    }
    function farm(ms) {
      var plots = [], n, c, st;
      for (n = 1; n <= C.plots; n++) {
        c = inPlot(n); st = c ? stands(c, ms) : "empty";
        plots.push({ plot: n, state: st, share: c ? Math.min(1, (ms - c.at) / HOUR / C.grows) : 0, left: c ? Math.max(0, (st === "growing" ? C.grows : C.grows + C.keeps) - (ms - c.at) / HOUR) : 0, ripe_at: c ? c.at + C.grows * HOUR : null, spoils_at: c ? c.at + (C.grows + C.keeps) * HOUR : null, noSeed: noSeed(ms, n) });
      }
      var is = function (k) { return plots.filter(function (p) { return p.state === k; }).length; };
      return { plots: plots, ripe: is("ripe"), counts: counts(ms), price: M.corn(ms, C), sold: S.corn.sold, made: Math.round(S.corn.made * 100) / 100, eaten: S.corn.eaten || 0, spoiled: S.corn.spoiled + is("spoiled"), lost: S.corn.lost, rules: C };
    }
    function tally() {
      return R.chances.map(function (q) {
        var mine = S.packs.filter(function (p) { return p.tier === q.key && !p.came; }), ended = mine.filter(function (p) { return p.how && !/^(void|lost|gone|traded)$/.test(p.how); }), rets = ended.map(function (p) { return p.got / p.paid - 1; }), o = S.old && S.old.tier[q.key] || [0, 0, 0, 0, null], n = o[1] + ended.length;
        return { key: q.key, name: q.name, n: o[0] + mine.length, ended: n, nothing: o[2] + ended.filter(function (p) { return p.got < 1; }).length, avg: n ? rets.reduce(function (a, b) { return a + b; }, o[3]) / n : null, best: n ? Math.max.apply(null, rets.concat(o[4] === null ? [] : [o[4]])) : null };
      });
    }
    function bySide() {
      return R.sides.map(function (s) {
        var mine = S.packs.filter(function (p) { return (p.side || "surprise") === s.key && p.how !== "void" && p.how !== "gone" && p.how !== "traded" && !p.came; }), ended = mine.filter(function (p) { return p.how && p.how !== "lost"; }), o = S.old && S.old.side[s.key] || [0, 0, 0, 0], n = o[1] + ended.length, few = n < R.few;
        return { key: s.key, name: s.key === "surprise" ? "Coin toss" : s.name, n: o[0] + mine.length, ended: n, nothing: o[2] + ended.filter(function (p) { return p.got < 1; }).length, few: few, avg: few ? null : ended.reduce(function (a, p) { return a + p.got / p.paid - 1; }, o[3]) / n };
      });
    }
    function view(ms) {
      var belt = live().map(function (p) { return bottle(p, ms); }), b = bank(), worth = belt.reduce(function (a, q) { return a + (q.worth === null ? q.paid : q.worth); }, 0), past = byEnd(), F = farm(ms);
      return { start: R.start, pack: R.pack, size: R.belt, bank: b, belt: belt, farm: F, score: Math.round((b + worth + F.counts) * 100) / 100, good: past.filter(function (p) { return p.how === "sold" && p.got > p.paid && !p.over && !p.came; }).length + (S.old ? S.old.good : 0), newer: locked ? NEWER : null, broke: S.broke, falls: S.falls || 0, begun: S.packs.length > 0, fills: fills(ms).says,
        past: past.slice(0, 20).map(function (p) { return { id: p.id, name: p.name, cp: p.cp, strike: p.strike, expiry: p.expiry, tier: p.tier, paid: p.paid, how: p.how, ended: p.ended, got: p.got, ret: p.got / p.paid - 1, came: !!p.came }; }), tally: tally(), sides: bySide(), kept: S.packs.length > 0 || S.crops.length > 0 || S.corn.sold + S.corn.spoiled + (S.corn.eaten || 0) + S.broke > 0, stored: S.packs.length + S.crops.length + S.corn.sold + S.corn.spoiled + (S.corn.eaten || 0) + S.broke + bags().length > 0 };
    }
    function offer(name, ms) {
      var why = noPack(ms, name), got = shelf(name, ms);
      why = why || (Object.keys(got).length ? null : none("surprise"));
      return { name: name, fills: fills(ms).says, can: !why, ask: why === ASK && Object.keys(got).length > 0, why: why, chances: chances(got), sides: R.sides.map(function (s) { var of = cut(got, s.key), any = Object.keys(of).length > 0; return { key: s.key, name: s.name, can: !why && any, says: why || (any ? null : none(s.key)), chances: chances(of) }; }) };
    }
    function fell(ms) {
      sync();
      if (!S.packs.some(function (p) { return !p.over; }) && !S.crops.length && !S.corn.net) return false;
      S.crops.forEach(function (c) { S.corn[stands(c, ms) === "spoiled" ? "spoiled" : "lost"]++; });
      S.crops = []; S.corn.net = 0;
      S.packs.forEach(function (p) { if (!p.how) { p.how = "lost"; p.ended = ms; p.got = 0; } p.over = true; });
      S.given = R.start; S.falls = (S.falls || 0) + 1; if (S.old) S.old.good = 0; did();
      return true;
    }
    function bags() { return (S.bags || []).slice(); }
    function bag(t, day, who) { sync(); S.bags = bags().filter(function (b) { return b.who !== who && b.t !== t; }).concat([{ t: t, day: day, who: who }]).slice(-4); did(); }
    function drop(t) { sync(); S.bags = bags().filter(function (b) { return b.t !== t; }); did(); }
    function survival(q) {
      if (q) { sync(); S.fed = { on: q.on !== false, paused: !!q.paused, fed: Math.round(Math.min(3, Math.max(0, +q.fed || 0)) * 1000) / 1000 }; save(); }
      return S.fed ? { on: S.fed.on, paused: S.fed.paused, fed: S.fed.fed } : null;
    }
    function forget() { if (raw() !== seen) load(); if (locked) return; acts++; S = fresh(); try { store.del(); } catch (e) {  } seen = raw(); }
    function prefs(v) {
      sync();
      if (v) { S.sound = { music: v.music === true, sounds: v.sounds !== false }; if (v.upside === true) S.sound.upside = true; if (typeof v.volume === "number" && isFinite(v.volume) && v.volume < 1) S.sound.volume = Math.round(Math.max(0, v.volume) * 100) / 100; save(); }
      return S.sound ? { music: S.sound.music === true, sounds: S.sound.sounds !== false, upside: S.sound.upside === true, volume: typeof S.sound.volume === "number" && S.sound.volume >= 0 && S.sound.volume < 1 ? S.sound.volume : 1 } : null;
    }
    function shown(k, v) { return k === "volume" && this === S.sound ? undefined : v; }
    load();
    return { rules: R, retire: retire, view: view, tick: tick, buy: buy, sell: sell, noGive: noGive, hold: hold, release: release, offered: offered, swap: swap, offer: offer, fell: fell, bags: bags, bag: bag, drop: drop, prefs: prefs, plant: plant, harvest: harvest, eat: eat, survival: survival, noSeed: noSeed, farm: farm, fills: fills, noPack: noPack, noSale: noSale, sells: sells, shelf: shelf, draw: draw, cut: cut, chances: chances, buyAt: buyAt, sellAt: sellAt, tierOf: tierOf, forget: forget, bottle: bottle, state: function () { return S; }, put: put, text: function () { if (sync()) told = true; fold(); return JSON.stringify(S, shown); }, acts: function () { return acts; }, locked: function () { return locked; } };
  }

  function store(key) {
    var L = null;
    try { L = root.localStorage || null; } catch (e) { L = null; }
    return { get: function () { return L ? L.getItem(key) : null; }, set: function (v) { if (L) L.setItem(key, v); }, del: function () { if (L) L.removeItem(key); } };
  }

  root.Market = { open: open, game: game, store: store, fits: fits, newer: newer, sum: sum, SAVE: SAVE, MOST: MOST, ENDED: ENDED, trading: trading, closes: closes, et: et, at: at, hash: hash, roll: roll, cents: cents, STEP: STEP, BELL: BELL, RATE: RATE };
})(typeof globalThis !== "undefined" ? globalThis : this);
