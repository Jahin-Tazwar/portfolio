/* Field Alive: the opening.
   The first frame is a sealed enclosure on the bench, seen from straight above: matte black, a machined lip, a lid
   in two panels that meet on one seam, and a brass cam across the seam holding them. Warm light leaks along the
   seam. The cam turns a quarter, the seal lets go, the panels run back into pockets under the lip, and the camera
   goes down past a mounting frame into the enclosure. Its floor is the room, and the room is the hero: the camera
   lands when the floor fills the screen at exactly 1:1, so nothing swaps at the end. Then the monitor prints the
   name and the room's light switches on (index.html).
   The whole frame is computed, not keyframed: a camera height H over the bench and a perspective projection.
   The hero itself is the floor, scaled by the same projection.
   It plays on a fresh load and on reload, never when the page opens at an anchor. A scroll, a key, a click, the
   skip button or the page being hidden finishes it at once: the rest of the descent runs in a few frames and
   the page is usable. Reduced motion: the enclosure is already open and the light fills it, then the room fades in.
   This file runs as soon as its markup is parsed (top of <body>), so the first paint is already the enclosure.
   FA.Open = { on, landed(fn), left() } */
(function () {
  var root = document.documentElement, box = document.getElementById('faOpen'), desk = document.getElementById('faDesk'), skipB = document.getElementById('faSkip');
  var landFns = [], landedYet = false, finished = false;
  function landed(fn) { if (landedYet) fn(); else landFns.push(fn); }
  function land() { if (landedYet) return; landedYet = true; var f = landFns; landFns = []; f.forEach(function (fn) { try { fn(); } catch (e) {} }); }
  var api = { on: false, landed: landed, left: function () { return 0; } };
  window.FA = window.FA || {}; FA.Open = api;
  function gone() { [box, desk, skipB].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); }); }
  if (!box || !desk || !root.classList.contains('fa-intro') || !window.requestAnimationFrame) { root.classList.remove('fa-intro', 'fa-still'); gone(); landedYet = true; return; }
  api.on = true;
  var still = root.classList.contains('fa-still');

  function c01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sm(t) { t = c01(t); return t * t * (3 - 2 * t); }
  function io(t) { t = c01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function eo(t) { t = c01(t); return 1 - Math.pow(1 - t, 3); }
  function seg(t, a, b) { return c01((t - a) / (b - a)); }
  function f1(v) { return Math.round(v * 10) / 10; }

  var wood = desk.querySelector('.fo-wood'), shade = desk.querySelector('.fo-shadow'),
      glowEl = desk.querySelector('.fo-glow'), ao = box.querySelector('.fo-ao'), floorEl = box.querySelector('.fo-floor'),
      seam = box.querySelector('.fo-seam'), svg = box.querySelector('.fo-svg'), top = box.querySelector('.fo-top'),
      wallsG = svg.querySelector('.fo-walls'), rimP = svg.querySelector('.fo-rim'), frameP = svg.querySelector('.fo-frame'),
      lamp = svg.querySelector('#foLamp');
  var walls = [].slice.call(wallsG.querySelectorAll('polygon')), grads = [].slice.call(svg.querySelectorAll('.fo-wg'));
  var studs = [].slice.call(svg.querySelectorAll('.fo-stud'));
  var panels = [-1, 1].map(function (sg) {
    return { sg: sg, top: svg.querySelector('.fo-p' + (sg < 0 ? 'a' : 'b')), side: svg.querySelector('.fo-s' + (sg < 0 ? 'a' : 'b')),
             seal: svg.querySelector('.fo-g' + (sg < 0 ? 'a' : 'b')) };
  });
  var cam = { shadow: top.querySelector('.fo-camsh'), disc: top.querySelector('.fo-cam'), bar: top.querySelector('.fo-tongue'), slot: top.querySelector('.fo-slot') };

  // ---------- the world ----------
  // the floor of the enclosure is the screen, at camera height F: half-sizes fx, fy. Its walls rise BH to a
  // machined lip TK wide. A mounting frame sits inside at half depth. Two lid panels close the mouth, meeting on
  // one seam; a brass cam on the seam holds them. AL and AS are the long and short half-axes.
  var VW, VH, F, fx, fy, AL, AS, wide, BH, TK, PT, ZF, FW, H0, H1, cx, cy, phone, CR;
  function measure() {
    VW = root.clientWidth || window.innerWidth; VH = window.innerHeight;
    wide = VW >= VH; phone = Math.min(VW, VH) < 700;
    F = Math.max(VW, VH) * (wide ? 0.66 : 0.6);
    fx = VW / 2; fy = VH / 2; AL = wide ? fx : fy; AS = wide ? fy : fx;
    BH = F * 0.42; TK = F * 0.034; PT = F * 0.022; ZF = BH * 0.5; FW = Math.min(fx, fy) * 0.1; CR = AS * (phone ? 0.13 : 0.09);
    H1 = F; H0 = F * (phone ? 3.1 : 3.9);
    cx = VW / 2; cy = VH / 2;
    svg.setAttribute('viewBox', '0 0 ' + VW + ' ' + VH);
    top.setAttribute('viewBox', '0 0 ' + VW + ' ' + VH);
    // the lamp is fixed over the bench, so the light on the lid stays put while the panels move under it
    lamp.setAttribute('x1', f1(VW * 0.3)); lamp.setAttribute('y1', f1(VH * 0.18)); lamp.setAttribute('x2', f1(VW * 0.72)); lamp.setAttribute('y2', f1(VH * 0.86));
  }
  measure();
  var H = H0;
  function pj(x, y, z) { var k = F / (H - z); return [cx + x * k, cy + y * k]; }
  // a point in long/short coordinates
  function pl(L, S, z) { return wide ? pj(L, S, z) : pj(S, L, z); }
  function quad(pts) { return pts.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' '); }
  function rect(L0, L1, S0, S1, z) { return quad([pl(L0, S0, z), pl(L1, S0, z), pl(L1, S1, z), pl(L0, S1, z)]); }
  function ring(x, y, z) { var a = pj(-x, -y, z), b = pj(x, y, z); return 'M' + f1(a[0]) + ',' + f1(a[1]) + 'H' + f1(b[0]) + 'V' + f1(b[1]) + 'H' + f1(a[0]) + 'Z'; }

  // ---------- one frame ----------
  // st: H camera height, cam 0..1 quarter turn of the cam, g half the gap the seal opens, d how far each panel has
  // slid into its pocket, glow the light the open enclosure throws up, seam the leak, out the fade
  var s0 = F / H0;
  function frame(st) {
    H = st.H;
    var s = F / H, rs = F / (H - BH);
    var fl = cx - fx * s, ft = cy - fy * s, fr = cx + fx * s, fb = cy + fy * s;
    wood.style.transform = 'scale(' + (s / s0).toFixed(4) + ')';
    shade.style.transform = 'translate(' + f1(VW * 0.012 * rs) + 'px,' + f1(VH * 0.03 * rs) + 'px) scale(' + (rs * 1.2).toFixed(4) + ')';
    glowEl.style.transform = 'scale(' + (rs * 1.9).toFixed(4) + ')';
    glowEl.style.opacity = st.glow.toFixed(3);
    ao.style.transform = 'scale(' + s.toFixed(4) + ')';
    if (still) floorEl.style.transform = 'scale(' + s.toFixed(4) + ')';
    if (hero) hero.style.transform = still ? '' : 'scale(' + s.toFixed(5) + ')';
    var showWalls = H - BH > F * 0.02;
    // the inside walls, from the floor's edge up to the lip
    var R = [pj(-fx, -fy, BH), pj(fx, -fy, BH), pj(fx, fy, BH), pj(-fx, fy, BH)];
    var Q = [[fl, ft], [fr, ft], [fr, fb], [fl, fb]];
    walls.forEach(function (w, i) {
      var j = (i + 1) % 4;
      w.setAttribute('points', showWalls ? quad([R[i], R[j], Q[j], Q[i]]) : '');
      var g = grads[i], mq = [(Q[i][0] + Q[j][0]) / 2, (Q[i][1] + Q[j][1]) / 2], mr = [(R[i][0] + R[j][0]) / 2, (R[i][1] + R[j][1]) / 2];
      g.setAttribute('x1', f1(mq[0])); g.setAttribute('y1', f1(mq[1])); g.setAttribute('x2', f1(mr[0])); g.setAttribute('y2', f1(mr[1]));
    });
    // the mounting frame at half depth, and the four brass standoffs that hold it
    var showFrame = H - ZF > F * 0.02;
    frameP.setAttribute('d', showFrame ? ring(fx, fy, ZF) + ' ' + ring(fx - FW, fy - FW, ZF) : '');
    var kz = F / (H - ZF);
    studs.forEach(function (c, i) {
      var p = pj((i % 2 ? 1 : -1) * (fx - FW * 0.5), (i < 2 ? -1 : 1) * (fy - FW * 0.5), ZF);
      c.setAttribute('cx', f1(p[0])); c.setAttribute('cy', f1(p[1])); c.setAttribute('r', showFrame ? f1(FW * 0.2 * kz) : 0);
    });
    // the lid: two panels, each from its edge at the seam out to the lip, sliding under the lip into a pocket.
    // Their inner faces show once the seal opens: dark metal lit by the room, a thread of oxblood gasket on top
    panels.forEach(function (P) {
      var e = P.sg * (st.g + st.d), live = st.g + st.d < AL - 0.5;
      var o = P.sg * AL;
      var a = Math.min(e, o), b = Math.max(e, o);
      P.top.setAttribute('points', live && showWalls ? rect(a, b, -AS, AS, BH) : '');
      var gw = F * 0.0035;
      P.seal.setAttribute('points', live && showWalls && st.g > 0.2 ? rect(Math.min(e, e + P.sg * gw), Math.max(e, e + P.sg * gw), -AS, AS, BH) : '');
      P.side.setAttribute('points', live && showWalls && st.g > 0.2 ? quad([pl(e, -AS, BH), pl(e, AS, BH), pl(e, AS, BH - PT), pl(e, -AS, BH - PT)]) : '');
    });
    // the cam: a brass disc on the left panel, its tongue reaching across the seam into the right one. A quarter
    // turn lays the tongue along the seam, and the panels are free. It rides away with its panel.
    var cl = -(st.g + st.d) - CR * 1.15, camLive = cl > -AL + CR && showWalls;
    if (camLive) {
      var k = F / (H - BH), c = pl(cl, 0, BH), ang = st.cam * Math.PI / 2;
      var dl = Math.cos(ang), ds = Math.sin(ang);
      // the tongue, in long/short space, then projected
      var len = CR * 2.1, hw = CR * 0.27;
      var p0 = [cl - ds * hw, dl * hw], p1 = [cl + ds * hw, -dl * hw];
      var bar = [p0, p1, [p1[0] + dl * len, p1[1] + ds * len], [p0[0] + dl * len, p0[1] + ds * len]].map(function (q) { return pl(q[0], q[1], BH + PT * 0.1); });
      cam.bar.setAttribute('points', quad(bar));
      cam.disc.setAttribute('cx', f1(c[0])); cam.disc.setAttribute('cy', f1(c[1])); cam.disc.setAttribute('r', f1(CR * k));
      cam.shadow.setAttribute('cx', f1(c[0] + CR * k * 0.14)); cam.shadow.setAttribute('cy', f1(c[1] + CR * k * 0.22)); cam.shadow.setAttribute('r', f1(CR * k * 1.04));
      var s1 = pl(cl - dl * CR * 0.62, -ds * CR * 0.62, BH), s2 = pl(cl + dl * CR * 0.62, ds * CR * 0.62, BH);
      cam.slot.setAttribute('x1', f1(s1[0])); cam.slot.setAttribute('y1', f1(s1[1])); cam.slot.setAttribute('x2', f1(s2[0])); cam.slot.setAttribute('y2', f1(s2[1]));
      cam.slot.setAttribute('stroke-width', f1(CR * k * 0.16));
    }
    top.style.visibility = camLive ? '' : 'hidden';
    var E = [pj(-fx - TK, -fy - TK, BH), pj(fx + TK, -fy - TK, BH), pj(fx + TK, fy + TK, BH), pj(-fx - TK, fy + TK, BH)];
    rimP.setAttribute('d', showWalls ? 'M' + quad(E).replace(/ /g, 'L') + 'Z M' + quad(R).replace(/ /g, 'L') + 'Z' : '');
    // the leak along the seam: a hairline while the cam holds, brighter the moment the seal goes, gone once the
    // gap is wide enough to see the room itself
    var a1 = pl(0, -AS, BH), b1 = pl(0, AS, BH), ln = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]);
    seam.style.transform = 'translate(' + f1(a1[0]) + 'px,' + f1(a1[1]) + 'px) rotate(' + (Math.atan2(b1[1] - a1[1], b1[0] - a1[0]) * 180 / Math.PI).toFixed(2) + 'deg) scaleX(' + (ln / 100).toFixed(4) + ')';
    seam.style.opacity = st.seam.toFixed(3);
    box.style.opacity = desk.style.opacity = (1 - st.out).toFixed(3);
  }

  // ---------- the timeline (ms) ----------
  // the camera settles; light leaks along the seam; the cam turns a quarter; the seal lets go (a hair of travel, a
  // held beat); the panels run into their pockets, slow to start, as heavy machined plates do; the camera goes
  // down through the frame while they are still moving, and lands in the room
  var K = phone ? 0.86 : 1, END = 2900 * K;
  function at(t) {
    t = t / K;
    var push = 1 - eo(seg(t, 0, 1000)), Hpre = H0 * (1 + 0.04 * push), dive = io(seg(t, 1380, 2860));
    var Hc = Hpre * Math.pow(H1 / Hpre, dive);
    var g = F * 0.0045 * eo(seg(t, 980, 1070));
    var run = seg(t, 1150, 1980), d = (AL * 1.04) * (run < 0.5 ? 4 * run * run * run : 1 - Math.pow(-2 * run + 2, 3) / 2);
    var opened = c01((g + d) / AL);
    return {
      H: Hc, cam: io(seg(t, 560, 930)), g: g, d: d,
      glow: c01(0.08 + 0.92 * sm(opened * 1.6)),
      seam: (0.5 * sm(seg(t, 120, 720)) + 0.5 * sm(seg(t, 975, 1040))) * (1 - sm(seg(d, 0, F * 0.03))),
      out: sm(seg(t, 2640, 2900)),
      dive: dive
    };
  }
  function stillState() { return { H: H0, cam: 1, g: F * 0.0045, d: AL * 1.1, glow: 1, seam: 0, out: 0, dive: 0 }; }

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
      setTimeout(function () { land(); box.classList.add('fo-fade'); desk.classList.add('fo-fade'); setTimeout(function () { finish(false); }, 650); }, 900);
      return;
    }
    // the room comes up over the bench, cut to the screen: the camera's scale turns that cut into the box's floor
    if (hero) { hero.style.transform = 'scale(' + s0.toFixed(5) + ')'; hero.style.clipPath = 'inset(0 0 ' + f1(Math.max(0, hero.offsetHeight - VH)) + 'px 0)'; root.classList.add('fo-go'); }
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
    if (hero) { hero.style.transform = ''; hero.style.transformOrigin = ''; hero.style.clipPath = ''; }
    land();
    root.classList.remove('fa-intro', 'fa-still', 'fo-go');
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
  // a phone fires resize while the page loads and whenever its address bar settles, at the same size or a bar's
  // height off; only a real change of size (a turn of the phone, a resized window) ends the opening
  function onResize() { var w = root.clientWidth || window.innerWidth, h = window.innerHeight; if (Math.abs(w - VW) > 2 || Math.abs(h - VH) > 160) finish(); }
  var evs = [['wheel', hurry, { passive: true }], ['touchstart', hurry, { passive: true }], ['pointerdown', hurry, { passive: true }],
             ['keydown', onKey, false], ['scroll', onScroll, { passive: true }], ['hashchange', hurry, false],
             ['resize', onResize, false], ['pagehide', function () { finish(); }, false]];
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
