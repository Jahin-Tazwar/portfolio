/* Field Alive: exploded-view engine.
   FA.Exploded.mount(host, project, { reduce, touch }) draws project.view (see fa/projects.js) as a
   CSS 3D drawing that starts assembled and explodes on request. The stage is a focusable group
   (Enter takes it apart, arrows turn it); the 3D DOM inside is aria-hidden, the numbered parts list
   is the accessible path, and the notes panel announces the selected part. */
(function () {
  var uid = 0;
  var YAW = -32, PITCH = 56, YAW_RANGE = 35, PITCH_MIN = 40, PITCH_MAX = 72;

  function esc(s) { return String(s).replace(/[<>&"]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]; }); }
  function strip(s) { return String(s).replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); }

  // five faces of a box whose footprint is centred on (ox, oy), base at z = 0
  function boxFaces(w, d, h, ox, oy, top, front) {
    ox = ox || 0; oy = oy || 0;
    function f(cls, l, t, fw, fh, tf, origin, inner) {
      return '<div class="xv-f ' + cls + '" style="left:' + l + 'px;top:' + t + 'px;width:' + fw + 'px;height:' + fh + 'px;transform-origin:' + origin + ';transform:' + tf + '">' + (inner || '') + '</div>';
    }
    return f('t', ox - w / 2, oy - d / 2, w, d, 'translateZ(' + h + 'px)', '50% 50%', top)
      + f('s', ox - w / 2, oy + d / 2 - h, w, h, 'rotateX(-90deg)', '50% 100%', front)
      + f('n', ox - w / 2, oy - d / 2, w, h, 'rotateX(90deg)', '50% 0')
      + f('e', ox + w / 2 - h, oy - d / 2, h, d, 'rotateY(90deg)', '100% 50%')
      + f('w', ox - w / 2, oy - d / 2, h, d, 'rotateY(-90deg)', '0 50%');
  }
  function partFaces(pt) {
    var w = pt.box[0], d = pt.box[1], h = pt.box[2];
    if (pt.kind === 'frame') { // a ring: four bars around an open middle
      var r = pt.ring || 20;
      return boxFaces(w, r, h, 0, -(d / 2 - r / 2), pt.top) + boxFaces(w, r, h, 0, d / 2 - r / 2)
        + boxFaces(r, d - 2 * r, h, -(w / 2 - r / 2), 0) + boxFaces(r, d - 2 * r, h, w / 2 - r / 2, 0);
    }
    return boxFaces(w, d, h, 0, 0, pt.top, pt.front);
  }

  // orthographic projection used only to fit the drawing to the sheet
  function project(x, y, z, yaw, pitch) {
    var a = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
    var x1 = x * Math.cos(a) - y * Math.sin(a), y1 = x * Math.sin(a) + y * Math.cos(a);
    return [x1, y1 * Math.cos(p) - z * Math.sin(p)];
  }
  function bounds(parts, key, yaws, pitches) {
    var b = [Infinity, Infinity, -Infinity, -Infinity];
    parts.forEach(function (pt) {
      var c = pt[key], w = pt.box[0] / 2, d = pt.box[1] / 2, h = pt.box[2];
      yaws.forEach(function (yw) { pitches.forEach(function (pc) {
        [-w, w].forEach(function (dx) { [-d, d].forEach(function (dy) { [0, h].forEach(function (dz) {
          var q = project(c[0] + dx, c[1] + dy, c[2] + dz, yw, pc);
          if (q[0] < b[0]) b[0] = q[0]; if (q[1] < b[1]) b[1] = q[1];
          if (q[0] > b[2]) b[2] = q[0]; if (q[1] > b[3]) b[3] = q[1];
        }); }); });
      }); });
    });
    return b;
  }

  function mount(host, proj, opts) {
    opts = opts || {};
    var view = proj.view, parts = view.parts, id = ++uid;
    var reduce = !!opts.reduce, touch = !!opts.touch, base = YAW;
    var byId = {}; parts.forEach(function (p) { byId[p.id] = p; });
    var state = 'assembled', sel = null, hover = null, yaw = base, pitch = PITCH;
    var narrow = host.clientWidth < 560;

    // ---------- markup ----------
    var sceneHtml = '<div class="xv-floor"></div>';
    parts.forEach(function (pt, i) {
      var sw = pt.box[0] + 22, sd = pt.box[1] + 22;
      sceneHtml += '<i class="xv-shd" data-i="' + i + '" style="left:' + (-sw / 2) + 'px;top:' + (-sd / 2) + 'px;width:' + sw + 'px;height:' + sd + 'px"></i>';
    });
    // a part that can be pulled out leaves a dashed slot where it sat, so the gap has a place
    var pulls = parts.some(function (pt) { return pt.without; });
    parts.forEach(function (pt, i) {
      if (!pt.without) return;
      var w = pt.box[0], d = pt.box[1], h = pt.box[2];
      sceneHtml += '<div class="xv-slot" data-s="' + i + '" style="transform:translate3d(' + pt.e[0] + 'px,' + pt.e[1] + 'px,' + pt.e[2] + 'px)">'
        + '<i class="xv-sb" style="left:' + (-w / 2) + 'px;top:' + (-d / 2) + 'px;width:' + w + 'px;height:' + d + 'px"></i>'
        + '<i class="xv-st" style="left:' + (-w / 2) + 'px;top:' + (-d / 2) + 'px;width:' + w + 'px;height:' + d + 'px;transform:translateZ(' + h + 'px)"></i>'
        + '<i class="xv-port" style="transform:translateZ(' + h + 'px)"></i></div>';
    });
    parts.forEach(function (pt, i) {
      sceneHtml += '<div class="xv-part k-' + pt.kind + (pt.without && !touch ? ' can-pull' : '') + '" data-i="' + i + '">' + partFaces(pt)
        + '<i class="xv-port" style="transform:translateZ(' + pt.box[2] + 'px)"></i></div>';
    });
    function status(pt) { return pt.kind === 'ghost' ? 'planned' : (pt.status || ''); }
    function statusHtml(pt) { return status(pt) ? ' <span class="planned">' + esc(status(pt)) + '</span>' : ''; }
    var unbuilt = parts.some(function (pt) { return pt.kind === 'ghost'; }) || (view.links || []).some(function (l) { return l[3] === 'planned'; });
    var listHtml = parts.map(function (pt, i) {
      return '<li><button type="button" aria-pressed="false" data-i="' + i + '"' + (pt.kind === 'ghost' ? ' class="ghost"' : '') + '>'
        + '<span class="n" aria-hidden="true">' + pt.n + '</span><span class="nm">' + esc(pt.name) + statusHtml(pt)
        + '<span class="fi">' + esc(pt.file) + '</span></span></button></li>';
    }).join('');
    // the line beside the button finishes its sentence: take it apart, then pick a part. Once it is apart, it says how to turn it
    function hintFor(s) { return s === 'exploded' ? (touch ? 'Tap a part' : pulls ? 'Drag a block out to unplug it' : 'Drag to turn it') : (touch ? 'then tap a part to see what it does' : 'then pick a part to see what it does'); }
    var label = 'How ' + strip(proj.name) + ' is built: a drawing of its ' + parts.length + ' parts';
    var keys = touch
      ? 'Take it apart with the button, then tap a part to read about it. The same parts are listed below the drawing.'
      : 'Enter or Space takes it apart and puts it back together. Arrow keys turn it, Home resets the angle, Escape clears the selected part. The same parts are listed below the drawing.';
    if (pulls) keys += ' Pick a part, then Take it out in its notes to hear what breaks without it.';

    host.innerHTML =
      '<div class="xv' + (touch ? ' xv-touch' : '') + '" data-state="assembled" style="--xv-h:' + (view.h || 380) + 'px">'
      + '<div class="xv-sheet">'
      + '<div class="xv-stage" tabindex="0" role="group" aria-roledescription="interactive drawing" aria-label="' + esc(label) + '" aria-describedby="xvKeys' + id + '">'
      + '<p class="xv-sr" id="xvKeys' + id + '">' + esc(keys) + '</p>'
      + '<div class="xv-persp" aria-hidden="true"><div class="xv-cam">' + sceneHtml + '</div></div>'
      + '<svg class="xv-wires" aria-hidden="true"><defs>'
      + '<marker id="xvA' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="var(--slate)"/></marker>'
      + '<marker id="xvH' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="var(--oxblood)"/></marker>'
      + '</defs></svg>'
      + '<div class="xv-tags" aria-hidden="true"></div>'
      + '<div class="xv-hud"><button type="button" class="xv-go" aria-pressed="false">Take it apart</button>'
      + '<span class="xv-hint">' + hintFor('assembled') + '</span>'
      + '<button type="button" class="xv-reset">Reset view</button></div>'
      + (pulls ? '<div class="xv-out" aria-live="polite"></div>' : '')
      + '<div class="xv-title" aria-hidden="true"><span><b>' + esc(proj.name) + '</b></span><span>drawn from the source</span>'
      + (unbuilt ? '<span class="xv-key"><i></i>not built yet</span>' : '') + '</div>'
      + '</div>'
      + '<div class="xv-below"><ol class="xv-list" aria-label="Parts of ' + esc(strip(proj.name)) + '">' + listHtml + '</ol>'
      + '<div class="xv-info" aria-live="polite"></div></div>'
      + '</div></div>';

    var root = host.querySelector('.xv'), stage = root.querySelector('.xv-stage'), cam = root.querySelector('.xv-cam');
    var partEls = [].slice.call(root.querySelectorAll('.xv-part')), shdEls = [].slice.call(root.querySelectorAll('.xv-shd'));
    var portEls = partEls.map(function (el) { return el.querySelector('.xv-port'); });
    var svg = root.querySelector('.xv-wires'), tagsEl = root.querySelector('.xv-tags');
    var hintEl = root.querySelector('.xv-hint');
    var goBtn = root.querySelector('.xv-go'), resetBtn = root.querySelector('.xv-reset'), info = root.querySelector('.xv-info');
    var listBtns = [].slice.call(root.querySelectorAll('.xv-list button'));
    var slotEls = {}, slotPorts = {}, outEl = root.querySelector('.xv-out');
    // a pulled part: which one, how far from its slot (scene px) and how high it is held
    var outI = null, outOff = [0, 0], outZ = 0, dead = {}, starve = {}, stopAt = -1, cutJ = -1, seeds = [], leaking = false;
    // tether: a part lifted from its slot whose wires have not snapped yet; they stretch with it until SNAP
    var tether = null, SNAP = 100, snapT = -1e9, sparkDue = false, darkOrder = [], dkT = 0;
    [].slice.call(root.querySelectorAll('.xv-slot')).forEach(function (sl) { var i = +sl.getAttribute('data-s'); slotEls[i] = sl; slotPorts[i] = sl.querySelector('.xv-port'); });
    if (narrow || touch) root.classList.add('xv-nolabels');

    // overlay elements, built once and moved each frame
    var NS = 'http://www.w3.org/2000/svg';
    function el(tag, cls) { var e = document.createElementNS(NS, tag); if (cls) e.setAttribute('class', cls); svg.appendChild(e); return e; }
    var links = (view.links || []).map(function (l) {
      var o = { a: byId[l[0]], b: byId[l[1]], label: l[2], opt: l[3] || '' };
      o.path = el('path', 'fl' + (o.opt === 'planned' ? ' planned' : ''));
      o.text = el('text', 'fx'); o.text.textContent = o.label; o.text.setAttribute('text-anchor', 'middle');
      return o;
    });
    var leaders = parts.map(function () { return { line: el('path', 'ld'), dot: el('circle', 'dot') }; });
    leaders.forEach(function (l) { l.dot.setAttribute('r', '2'); });
    var tags = parts.map(function (pt, i) {
      var b = document.createElement('span'); b.className = 'xv-tag'; b.setAttribute('data-i', i);
      if (pt.kind === 'ghost') b.className += ' ghost';
      b.innerHTML = '<b>' + pt.n + '</b><em>' + esc(pt.name) + '</em>';
      tagsEl.appendChild(b); return b;
    });

    // ---------- camera ----------
    var fit = { assembled: null, exploded: null };
    function computeFit() {
      var W = stage.clientWidth, H = stage.clientHeight;
      // a phone cannot turn the model, so on a narrow stage pick the angle that lets the exploded view fill it
      if (narrow) {
        // stay near the desk's own angle: a steep turn fills a square stage but reads as skewed, so another
        // angle has to fill it by a clear margin to win
        var bestS = -1, bestY = YAW;
        [-32, -20, -44].forEach(function (y) {
          var b = bounds(parts, 'e', [y], [PITCH]);
          var sc = Math.min((W - 64) / (b[2] - b[0]), (H - 96) / (b[3] - b[1]));
          if (sc > bestS * (bestS < 0 ? 1 : 1.25)) { bestS = sc; bestY = y; }
        });
        if (bestY !== base) { if (Math.abs(yaw - base) < 0.5) yaw = bestY; base = bestY; }
      } else if (!narrow && base !== YAW) { if (Math.abs(yaw - base) < 0.5) yaw = YAW; base = YAW; }
      ['assembled', 'exploded'].forEach(function (k) {
        var key = k === 'assembled' ? 'a' : 'e';
        var yaws = touch ? [base] : [base - YAW_RANGE, base, base + YAW_RANGE], pitches = touch ? [PITCH] : [PITCH_MIN, PITCH, PITCH_MAX];
        var all = bounds(parts, key, yaws, pitches), now = bounds(parts, key, [base], [PITCH]);
        var padX = narrow ? 64 : 90, padY = narrow ? 96 : 120;
        var sAll = Math.min((W - padX) / (all[2] - all[0]), (H - padY) / (all[3] - all[1]));
        var sNow = Math.min((W - padX) / (now[2] - now[0]), (H - padY) / (now[3] - now[1]));
        var s = Math.min(k === 'assembled' ? 1.2 : 1.1, Math.max(sAll, sNow * 0.86));
        fit[k] = { s: s, cx: (now[0] + now[2]) / 2, cy: (now[1] + now[3]) / 2 };
      });
    }
    function camTransform(fo) {
      var f = fo || fit[state === 'exploded' ? 'exploded' : 'assembled'];
      var lift = narrow ? 10 : 18; // leave room for the HUD row
      return 'translate(' + (-f.cx * f.s).toFixed(1) + 'px,' + (-f.cy * f.s + lift).toFixed(1) + 'px) scale(' + f.s.toFixed(3) + ') rotateX(' + pitch.toFixed(1) + 'deg) rotateZ(' + yaw.toFixed(1) + 'deg)';
    }

    // ---------- parts ----------
    // parts carry weight: they spring out with a little overshoot and snap home with a short settle.
    // The stagger runs from the base up when it comes apart and from the top down when it goes back,
    // with gaps that shrink as it goes, so it reads as one motion rather than a queue.
    var settle = 900, prog = -1, manual = null;
    function place(animate) {
      var n = parts.length, M = window.FA && FA.M;
      var sp = (animate && !reduce && M) ? (state === 'exploded' ? M.spring({ stiffness: 110, damping: 12.5 }) : M.spring({ stiffness: 240, damping: 21 })) : null;
      var spread = Math.min(420, 70 * (n - 1)), maxDelay = 0;
      parts.forEach(function (pt, i) {
        var c = state === 'exploded' ? pt.e : pt.a;
        var lift = (state === 'exploded' && sel === i) ? 14 : 0;
        if ((i === outI || i === tether) && state === 'exploded') { c = [pt.e[0] + outOff[0], pt.e[1] + outOff[1], pt.e[2]]; lift = outZ; }
        var k0 = (state === 'exploded' ? i : (n - 1 - i)) / Math.max(1, n - 1);
        var delay = (!animate || reduce || i === outI || i === tether) ? 0 : Math.round(spread * Math.pow(k0, 0.72));
        maxDelay = Math.max(maxDelay, delay);
        partEls[i].style.transitionDelay = delay + 'ms';
        shdEls[i].style.transitionDelay = delay + 'ms';
        partEls[i].style.transitionDuration = sp ? sp.duration + 'ms' : '';
        partEls[i].style.transitionTimingFunction = sp ? sp.easing : '';
        shdEls[i].style.transitionDuration = sp ? sp.duration + 'ms' : '';
        partEls[i].style.transform = 'translate3d(' + c[0] + 'px,' + c[1] + 'px,' + (c[2] + lift) + 'px)';
        var z = c[2] + lift, k = 1 + z / 520;
        shdEls[i].style.transform = 'translate3d(' + c[0] + 'px,' + c[1] + 'px,1px) scale(' + k.toFixed(3) + ')';
        shdEls[i].style.opacity = Math.max(0.16, 0.85 - z / 380).toFixed(2);
      });
      cam.style.transform = camTransform();
      settle = sp ? maxDelay + sp.duration : 900;
      if (sp && state === 'assembled') {
        // the last part to land knocks the whole drawing down a hair
        clearTimeout(thunkT);
        thunkT = setTimeout(function () { root.classList.remove('thunk'); void root.offsetWidth; root.classList.add('thunk'); }, maxDelay + sp.duration * 0.32);
      }
    }
    var thunkT = 0;

    // ---------- overlay ----------
    function draw() {
      var sr = stage.getBoundingClientRect();
      if (!sr.width) return;
      svg.setAttribute('viewBox', '0 0 ' + sr.width + ' ' + sr.height);
      var P = portEls.map(function (p) { var r = p.getBoundingClientRect(); return [r.left - sr.left, r.top - sr.top]; });
      var PL = P;
      if (outI != null && slotPorts[outI]) {
        var rs = slotPorts[outI].getBoundingClientRect(), S = [rs.left - sr.left, rs.top - sr.top], ts = performance.now() - snapT;
        PL = P.slice(); PL[outI] = S;
        if (ts < 520 && !reduce) { var sp = 1 - Math.exp(-ts / 75) * Math.cos(ts / 46); PL[outI] = [P[outI][0] + (S[0] - P[outI][0]) * sp, P[outI][1] + (S[1] - P[outI][1]) * sp]; }
        if (sparkDue) { sparkDue = false; spark.setAttribute('cx', P[outI][0].toFixed(1)); spark.setAttribute('cy', P[outI][1].toFixed(1)); spark.classList.remove('go'); void spark.getBBox(); spark.classList.add('go'); }
      }
      var stretch = tether != null ? Math.min(1, Math.hypot(outOff[0], outOff[1]) / SNAP) : 0;
      var cx = 0, cy = 0; P.forEach(function (q) { cx += q[0]; cy += q[1]; }); cx /= P.length; cy /= P.length;
      var active = sel != null ? sel : hover;

      links.forEach(function (l) {
        var ia = parts.indexOf(l.a), ib = parts.indexOf(l.b), A = PL[ia], B = PL[ib];
        var dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy) || 1;
        var bow = l.opt === 'curve' ? 0.32 : 0.14;
        var nx = -dy / len, ny = dx / len; if (ny > 0) { nx = -nx; ny = -ny; } // bow upward on screen
        var C = [(A[0] + B[0]) / 2 + nx * len * bow, (A[1] + B[1]) / 2 + ny * len * bow];
        var trim = 8, ua = [(C[0] - A[0]), (C[1] - A[1])], ub = [(C[0] - B[0]), (C[1] - B[1])];
        var la = Math.hypot(ua[0], ua[1]) || 1, lb = Math.hypot(ub[0], ub[1]) || 1;
        var A2 = [A[0] + ua[0] / la * trim, A[1] + ua[1] / la * trim], B2 = [B[0] + ub[0] / lb * trim, B[1] + ub[1] / lb * trim];
        l.path.setAttribute('d', 'M' + A2[0].toFixed(1) + ' ' + A2[1].toFixed(1) + 'Q' + C[0].toFixed(1) + ' ' + C[1].toFixed(1) + ' ' + B2[0].toFixed(1) + ' ' + B2[1].toFixed(1));
        var hot = active != null && (ia === active || ib === active), dim = active != null && !hot && outI == null;
        var mk = 'url(#' + (hot ? 'xvH' : 'xvA') + id + ')';
        var j = links.indexOf(l), isCut = j === cutJ, isDead = !!dead[j] && !isCut;
        if (isCut) mk = 'url(#xvH' + id + ')';
        l.path.setAttribute('marker-end', l.opt === 'planned' || isDead ? '' : mk);
        l.path.setAttribute('marker-start', l.opt === 'both' && !isDead && !isCut ? mk : '');
        l.path.classList.toggle('dead', isDead); l.path.classList.toggle('cut', isCut);
        l.path.classList.toggle('leak', leaking && (ia === outI || ib === outI));
        var taut = tether != null && (ia === tether || ib === tether);
        l.path.classList.toggle('taut', taut); l.path.style.strokeWidth = taut ? (1.3 + 1.1 * stretch).toFixed(2) : '';
        l.path.classList.toggle('hot', hot); l.path.classList.toggle('dim', dim);
        var M = [0.25 * A[0] + 0.5 * C[0] + 0.25 * B[0], 0.25 * A[1] + 0.5 * C[1] + 0.25 * B[1]];
        l.text.setAttribute('x', M[0].toFixed(1)); l.text.setAttribute('y', (M[1] - 5).toFixed(1));
        l.text.classList.toggle('hot', hot); l.text.classList.toggle('dim', dim);
      });

      if (stream && !sRaf) streamPaint(performance.now());
      // balloons: pushed outward from the drawing's centre, then nudged apart
      var T = P.map(function (q) {
        var dx = q[0] - cx, dy = q[1] - cy, d = Math.hypot(dx, dy);
        if (d < 12) { dx = 0; dy = -1; d = 1; }
        var r = narrow ? 30 : 40;
        return [q[0] + dx / d * r, q[1] + dy / d * r - 14];
      });
      for (var it = 0; it < 4; it++) {
        for (var i = 0; i < T.length; i++) for (var j = i + 1; j < T.length; j++) {
          var ddx = T[j][0] - T[i][0], ddy = T[j][1] - T[i][1], dd = Math.hypot(ddx, ddy) || 1;
          if (dd < 28) { var push = (28 - dd) / 2; T[i][0] -= ddx / dd * push; T[i][1] -= ddy / dd * push; T[j][0] += ddx / dd * push; T[j][1] += ddy / dd * push; }
        }
      }
      T.forEach(function (t, i) {
        t[0] = Math.max(24, Math.min(sr.width - 24, t[0])); t[1] = Math.max(58, Math.min(sr.height - 22, t[1]));
        var tg = tags[i], on = active === i, dim = active != null && !on && outI == null;
        tg.style.left = t[0].toFixed(1) + 'px'; tg.style.top = t[1].toFixed(1) + 'px';
        tg.classList.toggle('flip', t[0] < P[i][0] - 4 || t[0] > sr.width - 150);
        tg.classList.toggle('on', on); tg.classList.toggle('dim', dim);
        var q = P[i], vx = t[0] - q[0], vy = t[1] - q[1], vl = Math.hypot(vx, vy) || 1;
        var ex = t[0] - vx / vl * 11, ey = t[1] - vy / vl * 11;
        leaders[i].line.setAttribute('d', 'M' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + 'L' + ex.toFixed(1) + ' ' + ey.toFixed(1));
        leaders[i].line.classList.toggle('hot', on);
        leaders[i].dot.setAttribute('cx', q[0].toFixed(1)); leaders[i].dot.setAttribute('cy', q[1].toFixed(1));
        leaders[i].dot.classList.toggle('hot', on);
      });
    }
    var until = 0, rafId = 0;
    function frame() { draw(); rafId = performance.now() < until ? requestAnimationFrame(frame) : 0; if (!rafId && ptr) askHover(); }

    // ---------- packets: while the drawing is apart and on screen, data walks its real links in order ----------
    var flow = links.filter(function (l) { return l.opt !== 'planned'; });
    var pk = el('rect', 'pk'); pk.setAttribute('width', 9); pk.setAttribute('height', 9); pk.setAttribute('rx', 1.5);
    var pkRaf = 0, pkT0 = 0, pkSeen = false, pkLast = -1, SEG = 760, GAP = 240, REST = 1100;
    // run: the legs the packet walks. With a part out and nothing blocked behind it, it walks only the live ones;
    // a part that leaks lets it through, and from just past the gap the packet carries bad data (badFrom)
    var run = flow, badFrom = -1;
    function pkStop() { streamStop(); if (pkRaf) cancelAnimationFrame(pkRaf); pkRaf = 0; svg.classList.remove('pk-on', 'pk-stop', 'pk-bad'); flow.forEach(function (l) { l.path.classList.remove('live'); }); }
    function pkStart(delay) {
      if (reduce || !flow.length || !pkSeen || state !== 'exploded') return;
      if (outI != null && stopAt >= 0) { streamStart(delay); return; }
      run = outI == null ? flow : flow.filter(function (l) { return leaking || !dead[links.indexOf(l)]; });
      badFrom = -1;
      if (leaking) for (var b = 0; b < run.length; b++) if (run[b].a === parts[outI] || run[b].b === parts[outI]) { badFrom = b; break; }
      if (!run.length) return;
      pkT0 = performance.now() + (delay || 0); pkLast = -1;
      if (!pkRaf) pkRaf = requestAnimationFrame(pkFrame);
    }
    function pkFrame(now) {
      pkRaf = 0;
      if (state !== 'exploded' || !pkSeen) { pkStop(); return; }
      if (stream) { svg.classList.remove('pk-on'); return; } // the stream carries it while a part blocks the way
      var t = now - pkT0, cyc = run.length * (SEG + GAP) + REST;
      if (t < 0) { pkRaf = requestAnimationFrame(pkFrame); return; }
      // two full passes, then rest; coming back into view or taking it apart again starts it over
      if (t >= cyc * 2) { pkStop(); return; }
      t = t % cyc;
      var k = Math.floor(t / (SEG + GAP)), u = (t - k * (SEG + GAP)) / SEG;
      svg.classList.remove('pk-stop');
      flow.forEach(function (l) { l.path.classList.toggle('live', l === run[k] && u <= 1); });
      svg.classList.toggle('pk-bad', badFrom >= 0 && (k > badFrom || (k === badFrom && u > 0.5)));
      if (k >= run.length || u > 1) { svg.classList.remove('pk-on'); }
      else {
        var l = run[k], L = l.path.getTotalLength(), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        var q = l.path.getPointAtLength(e * L);
        pk.setAttribute('x', (q.x - 4.5).toFixed(1)); pk.setAttribute('y', (q.y - 4.5).toFixed(1));
        svg.classList.add('pk-on');
        var key = Math.floor((now - pkT0) / cyc) * 100 + k;
        if (u > 0.94 && key !== pkLast) {
          pkLast = key;
          var rx = parts.indexOf(l.b) === outI ? null : partEls[parts.indexOf(l.b)];
          if (rx) { rx.classList.remove('rx'); void rx.offsetWidth; rx.classList.add('rx'); }
        }
      }
      pkRaf = requestAnimationFrame(pkFrame);
    }
    // ---------- the stream: with a part out, packets keep coming and pile up at the gap ----------
    // One leaves the input every EMIT ms, walks the live legs, runs most of the way along the cut wire, stops
    // dead and shakes; the next parks just behind it. After QMAX it goes quiet (nothing animates). Plugging
    // the part back in sends the queue through the rest of the flow in a rush, front of the queue first.
    var pool = [], stream = null, sRaf = 0, SEGS = 620, GAPS = 80, SEGR = 240, QMAX = 5, EMIT = 760;
    var spark = el('circle', 'spark'); spark.setAttribute('r', 7);
    function pkEl(n) { if (!pool[n]) { var r = el('rect', 'pq'); r.setAttribute('width', 9); r.setAttribute('height', 9); r.setAttribute('rx', 1.5); pool[n] = r; } return pool[n]; }
    function streamStop() { if (sRaf) cancelAnimationFrame(sRaf); sRaf = 0; stream = null; pool.forEach(function (r) { r.classList.remove('on', 'stuck'); }); }
    function streamStart(delay) {
      streamStop();
      if (reduce || !pkSeen || outI == null || stopAt < 0 || state !== 'exploded') return;
      // the packets walk only the chain that leads to the wire they stop on, traced back to where input comes in
      var pre = [], cur = flow[stopAt].a, seen = {};
      while (cur && !seen[cur.id] && seeds.indexOf(parts.indexOf(cur)) < 0) {
        seen[cur.id] = 1;
        var feed = null;
        for (var k = stopAt - 1; k >= 0; k--) if (flow[k].b === cur && !dead[links.indexOf(flow[k])]) { feed = flow[k]; break; }
        if (!feed) break;
        pre.unshift(feed); cur = feed.a;
      }
      stream = { t0: performance.now() + (delay || 0), pre: pre, at: flow[stopAt], post: flow.slice(stopAt), pk: [], q: 0, rush: false };
      sRaf = requestAnimationFrame(streamFrame);
    }
    function ez(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
    function ptOn(l, f) { var pa = l.path; return pa.getPointAtLength(Math.max(0, Math.min(1, f)) * pa.getTotalLength()); }
    function parkF(q, l) { var L = l.path.getTotalLength() || 1; return Math.max(0.08, 0.72 - q * 13 / L); }
    function streamPaint(now) {
      var st = stream, busy = false, per = SEGS + GAPS, np = st ? st.pre.length : 0;
      if (!st) return false;
      if (!st.rush) { while (st.pk.length < QMAX && now >= st.t0 + st.pk.length * EMIT) st.pk.push({ t0: st.t0 + st.pk.length * EMIT, q: -1 }); if (st.pk.length < QMAX) busy = true; }
      st.pk.forEach(function (p, n) {
        var r = pkEl(n), q = null, jx = 0, stuck = false, e, leg, u;
        if (st.rush) {
          e = now - p.go;
          if (p.q < 0) q = null;
          else if (e < 0) { q = ptOn(st.at, parkF(p.q, st.at)); stuck = true; busy = true; }
          else {
            leg = Math.floor(e / SEGR); u = (e % SEGR) / SEGR;
            if (leg < st.post.length) { var f0 = leg === 0 ? parkF(p.q, st.at) : 0; q = ptOn(st.post[leg], f0 + (1 - f0) * ez(u)); busy = true; }
          }
        } else {
          e = now - p.t0;
          if (p.q >= 0) {
            q = ptOn(st.at, parkF(p.q, st.at)); stuck = true;
            var h = now - p.hit; if (h < 380) { jx = Math.sin(h / 22) * 3 * (1 - h / 380); busy = true; }
          } else if (e >= 0) {
            busy = true; leg = Math.floor(e / per);
            if (leg < np) q = ptOn(st.pre[leg], ez(Math.min(1, (e - leg * per) / SEGS)));
            else {
              u = Math.min(1, (e - np * per) / (SEGS * 0.8));
              q = ptOn(st.at, (1 - Math.pow(1 - u, 3)) * parkF(st.q, st.at));
              if (u >= 1) { p.q = st.q++; p.hit = now; }
            }
          }
        }
        r.classList.toggle('on', !!q); r.classList.toggle('stuck', stuck);
        if (q) { r.setAttribute('x', (q.x - 4.5 + jx).toFixed(1)); r.setAttribute('y', (q.y - 4.5).toFixed(1)); }
      });
      if (st.rush && !busy) { streamStop(); setTimeout(function () { pkStart(200); }, 0); return false; }
      return busy;
    }
    function streamFrame(now) {
      sRaf = 0;
      if (!stream) return;
      if (state !== 'exploded' || !pkSeen) { streamStop(); return; }
      if (streamPaint(now)) sRaf = requestAnimationFrame(streamFrame);
    }
    var pkIO = window.IntersectionObserver ? new IntersectionObserver(function (es) {
      pkSeen = es[0].isIntersecting;
      if (pkSeen) pkStart(300); else pkStop();
    }, { threshold: 0.35 }) : null;
    if (pkIO) pkIO.observe(stage);
    // Every face of every part is its own 3D layer for the graphics chip, so a drawing far from the screen is
    // hidden (it keeps its size and place, so nothing around it moves and its ports still measure true).
    // Hidden, it costs nothing; a weaker phone or laptop otherwise composites every drawing on the page every frame
    if (window.IntersectionObserver) new IntersectionObserver(function (es) {
      root.classList.toggle('xv-far', !es[0].isIntersecting);
    }, { rootMargin: '60% 60%' }).observe(stage);
    function track(ms) { until = Math.max(until, performance.now() + ms); if (!rafId) rafId = requestAnimationFrame(frame); }

    // ---------- selection and notes ----------
    function notes() {
      var i = sel != null ? sel : hover;
      if (i == null) {
        info.innerHTML = '<p class="flow">' + esc(view.flow) + '</p><p class="muted">'
          + (state === 'exploded' ? 'Pick a numbered part to see what it does and what it talks to.' : 'Take it apart to see the pieces, or pick one from the list.')
          + (unbuilt ? ' Dashed lines and parts are not built yet.' : '') + '</p>';
        return;
      }
      var pt = parts[i];
      var talk = (view.links || []).filter(function (l) { return l[0] === pt.id || l[1] === pt.id; }).map(function (l) {
        var other = byId[l[0] === pt.id ? l[1] : l[0]].name, lab = esc(l[2]), plan = l[3] === 'planned' ? ' <span class="planned">planned</span>' : '';
        if (l[3] === 'both') return '<li>trades ' + lab + ' with ' + esc(other) + plan + '</li>';
        return l[0] === pt.id ? '<li>sends ' + lab + ' to ' + esc(other) + plan + '</li>' : '<li>gets ' + lab + ' from ' + esc(other) + plan + '</li>';
      }).join('');
      var pullBtn = pt.without ? '<button type="button" class="xv-pull" data-pull="' + i + '">' + (outI === i ? 'Put it back' : 'Take it out') + '</button>' : '';
      info.innerHTML = '<h4><span class="n" aria-hidden="true">' + pt.n + '</span>' + esc(pt.name) + statusHtml(pt) + pullBtn + '</h4><code>' + esc(pt.file) + '</code>'
        + '<dl><dt>What it does</dt><dd>' + pt.what + '</dd><dt>Why it exists</dt><dd>' + pt.why + '</dd>'
        + (talk ? '<dt>Talks to</dt><dd><ul>' + talk + '</ul></dd>' : '')
        + '<dt>Built with</dt><dd class="tech">' + pt.tech.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</dd></dl>';
    }
    // the notes panel is as tall as its longest entry, so previews never move the page
    function sizeNotes() {
      var keepSel = sel, keepHover = hover, max = 0;
      info.style.minHeight = '';
      if (touch) {
        // no hover on touch, so only a tap resizes it. But the overview has to be written from the start and
        // hold the taller of its two wordings: an empty panel that fills in when the drawing first comes apart
        // grew the page under every jump past it
        var keepState = state, mh = 0;
        if (sel == null) {
          ['assembled', 'exploded'].forEach(function (st) { state = st; notes(); mh = Math.max(mh, info.offsetHeight); });
          state = keepState;
        }
        notes();
        if (mh) info.style.minHeight = mh + 'px';
        return;
      }
      for (var i = -1; i < parts.length; i++) {
        sel = i < 0 ? null : i; hover = null; notes();
        max = Math.max(max, info.offsetHeight);
      }
      sel = keepSel; hover = keepHover; notes();
      info.style.minHeight = max + 'px';
    }
    function paintSel() {
      var a = sel != null ? sel : hover, quiet = outI != null; // with a part out, only what it cut off goes dark
      partEls.forEach(function (p, i) { p.classList.toggle('on', a === i); p.classList.toggle('dim', !quiet && a != null && a !== i); });
      shdEls.forEach(function (s, i) { s.classList.toggle('dim', !quiet && a != null && a !== i); });
      listBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(sel === i)); });
    }
    function select(i, fromList) {
      sel = (sel === i) ? null : i;
      if (sel != null && state !== 'exploded') { setState('exploded'); }
      else { place(false); track(reduce ? 60 : 700); }
      paintSel(); notes(); draw();
    }
    function preview(i) {
      if (hover === i) return; hover = i;
      if (sel == null) { paintSel(); notes(); }
      draw();
    }

    // ---------- pull a part out: the drawing behaves as the program would without it ----------
    // Input comes in at the sources (view.from, or else the first part). Everything that can no longer be reached
    // from one goes dark, every link that touches the gap or leaves a dark part goes dead, and the packet runs
    // up to the first dead wire it can still reach and piles up there. A part's own note (projects.js, without)
    // says what the real program does at that point:
    //   cuts    links that carry nothing for a reason the graph cannot see
    //   spares  parts that keep working anyway (they count as sources while this part is out)
    //   leaks   the program keeps running without it, worse: nothing goes dark, the wires to the gap leak,
    //           and the packet goes through the gap and comes out carrying bad data
    // A part no flow link touches (a frame, a check that watches from the side, a part not built yet) never goes dark.
    function computeOut() {
      dead = {}; starve = {}; stopAt = -1; cutJ = -1; seeds = []; leaking = false;
      if (outI == null) { darkOrder = []; return; }
      var gone = parts[outI], w = gone.without, cuts = w.cuts || [], reach = {}, touched = {};
      var isCut = function (l) { return cuts.some(function (c) { return c[0] === l.a.id && c[1] === l.b.id; }); };
      leaking = !!w.leaks;
      (view.from || [parts[0].id]).concat(w.spares || []).forEach(function (id) {
        var i = parts.indexOf(byId[id]); if (i >= 0 && i !== outI && seeds.indexOf(i) < 0) seeds.push(i);
      });
      seeds.forEach(function (i) { reach[i] = true; });
      flow.forEach(function (l) { touched[parts.indexOf(l.a)] = touched[parts.indexOf(l.b)] = true; });
      for (var go = true; go;) {
        go = false;
        flow.forEach(function (l) {
          var ia = parts.indexOf(l.a), ib = parts.indexOf(l.b);
          if (ia === outI || ib === outI || isCut(l)) return;
          if (reach[ia] && !reach[ib]) { reach[ib] = true; go = true; }
          if (l.opt === 'both' && reach[ib] && !reach[ia]) { reach[ia] = true; go = true; }
        });
      }
      if (!leaking) parts.forEach(function (p, i) { if (i !== outI && touched[i] && !reach[i]) starve[i] = true; });
      darkOrder = [];
      flow.forEach(function (l) { [l.b, l.a].forEach(function (pt) { var i = parts.indexOf(pt); if (starve[i] && darkOrder.indexOf(i) < 0) darkOrder.push(i); }); });
      parts.forEach(function (p, i) { if (starve[i] && darkOrder.indexOf(i) < 0) darkOrder.push(i); });
      links.forEach(function (l, j) {
        var ia = parts.indexOf(l.a), ib = parts.indexOf(l.b);
        if (isCut(l) || (!leaking && (ia === outI || ib === outI || starve[ia] || starve[ib]))) dead[j] = true;
      });
      if (leaking) return; // the packet goes through: no pile-up
      for (var k = 0; k < flow.length; k++) {
        var j = links.indexOf(flow[k]), ia = parts.indexOf(flow[k].a);
        if (dead[j] && reach[ia]) { stopAt = k; cutJ = j; break; }
      }
    }
    function paintOut(dl, gap) {
      dl = dl || {};
      var mx = 0; Object.keys(dl).forEach(function (k) { mx = Math.max(mx, dl[k]); });
      partEls.forEach(function (e, i) { e.style.setProperty('--dk', (dl[i] || 0) + 'ms'); });
      tags.forEach(function (t, i) { t.style.setProperty('--dk', (dl[i] || 0) + 'ms'); });
      links.forEach(function (l) {
        var ia = parts.indexOf(l.a), ib = parts.indexOf(l.b);
        var d = ia === gap || ib === gap ? 0 : dl[ia] != null ? dl[ia] : dl[ib] != null ? dl[ib] : 0;
        l.path.style.transitionDelay = d ? d + 'ms' : '';
      });
      clearTimeout(dkT);
      if (mx) dkT = setTimeout(function () {
        partEls.forEach(function (e) { e.style.removeProperty('--dk'); }); tags.forEach(function (t) { t.style.removeProperty('--dk'); });
        links.forEach(function (l) { l.path.style.transitionDelay = ''; });
      }, mx + 700);
      partEls.forEach(function (e, i) { e.classList.toggle('starve', !!starve[i]); e.classList.toggle('out', i === outI); });
      shdEls.forEach(function (e, i) { e.classList.toggle('starve', !!starve[i]); });
      tags.forEach(function (t, i) { t.classList.toggle('starve', !!starve[i]); });
      Object.keys(slotEls).forEach(function (k) { slotEls[k].classList.toggle('on', +k === outI); });
      root.classList.toggle('xv-pulled', outI != null);
      if (outEl) {
        if (outI == null) { outEl.innerHTML = ''; outEl.classList.remove('on'); }
        else {
          var w = parts[outI].without;
          outEl.innerHTML = '<p><b>Without ' + esc(w.the) + '</b> ' + w.says + '</p><button type="button" class="xv-back">Put it back</button>';
          outEl.classList.add('on');
        }
      }
    }
    function takeOut(i, off, z) {
      if (!parts[i] || !parts[i].without) return;
      if (state !== 'exploded') setState('exploded');
      if (outI != null && outI !== i) putBack(false);
      tether = null; unplugged = true; try { sessionStorage.setItem('fa-unplugged', '1'); } catch (x) {}
      outI = i; outOff = off || [0, 92]; outZ = z == null ? 38 : z;
      snapT = performance.now(); sparkDue = !reduce;
      computeOut();
      var dl = {}; if (!reduce) darkOrder.forEach(function (k, n) { dl[k] = 140 + n * 300; });
      paintOut(dl, i); paintSel();
      partEls[i].classList.remove('home', 'tug'); partEls[i].classList.add('carry');
      place(false); notes(); track(reduce ? 60 : 900);
      pkStop(); if (stopAt >= 0) streamStart(reduce ? 0 : 420); else pkStart(reduce ? 0 : 420);
    }
    function putBack(animate) {
      if (outI == null) return;
      var i = outI, order = darkOrder.slice(), rush = !!(animate && !reduce && stream && stream.pk.some(function (p) { return p.q >= 0; }));
      outI = null; outOff = [0, 0]; outZ = 0;
      if (rush) {
        // the queue goes through as the part seats: the front packet first, the rest close behind
        var t0 = performance.now(); stream.rush = true;
        stream.pk.forEach(function (p) { p.go = t0 + 430 + Math.max(0, p.q) * 110; });
        if (!sRaf) sRaf = requestAnimationFrame(streamFrame);
      } else streamStop();
      computeOut();
      var dl = {}; if (animate && !reduce) order.forEach(function (k, n) { dl[k] = 430 + (n + 1) * SEGR; });
      paintOut(dl, -1); paintSel();
      partEls[i].classList.remove('carry');
      if (animate && !reduce) {
        partEls[i].classList.add('home');
        setTimeout(function () { partEls[i].classList.remove('home'); var e = partEls[i]; e.classList.remove('rx'); void e.offsetWidth; e.classList.add('rx'); }, 430);
      }
      place(false); notes(); track(reduce ? 60 : 800);
      if (animate && !rush) { pkStop(); pkStart(reduce ? 0 : 520); }
    }
    // a tethered part let go before its wires snapped springs back into its slot
    function springHome(i) {
      tether = null; outOff = [0, 0]; outZ = 0;
      var e = partEls[i]; e.classList.remove('carry', 'tug');
      if (!reduce) { e.classList.add('home'); setTimeout(function () { e.classList.remove('home'); }, 620); }
      place(false); track(reduce ? 60 : 760);
    }
    // the cue: a block tugs at its wires and drops back, so a visitor sees the parts come loose
    var unplugged = false, cued = false;
    try { unplugged = !!sessionStorage.getItem('fa-unplugged'); } catch (x) {}
    function tug(i, dist) {
      if (reduce || touch || drag || outI != null || tether != null || state !== 'exploded' || !parts[i] || !parts[i].without) return;
      tether = i; outOff = [0, dist]; outZ = 16;
      var e = partEls[i]; e.classList.remove('home', 'carry'); e.classList.add('tug');
      place(false); track(1300);
      setTimeout(function () { if (tether === i && !drag) springHome(i); }, 560);
    }
    function cueSoon() {
      if (!pulls || touch || reduce || unplugged || cued) return;
      setTimeout(function () {
        if (unplugged || cued || !pkSeen || state !== 'exploded' || drag || root.classList.contains('scrub')) return;
        var c = view.cue ? parts.indexOf(byId[view.cue]) : -1;
        if (c < 0) { var can = []; parts.forEach(function (p, i) { if (p.without) can.push(i); }); c = can[Math.floor(can.length / 2)]; }
        cued = true; tug(c, 30);
        if (hintEl) { hintEl.classList.remove('cue'); void hintEl.offsetWidth; hintEl.classList.add('cue'); }
      }, 700);
    }
    if (outEl) outEl.addEventListener('click', function (e) { if (e.target.closest('.xv-back')) { putBack(true); stage.focus(); } });
    // the notes can sit under the drawing (stacked builds), so the button may be pressed with the drawing off
    // screen: the host brings it into view first and says how long that takes, and the part comes out on arrival
    var pullDue = null;
    info.addEventListener('click', function (e) {
      var b = e.target.closest('.xv-pull'); if (!b || pullDue) return;
      var i = +b.getAttribute('data-pull');
      var go = function () { pullDue = null; if (outI === i) putBack(true); else takeOut(i); };
      var wait = opts.reveal ? opts.reveal(stage) || 0 : 0;
      if (wait > 0) pullDue = setTimeout(go, wait); else go();
    });
    // on a narrow drawing the note would cover half of it, so it goes under the drawing instead
    if (outEl && window.matchMedia) {
      var narrowQ = window.matchMedia('(max-width: 720px)'), sheet = root.querySelector('.xv-sheet');
      var seatOut = function () { if (narrowQ.matches) sheet.insertBefore(outEl, stage.nextSibling); else stage.insertBefore(outEl, stage.querySelector('.xv-title')); };
      seatOut();
      if (narrowQ.addEventListener) narrowQ.addEventListener('change', seatOut);
    }

    // ---------- explode / reassemble ----------
    function setState(s) {
      if (s === state) return;
      if (s !== 'exploded') { putBack(false); tether = null; }
      // every call here is somebody's choice (a click, a key, a jump to this build), so scroll leaves it be
      manual = s; root.classList.remove('scrub', 'scrolled'); scrubClear(); prog = -1;
      state = s; root.setAttribute('data-state', s);
      goBtn.setAttribute('aria-pressed', String(s === 'exploded'));
      goBtn.textContent = s === 'exploded' ? 'Put it back together' : 'Take it apart';
      if (hintEl) hintEl.textContent = hintFor(s);
      if (s === 'assembled') { sel = null; hover = null; paintSel(); }
      if (s === 'exploded' && !reduce) {
        // it gathers itself for a beat before it comes apart
        root.classList.add('crouch');
        setTimeout(function () { root.classList.remove('crouch'); if (state === 'exploded') { place(true); track(settle + 200); } }, 110);
        notes(); track(400);
        setTimeout(function () { if (state === 'exploded') { pkStart(0); cueSoon(); } }, 110 + 900);
        return;
      }
      place(true); notes();
      track(reduce ? 60 : settle + 200);
      if (s === 'exploded') pkStart(settle); else pkStop();
    }
    goBtn.addEventListener('click', function () { setState(state === 'exploded' ? 'assembled' : 'exploded'); });

    // a list that scrolls under a still pointer (the bench's details column) is not the visitor pointing
    var scrolledT = 0;
    if (!touch) document.addEventListener('scroll', function () { scrolledT = performance.now(); }, { capture: true, passive: true });
    function pointing() { return performance.now() - scrolledT > 180; }
    listBtns.forEach(function (b, i) {
      b.addEventListener('click', function () { select(i, true); });
      if (!touch) {
        b.addEventListener('mouseenter', function () { if (pointing()) preview(i); });
        b.addEventListener('mouseleave', function () { if (pointing()) preview(null); });
      }
    });
    tags.forEach(function (t, i) {
      t.addEventListener('click', function (e) { e.stopPropagation(); select(i); });
    });

    // ---------- pointer: point at parts, drag to turn ----------
    var drag = null, suppress = false, onMove = null, onUp = null;
    // Pointing is one hit-test for the whole stage, sampled once a frame, never enter/leave on the parts
    // themselves: the parts move (scroll takes them apart, the camera eases, a picked part lifts), and a
    // moving hit region under a still pointer would flicker the preview on and off. So:
    //  - a preview only starts or changes once the drawing has settled (apart, not scrubbing, not easing,
    //    not being turned); while it moves, the preview holds what it had;
    //  - a new part has to stay under the pointer for two frames before it takes over, and the preview only
    //    clears after the pointer has been off every part for 120ms (edges and gaps between faces);
    //  - when the drawing settles under a still pointer (scroll stopped, camera arrived) it samples again.
    var ptr = null, cand = null, candN = 0, gapT = 0, hRaf = 0, calm = true;
    // calm: the page says whether the drawing itself is being carried (a camera move on the bench); while it
    // is, the preview holds what it had, exactly as while the parts move
    function settled() { return calm && state === 'exploded' && !drag && !root.classList.contains('scrub') && !root.classList.contains('crouch') && performance.now() >= until; }
    function hitAt(x, y) {
      var e = document.elementFromPoint(x, y);
      if (!e || !stage.contains(e) || e.closest('.xv-hud, .xv-out')) return null;
      var t = e.closest('.xv-tag, .xv-part');
      return t ? +t.getAttribute('data-i') : null;
    }
    function askHover() { if (!hRaf && ptr) hRaf = requestAnimationFrame(sampleHover); }
    function sampleHover(now) {
      hRaf = 0;
      if (!ptr) return;
      if (state !== 'exploded' || drag) { cand = null; gapT = 0; if (hover != null && state !== 'exploded') preview(null); return; }
      if (!settled()) { hRaf = requestAnimationFrame(sampleHover); return; }
      var h = hitAt(ptr.x, ptr.y);
      if (h === hover) { cand = null; candN = 0; gapT = 0; return; }
      if (h == null) {
        cand = null; candN = 0;
        if (!gapT) gapT = now;
        if (now - gapT >= 120) { gapT = 0; preview(null); } else askHover();
        return;
      }
      gapT = 0;
      if (h !== cand) { cand = h; candN = 1; askHover(); return; }
      if (++candN >= 2) { cand = null; candN = 0; preview(h); } else askHover();
    }
    if (!touch) {
      // pointerover too: when the page scrolls the stage back under a still pointer, only 'over' is sent
      var track2 = function (e) { if (e.pointerType !== 'mouse') return; ptr = { x: e.clientX, y: e.clientY }; askHover(); };
      stage.addEventListener('pointermove', track2);
      stage.addEventListener('pointerover', track2);
      stage.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'mouse') return; ptr = null; cand = null; gapT = 0; if (hover != null) preview(null); });
      // the page scrolling under a still pointer moves the drawing: look again once it has settled
      var scrollT = 0;
      window.addEventListener('scroll', function () { if (!ptr) return; clearTimeout(scrollT); scrollT = setTimeout(askHover, 120); }, { passive: true });
    }
    stage.addEventListener('click', function (e) {
      if (suppress) { suppress = false; return; }
      if (e.target.closest('.xv-hud, .xv-out')) return;
      var part = e.target.closest('.xv-part');
      if (part) {
        if (state !== 'exploded') { setState('exploded'); return; }
        var pi = +part.getAttribute('data-i'); select(pi);
        if (sel === pi && pulls && parts[pi].without && outI == null) tug(pi, 22);
        return;
      }
      if (state !== 'exploded') return;
      if (sel != null) { sel = null; place(false); track(500); paintSel(); notes(); draw(); }
    });
    function viewChanged() {
      // the button keeps its place and fades, so the row it sits in never shifts
      resetBtn.classList.toggle('on', !(Math.abs(yaw - base) < 0.5 && Math.abs(pitch - PITCH) < 0.5));
      cam.style.transform = camTransform(); draw();
    }
    if (!touch) {
      stage.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('.xv-hud, .xv-tag, .xv-out')) return;
        var pe = state === 'exploded' && pulls ? e.target.closest('.xv-part') : null, pi = pe ? +pe.getAttribute('data-i') : -1;
        drag = { x: e.clientX, y: e.clientY, yaw: yaw, pitch: pitch, moved: false, part: pi >= 0 && parts[pi].without ? pi : -1 };
        if (drag.part >= 0) {
          drag.off = outI === drag.part ? outOff.slice() : [0, 0];
          // no text selection and no native drag: either one cancels the pointer stream mid-pull
          e.preventDefault(); var gs = window.getSelection && window.getSelection(); if (gs && !gs.isCollapsed) gs.removeAllRanges();
        }
      });
      stage.addEventListener('dragstart', function (e) { if (pulls) e.preventDefault(); });
      window.addEventListener('pointermove', onMove = function (e) {
        if (!drag) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 5) return;
        if (drag.part >= 0) {
          if (!drag.moved) { drag.moved = true; cand = null; if (hover != null) preview(null); }
          // the pointer moves the part across the floor: undo the camera's turn and tilt for the screen delta
          var f = fit.exploded, a = yaw * Math.PI / 180, pc = pitch * Math.PI / 180;
          var x1 = dx / f.s, y1 = dy / (f.s * Math.max(0.3, Math.cos(pc)));
          var ox = drag.off[0] + x1 * Math.cos(a) + y1 * Math.sin(a), oy = drag.off[1] - x1 * Math.sin(a) + y1 * Math.cos(a);
          var r = Math.hypot(ox, oy), cap = 180; if (r > cap) { ox *= cap / r; oy *= cap / r; }
          if (outI === drag.part) { outOff = [ox, oy]; outZ = 52; place(false); track(260); return; }
          if (outI != null) putBack(true);
          if (tether !== drag.part) { tether = drag.part; partEls[tether].classList.remove('home', 'tug'); partEls[tether].classList.add('carry'); }
          var rr = Math.hypot(ox, oy);
          if (rr > SNAP) takeOut(drag.part, [ox, oy], 52); // the wires give
          else { outOff = [ox, oy]; outZ = 10 + 34 * rr / SNAP; place(false); track(260); }
          return;
        }
        if (!drag.moved) { drag.moved = true; stage.classList.add('drag'); cand = null; if (hover != null) preview(null); }
        yaw = Math.max(base - YAW_RANGE, Math.min(base + YAW_RANGE, drag.yaw + dx * 0.3));
        pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, drag.pitch - dy * 0.22));
        viewChanged();
      });
      window.addEventListener('pointerup', onUp = function () {
        if (!drag) return;
        if (drag.moved) { suppress = true; setTimeout(function () { suppress = false; }, 0); stage.classList.remove('drag'); }
        if (drag.part >= 0 && tether === drag.part) springHome(drag.part);
        else if (drag.part >= 0 && drag.moved && outI === drag.part) {
          // dropped near its slot it seats itself; anywhere else it is set down beside the build
          // a held part floats above the floor, so it looks over its slot while it sits a little behind it
          var la = yaw * Math.PI / 180, lb = -outZ * Math.tan(pitch * Math.PI / 180);
          var gx = outOff[0] - lb * Math.sin(la), gy = outOff[1] - lb * Math.cos(la);
          if (Math.hypot(outOff[0], outOff[1]) < 44 || Math.hypot(gx, gy) < 50) putBack(true);
          else { outZ = 26; place(false); track(500); }
        }
        drag = null; askHover();
      });
    }
    stage.addEventListener('keydown', function (e) {
      if (e.target !== stage) return;
      var k = e.key, used = true;
      if (k === 'ArrowLeft') yaw = Math.max(base - YAW_RANGE, yaw - 6);
      else if (k === 'ArrowRight') yaw = Math.min(base + YAW_RANGE, yaw + 6);
      else if (k === 'ArrowUp') pitch = Math.min(PITCH_MAX, pitch + 4);
      else if (k === 'ArrowDown') pitch = Math.max(PITCH_MIN, pitch - 4);
      else if (k === 'Home') { yaw = base; pitch = PITCH; }
      else if (k === 'Enter' || k === ' ') { setState(state === 'exploded' ? 'assembled' : 'exploded'); }
      else if (k === 'Escape' && outI != null) { putBack(true); }
      else if (k === 'Escape' && sel != null) { sel = null; place(false); paintSel(); notes(); }
      else used = false;
      if (used) { e.preventDefault(); viewChanged(); track(reduce ? 60 : 950); }
    });
    resetBtn.addEventListener('click', function () { yaw = base; pitch = PITCH; viewChanged(); track(reduce ? 60 : 950); stage.focus(); });

    // ---------- size ----------
    function relayout() {
      // a hidden tab measures 0 by 0; fitting to that would fold the drawing to a point
      if (!stage.clientWidth || !stage.clientHeight) return;
      var nw = host.clientWidth < 560;
      if (nw !== narrow) { narrow = nw; root.classList.toggle('xv-nolabels', narrow || touch); }
      computeFit(); cam.style.transform = camTransform(); draw();
      // the camera eases to its new fit, so the overlay follows it until it settles. A drawing well off the screen
      // is hidden, so nobody sees the overlay follow: it is drawn once, where the camera comes to rest
      if (near()) track(reduce ? 60 : 950);
      else { clearTimeout(farT); farT = setTimeout(function () { if (host.isConnected) draw(); }, reduce ? 60 : 960); }
      if (host.clientWidth !== lastW) { lastW = host.clientWidth; sizeNotesSoon(); }
    }
    var farT = 0;
    function near() { var r = stage.getBoundingClientRect(), vh = window.FA && FA.vh ? FA.vh() : window.innerHeight; return r.bottom > -vh * 0.6 && r.top < vh * 1.6; }
    var lastW = host.clientWidth;
    var ro = window.ResizeObserver ? new ResizeObserver(function () { relayout(); }) : null;
    if (ro) ro.observe(stage); else window.addEventListener('resize', relayout);
    // the notes may be moved to a column of another width (the bench does this): measure them again there,
    // so a preview can never make the panel taller under the pointer
    var infoW = 0;
    // measuring writes every entry into the panel, so it waits for an idle moment rather than landing in the middle
    // of a scroll frame
    var snIdle = 0;
    function sizeNotesSoon() { var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 60); }; if (!snIdle) snIdle = idle(function () { snIdle = 0; if (host.isConnected) sizeNotes(); }, { timeout: 600 }); }
    if (window.ResizeObserver) new ResizeObserver(function () { var w = info.clientWidth; if (w && Math.abs(w - infoW) > 1) { infoW = w; sizeNotesSoon(); } }).observe(info);

    // ---------- scroll: the page's scroll can take it apart ----------
    // progress(p), 0..1, comes from the page as the drawing travels up to its viewing position. Nothing is
    // timed: every part sits wherever p puts it, so scrolling back puts it together again. Parts leave from
    // the base up, each lifting as it separates and settling at its place, so they read as having weight.
    // The camera eases from the assembled fit to the exploded one, the wires draw once the parts are apart,
    // and the numbered balloons arrive last. At p = 1 it is the ordinary exploded drawing, fully usable.
    // A visitor's own choice wins: once they put it back together (or take it apart) by hand, scroll leaves
    // it alone until it has scrolled away above its start, so the next arrival plays again.
    function sm(t) { return t * t * (3 - 2 * t); }
    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function scrubPaint(p) {
      var n = parts.length;
      parts.forEach(function (pt, i) {
        var k = i / Math.max(1, n - 1), s0 = 0.04 + 0.42 * Math.pow(k, 0.85), u = clamp01((p - s0) / 0.46), e = sm(u);
        var x = pt.a[0] + (pt.e[0] - pt.a[0]) * e, y = pt.a[1] + (pt.e[1] - pt.a[1]) * e;
        var z = pt.a[2] + (pt.e[2] - pt.a[2]) * e + Math.sin(Math.PI * u) * (18 + 10 * k);
        partEls[i].style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,' + z.toFixed(1) + 'px)';
        var kk = 1 + z / 520;
        shdEls[i].style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,1px) scale(' + kk.toFixed(3) + ')';
        shdEls[i].style.opacity = Math.max(0.16, 0.85 - z / 380).toFixed(2);
      });
      var c = sm(clamp01(p / 0.86)), A = fit.assembled, E = fit.exploded;
      cam.style.transform = camTransform({ s: A.s + (E.s - A.s) * c, cx: A.cx + (E.cx - A.cx) * c, cy: A.cy + (E.cy - A.cy) * c });
      draw();
      // the wires draw out of the part they leave, once the parts have room between them
      var w = clamp01((p - 0.5) / 0.36);
      links.forEach(function (l, j) {
        var L = l.path.getTotalLength(), wj = clamp01(w * 1.3 - j * 0.3 / Math.max(1, links.length));
        l.path.style.strokeDasharray = L.toFixed(1) + ' ' + L.toFixed(1);
        l.path.style.strokeDashoffset = (L * (1 - wj)).toFixed(1);
        l.path.style.opacity = wj > 0 ? '' : '0';
      });
      tags.forEach(function (t, i) {
        var a = clamp01((p - 0.7 - i * 0.025) / 0.18);
        t.style.opacity = a.toFixed(3); t.style.translate = '0 ' + ((1 - a) * 6).toFixed(1) + 'px';
        leaders[i].line.style.opacity = a.toFixed(3); leaders[i].dot.style.opacity = a.toFixed(3);
      });
    }
    function scrubClear() {
      links.forEach(function (l) { l.path.style.strokeDasharray = ''; l.path.style.strokeDashoffset = ''; l.path.style.opacity = ''; });
      tags.forEach(function (t, i) { t.style.opacity = ''; t.style.translate = ''; leaders[i].line.style.opacity = ''; leaders[i].dot.style.opacity = ''; });
    }
    function progress(p) {
      p = clamp01(p);
      if (manual) {
        if (p > 0.015) return;
        manual = null;
      }
      if (reduce) p = p > 0 ? 1 : 0;
      if (Math.abs(p - prog) < 0.0008) return;
      prog = p;
      if (p >= 0.999) {
        // arriving by scroll: the wires and balloons are already drawn, so they stay put (no fade back in)
        if (root.classList.contains('scrub')) root.classList.add('scrolled');
        root.classList.remove('scrub'); scrubClear();
        if (state !== 'exploded') {
          state = 'exploded'; root.setAttribute('data-state', 'exploded');
          goBtn.setAttribute('aria-pressed', 'true'); goBtn.textContent = 'Put it back together';
          if (hintEl) hintEl.textContent = hintFor('exploded');
          notes(); pkStart(150); cueSoon(); askHover(); // a still pointer over a part picks it up now the drawing has settled
        }
        place(false); cam.style.transform = camTransform(); draw();
        return;
      }
      root.classList.remove('scrolled');
      if (state === 'exploded') {
        putBack(false);
        state = 'assembled'; root.setAttribute('data-state', 'assembled');
        goBtn.setAttribute('aria-pressed', 'false'); goBtn.textContent = 'Take it apart';
        if (hintEl) hintEl.textContent = hintFor('assembled');
        sel = null; hover = null; paintSel(); notes(); pkStop();
      }
      if (p <= 0) { root.classList.remove('scrub'); scrubClear(); place(false); draw(); return; }
      partEls.forEach(function (e) { e.style.transitionDelay = '0ms'; });
      shdEls.forEach(function (e) { e.style.transitionDelay = '0ms'; });
      root.classList.add('scrub');
      scrubPaint(p);
    }
    // the button is a deliberate choice, so it pins the drawing in the state it asks for

    computeFit(); place(false); sizeNotes(); paintSel();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (host.isConnected) sizeNotes(); });
    requestAnimationFrame(draw);

    return {
      explode: function (on) { setState(on === false ? 'assembled' : 'exploded'); },
      progress: progress,
      still: function (on) { on = on !== false; if (on === calm) return; calm = on; if (on) askHover(); },
      destroy: function () {
        if (ro) ro.disconnect(); else window.removeEventListener('resize', relayout);
        if (onMove) window.removeEventListener('pointermove', onMove);
        if (onUp) window.removeEventListener('pointerup', onUp);
        cancelAnimationFrame(rafId); pkStop(); if (pkIO) pkIO.disconnect(); host.innerHTML = '';
      },
      root: root
    };
  }

  window.FA = window.FA || {};
  window.FA.Exploded = { mount: mount };
})();
