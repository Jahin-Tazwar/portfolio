/* Field Alive: the bench, up close.
   The dive ends inside the monitor on `ls ~/bench`. Work opens on the same seven lines printed on paper,
   and then the camera stops in front of each build. Every close-up is made from that build's own facts:
   NFA's pipeline on one real line, Gambit's real branching counts, the 17 bytes record.cpp writes for
   (7, "Alice", 30), and the Drawer Cloud phone with its own script names and figures.
   FA.Bench.index(projects) and FA.Bench.art(id) return markup; FA.Bench.watch(root) plays each close-up
   once, when it comes into view. Reduced motion shows every drawing finished. */
(function () {
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var DIR = { nfa: 'nfa/', gambit: 'gambit/', nfadb: 'nfa-db/', drawer: 'drawer-cloud/', repo: 'repo-explainer/', cbam: 'cbam-certify/', mandate: 'moneywise/' };

  // ---------- the index: the terminal's list, now on paper ----------
  function index(projects) {
    return projects.map(function (p, i) {
      return '<li style="--i:' + i + '"><a class="wi" href="#b-' + p.id + '" data-build="' + p.id + '">'
        + '<span class="wi-d">' + (DIR[p.id] || p.id + '/') + '</span>'
        + '<span class="wi-k">' + p.kind + '</span>'
        + (p.tag ? '<span class="wi-t">' + p.tag + '</span>' : '<span class="wi-t"></span>') + '</a></li>';
    }).join('');
  }

  // ---------- NFA: one real line, through the whole pipeline ----------
  // the line, its tokens as the lexer reads them, the tree the parser builds, and what the evaluator prints
  function nfa() {
    var toks = [['print', 'name'], ['(', 'paren'], ['1', 'number'], ['+', 'operator'], ['2', 'number'], ['*', 'operator'], ['3', 'number'], [')', 'paren']];
    // tree nodes: label, x %, y %, class
    var nodes = [['print', 50, 10, 'call'], ['+', 50, 40, 'op'], ['1', 28, 72, 'num'], ['*', 72, 72, 'op'], ['2', 60, 100, 'num'], ['3', 84, 100, 'num']];
    var edges = [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5]];
    var svg = '<svg class="pl-edges" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + edges.map(function (e, i) {
      var a = nodes[e[0]], b = nodes[e[1]];
      return '<line style="--e:' + i + '" x1="' + a[1] + '" y1="' + a[2] + '" x2="' + b[1] + '" y2="' + b[2] + '" pathLength="1"/>';
    }).join('') + '</svg>';
    return '<div class="pl" role="img" aria-label="A worked trace, drawn for this page: print(1 + 2 * 3) is split into eight tokens, parsed into a tree with the multiplication below the addition, and evaluated to print 7.">'
      + '<div class="pl-row pl-r0"><span class="pl-lab">source</span><div class="pl-src"><code>print(1 + 2 * 3)</code></div></div>'
      + '<div class="pl-row pl-r1"><span class="pl-lab">tokens</span><div class="pl-toks">' + toks.map(function (t, i) {
          return '<span class="tk tk-' + t[1] + '" style="--t:' + i + '"><b>' + esc(t[0]) + '</b><i>' + t[1] + '</i></span>';
        }).join('') + '</div></div>'
      + '<div class="pl-row pl-r2"><span class="pl-lab">tree</span><div class="pl-tree">' + svg + nodes.map(function (n, i) {
          return '<span class="nd nd-' + n[3] + '" style="--n:' + i + ';left:' + n[1] + '%;top:' + n[2] + '%">' + esc(n[0]) + '</span>';
        }).join('') + '<span class="pl-note">The parser puts <code>*</code> below <code>+</code>, so it happens first.</span></div></div>'
      + '<div class="pl-row pl-r3"><span class="pl-lab">value</span><div class="pl-val"><span class="pl-gt">&gt;</span><b>7</b></div></div>'
      + '</div><p class="pl-cap">A worked trace of one line, drawn for this page. The interpreter itself runs on the NFA site, and its token rules run under Try it below.</p>';
  }

  // ---------- Gambit: the board, and how fast it branches ----------
  function gambit() {
    var back = ['&#9820;', '&#9822;', '&#9821;', '&#9819;', '&#9818;', '&#9821;', '&#9822;', '&#9820;'];
    var sq = '';
    for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) {
      var dark = (r + c) % 2 === 1, piece = '', cls = 'sq' + (dark ? ' d' : '');
      if (r === 0) piece = '<span class="pc b">' + back[c] + '</span>';
      else if (r === 1) piece = '<span class="pc b">&#9823;</span>';
      else if (r === 6) piece = '<span class="pc w">&#9823;</span>';
      else if (r === 7) piece = '<span class="pc w">' + back[c] + '</span>';
      // every square White's twenty first moves can land on: both ranks in front of the pawns
      // the sixteen squares White's twenty first moves reach; a3, c3, f3 and h3 a knight can reach too
      var kn = r === 5 && (c === 0 || c === 2 || c === 5 || c === 7);
      var dot = (r === 4 || r === 5) ? '<i class="mv' + (kn ? ' kn' : '') + '" style="--m:' + ((5 - r) * 8 + c) + '"></i>' : '';
      sq += '<span class="' + cls + '">' + piece + dot + '</span>';
    }
    return '<div class="gb">'
      + '<div class="gb-desk"><div class="gb-board" role="img" aria-label="The starting position. Dots mark the sixteen squares White\'s twenty first moves land on; four of them, a3, c3, f3 and h3, a knight can also reach.">' + sq + '</div>'
      + '<p class="gb-cap">Twenty first moves land on sixteen squares: sixteen pawn moves, and four knight moves onto a3, c3, f3 and h3 <i class="gb-kn" aria-hidden="true"></i>, squares a pawn can also reach.</p></div></div>';
  }
  function gambitExtra() {
    // perft counts: every legal line of play from the start, before any pruning
    var fan = [['20', 'lines one ply deep'], ['400', 'two plies deep'], ['8,902', 'three plies deep'], ['197,281', 'four plies deep, the depth Gambit searches to']];
    return '<div class="gb-run"><p class="gb-what">Every legal line from the starting position, counted in full, before any pruning.</p><ol class="gb-fan">' + fan.map(function (f, i) { return '<li style="--f:' + i + '"><b>' + f[0] + '</b><span>' + f[1] + '</span></li>'; }).join('') + '</ol>'
      + '<p class="gb-note">Gambit\'s alpha-beta search does not read them all. It skips branches it can prove will not change its move.</p></div>';
  }

  // ---------- NFA-DB: the bytes of one row, and the file they will live in ----------
  function nfadb() {
    var groups = [
      [['07', '00', '00', '00'], 'id = 7', 'INTEGER, 4 bytes, little-endian', 'k'],
      [['05', '00', '00', '00'], 'length = 5', 'TEXT starts with its length', 'l'],
      [['41', '6C', '69', '63', '65'], '"Alice"', 'the text, in UTF-8', 't'],
      [['1E', '00', '00', '00'], 'age = 30', 'INTEGER again', 'k']
    ];
    var off = 0, strip = groups.map(function (g, gi) {
      return '<span class="dg dg-' + g[3] + '" style="--g:' + gi + '"><span class="dg-bytes">' + g[0].map(function (b) {
        var ch = g[3] === 't' ? String.fromCharCode(parseInt(b, 16)) : '';
        var o = ('0' + (off++).toString(16)).slice(-2).toUpperCase();
        return '<span class="by" style="--b:' + (off - 1) + '"><i>' + o + '</i><b>' + b + '</b>' + (ch ? '<u>' + ch + '</u>' : '<u></u>') + '</span>';
      }).join('') + '</span><span class="dg-lab"><b>' + g[1] + '</b><span>' + g[2] + '</span></span></span>';
    }).join('');
    return '<div class="db">'
      + '<div class="db-strip" role="img" aria-label="The row 7, Alice, 30 encoded as 17 bytes: 07 00 00 00 for the id, 05 00 00 00 for the length, 41 6C 69 63 65 for Alice, 1E 00 00 00 for the age.">' + strip + '</div>'
      + '<p class="db-cap"><code>(7, "Alice", 30)</code>, encoded the way <code>record.cpp</code> does it: 17 bytes, and these are the bytes <code>main.cpp</code> prints.</p>'
      + '<div class="db-file" aria-label="The file, page by page">'
        + '<div class="pg pg-h"><span class="pg-n">page 0</span><b>Header</b><span class="pg-f"><code>NFA-DB</code> in eight bytes of magic</span><span class="pg-f">format version 1</span><span class="pg-f">page size 4096</span><span class="pg-ok">checked on every open</span></div>'
        + '<div class="pg pg-r"><span class="pg-n">page 1</span><b>Rows</b><span class="pg-f">4-byte header: free space, row count</span><span class="pg-f">rows from byte 4</span><span class="pg-wip">in progress</span></div>'
        + '<div class="pg pg-x"><span class="pg-n">page 2</span></div><div class="pg pg-x"><span class="pg-n">&hellip;</span></div>'
      + '</div></div>';
  }

  // ---------- Drawer Cloud: the phone in the drawer ----------
  function drawer() {
    var files = ['start-node.sh', 'heartbeat.sh', 'node-health.sh', 'run-ente.sh', 'build-museum.sh', 'setup-postgres.sh', 'backup-ente.sh'];
    return '<div class="dr">'
      + '<div class="dr-tray"><div class="dr-phone" aria-hidden="true"><div class="dr-screen">'
        + '<p><span class="dr-ps">~ $</span> ls *.sh</p>' + files.map(function (f, i) { return '<p class="dr-f" style="--l:' + i + '">' + f + '</p>'; }).join('')
        + '<p><span class="dr-ps">~ $</span> <span class="dr-cur"></span></p></div><span class="dr-cam"></span></div>'
        + '<p class="dr-cap">An itel A50 on Android 14 Go, running Termux. These are its real scripts.</p></div></div>';
  }
  function drawerExtra() {
    return '<div class="dr-run"><dl class="dr-figs">'
        + '<div><dt>2,208 files</dt><dd>in the owner\'s library after the Google Photos import, stored only as encrypted data</dd></div>'
        + '<div><dt>168 hours</dt><dd>of running with no gap longer than three minutes</dd></div>'
        + '<div><dt>2 power cuts</dt><dd>ridden out on the phone\'s own battery</dd></div>'
        + '<div><dt>0 ports</dt><dd>forwarded: it is reachable only over Tailscale</dd></div>'
      + '</dl>'
      + '</div>';
  }

  // ---------- the three smaller builds ----------
  function repo() {
    var rows = [['README.md', 'kept'], ['package.json', 'kept'], ['.env.example', 'kept'], ['src/', 'tree only'], ['src/server.js', 'tree only'], ['test/', 'tree only']];
    return '<div class="mini mini-repo" aria-label="Which files the model reads">' + rows.map(function (r, i) {
      return '<p class="' + (r[1] === 'kept' ? 'on' : '') + '" style="--r:' + i + '"><span>' + r[0] + '</span><i>' + r[1] + '</i></p>';
    }).join('') + '<p class="mini-cap">An example repository: only the files that describe a project are read in full, and the rest reaches the model as the tree.</p></div>';
  }
  function cbam() {
    var m = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
    return '<div class="mini mini-cbam" aria-label="One number per month, then a report per tonne"><div class="mo">' + m.map(function (x, i) {
      return '<span style="--r:' + i + '"><i></i>' + x + '</span>';
    }).join('') + '</div><p class="mini-to">one cleaned number per month, from the bills &rarr; <b>emissions per tonne of product</b></p></div>';
  }
  function mandate() {
    return '<div class="mini mini-mw" aria-label="The policy engine\'s three answers"><p class="mw-q">"Pay the electricity bill"</p>'
      + '<div class="mw-v"><span class="mw-ok" style="--r:0">allow</span><span class="mw-pin" style="--r:1">needs PIN</span><span class="mw-no" style="--r:2">blocked</span></div>'
      + '<p class="mini-cap">The AI only proposes. Plain code checks each action against the rules the customer signed.</p></div>';
  }

  var ART = { nfa: nfa, gambit: gambit, nfadb: nfadb, drawer: drawer, repo: repo, cbam: cbam, mandate: mandate };
  var EXTRA = { gambit: gambitExtra, drawer: drawerExtra };
  function art(id) { return ART[id] ? ART[id]() : ''; }
  function extra(id) { return EXTRA[id] ? EXTRA[id]() : ''; }

  // each close-up plays once as it comes into view
  function watch(root) {
    var els = [].slice.call(root.querySelectorAll('[data-play]'));
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('on'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
    }, { threshold: 0.3, rootMargin: '0px 0px -10% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  window.FA = window.FA || {};
  FA.Bench = { index: index, art: art, extra: extra, watch: watch };
})();
