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

    var byte = document.createElement('div');
    byte.className = 'sig-byte'; byte.setAttribute('aria-hidden', 'true');
    document.body.appendChild(byte);

    /* The wire is drawn as many small drawings, not one. A single drawing would be as tall as the page, and a
       phone gives a layer that size its own page of tiles: it then rasters the page twice on every scroll, and
       pulls whatever sits above the wire into a third page-tall layer. Each part here is only as big as the
       few hundred pixels of wire it holds, in page coordinates (its viewBox is where it stands).
       The boxes are tight on purpose. Where the wire crosses a moving layer the browser lifts that part out of
       the page, and every part touching it after; a box that reached into a build card would lift the whole
       card with it */
    function part() {
      var s = document.createElementNS(NS, 'svg');
      s.setAttribute('class', reduce ? 'sig still' : 'sig'); s.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(s, byte);
      return s;
    }
    function place(s, x0, y0, x1, y1) {
      var w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
      s.setAttribute('width', w.toFixed(1)); s.setAttribute('height', h.toFixed(1));
      s.setAttribute('viewBox', x0.toFixed(1) + ' ' + y0.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1));
      s.style.left = x0.toFixed(1) + 'px'; s.style.top = y0.toFixed(1) + 'px';
    }
    function bounds(P, pad) {
      var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      P.forEach(function (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
      return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
    }
    function mk(tag, cls, parent) { var e = document.createElementNS(NS, tag); e.setAttribute('class', cls); parent.appendChild(e); return e; }

    var ports = [].slice.call(document.querySelectorAll('[data-port]')).map(function (el) {
      var p = { id: el.getAttribute('data-port'), el: el, s: 0, on: false, fired: false };
      p.box = part(); p.stub = mk('path', 'sig-stub', p.box); p.node = mk('circle', 'sig-node', p.box); p.node.setAttribute('r', 3);
      return p;
    });
    // where the wire comes out of a scene it went into, a socket of its own
    var socks = [];
    var runs = [];
    // the whole wire as one path, for the reply pulse; its drawing exists only while the pulse runs
    var dAll = '', pageW = 0, pageH = 0;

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
    // A run of corners cut into pieces about PIECE long, along the wire from length s0. Cuts fall only inside
    // straight stretches, at least two corner radii from either end, so every corner keeps its curve and the
    // pieces meet in a straight line
    var PIECE = 360;
    function pieces(P, s0) {
      var out = [], cur = [P[0]], at = s0, from = s0, gap = 2 * 18 + 4;
      for (var i = 1; i < P.length; i++) {
        var a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), done = 0;
        while (L - done > gap && (at + (L - done)) - from > PIECE) {
          var cut = Math.max(done + gap, Math.min(L - gap, done + (from + PIECE - at)));
          if (cut <= done || cut >= L - gap + 0.01) break;
          var u = cut / L, q = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
          cur.push(q); out.push({ P: cur, s0: from, s1: at + (cut - done) });
          at += cut - done; from = at; done = cut; cur = [q];
        }
        at += L - done; cur.push(b);
      }
      out.push({ P: cur, s0: from, s1: at });
      return out;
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
      // the old parts come away before measuring: one left below a page that got shorter would hold it long
      runs.forEach(function (r) { r.box.remove(); }); runs = [];
      socks.forEach(function (c) { c._box.remove(); }); socks = [];
      ports.forEach(function (p) { p.box.style.display = 'none'; });
      var W = doc.clientWidth, H = doc.scrollHeight, vh = window.innerHeight;
      pageW = W; pageH = H;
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
      Q.forEach(function (q) {
        var p = q.p;
        q.x = near(q.x);
        if (q.kind === 'scene') {
          jogTo(q.x, Math.min(q.top, q.sec > Y + 30 ? q.sec : q.top) - 40);
          to(q.x, q.top); p.plug = [q.x, q.top]; p.tipX = null;
          hide(q.x, q.bot);
          var sb = part(), c = mk('circle', 'sig-node sig-sock', sb); c.setAttribute('r', 3); c.setAttribute('cx', q.x); c.setAttribute('cy', q.bot.toFixed(1));
          place(sb, q.x - 4.5, q.bot - 4.5, q.x + 4.5, q.bot + 4.5);
          socks.push(c); c._y = q.bot; c._box = sb;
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
      dAll = '';
      var RAD = narrow ? 10 : 18;
      legs.forEach(function (lg) {
        if (lg.P.length < 2) return;
        var s0 = total;
        for (var i = 1; i < lg.P.length; i++) {
          var a = lg.P[i - 1], b = lg.P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          seg.push({ a: a, b: b, s0: total, L: L, vis: lg.vis }); total += L; pts.push(b);
        }
        if (!lg.vis) return;
        // Each piece of a run is its own small drawing: the dotted wire ahead and the lit trace over it. As the
        // trace grows only the piece at its tip changes, so the browser redraws a few pixels around the tip.
        // The dots carry on from piece to piece: each piece starts its dash pattern where the last one stopped
        var along = 0;
        pieces(lg.P, s0).forEach(function (pc) {
          var box = part(), pd = pathD(pc.P, RAD), bb = bounds(pc.P, 2);
          place(box, bb[0], bb[1], bb[2], bb[3]);
          var ah = mk('path', 'sig-ahead', box); ah.setAttribute('d', pd);
          var tr = mk('path', 'sig-trace', box); tr.setAttribute('d', pd);
          var RL = tr.getTotalLength() || 1;
          ah.style.strokeDashoffset = (along % 6).toFixed(2); along += RL;
          tr.style.strokeDasharray = RL + ' ' + RL;
          runs.push({ box: box, trace: tr, s0: pc.s0, s1: pc.s1, L: RL });
        });
        dAll += pathD(lg.P, RAD);
      });
      total = Math.max(1, total);

      ports.forEach(function (p) {
        if (p.skip) { p.stub.setAttribute('d', ''); p.s = total + 1; return; }
        p.box.style.display = '';
        if (p.plug) {
          p.s = sAtPoint(p.plug);
          p.stub.setAttribute('d', '');
          p.node.setAttribute('cx', p.plug[0]); p.node.setAttribute('cy', p.plug[1].toFixed(1));
          place(p.box, p.plug[0] - 4.5, p.plug[1] - 4.5, p.plug[0] + 4.5, p.plug[1] + 4.5);
        } else {
          var gx = xAtY(p.y);
          p.s = sAtY(p.y);
          var x2 = Math.max(gx + 4, p.tipX), sl = Math.max(4, x2 - gx);
          p.stub.setAttribute('d', 'M' + gx + ' ' + p.y.toFixed(1) + 'H' + x2.toFixed(1));
          p.stub.style.strokeDasharray = sl + ' ' + sl; p.stub.style.setProperty('--sl', sl);
          p.node.setAttribute('cx', gx); p.node.setAttribute('cy', p.y.toFixed(1));
          // the branch has square ends, so its box stops where the branch does
          place(p.box, gx - 4.5, p.y - 4.5, x2 + 0.5, p.y + 4.5);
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
          // a piece the signal has not reached is hidden outright, so no round cap is left as a dot at its start
          var d = f <= 0 ? 'off' : (r.L * (1 - f)).toFixed(1);
          if (d !== r._d) {
            if (d === 'off') r.trace.style.visibility = 'hidden';
            else { if (r._d === 'off' || r._d === undefined) r.trace.style.visibility = ''; r.trace.style.strokeDashoffset = d; }
            r._d = d;
          }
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
    // while the opening plays the room is scaled down, so anything measured in it is wrong, and the opening asks
    // everything to measure again when it lands: wait for that rather than laying the wire out twice
    function relayout() { if (document.documentElement.classList.contains('fa-intro')) return; if (!lay) lay = requestAnimationFrame(function () { lay = 0; layout(); }); }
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
    var echoAnim = null, echoBox = null;
    function reply(done) {
      if (reduce || !Element.prototype.animate || !ready || !dAll) { if (done) done(); return; }
      if (echoAnim) echoAnim.cancel();
      if (echoBox) echoBox.remove();
      // the pulse runs the whole page, so its drawing is page-sized, and it is made for the pulse and thrown away after
      echoBox = part(); place(echoBox, 0, 0, pageW, pageH);
      var echo = mk('path', 'sig-echo', echoBox); echo.setAttribute('d', dAll);
      var seg = 90, T = echo.getTotalLength() || total;
      echo.style.strokeDasharray = seg + ' ' + (T + seg);
      echoAnim = echo.animate([{ strokeDashoffset: -(T), opacity: 1 }, { strokeDashoffset: -(T * 0.04), opacity: 1, offset: 0.96 }, { strokeDashoffset: seg, opacity: 0 }],
        { duration: Math.max(1600, Math.min(3200, T * 0.32)), easing: 'cubic-bezier(0.6, 0, 0.35, 1)' });
      var box = echoBox;
      echoAnim.onfinish = function () { echoAnim = null; box.remove(); if (echoBox === box) echoBox = null; if (done) done(); };
    }
    return { relayout: relayout, byte: byte, reply: reply };
  }

  window.FA = window.FA || {};
  window.FA.Signal = { mount: mount };
})();
