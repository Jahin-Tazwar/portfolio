/* Field Alive: shared motion primitives (see docs/motion-overhaul.md).
   FA.M.spring(opts) turns a damped spring into a CSS linear() easing plus the duration it takes to settle,
   so CSS transitions and WAAPI can carry real weight without a library. Browsers without linear() get a
   close cubic-bezier instead.
   FA.M.seen(el, fn, opts) calls fn once, the first time el comes into view.
   FA.M.reduce / FA.M.touch are read once at load. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  var hasLinear = !!(window.CSS && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)'));
  var cache = {};

  // stiffness, damping and mass as in a physics spring; the result starts at 0 and settles on 1
  function spring(o) {
    o = o || {};
    var k = o.stiffness || 170, c = o.damping || 18, m = o.mass || 1, v0 = o.velocity || 0;
    var key = [k, c, m, v0].join(',');
    if (cache[key]) return cache[key];
    var dt = 1 / 120, x = 0, v = v0, t = 0, pts = [0], still = 0;
    while (t < 3) {
      var a = (k * (1 - x) - c * v) / m;
      v += a * dt; x += v * dt; t += dt;
      pts.push(x);
      still = Math.abs(1 - x) < 0.002 && Math.abs(v) < 0.02 ? still + 1 : 0;
      if (still > 12) break;
    }
    pts[pts.length - 1] = 1;
    // linear() needs only enough stops to keep the curve's shape: every fourth sample is plenty
    var stops = [];
    for (var i = 0; i < pts.length; i += 4) stops.push(+pts[i].toFixed(4));
    if (stops[stops.length - 1] !== 1) stops.push(1);
    var overshoot = Math.max.apply(null, pts) > 1.01;
    var res = {
      duration: Math.round(t * 1000),
      easing: hasLinear ? 'linear(' + stops.join(', ') + ')' : (overshoot ? 'cubic-bezier(0.34, 1.4, 0.5, 1)' : 'cubic-bezier(0.24, 1, 0.4, 1)')
    };
    cache[key] = res;
    return res;
  }

  function seen(el, fn, opts) {
    if (!el) return;
    if (!window.IntersectionObserver) { fn(); return; }
    var io = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { io.disconnect(); fn(); }
    }, { threshold: (opts && opts.threshold) || 0.25, rootMargin: (opts && opts.margin) || '0px' });
    io.observe(el);
  }

  // while el is on screen, on(true); when it leaves, on(false). Returns a stop function.
  function visible(el, on) {
    if (!el || !window.IntersectionObserver) { on(true); return function () {}; }
    var io = new IntersectionObserver(function (es) { on(es[0].isIntersecting); }, { threshold: 0 });
    io.observe(el);
    return function () { io.disconnect(); };
  }

  window.FA = window.FA || {};
  window.FA.M = { spring: spring, seen: seen, visible: visible, reduce: reduce, touch: touch, hasLinear: hasLinear };
})();
