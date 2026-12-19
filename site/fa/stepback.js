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
  function tick() { raf = 0; var vh = window.innerHeight; parts.forEach(function (p) { if (p.on) p.run(vh); }); }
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
    var paths = [], waved = false, pDraw = reduce ? 1 : 0, waveRaf = 0, waveDots = [];
    function stacked() { return getComputedStyle(constell).gridTemplateColumns.split(' ').length < 2; }
    function prep() {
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
    function stopWave() { if (waveRaf) cancelAnimationFrame(waveRaf); waveRaf = 0; waveDots.forEach(function (d) { d.remove(); }); waveDots = []; }
    constell.addEventListener('pointerover', stopWave);
    constell.addEventListener('focusin', stopWave);
    // one pass, build by build: a pulse leaves each build for every tool it was made with, and the tool
    // answers when its pulse lands. On a phone the column is stacked and there is no gutter to cross,
    // so each build blinks and its tools answer in turn.
    // the byte arriving on the copper wire starts it (index.html, signal:port 'skills'); if the loom is
    // still drawing, the wave waits for it. Returns false when it will not run, so the caller can fall back.
    var pending = false;
    function request() {
      if (waved || reduce || busy() || !works.length) return false;
      if (!stacked() && pDraw < 0.98) { pending = true; return true; }
      wave(); return true;
    }
    api.skillsWave = request;
    function wave() {
      pending = false;
      if (waved || reduce || busy() || !works.length) return;
      waved = true;
      if (stacked()) {
        works.forEach(function (w, i) {
          var t0 = 120 + i * 150 - i * i * 6;
          answer(worksEl.querySelector('[data-w="' + w.id + '"]'), t0);
          w.tools.forEach(function (tn, k) { answer(toolEl(tn), t0 + 160 + k * 40); });
        });
        return;
      }
      var cr = constell.getBoundingClientRect(), tr = toolsEl.getBoundingClientRect();
      var chips = [].slice.call(worksEl.querySelectorAll('.wk')), runs = [];
      works.forEach(function (w, i) {
        var a = worksEl.querySelector('[data-w="' + w.id + '"]'); if (!a) return;
        var ar = a.getBoundingClientRect();
        var rowEnd = Math.max.apply(null, chips.filter(function (c) { return Math.abs(c.getBoundingClientRect().top - ar.top) < 4; }).map(function (c) { return c.getBoundingClientRect().right; }));
        w.tools.forEach(function (tn) {
          var b = toolEl(tn); if (!b) return;
          var br = b.getBoundingClientRect();
          // the same route the loom takes, so the pulse rides an existing thread
          var X1 = rowEnd - cr.left + 4, Y1 = ar.top + ar.height / 2 - cr.top, X2 = tr.left - cr.left - 4, Y2 = br.top + br.height / 2 - cr.top, turn = Math.min(56, (X2 - X1) * 0.6);
          var d = 'M' + X1 + ' ' + Y1 + 'L' + (X2 - turn) + ' ' + Y1 + 'C' + (X2 - turn * 0.35) + ' ' + Y1 + ' ' + (X2 - turn * 0.65) + ' ' + Y2 + ' ' + X2 + ' ' + Y2;
          var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d);
          var c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 2.6); c.setAttribute('class', 'sb-pulse');
          loomSvg.appendChild(c); waveDots.push(c);
          // builds leave in turn, the gaps shrinking as the wave gets going
          runs.push({ p: p, L: p.getTotalLength(), c: c, t0: 60 + i * 130 - i * i * 5, a: a, b: b, left: false, landed: false });
        });
      });
      var SPEED = 1.1, start = performance.now();
      (function step(now) {
        var el = now - start, any = false;
        runs.forEach(function (r) {
          if (r.landed) return;
          var t = el - r.t0;
          if (t < 0) { any = true; return; }
          if (!r.left) { r.left = true; answer(r.a, 0); }
          var s = Math.min(r.L, t * SPEED), q = r.p.getPointAtLength(s);
          r.c.setAttribute('cx', q.x.toFixed(1)); r.c.setAttribute('cy', q.y.toFixed(1));
          if (s >= r.L) { r.landed = true; r.c.remove(); answer(r.b, 0); } else any = true;
        });
        waveRaf = any ? requestAnimationFrame(step) : 0;
        if (!any) waveDots = [];
      })(start);
    }
    part(constell, function (vh) {
      var r = constell.getBoundingClientRect();
      pDraw = clamp((vh * 0.95 - r.top) / (vh * 0.5), 0, 1);
      draw();
      if (pending && pDraw >= 0.98) wave();
    });
  }

  // ---------- About: the room dims around the lamp ----------
  function room() {
    var about = document.getElementById('about'); if (!about || reduce) return;
    var last = -1;
    part(about, function (vh) {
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
      var now = performance.now(), dt = Math.min(48, now - lastT) || 16, y = window.scrollY;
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
    function run(vh) {
      var left = document.documentElement.scrollHeight - (window.scrollY + vh);
      var p = clamp(1 - left / (vh * 0.6), 0, 1); p = p * p * (3 - 2 * p);
      if (Math.abs(p - last) < 0.003) return;
      last = p;
      frame.style.setProperty('--sbp', p.toFixed(3));
      frame.classList.toggle('on', p > 0.001);
      document.documentElement.classList.toggle('sb-out', p > 0.98);
    }
    part(say, run);
    window.addEventListener('resize', function () { last = -1; queue(); });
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
