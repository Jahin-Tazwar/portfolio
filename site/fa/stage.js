/* Field Alive: how the panels in Work open, close and change, so no state just appears.
   - tabs(): the two sides of a flagship tray. A thumb slides between the tabs; the old side leaves the way
     it came, the new side comes in from the tab you pressed, and the tray's height eases between the two.
     Pressing back mid-change reverses it from wherever it is.
   - unfold(): a smaller build's tray grows out of its own card's column, top first, like a drawer pulled
     from under it, and closing folds it back into that column. A change of mind halfway carries on from
     the frame it reached.
   - drawers(): each flagship tray sits a little tucked under its close-up and comes out to full width as
     it reaches you. Only width scales, so nothing measured on the page moves.
   - fade(): a quick crossfade for a panel whose contents are swapped in place.
   Under reduced motion every change is an immediate swap or a short fade with no movement. */
(function () {
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function still() { return mq.matches || !Element.prototype.animate; }
  var OUT = 'cubic-bezier(0.23, 1, 0.32, 1)', DRAW = 'cubic-bezier(0.32, 0.72, 0, 1)', INOUT = 'cubic-bezier(0.65, 0, 0.35, 1)';

  // stop running animations where they are: their current values stay as inline style to start from
  function halt(list) {
    (list || []).forEach(function (a) { try { a.commitStyles(); } catch (e) { /* not rendered */ } a.cancel(); });
    return [];
  }
  function clear(el, props) { props.forEach(function (p) { el.style[p] = ''; }); }

  // ---------- the two sides of a tray ----------
  // st keeps what is moving: { anims, from, to, token }
  function tabs(stage, from, to, dir, st, done) {
    if (st.anims && st.anims.length && st.to === from && st.from === to) {
      // a change of mind before the last change finished: play it back from here
      st.anims.forEach(function (a) { a.reverse(); });
      st.from = from; st.to = to; st.dir = -st.dir;
      settle(stage, st, done);
      return;
    }
    if (st.anims && st.anims.length) { finish(stage, st); }
    if (still() || from.hidden) {
      from.hidden = true; to.hidden = false;
      if (!still() && to.animate) st.anims = [to.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' })];
      if (done) done();
      return;
    }
    var h0 = stage.getBoundingClientRect().height;
    // the side that leaves comes out of the flow, so the stage can measure the side that arrives
    from.style.position = 'absolute'; from.style.left = '0'; from.style.right = '0'; from.style.top = '0';
    to.hidden = false;
    var h1 = stage.getBoundingClientRect().height;
    stage.style.overflow = 'clip';
    var d = dir || 1;
    st.from = from; st.to = to; st.dir = d;
    st.anims = [
      from.animate([{ opacity: 1, transform: 'translateX(0)', filter: 'blur(0)' }, { opacity: 0, transform: 'translateX(' + (-28 * d) + 'px)', filter: 'blur(3px)' }],
        { duration: 220, easing: OUT, fill: 'both' }),
      to.animate([{ opacity: 0, transform: 'translateX(' + (36 * d) + 'px)', filter: 'blur(3px)' }, { opacity: 1, transform: 'translateX(0)', filter: 'blur(0)' }],
        { duration: 440, delay: 90, easing: OUT, fill: 'both' }),
      stage.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 460, easing: INOUT, fill: 'both' })
    ];
    settle(stage, st, done);
  }
  function settle(stage, st, done) {
    var token = st.token = (st.token || 0) + 1;
    Promise.all(st.anims.map(function (a) { return a.finished; })).then(function () {
      if (st.token !== token) return;
      finish(stage, st); if (done) done();
    }, function () { /* cancelled: whoever cancelled settles it */ });
  }
  function finish(stage, st) {
    st.token = (st.token || 0) + 1;
    (st.anims || []).forEach(function (a) { a.cancel(); });
    st.anims = [];
    if (st.from) { st.from.hidden = true; clear(st.from, ['position', 'left', 'right', 'top']); }
    if (st.to) { st.to.hidden = false; clear(st.to, ['position', 'left', 'right', 'top']); }
    clear(stage, ['overflow', 'height']);
  }

  // the thumb under the selected tab
  function thumb(list) {
    var t = list.querySelector('.fx-thumb');
    if (!t) { t = document.createElement('i'); t.className = 'fx-thumb'; t.setAttribute('aria-hidden', 'true'); list.insertBefore(t, list.firstChild); }
    function place(instant) {
      var b = list.querySelector('[aria-selected="true"]'); if (!b || !b.offsetWidth) return;
      if (instant) t.style.transition = 'none';
      t.style.width = b.offsetWidth + 'px'; t.style.transform = 'translateX(' + b.offsetLeft + 'px)';
      if (instant) { void t.offsetWidth; t.style.transition = ''; }
      list.classList.add('thumbed');
    }
    place(true);
    if (window.ResizeObserver) new ResizeObserver(function () { place(true); }).observe(list);
    return place;
  }

  // ---------- a tray that grows out of its card ----------
  // rec: { el (the tray), card, anims }; wrap: the box the trays share, which owns the page height
  var wrapAnim = null;
  function cardInset(rec) {
    var tr = rec.el.getBoundingClientRect(), cr = rec.card.getBoundingClientRect();
    return { l: Math.max(0, cr.left - tr.left), r: Math.max(0, tr.right - cr.right) };
  }
  function shut(rec) { var i = cardInset(rec); return 'inset(0px ' + i.r + 'px calc(100% - 2px) ' + i.l + 'px round 14px)'; }
  var OPEN = 'inset(0px 0px 0px 0px round 16px)';
  // from: the height the box had before anything in it changed (measured by the caller when it matters)
  function wrapTo(wrap, h1, ms, easing, from) {
    if (wrapAnim) { halt([wrapAnim]); wrapAnim = null; if (from == null) from = wrap.getBoundingClientRect().height; }
    var h0 = from != null ? from : wrap.getBoundingClientRect().height;
    if (Math.abs(h1 - h0) < 1) { clear(wrap, ['height']); return; }
    var a = wrap.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: ms, easing: easing, fill: 'forwards' });
    wrapAnim = a;
    a.finished.then(function () { if (wrapAnim === a) { a.cancel(); wrapAnim = null; clear(wrap, ['height']); } }, function () {});
  }
  function outer(el) { var cs = getComputedStyle(el); return el.getBoundingClientRect().height + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom); }

  function open(rec, wrap, from) {
    if (from == null) from = wrap.getBoundingClientRect().height;
    rec.anims = halt(rec.anims);
    var wasHidden = rec.el.hidden;
    rec.el.hidden = false;
    if (still()) { clear(rec.el, ['clipPath', 'transform', 'opacity']); if (wasHidden && rec.el.animate) rec.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); clear(wrap, ['height']); return; }
    var start = wasHidden ? shut(rec) : (rec.el.style.clipPath || OPEN);
    var y0 = wasHidden ? 'translateY(-10px)' : (rec.el.style.transform || 'none');
    wrapTo(wrap, outer(rec.el), 560, DRAW, from);
    rec.anims = [rec.el.animate([{ clipPath: start, transform: y0 }, { clipPath: OPEN, transform: 'none' }], { duration: 620, easing: DRAW, fill: 'forwards' })];
    rec.anims[0].finished.then(function () { clear(rec.el, ['clipPath', 'transform']); if (rec.anims[0]) rec.anims[0].cancel(); rec.anims = []; }, function () {});
  }
  // nextH: the height the shared box ends at (0 when nothing else opens)
  function close(rec, wrap, nextH, after) {
    rec.anims = halt(rec.anims);
    if (rec.el.hidden) { if (after) after(); return; }
    if (still()) { rec.el.hidden = true; clear(rec.el, ['clipPath', 'transform', 'opacity']); if (after) after(); return; }
    var from = rec.el.style.clipPath || OPEN, h0 = wrap.getBoundingClientRect().height;
    // the closing tray stays in the shared cell but must not hold the box open while it folds
    rec.el.style.position = 'absolute'; rec.el.style.left = '0'; rec.el.style.right = '0'; rec.el.style.top = '0';
    if (nextH != null) wrapTo(wrap, nextH, 380, INOUT, h0);
    var a = rec.el.animate([{ clipPath: from, transform: rec.el.style.transform || 'none' }, { clipPath: shut(rec), transform: 'translateY(-8px)' }], { duration: 380, easing: INOUT, fill: 'forwards' });
    rec.anims = [a];
    a.finished.then(function () {
      if (rec.anims[0] !== a) return;
      rec.el.hidden = true; a.cancel(); rec.anims = [];
      clear(rec.el, ['clipPath', 'transform', 'position', 'left', 'right', 'top']);
      if (after) after();
    }, function () { clear(rec.el, ['position', 'left', 'right', 'top']); });
  }

  // put a tray away at once, with the box it shared (used when the change happens off the screen)
  function hide(rec, wrap) {
    rec.anims = halt(rec.anims);
    if (wrapAnim) { wrapAnim.cancel(); wrapAnim = null; }
    rec.el.hidden = true;
    clear(rec.el, ['clipPath', 'transform', 'opacity', 'position', 'left', 'right', 'top']);
    clear(wrap, ['height']);
  }

  // ---------- flagship trays come out from under their close-ups ----------
  function drawers(els) {
    if (still() || !els.length) return;
    var on = [], queued = false;
    function frame() {
      queued = false;
      var vh = (window.FA && FA.vh ? FA.vh() : window.innerHeight), small = window.innerWidth < 720;
      on.forEach(function (el) {
        var top = el.getBoundingClientRect().top;
        var p = Math.max(0, Math.min(1, (vh - top) / (vh * 0.6)));
        var e = 1 - Math.pow(1 - p, 3);
        el.style.scale = p >= 1 ? '' : ((small ? 0.975 : 0.94) + (small ? 0.025 : 0.06) * e) + ' 1';
        el.classList.toggle('pulled', p >= 1);
      });
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
    if (!window.IntersectionObserver) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var i = on.indexOf(e.target);
        if (e.isIntersecting && i < 0) on.push(e.target);
        if (!e.isIntersecting && i >= 0) { on.splice(i, 1); e.target.style.scale = ''; e.target.classList.add('pulled'); }
      });
      queue();
    }, { rootMargin: '10% 0px 10% 0px' });
    els.forEach(function (el) { el.classList.add('drawer-tray'); io.observe(el); });
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
  }

  // ---------- a panel whose contents are swapped in place ----------
  function fade(el, change) {
    if (still()) { change(); return; }
    if (el._fade) el._fade.cancel();
    var out = el.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(2px)' }], { duration: 130, easing: 'ease-out', fill: 'forwards' });
    el._fade = out;
    out.finished.then(function () {
      if (el._fade !== out) return;
      change(); out.cancel();
      el._fade = el.animate([{ opacity: 0, transform: 'translateY(6px)', filter: 'blur(2px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 260, easing: OUT });
    }, function () {});
  }

  window.FA = window.FA || {};
  window.FA.Stage = { tabs: tabs, thumb: thumb, open: open, close: close, hide: hide, outer: outer, drawers: drawers, fade: fade, still: still };
})();
