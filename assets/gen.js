/* Affluenter free generators. Same character sets, ambiguous-character list and word format as the generator in
   Affluenter Vault (core/PasswordGenerator.java). Runs in the browser; nothing is sent or stored. */
(function () {
  "use strict";
  var UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", LOWER = "abcdefghijklmnopqrstuvwxyz", DIGITS = "0123456789",
      SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?/~", AMBIG = "Il1O0o|`'\"";
  function rnd(n) { // uniform integer 0..n-1, no modulo bias
    var a = new Uint32Array(1), max = Math.floor(4294967296 / n) * n;
    do { crypto.getRandomValues(a); } while (a[0] >= max);
    return a[0] % n;
  }
  function strip(s, avoid) { if (!avoid) return s; var o = ""; for (var i = 0; i < s.length; i++) if (AMBIG.indexOf(s[i]) < 0) o += s[i]; return o; }
  function password(len, up, lo, di, sy, avoid) {
    var sets = [];
    if (up) sets.push(strip(UPPER, avoid)); if (lo) sets.push(strip(LOWER, avoid));
    if (di) sets.push(strip(DIGITS, avoid)); if (sy) sets.push(strip(SYMBOLS, avoid));
    if (!sets.length) sets.push(strip(LOWER, avoid));
    len = Math.max(len, sets.length);
    var all = sets.join(""), out = [], i;
    for (i = 0; i < sets.length; i++) out.push(sets[i][rnd(sets[i].length)]);
    for (i = sets.length; i < len; i++) out.push(all[rnd(all.length)]);
    for (i = len - 1; i > 0; i--) { var j = rnd(i + 1), t = out[i]; out[i] = out[j]; out[j] = t; }
    return { text: out.join(""), bits: len * Math.log2(all.length) };
  }
  var words = null;
  function loadWords() {
    if (words) return Promise.resolve(words);
    return fetch("/assets/words.txt").then(function (r) { return r.text(); }).then(function (t) {
      words = t.split("\n").map(function (w) { return w.trim(); }).filter(Boolean); return words;
    });
  }
  function passphrase(w, count, sep, cap, num) {
    var at = num ? rnd(count) : -1, s = "";
    for (var i = 0; i < count; i++) {
      if (i) s += sep;
      var x = w[rnd(w.length)];
      if (cap) x = x.charAt(0).toUpperCase() + x.slice(1);
      s += x;
      if (i === at) s += rnd(10);
    }
    return { text: s, bits: count * Math.log2(w.length) + (num ? Math.log2(count * 10) : 0) };
  }
  function username(w) { return { text: w[rnd(w.length)] + "-" + w[rnd(w.length)] + "-" + (100 + rnd(900)), bits: 2 * Math.log2(w.length) + Math.log2(900) }; }

  function $(id) { return document.getElementById(id); }
  function show(r) {
    $("out").textContent = r.text;
    var b = $("bits"); if (b) b.textContent = "About " + Math.round(r.bits) + " bits of randomness";
    $("status").textContent = "";
  }
  function copy() {
    var t = $("out").textContent; if (!t) return;
    var done = function () { $("status").textContent = "Copied"; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { $("status").textContent = "Select the text and copy it"; });
    else { var r = document.createRange(); r.selectNodeContents($("out")); var s = getSelection(); s.removeAllRanges(); s.addRange(r); $("status").textContent = "Selected: copy it now"; }
  }
  function init() {
    var tool = document.body.getAttribute("data-tool"), run;
    if (tool === "password") {
      run = function () {
        $("lenv").textContent = $("len").value;
        show(password(+$("len").value, $("up").checked, $("lo").checked, $("di").checked, $("sy").checked, $("am").checked));
      };
    } else if (tool === "passphrase") {
      run = function () {
        $("cntv").textContent = $("cnt").value;
        loadWords().then(function (w) { show(passphrase(w, +$("cnt").value, $("sep").value, $("cap").checked, $("num").checked)); });
      };
    } else if (tool === "username") {
      run = function () { loadWords().then(function (w) { show(username(w)); }); };
    } else return;
    Array.prototype.forEach.call(document.querySelectorAll(".opts input,.opts select"), function (e) { e.addEventListener("input", run); });
    $("again").addEventListener("click", run); $("copy").addEventListener("click", copy);
    run();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
