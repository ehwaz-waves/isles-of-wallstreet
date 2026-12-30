"use strict";
(function (root) {
  var MIN = 60000, DAY = 86400000, BELL = 9 * 60 + 30, CLOSE = 16 * 60, HALF = 13 * 60, STEP = 5, RATE = 0.037, STEPS_A_DAY = 390 / STEP;
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  function iso(y, m, d) { return y + "-" + pad(m) + "-" + pad(d); }
  function parts(day) { return day.split("-").map(Number); }
  function utc(day) { var p = parts(day); return Date.UTC(p[0], p[1] - 1, p[2]); }
  function shift(day, n) { var d = new Date(utc(day) + n * DAY); return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); }
  function dow(day) { return new Date(utc(day)).getUTCDay(); }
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
  function bell(r) { var s = 0; for (var i = 0; i < 12; i++) s += r(); return s - 6; }
  function roll(seed, step) { return stream(seed + ":" + step)(); }
  function cents(x) { return Math.floor(x * 100 + 1e-6) / 100; }
  function r4(x) { return Math.round(x * 10000) / 10000; }

  function open(spec) {
    var names = spec.companies, by = {}, listed = spec.listed, days = [], where = {}, regime = [], paths = {}, M;
    names.forEach(function (c) { by[c.key] = c; paths[c.key] = []; });
    function addDay(day) {
      var i = days.length, N = steps(day), r = stream("regime|" + day), m = i ? regime[i - 1] : 1, zm = stream("market|" + day), zg = {}, zi = {}, jump = {}, u = r();
      m = 0.9 * m + 0.1 * (0.4 + 1.6 * u * u);
      spec.trades.forEach(function (g) { zg[g.key] = stream("trade|" + g.key + "|" + day); });
      names.forEach(function (c) {
        var j = stream("jump|" + c.key + "|" + day);
        zi[c.key] = stream(c.key + "|" + day);
        jump[c.key] = j() < 1 / 45 ? [1 + Math.floor(j() * (N - 1)), (j() < 0.5 ? -1 : 1) * (0.04 + 0.12 * j())] : null;
        paths[c.key].push(new Float64Array(N + 1));
      });
      for (var k = 0; k <= N; k++) {
        var gm = bell(zm), gg = {};
        spec.trades.forEach(function (g) { gg[g.key] = bell(zg[g.key]); });
        names.forEach(function (c) {
          var p = k ? paths[c.key][i][k - 1] : i ? paths[c.key][i - 1][steps(days[i - 1])] : c.first, s = c.swing * m / Math.sqrt(N), z = 0.55 * gm + 0.45 * gg[c.trade] + 0.7 * bell(zi[c.key]), dr;
          dr = k ? s * z + 0.00025 / N - 0.002 * (p / c.first - 1) / N : i ? 0.6 * c.swing * m * z : 0;
          if (jump[c.key] && k === jump[c.key][0]) dr += jump[c.key][1];
          p = p * (1 + dr);
          paths[c.key][i][k] = p < 0.05 ? 0.05 : p;
        });
      }
      where[day] = i; days.push(day); regime.push(m);
    }
    function upTo(day) {
      if (day < listed) return -1;
      var d = days.length ? nextDay(days[days.length - 1]) : (trading(listed) ? listed : nextDay(listed));
      while (d <= day) { addDay(d); d = nextDay(d); }
      return where[day] === undefined ? -1 : where[day];
    }
    function isLive(s, ms) { var e = et(ms); return s.day === e.day && e.min >= BELL && e.min < closes(s.day); }
    function last(ms) {
      var e = et(ms), day = e.day, k;
      if (trading(day) && e.min >= BELL) { k = Math.min(Math.floor((e.min - BELL) / STEP), steps(day)); } else { day = prevDay(day); k = steps(day); }
      if (day < listed) return null;
      upTo(day);
      return { day: day, k: k, at: at(day, BELL + k * STEP) };
    }
    function next(ms) {
      var e = et(ms), day = e.day, k;
      if (trading(day) && e.min < closes(day)) k = e.min < BELL ? 0 : Math.floor((e.min - BELL) / STEP) + 1; else { day = nextDay(day); k = 0; }
      return { day: day, k: k, at: at(day, BELL + k * STEP) };
    }
    function priceAt(key, step) { var i = upTo(step.day); return i < 0 ? null : paths[key][i][step.k]; }
    function closeOf(key, day) { var i = upTo(day); return i < 0 ? null : paths[key][i][steps(day)]; }
    function quote(key, ms) {
      var s = last(ms);
      if (!s) return null;
      var i = upTo(s.day), p = paths[key][i][s.k], o = paths[key][i][0], prev = i ? paths[key][i - 1][steps(days[i - 1])] : by[key].first;
      return { price: p, open: o, prev: prev, change: p / prev - 1, day: s.day, k: s.k, at: s.at, live: isLive(s, ms) };
    }
    function level(ms) {
      var s = last(ms);
      if (!s) return null;
      var i = upTo(s.day), sum = 0, prev = 0;
      names.forEach(function (c) { sum += paths[c.key][i][s.k] / c.first; prev += (i ? paths[c.key][i - 1][steps(days[i - 1])] : c.first) / c.first; });
      return { level: 100 * sum / names.length, prev: 100 * prev / names.length, change: sum / prev - 1, day: s.day, at: s.at, live: isLive(s, ms) };
    }
    function tall(key, ms) {
      var q = quote(key, ms);
      return q ? Math.max(5, Math.min(100, 20 + 100 * (q.price / by[key].first - 1))) : 20;
    }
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
    function swing(key, day) { var i = upTo(day); return by[key].swing * 1.166 * Math.sqrt(252) * (i < 0 ? 1 : regime[i]); }
    function smile(v, S, K, T) { var m = Math.log(K / S) / Math.max(Math.sqrt(T), 0.05); return v * Math.min(2.5, 1 + 0.25 * Math.abs(m) * (m < 0 ? 1.5 : 0.8)); }
    function mid(key, cp, strike, expiry, ms) {
      var s = last(ms);
      if (!s || ms >= at(expiry, closes(expiry))) return null;
      var S = priceAt(key, s), T = minutesTo(s.at, expiry) / (252 * 390);
      return Math.max(0.01, formula(cp, S, strike, T, smile(swing(key, s.day), S, strike, T)));
    }
    function settle(key, cp, strike, expiry) { var c = closeOf(key, expiry); return c === null ? null : inside(cp, strike, c); }
    function grid(S) { return S < 10 ? 0.5 : S < 50 ? 1 : S < 200 ? 2.5 : S < 500 ? 5 : 10; }
    function expiries(day) {
      var out = [], d = day, n = 0, end = shift(day, 60);
      if (!trading(d)) d = nextDay(d);
      for (; d <= end; d = nextDay(d), n++) if (n < 10 || dow(d) === 5 || !trading(shift(d, 5 - dow(d)))) out.push(d);
      return out;
    }
    function chain(key, ms) {
      var s = last(ms);
      if (!s) return null;
      var S = priceAt(key, s), today = et(ms).day, v0 = swing(key, s.day), out = { spot: S, day: s.day, at: s.at, expiries: [] };
      expiries(today).forEach(function (x) {
        if (ms >= at(x, closes(x))) return;
        var T = minutesTo(s.at, x) / (252 * 390), g = grid(S), span = Math.max(0.08, 3 * v0 * Math.sqrt(Math.max(T, 1 / 252))), lo = Math.floor(S * (1 - span) / g) * g, hi = Math.ceil(S * (1 + span) / g) * g, rows = [];
        lo = Math.min(lo, Math.floor(S / g) * g - 4 * g); hi = Math.max(hi, Math.ceil(S / g) * g + 4 * g);
        for (var K = Math.max(g, lo); K <= hi + 1e-9; K += g) { var k = Math.round(K * 100) / 100, v = smile(v0, S, k, T); rows.push({ strike: k, call: Math.max(0.01, formula("C", S, k, T, v)), put: Math.max(0.01, formula("P", S, k, T, v)), vol: v }); }
        out.expiries.push({ day: x, days: Math.round((utc(x) - utc(today)) / DAY), T: T, rows: rows });
      });
      return out;
    }
    M = { spec: spec, by: by, names: names, listed: listed, trading: trading, closes: closes, steps: steps, et: et, at: at, nextDay: nextDay, prevDay: prevDay, last: last, next: next, quote: quote, level: level, tall: tall, mid: mid, settle: settle, chain: chain, inside: inside, minutesTo: minutesTo, formula: formula, offset: offset, hash: hash, roll: roll, days: function () { return days.slice(); }, regime: function () { return regime.slice(); } };
    return M;
  }

  function game(M, store) {
    var R = M.spec.rules, S = null, VERSION = 1;
    function fresh() { return { v: VERSION, given: R.start, packs: [], broke: 0 }; }
    function load() { var raw = null; try { raw = store.get(); } catch (e) { raw = null; } try { S = raw ? JSON.parse(raw) : fresh(); } catch (e) { S = fresh(); } if (!S || S.v !== VERSION || !Array.isArray(S.packs)) S = fresh(); return S; }
    function save() { if (!S.packs.length && S.given === R.start && !S.broke) { try { store.del(); } catch (e) {  } return; } try { store.set(JSON.stringify(S)); } catch (e) {  } }
    function live() { return S.packs.filter(function (p) { return !p.how; }); }
    function bank() { var b = S.given; S.packs.forEach(function (p) { if (p.over) return; b -= p.paid; if (p.how) b += p.got; }); return Math.round(b * 100) / 100; }
    function buyAt(p) { return p + Math.max(R.cent, R.cost * p); }
    function sellAt(p) { return Math.max(p - Math.max(R.cent, R.cost * p), 0); }
    function tierOf(days) { for (var i = 0; i < R.chances.length; i++) if (R.chances[i].days[0] <= days && days <= R.chances[i].days[1]) return R.chances[i].key; return null; }
    function sells(name) { return !!M.by[name]; }
    function hours(ms) {
      var e = M.et(ms), day = e.day;
      if (!M.trading(day)) return { open: false, why: "The Exchange is closed today: no packs and no sales. It opens " + when(M.at(M.nextDay(day), BELL), ms) + "." };
      if (e.min < BELL) return { open: false, why: "The Exchange opens at 9:30 New York time, " + when(M.at(day, BELL), ms) + "." };
      if (e.min >= M.closes(day) - R.shuts) return { open: false, why: "The Exchange shut at " + clock(M.closes(day) - R.shuts) + " New York time: no packs and no sales until " + when(M.at(M.nextDay(day), BELL), ms) + "." };
      return { open: true, why: null };
    }
    function clock(min) { var h = Math.floor(min / 60), m = min % 60; return (h > 12 ? h - 12 : h) + ":" + pad(m) + (h >= 12 ? " PM" : " AM"); }
    function when(ms, now) {
      var e = M.et(ms), n = M.et(now), far = ms - now;
      if (far < 90 * MIN) return "in " + Math.max(1, Math.round(far / MIN)) + " minutes";
      if (e.day === n.day) return "at " + clock(Math.round(e.min));
      if (e.day === shift(n.day, 1)) return "tomorrow at " + clock(Math.round(e.min));
      return "on " + ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][dow(e.day)] + " at " + clock(Math.round(e.min));
    }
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
    function draw(seed, got) {
      var here = R.chances.filter(function (q) { return got[q.key]; }), x, kind, sides, rows;
      if (!here.length) return null;
      x = roll(seed, "rarity") * here.reduce(function (a, q) { return a + q.of; }, 0);
      for (var i = 0; i < here.length; i++) { x -= here[i].of; kind = here[i].key; if (x < 0) break; }
      sides = Object.keys(got[kind]).sort(); rows = got[kind][sides[Math.floor(roll(seed, "side") * sides.length)]];
      var c = rows[Math.floor(roll(seed, "contract") * rows.length)];
      return { cp: c.cp, strike: c.strike, expiry: c.expiry, tier: kind };
    }
    function noPack(ms, name) {
      var h = hours(ms);
      if (!sells(name)) return "Only the tents of the Exchange sell packs.";
      if (!h.open) return h.why;
      if (live().length >= R.belt) return "Your belt is full: " + R.belt + " bottles. Sell one first.";
      if (bank() < R.pack) return "A pack costs $" + R.pack + ", and the bank has $" + bank().toFixed(2) + ".";
      return null;
    }
    function noSale(p, ms) {
      if (p.how) return "It's gone already.";
      if (!p.bought) return "It isn't yours yet: the pack still waits for its price.";
      if (p.sellAsked) return "It's being sold already.";
      if (ms >= M.at(p.expiry, M.closes(p.expiry))) return "It has expired: it settles on the close of that day.";
      var h = hours(ms);
      return h.open ? null : h.why;
    }
    function buy(ms, name, seed) {
      var why = noPack(ms, name);
      if (why) return { why: why };
      var got = shelf(name, ms), c = draw(seed, got);
      if (!c) return { why: "No contract of a kind it sells is priced over " + R.cheapest + " a share now." };
      var p = { id: hash(seed + "|" + ms) % 1000000 + 1, name: name, cp: c.cp, strike: c.strike, expiry: c.expiry, tier: c.tier, paid: R.pack, asked: ms, bought: null, sellAsked: null, how: null, ended: null, got: null, soldAt: null };
      while (S.packs.some(function (q) { return q.id === p.id; })) p.id++;
      S.packs.push(p); save();
      return { pack: p };
    }
    function sell(ms, id) {
      var p = S.packs.filter(function (q) { return q.id === id; })[0], why = p ? noSale(p, ms) : "No such bottle.";
      if (why) return { why: why };
      p.sellAsked = ms; save();
      return { pack: p };
    }
    function tick(ms) {
      var out = [];
      S.packs.forEach(function (p) {
        if (p.how) return;
        var s;
        if (!p.bought) {
          s = M.next(p.asked);
          if (s.at > ms) return;
          if (s.day !== M.et(p.asked).day) { p.how = "void"; p.ended = ms; p.got = p.paid; out.push(["void", p]); return; }
          var m = M.mid(p.name, p.cp, p.strike, p.expiry, s.at), price = r4(buyAt(m));
          p.bought = { at: s.at, price: price, units: p.paid / (100 * price), spot: M.quote(p.name, s.at).price };
          out.push(["pack", p]);
        }
        if (p.sellAsked) {
          s = M.next(p.sellAsked);
          if (s.at <= ms) {
            if (s.day !== M.et(p.sellAsked).day || s.at >= M.at(p.expiry, M.closes(p.expiry))) { p.sellAsked = null; p.lapsed = true; }
            else { var q = r4(sellAt(M.mid(p.name, p.cp, p.strike, p.expiry, s.at))); p.how = "sold"; p.ended = s.at; p.soldAt = q; p.got = cents(p.bought.units * 100 * q); out.push([p.got > p.paid ? "gain" : "loss", p]); return; }
          }
        }
        if (ms >= M.at(p.expiry, M.closes(p.expiry))) { var w = M.settle(p.name, p.cp, p.strike, p.expiry); p.how = "expired"; p.ended = M.at(p.expiry, M.closes(p.expiry)); p.soldAt = r4(w); p.got = cents(p.bought.units * 100 * w); out.push(["expired", p]); }
      });
      if (!live().length && bank() < R.pack && S.packs.length) { S.given += R.start - bank(); S.given = Math.round(S.given * 100) / 100; S.broke++; out.push(["broke", null]); }
      if (out.length) save();
      return out;
    }
    function bottle(p, ms) {
      var today = M.et(ms).day, left = Math.max(0, Math.round((utc(p.expiry) - utc(today)) / DAY)), was = Math.max(0, Math.round((utc(p.expiry) - utc(M.et(p.asked).day)) / DAY)), out;
      out = { id: p.id, name: p.name, cp: p.cp, strike: p.strike, expiry: p.expiry, days: left, tier: p.tier, paid: p.paid, asked: p.asked, bought: p.bought, dry: Math.max(left, 0.4) / Math.max(was, 0.4), state: "kept", worth: null, ret: null, price: null, why: null, lapsed: !!p.lapsed };
      out.noSale = noSale(p, ms);
      if (!p.bought) return Object.assign(out, { state: "filling", worth: p.paid, why: "Waits for the first price after " + clock(Math.round(M.et(p.asked).min)) + " New York time: the next step. Until then it counts at what you paid." });
      if (p.sellAsked) out.state = "selling";
      var m = M.mid(p.name, p.cp, p.strike, p.expiry, ms);
      if (m === null) return Object.assign(out, { state: "settling", why: "It expired. It settles on the close of that day." });
      out.price = m; out.worth = cents(p.bought.units * 100 * sellAt(m)); out.ret = out.worth / p.paid - 1;
      return out;
    }
    function tally() {
      return R.chances.map(function (q) {
        var mine = S.packs.filter(function (p) { return p.tier === q.key; }), ended = mine.filter(function (p) { return p.how && p.how !== "void" && p.how !== "lost"; }), rets = ended.map(function (p) { return p.got / p.paid - 1; });
        return { key: q.key, name: q.name, n: mine.length, ended: ended.length, nothing: ended.filter(function (p) { return p.got < 1; }).length, avg: rets.length ? rets.reduce(function (a, b) { return a + b; }, 0) / rets.length : null, best: rets.length ? Math.max.apply(null, rets) : null };
      });
    }
    function view(ms) {
      var belt = live().map(function (p) { return bottle(p, ms); }), b = bank(), worth = belt.reduce(function (a, q) { return a + (q.worth === null ? 0 : q.worth); }, 0), past = S.packs.filter(function (p) { return p.how; }).sort(function (a, c) { return c.ended - a.ended; }), h = hours(ms);
      return { start: R.start, pack: R.pack, size: R.belt, bank: b, belt: belt, score: Math.round((b + worth) * 100) / 100, good: past.filter(function (p) { return p.how === "sold" && p.got > p.paid && !p.over; }).length, broke: S.broke, falls: S.falls || 0, begun: S.packs.length > 0, open: h.open, why: h.why,
        past: past.slice(0, 20).map(function (p) { return { id: p.id, name: p.name, cp: p.cp, strike: p.strike, expiry: p.expiry, tier: p.tier, paid: p.paid, how: p.how, ended: p.ended, got: p.got, ret: p.got / p.paid - 1 }; }), tally: tally(), kept: S.packs.length > 0 || S.broke > 0 };
    }
    function offer(name, ms) {
      var got = shelf(name, ms), why = noPack(ms, name) || (Object.keys(got).length ? null : "No contract of a kind it sells is priced over " + R.cheapest + " a share now.");
      return { name: name, open: hours(ms).open, can: !why, why: why, chances: chances(got) };
    }
    function fell(ms) {
      if (!S.packs.some(function (p) { return !p.over; })) return false;
      S.packs.forEach(function (p) { if (!p.how) { p.how = "lost"; p.ended = ms; p.got = 0; } p.over = true; });
      S.given = R.start; S.falls = (S.falls || 0) + 1; save();
      return true;
    }
    function forget() { S = fresh(); try { store.del(); } catch (e) {  } }
    load();
    return { rules: R, view: view, tick: tick, buy: buy, sell: sell, offer: offer, fell: fell, hours: hours, noPack: noPack, noSale: noSale, sells: sells, shelf: shelf, draw: draw, chances: chances, buyAt: buyAt, sellAt: sellAt, tierOf: tierOf, forget: forget, bottle: bottle, state: function () { return S; } };
  }

  function store(key) {
    var L = null;
    try { L = root.localStorage || null; } catch (e) { L = null; }
    return { get: function () { return L ? L.getItem(key) : null; }, set: function (v) { if (L) L.setItem(key, v); }, del: function () { if (L) L.removeItem(key); } };
  }

  root.Exchange = { open: open, game: game, store: store, trading: trading, closes: closes, et: et, at: at, hash: hash, stream: stream, bell: bell, roll: roll, cents: cents, STEP: STEP, BELL: BELL, RATE: RATE, STEPS: STEPS_A_DAY };
})(typeof globalThis !== "undefined" ? globalThis : this);
