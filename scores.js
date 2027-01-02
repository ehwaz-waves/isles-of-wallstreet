"use strict";
(function (root) {
  var RULES = {"gold": {"rally": 1, "average": 50, "look": 10, "flat": 0.005, "ahead": 20, "red": 55.0, "steps": [{"least": 0.1, "shine": 3, "name": "bright gold"}, {"least": 0.05, "shine": 2, "name": "gold"}, {"least": 0.0, "shine": 1, "name": "dull brass"}]}, "guards": {"average": 50, "look": 21, "least": 63, "most": 0.6, "few": 0.4, "far": 0.3, "long": 200, "some": 3, "loss": 0.15, "hold": 3, "shown": 126, "gone": 5}};
  var KEEP = 4;
  var MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  function r4(x) { return Math.round(x * 10000) / 10000; }
  function isNum(v) { return typeof v === "number" && isFinite(v); }
  function pct(v) { var r = Math.abs(v * 100).toFixed(0); return (+r === 0 ? "" : v > 0 ? "+" : "\u2212") + r + "%"; }

  function open(feed, rules) {
    var F = feed && feed.v === 1 && feed.days && feed.close ? feed : null;
    rules = rules || RULES;
    function known(key) { return !!(F && F.close[key]); }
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
    function score(key, i) {
      if (!known(key) || !F.close.QQQ) return null;
      var idx = [], v = [], Q = F.close.QQQ, qv = [], c = F.close[key], j, k, hi = 0;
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
    function gold(key, i, r) {
      if (!known(key) || !F.close.QQQ) return null;
      var c = F.close[key], Q = F.close.QQQ, idx = [], j, now;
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
    function story(T, i, r) {
      var Q = known("QQQ") ? F.close.QQQ : [], D = [], rows = {}, last, s0 = null, lost = {}, j, q, out;
      for (j = 0; j <= i; j++) if (Q[j]) D.push(j);
      last = D.length - 1;
      function dayOf(i) { return F.days[D[i]]; }
      function on(n, day) { return (!n.left || day < n.left) && (!n.joined || day >= n.joined); }
      out = { asof: last < 0 ? null : dayOf(last), start: null, ahead: null, breadth: null, read: 0, stage: null, panes: T.names.map(function (n) { return { t: n.t, works: null }; }) };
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
    function shield(T, i, r) {
      var x = story(T, i, r), halves = x.ahead === null || x.breadth === null || !x.read ? null : (x.ahead > 0 ? 1 : 0) + (x.breadth >= r.most * x.read ? 1 : 0), works = {};
      x.panes.forEach(function (p) { works[p.t] = p.works; });
      return { look: x.stage === "breaking" ? "cracked" : halves === null ? "unread" : ["thin", "half", "solid"][halves], asof: x.asof, start: x.start, ahead: x.ahead, breadth: x.breadth, read: x.read, works: works };
    }

    function trendSays(sc) {
      var T = sc.trend || (sc.mid ? { n: 50, dist: sc.mid.dist, slope: sc.mid.slope } : null), mo = sc.mom;
      return [T ? pct(T.dist) + " against its average of " + T.n + " sessions, which " + (T.slope === null ? "is too new to say more" : T.slope > 0 ? "rises" : "falls") : null, mo ? pct(mo.rel) + " against QQQ over the " + mo.months + " months to a month ago" : null].filter(Boolean).join("; ");
    }
    function shortSays(sc) {
      var s = sc.s;
      return [s.dist50 >= 0 ? "over its average of 50 sessions" : s.slope !== null && s.slope < -0.005 ? "under its falling average of 50 sessions" : "under its average of 50 sessions", s.low63 && sc.price < s.low63 ? "under its low of 3 months" : sc.price < s.low20 ? "under its low of 20 sessions" : null,
        isNum(s.dist200) && Math.abs(s.dist200) > 0.015 ? (s.dist200 < 0 ? "under" : "over") + " its average of 200 sessions" : null, s.newHigh ? "at a new high" : s.nearHigh ? "near its high" : null, isNum(s.rsi) && s.rsi >= 70 ? "overbought" : null,
        isNum(sc.rel) ? (sc.rel < 0 ? "behind" : "ahead of") + " QQQ over 20 sessions" : null].filter(Boolean).join(", ");
    }
    function gilded(g, red, R) {
      var size = function (x) { x = Math.abs(x); return x >= 0.01 ? String(Math.floor(x * 100 + 1e-9)) : (x * 100).toFixed(1); }, line = g.slope > R.flat ? "rising" : g.slope < -R.flat ? "falling" : "flat";
      var where = size(g.over) + "% " + (g.over > 0 ? "over" : "under") + " a " + line + " average of " + R.average + " sessions, " + size(g.ahead) + " points " + (g.ahead > 0 ? "ahead of" : "behind") + " QQQ in " + R.ahead + " sessions";
      var step = R.steps.filter(function (s) { return s.shine === (g.gold || g.was); })[0];
      if (red !== null && red >= R.red) return g.gold ? "in a rally, " + where + ", but a red score of " + Math.round(red) + " keeps it red" : "not gold: " + where;
      return g.gold ? step.name + ": " + where : g.was ? "fading from " + step.name + ": " + where : "not gold: " + where;
    }
    function name_(t, i) {
      var s = score(t, i), g = gold(t, i, rules.gold), red = s ? s.short : null, out = {};
      if (s) { out.long = s.long; out.short = s.short; out.day = s.day; out.high = s.high; out.highDay = s.highDay; out.under = s.under; out.swing = s.swing; out.trend = trendSays(s); out.why = shortSays(s); }
      if (g) out.rally = { shine: red !== null && red >= rules.gold.red ? 0 : g.gold || -g.was, says: gilded(g, red, rules.gold) };
      return s || g ? out : null;
    }
    function day_(i, names, of) {
      var out = { names: {}, shields: {} };
      names.forEach(function (t) { var x = name_(t, i); if (x) out.names[t] = x; });
      of.forEach(function (T) { out.shields[T.ship] = shield(T, i, rules.guards); });
      return out;
    }
    function all(names, of, keep) {
      if (!F) return null;
      var out = { v: 1, taken: F.taken || null, days: {} }, n = F.days.length, i;
      for (i = Math.max(0, n - (keep || KEEP)); i < n; i++) out.days[F.days[i]] = day_(i, names, of);
      return out;
    }
    return { score: score, gold: gold, story: story, gilded: gilded, all: all };
  }
  root.Scores = { open: open, KEEP: KEEP };

  if (typeof process !== "undefined" && typeof require === "function" && process.argv.length === 5) {
    var fs = require("fs"), at = process.argv, feed = fs.existsSync(at[2]) ? JSON.parse(fs.readFileSync(at[2], "utf8")) : null, data = JSON.parse(fs.readFileSync(at[3], "utf8"));
    var got = open(feed).all(Object.keys(data.companies), data.guards.of);
    if (got) fs.writeFileSync(at[4], JSON.stringify(got));
    console.log(got ? "scores for " + Object.keys(got.days).join(", ") : "no share prices, so no scores");
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
