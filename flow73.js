// Update 73: while a class is open the lecturer's home page puts the live class first and folds the long "Start a class" form away.
(function () {
  "use strict";
  var start = document.getElementById("start"), live = document.getElementById("live");
  if (!start || !live) return;
  var h = start.querySelector("h2"), userOpened = false;
  if (h) { h.setAttribute("role", "button"); h.tabIndex = 0; h.setAttribute("aria-expanded", "true"); }
  function fold(on) {
    start.classList.toggle("folded", on);
    document.getElementById("p-home") && document.getElementById("p-home").classList.toggle("liveon", !live.hidden);
    if (h) { h.setAttribute("aria-expanded", String(!on)); h.dataset.hint = on ? "Start another class" : ""; }
  }
  function sync() { if (live.hidden) { userOpened = false; fold(false); } else if (!userOpened) fold(true); else document.getElementById("p-home").classList.add("liveon"); }
  new MutationObserver(sync).observe(live, { attributes: true, attributeFilter: ["hidden"] }); sync();
  function toggle() { if (!start.classList.contains("folded")) return; userOpened = true; fold(false); start.scrollIntoView({ block: "start" }); }
  if (h) { h.addEventListener("click", toggle); h.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } }); }
  // Repeat this class / Repeat my last class fill the form: open it so the lecturer sees the details.
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("button"); if (b && /repeat/i.test(b.textContent + b.id)) { userOpened = true; fold(false); } }, true);
})();
