"use strict";
(function () {
  var TZ = "America/New_York";
  var SVGNS = "http://www.w3.org/2000/svg";
  var MINUS = "\u2212";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var TICKER_RE = /^[A-Z][A-Z0-9.]{0,9}$/;
  var main = document.getElementById("main");
  var tipEl = document.getElementById("tip");
  var freshEl = document.getElementById("fresh");
  var jumpEl = document.getElementById("jump");
  var PUBLIC_VIEW = document.documentElement.classList.contains("public");
  var PUBLIC_ROUTES = ["singularity", "world", "crash"];
  var PUBLIC_API = { "/api/singularity": "singularity.json", "/api/crash": "crash.json", "/api/public/world": "world.json" };
  var ui = {
    tables: {}, openCats: {}, open: {}, flowMode: "cp", flowBin: 1, heatMode: "net", insAll: false, warnAll: false, newsMore: 40,
    tnewsMore: 12, insMore: 30, holdSort: { key: "score", dir: -1 }, macroView: "", tickerSession: {},
    news: { ticker: "", dir: "", mat: "0", days: "3" }, flow: { session: "", dir: "", ticker: "", score: "0" },
    alerts: { kind: "", ticker: "", dir: "", sev: "1" },
    leaps: { days: 1, bucket: "", ticker: "", side: "", min: "50000", more: false, allNames: false },
    scan: { state: "", sort: "score" }, walls: { on: true, by: "gamma", exp: "near" }, waves: { on: false, alt: false }, wavesAt: null
  };
  try {
    var saved = JSON.parse(localStorage.getItem("ui") || "{}");
    if (saved && typeof saved.tables === "object" && saved.tables) ui.tables = saved.tables;
    if (saved && typeof saved.open === "object" && saved.open) ui.open = saved.open;
  } catch (e) {  }
  function saveUi() {
    try { localStorage.setItem("ui", JSON.stringify({ tables: ui.tables, open: ui.open })); } catch (e) { return; }
  }
  function setProps(el, props) {
    if (!props) return;
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "class") el.setAttribute("class", v);
      else if (k === "text") el.textContent = v;
      else if (k === "on") Object.keys(v).forEach(function (ev) { el.addEventListener(ev, v[ev]); });
      else if (k === "href") el.setAttribute("href", safeHref(v));
      else el.setAttribute(k, v === true ? "" : String(v));
    });
  }
  function add(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { for (var i = 0; i < c.length; i++) add(el, c[i]); return; }
    el.appendChild(typeof c === "object" && c.nodeType ? c : document.createTextNode(String(c)));
  }
  function h(tag, props) {
    var el = document.createElement(tag);
    setProps(el, props);
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function sv(tag, props) {
    var el = document.createElementNS(SVGNS, tag);
    setProps(el, props);
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function safeHref(u) {
    u = String(u || "");
    if (u.charAt(0) === "#") return u;
    try {
      var p = new URL(u, location.href);
      if (p.protocol === "https:" || p.protocol === "http:") return p.href;
    } catch (e) {  }
    return "#";
  }
  function ext(url, text, cls) { return h("a", { href: url, target: "_blank", rel: "noopener noreferrer", class: cls }, text); }
  function storyLink(n, cls) {
    if (!n.id) return n.url ? ext(n.url, n.title, cls) : h("span", { class: cls }, n.title);
    var out = n.url ? ext(n.url, "↗", "story-out") : null;
    if (out) { out.title = "Straight to the publisher"; out.setAttribute("aria-label", "Read it at the publisher: " + n.title); }
    return h("span", { class: "story-link" }, h("a", { href: "#/story/" + encodeURIComponent(n.id), class: cls }, n.title), out);
  }
  var F = {
    time: new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }),
    dayTime: new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
    dayET: new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }),
    hourET: new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hourCycle: "h23" }),
    hmET: new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "numeric", hourCycle: "h23" }),
    partsET: new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }),
    dUTC: new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" }),
    dUTCshort: new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" })
  };
  function ms(v) { return typeof v === "number" ? v : Date.parse(v); }
  function isNum(v) { return typeof v === "number" && isFinite(v); }
  function dayMs(ds) { return Date.parse(String(ds).slice(0, 10) + "T00:00:00Z"); }
  function dayLabel(ds, withYear) { return ds ? (withYear ? F.dUTC : F.dUTCshort).format(new Date(dayMs(ds))) : "–"; }
  function sgn(v) { return v > 0 ? "+" : v < 0 ? MINUS : ""; }
  function trimZ(s) { return s.indexOf(".") >= 0 ? s.replace(/\.?0+$/, "") : s; }
  function abbr(a) {
    if (a >= 1e12) return trimZ((a / 1e12).toFixed(2)) + "T";
    if (a >= 1e9) return trimZ((a / 1e9).toFixed(a >= 1e10 ? 1 : 2)) + "B";
    if (a >= 1e6) return trimZ((a / 1e6).toFixed(a >= 1e7 ? 1 : 2)) + "M";
    if (a >= 1e3) return trimZ((a / 1e3).toFixed(a >= 1e4 ? 0 : 1)) + "K";
    return trimZ(a.toFixed(a >= 100 ? 0 : a >= 10 ? 1 : 2));
  }
  function money(v) { return isNum(v) ? (v < 0 ? MINUS : "") + "$" + abbr(Math.abs(v)) : "–"; }
  function smoney(v) { return isNum(v) ? sgn(v) + "$" + abbr(Math.abs(v)) : "–"; }
  function pct(v, d) { return isNum(v) ? sgn(v) + Math.abs(v * 100).toFixed(d === undefined ? 1 : d) + "%" : "–"; }
  function px(v) { return isNum(v) ? "$" + (v >= 1000 ? Math.round(v).toLocaleString("en-US") : v.toFixed(2)) : "–"; }
  function fx(v, d) { return isNum(v) ? (v < 0 ? MINUS : "") + Math.abs(v).toFixed(d === undefined ? 2 : d) : "–"; }
  function s2(v) { return isNum(v) ? sgn(v) + Math.abs(v).toFixed(2) : "–"; }
  function axisNum(v) { return (v < 0 ? MINUS : "") + abbr(Math.abs(v)); }
  function cap(s) { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }
  function rd(v) { return Math.round(v * 10) / 10; }
  function api(path, opts) {
    opts = opts || {};
    var init = { credentials: "same-origin", headers: {} };
    if (opts.method) { init.method = opts.method; init.headers["X-Requested-With"] = "fetch"; }
    if (opts.body !== undefined) { init.headers["Content-Type"] = "application/json"; init.body = JSON.stringify(opts.body); }
    if (PUBLIC_VIEW) path = PUBLIC_API[path] || path;
    return fetch(path, init).then(function (r) {
      if (r.status === 401) { if (!PUBLIC_VIEW) location.replace("/"); throw new Error("Signed out"); }
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error((j && j.error) || "HTTP " + r.status); e.status = r.status; throw e; }
        return j;
      });
    });
  }
  function placeTip(x, y) {
    var r = tipEl.getBoundingClientRect();
    var left = x + 14, top = y + 14;
    if (left + r.width > window.innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > window.innerHeight - 8) top = y - r.height - 14;
    tipEl.style.left = Math.max(8, left) + "px";
    tipEl.style.top = Math.max(8, top) + "px";
  }
  function showTip(content, ev) {
    tipEl.replaceChildren(content);
    tipEl.classList.remove("hidden");
    placeTip(ev.clientX, ev.clientY);
  }
  function hideTip() { tipEl.classList.add("hidden"); }
  function tipContent(title, rows, texts) {
    var d = h("div");
    if (title) d.appendChild(h("div", { class: "tt" }, title));
    (rows || []).forEach(function (r) {
      d.appendChild(h("div", { class: "tr" },
        h("span", { class: "k" }, r.sw ? h("span", { class: "lg-sw " + (r.shape || "box") + " " + r.sw }) : null, r.k),
        h("span", { class: "v" }, r.v)));
    });
    [].concat(texts || []).forEach(function (t) { if (t) d.appendChild(h("div", { class: "tx" }, t)); });
    return d;
  }
  function toast(msg) {
    var t = h("div", { class: "toast", role: "status" }, msg);
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 5000);
  }
  function linear(d0, d1, r0, r1) {
    var k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
    function f(v) { return r0 + (v - d0) * k; }
    f.inv = function (p) { return k ? d0 + (p - r0) / k : d0; };
    return f;
  }
  function niceTicks(lo, hi, n) {
    if (lo === hi) { lo -= 1; hi += 1; }
    var raw = (hi - lo) / Math.max(1, n);
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var f = raw / mag;
    var st = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
    var a = Math.floor(lo / st + 1e-9) * st, b = Math.ceil(hi / st - 1e-9) * st;
    var out = [];
    for (var k = 0; a + k * st <= b + st * 1e-6 && k < 50; k++) out.push(parseFloat((a + k * st).toPrecision(12)));
    return { ticks: out, lo: a, hi: b };
  }
  function numTicks(lo, hi, width) {
    return niceTicks(lo, hi, Math.max(2, Math.floor(width / 80))).ticks
      .filter(function (v) { return v >= lo && v <= hi; })
      .map(function (v) { return { v: v, label: axisNum(v) }; });
  }
  function timeTicks(lo, hi, width) {
    var maxN = Math.max(2, Math.floor(width / 72)), DAY = 864e5, span = hi - lo, out = [];
    if (span / DAY <= maxN * 10) {
      var sd = [1, 2, 7, 14].filter(function (s) { return span / (s * DAY) <= maxN; })[0] || 14;
      var t = Math.ceil(lo / DAY) * DAY;
      if (sd >= 7) while (new Date(t).getUTCDay() !== 1) t += DAY;
      for (; t <= hi; t += sd * DAY) out.push({ v: t, label: F.dUTCshort.format(new Date(t)) });
      return out;
    }
    var months = [1, 2, 3, 6, 12, 24, 60, 120].filter(function (m) { return span / (m * 30.44 * DAY) <= maxN; })[0] || 120;
    var d = new Date(lo), y = d.getUTCFullYear(), m = d.getUTCMonth();
    for (var guard = 0; guard < 2000; guard++) {
      var tt = Date.UTC(y, m, 1);
      if (tt > hi) break;
      if (tt >= lo) {
        var ok = months < 12 ? (y * 12 + m) % months === 0 : m === 0 && y % (months / 12) === 0;
        if (ok) out.push({ v: tt, label: m === 0 ? String(y) : MONTHS[m] });
      }
      m++;
      if (m > 11) { m = 0; y++; }
    }
    return out;
  }
  function nearest(points, x) {
    var lo = 0, hi = points.length - 1;
    if (hi < 0) return -1;
    while (hi - lo > 1) {
      var mid = (lo + hi) >> 1;
      if (points[mid][0] < x) lo = mid; else hi = mid;
    }
    return Math.abs(points[lo][0] - x) <= Math.abs(points[hi][0] - x) ? lo : hi;
  }
  function linePath(points, xs, ys) {
    var d = "", pen = false;
    for (var i = 0; i < points.length; i++) {
      var p = points[i];
      if (!isNum(p[1])) { pen = false; continue; }
      d += (pen ? "L" : "M") + rd(xs(p[0])) + "," + rd(ys(p[1]));
      pen = true;
    }
    return d;
  }
  function areaPath(points, xs, ys, base) {
    var d = "", seg = [];
    function flush() {
      if (seg.length > 1) {
        d += "M" + rd(xs(seg[0][0])) + "," + rd(base);
        seg.forEach(function (p) { d += "L" + rd(xs(p[0])) + "," + rd(ys(p[1])); });
        d += "L" + rd(xs(seg[seg.length - 1][0])) + "," + rd(base) + "Z";
      }
      seg = [];
    }
    points.forEach(function (p) { if (isNum(p[1])) seg.push(p); else flush(); });
    flush();
    return d;
  }
  function barPath(x, base, yv, w) {
    var up = yv < base, hgt = Math.abs(base - yv);
    if (hgt < 1) { hgt = 1; yv = up ? base - 1 : base + 1; }
    var r = w >= 6 ? Math.min(4, w / 2, hgt) : 0, x1 = x + w;
    if (!r) return "M" + rd(x) + "," + rd(base) + "V" + rd(yv) + "H" + rd(x1) + "V" + rd(base) + "Z";
    var e = up ? yv + r : yv - r;
    return "M" + rd(x) + "," + rd(base) + "V" + rd(e) + "Q" + rd(x) + "," + rd(yv) + " " + rd(x + r) + "," + rd(yv) +
      "H" + rd(x1 - r) + "Q" + rd(x1) + "," + rd(yv) + " " + rd(x1) + "," + rd(e) + "V" + rd(base) + "Z";
  }
  function triPath(x, y, s, up) {
    return up ? "M" + rd(x) + "," + rd(y - s) + "L" + rd(x + s) + "," + rd(y + s * 0.8) + "L" + rd(x - s) + "," + rd(y + s * 0.8) + "Z"
      : "M" + rd(x) + "," + rd(y + s) + "L" + rd(x + s) + "," + rd(y - s * 0.8) + "L" + rd(x - s) + "," + rd(y - s * 0.8) + "Z";
  }
  function makeGroup(cfg) {
    var g = { plots: [] };
    g.move = function (xv, ev) {
      var sx = cfg.snap ? cfg.snap(xv) : xv;
      if (sx === null || sx === undefined) { g.leave(); return; }
      g.plots.forEach(function (p) { p.setCursor(sx); });
      showTip(tipContent(cfg.title(sx), cfg.rows(sx), cfg.texts ? cfg.texts(sx) : null), ev);
    };
    g.leave = function () { g.plots.forEach(function (p) { p.clearCursor(); }); hideTip(); };
    return g;
  }
  function seriesGroup(o) {
    var all = (o.series || []).map(function (s) { return { s: s, shape: "" }; })
      .concat((o.bars || []).map(function (s) { return { s: s, shape: "box" }; }))
      .filter(function (x) { return !x.s.noTip; });
    all = all.filter(function (x) { return !x.s.some; }).concat(all.filter(function (x) { return x.s.some; }));
    var ref = all[0] ? all[0].s.points : [];
    return makeGroup({
      snap: function (x) { var i = nearest(ref, x); return i < 0 ? null : ref[i][0]; },
      title: function (x) { return o.xFmt ? o.xFmt(x) : String(x); },
      rows: function (x) {
        return all.map(function (a) {
          var s = a.s, i = nearest(s.points, x), p = i >= 0 ? s.points[i] : null;
          var ok = p && isNum(p[1]) && (o.tipTol === undefined || Math.abs(p[0] - x) <= o.tipTol);
          var v = ok ? (s.neg ? -p[1] : p[1]) : null;
          return v === null && s.some ? null : { k: s.name, v: v === null ? "–" : (s.fmt || o.tipFmt || o.yFmt || axisNum)(v), sw: s.sw, shape: a.shape };
        }).filter(Boolean);
      }
    });
  }
  function plot(el, width, o) {
    var M = { l: 54, r: 14, t: 10, b: 24 };
    if (o.margin) Object.keys(o.margin).forEach(function (k) { M[k] = o.margin[k]; });
    if (o.xLabels === false && !o.margin) M.b = 6;
    var W = Math.max(80, Math.floor(width)), H = o.height || 200;
    var pl = M.l, pr = W - M.r, pt = M.t, pb = H - M.b;
    var series = o.series || [], bars = o.bars || [];
    var all = series.concat(bars);
    var xd = o.xDomain ? o.xDomain.slice() : null;
    if (!xd) {
      var a = Infinity, b = -Infinity;
      all.forEach(function (s) { s.points.forEach(function (p) { if (p[0] < a) a = p[0]; if (p[0] > b) b = p[0]; }); });
      if (!isFinite(a)) { a = 0; b = 1; }
      if (bars.length) { var hs = (o.barStep || 1) / 2; a -= hs; b += hs; }
      else if (a === b) { a -= 1; b += 1; }
      xd = [a, b];
    }
    var xs = linear(xd[0], xd[1], pl, pr);
    var bw = bars.length ? Math.max(1, Math.min(24, Math.abs(xs(xd[0] + (o.barStep || 1)) - xs(xd[0])) * 0.8)) : 0;
    var lo = Infinity, hi = -Infinity;
    function see(v) { if (isNum(v)) { if (v < lo) lo = v; if (v > hi) hi = v; } }
    series.forEach(function (s) { s.points.forEach(function (p) { if (p[0] >= xd[0] && p[0] <= xd[1]) see(p[1]); }); });
    var sums = {}, topOf = {};
    bars.forEach(function (s, k) { s.points.forEach(function (p) {
      if (o.stack && isNum(p[1])) { sums[p[0]] = (sums[p[0]] || 0) + p[1]; if (p[1]) topOf[p[0]] = k; }
      see(o.stack ? sums[p[0]] : p[1]);
    }); });
    (o.refs || []).forEach(function (r) { if (r.fit !== false) see(r.y); });
    (o.markers || []).forEach(function (m) { see(m.y); });
    (o.see || []).forEach(see);
    if (o.yZero || bars.length) see(0);
    var y0, y1, yt, nTicks = o.yTickN || Math.max(2, Math.round((pb - pt) / 34));
    if (o.yFixed) {
      y0 = o.yFixed[0]; y1 = o.yFixed[1];
      yt = niceTicks(y0, y1, nTicks).ticks.filter(function (v) { return v >= y0 && v <= y1; });
    } else {
      if (!isFinite(lo)) { lo = 0; hi = 1; }
      if (lo === hi) { var pd = Math.abs(lo) * 0.05 || 1; lo -= pd; hi += pd; }
      var nt = niceTicks(lo, hi, nTicks);
      y0 = nt.lo; y1 = nt.hi; yt = nt.ticks;
    }
    var ys = linear(y0, y1, pb, pt);
    var yfmt = o.yFmt || axisNum, ydec = 0;
    while (ydec < 4 && yt.some(function (v) { var k = v * Math.pow(10, ydec); return Math.abs(k - Math.round(k)) > 1e-6; })) ydec++;
    var svg = sv("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": o.aria || "chart" });
    if (o.yLabels !== false) {
      yt.forEach(function (v) {
        var y = rd(ys(v));
        svg.appendChild(sv("line", { class: "ax-grid", x1: pl, x2: pr, y1: y, y2: y }));
        svg.appendChild(sv("text", { class: "ax-text", x: pl - 6, y: y + 4, "text-anchor": "end" }, yfmt(v, ydec)));
      });
    }
    (o.bands || []).forEach(function (bd) {
      var x0 = Math.max(pl, xs(bd[0])), x1 = Math.min(pr, xs(bd[1]));
      if (x1 > x0) svg.appendChild(sv("rect", { class: "gap-band", x: rd(x0), y: pt, width: rd(Math.max(1, x1 - x0)), height: pb - pt }));
    });
    if (y0 < 0 && y1 > 0) svg.appendChild(sv("line", { class: "ax-zero", x1: pl, x2: pr, y1: rd(ys(0)), y2: rd(ys(0)) }));
    svg.appendChild(sv("line", { class: "ax-line", x1: pl, x2: pr, y1: pb, y2: pb }));
    if (o.xLabels !== false) {
      (o.xTicks || numTicks)(xd[0], xd[1], pr - pl).forEach(function (t) {
        var x = xs(t.v);
        if (x < pl - 0.5 || x > pr + 0.5) return;
        svg.appendChild(sv("line", { class: "ax-line", x1: rd(x), x2: rd(x), y1: pb, y2: pb + 4 }));
        var est = t.label.length * 6.2, anchor = "middle";
        if (x - est / 2 < 0) anchor = "start"; else if (x + est / 2 > W) anchor = "end";
        svg.appendChild(sv("text", { class: "ax-text", x: rd(x), y: pb + 16, "text-anchor": anchor }, t.label));
      });
    }
    var outLabs = [];
    (o.refs || []).forEach(function (r) {
      if (!isNum(r.y) || r.y < y0 || r.y > y1) return;
      var y = rd(ys(r.y));
      svg.appendChild(sv("line", { class: "ref-line", x1: pl, x2: r.out ? pr + 3 : pr, y1: y, y2: y }));
      if (!r.label) return;
      if (r.out) outLabs.push({ y: y + 4, t: r.label });
      else svg.appendChild(sv("text", { class: "ref-text", x: r.left ? pl + 4 : pr - 4, y: y - 4, "text-anchor": r.left ? "start" : "end" }, r.label));
    });
    outLabs.sort(function (p, q) { return p.y - q.y; });
    for (var oi = 1; oi < outLabs.length; oi++) if (outLabs[oi].y - outLabs[oi - 1].y < 12) outLabs[oi].y = outLabs[oi - 1].y + 12;
    outLabs.forEach(function (l) { svg.appendChild(sv("text", { class: "ref-text", x: pr + 6, y: rd(l.y) }, l.t)); });
    (o.vrefs || []).forEach(function (r) {
      if (r.x < xd[0] || r.x > xd[1]) return;
      var x = rd(xs(r.x)), right = x > W - 140;
      svg.appendChild(sv("line", { class: "ref-line", x1: x, x2: x, y1: pt, y2: pb }));
      if (r.label) svg.appendChild(sv("text", { class: "ref-text", x: right ? x - 4 : x + 4, y: pt + 11, "text-anchor": right ? "end" : "start" }, r.label));
    });
    var base = ys(Math.min(Math.max(0, y0), y1));
    var under = {};
    bars.forEach(function (s, k) {
      var g = sv("g", { class: s.cls });
      s.points.forEach(function (p) {
        if (!isNum(p[1]) || p[1] === 0) return;
        var bx0 = Math.max(pl, xs(p[0]) - bw / 2), bx1 = Math.min(pr, xs(p[0]) + bw / 2);
        if (bx1 - bx0 < 0.5) return;
        if (o.stack) {
          var u = under[p[0]] || 0, yb = ys(u), yt2 = ys(u + p[1]);
          under[p[0]] = u + p[1];
          if (u && yb - yt2 > 3) yb -= 1.5;
          if (topOf[p[0]] !== k) { g.appendChild(sv("rect", { x: rd(bx0), y: rd(yt2), width: rd(bx1 - bx0), height: rd(Math.max(0.5, yb - yt2)) })); return; }
          g.appendChild(sv("path", { d: barPath(bx0, yb, yt2, bx1 - bx0) }));
          return;
        }
        g.appendChild(sv("path", { d: barPath(bx0, base, ys(p[1]), bx1 - bx0) }));
      });
      svg.appendChild(g);
    });
    series.forEach(function (s) {
      var valid = s.points.filter(function (p) { return isNum(p[1]); });
      if (s.area === "split" && valid.length > 1) {
        var zy = ys(Math.min(Math.max(0, y0), y1));
        var id1 = "clip" + (++uid), id2 = "clip" + (++uid);
        svg.appendChild(sv("defs", null,
          sv("clipPath", { id: id1 }, sv("rect", { x: pl, y: pt, width: Math.max(0, pr - pl), height: Math.max(0, zy - pt) })),
          sv("clipPath", { id: id2 }, sv("rect", { x: pl, y: zy, width: Math.max(0, pr - pl), height: Math.max(0, pb - zy) }))));
        var ad = areaPath(s.points, xs, ys, zy);
        svg.appendChild(sv("path", { class: "f-blue-soft", d: ad, "clip-path": "url(#" + id1 + ")" }));
        svg.appendChild(sv("path", { class: "f-red-soft", d: ad, "clip-path": "url(#" + id2 + ")" }));
      }
      if (valid.length === 1) svg.appendChild(sv("circle", { class: s.cls.replace("s-", "f-"), cx: rd(xs(valid[0][0])), cy: rd(ys(valid[0][1])), r: 3 }));
      else svg.appendChild(sv("path", { class: "ln " + s.cls + (s.dashed ? " dashed" : "") + (s.thin ? " thin" : ""), d: linePath(s.points, xs, ys) }));
    });
    if (o.endLabels) {
      var labs = [];
      series.forEach(function (s) {
        if (s.noEnd) return;
        for (var i = s.points.length - 1; i >= 0; i--) {
          var p = s.points[i];
          if (isNum(p[1]) && p[0] <= xd[1]) { labs.push({ x: xs(p[0]), y: ys(p[1]), t: s.endLabel || s.name, cls: s.cls, below: s.endBelow }); break; }
        }
      });
      var inner = labs.filter(function (l) { return l.x < pr - 30; });
      labs = labs.filter(function (l) { return l.x >= pr - 30; });
      labs.sort(function (p, q) { return p.y - q.y; });
      for (var li = 1; li < labs.length; li++) if (labs[li].y - labs[li - 1].y < 13) labs[li].y = labs[li - 1].y + 13;
      if (o.endFit) for (var lim = pb, lj = labs.length - 1; lj >= 0 && labs[lj].y > lim; lj--, lim -= 13) labs[lj].y = lim;
      labs.forEach(function (l) { svg.appendChild(sv("text", { class: "lbl-end", x: rd(Math.min(l.x, pr) + 6), y: rd(l.y + 4) }, l.t)); });
      inner.forEach(function (l) {
        svg.appendChild(sv("circle", { class: "mk " + l.cls.replace("s-", "f-"), cx: rd(l.x), cy: rd(l.y), r: 5 }));
        svg.appendChild(sv("text", { class: "lbl-end halo", x: rd(l.x), y: rd(l.y + (l.below ? 19 : -11)), "text-anchor": "middle" }, l.t));
      });
    }
    var cross = sv("line", { class: "cross hidden", x1: 0, x2: 0, y1: pt, y2: pb });
    svg.appendChild(cross);
    var dots = series.filter(function (s) { return !s.noDot; }).map(function (s) {
      var c = sv("circle", { class: "cross-dot hidden " + s.cls.replace("s-", "f-"), r: 4 });
      svg.appendChild(c);
      return { s: s, c: c };
    });
    var me = {
      xs: xs, ys: ys, pl: pl, pr: pr,
      setCursor: function (xv) {
        var x = xs(xv);
        if (x < pl - 0.5 || x > pr + 0.5) { me.clearCursor(); return; }
        cross.setAttribute("x1", rd(x)); cross.setAttribute("x2", rd(x));
        cross.classList.remove("hidden");
        dots.forEach(function (d) {
          var i = nearest(d.s.points, xv), p = i >= 0 ? d.s.points[i] : null;
          if (p && isNum(p[1]) && Math.abs(xs(p[0]) - x) < (o.snapPx || 24)) {
            d.c.setAttribute("cx", rd(xs(p[0]))); d.c.setAttribute("cy", rd(ys(p[1])));
            d.c.classList.remove("hidden");
          } else d.c.classList.add("hidden");
        });
      },
      clearCursor: function () { cross.classList.add("hidden"); dots.forEach(function (d) { d.c.classList.add("hidden"); }); }
    };
    var group = o.group || (o.crosshair === false ? null : seriesGroup(o));
    if (group) {
      group.plots.push(me);
      var hit = sv("rect", { class: "hit", x: pl, y: pt, width: Math.max(1, pr - pl), height: Math.max(1, pb - pt) });
      hit.addEventListener("pointermove", function (ev) {
        var r = svg.getBoundingClientRect();
        group.move(xs.inv(ev.clientX - r.left), ev);
      });
      hit.addEventListener("pointerleave", function () { group.leave(); });
      svg.appendChild(hit);
    }
    var drawn = [];
    function near(ev) {
      var r = svg.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
      return drawn.map(function (d) { return { m: d.m, t: d.m.x, tip: d.m.tip, d: Math.hypot(d.x - px, d.y - py) }; })
        .filter(function (d) { return d.d <= 12; }).sort(function (a, b) { return a.d - b.d; });
    }
    function tipNear(ev, m) {
      var ms = near(ev);
      if (ms.length > 1) showStack(ms, ms[0].m.href && ev.pointerType !== "touch" ? "Click opens the nearest." : null, ev);
      else showTip(m.tip(), ev);
    }
    (o.markers || []).forEach(function (m) {
      var x = xs(m.x), y = ys(m.y);
      if (!isNum(x) || !isNum(y) || x < pl - 1 || x > pr + 1) return;
      if (m.shape === "up" || m.shape === "down") svg.appendChild(sv("path", { class: "mk " + m.cls, d: triPath(x, y, 6, m.shape === "up") }));
      else if (m.shape === "diamond") svg.appendChild(sv("path", { class: "mk " + m.cls, d: "M" + rd(x) + "," + rd(y - 6.5) + "L" + rd(x + 6.5) + "," + rd(y) + "L" + rd(x) + "," + rd(y + 6.5) + "L" + rd(x - 6.5) + "," + rd(y) + "Z" }));
      else svg.appendChild(sv("circle", { class: "mk " + m.cls, cx: rd(x), cy: rd(y), r: 5 }));
      var hc = sv("circle", { class: "mk-hit", cx: rd(x), cy: rd(y), r: 12 });
      drawn.push({ m: m, x: x, y: y });
      hc.addEventListener("pointerenter", function (ev) { if (group) group.leave(); tipNear(ev, m); });
      hc.addEventListener("pointermove", function (ev) { tipNear(ev, m); });
      hc.addEventListener("pointerleave", hideTip);
      if (m.href) hc.addEventListener("click", function (ev) {
        var n = near(ev)[0];
        if (!n || n.m.href) window.open(safeHref((n ? n.m : m).href), "_blank", "noopener,noreferrer");
      });
      svg.appendChild(hc);
    });
    el.appendChild(svg);
    return me;
  }
  var uid = 0;
  function legend(items) {
    return h("div", { class: "chart-legend" }, items.map(function (it) {
      return h("span", { class: "lg" }, h("span", { class: "lg-sw " + (it.shape || "") + " " + it.sw }), it.label);
    }));
  }
  var TREFOIL = "M2.75 12.00A9.25 9.25 0 0 1 7.38 3.99L10.61 9.60A2.78 2.78 0 0 0 9.22 12.00ZM16.62 3.99A9.25 9.25 0 0 1 21.25 12.00L14.78 12.00A2.78 2.78 0 0 0 13.39 9.60ZM16.62 20.01A9.25 9.25 0 0 1 7.38 20.01L10.61 14.40A2.78 2.78 0 0 0 13.39 14.40Z";
  function glyph(kind) {
    var parts = kind === "radiation"
      ? [sv("path", { class: "g-trefoil", d: TREFOIL }), sv("circle", { class: "g-trefoil", cx: "12", cy: "12", r: "1.85" })]
      : kind === "danger"
      ? [sv("path", { class: "g-sign", d: "M12 3.5L21.5 20H2.5Z" }),
         sv("path", { class: "g-ink", d: "M12 10.4V13.8" }),
         sv("circle", { class: "g-dot", cx: "12", cy: "17.5", r: "1.3" })]
      : [sv("path", { class: "g-ink", d: "M6.2 12.6l3.9 3.9 7.7-8.5" })];
    return sv("svg", { class: "glyph glyph-" + kind, viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" }, parts);
  }
  var STATUS = { good: ["st-good", "✓"], warning: ["st-warning", "!"], serious: ["st-serious", "!"], critical: ["st-critical", null], neutral: ["st-neutral", "•"] };
  function statusEl(kind, label, icon) {
    var s = STATUS[kind] || STATUS.neutral;
    return h("span", { class: "status " + s[0] }, h("span", { class: "status-icon", "aria-hidden": "true" }, icon || s[1] || glyph("danger")), label);
  }
  function card(title, opts) {
    opts = opts || {};
    var c = h("section", { class: "card" + (opts.cls ? " " + opts.cls : "") });
    if (title || opts.actions) {
      c.appendChild(h("div", { class: "card-h" },
        h("h2", null, title, opts.sub ? h("span", { class: "sub" }, " · " + opts.sub) : null), opts.actions || null));
    }
    for (var i = 2; i < arguments.length; i++) add(c, arguments[i]);
    return c;
  }
  function seg(options, value, onPick, label) {
    return h("div", { class: "seg", role: "group", "aria-label": label }, options.map(function (o) {
      return h("button", { type: "button", "aria-pressed": String(o[0]) === String(value) ? "true" : "false", on: { click: function () { onPick(o[0]); } } }, o[1]);
    }));
  }
  function tableToggle(key) {
    var on = !!ui.tables[key];
    return h("button", { type: "button", class: "chip-btn", "aria-pressed": on ? "true" : "false",
      on: { click: function () { ui.tables[key] = !on; saveUi(); rerender(); } } }, on ? "Show chart" : "Show table");
  }
  function chartOrTable(key, draw, table) {
    if (ui.tables[key]) return h("div", { class: "tbl-wrap tbl-scroll" }, table());
    return queueDraw(h("div", { class: "chart" }), draw);
  }
  function simpleTable(cols, rows, opts) {
    opts = opts || {};
    return h("table", { class: opts.cls || "" },
      h("thead", null, h("tr", null, cols.map(function (c) { return h("th", { class: c.num ? "num" : "", scope: "col" }, c.label); }))),
      h("tbody", null, rows.map(function (r) {
        var tr = h("tr", { class: opts.onClick ? "clickable" : "" }, cols.map(function (c) {
          var v = c.get(r);
          return h("td", { class: (c.num ? "num " : "") + (c.cls || "") }, v);
        }));
        if (opts.onClick) tr.addEventListener("click", function (ev) { if (!ev.target.closest("a")) opts.onClick(r); });
        return tr;
      })));
  }
  function emptyEl(text) { return h("p", { class: "empty" }, text); }
  function errorBox(e) {
    return card("Couldn't load this page", null, h("p", { class: "error-box" }, e && e.message ? e.message : String(e)),
      h("button", { type: "button", on: { click: refresh } }, "Try again"));
  }
  function go(hash) { if (location.hash !== hash) location.hash = hash; }
  var drawQueue = [];
  function queueDraw(el, fn) { drawQueue.push({ el: el, fn: fn }); return el; }
  function runDraws() {
    hideTip();
    drawQueue.forEach(function (d) {
      if (!d.el.isConnected) return;
      d.el.replaceChildren();
      try { d.fn(d.el, Math.max(120, d.el.clientWidth)); } catch (e) { d.el.replaceChildren(emptyEl("Chart error: " + e.message)); }
    });
  }
  var resizeT;
  window.addEventListener("resize", function () { clearTimeout(resizeT); resizeT = setTimeout(function () { runDraws(); cutHoles(); }, 150); });
  var VIEWS = {};
  var cur = { key: null, view: null, arg: null, data: null };
  var loadGen = 0, lastLoad = 0, me = null;
  function parseHash() {
    var parts = (location.hash || "").replace(/^#\/?/, "").split("/");
    var name = VIEWS[parts[0]] ? parts[0] : "book";
    if (PUBLIC_VIEW && PUBLIC_ROUTES.indexOf(name) < 0) return { name: "singularity", arg: null, key: "singularity/" };
    var arg = parts[1] ? decodeURIComponent(parts[1]) : null;
    if (arg && name !== "story") arg = arg.toUpperCase();
    if (name === "t" && !(arg && TICKER_RE.test(arg))) { name = "book"; arg = null; }
    if (name === "book" && arg === "TRACK") { name = "track"; arg = null; }
    return { name: name, arg: arg, key: name + "/" + (arg || "") };
  }
  var lastHash = location.hash, backTo = null, storyFrom = null;
  try { backTo = sessionStorage.getItem("back-to"); } catch (e) {  }
  function noteBack(r) {
    var prev = lastHash || "";
    lastHash = location.hash;
    if (r.name === "story" && /^#\/[a-z]/.test(prev) && !/^#\/story\//.test(prev) && !(/^#\/t\//.test(prev) && backTo === location.hash)) storyFrom = prev;
    if (r.name !== "t" || /^#\/?t\//.test(prev)) return;
    backTo = /^#\/[a-z]/.test(prev) ? prev : null;
    try { if (backTo) sessionStorage.setItem("back-to", backTo); else sessionStorage.removeItem("back-to"); } catch (e) {  }
  }
  function route() {
    var r = parseHash();
    noteBack(r);
    moreOpen(false);
    document.documentElement.setAttribute("data-page", r.name === "track" ? "book" : r.name);
    document.body.setAttribute("data-word", pageWord(r));
    seaGrade();
    document.querySelectorAll("#tabs a, .topbar .brand, #settings-btn").forEach(function (a) {
      if (a.getAttribute("data-route") === (r.name === "track" ? "book" : r.name)) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    if (r.key !== cur.key) {
      var keep = cur.view === VIEWS[r.name] && cur.view.shared && cur.data;
      cur = { key: r.key, view: VIEWS[r.name], arg: r.arg, data: keep ? cur.data : null };
      drawQueue = [];
      if (!keep) main.replaceChildren(h("p", { class: "loading" }, "Loading…"));
      window.scrollTo(0, 0);
      hideTip();
      document.title = (r.name === "t" ? r.arg + " · " : "") + "Singularity Tracker";
      trRoute();
      nwRoute();
      seaKick();
      if (keep) { paint(); if (Date.now() - lastLoad < 60000) return; }
    }
    refresh();
  }
  function refresh() {
    var gen = ++loadGen, c = cur;
    if (!c.view) return;
    if (c.data) main.classList.add("stale");
    lastLoad = Date.now();
    var who = me ? loadMe() : null;
    function load() { return c.view.load(c.arg); }
    Promise.all([who ? load() : loadMe().then(load), who]).then(function (res) {
      if (gen !== loadGen || c !== cur) return;
      c.data = res[0];
      paint();
    }).catch(function (e) {
      if (gen !== loadGen || c !== cur) return;
      main.classList.remove("stale");
      if (!c.data) { drawQueue = []; main.replaceChildren(errorBox(e)); } else toast("Couldn't refresh: " + e.message);
    });
  }
  function paint() {
    var y = window.scrollY;
    drawQueue = [];
    hideTip();
    var content;
    try { content = cur.view.render(cur.data, cur.arg); } catch (e) { content = errorBox(e); if (window.console) console.error(e); }
    main.replaceChildren(content);
    main.classList.remove("stale");
    runDraws();
    holesNew();
    window.scrollTo(0, y);
  }
  function rerender() { if (cur.data) paint(); }
  function loadMe() {
    me = { user: null, public: true, book: [], extra: [] };
    chrome();
    return Promise.resolve(me);
  }
  setInterval(function () {
    if (document.hidden || !cur.view || !cur.data) return;
    if (cur.view.poll && !cur.view.poll()) return;
    refresh();
  }, 60000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && cur.data && Date.now() - lastLoad > 60000 && (!cur.view.poll || cur.view.poll())) refresh();
  });
  window.addEventListener("hashchange", route);
  function chrome() {
    styleBtn.classList.toggle("hidden", !EDGY_OK);
    freshEl.replaceChildren(h("span", { class: "fresh-t" }, h("span", null, "Figures of Dec 31, 2026")));
  }
  jumpEl.addEventListener("change", function () {
    var t = jumpEl.value;
    jumpEl.value = "";
    if (t && TICKER_RE.test(t)) go("#/t/" + t);
  });
  function applyTheme() {
    var t = null;
    try { t = localStorage.getItem("theme"); } catch (e) {  }
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
    else document.documentElement.removeAttribute("data-theme");
  }
  function isDark() {
    var t = document.documentElement.getAttribute("data-theme");
    if (t) return t === "dark";
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }
  applyTheme();
  document.getElementById("theme").addEventListener("click", function () {
    try { localStorage.setItem("theme", isDark() ? "light" : "dark"); } catch (e) {  }
    applyTheme();
    rerender();
    seaGrade();
    seaKick();
  });
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", function () { rerender(); seaGrade(); });
  }
  var EDGY_OK = !!(window.CSS && CSS.supports && CSS.supports("color", "light-dark(#000, #fff)"));
  function styleNow() {
    var s = null;
    try { s = localStorage.getItem("style"); } catch (e) {  }
    return !EDGY_OK || s === "classic" ? "classic" : "edgy";
  }
  var styleBtn = document.getElementById("stylebtn");
  function applyStyle() {
    document.documentElement.classList.toggle("classic", styleNow() === "classic");
    styleBtn.setAttribute("aria-pressed", styleNow() === "edgy" ? "true" : "false");
    styleBtn.title = styleNow() === "edgy" ? "Switch to the Classic style" : "Switch to the Edgy style";
  }
  styleBtn.addEventListener("click", function () { setStyle(styleNow() === "edgy" ? "classic" : "edgy"); });
  function setStyle(s) {
    try { localStorage.setItem("style", s); } catch (e) {  }
    applyStyle();
    seaGrade();
    rerender();
  }
  applyStyle();
  var moreBox = document.getElementById("tab-more"), moreBtn = document.getElementById("more-btn"), moreMenu = document.getElementById("more-menu");
  function moreOpen(on) {
    if (on === !moreMenu.classList.contains("hidden")) return;
    moreMenu.classList.toggle("hidden", !on);
    moreBtn.setAttribute("aria-expanded", on ? "true" : "false");
    if (!on) return;
    moreMenu.style.left = "0px";
    moreMenu.style.maxHeight = Math.max(120, window.innerHeight - moreBtn.getBoundingClientRect().bottom - 12) + "px";
    var over = moreMenu.getBoundingClientRect().right - (document.documentElement.clientWidth - 8);
    if (over > 0) moreMenu.style.left = -Math.ceil(over) + "px";
  }
  moreBtn.addEventListener("click", function () { moreOpen(moreMenu.classList.contains("hidden")); });
  moreMenu.addEventListener("click", function (e) { if (e.target.closest("a")) moreOpen(false); });
  document.addEventListener("click", function (e) { if (!moreBox.contains(e.target)) moreOpen(false); });
  moreBox.addEventListener("focusout", function (e) { if (e.relatedTarget && !moreBox.contains(e.relatedTarget)) moreOpen(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !moreMenu.classList.contains("hidden")) { moreOpen(false); moreBtn.focus(); }
  });
  function pageWord(r) { return { singularity: "Singularity", world: "World data", crash: "Crash Protection" }[r.name]; }
  var SEA_TH = 0.42, SEA_CAMY = 1.7, SEA_PITCH = -0.117, SEA_RIPS = 8;
  var SEA_PICS = { u_water: "../water.webp", u_clouds: "../clouds.webp" };
  var SEA_VS = "attribute vec2 a_p; varying vec2 v_p; void main() { v_p = a_p; gl_Position = vec4(a_p, 0.0, 1.0); }";
  var SEA_FS = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform vec2 u_res;",
    "uniform float u_time, u_night, u_pitch, u_wave, u_waveX;",
    "uniform vec4 u_rip[8];",
    "uniform sampler2D u_water, u_clouds;",
    "uniform vec4 u_grade;",
    "varying vec2 v_p;",
    "const float TH = 0.42;",
    "const float CAM_Y = 1.7;",
    "const mat2 R1 = mat2(0.80, 0.60, -0.60, 0.80);",
    "const mat2 R2 = mat2(0.28, -0.96, 0.96, 0.28);",
    "float gRip;",
    "float hash12(vec2 p) {",
    "  vec3 p3 = fract(vec3(p.xyx) * 0.1031);",
    "  p3 += dot(p3, p3.yzx + 33.33);",
    "  return fract((p3.x + p3.y) * p3.z);",
    "}",
    "float noise(vec2 p) {",
    "  vec2 i = floor(p), f = fract(p);",
    "  vec2 u = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);",
    "}",
    "vec3 dn(vec3 day, vec3 dusk) { return mix(day, dusk, u_night); }",
    "vec3 lowSky() { return dn(vec3(0.86, 0.81, 0.71), vec3(0.350, 0.316, 0.272)); }",
    "vec3 wallC() { return dn(vec3(0.312, 0.335, 0.334), vec3(0.112, 0.125, 0.128)); }",
    "vec3 mistC() { return dn(vec3(0.44, 0.465, 0.455), vec3(0.146, 0.158, 0.158)); }",
    "float crest(float a) {",
    "  float off = a - u_waveX;",
    "  float prof = 0.84 + 0.16 * exp(-off * off * 2.2);",
    "  return 0.238 * max(cos(a), 0.25) * u_wave * prof * (0.965 + 0.055 * noise(vec2(a * 2.6 + 4.0, u_time * 0.008)) + 0.012 * noise(vec2(a * 13.0, 3.0 + u_time * 0.03)));",
    "}",
    "vec3 air(float y) {",
    "  return mix(lowSky(), dn(vec3(0.735, 0.755, 0.715), vec3(0.118, 0.126, 0.128)), pow(clamp(y * 2.9, 0.0, 1.0), 0.75));",
    "}",
    "vec3 sky(vec3 d, float a, float H) {",
    "  vec3 c = air(d.y);",
    "  float glow = exp(-pow((a + 0.18) * 1.5, 2.0));",
    "  c += dn(vec3(0.10, 0.075, 0.03), vec3(0.075, 0.045, 0.015)) * glow * exp(-d.y * 6.0);",
    "  float y = d.y - H * 0.93 + 0.012;",
    "  vec2 uv = vec2(a * 0.50 + 0.31 + u_time * 0.00012, y / 0.150);",
    "  vec4 t = texture2D(u_clouds, vec2(uv.x, 1.0 - clamp(uv.y, 0.004, 0.996)));",
    "  vec4 t2 = texture2D(u_clouds, vec2(uv.x * 0.61 + 0.57 - u_time * 0.00007, 1.0 - clamp((d.y - 0.115) / 0.21, 0.004, 0.996)));",
    "  float lum = dot(t.rgb, vec3(0.33)), al = t.a * smoothstep(0.0, 0.10, uv.y) * (1.0 - smoothstep(0.86, 0.99, uv.y));",
    "  vec3 cl = mix(dn(vec3(0.60, 0.545, 0.485), vec3(0.125, 0.115, 0.110)), dn(vec3(0.965, 0.880, 0.735), vec3(0.545, 0.445, 0.335)), smoothstep(0.30, 0.95, lum));",
    "  float al2 = t2.a * step(0.115, d.y) * smoothstep(0.115, 0.17, d.y) * 0.42;",
    "  c = mix(c, mix(dn(vec3(0.62, 0.60, 0.555), vec3(0.075, 0.078, 0.082)), dn(vec3(0.84, 0.80, 0.71), vec3(0.17, 0.15, 0.13)), smoothstep(0.35, 0.95, dot(t2.rgb, vec3(0.33)))), al2);",
    "  c = mix(c, cl, al * 0.86);",
    "  return mix(c, lowSky(), 0.34 * exp(-max(y, 0.0) * 46.0));",
    "}",
    "vec3 wall(float a, float y, float H) {",
    "  float k = clamp(y / max(H, 0.001), 0.0, 1.0);",
    "  vec3 w = wallC() * (1.0 + 0.10 * smoothstep(0.45, 0.9, k));",
    "  float up = y * (1.0 + 2.0 * k) - u_time * 0.0016;",
    "  float tex = texture2D(u_water, vec2(a * 1.9, up * 1.15)).b - 0.5 + 0.7 * (texture2D(u_water, vec2(a * 5.3 + 0.3, up * 2.1 + 0.4)).g - 0.5);",
    "  float drape = noise(vec2(a * 95.0 + 2.0 * noise(vec2(a * 9.0, up * 9.0)), up * 7.0)) - 0.5;",
    "  w *= 1.0 + (0.13 * tex + 0.075 * drape) * (0.35 + 0.65 * u_wave);",
    "  w = mix(w, mistC(), 0.88 * exp(-y * 17.0));",
    "  float lip = smoothstep(0.80, 1.0, k);",
    "  w = mix(w, dn(vec3(0.60, 0.565, 0.51), vec3(0.205, 0.180, 0.150)), 0.62 * lip * lip);",
    "  float fleck = texture2D(u_water, vec2(a * 9.0, y * 26.0 - u_time * 0.004)).r;",
    "  w += dn(vec3(0.30, 0.28, 0.24), vec3(0.16, 0.13, 0.10)) * smoothstep(0.70, 0.86, fleck) * smoothstep(0.86, 0.97, k);",
    "  return mix(w, lowSky() * 0.93, 0.62 * (1.0 - u_wave) * (1.0 - u_wave));",
    "}",
    "vec3 above(vec3 d) {",
    "  float a = atan(d.x, -d.z), H = crest(a), y = max(d.y, 0.0);",
    "  vec3 c = sky(d, a, H);",
    "  if (u_wave < 0.002) return c;",
    "  float soft = 0.0022 + 0.010 * u_wave * noise(vec2(a * 6.0 + 9.0, u_time * 0.02));",
    "  float cover = 1.0 - smoothstep(H - soft, H + soft, y);",
    "  c = mix(c, dn(vec3(0.66, 0.62, 0.55), vec3(0.235, 0.200, 0.165)), 0.55 * u_wave * exp(-max(y - H, 0.0) * 55.0));",
    "  return mix(c, wall(a, y, H), cover);",
    "}",
    "vec2 tile(vec2 p, float m) { return (texture2D(u_water, p / m).rg - 0.5) * 1.2; }",
    "vec2 slope(vec2 p, float t, float dist) {",
    "  float amp = 0.62 + 0.22 * u_wave;",
    "  vec2 g = tile(p + vec2(0.10, 0.62) * t, 16.0) * 1.0;",
    "  g += tile(R1 * p + vec2(-0.35, 0.40) * t, 9.7) * R1 * 0.75;",
    "  g += tile(R2 * p + vec2(0.30, 0.22) * t, 4.3) * R2 * 0.42;",
    "  vec2 k1 = vec2(0.08, 0.41), k2 = vec2(-0.30, 0.52);",
    "  g += 0.040 * cos(dot(p, k1) - t * 0.62) * k1 + 0.022 * cos(dot(p, k2) - t * 0.80) * k2;",
    "  g *= amp;",
    "  for (int i = 0; i < 8; i++) {",
    "    vec4 r = u_rip[i];",
    "    if (r.w > 0.0) {",
    "      vec2 dv = p - r.xy;",
    "      float s = max(1.0, length(r.xy) * 0.25);",
    "      float l = length(dv) / s + 0.0001;",
    "      float x = l - r.z * 0.9;",
    "      float env = exp(-x * x * 4.0) * exp(-r.z * 0.6) * r.w * (1.0 - smoothstep(5.5, 7.0, r.z));",
    "      g += dv / (l * s) * env * cos(x * 15.0) * 0.50;",
    "      gRip += env * max(cos(x * 15.0), 0.0);",
    "    }",
    "  }",
    "  return g;",
    "}",
    "vec3 water(vec3 rd, vec2 g, float t) {",
    "  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));",
    "  float fc = dot(-rd, n), nv = 0.5 * (fc + sqrt(fc * fc + 0.030));",
    "  vec3 rf = reflect(rd, n);",
    "  float ry = 0.5 * (rf.y + sqrt(rf.y * rf.y + 0.030)) + 0.10 * (1.0 - exp(-t * 0.04));",
    "  float H = 0.222 * u_wave;",
    "  float glow = exp(-pow((rf.x + 0.18) * 1.1, 2.0));",
    "  vec3 up = air(ry) + dn(vec3(0.12, 0.09, 0.045), vec3(0.17, 0.115, 0.06)) * glow * exp(-ry * 2.6);",
    "  vec3 refl = mix(wallC() * 1.12, up, smoothstep(H * 0.55, H + 0.10, ry));",
    "  refl = mix(refl, vec3(dot(refl, vec3(0.333))) * vec3(0.99, 1.0, 0.985), 0.45);",
    "  float F = 0.03 + 0.80 * pow(clamp(1.0 - nv, 0.0, 1.0), 3.6);",
    "  vec3 body = dn(vec3(0.155, 0.182, 0.181), vec3(0.046, 0.057, 0.060));",
    "  body *= 1.0 + 1.1 * clamp(-g.y * 0.9 + 0.1, -0.35, 0.5);",
    "  vec3 col = mix(body, refl, F);",
    "  float sil = pow(clamp(dot(n, normalize(vec3(-0.06, 1.0, 0.27))), 0.0, 1.0), 110.0);",
    "  col += dn(vec3(0.340, 0.315, 0.270), vec3(0.155, 0.138, 0.114)) * sil * (1.0 - 0.35 * u_wave) * (0.35 + 0.65 * glow) * exp(-t * 0.010);",
    "  col += dn(vec3(0.22, 0.215, 0.20), vec3(0.20, 0.185, 0.155)) * min(gRip, 1.2) * 0.85;",
    "  return col;",
    "}",
    "float rain(vec2 q, float n, float sp) {",
    "  q.x += q.y * 0.07;",
    "  float cx = floor(q.x * n), h = hash12(vec2(cx, n));",
    "  float y = q.y * (1.3 + 1.0 * h) + u_time * sp * (0.8 + 0.4 * h) + h * 17.0;",
    "  float cy = floor(y), r = hash12(vec2(cx + 7.0, cy));",
    "  float fx = abs(fract(q.x * n) - 0.5) * 2.0, fy = fract(y);",
    "  return step(0.72, r) * (1.0 - fx) * smoothstep(0.0, 0.25, fy) * (1.0 - smoothstep(0.25, 0.62, fy)) * (0.4 + 0.6 * h);",
    "}",
    "void main() {",
    "  gRip = 0.0;",
    "  float ar = u_res.x / u_res.y;",
    "  float sp = sin(u_pitch), cp = cos(u_pitch);",
    "  vec3 up = vec3(0.0, cp, sp);",
    "  vec3 rd = normalize(vec3(0.0, sp, -cp) + vec3(v_p.x * ar * TH, 0.0, 0.0) + up * (v_p.y * TH));",
    "  float t = min(CAM_Y / max(-rd.y, 0.0005), 1500.0);",
    "  vec3 col = water(vec3(rd.x, min(rd.y, -0.0005), rd.z), slope(rd.xz * t, u_time, t), t);",
    "  vec3 far = mix(lowSky() * dn(vec3(0.90), vec3(0.80)), mistC(), smoothstep(0.1, 0.7, u_wave));",
    "  col = mix(col, far, (1.0 - exp(-t * (0.0045 + 0.022 * u_wave))) * 0.96);",
    "  col = mix(col, above(rd), smoothstep(-0.0012, 0.0012, rd.y));",
    "  col = mix(col, far, 0.30 * exp(-abs(rd.y) * 60.0));",
    "  vec2 q = vec2(v_p.x * ar, v_p.y);",
    "  float wet = rain(q, 96.0, 2.0) * 0.8 + rain(q + 3.7, 170.0, 1.5) * 0.7;",
    "  col += dn(vec3(0.075, 0.073, 0.068), vec3(0.046, 0.045, 0.042)) * wet * (0.45 + 0.55 * u_wave);",
    "  col *= 1.0 - 0.12 * dot(v_p, v_p) * 0.5;",
    "  float lu = smoothstep(0.035, 0.8, dot(col, vec3(0.2126, 0.7152, 0.0722)));",
    "  vec3 tone = mix(u_grade.rgb * (2.0 * lu), mix(u_grade.rgb, vec3(0.87, 0.84, 0.77), 2.0 * lu - 1.0), step(0.5, lu));",
    "  col = mix(col, tone, u_grade.a) * (1.0 - u_grade.a * 0.45 * smoothstep(0.3, 1.8, dot(v_p, v_p)));",
    "  float gr = hash12(gl_FragCoord.xy + fract(u_time * 7.31) * 311.0) - 0.5;",
    "  col *= 1.0 + gr * mix(0.050, 0.095, u_night);",
    "  gl_FragColor = vec4(col + (hash12(gl_FragCoord.yx) - 0.5) / 255.0, 1.0);",
    "}"].join("\n");
  var sea = { mode: "moving", canvas: null, gl: null, u: null, raf: 0, last: 0, t0: 0, night: 0, still: false, why: "", soft: false,
    lost: false, rip: [], ripN: 0, ripBuf: new Float32Array(SEA_RIPS * 4), lastRip: 0, lastPt: null, pitch: SEA_PITCH,
    pics: {}, ready: false, w: 0, h: 0, cw: 0, ch: 0, touched: performance.now(), view: false, waveOff: 0, grade: [0, 0, 0, 0] };
  var seaBtn = document.getElementById("seaview"), seaBar = null, seaIdleT = 0;
  try { var seaM = localStorage.getItem("sea"); if (seaM === "still" || seaM === "off") sea.mode = seaM; } catch (e) {  }
  sea.t0 = performance.now() - 12000;
  sea.night = isDark() ? 1 : 0;
  function seaFail(why) {
    sea.gl = null;
    if (window.console && console.warn) console.warn("Sea background: " + why + "; showing the plain gradient");
    document.documentElement.setAttribute("data-sea", "fallback");
    return false;
  }
  function seaGL() {
    var c = sea.canvas, gl = null;
    var opts = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: "low-power" };
    try { gl = c.getContext("webgl", opts) || c.getContext("experimental-webgl", opts); } catch (e) { gl = null; }
    if (!gl) return seaFail("no WebGL");
    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) || "the shader didn't compile");
      return s;
    }
    try {
      var p = gl.createProgram();
      gl.attachShader(p, shader(gl.VERTEX_SHADER, SEA_VS));
      gl.attachShader(p, shader(gl.FRAGMENT_SHADER, SEA_FS));
      gl.bindAttribLocation(p, 0, "a_p");
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) || "the shader didn't link");
      gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      var u = {};
      ["u_res", "u_time", "u_night", "u_pitch", "u_wave", "u_waveX", "u_rip", "u_water", "u_clouds", "u_grade"].forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
      sea.gl = gl;
      sea.u = u;
      sea.ready = false;
      seaPics();
    } catch (e) { return seaFail(e.message); }
    var rend = "";
    try {
      rend = String(gl.getParameter(gl.RENDERER) || "");
      if (/^webkit webgl$/i.test(rend)) {
        var dbg = gl.getExtension("WEBGL_debug_renderer_info");
        if (dbg) rend = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "");
      }
    } catch (e) {  }
    sea.soft = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(rend);
    return true;
  }
  function seaPics() {
    var gl = sea.gl, names = Object.keys(SEA_PICS), aniso = gl.getExtension("EXT_texture_filter_anisotropic") || gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
    function done() {
      if (sea.gl !== gl || sea.lost || names.some(function (n) { return !sea.pics[n]; })) return;
      names.forEach(function (n, i) {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sea.pics[n]);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1));
        gl.uniform1i(sea.u[n], i);
      });
      sea.ready = true;
      seaKick();
    }
    names.forEach(function (n) {
      if (sea.pics[n]) return;
      var im = new Image();
      im.onload = function () { sea.pics[n] = im; done(); };
      im.onerror = function () { seaFail("a picture didn't load"); seaApply(); };
      im.src = SEA_PICS[n];
    });
    done();
  }
  function seaApply() {
    seaSetup();
    var ok = document.documentElement.getAttribute("data-sea") === "webgl";
    seaBtn.classList.toggle("hidden", !ok);
    if (!ok) seaView(false);
  }
  function seaSetup() {
    var root = document.documentElement;
    if (sea.mode === "off") {
      root.classList.remove("sea", "sea-moves");
      root.removeAttribute("data-sea");
      if (sea.raf) { cancelAnimationFrame(sea.raf); sea.raf = 0; }
      return;
    }
    root.classList.add("sea");
    if (!sea.canvas) {
      sea.canvas = h("canvas", { id: "sea", "aria-hidden": "true" });
      document.body.insertBefore(sea.canvas, document.body.firstChild);
      sea.canvas.addEventListener("webglcontextlost", function (e) {
        e.preventDefault();
        sea.lost = true;
        if (sea.raf) { cancelAnimationFrame(sea.raf); sea.raf = 0; }
      });
      sea.canvas.addEventListener("webglcontextrestored", function () {
        sea.lost = false;
        sea.cw = sea.ch = 0;
        if (seaGL()) seaApply();
      });
      seaGL();
    }
    if (!sea.gl) { root.setAttribute("data-sea", "fallback"); root.classList.remove("sea-moves"); return; }
    root.setAttribute("data-sea", "webgl");
    var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    sea.why = sea.mode === "still" ? "" : reduced ? "reduced motion" : sea.soft ? "software graphics" : navigator.webdriver ? "test browser" : "";
    sea.still = sea.mode === "still" || !!sea.why;
    root.classList.toggle("sea-moves", !sea.still);
    seaGrade();
    seaResize();
  }
  function seaResize() {
    if (!sea.gl) return;
    var w = window.innerWidth || 1, hh = window.innerHeight || 1, dpr = window.devicePixelRatio || 1;
    var s = Math.min(dpr, Math.sqrt((w < 700 ? 260000 : 800000) / (w * hh)));
    var cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(hh * s));
    sea.w = w;
    sea.h = hh;
    if (cw !== sea.cw || ch !== sea.ch) { sea.canvas.width = cw; sea.canvas.height = ch; sea.cw = cw; sea.ch = ch; }
    seaKick();
  }
  function seaGrade() {
    if (!sea) return;
    var g = [0, 0, 0, 0], root = document.documentElement;
    if (!root.classList.contains("classic")) {
      var v = getComputedStyle(root).getPropertyValue(isDark() ? "--sea-grade-d" : "--sea-grade-l").trim().split(/\s+/).map(Number);
      if (v.length === 4 && v.every(isFinite)) g = v;
    }
    if (g.join() === sea.grade.join()) return;
    sea.grade = g;
    seaKick();
  }
  function seaKick() {
    if (sea.gl && sea.ready && !sea.raf && !sea.lost && sea.mode !== "off") sea.raf = requestAnimationFrame(seaFrame);
  }
  function seaFrame(now) {
    sea.raf = 0;
    if (!sea.gl || sea.lost || sea.mode === "off" || document.hidden) return;
    if (!sea.still && !(vzOn() && !sea.view)) {
      sea.raf = requestAnimationFrame(seaFrame);
      if (now - sea.last < (now - sea.touched > 120000 && !sea.view ? 83 : sea.w < 700 ? 41 : 32)) return;
    }
    sea.last = now;
    seaDraw(now);
  }
  function seaEase(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function seaDraw(now) {
    var gl = sea.gl, u = sea.u, dark = isDark() ? 1 : 0, t, wave;
    if (sea.still) {
      t = 48;
      wave = 0.9;
      sea.night = dark;
      sea.pitch = SEA_PITCH;
    } else {
      t = ((now - sea.t0) / 1000) % 1800;
      var ph = (((t - sea.waveOff) % 120) + 120) % 120 / 120;
      wave = seaEase(0, 0.33, ph) * (1 - seaEase(0.46, 0.75, ph));
      sea.night += (dark - sea.night) * 0.08;
      if (Math.abs(dark - sea.night) < 0.003) sea.night = dark;
      sea.pitch += (SEA_PITCH - (sea.view ? 0 : 0.06 * (1 - Math.exp(-(window.scrollY || 0) / 1400))) - sea.pitch) * 0.1;
    }
    var buf = sea.ripBuf;
    for (var i = 0; i < SEA_RIPS; i++) {
      var r = sea.rip[i], age = r ? (now - r.t) / 1000 : 99;
      if (age > 7 || sea.still) { sea.rip[i] = null; buf[i * 4] = buf[i * 4 + 1] = buf[i * 4 + 2] = buf[i * 4 + 3] = 0; continue; }
      buf[i * 4] = r.x;
      buf[i * 4 + 1] = r.z;
      buf[i * 4 + 2] = age;
      buf[i * 4 + 3] = r.s;
    }
    gl.viewport(0, 0, sea.cw, sea.ch);
    gl.uniform2f(u.u_res, sea.cw, sea.ch);
    gl.uniform1f(u.u_time, t);
    gl.uniform1f(u.u_night, sea.night);
    gl.uniform1f(u.u_pitch, sea.pitch);
    gl.uniform1f(u.u_wave, wave);
    gl.uniform1f(u.u_waveX, (0.18 + 0.08 * Math.sin(t * 0.013)) * Math.min(1, sea.cw / sea.ch));
    gl.uniform4fv(u.u_rip, buf);
    gl.uniform4fv(u.u_grade, sea.grade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    sea.canvas.classList.add("on");
  }
  function seaPoint(cx, cy) {
    var w = sea.w || 1, hh = sea.h || 1, vx = cx / w * 2 - 1, vy = 1 - cy / hh * 2;
    var sp = Math.sin(sea.pitch), cp = Math.cos(sea.pitch);
    var dx = vx * (w / hh) * SEA_TH, dy = sp + vy * SEA_TH * cp, dz = -cp + vy * SEA_TH * sp;
    if (dy > -0.004) return null;
    var t = SEA_CAMY / -dy;
    return t > 120 ? null : [dx * t, dz * t];
  }
  function seaPointer(e, down) {
    var now = performance.now();
    sea.touched = now;
    if (!sea.gl || sea.still || sea.mode !== "moving") return;
    if (!down && (now - sea.lastRip < 300 || (sea.lastPt && Math.abs(e.clientX - sea.lastPt[0]) + Math.abs(e.clientY - sea.lastPt[1]) < 40))) return;
    var p = seaPoint(e.clientX, e.clientY);
    if (!p) return;
    sea.lastRip = now;
    sea.lastPt = [e.clientX, e.clientY];
    sea.rip[sea.ripN] = { x: p[0], z: p[1], t: now, s: down ? 1 : 0.6 };
    sea.ripN = (sea.ripN + 1) % SEA_RIPS;
  }
  function seaView(on) {
    var root = document.documentElement;
    if (on === sea.view) return;
    sea.view = on;
    if (vzOn()) vz.world.wake();
    root.classList.toggle("sea-view", on);
    seaBtn.setAttribute("aria-pressed", on ? "true" : "false");
    if (on) {
      if (!seaBar) {
        seaBar = h("div", { class: "sea-bar", role: "group", "aria-label": "The sea" },
          h("button", { type: "button", class: "icon-btn", "aria-label": "Switch between light and dark", on: { click: function () { document.getElementById("theme").click(); } } }, "◐"),
          h("button", { type: "button", class: "sea-back", on: { click: function () { seaView(false); } } }, "Back"));
        document.body.appendChild(seaBar);
      }
      seaBar.classList.remove("hidden");
      if (!sea.still) {
        var t = ((performance.now() - sea.t0) / 1000) % 1800, ph = (((t - sea.waveOff) % 120) + 120) % 120 / 120;
        if (ph > 0.8) sea.waveOff = t;
      }
      seaBar.lastChild.focus();
    } else {
      seaBar.classList.add("hidden");
      seaBtn.focus();
    }
    seaWake();
    seaKick();
  }
  function seaWake() {
    var root = document.documentElement;
    clearTimeout(seaIdleT);
    root.classList.remove("sea-still");
    if (sea.view) seaIdleT = setTimeout(function () { root.classList.add("sea-still"); }, 2500);
  }
  seaBtn.addEventListener("click", function () { seaView(!sea.view); });
  document.addEventListener("keydown", function (e) { if (sea.view && e.key === "Escape") { e.preventDefault(); seaView(false); } });
  window.addEventListener("hashchange", function () { seaView(false); });
  ["pointermove", "pointerdown", "keydown", "wheel"].forEach(function (ev) { window.addEventListener(ev, function () { if (sea.view) seaWake(); }, { passive: true }); });
  window.addEventListener("resize", seaResize);
  ["keydown", "scroll", "wheel"].forEach(function (ev) { window.addEventListener(ev, function () { sea.touched = performance.now(); }, { passive: true }); });
  window.addEventListener("pointermove", function (e) { seaPointer(e, false); }, { passive: true });
  window.addEventListener("pointerdown", function (e) { seaPointer(e, true); }, { passive: true });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) seaKick(); });
  var snd = { ctx: null, on: false, nodes: null, timer: 0, stopT: 0 };
  var sndBtn = document.getElementById("soundview");
  var SND_RISE = 52, SND_OCT = 7, SND_LOW = 27.5;
  function seaWaveAt(now) {
    var t = ((now - sea.t0) / 1000) % 1800, ph = (((t - sea.waveOff) % 120) + 120) % 120 / 120;
    return seaEase(0, 0.33, ph) * (1 - seaEase(0.46, 0.75, ph));
  }
  function sndNoise(ctx, secs, brown) {
    var n = Math.floor(ctx.sampleRate * secs), buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c), last = 0;
      for (var i = 0; i < n; i++) {
        var w = Math.random() * 2 - 1;
        if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w * 0.5;
      }
    }
    return buf;
  }
  function sndLoop(ctx, buf, to) {
    var s = ctx.createBufferSource();
    s.buffer = buf; s.loop = true; s.connect(to); s.start();
    return s;
  }
  function sndFilter(ctx, type, f, q, to) {
    var x = ctx.createBiquadFilter();
    x.type = type; x.frequency.value = f; x.Q.value = q; x.connect(to);
    return x;
  }
  function sndGain(ctx, v, to) { var g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }
  function sndOsc(ctx, type, f, to) { var o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; }
  function sndCtx() {
    if (!snd.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      snd.ctx = new AC();
      snd.ctx.onstatechange = function () { sndShow(snd.on, sndWaiting()); };
    }
    return snd.ctx;
  }
  function sndBuild() {
    var ctx = sndCtx(), n = {};
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.ratio.value = 4; comp.attack.value = 0.05; comp.release.value = 0.6;
    comp.connect(ctx.destination);
    n.master = sndGain(ctx, 0, comp);
    n.roar = sndGain(ctx, 0.4, n.master);
    n.roarF = sndFilter(ctx, "lowpass", 260, 0.5, n.roar);
    sndLoop(ctx, sndNoise(ctx, 9, true), n.roarF);
    n.wash = sndGain(ctx, 0.05, n.master);
    sndLoop(ctx, sndNoise(ctx, 7, false), sndFilter(ctx, "bandpass", 650, 0.6, n.wash));
    n.drone = sndGain(ctx, 0.16, n.master);
    var dF = sndFilter(ctx, "lowpass", 220, 0.7, n.drone);
    sndOsc(ctx, "sine", 41.2, sndGain(ctx, 0.9, dF));
    sndOsc(ctx, "sine", 41.55, sndGain(ctx, 0.9, dF));
    sndOsc(ctx, "triangle", 82.4, sndGain(ctx, 0.35, dF));
    sndOsc(ctx, "triangle", 61.7, sndGain(ctx, 0.18, dF));
    n.dis = sndGain(ctx, 0, dF);
    sndOsc(ctx, "triangle", 87.3, n.dis);
    n.rise = sndGain(ctx, 0.03, n.master);
    var rF = sndFilter(ctx, "lowpass", 1400, 0.5, n.rise);
    n.oct = [];
    for (var i = 0; i < SND_OCT; i++) {
      var g = sndGain(ctx, 0, rF);
      n.oct.push({ g: g, o: sndOsc(ctx, "sine", SND_LOW * Math.pow(2, i), g), f: 0 });
    }
    n.rain = sndGain(ctx, 1.7, n.master);
    fetch("rain.m4a", { credentials: "same-origin" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.arrayBuffer();
    }).then(function (b) {
      return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); });
    }).then(function (buf) { sndLoop(ctx, buf, n.rain); }).catch(function (e) {
      if (window.console) console.warn("the rain didn't load:", e && e.message);
    });
    snd.nodes = n;
  }
  function sndTick() {
    var n = snd.nodes, ctx = snd.ctx, now = performance.now(), at = ctx.currentTime, k = 0.4;
    if (ctx.state !== "running") return;
    var wave = seaWaveAt(now), s = now / 1000;
    var swell = 0.5 + 0.5 * Math.sin(s * 2 * Math.PI / 11) * Math.sin(s * 2 * Math.PI / 37 + 1);
    n.roar.gain.setTargetAtTime(0.32 + 0.85 * wave + 0.12 * swell, at, k);
    n.roarF.frequency.setTargetAtTime(200 + 420 * wave + 60 * swell, at, k);
    n.wash.gain.setTargetAtTime(0.03 + 0.07 * swell + 0.09 * wave * wave, at, k);
    n.drone.gain.setTargetAtTime(0.13 + 0.2 * wave, at, 1.5);
    n.dis.gain.setTargetAtTime(0.25 * wave * wave, at, 2);
    n.rise.gain.setTargetAtTime(0.022 + 0.03 * wave, at, 1.5);
    var pos = (s / SND_RISE) % SND_OCT;
    n.oct.forEach(function (x, i) {
      var p = (i + pos) % SND_OCT, f = SND_LOW * Math.pow(2, p);
      var a = Math.exp(-Math.pow((p - SND_OCT / 2) / 1.15, 2));
      if (f < x.f) x.o.frequency.setValueAtTime(f, at); else x.o.frequency.setTargetAtTime(f, at, 0.1);
      x.f = f;
      x.g.gain.setTargetAtTime(a, at, 0.2);
    });
  }
  function sndWaiting() { return snd.on && !(snd.ctx && snd.ctx.state === "running") && !document.hidden; }
  function sndShow(on, waiting) {
    sndBtn.setAttribute("aria-pressed", on ? "true" : "false");
    sndBtn.classList.toggle("snd-wait", !!waiting);
    var label = waiting ? "The sea's sound starts at your first click or tap" : on ? "Stop the sea's sound" : "Play the sea's sound";
    sndBtn.setAttribute("aria-label", label);
    sndBtn.title = label;
  }
  function sndWanted() {
    var v = null;
    try { v = localStorage.getItem("sound"); } catch (e) {  }
    return v !== "off";
  }
  function sndKeep(on) { try { localStorage.setItem("sound", on ? "on" : "off"); } catch (e) {  } }
  function sndFirstTouch(e) {
    if (!sndWaiting() || (e.type === "keydown" && (e.key === "Escape" || e.key === "Esc"))) return;
    if (e.target && e.target.closest && e.target.closest("#soundview")) return;
    sndSet(true);
  }
  function sndSet(on) {
    snd.on = on;
    sndShow(on, sndWaiting());
    clearTimeout(snd.stopT);
    clearInterval(snd.timer);
    if (on) {
      if (!snd.nodes) sndBuild();
      var p = snd.ctx.resume();
      if (p && p.catch) p.catch(function () {  });
      sndShow(true, sndWaiting());
      sndTick();
      snd.timer = setInterval(sndTick, 200);
      var g = snd.nodes.master.gain, at = snd.ctx.currentTime;
      g.cancelScheduledValues(at); g.setValueAtTime(g.value, at); g.linearRampToValueAtTime(0.9, at + 4);
    } else if (snd.ctx) {
      var m = snd.nodes.master.gain, t = snd.ctx.currentTime;
      m.cancelScheduledValues(t); m.setValueAtTime(m.value, t); m.linearRampToValueAtTime(0, t + 1.2);
      snd.stopT = setTimeout(function () { if (!snd.on) snd.ctx.suspend(); }, 1400);
    }
  }
  if (sndBtn && (window.AudioContext || window.webkitAudioContext) && window.fetch && window.Promise) {
    sndBtn.classList.remove("hidden");
    sndBtn.addEventListener("click", function () {
      if (sndWaiting()) { sndSet(true); return; }
      sndSet(!snd.on);
      sndKeep(snd.on);
    });
    ["click", "keydown", "touchend"].forEach(function (ev) { window.addEventListener(ev, sndFirstTouch, true); });
    if (sndWanted()) {
      snd.on = true;
      var pol = null;
      try { pol = navigator.getAutoplayPolicy ? navigator.getAutoplayPolicy("audiocontext") : null; } catch (e) {  }
      if (pol === "allowed" || (pol === null && sndCtx().state === "running")) sndSet(true);
      else sndShow(true, true);
    }
    document.addEventListener("visibilitychange", function () {
      if (!snd.on || !snd.ctx) return;
      if (document.hidden) { clearInterval(snd.timer); snd.ctx.suspend(); }
      else { snd.ctx.resume(); sndTick(); snd.timer = setInterval(sndTick, 200); }
    });
  }
  if (window.matchMedia) {
    var seaMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (seaMq.addEventListener) seaMq.addEventListener("change", seaApply);
    if (mq && mq.addEventListener) mq.addEventListener("change", seaKick);
  }
  seaApply();
  var skinN = 0, holeRO = null, holeT = 0;
  var FREE = { cell: 8, padX: 14, padY: 12, text: 16, box: 12, apart: 24, minW: 150, minH: 72, minArea: 18000, most: 2 };
  var FREE_ATOM = /^(TABLE|IMG|CANVAS|INPUT|SELECT|BUTTON|TEXTAREA|VIDEO|IFRAME|HR|PRE|svg)$/;
  function rrPath(x, y, w, hh, r) {
    r = Math.max(0, Math.min(r, w / 2, hh / 2));
    return "M" + (x + r) + "," + y + "H" + (x + w - r) + "A" + r + "," + r + " 0 0 1 " + (x + w) + "," + (y + r) + "V" + (y + hh - r)
      + "A" + r + "," + r + " 0 0 1 " + (x + w - r) + "," + (y + hh) + "H" + (x + r) + "A" + r + "," + r + " 0 0 1 " + x + "," + (y + hh - r)
      + "V" + (y + r) + "A" + r + "," + r + " 0 0 1 " + (x + r) + "," + y + "Z";
  }
  function voidRects(c, ox, oy) {
    var out = [], groups = [];
    c.querySelectorAll("td.void").forEach(function (td) {
      var r = td.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var tb = td.parentNode && td.parentNode.parentNode, key = td.getAttribute("data-void") || "", g = null;
      for (var i = 0; i < groups.length; i++) if (groups[i].tb === tb && groups[i].key === key) g = groups[i];
      if (!g) groups.push({ tb: tb, key: key, l: r.left, t: r.top, r: r.right, b: r.bottom, wrap: td.closest(".tbl-wrap") });
      else { g.l = Math.min(g.l, r.left); g.t = Math.min(g.t, r.top); g.r = Math.max(g.r, r.right); g.b = Math.max(g.b, r.bottom); }
    });
    groups.forEach(function (g) {
      var l = g.l + 4, t = g.t + 3, r = g.r - 4, b = g.b - 3;
      if (g.wrap) {
        var w = g.wrap.getBoundingClientRect();
        l = Math.max(l, w.left);
        r = Math.min(r, w.right);
      }
      l = Math.max(l, ox + 8);
      r = Math.min(r, ox + c.clientWidth - 8);
      if (r - l >= 40 && b - t >= 18) out.push([l - ox, t - oy, r - l, b - t]);
    });
    return out;
  }
  function seeThrough(v) { return !v || v === "transparent" || /[,\/]\s*0(\.0*)?\s*\)$/.test(v); }
  function boxed(cs) {
    if (!seeThrough(cs.backgroundColor) || cs.backgroundImage !== "none" || cs.boxShadow !== "none") return true;
    return ["Top", "Right", "Bottom", "Left"].some(function (s) { return cs["border" + s + "Style"] !== "none" && parseFloat(cs["border" + s + "Width"]) > 0; });
  }
  function ruled(cs) {
    if (!seeThrough(cs.backgroundColor) || cs.backgroundImage !== "none" || cs.boxShadow !== "none") return false;
    function on(s) { return cs["border" + s + "Style"] !== "none" && parseFloat(cs["border" + s + "Width"]) > 0; }
    return !on("Left") && !on("Right") && (on("Top") || on("Bottom"));
  }
  function freeRects(c, ox, oy) {
    var F = FREE, most = c.classList.contains("many-windows") ? 6 : F.most, cols = Math.floor((c.clientWidth - 2 * F.padX) / F.cell), rows = Math.floor((c.clientHeight - 2 * F.padY) / F.cell);
    if (cols * F.cell < F.minW || rows * F.cell < F.minH) return [];
    var occ = new Uint8Array(cols * rows), gx = ox + F.padX, gy = oy + F.padY, rng = document.createRange(), bb = null;
    function mark(l, t, r, b, m) {
      if (bb) { bb.l = Math.min(bb.l, l); bb.t = Math.min(bb.t, t); bb.r = Math.max(bb.r, r); bb.b = Math.max(bb.b, b); return; }
      var c0 = Math.max(0, Math.floor((l - m - gx) / F.cell)), c1 = Math.min(cols, Math.ceil((r + m - gx) / F.cell));
      var r0 = Math.max(0, Math.floor((t - m - gy) / F.cell)), r1 = Math.min(rows, Math.ceil((b + m - gy) / F.cell));
      for (var y = r0; y < r1; y++) if (c1 > c0) occ.fill(1, y * cols + c0, y * cols + c1);
    }
    function walk(el) { for (var n = el.firstChild; n; n = n.nextSibling) visit(n); }
    function visit(n) {
      if (n.nodeType === 3) {
        if (!/\S/.test(n.nodeValue)) return;
        rng.selectNodeContents(n);
        var rs = rng.getClientRects();
        for (var i = 0; i < rs.length; i++) if (rs[i].width) mark(rs[i].left, rs[i].top, rs[i].right, rs[i].bottom, F.text);
        return;
      }
      if (n.nodeType !== 1 || n.classList.contains("card-skin") || n.classList.contains("sr-only")) return;
      var r = n.getBoundingClientRect(), cs = getComputedStyle(n);
      if (!r.width && !r.height) { if (cs.display === "contents") walk(n); return; }
      if (n.tagName === "svg" && n.classList.contains("sea-open")) {
        n.querySelectorAll("text, path, line, rect, circle, polyline, polygon").forEach(function (m) {
          if (m.classList.contains("hit") || m.classList.contains("mk-hit")) return;
          var q = m.getBoundingClientRect();
          if (q.width || q.height) mark(q.left, q.top, q.right, q.bottom, m.tagName === "text" ? F.text : F.box);
        });
        return;
      }
      var atom = FREE_ATOM.test(n.tagName) || n.classList.contains("card-h") || cs.overflowX !== "visible" || cs.overflowY !== "visible";
      if (!atom && ruled(cs)) {
        if (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== "none") mark(r.left, r.top, r.right, r.top + 1, F.box);
        if (parseFloat(cs.borderBottomWidth) > 0 && cs.borderBottomStyle !== "none") mark(r.left, r.bottom - 1, r.right, r.bottom, F.box);
        walk(n);
        return;
      }
      if (atom || boxed(cs)) {
        mark(r.left, r.top, r.right, r.bottom, F.box);
      } else if (n.tagName === "DETAILS" && !n.open) {
        var sm = n.querySelector(":scope > summary");
        if (sm) visit(sm);
      } else if (!bb && r.height <= 64 && cs.display !== "inline") {
        bb = { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity };
        walk(n);
        var row = bb;
        bb = null;
        if (row.r > row.l) mark(row.l, row.t, row.r, row.b, F.text);
      } else walk(n);
    }
    walk(c);
    var out = [], hgt = new Int32Array(cols);
    for (var k = 0; k < most; k++) {
      var best = null, bestA = 0, x, y;
      hgt.fill(0);
      for (y = 0; y < rows; y++) {
        for (x = 0; x < cols; x++) hgt[x] = occ[y * cols + x] ? 0 : hgt[x] + 1;
        var st = [];
        for (x = 0; x <= cols; x++) {
          var v = x < cols ? hgt[x] : 0;
          while (st.length && hgt[st[st.length - 1]] >= v) {
            var hh = hgt[st.pop()], left = st.length ? st[st.length - 1] + 1 : 0, w = x - left;
            if (w * F.cell >= F.minW && hh * F.cell >= F.minH && w * hh > bestA) { bestA = w * hh; best = [left, y - hh + 1, w, hh]; }
          }
          st.push(x);
        }
      }
      if (!best || bestA * F.cell * F.cell < F.minArea || (out.length && bestA * F.cell * F.cell < 0.4 * out[0][2] * out[0][3])) break;
      var q = [F.padX + best[0] * F.cell, F.padY + best[1] * F.cell, best[2] * F.cell, best[3] * F.cell];
      out.push(q);
      mark(ox + q[0], oy + q[1], ox + q[0] + q[2], oy + q[1] + q[3], F.apart);
    }
    return out;
  }
  function holeSnap(el) { var r = el.getBoundingClientRect(); el.seaSz = [r.width, r.height]; }
  function holeRects(c) {
    var cr = c.getBoundingClientRect(), ox = cr.left + c.clientLeft, oy = cr.top + c.clientTop, key = c.clientWidth + "x" + c.clientHeight;
    if (!c.seaFree || c.seaFree.key !== key || c.seaDirty) {
      c.seaFree = { key: key, rects: freeRects(c, ox, oy) };
      c.seaDirty = false;
      holeSnap(c);
      for (var k = 0; k < c.children.length; k++) holeSnap(c.children[k]);
    }
    return voidRects(c, ox, oy).concat(c.seaFree.rects);
  }
  function skinCard(c, rects) {
    rects = rects.map(function (q) { return [Math.round(q[0]), Math.round(q[1]), Math.round(q[2]), Math.round(q[3])]; });
    var sq = !document.documentElement.classList.contains("classic");
    var w = c.clientWidth, hh = c.clientHeight, key = rects.length ? w + "x" + hh + (sq ? "s" : "") + ":" + rects.join(";") : "";
    var old = c.querySelector(":scope > svg.card-skin");
    if (key === (c.seaKey || "") && (!key || old)) return;
    c.seaKey = key;
    if (old) old.remove();
    if (!rects.length) { c.classList.remove("holed"); return; }
    var id = c.getAttribute("data-skin");
    if (!id) { id = String(++skinN); c.setAttribute("data-skin", id); }
    var d = rrPath(0, 0, w, hh, sq ? 0 : 9), defs = sv("defs"), extra = [];
    rects.forEach(function (q, i) {
      var r = Math.min(sq ? 0 : 10, q[2] / 2, q[3] / 2), hole = rrPath(q[0], q[1], q[2], q[3], r), gid = "skin" + id + "-" + i;
      d += hole;
      defs.appendChild(sv("linearGradient", { id: gid + "s", x1: "0", y1: "0", x2: "0", y2: "1" },
        sv("stop", { offset: "0", class: "sk-a" }), sv("stop", { offset: String(Math.min(0.5, 14 / q[3])), class: "sk-b" })));
      defs.appendChild(sv("linearGradient", { id: gid + "g", x1: "0", y1: "0", x2: "1", y2: "1" },
        sv("stop", { offset: "0", class: "sk-g1" }), sv("stop", { offset: "0.32", class: "sk-g0" }), sv("stop", { offset: "0.58", class: "sk-g2" }), sv("stop", { offset: "1", class: "sk-g0" })));
      extra.push(sv("path", { d: hole, class: "shade", fill: "url(#" + gid + "s)" }), sv("path", { d: hole, class: "sheen", fill: "url(#" + gid + "g)" }),
        sv("path", { d: hole, class: "rim-o" }), sv("path", { d: rrPath(q[0] + 1.5, q[1] + 1.5, q[2] - 3, q[3] - 3, Math.max(0, r - 1.5)), class: "rim" }));
    });
    c.insertBefore(sv("svg", { class: "card-skin", width: w, height: hh, viewBox: "0 0 " + w + " " + hh, "aria-hidden": "true", focusable: "false" },
      defs, sv("path", { d: d, class: "skin" }), extra), c.firstChild);
    c.classList.add("holed");
  }
  function cutHoles() {
    holeT = 0;
    var on = document.documentElement.classList.contains("sea");
    main.querySelectorAll(".card").forEach(function (c) {
      skinCard(c, on ? holeRects(c) : []);
      if (on && holeRO && !c.seaWatched) {
        c.seaWatched = true;
        holeRO.observe(c, { box: "border-box" });
        for (var k = 0; k < c.children.length; k++) if (!c.children[k].classList.contains("card-skin")) holeRO.observe(c.children[k], { box: "border-box" });
      }
    });
  }
  function holesNew() { if (holeRO) holeRO.disconnect(); cutHoles(); }
  function holesSoon() { if (!holeT) holeT = requestAnimationFrame(cutHoles); }
  function holesAll() { main.querySelectorAll(".card").forEach(function (c) { c.seaDirty = true; }); holesSoon(); }
  function holeSeen(entries) {
    var any = false;
    entries.forEach(function (e) {
      var el = e.target, b = e.borderBoxSize && (e.borderBoxSize[0] || e.borderBoxSize), s = el.seaSz;
      if (b && s && Math.abs(b.inlineSize - s[0]) < 1.5 && Math.abs(b.blockSize - s[1]) < 1.5) return;
      var c = el.classList.contains("card") ? el : el.parentNode;
      if (c) c.seaDirty = true;
      any = true;
    });
    if (any) holesSoon();
  }
  if (window.ResizeObserver) holeRO = new ResizeObserver(holeSeen);
  main.addEventListener("scroll", function (e) { if (e.target.classList && e.target.classList.contains("tbl-wrap")) holesSoon(); }, true);
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(holesAll);
    if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", holesAll);
  }
  function pts(v) {
    if (!isNum(v)) return "–";
    var a = Math.abs(v).toFixed(1);
    return a === "0.0" ? a : (v < 0 ? MINUS : "+") + a;
  }
  function fold(key, label, body, onOpen) {
    var d = h("details", { class: "fold" }, h("summary", null, label), body);
    if (ui.open[key]) d.open = true;
    d.addEventListener("toggle", function () {
      if (!!ui.open[key] !== d.open) { ui.open[key] = d.open; saveUi(); }
      if (d.open && onOpen) onOpen();
    });
    return d;
  }
  var WORLD_GROUP = [["AI", ["korea_chips", "tsmc", "gpu_h100", "gpu_b200", "plans", "open_models", "open_china"]], ["Jobs", ["indeed_us", "indeed_software", "indeed_ai_share"]], ["Travel and power", ["tsa", "grid_pjm", "grid_texas"]]];
  function worldGroup(r) { for (var i = 0; i < WORLD_GROUP.length; i++) if (WORLD_GROUP[i][1].indexOf(r.key) >= 0) return i; return i; }
  ui.worldRow = "";
  function worldVal(r, v) { return !isNum(v) ? "–" : r.unit === "yoy" || r.unit === "usual" ? sgn(v) + fx(Math.abs(v), v && Math.abs(v) < 9.95 ? 1 : 0) + "%" : r.unit === "share" ? fx(v, 1) + "%" : r.unit === "count" ? abbr(v) : r.unit === "usd" ? "$" + fx(v, 2) : r.unit === "usdb" ? "$" + fx(v, 0) + "B" : fx(v, 1); }
  function worldDay(r, ds) { return !ds ? "–" : r.per === "month" ? MONTHS[new Date(dayMs(ds)).getUTCMonth()] : dayLabel(ds); }
  var WORLD_UNIT = { yoy: "change on the year", usual: "against usual", usd: "dollars an hour", usdb: "billions of dollars", share: "share", index: "index", count: "in 30 days" };
  function worldDataCard(w) {
    var rows = ((w || {}).rows || []).slice().sort(function (a, b) { return worldGroup(a) - worldGroup(b); });
    if (!rows.length) return null;
    var sel = rows.filter(function (r) { return r.key === ui.worldRow; })[0] || rows[0];
    var flat = window.matchMedia("(max-width: 1000px)").matches;
    var rowTop = function (r) { var tr = document.querySelectorAll(".world-tbl tbody > tr:not(.wdt-chart):not(.wdt-group)")[rows.indexOf(r)]; return tr ? tr.getBoundingClientRect().top : 0; };
    var pick = function (r) { var was = rowTop(r); ui.worldRow = r.key; rerender(); if (flat) window.scrollBy(0, rowTop(r) - was); };
    var tbl = simpleTable([
      { label: "Reading", cls: "wdt-name", get: function (r) {
        return [h("button", { type: "button", class: "link", "aria-pressed": r === sel ? "true" : "false" }, r.name), h("div", { class: "small muted" }, r.says)]; } },
      { label: "Latest", num: true, get: function (r) { return [h("b", null, worldVal(r, r.now)), h("div", { class: "small muted" }, (r.level ? r.level + ", " : "") + worldDay(r, r.day))]; } },
      { label: "Before", num: true, get: function (r) { return [worldVal(r, r.prev), h("div", { class: "small muted" }, worldDay(r, r.prev_day))]; } },
      { label: "Next", num: true, cls: "wdt-next", get: function (r) { return r.missing ? h("span", { class: "small" }, "due " + dayLabel(r.next) + ", not in yet") : r.next ? "~" + dayLabel(r.next).replace(" ", "\u00a0") : r.every || "–"; } }
    ], rows, { cls: "compact world-tbl", onClick: pick });
    var trs = [].slice.call(tbl.querySelectorAll("tbody > tr"));
    trs.forEach(function (tr, i) {
      var g = worldGroup(rows[i]);
      if (rows[i] === sel) tr.className += " on";
      if (!i || worldGroup(rows[i - 1]) !== g) tr.parentNode.insertBefore(h("tr", { class: "wdt-group" }, h("th", { colspan: 4, scope: "rowgroup" }, (WORLD_GROUP[g] || ["More"])[0])), tr);
    });
    var pts = sel.series.map(function (p) { return [dayMs(p[0]), p[1]]; }), levels = {};
    sel.series.forEach(function (p) { levels[dayMs(p[0])] = p[2]; });
    var chart = h("div", null,
      h("div", { class: "world-h" }, h("b", null, sel.name), h("span", { class: "small muted" }, " " + WORLD_UNIT[sel.unit] + " · "), h("a", { class: "small", href: safeHref(sel.url), target: "_blank", rel: "noopener noreferrer" }, sel.src)),
      chartOrTable("world", function (el, wd) {
        plot(el, wd, { height: 170, margin: { l: 48, r: 14, t: 10, b: 24 }, xTicks: timeTicks, xFmt: function (x) { var ds = new Date(x).toISOString().slice(0, 10); return worldDay(sel, ds) + (levels[x] ? " · " + levels[x] : ""); },
          yFmt: function (v) { return worldVal(sel, v); }, tipFmt: function (v) { return worldVal(sel, v); }, yZero: sel.unit === "yoy" || sel.unit === "usual", aria: sel.name,
          series: [{ name: sel.name, cls: "s-blue", sw: "sw-blue", points: pts }] });
      }, function () {
        return simpleTable([{ label: "Through", get: function (p) { var d = dayLabel(p[0], true); return p[3] ? h("a", { href: safeHref(p[3]), target: "_blank", rel: "noopener noreferrer" }, d) : d; } }, { label: sel.name, num: true, get: function (p) { return worldVal(sel, p[1]); } }]
          .concat(sel.unit === "yoy" ? [{ label: "Amount", num: true, get: function (p) { return p[2] || "–"; } }] : []), sel.series.slice().reverse().slice(0, 400), { cls: "compact" });
      }));
    if (flat) { var at = trs[rows.indexOf(sel)]; at.parentNode.insertBefore(h("tr", { class: "wdt-chart" }, h("td", { colspan: 4 }, chart)), at.nextSibling); }
    return card("World data", { sub: "early readings, ahead of results and official statistics · chips checked " + dayLabel(w.checked), actions: tableToggle("world") },
      flat ? h("div", { class: "tbl-wrap" }, tbl) : h("div", { class: "grid g2 world-grid" }, h("div", { class: "tbl-wrap" }, tbl), chart));
  }
  var SG_CAT = { science: { hue: "blue", shape: "diamond" }, money: { hue: "orange", shape: "square" }, safety: { hue: "aqua", shape: "tri" } };
  var CO_HUE = { MSFT: "blue", AMZN: "orange", GOOGL: "aqua", META: "yellow", ORCL: "magenta", CRWV: "green", APLD: "violet" };
  var LANE_HUE = { credit: "blue", gov: "orange", public: "aqua", legal: "yellow" };
  var SEV_RANK = { critical: 0, serious: 1, warning: 2, good: 3, neutral: 4 };
  var MO_MS = 30.44 * 864e5;
  ui.sg = { scale: "linear", range: "2023", who: "all", cat: "", lanesAll: false, pick: [], law: "same" };
  var LABELLED = { "GPT-2": 1, "GPT-4": 1, "GPT-5": 1, "Claude Opus 4.6": 1, "GPT-6 Astra": 1 };
  function hrs(v) {
    if (!isNum(v)) return "–";
    if (v < 1 / 60) return Math.max(1, Math.round(v * 3600)) + " sec";
    if (v < 1) return Math.round(v * 60) + " min";
    if (v < 10) return trimZ(v.toFixed(1)) + " hr";
    return Math.round(v).toLocaleString("en-US") + " hr";
  }
  function monthYear(ds) { return ds ? MONTHS[new Date(dayMs(ds)).getUTCMonth()] + " " + new Date(dayMs(ds)).getUTCFullYear() : "–"; }
  function msMonth(t) { var x = new Date(t); return MONTHS[x.getUTCMonth()] + " " + x.getUTCFullYear(); }
  function pct0(v) { return isNum(v) ? Math.round(v * 100) + "%" : "–"; }
  function shapeEl(shape, x, y, s, cls) {
    if (shape === "diamond") return sv("path", { class: cls, d: "M" + rd(x) + "," + rd(y - s) + "L" + rd(x + s) + "," + rd(y) + "L" + rd(x) + "," + rd(y + s) + "L" + rd(x - s) + "," + rd(y) + "Z" });
    if (shape === "square") return sv("rect", { class: cls, x: rd(x - s * 0.8), y: rd(y - s * 0.8), width: rd(s * 1.6), height: rd(s * 1.6), rx: 1.5 });
    if (shape === "tri") return sv("path", { class: cls, d: triPath(x, y, s, true) });
    return sv("circle", { class: cls, cx: rd(x), cy: rd(y), r: s * 0.8 });
  }
  var TIP_MAX = 8;
  function showStack(ms, foot, ev) {
    var list = ms.slice(), n = Math.min(TIP_MAX, list.length), box;
    if (list.every(function (m) { return isNum(m.t); })) list.sort(function (a, b) { return b.t - a.t; });
    function draw(tight) {
      box = h("div", { class: "tip-stack" + (tight ? " tight" : "") }, list.slice(0, n).map(function (m) { return m.tip(true); }),
        list.length > n ? h("div", { class: "tip-more" }, "and " + (list.length - n) + " more") : null, foot ? h("div", { class: "tip-more" }, foot) : null);
      showTip(box, ev);
      return tipEl.getBoundingClientRect().height <= window.innerHeight - 16;
    }
    if (draw(false)) return;
    while (!draw(true) && n > 2) n--;
  }
  function hoverLayer(svg, box, marks, fallback, leave, pick) {
    var hit = sv("rect", { class: "hit", x: box.l, y: box.t, width: Math.max(1, box.r - box.l), height: Math.max(1, box.b - box.t) });
    function find(ev) {
      var r = svg.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, reach = ev.pointerType === "touch" ? 22 : 15;
      var ms = marks.map(function (m) { return { m: m, d: (m.x - x) * (m.x - x) + (m.y - y) * (m.y - y) }; })
        .filter(function (o) { return o.d < reach * reach; }).sort(function (a, b) { return a.d - b.d; }).map(function (o) { return o.m; });
      return { ms: ms, x: x, y: y };
    }
    function show(ms, ev) {
      if (ms.length === 1) showTip(ms[0].tip(), ev);
      else showStack(ms, ev.pointerType === "touch" ? null : pick ? "Click to find them in the list." : ms[0].url ? "Click opens the source of " + ms[0].name + "." : null, ev);
    }
    hit.addEventListener("pointermove", function (ev) {
      var f = find(ev);
      if (f.ms.length) { if (leave) leave(); hit.style.cursor = f.ms[0].url || (pick && f.ms.length > 1) ? "pointer" : "default"; show(f.ms, ev); }
      else { hit.style.cursor = "crosshair"; if (fallback) fallback(f.x, f.y, ev); else hideTip(); }
    });
    hit.addEventListener("pointerleave", function () { if (leave) leave(); hideTip(); });
    hit.addEventListener("click", function (ev) {
      var f = find(ev);
      if (!f.ms.length) return;
      if (ev.pointerType === "touch") show(f.ms, ev);
      else if (pick && f.ms.length > 1) pick(f.ms);
      else if (f.ms[0].url) window.open(safeHref(f.ms[0].url), "_blank", "noopener,noreferrer");
      else show(f.ms, ev);
    });
    svg.appendChild(hit);
  }
  function curveChart(el, width, c) {
    var logMode = ui.sg.scale === "log", close = ui.sg.range === "1y", x0 = sgFrom(c), x1 = close ? dayMs(c.today) + 92 * 864e5 : Date.UTC(2028, 0, 1);
    var W = Math.max(300, Math.floor(width)), narrow = W < 600, H = narrow ? 320 : 400;
    var M = { l: 50, r: narrow ? 10 : 84, t: narrow ? 44 : 34, b: 26 };
    var pl = M.l, pr = W - M.r, pt = M.t, pb = H - M.b;
    var xs = linear(x0, x1, pl, pr);
    var pts = c.points.map(function (p) { return Object.assign({ t: dayMs(p.d) }, p); }).filter(function (p) { return p.t >= x0; });
    var front = pts.filter(function (p) { return p.frontier; });
    if (close) front = c.points.map(function (p) { return Object.assign({ t: dayMs(p.d) }, p); }).filter(function (p) { return p.frontier && p.t < x0; }).slice(-1).concat(front);
    var t0 = dayMs(c.projection.from), h0 = c.projection.h, pace = c.pace;
    function proj(t, months) { return h0 * Math.pow(2, (t - t0) / (months * MO_MS)); }
    var y0, y1, ys, ticks;
    if (logMode) {
      var lowest = Math.min.apply(null, pts.map(function (p) { return p.h; }));
      var steps = [1 / 3600, 10 / 3600, 1 / 60, 10 / 60, 1, 10, 100, 1000, 10000];
      y0 = steps.filter(function (s) { return s <= lowest / 1.3; }).pop() || steps[0];
      y1 = 10000;
      var l0 = Math.log10(y0), l1 = Math.log10(y1);
      ys = function (v) { return pb - (Math.log10(Math.max(v, y0 / 10)) - l0) / (l1 - l0) * (pb - pt); };
      ticks = steps.filter(function (s) { return s >= y0 && s <= y1; }).map(function (s) {
        return { v: s, label: s < 1 / 60 ? Math.round(s * 3600) + " sec" : s < 1 ? Math.round(s * 60) + " min" : (s >= 1000 ? abbr(s) : String(s)) + " hr" };
      });
    } else {
      var nt = niceTicks(0, close ? proj(x1, pace.months) * 1.3 : Math.max(h0 * 5, 50), 4);
      y0 = 0; y1 = nt.hi;
      ys = linear(0, y1, pb, pt);
      ticks = nt.ticks.map(function (v) { return { v: v, label: v ? abbr(v) + " hr" : "0" }; });
    }
    var svg = sv("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img",
      "aria-label": "Length of task AI can finish half the time, by model release date, " + (logMode ? "log" : "linear") + " scale, with a projection to 2028" });
    var clip = "sgclip" + (++uid);
    svg.appendChild(sv("defs", null, sv("clipPath", { id: clip }, sv("rect", { x: pl, y: pt - 1, width: pr - pl, height: pb - pt + 1 }))));
    ticks.forEach(function (tk) {
      var y = rd(ys(tk.v));
      svg.appendChild(sv("line", { class: "ax-grid", x1: pl, x2: pr, y1: y, y2: y }));
      svg.appendChild(sv("text", { class: "ax-text", x: pl - 6, y: y + 4, "text-anchor": "end" }, tk.label));
    });
    var bx0 = xs(dayMs(c.band.from)), bx1 = xs(dayMs(c.band.to));
    svg.appendChild(sv("rect", { class: "sg-band", x: rd(bx0), y: pt, width: rd(bx1 - bx0), height: pb - pt }));
    var labRows = [[], [], []];
    c.milestones.forEach(function (m) {
      var x = rd(xs(dayMs(m.d)));
      if (x < pl || x > pr) return;
      svg.appendChild(sv("line", { class: "ref-line", x1: x, x2: x, y1: pt, y2: pb }));
      var w = m.key.length * 7 + 6, cx = Math.min(x, W - w / 2 - 1), a = cx - w / 2, z = cx + w / 2;
      for (var r = 0; r < (narrow ? 3 : 2); r++) {
        if (labRows[r].some(function (s) { return !(z < s[0] || a > s[1]); })) continue;
        labRows[r].push([a, z]);
        svg.appendChild(sv("text", { class: "ref-text strong", x: rd(cx), y: pt - 6 - r * 11, "text-anchor": "middle" }, m.key));
        break;
      }
    });
    svg.appendChild(sv("text", { class: "ref-text", x: pl, y: 11 }, logMode ? "Hours of human work, log scale" : "Hours of human work"));
    var outLabs = [];
    c.refs.forEach(function (r) {
      if (r.h < y0 || r.h > y1) return;
      var y = rd(ys(r.h));
      if (!logMode && pb - y < 14) return;
      svg.appendChild(sv("line", { class: "ref-line faint", x1: pl, x2: narrow ? pr : pr + 3, y1: y, y2: y }));
      if (narrow) svg.appendChild(sv("text", { class: "ref-text", x: pl + 4, y: y - 3 }, r.label));
      else outLabs.push({ y: y + 4, t: r.label });
    });
    outLabs.sort(function (a, b) { return a.y - b.y; });
    for (var oi = 1; oi < outLabs.length; oi++) if (outLabs[oi].y - outLabs[oi - 1].y < 12) outLabs[oi].y = outLabs[oi - 1].y + 12;
    outLabs.forEach(function (l) { svg.appendChild(sv("text", { class: "ref-text", x: pr + 6, y: rd(l.y) }, l.t)); });
    var g = sv("g", { "clip-path": "url(#" + clip + ")" });
    svg.appendChild(g);
    var now = dayMs(c.today), xn = rd(xs(now));
    g.appendChild(sv("line", { class: "today-line", x1: xn, x2: xn, y1: pt, y2: pb }));
    var N = 80, fan = "", hiPts = [], loPts = [], mid = [];
    for (var i = 0; i <= N; i++) {
      var t = t0 + (x1 - t0) * i / N;
      hiPts.push([t, proj(t, pace.lo)]); loPts.push([t, proj(t, pace.hi)]); mid.push([t, proj(t, pace.months)]);
    }
    hiPts.forEach(function (p, k) { fan += (k ? "L" : "M") + rd(xs(p[0])) + "," + rd(Math.max(pt - 2, ys(p[1]))); });
    for (var k = loPts.length - 1; k >= 0; k--) fan += "L" + rd(xs(loPts[k][0])) + "," + rd(Math.max(pt - 2, ys(loPts[k][1])));
    g.appendChild(sv("path", { class: "sg-fan", d: fan + "Z" }));
    g.appendChild(sv("path", { class: "ln dashed s-ink", d: mid.map(function (p, k) { return (k ? "L" : "M") + rd(xs(p[0])) + "," + rd(Math.max(pt - 2, ys(p[1]))); }).join("") }));
    if (logMode) pts.forEach(function (p) {
      if (!isNum(p.lo) || !isNum(p.hi)) return;
      var x = rd(xs(p.t));
      g.appendChild(sv("line", { class: "sg-whisker", x1: x, x2: x, y1: rd(ys(p.lo)), y2: rd(ys(p.hi)) }));
    });
    g.appendChild(sv("path", { class: "ln s-ink", d: front.map(function (p, k) { return (k ? "L" : "M") + rd(xs(p.t)) + "," + rd(ys(p.h)); }).join("") }));
    var marks = [];
    pts.filter(function (p) { return !p.frontier; }).forEach(function (p) {
      var x = xs(p.t), y = ys(p.h);
      g.appendChild(sv("circle", { class: "sg-other", cx: rd(x), cy: rd(y), r: 3.5 }));
      marks.push({ x: x, y: y, t: p.t, name: p.name, tip: function () { return pointTip(p); } });
    });
    front.forEach(function (p) {
      if (p.t < x0) return;
      var x = xs(p.t), y = ys(p.h);
      g.appendChild(sv("circle", { class: "mk f-ink", cx: rd(x), cy: rd(y), r: 4.5 }));
      marks.push({ x: x, y: y, t: p.t, name: p.name, tip: function () { return pointTip(p); } });
    });
    function curveY(t) {
      if (t >= t0) return ys(proj(t, pace.months));
      for (var j = 0; j < front.length - 1; j++) {
        if (t >= front[j].t && t <= front[j + 1].t) {
          var a = ys(front[j].h), b = ys(front[j + 1].h);
          return a + (b - a) * (t - front[j].t) / Math.max(1, front[j + 1].t - front[j].t);
        }
      }
      return front.length ? ys(front[0].h) : pb;
    }
    function curveH(t) {
      if (t >= t0) return proj(t, pace.months);
      for (var j = 0; j < front.length - 1; j++) {
        if (t >= front[j].t && t <= front[j + 1].t) {
          var f = (t - front[j].t) / Math.max(1, front[j + 1].t - front[j].t);
          return logMode ? Math.exp(Math.log(front[j].h) + (Math.log(front[j + 1].h) - Math.log(front[j].h)) * f)
            : front[j].h + (front[j + 1].h - front[j].h) * f;
        }
      }
      return front.length ? front[0].h : null;
    }
    var groups = [];
    (c.events || []).filter(function (e) { return !ui.sg.cat || e.cat === ui.sg.cat; }).map(function (e) { var t = dayMs(e.d); return { e: e, t: t, x: xs(t), y: curveY(t) }; })
      .filter(function (p) { return p.x >= pl && p.x <= pr; }).sort(function (a, b) { return a.t - b.t; }).forEach(function (p) {
        var q = groups[groups.length - 1];
        if (q && Math.hypot(p.x - q.x, p.y - q.y) < 11) {
          q.list.push(p);
          q.x = q.list.reduce(function (s, r) { return s + r.x; }, 0) / q.list.length;
          q.y = q.list.reduce(function (s, r) { return s + r.y; }, 0) / q.list.length;
        } else groups.push({ x: p.x, y: p.y, list: [p] });
      });
    groups.forEach(function (q) {
      var many = q.list.length > 1, one = SG_CAT[q.list[0].e.cat] || SG_CAT.science;
      if (q.list.some(function (p) { return ui.sg.pick.indexOf(sgKey(p.e)) >= 0; })) g.appendChild(sv("circle", { class: "sg-pick", cx: rd(q.x), cy: rd(q.y), r: 14 }));
      if (many) {
        g.appendChild(sv("circle", { class: "sg-cluster", cx: rd(q.x), cy: rd(q.y), r: 8.5 }));
        g.appendChild(sv("text", { class: "sg-count", x: rd(q.x), y: rd(q.y + 4), "text-anchor": "middle" }, String(q.list.length)));
      } else g.appendChild(shapeEl(one.shape, q.x, q.y, 6, "mk f-" + one.hue));
      q.list.forEach(function (p) {
        var e = p.e, k2 = SG_CAT[e.cat] || SG_CAT.science;
        marks.push({ x: q.x, y: q.y, t: p.t, url: e.url, name: e.title, key: sgKey(e), tip: function (stacked) {
          return tipContent(e.title, [{ k: dayLabel(e.d, true), v: catLabel(c, e.cat), sw: "sw-" + k2.hue, shape: k2.shape }], [e.note, e.url && !stacked ? "Click to open the source." : null]);
        } });
      });
    });
    var placed = [];
    front.forEach(function (p) {
      if (!LABELLED[p.name] || p.t < x0) return;
      var x = xs(p.t), y = ys(p.h);
      if (!logMode && pb - y < 22 && p !== front[front.length - 1]) return;
      var wd = p.name.length * 6.3, lx = x - 8, ly = y - 8;
      if (lx - wd < pl) lx = x + 8 + wd;
      var bb = { a: lx - wd, b: lx, c: ly - 11, d: ly + 2 };
      if (placed.some(function (q) { return !(bb.b < q.a || bb.a > q.b || bb.d < q.c || bb.c > q.d); })) return;
      placed.push(bb);
      svg.appendChild(sv("text", { class: "lbl-end halo", x: rd(lx), y: rd(ly), "text-anchor": "end" }, p.name));
    });
    svg.appendChild(sv("text", { class: "ref-text", x: xn - 4, y: pt + 12, "text-anchor": "end" }, "Today"));
    svg.appendChild(sv("line", { class: "ax-line", x1: pl, x2: pr, y1: pb, y2: pb }));
    timeTicks(x0, x1, pr - pl).forEach(function (tk) {
      var x = xs(tk.v);
      svg.appendChild(sv("line", { class: "ax-line", x1: rd(x), x2: rd(x), y1: pb, y2: pb + 4 }));
      svg.appendChild(sv("text", { class: "ax-text", x: rd(x), y: pb + 16, "text-anchor": "middle" }, tk.label));
    });
    c.milestones.forEach(function (m) {
      var x = xs(dayMs(m.d));
      if (x < pl || x > pr) return;
      marks.push({ x: x, y: pt - 8, t: dayMs(m.d), name: m.label, tip: function () { return tipContent("AI 2027: " + m.label, [{ k: "Racing ending", v: monthYear(m.d) }], ["The scenario's date for this milestone (published April 2025)."]); } });
    });
    var cross = sv("line", { class: "cross hidden", x1: 0, x2: 0, y1: pt, y2: pb }), dot = sv("circle", { class: "cross-dot hidden f-ink", r: 4 });
    svg.appendChild(cross); svg.appendChild(dot);
    hoverLayer(svg, { l: pl, r: pr, t: pt - 22, b: pb }, marks, function (x, y, ev) {
      var t = xs.inv(x);
      if (t < x0 || t > x1) { hideTip(); return; }
      var v = curveH(t);
      cross.setAttribute("x1", rd(x)); cross.setAttribute("x2", rd(x)); cross.classList.remove("hidden");
      dot.setAttribute("cx", rd(x)); dot.setAttribute("cy", rd(Math.max(pt, curveY(t)))); dot.classList.remove("hidden");
      if (t >= t0) {
        showTip(tipContent(msMonth(t), [{ k: "At METR's pace", v: hrs(proj(t, pace.months)) }, { k: "Range", v: hrs(proj(t, pace.hi)) + " – " + hrs(proj(t, pace.lo)) }],
          ["Projected from " + c.projection.model + " (" + hrs(h0) + ") doubling every " + pace.months + " months (" + pace.lo + "–" + pace.hi + ")."]), ev);
      } else {
        var best = front.filter(function (p) { return p.t <= t; }).pop();
        showTip(tipContent(msMonth(t), [{ k: "Frontier", v: hrs(v) }, { k: "Best model then", v: best ? best.name : "–" }]), ev);
      }
    }, function () { cross.classList.add("hidden"); dot.classList.add("hidden"); }, function (ms) { sgPick(c, ms.map(function (m) { return m.key; }).filter(Boolean)); });
    el.appendChild(svg);
  }
  function sgFrom(c) { return ui.sg.range === "2019" ? Date.UTC(2019, 0, 1) : ui.sg.range === "1y" ? dayMs(c.today) - 365 * 864e5 : Date.UTC(2023, 0, 1); }
  function sgKey(e) { return e.d + " " + e.title; }
  function sgPick(c, keys, fromList) {
    ui.sg.pick = keys;
    if (fromList && (c.events || []).some(function (e) { return keys.indexOf(sgKey(e)) >= 0 && dayMs(e.d) < sgFrom(c); })) ui.sg.range = "2023";
    rerender();
    var row = document.querySelector(".sg-ev.on"), box = row && row.closest(".sg-events"), chart = document.querySelector(".sg-curve");
    if (box && !fromList) box.scrollTop = row.offsetTop - box.offsetTop - 8;
    var show = fromList ? chart : row;
    if (show) show.scrollIntoView({ block: "nearest" });
  }
  function catLabel(c, key) { var x = (c.cats || []).filter(function (k) { return k.key === key; })[0]; return x ? x.label : cap(key); }
  function pointTip(p) {
    return tipContent(p.name, [
      { k: "Released", v: dayLabel(p.d, true) },
      { k: "Task length (50%)", v: hrs(p.h) },
      { k: "95% range", v: isNum(p.lo) ? hrs(p.lo) + " – " + hrs(p.hi) : "not published" },
      { k: "Frontier", v: p.frontier ? "Yes" : "No" }],
      ["METR " + p.suite + (p.suite.indexOf("TH2") >= 0 ? " (pooled with harder tasks, Nov 2026)" : "")]);
  }
  function curveCard(d) {
    var c = d.curve, f23 = c.fits["2023"], f19 = c.fits["2019"];
    var fit = ui.sg.range === "2019" ? f19 : f23;
    var sub = (fit ? "doubles every " + fx(fit.doubling_days / 30.44, 1) + " months since " + (ui.sg.range === "2019" ? "2019" : "2023") : "") +
      (ui.sg.range === "2019" && f23 ? ", " + fx(f23.doubling_days / 30.44, 1) + " since 2023" : "") + " · METR's latest estimate " + c.pace.months;
    var actions = h("div", { class: "row" },
      seg([["linear", "Linear"], ["log", "Log"]], ui.sg.scale, function (v) { ui.sg.scale = v; rerender(); }, "Scale"),
      seg([["1y", "12 months"], ["2023", "Since 2023"], ["2019", "Since 2019"]], ui.sg.range, function (v) { ui.sg.range = v; rerender(); }, "Range"),
      tableToggle("sgcurve"));
    var leg = legend([{ label: "Frontier models (METR)", sw: "sw-ink", shape: "dot" }, { label: "Other models", sw: "sw-ring", shape: "ring" },
      { label: "Projection at METR's pace", sw: "sw-ink", shape: "dash" }, { label: "Range (" + c.pace.lo + "–" + c.pace.hi + " months a doubling)", sw: "sw-fan", shape: "box" }]
      .concat(c.cats.map(function (k) { var s = SG_CAT[k.key]; return { label: k.label, sw: "sw-" + s.hue, shape: s.shape }; }))
      .concat([{ label: "AI 2027 authors' window for a superhuman AI researcher", sw: "sw-band", shape: "box" }]));
    return card("How long a task AI can finish on its own", { sub: sub, actions: actions, cls: "sg-curve" },
      ui.tables.sgcurve ? null : leg,
      chartOrTable("sgcurve", function (el, w) { curveChart(el, w, c); }, function () {
        return simpleTable([{ label: "Model", get: function (p) { return p.name; } }, { label: "Released", get: function (p) { return dayLabel(p.d, true); } },
          { label: "Task length (50%)", num: true, get: function (p) { return hrs(p.h); } },
          { label: "95% range", num: true, get: function (p) { return isNum(p.lo) ? hrs(p.lo) + " – " + hrs(p.hi) : "–"; } },
          { label: "Frontier", get: function (p) { return p.frontier ? "Yes" : ""; } }, { label: "METR suite", get: function (p) { return p.suite; } }],
          c.points.slice().reverse(), { cls: "compact" });
      }),
      reachRow(c),
      h("p", { class: "note" }, "Task length: a skilled person's working hours for a task the model finishes half the time (", ext(c.src, "METR"), "). ",
        "SC, SAR, SIAR, ASI: ", ext(c.ai2027, "AI 2027"), "'s racing-ending milestones; shaded: ", ext(c.band.src, "the authors' Nov 2026 window"),
        ". METR's 2026 numbers pool in harder tasks and carry wide ranges. A number in a circle: that many events close together; hover for all of them, or pick 12 months."),
      h("p", { class: "note" }, "Task-length data: ", ext(c.src, "METR"), ", ", ext("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0"), "; drawn here, not by METR."));
  }
  function reachRow(c) {
    return h("div", { class: "sg-reach" }, c.reach.map(function (r) {
      return h("div", { class: "sg-reach-i" + (r.reached ? " done" : "") },
        h("div", { class: "k" }, r.h === 1 ? r.label : r.label + " · " + hrs(r.h)),
        r.reached ? h("div", { class: "v" }, "Reached " + monthYear(r.reached.d)) : h("div", { class: "v" }, "~" + monthYear(r.at)),
        h("div", { class: "c" }, r.reached ? r.reached.model : monthYear(r.early) + " – " + monthYear(r.late)));
    }));
  }
  var NC_HUE = { "Model 4": "blue", "Model 7": "orange" };
  function ncName(r) { return r.vs ? r.model + " past " + r.vs : r.model; }
  function ncRange(r) { return r.lo === r.hi ? "about " + fx(r.lo, 1) : fx(r.lo, r.lo < 1 && r.hi < 1 ? 2 : 1) + " to " + fx(r.hi, r.hi < 1 ? 2 : 1); }
  function nocotChart(el, width, n) {
    var W = Math.max(280, Math.floor(width)), narrow = W < 560, rowH = narrow ? 36 : 27, headH = 25, M = { l: narrow ? 4 : 176, r: narrow ? 8 : 104, t: 2, b: 24 };
    var count = n.yards.reduce(function (s, y) { return s + y.rows.length; }, 0), H = M.t + n.yards.length * headH + count * rowH + M.b, pb = H - M.b, xs = linear(0, 4, M.l, W - M.r);
    var svg = sv("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "METR's ranges, in years, for how far ahead Model 4 and Model 7 are without written reasoning" });
    [0, 1, 2, 3, 4].forEach(function (v) {
      var x = rd(xs(v));
      svg.appendChild(sv("line", { class: "ax-grid", x1: x, x2: x, y1: M.t + headH, y2: pb }));
      svg.appendChild(sv("text", { class: "ax-text", x: x, y: pb + 16, "text-anchor": v === 0 ? "start" : v === 4 ? "end" : "middle" }, v === 0 ? "0" : v === 1 ? "1 year" : v + " years"));
    });
    svg.appendChild(sv("line", { class: "ax-line", x1: M.l, x2: W - M.r, y1: pb, y2: pb }));
    var y = M.t;
    n.yards.forEach(function (yd) {
      svg.appendChild(sv("rect", { class: "sg-nc-head", x: 0, y: y, width: W, height: headH - 3 }));
      svg.appendChild(sv("text", { class: "ax-text strong", x: 4, y: y + 15 }, yd.label));
      y += headH;
      yd.rows.forEach(function (r) {
        var hue = NC_HUE[r.model] || "aqua", a = xs(r.lo), b = xs(r.hi), one = r.lo === r.hi, mid = y + (narrow ? 25 : rowH / 2);
        svg.appendChild(sv("text", { class: "ax-text", x: narrow ? 4 : M.l - 10, y: rd(narrow ? y + 14 : mid + 4), "text-anchor": narrow ? "start" : "end" }, ncName(r)));
        svg.appendChild(sv("text", { class: "ax-text strong", x: W - 4, y: rd(narrow ? y + 14 : mid + 4), "text-anchor": "end" }, r.said));
        svg.appendChild(one ? sv("rect", { class: "f-" + hue, x: rd(a - 2), y: rd(mid - 7), width: 4, height: 14, rx: 1.5 })
          : sv("rect", { class: "f-" + hue, x: rd(a), y: rd(mid - 5), width: rd(Math.max(4, b - a)), height: 10, rx: 4 }));
        var hit = sv("rect", { class: "hit", x: 0, y: y, width: W, height: rowH });
        hit.addEventListener("pointermove", function (ev) {
          showTip(tipContent(ncName(r), [{ k: "METR's figure", v: r.said, sw: "sw-" + hue, shape: "box" }, { k: "In years", v: ncRange(r) }], [yd.key === "past" ? "Counted from the earlier model, at the pace between Opus 4.5 and Mythos 5.2." :
            "Counted from the chart's fitted trend, on the day Anthropic's staff first had a usable version."]), ev);
        });
        hit.addEventListener("pointerleave", hideTip);
        svg.appendChild(hit);
        y += rowH;
      });
    });
    el.appendChild(svg);
  }
  function nocotCard(d) {
    var n = d.nocot;
    if (!n) return null;
    var all = [].concat.apply([], n.yards.map(function (yd) { return yd.rows.map(function (r) { return { yd: yd, r: r }; }); }));
    return card("Reasoning without words", { sub: "METR on Anthropic's internal models, " + dayLabel(n.asof, true), actions: tableToggle("sgnocot"), cls: "sg-nocot" },
      chartOrTable("sgnocot", function (el, w) { nocotChart(el, w, n); }, function () {
        return simpleTable([{ label: "Counted", get: function (x) { return x.yd.label; } }, { label: "Model", get: function (x) { return ncName(x.r); } },
          { label: "METR's figure", get: function (x) { return x.r.said; } }, { label: "Years", num: true, get: function (x) { return ncRange(x.r); } }], all, { cls: "compact" });
      }),
      h("div", { class: "sg-nc-say" },
        h("p", { class: "small" }, h("b", null, "How much longer a task they finish: "), n.longer.map(function (x) { return x.from + " to " + x.to + " (" + x.note + "), " + x.lo + "–" + x.hi + " times"; }).join("; "), "."),
        h("p", { class: "small" }, h("b", null, "Faster than the curve above shows. "), "It's one skill, though: METR doesn't think overall ability jumped nearly as much."),
        h("p", { class: "small" }, h("b", null, "Harder to check. "), "Testers read what a model writes while it thinks. METR says this \u201cgreatly reduces our confidence\u201d that it's a complete account, most of all for Model 7."),
        h("p", { class: "small" }, h("b", null, "Watch: "), "METR's next reading without written reasoning, and whether outside testers can still monitor these models.")),
      h("p", { class: "note" }, "An estimate, not a confidence interval: many tests were near their ceiling, Model 7 got a long run of filler text before it answered, and some context was redacted. The two groups count from different places, so 1–3.5 and 1.9–3.6 don't clash. ",
        "It moves no projection above. Numbers: ", ext(n.src, "METR"), " and its ", ext(n.control, "control assessment"), "; drawn here, not by METR. Its own chart shows each model by date; its text doesn't give those points as numbers."));
  }
  function lawCard() {}
  function ai2027Card(d) {
    if (!d.scorecard || !d.scorecard.length) return null;
    return card("AI 2027 vs what happened", { sub: "the scenario's calls for 2026" },
      h("div", { class: "tbl-wrap" }, simpleTable([
        { label: "AI 2027 said", get: function (r) { return r.pred; } },
        { label: "What happened", get: function (r) { return r.real; } },
        { label: "", cls: "nowrap", get: function (r) { return h("span", { class: "pill" }, r.verdict); } }], d.scorecard, { cls: "compact sg-score" })),
      h("p", { class: "note" }, ext(d.curve.ai2027, "AI 2027"), " was published in April 2025." + (d.public ? "" : " Market returns are this calendar year to date.")));
  }
  function eventsCard(d) {
    var c = d.curve, list = (c.events || []).slice().reverse().filter(function (e) { return (!ui.sg.cat || e.cat === ui.sg.cat) && dayMs(e.d) >= sgFrom(c); });
    return card("Pivotal events", { sub: list.length + (ui.sg.range === "1y" ? " in 12 months" : "") + " · a date finds its mark on the curve", actions: seg([["", "All"]].concat(c.cats.map(function (k) { return [k.key, k.label.split(" ")[0]]; })), ui.sg.cat, function (v) { ui.sg.cat = v; rerender(); }, "Category") },
      h("div", { class: "sg-events" }, list.map(function (e) {
        var k2 = SG_CAT[e.cat] || SG_CAT.science;
        var on = ui.sg.pick.indexOf(sgKey(e)) >= 0;
        return h("div", { class: "sg-ev" + (on ? " on" : "") },
          h("span", { class: "lg-sw " + k2.shape + " sw-" + k2.hue, "aria-hidden": "true" }),
          h("button", { type: "button", class: "link nowrap", "aria-pressed": on ? "true" : "false", on: { click: function () { sgPick(c, on ? [] : [sgKey(e)], true); } } }, dayLabel(e.d, true)),
          h("div", null, e.url ? ext(e.url, e.title) : h("b", null, e.title), h("div", { class: "small muted" }, e.note)));
      })),
      h("p", { class: "note" }, "None of the Millennium Prize claims has been accepted by the Clay Institute; only the Poincaré conjecture is officially solved."));
  }
  function billPick(b) {
    return b.order.filter(function (t) { return ui.sg.who === "all" || (ui.sg.who === "big4" ? b.big4.indexOf(t) >= 0 : b.big4.indexOf(t) < 0); });
  }
  function qLabel(q) { return "Q" + q.slice(5) + " " + q.slice(0, 4); }
  function billChart(el, width, b) {
    var order = billPick(b), qsx = b.quarters;
    var W = Math.max(300, Math.floor(width)), H = W < 600 ? 300 : 360;
    var M = { l: 56, r: 10, t: 18, b: 24 }, pl = M.l, pr = W - M.r, pt = M.t, pb = H - M.b;
    function up(q, t) { var x = q.by[t]; return x && isNum(x.capex) ? x.capex : 0; }
    function down(q, t) { var x = q.by[t]; return x ? Math.max(0, (x.borrow || 0) + (x.leases || 0)) : 0; }
    function ocf(q) { return order.reduce(function (s, t) { var x = q.by[t]; return s + (x && isNum(x.ocf) ? x.ocf : 0); }, 0); }
    var hiV = 0, loV = 0;
    qsx.forEach(function (q) {
      hiV = Math.max(hiV, order.reduce(function (s, t) { return s + up(q, t); }, 0), ocf(q));
      loV = Math.max(loV, order.reduce(function (s, t) { return s + down(q, t); }, 0));
    });
    var nt = niceTicks(-loV, hiV, Math.max(4, Math.round((pb - pt) / 44)));
    var ys = linear(nt.lo, nt.hi, pb, pt), zero = ys(0);
    var step = (pr - pl) / Math.max(1, qsx.length), bw = Math.max(4, Math.min(34, step * 0.66));
    var svg = sv("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Quarterly capex by company above zero, new debt and leases below zero, and operating cash flow" });
    nt.ticks.forEach(function (v) {
      var y = rd(ys(v));
      svg.appendChild(sv("line", { class: v === 0 ? "ax-zero" : "ax-grid", x1: pl, x2: pr, y1: y, y2: y }));
      svg.appendChild(sv("text", { class: "ax-text", x: pl - 6, y: y + 4, "text-anchor": "end" }, v === 0 ? "0" : "$" + abbr(Math.abs(v))));
    });
    svg.appendChild(sv("text", { class: "ax-text strong", x: pl + 4, y: pt + 10 }, "▲ Capex"));
    svg.appendChild(sv("text", { class: "ax-text strong", x: pl + 4, y: pb - 6 }, "▼ New debt and leases"));
    var hl = sv("rect", { class: "sg-hl hidden", x: 0, y: pt, width: rd(step), height: pb - pt });
    svg.appendChild(hl);
    qsx.forEach(function (q, i) {
      var cx = pl + step * (i + 0.5), bx = cx - bw / 2;
      [[up, -1], [down, 1]].forEach(function (side) {
        var f = side[0], dir = side[1], base = 0, segs = [];
        order.forEach(function (t) { var v = f(q, t); if (v > 0) segs.push({ t: t, a: base, b: base + v }); base += v; });
        segs.forEach(function (s, k) {
          var ya = dir < 0 ? ys(s.a) : ys(-s.a), yb = dir < 0 ? ys(s.b) : ys(-s.b), outer = k === segs.length - 1;
          var d = outer ? barPath(bx, ya, yb, bw) : "M" + rd(bx) + "," + rd(ya) + "V" + rd(yb) + "H" + rd(bx + bw) + "V" + rd(ya) + "Z";
          svg.appendChild(sv("path", { class: "f-" + CO_HUE[s.t], d: d }));
          if (k) svg.appendChild(sv("line", { class: "sg-gap", x1: rd(bx), x2: rd(bx + bw), y1: rd(ya), y2: rd(ya) }));
        });
      });
    });
    var line = qsx.map(function (q, i) { return [pl + step * (i + 0.5), ys(ocf(q))]; });
    svg.appendChild(sv("path", { class: "ln s-ink", d: line.map(function (p, k) { return (k ? "L" : "M") + rd(p[0]) + "," + rd(p[1]); }).join("") }));
    line.forEach(function (p) { svg.appendChild(sv("circle", { class: "mk f-ink", cx: rd(p[0]), cy: rd(p[1]), r: 3.5 })); });
    svg.appendChild(sv("line", { class: "ax-line", x1: pl, x2: pr, y1: pb, y2: pb }));
    var every = step < 30 ? 4 : step < 52 ? 2 : 1;
    qsx.forEach(function (q, i) {
      var qq = q.q, qn = Number(qq.slice(5)), cx = pl + step * (i + 0.5);
      if (every === 4 ? qn !== 1 : (i % every) !== (qsx.length - 1) % every) return;
      svg.appendChild(sv("text", { class: "ax-text", x: rd(cx), y: pb + 16, "text-anchor": "middle" }, every === 4 ? qq.slice(0, 4) : "Q" + qn + " '" + qq.slice(2, 4)));
    });
    var hit = sv("rect", { class: "hit", x: pl, y: pt, width: pr - pl, height: pb - pt });
    hit.addEventListener("pointermove", function (ev) {
      var r = svg.getBoundingClientRect(), i = Math.floor((ev.clientX - r.left - pl) / step);
      if (i < 0 || i >= qsx.length) { hideTip(); hl.classList.add("hidden"); return; }
      var q = qsx[i];
      hl.setAttribute("x", rd(pl + step * i)); hl.classList.remove("hidden");
      var rows = order.filter(function (t) { return q.by[t]; }).map(function (t) {
        var x = q.by[t], nl = (x.borrow || 0) + (x.leases || 0);
        return { k: t, sw: "sw-" + CO_HUE[t], shape: "box", v: money(x.capex) + " · " + (nl < 0 ? MINUS + money(-nl) + " paid down" : money(nl)) };
      });
      var cap_ = order.reduce(function (s, t) { return s + up(q, t); }, 0), o = ocf(q);
      var br = order.reduce(function (s, t) { var x = q.by[t]; return s + (x ? x.borrow || 0 : 0); }, 0);
      var ls = order.reduce(function (s, t) { var x = q.by[t]; return s + (x ? x.leases || 0 : 0); }, 0);
      rows.push({ k: "Capex", v: money(cap_) }, { k: "Operating cash", v: money(o) }, { k: "Net borrowing", v: smoney(br) }, { k: "New leases", v: smoney(ls) },
        { k: "Capex ÷ cash", v: o > 0 ? pct0(cap_ / o) : "–" });
      showTip(tipContent(qLabel(q.q) + ": capex · new debt and leases", rows), ev);
    });
    hit.addEventListener("pointerleave", function () { hideTip(); hl.classList.add("hidden"); });
    svg.appendChild(hit);
    el.appendChild(svg);
  }
  function billCard(d) {
    var b = d.bill;
    if (!b || !b.quarters || !b.quarters.length) return card("Capex vs new debt and leases", null, emptyEl("The SEC filings load with the next buildout run (6:25 AM ET)."));
    var order = billPick(b), last = b.quarters[b.quarters.length - 1];
    var who = seg([["all", "All 7"], ["big4", "Big four"], ["other", "Oracle and neoclouds"]], ui.sg.who, function (v) { ui.sg.who = v; rerender(); }, "Builders");
    return card("Capex vs new debt and leases", { sub: "quarterly, from SEC filings · through " + qLabel(last.q), actions: h("div", { class: "row" }, who, tableToggle("sgbill")) },
      ui.tables.sgbill ? null : legend(order.map(function (t) { return { label: t, sw: "sw-" + CO_HUE[t], shape: "box" }; }).concat([{ label: "Operating cash flow", sw: "sw-ink" }])),
      chartOrTable("sgbill", function (el, w) { billChart(el, w, b); }, function () {
        function sum(q, f) { return order.reduce(function (s, t) { var x = q.by[t]; return s + (x && isNum(x[f]) ? x[f] : 0); }, 0); }
        return simpleTable([{ label: "Quarter", get: function (q) { return qLabel(q.q); } },
          { label: "Capex", num: true, get: function (q) { return money(sum(q, "capex")); } },
          { label: "Operating cash", num: true, get: function (q) { return money(sum(q, "ocf")); } },
          { label: "Net borrowing", num: true, get: function (q) { return smoney(sum(q, "borrow")); } },
          { label: "New leases", num: true, get: function (q) { return smoney(sum(q, "leases")); } },
          { label: "Capex ÷ cash", num: true, get: function (q) { var o = sum(q, "ocf"); return o > 0 ? pct0(sum(q, "capex") / o) : "–"; } }],
          b.quarters.slice().reverse(), { cls: "compact" });
      }),
      h("p", { class: "note" }, "Below zero: net new borrowing plus the growth in lease liabilities (a company paying debt down draws no bar). Oracle's and Applied Digital's fiscal quarters sit in the calendar quarter they mostly cover."));
  }
  function stretchCard(d) {
    var b = d.bill;
    if (!b || !b.companies || !b.companies.length) return null;
    var rows = b.companies.slice().sort(function (x, y) { return (SEV_RANK[x.flag.kind] - SEV_RANK[y.flag.kind]) || ((y.ratio || 0) - (x.ratio || 0)); });
    function cover(v) { return !isNum(v) ? "–" : v < 0.05 ? "none" : v >= 100 ? "100×+" : fx(v, v >= 10 ? 0 : 1) + "×"; }
    return card("Who's stretched", { sub: "last four quarters of filings" },
      h("div", { class: "tbl-wrap" }, simpleTable([
        { label: "", cls: "tk", get: function (c) { return h("span", { class: "nowrap" }, h("span", { class: "lg-sw box sw-" + CO_HUE[c.t], "aria-hidden": "true" }), " ", c.t); } },
        { label: "S&P", get: function (c) { return h("span", { title: c.rating_note || "" }, c.rating || "none"); } },
        { label: "Capex", num: true, get: function (c) { return money(c.capex); } },
        { label: "Op. cash", num: true, get: function (c) { return money(c.ocf); } },
        { label: "Capex ÷ cash", num: true, get: function (c) { return pct0(c.ratio); } },
        { label: "Free cash", num: true, get: function (c) { return money(c.fcf); } },
        { label: "Debt + leases", num: true, get: function (c) { return h("span", { title: c.debt_est ? "Debt estimated from the last annual figure plus net borrowing" : "" }, money(c.liab) + (c.debt_est ? "*" : "")); } },
        { label: "1 yr", num: true, get: function (c) { return isNum(c.liab_chg) ? pct(c.liab_chg, 0) : "–"; } },
        { label: "Interest cover", num: true, get: function (c) { return cover(c.cover); } },
        { label: "Backlog", num: true, get: function (c) { return money(c.rpo); } },
        { label: "", get: function (c) { return h("div", null, statusEl(c.flag.kind, c.flag.label), h("div", { class: "small muted" }, c.flag.why)); } }],
        rows, { cls: "compact sg-stretch" })),
      h("p", { class: "note" }, "Free cash = operating cash flow less capex. Interest cover = operating income ÷ interest expense. Backlog = remaining performance obligations, the contracted revenue not yet earned. * Oracle's debt between annual reports is estimated from its net borrowing. Filings through " + dayLabel(rows.map(function (c) { return c.asof; }).sort().pop(), true) + "."));
  }
  function checksCard() {}
  function promisedCard() {}
  function watchCard() {}
  function ledgerCard(d) {
    var L = (d.ledger || []).filter(function (x) { return !(d.promised && x.filed); }).sort(function (a, b) { return (a.reported ? 1 : 0) - (b.reported ? 1 : 0) || (b.amount || 0) - (a.amount || 0); });
    return card("Off the balance sheet", { sub: d.promised ? "guarantees, stakes and joint ventures" : "commitments and guarantees" },
      h("div", { class: "tbl-wrap" }, simpleTable([
        { label: "", get: function (x) { return h("div", null, x.url ? ext(x.url, x.what) : h("b", null, x.what), h("div", { class: "small muted" }, x.note)); } },
        { label: "Who", cls: "tk", get: function (x) { return x.who; } },
        { label: "Amount", num: true, get: function (x) { return x.reported ? h("span", { class: "muted" }, money(x.amount), h("div", { class: "small" }, "a report")) : money(x.amount); } },
        { label: "As of", cls: "nowrap", get: function (x) { return monthYear(x.d); } }], L, { cls: "compact sg-ledger" })),
      h("p", { class: "note" }, (d.promised ? "From filings and news reports." : "Leases and orders come from the companies' own filings; the rest from filings and news reports.") + " None of it shows up as debt yet, and the rows overlap: never add them up."));
  }
  function lanesChart(el, width, L, today) {
    var lanes = L.lanes, ev = L.events, W = Math.max(300, Math.floor(width)), narrow = W < 600;
    var M = { l: narrow ? 74 : 90, r: 12, t: 8, b: 24 }, laneH = 34, H = M.t + M.b + lanes.length * laneH;
    var pl = M.l, pr = W - M.r, pt = M.t, pb = H - M.b;
    var x0 = Date.UTC(2025, 0, 1), x1 = dayMs(today) + 20 * 864e5, xs = linear(x0, x1, pl + 6, pr - 6);
    var svg = sv("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Dated credit, government, public and legal events since 2025" });
    var marks = [];
    lanes.forEach(function (ln, i) {
      var y = pt + laneH * (i + 0.5);
      svg.appendChild(sv("line", { class: "ax-grid", x1: pl, x2: pr, y1: rd(y), y2: rd(y) }));
      svg.appendChild(sv("text", { class: "ax-text strong", x: pl - 8, y: rd(y + 4), "text-anchor": "end" }, ln.label));
      var lastX = -99, flip = 0;
      ev.filter(function (e) { return e.lane === ln.key; }).forEach(function (e) {
        var x = xs(dayMs(e.d)), dy = 0;
        if (x - lastX < 10) { flip = flip ? 0 : 1; dy = flip ? -7 : 7; } else flip = 0;
        lastX = x;
        var hue = LANE_HUE[e.lane] || "blue";
        svg.appendChild(sv("circle", { class: e.effect > 0 ? "sg-tail s-" + hue : "mk f-" + hue, cx: rd(x), cy: rd(y + dy), r: 5.5 }));
        marks.push({ x: x, y: y + dy, t: dayMs(e.d), url: e.url, name: e.title, tip: function (stacked) {
          return tipContent(e.title, [{ k: dayLabel(e.d, true), v: ln.label + (e.effect > 0 ? " · tailwind" : " · headwind") }], [e.note, e.url && !stacked ? "Click to open the source." : null]);
        } });
      });
    });
    var xn = rd(xs(dayMs(today)));
    svg.appendChild(sv("line", { class: "today-line", x1: xn, x2: xn, y1: pt, y2: pb }));
    svg.appendChild(sv("line", { class: "ax-line", x1: pl, x2: pr, y1: pb, y2: pb }));
    timeTicks(x0, x1, pr - pl).forEach(function (tk) {
      var x = xs(tk.v);
      svg.appendChild(sv("line", { class: "ax-line", x1: rd(x), x2: rd(x), y1: pb, y2: pb + 4 }));
      svg.appendChild(sv("text", { class: "ax-text", x: rd(x), y: pb + 16, "text-anchor": "middle" }, tk.label));
    });
    hoverLayer(svg, { l: pl, r: pr, t: pt, b: pb }, marks, null, null);
    el.appendChild(svg);
  }
  var NEWS_CAT = { regulatory_legal: "Regulatory or legal", export_controls_trade: "Export controls or trade" };
  function lanesCard(d) {
    var L = d.lanes, n = d.news || { items: [], count: 0, by_cat: {} };
    var recent = L.events.slice().reverse(), shown = ui.sg.lanesAll ? recent : recent.slice(0, 6);
    var laneName = {};
    L.lanes.forEach(function (x) { laneName[x.key] = x.label; });
    return card("The other bills: credit, government, the public, the courts", { sub: "since 2025", actions: tableToggle("sglanes") },
      ui.tables.sglanes ? null : legend([{ label: "Headwind for the builders", sw: "sw-ink", shape: "dot" }, { label: "Tailwind", sw: "sw-ring", shape: "ring" }]),
      chartOrTable("sglanes", function (el, w) { lanesChart(el, w, L, d.curve.today); }, function () {
        return simpleTable([{ label: "Date", cls: "nowrap", get: function (e) { return dayLabel(e.d, true); } }, { label: "Lane", get: function (e) { return laneName[e.lane]; } },
          { label: "Event", get: function (e) { return e.url ? ext(e.url, e.title) : e.title; } }, { label: "", get: function (e) { return e.effect > 0 ? "Tailwind" : "Headwind"; } }], recent, { cls: "compact" });
      }),
      h("div", { class: d.public ? "sg-one" : "grid g2 sg-two" },
        h("div", null, h("h3", null, "Latest"), h("div", { class: "sg-events flat" }, shown.map(function (e) {
          return h("div", { class: "sg-ev" }, h("span", { class: "lg-sw " + (e.effect > 0 ? "ring" : "dot") + " sw-" + (LANE_HUE[e.lane] || "blue"), "aria-hidden": "true" }),
            h("span", { class: "muted nowrap" }, dayLabel(e.d, true)),
            h("div", null, e.url ? ext(e.url, e.title) : h("b", null, e.title), h("div", { class: "small muted" }, laneName[e.lane] + " · " + e.note)));
        })),
          recent.length > 6 ? h("button", { type: "button", class: "chip-btn", on: { click: function () { ui.sg.lanesAll = !ui.sg.lanesAll; rerender(); } } }, ui.sg.lanesAll ? "Show fewer" : "Show all " + recent.length) : null),
        d.public ? null : h("div", null, h("h3", null, "In your news feed, last " + n.days + " days"),
          n.count ? h("p", { class: "small" }, h("b", null, n.count), " bearish regulatory, legal or trade " + (n.count === 1 ? "story" : "stories") + " on your names" +
            (Object.keys(n.by_cat).length > 1 ? " (" + Object.keys(n.by_cat).map(function (k) { return n.by_cat[k] + " " + (NEWS_CAT[k] || k).toLowerCase(); }).join(", ") + ")" : "") + ".")
            : emptyEl("No bearish regulatory, legal or trade stories on your names."),
          h("div", { class: "sg-events flat" }, n.items.map(function (x) {
            return h("div", { class: "sg-ev" }, h("span", { class: "tk nowrap" }, x.tickers.join(" ")), h("span", { class: "muted nowrap" }, dayLabel(String(x.ts).slice(0, 10))),
              h("div", null, storyLink(x), h("div", { class: "small muted" }, (NEWS_CAT[x.category] || x.category) + (x.takeaway ? " · " + x.takeaway : ""))));
          })))));
  }
  function sgTiles(d) {
    var c = d.curve, front = c.points.filter(function (p) { return p.frontier; }), last = front[front.length - 1];
    var next = c.reach.filter(function (r) { return !r.reached; })[0], tot = d.totals || {}, ck = d.checks;
    var tiles = [
      ["Task length AI can finish", hrs(last.h), last.name + ", " + monthYear(last.d) + " · half the time"],
      ["Doubling time", c.pace.months + " months", "METR, " + monthYear(c.pace.as_of) + " · range " + c.pace.lo + "–" + c.pace.hi + (c.checked ? " · checked " + dayLabel(c.checked) : "")],
      next ? ["Next: a " + next.label.toLowerCase(), "~" + monthYear(next.at), hrs(next.h) + " tasks at this pace · " + monthYear(next.early) + " to " + monthYear(next.late)] : null,
      isNum(tot.ratio) ? ["Capex ÷ operating cash", pct0(tot.ratio), "7 builders, last 4 quarters: " + money(tot.capex) + " vs " + money(tot.ocf)] : null,
      ck ? ["Toxic credit?", statusEl(ck.verdict.kind, ck.verdict.label), ck.verdict.bs + " of 5 balance-sheet, " + ck.verdict.mk + " of 5 market checks flagged"] : null
    ].filter(Boolean);
    return h("div", { class: "tiles sg-tiles" }, tiles.map(function (x) { return h("div", { class: "tile" }, h("div", { class: "k" }, x[0]), h("div", { class: "v" }, x[1]), h("div", { class: "c" }, x[2])); }));
  }
  VIEWS.singularity = {
    poll: function () { return Date.now() - lastLoad > 10 * 60000; },
    load: function () { return api("/api/singularity"); },
    render: function (d) {
      return h("div", { class: "stack sg" },
        sgTiles(d),
        h("h2", { class: "sg-section" }, "The curve"),
        curveCard(d),
        nocotCard(d),
        lawCard(d),
        h("div", { class: "grid g2" }, ai2027Card(d), eventsCard(d)),
        h("h2", { class: "sg-section" }, "The bill"),
        billCard(d),
        stretchCard(d),
        promisedCard(d) ? h("div", { class: "grid g2" }, promisedCard(d), watchCard(d)) : null,
        h("div", { class: "grid g2" }, checksCard(d), ledgerCard(d)),
        lanesCard(d));
    }
  };
  ui.crash = { scen: "", theme: "", warnAll: false, risk: {}, local: false };
  var CR_KIND = { incident: "Incident", official: "Official", expert: "Expert", flaw: "Flaw", drill: "Drill" };
  function crArrow(a) {
    return a.state === "rising" ? statusEl("warning", "Rising", "▲") : a.state === "falling" ? statusEl("good", "Falling", "▼")
      : a.state === "unchecked" ? statusEl("neutral", "Not checked since " + dayLabel(a.asof), "◷") : statusEl("neutral", "Steady", "→");
  }
  function crWeeks(w, asof, what, most) {
    var W = 13 * 11, H = 30, top = most || Math.max.apply(null, w.concat([1]));
    var svg = sv("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, class: "cr-weeks", role: "img",
      "aria-label": (what || "Weight of the evidence in each of the 13 weeks") + " to " + dayLabel(asof) + ": " + w.join(", ") });
    w.forEach(function (v, i) {
      var hh = v ? Math.max(2, v / top * (H - 4)) : 1;
      svg.appendChild(sv("rect", { class: v ? "f-blue" : "cr-wk0", x: i * 11, y: H - hh, width: 8, height: hh, rx: 1 }));
    });
    return svg;
  }
  function crRate(r) {
    var p = function (v) { return v >= 0.1 ? "about " + Math.round(v * 100) + "%" : v > 0 ? "about " + Math.max(1, Math.round(v * 100)) + "%" : "0%"; };
    return h("dl", { class: "cr-rate" },
      h("dt", null, "Somewhere in the world"), h("dd", null, h("b", null, r.any.n ? p(r.any.p) + " a year" : "none"), " · " + r.any.n + " in " + r.years + " years"),
      h("dt", null, "With stocks down 10%+"), h("dd", null, h("b", null, r.fell.n ? p(r.fell.p) + " a year" : "none"), " · " + r.fell.n + " in " + r.years + " years" + (r.fell.n ? ": " + r.fell.names.join(", ") : "")));
  }
  function crRisksCard(d) {
    var k = d.risks;
    if (!k || !k.rows) return null;
    return card("Rising risks", { sub: "evidence of the last " + k.window + " days against its usual month · searched " + dayLabel(k.checked, true) },
      k.rows.map(function (r) {
        var a = r.arrow, open = !!ui.crash.risk[r.key], shown = open ? r.items : r.items.slice(0, 4);
        return h("section", { class: "cr-risk", "aria-label": r.title },
          h("div", { class: "cr-risk-h" }, h("h3", null, r.title), crArrow(a),
            h("div", { class: "small muted" }, isNum(a.ratio) ? fx(a.ratio, 1) + "× its usual month · " + r.items.length + (r.items.length === 1 ? " item" : " items") : "Too little evidence for an arrow"),
            h("div", { class: "cr-wkbox" }, crWeeks(r.weeks, a.asof), h("span", { class: "small muted" }, "13 weeks")),
            crRate(r.rates),
            isNum(r.headlines) ? h("div", { class: "small muted" }, r.headlines + (r.headlines === 1 ? " headline" : " headlines") + " in your feed this week") : null),
          h("div", null, r.items.length ? h("ul", { class: "cr-ev" }, shown.map(function (x) {
            return h("li", { class: x.w >= 3 ? "major" : "" }, h("span", { class: "muted nowrap" }, dayLabel(x.d)), h("span", { class: "pill" }, CR_KIND[x.kind] || x.kind),
              h("div", null, x.w >= 3 ? h("b", null, x.text) : x.text, " ", ext(x.url, x.outlet, "small")));
          })) : emptyEl("Nothing found in the last " + k.window + " days."),
            r.items.length > 4 ? h("button", { type: "button", class: "chip-btn", "aria-expanded": String(open), on: { click: function () { ui.crash.risk[r.key] = !open; rerender(); } } }, open ? "Show fewer" : "Show all " + r.items.length) : null,
            fold("cr:past:" + r.key, ["Since 2000", h("span", { class: "n" }, " " + r.rates.past.length)], h("ul", { class: "small cr-past" }, r.rates.past.map(function (x) {
              return h("li", null, dayLabel(x.d, true), " · ", ext(x.url, x.name), " · " + x.text);
            })))));
      }),
      h("p", { class: "note" }, "Rising: " + k.rising + "× its usual month or more, weighing major items (bold) most. It means more talk and more incidents, not a forecast; recent items are also easier to find. The yearly odds are only how often it happened before, so the evidence isn't in them. Most sources were read as search results, not opened: check one before you act on it."));
  }
  function crLocalCard() {}
  function crScenariosCard(d) {
    var u = ui.crash, sc = d.scenarios, hist = d.history;
    var pick = sc.filter(function (s) { return s.key === u.scen; })[0];
    var rows = pick ? pick.closest.map(function (k) { return hist.filter(function (x) { return x.key === k; })[0]; }).filter(Boolean) : hist;
    function c(v) { return isNum(v) ? pct(v, 0) : "–"; }
    return card("Scenarios and the closest past shocks", { sub: "what stocks, bonds, gold, the dollar and volatility did", actions: seg([["", "All"]].concat(sc.map(function (s) { return [s.key, s.short]; })), u.scen, function (v) { u.scen = v; rerender(); }, "Scenario") },
      h("div", { class: "grid g3 cr-scen" }, sc.map(function (s) {
        return h("div", { class: "cr-sc" + (u.scen === s.key ? " on" : "") }, h("h3", null, s.title), h("div", { class: "small" }, s.what),
          h("div", { class: "small muted" }, "Closest: " + s.closest.map(function (k) { var x = hist.filter(function (y) { return y.key === k; })[0]; return x ? x.name : k; }).join(", ")),
          h("div", { class: "small cr-read" }, s.read));
      })),
      h("div", { class: "tbl-wrap" }, simpleTable([
        { label: "Event", get: function (x) { return h("div", null, x.url ? ext(x.url, x.name) : h("b", null, x.name), h("div", { class: "small muted" }, x.note)); } },
        { label: "When", cls: "nowrap", get: function (x) { return x.start === x.end ? dayLabel(x.start, true) : dayLabel(x.start, true) + " – " + dayLabel(x.end, true); } },
        { label: "S&P 500", num: true, get: function (x) { return c(x.spx); } },
        { label: "Nasdaq-100", num: true, get: function (x) { return c(x.ndx); } },
        { label: "10-yr yield", num: true, get: function (x) { return isNum(x.y10) ? s2(x.y10).replace(/\.?0+$/, "") + " pts" : "–"; } },
        { label: "Long Treas.", num: true, get: function (x) { return c(x.tlt); } },
        { label: "Gold", num: true, get: function (x) { return c(x.gold); } },
        { label: "Dollar", num: true, get: function (x) { return c(x.usd); } },
        { label: "VIX peak", num: true, get: function (x) { return isNum(x.vix) ? fx(x.vix, 0) : "–"; } },
        { label: "Back to the high", cls: "nowrap", get: function (x) { return x.recovery; } }], rows, { cls: "compact cr-hist" })),
      h("p", { class: "note" }, "Stocks peak to trough in the window; the others from its first day to its last (– where no source confirmed a number). VIX: highest close. Back to the high: from the bottom. Curated, checked " + dayLabel(d.checked, true) + "."));
  }
  function crAccessCard(d) {
    return card("Keeping access to money", { sub: "if a bank or broker is hacked" },
      h("div", { class: "sg-events flat" }, d.access.map(function (a) {
        return h("div", { class: "cr-acc" }, h("div", null, h("b", null, a.what), " ", a.limit, h("div", { class: "small muted" }, a.note, a.url ? [" ", ext(a.url, "Source")] : null)));
      })));
  }
  function crWarnCard(d) {
    var u = ui.crash, th = {}, n = d.news || { items: [], count: 0, by_theme: {} };
    d.themes.forEach(function (t) { th[t.key] = t.label; });
    var list = d.warnings.filter(function (w) { return !u.theme || w.theme === u.theme; });
    var shown = u.warnAll ? list : list.slice(0, 8);
    return card("Who's warning", { sub: "dated public statements", actions: seg([["", "All"]].concat(d.themes.map(function (t) { return [t.key, t.label]; })), u.theme, function (v) { u.theme = v; rerender(); }, "Theme") },
      d.hinton_note ? h("div", { class: "sg-verdict" }, h("span", null, d.hinton_note)) : null,
      h("div", { class: d.public ? "sg-one" : "grid g2 sg-two" },
        h("div", null, list.length ? h("div", { class: "sg-events flat" }, shown.map(function (w) {
          return h("div", { class: "sg-ev" }, h("span", { class: "pill" }, th[w.theme] || w.theme), h("span", { class: "muted nowrap" }, dayLabel(w.d, true)),
            h("div", null, h("b", null, w.who), h("span", { class: "muted" }, " · " + w.role),
              h("div", { class: "small" }, w.quote ? "“" + w.text + "”" : w.text),
              h("div", { class: "small muted" }, w.url ? ext(w.url, w.outlet) : w.outlet, w.quote ? "" : " · paraphrase")));
        })) : emptyEl("No statements for this theme yet."),
          list.length > 8 ? h("button", { type: "button", class: "chip-btn", on: { click: function () { u.warnAll = !u.warnAll; rerender(); } } }, u.warnAll ? "Show fewer" : "Show all " + list.length) : null),
        d.public ? null : h("div", null, h("h3", null, "In your news feed, last 30 days"),
          n.count ? h("p", { class: "small" }, h("b", null, n.count), " headline" + (n.count === 1 ? "" : "s") + " on your names about hacks, outages, outbreaks or tail risk.") : emptyEl("No headlines on your names about hacks, outages, outbreaks or tail risk."),
          h("div", { class: "sg-events flat" }, n.items.map(function (x) {
            return h("div", { class: "sg-ev" }, h("span", { class: "tk nowrap" }, (x.tickers || []).slice(0, 3).join(" ")), h("span", { class: "muted nowrap" }, dayLabel(String(x.ts).slice(0, 10))),
              h("div", null, storyLink(x), h("div", { class: "small muted" }, (x.publisher || "") + " · " + x.themes.map(function (k) { return th[k] || k; }).join(", "))));
          })))),
      h("p", { class: "note" }, "Warnings are opinions, not forecasts; few of them name a date. Curated with sources, checked " + dayLabel(d.checked, true) + "."));
  }
  VIEWS.world = {
    poll: function () { return Date.now() - lastLoad > 10 * 60000; },
    load: function () { return api("/api/public/world"); },
    render: function (d) {
      return h("div", { class: "stack" }, worldDataCard(d.world) || card("World data", null, emptyEl("No readings yet.")),
        h("p", { class: "note" }, "Readings from the real economy that come out before company results. Information, not orders."));
    }
  };
  VIEWS.crash = {
    poll: function () { return Date.now() - lastLoad > 10 * 60000; },
    load: function () { return api("/api/crash"); },
    render: function (d) {
      return h("div", { class: "stack cr" }, crRisksCard(d), crLocalCard(d.local), crScenariosCard(d), crWarnCard(d), crAccessCard(d),
        h("p", { class: "note" }, "Information, not orders. Nobody can time a black swan; this page shows what is being said and what has happened."));
    }
  };
  function trRoute() {}
  function nwRoute() {}
  var vz = { script: null, world: null, d: null, stage: null, q: null, was: null, met: false, panel: null, said: "", timer: 0, seeing: 0, open: "" };
  function vzOn() {}
  function usd(v, d) { return isNum(v) ? "$" + v.toLocaleString("en-US", { minimumFractionDigits: d === undefined ? 2 : d, maximumFractionDigits: d === undefined ? 2 : d }) : "–"; }
  route();
})();
