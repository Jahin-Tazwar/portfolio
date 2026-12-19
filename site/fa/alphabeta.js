/* Field Alive: how a chess engine thinks, played out on a board.
   One real alpha-beta search (the same cut-off rule as Board::minimax in NFA-Gambit) runs over a small,
   hand-picked tree and records what it did; the board and the move list then replay that record.
   Nothing about the search is scripted: the order it reads things in, what it skips and what it picks
   all come out of the search. What is hand-picked is the position and which moves are on the list.

   Two trees:
   - "chess": a real position, three Black moves and two or three White replies each, every position scored
     by material alone (pawn 1, knight and bishop 3). The scores are plain counts anyone can check.
   - "numbers": the old teaching tree, two choices per turn, three turns, eight random scores. */
(function () {
  // ---------- the search ----------
  // a tree is a flat list of nodes: { id, parent, kids: [ids], max: bool, v: score for leaves }
  function search(tree) {
    var ev = [];
    function ab(n, alpha, beta) {
      var nd = tree[n];
      ev.push({ t: 'enter', n: n, a: alpha, b: beta });
      if (!nd.kids.length) { ev.push({ t: 'leaf', n: n, v: nd.v }); return nd.v; }
      var best = nd.max ? -Infinity : Infinity;
      for (var c = 0; c < nd.kids.length; c++) {
        var v = ab(nd.kids[c], alpha, beta);
        if (nd.max) { if (v > best) best = v; if (best > alpha) alpha = best; }
        else { if (v < best) best = v; if (best < beta) beta = best; }
        ev.push({ t: 'update', n: n, best: best, a: alpha, b: beta, from: nd.kids[c] });
        if (alpha >= beta) {
          var rest = nd.kids.slice(c + 1);
          if (rest.length) ev.push({ t: 'cut', n: n, rest: rest, a: alpha, b: beta, best: best });
          break;
        }
      }
      ev.push({ t: 'return', n: n, v: best });
      return best;
    }
    var value = ab(0, -Infinity, Infinity);
    return { events: ev, value: value };
  }
  function leavesUnder(tree, n) { return tree[n].kids.length ? tree[n].kids.reduce(function (a, k) { return a.concat(leavesUnder(tree, k)); }, []) : [n]; }
  function fmt(v) { return v === Infinity || v === -Infinity ? '' : v > 0 ? '+' + v : v < 0 ? '−' + (-v) : '0'; }

  // ---------- the board ----------
  var GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
  var NAME = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
  function sq(s) { return { f: s.charCodeAt(0) - 97, r: +s[1] - 1 }; }
  // where every piece stands after a list of moves; a captured piece maps to null
  function place(moves) {
    var at = {}, where = {};
    Object.keys(START).forEach(function (s, i) { at[s] = i; where[i] = s; });
    moves.forEach(function (m) {
      var p = at[m[0]]; if (p == null) return;
      if (at[m[1]] != null) where[at[m[1]]] = null;
      delete at[m[0]]; at[m[1]] = p; where[p] = m[1];
    });
    return where;
  }
  // Black's material minus White's: pawn 1, knight and bishop 3, king 0. Gambit plays Black, so the search scores for Black
  var VALUE = { K: 0, Q: 9, R: 5, B: 3, N: 3, P: 1 };
  function material(where) {
    var ids = Object.keys(START), sum = 0;
    ids.forEach(function (s, i) { if (!where[i]) return; var p = START[s]; sum += (p[0] === 'b' ? 1 : -1) * VALUE[p[1]]; });
    return sum;
  }

  // ---------- the chess example ----------
  // Black: Kg8 Bb4 Nf6, pawns f7 g7 h7. White: Kg1 Nc3, pawns d2 e4 f2 g2 h2. Black to move, the side Gambit plays.
  // Material before any move: Black 9, White 8, so +1 for Black.
  var START = { g8: 'bK', b4: 'bB', f6: 'bN', f7: 'bP', g7: 'bP', h7: 'bP', g1: 'wK', c3: 'wN', d2: 'wP', e4: 'wP', f2: 'wP', g2: 'wP', h2: 'wP' };
  // Black's moves in Gambit's order: captures first, the most valuable victim first, quiet moves last.
  // No score is typed in: every leaf is counted off the board after its two moves (see material()).
  var CHESS = [
    { san: 'Bxc3', mv: ['b4', 'c3'], why: 'takes the knight', kids: [
      { san: 'dxc3', mv: ['d2', 'c3'], why: 'takes the bishop back' },
      { san: 'e5', mv: ['e4', 'e5'], why: 'pushes the pawn instead' } ] },
    { san: 'Nxe4', mv: ['f6', 'e4'], why: 'takes a pawn', kids: [
      { san: 'Nxe4', mv: ['c3', 'e4'], why: 'takes the knight back' },
      { san: 'd3', mv: ['d2', 'd3'] },
      { san: 'Nd5', mv: ['c3', 'd5'] } ] },
    { san: 'h6', mv: ['h7', 'h6'], why: 'a quiet pawn move', kids: [
      { san: 'e5', mv: ['e4', 'e5'], why: 'pushes the pawn' },
      { san: 'd3', mv: ['d2', 'd3'] },
      { san: 'h3', mv: ['h2', 'h3'] } ] }
  ];
  function chessTree() {
    var t = [{ id: 0, parent: -1, kids: [], max: true, depth: 0 }];
    CHESS.forEach(function (w) {
      var wi = t.length; t.push({ id: wi, parent: 0, kids: [], max: false, depth: 1, san: w.san, mv: w.mv, why: w.why }); t[0].kids.push(wi);
      w.kids.forEach(function (b) { var bi = t.length; t.push({ id: bi, parent: wi, kids: [], max: true, depth: 2, san: b.san, mv: b.mv, v: material(place([w.mv, b.mv])), why: b.why }); t[wi].kids.push(bi); });
    });
    return t;
  }
  function numbersTree(leaves) {
    var t = [];
    for (var i = 0; i < 15; i++) {
      var d = i === 0 ? 0 : i < 3 ? 1 : i < 7 ? 2 : 3;
      t.push({ id: i, parent: i ? (i - 1) >> 1 : -1, kids: i < 7 ? [i * 2 + 1, i * 2 + 2] : [], max: d % 2 === 0, depth: d, v: i >= 7 ? leaves[i - 7] : undefined });
    }
    // labels read like a move list: A and B at each turn
    t.forEach(function (n) { if (n.depth) n.san = (n.parent === 0 ? '' : t[n.parent].san) + ((n.id - 1) % 2 ? 'B' : 'A'); });
    return t;
  }
  var FIRST = [3, 12, 8, 2, 4, 6, 14, 5];
  function randomLeaves() {
    // random, but rolled again until at least one cut happens, so there is something to see
    for (var tries = 0; tries < 40; tries++) {
      var l = []; for (var i = 0; i < 8; i++) l.push(Math.floor(Math.random() * 19) - 4);
      if (search(numbersTree(l)).events.filter(function (e) { return e.t === 'leaf'; }).length < 8) return l;
    }
    return FIRST.slice();
  }

  function mount(host, opts) {
    opts = opts || {};
    var reduce = !!opts.reduce, mode = 'chess', leaves = FIRST.slice();
    var tree, run, step = 0, token = 0, timer = null, read = 0, skipped = 0, total = 0, rootBest = null, rootBestV = -Infinity;
    var ids = Object.keys(START);

    host.innerHTML =
      '<div class="gx">'
      + '<div class="gx-top"><p class="gx-title">Watch a search choose Black’s move</p>'
      + '<div class="gx-mode" role="group" aria-label="What to search"><button type="button" data-m="chess" aria-pressed="true">Chess position</button><button type="button" data-m="numbers" aria-pressed="false">Random scores</button></div></div>'
      + '<div class="gx-body">'
      + '<div class="gx-left">'
      + '<div class="gx-board" role="img" aria-label="Chess board. Black: king g8, bishop b4, knight f6, pawns f7, g7, h7. White: king g1, knight c3, pawns d2, e4, f2, g2, h2. Black to move.">'
      + '<div class="gx-sqs" aria-hidden="true"></div><div class="gx-pcs" aria-hidden="true"></div></div>'
      + '<svg class="gx-tree" viewBox="0 0 274 204" role="img" aria-label="The search as a tree: Black chooses at the top, then White, then Black, with the eight scores along the bottom." hidden></svg>'
      + '<p class="gx-tree-key" hidden>Rows, top to bottom: Black picks, White picks, Black picks, then the eight scores.</p>'
      + '<div class="gx-score" aria-hidden="true"><span class="gs-k">White ahead</span><span class="gs-track"><i class="gs-zero"></i><i class="gs-fill"></i><span class="gs-pin"><b class="gs-v">0</b></span></span><span class="gs-k">Black ahead</span></div>'
      + '<p class="gx-say" aria-live="polite"></p>'
      + '<div class="gx-ctl"><button type="button" class="gx-btn gx-run">Watch it think</button><button type="button" class="gx-btn gx-alt gx-step">One step</button><button type="button" class="gx-btn gx-alt gx-new" hidden>New scores</button></div>'
      + '</div>'
      + '<div class="gx-right">'
      + '<div class="gx-window"><div><span>Black is sure of</span><b class="gx-a"></b></div><div><span>White can hold it to</span><b class="gx-b"></b></div></div>'
      + '<ol class="gx-list" aria-label="Moves the search considered"></ol>'
      + '<p class="gx-count"><b class="gx-read">0</b> positions scored, <b class="gx-skip">0</b> skipped without looking</p>'
      + '</div></div>'
      + '<div class="gx-notes"><p><b>What is real here.</b> The search runs in your browser with Gambit’s own cut-off rule, <code>if (alpha &gt;= beta) break;</code>, and moves are tried captures first, as Gambit tries them. The position and the short move list are hand-picked so they fit on a screen, and each position is scored by material alone.</p>'
      + '<p><b>What Gambit does.</b> The C++ engine searches up to four plies deep with alpha-beta pruning, trying captures first, and scores positions with material and piece-square tables. That search is far too big to draw, and nothing on this board is a trace from it.</p></div>'
      + '</div>';
    var q = function (s) { return host.querySelector(s); };
    var board = q('.gx-board'), sqs = q('.gx-sqs'), pcs = q('.gx-pcs'), scoreEl = q('.gx-score'), say = q('.gx-say'), list = q('.gx-list');
    var runBtn = q('.gx-run'), stepBtn = q('.gx-step'), newBtn = q('.gx-new'), aEl = q('.gx-a'), bEl = q('.gx-b');
    var treeSvg = q('.gx-tree'), tNode = {}, tEdge = {};
    var readEl = q('.gx-read'), skipEl = q('.gx-skip'), modeBtns = [].slice.call(host.querySelectorAll('.gx-mode button'));

    // squares, coordinates on the edge squares, and one element per piece that slides between squares
    var sh = '';
    for (var r = 7; r >= 0; r--) for (var f = 0; f < 8; f++) {
      var name = String.fromCharCode(97 + f) + (r + 1);
      sh += '<i class="' + ((f + r) % 2 ? 'lt' : 'dk') + '" data-sq="' + name + '">'
        + (f === 0 ? '<em class="rk">' + (r + 1) + '</em>' : '') + (r === 0 ? '<em class="fl">' + String.fromCharCode(97 + f) + '</em>' : '') + '</i>';
    }
    sqs.innerHTML = sh;
    pcs.innerHTML = ids.map(function (s, i) { var p = START[s]; return '<span class="pc ' + (p[0] === 'w' ? 'w' : 'b') + '" data-p="' + i + '" title="' + NAME[p[1]] + '">' + GLYPH[p[1]] + '︎</span>'; }).join('');
    var pieceEls = [].slice.call(pcs.children);

    function showPath(n) {
      if (mode !== 'chess') return;
      var moves = [], x = n; while (x > 0) { moves.unshift(tree[x].mv); x = tree[x].parent; }
      var where = place(moves);
      pieceEls.forEach(function (el, i) {
        var s = where[i];
        if (s) { var c = sq(s); el.style.transform = 'translate(' + (c.f * 100) + '%,' + ((7 - c.r) * 100) + '%)'; }
        el.classList.toggle('gone', !s);
      });
      sqs.querySelectorAll('.from, .to').forEach(function (e) { e.classList.remove('from', 'to'); });
      var last = moves[moves.length - 1];
      if (last) { sqs.querySelector('[data-sq="' + last[0] + '"]').classList.add('from'); sqs.querySelector('[data-sq="' + last[1] + '"]').classList.add('to'); }
    }
    // the score is a balance under the board: Black's material minus White's, so the bar leans toward
    // whoever is ahead. Between positions it keeps the last reading, dimmed, rather than vanishing
    var span = 4, gFill = scoreEl.querySelector('.gs-fill'), gPin = scoreEl.querySelector('.gs-pin'), gV = scoreEl.querySelector('.gs-v');
    function score(v, tone, fresh) {
      if (fresh) { scoreEl.className = 'gx-score'; gFill.style.transform = 'scaleX(0)'; gPin.style.transform = 'translateX(0)'; gV.textContent = '0'; return; }
      if (v == null) { scoreEl.classList.remove('on'); return; }
      var k = Math.max(-1, Math.min(1, v / span));
      gFill.style.transform = 'scaleX(' + k + ')';
      gPin.style.transform = 'translateX(' + (k * 50) + '%)';
      gV.textContent = fmt(v);
      scoreEl.className = 'gx-score seen on ' + (v > 0 ? 'up' : v < 0 ? 'down' : 'even') + (tone === 'final' ? ' final' : '');
    }

    // the move list: Black's moves with White's replies under them, the way an engine prints variations
    function label(n) {
      var nd = tree[n];
      if (mode === 'chess') return nd.depth === 1 ? '1… ' + nd.san : '2. ' + nd.san;
      return (tree[nd.parent].max ? 'Black ' : 'White ') + nd.san;
    }
    function drawList() {
      var h = '';
      (function walk(n) {
        tree[n].kids.forEach(function (k) {
          var nd = tree[k];
          h += '<li class="gx-li d' + nd.depth + (nd.kids.length ? '' : ' leaf') + '" data-n="' + k + '"><span class="mv">' + label(k) + '</span><span class="vl"></span></li>';
          walk(k);
        });
      })(0);
      list.innerHTML = h;
    }
    function row(n) { return list.querySelector('[data-n="' + n + '"]'); }
    function setRow(n, cls, text) {
      if (cls && tNode[n]) tNode[n].classList.add(cls);
      var el = row(n); if (!el) return; if (cls) el.classList.add(cls); if (text != null) el.querySelector('.vl').textContent = text;
    }
    // the random-scores tree, drawn for a narrow column: eight leaves 40 apart, one row per turn
    function drawTree() {
      var pos = {}, Y = [20, 74, 128, 182], h = '', NS = 'http://www.w3.org/2000/svg';
      for (var i = 14; i >= 0; i--) {
        var nd = tree[i];
        pos[i] = nd.kids.length ? { x: (pos[nd.kids[0]].x + pos[nd.kids[1]].x) / 2, y: Y[nd.depth] } : { x: 18 + (i - 7) * 34, y: Y[3] };
      }
      for (var j = 1; j < 15; j++) { var a = pos[tree[j].parent], b = pos[j]; h += '<line class="gt-e" data-e="' + j + '" x1="' + a.x + '" y1="' + (a.y + 14) + '" x2="' + b.x + '" y2="' + (b.y - (tree[j].kids.length ? 14 : 12)) + '"/>'; }
      for (var k = 0; k < 15; k++) {
        var p = pos[k], leaf = !tree[k].kids.length;
        h += '<g class="gt-n' + (leaf ? ' leaf' : '') + '" data-n="' + k + '">'
          + (leaf ? '<rect x="' + (p.x - 15) + '" y="' + (p.y - 12) + '" width="30" height="24" rx="4"/>' : '<circle cx="' + p.x + '" cy="' + p.y + '" r="14"/>')
          + '<text x="' + p.x + '" y="' + (p.y + 4.5) + '">' + (leaf ? fmt(tree[k].v) : '') + '</text></g>';
      }
      treeSvg.innerHTML = h;
      tNode = {}; tEdge = {};
      [].forEach.call(treeSvg.querySelectorAll('[data-n]'), function (g) { tNode[g.getAttribute('data-n')] = g; });
      [].forEach.call(treeSvg.querySelectorAll('[data-e]'), function (l) { tEdge[l.getAttribute('data-e')] = l; });
    }
    function tVal(n, t) { if (tNode[n] && tree[n].kids.length) tNode[n].querySelector('text').textContent = t; }
    function tLine(n, cls) { if (tEdge[n]) tEdge[n].classList.add(cls); }
    function windowAt(a, b) { aEl.textContent = a === -Infinity ? 'nothing yet' : fmt(a); bEl.textContent = b === Infinity ? 'no limit yet' : fmt(b); }

    function reset() {
      clearTimeout(timer); token++; step = 0; read = 0; skipped = 0; rootBest = null; rootBestV = -Infinity;
      tree = mode === 'chess' ? chessTree() : numbersTree(leaves);
      run = search(tree); total = leavesUnder(tree, 0).length;
      span = Math.max(1, Math.max.apply(null, tree.filter(function (n) { return !n.kids.length; }).map(function (n) { return Math.abs(n.v); })));
      drawList(); showPath(0); score(null, null, true); windowAt(-Infinity, Infinity);
      // an SVG element has no hidden property, so the attribute is set by hand
      if (mode === 'chess') treeSvg.setAttribute('hidden', ''); else treeSvg.removeAttribute('hidden');
      q('.gx-tree-key').hidden = mode === 'chess';
      tNode = {}; tEdge = {}; treeSvg.innerHTML = '';
      if (mode !== 'chess') drawTree();
      readEl.textContent = '0'; skipEl.textContent = '0';
      board.hidden = mode !== 'chess'; newBtn.hidden = mode === 'chess';
      host.querySelector('.gx').classList.toggle('numbers', mode !== 'chess');
      say.textContent = mode === 'chess'
        ? 'Black has three moves to choose from. Press Watch it think, or go one step at a time.'
        : 'The same search on eight random scores, three turns deep. Black wants the highest score, White the lowest.';
      runBtn.disabled = false; stepBtn.disabled = false; runBtn.textContent = 'Watch it think';
    }

    function line(n) { var nd = tree[n]; return mode === 'chess' ? (nd.depth === 1 ? '1… ' + nd.san : '2. ' + nd.san) : nd.san; }
    function apply(e) {
      [].forEach.call(host.querySelectorAll('.gx-list .cur, .gx-tree .cur'), function (x) { x.classList.remove('cur'); });
      var nd = tree[e.n], chess = mode === 'chess';
      if (e.t === 'enter' && e.n) tLine(e.n, 'walk');
      if (e.t === 'update') tVal(e.n, fmt(e.best));
      if (e.t === 'enter') {
        showPath(e.n); windowAt(e.a, e.b);
        if (e.n === 0) { say.textContent = chess ? 'For each Black move, assume White answers with the reply that is worst for Black.' : 'Start at the top: Black picks, then White, then Black.'; return; }
        setRow(e.n, 'cur'); setRow(e.n, 'seen');
        if (nd.kids.length) say.textContent = chess ? 'Try ' + line(e.n) + ', which ' + nd.why + '. How can White answer?' : (tree[nd.parent].max ? 'Black' : 'White') + ' tries ' + nd.san + '.';
        else say.textContent = chess ? 'White answers ' + line(e.n) + (nd.why ? ', which ' + nd.why : '') + '.' : 'Read the score at ' + nd.san + '.';
        score(null);
      } else if (e.t === 'leaf') {
        read++; readEl.textContent = read; setRow(e.n, 'cur'); setRow(e.n, 'read', fmt(e.v));
        score(e.v, e.v > 0 ? 'up' : e.v < 0 ? 'down' : '');
        if (chess) say.textContent = 'Count the material: Black is ' + (e.v > 0 ? 'up ' + e.v : e.v < 0 ? 'down ' + (-e.v) : 'level') + '. That scores ' + fmt(e.v) + '.';
        else say.textContent = 'This position scores ' + fmt(e.v) + '.';
      } else if (e.t === 'update') {
        showPath(e.n); windowAt(e.a, e.b); score(null);
        if (e.n === 0) {
          if (rootBest == null || e.best > rootBestV) { rootBest = e.from; rootBestV = e.best; }
          say.textContent = chess ? 'Best so far: ' + line(e.from) + ', worth ' + fmt(e.best) + '.' : 'Black’s best so far is worth ' + fmt(e.best) + '.';
          return;
        }
        setRow(e.n, 'cur', fmt(e.best));
        if (chess) say.textContent = 'White’s best answer so far leaves Black at ' + fmt(e.best) + '.';
        else say.textContent = (nd.max ? 'Black' : 'White') + ' would take ' + fmt(e.best) + ' so far.';
      } else if (e.t === 'cut') {
        setRow(e.n, 'cur');
        var n2 = 0;
        e.rest.forEach(function (r) {
          (function walk(x) { setRow(x, 'pruned', 'skipped'); tLine(x, 'cut'); tree[x].kids.forEach(walk); })(r);
          n2 += leavesUnder(tree, r).length;
        });
        skipped += n2; skipEl.textContent = skipped;
        var words = n2 === 1 ? 'one more position' : n2 + ' more positions';
        if (chess) say.textContent = 'White can already hold ' + line(e.n) + ' to ' + fmt(e.best) + ', and Black has ' + fmt(e.a) + ' from ' + line(rootBest) + ' in hand. White\u2019s other answers can only keep it there or push it lower, so ' + words + (n2 === 1 ? ' is' : ' are') + ' skipped without looking.';
        else say.textContent = 'The window has closed (' + fmt(e.a) + ' against ' + fmt(e.b) + '): nothing left here can change the choice above, so ' + words + (n2 === 1 ? ' is' : ' are') + ' skipped.';
        board.classList.remove('cutflash'); void board.offsetWidth; board.classList.add('cutflash');
      } else if (e.t === 'return') {
        if (e.n === 0) { finish(); return; }
        var cut = run.events.some(function (x) { return x.t === 'cut' && x.n === e.n; });
        setRow(e.n, 'done', (cut ? (nd.max ? 'at least ' : 'at most ') : '') + fmt(e.v));
        tVal(e.n, (cut ? (nd.max ? '\u2265' : '\u2264') : '') + fmt(e.v));
        if (chess && nd.depth === 1) say.textContent = line(e.n) + ' is worth ' + (cut ? 'at most ' : '') + fmt(e.v) + ' for Black.';
      }
    }
    function finish() {
      var b = rootBest;
      setRow(b, 'best');
      if (mode !== 'chess') {
        // follow the line both sides would actually play: at each turn, the first child that produced the value
        var ret = {}; run.events.forEach(function (x) { if (x.t === 'return' || x.t === 'leaf') ret[x.n] = x.v; });
        tVal(0, fmt(run.value));
        for (var at = 0; tree[at].kids.length;) {
          var nx = tree[at].kids.filter(function (k) { return ret[k] === ret[at]; })[0]; if (nx == null) break;
          tLine(nx, 'best'); if (tNode[nx]) tNode[nx].classList.add('best'); at = nx;
        }
        if (tNode[0]) tNode[0].classList.add('best');
      }
      if (mode === 'chess') { showPath(b); score(run.value, 'final'); }
      say.textContent = (mode === 'chess' ? 'It plays ' + line(b) + ', worth ' + fmt(run.value) + '.' : 'Black’s best line is worth ' + fmt(run.value) + '.')
        + ' It scored ' + read + ' of the ' + total + ' positions; plain minimax would score all ' + total + '.';
      runBtn.disabled = false; runBtn.textContent = 'Watch it again'; stepBtn.disabled = true;
    }
    function next() { if (step < run.events.length) apply(run.events[step++]); }
    function pace(e) {
      var nd = tree[e.n];
      if (e.t === 'cut') return 2600;
      if (e.t === 'leaf') return 1100;
      if (e.t === 'enter') return nd.kids.length ? 900 : 600;
      if (e.t === 'return') return 450;
      return e.n === 0 ? 1100 : 600;
    }
    runBtn.addEventListener('click', function () {
      if (step >= run.events.length) reset();
      var my = ++token; runBtn.disabled = true;
      if (reduce) { while (step < run.events.length) next(); return; }
      (function tick() {
        if (my !== token || step >= run.events.length) return;
        next(); timer = setTimeout(tick, pace(run.events[step - 1]));
      })();
    });
    stepBtn.addEventListener('click', function () { token++; clearTimeout(timer); runBtn.disabled = false; runBtn.textContent = 'Watch the rest'; next(); });
    newBtn.addEventListener('click', function () { leaves = randomLeaves(); reset(); });
    modeBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var m = b.getAttribute('data-m'); if (m === mode) return;
        mode = m; modeBtns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        if (window.FA && FA.Stage && !reduce) { token++; clearTimeout(timer); FA.Stage.fade(q('.gx-body'), reset); } else reset();
      });
    });
    if (reduce) host.querySelector('.gx').classList.add('still');
    reset();
    return { destroy: function () { token++; clearTimeout(timer); } };
  }

  window.FA = window.FA || {};
  window.FA.AlphaBeta = { mount: mount, search: search, chessTree: chessTree, numbersTree: numbersTree };
})();
