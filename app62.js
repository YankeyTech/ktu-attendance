// In-app mode: the Flutter app opens these pages with ?app=1. Remember it for the whole session.
(function () {
  try {
    if (/[?&]app=1\b/.test(location.search)) sessionStorage.setItem("ktu_app", "1");
    if (sessionStorage.getItem("ktu_app") === "1") document.documentElement.classList.add("inapp");
  } catch (e) {}
})();
