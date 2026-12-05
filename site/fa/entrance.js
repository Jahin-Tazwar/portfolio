/* Field Alive: the first-load moment. The hero's monitor runs a tiny NFA program that prints the name,
   and each printed letter lifts off the screen, arcs over the room and lands on its own byte in the heading.
   FA.Entrance.fly({ from, to, font, onLand, onDone }) -> { finish() }
     from: the printed characters on the monitor (elements), to: the heading's letters, same order.
   It only moves copies (aria-hidden) in a fixed layer; the real heading is never removed from the page.
   Any scroll, key, click or touch finishes it at once. Callers skip it entirely under reduced motion. */
(function () {
  var INK = '#1e1b16', OUT = '#8fe3b0';
  var SH0 = 'drop-shadow(0px 0px 0px rgba(30,27,22,0)) drop-shadow(0px 0px 0px rgba(30,27,22,0))';
  var SHUP = 'drop-shadow(9px 20px 10px rgba(30,27,22,0.2)) drop-shadow(22px 46px 26px rgba(30,27,22,0.16))';
  var SHREST = 'drop-shadow(2px 4px 2.5px rgba(30,27,22,0.24)) drop-shadow(8px 14px 15px rgba(30,27,22,0.2))';
  var DUR = 780, STAGGER = 46;

  function onScreen(r) { return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth; }
  function tf(x, y, rx, ry, rz, s) {
    return 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) perspective(600px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) rotate(' + rz + 'deg) scale(' + s.toFixed(3) + ')';
  }

  function fly(o) {
    var layer = document.createElement('div');
    layer.className = 'fa-fly'; layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    var cs = getComputedStyle(o.font), anims = [], lands = [], left = o.to.length, over = false;

    o.to.forEach(function (t, i) {
      var tr = t.getBoundingClientRect(), src = o.from && o.from[i], sr = src ? src.getBoundingClientRect() : null;
      var g = document.createElement('span');
      g.className = 'fa-glyph'; g.textContent = t.textContent;
      g.style.cssText = 'left:' + tr.left + 'px;top:' + tr.top + 'px;font-family:' + cs.fontFamily + ';font-weight:' + cs.fontWeight
        + ';font-size:' + cs.fontSize + ';line-height:' + cs.lineHeight + ';letter-spacing:' + cs.letterSpacing;
      layer.appendChild(g);

      // where it starts: on the monitor if the monitor is in view, otherwise just above its own slot
      var dx, dy, s0;
      if (sr && onScreen(sr)) {
        dx = (sr.left + sr.width / 2) - (tr.left + tr.width / 2);
        dy = (sr.top + sr.height / 2) - (tr.top + tr.height / 2);
        s0 = Math.max(0.08, sr.height / (tr.height || 1));
      } else { dx = 0; dy = -36; s0 = 1.08; }
      var dist = Math.hypot(dx, dy), lift = Math.min(170, 40 + dist * 0.24), sway = (i % 2 ? 1 : -1) * (4 + (i % 3) * 3);
      var mx = dx * 0.32, my = dy * 0.32 - lift;

      var a = g.animate([
        { offset: 0, transform: tf(dx, dy, 0, 0, 0, s0), opacity: 0, color: OUT, filter: SH0, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
        { offset: 0.1, opacity: 1 },
        { offset: 0.58, transform: tf(mx, my, -16, sway * 2.2, sway, 1.16), opacity: 1, color: INK, filter: SHUP, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' },
        { offset: 1, transform: tf(0, 0, 0, 0, 0, 1), opacity: 1, color: INK, filter: SHREST }
      ], { duration: DUR, delay: i * STAGGER, fill: 'backwards' });
      var landed = false;
      function land() {
        if (landed) return; landed = true;
        g.remove(); if (o.onLand) o.onLand(i);
        if (--left === 0) end();
      }
      a.onfinish = land;
      anims.push(a); lands.push(land);
    });

    var EV = ['wheel', 'pointerdown', 'keydown', 'touchstart', 'scroll'];
    // an interrupt lands every letter now, without waiting for another animation frame
    function finish() { anims.forEach(function (a, i) { a.onfinish = null; a.cancel(); lands[i](); }); }
    function end() {
      if (over) return; over = true;
      EV.forEach(function (e) { window.removeEventListener(e, finish, true); });
      layer.remove(); if (o.onDone) o.onDone();
    }
    EV.forEach(function (e) { window.addEventListener(e, finish, { capture: true, passive: true }); });
    if (!anims.length) end();
    return { finish: finish };
  }

  window.FA = window.FA || {};
  window.FA.Entrance = { fly: fly };
})();
