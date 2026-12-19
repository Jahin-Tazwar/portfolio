/* Field Alive: the rest of the bench. The three smaller builds are stations along one bench.
   Wide screens, at least 850px tall (motion allowed): the camera travels sideways along the bench. The stretch is held while
   you scroll through it, one station in front of you at a time: each build arrives assembled, comes apart
   as you keep scrolling, holds still so you can use it, and then the camera moves on to the next. The
   page never grows or shrinks under you, because nothing opens: every station is already laid out.
   Scrolling back runs it all backwards. Focus moving into a station brings that station in front.
   Inspecting: the page scroll is the camera, so it cannot also read a long column. "Inspect this build", or
   picking a part of the build in front, pauses the bench where it is: the page scroll is held (wheel, touch
   and scroll keys outside the details are stopped before Lenis sees them), and the details column becomes
   its own scroll area. "Back to the bench", Escape, a nav or rail jump, focus leaving the build or a resize
   ends it. The page never moved, so the camera resumes exactly where it stopped.
   Narrow screens and reduced motion: the stations stack, and each drawing comes apart as it rises to the
   middle of the screen (reduced motion: already apart). On a phone the parts list folds under the drawing.
   The document scrolls normally there, so there is no inspecting and no nested scroll.
   FA.AlsoRun.mount({ items: [{ id, card, tray, xv }], reduce, lenis, scrollToY }) -> { go(id), mode } */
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
      var nmEl = head.querySelector('.sp-name'), name = nmEl ? nmEl.textContent : it.id;
      var ins = div('st-insp');
      ins.innerHTML = '<button type="button" class="st-in">Inspect this build</button>'
        + '<p class="st-now" role="status"></p><button type="button" class="st-out">Back to the bench <kbd>Esc</kbd></button>';
      C.insertBefore(ins, C.firstChild);
      it.name = name; it.ins = ins;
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
      // where the camera is along the bench. Each station's stretch: it comes apart over the first 40%, holds
      // still and apart for the next 35% (the time to look), and the camera moves on over the last 25%
      var k = 0;
      for (var i = 0; i < n - 1; i++) k += sm(clamp((u - (i + 0.75)) / 0.25));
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
        if (it.xv) it.xv.progress(clamp((u - i - 0.04) / 0.36));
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
      U = Math.round(vh * 0.9);
      also.style.height = Math.round(vh + T * U) + 'px';
      W = wrap.clientWidth - parseFloat(getComputedStyle(wrap).paddingLeft) - parseFloat(getComputedStyle(wrap).paddingRight);
      GAP = Math.round(Math.max(48, window.innerWidth * 0.08));
      grid.style.gap = GAP + 'px';
      o.items.forEach(function (it) {
        it.card.style.width = W + 'px';
        if (it.xvEl) it.xvEl.style.setProperty('--xv-h', Math.round(Math.max(280, Math.min(it.h0 + 30, vh - 380))) + 'px');
      });
      requestAnimationFrame(fitColumns);
    }
    // the details column ends above the wood: beyond that it fades, and inspecting lets you scroll it
    function topIn(el, anc) { var y = 0; while (el && el !== anc) { y += el.offsetTop; el = el.offsetParent; } return el === anc ? y : -1; }
    function fitColumns() {
      if (mode !== 'run') return;
      var vh = window.innerHeight;
      o.items.forEach(function (it) {
        var t = topIn(it.colC, pin); if (t < 0) return;
        var mh = Math.max(240, Math.round(vh * 0.87 - t - 14));
        it.colC.style.maxHeight = mh + 'px';
        it.colC.classList.toggle('more', it.colC.scrollHeight > mh + 2);
      });
    }
    function toRun() {
      mode = 'run';
      also.classList.add('run'); also.classList.remove('stack');
      also.insertBefore(pin, wrap); pin.appendChild(wrap); pin.appendChild(bench);
      if (headEl) headEl.after(rail);
      o.items.forEach(function (it) {
        unfold(it, false); if (it.below) it.colC.appendChild(it.below);
        // a selection that opens a long note can make the column longer than the screen
        if (window.ResizeObserver && !it.cro) { it.cro = new ResizeObserver(function () { if (mode === 'run') requestAnimationFrame(fitColumns); }); it.cro.observe(it.colC.querySelector('.xv-info') || it.colC); }
      });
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
        it.colC.style.maxHeight = ''; it.colC.classList.remove('more');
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
      if (insp >= 0) uninspect();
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
        o.scrollToY(top + (i + 0.58) * U, now);
      } else {
        var it = o.items[i];
        if (it.xv) it.xv.explode(true);
        o.scrollToY(it.card.getBoundingClientRect().top + window.scrollY - 70, now);
      }
    }
    rail.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (insp >= 0) uninspect(); go(+b.getAttribute('data-i')); });
    // keyboard: tabbing into a station that is off to the side brings it in front
    grid.addEventListener('focusin', function (e) {
      if (mode !== 'run') return;
      var st = e.target.closest('.station'); if (!st) return;
      var i = +st.getAttribute('data-i'); if (i !== cur) go(i, true);
    });

    // ---------- inspecting one build ----------
    var insp = -1, lenis = o.lenis || null, nudgeT = 0;
    function progressNow() { var t = also.getBoundingClientRect().top + window.scrollY; return clamp((window.scrollY - t) / (T * U)) * T; }
    function inC(t) { return insp >= 0 && t && t.closest && t.closest('.station.inspect .st-c'); }
    function nudge() {
      var b = o.items[insp] && o.items[insp].ins; if (!b) return;
      clearTimeout(nudgeT); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge');
      nudgeT = setTimeout(function () { b.classList.remove('nudge'); }, 700);
    }
    function onWheel(e) { if (inC(e.target)) { e.stopPropagation(); return; } e.preventDefault(); e.stopPropagation(); nudge(); }
    function onTouch(e) { if (inC(e.target)) return; e.preventDefault(); }
    var SCROLL_KEYS = { ' ': 1, PageDown: 1, PageUp: 1, Home: 1, End: 1, ArrowDown: 1, ArrowUp: 1 };
    function onKey(e) {
      if (e.key === 'Escape') { uninspect(true); return; }
      if (!SCROLL_KEYS[e.key] || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target;
      if (inC(t)) return; // inside the details the keys scroll the column natively
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === ' ' && t && t.matches && t.matches('button, a, summary, [role="button"]')) return;
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && t && t.closest && t.closest('.xv-stage')) return; // the drawing turns with the arrows
      // the page is held: the keys read the details instead
      e.preventDefault();
      var C = o.items[insp].colC, pg = C.clientHeight * 0.85;
      var dy = { ' ': e.shiftKey ? -pg : pg, PageDown: pg, PageUp: -pg, ArrowDown: 60, ArrowUp: -60, Home: -1e6, End: 1e6 }[e.key];
      C.scrollBy({ top: dy, behavior: 'smooth' });
    }
    function onDocClick(e) {
      // jumping somewhere else on the page ends inspecting first, so the jump is never held
      var a = e.target.closest && e.target.closest('a[href^="#"], [data-go], .nav a, #drawer a');
      if (a && !(o.items[insp] && o.items[insp].card.contains(a))) uninspect();
    }
    function onFocusOut(e) {
      var it = o.items[insp], to = e.relatedTarget;
      if (it && to && !it.card.contains(to)) uninspect();
    }
    function lock() {
      window.addEventListener('wheel', onWheel, { capture: true, passive: false });
      window.addEventListener('touchmove', onTouch, { capture: true, passive: false });
      window.addEventListener('keydown', onKey, true);
      document.addEventListener('click', onDocClick, true);
      grid.addEventListener('focusout', onFocusOut);
    }
    function unlock() {
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('touchmove', onTouch, { capture: true });
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('click', onDocClick, true);
      grid.removeEventListener('focusout', onFocusOut);
    }
    function inspect(i, focusC) {
      if (mode !== 'run') return;
      if (insp === i) return;
      if (insp >= 0) uninspect();
      var it = o.items[i], top = also.getBoundingClientRect().top + window.scrollY, u = progressNow();
      // it has to be the build in front, held still: if the camera is moving or it has not come apart yet,
      // take it to the middle of its hold first
      var start = function () {
        insp = i;
        if (lenis) lenis.scrollTo(window.scrollY, { immediate: true, force: true }); // no momentum carried in
        also.classList.add('inspecting'); it.card.classList.add('inspect');
        var C = it.colC;
        C.setAttribute('data-lenis-prevent', ''); C.setAttribute('tabindex', '-1');
        C.setAttribute('role', 'region'); C.setAttribute('aria-label', 'Details of ' + it.name);
        it.ins.querySelector('.st-now').innerHTML = 'Inspecting <b>' + it.name + '</b>. The bench waits here; scroll this column to read every part.';
        lock();
        if (focusC) C.focus({ preventScroll: true });
      };
      if (u < i + 0.4 || u > i + 0.75 || Math.abs(plan(u) - i) > 0.002) {
        var y = top + (i + 0.58) * U;
        if (Math.abs(window.scrollY - y) < 4) start();
        else if (lenis) lenis.scrollTo(y, { duration: 0.55, force: true, onComplete: start });
        else { window.scrollTo({ top: y, behavior: 'instant' }); start(); }
      } else start();
    }
    function uninspect(back) {
      if (insp < 0) return;
      var it = o.items[insp], C = it.colC;
      unlock(); insp = -1;
      also.classList.remove('inspecting'); it.card.classList.remove('inspect');
      C.removeAttribute('data-lenis-prevent'); C.removeAttribute('tabindex'); C.removeAttribute('role'); C.removeAttribute('aria-label');
      it.ins.querySelector('.st-now').textContent = '';
      C.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      if (lenis) lenis.scrollTo(window.scrollY, { immediate: true, force: true });
      if (back) it.ins.querySelector('.st-in').focus({ preventScroll: true });
    }
    o.items.forEach(function (it, i) {
      it.ins.querySelector('.st-in').addEventListener('click', function () { inspect(i, true); });
      it.ins.querySelector('.st-out').addEventListener('click', function () { uninspect(true); });
      // picking a part of the build in front (in the drawing, a balloon, or the list) starts inspecting it
      var down = null;
      it.card.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; }, true);
      it.card.addEventListener('click', function (e) {
        if (mode !== 'run' || insp === i) return;
        if (!e.target.closest('.xv-part, .xv-tag, .xv-list button')) return;
        if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; // that was a drag to turn it
        setTimeout(function () { inspect(i, false); }, 0);
      }, true);
    });

    return { go: go, mode: function () { return mode; }, inspecting: function () { return insp; } };
  }
  window.FA = window.FA || {};
  FA.AlsoRun = { mount: mount };
})();
