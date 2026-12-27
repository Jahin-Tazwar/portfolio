/* Field Alive: the build log as a cable. The spine is three copper strands braided inside one sheath. After
   the second entry (the turn to the hard parts) the sheath tears open and the strands unbraid, one to each flagship build
   (copper to NFA, brass to the Gambit, oxblood to NFA-DB), the way the history really went: three builds side
   by side. They come back together at CUET, braid again under a brass crimp, and run on as one cable.
   Everything is inked by scroll position (never by hijacking the scroll): a line 60% down the viewport is
   "now", and each stroke is drawn up to wherever that line is, so scrolling back unbraids it in reverse.
   The forks are links: each opens its build on the bench. Past the last entry the line goes on dashed.
   FA.Journey.mount(root, { reduce }). Reduced motion draws it whole, already split and merged. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var TAU = Math.PI * 2, PH = [0, TAU / 3, TAU * 2 / 3];
  function mount(root, opts) {
    if (!root) return null;
    var reduce = !!(opts && opts.reduce);
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'jgraph'); svg.setAttribute('aria-hidden', 'true');
    root.appendChild(svg); root.classList.add('jv2');
    var dots = [].slice.call(root.querySelectorAll('.jdot'));
    var forks = [].slice.call(root.querySelectorAll('.jfork'));
    var strokes = [], tail = null, raf = 0, peel = null, crimp = null;
    var x = 0, A = 3, WL = 40;

    function mk(tag, cls) { var e = document.createElementNS(NS, tag); e.setAttribute('class', cls); svg.appendChild(e); return e; }
    function rel(el) {
      var r = el.getBoundingClientRect(), o = root.getBoundingClientRect();
      return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, t: r.top - o.top, b: r.bottom - o.top, l: r.left - o.left, w: r.width, h: r.height };
    }
    // where strand k sits at height y: the three are a third of a turn apart, so they cross and recross
    function sx(k, y) { return x + A * Math.sin(TAU * y / WL + PH[k]); }
    function strandD(k, ya, yb) {
      var d = 'M' + sx(k, ya).toFixed(2) + ' ' + ya.toFixed(1);
      for (var y = ya + 3; y < yb; y += 3) d += 'L' + sx(k, y).toFixed(2) + ' ' + y.toFixed(1);
      return d + 'L' + sx(k, yb).toFixed(2) + ' ' + yb.toFixed(1);
    }
    // one stretch of cable: the sheath, then the three strands inside it
    function cable(ya, yb) {
      if (yb - ya < 2) return;
      add('M' + x + ' ' + ya + 'V' + yb, 'jcase', ya, yb);
      for (var k = 0; k < 3; k++) add(strandD(k, ya, yb), 'jst s' + k, ya, yb);
    }
    function layout() {
      svg.innerHTML = ''; strokes = []; peel = null; crimp = null;
      var W = root.clientWidth, H = root.clientHeight;
      svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      if (!dots.length) return;
      var P = dots.map(rel);
      x = P[0].x; A = W < 700 ? 2.2 : 3.2;
      var split = forks.length === 3 && P.length > 2;
      var y0 = 0, y3 = 0, C = null, column = false;
      if (split) {
        // the strands leave the spine under the paragraph, never through it
        var row = rel(root.querySelector('.jforks')), C = forks.map(rel), column = C[1].t > C[0].b - 2;
        y0 = Math.max(P[1].y + 30, row.t - (column ? 12 : 30)); y3 = P[2].y - 9;
      }
      for (var i = 0; i < P.length - 1; i++) {
        var a = P[i].y + 9, b = P[i + 1].y - 9;
        if (split && i === 1) {
          cable(a, y0);
          // between the split and CUET the course work went on underneath: a quiet single line
          add('M' + x + ' ' + y0 + 'V' + b, 'jsp quiet', y0, b);
        } else cable(a, b);
      }
      if (split) {
        // the tear in the sheath: two flaps that curl back as the strands come through
        peel = { y: y0, l: mk('path', 'jpeel'), r: mk('path', 'jpeel'), u: -1 };
        forks.forEach(function (f, k) {
          var c = C[k], top = c.t, bot = c.b, cx = c.l + 14;
          var s0 = sx(k, y0), s3 = sx(k, y3);
          if (column) {
            // narrow screens stack the builds: each strand runs down a lane of its own to the left of them and
            // plugs into its build's side. The lanes cross the earlier plugs; the halo shows which wire is on top
            var lx = c.l - 9 - 6 * k, my = c.t + c.h / 2, r = 6;
            var outN = 'M' + s0.toFixed(2) + ' ' + y0 + 'C' + s0.toFixed(2) + ' ' + (y0 + 10) + ' ' + lx.toFixed(1) + ' ' + (y0 + 4) + ' ' + lx.toFixed(1) + ' ' + (y0 + 16)
              + 'V' + (my - 5 - r).toFixed(1) + 'Q' + lx.toFixed(1) + ' ' + (my - 5).toFixed(1) + ' ' + (lx + r).toFixed(1) + ' ' + (my - 5).toFixed(1) + 'H' + c.l.toFixed(1);
            var backN = 'M' + c.l.toFixed(1) + ' ' + (my + 5).toFixed(1) + 'H' + (lx + r).toFixed(1) + 'Q' + lx.toFixed(1) + ' ' + (my + 5).toFixed(1) + ' ' + lx.toFixed(1) + ' ' + (my + 5 + r).toFixed(1)
              + 'V' + Math.max(my + 12, y3 - 40).toFixed(1) + 'C' + lx.toFixed(1) + ' ' + (y3 - 14).toFixed(1) + ' ' + s3.toFixed(2) + ' ' + (y3 - 20).toFixed(1) + ' ' + s3.toFixed(2) + ' ' + y3;
            add(outN, 'jbr s' + k, y0, my, f, 'in');
            add(backN, 'jbr s' + k, my, y3, f, 'out');
            return;
          }
          // a harness: each strand turns off into a lane of its own (the farthest build takes the highest lane, so
          // no two cross), runs along it, and drops into its build
          var gap = Math.max(4, Math.min(7, (top - y0 - 6) / 3.5)), lane = y0 + gap * (3 - k), r = Math.min(9, (top - lane) * 0.8);
          var out = 'M' + s0.toFixed(2) + ' ' + y0 + 'V' + (lane - 6).toFixed(1) + 'Q' + s0.toFixed(2) + ' ' + lane.toFixed(1) + ' ' + (s0 + 6).toFixed(1) + ' ' + lane.toFixed(1)
            + 'H' + (cx - r).toFixed(1) + 'Q' + cx + ' ' + lane.toFixed(1) + ' ' + cx + ' ' + (lane + r).toFixed(1) + 'V' + top;
          var back = 'M' + cx + ' ' + bot + 'C' + cx + ' ' + (bot + (y3 - bot) * 0.5) + ' ' + s3.toFixed(2) + ' ' + (y3 - (y3 - bot) * 0.6) + ' ' + s3.toFixed(2) + ' ' + y3;
          add(out, 'jbr s' + k, y0, top, f, 'in');
          add(back, 'jbr s' + k, bot, y3, f, 'out');
        });
        // where they are braided back together, a brass crimp holds them
        crimp = mk('path', 'jcrimp');
        crimp.setAttribute('d', 'M' + (x - A - 4).toFixed(1) + ' ' + (y3 + 2) + 'H' + (x + A + 4).toFixed(1));
      }
      // past the last entry the history is not written yet
      var z = P[P.length - 1];
      tail = add('M' + x + ' ' + (z.y + 9) + 'V' + Math.min(H, z.y + 120), 'jtail', z.y, z.y + 120);
      draw();
    }
    function add(d, cls, y0, y1, fork, end) {
      // a strand to a build is laid on a band of paper, so where it crosses another wire it reads as on top
      var h = end ? mk('path', 'jhalo') : null;
      if (h) h.setAttribute('d', d);
      var p = mk('path', cls); p.setAttribute('d', d);
      var L = p.getTotalLength();
      if (!reduce) [p, h].forEach(function (e) { if (e) { e.style.strokeDasharray = L + ' ' + L; e.style.strokeDashoffset = L; } });
      var s = { p: p, h: h, L: L, y0: y0, y1: y1, fork: fork, end: end, f: -1, tip: null };
      // each strand carries its pen while it is drawing, so the three routes read as travelled
      if (!reduce && end) { s.tip = mk('circle', 'jtip ' + cls.split(' ')[1]); s.tip.setAttribute('r', 3.5); s.tip.style.opacity = '0'; }
      strokes.push(s);
      return s;
    }
    function flap(side, u) {
      // a short length of sheath split down its side; as the strands come through it bows out and curls back
      // up on itself like a peeled sleeve. u 0 = closed on the strands, 1 = peeled back
      var cw = A + 3, s = side, ya = peel.y - 18;
      var c1x = x + s * (cw + 1 + 9 * u), c1y = peel.y - 8 + 4 * u;
      var c2x = x + s * (cw + 4 + 22 * u), c2y = peel.y + 6 + 8 * u;
      var ex = x + s * (cw + 2 + 26 * u), ey = peel.y + 4 - 10 * u * u;
      return 'M' + (x + s * cw).toFixed(1) + ' ' + ya + 'C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1);
    }
    function draw() {
      raf = 0;
      if (reduce) {
        forks.forEach(function (f) { f.classList.add('on'); });
        if (peel) { peel.l.setAttribute('d', flap(-1, 1)); peel.r.setAttribute('d', flap(1, 1)); }
        root.classList.add('merged');
        return;
      }
      var line = (window.FA && FA.vh ? FA.vh() : window.innerHeight) * 0.6 - root.getBoundingClientRect().top;
      strokes.forEach(function (s) {
        var f = Math.max(0, Math.min(1, (line - s.y0) / Math.max(1, s.y1 - s.y0)));
        if (Math.abs(f - s.f) < 0.002) return;
        s.f = f;
        s.p.style.strokeDashoffset = (s.L * (1 - f)).toFixed(1);
        if (s.h) s.h.style.strokeDashoffset = s.p.style.strokeDashoffset;
        if (s.tip) {
          var drawing = f > 0 && f < 1;
          s.tip.style.opacity = drawing ? '1' : '0';
          if (drawing) { var pt = s.p.getPointAtLength(s.L * f); s.tip.setAttribute('cx', pt.x.toFixed(1)); s.tip.setAttribute('cy', pt.y.toFixed(1)); }
        }
        // a build "commits" when its strand reaches it, and rides out along the strand as it draws
        if (s.fork && s.end === 'in') { s.fork.classList.toggle('on', f >= 1); s.fork.style.setProperty('--f', f.toFixed(3)); }
      });
      if (peel) {
        // the sheath gives as the "now" line reaches the split: the flaps curl back over the first 120px
        var u = Math.max(0, Math.min(1, (line - peel.y + 10) / 150)), e = u * u * (3 - 2 * u);
        if (Math.abs(e - peel.u) > 0.004) {
          peel.u = e;
          var vis = line > peel.y - 18 ? '1' : '0';
          peel.l.setAttribute('d', flap(-1, e)); peel.r.setAttribute('d', flap(1, e));
          peel.l.style.opacity = peel.r.style.opacity = vis;
        }
      }
      // every strand back on the spine: the crimp closes and the merge point answers (stepback.css)
      var outs = strokes.filter(function (s) { return s.end === 'out'; });
      if (outs.length) root.classList.toggle('merged', outs.every(function (s) { return s.f >= 1; }));
    }
    function queue() { if (!raf) raf = requestAnimationFrame(draw); }
    window.addEventListener('scroll', queue, { passive: true });
    var lay = 0;
    function relayout() { if (!lay) lay = requestAnimationFrame(function () { lay = 0; layout(); }); }
    window.addEventListener('resize', relayout);
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(root);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    root.addEventListener('transitionend', function (e) { if (e.target === root && e.propertyName === 'transform') relayout(); });
    layout();
    return { relayout: relayout };
  }
  window.FA = window.FA || {};
  window.FA.Journey = { mount: mount };
})();
