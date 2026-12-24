// Runs only inside the preview frame, never in the finished site. The frame has no access to the page around it:
// new versions arrive as messages, and the only thing that goes back is which part somebody clicked.
(function () {
  var pictures = new Map();
  var side;
  var fill = function (root) {
    root.querySelectorAll("img[data-file]").forEach(function (image) {
      var url = pictures.get(image.dataset.file);
      if (url) image.src = url;
      image.loading = "eager";
      image.decoding = "sync";
    });
  };
  // Changes only what is different, so the page does not jump or flicker while somebody types.
  var patch = function (from, to) {
    if (from.isEqualNode(to)) return;
    if (from.nodeType !== 1 || from.nodeName !== to.nodeName || from.childNodes.length !== to.childNodes.length) return from.replaceWith(to);
    [...from.attributes].forEach(function (item) {
      if (!to.hasAttribute(item.name)) from.removeAttribute(item.name);
    });
    [...to.attributes].forEach(function (item) {
      if (from.getAttribute(item.name) !== item.value) from.setAttribute(item.name, item.value);
    });
    var next = [...to.childNodes];
    [...from.childNodes].forEach(function (child, index) {
      patch(child, next[index]);
    });
  };
  var partOf = function (target) {
    var part = target.closest("section[id], article[id], header#top, #contact");
    return part ? part.id : null;
  };
  var greet = function () {
    parent.postMessage({ kind: "ready" }, "*");
  };
  addEventListener("message", function (event) {
    if (event.source !== parent) return;
    var data = event.data;
    if (data.kind === "hello") greet();
    if (data.kind === "page") {
      data.pictures.forEach(function (item) {
        if (!pictures.has(item[0])) pictures.set(item[0], URL.createObjectURL(item[1]));
      });
      var next = new DOMParser().parseFromString(data.body, "text/html").body;
      fill(next);
      var style = document.getElementById("site-styles");
      if (style.textContent !== data.css) style.textContent = data.css;
      // The reader's own switch inside the page stays as it is until the switch around the page is used.
      if (data.theme !== side) {
        side = data.theme;
        if (side) document.documentElement.dataset.theme = side;
        else delete document.documentElement.dataset.theme;
      }
      patch(document.body, next);
      // The scripts of the site look for their buttons again.
      document.dispatchEvent(new Event("DOMContentLoaded"));
    }
    if (data.kind === "show") {
      var place = document.getElementById(data.part);
      if (place) place.scrollIntoView({ behavior: data.isCalm ? "auto" : "smooth" });
    }
  });
  document.addEventListener("click", function (event) {
    var link = event.target.closest("a[href]");
    if (link) {
      event.preventDefault();
      var href = link.getAttribute("href");
      if (href.charAt(0) === "#") {
        var goal = document.getElementById(href.slice(1));
        if (goal) goal.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    if (event.target.closest("button")) return;
    var part = partOf(event.target);
    if (part) parent.postMessage({ kind: "pick", part: part }, "*");
  });
  document.addEventListener("submit", function (event) {
    event.preventDefault();
  });
  greet();
})();
