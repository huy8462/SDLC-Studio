/* proto.js: đổi ngôn ngữ giao diện của prototype (NFR-05). Chạy cục bộ, không gọi mạng, không gọi máy chủ.
   Không có tệp này prototype vẫn chạy đủ bằng tiếng Việt. */
(function () {
  var EN = window.SDLC_STRINGS_EN || {};
  var VI = {};
  Object.keys(EN).forEach(function (k) { VI[EN[k]] = k; });
  var ATTRS = ["placeholder", "aria-label", "title"];
  var cur = null;
  function get() { if (cur) return cur; try { cur = localStorage.getItem("sdlc-proto-lang") || "vi"; } catch (e) { cur = "vi"; } return cur; }
  function set(v) { cur = v; try { localStorage.setItem("sdlc-proto-lang", v); } catch (e) {} }
  function apply(lang) {
    var map = lang === "en" ? EN : VI;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var n;
    while ((n = w.nextNode())) {
      var s = n.nodeValue.trim();
      if (s && Object.prototype.hasOwnProperty.call(map, s)) n.nodeValue = n.nodeValue.replace(s, map[s]);
    }
    document.querySelectorAll("[placeholder],[aria-label],[title]").forEach(function (el) {
      ATTRS.forEach(function (a) {
        var v = el.getAttribute(a);
        if (v && Object.prototype.hasOwnProperty.call(map, v)) el.setAttribute(a, map[v]);
      });
    });
    document.documentElement.lang = lang;
  }
  var q = /[?&]lang=(vi|en)/.exec(location.search);
  if (q) set(q[1]);
  if (get() === "en") apply("en");
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-lang-toggle]");
    if (!b) return;
    var next = get() === "en" ? "vi" : "en";
    set(next);
    apply(next);
  });
})();
