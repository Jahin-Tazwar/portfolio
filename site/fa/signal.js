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
    // where the wire comes out of a scene it went into, a socket of its own
    var socks = [];
    var gRuns = mk('g', 'sig-runs'); svg.insertBefore(gRuns, ahead);
    ahead.remove(); trace.remove();
    var runs = [];

    var pts = [], seg = [], total = 1, cur = 0, tgt = 0, raf = 0, ready = false, idleT = 0, started = false;

    function rectDoc(el) {
      var r = el.getBoundingClientRect();
      return { l: r.left + window.scrollX, t: r.top + window.scrollY, r: r.right + window.scrollX, b: r.bottom + window.scrollY, w: r.width, h: r.height };
    }
    // a pinned scene: its first screen is held by a sticky child for the whole length of the element
    function stickyChild(el) {
      for (var i = 0; i < el.children.length; i++) if (getComputedStyle(el.children[i]).position === 'sticky') return el.children[i];
      return null;
    }
    // the place an anchor holds while its pin is still at the top of its track, whatever the scroll is now
    function heldTop(a, track, pin) {
      return rectDoc(track).t + (a.getBoundingClientRect().top - pin.getBoundingClientRect().top);
    }

    // a polyline with rounded corners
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

    /* The route. The wire is not a rule down the margin: it is one cable that runs from scene to scene.
       - Beside ordinary sections it runs just left of that section's own text column, so it always reads as
         belonging to what it powers, and it jogs between columns in the gap above a section.
       - A pinned scene covers the screen for thousands of pixels; a wire under it would be dead line. So the
         wire plugs into the scene's top edge and comes back out of its bottom edge: the scene carries it.
       - An element with [data-carry="x"] draws its own line (Curiosity's pencil trail): the wire steps into
         it at its top, x pixels in, and picks up again at its bottom. */
    function layout() {
      docH = 0;
      // the wire's own layer is as tall as the page; fold it away before measuring, or the page could never get shorter
      svg.style.height = '0px';
      var W = doc.clientWidth, H = doc.scrollHeight, vh = window.innerHeight;
      svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.style.height = H + 'px';
      var narrow = W < 720, GAP = narrow ? 12 : 26, EDGE = narrow ? 6 : 12;
      // the text column of an ordinary section: the fallback for a scene that spans the whole width
      var ref = document.querySelector(opts.column || '#build .wrap') || document.body;
      var refL = rectDoc(ref).l + (parseFloat(getComputedStyle(ref).paddingLeft) || 0);
      function wireX(left) { return Math.round(Math.max(EDGE, left - GAP >= EDGE ? left - GAP : left / 2)); }

      var m = rectDoc(start), hero = rectDoc(opts.hero || start.parentNode);
      var sx = m.l + m.w / 2, sy = m.b - 4, hy = hero.b - 30;
      var fl = opts.floor ? rectDoc(opts.floor) : null;
      if (fl && fl.b < hy - 120) hy = fl.b + 14;
      if (opts.out) { sx = hero.l + hero.w / 2; sy = hero.b - 2; hy = hero.b + 40; }

      // measure every port where it stands (the element may have changed: Work moves its port between layouts)
      var Q = [];
      ports.forEach(function (p) {
        var el = document.querySelector('[data-port="' + p.id + '"]') || p.el; p.el = el;
        var r = rectDoc(el);
        if (!r.h) { p.skip = true; return; }
        p.skip = false;
        var pin = stickyChild(el), carry = el.querySelector('[data-carry]');
        var xs = el.getAttribute('data-port-x'), xa = xs ? el.querySelector(xs) : null;
        var ys = el.getAttribute('data-port-y'), ya = ys ? el.querySelector(ys) : null;
        var left = xa ? rectDoc(xa).l : (r.w > W * 0.9 ? refL : r.l);
        var sec = el.closest('section') || el;
        var q = { p: p, top: r.t, bot: r.b, x: wireX(left), left: left, xa: !!xa, sec: rectDoc(sec).t };
        if (pin && r.h > vh * 1.2) { q.kind = 'scene'; }
        else if (carry && carry.offsetHeight > 40) {
          var cr = rectDoc(carry);
          q.kind = 'carry'; q.cTop = cr.t; q.cBot = cr.b; q.cx = cr.l + (parseFloat(carry.getAttribute('data-carry')) || 0);
        } else {
          q.kind = 'port';
          q.y = ya ? (function () { var a = rectDoc(ya); return a.t + a.h / 2; })() : r.t + 26;
          q.tip = (xa ? rectDoc(xa).l - 1 : r.l - 6);
        }
        Q.push(q);
      });
      Q.sort(function (a, b) { return a.top - b.top; });

      var er = rectDoc(end), ey = er.t + Math.min(30, er.h / 2), ex = er.l - 2;
      var x0 = Q.length ? Q[0].x : wireX(refL);
      // the turn out of the hero happens above the first thing the wire reaches
      if (Q.length) hy = Math.min(hy, (Q[0].kind === 'port' ? Q[0].y : Q[0].top) - 24);
      // the wire as legs: each leg is a polyline, drawn (vis) or carried by a scene (hidden)
      var legs = [{ vis: true, P: [[sx, sy], [sx, hy], [x0, hy]] }];
      var X = x0, Y = hy;
      function leg() { return legs[legs.length - 1]; }
      // the wire never climbs: the byte's place is read from how far down the page it has got
      function to(x, y) { y = Math.max(y, Y); var L = leg().P, z = L[L.length - 1]; if (z[0] !== x || z[1] !== y) L.push([x, y]); X = x; Y = y; }
      function hide(x, y) { y = Math.max(y, Y); legs.push({ vis: false, P: [[X, Y], [x, y]] }); X = x; Y = y; legs.push({ vis: true, P: [[x, y]] }); }
      // columns a few pixels apart are the same column to the eye: a tiny jog would only read as a wobble
      var baseX = wireX(refL);
      function near(x) { return Math.abs(x - baseX) < 48 ? baseX : x; }
      function jogTo(x, before) {
        if (x === X) return;
        var j = Math.max(Y + 18, before);
        to(X, j); to(x, j);
      }
      socks.forEach(function (c) { c.remove(); }); socks = [];
      Q.forEach(function (q) {
        var p = q.p;
        q.x = near(q.x);
        if (q.kind === 'scene') {
          jogTo(q.x, Math.min(q.top, q.sec > Y + 30 ? q.sec : q.top) - 40);
          to(q.x, q.top); p.plug = [q.x, q.top]; p.tipX = null;
          hide(q.x, q.bot);
          var c = mk('circle', 'sig-node sig-sock', gStubs); c.setAttribute('r', 3); c.setAttribute('cx', q.x); c.setAttribute('cy', q.bot.toFixed(1));
          socks.push(c); c._y = q.bot;
        } else if (q.kind === 'carry') {
          jogTo(q.x, q.sec > Y + 30 ? q.sec - 20 : q.cTop - 40);
          to(q.x, q.cTop - 14); to(q.cx, q.cTop - 14); to(q.cx, q.cTop);
          p.plug = [q.cx, q.cTop]; p.tipX = null;
          hide(q.cx, q.cBot);
          // out of the carrier the wire steps straight back to its own column, before any heading below
          to(q.cx, q.cBot + 14); to(q.x, q.cBot + 14);
        } else {
          // move columns in the gap above the section, so the wire never cuts across its heading
          jogTo(q.x, q.sec > Y + 30 ? q.sec - 20 : q.y - 44);
          to(q.x, q.y); p.plug = null; p.y = q.y; p.tipX = q.tip;
        }
      });
      to(X, ey); to(ex, ey);

      // lengths along the whole wire, hidden legs included: the byte travels inside a scene too, out of sight
      seg = []; total = 0; pts = [];
      runs.forEach(function (r) { r.trace.remove(); r.ahead.remove(); }); runs = [];
      var dAll = '';
      legs.forEach(function (lg) {
        if (lg.P.length < 2) return;
        var s0 = total;
        for (var i = 1; i < lg.P.length; i++) {
          var a = lg.P[i - 1], b = lg.P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          seg.push({ a: a, b: b, s0: total, L: L, vis: lg.vis }); total += L; pts.push(b);
        }
        if (!lg.vis) return;
        var d = pathD(lg.P, narrow ? 10 : 18);
        var ah = mk('path', 'sig-ahead', gRuns), tr = mk('path', 'sig-trace', gRuns);
        ah.setAttribute('d', d); tr.setAttribute('d', d);
        var RL = tr.getTotalLength() || 1;
        tr.style.strokeDasharray = RL + ' ' + RL;
        runs.push({ trace: tr, ahead: ah, s0: s0, s1: total, L: RL });
        dAll += d;
      });
      echo.setAttribute('d', dAll);
      total = Math.max(1, total);

      ports.forEach(function (p) {
        if (p.skip) { p.stub.setAttribute('d', ''); p.node.style.display = 'none'; p.s = total + 1; return; }
        p.node.style.display = '';
        if (p.plug) {
          p.s = sAtPoint(p.plug);
          p.stub.setAttribute('d', '');
          p.node.setAttribute('cx', p.plug[0]); p.node.setAttribute('cy', p.plug[1].toFixed(1));
        } else {
          var gx = xAtY(p.y);
          p.s = sAtY(p.y);
          var x2 = Math.max(gx + 4, p.tipX), sl = Math.max(4, x2 - gx);
          p.stub.setAttribute('d', 'M' + gx + ' ' + p.y.toFixed(1) + 'H' + x2.toFixed(1));
          p.stub.style.strokeDasharray = sl + ' ' + sl; p.stub.style.setProperty('--sl', sl);
          p.node.setAttribute('cx', gx); p.node.setAttribute('cy', p.y.toFixed(1));
        }
      });
      socks.forEach(function (c) { c._s = sAtY(c._y); });
      ready = true;
      lastCur = -1;
      aim();
    }
    // the length along the wire at a known corner of it
    function sAtPoint(P) {
      for (var i = 0; i < seg.length; i++) { var g = seg[i]; if (g.b[0] === P[0] && g.b[1] === P[1]) return g.s0 + g.L; }
      return sAtY(P[1]);
    }
    function xAtY(y) {
      for (var i = 0; i < seg.length; i++) { var g = seg[i]; if (g.a[0] === g.b[0] && y >= g.a[1] && y <= g.b[1]) return g.a[0]; }
      return seg.length ? seg[0].a[0] : 0;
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

    // the page's height is read when the page changes size (layout() runs then), never in a scroll frame
    var docH = 0;
    function scrollTarget() {
      if (!docH) docH = window.FA && FA.docH ? FA.docH() : doc.scrollHeight;
      var vh = (window.FA && FA.vh ? FA.vh() : window.innerHeight), max = Math.max(1, docH - vh), y = (window.FA && FA.sy ? FA.sy() : window.scrollY), pr = Math.min(1, y / max);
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

    var lastCur = -1, byteT = '';
    function inScene(c) {
      for (var i = 0; i < seg.length; i++) { var g = seg[i]; if (c <= g.s0 + g.L) return !g.vis && c > g.s0 + 2 && c < g.s0 + g.L - 2; }
      return false;
    }
    function paint() {
      var q = ptAt(cur), bt = 'translate(' + q[0].toFixed(1) + 'px,' + q[1].toFixed(1) + 'px)';
      if (bt !== byteT) { byteT = bt; byte.style.transform = bt; }
      // inside a scene the scene is carrying the signal, so the byte is out of sight
      byte.classList.toggle('in', inScene(cur));
      if (cur !== lastCur) {
        lastCur = cur;
        runs.forEach(function (r) {
          var f = Math.max(0, Math.min(1, (cur - r.s0) / ((r.s1 - r.s0) || 1)));
          var d = (r.L * (1 - f)).toFixed(1);
          if (d !== r._d) { r._d = d; r.trace.style.strokeDashoffset = d; }
        });
        socks.forEach(function (c) { c.classList.toggle('on', cur >= c._s - 1); });
      }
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
      // a long jump still reads as travel, but it lands within about a second
      var diff = tgt - cur, cap = Math.max(42, Math.abs(diff) / 36), step = Math.max(-cap, Math.min(cap, diff * 0.16));
      if (Math.abs(diff) < 0.6) cur = tgt; else cur += step;
      paint();
      if (cur !== tgt) { byte.classList.add('moving'); raf = requestAnimationFrame(frame); }
      else { clearTimeout(idleT); idleT = setTimeout(function () { byte.classList.remove('moving'); }, 260); }
    }
    function aim(jump) {
      if (!ready) return;
      tgt = scrollTarget();
      if (reduce) { cur = total; lastCur = -1; paint(); return; }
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
      var seg = 90, T = echo.getTotalLength() || total;
      echo.style.strokeDasharray = seg + ' ' + (T + seg);
      echoAnim = echo.animate([{ strokeDashoffset: -(T), opacity: 1 }, { strokeDashoffset: -(T * 0.04), opacity: 1, offset: 0.96 }, { strokeDashoffset: seg, opacity: 0 }],
        { duration: Math.max(1600, Math.min(3200, T * 0.32)), easing: 'cubic-bezier(0.6, 0, 0.35, 1)' });
      echoAnim.onfinish = function () { echoAnim = null; if (done) done(); };
    }
    return { relayout: relayout, svg: svg, byte: byte, reply: reply };
  }

  window.FA = window.FA || {};
  window.FA.Signal = { mount: mount };
})();
