// Keeps an open page up to date: when a new version of the site is published, staff pages refresh themselves
// (only while the tab is in the background) and every page shows an "Update" bar. Stops old pages showing old screen codes.
(function () {
  var V = null, shown = false, staff = /teacher|admin/.test(location.pathname);
  function bar() {
    if (shown) return; shown = true;
    var d = document.createElement("div");
    d.setAttribute("role", "status");
    d.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;background:#0b1f5c;color:#fff;border-radius:16px;padding:12px 14px;display:flex;gap:12px;align-items:center;font:600 14px system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.3)";
    var t = document.createElement("span"); t.style.flex = "1"; t.textContent = "A new version of Present is ready.";
    var b = document.createElement("button"); b.type = "button"; b.textContent = "Update";
    b.style.cssText = "background:#fff;color:#0b1f5c;border:0;border-radius:12px;padding:9px 16px;font:800 14px system-ui,sans-serif;cursor:pointer";
    b.onclick = function () { location.reload(); };
    d.appendChild(t); d.appendChild(b); document.body.appendChild(d);
  }
  function newer() { if (shown) return; if (document.hidden && staff) { location.reload(); return; } bar(); }
  // The version this page started with is whatever version.json says when the page loads; a later, different value means a newer site was published.
  function get() {
    try { return fetch("version.json?ts=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { return d && d.v ? String(d.v) : null; }).catch(function () { return null; }); } catch (e) { return Promise.resolve(null); }
  }
  function check() { get().then(function (v) { if (!v) return; if (V === null) { V = v; return; } if (v !== V) newer(); }); }
  check();
  setTimeout(check, 20000); setInterval(check, 180000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) check(); });
})();
