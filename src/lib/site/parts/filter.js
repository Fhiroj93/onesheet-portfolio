// Shows only the projects that were made with one thing. Without this script the whole table is there.
document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll("[data-filter]").forEach(function (group) {
    group.hidden = false;
  });
});
document.addEventListener("click", function (event) {
  var chosen = event.target.closest("[data-filter] button");
  if (!chosen) return;
  var tag = chosen.dataset.tag;
  chosen.parentNode.querySelectorAll("button").forEach(function (button) {
    button.setAttribute("aria-pressed", String(button === chosen));
  });
  document.querySelectorAll("[data-tags]").forEach(function (row) {
    row.hidden = tag !== "" && row.dataset.tags.split("|").indexOf(tag) < 0;
  });
});
