/* Field Alive: into the machine.
   On a wide screen the hero is pinned for a stretch of scroll, and the scroll drives a camera dolly into
   the monitor: the room grows past the edges (the near keycaps faster than the far window, so the room
   has depth), the words step aside, and the screen fills the view. Inside the screen the bench is a
   folder: `ls ~/bench` prints the seven builds one line at a time as you keep scrolling, and each line
   opens that build. Then the pin lets go, the screen scrolls away, and the byte wire leaves from under it.
   Everything is tied to scroll position, so it runs backwards as well as forwards.
   Phones, very short windows (under 460px, a laptop at high scaling still dives) and reduced motion get the plain hero. */
(function () {
  var doc = document.documentElement;
  var hero = document.getElementById('top'), pin = document.getElementById('heroPin'), inside = document.getElementById('inside');
  if (!hero || !pin || !inside) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide = window.matchMedia('(min-width: 921px) and (min-height: 460px)');
  if (reduce || !wide.matches) { window.FA = window.FA || {}; FA.Dive = { on: false }; return; }
  doc.classList.add('dive');

  var scene = pin.querySelector('.scene'), screen = pin.querySelector('.monitor .screen'), words = pin.querySelector('.hero-inner');
  var winL = pin.querySelector('.window') && pin.querySelector('.window').parentNode, orbit = document.getElementById('orbit');
  var lines = [].slice.call(inside.querySelectorAll('[style*="--k"]'));
  var G = null, raf = 0, last = -1;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function inOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function outCubic(t) { return 1 - Math.pow(1 - t, 3); }

  // measure with the camera at rest
  function measure() {
    // the opening (fa/open.js) scales the whole hero while it plays: measure the room at its real size
    var heroT = hero.style.transform; if (heroT) hero.style.transform = '';
    scene.style.transform = ''; scene.style.transformOrigin = '';
    if (orbit) orbit.style.scale = ''; if (winL) winL.style.scale = '';
    var pr = pin.getBoundingClientRect(), sr = screen.getBoundingClientRect(), cr = scene.getBoundingClientRect();
    var ox = sr.left + sr.width / 2 - cr.left, oy = sr.top + sr.height / 2 - cr.top;
    G = {
      ox: ox, oy: oy,
      dx: (pr.left + pr.width / 2) - (sr.left + sr.width / 2),
      dy: (pr.top + pr.height / 2) - (sr.top + sr.height / 2),
      k: Math.max(pr.width / sr.width, pr.height / sr.height) * 1.14,
      top: hero.getBoundingClientRect().top + window.scrollY,
      run: Math.max(1, hero.offsetHeight - window.innerHeight)
    };
    if (heroT) hero.style.transform = heroT;
    var o = ox + 'px ' + oy + 'px';
    scene.style.transformOrigin = o;
    if (orbit) orbit.style.transformOrigin = o;
    if (winL) winL.style.transformOrigin = o;
    last = -1; paint();
  }

  function paint() {
    raf = 0; if (!G) return;
    var p = clamp(((window.FA && FA.sy ? FA.sy() : window.scrollY) - G.top) / G.run);
    if (Math.abs(p - last) < 0.0005) return; last = p;
    // 0 to 0.44: the dolly. The scale grows exponentially, which reads as steady travel.
    var z = inOut(clamp(p / 0.44)), s = Math.pow(G.k, z);
    scene.style.transform = 'translate3d(' + (G.dx * z).toFixed(1) + 'px,' + (G.dy * z).toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
    if (orbit) orbit.style.scale = (1 + 0.55 * z).toFixed(4);      // near: the keycaps pass the camera
    if (winL) winL.style.scale = (1 - 0.12 * z).toFixed(4);        // far: the window lags behind
    var w = outCubic(clamp(p / 0.2));
    words.style.opacity = (1 - w).toFixed(3);
    words.style.transform = 'translate3d(' + (-70 * w).toFixed(1) + 'px,' + (-18 * w).toFixed(1) + 'px,0)';
    pin.classList.toggle('diving', p > 0.004);
    // 0.34 to 0.45: the screen covers the view; the sharp terminal takes over from the scaled one
    var o = clamp((p - 0.34) / 0.11);
    inside.style.opacity = o.toFixed(3);
    inside.classList.toggle('live', o > 0.6);
    // 0.46 to 0.9: one line per step of scroll
    var t = clamp((p - 0.46) / 0.44), n = Math.floor(t * lines.length);
    lines.forEach(function (l) { var k = +l.style.getPropertyValue('--k'); l.classList.toggle('on', o > 0.5 && k + 1 <= n); });
  }
  function ask() { if (!raf) raf = requestAnimationFrame(paint); }

  window.addEventListener('scroll', ask, { passive: true });
  // a window dragged narrower than the dive needs gets the plain hero back, and the dive again if it widens
  function off() {
    G = null; doc.classList.remove('dive'); pin.classList.remove('diving'); inside.classList.remove('live');
    [scene, words].forEach(function (e) { e.style.transform = ''; e.style.transformOrigin = ''; e.style.opacity = ''; });
    if (orbit) { orbit.style.scale = ''; orbit.style.transformOrigin = ''; } if (winL) { winL.style.scale = ''; winL.style.transformOrigin = ''; }
  }
  window.addEventListener('resize', function () {
    if (!wide.matches) { if (G) off(); return; }
    doc.classList.add('dive'); measure();
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  window.addEventListener('load', measure);
  measure();

  window.FA = window.FA || {};
  FA.Dive = { on: true, measure: measure };
})();
