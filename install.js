"use strict";
(function (root) {
  var nav = root.navigator, prompt = null, tell = function () {};
  function inside() { return nav.standalone === true || !!(root.matchMedia && root.matchMedia("(display-mode: standalone)").matches); }
  function apple() { return /iPhone|iPad|iPod/.test(nav.userAgent) || /Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1; }
  root.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); prompt = e; tell(); });
  root.addEventListener("appinstalled", function () { prompt = null; tell(); });
  root.Install = {
    way: function () { return inside() ? "" : prompt ? "ask" : apple() ? "apple" : ""; },
    ask: function () { var p = prompt; prompt = null; if (p) p.prompt(); tell(); },
    told: function (f) { tell = f; }
  };
})(window);
