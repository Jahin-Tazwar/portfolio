/* Field Alive: the build log as a branch graph. The copper spine runs through every entry; after
   "Went for the hard builds early" it forks into the three flagship builds and merges back at CUET,
   the way the history really went. Everything is inked by scroll position (never by hijacking the
   scroll): a line 60% down the viewport is "now", and each stroke is drawn up to wherever that line is.
   The forks are links: each opens its build on the bench. Past the last entry the line goes on dashed.
   FA.Journey.mount(root, { reduce }). Reduced motion draws it whole. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  function mount(root, opts) {
    if (!root) return null;
    var reduce = !!(opts && opts.reduce);
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'jgraph'); svg.setAttribute('aria-hidden', 'true');
    root.appendChild(svg); root.classList.add('jv2');
    var dots = [].slice.call(root.querySelectorAll('.jdot'));
    var forks = [].slice.call(root.querySelectorAll('.jfork'));
    var strokes = [], tail = null, raf = 0;

    function mk(tag, cls) { var e = document.createElementNS(NS, tag); e.setAttribute('class', cls); svg.appendChild(e); return e; }
    function rel(el) {
      var r = el.getBoundingClientRect(), o = root.getBoundingClientRect();
      return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, t: r.top - o.top, b: r.bottom - o.top, l: r.left - o.left, w: r.width, h: r.height };
    }
    function layout() {
      svg.innerHTML = ''; strokes = [];
      var W = root.clientWidth, H = root.clientHeight;
      svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      if (!dots.length) return;
      var P = dots.map(rel), x = P[0].x;
      // the spine, entry to entry
      for (var i = 0; i < P.length - 1; i++) {
        var a = P[i], b = P[i + 1];
        // between the fork and the merge the spine is still there, quieter: the course work went on underneath
        var quiet = forks.length && i === 1;
        add('M' + x + ' ' + (a.y + 9) + 'V' + (b.y - 9), quiet ? 'jsp quiet' : 'jsp', a.y, b.y);
      }
      // the forks: out of entry 2, through each build, back into entry 3
      if (forks.length && P.length > 2) {
        var A = P[1], B = P[2];
        // the branches leave the spine under the paragraph, never through it
        var row = rel(root.querySelector('.jforks')), y0 = Math.max(A.y + 9, row.t - 30);
        forks.forEach(function (f, k) {
          var c = rel(f), top = c.t, bot = c.b, cx = c.l + 14;
          var y3 = B.y - 9;
          var out = 'M' + x + ' ' + y0 + 'C' + x + ' ' + (y0 + (top - y0) * 0.7) + ' ' + cx + ' ' + (y0 + (top - y0) * 0.3) + ' ' + cx + ' ' + top;
          var back = 'M' + cx + ' ' + bot + 'C' + cx + ' ' + (bot + (y3 - bot) * 0.5) + ' ' + x + ' ' + (y3 - (y3 - bot) * 0.6) + ' ' + x + ' ' + y3;
          add(out, 'jbr', y0, top, f, 'in');
          add(back, 'jbr', bot, y3, f, 'out');
        });
      }
      // past the last entry the history is not written yet
      var z = P[P.length - 1];
      tail = add('M' + x + ' ' + (z.y + 9) + 'V' + Math.min(H, z.y + 120), 'jtail', z.y, z.y + 120);
      draw();
    }
    function add(d, cls, y0, y1, fork, end) {
      var p = mk('path', cls); p.setAttribute('d', d);
      var L = p.getTotalLength();
      if (!reduce) { p.style.strokeDasharray = L + ' ' + L; p.style.strokeDashoffset = L; }
      var s = { p: p, L: L, y0: y0, y1: y1, fork: fork, end: end, f: -1 };
      strokes.push(s);
      return s;
    }
    function draw() {
      raf = 0;
      if (reduce) { forks.forEach(function (f) { f.classList.add('on'); }); return; }
      var line = window.innerHeight * 0.6 - root.getBoundingClientRect().top;
      strokes.forEach(function (s) {
        var f = Math.max(0, Math.min(1, (line - s.y0) / Math.max(1, s.y1 - s.y0)));
        if (Math.abs(f - s.f) < 0.002) return;
        s.f = f;
        s.p.style.strokeDashoffset = (s.L * (1 - f)).toFixed(1);
        // a build "commits" when its branch reaches it, and rides out along the branch as it draws
        if (s.fork && s.end === 'in') { s.fork.classList.toggle('on', f >= 1); s.fork.style.setProperty('--f', f.toFixed(3)); }
      });
      // every branch back on the spine: the merge point answers (stepback.css)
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
