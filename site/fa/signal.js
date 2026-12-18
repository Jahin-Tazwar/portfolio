/* Field Alive: the signal path.
   One byte leaves the monitor in the hero and rides a copper wire down the page. The page's scroll
   position sets where the byte wants to be; the byte chases that point with a capped speed, so a long
   jump reads as travel instead of a teleport. Each element with [data-port] gets a short branch off
   the wire; when the byte passes it, the branch lights and the page hears
   document 'signal:port' { detail: { id, instant } }, which switches that section's machine on.
   The byte is a block cursor, so when it rests it blinks like one.
   Reduced motion: the wire is drawn whole, there is no byte, and every port is on from the start. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';

  function mount(opts) {
    opts = opts || {};
    var reduce = !!opts.reduce, doc = document.documentElement;
    var start = opts.start, end = opts.end;
    if (!start || !end) return null;

    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'sig'); svg.setAttribute('aria-hidden', 'true');
    function mk(tag, cls, parent) { var e = document.createElementNS(NS, tag); e.setAttribute('class', cls); (parent || svg).appendChild(e); return e; }
    var gStubs = mk('g', 'sig-stubs');
    var ahead = mk('path', 'sig-ahead'), trace = mk('path', 'sig-trace'), echo = mk('path', 'sig-echo');
    var byte = document.createElement('div');
    byte.className = 'sig-byte'; byte.setAttribute('aria-hidden', 'true');
    document.body.appendChild(svg); document.body.appendChild(byte);

    var ports = [].slice.call(document.querySelectorAll('[data-port]')).map(function (el) {
      var p = { id: el.getAttribute('data-port'), el: el, s: 0, on: false, fired: false };
      p.stub = mk('path', 'sig-stub', gStubs); p.node = mk('circle', 'sig-node', gStubs); p.node.setAttribute('r', 3);
      return p;
    });

    var pts = [], seg = [], total = 1, cur = 0, tgt = 0, raf = 0, ready = false, idleT = 0, started = false;

    function rectDoc(el) {
      var r = el.getBoundingClientRect();
      return { l: r.left + window.scrollX, t: r.top + window.scrollY, r: r.right + window.scrollX, b: r.bottom + window.scrollY, w: r.width, h: r.height };
    }
    function portY(p) {
      var sel = p.el.getAttribute('data-port-y'), a = sel ? p.el.querySelector(sel) : null;
      if (a) { var ar = rectDoc(a); return ar.t + ar.h / 2; }
      return rectDoc(p.el).t + 26;
    }

    // a polyline with rounded corners; the sampler walks the straight version, which is close enough
    function pathD(P, r) {
      var d = 'M' + P[0][0].toFixed(1) + ' ' + P[0][1].toFixed(1);
      for (var i = 1; i < P.length - 1; i++) {
        var a = P[i - 1], b = P[i], c = P[i + 1];
        var l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
        var k = Math.min(r, l1 / 2, l2 / 2);
        var p1 = [b[0] - (b[0] - a[0]) / l1 * k, b[1] - (b[1] - a[1]) / l1 * k], p2 = [b[0] + (c[0] - b[0]) / l2 * k, b[1] + (c[1] - b[1]) / l2 * k];
        d += 'L' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + 'Q' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
      }
      var z = P[P.length - 1];
      return d + 'L' + z[0].toFixed(1) + ' ' + z[1].toFixed(1);
    }

    function layout() {
      // the wire's own layer is as tall as the page; fold it away before measuring, or the page could never get shorter
      svg.style.height = '0px';
      var W = doc.clientWidth, H = doc.scrollHeight;
      svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.style.height = H + 'px';
      // the wire runs in the margin, measured from where the content starts, not from the wrap's edge
      var wrap = document.querySelector('#work .wrap') || document.body;
      var cl = rectDoc(wrap).l + (parseFloat(getComputedStyle(wrap).paddingLeft) || 0);
      var gx = cl >= 120 ? Math.round(cl - 77) : Math.max(7, Math.round(cl / 2));
      var m = rectDoc(start), hero = rectDoc(opts.hero || start.parentNode);
      var sx = m.l + m.w / 2, sy = m.b - 4, hy = hero.b - 30;
      // when the room sits above the words (phones), the wire turns into the margin under the desk, not through the text
      var fl = opts.floor ? rectDoc(opts.floor) : null;
      if (fl && fl.b < hy - 120) hy = fl.b + 14;
      // the camera dive pins the hero over the wire: the wire then leaves from under the screen's bottom edge
      if (opts.out) { sx = hero.l + hero.w / 2; sy = hero.b - 2; hy = hero.b + 40; }
      var er = rectDoc(end), ey = er.t + Math.min(30, er.h / 2), ex = er.l - 2;
      pts = [[sx, sy], [sx, hy], [gx, hy], [gx, ey], [ex, ey]];
      var d = pathD(pts, 18);
      ahead.setAttribute('d', d); trace.setAttribute('d', d); echo.setAttribute('d', d);
      // cumulative lengths of the straight segments
      seg = []; total = 0;
      for (var i = 1; i < pts.length; i++) { var L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push({ a: pts[i - 1], b: pts[i], s0: total, L: L }); total += L; }
      trace.style.strokeDasharray = total + ' ' + total;
      ports.forEach(function (p) {
        // data-port-x names a child whose left edge the branch should reach instead of the element's own
        var xs = p.el.getAttribute('data-port-x'), xa = xs ? p.el.querySelector(xs) : null;
        var y = Math.max(hy, Math.min(ey, portY(p))), pr = rectDoc(xa || p.el), x2 = pr.l - (xa ? 1 : 6);
        p.s = sAtY(y); p.y = y;
        p.stub.setAttribute('d', 'M' + gx + ' ' + y.toFixed(1) + 'H' + Math.max(gx + 4, x2).toFixed(1));
        var sl = Math.max(4, x2 - gx); p.stub.style.strokeDasharray = sl + ' ' + sl; p.stub.style.setProperty('--sl', sl);
        p.node.setAttribute('cx', gx); p.node.setAttribute('cy', y.toFixed(1));
      });
      ready = true;
      aim();
    }
    // the first length along the wire whose height reaches y (the wire never climbs)
    function sAtY(y) {
      for (var i = 0; i < seg.length; i++) {
        var g = seg[i];
        if (g.b[1] >= y && g.b[1] !== g.a[1]) return g.s0 + Math.max(0, Math.min(1, (y - g.a[1]) / (g.b[1] - g.a[1]))) * g.L;
        if (g.a[1] >= y) return g.s0;
      }
      return total;
    }
    function ptAt(s) {
      for (var i = 0; i < seg.length; i++) {
        var g = seg[i];
        if (s <= g.s0 + g.L || i === seg.length - 1) { var u = g.L ? Math.max(0, Math.min(1, (s - g.s0) / g.L)) : 0; return [g.a[0] + (g.b[0] - g.a[0]) * u, g.a[1] + (g.b[1] - g.a[1]) * u]; }
      }
      return pts[pts.length - 1];
    }

    function scrollTarget() {
      var vh = window.innerHeight, max = Math.max(1, doc.scrollHeight - vh), y = window.scrollY, pr = Math.min(1, y / max);
      if (y >= max - 2) return total;
      return sAtY(y + vh * (0.15 + 0.6 * pr));
    }

    function power(p, instant) {
      if (!p.on) { p.on = true; p.stub.classList.add('on'); p.node.classList.add('on'); }
      if (!p.fired) {
        p.fired = true; p.el.classList.add('powered');
        document.dispatchEvent(new CustomEvent('signal:port', { detail: { id: p.id, instant: !!instant } }));
      }
    }

    function paint() {
      var q = ptAt(cur);
      byte.style.transform = 'translate(' + q[0].toFixed(1) + 'px,' + q[1].toFixed(1) + 'px)';
      trace.style.strokeDashoffset = (total - cur).toFixed(1);
      ports.forEach(function (p) {
        if (cur >= p.s - 1) power(p);
        else if (p.on && cur < p.s - 40) { p.on = false; p.stub.classList.remove('on'); p.node.classList.remove('on'); }
      });
      byte.classList.toggle('home', cur >= total - 1);
      // parked at the monitor it holds still; the monitor already has a blinking cursor of its own
      byte.classList.toggle('start', cur < 1);
    }
    function frame() {
      raf = 0;
      var diff = tgt - cur, step = Math.max(-42, Math.min(42, diff * 0.16));
      if (Math.abs(diff) < 0.6) cur = tgt; else cur += step;
      paint();
      if (cur !== tgt) { byte.classList.add('moving'); raf = requestAnimationFrame(frame); }
      else { clearTimeout(idleT); idleT = setTimeout(function () { byte.classList.remove('moving'); }, 260); }
    }
    function aim(jump) {
      if (!ready) return;
      tgt = scrollTarget();
      if (reduce) { cur = total; trace.style.strokeDashoffset = 0; return; }
      if (!started) { cur = 0; paint(); return; }
      if (!raf) raf = requestAnimationFrame(frame);
    }

    var lay = 0;
    function relayout() { if (!lay) lay = requestAnimationFrame(function () { lay = 0; layout(); }); }
    window.addEventListener('scroll', function () { aim(); }, { passive: true });
    window.addEventListener('resize', relayout);
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(document.body);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    // ports are measured where they stand; a section still sliding in from its reveal would put a branch a few pixels low
    document.addEventListener('transitionend', function (e) {
      if (e.propertyName === 'transform' && e.target.classList && e.target.classList.contains('reveal')) relayout();
    });
    layout();

    if (reduce) {
      svg.classList.add('still');
      ports.forEach(function (p) { power(p, true); });
    } else {
      // the byte is printed by the monitor before it travels
      setTimeout(function () {
        started = true; cur = 0; paint();
        byte.classList.add('born');
        setTimeout(function () { aim(); }, 650);
      }, opts.delay || 400);
    }
    // the reply: a bright pulse runs the whole wire backwards, from the contact section to the monitor
    var echoAnim = null;
    function reply(done) {
      if (reduce || !echo.animate || !ready) { if (done) done(); return; }
      if (echoAnim) echoAnim.cancel();
      var seg = 90;
      echo.style.strokeDasharray = seg + ' ' + (total + seg);
      echoAnim = echo.animate([{ strokeDashoffset: -(total), opacity: 1 }, { strokeDashoffset: -(total * 0.04), opacity: 1, offset: 0.96 }, { strokeDashoffset: seg, opacity: 0 }],
        { duration: Math.max(1600, Math.min(3200, total * 0.32)), easing: 'cubic-bezier(0.6, 0, 0.35, 1)' });
      echoAnim.onfinish = function () { echoAnim = null; if (done) done(); };
    }
    return { relayout: relayout, svg: svg, byte: byte, reply: reply };
  }

  window.FA = window.FA || {};
  window.FA.Signal = { mount: mount };
})();
