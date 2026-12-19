/* Field Alive: the desk lamp.
   A two-joint arm on springs. The shade turns to face the pointer; grab the shade and the arm follows
   it (two-link IK), and the shade keeps facing where it faced, like a real lamp. The light is a cone
   (a conic gradient, softened by a radial falloff), and the same cone is the mask that shows the notes
   written on the wall. A note counts as found after the light rests on it for a moment; found notes
   stay on the wall in faint pencil. The lamp starts off and is switched on by the page's signal, or
   by its switch. Keyboard: the shade is a button; arrows aim and raise, Enter switches the lamp. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var S = [118, 350], L1 = 150, L2 = 128, HALF = 25, RANGE = 560;
  var REST = { a1: -64, a2: -6, th: 128 };

  function rad(d) { return d * Math.PI / 180; }
  function deg(r) { return r * 180 / Math.PI; }
  function wrapA(a) { while (a > 180) a -= 360; while (a < -180) a += 360; return a; }

  function mount(o) {
    var wrap = o.wrap, room = o.room, notes = o.notes || [], reduce = !!o.reduce, touch = !!o.touch;
    wrap.classList.add('lamp3');
    wrap.innerHTML =
      '<div class="lamp-wall" aria-hidden="true">'
      + '<div class="lamp-trace">' + notes.map(function (n) { return '<span style="left:' + n.x + '%;top:' + n.y + '%">' + n.t + '</span>'; }).join('') + '</div>'
      + '<div class="lamp-lit">' + notes.map(function (n) { return '<span style="left:' + n.x + '%;top:' + n.y + '%">' + n.t + '</span>'; }).join('') + '</div>'
      + '</div>'
      + '<svg class="lamp-svg" viewBox="0 0 360 400" preserveAspectRatio="xMidYMax meet" aria-hidden="true">'
      + '<ellipse class="l-pool" cx="118" cy="388" rx="70" ry="11"/>'
      + '<ellipse cx="118" cy="386" rx="62" ry="11" fill="var(--wood)"/>'
      + '<rect x="106" y="342" width="24" height="44" rx="6" fill="var(--wood-hi)"/>'
      + '<line class="l-arm1" stroke="var(--wood-hi)" stroke-width="11" stroke-linecap="round"/>'
      + '<line class="l-arm2" stroke="var(--wood-hi)" stroke-width="10" stroke-linecap="round"/>'
      + '<circle class="l-j0" r="8" fill="var(--wood)"/><circle class="l-j1" r="7.5" fill="var(--wood)"/>'
      + '<g class="l-head"><path d="M-17 -9 L15 -22 L15 22 L-17 9 Z" fill="var(--wood-hi)"/><path class="l-rim" d="M15 -21 L15 21" stroke-width="3"/><circle class="l-bulb" cx="9" cy="0" r="6.5"/><circle r="6" fill="var(--wood)"/></g>'
      + '</svg>'
      + '<button type="button" class="lamp-grab" aria-label="Desk lamp. Arrow keys aim it, Enter switches it on or off"></button>'
      + '<button type="button" class="lamp-switch" aria-pressed="false"><span class="sr">Lamp switch</span></button>'
      + '<p class="lamp-count" aria-live="polite"></p>';

    var svg = wrap.querySelector('.lamp-svg'), head = svg.querySelector('.l-head');
    var arm1 = svg.querySelector('.l-arm1'), arm2 = svg.querySelector('.l-arm2'), j0 = svg.querySelector('.l-j0'), j1 = svg.querySelector('.l-j1');
    var grab = wrap.querySelector('.lamp-grab'), sw = wrap.querySelector('.lamp-switch'), count = wrap.querySelector('.lamp-count');
    var lit = [].slice.call(wrap.querySelectorAll('.lamp-lit span')), trace = [].slice.call(wrap.querySelectorAll('.lamp-trace span'));
    j0.setAttribute('cx', S[0]); j0.setAttribute('cy', S[1]);

    var st = { a1: REST.a1, a2: REST.a2, th: REST.th, v1: 0, v2: 0, vt: 0 };
    var tg = { a1: REST.a1, a2: REST.a2, th: REST.th };
    var on = false, dragging = false, raf = 0, last = 0, seen = false, ptr = null;
    var dwell = notes.map(function () { return 0; }), found = notes.map(function () { return false; }), nFound = 0;

    function joints() {
      var E = [S[0] + L1 * Math.cos(rad(st.a1)), S[1] + L1 * Math.sin(rad(st.a1))];
      var H = [E[0] + L2 * Math.cos(rad(st.a2)), E[1] + L2 * Math.sin(rad(st.a2))];
      return { E: E, H: H };
    }
    function toSvg(x, y) {
      var m = svg.getScreenCTM(); if (!m) return [0, 0];
      var p = svg.createSVGPoint(); p.x = x; p.y = y; p = p.matrixTransform(m.inverse()); return [p.x, p.y];
    }
    function toScreen(x, y) {
      var m = svg.getScreenCTM(); if (!m) return [0, 0];
      var p = svg.createSVGPoint(); p.x = x; p.y = y; p = p.matrixTransform(m); return [p.x, p.y];
    }

    // ---------- inverse kinematics: put the shade at T, elbow up ----------
    function solve(T) {
      var dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy);
      d = Math.max(60, Math.min(L1 + L2 - 4, d));
      var base = Math.atan2(dy, dx), k = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
      var best = null;
      [base - k, base + k].forEach(function (a) {
        var E = [S[0] + L1 * Math.cos(a), S[1] + L1 * Math.sin(a)];
        if (!best || E[1] < best.E[1]) best = { a: a, E: E };
      });
      var Tc = [S[0] + dx / (Math.hypot(dx, dy) || 1) * d, S[1] + dy / (Math.hypot(dx, dy) || 1) * d];
      tg.a1 = deg(best.a); tg.a2 = deg(Math.atan2(Tc[1] - best.E[1], Tc[0] - best.E[0]));
      tg.a1 = Math.max(-150, Math.min(-25, tg.a1));
    }
    function aimAt(x, y) {
      var J = joints(), H = toScreen(J.H[0], J.H[1]);
      var a = deg(Math.atan2(y - H[1], x - H[0]));
      // the shade turns to wherever you point, including up at the wall above it, and always the short way round
      tg.th = st.th + wrapA(a - st.th);
    }

    // ---------- render ----------
    var notePos = [];
    // the room's light is a full-section layer: only touch it when a value really changes
    function setv(el, k, v) { var c = el._lv || (el._lv = {}); if (c[k] !== v) { c[k] = v; el.style.setProperty(k, v); } }
    function measure() {
      // keep every note whole on the wall, however narrow the wall is
      var W = wrap.clientWidth;
      lit.forEach(function (n, i) {
        var half = n.offsetWidth / 2, x = Math.max(half + 2, Math.min(W - half - 2, notes[i].x / 100 * W));
        n.style.left = trace[i].style.left = x.toFixed(1) + 'px';
      });
      var rr = room.getBoundingClientRect();
      notePos = lit.map(function (n) { var r = n.getBoundingClientRect(); return [r.left + r.width / 2 - rr.left, r.top + r.height / 2 - rr.top]; });
    }
    function render(dt) {
      var J = joints();
      arm1.setAttribute('x1', S[0]); arm1.setAttribute('y1', S[1]); arm1.setAttribute('x2', J.E[0].toFixed(1)); arm1.setAttribute('y2', J.E[1].toFixed(1));
      arm2.setAttribute('x1', J.E[0].toFixed(1)); arm2.setAttribute('y1', J.E[1].toFixed(1)); arm2.setAttribute('x2', J.H[0].toFixed(1)); arm2.setAttribute('y2', J.H[1].toFixed(1));
      j1.setAttribute('cx', J.E[0].toFixed(1)); j1.setAttribute('cy', J.E[1].toFixed(1));
      head.setAttribute('transform', 'translate(' + J.H[0].toFixed(1) + ' ' + J.H[1].toFixed(1) + ') rotate(' + st.th.toFixed(2) + ')');
      // where the light leaves the shade, in the room's coordinates
      var bx = J.H[0] + 15 * Math.cos(rad(st.th)), by = J.H[1] + 15 * Math.sin(rad(st.th));
      var sc = toScreen(bx, by), rr = room.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
      var rx = sc[0] - rr.left, ry = sc[1] - rr.top;
      setv(room, '--bx', rx.toFixed(1) + 'px'); setv(room, '--by', ry.toFixed(1) + 'px');
      setv(room, '--ba', (st.th + 90 - HALF).toFixed(2) + 'deg');
      setv(wrap, '--bx', (sc[0] - wr.left).toFixed(1) + 'px'); setv(wrap, '--by', (sc[1] - wr.top).toFixed(1) + 'px');
      setv(wrap, '--ba', (st.th + 90 - HALF).toFixed(2) + 'deg');
      var hs = toScreen(J.H[0], J.H[1]);
      grab.style.transform = 'translate(' + (hs[0] - wr.left - 24).toFixed(1) + 'px,' + (hs[1] - wr.top - 24).toFixed(1) + 'px)';
      // the switch sits on the lamp's base
      var bs = toScreen(S[0], 366);
      sw.style.transform = 'translate(' + (bs[0] - wr.left - 14).toFixed(1) + 'px,' + (bs[1] - wr.top - 14).toFixed(1) + 'px)';
      if (on && dt) discover(rx, ry, dt);
    }
    function discover(bx, by, dt) {
      for (var i = 0; i < notePos.length; i++) {
        if (found[i]) continue;
        var dx = notePos[i][0] - bx, dy = notePos[i][1] - by, d = Math.hypot(dx, dy);
        var off = Math.abs(wrapA(deg(Math.atan2(dy, dx)) - st.th));
        if (d < RANGE * 0.78 && off < HALF * 0.75) { dwell[i] += dt; if (dwell[i] > 0.45) markFound(i); }
        else dwell[i] = Math.max(0, dwell[i] - dt);
      }
    }
    function say(text) {
      count.textContent = text;
      count.classList.remove('tick'); void count.offsetWidth; count.classList.add('tick');
    }
    function markFound(i) {
      found[i] = true; nFound++;
      trace[i].classList.add('found');
      if (nFound < notes.length) { say(nFound + ' of ' + notes.length + ' notes found'); return; }
      // the whole wall: every note comes up at once, and the bulb answers
      say('All ' + notes.length + ' found. You read the whole wall.');
      wrap.classList.add('complete');
      if (!reduce) { room.classList.remove('lamp-warm'); void room.offsetWidth; room.classList.add('lamp-warm'); setTimeout(function () { room.classList.remove('lamp-warm'); }, 700); }
    }

    // ---------- springs ----------
    function step(now) {
      raf = 0;
      var dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016); last = now;
      if (reduce) { st.a1 = tg.a1; st.a2 = tg.a2; st.th = tg.th; render(dt); return; }
      function sp(x, v, t, k, c) { var a = k * (t - x) - c * v; v += a * dt; return [x + v * dt, v]; }
      var r1 = sp(st.a1, st.v1, tg.a1, 95, 12), r2 = sp(st.a2, st.v2, tg.a2, 110, 13), rt = sp(st.th, st.vt, tg.th, 150, 17);
      st.a1 = r1[0]; st.v1 = r1[1]; st.a2 = r2[0]; st.v2 = r2[1]; st.th = rt[0]; st.vt = rt[1];
      render(dt);
      var moving = Math.abs(tg.a1 - st.a1) + Math.abs(tg.a2 - st.a2) + Math.abs(tg.th - st.th) > 0.05 || Math.abs(st.v1) + Math.abs(st.v2) + Math.abs(st.vt) > 0.05;
      // keep ticking while the light is resting on a note that is not found yet, so the dwell can finish
      var resting = on && dwell.some(function (d, i) { return d > 0 && !found[i]; });
      if ((moving || resting) && seen) raf = requestAnimationFrame(step); else last = 0;
    }
    function kick() { if (!raf && seen) raf = requestAnimationFrame(step); }

    // ---------- power ----------
    function setOn(v, flicker) {
      on = v; wrap.classList.toggle('on', on); room.classList.toggle('lamp-on', on);
      sw.setAttribute('aria-pressed', String(on));
      // the first time it comes on, say what the wall is for
      if (on && !nFound && !count.textContent) count.textContent = notes.length + ' notes on this wall. ' + (touch ? 'Tap the wall to aim the light.' : 'Point to aim the light.');
      if (on && flicker && !reduce) { room.classList.add('lamp-warm'); setTimeout(function () { room.classList.remove('lamp-warm'); }, 700); }
      measure(); kick();
    }
    sw.addEventListener('click', function () { setOn(!on, true); });

    // ---------- pointer ----------
    var handT = -1e9; // never aimed by hand yet: the scroll may lead from the first frame
    function hand() { handT = performance.now(); }
    room.addEventListener('pointermove', function (e) {
      ptr = [e.clientX, e.clientY];
      if (e.pointerType === 'mouse' || dragging) hand();
      if (dragging) { solve(toSvg(e.clientX, e.clientY)); }
      else if (e.pointerType === 'mouse') { aimAt(e.clientX, e.clientY); tg.a1 = REST.a1 + Math.max(-9, Math.min(9, (e.clientX - room.getBoundingClientRect().left - room.clientWidth * 0.6) / 40)); }
      kick();
    }, { passive: true });
    room.addEventListener('pointerleave', function () { ptr = null; kick(); });
    grab.addEventListener('pointerdown', function (e) {
      dragging = true; hand(); grab.setPointerCapture(e.pointerId); wrap.classList.add('grabbing'); e.preventDefault();
    });
    grab.addEventListener('pointermove', function (e) { if (dragging) { solve(toSvg(e.clientX, e.clientY)); kick(); } });
    function drop() { if (!dragging) return; dragging = false; wrap.classList.remove('grabbing'); }
    grab.addEventListener('pointerup', drop); grab.addEventListener('pointercancel', drop);
    // on a touch screen a tap on the wall points the light there
    if (touch) wrap.addEventListener('click', function (e) { if (e.target === sw || e.target === grab) return; hand(); aimAt(e.clientX, e.clientY); kick(); });

    // ---------- keyboard ----------
    grab.addEventListener('keydown', function (e) {
      var k = e.key, used = true;
      if (k === 'ArrowLeft') tg.th += 8;
      else if (k === 'ArrowRight') tg.th -= 8;
      else if (k === 'ArrowUp') tg.a1 = Math.max(-140, tg.a1 - 6);
      else if (k === 'ArrowDown') tg.a1 = Math.min(-30, tg.a1 + 6);
      else if (k === 'Enter' || k === ' ') setOn(!on, true);
      else used = false;
      if (used) { e.preventDefault(); hand(); kick(); }
    });

    // ---------- only work while the room is on screen ----------
    if (window.IntersectionObserver) new IntersectionObserver(function (es) {
      seen = es[0].isIntersecting; if (seen) { measure(); kick(); }
    }, { rootMargin: '120px 0px' }).observe(room); else seen = true;
    window.addEventListener('resize', function () { measure(); kick(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

    seen = true; render(0); seen = false;
    if (reduce) setOn(true);
    // ---------- scroll: the light reads the wall as you scroll past it ----------
    // f, 0..1, is how far through the room the page has scrolled. The shade turns from note to note in
    // order down the wall (scrolling down reads down), resting on each one for a while (the plateau), so a steady scroll finds them in
    // turn. Pointing, dragging, tapping or a key takes the lamp back by hand for a few seconds.
    function sweep(f) {
      if (dragging || performance.now() - handT < 3500 || f <= 0 || f >= 1) return;
      if (!notePos.length) measure();
      var n = notePos.length; if (!n) return;
      if (!on) setOn(true, true);
      var order = notePos.map(function (p, i) { return i; }).sort(function (a, b) { return notePos[a][1] - notePos[b][1]; });
      var t = f * (n - 1 + 0.6) - 0.3, i = Math.max(0, Math.min(n - 1, Math.floor(t))), u = Math.max(0, Math.min(1, t - i));
      u = Math.max(0, Math.min(1, (u - 0.3) / 0.4)); u = u * u * (3 - 2 * u);
      var A = notePos[order[i]], B = notePos[order[Math.min(n - 1, i + 1)]], rr = room.getBoundingClientRect();
      aimAt(rr.left + A[0] + (B[0] - A[0]) * u, rr.top + A[1] + (B[1] - A[1]) * u);
      kick();
    }
    return { on: function () { if (!on) setOn(true, true); }, sweep: sweep };
  }

  window.FA = window.FA || {};
  window.FA.Lamp = { mount: mount };
})();
