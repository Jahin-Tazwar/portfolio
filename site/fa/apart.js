/* Field Alive: the hero comes apart.
   "When something is a black box, I open it": press and hold on an empty part of the hero and the page does it to
   itself. The room and the words separate in depth like the exploded drawings in Work, the two stacks turn with
   the mouse, and every part shows the tag it really is. Let go and it all springs back together.
   It writes only the separate `rotate` (on the scene and the words) and `translate` (on the parts) properties, so
   it adds to the dive, the parallax and the thrown keycaps instead of taking their transforms. Labels are placed
   once, when it opens, and travel in the same planes as their parts, so nothing is measured while it moves.
   Wide screens with a mouse only (the same screens that get the dive); not mounted under reduced motion.
   FA.Apart.mount({ pin, stage, words, objs }) -> { open, close } or null. */
(function () {
  var HOLD = 260, SLOP = 5, TILT = 12;
  var BASE = { scene: [14, -24], words: [8, 24] };          // pitch, yaw in degrees when fully open
  var OPEN = { k: 150, c: 22 }, SHUT = { k: 210, c: 19 };   // springs: stiffness, damping
  var ROOT = document.documentElement;

  function mount(o) {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (reduce || !fine || !(window.FA && FA.Dive && FA.Dive.on)) return null;
    var pin = o.pin, stage = o.stage, words = o.words, scene = stage && stage.querySelector('.scene');
    if (!pin || !scene || !words) return null;
    var orbit = scene.querySelector('.orbit'), objs = o.objs || [];
    function layerOf(sel) { var e = scene.querySelector(sel); while (e && e.parentNode !== scene) e = e.parentNode; return e; }

    // every part: the element that moves, how far it comes out, the root it lives in, and its label
    var parts = [], roots = [];
    function part(el, z, root, label, at, side) { if (el) parts.push({ el: el, z: z, root: root, label: label, at: at || el, side: side, x: 0, v: 0, t: 0, from: 0, w: '' }); }
    var rs = { el: scene, base: BASE.scene, x: 0, v: 0, t: 0, from: 0, w: '' }, rw = { el: words, base: BASE.words, x: 0, v: 0, t: 0, from: 0, w: '' };
    roots.push(rs, rw);
    part(layerOf('.window'), -170, rs, 'div.window', scene.querySelector('.window'));
    part(layerOf('.desk'), -90, rs, 'div.desk', scene.querySelector('.desk'), 'l');   // its top edge hides behind the keycaps, its bottom is near the fold
    part(layerOf('.monitor'), 30, rs, 'button.monitor', scene.querySelector('.monitor .screen'));
    part(orbit, 80, rs, 'button.obj \u00d7' + objs.length, objs[0]);
    objs.forEach(function (b, i) { part(b, [0, 34, 62][i % 3], rs, null); });
    var depth = { 'name': 130, 'role': 88, 'lede': 54, 'plain': 18, 'hero-cta': -16, 'hero-links': -46 };
    [].forEach.call(words.children, function (c) {
      var key = c.id === 'heroName' ? 'name' : (c.className || '').split(' ')[0];
      if (!(key in depth)) return;
      part(c, depth[key], rw, c.tagName.toLowerCase() + (c.id ? '#' + c.id : '.' + c.className.split(' ')[0]));
    });
    var anim = parts.concat(roots);

    var opened = false, raf = 0, last = 0, tags = [];
    var mx = 0, my = 0, tx = 0, ty = 0, tilt = '';

    function build() {
      tags.forEach(function (t) { t.box.remove(); }); tags = [];
      roots.forEach(function (r) {
        var box = document.createElement('div'); box.className = 'xo-tags'; box.setAttribute('aria-hidden', 'true');
        var rr = r.el.getBoundingClientRect(), n = 0;
        parts.forEach(function (p) {
          if (p.root !== r || !p.label || !p.at) return;
          var b = p.at.getBoundingClientRect();
          // the tag outlines the part's real box, the way devtools would; the words are named in the gap on
          // their right, the room's parts above their corner
          var t = document.createElement('i'); t.className = 'xo-tag ' + (p.side || (r === rw ? 'r' : 'u'));
          t.style.left = (b.left - rr.left).toFixed(1) + 'px'; t.style.top = (b.top - rr.top).toFixed(1) + 'px';
          t.style.width = b.width.toFixed(1) + 'px'; t.style.height = b.height.toFixed(1) + 'px';
          t.style.setProperty('--d', (120 + n++ * 45) + 'ms');
          var c = document.createElement('b'); c.textContent = p.label; t.appendChild(c);
          box.appendChild(t); p.tag = t;
        });
        r.el.appendChild(box); tags.push({ box: box });
      });
    }

    function open() {
      if (opened || ROOT.classList.contains('fa-intro') || (window.scrollY || 0) > 40) return;
      opened = true;
      var sel = window.getSelection && window.getSelection(); if (sel && sel.removeAllRanges) sel.removeAllRanges();
      var fresh = !ROOT.classList.contains('xo');
      if (fresh) { build(); ROOT.classList.add('xo'); }
      ROOT.classList.add('xo-open');
      var now = performance.now();
      // the far parts leave first, so the room opens from the back; the words fan from the name down
      parts.forEach(function (p, i) { p.t = 1; p.from = now + (p.root === rs ? Math.max(0, 170 + p.z) * 0.35 : i * 14); });
      roots.forEach(function (r) { r.t = 1; r.from = now; });
      setTimeout(function () { if (opened) ROOT.classList.add('xo-lab'); }, 160);
      kick();
      hint.hide(true);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', close); window.addEventListener('pointercancel', close);
      window.addEventListener('blur', close); window.addEventListener('keydown', onKey);
      window.addEventListener('scroll', close, { passive: true });
      document.addEventListener('selectstart', noSel);
    }
    function close() {
      if (!opened) return;
      opened = false;
      ROOT.classList.remove('xo-open', 'xo-lab');
      var now = performance.now();
      anim.forEach(function (p) { p.t = 0; p.from = now; });   // everything goes home at once
      tx = 0; ty = 0;
      kick();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', close); window.removeEventListener('pointercancel', close);
      window.removeEventListener('blur', close); window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', close);
      document.removeEventListener('selectstart', noSel);
    }
    function noSel(e) { e.preventDefault(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    function onMove(e) {
      var r = pin.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      kick();
    }

    // rotateX(a) then rotateY(b) as the single axis and angle the `rotate` property takes
    function axis(a, b) {
      var ha = a * Math.PI / 360, hb = b * Math.PI / 360;
      var x = Math.sin(ha) * Math.cos(hb), y = Math.cos(ha) * Math.sin(hb), z = Math.sin(ha) * Math.sin(hb), w = Math.cos(ha) * Math.cos(hb);
      var ang = 2 * Math.acos(Math.max(-1, Math.min(1, w))) * 180 / Math.PI;
      if (ang < 0.01) return '';
      return x.toFixed(4) + ' ' + y.toFixed(4) + ' ' + z.toFixed(4) + ' ' + ang.toFixed(2) + 'deg';
    }
    function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function frame(now) {
      raf = 0;
      var dt = Math.min(0.034, (now - last) / 1000); last = now;
      var moving = false;
      anim.forEach(function (p) {
        if (now < p.from) { moving = true; return; }
        var s = p.t ? OPEN : SHUT, a = s.k * (p.t - p.x) - s.c * p.v;
        p.v += a * dt; p.x += p.v * dt;
        // a part seats on its slot and stops: swinging past flat would put the back of the room in front
        if (!p.t && p.z !== undefined && p.x < 0) { p.x = 0; p.v = 0; }
        if (Math.abs(p.t - p.x) < 0.001 && Math.abs(p.v) < 0.01) { p.x = p.t; p.v = 0; } else moving = true;
      });
      mx += (tx - mx) * 0.12; my += (ty - my) * 0.12;
      if (Math.abs(tx - mx) > 0.002 || Math.abs(ty - my) > 0.002) moving = true;
      parts.forEach(function (p) {
        var v = p.x ? '0 0 ' + (p.z * p.x).toFixed(1) + 'px' : '';
        if (v !== p.w) { p.w = v; p.el.style.translate = v; if (p.tag) p.tag.style.translate = v; }
      });
      roots.forEach(function (r) {
        var v = r.x ? axis(r.x * (r.base[0] - my * TILT), r.x * (r.base[1] + mx * TILT)) : '';
        if (v !== r.w) { r.w = v; r.el.style.rotate = v; }
      });
      if (moving) { raf = requestAnimationFrame(frame); return; }
      if (!opened && parts.every(function (p) { return !p.x; })) done();
    }
    function done() {
      ROOT.classList.remove('xo');
      tags.forEach(function (t) { t.box.remove(); }); tags = [];
      parts.forEach(function (p) { p.tag = null; });
    }

    // ---------- the press ----------
    var NOT = 'a, button, input, textarea, select, label, summary, .obj, .monitor, [data-mag], .nav, .lamp';
    var hold = 0, sx = 0, sy = 0;
    function cancel() { clearTimeout(hold); hold = 0; window.removeEventListener('pointermove', slop); window.removeEventListener('pointerup', cancel); }
    function slop(e) { if (Math.abs(e.clientX - sx) > SLOP || Math.abs(e.clientY - sy) > SLOP) cancel(); }
    pin.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.pointerType === 'touch' || opened) return;
      if (e.target.closest && e.target.closest(NOT)) return;
      if (ROOT.classList.contains('fa-intro') || (window.scrollY || 0) > 40) return;
      sx = e.clientX; sy = e.clientY;
      window.addEventListener('pointermove', slop); window.addEventListener('pointerup', cancel);
      hold = setTimeout(function () { cancel(); open(); onMove(e); }, HOLD);
    });

    // ---------- the hint: once per visit, after the pointer rests on empty hero space ----------
    var hint = (function () {
      var KEY = 'fa-apart-hint', el = null, rest = 0, off = 0, hx = 0, hy = 0;
      var seen = false; try { seen = !!sessionStorage.getItem(KEY); } catch (e) {}
      function hide(forever) { clearTimeout(rest); if (el) el.classList.remove('on'); if (forever) stop(); }
      function stop() { seen = true; pin.removeEventListener('pointermove', move); pin.removeEventListener('pointerleave', leave); }
      function show() {
        if (opened || ROOT.classList.contains('fa-intro') || (window.scrollY || 0) > 40) return;
        if (!el) { el = document.createElement('div'); el.className = 'xo-hint'; el.setAttribute('aria-hidden', 'true'); el.textContent = 'hold to open'; document.body.appendChild(el); }
        el.style.left = (hx + 18) + 'px'; el.style.top = (hy + 20) + 'px';
        requestAnimationFrame(function () { el.classList.add('on'); });
        try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
        clearTimeout(off); off = setTimeout(function () { hide(true); }, 2600);
      }
      function move(e) {
        if (el && el.classList.contains('on')) { if (Math.abs(e.clientX - hx) + Math.abs(e.clientY - hy) > 40) hide(true); return; }
        clearTimeout(rest);
        if (seen || (e.target.closest && e.target.closest(NOT))) return;
        hx = e.clientX; hy = e.clientY;
        rest = setTimeout(show, 1200);
      }
      function leave() { clearTimeout(rest); if (el && el.classList.contains('on')) hide(true); }
      if (!seen) { pin.addEventListener('pointermove', move); pin.addEventListener('pointerleave', leave); }
      return { hide: hide };
    })();

    return { open: open, close: close };
  }

  window.FA = window.FA || {};
  FA.Apart = { mount: mount };
})();
