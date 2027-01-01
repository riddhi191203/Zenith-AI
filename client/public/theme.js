// Sets the theme before anything is painted. Same rule as src/lib/theme.js.
// A file rather than an inline script, so the Content-Security-Policy can stay strict.
(function () {
  var stored;
  try {
    stored = localStorage.getItem("theme");
  } catch {
    stored = null;
  }
  var dark = stored === "dark" || (stored !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
})();
