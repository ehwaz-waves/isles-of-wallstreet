"use strict";
(function (root) {
  var ADDRESS = "wss://a27o2hy3frcszdznwxviqcl6ny.appsync-realtime-api.us-east-2.amazonaws.com/event/realtime", T = root.Tournament;
  var K = { epoch: 600000, send: 1000, still: 30000, gone: 75000, idle: 300000, said: 8000, early: 100000, cell: 64, span: 10, greet: 5000, signs: 60000, crowd: 50 };
  var L = { want: false, on: false, as: null, chat: false, trades: false, why: "", hooks: null, conns: [], tickets: {}, others: {}, signs: [], signsAt: 0, muted: {}, sent: null, last: 0, greet: 0, touched: Date.now(), where: null, lag: 0, asking: false, retry: 0, timer: 0, mine: null, drew: 0, self: null, nick: null };

  function b64u(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function now() { return Date.now() + L.lag; }
  function seen() { return L.as === "play" || L.as === "visit"; }
  function epochOf(t) { return Math.floor(t / K.epoch); }
  function cellOf(x, z) { var f = function (v) { return Math.max(0, Math.min(2 * K.span, Math.floor(v / K.cell) + K.span)); }; return f(x) + "-" + f(z); }
  function around(cell) { var q = cell.split("-").map(Number), out = [], i, j; for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) if (q[0] + i >= 0 && q[1] + j >= 0 && q[0] + i <= 2 * K.span && q[1] + j <= 2 * K.span) out.push((q[0] + i) + "-" + (q[1] + j)); return out; }
  function angle(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  function num(v) { return typeof v === "number" && isFinite(v); }

  function open(t) {
    var c = { t: t, subs: {}, ready: false, n: 0, ka: Date.now(), wait: 300000, dead: false, ws: null };
    try { c.ws = new WebSocket(ADDRESS, ["aws-appsync-event-ws", "header-" + b64u(JSON.stringify({ host: t.host, Authorization: t.ticket }))]); } catch (e) { return null; }
    c.ws.onopen = function () { c.ws.send(JSON.stringify({ type: "connection_init" })); };
    c.ws.onmessage = function (m) { var v; try { v = JSON.parse(m.data); } catch (e) { return; } if (v && typeof v === "object") hear(c, v); };
    c.ws.onclose = c.ws.onerror = function () { c.dead = true; };
    L.conns.push(c);
    return c;
  }
  function shut(c) { c.dead = true; try { c.ws.close(); } catch (e) {  } }
  function auth(c) { return { Authorization: c.t.ticket, host: c.t.host }; }
  function op(c, m) { if (!c.ready || c.dead || c.ws.readyState !== 1) return false; c.ws.send(JSON.stringify(m)); return true; }
  function join(c) {
    var want = {}, at = L.where ? cellOf(L.where.x, L.where.z) : cellOf(0, 0);
    around(at).forEach(function (q) { want["/world/" + c.t.e + "/" + q] = 1; if (c.t.chat) want["/talk/" + c.t.e + "/" + q] = 1; });
    Object.keys(c.subs).forEach(function (ch) { if (!want[ch]) { op(c, { type: "unsubscribe", id: c.subs[ch] }); delete c.subs[ch]; } });
    Object.keys(want).forEach(function (ch) { if (c.subs[ch]) return; var id = "s" + (++c.n) + "x" + Math.floor(Math.random() * 1e9).toString(36); if (op(c, { type: "subscribe", id: id, channel: ch, authorization: auth(c) })) c.subs[ch] = id; });
    c.at = at;
  }
  function hear(c, v) {
    if (v.type === "connection_ack") { c.ready = true; c.ka = Date.now(); if (num(v.connectionTimeoutMs)) c.wait = v.connectionTimeoutMs; join(c); return; }
    if (v.type === "ka") { c.ka = Date.now(); return; }
    if (v.type === "subscribe_error") { Object.keys(c.subs).forEach(function (ch) { if (c.subs[ch] === v.id) delete c.subs[ch]; }); return; }
    if (v.type !== "data") return;
    var ch = Object.keys(c.subs).filter(function (k) { return c.subs[k] === v.id; })[0];
    if (!ch) return;
    [].concat(v.event).forEach(function (raw) { var e = null; try { e = typeof raw === "string" ? JSON.parse(raw) : raw; } catch (x) { e = null; } if (e && typeof e === "object") got(ch.split("/")[1], e); });
  }
  function got(ns, e) {
    if (typeof e.i !== "string" || !/^[0-9a-f]{16}$/.test(e.i) || e.i === L.mine) return;
    var o = L.others[e.i], t = Date.now();
    if (ns === "talk" && e.x === "trade") { if (e.to === L.mine && L.hooks && L.hooks.trade) L.hooks.trade(e.i); return; }
    if (ns === "talk") { if (o && typeof e.t === "string") o.said = { text: e.t.slice(0, 80), until: t + K.said }; return; }
    if (e.q === 1) { delete L.others[e.i]; return; }
    if (typeof e.n !== "string" || ![e.x, e.y, e.z, e.r].every(num)) return;
    if (seen() && (!o || cellOf(o.to.x, o.to.z) !== cellOf(e.x, e.z))) L.greet = 1;
    if (!o) o = L.others[e.i] = { id: e.i, nick: e.n.slice(0, 20), cur: { x: e.x, y: e.y, z: e.z, r: e.r }, v: [0, 0], said: null };
    else if (Math.hypot(e.x - o.to.x, e.z - o.to.z) > 40) { o.v = [0, 0]; o.cur = { x: e.x, y: e.y, z: e.z, r: e.r }; }
    else if (t > o.at) { o.v = [(e.x - o.to.x) / Math.max(0.2, (t - o.at) / 1000), (e.z - o.to.z) / Math.max(0.2, (t - o.at) / 1000)]; if (Math.hypot(o.v[0], o.v[1]) > 30) o.v = [0, 0]; }
    o.to = { x: e.x, y: e.y, z: e.z, r: e.r }; o.m = [0, 1, 2].indexOf(e.m) >= 0 ? e.m : 0; o.w = [0, 1, 2].indexOf(e.w) >= 0 ? e.w : 0; o.at = t;
  }

  function tick() {
    var t = Date.now(), p = L.hooks && L.hooks.where(), e = epochOf(now()), c;
    if (!L.want) return;
    if (p && L.where && (Math.abs(p.x - L.where.x) > 0.05 || Math.abs(p.z - L.where.z) > 0.05 || Math.abs(angle(p.r - L.where.r)) > 0.05)) L.touched = t;
    if (p) L.where = p;
    if (document.hidden || t - L.touched > K.idle) { leave(); return; }
    L.on = true;
    if (t >= L.retry && !L.asking && (!L.tickets[e] || now() >= (e + 1) * K.epoch - K.early && !L.tickets[e + 1])) ask();
    L.conns = L.conns.filter(function (q) { if (q.t.e < e && now() > e * K.epoch + 30000 || t - q.ka > q.wait) shut(q); return !q.dead; });
    [e, e + 1].forEach(function (k) { if (L.tickets[k] && ends(L.tickets[k]) > now() && !L.conns.some(function (q) { return q.t.e === k; })) open(L.tickets[k]); });
    L.conns.forEach(function (q) { if (q.ready && L.where && q.at !== cellOf(L.where.x, L.where.z)) join(q); });
    Object.keys(L.others).forEach(function (id) { if (t - L.others[id].at > K.gone) delete L.others[id]; });
    c = L.conns.filter(function (q) { return q.t.e === e && q.ready && !q.dead; })[0];
    if (seen() && c && p) {
      var s = L.sent, moved = !s || Math.hypot(p.x - s.x, p.z - s.z) > 0.3 || Math.abs(p.y - s.y) > 0.3 || Math.abs(angle(p.r - s.r)) > 0.12 || p.m !== s.m;
      if (moved && t - L.last >= K.send * (Object.keys(L.others).length > K.crowd ? 2 : 1) || t - L.last >= K.still || L.greet && t - L.last >= K.greet) { send(c, p, 0); L.sent = p; L.last = t; L.greet = 0; }
    }
    if (t - L.signsAt > K.signs) { L.signsAt = t; T.signs().then(function (v) { L.signs = v && v.live ? v.signs : []; }, function () {  }); }
  }
  function ends(t) { return t.until; }
  function send(c, p, q) { op(c, { type: "publish", id: "p" + (++c.n), channel: "/world/" + c.t.e + "/" + cellOf(p.x, p.z), events: [JSON.stringify({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, z: Math.round(p.z * 10) / 10, r: Math.round(angle(p.r) * 100) / 100, m: p.m, w: p.w, q: q })], authorization: auth(c) }); }
  function ask() {
    L.asking = true;
    (T.who() && !L.watching ? T.live() : T.watch()).then(function (t) {
      L.asking = false; L.why = ""; L.lag = t.now - Date.now(); L.as = t.as; L.chat = !!t.chat; L.trades = t.trades === true; L.mine = t.id || null; L.nick = t.nick || null; L.tickets[t.e] = t;
      if (L.want && !L.conns.some(function (q) { return q.t.e === t.e && !q.dead; })) open(t);
      Object.keys(L.tickets).forEach(function (k) { if (ends(L.tickets[k]) < now()) delete L.tickets[k]; });
    }, function (x) {
      L.asking = false; L.why = x.message; L.retry = Date.now() + (x.status === 429 ? 60000 : 30000);
      if (x.status === 409 && T.who() && !L.watching) { L.watching = true; L.retry = 0; return; }
      if (x.status === 503 || x.status === 401 || x.status === 409) leave(x.message);
    });
  }
  function leave(why) {
    var e = epochOf(now()), c = L.conns.filter(function (q) { return q.t.e === e && q.ready && !q.dead; })[0];
    if (c && seen() && L.where) send(c, L.where, 1);
    L.conns.forEach(function (q) { setTimeout(function () { shut(q); }, 300); });
    L.conns = []; L.tickets = {}; L.others = {}; L.on = false; L.sent = null; L.self = null;
    if (typeof why === "string") { L.want = false; L.why = why; clearInterval(L.timer); L.timer = 0; }
  }
  root.addEventListener("pagehide", function () { leave(); });
  function back() { L.touched = Date.now(); }
  ["keydown", "pointerdown", "touchstart", "wheel"].forEach(function (k) { root.addEventListener(k, back, { passive: true }); });

  function list() {
    var t = Date.now(), dt = Math.min(0.25, Math.max(0, (t - (L.drew || t)) / 1000)), k = 1 - Math.exp(-dt * 7);
    L.drew = t;
    return Object.keys(L.others).map(function (id) {
      var o = L.others[id], c = o.cur, q = o.to, ahead = Math.min(1.2, (t - o.at) / 1000), x = q.x + o.v[0] * ahead, z = q.z + o.v[1] * ahead;
      if (Math.hypot(x - c.x, z - c.z) > 40) { c.x = q.x; c.z = q.z; c.y = q.y; c.r = q.r; }
      c.x += (x - c.x) * k; c.z += (z - c.z) * k; c.y += (q.y - c.y) * k; c.r += angle(q.r - c.r) * k;
      return { id: id, nick: o.nick, x: c.x, y: c.y, z: c.z, r: c.r, m: o.m, w: o.w, said: o.said && o.said.until > t && !L.muted[id] ? o.said.text : null, muted: !!L.muted[id] };
    });
  }

  root.Live = {
    world: { list: list, signs: function () { return L.on ? L.signs : []; }, mine: function () { return L.self && L.self.until > Date.now() ? L.self.text : null; }, mute: function (id) { if (L.others[id]) { if (L.muted[id]) delete L.muted[id]; else L.muted[id] = true; } return !!L.muted[id]; } },
    start: function (hooks) { if (L.as && (L.as === "play") !== !!T.who()) { leave(); L.as = null; }
      L.hooks = hooks; L.want = true; L.watching = false; L.touched = Date.now(); L.why = ""; L.retry = 0; L.signsAt = 0; if (!L.timer) L.timer = setInterval(tick, 250); tick(); },
    stop: function () { leave("off"); },
    again: function () { L.tickets = {}; L.conns.forEach(shut); L.conns = []; L.retry = 0; },
    state: function () { return { on: L.on, as: L.as, nick: L.nick, chat: L.chat, trades: L.trades, mine: L.mine, near: Object.keys(L.others).length, why: L.why, at: L.where ? cellOf(L.where.x, L.where.z) : null }; },
    far: function (id) { var o = L.others[id]; return o && L.where && Date.now() - o.at < K.gone ? Math.hypot(o.to.x - L.where.x, o.to.z - L.where.z) : null; },
    heard: function (id) { var o = L.others[id]; return o ? Date.now() - o.at : null; },
    say: function (text) {
      if (!L.on || !L.chat || !L.where) return Promise.reject(new Error("You can't chat here now."));
      return T.say(text, cellOf(L.where.x, L.where.z)).then(function (v) { L.self = { text: v.said, until: Date.now() + K.said }; return v; });
    },
    sign: function (pack) {
      if (!L.where) return Promise.reject(new Error("Where are you?"));
      return T.sign(pack, L.where.x + Math.sin(L.where.r) * 1.4, L.where.z - Math.cos(L.where.r) * 1.4).then(function (v) { L.signsAt = 0; return v; });
    },
    muted: function (id) { return !!L.muted[id]; }
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
