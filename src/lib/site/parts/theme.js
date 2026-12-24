// Light or dark: follows the device until the reader chooses. It runs before the page is drawn, so nothing flashes.
(function () {
  var root = document.documentElement;
  var device = matchMedia("(prefers-color-scheme: dark)");
  var isDark = function () {
    return root.dataset.theme ? root.dataset.theme === "dark" : device.matches;
  };
  var label = function () {
    document.querySelectorAll("[data-theme-button]").forEach(function (button) {
      var next = isDark() ? "Light" : "Dark";
      button.hidden = false;
      button.textContent = next;
      button.setAttribute("aria-label", next + " colours");
    });
  };
  try {
    var saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") root.dataset.theme = saved;
  } catch {
    // No storage here, for example in a private window. The switch still works for this visit.
  }
  document.addEventListener("DOMContentLoaded", label);
  device.addEventListener("change", label);
  document.addEventListener("click", function (event) {
    if (!event.target.closest("[data-theme-button]")) return;
    root.dataset.theme = isDark() ? "light" : "dark";
    try {
      localStorage.setItem("theme", root.dataset.theme);
    } catch {
      // See above.
    }
    label();
  });
})();
