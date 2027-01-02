"use strict";
(function () {
  function mMul(a, b) {
    var o = new Array(16), i, j;
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) o[j * 4 + i] = a[i] * b[j * 4] + a[i + 4] * b[j * 4 + 1] + a[i + 8] * b[j * 4 + 2] + a[i + 12] * b[j * 4 + 3];
    return o;
  }
  function mPut(x, y, z, sx, sy, sz) { sy = sy === undefined ? sx : sy; sz = sz === undefined ? sx : sz; return [sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, x, y, z, 1]; }
  function mTurn(ax, a, p) {
    var c = Math.cos(a), s = Math.sin(a), x = ax[0], y = ax[1], z = ax[2], k = 1 - c;
    var m = [c + x * x * k, y * x * k + z * s, z * x * k - y * s, 0, x * y * k - z * s, c + y * y * k, z * y * k + x * s, 0, x * z * k + y * s, y * z * k - x * s, c + z * z * k, 0, 0, 0, 0, 1];
    for (var i = 0; i < 3; i++) m[12 + i] = p[i] - (m[i] * p[0] + m[i + 4] * p[1] + m[i + 8] * p[2]);
    return m;
  }
  function vNorm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function vCross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function mLook(eye, at) {
    var z = vNorm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]), x = vNorm(vCross([0, 1, 0], z)), y = vCross(z, x);
    function dot(a) { return -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]); }
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, dot(x), dot(y), dot(z), 1];
  }
  function mLens(half, ar, n, f) { return [1 / (half * ar), 0, 0, 0, 0, 1 / half, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
  function mFlat(w, hh, n, f) { return [1 / w, 0, 0, 0, 0, 1 / hh, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]; }
  var PALETTE = ["ece2cc", "4b4751", "ddd2ba", "94583c", "3d3943", "9c8450", "c3ae86", "6a6470", "cdbb95", "1f1c22", "cfc9a9", "a89c86", "bfcac6", "f8f4ea", "f4eddd", "f0e2b8", "ffcf7a", "929e7c", "6b6257", "8d8471", "ffe9a6", "a9b392", "c3beac", "000000"].map(function (x) { return [0, 2, 4].map(function (i) { return Math.pow(parseInt(x.slice(i, i + 2), 16) / 255, 2.2); }); });

  function isNum(v) { return typeof v === "number" && isFinite(v); }
  function add(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { add(el, x); });
    else el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function h(tag, props) {
    var el = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "on") Object.keys(v).forEach(function (e) { el.addEventListener(e, v[e]); });
      else el.setAttribute(k, v === true ? "" : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  var TRACKER = ["The singularity tracker", "tracker/"];
  var PRIVACY = "privacy.html";
  function out(url, text) { return h("a", { href: /^https:\/\//.test(url) || url === TRACKER[1] || url === PRIVACY ? url : "#", target: "_blank", rel: "noopener noreferrer" }, text); }
  function button(text, click, cls) { return h("button", { type: "button", class: cls, on: { click: click } }, text); }
  var MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  function day(ds, year) { var p = String(ds).split("-"); return MONTHS[p[1] - 1] + " " + Number(p[2]) + (year ? ", " + p[0] : ""); }
  function month(ds) { var p = String(ds).split("-"); return MONTHS[p[1] - 1] + " " + p[0]; }
  function pct(v, d) { var r = Math.abs(v * 100).toFixed(d || 0); return (+r === 0 ? "" : v > 0 ? "+" : "\u2212") + r + "%"; }
  function part(v) { return Math.round(v * 100) + "%"; }
  function many(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }
  function count(n) { return String(n >= 10000 ? Math.round(n / 1000) * 1000 : n >= 1000 ? Math.round(n / 100) * 100 : n).replace(/\B(?=(\d{3})+$)/g, ","); }
  function hours(v) { return v < 1 ? Math.max(1, Math.round(v * 60)) + " min" : (v < 10 && v % 1 ? v.toFixed(1) : Math.round(v).toLocaleString("en-US")) + " h"; }
  function cash(m) { var a = Math.abs(m); return "$" + (a >= 1e6 ? (a / 1e6).toFixed(2) + " trillion" : a >= 1e5 ? Math.round(a / 1000) + " billion" : a >= 1000 ? (a / 1000).toFixed(1) + " billion" : a + " million"); }
  function lower(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function usd(v) { var p = Math.abs(v).toFixed(2).replace(/\.00$/, "").split("."); p[0] = p[0].replace(/\B(?=(\d{3})+$)/g, ","); return (v < 0 ? "\u2212$" : "$") + p.join("."); }
  function price(v) { return "$" + v.toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ","); }
  function sv(tag, props) {
    var el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(props || {}).forEach(function (k) { if (props[k] !== null && props[k] !== undefined && props[k] !== false) el.setAttribute(k, props[k]); });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }

  var D = null, BY = {}, ISLE = {}, HOME = "book";
  function scored(t, now) { return ui.market && ui.market.known(t) ? ui.market.score(t, now || Date.now()) : null; }
  function height(t) { var s = scored(t); return s ? s.long : -1; }
  var FLAT = 0.05;
  function tower(long, short, build, home, x, z, d50) { return { long: long, short: short, d50: d50 === undefined ? FLAT : d50, build: build, home: home, x: x, z: z, held: null, sideboard: false, alerts: [], flow: null, walls: null, strikes: null }; }
  function groundOf(t, now) { return ui.market && ui.market.known(t) ? ui.market.ground(t, now) : FLAT; }
  function gilt(t, now) { var g = ui.market ? ui.market.gold(t, now || Date.now(), D.gold) : null, s = g && scored(t, now), red = s ? s.short : null; return g && { shine: red !== null && red >= D.gold.red ? 0 : g.gold || -g.was, says: gilded(g, red) }; }
  function gilded(g, red) {
    var size = function (x) { x = Math.abs(x); return x >= 0.01 ? String(Math.floor(x * 100 + 1e-9)) : (x * 100).toFixed(1); }, R = D.gold, line = g.slope > R.flat ? "rising" : g.slope < -R.flat ? "falling" : "flat";
    var where = size(g.over) + "% " + (g.over > 0 ? "over" : "under") + " a " + line + " average of " + R.average + " sessions, " + size(g.ahead) + " points " + (g.ahead > 0 ? "ahead of" : "behind") + " QQQ in " + R.ahead + " sessions";
    var step = R.steps.filter(function (s) { return s.shine === (g.gold || g.was); })[0];
    if (red !== null && red >= R.red) return g.gold ? "in a rally, " + where + ", but a red score of " + Math.round(red) + " keeps it red" : "not gold: " + where;
    return g.gold ? step.name + ": " + where : g.was ? "fading from " + step.name + ": " + where : "not gold: " + where;
  }
  function wards(now) {
    return (ui.market ? ui.market.shields(D.guards, D.ships, now || Date.now()) : []).map(function (x) {
      var ship = D.ships.filter(function (s) { return s.key === x.key; })[0];
      return Object.assign(x, { name: D.islands.filter(function (q) { return q.key === x.theme; })[0].name, ship: ship.name, says: strong(x), pressed: pressed(x, ship), panes: x.panes.filter(function (p) { return D.companies[p.t]; }).map(function (p) { return { t: D.companies[p.t].name, works: p.works }; }) });
    });
  }
  function strong(x) {
    var why = [x.ahead === null || !x.start ? null : "its story is " + (Math.abs(x.ahead) * 100).toFixed(1) + "% " + (x.ahead > 0 ? "ahead of" : "behind") + " QQQ since " + day(x.start), x.read ? x.breadth + " of its " + x.read + " names work" : null].filter(Boolean);
    return D.guards.strong[x.look] + (why.length ? ": " + why.join(", ") + " (" + day(x.asof) + ")" : "");
  }
  function pressed(x, ship) { return x.press ? D.guards.press[x.press] + ", " + upTo(ship.times) + " times a usual month (" + day(ship.to) + ")" : "not pressed: no reading of the ship"; }
  function way() {
    var out = D.walk.map(function (s) { return s.at; }), on = function (t) { return D.companies[t].island; };
    D.finds.map(function (f) { return D.companies[f.at] ? f.at : null; }).concat(D.finds.filter(function (f) { return D.islands.some(function (x) { return x.key === f.at; }) && !D.walk.concat(D.finds).some(function (s) { return D.companies[s.at] && on(s.at) === f.at; }); }).map(function (f) {
      return Object.keys(D.companies).filter(function (t) { return on(t) === f.at; }).sort(function (a, b) { return height(b) - height(a) || D.companies[b].growth - D.companies[a].growth; })[0];
    })).forEach(function (t) {
      if (!t || out.indexOf(t) >= 0) return;
      var last = out.map(on).lastIndexOf(on(t));
      out.splice(last < 0 ? out.length : last + 1, 0, t);
    });
    return out;
  }
  function hawkers() {
    var B = D.bags, now = Date.now(), got = ui.market ? ui.market.sacks(Object.keys(D.companies), now, B.rule, B.people.length) : [], turn = ui.market ? Math.floor(now / 86400000) : 0;
    return { people: B.people.map(function (p, i) {
      var x = got[i], fall = x ? part(x.fall) : "", name = x ? D.companies[x.t].name : null;
      return !x ? { key: p.key, name: p.name, look: p.look, t: null, line: p.empty } : { key: p.key, name: p.name, look: p.look, t: name, ticker: x.t, day: x.day, trick: p.trick, why: p.why,
        line: p.lines[(turn + i) % 2].split("{t}").join(name).split("{fall}").join(fall).split("{price}").join(price(x.price)),
        truth: [["Close of " + day(x.day, true), price(x.price)], ["Highest close in six months", price(x.high)], ["Under that high", fall], ["Under its average of 50 sessions", x.under >= 0.005 ? part(x.under) : "less than 1%"]] };
    }) };
  }
  function lit() { var L = D.lamp, now = Date.now(); return !L ? "unread" : now - Date.parse(L.day + "T00:00:00Z") > (L.old + 1) * 864e5 ? "old" : L.on ? "on" : L.most.length && now < Date.parse(L.opening + "T00:00:00Z") ? "most" : "none"; }
  function upTo(times) { return (Math.floor(times * 10 + 1e-6) / 10).toFixed(1); }
  function beam() { var now = lit(); return now === "on" ? { names: D.lamp.first.filter(function (e) { return e.times >= D.lamp.lit; }).map(function (e) { return { key: D.companies[e.at].name }; }) } : now === "most" ? { names: D.lamp.most.map(function (e) { return { key: D.companies[e.at].name }; }) } : null; }
  function afloat(now) { return ui.market ? ui.market.balloon(now || Date.now(), D.balloon) : null; }
  function wentBy(c) { return !isNum(c) ? "" : (c >= 0.0005 ? "\u25b2 " : c <= -0.0005 ? "\u25bc " : "\u2192 ") + (Math.abs(c) < 0.0005 ? "unchanged" : (Math.abs(c) * 100).toFixed(1) + "%"); }
  function aloft(now) {
    var q = afloat(now), past = D.balloon.past.map(function (x) { return { label: x.name, era: x.era, x: x.times, y: x.high }; });
    return !q ? { y: D.balloon.foot, was: null, change: null, trail: [], past: past, name: "The balloon", say: "no share price on this visit" }
      : { y: q.high, was: q.was, change: q.change, trail: q.trail.map(function (x) { return { y: x.high }; }), past: past, name: D.balloon.of + " " + price(q.price), say: (isNum(q.change) ? wentBy(q.change) + " on " + day(q.of) + ", " : "") + Math.round(q.times) + "\u00d7 its first round" };
  }
  function made() {
    var names = {}, w = D.weather, k = D.dam.lake, now = Date.now();
    D.islands.forEach(function (x) { ISLE[x.key] = x; });
    Object.keys(D.companies).forEach(function (t) {
      var c = D.companies[t];
      BY[c.name] = t;
      var s = scored(t, now);
      names[c.name] = tower(s ? s.long : null, s ? s.short : null, c.kind, c.island === "middle" ? HOME : c.island, c.x, c.z, groundOf(t, now));
      names[c.name].rally = gilt(t, now);
    });
    return {
      today: D.day, names: names, land: { hills: D.hills }, marks: [], lamp: beam(), greed: null, penned: true,
      districts: D.islands.map(function (x) { return { key: x.key === "middle" ? HOME : x.key, name: x.name, x: x.x, z: x.z, r: x.r, stage: null, month: null }; }),
      market: { health: { score: w.sun.shine }, vix: null, sea: ui.market ? ui.market.sea(now) : null },
      wave: { high: D.wave.high, pace: { high: D.wave.pace.high } },
      road: { steps: D.road.steps.map(function (s) { return [s.model, s.day, s.hours]; }), months: D.road.doubles },
      swans: D.ships.map(function (s) { return { key: s.key, short: s.name, state: s.sails, ratio: s.times, asof: s.to, where: s.where, way: s.way, off: s.metres, was: s.metres_before, trail: s.track, say: s.tell }; }),
      shields: wards(now), buoys: D.buoys.map(function (q) { return { name: q.name, off: q.metres, says: q.says }; }),
      balloon: aloft(now),
      dam: { word: D.dam.word, tell: D.dam.tell, wide: D.dam.wide, kinds: D.dam.parts.map(function (p) { return { key: p.key, name: p.name }; }), lake: { y: k.high, state: k.state, mark: k.mark, flood_m: k.flood, marks: k.marks.map(function (m) { return { name: m.name, y: m.high }; }) },
        rows: D.dam.rows.map(function (r) { return { id: r.id, side: r.side, kind: r.part, weight: r.weight, at: r.at, near: r.counts }; }) },
      bags: hawkers(),
      him: { stops: way().map(function (t) { return { t: D.companies[t].name, kind: "walk", side: "" }; }), thoughts: D.walk.reduce(function (o, s) { o[D.companies[s.at].name] = s.thinks; return o; }, {}) }
    };
  }
  var CALLED = { "The newsroom": "The big screen", "on air": "what this world is made of", "The debate": "The old stones", "The site's view": "An observatory", "His view": "A crate to stand on", "dark": "its light is out" };
  var TEXT = Object.getOwnPropertyDescriptor(Node.prototype, "textContent");
  function worded(tag) {
    var el = document.createElement(tag), said = "";
    Object.defineProperty(el, "textContent", { get: function () { return said; }, set: function (v) { said = v; TEXT.set.call(el, Object.prototype.hasOwnProperty.call(CALLED, v) ? CALLED[v] : v); } });
    return el;
  }
  function kitH(tag, props) { return arguments.length === 1 && (tag === "b" || tag === "i") ? worded(tag) : h.apply(null, arguments); }

  var CREDIT = "Data Provided by Databento", WEEK = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
  function weekday(ds) { var p = String(ds).split("-"); return WEEK[new Date(Date.UTC(+p[0], p[1] - 1, +p[2])).getUTCDay()]; }
  function clockOf(ms) { var m = Math.round(ui.market.et(ms).min), hh = Math.floor(m / 60), mm = m % 60; return (hh > 12 ? hh - 12 : hh) + ":" + (mm < 10 ? "0" : "") + mm + (hh >= 12 ? " PM" : " AM"); }
  function priced(t) { return ui.market && ui.market.known(t) ? ui.market.quote(t, Date.now()) : null; }
  function when(q) { return q.live ? day(q.of) + " at " + clockOf(q.at) : "the close of " + day(q.of); }
  function replayed(q) { return CREDIT + ": US Equities Mini, a day late. " + (q.old ? "The day's own prices haven't come yet, so this is the newest close there is." : "These are " + weekday(q.of) + "'s, " + day(q.of, true) + ", replayed at the same time of day."); }
  function splitOf(t) { var x = ui.market ? ui.market.splits().filter(function (q) { return q.t === t; }).pop() : null; return x ? (x.n >= 1 ? x.n + " for 1" : "1 for " + Math.round(1 / x.n)) + " on " + day(x.day, true) + ": the prices before it are divided to match" : null; }

  var ROUGH = "Rough scores, from its share prices alone: the full version's price rules, a far cruder model than its whole score, which reads much more. Ungraded here, and no advice.";
  function noScore() { var f = ui.market && ui.market.feed; return !f ? "none: this visit has no share prices" : !f.qqq ? "none yet: the file of prices has no QQQ to hold it against" : "none yet: it needs 60 closes"; }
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
  function roughRows(sc) {
    if (!sc) return [{ k: "Rough scores", v: noScore() }];
    return [{ k: "Tall, for owning it", v: Math.round(sc.long) + " of 100" }, trendSays(sc) ? { k: "Its trend", v: trendSays(sc) } : null, isNum(sc.swing) ? { k: "Its swing, 3 months", v: Math.round(sc.swing * 100) + "% a year" } : null,
      { k: "Red, for betting on a fall", v: Math.round(sc.short) + " of 100: " + shortSays(sc) }, { k: "Under its high of the year", v: (sc.under < 0.005 ? "at it: " : part(sc.under) + ": ") + price(sc.high) + " on " + day(sc.highDay, true) }];
  }

  var KIND = {
    name: function (t) {
      var tk = BY[t.t], c = D.companies[tk], k = D.kinds[c.kind], isle = ISLE[c.island], q = priced(tk), g = q ? ui.market.ground(tk, Date.now()) : null, sp = q ? splitOf(tk) : null, sc = scored(tk), gl = gilt(tk);
      return { title: t.t + " (" + tk + ")", rows: [q ? { k: "Price, " + when(q), v: price(q.price) + (isNum(q.change) ? ", " + pct(q.change, 1) + " on the day before" : "") } : null,
          q ? { k: "Its ground", v: g === null ? "at the waterline: too new for an average of 50 sessions" : pct(g, 0) + " against its average of 50 sessions" + (g < 0 ? ": its foot is in the sea" : ": dry") } : null, sp ? { k: "Split", v: sp } : null].concat(roughRows(sc), [gl ? { k: "Rally", v: cap(gl.says) + ". Where the price is, not a forecast" } : null, { k: "Built as", v: k.name + ": " + k.says },
          isNum(c.sales) ? { k: (c.months ? "Sales, 12 months to " : "Sales, the year to ") + day(c.to, true), v: cash(c.sales) + (isNum(c.growth) ? ", " + pct(c.growth) + " on the year before" : "") } : null,
          isNum(c.profit) ? { k: c.profit < 0 ? "Loss, the same months" : "Profit, the same months", v: cash(c.profit) } : null, isNum(c.owes) ? { k: "Owes, " + day(c.on, true), v: c.owes >= 1 ? "as much as it owns, or more" : part(c.owes) + " of what it owns" } : null]),
        texts: [c.why, c.keeper && isNum(c.owes) ? "It holds other people's money, so it owes most of what it owns by nature." : null, c.yuan ? "It files in yuan, once a year: growth is in yuan, dollars are at its own filing's rate." : null, isNum(c.sales) ? "Worked out from its own reports to the SEC, the newest of " + day(c.filed, true) + "." : null,
          sc ? ROUGH + " By its closes to " + day(sc.day, true) + "." : null, q ? replayed(q) + " On foot, its building sells packs of options on it for pretend money, priced by a formula: the game of potions." : "There's no share price for it on this visit, so its building sells no packs."],
        links: [["Its filings at the SEC", c.url]].concat(q ? [["Databento", "https://databento.com"]] : []), also: [["Island: " + isle.name, "island", isle.key]].concat(q ? [["Potions", "potions"]] : []) };
    },
    island: function (t) { var x = ISLE[t.d.key === HOME ? "middle" : t.d.key]; return { title: x.name, rows: [{ k: "Companies", v: Object.keys(D.companies).filter(function (q) { return D.companies[q].island === x.key; }).map(function (q) { return D.companies[q].name; }).join(", ") }], texts: [x.story], links: x.reads.map(function (r) { return [r.name, r.url]; }) }; },
    road: function (t) { var s = D.road.steps.filter(function (q) { return q.model === t.step[0]; })[0]; return { title: s.model, rows: [{ k: "Released", v: day(s.day, true) }, { k: "Work it can do", v: hours(s.hours) }], texts: ["How long a task, by a person's time, it finishes half the time. Measured by METR."], links: [["METR", s.url], TRACKER] }; },
    roadahead: function () {
      var s = D.road.steps[D.road.steps.length - 1];
      return { title: "The road", rows: [{ k: "The newest step", v: hours(s.hours) + " of work: " + s.model + ", " + day(s.day, true) }].concat(D.road.next.map(function (q) { return { k: "A " + lower(q.what), v: month(q.day) + ", or " + month(q.early) + " to " + month(q.late) }; })),
        texts: ["How long a task AI can do, by a person's time, and finish half the time: 1.5 m of height for an hour, a step for each model that led.", "The dates are the pace carried on, twice as long every " + D.road.doubles + " months. They're no fact. Measured by METR."], links: [["METR", D.road.steps[0].url], ["METR on the pace", D.road.pace_url], TRACKER] };
    },
    ship: function (t) {
      var s = D.ships.filter(function (q) { return q.key === t.s.key; })[0], one = isNum(s.near) ? s.near.toFixed(1) : null, was = isNum(s.week_ago) ? s.week_ago.toFixed(1) : null;
      var sails = { rising: "Rising: under full sail, guns out", steady: "As usual: under topsails", falling: "Falling: sails furled" }[isNum(s.times) ? s.sails : ""] || "No reading: grey, at anchor";
      return { title: "Pirate ship: " + s.title, rows: [{ k: "How near", v: !one ? "no reading" : s.where === "ashore" ? "on the beach since " + day(s.since) + ": " + s.landed : s.where === "gone" ? "out at sea since " + day(s.since) + ", " + one : (s.way === "in" ? "nearer: " : s.way === "out" ? "heading out: " : "as near as last week: ") + one + (was && s.way !== "still" ? ", from " + was + " a week ago" : "") },
          one ? { k: "Really happened, 90 days to " + day(s.to), v: many(s.incidents, "incident") + ", " + many(s.steps, "official step") } : null, { k: "This month's warnings", v: sails }],
        texts: [s.what, "How near: against such shocks since 2000, " + s.shocks + " in " + s.years + " years. 1 is the usual pace; at 4 she's half the way in; only a shock puts her on the beach. Not a forecast."].concat(wards().filter(function (g) { return g.key === s.key; }).map(function (g) { return "Before her stands a shield, kept up by the companies of \u201c" + g.name + "\u201d. " + cap(g.says) + "."; })),
        more: ["What happened, with its sources (" + s.news.length + ")", s.news.map(function (n) { return h("li", null, h("span", { class: "muted" }, day(n.day) + ": "), n.text + " ", out(n.url, n.outlet)); })], links: [] };
    },
    shield: function (t) {
      var x = wards().filter(function (g) { return !t.d || g.key === t.d.key; })[0], R = D.guards.rule, on = function (w) { return x.panes.filter(function (p) { return p.works === w; }).map(function (p) { return p.t; }).join(", "); };
      return { title: "The shield: " + lower(x.name), rows: [{ k: "The shield", v: cap(x.says) }, { k: "The ship, " + x.ship, v: cap(x.pressed) }, { k: "Lit panes", v: on(true) || "none" }, on(false) ? { k: "Dark panes", v: on(false) } : null, on(null) ? { k: "No reading", v: on(null) } : null],
        texts: ["A picture of two readings side by side, never one number: how the island's companies do, and how loud the ship's warnings are. A strong shield isn't a forecast, and no advice.",
          "A pane is lit while its company works: over its average of " + R.average + " sessions, and ahead of QQQ over " + R.look + ". Bright and whole: most of them work, and together they're ahead of QQQ since their story was written down. Half as bright: one of the two. Thin: neither.",
          x.look === "cracked" ? "Cracked means that the story is breaking: from " + part(R.most) + " of its companies working or more to " + part(R.few) + " or fewer within " + R.look + " sessions, or " + part(R.loss) + " lost since it was written down, or something came true that proves it wrong." : null,
          ui.market && ui.market.feed ? CREDIT + ": US Equities Mini, a day late or more." : "This visit has no share prices, so nobody can tell how strong it is."],
        links: ui.market && ui.market.feed ? [["Databento", "https://databento.com"]] : [], also: [["Island: " + x.name, "island", x.theme], ["The ship: " + x.ship, "ship", x.key]] };
    },
    balloon: function () {
      var b = D.balloon, q = afloat(), low = q && Math.min.apply(null, q.trail.map(function (x) { return x.price; })), top = q && Math.max.apply(null, q.trail.map(function (x) { return x.price; }));
      return { title: "The balloon: " + b.name + " (" + b.of + ")", rows: [{ k: q ? "Price, " + when(q) : "Price", v: q ? price(q.price) : "none on this visit" }, q && isNum(q.change) ? { k: "Against the close before", v: wentBy(q.change) + ", from " + price(q.prev) } : null,
          q ? { k: "Times its first round", v: Math.round(q.times) + "\u00d7, from $" + b.first + " billion in " + month(b.first_day) } : null, q && q.trail.length ? { k: "Its last " + many(q.trail.length, "close"), v: price(low) + " to " + price(top) } : null]
          .concat(b.past.map(function (x) { return { k: x.name + ", " + x.era + ", burst at", v: x.times + "\u00d7, then fell " + part(x.fall) }; })).filter(Boolean),
        texts: ["A balloon, for the question people ask of AI: is it a bubble? It goes up and down with the share price, " + b.double + " m for every doubling since the round of " + month(b.first_day) + ". The signs beside the rope are its last closes, the ribbons on it where two past manias burst, each counted from the year-end before it.",
          "Nobody can tell a bubble before it bursts. This takes no side: no forecast, and no advice.", q ? replayed(q) : "This visit has no price for it, so it hangs where the run began."], links: [["The first round", b.url]].concat(q ? [["Databento", "https://databento.com"]] : []) };
    },
    sun: function () { var s = D.weather.sun, c = D.weather.coders, a = D.weather.skills; return { title: "The sky: job openings", rows: [{ k: "US openings, " + day(s.day, true), v: s.index.toFixed(0) + " (February 2020 is 100)" }, { k: "Against a year before", v: pct(s.change) + ", from " + s.year_ago.toFixed(0) }, { k: "For software developers, " + day(c.day, true), v: c.index.toFixed(0) + ", at the lowest " + (100 * (1 + c.low)).toFixed(0) + " in " + month(c.low_day) }, { k: "That ask for AI skills, " + day(a.day, true), v: a.share.toFixed(1) + "%, from " + a.year_ago.toFixed(1) + "% a year before" }], texts: ["More openings than a year ago: high sun, light paper. Fewer: low sun, dark cloud. That's all this sky shows: it says nothing of the stock market's day, which is the sea's and the ground's. Indeed Hiring Lab, CC BY 4.0."], links: [["Indeed Hiring Lab's file", "https://github.com/hiring-lab/job_postings_tracker"], ["Its AI tracker", "https://github.com/hiring-lab/ai-tracker"]] }; },
    wave: function () {
      var w = D.wave, p = w.pace;
      return { title: "The wave: how near the singularity is", rows: [{ k: "Longest task AI does half the time", v: hours(w.hours) + " of work" }, { k: "By", v: w.model + ", out " + day(w.day, true) }, isNum(w.lo) && isNum(w.hi) ? { k: "METR's error range", v: hours(w.lo) + " to " + hours(w.hi) } : null,
          { k: "On the way to a work year", v: part(w.high) + ", on a log scale" }, { k: "The dashes: " + day(D.day, true) + ", at METR's pace", v: hours(p.hours) + ", " + hours(p.lo) + " to " + hours(p.hi) }, { k: "The pace", v: "twice as long every " + p.months + " months, " + p.from + " to " + p.to }].filter(Boolean),
        texts: ["An hour of work is a ripple, a work year of 2,000 hours the full wave. That line is somebody's choice: nobody can measure the singularity. It grows when METR publishes a longer task, and stands still when AI does. METR, CC BY 4.0."], links: [["METR's report", w.url], TRACKER] };
    },
    dam: function () {
      var p = D.dam, k = p.lake;
      return { title: "The dam: " + lower(p.word), rows: [{ k: "The lake", v: k.state === "whole" ? k.high.toFixed(1) + " of " + k.crest.toFixed(1) + " m" + (isNum(k.share) ? ", as cracks are " + part(k.share) + " of the weight" : "") : "broken on " + day(k.broke, true) + ": " + k.why }, { k: "Cracks, " + p.days + " days to " + day(p.to), v: p.cracks + ", weighing " + p.cracks_weigh }, { k: "Repairs", v: p.repairs + ", weighing " + p.repairs_weigh }],
        texts: ["What holds back the money lent in private and to build AI. " + p.says + ".", "From the left: " + p.parts.map(function (q) { return lower(q.name).replace(/^aI/, "AI"); }).join("; ") + ". Press a crack or a patch for its story."],
        more: ["Every crack and repair of a year (" + p.rows.length + ")", p.rows.map(crackLine)], links: [] };
    },
    crack: function (t) { return crackSays(t, "A crack"); },
    patch: function (t) { return crackSays(t, "A repair"); },
    lamp: function () {
      var L = D.lamp, now = lit();
      if (now === "most") return { title: "The lamp, on the most read", rows: L.most.map(function (e) { return { k: D.companies[e.at].name, v: count(e.week) + " reads, 7 days to " + day(L.day, true) }; }),
        texts: ["A spire with a small rat on its tip, 59 m up. In its opening weeks, until " + day(L.opening, true) + ", its beam is on the companies whose Wikipedia pages are read most, by count alone: nobody's is read " + L.lit + " times as much as usual yet. From then on it lights only for that.",
          "It's no sign for a share: people look up bad news as well as good, and big companies are always read more. Wikimedia, CC0."], links: [["Its reads, day by day", L.most[0].url]], also: [[D.companies[L.most[0].at].name, "name", D.companies[L.most[0].at].name]] };
      var top = L && L.first[0], name = top && D.companies[top.at].name, on = now === "on" ? name : null, to = L && day(L.day, true);
      return { title: on ? "The lamp: on " + on : "The lamp", rows: L ? [{ k: on ? on + ", lit now" : "Furthest up: " + name, v: upTo(top.times) + " times its usual week" }, { k: "Reads, 7 days to " + to, v: count(top.week) + ", usually " + count(top.usual) },
          { k: "The next", v: L.first.slice(1).map(function (e) { return D.companies[e.at].name + " " + upTo(e.times); }).join(", ") }] : [],
        texts: ["A spire with a small rat on its tip, 59 m up: more than twice as high as any company's building can be. " + { on: "Its beam is on the company whose Wikipedia page is read most against its own usual week.", none: "Its light is out: nobody's Wikipedia page is read " + (L && L.lit) + " times as much as usual.",
            old: "Its light is out: the counts end on " + to + ", and past " + (L && L.old) + " days they're too old to shine by.", unread: "Its light is out: nobody has counted yet who is looked up." }[now],
          L ? "The usual week is the middle one of the 8 before, for each of " + L.read + " companies. It's no sign for a share: people look up bad news as well as good. Wikimedia, CC0." : null],
        links: L ? [["Its reads, day by day", top.url]] : [], also: on ? [[on, "name", on]] : [] };
    },
    studio: function () { return { title: "The big screen", rows: [], texts: ["What this world is made of, a page at a time, on the screen between the masts of a shipwreck. In the full version it's a newsroom's."], links: [], also: [["Its sources", "sources"]] }; },
    farm: function () { return { title: "The farm", rows: [], texts: ["Scenery: a house, a barn, a well and four bare fields. Come over the water on the hover bike: no creature follows you here. Before its gate lies a small field of the game's, where corn grows."], links: [], also: [["The corn field", "field"]] }; },
    field: function () { var f = po.g && po.g.farm(Date.now()); return { title: "The corn field", rows: f ? f.plots.map(function (q) { return { k: "Plot " + q.plot, v: { empty: "empty", growing: "ripe in " + coLeft(q.left), ripe: "ripe, keeps " + coLeft(q.left), spoiled: "spoiled" }[q.state] }; }) : [],
      texts: ["It's a game: pretend money, and it means nothing. On foot, plant a seed of corn" + (f ? " for " + usd(f.rules.seed) : "") + " of the potions' bank. It's ripe at the same time the next day and keeps a day after that."], links: [], also: [["The Futures Market", "pit"], ["Potions", "potions"]] }; },
    pit: function () { var f = po.g && po.g.farm(Date.now()), q = f && f.price; return { title: "The Futures Market", rows: f ? [{ k: "A ripe crop brings", v: price(q.pays) }, { k: f.rules.fund_name, v: isNum(q.move) ? pct(q.move, 1) + " on " + day(q.day, true) : "no fresh price: the plain sum" }, { k: "Ripe on your field", v: String(f.ripe) }] : [],
      texts: ["It's a game: your corn is sold here, on foot, for pretend money. The pit is eight-sided, with steps down into it, as the corn pit in Chicago was. No future is traded here.", f ? coRule(f.rules) : null, q && isNum(q.move) ? CREDIT + ": US Equities Mini, a day late or more." : null], links: q && isNum(q.move) ? [["Databento", "https://databento.com"]] : [], also: [["The corn field", "field"], ["Potions", "potions"]] }; },
    desk: function () { return { title: "His desk", rows: [], texts: ["Scenery: where he'd work if he worked here."], links: [] }; },
    him: function () { return { title: "The paper trader", rows: [], texts: ["A man folded from paper in a plague doctor's beaked mask. He walks from building to building. At some he says a line written for this demo, and then what he has read: " + many(D.finds.length, "finding") + ", each with its day and its source. Press what he says to see it. He trades nothing here, and he can't be asked anything."], links: [], also: [["All that he has read", "table"]] }; },
    talk: function () { return { title: "The old stones", rows: [], texts: ["Scenery: a row of stones with an observatory at one end and a crate to stand on at the other."], links: [] }; },
    car: function () { return { title: "Your hover bike", rows: [], texts: ["Paper, brass and ink, on two lift rings: it floats half a metre over land and water alike. Walk up to it to get on, or press Ride anywhere and it unfolds under you."], links: [] }; },
    food: function (t) { return { title: t.name, rows: [{ k: "Now", v: t.back ? "eaten: back in " + t.back + " min" : "ready to eat" }], texts: [t.says, "It's a game: it means nothing. On foot beside it, E or a tap eats it, a bite for the meter under your health, and it grows back in 20 minutes. Starve, and you start over without your potions, corn and money. The Survival button turns it off."], links: [] }; },
    creature: function (t) { return { title: t.name, rows: [], texts: [t.trick, "It's a game: it means nothing, and no company is meant. You have one point of health, and more for your potions. Lose the last and you start over somewhere else: no potions, the bank back to its first $1,000. By the lamp and on the farm you're safe. The Creatures button turns them off."], links: [] }; },
    bag: function (t) {
      var b = hawkers().people.filter(function (p) { return p.key === t.who; })[0];
      return { title: b.name + " (NPC)", rows: (b.truth || []).map(function (x) { return { k: x[0], v: x[1] }; }), texts: ["\u201c" + b.line + "\u201d", b.t ? "In the sack: shares of " + b.t + " (" + b.ticker + ")." : "The sack is empty: " + (ui.market && ui.market.feed ? "no other company fits the rule now." : "this visit has no share prices."), b.t ? "The trick: " + lower(b.trick) + ". " + b.why : null, b.t ? D.bags.note : "A made-up character.", b.t ? CREDIT + ": US Equities Mini, a day late or more." : null],
        links: b.t ? [["Databento", "https://databento.com"]] : [], also: b.t ? [[b.t, "name", b.t]] : [], act: !b.t || !po.g || po.g.bags().some(function (x) { return x.t === b.ticker; }) ? null : ["Take the bag, for pretend", function () { bagTake(b); }] };
    },
    land: function () { return { title: "The land", rows: [], texts: ["Scenery: it means nothing, and no number moves it."], links: [] }; },
    sea: function () {
      var s = ui.market && ui.market.sea(Date.now()), up;
      if (!s) return { title: "The sea", rows: [], texts: ["A light chop that means nothing now: this visit has no share prices. The wave on the horizon is the singularity's."], links: [] };
      up = s.value - s.was;
      return { title: "The sea: how much the market swings", rows: [{ k: "SPY's swing, " + (s.live ? day(s.day) + " so far" : "the close of " + day(s.day)), v: s.value.toFixed(1) + "% a year" }, { k: "SPY on the day", v: pct(s.move, 1) + ", the swing " + (up >= 0 ? "up " : "down ") + Math.abs(up).toFixed(1) + (s.move < 0 && up >= 1 ? ": choppier still" : "") }],
        texts: ["SPY is the fund of the S&P 500. Its swing: its daily moves, the newest weighing most, as a yearly percentage. Flat at 12 and under, rough at 36 and over. On a day it falls, choppier still as the swing rises with it: short, steep ripples and more white caps, the most at 4 points. It looks back; the full version's sea looks ahead, by the price of options.", replayed({ old: s.old, of: s.day }), "The wave on the horizon is the singularity's."],
        links: [["Databento", "https://databento.com"]] };
    }
  };
  KIND.side = KIND.talk;
  var isleSays = KIND.island;
  KIND.island = function (t) { var s = isleSays(t); s.also = wards().filter(function (g) { return g.theme === t.d.key; }).map(function (g) { return ["The shield", "shield", g.key]; }); return s; };
  var HEFT = ["", "small", "notable", "large", "severe"];
  function crackLine(r) { return h("li", null, h("span", { class: "muted" }, day(r.day, true) + ", " + r.side + ": "), r.what + " (" + r.figure + ") ", out(r.url, r.outlet)); }
  function crackSays(t, what) {
    var r = D.dam.rows.filter(function (q) { return q.id === t.k.id; })[0], p = D.dam.parts.filter(function (q) { return q.key === r.part; })[0];
    return { title: what + ": " + lower(p.name).replace(/^aI/, "AI"), rows: [{ k: "What", v: r.what }, { k: "Figure", v: r.figure }, { k: "Day", v: day(r.day, true) + (r.counts ? "" : ", too old to count now") }, { k: "How big", v: HEFT[r.weight] + ", " + r.weight + " of 4" }], texts: [], links: [[r.outlet, r.url]] };
  }
  function say(t, at) {
    var s = KIND[t.kind] && KIND[t.kind](t, at);
    if (s) { s.rows = s.rows.filter(Boolean); s.texts = s.texts.filter(Boolean); }
    return s || null;
  }

  var ui = { stage: null, world: null, panel: null, open: "", was: null, tip: null, foot: null, leap: null, names: null, bare: false, haps: null, quiet: false, beasts: null, tame: false, tunes: null, music: false, noises: null, sounds: true, upside: false, life: null, lived: null, woke: 0, wakes: "", met: false, pitch: null, food: null, fed: null, ate: null };
  function show(key, content) {
    var same = ui.open === key && key !== "card";
    ui.open = same || !content ? "" : key;
    ui.panel.className = "vz-panel" + (ui.open ? "" : " hidden") + (ui.open === "table" ? " vz-wide" : "") + (ui.open === "card" ? " vz-card" : "");
    ui.panel.replaceChildren();
    if (ui.open) { add(ui.panel, [h("button", { type: "button", class: "vz-x", "aria-label": "Close", on: { click: shut } }, "\u2715"), content]); ui.panel.scrollTop = 0; }
    [].forEach.call(document.querySelectorAll("[data-panel]"), function (b) { b.setAttribute("aria-expanded", b.getAttribute("data-panel") === ui.open ? "true" : "false"); });
    ui.world.state.taken = null;
    ui.world.wake();
  }
  function shut() { show("", null); ui.stage.focus({ preventScroll: true }); }
  function priv() { var a = out(PRIVACY, "Privacy"); a.className = "vz-priv"; return a; }
  function appSpot() {
    var way = window.Install ? window.Install.way() : "", face = [h("img", { src: "icon.svg", width: 20, height: 20, alt: "" }), "Install the game"];
    ui.app.classList.toggle("hidden", !way);
    ui.app.replaceChildren();
    if (way) add(ui.app, [way === "ask" ? button(face, function () { window.Install.ask(); }) : opener("app", face, appPage)]);
  }
  function appPage() {
    return h("div", null, h("h2", null, "Install the game"), h("p", { class: "lead" }, "It gets an icon on your home screen and runs without the browser's bar."),
      h("ol", null, h("li", null, "Press ", h("b", null, "Share"), ", the square with an arrow. It may be behind the three dots."), h("li", null, "Pick ", h("b", null, "Add to Home Screen"), ", then ", h("b", null, "Add"), ".")),
      h("p", { class: "small" }, "From there it starts a game of its own." + (acOn() ? " To take this one along, press Save progress here first, then log in there." : "")));
  }
  function opener(key, label, make) { return h("button", { type: "button", "data-panel": key, "aria-expanded": "false", on: { click: function () { show(key, make()); } } }, label); }
  function card(q) {
    var s = q && say(q.t, q.at);
    if (!s) { if (ui.open === "card") show("", null); return; }
    show("card", h("div", null, h("h2", null, s.title), s.rows.length ? rowsOf(s.rows) : null, s.texts.map(function (x) { return h("p", { class: "small" }, x); }), s.more ? h("details", null, h("summary", null, s.more[0]), h("ul", { class: "list" }, s.more[1])) : null,
      h("div", { class: "vz-links" }, s.links.map(function (l) { return out(l[1], l[0] + " \u2197"); }), (s.also || []).map(function (l) { return button(l[0], function () { if (l[1] === "sources") show("sources", sources()); else if (l[1] === "table") { show("table", words()); ui.panel.querySelector(".vz-finds").scrollIntoView(); } else if (l[1] === "potions") poOpen(""); else visit(l[1], l[2] === "middle" ? HOME : l[2]); }); }),
        /^(sun|wave|creature|bag)$/.test(q.t.kind) ? null : button(/^(sea|land)$/.test(q.t.kind) ? "Go here" : q.t.kind === "him" ? "Go to him" : "Go to it", function () { ui.world.go(q); }),
        s.act ? button(s.act[0], s.act[1], "first") : null,
        q.t.kind === "car" && !ui.world.state.fly ? button("Get on", function () { show("", null); ui.world.ride(true); ui.stage.focus({ preventScroll: true }); }, "first") : null)));
    if (q.t.kind === "name" || q.t.kind === "ship") setTimeout(function () { if (ui.open === "card") ui.world.reveal(q.t); }, 400);
  }
  function rowsOf(rows) { return h("dl", { class: "kv" }, rows.map(function (r) { return [h("dt", null, r.k), h("dd", null, r.v)]; })); }
  function visit(kind, key) {
    var him = ui.world.state.him, t = kind === "him" ? { kind: "him", x: him.x, z: him.z, r: 1, y0: 0, y1: 2.6 } : ui.world.find(kind === "road" ? "roadahead" : kind, key);
    if (!t) return;
    card({ t: t });
    ui.world.go({ t: t });
  }
  var NOTICE = "A demo, not investment advice.";
  var SUBSTACK = "https://substack.com/@ehwazwaves";
  function hello() {
    var top = most(), spots = [["The road", "road"], ["A pirate ship", "ship", D.ships[0].key], ["The shield", "shield"], ["The dam", "dam"], ["The paper trader", "him"], top ? ["The tallest", "name", top] : null, ["The balloon", "balloon"], ["The Futures Market", "pit"]].filter(Boolean);
    return h("div", null, h("h2", null, "What is this?"), h("p", { class: "lead" }, "A world drawn in pen on old paper, made of figures anyone can look up. Every building is a company, every island a story about AI and money."),
      h("p", null, ui.market && ui.market.feed ? [h("b", null, "Tall: "), "a rough score for owning it, from its share prices. ", h("b", null, "Red: "), "one for betting on a fall. ", h("b", null, "Gold: "), "in a rally. "] : [h("b", null, "Tall and red: "), "rough scores from share prices, and this visit has none. "], h("b", null, "Tents to fortress: "), "how sturdy it is.", ui.market && ui.market.feed ? [" ", h("b", null, "A foot in the sea: "), "its share price is under its average. ", h("b", null, "A rough sea: "), "the market swings."] : null),
      h("p", null, "Drag to look round, scroll or pinch to go in and out. Press a thing for its card, twice to go there."),
      h("p", null, h("b", null, "On foot: "), "a hover bike, creatures that come for you, and a game of potions: packs of options for pretend money" + (ui.market && ui.market.feed ? ", at every company's building and at any hour, at its last price, a day late" : "; the shop is shut now, as this visit has no share prices") + ". All of it a game that means nothing."), tnOn() ? h("p", null, h("b", null, "Enter tournament: "), "the same game, ranked against everybody, on a server that fills every pack at the next close of the market. Pretend money, no prize.") : null, po.gone ? h("p", null, poGone()) : null,
      h("div", { class: "chips" }, button("Walk around", function () { show("", null); ui.world.mode(false); ui.stage.focus({ preventScroll: true }); }, "first"), button("How to read it", function () { show("key", key()); })),
      acOn() ? acLine() : null,
      h("p", { class: "small muted spots" }, "Or go straight to:"), h("div", { class: "chips spots" }, spots.map(function (s) { return button(s[0], function () { visit(s[1], s[2]); }); })),
      h("p", { class: "small" }, "Made by ehwazwaves. ", out(SUBSTACK, "Follow on Substack \u2197")),
      h("p", { class: "small muted" }, NOTICE + " Figures taken " + day(D.taken, true) + ", each with its source." + (ui.market && ui.market.feed ? " Share prices a day late: " + CREDIT + "." : "")));
  }
  function most() { var best = null, top = -1; Object.keys(D.companies).forEach(function (t) { if (height(t) > top) { top = height(t); best = D.companies[t].name; } }); return best; }
  function key() {
    return h("div", null, h("h2", null, "How to read it"), h("dl", { class: "vz-key" }, D.key.map(function (k) { return [h("dt", null, h("span", { class: "vz-k vz-k-" + k.mark, "aria-hidden": "true" }), k.name), h("dd", null, k.here, k.full ? h("i", null, "In the full version: " + k.full + ".") : null)]; })),
      h("h3", null, "Getting about"), h("p", { class: "small" }, "W A S D or the arrows move you, R and F go up and down, Shift hurries in Fly or on the bike, and sprints on foot and Space jumps. In Fly you ride a glider, seen from behind, and Walk sets you down under it, or at the nearest shore. On foot, Q unfolds the hover bike and folds it up again, V looks through your own eyes, and beside the paper trader E shows where what he says is from. On a phone, the ring in the corner walks and the round button jumps. Labels off: walk up to a thing to see what it is. The speaker opens the volume, with Music, a tune of our own once you press it, and Sounds: the steps, the bike, the glider, the splashes, the creatures, a chime for each pack and a crunch for each bite. On a phone More, in the bar, holds the rest of the buttons over the world. With Survival on, E eats the plant or the ripe corn you stand at, and P pauses the game."),
      ui.d ? ui.world.controller(function (on) { ui.upside = on; keepEars(); }) : null,
      h("p", { class: "small muted" }, "The full version is private and lives on prices that may not be passed on. This one is made of free public figures, and of share prices a day late that Databento lets be shown."));
  }
  function sources() {
    var f = ui.market && ui.market.feed;
    return h("div", null, h("h2", null, "Sources"), h("p", { class: "small" }, "Figures taken " + day(D.taken, true) + ". The ships' and the dam's lists were last searched on " + day(D.searched, true) + ". " + (f ? "Share prices of " + f.days + " sessions to " + day(f.newest, true) + ". " : "No share prices on this visit. ") + NOTICE),
      h("ul", { class: "list" }, D.sources.map(function (s) { return h("li", null, h("b", null, s.url ? out(s.url, s.name + " \u2197") : s.name), h("div", null, s.what + "."), h("div", { class: "muted" }, s.terms)); })),
      h("p", { class: "small muted" }, "CC BY 4.0 asks for a credit and lets the work be shown and changed: the figures here are rounded, and turned into heights, a sky and a wave. No company named here has anything to do with this page. " + (tnOn() ? "No cookie and no counter: it asks nobody but its own folder for anything, and the tournament's own server once you're in the tournament's panel, past its first question." + (lvOn() ? " While the tournament is open, its live channel too, from the start, so that everybody in the world sees each other: whoever is near sees where you walk, as \"Visitor\" and a number unless you've entered, and what a player says goes to the players near and isn't kept." : "") : acOn() ? "No cookie and no counter: it asks nobody but its own folder for anything." : "No cookie, no counter, no account: it asks nobody but its own folder for anything.") + (acOn() ? " The accounts' own server and sign-in are asked once you press Save progress or Log in, and not before." : ""), " ", out(PRIVACY, "Privacy \u2197")));
  }
  var talk = { at: null, heard: -1e9, until: 0, text: "", find: null, said: {}, foot: null, touch: false };
  function speak() {
    var him = ui.world.state.him, t = BY[him.at || him.by] || null, now = performance.now(), walk = D.walk.filter(function (s) { return s.at === t; })[0], met = talk.at !== t || (now - talk.heard > 4000 && now > talk.until);
    talk.heard = now; lift();
    if (ui.open && talk.text && talk.at === t) { talk.until = Math.max(talk.until, now + 4000); return talk.text; }
    if (!met && now < talk.until) return talk.text;
    talk.at = t;
    if (met && walk && !talk.said[t]) { talk.said[t] = true; talk.find = null; tell(walk.says); }
    else further();
    return talk.text;
  }
  function lift() {
    var b = talk.foot.parentNode, at = ui.world.state.phone && /translate\([-\d.]+px, ?([-\d.]+)px\)/.exec(b.style.transform), up = !!at && at[1] - b.offsetHeight - 34 > 166;
    if (b.classList.contains("vz-up") !== up) b.classList.toggle("vz-up", up);
  }
  function tell(text) {
    var f = talk.find;
    talk.text = text; talk.until = performance.now() + 5000 + 75 * text.length;
    talk.foot.replaceChildren(); add(talk.foot, [f ? month(f.day) + (aged(f) ? ", " + aged(f) : "") + ". " : "Written for this demo. ", h("span", { class: "vz-bykey" }, talk.touch ? "Tap" : "E"), h("span", { class: "vz-bypad" }, "X"), f ? ": the source" : ": more"]);
  }
  function further() {
    var c = D.companies[talk.at], here = [talk.at, c && c.island, "anywhere"], fit = D.finds.filter(function (f) { return here.indexOf(f.at) >= 0; }), left = fit.filter(function (f) { return !talk.said[f.says]; });
    if (!left.length) { fit.forEach(function (f) { delete talk.said[f.says]; }); left = fit.filter(function (f) { return f !== talk.find; }); }
    if (!left.length) return;
    var near = here.map(function (k) { return left.filter(function (f) { return f.at === k; }); }).filter(function (q) { return q.length; })[0];
    talk.find = near[Math.floor(Math.random() * near.length)];
    talk.said[talk.find.says] = true;
    tell(talk.find.says);
  }
  function aged(f) {
    var d = Math.floor((Date.now() - Date.parse(f.day + "T12:00:00Z")) / 864e5), m = Math.round(d / 30.44);
    return d <= 120 ? "" : m < 24 ? m + " months old" : Math.floor(m / 12) + " years old";
  }
  function reading() { return ui.open === "card" && !!ui.panel.querySelector(".vz-find"); }
  function source() {
    var f = talk.find;
    if (!f) { further(); ui.world.wake(); return; }
    show("card", h("div", { class: "vz-find" }, h("h2", null, "Where he read it"), h("p", { class: "lead" }, f.says), rowsOf([{ k: "Source", v: f.source }, { k: "The figure's day", v: day(f.day, true) + (aged(f) ? ": " + aged(f) : "") }]),
      h("div", { class: "vz-links" }, out(f.url, "Open the source \u2197"), button("Something else", function () { show("", null); further(); ui.world.wake(); ui.stage.focus({ preventScroll: true }); }))));
    var a = ui.panel.querySelector(".vz-find a");
    if (a) a.focus({ preventScroll: true });
  }
  function table(cols, rows) { return h("div", { class: "tbl" }, h("table", null, h("thead", null, h("tr", null, cols.map(function (c) { return h("th", { class: c[2] ? "num" : null, scope: "col" }, c[0]); }))), h("tbody", null, rows.map(function (r) { return h("tr", null, cols.map(function (c) { return h("td", { class: c[2] ? "num" : null }, c[1](r)); })); })))); }
  function words() {
    var names = Object.keys(D.companies).sort(function (a, b) { return height(b) - height(a) || (D.companies[b].growth === null ? -9 : D.companies[b].growth) - (D.companies[a].growth === null ? -9 : D.companies[a].growth); }), got = ui.market && ui.market.feed, sc = function (t) { return scored(t); };
    return h("div", null, h("h2", null, "Everything in it"), h("p", { class: "small" }, NOTICE + " Figures taken " + day(D.taken, true) + "."),
      h("section", null, h("h2", null, "The companies"), h("p", { class: "small" }, got ? "Tall and red are rough scores, 0 to 100, for owning a company and for betting on its fall: the full version's rules for share prices alone, a far cruder model than its whole score, which reads much more. Ungraded here, and no advice." : "Tall and red are rough scores from share prices, and this visit has none."),
        table([["Company", function (t) { return D.companies[t].name; }]].concat(got ? [["Tall", function (t) { return sc(t) ? String(Math.round(sc(t).long)) : "\u2013"; }, true], ["Red", function (t) { return sc(t) ? String(Math.round(sc(t).short)) : "\u2013"; }, true],
          ["Rally", function (t) { var g = gilt(t); return g && g.shine ? h("span", { class: "nowrap" }, cap(g.says.split(/[:,]/)[0])) : "\u2013"; }], ["Under its high", function (t) { return sc(t) ? part(sc(t).under) : "\u2013"; }, true]] : [], [["Growth", function (t) { var c = D.companies[t]; return isNum(c.growth) ? pct(c.growth) : "\u2013"; }, true],
        ["Owes", function (t) { var c = D.companies[t]; return isNum(c.owes) ? part(c.owes) : "\u2013"; }, true], ["Sales, a year", function (t) { var c = D.companies[t]; return isNum(c.sales) ? cash(c.sales) : "\u2013"; }, true], ["Built as", function (t) { return D.kinds[D.companies[t].kind].name; }],
        ["Island", function (t) { return ISLE[D.companies[t].island].name; }], ["To", function (t) { var c = D.companies[t]; return c.to ? h("span", { class: "nowrap" }, day(c.to, true)) : "\u2013"; }], ["Source", function (t) { return out(D.companies[t].url, "SEC"); }]]).concat(got ? [
          ["Price", function (t) { var q = priced(t); return q ? price(q.price) : "\u2013"; }, true], ["Against its average", function (t) { var g = priced(t) && ui.market.ground(t, Date.now()); return isNum(g) ? pct(g, 0) : "\u2013"; }, true]] : []), names),
        ui.market && ui.market.feed && priced(names[0]) ? h("p", { class: "small muted" }, "Prices: " + when(priced(names[0])) + ". " + replayed(priced(names[0]))) : null),
      h("section", null, h("h2", null, "The islands"), h("ul", { class: "list" }, D.islands.map(function (x) { return h("li", null, h("b", null, x.name + ". "), x.story + " ", x.reads.map(function (r, i) { return [i ? "; " : "", out(r.url, r.name)]; })); }))),
      h("section", { class: "vz-bags" }, h("h2", null, "The bagholders (NPCs)"), h("p", { class: "small" }, D.bags.note + " What they carry: a company " + lower(D.bags.says) + "."),
        table([["Who", function (p) { return [h("b", null, p.name), h("div", { class: "small muted" }, p.look)]; }], ["Carries", function (p) { return p.t || "Nothing"; }], ["The figures", function (p) { return (p.truth || []).map(function (x) { return x[0] + ": " + x[1]; }).join(". ") || "\u2013"; }], ["What they say", function (p) { return "\u201c" + p.line + "\u201d"; }], ["The trick", function (p) { return p.trick ? [h("b", null, p.trick + ". "), p.why] : "\u2013"; }]], hawkers().people),
        ui.market && ui.market.feed ? h("p", { class: "small muted" }, CREDIT + ": US Equities Mini, a day late or more.") : null),
      h("section", null, h("h2", null, "The road"), table([["Model", function (s) { return out(s.url, s.model); }], ["Released", function (s) { return day(s.day, true); }], ["Work it can do", function (s) { return hours(s.hours); }, true]], D.road.steps.slice().reverse())),
      D.ships.map(function (s) { var c = say({ kind: "ship", s: { key: s.key } }); return h("section", null, h("h2", null, c.title), rowsOf(c.rows), c.texts.map(function (x) { return h("p", { class: "small" }, x); }), h("details", null, h("summary", null, c.more[0]), h("ul", { class: "list" }, c.more[1]))); }),
      wards().map(function (g) { var c = say({ kind: "shield", d: g }); return h("section", { class: "vz-ward" }, h("h2", null, c.title), rowsOf(c.rows), c.texts.map(function (x) { return h("p", { class: "small" }, x); })); }),
      (function () { var c = say({ kind: "dam" }); return h("section", null, h("h2", null, c.title), rowsOf(c.rows), c.texts.slice(0, 1).map(function (x) { return h("p", { class: "small" }, x); }), h("p", { class: "small muted" }, "Weights: " + D.dam.scale.map(function (q) { return q.weight + ", " + q.means; }).join(". ") + ". " + D.dam.times + " times as much on one side makes it cracking or healing."), table([["Part, last " + D.dam.days + " days", function (q) { return q.name; }], ["Cracks", function (q) { return q.cracks; }, true], ["Repairs", function (q) { return q.repairs; }, true]], D.dam.parts), h("details", null, h("summary", null, c.more[0]), h("ul", { class: "list" }, c.more[1]))); })(),
      h("section", { class: "vz-finds" }, h("h2", null, "What the paper trader has read"), h("p", { class: "small" }, "Each was opened at its source before it went in. The day is the figure's own."),
        h("ul", { class: "list" }, D.finds.map(function (f) { return h("li", null, h("span", { class: "muted" }, day(f.day, true) + (aged(f) ? " (" + aged(f) + ")" : "") + ": "), f.says + " ", out(f.url, f.source)); }))),
      ["sun", "wave", "balloon"].concat(D.lamp ? ["lamp"] : []).map(function (k) { var c = say({ kind: k }); return h("section", null, h("h2", null, c.title), rowsOf(c.rows), c.texts.map(function (x) { return h("p", { class: "small" }, x); })); }));
  }

  function board(ctx, w, hh) {
    var fast = Object.keys(D.companies).map(function (t) { return D.companies[t]; }).filter(function (c) { return isNum(c.growth) && c.sales > 1000; }).sort(function (a, b) { return b.growth - a.growth; }).slice(0, 4), s = D.weather;
    var pages = [
      ["A paper world", "of public figures", ["Every building is a company,", "every island a story about AI and money.", NOTICE]],
      ["The road", hours(D.road.steps[D.road.steps.length - 1].hours) + " of work", ["That's how long a task " + D.road.steps[D.road.steps.length - 1].model + " can do.", "Twice as long every " + D.road.doubles + " months, by METR."]],
      ["Pirate ships", "how near?"].concat([D.ships.map(function (q) { return q.name + "   " + q.tell; })]),
      ["The dam", D.dam.word.toLowerCase(), [D.dam.says + ".", many(D.dam.cracks, "crack") + " and " + many(D.dam.repairs, "repair") + " in " + D.dam.days + " days."]],
      ["Sales grew most", "over $1 billion a year"].concat([fast.map(function (c) { return c.name + "   " + pct(c.growth); })]),
      ["Job openings", "in the US, on Indeed", ["All of them   " + pct(s.sun.change) + " on the year", "Software developers   " + pct(s.coders.under) + " since 2020", "Ask for AI skills   " + s.skills.share.toFixed(1) + "%"]]].concat(ui.market && ui.market.feed ? [
      ["Share prices", "a day late, by Databento", ["Each day replays the session before.", "Tall and red: rough scores. Gold: in a rally.", "The ground: the price against its average.", "The sea: how much SPY swings."]]] : []).concat([
      ["Sources", "taken " + day(D.taken, true), ["SEC EDGAR. METR, CC BY 4.0.", "Indeed Hiring Lab, CC BY 4.0." + (D.lamp ? " Wikimedia, CC0." : ""), "News reports, each with its link."]]]);
    var p = pages[moves() ? Math.floor(Date.now() / 9000) % pages.length : 0], i;
    ctx.fillStyle = "#12282b"; ctx.fillRect(0, 0, w, hh);
    ctx.fillStyle = "#efe7d6"; ctx.fillRect(34, 34, w - 68, hh - 68);
    ctx.fillStyle = "#2c5f60"; ctx.fillRect(34, 34, 16, hh - 68);
    ctx.fillStyle = "#171314"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.font = "600 82px Spectral, Georgia, serif"; ctx.fillText(p[0], 88, 140);
    ctx.font = "italic 400 46px Spectral, Georgia, serif"; ctx.fillStyle = "#2c5f60"; ctx.fillText(p[1], 88, 206);
    ctx.font = "400 41px Spectral, Georgia, serif"; ctx.fillStyle = "#2b2526";
    for (i = 0; i < p[2].length; i++) ctx.fillText(p[2][i], 88, 296 + i * 60, w - 160);
    return true;
  }

  var KNOWN = ["Apple", "Nvidia", "Microsoft", "Amazon", "Tesla", "JPMorgan", "Walmart", "Alphabet", "Coca-Cola", "Micron", "Salesforce", "Ford", "CrowdStrike", "Lululemon", "Blackstone", "CoreWeave"];
  function signs(put) {
    var c = ui.world.state.cam;
    if (c.y > 22) KNOWN.forEach(function (n, i) { var t = ui.world.find("name", n); if (t && Math.hypot(t.x - c.x, t.z - c.z) >= 95) put(4.5 + i / 100, t.x, t.y1 + 1.4, t.z, n, "vz-l-name", t); });
  }

  function nameOf(key) { return D.companies[key] ? D.companies[key].name : /^[a-z]+$/.test(key) ? "An invented company\u2019s" : key; }
  function shopAt(name) { var k = BY[name]; return !!k && !!po.g && po.g.sells(k); }
  var po = { g: null, gone: null, tower: null, last: null, riding: false, timer: 0, fresh: 0, first: "", step: "", err: "", said: "", quick: false, health: "", pick: null, plot: 0, pit: false, corn: "" };
  function poAt() {
    var w = ui.world && ui.world.state, L = window.SystemViz && window.SystemViz.labels, t;
    if (!w || w.fly || po.riding || !L) return po.last = null;
    t = po.last = L.stoodBefore(w.things.filter(function (q) { return q.kind === "name"; }), w.cam.x, w.cam.z, w.cam.yaw, po.last);
    return t && shopAt(t.t) ? t.t : null;
  }
  function poGone() { var g = po.gone; return "The invented companies have left the game. " + (g.n === 1 ? "Your potion on one was bought back at what it cost: " : "Your " + g.n + " potions on them were bought back at what they cost: ") + usd(g.back) + ", in your bank."; }
  function poNear() {
    var w = ui.world && ui.world.state, best = null, far = 1e9;
    if (w && !w.fly) w.things.forEach(function (q) { var d = q.kind === "name" && shopAt(q.t) ? Math.hypot(q.x - w.cam.x, q.z - w.cam.z) : 1e9; if (d < far) { far = d; best = q.t; } });
    return best;
  }
  function poStart() {
    if (!po.g) return;
    ui.world.state.oneat = coEat;
    var s = ui.market.last(Date.now());
    po.step = s ? s.day + ":" + s.k : "";
    po.gone = po.g.retire(Date.now());
    coTell(po.g.farm(Date.now()));
    ui.world.carry(po.g.bags().length);
    poShop(); poHealth();
    po.timer = setInterval(poTick, 500);
  }
  function poTick() {
    if (!ui.stage.isConnected) { clearInterval(po.timer); po.timer = 0; return; }
    var now = Date.now(), name = poAt(), s = ui.market.last(now), step = s ? s.day + ":" + s.k : "", done = po.g.tick(now), moved = false;
    done.forEach(function (e) { if (e[0] === "gain" || e[0] === "loss") ui.world.mended(e[0]); if (e[0] === "broke") po.err = "Broke with an empty belt: a fresh start, counted."; });
    if (done.some(function (e) { return e[0] === "elsewhere"; })) {
      ui.world.carry(po.g.bags().length); foot(ui.footed || {});
      if (ui.open === "bag") { show("", null); if (po.g.bags().length) show("bag", bagEl()); }
    }
    if (step !== po.step) { po.step = step; poStep(now); moved = true; }
    if (name !== po.tower) { po.tower = name; moved = true; if (ui.open === "tour") tnDraw(); }
    var plot = ui.world.plot(), pit = ui.world.inPit();
    if (plot !== po.plot || pit !== po.pit) { po.plot = plot; po.pit = pit; moved = true; }
    if (coTell(po.g.farm(now))) moved = true;
    if (moved || done.length) poAgain(); else poShop();
    poHealth(); acAsk();
  }
  function antReads() { var q = afloat(); return q ? price(q.price) : "no price"; }
  function poStep(now) {
    if (!ui.d) return;
    Object.keys(D.companies).forEach(function (t) { var n = ui.d.names[D.companies[t].name], s = scored(t, now); n.d50 = groundOf(t, now); n.long = s ? s.long : null; n.short = s ? s.short : null; n.rally = gilt(t, now); });
    ui.d.shields = wards(now);
    ui.d.market.sea = ui.market.sea(now);
    ui.d.balloon = aloft(now);
    if (ui.ant) ui.ant.textContent = antReads();
    ui.d.bags = hawkers();
    ui.world.update(ui.d);
  }
  function poHealth() {
    var v = po.g.view(Date.now()), s = JSON.stringify([v.kept, v.bank, v.farm.counts, v.good, v.belt.map(function (b) { return [b.paid, b.worth]; })]);
    if (s === po.health) return;
    po.health = s;
    ui.world.purse(v.kept ? { start: v.start, bank: v.bank + v.farm.counts, belt: v.belt.map(function (b) { return { paid: b.paid, worth: b.worth }; }), good: v.good } : null);
  }
  function bagTake(b) { po.g.bag(b.ticker, b.day, b.key); ui.world.carry(po.g.bags().length); foot(ui.footed || {}); show("", null); show("bag", bagEl()); }
  function bagDrop(t) { po.g.drop(t); ui.world.carry(po.g.bags().length); foot(ui.footed || {}); show("", null); if (po.g.bags().length) show("bag", bagEl()); else ui.stage.focus({ preventScroll: true }); }
  function bagSays(b, r) {
    var says = D.bags.after[b.who], gap = r.ret - r.spy;
    return !says || Math.min(Math.abs(r.ret), Math.abs(gap)) < 0.0005 || r.ret < 0 !== gap < 0 ? null : says[gap < 0 ? 0 : 1];
  }
  function bagList() {
    return h("ul", { class: "vz-mybags" }, po.g.bags().map(function (b) {
      var c = D.companies[b.t], r = ui.market.since(b.t, b.day), who = D.bags.people.filter(function (p) { return p.key === b.who; })[0], gap = r ? r.ret - r.spy : null, name = c ? c.name : b.t;
      return h("li", null, h("b", null, name), h("div", { class: "small muted" }, "Taken off " + (who ? who.name : "a bagholder") + ", at the close of " + day(b.day, true) + (r ? ", " + price(r.then) : "")),
        r ? rowsOf([{ k: name + " since", v: pct(r.ret, 1) + ", now " + price(r.now) }, { k: "SPY since", v: pct(r.spy, 1) }, { k: "The bag", v: r.last === r.from ? "no close since you took it" : Math.abs(gap) < 0.0005 ? "level with SPY" : (Math.abs(gap) * 100).toFixed(1) + " points " + (gap < 0 ? "behind" : "ahead of") + " SPY, to " + day(r.last) }]) : h("p", { class: "small" }, ui.market.feed ? "The file of prices no longer goes back to the day you took it." : "This visit has no share prices, so it can't be told."),
        r && who && bagSays(b, r) ? h("p", { class: "small" }, who.name + ": \u201c" + bagSays(b, r) + "\u201d") : null, button("Put it down", function () { bagDrop(b.t); }));
    }));
  }
  function bagEl() {
    return h("div", null, h("h2", null, po.g.bags().length > 1 ? "Your bags " : "Your bag ", h("span", { class: "po-pretend" }, "Pretend")), bagList(), h("p", { class: "small muted" }, "No money and no order: a company and the day you took it, kept " + acWhere() + ", with the game. Close to close, and SPY, the fund of the S&P 500, over the same days. One company over a few days says nothing about what comes next. A creature that catches you leaves you your bags: nobody wants them. " + NOTICE),
      ui.market.feed ? h("p", { class: "small muted" }, CREDIT + ": US Equities Mini, a day late or more.") : null);
  }
  function coLeft(hours) { var m = Math.max(1, Math.ceil(hours * 60)); return m < 60 ? m + " min" : m < 600 && m % 60 ? Math.floor(m / 60) + " h " + m % 60 + " min" : Math.round(m / 60) + " h"; }
  function coSays(q) { return { empty: "An empty plot", growing: "Corn, ripe in " + coLeft(q.left), ripe: "Ripe corn, keeps " + coLeft(q.left), spoiled: "Spoiled corn" }[q.state]; }
  function coWhen(ms) { var e = ui.market.et(ms); return clockOf(ms) + " New York time on " + day(e.day); }
  function coPays(f, short) { var q = f.price, R = f.rules; return short ? price(q.pays) + " a crop" : isNum(q.move) ? price(q.pays) + " a crop: " + usd(R.pays) + ", moved by " + R.fund_name + " (" + R.fund + "), " + pct(q.move, 1) + " on " + day(q.day) + ". " + CREDIT : price(q.pays) + " a crop. The corn fund has no fresh price, so it's the plain sum"; }
  function coTell(f) {
    var c = f.plots.map(function (q) { return { state: q.state, share: q.share, say: coSays(q) }; }), s = JSON.stringify([c.map(function (q) { return [q.state, Math.ceil(q.share * 20), q.say]; }), f.price.pays]);
    if (s === po.corn) return false;
    po.corn = s; ui.world.crops(c, coPays(f, true));
    return true;
  }
  function coPlant(n) { var r = po.g.plant(Date.now(), n); po.err = r.why || ""; if (r.why) poOpen("farm", true); else { coTell(po.g.farm(Date.now())); poHealth(); poAgain(); } }
  function coSell() { var r = po.g.harvest(Date.now()); po.err = r.why || ""; coTell(po.g.farm(Date.now())); poHealth(); poAgain(); }
  function coEat(n) { var r = po.g.eat(Date.now(), n); po.err = r.why || ""; if (!r.why) ui.world.bite(); coTell(po.g.farm(Date.now())); poHealth(); poAgain(); }
  function coEats(f) { var q = po.plot && ui.fed && ui.fed.on ? f.plots[po.plot - 1] : null; return !!q && q.state === "ripe"; }
  function coAct(f) {
    var q = po.plot ? f.plots[po.plot - 1] : null, n = f.ripe;
    if (q && (q.state === "empty" || q.state === "spoiled")) return { text: "Plant corn for " + usd(f.rules.seed), title: q.noSeed || "Pretend money. Ripe at the same time tomorrow", no: !!q.noSeed, go: function () { coPlant(q.plot); } };
    if (q) return { text: coSays(q), title: "What stands in this plot", no: true, go: function () { poOpen("farm"); } };
    return po.pit ? { text: n ? "Sell " + (n === 1 ? "your corn" : n + " crops of corn") + " for " + usd(n * f.price.pays) : "Nothing ripe to sell", title: coPays(f), no: !n, go: function () { if (n) coSell(); else poOpen("farm"); } } : null;
  }
  function coPic(q) {
    var k = q.state === "empty" ? 0 : q.state === "growing" ? Math.max(0.12, q.share) : 1, y = 27 - 21 * k, p = [sv("path", { class: "co-soil", d: "M1 27 H27 V31 H1 Z" })];
    if (k) [7, 14, 21].forEach(function (x) { p.push(sv("path", { class: "co-stalk", d: "M" + x + " 27 V" + Math.round(y) + " M" + x + " " + Math.round(27 - 14 * k) + " l4 -4 M" + x + " " + Math.round(27 - 9 * k) + " l-4 -4" })); if (q.state === "ripe") p.push(sv("ellipse", { class: "co-cob", cx: x + 1.6, cy: 16, rx: 1.7, ry: 3.6 })); });
    return sv("svg", { class: "co-pic", viewBox: "0 0 28 32", "aria-hidden": "true" }, p);
  }
  function coPanel(f) {
    var n = f.ripe;
    return h("section", { class: "co" }, h("h3", null, "Your corn"), h("p", { class: "small muted" }, "The slow, safe side: five plots before the farm's gate, sold at the Futures Market."),
      h("ol", { class: "co-plots" }, f.plots.map(function (q) {
        var free = q.state === "empty" || q.state === "spoiled";
        return h("li", { class: "co-" + q.state }, coPic(q), h("div", null, h("b", null, { empty: "Empty", growing: "Growing", ripe: "Ripe", spoiled: "Spoiled" }[q.state]), h("div", { class: "small muted" }, q.state === "growing" ? "ripe at " + coWhen(q.ripe_at) : q.state === "ripe" ? "keeps until " + coWhen(q.spoils_at) : q.state === "spoiled" ? "it brings nothing" : "plot " + q.plot)),
          free && po.plot === q.plot ? h("button", { type: "button", "data-po": "seed" + q.plot, disabled: q.noSeed ? "" : null, title: q.noSeed || null, on: { click: function () { coPlant(q.plot); } } }, "Plant for " + usd(f.rules.seed)) : null);
      })), h("p", { class: "small" }, "The Futures Market pays " + coPays(f) + "."),
      po.pit ? h("button", { type: "button", class: n ? "first" : null, "data-po": "harvest", disabled: n ? null : "", on: { click: coSell } }, n ? "Sell " + n + " for " + usd(n * f.price.pays) : "Nothing ripe to sell") : h("p", { class: "small muted" }, (n ? many(n, "crop") + (n === 1 ? " is" : " are") + " ripe: walk to the Futures Market, west of the farm. " : "") + (po.plot ? "" : "Planting is done on foot, at a plot.")),
      f.sold || f.spoiled || f.eaten ? h("p", { class: "small muted" }, "Sold so far: " + f.sold + ", " + (f.made < 0 ? "" : "+") + usd(f.made) + " after seeds." + (f.eaten ? " Eaten: " + f.eaten + "." : "") + (f.spoiled ? " Spoiled: " + f.spoiled + "." : "")) : null);
  }
  function coRule(R) { return "Corn: a seed costs " + usd(R.seed) + ", is ripe at the same time the next day, keeps a day after that, and then spoils. A ripe crop brings " + usd(R.pays) + " at the Futures Market, moved by how much " + R.fund_name + " (" + R.fund + ") rose or fell on its last day; without that price it's " + usd(R.pays) + ". " + R.plots + " plots. A seed that would leave less than a pack costs isn't sold. In the score, and when you're broke, a crop counts at what its seed cost until it's sold. With Survival on, a ripe crop can be eaten in its plot instead, for a bite: then it brings nothing."; }
  function poShop() {
    var now = Date.now(), v = po.g.view(now), t = po.tower, may = poMay(), o = t ? po.g.offer(BY[t], now) : null, can = !!o && (o.can || o.ask), corn = t ? null : coAct(v.farm), eat = !t && coEats(v.farm), tour = tnOn() && !!window.Tournament.who(), say = [v.belt.length, t, can, ui.open === "potions", corn && corn.text, corn && corn.no, eat, tour, ui.open === "tour", may].join();
    if (ui.shop.getAttribute("data-say") === say) return;
    var had = ui.shop.contains(document.activeElement) ? document.activeElement.getAttribute("data-panel") || "pack" : null;
    ui.shop.setAttribute("data-say", say);
    ui.shop.replaceChildren(h("button", { type: "button", "data-panel": "potions", "aria-expanded": ui.open === "potions" ? "true" : "false", title: "Your belt of potions, played for pretend money (B)", "data-pad": "Menu", on: { click: function () { if (ui.open === "potions") shut(); else poOpen(""); } } }, "Potions" + (v.belt.length ? " \u00b7 " + v.belt.length + " of " + v.size : "")));
    if (t && may !== false) ui.shop.appendChild(h("button", { type: "button", class: can ? "po-buy po-can" : "po-buy", title: "A random option on " + t + ", at its last share price, a day late, for pretend money", on: { click: function () { poOpen("pack"); } } }, "Buy a pack at " + t));
    if (corn) ui.shop.appendChild(h("button", { type: "button", class: corn.no ? "po-buy" : "po-buy po-can", title: corn.title, on: { click: function () { var q = coAct(po.g.farm(Date.now())); if (q) q.go(); } } }, corn.text));
    if (eat) ui.shop.appendChild(h("button", { type: "button", class: "po-buy", "data-po": "eat", title: "Survival: a bite, and this crop isn't sold (E)", on: { click: function () { coEat(po.plot); } } }, "Eat it, for a bite"));
    if (t && tour) ui.shop.appendChild(h("button", { type: "button", "data-panel": "tour", "aria-expanded": ui.open === "tour" ? "true" : "false", title: "A pack for the tournament, drawn and filled by its server at the next close", on: { click: function () { if (ui.open === "tour") shut(); else show("tour", tnPanel()); } } }, "Tournament pack at " + t));
    if (had) (ui.shop.querySelector(had === "pack" ? ".po-buy" : '[data-panel="potions"]') || ui.shop.firstChild).focus({ preventScroll: true });
  }
  function poOpen(first, keep) { if (!po.g) return; if (!keep) po.err = po.said = ""; po.first = first; if (ui.open === "potions") ui.open = ""; show("potions", poPanel()); poShop(); }
  function poAgain() {
    poShop();
    if (ui.open !== "potions") return;
    var made = poPanel(), y = ui.panel.scrollTop, a = document.activeElement, on = a && ui.panel.contains(a) ? a.getAttribute("data-po") ? "data-po" : a.getAttribute("data-tn") ? "data-tn" : null : null, key = on && a.getAttribute(on), b;
    if (made.textContent === ui.panel.lastChild.textContent && made.getAttribute("data-side") === ui.panel.lastChild.getAttribute("data-side")) return;
    ui.panel.lastChild.replaceWith(made);
    ui.panel.scrollTop = y;
    b = key && ui.panel.querySelector("[" + on + '="' + key + '"]:not([disabled])');
    if (b) b.focus({ preventScroll: true }); else if (key) ui.panel.querySelector(".vz-x").focus({ preventScroll: true });
  }
  function poSeed() { var a = new Uint8Array(12); if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(a); else for (var i = 0; i < 12; i++) a[i] = Math.floor(Math.random() * 256); return [].map.call(a, function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
  function poBuy(key) {
    var now = Date.now(), r = po.g.buy(now, key, poSeed(), poSide(key));
    if (r.why) { po.err = r.why; poAgain(); return; }
    po.err = ""; po.said = ""; po.fresh = r.pack.id; po.first = "";
    poHealth(); ui.world.mended("pack");
    poScene(po.g.bottle(r.pack, now));
  }
  function poSell(id) {
    var now = Date.now(), r = po.g.sell(now, id);
    po.err = r.why || ""; po.said = r.why ? "" : "Sold " + po.g.fills(now).says + " for " + usd(r.pack.got) + ".";
    if (!r.why) { ui.world.mended(r.how); poHealth(); }
    poAgain();
  }
  function poFell(why) {
    if (typeof trLive === "function" && trLive()) trCancel(why === "hunger" ? "off" : "creature");
    var lost = !!po.g && po.g.fell(Date.now());
    ui.wakes = (why === "hunger" ? "You starved: " : "Caught: ") + (lost ? "your belt is gone, the bank is back to " + usd(po.g.rules.start) : "you wake somewhere else");
    if (lost) { po.fresh = 0; po.err = po.said = ""; coTell(po.g.farm(Date.now())); poHealth(); poAgain(); }
  }
  function poForget() { po.g.forget(); keepEars(); po.fresh = 0; po.err = po.said = ""; ui.world.carry(0); foot(ui.footed || {}); coTell(po.g.farm(Date.now())); poHealth(); poAgain(); }
  document.addEventListener("keydown", function (e) {
    if (!po.g || !ui.stage || poS || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.code === "KeyB") { e.preventDefault(); if (ui.open === "potions") shut(); else { poOpen(""); (ui.panel.querySelector("[data-po]:not([disabled])") || ui.panel.querySelector(".vz-x")).focus({ preventScroll: true }); } return; }
    var b = ui.open === "potions" && /^Digit[1-9]$/.test(e.code) && ui.panel.querySelector('[data-n="' + e.code.slice(5) + '"] button');
    if (b) { e.preventDefault(); b.focus(); }
  });
  function poByPad() {
    if (!po.g) return;
    if (ui.open === "potions") { shut(); return; }
    var first = po.tower ? "pack" : po.plot || po.pit ? "farm" : "";
    poOpen(first);
    ((first && ui.panel.querySelector(first === "pack" ? '.po-side [aria-pressed="true"]:not([disabled]), [data-tn="month"]' : '[data-po^="seed"]:not([disabled]), [data-po="harvest"]:not([disabled])')) || ui.panel.querySelector(".vz-x")).focus({ preventScroll: true });
  }
  var poS = null, PO_TIMES = { up: 0.7, tear: 0.55, out: 0.9, turn: 0.55 };
  function poScene(b) {
    if (poS || !ui.stage.isConnected) return;
    var still = po.quick || !moves(), name = nameOf(b.name), el = h("div", { class: "po-scene", role: "dialog", "aria-modal": "true", "aria-label": "A pack from " + name, tabindex: -1 }), hint = h("p", { class: "po-hint" }, h("span", { class: "vz-bykey" }, "Pull along the top to tear it, or press a key. A tap goes straight to the card."), h("span", { class: "vz-bypad" }, "A tears it. B goes straight to the card."));
    show("", null);
    ui.world.calm(true);
    poS = { el: el, b: b, name: name, hint: hint, face: null, up: 0, tear: 0, out: 0, turn: 0, dir: 0, at: [], auto: false, drag: null, t: 0, t0: performance.now(), raf: 0, done: false, k: 1, y: 0, shown: 0, cv: h("canvas", { "aria-hidden": "true" }) };
    el.appendChild(poS.cv);
    if (!still) el.appendChild(hint);
    ui.stage.appendChild(el);
    el.byPad = function (skip) {
      if (!poS || poS.el !== el) return;
      if (poS.face) { if (performance.now() - poS.shown > 400) poKeep(); } else if (skip || poS.auto) poSkip(); else { poS.dir = poS.dir || 1; poS.auto = true; }
    };
    el.addEventListener("keydown", function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || /^(Shift|Control|Alt|Meta|Tab)$/.test(e.key)) return;
      e.stopPropagation();
      if (!poS || poS.face) { if (poS && (e.key === "Escape" || (e.key === "Enter" && e.target === el))) { e.preventDefault(); poKeep(); } return; }
      e.preventDefault();
      if (e.key === "Escape" || poS.auto) poSkip(); else if (!e.repeat) { poS.dir = poS.dir || 1; poS.auto = true; }
    });
    poS.cv.addEventListener("pointerdown", function (e) { if (poS && !poS.face) { poS.cv.setPointerCapture(e.pointerId); poS.drag = { x: e.clientX, far: 0, at: performance.now() }; } });
    poS.cv.addEventListener("pointermove", function (e) {
      var s = poS, g = s && s.drag;
      if (!g || s.face) return;
      var d = e.clientX - g.x;
      g.x = e.clientX; g.far += Math.abs(d);
      if (!s.dir && g.far > 5) s.dir = d < 0 ? -1 : 1;
      if (s.dir && s.up >= 1) s.tear = Math.min(1, s.tear + Math.max(0, d * s.dir) / (196 * s.k));
    });
    ["pointerup", "pointercancel"].forEach(function (k) { poS.cv.addEventListener(k, function () {
      var s = poS, g = s && s.drag;
      if (s && s.face && !g && performance.now() - s.shown > 700) poKeep();
      if (!g || s.face) return;
      s.drag = null;
      if (k === "pointerup" && g.far < 6 && performance.now() - g.at < 500) poSkip(); else if (s.tear > 0.8) s.auto = true;
    }); });
    el.focus({ preventScroll: true });
    if (still) poSkip(); else poS.raf = requestAnimationFrame(poFrame);
  }
  function poSkip() { if (!poS || poS.face) return; poS.up = poS.tear = poS.out = poS.turn = 1; poPaint(); poFace(); }
  function poFrame(now) {
    var s = poS;
    if (!s) return;
    if (!s.el.isConnected || !ui.stage.isConnected) { poS = null; ui.world.calm(false); return; }
    var t = (now - s.t0) / 1000, dt = Math.max(0, Math.min(0.05, t - s.t)), P = PO_TIMES;
    s.t = t;
    if (s.up < 1) s.up = Math.min(1, s.up + dt / P.up);
    else if (s.tear < 1) { if (s.auto) s.tear = Math.min(1, s.tear + dt / P.tear); }
    else if (s.out < 1) s.out = Math.min(1, s.out + dt / P.out);
    else if (s.turn < 1) s.turn = Math.min(1, s.turn + dt / P.turn);
    for (var i = 0; i <= 36; i++) if (s.at[i] === undefined && s.tear > 0 && i / 36 <= s.tear) s.at[i] = t;
    if (s.tear > 0) s.hint.classList.add("po-off");
    if (s.turn >= 0.5 && !s.face) poFace();
    if (s.face && !s.done) s.face.style.transform = s.turn < 1 ? "translate(-50%, -50%) scaleX(" + Math.max(0.02, -Math.cos(Math.PI * s.turn)).toFixed(3) + ")" : "";
    if (!s.done) poPaint();
    s.raf = requestAnimationFrame(poFrame);
  }
  function poPaint() {
    var s = poS, r = s.el.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(1, Math.round(r.width * dpr)), hh = Math.max(1, Math.round(r.height * dpr)), top = Math.max(r.top, 0), low = Math.min(r.bottom, window.innerHeight), c = s.cv.getContext("2d");
    s.y = (low > top + 200 ? (top + low) / 2 : r.top + r.height / 2) - r.top;
    s.k = Math.min(1.25, r.width / 330, Math.max(low - top, 300) / 480);
    s.el.style.setProperty("--po-y", Math.round(s.y) + "px");
    if (s.cv.width !== w || s.cv.height !== hh) { s.cv.width = w; s.cv.height = hh; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, hh);
    c.setTransform(s.k * dpr, 0, 0, s.k * dpr, w / 2, s.y * dpr);
    window.SystemViz.packet(c, { t: s.t, up: s.up, tear: s.tear, dir: s.dir || 1, at: s.at.map(function (x) { return x === undefined ? null : x; }), out: s.out, turn: s.turn, tier: s.b.tier, look: (D.companies[s.b.name] || {}).kind || "tents", name: s.name });
  }
  function poFace() {
    var s = poS, b = s.b, q = po.g.view(Date.now()).tally.filter(function (x) { return x.key === b.tier; })[0], tier = q.name.toLowerCase(), go_ = h("button", { type: "button", class: "first", on: { click: poKeep } }, "Onto your belt");
    s.hint.remove();
    s.face = h("div", { class: "po-face po-" + b.tier }, h("div", null, poTier(b.tier), h("span", { class: "po-pretend" }, "Pretend")), h("h3", null, poName(b)), h("p", null, b.days === 0 ? "Expires today, at the close" : (b.days === 1 ? "1 day left" : b.days + " days left") + ", to " + day(b.expiry)),
      h("dl", null, h("dt", null, "Cost"), h("dd", null, usd(b.paid)), h("dt", null, "Worth"), h("dd", null, b.state === "filling" ? "its price comes at the next step, within five minutes" : isNum(b.worth) ? usd(b.worth) : "can't tell")),
      h("p", { class: "small" }, (b.tier === "rarest" ? po.g.rules.truth + " " : "") + (q.ended ? "Of your " + q.ended + " " + tier + " that ended, " + q.nothing + " ended at nothing." : "None of your own " + tier + " ones has ended yet.")), go_);
    s.el.setAttribute("aria-label", "A pack from " + s.name + ": " + poName(b) + ", " + tier);
    s.el.appendChild(s.face);
    s.shown = performance.now(); s.drag = null;
    go_.focus({ preventScroll: true });
  }
  function poKeep() {
    var s = poS;
    if (!s || s.done) return;
    s.done = true;
    function end() { if (poS !== s) return; cancelAnimationFrame(s.raf); s.el.remove(); poS = null; ui.world.calm(false); ui.world.wake(); if (ui.stage.isConnected) { poOpen(""); var b = ui.panel.querySelector(".po-new"); if (b) b.scrollIntoView({ block: "nearest" }); } }
    if (!s.raf) { end(); return; }
    var r = s.el.getBoundingClientRect(), box = ui.shop.querySelector('[data-panel="potions"]'), a = box && box.getBoundingClientRect(), b = h("div", { class: "po-drop" }, poBottle(s.b, "x"));
    s.cv.getContext("2d").setTransform(1, 0, 0, 1, 0, 0); s.cv.getContext("2d").clearRect(0, 0, s.cv.width, s.cv.height);
    s.face.classList.add("po-folds");
    s.el.appendChild(b);
    setTimeout(function () { s.face.remove(); b.style.transform = "translate(" + Math.round((a ? a.left + a.width / 2 : r.left + 60) - r.left - r.width / 2) + "px, " + Math.round((a ? a.top : r.bottom - 60) - r.top - s.y) + "px) scale(0.4) rotate(-14deg)"; s.el.classList.add("po-over"); }, 220);
    setTimeout(end, 820);
  }
  function poBottle(b, i) {
    var known = isNum(b.worth), wait = b.state === "filling", ratio = wait ? 1 : known ? b.worth / b.paid : 0, y = 60 - 47 * Math.min(1, ratio * 0.7), id = "po-in-" + b.id + "-" + i, glass = "M17 7 V20 C17 24 5 29 5 43 A17 17 0 0 0 39 43 C39 29 27 24 27 20 V7 Z", gone = wait ? 0 : Math.round((1 - b.dry) * 5), k = [];
    for (var n = 0; n < gone; n++) k.push(sv("path", { class: "po-dry", d: "M" + (6 + n % 2 * 3) + " " + (57 - n * 7) + " l7 -2 l5 3 l8 -3 l9 2" }));
    return sv("svg", { class: "po-bottle po-" + b.tier + (wait ? " po-wait" : ""), viewBox: "0 0 44 66", "aria-hidden": "true" }, sv("defs", null, sv("clipPath", { id: id }, sv("path", { d: glass }))), sv("path", { class: "po-glass", d: glass }),
      sv("g", { "clip-path": "url(#" + id + ")" }, known || wait ? sv("rect", { class: "po-liq", x: 0, y: Math.round(y), width: 44, height: 66 }) : null, known ? k : null), sv("path", { class: "po-paid", d: "M4 27.1 H10 M34 27.1 H40" }), sv("path", { class: "po-rim", d: glass }), sv("path", { class: "po-cork", d: "M16 1 H28 V8 H16 Z" }),
      ratio > 1.4 ? [[13, 9, 2.4], [32, 5, 3], [35, 13, 1.8]].map(function (q) { return sv("circle", { class: "po-liq", cx: q[0], cy: q[1], r: q[2] }); }) : null, known || wait ? null : sv("text", { class: "po-q", x: 22, y: 50, "text-anchor": "middle" }, "?"));
  }
  function poLeft(b) { return b.state === "settling" ? "expired" : b.days === 0 ? "expires today" : b.days === 1 ? "1 day left" : b.days + " days left"; }
  function poRet(b) { return !isNum(b.ret) ? null : h("span", { class: b.ret >= 0 ? "po-up" : "po-down" }, (b.ret >= 0 ? "\u25b2 " : "\u25bc ") + pct(b.ret, 0)); }
  function poName(b) { return nameOf(b.name) + " " + (b.cp === "C" ? "call" : "put") + " " + b.strike; }
  function poTier(k) { return h("span", { class: "po-tier po-" + k }, h("i", { "aria-hidden": "true" }), po.g.rules.chances.filter(function (q) { return q.key === k; })[0].name); }
  function poSellBtn(b) { return h("button", { type: "button", "data-po": "s" + b.id, disabled: b.noSale ? "" : null, title: b.noSale || null, "aria-label": "Sell " + poName(b), on: { click: function () { poSell(b.id); } } }, b.state === "selling" ? "Selling" : "Sell"); }
  function poRow(b, i) {
    return h("li", { class: "po-b" + (po.fresh === b.id ? " po-new" : ""), "data-n": String(i + 1) }, poBottle(b, i), h("div", null, h("b", null, poName(b)), h("div", { class: "small" }, poTier(b.tier), h("span", { class: "muted" }, " \u00b7 " + poLeft(b))),
      h("div", { class: "small" }, "Paid " + usd(b.paid) + (b.state === "filling" ? "" : isNum(b.worth) ? ", worth " + usd(b.worth) + " " : ""), poRet(b)),
      b.why ? h("div", { class: "small muted" }, b.why) : b.state === "selling" ? h("div", { class: "small muted" }, "Sold at the first price after you pressed: the next step, within five minutes.") : b.lapsed ? h("div", { class: "small muted" }, "No price came for its sale, so it was called off.") : null,
      b.trade ? h("div", { class: "small muted" }, "On a trade: it can't be sold till that's over.") : b.came ? h("div", { class: "small muted" }, "It came by a trade: paid by the one who drew it.") : null), h("div", { class: "po-act" }, h("kbd", { "aria-hidden": "true" }, i + 1), poSellBtn(b)));
  }
  function poSide(key) { return po.pick && po.pick.at === key ? po.pick.side : "surprise"; }
  function poSides(o, key, side, name) {
    return [h("div", { class: "po-side", role: "group", "aria-label": "Which way" }, o.sides.map(function (x) { return h("button", { type: "button", "data-po": "side-" + x.key, "aria-pressed": x.key === side ? "true" : "false", disabled: x.can ? null : "", on: { click: function () { po.pick = { at: key, side: x.key }; poAgain(); } } }, x.name); })),
      h("p", { class: "small muted" }, "Long: calls alone, it gains if " + name + " rises. Short: puts alone, it gains if it falls. Surprise me: a coin toss. Short here means a put you bought, so the most you can lose is the pack's price."), o.sides.map(function (x) { return x.can ? null : h("p", { class: "small" }, x.says); })];
  }
  function poChances(o) {
    return h("table", { class: "po-ch" }, h("tbody", null, o.chances.map(function (c) { return h("tr", null, h("td", null, poTier(c.key)), h("td", { class: "muted" }, c.days[1] === 0 ? "expires today" : c.days[0] + " to " + c.days[1] + " days left"), h("td", { class: "num" }, c.n ? part(c.p) : "none today")); })));
  }
  var poAge = { month: "", year: "", err: "" }, poAsked = null;
  function poMay() { return window.Login ? window.Login.may() : window.Tournament ? window.Tournament.may() : poAsked; }
  function poBorn(month, year) {
    var n = new Date();
    if (window.Login) return window.Login.born(month, year);
    if (window.Tournament) return window.Tournament.born(month, year);
    if (poAsked === null) poAsked = (n.getFullYear() - year) * 12 + (n.getMonth() + 1 - month) > 13 * 12;
    return poAsked;
  }
  function poAged(month, year) {
    var b;
    poBorn(month, year); poAgain();
    b = ui.open === "potions" && ui.panel.querySelector(poMay() === true ? '.po-side [aria-pressed="true"]:not([disabled]), [data-po="buy"]:not([disabled])' : ".vz-x");
    if (b) b.focus({ preventScroll: true });
  }
  function poPack(now) {
    var t = po.tower, k = t && BY[t], R = po.g.rules, may = poMay(), o = k && po.g.offer(k, now), side = k ? poSide(k) : "", x = o && o.sides.filter(function (s) { return s.key === side; })[0], q = k ? ui.market.quote(k, now) : null, near = k ? null : poNear();
    if (may === false) return h("section", { class: "po-pack" }, h("h3", null, "A pack"), h("p", { class: "small" }, "You can't buy packs here. Potions you already have can still be sold, or run to their end."));
    if (k && may !== true) return h("section", { class: "po-pack" }, h("h3", null, "A pack at " + t), bornAsk(poAge, poAgain, poAged));
    if (!k) return h("section", { class: "po-pack" }, h("h3", null, "A pack"), h("p", { class: "small muted" }, ui.market && ui.market.feed ? "Every company's building sells packs at any hour, at its last share price, a day late: walk up to one on foot." + (near ? " The nearest: " + near + "." : "") : "The shop is shut: this visit has no share prices. Your belt is kept, and nothing on it is settled until they're back."));
    return h("section", { class: "po-pack" }, h("h3", null, "A pack at " + t), h("p", { class: "small" }, "One option on " + t + ", drawn at random, priced by a formula from its share price" + (q && !q.old ? " of " + day(q.of) + ", replayed," : "") + " and its own swings: no market has this price. Every pack puts " + usd(R.pack) + " in."),
      o.can ? poSides(o, k, side, t) : null, x.can ? poChances(x) : null, o.can ? h("p", { class: "small muted" }, "Rarest: " + lower(R.truth)) : null, o.why ? h("p", { class: "small" }, o.why) : h("p", { class: "small po-fills" }, "It fills at once " + o.fills + "."),
      h("button", { type: "button", class: "first", "data-po": "buy", disabled: x.can ? null : "", on: { click: function () { poBuy(k); } } }, "Buy it for a pretend " + usd(R.pack)),
      h("label", { class: "small po-quick" }, h("input", { type: "checkbox", "data-po": "quick", checked: po.quick ? "" : null, on: { change: function (e) { po.quick = e.target.checked; } } }), "Straight to the card"));
  }
  function poTally(v) {
    return h("section", null, h("h3", null, "What became of them"), table([["Rarity", function (q) { return poTier(q.key); }], ["Packs", function (q) { return q.n; }, true], ["Ended", function (q) { return q.ended; }, true], ["At nothing", function (q) { return q.ended ? q.nothing + " of " + q.ended : "\u2013"; }, true],
      ["Average", function (q) { return isNum(q.avg) ? pct(q.avg, 0) : "\u2013"; }, true], ["Best", function (q) { return isNum(q.best) ? pct(q.best, 0) : "\u2013"; }, true]], v.tally), h("p", { class: "small muted" }, "Your own packs. Under " + po.g.rules.few + " ended of a kind, its average is mostly luck."),
      h("h3", { class: "po-h" }, "Your picks and the coin tosses"), table([["Picked", function (q) { return q.name; }], ["Packs", function (q) { return q.n; }, true], ["Ended", function (q) { return q.ended; }, true], ["At nothing", function (q) { return q.ended ? q.nothing + " of " + q.ended : "\u2013"; }, true], ["Average", function (q) { return q.few ? h("span", { class: "muted" }, "too early") : pct(q.avg, 0); }, true]], v.sides),
      h("p", { class: "small muted" }, "Too early to tell under " + po.g.rules.few + " ended of a kind. Past that it's still a game: a pack pays its costs whichever way you pick."));
  }
  function poSums(v) {
    return [h("dl", { class: "po-sums" }, [["Bank", v.bank], ["Belt", Math.round((v.score - v.bank - v.farm.counts) * 100) / 100], v.farm.counts ? ["Corn", v.farm.counts] : null, ["Score", v.score]].filter(Boolean).map(function (x) { return h("div", null, h("dt", null, x[0]), h("dd", null, usd(x[1]))); })),
      h("p", { class: "small" }, (v.begun ? "The score: the bank, the belt at what it would sell for now, and corn at what its seed cost. " : "You start with a pretend " + usd(v.start) + ". ") + (v.broke ? "Broke " + (v.broke === 1 ? "once" : v.broke + " times") + ": each time a fresh start, counted. " : "") + (v.falls ? "Out of health " + (v.falls === 1 ? "once" : v.falls + " times") + ": each time a new game." : ""))];
  }
  function poPast(v) {
    return table([["Ended", function (q) { return h("span", { class: "nowrap" }, day(ui.market.et(q.ended).day, true)); }], ["Potion", function (q) { return [poName(q), h("div", { class: "small" }, poTier(q.tier))]; }], ["How", function (q) { return ({ sold: "Sold", expired: "Expired", void: "No price came: dollars back", gone: "It left the game: dollars back", lost: "Lost: you ran out of health", traded: "Traded away" }[q.how] || "") + (q.came ? " (it came by a trade)" : ""); }], ["Back", function (q) { return usd(q.got); }, true], ["", function (q) { return poRet(q) || "\u2013"; }, true]], v.past);
  }
  function poRules() {
    var R = po.g.rules, c = Math.round(R.cost * 100);
    return h("ul", { class: "small po-rules" }, [R.apart, "The prices are Databento's, a day late: each day replays the session before, step by step at the same time of day, and closes at its close. The options are priced from them by one formula (Black and Scholes), with how much the company's own price has swung, so no market has these prices and none of it could be bought anywhere. A split turns a bottle into as many more, at a strike as much lower, worth what it was.",
      "A pack: you pick long (calls alone), short (puts alone) or a surprise, for the same price. Then its rarity is drawn by the chances on it, then a call or a put by a coin toss if you left that open, then any such contract priced over " + Math.round(R.cheapest * 100) + " cents a share now, each as likely as the next. It's drawn and kept before you see it. " + R.chances.map(function (q) { return q.name + " " + q.of + "%"; }).join(", ") + "; a kind a company, or the side you picked, doesn't have today leaves its part to the others.",
      "You buy at the middle of the quote plus " + c + "% and sell at the middle less " + c + "%, a cent a share at least. A pack or a sale fills at once, at any hour, at the last price there is: the newest step of the session replayed, or its close while the market is shut, at night, on a weekend or a holiday. After a close nothing expires that day, so a pack holds no rarest until the next trading day begins, and its part goes to the others.",
      "Kept to the end, a bottle is worth what it's worth against the company's close that day. " + R.belt + " bottles at most. Broke with an empty belt: back to " + usd(R.start) + ", what stands in the field included, and it's counted. A creature that takes your last point of health, or hunger with Survival on, takes the belt and what stands in the field too, and the bank is back to " + usd(R.start) + ".", coRule(R.corn),
      "Kept " + acWhere() + ", under one key, from your first pack, seed or bag on; Forget this game wipes it" + (acIn() ? " here and in your account" : "") + ". The prices are a day old and anyone can look them up, so it's a game against yourself" + (tnOn() ? ", and counts for nothing: the tournament is the ranked one, on a server of its own. No prize in either. " : ": no leaderboard, no prize. ") + NOTICE].map(function (x) { return h("li", null, x); }));
  }
  function poPanel() {
    var now = Date.now(), v = po.g.view(now), head = h("h2", null, "Potions ", h("span", { class: "po-pretend" }, "Pretend money")), pack = poPack(now);
    var belt = h("section", null, h("h3", null, "Your belt, " + v.belt.length + " of " + v.size), po.said ? h("p", { class: "small", role: "status" }, po.said) : null, v.belt.some(function (b) { return !b.noSale; }) ? h("p", { class: "small muted" }, "A sale fills at once " + v.fills + ".") : null, v.belt.length ? h("ol", { class: "po-belt" }, v.belt.map(poRow)) : h("p", { class: "small muted" }, "Empty."));
    return h("div", { class: "po", "data-side": po.tower ? poSide(BY[po.tower]) : "" }, head, v.newer ? h("p", { class: "small po-err", role: "alert" }, v.newer) : null, po.gone ? h("p", { class: "small" }, poGone()) : null, po.err ? h("p", { class: "small po-err" }, po.err) : null, po.first === "pack" && po.tower ? [pack, h("section", null, poSums(v)), belt, coPanel(v.farm)] : po.first === "farm" || (po.plot || po.pit) && !po.tower ? [coPanel(v.farm), h("section", null, poSums(v)), belt, pack] : [poSums(v), belt, pack, coPanel(v.farm)],
      v.begun ? poTally(v) : null, v.past.length ? h("details", null, h("summary", null, "The last " + v.past.length + " that ended"), h("div", { class: "tbl" }, poPast(v))) : null, h("details", null, h("summary", null, "The rules"), poRules()),
      h("p", { class: "small muted" }, v.stored ? ["Kept " + acWhere() + (acIn() ? "; forgetting it wipes both. " : acOn() ? ", under one key, unless you save it to an account. " : ", under one key, as this page has no server. "), button("Forget this game", poForget)] : v.newer ? null : "Nothing is kept until your first pack, seed or bag; from then on, " + acWhere() + ", under one key."), acOn() ? acLine() : null);
  }

  var tn = { el: null, board: null, me: null, err: "", say: "", busy: false, side: "surprise", sure: 0, nick: "", month: "", year: "" };
  var TN_NOTE = "Pretend money in a game: no prize, no real money and no advice. Not for children under 13. The server keeps your nickname and your orders, and your key only scrambled: the key itself stays in this browser, so another browser, or clearing this one, starts you over. To count new players from one place it keeps a scrambled form of your address until the next day. When you were born isn't sent or saved, only that you may enter.";
  function tnOn() { return !!window.Tournament; }
  function tnLabel() { return window.Tournament.who() ? "Tournament" : [h("span", { class: "tn-word" }, "Enter "), h("span", { class: "tn-rest" }, "tournament")]; }
  function tnPanel() { tn.el = h("div", { class: "po tn" }); tn.err = ""; tn.say = ""; tn.sure = 0; tnLoad(); return tn.el; }
  function tnLoad() {
    var T = window.Tournament;
    if (T.may() !== true) { tn.busy = false; tnDraw(); return; }
    tn.busy = true; tnDraw();
    Promise.all([T.board().catch(function (e) { tn.err = e.message; return null; }), T.who() ? T.mine().catch(function (e) { tn.err = e.message; return null; }) : Promise.resolve(null)]).then(function (got) {
      tn.board = got[0] || tn.board; tn.me = got[1]; tn.busy = false; tnDraw();
      if (lvOn() && tn.board) lvGo(tn.board);
    });
  }
  function tnDo(asked, said) {
    tn.busy = true; tn.err = ""; tn.say = ""; tnDraw();
    asked.then(function (v) { tn.say = typeof said === "function" ? said(v) : said; tnLoad(); }, function (e) { tn.err = e.message; tn.busy = false; tnDraw(); });
  }
  function tnDraw() {
    if (!tn.el) return;
    var T = window.Tournament, a = document.activeElement, keep = a && tn.el.contains(a) ? a.getAttribute("data-tn") : null, bar = document.querySelector('#bar [data-panel="tour"]'), b;
    if (bar) { bar.replaceChildren(); add(bar, tnLabel()); }
    tn.el.replaceChildren();
    if (T.may() !== true) add(tn.el, [h("h2", null, "The tournament"), T.may() === false ? tnShut() : tnAge()]);
    else if (tn.twice) add(tn.el, [h("h2", null, "The tournament"), tnAge()]);
    else add(tn.el, [h("h2", null, "The tournament ", h("span", { class: "po-pretend" }, "Pretend money")), tn.err ? h("p", { class: "small po-err", role: "alert" }, tn.err) : null, tn.say ? h("p", { class: "small" }, tn.say) : null,
      T.who() ? tnMine(tn.me) : tnEnter(), tnBoard(tn.board), h("details", null, h("summary", null, "The rules"), tnRules()), h("p", { class: "small muted" }, TN_NOTE, " ", out(PRIVACY, "Privacy \u2197")), T.who() ? h("p", null, tnLeave()) : null]);
    b = keep && tn.el.querySelector('[data-tn="' + keep + '"]:not([disabled])');
    if (b) b.focus({ preventScroll: true });
  }
  function tnStart() { return tn.board && tn.board.rules ? tn.board.rules.start : po.g ? po.g.rules.start : 1000; }
  function tnAge() {
    return bornAsk(tn, tnDraw, function (month, year) {
      if (!tn.twice) { window.Tournament.born(month, year); tnLoad(); return; }
      tn.twice = false;
      window.Tournament.again(month, year).then(function (ok) { tn.say = ok ? "Chat is open: Enter, or Say on a phone." : "Chat stays shut in this browser."; if (ok && window.Live) window.Live.again(); tnLoad(); }, function (e) { tn.err = e.message; tnLoad(); });
    });
  }
  function bornAsk(st, draw, then) {
    var now = new Date(), names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], years = [], y;
    for (y = now.getFullYear(); y > now.getFullYear() - 110; y--) years.push([String(y), String(y)]);
    function pick(key, label, list) {
      var s = h("select", { "data-tn": key, "aria-label": label }, h("option", { value: "" }, label), list.map(function (q) { return h("option", { value: q[0] }, q[1]); }));
      s.value = st[key];
      s.addEventListener("change", function () { st[key] = s.value; });
      return s;
    }
    function go() {
      var m = Number(st.month), y = Number(st.year);
      if (!m || !y) { st.err = "Pick a month and a year."; draw(); return; }
      st.month = st.year = ""; st.err = "";
      then(m, y);
    }
    return h("section", null, h("p", { class: "lead" }, "When were you born?"), st.err ? h("p", { class: "small po-err", role: "alert" }, st.err) : null,
      h("div", { class: "tn-enter" }, pick("month", "Month", names.map(function (n, i) { return [String(i + 1), n]; })), pick("year", "Year", years), h("button", { type: "button", class: "first", "data-tn": "born", on: { click: go } }, "Continue")),
      h("p", { class: "small muted" }, "Only your browser reads this. It isn't sent or saved."));
  }
  function tnShut() { return h("section", null, h("p", { class: "lead" }, "You can't enter the tournament."), h("p", { class: "small" }, "The rest of the game is yours as before.")); }
  function tnEnter() {
    var closed = tn.board && !tn.board.open, input = h("input", { type: "text", "data-tn": "nick", maxlength: "20", autocomplete: "off", spellcheck: "false", "aria-label": "Nickname", placeholder: "A nickname" });
    input.value = tn.nick;
    function go() {
      var n = input.value.trim();
      if (!n) { tn.err = "Type a nickname first."; tnDraw(); return; }
      tnDo(window.Tournament.enter(n), function (v) { tn.nick = ""; return "You're in as " + v.nick + ", with a pretend " + usd(tnStart()) + "."; });
    }
    input.addEventListener("input", function () { tn.nick = input.value; });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } });
    return h("section", null, h("p", { class: "lead" }, "The same game of potions against everybody: each month all start with the same pretend " + usd(tnStart()) + ", and the board ranks what they're worth."),
      h("p", { class: "small" }, "Its server draws and fills every pack at the next close of the market, at that close's price, and keeps every belt itself, so nothing in a browser can change a score. The game here goes on beside it and doesn't count."),
      closed ? h("p", { class: "small" }, "The tournament is closed for now: no new players.") : h("div", { class: "tn-enter" }, input, h("button", { type: "button", class: "first", "data-tn": "start", disabled: tn.busy ? "" : null, on: { click: go } }, "Start")),
      closed ? null : h("p", { class: "small muted" }, "3 to 20 letters, digits, spaces, - or _: it's shown on the board. What the server keeps, and how to delete it: ", out(PRIVACY, "Privacy \u2197")),
      closed ? null : h("p", { class: "small muted" }, "Entered before, in another browser? That entry stays there, and Start here makes a second one." + (acOn() ? " " + (acIn() ? "Your account" : "Log in") + " brings the game you play alone to this device, not a tournament entry." : "")), lvOn() ? lvPanel(null) : null);
  }
  function ordinal(n) { var t = n % 100; return n + (t >= 11 && t <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"); }
  function tnMine(me) {
    var T = window.Tournament, e = me && me.entry, size = po.g ? po.g.rules.belt : 5, rec, onBelt, now;
    if (!me) return h("section", null, h("p", { class: "small muted" }, tn.busy ? "Asking the tournament\u2026" : "You're " + T.who() + " here, and what you have can't be read now."));
    if (!e) return h("section", null, h("p", null, "You're " + me.nick + ". The season of " + month(me.season + "-01") + " hasn't got you yet."),
      me.open ? button("Join it, with a pretend " + usd(tnStart()), function () { tnDo(T.join(), "You're in the season of " + month(me.season + "-01") + "."); }, "first") : h("p", { class: "small" }, "The tournament is closed for now."));
    rec = e.record; now = tn.board && tn.board.boards[0];
    onBelt = e.belt.length + e.waiting.filter(function (o) { return o.kind === "buy"; }).length;
    return [h("section", null, h("p", null, h("b", null, me.nick), rec ? (isNum(rec.rank) ? ": " + ordinal(rec.rank) + (now ? " of " + now.players : "") : ": on the board" + (now ? " of " + now.players : "") + ", too far down for a place to be kept") + " at the close of " + day(rec.day) + "." : ", in the season of " + month(e.season + "-01") + ". The board counts you from the next close in its file."),
      h("dl", { class: "po-sums" }, [["Bank", usd(e.bank / 100)], ["Worth", rec ? usd(rec.worth / 100) : "\u2013"], ["Trades", String(e.trades)]].map(function (x) { return h("div", null, h("dt", null, x[0]), h("dd", null, x[1])); }))),
      lvOn() ? lvPanel(me) : null, tnPack(me, e, onBelt, size), h("section", null,
      h("h3", null, "Your belt, " + onBelt + " of " + size), onBelt ? h("ol", { class: "po-belt" }, e.belt.map(tnBottle).concat(e.waiting.filter(function (o) { return o.kind === "buy"; }).map(tnWaits))) : h("p", { class: "small muted" }, "Empty."),
      e.past.length ? h("details", null, h("summary", null, "The last " + e.past.length + " that ended"), table([["Ended", function (q) { return q.ended ? day(q.ended) : day(q.fills); }], ["Potion", function (q) { return q.cp ? nameOf(q.name) + " " + (q.cp === "C" ? "call" : "put") + " " + q.strike : "A pack at " + nameOf(q.name); }],
        ["How", function (q) { return { sold: "Sold", expired: "Expired", void: "Dollars back" }[q.how] || q.why || "Dollars back"; }], ["Back", function (q) { return usd((q.state === "void" ? 10000 : q.got) / 100); }, true]], e.past)) : null,
      h("p", { class: "small muted" }, me.left + " orders left today, New York time. An order now fills at the close of " + day(me.fills) + ", and you see it the morning after."))];
  }
  function tnPack(me, e, onBelt, size) {
    var t = po.tower, k = t && BY[t], why;
    if (!k) return h("section", null, h("p", { class: "small muted" }, "Walk up to a company's building on foot to buy a tournament pack there."));
    why = !me.open ? "The tournament is closed for now." : onBelt >= size ? "Your belt is full: sell a bottle first." : e.bank < 10000 ? "The bank has less than a pack costs." : me.left < 1 ? "No orders left today." : null;
    return h("section", { class: "po-pack" }, h("h3", null, "A tournament pack at " + t), h("p", { class: "small" }, "One option on " + t + ", drawn and filled by the server at the close of " + day(me.fills) + ", for a pretend $100 of your bank. What it was shows the morning after."),
      h("div", { class: "po-side", role: "group", "aria-label": "Which way" }, (po.g ? po.g.rules.sides : []).map(function (x) { return h("button", { type: "button", "data-tn": "side-" + x.key, "aria-pressed": x.key === tn.side ? "true" : "false", on: { click: function () { tn.side = x.key; tnDraw(); } } }, x.name); })),
      why ? h("p", { class: "small" }, why) : null,
      h("button", { type: "button", class: "first", "data-tn": "buy", disabled: why || tn.busy ? "" : null, on: { click: function () { tnDo(window.Tournament.buy(k, tn.side), function (v) { return "A pack at " + t + " waits for the close of " + day(v.order.fills) + "."; }); } } }, "Buy it for a pretend $100"));
  }
  function tnBottle(b, i) {
    var worth = isNum(b.mark) ? b.mark / 100 : null, name = nameOf(b.name) + " " + (b.cp === "C" ? "call" : "put") + " " + b.strike;
    return h("li", { class: "po-b" }, poBottle({ id: "t" + b.id, tier: b.tier, paid: b.paid / 100, worth: worth, state: "kept", dry: 1 }, "t" + i), h("div", null, h("b", null, name), h("div", { class: "small" }, poTier(b.tier), h("span", { class: "muted" }, " \u00b7 to " + day(b.expiry))),
      h("div", { class: "small" }, "Paid " + usd(b.paid / 100) + (worth === null ? "" : ", worth " + usd(worth) + " at the last close"))),
      h("div", { class: "po-act" }, lvSignable() ? h("button", { type: "button", "data-tn": "sign-" + b.id, disabled: tn.busy ? "" : null, "aria-label": "Put up a sign for " + name, title: "A sign here with its ticker and your nickname, till the bottle ends", on: { click: function () { tnDo(window.Live.sign(b.id), "Your sign for " + b.name + " stands where you are."); } } }, "Sign") : null,
        b.selling ? h("span", { class: "small muted" }, "Sold at the next close") : h("button", { type: "button", "data-tn": "sell-" + b.id, disabled: tn.busy ? "" : null, "aria-label": "Sell " + name, on: { click: function () { tnDo(window.Tournament.sell(b.id), "On sale at the next close."); } } }, "Sell")));
  }
  function tnWaits(o, i) {
    return h("li", { class: "po-b" }, poBottle({ id: "w" + o.id, tier: "common", paid: 100, worth: null, state: "filling", dry: 1 }, "w" + i), h("div", null, h("b", null, "A pack at " + nameOf(o.name)),
      h("div", { class: "small muted" }, ({ long: "Long", short: "Short" }[o.side] || "A surprise") + ", drawn and filled at the close of " + day(o.fills))), h("div", { class: "po-act" }));
  }
  function tnBoard(b) {
    var me = window.Tournament.who();
    if (!b) return h("section", null, h("h3", null, "The board"), h("p", { class: "small muted" }, tn.busy ? "Asking the tournament\u2026" : "The board can't be read now."));
    function one(x) {
      return [h("p", { class: "small muted" }, many(x.players, "player") + (x.final ? ", final, at the season's last close, " : ", counted at the close of ") + day(x.day, true) + ". All started at " + usd(x.start / 100) + (x.middle === null ? "." : "; the middle one is worth " + usd(x.middle / 100) + ".")),
        table([["", function (r) { return r.rank; }, true], ["Nickname", function (r) { return r.nick === me ? h("b", null, r.nick) : r.nick; }], ["Worth", function (r) { return usd(r.worth / 100); }, true], ["Trades", function (r) { return r.trades; }, true]], x.top)];
    }
    var now = b.boards[0], last = b.boards[1];
    return h("section", null, h("h3", null, "The board, " + month(b.season + "-01")), now ? one(now) : h("p", { class: "small muted" }, "No close of this season counted yet: the first is the close of " + day(b.fills) + ", counted the morning after."),
      last ? h("details", null, h("summary", null, (last.final ? "The final board of " : "The board of ") + month(last.season + "-01")), one(last)) : null,
      h("p", { class: "small muted" }, "With many players the top is mostly luck: a pack is drawn at random, and most end at nothing. " + NOTICE));
  }
  function tnRules() {
    var r = tn.board && tn.board.rules || { start: 1000, pack: 100, belt: 5, cost: 0.04, shuts: 0, orders: 20, board: 20 }, c = Math.round(r.cost * 100);
    return h("ul", { class: "small po-rules" }, ["A season is a month in New York: everybody in it starts with a pretend " + usd(r.start) + ", and it ends at that month's last close. The next month you join again with one press, under the same nickname. There's no fresh start inside a season.",
      "A pack costs " + usd(r.pack) + ": one option on the company whose building you stand at, long (a call), short (a put) or a surprise. The server draws it at the close it fills at, from the options the game here would price there, by the same formula and chances: rare (1 to 7 days left), uncommon (8 to 30) or common (31 to 60). An option that would expire at the very close it's bought at can't be had, so the rarest kind never comes up.",
      (r.shuts ? "Every order fills at the first close of the market that comes " + r.shuts + " minutes or more after the server got it, and never at one before." : "Every order fills at the next close of the market after the server got it, never at one before: an order at the close itself waits for the one after.") + " The closes come a day late, so you see a fill the morning after. You buy at the middle plus " + c + "% and sell at the middle less " + c + "%.",
      "The belt holds " + r.belt + " bottles, the packs that wait included, and you have " + r.orders + " orders a day. A bottle kept to its end is worth what it's worth against that day's close.",
      "Worth: the bank, every bottle at what it would sell for at the newest close, and every pack still waiting at what it cost. The board shows the top " + r.board + " after each close, with their trades: packs filled and bottles sold.",
      "The prices are the real closes, " + CREDIT + ". The options are the game's own formula on them: no market has these prices, and none of it can be bought anywhere."].map(function (x) { return h("li", null, x); }));
  }
  function tnLeave() {
    var sure = tn.sure && Date.now() - tn.sure < 6000;
    return button(sure ? "Yes, delete it all" : "Delete my entry", function () {
      if (!(tn.sure && Date.now() - tn.sure < 6000)) { tn.sure = Date.now(); tnDraw(); return; }
      tn.sure = 0;
      tnDo(window.Tournament.leave(), "Deleted: your nickname, your orders and your place on the board, here and on the server.");
    }, sure ? "first" : null);
  }

  var lv = { bar: null, input: null, err: null, note: null, open: false, timer: 0 };
  function lvOn() { return !!window.Live && tnOn(); }
  function lvGo(b) {
    if (!lvOn() || window.Tournament.may() === false || !ui.world) return;
    (b ? Promise.resolve(b) : window.Tournament.board()).then(function (x) { if (x && x.open) window.Live.start({ where: function () { return ui.world.state.here(); }, trade: trHeard }); else window.Live.stop(); lvShow(); }, function () {  });
  }
  function lvCan() { var q = lvOn() && window.Live.state(); return !!q && q.on && q.chat && q.as === "play"; }
  function lvSignable() { var q = lvOn() && window.Live.state(), at = q && q.on && q.as === "play" && ui.world && ui.world.state.here(); return !!at && at.m === 0 && !!at.dry; }
  function lvPanel(me) {
    var q = window.Live.state(), T = window.Tournament;
    return h("section", { class: "lv-who" }, h("p", { class: "small" }, !q.on ? (q.why || "Nobody else is in the world with you now.") : q.as === "play" ? "In the world with the others: " + many(q.near, "player") + " near you." + (q.chat ? " Enter, or Say, speaks to them; a click on one gives Trade and Mute." : "") : q.as === "visit" ? "In the world with the others as " + q.nick + ": " + many(q.near, "player") + " near you. Players who've entered talk and put up signs." : "You watch the players near you. Players who've entered talk and put up signs."),
      me && me.thirteen === false && !T.quiet() ? button("Chat with the players near", function () { tn.twice = true; tnDraw(); }) : me && me.thirteen === false ? h("p", { class: "small muted" }, "Chat stays shut in this browser.") : null);
  }
  function lvBar() {
    lv.input = h("input", { type: "text", maxlength: "80", autocomplete: "off", spellcheck: "false", "aria-label": "Say to the players near", placeholder: "Say something to the players near" });
    lv.err = h("span", { class: "lv-err", role: "alert" });
    lv.note = h("p", { class: "lv-note hidden", role: "status" });
    function send() {
      var t = lv.input.value.trim();
      if (!t) { lvClose(); return; }
      lv.err.textContent = "";
      window.Live.say(t).then(function () { lv.input.value = ""; lvClose(); }, function (x) { lv.err.textContent = x.message; });
    }
    lv.input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); send(); } else if (e.key === "Escape") { e.preventDefault(); lvClose(); } });
    lv.line = h("div", { class: "lv-line hidden" }, lv.input, h("button", { type: "button", class: "first", on: { click: send } }, "Say"), lv.err);
    lv.say = h("button", { type: "button", class: "lv-say hidden", "aria-label": "Say something to the players near", on: { click: function () { if (lv.open) lvClose(); else lvOpen(); } } }, "Say");
    lv.bar = h("div", { class: "lv-bar" }, lv.say, lv.line, lv.note);
    setInterval(lvShow, 1000); setInterval(trTick, 500);
    return lv.bar;
  }
  function lvShow() { if (!lv.bar) return; var can = lvCan(); lv.say.classList.toggle("hidden", !can || lv.open); if (!can && lv.open) lvClose(); }
  function lvOpen() { if (!lv.line || !lvCan()) return; lv.open = true; lv.line.classList.remove("hidden"); lv.say.classList.add("hidden"); lv.input.focus(); }
  function lvClose() { if (!lv.line) return; lv.open = false; lv.line.classList.add("hidden"); lv.err.textContent = ""; lvShow(); if (document.activeElement === lv.input) ui.stage.focus({ preventScroll: true }); }
  function lvMute(t) {
    var m = window.Live.world.mute(t.id);
    lv.note.textContent = m ? t.nick + " is muted for you. A click on them again, and you hear them." : "You hear " + t.nick + " again.";
    lv.note.classList.remove("hidden");
    clearTimeout(lv.timer); lv.timer = setTimeout(function () { lv.note.classList.add("hidden"); }, 4000);
  }

  var tr = { t: null, ask: null, them: null, nick: "", err: "", said: "", busy: false, polled: 0, lost: 0, done: null, owed: null, gone: false, started: false, shown: null, sent: 0 };
  var TRADE = { near: 6, away: 14, lost: 12000, every: 3000, wait: 30000 };
  function trOn() { var q = lvOn() && !tr.gone && window.Live.state(); return !!q && q.on && q.as === "play" && q.chat && q.trades && !!po.g; }
  function trLive() { return !!tr.t && /^(asked|open|sure)$/.test(tr.t.state); }
  function trCall(what, more, last) { var q = window.Live.state(), m = { cell: q.at || undefined }; Object.keys(more || {}).forEach(function (k) { m[k] = more[k]; }); return window.Tournament.trade(what, m, last); }
  function trWords(list) {
    return list.length ? list.map(function (p) { return poName(p) + " to " + day(p.expiry) + " (" + po.g.rules.chances.filter(function (q) { return q.key === p.tier; })[0].name.toLowerCase() + ")"; }).join(", ") : "nothing";
  }
  function trMate(t, keep) {
    if (!keep) tr.err = "";
    if (ui.open === "mate") ui.open = "";
    var may = trOn(), visitor = /^Visitor \d{4}$/.test(t.nick), far = may ? window.Live.far(t.id) : null, why = !may ? null : visitor ? "A visitor who hasn't entered the tournament doesn't trade." : trLive() ? "You're in a trade already." : far === null ? "They're out of sight." : far > TRADE.near ? "Walk up to them first: they're " + Math.round(far) + " m away." : null;
    show("mate", h("div", { class: "tr" }, h("h2", null, t.nick), may && !visitor ? h("p", { class: "small" }, "Trade potions with them: each of you puts potions from your belt on your half, both Accept, both confirm, and it's done for both at once. Pretend money, and never on a board.") : null,
      tr.err ? h("p", { class: "small po-err", role: "alert" }, tr.err) : null,
      h("p", { class: "ac-line" }, may ? h("button", { type: "button", class: "first", "data-tr": "ask", disabled: why || tr.busy ? "" : null, on: { click: function () { trAsk(t); } } }, "Trade") : null,
        h("button", { type: "button", "data-tr": "mute", on: { click: function () { lvMute(t); trMate(t); ui.panel.querySelector('[data-tr="mute"]').focus({ preventScroll: true }); } } }, window.Live.muted(t.id) ? "Hear them again" : "Mute")),
      why ? h("p", { class: "small muted" }, why) : window.Live.muted(t.id) ? h("p", { class: "small muted" }, "Muted for you, on this visit: you don't see what they say, nor their asks to trade.") : null));
  }
  function trAsk(t) {
    tr.busy = true; tr.err = ""; tr.said = ""; tr.them = t.id; tr.nick = t.nick; tr.sent = Date.now();
    trCall("ask", { to: t.id }).then(function (v) { tr.busy = false; trGot(v); trOpen(); }, function (x) { tr.busy = false; tr.err = x.message; if (x.status === 404) tr.gone = true; trMate(t, true); });
  }
  function trLook() { tr.polled = Date.now(); tr.busy = true; return trCall("look").then(function (v) { tr.busy = false; trGot(v); }, function (x) { tr.busy = false; if (x.status === 404) tr.gone = true; }); }
  function trGot(v) {
    if (!v || typeof v !== "object") return;
    if (v.trade) { tr.t = v.trade; tr.them = v.trade.them || tr.them; tr.nick = v.trade.with || tr.nick; }
    else if ("trade" in v && (trLive() || v.ended)) trEnd(v.ended && v.ended.why || "");
    if (v.ask !== undefined) trAskBar(v.ask);
    if (tr.t && tr.t.state === "off") trEnd(tr.t.why);
    if (tr.t && tr.t.state === "done") trSwap();
    if (trLive() && tr.t.state !== "asked") {
      var want = tr.t.mine.map(function (p) { return p.id; }).sort().join(), now = po.g.state().packs.filter(function (p) { return p.trade === tr.t.id && !p.how; }).map(function (p) { return p.id; }).sort().join();
      if (want !== now) po.g.hold(tr.t.id, tr.t.mine.map(function (p) { return p.id; }), Date.now());
    } else if (!trLive() && po.g.release()) poAgain();
    trPoint(); trDraw();
  }
  function trEnd(why) {
    po.g.release(tr.t ? tr.t.id : undefined);
    tr.t = null; tr.lost = 0; tr.said = "The trade is off. " + (why || ""); tr.err = "";
    if (ui.open !== "trade") lvTell(tr.said);
    poAgain();
  }
  function trSwap() {
    var t = tr.t;
    if (!t) return;
    if (tr.done !== t.id) { tr.done = t.id; po.g.swap(t.id, t.mine, t.theirs, Date.now()); tr.said = "Done. You gave " + trWords(t.mine) + ", and got " + trWords(t.theirs) + "."; if (ui.open !== "trade") lvTell(tr.said); }
    tr.owed = t.id; tr.t = null;
    trCall("got", { id: t.id }).then(function () { tr.owed = null; }, function () {  });
    poAgain(); poShop();
  }
  function trPut(ids) {
    var t = tr.t, put = po.g.hold(t.id, ids, Date.now()), give;
    if (put.why) { tr.err = put.why; trDraw(); return; }
    give = po.g.state().packs.filter(function (p) { return ids.indexOf(p.id) >= 0 && !p.how; }).map(po.g.offered);
    trStep("put", { give: give });
  }
  function trStep(what, more) {
    var t = tr.t, m = { v: t.v };
    Object.keys(more || {}).forEach(function (k) { m[k] = more[k]; });
    tr.busy = true; tr.err = ""; trDraw();
    trCall(what, m).then(function (v) { tr.busy = false; trGot(v); }, function (x) { tr.busy = false; tr.err = x.message; trLook(); });
  }
  function trCancel(why, last) {
    if (!trLive()) return;
    var p = trCall("cancel", { why: why }, last);
    if (last) { p.catch(function () {  }); return; }
    tr.busy = true;
    p.then(function (v) { tr.busy = false; trGot(v); }, function (x) { tr.busy = false; tr.err = x.message; trLook(); });
  }
  function trAskBar(a) {
    if (a && window.Live.muted(a.by)) { trCall("answer", { id: a.id, yes: false }).catch(function () {  }); a = null; }
    if (a && tr.ask && tr.ask.id === a.id) return;
    if (a) a.until = Date.now() + TRADE.wait;
    tr.ask = a || null; tr.shown = null;
    trPoint();
  }
  function trPoint() {
    var box = ui.stage && ui.stage.querySelector(".vz-point"), a = tr.ask, back = !a && trLive() && ui.open !== "trade", key = a ? "ask" + a.id : back ? "back" : "";
    if (!box || tr.shown === key) return;
    tr.shown = key; box.replaceChildren();
    if (a) add(box, h("div", { class: "tr-ask", role: "status" }, h("span", null, a.from + " asks to trade potions with you."), h("span", { class: "tr-two" }, h("button", { type: "button", class: "first", "data-tr": "yes", on: { click: function () { trAnswer(true); } } }, "Trade"), h("button", { type: "button", "data-tr": "no", on: { click: function () { trAnswer(false); } } }, "No"))));
    else if (back) add(box, h("div", { class: "tr-ask" }, h("button", { type: "button", class: "first", "data-tr": "back", on: { click: trOpen } }, "Back to the trade" + (tr.nick ? " with " + tr.nick : ""))));
  }
  function trAnswer(yes) {
    var a = tr.ask;
    if (!a) return;
    trAskBar(null); tr.them = a.by; tr.nick = a.from; tr.err = ""; tr.said = "";
    trCall("answer", { id: a.id, yes: yes }).then(function (v) { trGot(v); if (yes) trOpen(); }, function (x) { lvTell(x.message); });
    ui.stage.focus({ preventScroll: true });
  }
  function trHeard() { if (tr.busy) tr.polled = 0; else trLook(); }
  function trTick() {
    var now = Date.now(), far;
    trPoint();
    if (!tr.started && trOn()) { tr.started = true; trLook(); }
    if (tr.owed && !tr.busy && now - tr.polled > 30000) trLook();
    if (tr.ask && now > tr.ask.until) trAskBar(null);
    if (!trLive() && !tr.ask || tr.busy) return;
    if (trLive() && tr.t.state !== "asked" && tr.them) {
      far = window.Live.far(tr.them);
      if (far === null) { tr.lost = tr.lost || now; if (now - tr.lost > TRADE.lost) { tr.lost = 0; trCancel("away"); return; } } else tr.lost = 0;
      if (far !== null && far > TRADE.away) { trCancel("away"); return; }
    }
    if (now - tr.polled > TRADE.every) trLook();
  }
  function trOpen() { if (ui.open !== "trade") show("trade", h("div", { class: "po tr" })); trPoint(); trDraw(); }
  function trDraw() {
    if (ui.open !== "trade") return;
    var el = ui.panel.querySelector(".tr"), a = document.activeElement, had = a && el && el.contains(a) ? a.getAttribute("data-tr") : null, b;
    if (!el) return;
    el.replaceChildren(); add(el, trBody());
    b = had && el.querySelector('[data-tr="' + had + '"]:not([disabled])');
    if (b) b.focus({ preventScroll: true });
  }
  function trBody() {
    var t = tr.t, now = Date.now(), v = po.g.view(now), R = po.g.rules, head = h("h2", null, "Trade" + (t && t.with ? " with " + t.with : tr.nick ? " with " + tr.nick : "") + " ", h("span", { class: "po-pretend" }, "Pretend money")), off = button("Call it off", function () { trCancel("off"); });
    var err = tr.err ? h("p", { class: "small po-err", role: "alert" }, tr.err) : null;
    if (!t) return [head, h("p", { class: "lead" }, tr.said || "No trade now."), h("p", { class: "ac-line" }, button("Close", shut, "first"), button("Your potions", function () { poOpen(""); }))];
    if (t.state === "asked") return [head, h("p", { class: "lead" }, "Waiting for " + (t.with || tr.nick) + " to say yes\u2026"), h("p", { class: "small muted" }, "They have " + Math.max(0, Math.round((TRADE.wait - (now - (tr.sent || now))) / 1000)) + " seconds to answer."), err, h("p", { class: "ac-line" }, off)];
    var mine = t.mine, theirs = t.theirs, ids = mine.map(function (p) { return p.id; }), room = v.belt.length - mine.length + theirs.length, full = room > R.belt, says = h("p", { class: "small tr-state", role: "status" }, trState(t));
    if (t.state === "sure") return [head, h("p", { class: "lead" }, "Check the whole trade once more."),
      h("dl", { class: "tr-words" }, h("dt", null, "You give"), h("dd", null, trWords(mine)), h("dt", null, "You get"), h("dd", null, trWords(theirs))),
      h("p", { class: "small muted" }, "Nothing else changes hands. It's done for both of you at once, or not at all. What you get is yours to keep, sell or trade on, " + acWhere() + ". Pretend money, and never on the tournament's board."), says, err,
      h("p", { class: "ac-line" }, h("button", { type: "button", class: "first", "data-tr": "confirm", disabled: tr.busy || t.sure.me ? "" : null, on: { click: function () { trStep("confirm"); } } }, t.sure.me ? "Confirmed" : "Confirm"), off)];
    return [head, h("div", { class: "tr-halves" }, trHalf("You give", mine, "back"), trHalf("You get", theirs, null)),
      h("section", null, h("h3", null, "From your belt"), v.belt.some(function (b) { return ids.indexOf(b.id) < 0; }) ? h("ol", { class: "po-belt" }, v.belt.filter(function (b) { return ids.indexOf(b.id) < 0; }).map(function (b, i) { return trRow(b, i, "add"); })) : h("p", { class: "small muted" }, "Nothing more on it.")),
      says, full ? h("p", { class: "small" }, "Your belt would hold " + room + ", and it takes " + R.belt + ": give more, or ask for less.") : null, err,
      h("p", { class: "ac-line" }, h("button", { type: "button", class: "first", "data-tr": "accept", disabled: tr.busy || t.ok.me || full || !mine.length && !theirs.length ? "" : null, on: { click: function () { trStep("accept"); } } }, t.ok.me ? "Accepted" : "Accept"), off),
      h("p", { class: "small muted" }, "Any change takes away both Accepts. Walk away, meet a creature or shut the page, and it's off.")];
  }
  function trState(t) {
    var who = t.with || "They";
    if (t.state === "sure") return (t.sure.me ? "You confirmed. " : "") + (t.sure.them ? who + " confirmed." : "Waiting for " + who + " to confirm.");
    return t.ok.me && t.ok.them ? "Both accepted." : t.ok.me ? "You accepted. Waiting for " + who + "." : t.ok.them ? who + " accepted." : "Nobody has accepted yet.";
  }
  function trHalf(title, list, act) { return h("section", { class: "tr-half" }, h("h3", null, title), list.length ? h("ol", { class: "po-belt" }, list.map(function (p, i) { return trRow(p, i, act); })) : h("p", { class: "small muted" }, "Nothing yet.")); }
  function trRow(p, i, act) {
    var now = Date.now(), t = tr.t, key = (act || "theirs") + i, b = act === "add" ? p : po.g.bottle(Object.assign({ sellAsked: null }, p, { id: p.id || i + 1 }), now), why = null, ids = t.mine.map(function (q) { return q.id; });
    if (act === "add") why = po.g.noGive(po.g.state().packs.filter(function (q) { return q.id === p.id; })[0], now, t.id) || (ids.length >= po.g.rules.belt ? "A half holds " + po.g.rules.belt + "." : null);
    return h("li", { class: "po-b" }, poBottle(Object.assign({}, b, { id: key }), key), h("div", null, h("b", null, poName(b)), h("div", { class: "small" }, poTier(b.tier), h("span", { class: "muted" }, " \u00b7 to " + day(b.expiry))), h("div", { class: "small" }, isNum(b.worth) ? "Worth " + usd(b.worth) + " now" : "Paid " + usd(b.paid)), why ? h("div", { class: "small muted" }, why) : null),
      act ? h("div", { class: "po-act" }, h("button", { type: "button", "data-tr": act + "-" + i, disabled: why || tr.busy || t.state !== "open" ? "" : null, "aria-label": (act === "add" ? "Put on your half: " : "Take back: ") + poName(b), on: { click: function () { trPut(act === "add" ? ids.concat([p.id]) : ids.filter(function (id) { return id !== p.id; })); } } }, act === "add" ? "Add" : "Take back")) : null);
  }
  window.addEventListener("pagehide", function () { if (trLive()) trCancel("closed", true); else if (tr.ask) trCall("answer", { id: tr.ask.id, yes: false }, true).catch(function () {  }); });
  function lvTell(text) {
    if (!lv.note) return;
    lv.note.textContent = text; lv.note.classList.remove("hidden");
    clearTimeout(lv.timer); lv.timer = setTimeout(function () { lv.note.classList.add("hidden"); }, 6000);
  }

  var ac = { el: null, anew: true, month: "", year: "", err: "", sure: 0, out: false, shown: false };
  function acOn() { return !!window.Login; }
  function acIn() { return acOn() && window.Login.state().inside; }
  function acWhere() { return acIn() ? "in this browser and in your account" : "in this browser alone"; }
  function acWhen(ms) { var d = new Date(ms), t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); return (d.toDateString() === new Date().toDateString() ? "today" : d.toLocaleDateString([], { month: "short", day: "numeric" })) + " at " + t; }
  function acButtons() {
    function one(label, anew) { return h("button", { type: "button", "data-panel": "save", "data-ac": anew ? "anew" : "in", "aria-expanded": ui.open === "save" ? "true" : "false", on: { click: function () { var was = ui.open === "save" && ac.anew === anew; ac.anew = anew; if (was) shut(); else acOpen(); } } }, label); }
    return acIn() ? [one(window.Login.state().clash ? "Pick a save" : "Your save", false)] : [one("Save progress", true), one("Log in", false)];
  }
  function acLine() { return h("p", { class: "ac-line" }, acButtons()); }
  function acBar() {
    var b = document.querySelector("#bar .ac-bar"), m = document.querySelector(".ac-menu");
    if (b) { b.replaceChildren(); add(b, acButtons()); }
    if (m) { m.replaceChildren(); add(m, acButtons().slice(-1)); }
  }
  function acOpen(news) { if (!news) window.Login.hush(); if (ui.open === "save") ui.open = ""; ac.err = ""; ac.sure = 0; ac.out = false; ac.month = ac.year = ""; ac.el = h("div", { class: "po ac" }); acDraw(); show("save", ac.el); }
  function acTell(open) {
    acBar();
    var s = window.Login.state();
    if (!s.clash) ac.shown = false;
    if (ui.open === "save") acDraw(); else if (open) acOpen(true); else acAsk();
    if (ui.open === "potions") poAgain();
  }
  function acAsk() { if (acOn() && !ac.shown && !poS && window.Login.state().clash) { ac.shown = true; acOpen(); } }
  function acDraw() {
    if (!ac.el) return;
    var L = window.Login, s = L.state(), a = document.activeElement, had = a && ac.el.contains(a) ? a.getAttribute("data-ac") || a.getAttribute("data-tn") : null, b;
    ac.el.replaceChildren();
    add(ac.el, [h("h2", null, s.clash ? "Which game goes on?" : s.inside ? "Your save" : ac.anew ? "Save progress" : "Log in"), s.said ? h("p", { class: "small" }, s.said) : null, s.wrong || s.stop ? h("p", { class: "small po-err", role: "alert" }, s.stop || s.wrong) : null].concat(s.inside ? acMine(s) : L.may() === null ? [bornAsk(ac, acDraw, function (m, y) { L.born(m, y); acDraw(); })]
      : L.may() === false ? [h("p", { class: "lead" }, "You can't have an account here."), h("p", { class: "small" }, "The game is yours as before, kept in this browser.")] : acWay()));
    b = had && ac.el.querySelector('[data-ac="' + had + '"]:not([disabled]), [data-tn="' + had + '"]');
    if (b) b.focus({ preventScroll: true });
  }
  function acWay() {
    function go(key, label, anew, first) { return h("button", { type: "button", class: first ? "first" : null, "data-ac": key, on: { click: function () { window.Login.go(anew); } } }, label); }
    return [h("p", { class: "small" }, ac.anew ? window.Login.words.anew : "Go on with the game you saved to your account."),
      h("p", { class: "ac-line" }, ac.anew ? [go("go", "Make an account", true, true), go("go-in", "I have one", false)] : [go("go", "Log in", false, true), go("go-anew", "I have none yet", true)]),
      h("p", { class: "small muted" }, window.Login.words.door), acKept()];
  }
  function acKept() { return [window.Login.words.kept, window.Login.words.gone].map(function (x, i) { return h("p", { class: "small muted" }, x, i ? [" ", out(PRIVACY, "Privacy \u2197")] : null); }); }
  function acGame(text) {
    var now = Date.now(), g = window.Market.game(ui.market, { get: function () { return text; }, set: function () {  }, del: function () {  } }), v = g.view(now), last = 0;
    g.state().packs.forEach(function (p) { [p.asked, p.sellAsked, p.how ? p.ended : 0].forEach(function (t) { if (t && t <= now) last = Math.max(last, t); }); });
    g.state().crops.forEach(function (c) { if (c.at <= now) last = Math.max(last, c.at); });
    return { bank: v.bank, potions: v.belt.length, corn: v.farm.plots.filter(function (q) { return q.state === "growing" || q.state === "ripe"; }).length, score: v.score, ended: v.tally.reduce(function (a, q) { return a + q.ended; }, 0), when: last };
  }
  function acPick(title, q, when, key, theirs) {
    return h("section", { class: "ac-game" }, h("h3", null, title), h("dl", { class: "po-sums" }, [["Worth", usd(q.score)], ["Bank", usd(q.bank)], ["Potions", String(q.potions)], ["Corn", many(q.corn, "plot")]].map(function (x) { return h("div", null, h("dt", null, x[0]), h("dd", null, x[1])); })), h("p", { class: "small" }, when + (q.ended ? " " + many(q.ended, "potion") + " ended." : "")),
      h("button", { type: "button", class: "first", "data-ac": key, on: { click: function () { window.Login.pick(theirs); po.fresh = 0; } } }, "Go on with this one"));
  }
  function acMine(s) {
    var L = window.Login, sure = ac.sure && Date.now() - ac.sure < 6000, c = s.clash, mine;
    var end = h("p", { class: "ac-line" }, h("button", { type: "button", "data-ac": "out", disabled: s.busy ? "" : null, on: { click: function () { L.leave(ac.out).then(function (done) { if (!done && L.state().inside) { ac.out = true; acDraw(); } }); } } }, ac.out ? "Log out without saving" : "Log out"),
      h("button", { type: "button", class: sure ? "first" : null, "data-ac": "delete", disabled: s.busy ? "" : null, on: { click: function () { if (!(ac.sure && Date.now() - ac.sure < 6000)) { ac.sure = Date.now(); acDraw(); return; } ac.sure = 0; L.remove(); } } }, sure ? "Yes, delete the account and its save" : "Delete my account"));
    if (c) {
      mine = acGame(po.g.text());
      return [h("p", { class: "small" }, "Your account has another game than this browser. Pick the one to go on with. The other is gone then, here and in the account."),
        h("div", { class: "ac-two" }, acPick("In this browser", mine, mine.when ? "Last played " + acWhen(mine.when) + "." : "Just begun.", "here", false), acPick("In your account", acGame(c.save), "Saved " + acWhen(c.at) + ".", "theirs", true)), end];
    }
    return [h("p", { class: "lead" }, s.at ? "Last saved " + acWhen(s.at) + "." : s.busy ? "Asking your account\u2026" : "Nothing to save yet: it begins with your first pack, seed or bag."),
      h("p", { class: "small" }, s.stop ? "Nothing is saved to the account meanwhile." : s.same ? "Everything here is in it. It saves by itself after a change, and when you leave the page." : ["Something newer waits here. It saves by itself in a moment. ", h("button", { type: "button", "data-ac": "now", disabled: s.busy ? "" : null, on: { click: function () { L.now(); } } }, "Save now")]),
      end, acKept(), h("p", { class: "small muted" }, "You stay logged in here for 30 days. At a computer that isn't yours, log out.")];
  }

  function dark() { var t = document.documentElement.getAttribute("data-theme"); return t ? t === "dark" : !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches); }
  function moves() { return !navigator.webdriver && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function tipContent(title, rows, texts) { return [h("b", null, title), rows.map(function (r) { return h("div", null, h("span", null, r.k), h("span", null, r.v)); }), texts.slice(0, 1).map(function (x) { return h("p", null, x); })]; }
  function showTip(content, e) {
    ui.tip.replaceChildren(); add(ui.tip, content); ui.tip.classList.remove("hidden");
    var w = ui.tip.offsetWidth, t = ui.tip.offsetHeight;
    ui.tip.style.left = Math.max(6, Math.min(e.clientX + 14, window.innerWidth - w - 6)) + "px";
    ui.tip.style.top = Math.max(6, e.clientY + 16 + t > window.innerHeight - 6 ? e.clientY - t - 12 : e.clientY + 16) + "px";
  }
  function hideTip() { ui.tip.classList.add("hidden"); }
  function modes(el) { el.replaceChildren.apply(el, [["Fly", true], ["Walk", false]].map(function (m) { return h("button", { type: "button", "aria-pressed": ui.world.state.fly === m[1] ? "true" : "false", on: { click: function () { ui.world.mode(m[1]); } } }, m[0]); })); }
  function labels() {
    var on = !ui.bare || !ui.world.moves();
    return h("button", { type: "button", class: "vz-names", "aria-pressed": on ? "true" : "false", title: "Names over everything, or only on what you stand before", on: { click: function () { ui.bare = !ui.bare; ui.world.bare(ui.bare); ui.names.replaceChildren(labels()); ui.names.firstChild.focus(); } } }, "Labels");
  }
  function events() { return h("button", { type: "button", class: "vz-haps", "aria-pressed": ui.quiet ? "false" : "true", title: "Fog, shooting stars, northern lights, blown leaves and the animals: they come by lot and mean nothing", on: { click: function () { ui.quiet = !ui.quiet; ui.world.events(!ui.quiet); ui.haps.replaceChildren(events()); ui.haps.firstChild.focus(); } } }, "Events"); }
  function music() { return h("button", { type: "button", class: "vz-tune", "aria-pressed": ui.music ? "true" : "false", title: ui.music ? "Stop the tune" : "A tune of our own, dark and whimsical: it starts as you press this", on: { click: function () { ui.music = !ui.music; ui.world.music(ui.music); keepEars(); ui.tunes.replaceChildren(music()); ui.tunes.firstChild.focus(); if (ui.ears) earsSay(); } } }, "Music"); }
  function sounds() { return h("button", { type: "button", class: "vz-fx", "aria-pressed": ui.sounds ? "true" : "false", title: "Steps, the hover bike, splashes, the creatures as they strike, and a chime for each pack", on: { click: function () { ui.sounds = !ui.sounds; ui.world.sounds(ui.sounds); keepEars(); ui.noises.replaceChildren(sounds()); ui.noises.firstChild.focus(); if (ui.ears) earsSay(); } } }, "Sounds"); }
  function keepEars() { if (po.g && (ui.music || !ui.sounds || ui.upside || ui.vol < 1 || po.g.prefs())) po.g.prefs({ music: ui.music, sounds: ui.sounds, upside: ui.upside, volume: ui.vol }); }
  function speaker(k, note) {
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    [["viewBox", note ? "0 0 32 24" : "0 0 24 24"], ["width", note ? "27" : "20"], ["height", "20"], ["aria-hidden", "true"], ["focusable", "false"]].forEach(function (a) { svg.setAttribute(a[0], a[1]); });
    function line(d, cls) { var q = document.createElementNS(NS, "path"); q.setAttribute("d", d); q.setAttribute("class", cls); svg.appendChild(q); }
    line("M3 9h4l5-4.5v15L7 15H3z", "vz-body");
    if (!k) line("M15.5 9l5.5 6M21 9l-5.5 6", "vz-wave");
    if (k > 0) line("M15 9a4 4 0 0 1 0 6", "vz-wave");
    if (k > 1) line("M17.8 6.2a8 8 0 0 1 0 11.6", "vz-wave");
    if (note) line("M28.5 3.5v9.2a2.3 2.3 0 1 1-1.4-2.1V3.5z", "vz-body");
    return svg;
  }
  function earsSay() {
    var on = ui.vol > 0 && (ui.music || ui.sounds), k = !on ? 0 : ui.vol > 0.5 ? 2 : 1, said = !(ui.music || ui.sounds) ? "off" : !ui.vol ? "silent" : [ui.music ? "music on" : "music off", ui.sounds ? "sounds on" : "sounds off", "volume " + Math.round(ui.vol * 100) + "%"].join(", ");
    ui.ears.icon.replaceChildren(speaker(k, ui.music && on));
    ui.ears.icon.setAttribute("aria-label", "Sound: " + said); ui.ears.icon.title = "Sound: " + said;
    ui.ears.word.textContent = !ui.vol ? "Silent" : Math.round(ui.vol * 100) + "%";
    ui.ears.slide.setAttribute("aria-valuetext", !ui.vol ? "silent" : Math.round(ui.vol * 100) + "%");
  }
  function earsOpen(on) {
    var e = ui.ears, had = e.pop.contains(document.activeElement);
    e.open = !!on; e.pop.classList.toggle("hidden", !on); e.icon.setAttribute("aria-expanded", on ? "true" : "false");
    if (on) { moreOpen(false); e.slide.focus({ preventScroll: true }); } else if (had) e.icon.focus({ preventScroll: true });
  }
  function volSet(v) { ui.vol = Math.round(Math.max(0, Math.min(1, v)) * 100) / 100; ui.world.volume(ui.vol, true); keepEars(); earsSay(); }
  function earsBox() {
    var e = { open: false };
    e.icon = h("button", { type: "button", class: "vz-vol", "aria-expanded": "false", "aria-controls": "vz-vol", on: { click: function () { earsOpen(!e.open); } } });
    e.slide = h("input", { type: "range", min: "0", max: "100", step: "5", value: String(Math.round(ui.vol * 100)), "aria-label": "Volume", on: { input: function () { volSet(+e.slide.value / 100); } } });
    e.word = h("span", { class: "vz-vol-at" });
    e.pop = h("div", { class: "vz-vol-pop hidden", id: "vz-vol", role: "group", "aria-label": "Sound", on: { keydown: function (ev) { if (ev.key === "Escape") { ev.stopPropagation(); earsOpen(false); } } } },
      h("label", { class: "vz-vol-row" }, h("span", null, "Volume"), e.slide, e.word), h("div", { class: "vz-vol-sw" }, ui.tunes, ui.noises));
    e.el = h("span", { class: "vz-ears" }, e.icon, e.pop);
    return e;
  }
  function creatures() { return h("button", { type: "button", class: "vz-wild", "aria-pressed": ui.tame ? "false" : "true", title: "Creatures: a game that means nothing: sharks in deep water, five kinds on land, and the bagholders. On land they come for you only while you walk; a shark bites on the hover bike too", on: { click: function () { ui.tame = !ui.tame; ui.world.wild(!ui.tame); ui.beasts.replaceChildren(creatures()); ui.beasts.firstChild.focus(); } } }, "Creatures"); }
  function healthBar() { return h("div", { class: "vz-life hidden", role: "status" }, h("span", { class: "sr-only" }), h("div", { class: "vz-hp", "aria-hidden": "true" }, h("b", null, "Health"), h("span", { class: "vz-pips" }, h("i")), h("b", { class: "vz-of" }), h("span", { class: "vz-pretend" }, "game")), fedRow(), h("p", { class: "hidden", "aria-hidden": "true" })); }
  function survival() { return h("button", { type: "button", class: "vz-food", "aria-pressed": ui.fed && !ui.fed.on ? "false" : "true", title: "Survival: a game that means nothing. Three bites every 30 minutes while this page is open: plants on the islands, or your corn. Starve, and you lose your potions, corn and money", on: { click: function () { ui.world.survival(!(ui.fed && ui.fed.on)); ui.food.replaceChildren(survival()); ui.food.firstChild.focus(); } } }, "Survival"); }
  function fedRow() {
    return h("div", { class: "vz-fed hidden" }, h("b", { "aria-hidden": "true" }, "Food"), h("span", { class: "vz-bites", "aria-hidden": "true" }, h("i", null, h("b")), h("i", null, h("b")), h("i", null, h("b"))), h("b", { class: "vz-of", "aria-hidden": "true" }),
      h("button", { type: "button", class: "vz-eat hidden", on: { click: function () { ui.world.eat(); ui.stage.focus({ preventScroll: true }); } } }, "Eat"),
      h("button", { type: "button", class: "vz-halt", "aria-pressed": "false", title: "Stops the hunger and the creatures (P)", on: { click: function () { ui.world.pause(!(ui.fed && ui.fed.paused)); } } }, "Pause"));
  }
  function fed(q) {
    var row = ui.life.querySelector(".vz-fed"), b = row.children[1].children, eat = row.querySelector(".vz-eat"), halt = row.querySelector(".vz-halt"), was = ui.fed;
    ui.fed = q;
    row.classList.toggle("hidden", !q.on);
    [].forEach.call(b, function (i, k) { i.firstChild.style.width = (100 * Math.max(0, Math.min(1, q.fed - k))).toFixed(0) + "%"; });
    row.children[2].textContent = q.paused ? "paused" : q.left && !q.waits ? q.left + " s" : q.empty ? "empty" : Math.ceil(q.fed - 1e-9) + " of " + q.bites;
    eat.classList.toggle("hidden", !(q.near || q.corn));
    eat.title = q.near ? "Eat the " + q.near.toLowerCase() + " (E)" : "Eat your corn instead of selling it (E)";
    halt.textContent = q.paused ? "Go on" : "Pause"; halt.setAttribute("aria-pressed", q.paused ? "true" : "false");
    if (ui.food && (!was || was.on !== q.on)) ui.food.replaceChildren(survival());
    health(ui.lived || { now: 1, most: 1, sand: 0, hint: null, side: "", show: false, woke: false });
    if (po.g) po.g.survival(q);
  }
  function fedSays(q) {
    var touch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches, soon = q && q.left && !q.waits ? ", within " + q.left + "\u00a0s" : "", way = function (f) { return f.far + " m " + (f.side === "ahead" ? "ahead" : f.side === "behind" ? "behind you" : "to the " + f.side); };
    if (!q || !q.on) return "";
    if (q.paused) return "Paused: no hunger, and the creatures wait";
    if (q.near) return q.near + " here: " + (touch ? "Eat, or tap it" : "E or Eat") + soon + (q.full ? ". You're full" : "");
    if (q.corn) return "Your ripe corn: " + (touch ? "Eat" : "E") + " eats it instead of selling it" + soon + (q.full ? ". You're full" : "");
    if (q.left) return (q.waits ? "Safe from hunger here. Then " : "") + q.left + " s to eat" + (q.waits ? "" : " or " + (q.stake ? "lose potions, corn and money" : "you wake somewhere else")) + (q.seek ? ". " + q.seek.name + ", " + way(q.seek) : "");
    if (q.empty) return "Empty: slower, and a point of health a minute till you eat" + (q.seek ? ". " + q.seek.name + ", " + way(q.seek) : "");
    return q.seek ? "Hungry: " + q.seek.name.toLowerCase() + ", " + way(q.seek) : "";
  }
  function ate(what, name) {
    ui.ate = { text: what === "full" ? "Full: no room for another bite" : "Ate the " + name.toLowerCase() + ": a bite", until: Date.now() + 2500 };
    health(ui.lived || { now: 1, most: 1, sand: 0, hint: null, side: "", show: false, woke: false });
    setTimeout(function () { if (ui.lived) health(ui.lived); }, 2600);
  }
  function health(q) {
    if (ui.lived && q.now < ui.lived.now && trLive()) trCancel("creature");
    var el = ui.life, hp = el.children[1], pips = hp.children[1], way = { ahead: "\u2191", behind: "\u2193 behind you.", left: "\u2190", right: "\u2192" }[q.side] || "", f = ui.fed && ui.fed.on ? ui.fed : null;
    el.classList.toggle("hidden", !q.show && !f); hp.classList.toggle("hidden", !q.show);
    if (q.woke) {
      ui.woke = Date.now() + 6000; ui.stage.classList.remove("vz-woke"); void ui.stage.offsetWidth; ui.stage.classList.add("vz-woke");
      setTimeout(function () { health(Object.assign({}, ui.lived, { woke: false })); }, 6100);
    }
    ui.lived = q;
    var tells = q.hint || (Date.now() < ui.woke ? ui.wakes : "") || (ui.ate && Date.now() < ui.ate.until ? ui.ate.text : "") || fedSays(f), says = (q.show ? "Game: health " + q.now + " of " + q.most : "Game") + (f ? (q.show ? ", food " : ": food ") + (f.paused ? "paused" : Math.ceil(f.fed - 1e-9) + " of " + f.bites) : "") + (tells ? ". " + tells : "");
    if (el.said !== says) { el.said = says; el.firstChild.textContent = says; }
    hp.children[2].textContent = q.now + " of " + q.most;
    pips.firstChild.style.width = (100 * Math.max(0, q.now - q.sand) / q.most).toFixed(1) + "%";
    el.lastChild.textContent = (q.hint && way ? way + " " : "") + tells; el.lastChild.classList.toggle("hidden", !tells);
  }
  function pitch(p) {
    var had = ui.pitch && ui.pitch.contains(document.activeElement);
    if (ui.pitch) { ui.pitch.remove(); ui.pitch = null; }
    if (had) ui.stage.focus({ preventScroll: true });
    if (!p) return;
    function away() { ui.world.shoo(); ui.stage.focus({ preventScroll: true }); }
    ui.pitch = h("section", { class: "vz-pitch", "aria-label": "A bagholder", on: { keydown: function (e) { if (e.key === "Escape") { e.stopPropagation(); away(); } } } }, h("p", { role: "status" }, h("b", null, p.name + ": "), "\u201c" + p.line + "\u201d"),
      h("div", null, h("button", { type: "button", "data-pad": "B", on: { click: away } }, "Walk away"), button("What's in the sack?", function () { ui.world.shoo(); card({ t: { kind: "bag", who: p.key, name: p.name } }); })),
      h("p", { class: "small" }, p.t ? "A made-up character, and no advice. " + CREDIT + "." : "A made-up character."));
    ui.stage.insertBefore(ui.pitch, ui.foot);
  }
  function wear(first) {
    var you = ui.world.state.you, tones = function () { return JSON.stringify([you.worn.fleece, you.worn.blazer]); }, was = tones();
    return h("div", null, h("h2", null, first ? "Who are you in here?" : "You"), h("p", { class: "small muted" }, "How you look, and nothing else." + (first ? " You can change it under You." : "")), ui.world.wardrobe(function () { var now = tones(); if (first && now === was) shut(); was = now; }));
  }
  function foot(q) {
    ui.footed = q;
    po.riding = !!q.riding;
    if (q.foot && !ui.met) { ui.met = true; show("you", wear(true)); }
    ui.foot.classList.toggle("hidden", !q.foot);
    if (ui.leap) ui.leap.classList.toggle("hidden", !q.foot || q.riding);
    ui.foot.replaceChildren(h("button", { type: "button", class: q.beside ? "vz-in" : null, title: "Your hover bike, for land and water (Q)", "data-pad": "Y", on: { click: function () { ui.world.ride(!q.riding); ui.stage.focus({ preventScroll: true }); } } }, q.riding ? "Get off" : q.beside ? "Get on" : "Ride"),
      h("button", { type: "button", "aria-pressed": q.eyes ? "true" : "false", title: "See it as you would from there (V)", "data-pad": "View", on: { click: function () { ui.world.eyes(!q.eyes); } } }, "Your eyes"),
      opener("you", "You", function () { return wear(false); }));
    if (po.g && po.g.bags().length) ui.foot.appendChild(opener("bag", po.g.bags().length > 1 ? "Your bags" : "Your bag", bagEl));
  }
  function places() {
    var s = h("select", { "aria-label": "Go to" }, h("option", { value: "" }, "Go to\u2026"));
    function group(label, list) { s.appendChild(h("optgroup", { label: label }, list.map(function (x) { return h("option", { value: x[0] + ":" + (x[2] || "") }, x[1]); }))); }
    group("Landmarks", [["road", "The road"], ["dam", "The dam"], ["shield", "The shield"], ["balloon", "The balloon"], ["lamp", "The lamp"], ["studio", "The big screen"], ["him", "The paper trader"], ["farm", "The farm"], ["field", "The corn field"], ["pit", "The Futures Market"]]);
    group("Pirate ships", D.ships.map(function (q) { return ["ship", q.name, q.key]; }));
    group("Islands", D.islands.map(function (x) { return ["island", x.name, x.key === "middle" ? HOME : x.key]; }));
    group("Companies", Object.keys(BY).sort(function (a, b) { return a.localeCompare(b); }).map(function (n) { return ["name", n, n]; }));
    s.addEventListener("change", function () { var i = s.value.indexOf(":"), a = s.value.slice(0, i), b = s.value.slice(i + 1); s.value = ""; if (a) visit(a, b); ui.stage.focus({ preventScroll: true }); });
    return s;
  }
  function touch() { return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches); }
  var FOLD = "(max-width: 700px), (pointer: coarse) and (max-height: 540px)";
  function folded() { return !!(window.matchMedia && window.matchMedia(FOLD).matches); }
  function moreOpen(on) {
    if (!ui.more) return;
    var had = ui.fold.contains(document.activeElement) && !on;
    ui.fold.classList.toggle("vz-open", !!on); ui.more.setAttribute("aria-expanded", on ? "true" : "false");
    if (on) { earsOpen(false); var first = ui.fold.querySelector("button, select, a[href]"); if (first) first.focus({ preventScroll: true }); } else if (had && ui.folded) ui.more.focus({ preventScroll: true });
  }
  function lay() {
    var f = folded(), menu = ui.fold.parentNode;
    ui.folded = f;
    if (f) { menu.insertBefore(ui.ears.el, ui.fold); ui.fold.insertBefore(ui.app, ui.fold.firstChild); ui.fold.insertBefore(ui.src, ui.fold.firstChild); }
    else { ui.fold.insertBefore(ui.ears.el, ui.food.nextSibling); ui.more.parentNode.insertBefore(ui.src, ui.more); ui.more.parentNode.insertBefore(ui.app, ui.more); moreOpen(false); }
    ui.more.classList.toggle("hidden", !f);
    ui.stage.classList.toggle("vz-folded", f);
  }
  function leap() {
    if (!touch() || typeof ui.world.jump !== "function") return null;
    return h("button", { type: "button", class: "vz-jump hidden", on: { pointerdown: function (e) { e.preventDefault(); ui.world.jump(); }, click: function (e) { if (!e.detail) ui.world.jump(); } } }, "Jump");
  }
  function stick() {
    if (!touch()) return null;
    var knob = h("span"), pad = h("div", { class: "vz-stick", role: "img", "aria-label": "Drag to move" }, knob), on = false;
    function set(e) {
      var r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y));
      knob.style.transform = "translate(" + Math.round(x / l * 26) + "px," + Math.round(y / l * 26) + "px)";
      ui.world.stick([x / l, y / l]);
    }
    function off() { on = false; knob.style.transform = ""; ui.world.stick(null); }
    pad.addEventListener("pointerdown", function (e) { on = true; pad.setPointerCapture(e.pointerId); set(e); e.preventDefault(); });
    pad.addEventListener("pointermove", function (e) { if (on) set(e); });
    pad.addEventListener("pointerup", off); pad.addEventListener("pointercancel", off);
    return pad;
  }
  function flat(why) {
    var img = h("img", { src: dark() ? "still-night.jpg" : "still-day.jpg", width: 1280, height: 720, alt: "Islands of folded paper in a blue sea, with small castles, tents and towers on them, a spire in the middle, three black pirate ships and a dam" });
    document.getElementById("main").replaceChildren(h("div", { class: "flat" }, img, h("p", null, why + " So here is a picture of it, and everything in it in words. " + NOTICE), h("section", null, key()), h("section", null, sources()), words()));
  }
  function open() {
    var d = made(), view = h("div", { class: "vz-view" }), tags = h("div", { class: "vz-tags", "aria-hidden": "true" }), seg = h("div", { class: "seg", role: "group", "aria-label": "Fly or walk" }), w = D.weather;
    var bubble = h("div", { class: "vz-bubble hidden", role: "group", "aria-label": "The paper trader says" }, h("p"), h("button", { type: "button", class: "vz-src" })), slip = h("div", { class: "vz-words hidden", "aria-hidden": "true" });
    ui.tip = h("div", { class: "tip hidden", role: "tooltip" }); document.body.appendChild(ui.tip);
    ui.panel = h("section", { class: "vz-panel hidden", "aria-live": "polite" });
    ui.foot = h("div", { class: "vz-foot hidden" }); ui.shop = h("div", { class: "po-shop" });
    ui.names = h("span"); ui.haps = h("span"); ui.beasts = h("span"); ui.tunes = h("span"); ui.noises = h("span"); ui.food = h("span"); ui.life = healthBar();
    var kept = po.g ? po.g.prefs() : null;
    if (kept) { ui.music = kept.music; ui.sounds = kept.sounds; ui.upside = kept.upside; ui.vol = kept.volume; }
    if (!isNum(ui.vol)) ui.vol = 1;
    ui.ears = earsBox();
    ui.world = window.SystemViz({ h: kitH, mMul: mMul, mPut: mPut, mTurn: mTurn, mLook: mLook, mLens: mLens, mFlat: mFlat, isDark: dark, moves: moves, away: function () { return false; }, tipContent: tipContent, showTip: showTip, hideTip: hideTip, hours: hours, pct: pct, px: String,
      model: "trader.bin", palette: PALETTE, pics: ["water.webp", "clouds.webp"], air: board, others: window.Live ? window.Live.world : null, knobs: function () { return ui.more ? [ui.more] : []; } });
    var him = ui.world.state.him;
    talk.foot = bubble.lastChild; talk.touch = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    bubble.addEventListener("click", function () { if (him.near) source(); });
    Object.defineProperty(him, "said", { get: function () { return him.near ? { text: speak(), until: Infinity } : null; }, set: function () {  } });
    ui.leap = leap();
    ui.stage = h("div", { class: "vz-stage", tabindex: 0, role: "application", "aria-label": "A world made of public figures. Drag to look round, W A S D to move. Everything in words has the same figures as a table." }, view, tags,
      h("div", { class: "vz-menu" }, seg, ui.names, ui.fold = h("div", { class: "vz-fold", id: "vz-fold" }, ui.app = h("span", { class: "vz-app hidden" }), ui.haps, ui.beasts, ui.food, ui.ears.el, button("Overview", function () { ui.world.overview(); }), places(), opener("key", "Key", key), opener("table", "In words", words), priv(), acOn() ? h("span", { class: "ac-menu" }, acButtons().slice(-1)) : null,
        h("div", { class: "vz-reads" }, [["sun", "Job openings", pct(w.sun.change)], ["wave", "AI task", hours(D.wave.hours)], ["balloon", D.balloon.of, ui.ant = h("b", { class: "vz-ant" }, antReads())]].map(function (r) { return button([h("span", null, r[1] + " "), r[2]], function () { if (r[0] === "balloon") visit("balloon"); else card({ t: { kind: r[0] } }); }, "vz-read"); })))),
      ui.panel, h("p", { class: "vz-say" }, NOTICE, h("span", { class: "vz-more" }, " Figures of " + day(D.taken, true) + "."), ui.market && ui.market.feed ? h("span", { class: "vz-more" }, " Share prices a day late:") : null, ui.market && ui.market.feed ? " " + CREDIT + "." : null), h("div", { class: "vz-point" }), ui.life, ui.shop, ui.foot, bubble, slip, stick(), ui.leap);
    document.getElementById("main").replaceChildren(ui.stage);
    modes(seg); add(ui.names, labels()); add(ui.haps, events()); add(ui.beasts, creatures()); add(ui.tunes, music()); add(ui.noises, sounds());
    ui.src = opener("sources", "Sources", sources);
    ui.more = h("button", { type: "button", class: "vz-more-btn hidden", "aria-expanded": "false", "aria-controls": "vz-fold", title: "Everything else over the world", on: { click: function () { moreOpen(!ui.fold.classList.contains("vz-open")); } } }, "More");
    document.getElementById("bar").replaceChildren.apply(document.getElementById("bar"), [opener("hello", "About", hello), ui.src, ui.more, acOn() ? h("span", { class: "ac-bar" }, acButtons()) : null, tnOn() ? opener("tour", tnLabel(), tnPanel) : null].filter(Boolean).concat([h("button", { type: "button", "aria-label": "Switch between day and night", title: "Day or night", on: { click: function () { document.documentElement.setAttribute("data-theme", dark() ? "light" : "dark"); ui.world.wake(); } } }, "\u25D0")]));
    ui.stage.world = ui.world;
    ui.world.state.more = signs;
    ui.world.state.onlife = health; ui.world.state.onfed = fed; ui.world.state.onate = ate; ui.world.state.onfell = poFell; ui.world.state.onpitch = pitch; ui.world.state.reading = function () { return ui.open; };
    var failed = function () { document.getElementById("bar").replaceChildren(); flat("Your browser can't draw this world: it needs WebGL."); };
    var ok = ui.world.mount(view, d, { say: say, tags: tags, bubble: bubble, words: slip, foot: foot, fail: failed, near: function () { if (reading()) shut(); else source(); }, belt: poByPad, mode: function () { modes(seg); }, watch: function () { show("sources", sources()); },
      pick: function (q) { if (q && q.t.kind === "mate") trMate(q.t); else if (q && q.t.kind === "car" && ui.world.beside()) ui.world.ride(true); else card(q); } });
    if (!ok) return;
    ui.d = d;
    ui.world.upside(ui.upside); ui.world.dress(); ui.world.wild(true); ui.world.music(ui.music); ui.world.sounds(ui.sounds); ui.world.volume(ui.vol);
    if (window.Install) window.Install.told(appSpot);
    appSpot(); earsSay(); lay();
    if (window.matchMedia) window.matchMedia(FOLD).addEventListener("change", lay);
    document.addEventListener("pointerdown", function (e) {
      if (ui.fold.classList.contains("vz-open") && !ui.fold.contains(e.target) && !ui.more.contains(e.target)) moreOpen(false);
      if (ui.ears.open && !ui.ears.el.contains(e.target)) earsOpen(false);
    }, true);
    ui.fold.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("button, a[href]");
      if (ui.folded && b && !/\bvz-(haps|wild|food)\b/.test(b.className) && !ui.ears.el.contains(b)) moreOpen(false);
    });
    ui.stage.addEventListener("focus", function (e) { if (e.target === ui.stage) { moreOpen(false); earsOpen(false); } });
    var fedKept = po.g && po.g.survival();
    ui.world.survival(!fedKept || fedKept.on); if (fedKept) { ui.world.fed(fedKept); ui.world.pause(fedKept.paused); }
    ui.food.replaceChildren(survival());
    var back = acOn() && !!po.g && window.Login.start(po.g, acTell);
    poStart();
    if (lvOn()) { ui.stage.appendChild(lvBar()); lvGo(); }
    window.addEventListener("resize", function () { ui.world.resize(); });
    if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { ui.world.wake(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && ui.fold.classList.contains("vz-open")) moreOpen(false); else if (e.key === "Escape" && ui.ears.open) earsOpen(false); else if (e.key === "Escape" && ui.open) shut();
      if (e.key === "Enter" && lvCan() && !lv.open && (e.target === document.body || e.target === ui.stage)) { e.preventDefault(); lvOpen(); }
      if (e.code === "KeyE" && him.near && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { if (reading()) shut(); else source(); }
    });
    show("hello", hello());
    if (back) { acBar(); acOpen(true); }
    ui.world.overview(true);
    var c = ui.world.state.cam;
    if (window.innerWidth > window.innerHeight) { c.x -= 16; c.y += 5; c.z += 15; c.yaw = -0.06; } else if (ui.world.state.phone) { c.x = 0; c.pitch = -0.58; }
  }
  function prices() { return fetch("prices.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  Promise.all([fetch("data.json").then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }), prices()]).then(function (got) {
    D = got[0];
    if (window.Market) { ui.market = window.Market.open({ rules: D.rules }, got[1]); po.g = window.Market.game(ui.market, window.Market.store("isles-potions"), poMay); }
    if (window.SystemViz) open(); else flat("The world's script didn't load.");
  }).catch(function (e) {
    if (window.console) console.error("the demo didn't start: " + e.message);
    document.getElementById("main").replaceChildren(h("div", { class: "flat" }, h("img", { src: "still-day.jpg", width: 1280, height: 720, alt: "A paper world" }), h("p", null, "The world didn't load. Reload the page to try again; opened as a file from a disk it can't, as it reads its figures from beside it. " + NOTICE)));
  });
})();
