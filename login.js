"use strict";
(function (root) {
  var HOME = "https://iy5fx6cz46p5omtlb24gsnfmlu0umujv.lambda-url.us-east-2.on.aws/", DOOR = "https://isles-of-wall-street.auth.us-east-2.amazoncognito.com/", CLIENT = "l7l8s9k6b658cn0voch6jvsjd", KEPT = root.Market ? root.Market.store("isles-login") : null, M = root.Market;
  var EVERY = 20000, LOOK = 60000, OLD = 13, SHUT = 30 * 864e5;
  var game = null, tell = function () {}, pass = null, busy = false, looked = 0, tried = 0, wait = 0, fresh = false, acts = 0, held = "", mark = "", said = "", wrong = "", stop = "", clash = null;

  function kept() { try { var v = KEPT && JSON.parse(KEPT.get() || "null"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } }
  function keep(more) { var v = kept(); Object.keys(more).forEach(function (k) { if (more[k] === null) delete v[k]; else v[k] = more[k]; }); if (KEPT) try { KEPT.set(JSON.stringify(v)); } catch (e) {  } }
  function inside() { var k = kept(); return k.home === HOME && typeof k.more === "string"; }
  function able() { try { KEPT.set(KEPT.get() || "{}"); return KEPT.get() !== null; } catch (e) { return false; } }
  function leaveIt(text) { keep({ home: null, more: null, n: null, sum: null, at: null, sent: null, trip: null }); pass = null; clash = null; stop = ""; wrong = ""; if (text) wrong = text; tell(); }

  function answer() {
    if (inside()) return true;
    if (root.Tournament) return root.Tournament.may();
    var k = kept();
    return k.may === true ? true : k.may === false && Date.now() - k.on < SHUT ? false : null;
  }
  function born(month, year) {
    if (answer() !== null) return answer();
    if (root.Tournament) return root.Tournament.born(month, year);
    var n = new Date(), may = (n.getFullYear() - year) * 12 + (n.getMonth() + 1 - month) > OLD * 12;
    keep(may ? { may: true, on: null } : { may: false, on: Date.now() });
    return may;
  }

  function plain(bytes) { return root.btoa(String.fromCharCode.apply(null, bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function some() { return plain(root.crypto.getRandomValues(new Uint8Array(32))); }
  function here() { return new URL("./", root.location.href).href; }
  function query(o) { return new URLSearchParams(o).toString(); }
  function go(anew) {
    if (answer() !== true) return Promise.reject(new Error("You can't have an account here."));
    if (!able()) return Promise.reject(new Error("This browser keeps nothing, so it can't stay logged in."));
    var riddle = some(), state = some();
    return root.crypto.subtle.digest("SHA-256", new TextEncoder().encode(riddle)).then(function (d) {
      keep({ trip: { state: state, riddle: riddle, on: Date.now() } });
      root.location.assign(DOOR + (anew ? "signup" : "oauth2/authorize") + "?" + query({ response_type: "code", client_id: CLIENT, redirect_uri: here(), scope: "openid", state: state, code_challenge_method: "S256", code_challenge: plain(new Uint8Array(d)) }));
    });
  }
  function back() {
    var q = new URLSearchParams(root.location.search), code = q.get("code"), state = q.get("state"), no = q.get("error"), trip = kept().trip;
    if (!state || !code && !no) return null;
    root.history.replaceState(null, "", here());
    keep({ trip: null });
    if (!trip || trip.state !== state || Date.now() - trip.on > 36e5) { wrong = "That way back wasn't asked for here. Log in again."; return Promise.resolve(false); }
    if (no) { wrong = "Logging in didn't work. Try again."; return Promise.resolve(false); }
    return trade({ grant_type: "authorization_code", client_id: CLIENT, code: code, redirect_uri: here(), code_verifier: trip.riddle }).then(function (v) {
      keep({ home: HOME, more: v.refresh_token, n: null, sum: null, at: null, sent: null });
      said = "You're logged in.";
      return true;
    }).catch(function () { wrong = "Logging in didn't work. Try again."; return false; });
  }
  function fail(why, status, more) { var e = new Error(why); e.status = status; e.more = more || null; return e; }
  function call(url, body, type, last) {
    var init = { method: "POST", mode: "cors", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", redirect: "error", body: body };
    if (type) init.headers = { "Content-Type": type };
    if (last) init.keepalive = true;
    return fetch(url, init).then(function (r) { return r.json().catch(function () { return {}; }).then(function (v) { v = v || {}; if (r.ok) return v; throw fail(typeof v.why === "string" ? v.why : "", r.status, v); }); }, function () { throw fail("Your account can't be reached now. The game goes on, kept in this browser.", 0); });
  }
  function trade(form) {
    return call(DOOR + "oauth2/token", query(form), "application/x-www-form-urlencoded").then(function (v) {
      if (typeof v.access_token !== "string") throw fail("", 400);
      pass = { note: v.access_token, until: Date.now() + (Number(v.expires_in) || 300) * 1000 };
      return v;
    });
  }
  var fetching = null;
  function note() {
    if (pass && pass.until - Date.now() > 120000) return Promise.resolve(pass.note);
    if (fetching) return fetching;
    var was = kept().more;
    if (!was) return Promise.reject(fail("", 401));
    fetching = trade({ grant_type: "refresh_token", client_id: CLIENT, refresh_token: was }).then(function (v) { if (v.refresh_token) keep({ more: v.refresh_token }); return pass.note; }, function (e) {
      if (e.status !== 400) throw fail("Your account can't be reached now. The game goes on, kept in this browser.", 0);
      if (kept().more && kept().more !== was) { fetching = null; return note(); }
      throw fail("", 401);
    }).finally(function () { fetching = null; });
    return fetching;
  }
  function ask(path, more, last) {
    function once(again) {
      return note().then(function (t) { var b = { token: t }; Object.keys(more || {}).forEach(function (k) { b[k] = more[k]; }); return call(HOME + path, JSON.stringify(b), null, last); }).catch(function (e) {
        if (e.status === 401 && !again && pass) { pass = null; return once(true); }
        throw e;
      });
    }
    return once(false);
  }

  function now_() { var t = game.text(); if (t !== held) { held = t; mark = M.sum(t); } return mark; }
  function idle() { return !fresh && game.acts() === acts; }
  function same(c, sum) { keep({ n: c.n, sum: sum, at: c.at, sent: null }); acts = game.acts(); fresh = false; clash = null; stop = ""; wrong = ""; }
  function take(c) { if (!game.put(c.save)) { stop = "Your account's game can't be read here. Reload the page."; return; } same(c, M.sum(c.save)); }
  function meet(c) {
    var k = kept(), mine = now_(), theirs = c.save ? M.sum(c.save) : "";
    clash = null; stop = "";
    if (game.locked()) { stop = "This browser's game is from a newer version of the page. Reload the page."; return null; }
    if (c.save && !M.fits(c.save)) { stop = M.newer(c.save) ? "Your account's game is from a newer version of this page. Reload the page: nothing is saved over it." : "Your account's game can't be read here, so nothing is saved over it."; return null; }
    if (!c.save) { keep({ n: 0, sum: "", at: null, sent: null }); return mine ? push() : null; }
    if (mine === theirs) { same(c, mine); return null; }
    if (!theirs) { keep({ n: c.n, sum: "", at: c.at, sent: null }); return push(); }
    if (typeof k.n !== "number") { if (!mine) { take(c); return null; } }
    else if (k.n === c.n) return push();
    else if (k.sent && k.sent === theirs) { keep({ n: c.n, sum: theirs, at: c.at, sent: null }); return push(); }
    else if (idle()) { take(c); return null; }
    clash = { n: c.n, at: c.at, save: c.save };
    return null;
  }
  function trouble(e) {
    if (e.status === 401) leaveIt("You've been logged out. Log in again to go on saving.");
    else if (e.status === 410) return ask("leave").catch(function () {  }).then(function () { leaveIt("That account was deleted. Your game stays in this browser."); });
    else if (e.status === 502) stop = e.message;
    else { looked = 0; wrong = e.message || "Your account didn't answer. Trying again soon."; wait = Date.now() + (e.status === 429 ? 36e5 : 60000); }
  }
  function look() { looked = tried = Date.now(); return ask("load").then(function (c) { wrong = ""; return meet(c); }); }
  function push(last) {
    var k = kept(), t = game.text(), sum = now_();
    if (!M.fits(t)) { stop = "This game can't be saved to an account."; return null; }
    tried = Date.now();
    keep({ sent: sum });
    return ask("save", { base: k.n || 0, save: t }, last).then(function (r) {
      var did = game.acts();
      if (now_() === sum) same({ n: r.n, at: r.at }, sum); else { keep({ n: r.n, sum: sum, at: r.at, sent: null }); fresh = true; acts = did; wrong = ""; }
    }, function (e) { if (e.status === 409 && e.more && typeof e.more.n === "number") return meet(e.more); throw e; });
  }
  function run(f) {
    if (busy) return Promise.resolve();
    busy = true; tell();
    return Promise.resolve().then(f).catch(trouble).then(function () { busy = false; tell(); });
  }
  function beat() {
    var t = Date.now();
    if (!game || !inside() || busy || clash || stop || t < wait) return;
    if (!looked) run(look); else if (typeof kept().n === "number" && now_() !== kept().sum && t - tried >= EVERY) run(push);
  }
  function away() { if (game && inside() && !busy && !clash && !stop && looked && pass && pass.until > Date.now() && typeof kept().n === "number" && now_() !== kept().sum) run(function () { return push(true); }); }
  function again() { if (inside() && looked && Date.now() - looked > LOOK && !busy && !clash) looked = 0; beat(); }

  function start(g, told) {
    game = g; tell = told; acts = g.acts();
    var k = kept(), way = back();
    fresh = typeof k.n === "number" && now_() !== k.sum;
    if (k.say) { said = k.say; keep({ say: null }); }
    root.setInterval(beat, 5000);
    root.document.addEventListener("visibilitychange", function () { if (root.document.visibilityState === "hidden") away(); else again(); });
    root.addEventListener("pagehide", away);
    if (way) { busy = true; way.then(function () { busy = false; tell(true); beat(); }); return true; }
    beat();
    return !!said;
  }
  function out(path) { root.location.assign(DOOR + "logout?" + query({ client_id: CLIENT, logout_uri: here() })); }
  var WORDS = {
    anew: "Make an account with your email address and a password, and the game as it stands is saved to it, now and after every change. Log in at another device and go on there. Without one the game goes on as before, in this browser alone.",
    door: "You leave this page for the sign-in's own, on amazoncognito.com. Type your address with care: nobody checks it, and a forgotten password is sent there. Pick a password you use nowhere else, 12 characters or more. Then you come back here.",
    kept: "What's kept, so that you can log in and go on: your email address and your password, the password only as a salted hash that nobody can read back. Both are at the sign-in, Amazon Cognito: this page and the game's server never see either. And one save of this game with the time it was stored. The only email is a code, when you've forgotten your password. Nothing is sold, nobody else sees any of it, and the save counts for nothing anywhere. It's all on Amazon's computers in Ohio, in the United States, until you delete it.",
    gone: "Delete my account removes all of it at once. A random number stays a few days, so that a page left open elsewhere can't put the save back. Not for children under 13."
  };
  root.Login = {
    words: WORDS,
    start: start, may: answer, born: born, able: able,
    state: function () { var k = kept(); return { inside: inside(), busy: busy, at: k.at || null, n: k.n || 0, same: !!game && inside() && now_() === k.sum, said: said, wrong: wrong, stop: stop, clash: clash }; },
    hush: function () { said = ""; wrong = inside() ? wrong : ""; },
    go: function (anew) { return go(anew).catch(function (e) { wrong = e.message; tell(); }); },
    pick: function (theirs) {
      var c = clash;
      if (!c || busy) return;
      if (theirs) { take(c); tell(); return; }
      keep({ n: c.n, sum: M.sum(c.save), at: c.at, sent: null }); clash = null; fresh = true;
      run(push);
    },
    now: function () { wait = 0; if (!clash && !stop) run(looked ? push : look); },
    leave: function (anyway) {
      var left = function () { var was = kept().more; leaveIt(); keep({ say: "You're logged out. The game here stays in this browser." }); return call(DOOR + "oauth2/revoke", query({ token: was, client_id: CLIENT }), "application/x-www-form-urlencoded").catch(function () {  }).then(function () { out(); return true; }); };
      if (busy) return Promise.resolve(false);
      if (anyway || !clash && now_() === kept().sum) return left();
      if (clash || stop) return Promise.resolve(false);
      return run(push).then(function () { return inside() && !clash && now_() === kept().sum ? left() : false; });
    },
    remove: function () {
      return run(function () { return ask("leave").then(function () { leaveIt(); keep({ say: "Your account and its save are deleted. The game here stays in this browser." }); out(); }); });
    }
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
