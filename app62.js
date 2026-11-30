// In-app mode: the Flutter app opens these pages with ?app=1. Remember it for the whole session.
(function () {
  try {
    if (/[?&]app=1\b/.test(location.search)) sessionStorage.setItem("ktu_app", "1");
    if (sessionStorage.getItem("ktu_app") === "1") document.documentElement.classList.add("inapp");
  } catch (e) {}
})();
// Brand block on the sign-in cards
document.addEventListener("DOMContentLoaded", function () {
  var f = document.getElementById("login");
  if (!f || f.querySelector(".brandblock")) return;
  var d = document.createElement("div"); d.className = "brandblock";
  d.innerHTML = '<img src="icons/logo.svg" alt="" width="68" height="68"><b>Present</b><span>Attendance, verified.</span>';
  f.insertBefore(d, f.firstChild);
});
