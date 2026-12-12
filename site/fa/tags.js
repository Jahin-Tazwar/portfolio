/* Field Alive: the About facts hang on a rail as shipping tags. A pointer brushing past pushes a tag
   by how fast it was moving; each tag is a damped pendulum that comes to rest on its own, and the
   loop stops as soon as all of them are still. A tap swings the one you touched.
   FA.Tags.mount(host, { reduce }). The text is ordinary text: nothing here is needed to read it. */
(function () {
  function mount(host, opts) {
    if (!host || (opts && opts.reduce)) return null;
    var tags = [].slice.call(host.querySelectorAll('.tag')).map(function (el, i) {
      // each hangs a little off true, like real tags do
      var rest = [-1.6, 1.1, -0.7][i % 3];
      return { el: el, a: rest, v: 0, rest: rest };
    });
    var raf = 0, last = null;
    function paint() { tags.forEach(function (t) { t.el.style.transform = 'rotate(' + t.a.toFixed(2) + 'deg)'; }); }
    function step() {
      raf = 0;
      var moving = false;
      tags.forEach(function (t) {
        // a short string swings quickly and loses its energy in a few swings
        var acc = -60 * (t.a - t.rest) - 3.2 * t.v;
        t.v += acc / 60; t.a += t.v / 60;
        // a string only lets a tag swing so far
        if (t.a - t.rest > 14) { t.a = t.rest + 14; t.v *= -0.3; } else if (t.a - t.rest < -14) { t.a = t.rest - 14; t.v *= -0.3; }
        if (Math.abs(t.v) > 0.05 || Math.abs(t.a - t.rest) > 0.05) moving = true; else { t.a = t.rest; t.v = 0; }
      });
      paint();
      if (moving) raf = requestAnimationFrame(step);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(step); }
    function push(t, amount) { t.v = Math.max(-150, Math.min(150, t.v + amount)); kick(); }
    host.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var now = performance.now();
      if (last) {
        var dt = Math.max(8, now - last.t), vx = (e.clientX - last.x) / dt;
        tags.forEach(function (t) {
          var r = t.el.getBoundingClientRect();
          var inX = e.clientX >= r.left - 6 && e.clientX <= r.right + 6, inY = e.clientY >= r.top - 10 && e.clientY <= r.bottom + 6;
          // only the moment it enters a tag counts, so resting the cursor on one does not keep it swinging
          if (inX && inY && !t.inside) push(t, vx * 55);
          t.inside = inX && inY;
        });
      }
      last = { x: e.clientX, y: e.clientY, t: now };
    }, { passive: true });
    host.addEventListener('pointerleave', function () { last = null; tags.forEach(function (t) { t.inside = false; }); });
    host.addEventListener('pointerdown', function (e) {
      var hit = tags.find(function (t) { return t.el.contains(e.target); });
      if (hit) push(hit, (e.clientX < hit.el.getBoundingClientRect().left + hit.el.offsetWidth / 2 ? 1 : -1) * 110);
    });
    paint();
    // the first time they come into view, the rail is set down and they sway once
    if (window.FA && FA.M) FA.M.seen(host, function () { tags.forEach(function (t, i) { setTimeout(function () { push(t, [70, -55, 45][i % 3]); }, 120 + i * 90); }); }, { threshold: 0.7 });
    return { push: function (i, a) { if (tags[i]) push(tags[i], a); } };
  }
  window.FA = window.FA || {};
  window.FA.Tags = { mount: mount };
})();
