/* Field Alive: the opening.
   The first frame is a black box on the bench, seen from straight above: flaps shut, a strip of tape across the
   crack, and light leaking out through it. The flaps crack, swing open one pair after the other, and the camera
   goes down into the box. Its floor is the room, and the room is the hero: the camera lands when the floor fills
   the screen at exactly 1:1, so nothing swaps at the end. Then the monitor prints the name and the room's light
   switches on (index.html).
   The whole frame is computed, not keyframed: a camera height H over the bench, a perspective projection, and
   four flaps turning on their hinges. The hero itself is the floor, scaled by the same projection.
   It plays on a fresh load and on reload, never when the page opens at an anchor. A scroll, a key, a click, the
   skip button or the page being hidden finishes it at once: the rest of the descent runs in a few frames and
   the page is usable. Reduced motion: the box is already open and the light fills it, then the room fades in.
   This file runs as soon as its markup is parsed (top of <body>), so the first paint is already the box.
   FA.Open = { on, landed(fn), left() } */
(function () {
  var root = document.documentElement, box = document.getElementById('faOpen'), skipB = document.getElementById('faSkip');
  var landFns = [], landedYet = false, finished = false;
  function landed(fn) { if (landedYet) fn(); else landFns.push(fn); }
  function land() { if (landedYet) return; landedYet = true; var f = landFns; landFns = []; f.forEach(function (fn) { try { fn(); } catch (e) {} }); }
  var api = { on: false, landed: landed, left: function () { return 0; } };
  window.FA = window.FA || {}; FA.Open = api;
  function gone() { if (box && box.parentNode) box.parentNode.removeChild(box); if (skipB && skipB.parentNode) skipB.parentNode.removeChild(skipB); }
  if (!box || !root.classList.contains('fa-intro') || !window.requestAnimationFrame) { root.classList.remove('fa-intro', 'fa-still'); gone(); landedYet = true; return; }
  api.on = true;
  var still = root.classList.contains('fa-still');

  function c01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sm(t) { t = c01(t); return t * t * (3 - 2 * t); }
  function io(t) { t = c01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function eo(t) { t = c01(t); return 1 - Math.pow(1 - t, 3); }
  function seg(t, a, b) { return c01((t - a) / (b - a)); }
  function f1(v) { return Math.round(v * 10) / 10; }

  var NS = 'http://www.w3.org/2000/svg';
  var desk = box.querySelector('.fo-desk'), wood = box.querySelector('.fo-wood'), shade = box.querySelector('.fo-shadow'),
      glowEl = box.querySelector('.fo-glow'), ao = box.querySelector('.fo-ao'), floorEl = box.querySelector('.fo-floor'),
      seam = box.querySelector('.fo-seam'), svg = box.querySelector('svg'), wallsG = svg.querySelector('.fo-walls'),
      rimP = svg.querySelector('.fo-rim'), flapsG = svg.querySelector('.fo-flaps');
  var walls = [].slice.call(wallsG.querySelectorAll('polygon')), grads = [].slice.call(svg.querySelectorAll('.fo-wg'));

  // ---------- the world ----------
  // the floor of the box is the screen, at camera height F: half-sizes fx, fy. Its walls rise BH to the rim.
  var VW, VH, F, fx, fy, AL, AS, wide, BH, TK, H0, H1, cx, cy, phone;
  function measure() {
    VW = root.clientWidth || window.innerWidth; VH = window.innerHeight;
    wide = VW >= VH; phone = Math.min(VW, VH) < 700;
    F = Math.max(VW, VH) * (wide ? 0.66 : 0.6);
    fx = VW / 2; fy = VH / 2; AL = wide ? fx : fy; AS = wide ? fy : fx;
    BH = F * 0.42; TK = F * 0.016;
    H1 = F; H0 = F * (phone ? 3.1 : 3.9);
    cx = VW / 2; cy = VH / 2;
    svg.setAttribute('viewBox', '0 0 ' + VW + ' ' + VH);
  }
  measure();
  var H = H0;
  function pj(x, y, z) { var k = F / (H - z); return [cx + x * k, cy + y * k]; }
  // long and short axes: the long flaps hinge along the long sides and meet in the middle
  function xy(L, S) { return wide ? [L, S] : [S, L]; }

  // four flaps; th is the hinge angle: 0 shut and lying over the mouth, 180 flat on the bench outside
  var FL = [
    { long: true, sg: -1 }, { long: true, sg: 1 },
    { long: false, sg: -1 }, { long: false, sg: 1 }
  ];
  FL.forEach(function (f) {
    f.g = document.createElementNS(NS, 'g');
    f.face = document.createElementNS(NS, 'polygon');
    f.g.appendChild(f.face);
    if (f.long) { f.tape = document.createElementNS(NS, 'polygon'); f.tape.setAttribute('class', 'fo-tape'); f.g.appendChild(f.tape); }
    flapsG.appendChild(f.g);
    f.th = 0;
  });
  // a point on a flap: u along its hinge (from the middle), v out from the hinge (0 .. depth)
  function flapPt(f, u, v) {
    var c = Math.cos(f.th * Math.PI / 180), s = Math.sin(f.th * Math.PI / 180), L, S;
    if (f.long) { L = u; S = f.sg * AS - f.sg * v * c; }
    else { S = u; L = f.sg * AL - f.sg * v * c; }
    var p = xy(L, S);
    return pj(p[0], p[1], BH + v * s);
  }
  function quad(pts) { return pts.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' '); }
  function mix(a, b, t) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')'; }
  var OUT0 = [27, 22, 18], OUT1 = [14, 11, 9], IN0 = [17, 13, 10], IN1 = [58, 40, 25];

  function paintFlaps(glow) {
    FL.forEach(function (f) {
      var d = f.long ? AS : AS * 0.9, half = f.long ? AL : AS * 0.985, taper = f.long ? 0 : d * 0.08;
      f.d = d;
      f.face.setAttribute('points', quad([flapPt(f, -half, 0), flapPt(f, half, 0), flapPt(f, half - taper, d), flapPt(f, -half + taper, d)]));
      var c = Math.cos(f.th * Math.PI / 180), s = Math.abs(Math.sin(f.th * Math.PI / 180));
      // the outside of the box is matte black; once a flap turns over you see its inside, lit from the box
      if (c >= 0) f.face.setAttribute('fill', mix(OUT0, OUT1, 0.4 + 0.6 * (1 - c)));
      else f.face.setAttribute('fill', mix(IN0, IN1, glow * (0.3 + 0.7 * s)));
      if (f.tape) {
        var w = Math.min(AL * 0.07, AS * 0.22), tl = d * 0.34, show = c > 0.02;
        f.tape.setAttribute('points', show ? quad([flapPt(f, -w, d - tl), flapPt(f, w, d - tl), flapPt(f, w, d), flapPt(f, -w, d)]) : '');
      }
      f.z = BH + (d / 2) * Math.sin(f.th * Math.PI / 180) + (f.long ? 0.01 : 0);
    });
    FL.slice().sort(function (a, b) { return a.z - b.z; }).forEach(function (f) { flapsG.appendChild(f.g); });
  }

  // ---------- one frame ----------
  var s0 = F / H0;
  function frame(st) {
    H = st.H;
    var s = F / H, rs = F / (H - BH);
    // the bench and everything on it share the floor's plane, so they scale with it
    var fl = cx - fx * s, ft = cy - fy * s, fr = cx + fx * s, fb = cy + fy * s;
    desk.style.clipPath = 'polygon(evenodd, 0 0, ' + VW + 'px 0, ' + VW + 'px ' + VH + 'px, 0 ' + VH + 'px, 0 0, '
      + f1(fl) + 'px ' + f1(ft) + 'px, ' + f1(fr) + 'px ' + f1(ft) + 'px, ' + f1(fr) + 'px ' + f1(fb) + 'px, ' + f1(fl) + 'px ' + f1(fb) + 'px, ' + f1(fl) + 'px ' + f1(ft) + 'px)';
    wood.style.transform = 'scale(' + (s / s0).toFixed(4) + ')';
    shade.style.transform = 'translate(' + f1(VW * 0.012 * rs) + 'px,' + f1(VH * 0.03 * rs) + 'px) scale(' + (rs * 1.16).toFixed(4) + ')';
    glowEl.style.transform = 'scale(' + (rs * 1.9).toFixed(4) + ')';
    glowEl.style.opacity = st.glow.toFixed(3);
    ao.style.transform = 'scale(' + s.toFixed(4) + ')';
    if (still) floorEl.style.transform = 'scale(' + s.toFixed(4) + ')';
    if (hero) hero.style.transform = still ? '' : 'scale(' + s.toFixed(5) + ')';
    // the inside walls, from the floor's edge up to the rim
    var R = [pj(-fx, -fy, BH), pj(fx, -fy, BH), pj(fx, fy, BH), pj(-fx, fy, BH)];
    var Q = [[fl, ft], [fr, ft], [fr, fb], [fl, fb]];
    var showWalls = H - BH > F * 0.02;
    walls.forEach(function (w, i) {
      var j = (i + 1) % 4;
      w.setAttribute('points', showWalls ? quad([R[i], R[j], Q[j], Q[i]]) : '');
      var g = grads[i], mq = [(Q[i][0] + Q[j][0]) / 2, (Q[i][1] + Q[j][1]) / 2], mr = [(R[i][0] + R[j][0]) / 2, (R[i][1] + R[j][1]) / 2];
      g.setAttribute('x1', f1(mq[0])); g.setAttribute('y1', f1(mq[1])); g.setAttribute('x2', f1(mr[0])); g.setAttribute('y2', f1(mr[1]));
    });
    var E = [pj(-fx - TK, -fy - TK, BH), pj(fx + TK, -fy - TK, BH), pj(fx + TK, fy + TK, BH), pj(-fx - TK, fy + TK, BH)];
    rimP.setAttribute('d', showWalls ? 'M' + quad(E).replace(/ /g, 'L') + 'Z M' + quad(R).replace(/ /g, 'L') + 'Z' : '');
    FL[0].th = st.th[0]; FL[1].th = st.th[1]; FL[2].th = st.th[2]; FL[3].th = st.th[3];
    paintFlaps(st.glow);
    // light through the crack between the long flaps
    var a = flapPt(FL[0], -AL, AS), b = flapPt(FL[0], AL, AS), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    seam.style.transform = 'translate(' + f1(a[0]) + 'px,' + f1(a[1]) + 'px) rotate(' + (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI).toFixed(2) + 'deg) scaleX(' + (len / 100).toFixed(4) + ')';
    seam.style.opacity = st.seam.toFixed(3);
    box.style.opacity = (1 - st.out).toFixed(3);
  }

  // ---------- the timeline (ms) ----------
  var K = phone ? 0.86 : 1, END = 2850 * K;
  function at(t) {
    t = t / K;
    var push = 1 - eo(seg(t, 0, 1000)), Hpre = H0 * (1 + 0.04 * push), dive = io(seg(t, 1250, 2750));
    // the camera height falls geometrically, so the zoom keeps one steady rate
    var Hc = Hpre * Math.pow(H1 / Hpre, dive);
    var crack = 5 * sm(seg(t, 420, 880));
    function open(t0) { var o = io(seg(t, t0, t0 + 560)); return crack + (198 - crack) * o; }
    return {
      H: Hc,
      th: [open(900), open(965), 198 * io(seg(t, 1150, 1660)), 198 * io(seg(t, 1215, 1725))],
      glow: c01(0.14 + 0.3 * sm(seg(t, 0, 900)) + 0.56 * sm(seg(t, 950, 1500))),
      seam: sm(seg(t, 80, 760)) * (1 - sm(seg(t, 980, 1180))),
      out: sm(seg(t, 2560, 2850)),
      dive: dive
    };
  }
  function stillState() { return { H: H0, th: [198, 198, 198, 198], glow: 1, seam: 0, out: 0, dive: 0 }; }

  var hero = null, raf = 0, t0 = 0, base = 0, speed = 1, started = false;
  function now() { return base + (performance.now() - t0) * speed; }
  api.left = function () { return finished ? 0 : started ? Math.max(0, END - now()) : END + 400; };

  function tick() {
    raf = 0;
    if (finished) return;
    var t = now();
    var st = at(Math.min(t, END));
    frame(st);
    if (st.dive > 0.965) land();
    if (t >= END) { finish(true); return; }
    raf = requestAnimationFrame(tick);
  }
  function start() {
    if (started || finished) return;
    started = true;
    hero = document.getElementById('top');
    if (hero) hero.style.transformOrigin = f1(cx) + 'px ' + f1(cy) + 'px';
    if (still) {
      frame(stillState());
      setTimeout(function () { land(); box.classList.add('fo-fade'); setTimeout(function () { finish(false); }, 650); }, 900);
      return;
    }
    if (hero) hero.style.transform = 'scale(' + s0.toFixed(5) + ')';
    t0 = performance.now(); base = 0; speed = 1;
    raf = requestAnimationFrame(tick);
  }
  // the rest of the descent in a few frames, then out of the way
  var hurried = false;
  function hurry() {
    if (finished || hurried) return;
    hurried = true;
    box.style.pointerEvents = 'none';
    if (still || !started) { land(); finish(false); return; }
    var t = now();
    base = Math.max(t, 1500 * K); t0 = performance.now(); speed = Math.max(1, (END - base) / 240);
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf); raf = 0;
    if (!hero) hero = document.getElementById('top');
    if (hero) { hero.style.transform = ''; hero.style.transformOrigin = ''; }
    land();
    root.classList.remove('fa-intro', 'fa-still');
    gone();
    off();
    // the hero was scaled while the camera came in, so anything that measured it during the opening (the dive,
    // the wire) measured a shrunken room: have everything measure again now that it is at rest
    try { window.dispatchEvent(new Event('resize')); } catch (e) {}
  }

  // ---------- what ends it early ----------
  var KEYS_IGNORED = { Tab: 1, Shift: 1, Control: 1, Alt: 1, Meta: 1, CapsLock: 1 };
  function onKey(e) { if (!KEYS_IGNORED[e.key]) hurry(); }
  function onScroll() { if (window.scrollY > 2) hurry(); }
  function onHide() { if (document.hidden) finish(); }
  var evs = [['wheel', hurry, { passive: true }], ['touchstart', hurry, { passive: true }], ['pointerdown', hurry, { passive: true }],
             ['keydown', onKey, false], ['scroll', onScroll, { passive: true }], ['hashchange', hurry, false],
             ['resize', function () { finish(); }, false], ['pagehide', function () { finish(); }, false]];
  function on() { evs.forEach(function (e) { window.addEventListener(e[0], e[1], e[2]); }); document.addEventListener('visibilitychange', onHide); }
  function off() { evs.forEach(function (e) { window.removeEventListener(e[0], e[1], e[2]); }); document.removeEventListener('visibilitychange', onHide); }
  on();
  if (skipB) skipB.addEventListener('click', function () { hurry(); });

  // first paint: the shut box, before anything else has loaded
  frame(still ? stillState() : at(0));
  // it starts once the page and its type are ready, so the room the camera lands in is the real one; a slow
  // font never holds it for long
  function ready() {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fonts, new Promise(function (r) { setTimeout(r, 1100); })]).then(start);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  // never left standing, whatever happens to the timers
  setTimeout(function () { if (!finished) finish(); }, 6500);
  // back and forward through the history: a page restored from the cache never shows a half-open box
  window.addEventListener('pageshow', function (e) { if (e.persisted && !finished) finish(); });
})();
