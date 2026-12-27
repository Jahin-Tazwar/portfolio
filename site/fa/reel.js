/* Field Alive: the reel. One scroll clock for every scene on the page.
   A scene is a stretch of scroll mapped to progress 0..1. It is defined by two moments: when a point of
   the element (a fraction of its height) reaches a line on the screen (a fraction of the viewport), and
   when another point reaches another line. Positions are measured once (and again when the page's size
   changes), so a frame only does arithmetic: no layout is read while scrolling. Scenes are told their
   progress only when it changes, so a scene far off the screen costs nothing, and a jump (a nav link, the
   end key) delivers the clamped value at once, so nothing is left half-way.
   FA.Reel.add(el, { start: [0, 1], end: [0.5, 0.5], update: fn(p) }) -> { refresh, remove }
   start [0, 1]: progress 0 when the element's top (0) is at the screen's bottom (1). */
(function () {
  var scenes = [], raf = 0, dirty = true, vh = window.innerHeight;
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function docTop(el) { var r = el.getBoundingClientRect(); return { top: r.top + window.scrollY, h: r.height }; }
  function measure(s) {
    if (s.range) { var r = s.range(vh); s.y0 = r[0]; s.y1 = r[1]; return; }
    var m = docTop(s.el);
    s.y0 = m.top + m.h * s.start[0] - vh * s.start[1];
    s.y1 = m.top + m.h * s.end[0] - vh * s.end[1];
    if (s.y1 <= s.y0) s.y1 = s.y0 + 1;
  }
  function frame() {
    raf = 0;
    if (dirty) { vh = window.innerHeight; scenes.forEach(measure); dirty = false; }
    var y = (window.FA && FA.sy ? FA.sy() : window.scrollY);
    for (var i = 0; i < scenes.length; i++) {
      var s = scenes[i], p = clamp((y - s.y0) / (s.y1 - s.y0));
      if (s.last !== p) { s.last = p; s.update(p, s); }
    }
  }
  function ask() { if (!raf) raf = requestAnimationFrame(frame); }
  function refresh() { dirty = true; ask(); }
  function add(el, o) {
    var s = { el: el, start: o.start || [0, 1], end: o.end || [1, 0], range: o.range || null, update: o.update, last: -1, y0: 0, y1: 1 };
    scenes.push(s); refresh();
    return {
      refresh: function () { s.last = -1; refresh(); },
      remove: function () { var i = scenes.indexOf(s); if (i >= 0) scenes.splice(i, 1); },
      scene: s
    };
  }
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', refresh);
  window.addEventListener('load', refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  // anything that changes the page's height (a tray, a font, a drawing waking up) moves every scene
  if (window.ResizeObserver) {
    var lastH = 0;
    new ResizeObserver(function () { var h = document.body.offsetHeight; if (h !== lastH) { lastH = h; refresh(); } }).observe(document.body);
  }
  window.FA = window.FA || {};
  FA.Reel = { add: add, refresh: refresh, clamp: clamp };
})();
