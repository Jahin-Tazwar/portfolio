/* Field Alive: the desk objects can be picked up and thrown.
   A press that moves more than a few pixels becomes a grab; the object follows the pointer and leaves
   with the pointer's speed. Gravity pulls it to the desk or the floor, the objects knock into each
   other, and a few seconds after one comes to rest it drifts back to where it lives. Dropping one
   onto the monitor feeds it in, and the monitor runs that object's program. A press that does not
   move is still a click, so every object keeps working as a button or link, and the keyboard path is
   untouched. Not mounted under reduced motion. */
(function () {
  var G = 2600, BOUNCE = 0.42, R = 27, HOME_AFTER = 4200;

  function mount(o) {
    var layer = o.layer, objs = o.objs, monitor = o.monitor, desk = o.desk;
    var items = objs.map(function (el) { return { el: el, x: 0, y: 0, vx: 0, vy: 0, mode: 'home', rest: 0, key: el.getAttribute('data-go') || 'git' }; });
    var raf = 0, last = 0, held = null;

    function lr() { return layer.getBoundingClientRect(); }
    function box(it) { return { l: it.el.offsetLeft + it.x, t: it.el.offsetTop + it.y, w: it.el.offsetWidth, h: it.el.offsetHeight }; }
    function centre(it) { var b = box(it); return [b.l + b.w / 2, b.t + b.h / 2]; }
    function rel(el) { var a = el.getBoundingClientRect(), L = lr(); return { l: a.left - L.left, t: a.top - L.top, r: a.right - L.left, b: a.bottom - L.top }; }
    function put(it, scale) { it.el.style.transform = (it.x || it.y || scale) ? 'translate(' + it.x.toFixed(1) + 'px,' + it.y.toFixed(1) + 'px)' + (scale ? ' scale(' + scale + ')' : '') : ''; }

    // ---------- grab ----------
    items.forEach(function (it) {
      var down = null, eat = false;
      it.el.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || it.mode === 'fed') return;
        down = { x: e.clientX, y: e.clientY, ox: it.x, oy: it.y, id: e.pointerId, hist: [[e.clientX, e.clientY, performance.now()]] };
        // hold on to the pointer from the press, so a fast flick that leaves the object at once still counts
        try { it.el.setPointerCapture(e.pointerId); } catch (err) {}
      });
      it.el.addEventListener('pointermove', function (e) {
        if (!down || e.pointerId !== down.id) return;
        var dx = e.clientX - down.x, dy = e.clientY - down.y;
        if (it.mode !== 'held') {
          if (Math.hypot(dx, dy) < 7) return;
          // on a touch screen a vertical start is the page scrolling, never a grab
          if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) { down = null; return; }
          it.mode = 'held'; held = it; it.el.setPointerCapture(e.pointerId);
          it.el.classList.add('held'); layer.classList.add('tossing'); monitor.classList.add('want');
        }
        it.x = down.ox + dx; it.y = down.oy + dy; put(it);
        down.hist.push([e.clientX, e.clientY, performance.now()]); if (down.hist.length > 6) down.hist.shift();
        monitor.classList.toggle('over', overMonitor(it));
      });
      function up(e) {
        if (!down) return;
        if (it.mode === 'held') {
          eat = true;
          if (e.type === 'pointercancel') {
            // the browser took the gesture back: no throw, just go home
            it.mode = 'return'; it.vx = it.vy = 0; it.rest = 0; held = null;
            it.el.classList.remove('held'); layer.classList.remove('tossing'); monitor.classList.remove('want', 'over');
            down = null; kick(); return;
          }
          var h = down.hist, a = h[0], b = h[h.length - 1], dt = Math.max(16, b[2] - a[2]) / 1000;
          it.vx = Math.max(-2600, Math.min(2600, (b[0] - a[0]) / dt)); it.vy = Math.max(-2600, Math.min(2600, (b[1] - a[1]) / dt));
          it.mode = 'loose'; it.rest = 0; held = null;
          it.el.classList.remove('held'); layer.classList.remove('tossing'); monitor.classList.remove('want', 'over');
          if (overMonitor(it)) feed(it); else kick();
        }
        down = null;
      }
      it.el.addEventListener('pointerup', up); it.el.addEventListener('pointercancel', up);
      // a throw is not a click
      it.el.addEventListener('click', function (e) { if (eat) { eat = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
      it.el.addEventListener('dragstart', function (e) { e.preventDefault(); });
    });

    function overMonitor(it) {
      var s = rel(monitor.querySelector('.screen') || monitor), c = centre(it);
      return c[0] > s.l && c[0] < s.r && c[1] > s.t && c[1] < s.b;
    }

    // ---------- the monitor eats it, runs its program, and the object comes back home ----------
    function feed(it) {
      it.mode = 'fed'; it.vx = it.vy = 0;
      var s = rel(monitor.querySelector('.screen') || monitor), c = centre(it);
      var tx = it.x + (s.l + s.r) / 2 - c[0], ty = it.y + (s.t + s.b) / 2 - c[1];
      var from = 'translate(' + it.x + 'px,' + it.y + 'px)';
      monitor.classList.add('fed');
      it.el.animate([{ transform: from, opacity: 1 }, { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(0.15)', opacity: 0 }],
        { duration: 300, easing: 'cubic-bezier(0.3,0,0.6,0.6)', fill: 'forwards' }).onfinish = function (a) {
        if (o.onFeed) o.onFeed(it.key);
        setTimeout(function () { monitor.classList.remove('fed'); }, 380);
        it.x = 0; it.y = 0; put(it);
        if (it.el.getAnimations) it.el.getAnimations().forEach(function (x) { x.cancel(); });
        it.el.animate([{ transform: 'scale(0.2)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }],
          { duration: 460, delay: 900, easing: 'cubic-bezier(0.24,1,0.4,1)', fill: 'backwards' });
        it.mode = 'home';
      };
    }

    // ---------- physics ----------
    function step(now) {
      raf = 0;
      var dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016); last = now;
      var L = lr(), W = L.width, H = L.height, d = desk ? rel(desk) : null, live = false;
      items.forEach(function (it) {
        if (it.mode === 'loose') {
          live = true;
          var b0 = box(it);
          it.vy += G * dt; it.x += it.vx * dt; it.y += it.vy * dt;
          var b = box(it), floor = H - b.h - 2;
          // the desk top is a shelf for anything coming down onto it from above
          if (d && b.l + b.w / 2 > d.l && b.l + b.w / 2 < d.r && b0.t + b0.h <= d.t + 2 && b.t + b.h > d.t) floor = d.t - b.h;
          if (b.t > floor) { it.y -= b.t - floor; it.vy = Math.abs(it.vy) < 140 ? 0 : -it.vy * BOUNCE; it.vx *= 0.86; }
          if (b.l < 0) { it.x -= b.l; it.vx = Math.abs(it.vx) * BOUNCE; }
          if (b.l + b.w > W) { it.x -= b.l + b.w - W; it.vx = -Math.abs(it.vx) * BOUNCE; }
          var resting = it.vy === 0 && Math.abs(it.vx) < 12;
          if (resting) { it.vx = 0; it.rest += dt * 1000; if (it.rest > HOME_AFTER) it.mode = 'return'; } else it.rest = 0;
          put(it);
        } else if (it.mode === 'return') {
          live = true;
          it.vx += (-it.x * 60 - it.vx * 13) * dt; it.vy += (-it.y * 60 - it.vy * 13) * dt;
          it.x += it.vx * dt; it.y += it.vy * dt;
          if (Math.hypot(it.x, it.y) < 0.6 && Math.hypot(it.vx, it.vy) < 4) { it.x = it.y = it.vx = it.vy = 0; it.mode = 'home'; }
          put(it);
        }
      });
      // objects in the air knock into each other
      for (var i = 0; i < items.length; i++) for (var j = i + 1; j < items.length; j++) {
        var a = items[i], c = items[j];
        if (a.mode !== 'loose' && c.mode !== 'loose') continue;
        if (a.mode === 'fed' || c.mode === 'fed' || a.mode === 'held' || c.mode === 'held') continue;
        var p = centre(a), q = centre(c), dx = q[0] - p[0], dy = q[1] - p[1], dd = Math.hypot(dx, dy) || 1;
        if (dd < R * 2) {
          var nx = dx / dd, ny = dy / dd, push = (R * 2 - dd) / 2;
          if (a.mode === 'loose') { a.x -= nx * push; a.y -= ny * push; }
          if (c.mode === 'loose') { c.x += nx * push; c.y += ny * push; }
          var rv = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
          if (rv < 0) {
            var imp = -(1 + BOUNCE) * rv / 2;
            if (a.mode === 'loose') { a.vx -= imp * nx; a.vy -= imp * ny; }
            if (c.mode === 'loose') { c.vx += imp * nx; c.vy += imp * ny; }
            if (c.mode === 'home' || c.mode === 'return') { c.mode = 'loose'; c.vx = imp * nx * 1.2; c.vy = imp * ny * 1.2 - 200; }
            if (a.mode === 'home' || a.mode === 'return') { a.mode = 'loose'; a.vx = -imp * nx * 1.2; a.vy = -imp * ny * 1.2 - 200; }
          }
        }
      }
      if (live) raf = requestAnimationFrame(step); else last = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(step); }
    return { items: items };
  }

  window.FA = window.FA || {};
  window.FA.Toss = { mount: mount };
})();
