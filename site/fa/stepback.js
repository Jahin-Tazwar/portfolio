/* Field Alive: the camera steps back. Work is where it moves close; after Work every section is seen
   from further away, and each one moves in its own way:
     Curiosity   the questions unfold, like a folded sheet opened as it comes up the page
     Skills      the loom of connections draws itself, then one signal crosses it and each tool answers
     About       the room dims around the lamp as you settle into it
     Journey     years turn over as the ink reaches them, forks ride their branches out, the merge pulses
     Off the clock  the notebook page has weight: it drags a little behind a fast scroll, then settles
     Say hello   the end pulls back out of the monitor the page dived into at the top: the page was its screen
   Everything is set by scroll position or by one event, never by hijacking the scroll, and every state
   can be reversed by scrolling back. One rAF-throttled scroll handler drives all of it, and each part
   only works while its section is near the screen. Reduced motion: nothing moves; the pull-out still
   frames the end, as a fade. FA.Stepback.mount() runs once the page's own script has built the sections. */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function near(el, cb) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, { rootMargin: '40% 0px 40% 0px' }).observe(el);
  }

  var api = {}, parts = [], raf = 0, mounted = false;
  function tick() { raf = 0; var vh = (window.FA && FA.vh ? FA.vh() : window.innerHeight); parts.forEach(function (p) { if (p.on) p.run(vh); }); }
  function queue() { if (!raf) raf = requestAnimationFrame(tick); }
  function part(el, run) { var p = { on: false, run: run }; parts.push(p); near(el, function (v) { p.on = v; if (v) queue(); else p.run(window.innerHeight); }); return p; }

  // ---------- Curiosity: the questions unfold ----------
  function unfold() {
    var list = document.getElementById('qlist'); if (!list) return;
    var qs = [].slice.call(list.querySelectorAll('.q')); if (!qs.length) return;
    document.documentElement.classList.add('sb-unfold');
    if (reduce) return;
    var last = [];
    part(list, function (vh) {
      var r = list.getBoundingClientRect();
      // fully open once the list's top is 40% down the screen; each question starts a little after the one above
      var p = clamp((vh * 0.98 - r.top) / (vh * 0.58), 0, 1);
      qs.forEach(function (q, i) {
        var u = clamp(p * 1.5 - i * 0.16, 0, 1);
        u = 1 - Math.pow(1 - u, 3);
        if (Math.abs(u - (last[i] == null ? -1 : last[i])) < 0.004) return;
        last[i] = u; q.style.setProperty('--u', u.toFixed(3));
      });
    });
  }

  // ---------- Skills: the loom draws itself, then one signal crosses it ----------
  function loom() {
    var constell = document.getElementById('constell'), loomSvg = document.getElementById('loom');
    var worksEl = document.getElementById('works'), toolsEl = document.getElementById('tools');
    if (!constell || !loomSvg || !worksEl || !toolsEl) return;
    var works = (window.FA && FA.SkillsWorks) || [];
    var paths = [], pDraw = reduce ? 1 : 0, waveDots = [];
    function stacked() { return getComputedStyle(constell).gridTemplateColumns.split(' ').length < 2; }
    function prep() {
      // the page redrew the loom: any pulses riding it went with it
      if (waveDots.length && !waveDots[0].isConnected) { waveDots = []; routes = null; }
      paths = [].slice.call(loomSvg.querySelectorAll('path')).map(function (el) { var L = el.getTotalLength(); if (!reduce) el.style.strokeDasharray = L + ' ' + L; return { el: el, L: L, f: -1 }; });
      draw();
    }
    function draw() {
      if (reduce) return;
      var n = paths.length || 1;
      paths.forEach(function (o, i) {
        var f = clamp(pDraw * 1.7 - (i / n) * 0.7, 0, 1);
        if (Math.abs(f - o.f) < 0.003) return;
        o.f = f; o.el.style.strokeDashoffset = (o.L * (1 - f)).toFixed(1);
      });
    }
    new MutationObserver(prep).observe(loomSvg, { childList: true });
    prep();
    function busy() { return constell.classList.contains('active'); }
    function toolEl(tn) { return toolsEl.querySelector('[data-t="' + (window.CSS && CSS.escape ? CSS.escape(tn) : tn) + '"]'); }
    function answer(el, delay) {
      if (!el) return;
      setTimeout(function () {
        if (busy()) return;
        el.classList.remove('sb-tick'); void el.offsetWidth; el.classList.add('sb-tick');
      }, delay || 0);
    }
    toolsEl.addEventListener('animationend', function (e) { if (e.animationName === 'sbTick') e.target.classList.remove('sb-tick'); });
    worksEl.addEventListener('animationend', function (e) { if (e.animationName === 'sbTick') e.target.classList.remove('sb-tick'); });
    // The current. Once the loom has drawn, scrolling on sends a current across it, build by build: a pulse
    // leaves each build for every tool it was made with, rides the loom's own thread and lands, and the
    // tool answers. Where each pulse sits is set by the scroll position, not by a clock, so scrolling back
    // walks the pulses home. On a phone the column is stacked and there is no gutter to cross, so the build
    // at the reading line lights, with its tools. A visitor's own pick (constell.active) stills it all.
    // The board rises from a tilt while the loom draws, and leans back a little as it leaves.
    var routes = null, cur = [], lastLit = -1;
    api.skillsWave = function () { return !reduce && works.length > 0; };
    function buildRoutes() {
      stopWave();
      // measured flat, whatever tilt the board is in this frame
      var tf = constell.style.transform; constell.style.transform = 'none';
      var cr = constell.getBoundingClientRect(), tr = toolsEl.getBoundingClientRect();
      var chips = [].slice.call(worksEl.querySelectorAll('.wk'));
      routes = works.map(function (w, i) {
        var a = worksEl.querySelector('[data-w="' + w.id + '"]'); if (!a) return null;
        var ar = a.getBoundingClientRect();
        var rowEnd = Math.max.apply(null, chips.filter(function (c) { return Math.abs(c.getBoundingClientRect().top - ar.top) < 4; }).map(function (c) { return c.getBoundingClientRect().right; }));
        return { a: a, runs: w.tools.map(function (tn) {
          var b = toolEl(tn); if (!b) return null;
          var br = b.getBoundingClientRect();
          var X1 = rowEnd - cr.left + 4, Y1 = ar.top + ar.height / 2 - cr.top, X2 = tr.left - cr.left - 4, Y2 = br.top + br.height / 2 - cr.top, turn = Math.min(56, (X2 - X1) * 0.6);
          var path = document.createElementNS(NS, 'path');
          path.setAttribute('d', 'M' + X1 + ' ' + Y1 + 'L' + (X2 - turn) + ' ' + Y1 + 'C' + (X2 - turn * 0.35) + ' ' + Y1 + ' ' + (X2 - turn * 0.65) + ' ' + Y2 + ' ' + X2 + ' ' + Y2);
          var c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 2.8); c.setAttribute('class', 'sb-pulse'); c.style.opacity = '0';
          loomSvg.appendChild(c); waveDots.push(c);
          return { path: path, L: path.getTotalLength(), c: c, b: b, landed: false, s: -1 };
        }).filter(Boolean), left: false };
      }).filter(Boolean);
      constell.style.transform = tf;
    }
    function stopWave() { waveDots.forEach(function (d) { d.remove(); }); waveDots = []; routes = null; }
    function current(q) {
      if (busy()) { if (routes) routes.forEach(function (r) { r.runs.forEach(function (x) { x.c.style.opacity = '0'; }); }); return; }
      if (stacked()) {
        var k = q <= 0 || q >= 1 ? -1 : Math.min(works.length - 1, Math.floor(q * works.length));
        if (k === lastLit) return;
        lastLit = k;
        works.forEach(function (w, i) {
          var a = worksEl.querySelector('[data-w="' + w.id + '"]'); if (a) a.classList.toggle('sb-lit', i === k);
        });
        [].forEach.call(toolsEl.querySelectorAll('.tl'), function (t) { t.classList.remove('sb-lit'); });
        if (k >= 0) works[k].tools.forEach(function (tn) { var t = toolEl(tn); if (t) t.classList.add('sb-lit'); });
        return;
      }
      if (lastLit !== -1) { lastLit = -1; [].forEach.call(constell.querySelectorAll('.sb-lit'), function (e) { e.classList.remove('sb-lit'); }); }
      if (q <= 0 || q >= 1) { if (routes) routes.forEach(function (r) { r.runs.forEach(function (x) { x.c.style.opacity = '0'; x.landed = false; }); }); return; }
      if (!routes) buildRoutes();
      var n = routes.length;
      routes.forEach(function (r, i) {
        // each build's pulses travel over their own stretch of the scroll; neighbours overlap, so it reads as one wave
        var w0 = i / (n + 1.2), u = clamp((q - w0) / (2.2 / (n + 1.2)), 0, 1);
        var e = u * u * (3 - 2 * u), on = u > 0 && u < 1;
        if (u > 0 && !r.left) { r.left = true; answer(r.a, 0); }
        if (u <= 0) r.left = false;
        r.runs.forEach(function (x) {
          if (Math.abs(e - x.s) < 0.002 && on === (x.c.style.opacity !== '0')) return;
          x.s = e;
          var pt = x.path.getPointAtLength(x.L * e);
          x.c.setAttribute('cx', pt.x.toFixed(1)); x.c.setAttribute('cy', pt.y.toFixed(1));
          x.c.style.opacity = on ? '1' : '0';
          if (u >= 1 && !x.landed) { x.landed = true; answer(x.b, 0); }
          if (u < 1) x.landed = false;
        });
      });
    }
    var lastTilt = '';
    // the tilt is set every frame from the scroll position, so the reveal's eased transform must not chase it
    if (!reduce) constell.style.transition = 'opacity 0.6s var(--out)';
    function tilt(t) {
      if (busy()) t = '';
      if (t === lastTilt) return;
      lastTilt = t; constell.style.transform = t;
    }
    window.addEventListener('resize', function () { routes && stopWave(); });
    constell.addEventListener('pointerdown', function () { tilt(''); });
    if (reduce) return;
    part(constell, function (vh) {
      var r = constell.getBoundingClientRect();
      pDraw = clamp((vh * 0.95 - r.top) / (vh * 0.5), 0, 1);
      draw();
      var q = clamp((vh * 0.6 - r.top) / (r.height + vh * 0.3), 0, 1);
      current(q);
      // rising out of the desk while it draws, leaning back as it goes off the top
      var rise = 1 - pDraw, away = clamp((-r.top - r.height * 0.35) / (vh * 0.5), 0, 1);
      var e1 = rise * rise, e2 = away * away;
      tilt(e1 > 0.001 || e2 > 0.001 ? 'perspective(1400px) translateY(' + (e1 * 36).toFixed(1) + 'px) rotateX(' + (e1 * 22 - e2 * 8).toFixed(2) + 'deg)' : '');
    });
  }

  // ---------- About: the room dims around the lamp ----------
  function room() {
    var about = document.getElementById('about'); if (!about || reduce) return;
    var last = -1;
    part(about, function (vh) {
      // the after-hours room (fa/about.js) does its own dark, and hides this layer: nothing to do
      if (about.classList.contains('ab-on')) return;
      var r = about.getBoundingClientRect();
      // darkest when the room fills the screen, back to day as it leaves either way
      var mid = r.top + r.height / 2, d = Math.abs(mid - vh / 2) / (vh * 0.5 + r.height * 0.5);
      var k = clamp(1 - d * 1.25, 0, 1); k = k * k * (3 - 2 * k);
      if (Math.abs(k - last) < 0.005) return;
      last = k; about.style.setProperty('--dusk', k.toFixed(3));
    });
  }

  // ---------- Journey: years turn over as the ink reaches them ----------
  function years() {
    document.querySelectorAll('.jstep .yr').forEach(function (y) {
      if (y.querySelector('.yr-in')) return;
      var s = document.createElement('span'); s.className = 'yr-in'; s.textContent = y.textContent; y.textContent = ''; y.appendChild(s);
    });
    document.documentElement.classList.add('sb-years');
  }

  // ---------- Off the clock: the page has weight ----------
  function paper() {
    var life = document.getElementById('life'); if (!life || reduce) return;
    var page = null, v = 0, lastY = window.scrollY, lastT = performance.now(), rot = 0, ty = 0, vr = 0, vt = 0, run = 0;
    var wide = window.innerWidth > 720, KR = wide ? 0.0011 : 0.0007, KT = wide ? 0.014 : 0.009;
    function spring() {
      run = 0;
      if (!page) page = life.querySelector('.mg-page');
      if (!page) return;
      var now = performance.now(), dt = Math.min(48, now - lastT) || 16, y = (window.FA && FA.sy ? FA.sy() : window.scrollY);
      var vel = (y - lastY) / dt * 16; lastY = y; lastT = now;
      v += (vel - v) * 0.35;
      // the page lags the scroll a little, the way paper on a desk drags when the desk moves
      var tr = clamp(-v * KR * 60, -1.1, 1.1), tt = clamp(-v * KT * 60, -10, 10);
      vr = (vr + (tr - rot) * 0.12) * 0.72; vt = (vt + (tt - ty) * 0.12) * 0.72;
      rot += vr; ty += vt;
      page.style.rotate = rot.toFixed(3) + 'deg'; page.style.translate = '0 ' + ty.toFixed(2) + 'px';
      if (Math.abs(rot) + Math.abs(ty) + Math.abs(v) > 0.02) run = requestAnimationFrame(spring);
      else { page.style.rotate = ''; page.style.translate = ''; rot = ty = vr = vt = v = 0; }
    }
    var p = part(life, function () { if (!run) { lastT = performance.now(); run = requestAnimationFrame(spring); } });
    void p;
  }

  // ---------- Say hello: pull back out of the monitor ----------
  function pullout() {
    var say = document.getElementById('say'); if (!say) return;
    var frame = document.createElement('div'); frame.className = 'sb-frame' + (reduce ? ' still' : ''); frame.setAttribute('aria-hidden', 'true');
    frame.innerHTML = '<i class="sb-glass"></i><i class="sb-stand"></i><i class="sb-base"></i>';
    document.body.appendChild(frame);
    var room = document.createElement('div'); room.className = 'sb-room'; room.setAttribute('aria-hidden', 'true');
    var foot = document.querySelector('footer'); if (foot) foot.after(room); else document.body.appendChild(room);
    var last = -1;
    // a screen taller than it is wide pulls back into the thing in your hand, not a tall monitor on a stand
    function shape() { document.documentElement.classList.toggle('sb-hand', window.innerHeight > window.innerWidth * 1.1); }
    shape();
    function run(vh) {
      var left = (window.FA && FA.docH ? FA.docH() : document.documentElement.scrollHeight) - ((window.FA && FA.sy ? FA.sy() : window.scrollY) + vh);
      var p = clamp(1 - left / (vh * 0.6), 0, 1); p = p * p * (3 - 2 * p);
      if (Math.abs(p - last) < 0.003) return;
      last = p;
      frame.style.setProperty('--sbp', p.toFixed(3));
      frame.classList.toggle('on', p > 0.001);
      document.documentElement.classList.toggle('sb-out', p > 0.98);
    }
    part(say, run);
    window.addEventListener('resize', function () { shape(); last = -1; queue(); });
  }

  function mount() {
    if (mounted) return; mounted = true;
    unfold(); loom(); room(); years(); paper(); pullout();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    queue();
  }
  window.FA = window.FA || {};
  window.FA.Stepback = api;
  api.mount = mount;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else setTimeout(mount, 0);
})();
