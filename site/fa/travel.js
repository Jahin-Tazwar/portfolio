/* Field Alive: Journey as a journey. The build log is a cable laid along the floor, and scrolling is the camera
   travelling down it. It passes the years as cards standing beside the cable, cranes up where the cable splits,
   and follows each strand down its own lane: the NFA lane is a line of code taken apart (tokens, a tree, the
   answer), the Gambit lane is a board with the positions a full search would have to read, the NFA-DB lane is a
   row of fixed-size pages with the real header bytes. Each lane ends at the lesson that build taught. The strands
   braid back together under a crimp at CUET, and past "now" the cable runs on downhill, toward what comes next.
   Every word is read from the flat build log in the page (the .jstep entries and the lesson notes), so there is
   one copy of the story. The flat log stays for reduced motion, short screens and no JavaScript.
   Scroll only moves a camera (one transform on one element, plus per-object fades), and it is a pure function
   of scroll position, so scrolling back flies the same path backwards. Nothing is pinned by script: the stage
   is position: sticky inside a tall track.
   FA.Travel.mount(section, { reduce, go(y) }) -> null when the flat log should stay. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var TAU = Math.PI * 2, PH = [0, TAU / 3, TAU * 2 / 3];
  var COL = ['var(--copper)', 'var(--brass)', 'var(--oxblood)'];
  var P = 900; // the stage's perspective, px

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function io(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  function mount(section, opts) {
    opts = opts || {};
    if (!section || opts.reduce || !window.FA || !FA.Reel) return null;
    // the travel needs some height to frame a card and the cable together
    if (window.innerHeight < 520 || window.innerWidth < 340) return null;
    var flat = section.querySelector('.journey'); if (!flat) return null;

    // ---------- the story, read from the flat log ----------
    var steps = [].slice.call(flat.querySelectorAll('.jstep')).map(function (s) {
      return { yr: s.querySelector('.yr').textContent, h: s.querySelector('h3').textContent, p: s.querySelector('p').innerHTML };
    });
    var forks = [].slice.call(flat.querySelectorAll('.jfork')).map(function (a) {
      var k = a.querySelector('.jk'); return { id: a.getAttribute('data-build'), name: a.firstChild.textContent, kind: k ? k.textContent : '' };
    });
    var lessons = {};
    section.querySelectorAll('#notes .note').forEach(function (n) {
      var k = n.querySelector('.k').textContent, b = n.querySelector('h4 button'), t = b ? b.firstChild.textContent : '';
      var id = /NFA-DB/.test(k) ? 'nfadb' : /Gambit/.test(k) ? 'gambit' : 'nfa';
      lessons[id] = { k: k, h: t, p: n.querySelector('.body').innerHTML };
    });
    if (steps.length < 4 || forks.length < 3) return null;

    // ---------- the stage ----------
    var track = el('div', 'jt'); track.setAttribute('role', 'region'); track.setAttribute('aria-label', 'The build log, travelled');
    var port = el('span', 'jt-port'); port.setAttribute('aria-hidden', 'true');
    var pin = el('div', 'jt-pin');
    var view = el('div', 'jt-view'), world = el('div', 'jt-world');
    view.appendChild(world); pin.appendChild(view);
    pin.appendChild(el('div', 'jt-haze'));
    var head = section.querySelector('.wrap > .reveal'); // "A build log, in order"
    var hud = el('div', 'jt-hud wrap');
    if (head) { head.classList.add('in'); hud.appendChild(head); }
    var prog = el('ol', 'jt-prog'); prog.setAttribute('aria-label', 'Stops on the way');
    hud.appendChild(prog);
    pin.appendChild(hud);
    track.appendChild(port); track.appendChild(pin);
    flat.parentNode.insertBefore(track, flat);
    section.classList.add('jt-on');
    // the signal's branch (fa/signal.js) comes off where the cable starts
    flat.removeAttribute('data-port');
    track.setAttribute('data-port', 'journey'); track.setAttribute('data-port-x', '.jt-port'); track.setAttribute('data-port-y', '.jt-port');

    var objs = [], S = 520, CW = 400;

    // ---------- building the world ----------
    function flatSvg(w, len, inner) {
      return '<svg viewBox="0 0 ' + w + ' ' + len + '" width="' + w + '" height="' + len + '" aria-hidden="true">' + inner + '</svg>';
    }
    function braid(w, len, phase0) {
      var c = w / 2, A = 9, WL = 120, out = '';
      for (var y = 60; y < len; y += 90) out += '<line class="tie" x1="' + (c - 34) + '" y1="' + y + '" x2="' + (c + 34) + '" y2="' + y + '"/>';
      out += '<line class="sheath" x1="' + c + '" y1="0" x2="' + c + '" y2="' + len + '"/>';
      for (var k = 0; k < 3; k++) {
        var d = '';
        for (var v = 0; v <= len; v += 6) d += (v ? 'L' : 'M') + (c + A * Math.sin(TAU * (v + phase0) / WL + PH[k])).toFixed(1) + ' ' + v;
        out += '<path class="st" style="stroke:' + COL[k] + '" d="' + d + '"/>';
      }
      return flatSvg(w, len, out);
    }
    // three strands leaving one point (or, flipped, arriving at one)
    function split(len, flip) {
      var w = 2 * S + 200, c = w / 2, out = '';
      for (var k = 0; k < 3; k++) {
        var lx = c + (k - 1) * S, a = flip ? len : 0, b = flip ? 0 : len;
        out += '<path class="st wide" style="stroke:' + COL[k] + '" d="M' + c + ' ' + a + 'C' + c + ' ' + (len / 2) + ' ' + lx + ' ' + (len / 2) + ' ' + lx + ' ' + b + '"/>';
      }
      return flatSvg(w, len, out);
    }
    function lane(k, len) {
      var w = 120, c = 60, out = '';
      for (var y = 40; y < len; y += 90) out += '<line class="tie" x1="' + (c - 30) + '" y1="' + y + '" x2="' + (c + 30) + '" y2="' + y + '"/>';
      out += '<line class="st wide" style="stroke:' + COL[k] + '" x1="' + c + '" y1="0" x2="' + c + '" y2="' + len + '"/>';
      return flatSvg(w, len, out);
    }
    function board() {
      var n = 8, s = 40, out = '';
      for (var r = 0; r < n; r++) for (var f = 0; f < n; f++) out += '<rect class="' + ((r + f) % 2 ? 'dk' : 'lt') + '" x="' + f * s + '" y="' + r * s + '" width="' + s + '" height="' + s + '"/>';
      out += '<rect class="edge" x="0" y="0" width="' + n * s + '" height="' + n * s + '"/>';
      return flatSvg(n * s, n * s, out);
    }

    // o: { node, x, y (up is negative), d (depth), flat, w, h, sx (lateral scale applies), kind, rise }
    function put(node, o) { o.node = node; world.appendChild(node); objs.push(o); return o; }
    function addFlat(html, x, d, w, len, cls, tilt) {
      var n = el('div', 'jt-flat ' + (cls || ''), html);
      return put(n, { x: x, y: 0, d: d, w: w, len: len, flat: true, tilt: tilt || 0 });
    }
    function addCard(html, x, d, cls, extra) {
      var n = el('div', 'jt-obj ' + cls, html);
      var o = { x: x, y: 0, d: d, card: true, rise: true };
      for (var k in extra) o[k] = extra[k];
      return put(n, o);
    }
    function stepCard(s) {
      return '<div class="yr">' + esc(s.yr) + '</div><h3>' + esc(s.h) + '</h3><p>' + s.p + '</p>';
    }
    function lessonCard(id) {
      var l = lessons[id]; if (!l) return '';
      return '<div class="k">' + esc(l.k) + '</div><h4>' + esc(l.h) + '</h4><p>' + l.p + '</p>';
    }

    var D = {}; // depths, named
    function build() {
      world.innerHTML = ''; objs = [];
      var W = pin.clientWidth || window.innerWidth;
      S = Math.round(520 * clamp(W / 1100, 0.46, 1));
      CW = Math.min(440, Math.round(W * 0.8));
      pin.style.setProperty('--cw', CW + 'px');
      var side = CW / 2 + (W < 600 ? 24 : 70);
      var lx = [-S, 0, S];
      D = { p1: 500, p2: 1350, fork: 1650, forkEnd: 2250, signs: 2330, code: 2600, tok: 2760, tree: 3080, ans: 3300, l0: 3560,
            board: 3800, l1: 4500, pages: 4720, l2: 5200, merge: 5300, crimp: 5900, p3: 6000, slope: 6500, p4: 6680 };

      // the cable: braided, split, three lanes, merged, braided, then downhill
      addFlat(braid(120, D.fork + 900, 0), -60, -900, 120, D.fork + 900);
      addFlat(split(D.forkEnd - D.fork, false), -(S + 100), D.fork, 2 * S + 200, D.forkEnd - D.fork);
      for (var k = 0; k < 3; k++) addFlat(lane(k, D.merge - D.forkEnd), lx[k] - 60, D.forkEnd, 120, D.merge - D.forkEnd);
      addFlat(split(D.crimp - D.merge, true), -(S + 100), D.merge, 2 * S + 200, D.crimp - D.merge);
      addFlat(braid(120, D.slope - D.crimp, 30), -60, D.crimp, 120, D.slope - D.crimp);
      addFlat(braid(120, 1100, 60), -60, D.slope, 120, 1100, 'slope', 24);

      // the years beside the cable
      addCard(stepCard(steps[0]), -side, D.p1, 'jt-card');
      addCard(stepCard(steps[1]), side, D.p2, 'jt-card');
      // where each strand leaves, a sign you can follow to the build
      forks.forEach(function (f, i) {
        var a = '<a class="jt-go" href="#work" data-build="' + esc(f.id) + '"><b>' + esc(f.name) + '</b><span>' + esc(f.kind) + '</span></a>';
        addCard(a, lx[i], D.signs, 'jt-sign s' + i, { far: 2600, wide: true });
      });

      // NFA: one line of code, taken apart the way the interpreter takes it apart
      addCard('<code>print(1 + 2 * 3)</code>', lx[0], D.code, 'jt-src');
      ['print', '(', '1', '+', '2', '*', '3', ')'].forEach(function (t, i) {
        addCard('<span>' + esc(t) + '</span>', lx[0] + (i - 3.5) * 46 * clamp(S / 520, 0.6, 1), D.tok + i * 16, 'jt-tok', { lift: true });
      });
      addCard('<svg viewBox="0 0 220 150" aria-hidden="true"><path d="M110 34L60 82M110 34L160 82M160 82L126 128M160 82L194 128"/>'
        + '<g><circle cx="110" cy="28" r="17"/><text x="110" y="34">+</text></g><g><circle cx="60" cy="88" r="17"/><text x="60" y="94">1</text></g>'
        + '<g><circle cx="160" cy="88" r="17"/><text x="160" y="94">*</text></g><g><circle cx="126" cy="128" r="15"/><text x="126" y="134">2</text></g>'
        + '<g><circle cx="194" cy="128" r="15"/><text x="194" y="134">3</text></g></svg><span class="cap">the tree it parses to</span>', lx[0], D.tree, 'jt-tree');
      addCard('<b>7</b><span>printed</span>', lx[0], D.ans, 'jt-ans');
      addCard(lessonCard('nfa'), lx[0], D.l0, 'jt-lesson c0');

      // Gambit: a board on the floor, and how many positions each extra ply asks for
      addFlat(board(), lx[1] - 160, D.board, 320, 320, 'jt-board');
      addCard('<span aria-hidden="true">&#9822;</span>', lx[1] + 60, D.board + 230, 'jt-knight', { lift: true });
      [['20', '1 ply'], ['400', '2 plies'], ['8,902', '3 plies'], ['197,281', '4 plies']].forEach(function (n, i) {
        addCard('<b>' + n[0] + '</b><span>' + n[1] + '</span>', lx[1] + (i % 2 ? 1 : -1) * (230 * clamp(S / 520, 0.5, 1) + i * 8), D.board + 40 + i * 90, 'jt-num', { y: -(30 + i * 34), lift: true });
      });
      addCard('<span>positions a full search reaches from the start, before alpha-beta cuts any. Gambit searches four plies.</span>', lx[1], D.board + 420, 'jt-note');
      addCard(lessonCard('gambit'), lx[1], D.l1, 'jt-lesson c1');

      // NFA-DB: fixed-size pages standing in a row, the first one carrying the real header
      var hdr = '<i>magic</i><b>4E 46 41 2D 44 42 00 00</b><i>version</i><b>01 00 00 00</b><i>page size</i><b>00 10 00 00</b>';
      for (var j = 0; j < 4; j++) {
        addCard(j ? '<i>page ' + j + '</i><span class="blank"></span><i>4096 bytes</i>' : '<i>page 0</i>' + hdr, lx[2] + (j - 1.5) * 10, D.pages + j * 70, 'jt-page' + (j ? '' : ' head'), { lift: true, domino: j });
      }
      addCard(lessonCard('nfadb'), lx[2], D.l2, 'jt-lesson c2');

      // the crimp where the strands come back together, then CUET and now
      addCard('<i></i>', 0, D.crimp, 'jt-crimp', { y: 30 });
      addCard(stepCard(steps[2]), -side, D.p3, 'jt-card');
      addCard(stepCard(steps[3]), side, D.p4, 'jt-card last');

      objs.forEach(function (o) {
        o.w = o.w || o.node.offsetWidth; o.h = o.h || o.node.offsetHeight; o.op = -1; o.tf = '';
      });
      keys();
      ask(true);
    }

    // ---------- the camera path ----------
    // [progress, depth, x, height, pitch]. Pairs of equal keys are holds, so a card can be read.
    var K = [], STOPS = [];
    function keys() {
      var W2 = pin.clientWidth || window.innerWidth, side = CW / 2 + (W2 < 600 ? 24 : 70), lx = [-S, 0, S], f = W2 < 600 ? 0.94 : 0.78;
      K = [
        [0.000, -420, 0, 380, 22],
        [0.060, D.p1 - 100, -side * f, 210, 6],
        [0.105, D.p1 - 70, -side * f, 210, 6],
        [0.165, D.p2 - 100, side * f, 210, 6],
        [0.210, D.p2 - 70, side * f, 210, 6],
        [0.290, D.fork - 220, 0, 980, 44],
        [0.330, D.fork - 120, 0, 940, 42],
        [0.380, D.code - 120, lx[0], 220, 9],
        [0.425, D.tree - 120, lx[0], 240, 10],
        [0.450, D.ans - 130, lx[0], 220, 6],
        [0.480, D.l0 - 100, lx[0], 210, 6],
        [0.520, D.l0 - 70, lx[0], 210, 6],
        [0.570, D.board - 220, lx[1], 640, 36],
        [0.610, D.board + 20, lx[1], 560, 32],
        [0.650, D.l1 - 100, lx[1], 210, 6],
        [0.695, D.l1 - 70, lx[1], 210, 6],
        [0.740, D.pages - 160, lx[2], 260, 12],
        [0.775, D.l2 - 100, lx[2], 210, 6],
        [0.815, D.l2 - 70, lx[2], 210, 6],
        [0.875, D.crimp - 520, 0, 760, 34],
        [0.905, D.p3 - 100, -side * f, 210, 6],
        [0.940, D.p3 - 70, -side * f, 210, 6],
        [1.000, D.p4 - 90, side * 0.7, 300, 16]
      ];
      STOPS = [
        { l: steps[0].yr, p: 0.08 }, { l: steps[1].yr, p: 0.19 }, { l: 'the split', p: 0.31 },
        { l: forks[0].name, p: 0.49 }, { l: forks[1].name, p: 0.665 }, { l: forks[2].name, p: 0.79 },
        { l: steps[2].yr, p: 0.92 }, { l: steps[3].yr, p: 1 }
      ];
      prog.innerHTML = STOPS.map(function (s, i) { return '<li><button type="button" data-i="' + i + '"><i></i><span>' + esc(s.l) + '</span></button></li>'; }).join('');
    }
    function cam(p) {
      var i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
      var a = K[i], b = K[i + 1], t = io((p - a[0]) / (b[0] - a[0] || 1)), r = [];
      for (var k = 1; k < 5; k++) r.push(a[k] + (b[k] - a[k]) * t);
      return { d: r[0], x: r[1], h: r[2], pitch: r[3] };
    }

    // ---------- a frame ----------
    var last = -1, cur = 0;
    function paint(p) {
      cur = p;
      var c = cam(p);
      world.style.transform = 'rotateX(' + (-c.pitch).toFixed(2) + 'deg) translate3d(' + (-c.x).toFixed(1) + 'px,' + c.h.toFixed(1) + 'px,' + c.d.toFixed(1) + 'px)';
      for (var i = 0; i < objs.length; i++) {
        var o = objs[i], rel = o.d - c.d, op, tf;
        if (o.flat) {
          // the cable is always there; it only thins out into the haze far ahead (the haze layer does that)
          op = 1;
          tf = 'translate3d(' + o.x + 'px,0,' + (-o.d) + 'px) rotateX(' + (-90 + o.tilt) + 'deg)';
        } else {
          // fade in out of the distance, and out again as the camera reaches and passes it
          // only what is near and on this lane shows: the rest waits in the haze, or off to the side
          var far = o.far || 1500;
          op = clamp((far - rel) / 500, 0, 1) * clamp((rel + 30) / 90, 0, 1);
          if (!o.wide) op *= clamp(1 - (Math.abs(o.x - c.x) - 330) / 220, 0, 1);
          var up = 0, lie = 0;
          if (o.rise) {
            // things stand up off the floor as the camera comes, and lie back down behind it
            var e = sm((1900 - rel) / 900);
            lie = (1 - e) * 82;
            if (o.lift) up = -sm((1300 - rel) / 600) * 26;
            if (o.domino != null) lie = (1 - sm((1500 - rel - o.domino * 80) / 500)) * 88;
          }
          var face = c.pitch * 0.9; // turn to face the lens, the way a sign is set at a junction
          tf = 'translate3d(' + (o.x - o.w / 2).toFixed(1) + 'px,' + ((o.y || 0) + up - o.h).toFixed(1) + 'px,' + (-o.d) + 'px) rotateX(' + (face + lie).toFixed(2) + 'deg)';
        }
        if (tf !== o.tf) { o.tf = tf; o.node.style.transform = tf; }
        var q = Math.round(op * 100) / 100;
        if (q !== o.op) { o.op = q; o.node.style.opacity = q; o.node.style.visibility = q > 0 ? '' : 'hidden'; }
      }
      // the crimp closes as the camera arrives at CUET
      var crimp = objs.filter(function (o) { return o.node.classList.contains('jt-crimp'); })[0];
      if (crimp) crimp.node.style.setProperty('--k', sm((c.d - (D.crimp - 900)) / 500).toFixed(3));
      // which stop we are at
      var at = 0; STOPS.forEach(function (s, i) { if (p >= s.p - 0.07) at = i; });
      if (at !== last) {
        last = at;
        [].forEach.call(prog.querySelectorAll('button'), function (b, i) { b.classList.toggle('on', i === at); b.classList.toggle('past', i < at); if (i === at) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      }
    }
    var raf = 0, want = 0;
    function ask(force) { if (force) last = -1; if (!raf) raf = requestAnimationFrame(function () { raf = 0; paint(want); }); }

    // the track: its height is the length of the journey
    function length() {
      var vh = window.innerHeight;
      track.style.height = Math.round(vh * (window.innerWidth < 700 ? 8.2 : 7.6)) + 'px';
    }
    length(); build();
    var reel = FA.Reel.add(track, { start: [0, 0], end: [1, 1], update: function (p) { want = p; ask(); } });

    // the stops are a way to jump along the path
    prog.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var s = STOPS[+b.getAttribute('data-i')], r = track.getBoundingClientRect();
      var y = r.top + window.scrollY + s.p * (track.offsetHeight - window.innerHeight);
      if (opts.go) opts.go(y); else window.scrollTo({ top: y, behavior: 'smooth' });
    });
    // tabbing onto a link inside the world moves the camera to it, so focus never sits on something unseen
    world.addEventListener('focusin', function (e) {
      var a = e.target.closest('.jt-go'); if (!a) return;
      var r = track.getBoundingClientRect(), y = r.top + window.scrollY + 0.335 * (track.offsetHeight - window.innerHeight);
      if (Math.abs(cur - 0.335) > 0.03) window.scrollTo({ top: y });
    });
    var rw = window.innerWidth;
    window.addEventListener('resize', function () {
      length();
      if (Math.abs(window.innerWidth - rw) > 40) { rw = window.innerWidth; build(); } else ask(true);
      reel.refresh();
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { build(); reel.refresh(); });
    return { track: track, paint: paint, cam: cam };
  }

  window.FA = window.FA || {};
  window.FA.Travel = { mount: mount };
})();
