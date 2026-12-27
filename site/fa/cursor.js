/* Field Alive: the cursor. The pointer is the room's light, so it gets a body: a small brass bulb exactly at the
   pointer, and a ring that follows with a little weight and changes shape to say what you can do there.
     plain page: a ring                      links: the ring grows; buttons: it frames the button
     text: a thin caret                      the hero's sentence: a block cursor on the letter, with that letter's byte
     drawings: a dashed ring (drag to turn)  form fields and embeds: the system cursor comes back
   FA.Cursor.mount({ read: [elements] }) returns null on touch screens and under reduced motion,
   where the system cursor stays. Everything here is aria-hidden and ignores the pointer. */
(function () {
  var LINK = 'a[href], button, [role="button"], summary, label[for], .obj, .monitor';
  var TEXT = 'p, li, h1, h2, h3, h4, blockquote, figcaption, dd, dt, td, th, pre';
  var NATIVE = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], iframe';
  var FRAME = '.btn, .nav .cta';

  function mk(c) { var d = document.createElement('div'); d.className = c; return d; }

  function mount(o) {
    o = o || {};
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    var reads = (o.read || []).filter(Boolean);
    var layer = mk('fa-cur is-hidden'), ring = mk('fa-cur-ring'), tag = mk('fa-cur-tag'), dot = mk('fa-cur-dot');
    layer.setAttribute('aria-hidden', 'true');
    tag.innerHTML = '<b></b><span></span>';
    // the outer box only moves; the bulb inside it scales, so a scale can never pull it off the pointer
    dot.appendChild(document.createElement('i'));
    layer.appendChild(ring); layer.appendChild(tag); layer.appendChild(dot);
    document.body.appendChild(layer);
    document.documentElement.classList.add('fa-cur-on');

    var P = { x: 0, y: 0 }, R = { x: 0, y: 0, w: 34, h: 34, r: 17 }, T = { x: 0, y: 0, w: 34, h: 34, r: 17 };
    var state = 'hidden', host = null, hostR = 0, seen = false, down = false, raf = 0, dirty = false;
    var idleT = 0, lastMove = 0, lastTag = '', lastT = null, darkCache = new WeakMap();

    function setState(s, el) {
      if (s !== state) { layer.classList.remove('is-' + state); layer.classList.add('is-' + s); state = s; }
      host = el || null;
    }
    // light or dark ground under the pointer, so the ring stays visible on the wood and dusk panels
    function dark(el) {
      for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
        if (darkCache.has(n)) return darkCache.get(n);
        var m = getComputedStyle(n).backgroundColor.match(/[\d.]+/g);
        if (m && (m.length < 4 || +m[3] >= 0.5)) {
          var d = (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255 < 0.42;
          darkCache.set(n, d); return d;
        }
      }
      return false;
    }
    // the letter under the pointer, measured from the real text
    function charAt(x, y, el) {
      var node, off;
      if (document.caretPositionFromPoint) { var cp = document.caretPositionFromPoint(x, y); if (!cp) return null; node = cp.offsetNode; off = cp.offset; }
      else if (document.caretRangeFromPoint) { var cr = document.caretRangeFromPoint(x, y); if (!cr) return null; node = cr.startContainer; off = cr.startOffset; }
      else return null;
      if (!node || node.nodeType !== 3 || !el.contains(node)) return null;
      var rg = document.createRange();
      for (var i = off - 1; i <= off; i++) {
        if (i < 0 || i >= node.data.length) continue;
        rg.setStart(node, i); rg.setEnd(node, i + 1);
        var r = rg.getClientRects()[0];
        if (r && r.width && x >= r.left - 1 && x <= r.right + 1 && y >= r.top - 3 && y <= r.bottom + 3)
          return { x: r.left, y: r.top, w: r.width, h: r.height, ch: node.data[i] };
      }
      return null;
    }
    function setTag(ch) {
      var shown = ch === ' ' ? '␣' : ch, hex = ch.charCodeAt(0).toString(16).toUpperCase();
      if (hex.length < 2) hex = '0' + hex;
      if (shown + hex === lastTag) return;
      lastTag = shown + hex; tag.firstChild.textContent = shown; tag.lastChild.textContent = hex;
    }
    function point(s) { if (down) s *= 0.8; T.x = P.x; T.y = P.y; T.w = s; T.h = s; T.r = s / 2; }
    function aim() {
      var r = host.getBoundingClientRect(), pad = 5;
      T.x = r.left + r.width / 2; T.y = r.top + r.height / 2;
      T.w = r.width + pad * 2; T.h = r.height + pad * 2; T.r = Math.min(T.h / 2, hostR + pad);
      if (down) { T.w -= 4; T.h -= 4; }
    }

    // what is under the pointer decides the shape
    function resolve() {
      var t = seen ? document.elementFromPoint(P.x, P.y) : null;
      if (!t || t.closest(NATIVE)) { setState('hidden'); return; }
      // a framed button is judged by the ground around it, not by its own fill
      var g = t.closest(FRAME); g = g ? g.parentElement : t;
      if (g !== lastT) { lastT = g; layer.classList.toggle('on-dark', dark(g)); }
      for (var i = 0; i < reads.length; i++) {
        if (!reads[i].contains(t)) continue;
        var c = charAt(P.x, P.y, reads[i]);
        if (c) {
          setState('read', reads[i]); setTag(c.ch);
          T.x = c.x + c.w / 2; T.y = c.y + c.h / 2; T.w = Math.max(5, c.w + 1); T.h = c.h; T.r = 2;
          return;
        }
      }
      var a = t.closest(LINK);
      if (a) {
        if (a.matches(FRAME)) {
          if (host !== a) hostR = parseFloat(getComputedStyle(a).borderTopLeftRadius) || 8;
          setState('frame', a); aim(); return;
        }
        setState('link', a); point(46); return;
      }
      if (t.closest('.xv-stage')) { setState('turn'); point(46); return; }
      var tx = t.closest(TEXT);
      if (tx) {
        var fs = parseFloat(getComputedStyle(t).fontSize) || 16;
        setState('text'); T.x = P.x; T.y = P.y; T.w = 2; T.h = Math.round(fs * 1.25); T.r = 1; return;
      }
      setState('ring'); point(34);
    }

    var W = {};
    function frame(now) {
      raf = 0;
      if (dirty) { dirty = false; resolve(); }
      else if (state === 'frame' && host) aim(); // the button is still easing toward the pointer
      var dt = 'translate(' + P.x + 'px,' + P.y + 'px)';
      if (dt !== W.d) { W.d = dt; dot.style.transform = dt; }
      var k = state === 'text' ? 0.55 : state === 'read' ? 0.38 : state === 'frame' ? 0.3 : 0.24, moving = false;
      for (var p in T) {
        var d = T[p] - R[p];
        if (Math.abs(d) > 0.15) { R[p] += d * k; moving = true; } else R[p] = T[p];
      }
      // only what changed is written: a ring that has arrived costs nothing
      var rw = R.w.toFixed(1) + 'px', rh = R.h.toFixed(1) + 'px', rr = R.r.toFixed(1) + 'px';
      var rt = 'translate(' + (R.x - R.w / 2).toFixed(1) + 'px,' + (R.y - R.h / 2).toFixed(1) + 'px)';
      if (rw !== W.w) { W.w = rw; ring.style.width = rw; }
      if (rh !== W.h) { W.h = rh; ring.style.height = rh; }
      if (rr !== W.r) { W.r = rr; ring.style.borderRadius = rr; }
      if (rt !== W.t) { W.t = rt; ring.style.transform = rt; }
      if (state === 'read') tag.style.transform = 'translate(' + R.x.toFixed(1) + 'px,' + (R.y - R.h / 2 - 7).toFixed(1) + 'px) translate(-50%,-100%)';
      if (moving || (state === 'frame' && now - lastMove < 600)) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      P.x = e.clientX; P.y = e.clientY; lastMove = performance.now();
      if (!seen) { seen = true; R.x = T.x = P.x; R.y = T.y = P.y; }
      dirty = true;
      // a caret resting on the hero's sentence blinks, like the one on the monitor
      layer.classList.remove('idle'); clearTimeout(idleT);
      idleT = setTimeout(function () { layer.classList.add('idle'); }, 700);
      kick();
    }, { passive: true });
    // the page scrolling under a still pointer: what is under it is looked at again every 120ms at most, and once
    // more when the scroll stops, not on every frame
    var scrollT = 0, scrollLast = 0;
    function rescan() { scrollT = 0; scrollLast = performance.now(); dirty = true; kick(); }
    window.addEventListener('scroll', function () {
      if (!seen || scrollT) return;
      scrollT = setTimeout(rescan, Math.max(0, 120 - (performance.now() - scrollLast)));
    }, { passive: true });
    window.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      down = true; layer.classList.add('down'); dirty = true; kick();
    }, true);
    window.addEventListener('pointerup', function () { down = false; layer.classList.remove('down'); dirty = true; kick(); }, true);
    document.addEventListener('pointerout', function (e) {
      if (!e.relatedTarget || e.relatedTarget.nodeName === 'IFRAME') { seen = false; setState('hidden'); }
    });
    window.addEventListener('blur', function () { seen = false; setState('hidden'); });
    return { layer: layer };
  }

  window.FA = window.FA || {};
  window.FA.Cursor = { mount: mount };
})();
