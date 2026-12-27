/* Field Alive: About, after hours. The camera has stepped away from the bench to the desk of the person who
   works there. Scrolling in, the room goes dark and the desk lamp clicks on. Its light moves along the things
   on the desk, and each one, when the light reaches it, says what it is: the 2020 notebook, the C and C++
   books, the CUET card, the contest printout, the three builds. Every object throws its shadow up the wall,
   and the shadows swing and stretch as the lamp moves. Then the lamp drops low to the right, the shadows run
   long across the wall, and they settle into one shape: a person at a desk, under a lamp. The things on the
   desk add up to the person. The habit behind the builds is written under it.
   All of it is a function of scroll position (the stage is sticky inside a tall track), so it plays back in
   reverse. The pointer can take the lamp for a few seconds at any point: the ten notes written on the wall
   still only show where the light falls. Each object is also a button, so the facts are there by keyboard.
   FA.About.mount(section, { reduce, touch, notes }) -> { on } or null when the plain layout should stay. */
(function () {
  var NS = 'http://www.w3.org/2000/svg', N = 72;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function io(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function rad(d) { return d * Math.PI / 180; }
  function deg(r) { return r * 180 / Math.PI; }
  function wrapA(a) { while (a > 180) a -= 360; while (a < -180) a += 360; return a; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  // the desk, in its own drawing units: the desk top is y = 240, the lamp's base sits at the right
  var DESK =
    '<g class="ob" data-i="0"><path class="sh" d="M36 240L196 240L180 210L54 210Z"/><path class="dt" d="M54 210L180 210M44 226H188"/>'
    + '<path class="ring" d="M66 206v8M84 206v8M102 206v8M120 206v8M138 206v8M156 206v8"/><text x="120" y="232">2020</text></g>'
    + '<g class="ob" data-i="1"><path class="sh" d="M216 240H364V212H352V188H230V212H216Z"/><path class="dt" d="M216 212H364M230 212V188M220 222H360"/>'
    + '<text x="290" y="233">C++</text><text x="291" y="206">C</text></g>'
    + '<g class="ob" data-i="2"><path class="lan" d="M386 158C380 110 420 100 426 150"/><path class="sh" d="M372 240L428 236L418 150L364 154Z"/>'
    + '<path class="ph" d="M378 170L398 168L400 190L380 192Z"/><text x="408" y="214" transform="rotate(-5 400 214)">CUET</text><text class="sm" x="406" y="226" transform="rotate(-5 400 226)">CSE</text></g>'
    + '<g class="ob" data-i="3"><path class="sh" d="M448 240L520 240C526 200 514 150 522 112L458 108C464 150 442 196 448 240Z"/>'
    + '<path class="dt" d="M466 128H508M466 140H500M464 156H510M462 168H498M460 184H508M458 196H494M456 212H504"/><text class="sm" x="486" y="122">problem A</text></g>'
    + '<g class="ob" data-i="4"><path class="sh" d="M546 240V198H580V240H588V188H622V240H630V204H664V240Z"/>'
    + '<path class="dt" d="M546 208H580M588 198H622M630 214H664"/><text class="sm" x="563" y="228">nfa</text><text x="605" y="226">&#9822;</text><text class="sm" x="647" y="230">db</text></g>'
    + '<g class="lamp"><ellipse class="l-base" cx="736" cy="238" rx="38" ry="7"/><rect class="l-neck" x="728" y="214" width="16" height="24" rx="5"/>'
    + '<line class="l-a1"/><line class="l-a2"/><circle class="l-j" r="6"/><circle class="l-j0" cx="736" cy="214" r="7"/>'
    + '<g class="l-head"><path d="M-15 -9L14 -22V22L-15 9Z"/><path class="l-rim" d="M14 -21V21"/><circle class="l-bulb" cx="9" r="6"/><circle class="l-cap" r="5.5"/></g></g>';

  // the shadow it all adds up to: a person at a desk, under a lamp (drawn in a 400 x 300 box, floor at 300)
  var FIG = [
    'M200 172H400V300H384V186H200Z',                                                     // the desk  <- notebook
    'M146 96C116 106 100 150 106 214L108 240L194 240L198 300L214 300L212 226C200 216 182 214 172 214C176 176 176 128 164 100Z', // the body <- books
    'M124 70A26 26 0 1 0 176 70A26 26 0 1 0 124 70Z',                                     // the head  <- the card
    'M152 104L170 100L246 156L270 158L268 170L242 170L150 122Z',                          // the arm   <- the printout
    'M262 78H382V150H334V164H354V172H296V164H316V150H262Z'                                // the screen <- the builds
  ];
  var FACTS = [
    { n: 'notebook', l: 'still the same question: what is underneath?' },
    { n: 'C/C++', l: 'for building from the ground up, by choice' },
    { n: 'CSE', l: 'the theory under the things I build' },
    { n: 'contests', l: null },
    { n: '3 flagship builds', l: 'each honest about what it can\'t do yet' }
  ];

  // the lamp's path: [progress, head x, head y, aim x, aim y] in desk units
  var KEY = [
    [0.00, 690, 60, 680, 240],
    [0.10, 690, 60, 610, 240],
    [0.16, 352, 56, 116, 214],
    [0.24, 352, 56, 116, 214],
    [0.29, 440, 40, 290, 206],
    [0.36, 440, 40, 290, 206],
    [0.41, 520, 36, 396, 196],
    [0.47, 520, 36, 396, 196],
    [0.52, 604, 26, 486, 168],
    [0.58, 604, 26, 486, 168],
    [0.63, 700, 46, 604, 214],
    [0.68, 700, 46, 604, 214],
    [0.80, 660, 172, 300, 206],
    [1.00, 660, 172, 300, 206]
  ];
  var REVEAL = [0.15, 0.28, 0.40, 0.51, 0.62];
  var S = [736, 214], L1 = 232, L2 = 214;

  function mount(section, opts) {
    opts = opts || {};
    if (!section || !window.FA || !FA.Reel) return null;
    var grid = section.querySelector('.about-grid'), copy = section.querySelector('.about-copy');
    if (!grid || !copy) return null;
    var reduce = !!opts.reduce, touch = !!opts.touch, notes = opts.notes || [];
    var still = reduce || window.innerHeight < 500;

    // ---------- build the room ----------
    var track = el('div', 'ab' + (still ? ' still' : ''));
    var pin = el('div', 'ab-pin');
    var wall = el('div', 'ab-wall');
    var noteHtml = notes.map(function (n) { return '<span style="left:' + n.x + '%;top:' + n.y + '%">' + n.t + '</span>'; }).join('');
    var trace = el('div', 'ab-trace', noteHtml), lit = el('div', 'ab-lit', noteHtml);
    trace.setAttribute('aria-hidden', 'true'); lit.setAttribute('aria-hidden', 'true');
    var shade = document.createElementNS(NS, 'svg'); shade.setAttribute('class', 'ab-shade'); shade.setAttribute('aria-hidden', 'true');
    shade.innerHTML = '<defs><clipPath id="abWallClip"><rect class="cr" x="0" y="0" width="10" height="10"/></clipPath></defs>'
      + '<g clip-path="url(#abWallClip)">' + FIG.map(function () { return '<path class="sd"/>'; }).join('') + '</g>';
    var words = el('div', 'ab-copy wrap');
    var h2 = copy.querySelector('h2'), sub = copy.querySelector('.sub'), cp = copy.querySelector('.cp-line');
    // the last sentence of the intro is the caption under the shadow: the habit itself
    var habit = '';
    if (sub) {
      var hs = sub.querySelector('.ab-habit');
      if (hs) { habit = hs.innerHTML; hs.remove(); sub.innerHTML = sub.innerHTML.trim(); }
    }
    if (h2) words.appendChild(h2);
    if (sub) words.appendChild(sub);
    var cap = el('p', 'ab-cap', habit);
    var band = el('div', 'ab-band');
    var desk = document.createElementNS(NS, 'svg'); desk.setAttribute('class', 'ab-desk'); desk.setAttribute('viewBox', '0 0 780 250');
    desk.setAttribute('aria-hidden', 'true'); desk.innerHTML = DESK;
    var dark = el('div', 'ab-dark'), glow = el('div', 'ab-glow'), bulb = el('div', 'ab-bulb');
    bulb.setAttribute('aria-hidden', 'true');
    var labels = el('div', 'ab-labels');
    var count = el('p', 'ab-count'); count.setAttribute('aria-live', 'polite');
    var hits = el('div', 'ab-hits');
    FACTS.forEach(function (f, i) {
      var l = el('div', 'ab-label', '<b>' + f.n + '</b>' + (f.l ? '<span>' + f.l + '</span>' : '<span class="cp"></span>'));
      labels.appendChild(l);
      var b = el('button', 'ab-hit'); b.type = 'button';
      b.setAttribute('aria-label', f.n + ': ' + (f.l || (cp ? cp.textContent.trim() : '')));
      hits.appendChild(b);
    });
    if (cp) { var slot = labels.querySelectorAll('.ab-label')[3].querySelector('.cp'); slot.innerHTML = cp.innerHTML; cp.remove(); }
    [wall, trace, shade, words, cap, band, desk, dark, glow, lit, labels, hits, count, bulb].forEach(function (n) { pin.appendChild(n); });
    track.appendChild(pin);
    grid.style.display = 'none';
    grid.parentNode.insertBefore(track, grid);
    section.classList.add('ab-on');
    // the signal's branch comes into the room at the desk
    grid.removeAttribute('data-port');
    track.setAttribute('data-port', 'about'); track.setAttribute('data-port-x', '.ab-copy'); track.setAttribute('data-port-y', '.ab-copy h2');

    var obs = [].slice.call(desk.querySelectorAll('.ob')), labs = [].slice.call(labels.children), hitBs = [].slice.call(hits.children);
    var sds = [].slice.call(shade.querySelectorAll('.sd'));
    var a1 = desk.querySelector('.l-a1'), a2 = desk.querySelector('.l-a2'), jj = desk.querySelector('.l-j'), headG = desk.querySelector('.l-head');
    var litN = [].slice.call(lit.children), traceN = [].slice.call(trace.children);

    // ---------- measuring (on layout only) ----------
    var W = 0, H = 0, deskY = 0, tallest = 0, narrow = false, M = { a: 1, e: 0, f: 0 }, src = [], dst = [], centers = [], notePos = [];
    function sample(d) {
      var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); shade.appendChild(p);
      var L = p.getTotalLength(), pts = [];
      for (var i = 0; i < N; i++) { var q = p.getPointAtLength(L * i / N); pts.push([q.x, q.y]); }
      shade.removeChild(p); return pts;
    }
    function area(pts) { var a = 0; for (var i = 0; i < pts.length; i++) { var p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; }
    // line the two outlines up so each point travels to its nearest partner, not across the shape
    function align(a, b) {
      if ((area(a) > 0) !== (area(b) > 0)) b = b.slice().reverse();
      var best = 0, bd = 1e18;
      for (var s = 0; s < N; s += 2) {
        var d = 0; for (var i = 0; i < N; i += 4) { var p = a[i], q = b[(i + s) % N]; d += (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]); }
        if (d < bd) { bd = d; best = s; }
      }
      return b.slice(best).concat(b.slice(0, best));
    }
    function layout() {
      W = pin.clientWidth; H = pin.clientHeight;
      var phone = W < 1000; narrow = phone;
      // a tall screen gets the desk higher and the drawing bigger, so the wall is not a long empty dark
      var tall = H > W * 1.15;
      deskY = Math.round(H * (tall ? 0.68 : phone ? 0.74 : 0.72));
      pin.style.setProperty('--desk', deskY + 'px');
      shade.setAttribute('viewBox', '0 0 ' + W + ' ' + H); shade.setAttribute('width', W); shade.setAttribute('height', H);
      var cr = shade.querySelector('.cr'); cr.setAttribute('width', W); cr.setAttribute('height', deskY);
      // the desk drawing: its desk top sits on the desk line
      var dw = phone ? (W < 600 ? W * 0.98 : Math.min(W * 0.88, 780)) : Math.min(W * 0.66, 1000);
      var dh = dw * 250 / 780;
      desk.style.width = dw + 'px'; desk.style.height = dh + 'px';
      desk.style.left = (phone ? (W - dw) / 2 : W - dw - Math.max(20, W * 0.04)) + 'px';
      desk.style.top = (deskY - dh * 240 / 250) + 'px';
      var dl = parseFloat(desk.style.left), dt = parseFloat(desk.style.top);
      M = { a: dw / 780, e: dl, f: dt };
      // the figure on the wall, sitting on the desk line
      var fw = phone ? Math.min(W * (tall ? 0.7 : 0.62), tall ? 420 : 300) : Math.min(W * 0.3, H * 0.56 * 4 / 3, 460), fs = fw / 400;
      var fx = phone ? (W - fw) / 2 : Math.max(W * 0.1, (W - dw - Math.max(20, W * 0.04)) - fw * 0.85), fy = deskY - 300 * fs;
      src = []; dst = []; centers = [];
      obs.forEach(function (g, i) {
        var d = g.querySelector('.sh').getAttribute('d');
        var a = sample(d).map(function (p) { return [M.a * p[0] + M.e, M.a * p[1] + M.f]; });
        var b = sample(FIG[i]).map(function (p) { return [fx + p[0] * fs, fy + p[1] * fs]; });
        src.push(a); dst.push(align(a, b));
        var bb = g.querySelector('.sh').getBBox();
        centers.push([M.a * (bb.x + bb.width / 2) + M.e, M.a * (bb.y + bb.height / 2) + M.f, M.a * bb.y + M.f, M.a * bb.width, M.a * bb.height, M.a * bb.x + M.e]);
      });
      // labels sit on the wall above their object, alternating heights so neighbours never touch
      // two rows above the tallest thing on the desk, alternating, each with a pencil line down to its object
      tallest = Math.min.apply(null, centers.map(function (c) { return c[2]; }));
      labs.forEach(function (l, i) {
        var c = centers[i], h = l.offsetHeight || 40, row = phone ? 0 : i % 2;
        var bottom = tallest - (phone ? 22 : 30) - row * (phone ? 62 : 74);
        l.style.left = clamp(c[0], 84, W - 84) + 'px'; l.style.top = (bottom - h) + 'px'; l.style.setProperty('--lead', Math.max(8, c[2] - bottom - 6) + 'px');
      });
      hitBs.forEach(function (b, i) { var c = centers[i]; b.style.left = c[5] + 'px'; b.style.top = c[2] + 'px'; b.style.width = c[3] + 'px'; b.style.height = c[4] + 'px'; });
      cap.style.left = (fx + fw / 2) + 'px'; cap.style.top = (deskY + 16) + 'px'; cap.style.maxWidth = Math.max(240, fw * 1.1) + 'px';
      // keep every note whole on the wall
      var wb = words.offsetTop + (words.querySelector('.sub') || words).offsetTop + (words.querySelector('.sub') || words).offsetHeight + 24;
      var wr = words.offsetLeft + Math.min(words.offsetWidth, 560), floor = tallest - (phone ? 120 : 176);
      litN.forEach(function (n, i) {
        var half = n.offsetWidth / 2, x = clamp(notes[i].x / 100 * W, half + 8, W - half - 8);
        var top = (x - half < wr && !phone) || phone ? wb : 96, y = top + notes[i].y / 100 * Math.max(20, floor - top);
        n.style.left = traceN[i].style.left = x + 'px'; n.style.top = traceN[i].style.top = y + 'px';
      });
      notePos = litN.map(function (n) { return [parseFloat(n.style.left), parseFloat(n.style.top)]; });
      frame(true);
    }

    // ---------- the lamp ----------
    var lamp = { hx: 700, hy: 40, th: 110 }, handT = -1e9, handTh = 110, thNow = 110, vth = 0;
    function solve(hx, hy) {
      var dx = hx - S[0], dy = hy - S[1], d = clamp(Math.hypot(dx, dy), 40, L1 + L2 - 2);
      var base = Math.atan2(dy, dx), k = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
      var e1 = [S[0] + L1 * Math.cos(base - k), S[1] + L1 * Math.sin(base - k)], e2 = [S[0] + L1 * Math.cos(base + k), S[1] + L1 * Math.sin(base + k)];
      var E = e1[1] < e2[1] ? e1 : e2, Hh = [S[0] + dx / (Math.hypot(dx, dy) || 1) * d, S[1] + dy / (Math.hypot(dx, dy) || 1) * d];
      return { E: E, H: Hh };
    }
    function at(p) {
      var i = 0; while (i < KEY.length - 2 && p > KEY[i + 1][0]) i++;
      var a = KEY[i], b = KEY[i + 1], t = io((p - a[0]) / (b[0] - a[0] || 1)), r = [];
      for (var k = 1; k < 5; k++) r.push(a[k] + (b[k] - a[k]) * t);
      return r;
    }

    // ---------- a frame ----------
    var P = 0, on = false, raf = 0, last = 0, seen = true;
    var dwell = notes.map(function () { return 0; }), found = notes.map(function () { return false; }), nFound = 0, focusI = -1, focusT = 0;
    // Each value goes only onto the layers that read it. Set on the stage, a custom property is inherited by
    // every element in the room, and the browser restyles all of them on every frame of the scroll
    var uses = { '--bx': [dark, glow, lit, bulb], '--by': [dark, glow, lit, bulb], '--ba': [dark, glow, lit], '--cw': [dark, glow, lit], '--dk': [dark, glow], '--sh': [shade], '--mo': [shade] };
    function setv(k, v) { var c = pin._v || (pin._v = {}); if (c[k] !== v) { c[k] = v; (uses[k] || [pin]).forEach(function (n) { n.style.setProperty(k, v); }); } }
    function frame(force, dt) {
      var p = still ? 0.9 : P;
      var k = at(p), hx = k[0], hy = k[1];
      var aimTh = deg(Math.atan2(k[3] - hy, k[2] - hx));
      // a hand on the lamp: the head turns to it for a few seconds, then the scroll has it back
      var handed = performance.now() - handT < 3500;
      var want = handed ? handTh : aimTh;
      if (still || !dt) { thNow = want; vth = 0; }
      else { var acc = 160 * wrapA(want - thNow) - 18 * vth; vth += acc * dt; thNow += vth * dt; }
      var J = solve(hx, hy), th = thNow;
      a1.setAttribute('x1', S[0]); a1.setAttribute('y1', S[1]); a1.setAttribute('x2', J.E[0].toFixed(1)); a1.setAttribute('y2', J.E[1].toFixed(1));
      a2.setAttribute('x1', J.E[0].toFixed(1)); a2.setAttribute('y1', J.E[1].toFixed(1)); a2.setAttribute('x2', J.H[0].toFixed(1)); a2.setAttribute('y2', J.H[1].toFixed(1));
      jj.setAttribute('cx', J.E[0].toFixed(1)); jj.setAttribute('cy', J.E[1].toFixed(1));
      headG.setAttribute('transform', 'translate(' + J.H[0].toFixed(1) + ' ' + J.H[1].toFixed(1) + ') rotate(' + th.toFixed(2) + ')');
      // the bulb, in room pixels
      var bx = M.a * (J.H[0] + 14 * Math.cos(rad(th))) + M.e, by = M.a * (J.H[1] + 14 * Math.sin(rad(th))) + M.f;
      lamp.bx = bx; lamp.by = by; lamp.th = th;
      setv('--bx', bx.toFixed(1) + 'px'); setv('--by', by.toFixed(1) + 'px'); var hw = 24 - 6 * (still ? 1 : io((p - 0.68) / 0.12)); setv('--ba', (th + 90 - hw).toFixed(2) + 'deg'); setv('--cw', (2 * hw).toFixed(2) + 'deg');
      // the room: dark as it fills the screen, lit again as it goes
      var dk = still ? 0.35 : sm(p / 0.09) * (1 - 0.75 * sm((p - 0.9) / 0.1));
      setv('--dk', dk.toFixed(3));
      // the words switch between ink and chalk once, rather than passing through grey on a grey wall
      track.classList.toggle('night', dk > 0.55);
      var nowOn = still || p > 0.065;
      if (nowOn !== on) { on = nowOn; track.classList.toggle('on', on); if (on && !still && dt) { track.classList.remove('warm'); void track.offsetWidth; track.classList.add('warm'); setTimeout(function () { track.classList.remove('warm'); }, 700); } if (on && !count.textContent && notes.length) count.textContent = notes.length + ' notes on this wall. ' + (touch ? 'Tap the wall to aim the light.' : 'Point to aim the light.'); }
      // the shadows: each object's outline, thrown up the wall away from the light, then gathered into the figure
      var mo = still ? 1 : io((p - 0.68) / 0.12);
      var qx = bx, qy = deskY + 70 * M.a * 2, low = clamp((by - (deskY - 260 * M.a)) / (200 * M.a), 0, 1), kk = 1.55 + 0.9 * low;
      var shOp = on ? 1 : 0;
      for (var i = 0; i < sds.length; i++) {
        var a = src[i], b = dst[i]; if (!a) continue;
        var d = '';
        for (var j = 0; j < N; j++) {
          var sx = qx + (a[j][0] - qx) * kk, sy = qy + (a[j][1] - qy) * kk;
          var x = sx + (b[j][0] - sx) * mo, y = sy + (b[j][1] - sy) * mo;
          d += (j ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
        }
        sds[i].setAttribute('d', d + 'Z');
      }
      setv('--sh', shOp); setv('--mo', mo.toFixed(3));
      // what the light is on: each object brightens as the cone crosses it; its label is written when first reached
      var reached = 0;
      obs.forEach(function (g, i) {
        var c = centers[i]; if (!c) return;
        var off = Math.abs(wrapA(deg(Math.atan2(c[1] - by, c[0] - bx)) - th)), l = on ? clamp(1 - (off - 6) / 22, 0, 1) : 0;
        var ls = l.toFixed(2); if (g._lit !== ls) { g._lit = ls; g.style.setProperty('--lit', ls); }
        var shown = still ? !narrow : (p >= REVEAL[i] || focusI === i);
        if (narrow && !still && focusI < 0) shown = shown && (i === REVEAL.length - 1 || p < REVEAL[i + 1]) && mo < 0.3;
        if (narrow && focusI >= 0) shown = focusI === i;
        labs[i].classList.toggle('show', shown);
        labs[i].classList.toggle('now', shown && l > 0.6 && mo < 0.5);
        if (shown) reached++;
      });
      track.classList.toggle('fig', mo > 0.92);
      if (on && dt) discover(dt);
    }
    function discover(dt) {
      for (var i = 0; i < notePos.length; i++) {
        if (found[i]) continue;
        var dx = notePos[i][0] - lamp.bx, dy = notePos[i][1] - lamp.by, d = Math.hypot(dx, dy);
        var off = Math.abs(wrapA(deg(Math.atan2(dy, dx)) - lamp.th));
        if (d < 1400 && off < 0.7 * (24 - 6 * (track.classList.contains('fig') ? 1 : 0))) { dwell[i] += dt; if (dwell[i] > 0.45) markFound(i); } else dwell[i] = Math.max(0, dwell[i] - dt);
      }
    }
    function markFound(i) {
      found[i] = true; nFound++; traceN[i].classList.add('found');
      count.textContent = nFound < notes.length ? nFound + ' of ' + notes.length + ' notes found' : 'All ' + notes.length + ' found. You read the whole wall.';
      if (nFound === notes.length) track.classList.add('complete');
    }
    function tick(now) {
      raf = 0;
      var dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016); last = now;
      frame(false, dt);
      var moving = Math.abs(vth) > 0.05 || performance.now() - handT < 3600 || dwell.some(function (d, i) { return d > 0 && !found[i]; });
      if (moving && seen) raf = requestAnimationFrame(tick); else last = 0;
    }
    function kick() { if (!raf && seen) raf = requestAnimationFrame(tick); }

    // ---------- hands ----------
    function aimAt(x, y) {
      var r = pin.getBoundingClientRect();
      handTh = lamp.th + wrapA(deg(Math.atan2(y - r.top - lamp.by, x - r.left - lamp.bx)) - lamp.th);
      handT = performance.now(); kick();
    }
    if (!reduce) pin.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && on) aimAt(e.clientX, e.clientY); }, { passive: true });
    if (touch && !reduce) pin.addEventListener('click', function (e) { if (!on || e.target.closest('a,button')) return; aimAt(e.clientX, e.clientY); });
    hitBs.forEach(function (b, i) {
      function point() { var c = centers[i], r = pin.getBoundingClientRect(); focusI = i; aimAt(r.left + c[0], r.top + c[1]); frame(true); }
      b.addEventListener('click', point);
      b.addEventListener('focus', point);
      b.addEventListener('blur', function () { if (focusI === i) { focusI = -1; frame(true); } });
    });

    // ---------- the scroll ----------
    function length() { track.style.height = still ? '' : Math.round(window.innerHeight * 3.4) + 'px'; }
    length();
    var reel = still ? null : FA.Reel.add(track, { start: [0, 0], end: [1, 1], update: function (p) { P = p; frame(true); kick(); } });
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) kick(); }, { rootMargin: '100px 0px' }).observe(track);
    window.addEventListener('resize', function () { length(); layout(); if (reel) reel.refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    layout();
    return { on: function () {}, track: track };
  }

  window.FA = window.FA || {};
  window.FA.About = { mount: mount };
})();
