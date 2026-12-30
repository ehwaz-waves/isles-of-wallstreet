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
  function out(url, text) { return h("a", { href: /^https:\/\//.test(url) ? url : "#", target: "_blank", rel: "noopener noreferrer" }, text); }
  function button(text, click, cls) { return h("button", { type: "button", class: cls, on: { click: click } }, text); }
  var MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  function day(ds, year) { var p = String(ds).split("-"); return MONTHS[p[1] - 1] + " " + Number(p[2]) + (year ? ", " + p[0] : ""); }
  function month(ds) { var p = String(ds).split("-"); return MONTHS[p[1] - 1] + " " + p[0]; }
  function pct(v, d) { return (v > 0 ? "+" : v < 0 ? "\u2212" : "") + Math.abs(v * 100).toFixed(d || 0) + "%"; }
  function part(v) { return Math.round(v * 100) + "%"; }
  function many(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }
  function hours(v) { return v < 1 ? Math.max(1, Math.round(v * 60)) + " min" : (v < 10 && v % 1 ? v.toFixed(1) : Math.round(v)) + " h"; }
  function cash(m) { var a = Math.abs(m); return "$" + (a >= 1e6 ? (a / 1e6).toFixed(2) + " trillion" : a >= 1e5 ? Math.round(a / 1000) + " billion" : a >= 1000 ? (a / 1000).toFixed(1) + " billion" : a + " million"); }
  function lower(s) { return s.charAt(0).toLowerCase() + s.slice(1); }

  var D = null, BY = {}, ISLE = {}, HOME = "book";
  function tall(c) { return isNum(c.growth) ? Math.max(5, Math.min(100, 20 + 100 * c.growth)) : null; }
  var REDDEST = 78;
  function made() {
    var names = {}, w = D.weather, b = D.balloon, k = D.dam.lake;
    D.islands.forEach(function (x) { ISLE[x.key] = x; });
    Object.keys(D.companies).forEach(function (t) {
      var c = D.companies[t];
      BY[c.name] = t;
      names[c.name] = { long: tall(c), short: isNum(c.owes) ? REDDEST * c.owes : null, d50: 0.05, build: c.kind, home: c.island === "middle" ? HOME : c.island, x: c.x, z: c.z, held: null, sideboard: false, alerts: [], flow: null, walls: null, strikes: null };
    });
    return {
      today: D.day, names: names, land: { hills: D.hills }, marks: [], lamp: null, greed: null,
      districts: D.islands.map(function (x) { return { key: x.key === "middle" ? HOME : x.key, name: x.name, x: x.x, z: x.z, r: x.r, stage: null, month: null }; }),
      market: { health: { score: w.sun.shine }, fall: { QQQ: { now: w.wave.under, low: w.wave.low } }, vix: null },
      road: { steps: D.road.steps.map(function (s) { return [s.model, s.day, s.hours]; }), months: D.road.doubles },
      swans: D.ships.map(function (s) { return { key: s.key, short: s.name, state: s.sails, ratio: s.times, asof: s.to, where: s.where, way: s.way, off: s.metres, was: s.metres_before, trail: s.track, say: s.tell }; }),
      buoys: D.buoys.map(function (q) { return { name: q.name, off: q.metres, says: q.says }; }),
      balloon: { y: b.high, was: b.high_before, change: b.share / b.month_ago - 1, trail: b.trail.map(function (q) { return { y: q.high }; }), past: [], name: "Openings that ask for AI skills", say: b.share.toFixed(1) + "%" },
      dam: { word: D.dam.word, tell: D.dam.tell, wide: D.dam.wide, kinds: D.dam.parts.map(function (p) { return { key: p.key, name: p.name }; }), lake: { y: k.high, state: k.state, mark: k.mark, flood_m: k.flood, marks: k.marks.map(function (m) { return { name: m.name, y: m.high }; }) },
        rows: D.dam.rows.map(function (r) { return { id: r.id, side: r.side, kind: r.part, weight: r.weight, at: r.at, near: r.counts }; }) },
      him: { stops: D.walk.map(function (s) { return { t: D.companies[s.at].name, kind: "walk", side: "" }; }), thoughts: D.walk.reduce(function (o, s) { o[D.companies[s.at].name] = s.thinks; return o; }, {}) }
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

  var KIND = {
    name: function (t) {
      var tk = BY[t.t], c = D.companies[tk], k = D.kinds[c.kind], isle = ISLE[c.island];
      return { title: t.t + " (" + tk + ")", rows: [{ k: "Built as", v: k.name + ": " + k.says },
          isNum(c.sales) ? { k: (c.months ? "Sales, 12 months to " : "Sales, the year to ") + day(c.to, true), v: cash(c.sales) + (isNum(c.growth) ? ", " + pct(c.growth) + " on the year before" : "") } : null,
          isNum(c.profit) ? { k: c.profit < 0 ? "Loss, the same months" : "Profit, the same months", v: cash(c.profit) } : null, isNum(c.owes) ? { k: "Owes, " + day(c.on, true), v: c.owes >= 1 ? "as much as it owns, or more" : part(c.owes) + " of what it owns" } : null],
        texts: [c.why, c.keeper && isNum(c.owes) ? "It holds other people's money, so it owes most of what it owns by nature." : null, c.yuan ? "It files in yuan, once a year: growth is in yuan, dollars are at its own filing's rate." : null, isNum(c.sales) ? "Worked out from its own reports to the SEC, the newest of " + day(c.filed, true) + "." : null],
        links: [["Its filings at the SEC", c.url]], also: [["Island: " + isle.name, "island", isle.key]] };
    },
    island: function (t) { var x = ISLE[t.d.key === HOME ? "middle" : t.d.key]; return { title: x.name, rows: [{ k: "Companies", v: Object.keys(D.companies).filter(function (q) { return D.companies[q].island === x.key; }).map(function (q) { return D.companies[q].name; }).join(", ") }], texts: [x.story], links: x.reads.map(function (r) { return [r.name, r.url]; }) }; },
    road: function (t) { var s = D.road.steps.filter(function (q) { return q.model === t.step[0]; })[0]; return { title: s.model, rows: [{ k: "Released", v: day(s.day, true) }, { k: "Work it can do", v: hours(s.hours) }], texts: ["How long a task, by a person's time, it finishes half the time. Measured by METR."], links: [["METR", s.url]] }; },
    roadahead: function () {
      var s = D.road.steps[D.road.steps.length - 1];
      return { title: "The road", rows: [{ k: "The newest step", v: hours(s.hours) + " of work: " + s.model + ", " + day(s.day, true) }].concat(D.road.next.map(function (q) { return { k: "A " + lower(q.what), v: month(q.day) + ", or " + month(q.early) + " to " + month(q.late) }; })),
        texts: ["How long a task AI can do, by a person's time, and finish half the time: 1.5 m of height for an hour, a step for each model that led.", "The dates are the pace carried on, twice as long every " + D.road.doubles + " months. They're no fact. Measured by METR."], links: [["METR", D.road.steps[0].url], ["METR on the pace", D.road.pace_url]] };
    },
    ship: function (t) {
      var s = D.ships.filter(function (q) { return q.key === t.s.key; })[0], one = isNum(s.near) ? s.near.toFixed(1) : null, was = isNum(s.week_ago) ? s.week_ago.toFixed(1) : null;
      var sails = { rising: "Rising: under full sail, guns out", steady: "As usual: under topsails", falling: "Falling: sails furled" }[isNum(s.times) ? s.sails : ""] || "No reading: grey, at anchor";
      return { title: "Pirate ship: " + s.title, rows: [{ k: "How near", v: !one ? "no reading" : s.where === "ashore" ? "on the beach since " + day(s.since) + ": " + s.landed : s.where === "gone" ? "out at sea since " + day(s.since) + ", " + one : (s.way === "in" ? "nearer: " : s.way === "out" ? "heading out: " : "as near as last week: ") + one + (was && s.way !== "still" ? ", from " + was + " a week ago" : "") },
          one ? { k: "Really happened, 90 days to " + day(s.to), v: many(s.incidents, "incident") + ", " + many(s.steps, "official step") } : null, { k: "This month's warnings", v: sails }],
        texts: [s.what, "How near: against such shocks since 2000, " + s.shocks + " in " + s.years + " years. 1 is the usual pace; at 4 she's half the way in; only a shock puts her on the beach. Not a forecast."],
        more: ["What happened, with its sources (" + s.news.length + ")", s.news.map(function (n) { return h("li", null, h("span", { class: "muted" }, day(n.day) + ": "), n.text + " ", out(n.url, n.outlet)); })], links: [] };
    },
    balloon: function () { var b = D.balloon; return { title: "The balloon: AI skills in job openings", rows: [{ k: "Share of US openings, " + day(b.day, true), v: b.share.toFixed(1) + "%" }, { k: "A month before", v: b.month_ago.toFixed(1) + "%" }, { k: "A year before", v: b.year_ago.toFixed(1) + "%" }],
      texts: ["It climbs 10 m for every doubling. The signs beside its rope are the last " + b.trail.length + " months. Indeed Hiring Lab, CC BY 4.0."], links: [["Indeed Hiring Lab's file", "https://github.com/hiring-lab/ai-tracker"]] }; },
    sun: function () { var s = D.weather.sun; return { title: "The sky: job openings", rows: [{ k: "US openings, " + day(s.day, true), v: s.index.toFixed(0) + " (February 2020 is 100)" }, { k: "Against a year before", v: pct(s.change) + ", from " + s.year_ago.toFixed(0) }], texts: ["More openings than a year ago: high sun, light paper. Fewer: low sun, dark cloud. Indeed Hiring Lab, CC BY 4.0."], links: [["Indeed Hiring Lab's file", "https://github.com/hiring-lab/job_postings_tracker"]] }; },
    wave: function () { var w = D.weather.wave; return { title: "The wave: work for software developers", rows: [{ k: "US openings, " + day(w.day, true), v: w.index.toFixed(0) + " (February 2020 is 100)" }, { k: "So the wave stands for", v: pct(w.under) }, { k: "The dashes, at the lowest", v: pct(w.low) + ", " + month(w.low_day) }],
      texts: ["The fewer openings for software developers, the higher the wave. Whether AI is the reason, this figure can't say. Indeed Hiring Lab, CC BY 4.0."], links: [["Indeed Hiring Lab's file", "https://github.com/hiring-lab/job_postings_tracker"]] }; },
    dam: function () {
      var p = D.dam, k = p.lake;
      return { title: "The dam: " + lower(p.word), rows: [{ k: "The lake", v: k.state === "whole" ? k.high.toFixed(1) + " of " + k.crest.toFixed(1) + " m" + (isNum(k.share) ? ", as cracks are " + part(k.share) + " of the weight" : "") : "broken on " + day(k.broke, true) + ": " + k.why }, { k: "Cracks, " + p.days + " days to " + day(p.to), v: p.cracks + ", weighing " + p.cracks_weigh }, { k: "Repairs", v: p.repairs + ", weighing " + p.repairs_weigh }],
        texts: ["What holds back the money lent in private and to build AI. " + p.says + ".", "From the left: " + p.parts.map(function (q) { return lower(q.name).replace(/^aI/, "AI"); }).join("; ") + ". Press a crack or a patch for its story."],
        more: ["Every crack and repair of a year (" + p.rows.length + ")", p.rows.map(crackLine)], links: [] };
    },
    crack: function (t) { return crackSays(t, "A crack"); },
    patch: function (t) { return crackSays(t, "A repair"); },
    lamp: function () { return { title: "The lamp", rows: [], texts: ["A spire with a small rat on its tip, 59 m up: more than twice as high as any company's building can be. Its light is out here, so it stands as a building and means nothing."], links: [] }; },
    studio: function () { return { title: "The big screen", rows: [], texts: ["What this world is made of, a page at a time, in the wave of folded paper that a newsroom has in the full version."], links: [], also: [["Its sources", "sources"]] }; },
    farm: function () { return { title: "The farm", rows: [], texts: ["Scenery: a house, a barn, a well and four bare fields. Come by boat."], links: [] }; },
    desk: function () { return { title: "His desk", rows: [], texts: ["Scenery: where he'd work if he worked here."], links: [] }; },
    him: function () { return { title: "The paper trader", rows: [], texts: ["A man folded from paper in a plague doctor's beaked mask. He walks from building to building and says a line at each, and what he thinks as he leaves shows over his head. The lines are written for this demo. He trades nothing here, and he can't be asked anything."], links: [] }; },
    talk: function () { return { title: "The old stones", rows: [], texts: ["Scenery: a row of stones with an observatory at one end and a crate to stand on at the other."], links: [] }; },
    car: function () { return { title: "Your boat on wheels", rows: [], texts: ["Folded paper, with wheels that paddle: it goes on land and on water. Walk up to it to get in, or press Ride anywhere and it unfolds under you."], links: [] }; },
    land: function () { return { title: "The land", rows: [], texts: ["Scenery: it means nothing, and no number moves it."], links: [] }; },
    sea: function () { return { title: "The sea", rows: [], texts: ["A light chop that means nothing here. The wave on the horizon does."], links: [] }; }
  };
  KIND.side = KIND.talk;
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

  var ui = { stage: null, world: null, panel: null, open: "", was: null, tip: null, foot: null, leap: null, names: null, bare: false };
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
  function opener(key, label, make) { return h("button", { type: "button", "data-panel": key, "aria-expanded": "false", on: { click: function () { show(key, make()); } } }, label); }
  function card(q) {
    var s = q && say(q.t, q.at);
    if (!s) { if (ui.open === "card") show("", null); return; }
    show("card", h("div", null, h("h2", null, s.title), s.rows.length ? rowsOf(s.rows) : null, s.texts.map(function (x) { return h("p", { class: "small" }, x); }), s.more ? h("details", null, h("summary", null, s.more[0]), h("ul", { class: "list" }, s.more[1])) : null,
      h("div", { class: "vz-links" }, s.links.map(function (l) { return out(l[1], l[0] + " \u2197"); }), (s.also || []).map(function (l) { return button(l[0], function () { if (l[1] === "sources") show("sources", sources()); else visit(l[1], l[2] === "middle" ? HOME : l[2]); }); }),
        /^(sun|wave)$/.test(q.t.kind) ? null : button(/^(sea|land)$/.test(q.t.kind) ? "Go here" : q.t.kind === "him" ? "Go to him" : "Go to it", function () { ui.world.go(q); }),
        q.t.kind === "car" && !ui.world.state.fly ? button("Get in", function () { show("", null); ui.world.ride(true); ui.stage.focus({ preventScroll: true }); }, "first") : null)));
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
  function hello() {
    var spots = [["The road", "road"], ["A pirate ship", "ship", D.ships[0].key], ["The dam", "dam"], ["The paper trader", "him"], ["The tallest", "name", most("growth")], ["The balloon", "balloon"]];
    return h("div", null, h("h2", null, "What is this?"), h("p", { class: "lead" }, "A world drawn in pen on old paper, made of figures anyone can look up. Every building is a company, every island a story about AI and money."),
      h("p", null, h("b", null, "Tall: "), "its sales grew. ", h("b", null, "Red: "), "it owes a lot. ", h("b", null, "Tents to fortress: "), "how sturdy it is."),
      h("p", null, "Drag to look round, scroll or pinch to go in and out. Press a thing for its card, twice to go there."),
      h("div", { class: "chips" }, button("Walk around", function () { show("", null); ui.world.mode(false); ui.stage.focus({ preventScroll: true }); }, "first"), button("How to read it", function () { show("key", key()); })),
      h("p", { class: "small muted spots" }, "Or go straight to:"), h("div", { class: "chips spots" }, spots.map(function (s) { return button(s[0], function () { visit(s[1], s[2]); }); })),
      h("p", { class: "small muted" }, NOTICE + " Figures taken " + day(D.taken, true) + ", each with its source."));
  }
  function most(k) { var best = null; Object.keys(D.companies).forEach(function (t) { var c = D.companies[t]; if (isNum(c[k]) && (!best || c[k] > best[k])) best = c; }); return best.name; }
  function key() {
    return h("div", null, h("h2", null, "How to read it"), h("dl", { class: "vz-key" }, D.key.map(function (k) { return [h("dt", null, h("span", { class: "vz-k vz-k-" + k.mark, "aria-hidden": "true" }), k.name), h("dd", null, k.here, k.full ? h("i", null, "In the full version: " + k.full + ".") : null)]; })),
      h("h3", null, "Getting about"), h("p", { class: "small" }, "W A S D or the arrows move you, R and F go up and down, Shift hurries and Space jumps. On foot, Q unfolds the boat on wheels and folds it up again, and V looks through your own eyes. On a phone, the ring in the corner walks and the round button jumps. Labels off: walk up to a thing to see what it is."),
      h("p", { class: "small muted" }, "The full version is private and lives on prices that may not be passed on. This one is made of free public figures alone."));
  }
  function sources() {
    return h("div", null, h("h2", null, "Sources"), h("p", { class: "small" }, "Figures taken " + day(D.taken, true) + ". The ships' and the dam's lists were last searched on " + day(D.searched, true) + ". " + NOTICE),
      h("ul", { class: "list" }, D.sources.map(function (s) { return h("li", null, h("b", null, s.url ? out(s.url, s.name + " \u2197") : s.name), h("div", null, s.what + "."), h("div", { class: "muted" }, s.terms)); })),
      h("p", { class: "small muted" }, "CC BY 4.0 asks for a credit and lets the work be shown and changed: the figures here are rounded, and turned into heights, a sky and a wave. No company named here has anything to do with this page. No cookie, no counter, no account: it asks nobody but its own folder for anything."));
  }
  function table(cols, rows) { return h("div", { class: "tbl" }, h("table", null, h("thead", null, h("tr", null, cols.map(function (c) { return h("th", { class: c[2] ? "num" : null, scope: "col" }, c[0]); }))), h("tbody", null, rows.map(function (r) { return h("tr", null, cols.map(function (c) { return h("td", { class: c[2] ? "num" : null }, c[1](r)); })); })))); }
  function words() {
    var names = Object.keys(D.companies).sort(function (a, b) { return (D.companies[b].growth === null ? -9 : D.companies[b].growth) - (D.companies[a].growth === null ? -9 : D.companies[a].growth); });
    return h("div", null, h("h2", null, "Everything in it"), h("p", { class: "small" }, NOTICE + " Figures taken " + day(D.taken, true) + "."),
      h("section", null, h("h2", null, "The companies"), h("p", { class: "small" }, "Growth is how tall it stands. What it owes, as a part of all that it owns, is how red it is."), table([["Company", function (t) { return D.companies[t].name; }], ["Growth", function (t) { var c = D.companies[t]; return isNum(c.growth) ? pct(c.growth) : "\u2013"; }, true],
        ["Owes", function (t) { var c = D.companies[t]; return isNum(c.owes) ? part(c.owes) : "\u2013"; }, true], ["Sales, a year", function (t) { var c = D.companies[t]; return isNum(c.sales) ? cash(c.sales) : "\u2013"; }, true], ["Built as", function (t) { return D.kinds[D.companies[t].kind].name; }],
        ["Island", function (t) { return ISLE[D.companies[t].island].name; }], ["To", function (t) { var c = D.companies[t]; return c.to ? h("span", { class: "nowrap" }, day(c.to, true)) : "\u2013"; }], ["Source", function (t) { return out(D.companies[t].url, "SEC"); }]], names)),
      h("section", null, h("h2", null, "The islands"), h("ul", { class: "list" }, D.islands.map(function (x) { return h("li", null, h("b", null, x.name + ". "), x.story + " ", x.reads.map(function (r, i) { return [i ? "; " : "", out(r.url, r.name)]; })); }))),
      h("section", null, h("h2", null, "The road"), table([["Model", function (s) { return out(s.url, s.model); }], ["Released", function (s) { return day(s.day, true); }], ["Work it can do", function (s) { return hours(s.hours); }, true]], D.road.steps.slice().reverse())),
      D.ships.map(function (s) { var c = say({ kind: "ship", s: { key: s.key } }); return h("section", null, h("h2", null, c.title), rowsOf(c.rows), c.texts.map(function (x) { return h("p", { class: "small" }, x); }), h("details", null, h("summary", null, c.more[0]), h("ul", { class: "list" }, c.more[1]))); }),
      (function () { var c = say({ kind: "dam" }); return h("section", null, h("h2", null, c.title), rowsOf(c.rows), c.texts.slice(0, 1).map(function (x) { return h("p", { class: "small" }, x); }), h("p", { class: "small muted" }, "Weights: " + D.dam.scale.map(function (q) { return q.weight + ", " + q.means; }).join(". ") + ". " + D.dam.times + " times as much on one side makes it cracking or healing."), table([["Part, last " + D.dam.days + " days", function (q) { return q.name; }], ["Cracks", function (q) { return q.cracks; }, true], ["Repairs", function (q) { return q.repairs; }, true]], D.dam.parts), h("details", null, h("summary", null, c.more[0]), h("ul", { class: "list" }, c.more[1]))); })(),
      ["sun", "wave", "balloon"].map(function (k) { var c = say({ kind: k }); return h("section", null, h("h2", null, c.title), rowsOf(c.rows), c.texts.map(function (x) { return h("p", { class: "small" }, x); })); }));
  }

  function board(ctx, w, hh) {
    var fast = Object.keys(D.companies).map(function (t) { return D.companies[t]; }).filter(function (c) { return isNum(c.growth) && c.sales > 1000; }).sort(function (a, b) { return b.growth - a.growth; }).slice(0, 4), s = D.weather;
    var pages = [
      ["A paper world", "of public figures", ["Every building is a company,", "every island a story about AI and money.", NOTICE]],
      ["The road", hours(D.road.steps[D.road.steps.length - 1].hours) + " of work", ["That's how long a task " + D.road.steps[D.road.steps.length - 1].model + " can do.", "Twice as long every " + D.road.doubles + " months, by METR."]],
      ["Pirate ships", "how near?"].concat([D.ships.map(function (q) { return q.name + "   " + q.tell; })]),
      ["The dam", D.dam.word.toLowerCase(), [D.dam.says + ".", many(D.dam.cracks, "crack") + " and " + many(D.dam.repairs, "repair") + " in " + D.dam.days + " days."]],
      ["Sales grew most", "over $1 billion a year"].concat([fast.map(function (c) { return c.name + "   " + pct(c.growth); })]),
      ["Job openings", "in the US, on Indeed", ["All of them   " + pct(s.sun.change) + " on the year", "Software developers   " + pct(s.wave.under) + " since 2020", "Ask for AI skills   " + D.balloon.share.toFixed(1) + "%"]],
      ["Sources", "taken " + day(D.taken, true), ["SEC EDGAR. METR, CC BY 4.0.", "Indeed Hiring Lab, CC BY 4.0.", "News reports, each with its link."]]];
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
  function foot(q) {
    ui.foot.classList.toggle("hidden", !q.foot);
    if (ui.leap) ui.leap.classList.toggle("hidden", !q.foot || q.riding);
    ui.foot.replaceChildren(h("button", { type: "button", class: q.beside ? "vz-in" : null, title: "Your boat on wheels, for land and water (Q)", on: { click: function () { ui.world.ride(!q.riding); ui.stage.focus({ preventScroll: true }); } } }, q.riding ? "Get out" : q.beside ? "Get in" : "Ride"),
      h("button", { type: "button", "aria-pressed": q.eyes ? "true" : "false", title: "See it as you would from there (V)", on: { click: function () { ui.world.eyes(!q.eyes); } } }, "Your eyes"));
  }
  function places() {
    var s = h("select", { "aria-label": "Go to" }, h("option", { value: "" }, "Go to\u2026"));
    function group(label, list) { s.appendChild(h("optgroup", { label: label }, list.map(function (x) { return h("option", { value: x[0] + ":" + (x[2] || "") }, x[1]); }))); }
    group("Landmarks", [["road", "The road"], ["dam", "The dam"], ["balloon", "The balloon"], ["lamp", "The lamp"], ["studio", "The big screen"], ["him", "The paper trader"], ["farm", "The farm"]]);
    group("Pirate ships", D.ships.map(function (q) { return ["ship", q.name, q.key]; }));
    group("Islands", D.islands.map(function (x) { return ["island", x.name, x.key === "middle" ? HOME : x.key]; }));
    group("Companies", Object.keys(BY).sort(function (a, b) { return a.localeCompare(b); }).map(function (n) { return ["name", n, n]; }));
    s.addEventListener("change", function () { var i = s.value.indexOf(":"), a = s.value.slice(0, i), b = s.value.slice(i + 1); s.value = ""; if (a) visit(a, b); ui.stage.focus({ preventScroll: true }); });
    return s;
  }
  function touch() { return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches); }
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
    var bubble = h("div", { class: "vz-bubble hidden", "aria-hidden": "true" }, h("p"), h("p", { class: "small muted" }, "Written for this demo")), slip = h("div", { class: "vz-words hidden", "aria-hidden": "true" });
    ui.tip = h("div", { class: "tip hidden", role: "tooltip" }); document.body.appendChild(ui.tip);
    ui.panel = h("section", { class: "vz-panel hidden", "aria-live": "polite" });
    ui.foot = h("div", { class: "vz-foot hidden" });
    ui.names = h("span");
    ui.world = window.SystemViz({ h: kitH, mMul: mMul, mPut: mPut, mTurn: mTurn, mLook: mLook, mLens: mLens, mFlat: mFlat, isDark: dark, moves: moves, away: function () { return false; }, tipContent: tipContent, showTip: showTip, hideTip: hideTip, hours: hours, pct: pct, px: String,
      model: "trader.bin", palette: PALETTE, pics: ["water.webp", "clouds.webp"], air: board });
    var lines = {}, him = ui.world.state.him;
    D.walk.forEach(function (s) { lines[D.companies[s.at].name] = s.says; });
    Object.defineProperty(him, "said", { get: function () { return him.near ? { text: lines[him.at || him.by] || "Walk with me. I say a line at every stop.", until: Infinity } : null; }, set: function () {  } });
    ui.leap = leap();
    ui.stage = h("div", { class: "vz-stage", tabindex: 0, role: "application", "aria-label": "A world made of public figures. Drag to look round, W A S D to move. Everything in words has the same figures as a table." }, view, tags,
      h("div", { class: "vz-menu" }, seg, ui.names, button("Overview", function () { ui.world.overview(); }), places(), opener("key", "Key", key), opener("table", "In words", words)),
      h("div", { class: "vz-reads" }, [["sun", "Job openings", pct(w.sun.change)], ["wave", "Developers", pct(w.wave.under)], ["balloon", "AI skills", D.balloon.share.toFixed(1) + "%"]].map(function (r) { return button([h("span", null, r[1] + " "), r[2]], function () { if (r[0] === "balloon") visit("balloon"); else card({ t: { kind: r[0] } }); }, "vz-read"); })),
      ui.panel, h("p", { class: "vz-say" }, NOTICE + " Figures of " + day(D.taken, true) + "."), h("div", { class: "vz-point" }), ui.foot, bubble, slip, stick(), ui.leap);
    document.getElementById("main").replaceChildren(ui.stage);
    modes(seg); add(ui.names, labels());
    document.getElementById("bar").replaceChildren(opener("hello", "About", hello), opener("sources", "Sources", sources), h("button", { type: "button", "aria-label": "Switch between day and night", title: "Day or night", on: { click: function () { document.documentElement.setAttribute("data-theme", dark() ? "light" : "dark"); ui.world.wake(); } } }, "\u25D0"));
    ui.stage.world = ui.world;
    ui.world.state.more = signs;
    var failed = function () { document.getElementById("bar").replaceChildren(); flat("Your browser can't draw this world: it needs WebGL."); };
    var ok = ui.world.mount(view, d, { say: say, tags: tags, bubble: bubble, words: slip, foot: foot, fail: failed, mode: function () { modes(seg); }, watch: function () { show("sources", sources()); },
      pick: function (q) { if (q && q.t.kind === "car" && ui.world.beside()) ui.world.ride(true); else card(q); } });
    if (!ok) return;
    window.addEventListener("resize", function () { ui.world.resize(); });
    if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { ui.world.wake(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && ui.open) shut(); });
    show("hello", hello());
    ui.world.overview(true);
    var c = ui.world.state.cam;
    if (window.innerWidth > window.innerHeight) { c.x -= 16; c.y += 5; c.z += 15; c.yaw = -0.06; } else if (ui.world.state.phone) { c.x = 0; c.pitch = -0.58; }
  }
  fetch("data.json").then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(function (d) {
    D = d;
    if (window.SystemViz) open(); else flat("The world's script didn't load.");
  }).catch(function (e) {
    if (window.console) console.error("the demo didn't start: " + e.message);
    document.getElementById("main").replaceChildren(h("div", { class: "flat" }, h("img", { src: "still-day.jpg", width: 1280, height: 720, alt: "A paper world" }), h("p", null, "The world didn't load. Reload the page to try again; opened as a file from a disk it can't, as it reads its figures from beside it. " + NOTICE)));
  });
})();
