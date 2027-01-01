"use strict";
(function (root) {
  var HOME = "https://clo4hdyiysxrhs3z5bfq3zl3240bogtv.lambda-url.us-east-2.on.aws/", KEPT = root.Market ? root.Market.store("isles-tournament") : null;
  function kept() { try { var v = KEPT && JSON.parse(KEPT.get() || "null"); return v && v.at === HOME && typeof v.key === "string" && typeof v.nick === "string" ? v : null; } catch (e) { return null; } }
  var OLD = 13, SHUT = 30 * 864e5, may = null;
  function answer() {
    if (kept()) return true;
    if (may === null) { try { var v = KEPT && JSON.parse(KEPT.get() || "null"); if (v && v.may === true) may = true; else if (v && v.may === false && Date.now() - v.on < SHUT) may = false; } catch (e) { may = null; } }
    return may;
  }
  function old(month, year) { var n = new Date(); return (n.getFullYear() - year) * 12 + (n.getMonth() + 1 - month) > OLD * 12; }
  function born(month, year) {
    if (answer() !== null) return answer();
    may = old(month, year);
    if (KEPT) KEPT.set(JSON.stringify(may ? { may: true } : { may: false, on: Date.now() }));
    return may;
  }
  function keep(v) { if (KEPT) KEPT.set(JSON.stringify({ at: HOME, key: v.key, nick: v.nick })); }
  function quiet() { var k = kept(); return !!(k && k.quiet && Date.now() - k.quiet < SHUT); }
  function again(month, year) {
    var k = kept();
    if (!k) return Promise.reject(fail("You haven't entered the tournament in this browser.", 401));
    if (quiet()) return Promise.resolve(false);
    if (!old(month, year)) { if (KEPT) KEPT.set(JSON.stringify({ at: HOME, key: k.key, nick: k.nick, quiet: Date.now() })); return Promise.resolve(false); }
    return signed("thirteen", { yes: true }).then(function () { return true; });
  }
  function forget() { if (KEPT) KEPT.del(); }
  function mark() { var a = new Uint8Array(12); root.crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
  function fail(why, status) { var e = new Error(why); e.status = status; return e; }
  var OPEN = { board: 1, watch: 1, signs: 1 }, tab = null;
  function ask(path, body, last) {
    if (answer() !== true && !(answer() === null && OPEN[path] === 1)) return Promise.reject(fail("You can't enter the tournament.", 0));
    var init = { method: body ? "POST" : "GET", mode: "cors", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", redirect: "error" };
    if (body) init.body = JSON.stringify(body);
    if (last) init.keepalive = true;
    return fetch(HOME + path, init).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (v) { if (r.ok) return v; throw fail(v && typeof v.why === "string" ? v.why : "The tournament answered " + r.status + ".", r.status); });
    }, function () { throw fail("The tournament can't be reached now. The game here goes on.", 0); });
  }
  function signed(path, more, last) {
    var k = kept(), b;
    if (!k) return Promise.reject(fail("You haven't entered the tournament in this browser.", 401));
    b = { key: k.key };
    Object.keys(more || {}).forEach(function (x) { b[x] = more[x]; });
    return ask(path, b, last).catch(function (e) { if (e.status === 401) forget(); throw e; });
  }
  function twice(path, more) { return signed(path, more).catch(function (e) { if (e.status !== 0) throw e; return signed(path, more); }); }
  root.Tournament = {
    who: function () { var k = kept(); return k ? k.nick : null; },
    may: answer,
    born: born,
    board: function () { return ask("board"); },
    enter: function (nick) { return ask("enter", { nick: nick, thirteen: true }).then(function (v) { keep(v); return v; }); },
    mine: function () { return signed("me"); },
    join: function () { return signed("join"); },
    buy: function (name, side) { return twice("buy", { name: name, side: side, nonce: mark() }); },
    sell: function (pack) { return twice("sell", { pack: pack, nonce: mark() }); },
    leave: function () { return signed("leave").then(function (v) { forget(); return v; }); },
    again: again, quiet: quiet,
    live: function () { return signed("live"); },
    watch: function () { tab = tab || mark(); return ask("watch", { tab: tab }); },
    say: function (text, cell) { return signed("say", { text: text, cell: cell }); },
    sign: function (pack, x, z) { return signed("sign", { pack: pack, x: x, z: z }); },
    signs: function () { return ask("signs"); },
    trade: function (what, more, last) { var b = { do: what }; Object.keys(more || {}).forEach(function (x) { b[x] = more[x]; }); return signed("trade", b, last); }
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
