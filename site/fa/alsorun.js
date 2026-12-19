/* Field Alive: the rest of the bench. The three smaller builds are stations along one bench.
   Wide screens, at least 850px tall (motion allowed): the camera travels sideways along the bench. The stretch is held while
   you scroll through it, one station in front of you at a time: each build arrives assembled, comes apart
   as you keep scrolling, holds still so you can use it, and then the camera moves on to the next. The
   page never grows or shrinks under you, because nothing opens: every station is already laid out.
   Scrolling back runs it all backwards. Focus moving into a station brings that station in front.
   Narrow screens and reduced motion: the stations stack, and each drawing comes apart as it rises to the
   middle of the screen (reduced motion: already apart). On a phone the parts list folds under the drawing.
   FA.AlsoRun.mount({ items: [{ id, card, tray, xv }], reduce, scrollToY }) -> { go(id), mode } */
(function () {
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sm(t) { return t * t * (3 - 2 * t); }
  function div(c) { var d = document.createElement('div'); d.className = c; return d; }

  function mount(o) {
    var also = document.querySelector('.also'); if (!also || !o.items.length || !window.FA || !FA.Reel) return null;
    var wrap = also.querySelector('.wrap'), grid = also.querySelector('.also-grid'), trayBox = also.querySelector('.also-trays');
    var reduce = !!o.reduce, n = o.items.length;
    var wideMq = window.matchMedia('(min-width: 921px) and (min-height: 850px)'), phoneMq = window.matchMedia('(max-width: 720px)');

    // ---------- every card becomes a station: who it is, the drawing, how it works ----------
    o.items.forEach(function (it, i) {
      var card = it.card, head = card.querySelector('.sp-head'), art = card.querySelector('.sp-art'), btn = card.querySelector('.also-open');
      if (btn) btn.remove();
      var panel = it.tray.querySelector('.fx-panel'), view = panel.querySelector('.fx-view');
      var A = div('st-a'), B = div('st-b'), C = div('st-c');
      // who it is and every way to try it or read it, then its demo; the drawing; then how it works
      var acts = it.tray.querySelector('.acts');
      A.appendChild(head); if (acts) { acts.classList.add('st-acts'); A.appendChild(acts); } if (art) A.appendChild(art);
      B.appendChild(view);
      [panel.querySelector('.how'), panel.querySelector('.chips')].forEach(function (e) { if (e) C.appendChild(e); });
      var Tr = div('feature st-tray'); Tr.appendChild(B); Tr.appendChild(C);
      card.appendChild(A); card.appendChild(Tr);
      card.classList.add('station'); card.setAttribute('data-i', i);
      it.xvEl = view.querySelector('.xv'); it.below = view.querySelector('.xv-below'); it.colC = C; it.colB = B;
      it.h0 = it.xvEl ? parseFloat(it.xvEl.style.getPropertyValue('--xv-h')) || 400 : 0;
      it.tray.remove();
    });
    if (trayBox) trayBox.remove();

    // ---------- the held stretch ----------
    var pin = div('run-pin'), bench = div('run-bench'), rail = document.createElement('div');
    bench.setAttribute('aria-hidden', 'true');
    rail.className = 'run-rail'; rail.setAttribute('role', 'group'); rail.setAttribute('aria-label', 'Builds on this stretch of the bench');
    rail.innerHTML = o.items.map(function (it, i) {
      var nm = it.card.querySelector('.sp-name'); return '<button type="button" data-i="' + i + '">' + (nm ? nm.textContent : it.id) + '</button>';
    }).join('');
    var U = 0, T = n - 1 + 0.8, W = 0, GAP = 0, scene = null, mode = '', cur = -1, scenes = [];
    var headEl = also.querySelector('.also-h');

    function plan(u) {
      // where the camera is along the bench: it moves from station i to i + 1 over the last 30% of i's stretch
      var k = 0;
      for (var i = 0; i < n - 1; i++) k += sm(clamp((u - (i + 0.7)) / 0.3));
      return k;
    }
    function paintRun(p) {
      var u = p * T, k = plan(u);
      grid.style.transform = 'translate3d(' + (-k * (W + GAP)).toFixed(1) + 'px,0,0)';
      bench.style.backgroundPositionX = (-k * (W + GAP) * 1.0).toFixed(1) + 'px';
      o.items.forEach(function (it, i) {
        var d = Math.min(1, Math.abs(i - k)), side = i > k ? 1 : -1;
        it.card.style.opacity = (1 - d * 0.62).toFixed(3);
        it.card.style.transform = 'perspective(1400px) rotateY(' + (side * d * -9).toFixed(2) + 'deg) scale(' + (1 - d * 0.07).toFixed(4) + ')';
        if (it.xv) it.xv.progress(clamp((u - i - 0.05) / 0.5));
      });
      var c = Math.round(k);
      if (c !== cur) {
        cur = c;
        o.items.forEach(function (it, i) { it.card.classList.toggle('cur', i === c); });
        [].forEach.call(rail.children, function (b, i) { b.setAttribute('aria-current', i === c ? 'true' : 'false'); });
      }
    }
    function measureRun() {
      var vh = window.innerHeight;
      U = Math.round(vh * 0.85);
      also.style.height = Math.round(vh + T * U) + 'px';
      W = wrap.clientWidth - parseFloat(getComputedStyle(wrap).paddingLeft) - parseFloat(getComputedStyle(wrap).paddingRight);
      GAP = Math.round(Math.max(48, window.innerWidth * 0.08));
      grid.style.gap = GAP + 'px';
      o.items.forEach(function (it) {
        it.card.style.width = W + 'px';
        if (it.xvEl) it.xvEl.style.setProperty('--xv-h', Math.round(Math.max(280, Math.min(it.h0 + 30, vh - 380))) + 'px');
      });
    }
    function toRun() {
      mode = 'run';
      also.classList.add('run'); also.classList.remove('stack');
      also.insertBefore(pin, wrap); pin.appendChild(wrap); pin.appendChild(bench);
      if (headEl) headEl.after(rail);
      o.items.forEach(function (it) { unfold(it, false); if (it.below) it.colC.appendChild(it.below); });
      measureRun();
      scene = FA.Reel.add(also, { range: function (vh) { var t = also.getBoundingClientRect().top + window.scrollY; return [t, t + T * U]; }, update: paintRun });
    }
    function toStack() {
      mode = 'stack';
      also.classList.remove('run'); also.classList.add('stack');
      if (pin.parentNode) { also.insertBefore(wrap, pin); pin.remove(); }
      if (rail.parentNode) rail.remove();
      also.style.height = ''; grid.style.transform = ''; grid.style.gap = '';
      o.items.forEach(function (it) {
        it.card.style.width = it.card.style.opacity = it.card.style.transform = '';
        if (it.xvEl) it.xvEl.style.setProperty('--xv-h', it.h0 + 'px');
        unfold(it, phoneMq.matches);
        if (!it.xv) return;
        if (reduce) { it.xv.progress(1); return; }
        var stage = it.xvEl.querySelector('.xv-stage');
        scenes.push(FA.Reel.add(stage, { start: [0, 0.95], end: [0.5, 0.52], update: function (p) { it.xv.progress(p); } }));
      });
    }
    // a phone keeps the parts list folded under the drawing until you ask for it (or tap a part)
    function unfold(it, fold) {
      if (!it.below || !it.xvEl) return;
      var det = it.xvEl.querySelector('.st-more');
      if (fold) {
        if (!det) {
          det = document.createElement('details'); det.className = 'st-more';
          det.innerHTML = '<summary>The parts, and what each one does</summary>';
          it.xvEl.appendChild(det);
          // capture: the drawing handles its own part and balloon clicks, and may stop them there
          it.xvEl.querySelector('.xv-stage').addEventListener('click', function (e) { if (e.target.closest('.xv-part, .xv-tag') && det.isConnected) det.open = true; }, true);
        }
        det.appendChild(it.below);
      } else {
        if (mode === 'stack') (it.xvEl.querySelector('.xv-sheet') || it.xvEl).appendChild(it.below);
        if (det) det.remove();
      }
    }
    function clear() {
      if (scene) { scene.remove(); scene = null; }
      scenes.forEach(function (s) { s.remove(); }); scenes = [];
    }
    function setMode() {
      var want = !reduce && wideMq.matches ? 'run' : 'stack';
      if (want === mode) { if (mode === 'run') { measureRun(); FA.Reel.refresh(); } else o.items.forEach(function (it) { unfold(it, phoneMq.matches); }); return; }
      clear();
      if (want === 'run') toRun(); else toStack();
      FA.Reel.refresh();
    }
    setMode();
    window.addEventListener('resize', function () { requestAnimationFrame(setMode); });

    function go(id, now) {
      var i = typeof id === 'number' ? id : o.items.map(function (x) { return x.id; }).indexOf(id);
      if (i < 0) return;
      if (mode === 'run') {
        var top = also.getBoundingClientRect().top + window.scrollY;
        o.scrollToY(top + (i + 0.62) * U, now);
      } else {
        var it = o.items[i];
        if (it.xv) it.xv.explode(true);
        o.scrollToY(it.card.getBoundingClientRect().top + window.scrollY - 70, now);
      }
    }
    rail.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) go(+b.getAttribute('data-i')); });
    // keyboard: tabbing into a station that is off to the side brings it in front
    grid.addEventListener('focusin', function (e) {
      if (mode !== 'run') return;
      var st = e.target.closest('.station'); if (!st) return;
      var i = +st.getAttribute('data-i'); if (i !== cur) go(i, true);
    });
    return { go: go, mode: function () { return mode; } };
  }
  window.FA = window.FA || {};
  FA.AlsoRun = { mount: mount };
})();
