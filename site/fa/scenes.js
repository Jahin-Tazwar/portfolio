/* Field Alive: scroll scenes that belong to no single module. Each is a stretch of scroll (fa/reel.js), so
   it plays as far as you have scrolled and runs backwards when you scroll back. Mounted once the page's own
   script has built its sections (DOMContentLoaded comes after it).
     Curiosity     a pencil question mark is sketched where the answer will be, unbends into the answer
                   card's copper outline, and the card powers on inside it (on a phone: under the heading)
     Work          each flagship close-up is set down on the bench as it arrives, from a slight tilt
     Off the clock the notebook is picked up off the desk as it comes up the page, and laid back as it goes;
                   on it, each margin drawing is a pop-up: it stands up off the page as you reach it and folds
                   back into the paper as you leave. The film frames are the last spread: they open like an
                   accordion fold
     Say hello     the shell's scrollback fills in as you come down to it: the whole visit, as history
   Reduced motion: final states, nothing moves. */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sm(t) { return t * t * (3 - 2 * t); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  // ---------- Work: set down on the bench ----------
  function setDown() {
    document.querySelectorAll('.spec .sp-grid').forEach(function (g) {
      var last = '';
      FA.Reel.add(g, { start: [0, 1], end: [0, 0.42], update: function (p) {
        var e = 1 - sm(p), t = e > 0.001 ? 'perspective(1600px) translateY(' + (e * 46).toFixed(1) + 'px) rotateX(' + (e * 9).toFixed(2) + 'deg) scale(' + (1 - e * 0.035).toFixed(4) + ')' : '';
        if (t !== last) { last = t; g.style.transform = t; g.style.opacity = e > 0.001 ? (1 - e * 0.5).toFixed(3) : ''; }
      } });
    });
  }

  // ---------- Off the clock: picked up off the desk ----------
  function notebook() {
    var m = document.getElementById('margins'); if (!m) return;
    var last = '', pIn = 1, pOut = 0;
    function paint() {
      var e1 = 1 - sm(pIn), e2 = sm(pOut), t = '', o = '';
      // coming up the page the sheet lies back on the desk, its top edge held: it stands up as you reach it
      if (e1 > 0.001) { t = 'perspective(1500px) rotateX(' + (e1 * 30).toFixed(2) + 'deg) translateY(' + (e1 * 30).toFixed(1) + 'px)'; o = '50% 0'; }
      // as the last of it goes up off the screen it is laid back down, its bottom edge held
      else if (e2 > 0.001) { t = 'perspective(1500px) rotateX(' + (-e2 * 12).toFixed(2) + 'deg)'; o = '50% 100%'; }
      if (t === last) return;
      last = t; m.style.transform = t; m.style.transformOrigin = o;
    }
    FA.Reel.add(m, { start: [0, 1], end: [0, 0.3], update: function (p) { pIn = p; paint(); } });
    FA.Reel.add(m, { start: [1, 0.5], end: [1, 0], update: function (p) { pOut = p; paint(); } });
  }

  // ---------- Curiosity: the question unbends into the build ----------
  // One stroke does the whole thing. It is drawn as a question mark in pencil, then every point of it slides to
  // a point on the answer card's outline (both shapes are sampled to the same number of points), so the
  // question straightens into the frame of the build that answered it. A pulse runs once round the frame and
  // the card comes on inside it, top down. The overlay is then gone: the card is just the card again.
  // Where the card sits under the list (phones, tablets, short windows) the question is sketched after the
  // heading and unbends into a copper wire under it instead. All of it is scrubbed by scroll, so it plays
  // back in reverse. It plays while the card is in the middle of the screen. The trail pencil on the left waits
  // at the first question until the card is fully on (index.html: the trail starts at 8.5%, which is where
  // the reveal below ends: 0.74 - 0.91 * 0.72), so the two never run out of step.
  function question() {
    var curio = document.querySelector('.curio'), answer = document.getElementById('answer'), qlist = document.getElementById('qlist');
    var head = document.querySelector('#build .shead'), h2 = head && head.querySelector('h2');
    if (!curio || !answer || !qlist || !h2) return;
    var NS = 'http://www.w3.org/2000/svg', N = 180;
    var GR = [77, 70, 61], CU = [176, 96, 42];
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'qseq'); svg.setAttribute('aria-hidden', 'true');
    function mk(tag, cls) { var e = document.createElementNS(NS, tag); e.setAttribute('class', cls); svg.appendChild(e); return e; }
    var ghost = mk('path', 'qs-ghost'), main = mk('path', 'qs-main'), pulse = mk('path', 'qs-pulse'), tip = mk('circle', 'qs-tip'), dot = mk('circle', 'qs-dot');
    tip.setAttribute('r', 2.6);
    var F0 = 0, F1 = 0, restTop = 0;
    var mode = '', Q = [], R = [], qDot = [0, 0], rDot = [0, 0], dotR = 7, L = 1, W = 0, H = 0, last = -1, scene = null;
    var probe = document.createElementNS(NS, 'path');
    function sample(d) {
      svg.appendChild(probe); probe.setAttribute('d', d);
      var len = probe.getTotalLength(), out = [];
      for (var i = 0; i < N; i++) { var pt = probe.getPointAtLength(len * i / (N - 1)); out.push([pt.x, pt.y]); }
      svg.removeChild(probe); return out;
    }
    // a question mark in a 100 x 160 box: the hook from its left tip over and down into the stem
    var QM = [[24, 50], [24, 20, 46, 6, 64, 8], [86, 10, 98, 30, 93, 50], [88, 68, 64, 74, 56, 88], [52, 95, 50, 104, 50, 116]];
    function qPath(cx, cy, s) {
      function P(x, y) { return (cx + (x - 50) * s).toFixed(1) + ' ' + (cy + (y - 80) * s).toFixed(1); }
      var d = 'M' + P(QM[0][0], QM[0][1]);
      for (var i = 1; i < QM.length; i++) { var c = QM[i]; d += 'C' + P(c[0], c[1]) + ' ' + P(c[2], c[3]) + ' ' + P(c[4], c[5]); }
      qDot = [cx, cy + (144 - 80) * s]; dotR = Math.max(4, 7 * s);
      return d;
    }
    function stacked() { return getComputedStyle(curio).gridTemplateColumns.split(' ').length < 2 || window.innerHeight < 560; }
    function layout() {
      var want = stacked() ? 'line' : 'card';
      if (scene) { scene.remove(); scene = null; }
      mode = want;
      var host = mode === 'card' ? curio : head;
      if (svg.parentNode !== host) host.appendChild(svg);
      svg.style.transform = '';
      if (mode === 'card') {
        // where the card rests before it sticks: the top of its grid row, beside the list
        W = answer.offsetWidth; H = answer.offsetHeight;
        svg.style.left = answer.offsetLeft + 'px'; svg.style.top = qlist.offsetTop + 'px';
        restTop = qlist.offsetTop; // the card rests at the top of the same grid row as the list
        // sized from the card's width only, so a new answer (a slightly taller card) never resizes the mark
        var s = Math.min(1.3, W * 0.42 / 100);
        Q = sample(qPath(W / 2, 30 + 80 * s, s));
        var r = 16, y0 = H * 0.42;
        R = sample('M0 ' + y0 + 'V' + r + 'Q0 0 ' + r + ' 0H' + (W - r) + 'Q' + W + ' 0 ' + W + ' ' + r + 'V' + (H - r) + 'Q' + W + ' ' + H + ' ' + (W - r) + ' ' + H + 'H' + r + 'Q0 ' + H + ' 0 ' + (H - r) + 'V' + (y0 - 0.5));
        rDot = [W - 22, 22];
        // the list's top runs from 74% of the screen to 2%: the pencil gets the longest stretch, and the card
        // is fully on at 8.5%, where the trail on the left starts (keep the two in step if this changes)
        F0 = 0.74; F1 = 0.02;
        scene = FA.Reel.add(qlist, { start: [0, F0], end: [0, F1], update: paint });
      } else {
        // after the heading: the question at the end of its last line, the wire under the whole heading
        // layout offsets, not client rects: the heading's words are still mid-reveal (translated) when this runs
        W = head.offsetWidth; H = head.offsetHeight;
        svg.style.left = '0px'; svg.style.top = '0px';
        var words = h2.querySelectorAll('.w'), lw = words[words.length - 1] || h2;
        var hl = h2.offsetLeft, hb = h2.offsetTop + h2.offsetHeight, lh = lw.offsetHeight || 40;
        var s2 = Math.min(0.5, lh / 130), qx = Math.min(W - 16 * s2 - 4, lw.offsetLeft + lw.offsetWidth + 26 * s2 + 10), qy = lw.offsetTop + lh * 0.42;
        Q = sample(qPath(qx, qy, s2));
        var ly = hb + 10;
        R = sample('M' + hl + ' ' + ly + 'H' + Math.max(qx + 20, hl + 160));
        rDot = R[N - 1];
        scene = FA.Reel.add(h2, { start: [0, 0.78], end: [1, 0.12], update: paint });
      }
      svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      // the sketch line, a hair off the main one, the way a pencil goes over a mark twice
      ghost.setAttribute('d', ptsD(Q.map(function (p, i) { return [p[0] + Math.sin(i * 0.4) * 1.2, p[1] + 1.1]; })));
      main.setAttribute('d', ptsD(Q)); L = main.getTotalLength();
      main.style.strokeDasharray = ghost.style.strokeDasharray = L + ' ' + L;
      last = -1; scene.refresh();
    }
    function ptsD(P) { var d = 'M' + P[0][0].toFixed(1) + ' ' + P[0][1].toFixed(1); for (var i = 1; i < P.length; i++) d += 'L' + P[i][0].toFixed(1) + ' ' + P[i][1].toFixed(1); return d; }
    function mix(a, b, t) { return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')'; }
    function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function paint(p) {
      if (Math.abs(p - last) < 0.0008) return;
      last = p;
      var draw = clamp(p / 0.375), morph = ease(clamp((p - 0.39) / 0.285)), run = clamp((p - 0.7) / 0.21), fade = clamp((p - 0.91) / 0.09);
      var done = p >= 1, card = mode === 'card';
      svg.style.display = done || p <= 0 ? 'none' : 'block';
      // the card waits behind the drawing and comes on from the top as the pulse goes round
      var qa = card ? (done ? 1 : sm(run)) : 1;
      curio.classList.toggle('qs', card && !done);
      curio.style.setProperty('--qa', qa.toFixed(3));
      if (done || p <= 0) return;
      // the pencil: draws the mark, then puts the dot under it
      var sketch = 1 - morph;
      // once the mark is drawn the line is whole: the morph makes it longer than the dash it was drawn with
      main.style.strokeDasharray = draw >= 1 ? 'none' : L + ' ' + L;
      main.style.strokeDashoffset = (L * (1 - draw)).toFixed(1);
      ghost.style.strokeDashoffset = (L * (1 - clamp(draw * 1.15 - 0.15))).toFixed(1);
      ghost.style.opacity = (0.35 * clamp(1 - morph * 5)).toFixed(3);
      if (draw < 1) { var pt = main.getPointAtLength(L * draw); tip.setAttribute('cx', pt.x.toFixed(1)); tip.setAttribute('cy', pt.y.toFixed(1)); }
      tip.style.opacity = draw > 0.01 && draw < 0.99 ? '1' : '0';
      if (morph > 0) {
        // under a heading the mark drops below the words first and only then spreads along the line, so the
        // wire never strikes through the text it is underlining
        var my = card ? morph : Math.min(1, morph * 2.2), mx = card ? morph : clamp((morph - 0.3) / 0.7);
        var P = Q.map(function (q, i) { var r = R[i]; return [q[0] + (r[0] - q[0]) * mx, q[1] + (r[1] - q[1]) * my]; });
        main.setAttribute('d', ptsD(P));
      } else if (main.getAttribute('data-q') !== '1') main.setAttribute('d', ptsD(Q));
      main.setAttribute('data-q', morph > 0 ? '0' : '1');
      main.style.stroke = mix(GR, CU, morph);
      main.style.strokeWidth = (2.6 - 0.6 * morph).toFixed(2);
      // the dot is pressed in last, then slides to the corner of the card and becomes its pilot light
      var dIn = clamp((draw - 0.9) / 0.1), dx = qDot[0] + (rDot[0] - qDot[0]) * morph, dy = qDot[1] + (rDot[1] - qDot[1]) * morph;
      dot.setAttribute('cx', dx.toFixed(1)); dot.setAttribute('cy', dy.toFixed(1));
      dot.setAttribute('r', (dotR * (1 - morph) + 3.5 * morph).toFixed(2));
      dot.style.fill = mix(GR, CU, morph);
      dot.style.opacity = card || morph < 1 ? dIn.toFixed(3) : (1 - morph).toFixed(3);
      dot.classList.toggle('lit', run > 0.85);
      // one pulse round the frame: the current arriving
      if (run > 0 && run < 1) {
        pulse.setAttribute('d', main.getAttribute('d'));
        var PL = main.getTotalLength(), seg = Math.min(90, PL * 0.12);
        pulse.style.strokeDasharray = seg + ' ' + PL;
        pulse.style.strokeDashoffset = (seg - (PL + seg) * run).toFixed(1);
        pulse.style.opacity = '1';
      } else pulse.style.opacity = '0';
      svg.style.opacity = (1 - fade).toFixed(3);
      // the card sticks under the nav near the end; the drawing goes with it (offsetTop includes the sticky shift)
      if (card) { var dy = answer.offsetTop - restTop; svg.style.transform = dy > 0.5 ? 'translateY(' + dy.toFixed(1) + 'px)' : ''; }
    }
    layout();
    var lay = 0;
    // while the opening plays, wait: it asks everything to measure again when it lands
    function relayout() { if (document.documentElement.classList.contains('fa-intro')) return; if (!lay) lay = requestAnimationFrame(function () { lay = 0; layout(); }); }
    window.addEventListener('resize', relayout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    // the card's height follows its answer: keep the frame the size of the card it becomes
    if (window.ResizeObserver) { var lh = 0; new ResizeObserver(function () { var h = answer.offsetHeight; if (Math.abs(h - lh) > 2 && mode === 'card' && last < 1) { lh = h; relayout(); } }).observe(answer); }
  }

  // ---------- Off the clock: a pop-up book ----------
  // Layered on from outside the notebook's own module: the hinge, crease and shadow are added here, and the
  // motion uses the separate rotate/translate properties, which compose with the transforms margins.css
  // already animates on hover and on a picked frame. Inside the reading band every drawing is flat on the
  // screen (no transform at all), so pressing one never meets a moving target.
  function popups() {
    var host = document.getElementById('margins'); if (!host) return;
    var rows = [].slice.call(host.querySelectorAll('.mg-row')); if (!rows.length) return;
    var narrow = matchMedia('(max-width: 860px)');
    // the pass runs from the row's middle at 108% of the screen to -8%. It stands while that middle rises from
    // 86% to 52% (rising a few degrees past upright and settling back, the way a paper hinge springs), stays
    // flat on the screen through the reading band, and folds back into the page from 26% to 0%
    function fold(p) {
      var c = 1.08 - p * 1.16;
      if (c >= 0.86) return 0;
      if (c > 0.52) { var u = (0.86 - c) / 0.34; return u < 0.78 ? 1.05 * sm(u / 0.78) : 1.05 - 0.05 * sm((u - 0.78) / 0.22); }
      if (c >= 0.26) return 1;
      var v = clamp((0.26 - c) / 0.26); return 1 - v * v;
    }
    rows.forEach(function (row) {
      var m = row.querySelector('.mg-margin'); if (!m) return;
      var reel = m.querySelector('.mg-reel');
      row.style.position = 'relative';
      var sh = document.createElement('span'); sh.className = 'pop-sh'; sh.setAttribute('aria-hidden', 'true');
      var cr = document.createElement('span'); cr.className = 'pop-cr'; cr.setAttribute('aria-hidden', 'true');
      row.insertBefore(sh, row.firstChild); row.insertBefore(cr, row.firstChild);
      var target = reel ? null : (m.querySelector('.mg-doodle') || m.firstElementChild);
      if (target) { target.style.transformOrigin = '50% 100%'; m.style.perspective = '900px'; }
      if (reel) reel.style.perspective = '700px';
      var base = 0, last = -2;
      function place() {
        var el = target || reel; if (!el) return;
        var r = el.getBoundingClientRect(), rr = row.getBoundingClientRect();
        base = r.bottom - rr.top;
        var w = r.width * 0.86, x = r.left - rr.left + (r.width - w) / 2;
        sh.style.left = cr.style.left = x.toFixed(1) + 'px'; sh.style.width = cr.style.width = w.toFixed(1) + 'px';
        sh.style.top = (base - 9).toFixed(1) + 'px'; cr.style.top = (base - 0.5).toFixed(1) + 'px';
        last = -2;
      }
      function paint(p) {
        var f = fold(p);
        if (Math.abs(f - last) < 0.002) return;
        last = f;
        var standing = Math.abs(f - 1) < 0.002;
        if (reel) {
          // the accordion: alternate frames hinge either way, and the strip draws in as they open
          var frames = [].slice.call(reel.children), a = (1 - Math.min(1, f)) * 78, ov = Math.max(0, f - 1);
          frames.forEach(function (fr, i) {
            if (standing) { fr.style.rotate = fr.style.translate = ''; return; }
            var w = fr.offsetWidth + 6, k = i - (frames.length - 1) / 2, sgn = i % 2 ? -1 : 1;
            fr.style.rotate = 'y ' + (sgn * (a - ov * 40)).toFixed(2) + 'deg';
            fr.style.translate = (-k * w * (1 - Math.cos(a * Math.PI / 180))).toFixed(1) + 'px 0';
          });
        } else if (target) {
          var ang = (1 - f) * (narrow.matches ? 62 : 76);
          target.style.rotate = standing ? '' : 'x ' + ang.toFixed(2) + 'deg';
        }
        // the shadow it casts on the page grows as it stands; the crease shows most while it lies folded
        var up = Math.max(0, Math.min(1, f));
        sh.style.opacity = (up * 0.5).toFixed(3); sh.style.transform = 'scaleY(' + (0.3 + up * 0.7).toFixed(3) + ')';
        cr.style.opacity = (0.15 + (1 - up) * 0.55).toFixed(3);
      }
      var sc = FA.Reel.add(row, { start: [0.5, 1.08], end: [0.5, -0.08], update: paint });
      place();
      window.addEventListener('resize', function () { place(); sc.refresh(); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(); sc.refresh(); });
    });
  }

  // ---------- Say hello: the visit, as shell history ----------
  // Every line is something the visitor has just scrolled past, said the way a shell would say it. The block
  // keeps its full height from the start (the lines are only masked), so nothing below it moves.
  function scrollback() {
    var out = document.getElementById('replOut'); if (!out) return;
    var lines = [
      ['cd ~/bench && ls', 'nfa  gambit  nfa-db  drawer-cloud  repo-explainer  cbam-certify  moneywise'],
      ['cat questions | head -1', 'how does a language actually run?'],
      ['trace --tools', 'every tool on the board, wired to a build that used it'],
      ['lamp --on', 'a wall of notes, read by lamplight'],
      ['git log --graph --oneline', '* forked into three builds, merged back at CUET'],
      ['cat margins.txt', 'the person holding the pen']
    ];
    var box = document.createElement('div'); box.className = 'repl-hist'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = lines.map(function (l) {
      return '<div class="rh"><span class="rh-c"><span class="ps">$</span> ' + l[0] + '</span><span class="rh-o">' + l[1] + '</span></div>';
    }).join('');
    out.parentNode.insertBefore(box, out);
    var rows = [].slice.call(box.children);
    if (reduce) { rows.forEach(function (r) { r.style.setProperty('--k', 1); r.classList.add('done'); }); return; }
    var lastK = [];
    FA.Reel.add(box, { start: [0, 1], end: [1, 0.55], update: function (p) {
      var n = rows.length;
      rows.forEach(function (r, i) {
        // each command types itself over its own slice of the scroll, then its output lands
        var k = clamp((p * (n + 0.4) - i) / 0.85);
        if (lastK[i] === k) return;
        lastK[i] = k;
        r.style.setProperty('--k', k.toFixed(3));
        r.classList.toggle('done', k >= 1);
      });
    } });
  }

  function mount() {
    if (!window.FA || !FA.Reel) return;
    if (!reduce) { setDown(); notebook(); popups(); question(); }
    scrollback();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else setTimeout(mount, 0);
})();
