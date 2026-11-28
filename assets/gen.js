/* Affluenter free tools. Mirrors the app: core/PasswordGenerator.java (character sets, look-alike list, word format),
   core/Strength.java (strength estimate) and Breach.java (Have I Been Pwned range lookup).
   Runs in the browser. Generators and the strength checker send nothing. The breach checker sends only the first
   5 characters of the password's SHA-1 hash to api.pwnedpasswords.com. */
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
    return out.join("");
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
    return s;
  }
  function username(w) { return w[rnd(w.length)] + "-" + w[rnd(w.length)] + "-" + (100 + rnd(900)); }
  var words = null;
  function loadWords() {
    if (words) return Promise.resolve(words);
    return fetch("/assets/words.txt").then(function (r) { return r.text(); }).then(function (t) {
      words = t.split("\n").map(function (w) { return w.trim(); }).filter(Boolean); return words;
    });
  }

  /* ---- strength: a port of core/Strength.java ---- */
  var LABELS = ["Very weak", "Weak", "Fair", "Strong", "Very strong"];
  var COMMON = {};
  ("123456 123456789 12345678 password qwerty 12345 1234567 111111 123123 abc123 password1 1234 " +
   "iloveyou 1q2w3e4r 000000 qwerty123 zaq12wsx dragon sunshine princess letmein 654321 monkey 27653 " +
   "1qaz2wsx 123321 qwertyuiop superman asdfghjkl trustno1 welcome admin login master hello freedom " +
   "whatever football baseball shadow michael jordan mustang access batman passw0rd starwars charlie " +
   "donald loveme 7777777 888888 121212 666666 secret summer winter changeme").split(" ").forEach(function (s) { COMMON[s] = 1; });
  function bits(pw) {
    if (!pw) return 0;
    var lower = pw.toLowerCase();
    if (COMMON[lower] || COMMON[lower.replace(/[0-9!]+$/, "")]) return 5;
    var lo = false, up = false, di = false, sy = false, uni = false, i, c;
    for (i = 0; i < pw.length; i++) {
      c = pw.charCodeAt(i);
      if (c >= 97 && c <= 122) lo = true; else if (c >= 65 && c <= 90) up = true;
      else if (c >= 48 && c <= 57) di = true; else if (c < 128) sy = true; else uni = true;
    }
    var pool = (lo ? 26 : 0) + (up ? 26 : 0) + (di ? 10 : 0) + (sy ? 33 : 0) + (uni ? 100 : 0), eff = 0;
    for (i = 0; i < pw.length; i++) {
      c = pw.charCodeAt(i);
      if (i > 0) {
        var p = pw.charCodeAt(i - 1);
        if (c === p) { eff += 0.25; continue; }
        if (Math.abs(c - p) === 1) { eff += 0.5; continue; }
      }
      eff += 1;
    }
    var b = eff * (Math.log(pool) / Math.log(2));
    if (/^[A-Za-z]+[0-9]{1,4}[!.?]?$/.test(pw)) b *= 0.7;
    return b;
  }
  function score(pw) { var b = bits(pw); return b < 28 ? 0 : b < 40 ? 1 : b < 60 ? 2 : b < 80 ? 3 : 4; }

  /* ---- breach check: a port of Breach.java (Have I Been Pwned range lookup) ---- */
  function breachCount(pw) {
    return crypto.subtle.digest("SHA-1", new TextEncoder().encode(pw)).then(function (d) {
      var hex = Array.prototype.map.call(new Uint8Array(d), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("").toUpperCase();
      var pre = hex.slice(0, 5), suf = hex.slice(5), url = "https://api.pwnedpasswords.com/range/" + pre;
      var opts = { referrerPolicy: "no-referrer", credentials: "omit" };
      var withPad = Object.assign({ headers: { "Add-Padding": "true" } }, opts);
      return fetch(url, withPad).catch(function () { return fetch(url, opts); }).then(function (r) {
        if (!r.ok) throw new Error("status " + r.status);
        return r.text();
      }).then(function (t) {
        var lines = t.split("\n");
        for (var i = 0; i < lines.length; i++) {
          var k = lines[i].indexOf(":");
          if (k > 0 && lines[i].slice(0, k).trim().toUpperCase() === suf) return parseInt(lines[i].slice(k + 1).trim(), 10) || 0;
        }
        return 0;
      });
    });
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { bits: bits, score: score, LABELS: LABELS, breachCount: breachCount, password: password };
  if (typeof document === "undefined") return;

  function $(id) { return document.getElementById(id); }
  var STATE = ["bad", "bad", "warn", "ok", "ok"]; // same colors as the app: danger, danger, warn, ok, ok
  function note(text, cls) { var b = $("bits"); if (!b) return; b.textContent = text; b.className = "bits" + (cls ? " " + cls : ""); }
  function strengthText(pw) { var s = score(pw); note("Strength: " + LABELS[s] + "  (" + Math.round(bits(pw)) + " bits)", STATE[s]); }
  function setOut(t) { $("out").textContent = t; $("status").textContent = ""; }
  function copy() {
    var t = $("out").textContent; if (!t) return;
    var done = function () { $("status").textContent = "Copied"; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { $("status").textContent = "Select the text and copy it"; });
    else { var r = document.createRange(); r.selectNodeContents($("out")); var s = getSelection(); s.removeAllRanges(); s.addRange(r); $("status").textContent = "Selected: copy it now"; }
  }
  function wireToggle() {
    var t = $("pwshow"); if (!t) return;
    t.addEventListener("click", function () {
      var show = $("pw").type === "password"; $("pw").type = show ? "text" : "password"; t.textContent = show ? "Hide" : "Show";
    });
  }
  function init() {
    var tool = document.body.getAttribute("data-tool"), run;
    if (tool === "password") {
      run = function () { $("lenv").textContent = $("len").value;
        var p = password(+$("len").value, $("up").checked, $("lo").checked, $("di").checked, $("sy").checked, $("am").checked);
        setOut(p); strengthText(p); };
    } else if (tool === "passphrase") {
      run = function () { $("cntv").textContent = $("cnt").value;
        loadWords().then(function (w) { var n = +$("cnt").value; setOut(passphrase(w, n, $("sep").value, $("cap").checked, $("num").checked));
          note("≈ " + Math.round(n * Math.log(w.length) / Math.log(2)) + " bits of randomness"); }); };
    } else if (tool === "username") {
      run = function () { loadWords().then(function (w) { setOut(username(w)); note("Random username — no link to your real name."); }); };
    } else if (tool === "strength") {
      wireToggle();
      var upd = function () { var v = $("pw").value; if (!v) { note(""); $("meter").textContent = ""; return; }
        var s = score(v); $("meter").textContent = "Strength: " + LABELS[s] + "  (" + Math.round(bits(v)) + " bits)"; $("meter").className = "res " + STATE[s]; };
      $("pw").addEventListener("input", upd); $("clear").addEventListener("click", function () { $("pw").value = ""; upd(); $("pw").focus(); });
      return;
    } else if (tool === "breach") {
      wireToggle();
      var go = function () {
        var v = $("pw").value, r = $("result"); if (!v) { r.textContent = ""; r.className = "res"; return; }
        $("check").disabled = true; r.className = "res"; r.textContent = "Checking…";
        breachCount(v).then(function (n) {
          if (n > 0) { r.className = "res bad"; r.innerHTML = ""; var b = document.createElement("b"); b.textContent = "Found in data breaches (" + n.toLocaleString("en-US") + " times)";
            r.appendChild(b); r.appendChild(document.createElement("br")); r.appendChild(document.createTextNode("Change it everywhere you use it. It is on lists attackers use.")); }
          else { r.className = "res ok"; r.innerHTML = ""; var b2 = document.createElement("b"); b2.textContent = "Not found in known breaches";
            r.appendChild(b2); r.appendChild(document.createElement("br")); r.appendChild(document.createTextNode("This is a guide, not a guarantee: a password that isn’t listed isn’t necessarily safe.")); }
        }).catch(function () { r.className = "res warn"; r.textContent = "Couldn’t reach the breach service. Check your connection and try again."; })
          .then(function () { $("check").disabled = false; });
      };
      $("check").addEventListener("click", go); $("pw").addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
      $("clear").addEventListener("click", function () { $("pw").value = ""; $("result").textContent = ""; $("result").className = "res"; $("pw").focus(); });
      return;
    } else return;
    Array.prototype.forEach.call(document.querySelectorAll(".opts input,.opts select"), function (e) { e.addEventListener("input", run); });
    $("again").addEventListener("click", run); $("copy").addEventListener("click", copy);
    run();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
