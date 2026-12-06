// Update 70: a copy icon beside the class code and the 6-digit screen code
(function () {
  "use strict";
  var IDS = ["liveCode", "pin", "projCode", "projPin", "qrFsCode", "qrFsPin"];
  var COPY = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="3"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>';
  var DONE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    return new Promise(function (res, rej) {
      try {
        var a = document.createElement("textarea"); a.value = t; a.setAttribute("readonly", ""); a.style.cssText = "position:fixed;top:0;left:0;opacity:0";
        document.body.appendChild(a); a.select(); a.setSelectionRange(0, 99); var ok = document.execCommand("copy"); a.remove(); ok ? res() : rej(new Error("copy"));
      } catch (e) { rej(e); }
    });
  }
  function wire(id) {
    var el = document.getElementById(id); if (!el || el.parentNode.classList.contains("cpwrap")) return;
    var w = document.createElement("div"); w.className = "cpwrap";
    el.parentNode.insertBefore(w, el); w.appendChild(el);
    var b = document.createElement("button"); b.type = "button"; b.className = "cpbtn"; b.innerHTML = COPY;
    var label = id.indexOf("pin") > -1 || id === "pin" ? "Copy the 6-digit screen code" : "Copy the class code"; b.setAttribute("aria-label", label); b.title = label;
    w.appendChild(b);
    var sync = function () { w.hidden = el.hidden || !el.textContent.trim(); };
    new MutationObserver(sync).observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["hidden"] }); sync();
    b.addEventListener("click", function (e) {
      e.stopPropagation(); e.preventDefault();
      var t = el.textContent.replace(/\s+/g, ""); if (!t) return;
      copyText(t).then(function () {
        b.innerHTML = DONE; b.classList.add("done"); if (typeof window.toast === "function") window.toast("Code " + t + " copied.");
        clearTimeout(b._t); b._t = setTimeout(function () { b.innerHTML = COPY; b.classList.remove("done"); }, 1600);
      }, function () { if (typeof window.toast === "function") window.toast("Could not copy. Press and hold the code to copy it."); });
    });
  }
  function go() { IDS.forEach(wire); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
