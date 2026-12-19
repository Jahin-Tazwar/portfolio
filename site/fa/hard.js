/* Field Alive: "why this is hard", one small moving drawing per flagship build.
   Each has its own physics, so the four never feel like one effect reused:
   NFA flows (text turns into tokens, a tree, then a value), Gambit branches (ink fans out faster than
   anyone could read it), NFA-DB is rigid (a checker steps across a file header and refuses junk), and
   Drawer Cloud keeps a beat (a minute-by-minute heartbeat takes back what the phone takes away).
   FA.Hard.mount(host, id, { reduce }) → { destroy }. It plays once when it comes into view; the button
   plays it again. Reduced motion shows the finished drawing. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var COPY = {
    nfa: 'Text has to become something a machine can do. The parser, not luck, decides that <code>2 * 3</code> happens before the <code>1 +</code>.',
    gambit: 'Chess branches fast. Counted in full, before any pruning, there are 20 lines one ply deep, 400 two plies deep and 197,281 four plies deep. No search reads them all, so alpha-beta has to prove which branches it may skip.',
    nfadb: 'A database file outlives the program that wrote it, so every open starts by distrusting it. A page torn by a crash in the middle of a write is the case it does not catch yet.',
    drawer: 'Android is built to stop apps running in the background. This phone\'s power manager took Termux\'s wake lock away about ten seconds after every grab, and a vendor service froze Termux outright. Each fix was found in the phone\'s own logs.'
  };
  var SAY = {
    nfa: 'print(1 + 2 * 3) is split into tokens, parsed into a tree with the multiplication lower down, and evaluated: 2 times 3 is 6, 1 plus 6 is 7, and 7 is printed.',
    gambit: 'A sketch, not to scale: one position fans out into 20 lines, then 400, 8,902 and 197,281 counted in full, and most branches are crossed out as pruned.',
    nfadb: 'A checker reads a file header: magic bytes, version, page size and a whole number of pages all pass, and the file opens. A second file fails on its magic bytes and is refused.',
    drawer: 'A sketch of twelve minutes, not a log: twice the power manager takes the wake lock away, and each time the next heartbeat takes it back. Minutes seven to ten run on battery during a power cut, and the heartbeat keeps its beat.'
  };

  // the words that explain a drawing live under it as real text, not as tiny lettering inside the SVG
  function say(svg, i) {
    var fc = svg.parentNode.querySelector('.hd-say'), s = fc.children[i || 0];
    while (!s) { fc.appendChild(document.createElement('span')); s = fc.children[i || 0]; }
    // a new sentence fades in where the old one stood; the box keeps its height (see reserve below)
    return { set textContent(v) {
      if (s.textContent === v) return;
      s.textContent = v;
      if (v && s.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) s.animate([{ opacity: 0, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    } };
  }
  // a caption that changes as the drawing plays would grow and shrink the page under the reader (and
  // under any jump aimed below it), so it keeps the height of its tallest state from the start
  var reserved = [];
  function measure(fc) {
    var keep = [].map.call(fc.children, function (c) { return c.textContent; }), mh = 0;
    fc.setAttribute('aria-live', 'off'); fc.style.minHeight = '';
    fc._sets.forEach(function (set) {
      set.forEach(function (t, i) { var c = fc.children[i]; while (!c) { fc.appendChild(document.createElement('span')); c = fc.children[i]; } c.textContent = t; });
      for (var j = set.length; j < fc.children.length; j++) fc.children[j].textContent = '';
      mh = Math.max(mh, fc.offsetHeight);
    });
    [].forEach.call(fc.children, function (c, i) { c.textContent = keep[i] || ''; });
    if (mh) fc.style.minHeight = mh + 'px';
    fc.setAttribute('aria-live', 'polite');
  }
  function reserve(svg, sets) {
    var fc = svg.parentNode.querySelector('.hd-say'); if (!fc) return;
    fc._sets = sets; reserved.push(fc); measure(fc);
    if (window.ResizeObserver && !fc._ro) { var w = 0; fc._ro = new ResizeObserver(function () { if (fc.offsetWidth && fc.offsetWidth !== w) { w = fc.offsetWidth; measure(fc); } }); fc._ro.observe(fc); }
  }
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  var EASE = 'cubic-bezier(0.24, 1, 0.4, 1)', INOUT = 'cubic-bezier(0.77, 0, 0.175, 1)';

  // ---------- NFA: source, tokens, tree, value ----------
  function nfa(svg, A) {
    // token: text, source x, tree x, tree y
    var T = [['print'], ['('], ['1'], ['+'], ['2'], ['*'], ['3'], [')']];
    var POS = { 'print': [160, 18], '+': [160, 44], '1': [118, 72], '*': [202, 72], '2': [180, 98], '3': [224, 98] };
    var edges = el('g', { class: 'hd-edges' }, svg);
    [['print', '+'], ['+', '1'], ['+', '*'], ['*', '2'], ['*', '3']].forEach(function (e) {
      var a = POS[e[0]], b = POS[e[1]];
      el('line', { x1: a[0], y1: a[1] + 6, x2: b[0], y2: b[1] - 9, 'data-e': e[1] }, edges);
    });
    var out = el('text', { class: 'hd-out', x: 300, y: 76, 'text-anchor': 'middle' }, svg); out.textContent = '7';
    el('text', { class: 'hd-cap', x: 300, y: 98, 'text-anchor': 'middle' }, svg).textContent = 'stdout';
    var nodes = {};
    var srcX = 20;
    T.forEach(function (t) {
      var g = el('g', { class: 'hd-tok' }, svg);
      var tx = el('text', { x: 0, y: 0, 'text-anchor': 'middle' }, g); tx.textContent = t[0];
      t.g = g; t.tx = tx;
      t.w = t[0].length * 7.6;
      t.sx = srcX + t.w / 2; srcX += t.w + 1;
      nodes[t[0]] = t;
    });
    var cap = say(svg);
    function at(t, x, y) { return 'translate(' + x + 'px,' + y + 'px)'; }
    // finished frame (reduced motion, and the resting state after the play)
    function rest() {
      T.forEach(function (t) {
        var p = POS[t[0]];
        t.g.style.transform = p ? at(t, p[0], p[1] + 4) : at(t, t.sx, 22); t.g.style.opacity = p ? 1 : 0;
      });
      nodes['2'].g.style.opacity = 0; nodes['3'].g.style.opacity = 0; nodes['1'].g.style.opacity = 0;
      nodes['*'].tx.textContent = '6'; nodes['*'].g.style.opacity = 0; nodes['+'].tx.textContent = '7';
      edges.style.opacity = 0.35; out.style.opacity = 1; cap.textContent = 'print(1 + 2 * 3) prints 7';
    }
    function play() {
      var anims = [], spread = 7.6;
      nodes['*'].tx.textContent = '*'; nodes['+'].tx.textContent = '+'; out.style.opacity = 0; edges.style.opacity = 0;
      // 1. source: the tokens sit shoulder to shoulder as one line of text
      T.forEach(function (t) { t.g.style.opacity = 1; t.g.style.transform = at(t, t.sx, 22); });
      cap.textContent = 'source';
      // 2. tokens: they part (0.5s)
      var gap = 0;
      T.forEach(function (t, i) {
        var x2 = t.sx + i * spread;
        t.kx = x2;
        anims.push(t.g.animate([{ transform: at(t, t.sx, 22) }, { transform: at(t, x2, 22) }], { duration: 420, delay: 300, easing: EASE, fill: 'forwards' }));
      });
      setT(function () { cap.textContent = 'tokens'; }, 320);
      // 3. tree: the parens drop away, the rest find their place (from 1.1s)
      T.forEach(function (t, i) {
        var p = POS[t[0]];
        if (!p) { anims.push(t.g.animate([{ opacity: 1, transform: at(t, t.kx, 22) }, { opacity: 0, transform: at(t, t.kx, 30) }], { duration: 260, delay: 1100, easing: EASE, fill: 'forwards' })); return; }
        anims.push(t.g.animate([{ transform: at(t, t.kx, 22) }, { transform: at(t, p[0], p[1] + 4) }], { duration: 700, delay: 1150 + i * 40, easing: INOUT, fill: 'forwards' }));
      });
      anims.push(edges.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 1800, fill: 'forwards' }));
      setT(function () { cap.textContent = 'tree: the * sits lower, so it runs first'; }, 1300);
      // 4. evaluate from the bottom: 2 and 3 fall into *, which becomes 6; 1 and 6 fall into +, which becomes 7
      function fold(kids, into, val, t0) {
        var p = POS[into];
        kids.forEach(function (k) {
          var q = POS[k];
          anims.push(nodes[k].g.animate([{ transform: at(null, q[0], q[1] + 4), opacity: 1 }, { transform: at(null, p[0], p[1] + 4), opacity: 0 }], { duration: 420, delay: t0, easing: 'cubic-bezier(0.5,0,0.75,0)', fill: 'forwards' }));
        });
        svg.querySelectorAll('[data-e="' + kids[0] + '"], [data-e="' + kids[1] + '"]').forEach(function (ln) { anims.push(ln.animate([{ opacity: 1 }, { opacity: 0.15 }], { duration: 300, delay: t0 + 200, fill: 'forwards' })); });
        setT(function () { nodes[into].tx.textContent = val; }, t0 + 400);
        anims.push(nodes[into].g.animate([{ scale: 1 }, { scale: 1.35 }, { scale: 1 }], { duration: 380, delay: t0 + 400, easing: EASE }));
      }
      fold(['2', '3'], '*', '6', 2500);
      fold(['1', '*'], '+', '7', 3250);
      setT(function () { cap.textContent = 'evaluate, from the bottom up'; }, 2450);
      // 5. print sends the 7 out
      var p7 = POS['+'];
      setT(function () {
        anims.push(out.animate([{ opacity: 0, transform: 'translate(' + (p7[0] - 300) + 'px,' + (p7[1] - 72) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 620, easing: INOUT, fill: 'forwards' }));
        cap.textContent = 'print(1 + 2 * 3) prints 7';
      }, 4100);
      return anims;
    }
    var timers = [];
    function setT(f, ms) { timers.push(setTimeout(f, ms)); }
    return { rest: rest, play: function () { timers.forEach(clearTimeout); timers = []; return play(); }, stop: function () { timers.forEach(clearTimeout); timers = []; } };
  }

  // ---------- Gambit: the tree that no one can read whole ----------
  function gambit(svg) {
    var r = rng(9822), W = 300, Y = [8, 34, 60, 86, 112], COUNTS = ['1', '20', '400', '8,902', '197,281'];
    var lv = [[[W / 2, Y[0]]]], lines = [[], [], [], []];
    var fan = [20, 3, 2, 2];
    for (var d = 0; d < 4; d++) {
      var next = [], parents = lv[d], n = parents.length * fan[d];
      parents.forEach(function (p, pi) {
        for (var c = 0; c < fan[d]; c++) {
          var k = pi * fan[d] + c, x = d === 0 ? 10 + (k + 0.5) * (W - 20) / n : 6 + (k + 0.5) * (W - 12) / n + (r() - 0.5) * 2;
          next.push([x, Y[d + 1]]);
          var pruned = d > 0 && r() < (d === 1 ? 0.45 : 0.7);
          var ln = el('line', { x1: p[0], y1: p[1], x2: x, y2: Y[d + 1], class: 'hd-br d' + d }, svg);
          lines[d].push({ el: ln, pruned: pruned, len: Math.hypot(x - p[0], Y[d + 1] - p[1]) });
        }
      });
      lv.push(next);
    }
    el('circle', { cx: W / 2, cy: Y[0], r: 3, class: 'hd-root' }, svg);
    var nums = COUNTS.map(function (c, i) {
      var t = el('text', { x: W + 14, y: Y[i] + 4, class: 'hd-num' }, svg); t.textContent = c; return t;
    });
    el('text', { x: W + 14, y: 128, class: 'hd-cap' }, svg).textContent = 'lines, unpruned';
    say(svg).textContent = 'A sketch, not to scale. Crossed-out branches are the ones alpha-beta may skip.';
    function rest() {
      lines.forEach(function (L) { L.forEach(function (l) { l.el.style.strokeDasharray = ''; l.el.style.strokeDashoffset = ''; l.el.classList.toggle('cut', l.pruned); }); });
      nums.forEach(function (n) { n.style.opacity = 1; });
    }
    function play() {
      var anims = [];
      nums.forEach(function (n, i) { n.style.opacity = i ? 0 : 1; });
      lines.forEach(function (L, d) {
        // each level inks in faster and denser than the one before: the eye falls behind on purpose
        var t0 = 200 + [0, 650, 1150, 1550][d], dur = [520, 420, 340, 300][d];
        L.forEach(function (l, i) {
          l.el.classList.remove('cut');
          l.el.style.strokeDasharray = l.len + ' ' + l.len;
          anims.push(l.el.animate([{ strokeDashoffset: l.len }, { strokeDashoffset: 0 }], { duration: dur, delay: t0 + (i / L.length) * dur * 0.8, easing: 'cubic-bezier(0.45,0,0.55,1)', fill: 'both' }));
        });
        anims.push(nums[d + 1].animate([{ opacity: 0, transform: 'translateX(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: t0 + dur * 0.6, easing: EASE, fill: 'forwards' }));
      });
      // then alpha-beta crosses most of it out, deepest first
      var tc = 2500;
      for (var d = 3; d >= 1; d--) lines[d].forEach(function (l, i) {
        if (!l.pruned) return;
        timers.push(setTimeout(function () { l.el.classList.add('cut'); }, tc + (3 - d) * 260 + (i % 17) * 14));
      });
      return anims;
    }
    var timers = [];
    return { rest: rest, play: function () { timers.forEach(clearTimeout); timers = []; return play(); }, stop: function () { timers.forEach(clearTimeout); timers = []; } };
  }

  // ---------- NFA-DB: the file has to prove itself ----------
  function nfadb(svg) {
    var TOP = 'Top file: every check passes, so it opens.', BOTTOM = 'Bottom file: the magic bytes are wrong, so it is refused and nothing is read.';
    var F = [['magic'], ['version'], ['page size'], ['length']];
    function file(y, bad) {
      var g = el('g', { class: 'hd-file' + (bad ? ' bad' : '') }, svg);
      el('rect', { x: 0, y: y, width: 336, height: 30, rx: 3, class: 'hd-frame' }, g);
      var cells = F.map(function (f, i) {
        var c = el('g', { class: 'hd-cell' }, g);
        el('rect', { x: 4 + i * 62, y: y + 4, width: 58, height: 22, rx: 2 }, c);
        var t = el('text', { x: 33 + i * 62, y: y + 18.5, 'text-anchor': 'middle' }, c); t.textContent = f[0];
        return c;
      });
      // the pages after the header
      for (var p = 0; p < 3; p++) el('rect', { x: 256 + p * 26, y: y + 4, width: 22, height: 22, rx: 2, class: 'hd-page' }, g);
      var lab = say(svg, bad ? 1 : 0);
      return { g: g, cells: cells, lab: lab, y: y };
    }
    var good = file(4), bad = file(64, true);
    reserve(svg, [[TOP, BOTTOM]]);
    var head = el('rect', { x: 2, y: 1, width: 62, height: 28, rx: 3, class: 'hd-head' }, svg);
    function rest() {
      good.cells.forEach(function (c) { c.setAttribute('class', 'hd-cell ok'); });
      bad.cells.forEach(function (c, i) { c.setAttribute('class', 'hd-cell' + (i === 0 ? ' no' : '')); });
      good.lab.textContent = TOP;
      bad.lab.textContent = BOTTOM;
      head.style.opacity = 0; bad.g.style.opacity = 0.55;
    }
    function play() {
      var anims = [], t = 300;
      good.cells.concat(bad.cells).forEach(function (c) { c.setAttribute('class', 'hd-cell'); });
      good.lab.textContent = ''; bad.lab.textContent = ''; bad.g.style.opacity = 1; head.style.opacity = 1;
      // the checker steps, it does not glide: one field per beat
      function check(f, i, ok, at) {
        anims.push(head.animate([{ transform: 'translate(' + (i * 62) + 'px,' + f.y + 'px)' }, { transform: 'translate(' + (i * 62) + 'px,' + f.y + 'px)' }], { duration: 1, delay: at, fill: 'forwards' }));
        timers.push(setTimeout(function () { f.cells[i].setAttribute('class', 'hd-cell ' + (ok ? 'ok' : 'no')); }, at + 180));
      }
      for (var i = 0; i < 4; i++) { check(good, i, true, t); t += 330; }
      timers.push(setTimeout(function () { good.lab.textContent = TOP; }, t));
      t += 500;
      check(bad, 0, false, t);
      timers.push(setTimeout(function () {
        bad.lab.textContent = BOTTOM;
        anims.push(bad.g.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 380, easing: 'ease-out' }));
        anims.push(bad.g.animate([{ opacity: 1 }, { opacity: 0.55 }], { duration: 400, delay: 420, fill: 'forwards' }));
        anims.push(head.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 300, fill: 'forwards' }));
      }, t + 220));
      return anims;
    }
    var timers = [];
    return { rest: rest, play: function () { timers.forEach(clearTimeout); timers = []; return play(); }, stop: function () { timers.forEach(clearTimeout); timers = []; } };
  }

  // ---------- Drawer Cloud: keeping a beat on a phone built to sleep ----------
  function drawer(svg) {
    var C_REST1 = 'Red: the power manager took the wake lock. Green: the heartbeat had it back within the minute.',
      C_REST2 = 'Shaded: a power cut. The phone runs on its battery and the beat does not stop.',
      C_TOOK = 'The power manager took the wake lock. The next heartbeat sees it is gone and takes it back.',
      C_CUT = 'A power cut: the phone carries on, on its battery.', C_BACK = 'Power is back. No beat was missed.';
    var N = 12, X0 = 72, W = 22, CUT = [2, 8], BAT = [6, 10];
    [['wake lock', 22], ['heartbeat', 58], ['power', 94]].forEach(function (l) { el('text', { class: 'hd-cap', x: 0, y: l[1] }, svg).textContent = l[0]; });
    // power: the mains line, broken by a stretch on battery
    el('line', { class: 'hd-mains', x1: X0, y1: 90, x2: X0 + BAT[0] * W, y2: 90 }, svg);
    el('line', { class: 'hd-mains', x1: X0 + BAT[1] * W, y1: 90, x2: X0 + N * W, y2: 90 }, svg);
    var batt = el('rect', { class: 'hd-batt', x: X0 + BAT[0] * W + 1, y: 82, width: (BAT[1] - BAT[0]) * W - 2, height: 16, rx: 3 }, svg);
    var bt = el('text', { class: 'hd-cap', x: X0 + (BAT[0] + BAT[1]) / 2 * W, y: 94, 'text-anchor': 'middle' }, svg); bt.textContent = 'on battery';
    var cells = [], beats = [];
    for (var i = 0; i < N; i++) {
      var c = el('g', { class: 'hd-cell' }, svg);
      el('rect', { x: X0 + i * W + 1, y: 10, width: W - 2, height: 16 }, c);
      cells.push(c);
      var cx = X0 + i * W + W / 2;
      beats.push(el('path', { class: 'hd-beat', d: 'M' + (cx - 9) + ' 54h5l2-8l2.5 14l2-6h6.5' }, svg));
    }
    var cap = say(svg, 0), cap2 = say(svg, 1);
    reserve(svg, [[C_REST1, C_REST2], [C_TOOK, C_CUT], [C_TOOK, C_BACK]]);
    function settle(i) { return CUT.indexOf(i) >= 0 ? 'hd-cell no' : 'hd-cell ok'; }
    function rest() {
      cells.forEach(function (c, i) { c.setAttribute('class', settle(i)); });
      beats.forEach(function (b) { b.setAttribute('class', 'hd-beat on'); });
      batt.style.opacity = 1; bt.style.opacity = 1;
      cap.textContent = C_REST1;
      cap2.textContent = C_REST2;
    }
    function play() {
      var anims = [], t = 300;
      cells.forEach(function (c) { c.setAttribute('class', 'hd-cell'); });
      beats.forEach(function (b) { b.setAttribute('class', 'hd-beat'); });
      cap.textContent = ''; cap2.textContent = ''; batt.style.opacity = 0; bt.style.opacity = 0;
      // one beat a step, at one steady tempo: the rhythm is the point
      beats.forEach(function (b, i) {
        timers.push(setTimeout(function () {
          b.setAttribute('class', 'hd-beat on');
          cells[i].setAttribute('class', 'hd-cell ok');
          if (CUT.indexOf(i - 1) >= 0) cap.textContent = C_TOOK;
          if (i === BAT[0]) {
            cap2.textContent = C_CUT;
            anims.push(batt.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: 'forwards' }));
            anims.push(bt.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: 'forwards' }));
          }
          if (i === BAT[1]) cap2.textContent = C_BACK;
          anims.push(b.animate([{ strokeWidth: 2.6 }, { strokeWidth: 1.4 }], { duration: 300, easing: EASE }));
        }, t));
        if (CUT.indexOf(i) >= 0) timers.push(setTimeout(function () {
          cells[i].setAttribute('class', 'hd-cell no');
        }, t + 140));
        t += 300;
      });
      timers.push(setTimeout(rest, t + 600));
      return anims;
    }
    var timers = [];
    return { rest: rest, play: function () { timers.forEach(clearTimeout); timers = []; return play(); }, stop: function () { timers.forEach(clearTimeout); timers = []; } };
  }

  var MAKE = { nfa: [nfa, '0 0 330 108'], gambit: [gambit, '0 0 370 132'], nfadb: [nfadb, '0 0 340 98'], drawer: [drawer, '0 0 340 102'] };

  function mount(host, id, opts) {
    if (!host || !MAKE[id]) return null;
    var reduce = !!(opts && opts.reduce);
    host.innerHTML = '<div class="hd-copy"><b>Why it is hard.</b> ' + COPY[id] + '</div>'
      + '<figure class="hd-fig"><svg class="hd-svg hd-' + id + '" viewBox="' + MAKE[id][1] + '" role="img" aria-label="' + SAY[id] + '"></svg>'
      + '<figcaption class="hd-foot"><span class="hd-say" aria-live="polite"></span>'
      + (reduce ? '' : '<button type="button" class="hd-again"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 8a4.8 4.8 0 1 0 1.5-3.5"/><path d="M4.2 1.9v3.1h3.1"/></svg>Play it again</button>') + '</figcaption></figure>';
    var svg = host.querySelector('svg'), drawing = MAKE[id][0](svg), anims = [], gone = false;
    drawing.rest();
    function go() {
      if (gone || reduce || !Element.prototype.animate) return;
      anims.forEach(function (a) { a.cancel(); });
      anims = drawing.play() || [];
    }
    var again = host.querySelector('.hd-again');
    if (again) again.addEventListener('click', go);
    if (!reduce && window.FA && FA.M) FA.M.seen(svg, function () { setTimeout(go, 250); }, { threshold: 0.6 });
    return { destroy: function () { gone = true; drawing.stop(); anims.forEach(function (a) { a.cancel(); }); } };
  }

  window.FA = window.FA || {};
  window.FA.Hard = { mount: mount };
})();
