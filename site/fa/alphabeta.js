/* Field Alive: a real alpha-beta search on a tree small enough to watch.
   The search runs first and records what it did; the drawing then replays that record.
   Nothing is scripted: change the leaves and the trace, the cut-offs and the counts all change. */
(function () {
  var DEPTH = 3, BRANCH = 2, LEAVES = 8;
  var FIRST = [3, 12, 8, 2, 4, 6, 14, 5];

  // node ids: 0 root, then breadth-first. children of i are i*2+1, i*2+2.
  function kids(i) { return i * BRANCH + 1 < 15 ? [i * BRANCH + 1, i * BRANCH + 2] : []; }
  function level(i) { return i === 0 ? 0 : i < 3 ? 1 : i < 7 ? 2 : 3; }
  function isMax(i) { return level(i) % 2 === 0; }
  function leafIndex(i) { return i - 7; }
  function subtreeLeaves(i) { if (level(i) === 3) return [i]; return kids(i).reduce(function (a, k) { return a.concat(subtreeLeaves(k)); }, []); }

  // the search: plain alpha-beta, same cut-off rule as Board::minimax in NFA-Gambit
  function search(leaves) {
    var ev = [];
    function ab(n, alpha, beta) {
      ev.push({ t: 'enter', n: n, a: alpha, b: beta });
      if (level(n) === DEPTH) { var v = leaves[leafIndex(n)]; ev.push({ t: 'leaf', n: n, v: v }); return v; }
      var max = isMax(n), best = max ? -Infinity : Infinity, ch = kids(n);
      for (var c = 0; c < ch.length; c++) {
        var v2 = ab(ch[c], alpha, beta);
        if (max) { if (v2 > best) best = v2; if (best > alpha) alpha = best; }
        else { if (v2 < best) best = v2; if (best < beta) beta = best; }
        ev.push({ t: 'update', n: n, best: best, a: alpha, b: beta, from: ch[c] });
        if (alpha >= beta) {
          var rest = ch.slice(c + 1);
          if (rest.length) ev.push({ t: 'cut', n: n, rest: rest, a: alpha, b: beta });
          break;
        }
      }
      ev.push({ t: 'return', n: n, v: best });
      return best;
    }
    var root = ab(0, -Infinity, Infinity);
    return { events: ev, value: root };
  }
  function countLeaves(events) { return events.filter(function (e) { return e.t === 'leaf'; }).length; }
  function randomLeaves() {
    // random, but re-rolled until at least one cut happens, so there is something to see
    for (var tries = 0; tries < 40; tries++) {
      var l = []; for (var i = 0; i < LEAVES; i++) l.push(Math.floor(Math.random() * 19) - 4);
      if (countLeaves(search(l).events) < LEAVES) return l;
    }
    return FIRST.slice();
  }
  function fmt(v) { return v === Infinity ? '∞' : v === -Infinity ? '−∞' : String(v).replace('-', '−'); }

  // layout in a 640 x 250 box
  var POS = {};
  (function () {
    for (var i = 0; i < 15; i++) {
      var lv = level(i), idx = i - (Math.pow(2, lv) - 1), count = Math.pow(2, lv), gap = 640 / count;
      POS[i] = { x: gap * idx + gap / 2, y: [34, 98, 162, 222][lv] };
    }
  })();

  function mount(host, opts) {
    opts = opts || {};
    var reduce = !!opts.reduce, leaves = FIRST.slice(), run = null, step = 0, token = 0, timer = null, read = 0, skipped = 0;

    host.innerHTML =
      '<div class="ab">'
      + '<p class="ab-lead">A teaching tree, not a chess game: two choices per turn, three turns deep, eight made-up leaf scores. The search really runs, in JavaScript in your browser, with the same cut-off rule as <code>Board::minimax</code>: <code>if (alpha &gt;= beta) break;</code></p>'
      + '<p class="ab-lead ab-real">Gambit itself runs that rule in C++ on real positions: every legal move, four plies deep, captures tried first, each position scored by its evaluation. That search has far too many branches to draw.</p>'
      + '<svg class="ab-tree" viewBox="0 0 640 250" role="img" aria-label="Demonstration game tree: two choices per turn, three levels deep, eight leaves"></svg>'
      + '<p class="ab-say" aria-live="polite"></p>'
      + '<div class="ab-row"><button type="button" class="mini-btn ab-run">Run search</button>'
      + '<button type="button" class="mini-btn ab-alt ab-step">Step</button>'
      + '<button type="button" class="mini-btn ab-alt ab-new">New leaves</button>'
      + '<span class="ab-count">leaves read <b class="ab-read">0</b> of 8, skipped <b class="ab-skip">0</b></span></div>'
      + '</div>';
    var svg = host.querySelector('.ab-tree'), say = host.querySelector('.ab-say');
    var readEl = host.querySelector('.ab-read'), skipEl = host.querySelector('.ab-skip');
    var runBtn = host.querySelector('.ab-run'), stepBtn = host.querySelector('.ab-step'), newBtn = host.querySelector('.ab-new');

    function draw() {
      var h = '';
      for (var i = 1; i < 15; i++) {
        var p = (i - 1) >> 1;
        h += '<line class="ab-e" id="abE' + i + '" x1="' + POS[p].x + '" y1="' + POS[p].y + '" x2="' + POS[i].x + '" y2="' + POS[i].y + '"/>';
      }
      for (var n = 0; n < 15; n++) {
        var q = POS[n];
        if (level(n) === 3) {
          h += '<g class="ab-n leaf" id="abN' + n + '"><rect x="' + (q.x - 14) + '" y="' + (q.y - 12) + '" width="28" height="24" rx="3"/>'
            + '<text x="' + q.x + '" y="' + (q.y + 4.5) + '">' + fmt(leaves[leafIndex(n)]) + '</text></g>';
        } else {
          var up = isMax(n), r = 15;
          var tri = up ? [q.x, q.y - r, q.x + r, q.y + r * 0.75, q.x - r, q.y + r * 0.75] : [q.x - r, q.y - r * 0.75, q.x + r, q.y - r * 0.75, q.x, q.y + r];
          h += '<g class="ab-n ' + (up ? 'max' : 'min') + '" id="abN' + n + '"><polygon points="' + tri.join(' ') + '"/>'
            + '<text x="' + q.x + '" y="' + (q.y + (up ? 7 : 1)) + '"></text></g>';
        }
      }
      h += '<text class="ab-key" x="8" y="38">max</text><text class="ab-key" x="8" y="102">min</text><text class="ab-key" x="8" y="166">max</text>';
      h += '<g class="ab-ab" id="abAB"><rect rx="3"/><text></text></g>';
      svg.innerHTML = h;
    }
    function node(n) { return svg.querySelector('#abN' + n); }
    function edge(n) { return svg.querySelector('#abE' + n); }
    function setVal(n, v) { var t = node(n).querySelector('text'); if (t) t.textContent = fmt(v); }
    function showAB(n, a, b) {
      var g = svg.querySelector('#abAB'), q = POS[n], t = g.querySelector('text'), r = g.querySelector('rect');
      t.textContent = 'α ' + fmt(a) + '   β ' + fmt(b);
      var w = 92, x = Math.min(640 - w - 4, Math.max(4, q.x + 20)), y = q.y - 30;
      if (level(n) === 3) { x = Math.min(640 - w - 4, Math.max(4, q.x - w / 2)); y = q.y + 14; if (y > 232) y = q.y - 44; }
      r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', w); r.setAttribute('height', 17);
      t.setAttribute('x', x + w / 2); t.setAttribute('y', y + 12);
      g.classList.add('on');
    }
    function reset() {
      clearTimeout(timer); token++; step = 0; run = search(leaves);
      draw(); readEl.textContent = '0'; skipEl.textContent = '0';
      read = 0; skipped = 0;
      say.textContent = 'Press Run search, or Step through it one decision at a time.';
      runBtn.disabled = false; stepBtn.disabled = false; runBtn.textContent = 'Run search';
    }
    function apply(e) {
      svg.querySelectorAll('.ab-n.cur').forEach(function (x) { x.classList.remove('cur'); });
      var g = node(e.n);
      if (e.t === 'enter') {
        if (e.n === 0) { read = 0; skipped = 0; }
        g.classList.add('cur', 'seen'); if (e.n) edge(e.n).classList.add('walk');
        showAB(e.n, e.a, e.b);
        say.textContent = level(e.n) === 3 ? 'Read a leaf.' : (isMax(e.n) ? 'Max node: wants the highest score. ' : 'Min node: wants the lowest score. ') + 'Window is α ' + fmt(e.a) + ' to β ' + fmt(e.b) + '.';
      } else if (e.t === 'leaf') {
        g.classList.add('cur', 'read'); read++; readEl.textContent = read;
        say.textContent = 'This leaf scores ' + fmt(e.v) + '.';
      } else if (e.t === 'update') {
        g.classList.add('cur'); setVal(e.n, e.best); showAB(e.n, e.a, e.b);
        say.textContent = isMax(e.n)
          ? 'Max takes ' + fmt(e.best) + ' so far, so α is ' + fmt(e.a) + '.'
          : 'Min takes ' + fmt(e.best) + ' so far, so β is ' + fmt(e.b) + '.';
      } else if (e.t === 'cut') {
        g.classList.add('cur');
        var n2 = 0;
        e.rest.forEach(function (r) {
          edge(r).classList.add('cut');
          subtreeLeaves(r).forEach(function (l) { node(l).classList.add('pruned'); n2++; });
          var all = [r]; (function walk(x) { kids(x).forEach(function (k) { all.push(k); edge(k).classList.add('cut'); walk(k); }); })(r);
          all.forEach(function (x) { node(x).classList.add('pruned'); });
        });
        skipped += n2; skipEl.textContent = skipped;
        say.textContent = 'α ' + fmt(e.a) + ' ≥ β ' + fmt(e.b) + ': whatever is left here cannot change the choice above, so ' + (n2 === 1 ? 'one leaf is' : n2 + ' leaves are') + ' skipped.';
      } else if (e.t === 'return') {
        g.classList.add('done'); setVal(e.n, e.v);
        if (e.n) { edge(e.n).classList.remove('walk'); edge(e.n).classList.add('back'); }
        say.textContent = e.n === 0 ? '' : 'Passes ' + fmt(e.v) + ' up to its parent.';
        if (e.n === 0) finish();
      }
    }
    function finish() {
      var best = kids(0).filter(function (k) { return run.events.some(function (e) { return e.t === 'return' && e.n === k && e.v === run.value; }); })[0];
      if (best != null) { edge(best).classList.add('best'); node(best).classList.add('best'); }
      node(0).classList.add('best');
      svg.querySelector('#abAB').classList.remove('on');
      say.textContent = 'Done. The best line is worth ' + fmt(run.value) + '. Alpha-beta read ' + read + ' of 8 leaves; plain minimax would read all 8.';
      runBtn.disabled = false; runBtn.textContent = 'Run again'; stepBtn.disabled = true;
    }
    function next() { if (step < run.events.length) apply(run.events[step++]); }
    runBtn.addEventListener('click', function () {
      if (step >= run.events.length) reset();
      var my = ++token; runBtn.disabled = true;
      if (reduce) { while (step < run.events.length) next(); return; }
      (function tick() {
        if (my !== token || step >= run.events.length) return;
        next(); timer = setTimeout(tick, run.events[step - 1].t === 'cut' ? 1300 : 520);
      })();
    });
    stepBtn.addEventListener('click', function () { token++; clearTimeout(timer); runBtn.disabled = false; next(); });
    newBtn.addEventListener('click', function () { leaves = randomLeaves(); reset(); });
    reset();
    return { destroy: function () { token++; clearTimeout(timer); } };
  }

  window.FA = window.FA || {};
  window.FA.AlphaBeta = { mount: mount, search: search };
})();
