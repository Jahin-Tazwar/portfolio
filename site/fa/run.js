/* Field Alive: Work, the bench run.
   One spot on the bench, and the builds are laid down on it one after another, each on its own material. It
   starts on the printed index (the seven folders from the monitor's `ls ~/bench`): the seven names lift off
   the sheet and settle into a rail along the bench's front edge, which stays for the rest of Work, and the
   sheet itself is read away line by line, the way a lexer reads source, down to NFA's graph paper. From there
   each build arrives in the way its own material would: graph cells turn into walnut squares for Gambit, a
   printout feeds up over the walnut for NFA-DB, a drawer pulls open for Drawer Cloud, a directory tree fills
   the page for Repo Explainer, a document is dealt onto the pile and read for CBAM, and a boundary is drawn
   before anything inside it for MoneyWise. Each then comes apart into the parts it is made from and holds
   still so you can use it. After the last build the camera lifts off the bench into Curiosity. Every frame is a function of scroll position, so it all runs
   backwards too. The page is held (sticky) for the stretch, never driven: the wheel is never taken.
   The longer material for each build (how it works, every part, why it is hard, the numbers, Try it) is in
   its inspector, opened on purpose. Opening it pauses the bench where it is: the page scroll is held
   (wheel, touch and scroll keys outside the inspector are stopped before Lenis sees them) and the inspector
   scrolls on its own. "Back to the bench", Escape, a rail jump, a nav link or focus leaving ends it, and the
   camera is exactly where it was, because the page never moved.
   Narrow or short screens and reduced motion: the builds stack in the document and scroll normally. Each
   arrives and comes apart as it rises (reduced motion: finished), the inspector opens inline, and a small
   picker at the foot of the screen stands in for the rail.
   FA.Run.mount(o) -> { go(id, opts), mode(), focus(id) }
   o: { section, host, intro, projects, flags, reduce, touch, lenis, scrollToY(y, now), buildTry(p, el), now } */
(function () {
  function c01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sm(t) { t = c01(t); return t * t * (3 - 2 * t); }
  function io(t) { t = c01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function esc(s) { return String(s).replace(/[<>&"]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]; }); }
  function strip(s) { return String(s).replace(/<[^>]*>/g, ''); }
  function div(c, html) { var d = document.createElement('div'); d.className = c; if (html) d.innerHTML = html; return d; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  var DIR = { nfa: 'nfa/', gambit: 'gambit/', nfadb: 'nfa-db/', drawer: 'drawer-cloud/', repo: 'repo-explainer/', cbam: 'cbam-certify/', mandate: 'moneywise/' };
  var EXT = '<svg class="ext" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h6.5V10M12.5 3.5L4 12"/></svg>';
  var ARROW = '<svg class="arr" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  // NFA and Gambit draw their "why it is hard" on the bench itself, so their inspectors skip that drawing
  var BENCH_SAYS_HARD = { nfa: true, gambit: true };
  // the pieces some arrivals draw with (run mode only): the drawer's front edge, the line that reads a
  // document, the boundary drawn before anything inside it
  /* the arrivals' own pieces, drawn into their station (see ARR). Every value in them is a real one from the
     build, or labelled as an example. */
  function byteSpans(list) { return list.map(function (b) { return '<b>' + b + '</b>'; }).join(''); }
  var EXTRA = {
    // NFA: the playground, as a card on the bench. Two lines are typed, Run is pressed, and the text goes the way
    // it really goes: into run_nfa, through the interpreter compiled to WebAssembly, and back out as output
    nfa: '<div class="wt-play" aria-hidden="true"><div class="wp-card">'
      + '<div class="wp-top"><span class="wp-tab">playground</span><span class="wp-run"><i></i>Run</span></div>'
      + '<div class="wp-panes"><div class="wp-ed"><p><u>1</u><span class="wp-l"><em>let</em> x = <b>6</b> * <b>7</b></span><i class="wp-car"></i></p><p><u>2</u><span class="wp-l"><em>print</em>(x)</span><i class="wp-car"></i></p></div>'
      + '<div class="wp-term"><span class="wp-tl">output</span><p class="wp-out">&gt; 42</p></div></div>'
      + '<div class="wp-path"><i class="wp-wire"></i>'
      + [['run_nfa', 'web_bridge.c'], ['nfa.wasm', 'lexer, parser, evaluator'], ['output', 'back to the page']].map(function (x) { return '<span class="wp-s"><b>' + x[0] + '</b>' + x[1] + '</span>'; }).join('')
      + '</div><p class="wp-cap">the C interpreter, compiled to WebAssembly, runs in the page: no server</p></div></div>',
    // NFA's Gambit: an example position with Black to move. The knight on d7 is pinned by the bishop on b5: the
    // piece mover finds six moves for it, and the legality filter plays each one, sees its king attacked, and takes
    // it back
    gambit: (function () {
      var PC = { '0,4': ['&#9818;', 'b', 'k'], '1,3': ['&#9822;', 'b', 'n'], '1,5': ['&#9823;', 'b'], '1,6': ['&#9823;', 'b'], '1,7': ['&#9823;', 'b'],
        '3,1': ['&#9821;', 'w'], '6,5': ['&#9823;', 'w'], '6,6': ['&#9823;', 'w'], '6,7': ['&#9823;', 'w'], '7,6': ['&#9818;', 'w'] };
      var MV = [[0, 1], [0, 5], [2, 1], [2, 5], [3, 2], [3, 4]], sq = '';
      for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) {
        var p = PC[r + ',' + c];
        sq += '<i' + ((r + c) % 2 ? ' class="d"' : '') + '>' + (p ? '<b class="gp gp-' + p[1] + (p[2] ? ' gp-' + p[2] : '') + '">' + p[0] + '</b>' : '') + '</i>';
      }
      return '<div class="wt-gb" aria-hidden="true"><div class="gw-card"><div class="gw-board">' + sq
        + '<span class="gw-hit"></span>'
        + MV.map(function (m) { return '<span class="gw-m" style="left:' + (m[1] * 12.5) + '%;top:' + (m[0] * 12.5) + '%"><i></i></span>'; }).join('')
        + '<svg class="gw-ray" viewBox="0 0 8 8"><line x1="1.5" y1="3.5" x2="4.5" y2="0.5" pathLength="1"/></svg>'
        + '<b class="gp gp-b gw-ghost">&#9822;</b></div>'
        + '<ol class="gw-steps">'
          + '<li><b>Piece mover</b><span><em class="gw-n">0</em> moves for the knight on d7</span></li>'
          + '<li><b>Legality filter</b><span>play each one, ask if Black\'s king is attacked, take it back</span></li>'
          + '<li><b>Legal</b><span>none: the bishop on b5 pins it to the king</span></li>'
        + '</ol><p class="gw-cap">an example position, Black to move</p></div></div>';
    })(),
    // NFA-DB: the row record.cpp encodes, as its values, then as its bytes
    nfadb: '<div class="wt-rec" aria-hidden="true"><i class="wr-paper"></i><div class="wr-row">'
      + [['(', null], ['7', ['07', '00', '00', '00'], 'id, INTEGER', 'k'], [', ', null], ['"Alice"', ['05', '00', '00', '00', '41', '6C', '69', '63', '65'], 'length, then UTF-8', 't'], [', ', null], ['30', ['1E', '00', '00', '00'], 'age, INTEGER', 'k'], [')', null]]
        .map(function (g) {
          return '<span class="rg' + (g[1] ? ' rv rv-' + g[3] : ' rp') + '"><span class="rt">' + g[0].replace(/"/g, '&quot;') + '</span>'
            + (g[1] ? '<span class="rb">' + byteSpans(g[1]) + '</span><span class="rl"><i></i>' + g[2] + '</span>' : '') + '</span>';
        }).join('')
      + '</div><p class="wr-cap">record.cpp: little-endian, length before text. 17 bytes.</p></div>',
    // Drawer Cloud: the drawer front is a server's front panel; its lamps are the five-minute health check
    drawer: '<div class="wt-lip" aria-hidden="true"><span class="wl-lamps">'
      + ['museum', 'postgres', 'versitygw', 'disk', 'battery'].map(function (x) { return '<span class="wl-l"><i></i>' + x + '</span>'; }).join('')
      + '</span><span class="wl-pull"></span><span class="wl-in">every 5 min &rarr; <b>healthchecks.io</b></span></div>',
    // Repo Explainer: the example tree the walker brings down, folder by folder
    repo: '<div class="wt-tree" aria-hidden="true">'
      + [['README.md', 'read in full'], ['package.json', 'read in full'], ['.env.example', 'read in full'], ['src/', 'name only'], ['server.js', 'name only'], ['routes/', 'name only'], ['test/', 'name only'], ['api.test.js', 'name only']]
        .map(function (r) { return '<span class="wtr' + (r[1] === 'read in full' ? ' kept' : '') + '"><b>' + r[0] + '</b><i>' + r[1] + '</i></span>'; }).join('')
      + '<span class="wtr-cap">an example repository</span></div>',
    // CBAM Certify: an example bill, and what the cleaner keeps of it
    cbam: '<div class="wt-bill" aria-hidden="true"><div class="wb-doc"><p class="wb-h"><b>Electricity bill</b><span>March</span></p>'
      + [['Meter reading', '41 380', 'a meter reading'], ['Previous reading', '37 260', 'a previous figure'], ['Estimated, next period', '4 300 kWh', 'an estimate'], ['Consumption this period', '4.12 MWh', '']]
        .map(function (l) { return '<p class="wb-l' + (l[2] ? ' out' : ' keep') + '"><span>' + l[0] + '</span><b>' + l[1] + (l[2] ? '' : '<em>4 120 kWh</em>') + '</b><s></s>' + (l[2] ? '<i>' + l[2] + '</i>' : '<i>kept: March</i>') + '</p>'; }).join('')
      + '<i class="wb-scan"></i><p class="wb-cap">an example bill</p></div></div>',
    // MoneyWise: three proposals meet the policy engine
    mandate: '<div class="wt-gate" aria-hidden="true"><div class="wg-tray">'
      + '<span class="wg-bar"><b>policy engine</b><i>the signed rules</i></span>'
      + [['from the AI', 'Pay the electricity bill', 'allow', 'inside the signed rules', 'ok'], ['from the customer', 'Pay a new payee', 'needs PIN', 'outside the rules: waits for the PIN', 'pin'], ['from a bill', 'Pay the same bill again', 'blocked', 'a duplicate', 'no']]
        .map(function (c) { return '<span class="wg-c wg-' + c[4] + '"><i>' + c[0] + '</i><b>' + c[1] + '</b>' + (c[4] === 'pin' ? '<u class="wg-pad"><em></em><em></em><em></em><em></em></u>' : '') + '<span class="wg-st"><strong>' + c[2] + '</strong>' + c[3] + '</span></span>'; }).join('')
      + '<p class="wg-cap">illustrative: a sandbox bank, a made-up customer, no real money</p></div></div>'
  };

  function mount(o) {
    var section = o.section, host = o.host; if (!section || !host || !window.FA || !FA.Reel || !FA.Bench) return null;
    var P = o.projects.filter(function (p) { return !p.offBench; });
    var FL = o.flags, reduce = !!o.reduce, touch = !!o.touch, lenis = o.lenis || null, NOW = o.now || {};
    var n = P.length;
    var runMq = window.matchMedia('(min-width: 921px) and (min-height: 640px)'), phoneMq = window.matchMedia('(max-width: 720px)');

    // ---------- markup ----------
    function hasTry(p) { return p.exp === 'nfa' || p.exp === 'gambit' || p.exp === 'nfadb'; }
    function codeLinks(p) {
      var h = '';
      (p.code || []).forEach(function (c) {
        h += '<a class="ws-b ws-quiet" href="' + c.url + '" target="_blank" rel="noopener">' + (p.code.length > 1 ? 'Code: ' + c.label : 'View code')
          + '<span class="sr">, ' + esc(strip(p.name)) + ' on GitHub (opens in a new tab)</span></a>';
      });
      if (p.codePending) h += '<span class="ws-pending">repository link pending</span>';
      return h;
    }
    function actsHtml(p) {
      var h = '', inspectSaid = false;
      (p.go || []).forEach(function (g, i) {
        var cls = 'ws-b ' + (i === 0 ? 'ws-main' : 'ws-quiet');
        if (g.code) { h += codeLinks(p); return; }
        if (g.live) { h += '<a class="' + cls + '" href="' + p.live + (g.hash || '') + '" target="_blank" rel="noopener">' + g.label + EXT + '<span class="sr"> (opens in a new tab)</span></a>'; return; }
        if (g.act === 'try') { h += '<button type="button" class="' + cls + '" data-insp="try">' + g.label + '</button>'; return; }
        if (g.act === 'view') { inspectSaid = true; h += '<button type="button" class="' + cls + '" data-insp="how">' + g.label + '</button>'; }
      });
      if (!inspectSaid) h += '<button type="button" class="ws-b ws-quiet" data-insp="how">Inspect the build</button>';
      return h;
    }
    function nowHtml(p) {
      var t = NOW[p.id]; if (!t) return '';
      return '<p class="ws-now"><b' + (t.wip ? ' class="wip"' : '') + ' aria-hidden="true"></b><span><strong>' + t.h + '</strong> ' + t.t + '</span></p>';
    }
    function exitHtml(i) {
      var nx = P[i + 1];
      var next = nx
        ? '<button type="button" class="ws-next" data-to="' + nx.id + '"><span>Next on the bench</span> <b>' + nx.name + '</b>' + ARROW + '</button>'
        : '<button type="button" class="ws-next" data-to="curiosity"><span>Off the bench, on to</span> <b>Curiosity</b>' + ARROW + '</button>';
      return '<nav class="ws-exit" aria-label="After ' + esc(strip(P[i].name)) + '">' + next
        + '<button type="button" class="ws-back" data-to="index">All seven builds</button></nav>';
    }
    function inspHtml(p, i) {
      var id = p.id, tabs = hasTry(p), nm = esc(strip(p.name)), flag = i < FL;
      return '<aside class="ws-insp feature" id="insp-' + id + '" aria-label="Inside ' + nm + '"><div class="wi-in">'
        + '<div class="wi-bar"><p class="wi-now" role="status"></p><button type="button" class="wi-out">Back to the bench <kbd>Esc</kbd></button></div>'
        + (tabs ? '<div class="fx-tabs wi-tabs" role="tablist" aria-label="' + nm + '">'
          + '<button type="button" role="tab" id="wiTabH-' + id + '" aria-controls="wiH-' + id + '" aria-selected="true">How it&rsquo;s built</button>'
          + '<button type="button" role="tab" id="wiTabT-' + id + '" aria-controls="wiT-' + id + '" aria-selected="false" tabindex="-1">Try it</button></div>' : '')
        + '<div class="wi-scroll">'
          + '<div class="wi-how" id="wiH-' + id + '"' + (tabs ? ' role="tabpanel" aria-labelledby="wiTabH-' + id + '"' : '') + '>'
            + '<p class="how">' + p.blurb + '</p>'
            + '<div class="chips">' + p.chips.map(function (c) { return '<span>' + c + '</span>'; }).join('') + '</div>'
            + '<div class="wi-parts"></div>'
            + (flag && FA.Hard && NOW[id] && !BENCH_SAYS_HARD[id] ? '<div class="hard"></div>' : '')
            + (id === 'drawer' ? '<div class="wi-figs">' + FA.Bench.extra('drawer') + '</div>' : '')
            + ((p.code && p.code.length) || p.codePending ? '<div class="acts wi-src">' + codeLinks(p) + '</div>' : '')
          + '</div>'
          + (tabs ? '<div class="fx-try wi-try" id="wiT-' + id + '" role="tabpanel" aria-labelledby="wiTabT-' + id + '" hidden></div>' : '')
        + '</div></div></aside>';
    }
    function stationHtml(p, i) {
      var id = p.id;
      return '<article class="ws ws-' + id + (i < FL ? ' ws-flag' : ' ws-small') + '" id="b-' + id + '" data-build-id="' + id + '" data-i="' + i + '" aria-labelledby="bn-' + id + '">'
        + '<div class="ws-slab" aria-hidden="true"></div>'
        + '<div class="ws-body">'
          + '<header class="ws-copy">'
            + '<h3 class="ws-name" id="bn-' + id + '" tabindex="-1">' + p.name + '</h3>'
            + '<p class="ws-kind">' + p.kind + '</p>'
            + '<p class="ws-does">' + (p.does || p.blurb) + '</p>'
            + nowHtml(p)
            + '<div class="ws-acts">' + actsHtml(p) + '</div>'
          + '</header>'
          + '<div class="ws-stage">'
            + '<div class="ws-sig sp-art"><div class="ws-fit">' + FA.Bench.art(id) + (id === 'gambit' ? FA.Bench.extra('gambit') : '') + '</div></div>'
            + '<div class="ws-model"><div class="fx-view"></div></div>'
          + '</div>'
          + exitHtml(i)
          + '<button type="button" class="ws-notes" aria-expanded="false" aria-controls="insp-' + id + '">Open the build notes</button>'
        + '</div>'
        + inspHtml(p, i)
        + '<div class="ws-dim" aria-hidden="true"></div>'
        + (EXTRA[id] || '')
        + '</article>';
    }

    // ---------- the parts of the run ----------
    var track = div('wr'), pin = div('wr-pin'), room = div('wr-room'), world = div('wr-world'), fly = div('wr-fly');
    room.setAttribute('aria-hidden', 'true'); fly.setAttribute('aria-hidden', 'true');
    room.innerHTML = '<i class="wr-wall"></i><i class="wr-top"></i><i class="wr-cable"></i><i class="wr-paper"></i>';
    var woodTop = room.querySelector('.wr-top'), fade = div('wr-fade'), lastPan = '', lastFade = '';
    fade.setAttribute('aria-hidden', 'true');
    var rail = document.createElement('nav'); rail.className = 'wr-rail'; rail.setAttribute('aria-label', 'The seven builds');
    rail.innerHTML = '<div class="wr-tape"><button type="button" class="wr-ix" data-to="index">Index</button><span class="wr-sep" aria-hidden="true"></span>'
      + P.map(function (p, i) { return (i === FL ? '<span class="wr-sep" aria-hidden="true"></span>' : '') + '<button type="button" data-to="' + p.id + '" data-i="' + i + '">' + (DIR[p.id] || p.id) + '</button>'; }).join('')
      + '<i class="wr-bar" aria-hidden="true"></i></div>';
    var pick = document.createElement('nav'); pick.className = 'wr-pick'; pick.setAttribute('aria-label', 'The seven builds');
    pick.innerHTML = '<button type="button" class="wr-pick-b" aria-expanded="false" aria-controls="wrPickList"><span class="wr-pick-n"></span><span class="wr-pick-c"></span></button>'
      + '<div class="wr-pick-l" id="wrPickList" hidden><button type="button" data-to="index">Index</button>'
      + P.map(function (p) { return '<button type="button" data-to="' + p.id + '"><b>' + (DIR[p.id] || p.id) + '</b><span>' + p.name + '</span></button>'; }).join('') + '</div>';

    var idxSt = div('ws ws-index'); idxSt.setAttribute('data-i', '-1');
    idxSt.innerHTML = '<div class="ws-slab" aria-hidden="true"></div><div class="ws-body"></div><div class="ws-dim" aria-hidden="true"></div>';
    var stack = div('wr-stack');
    stack.innerHTML = P.map(stationHtml).join('');
    host.innerHTML = '';
    host.appendChild(track);
    track.appendChild(pin);
    pin.appendChild(room); pin.appendChild(world); pin.appendChild(fly); pin.appendChild(rail); pin.appendChild(fade);
    host.appendChild(pick);

    var S = P.map(function (p, i) {
      var el = stack.querySelector('#b-' + p.id);
      return {
        p: p, i: i, id: p.id, el: el, flag: i < FL,
        body: el.querySelector('.ws-body'), copy: el.querySelector('.ws-copy'), stage: el.querySelector('.ws-stage'),
        sig: el.querySelector('.ws-sig'), fit: el.querySelector('.ws-fit'), model: el.querySelector('.ws-model'), view: el.querySelector('.fx-view'),
        exit: el.querySelector('.ws-exit'), dim: el.querySelector('.ws-dim'), notesBtn: el.querySelector('.ws-notes'),
        insp: el.querySelector('.ws-insp'), scroller: el.querySelector('.wi-scroll'), now: el.querySelector('.wi-now'),
        parts: el.querySelector('.wi-parts'), tryEl: el.querySelector('.wi-try'), howEl: el.querySelector('.wi-how'),
        tabH: el.querySelector('[id^="wiTabH-"]'), tabT: el.querySelector('[id^="wiTabT-"]'),
        xv: null, hard: null, w: i + 1, last: {}
      };
    });
    var IX = { id: 'index', el: idxSt, body: idxSt.querySelector('.ws-body'), dim: idxSt.querySelector('.ws-dim'), w: 0, last: {} };
    var intro = o.intro; // the heading and the printed index (.wrap)

    // ---------- the exploded drawings and the "why it is hard" drawings ----------
    S.forEach(function (s) {
      var p = s.p;
      if (p.view && FA.Exploded) {
        s.xv = FA.Exploded.mount(s.view, p, { reduce: reduce, touch: touch, reveal: function (st) { return reveal(st); } });
        var below = s.view.querySelector('.xv-below');
        if (below && s.parts) { s.parts.appendChild(below); s.parts.insertAdjacentHTML('afterbegin', '<h4 class="wi-h">The parts, and what each one does</h4>'); }
      } else s.view.innerHTML = '<div class="fx-none"><b>No drawing for this one yet.</b>Its source is linked below.</div>';
      var hardEl = s.insp.querySelector('.hard');
      if (hardEl && FA.Hard) s.hard = FA.Hard.mount(hardEl, p.id, { reduce: reduce });
      s.xvEl = s.view.querySelector('.xv');
    });

    // ---------- the timeline (run mode) ----------
    // segments in units of U (a share of the viewport height): the index, each build, and the lift into
    // Curiosity. Inside a build's segment: it arrives (starting while the camera is still travelling in),
    // comes apart, holds still, and the camera travels on over the last TR units
    var TR = 0.5;
    // each arrival gets as much scroll as it has steps: B is the build's own stretch (arrive, come apart, hold),
    // and the camera's travel into the next build is added after it, so a longer arrival never eats into a hold
    var TRIN = { nfa: 0.8, gambit: 0.9, nfadb: 0.5, drawer: 0.6, repo: 0.7, cbam: 0.75, mandate: 0.8 };
    var SEG = [{ k: 'index', B: 1.5 }].concat(S.map(function (s) { return { k: s.id, B: s.flag ? 2.0 : 1.4, s: s }; })).concat([{ k: 'end', B: 0.95 }]);
    SEG.forEach(function (g, i) {
      var nx = SEG[i + 1], pv = SEG[i - 1];
      g.to = nx && nx.s ? (TRIN[nx.k] || TR) : TR;
      g.ti = g.s ? (TRIN[g.k] || TR) : TR;
      g.L = g.B + (g.to - TR);
    });
    var ST = [], T = 0;
    SEG.forEach(function (g) { ST.push(T); T += g.L; });
    var NW = S.length; // world stations are 0 (index) .. NW
    function shape(s) { return s.flag ? { aEnd: 0.40, xs: 0.37, xd: 0.27 } : { aEnd: 0.30, xs: 0.27, xd: 0.25 }; }
    function holdU(w) {
      if (w <= 0) return ST[0] + SEG[0].B * 0.22;
      var g = SEG[w], sh = shape(g.s), h0 = (sh.xs + sh.xd) * g.B, h1 = g.L - g.to;
      return ST[w] + (h0 + h1) / 2;
    }
    function camAt(u) {
      for (var w = 0; w < NW; w++) {
        var t0 = ST[w] + SEG[w].L - SEG[w].to, t1 = ST[w] + SEG[w].L;
        if (u < t0) return w;
        if (u < t1) return w + io((u - t0) / SEG[w].to);
      }
      return NW;
    }

    // ---------- geometry ----------
    var mode = '', U = 0, VW = 0, VH = 0, M = 0, SW = 0, GAP = 0, HS = 0, NAV = 76, RAILH = 62, scene = null, scenes = [], cur = -2, uNow = 0;
    var flyLines = [], flyFrom = [], flyTo = [], railBtns = [].slice.call(rail.querySelectorAll('button[data-i]')), railIx = rail.querySelector('.wr-ix'), railBar = rail.querySelector('.wr-bar');
    var railX = [];
    // every surface lies in the same spot; the next one arrives over (or out from under) the one in front
    function place(st) {
      st.el.style.left = M + 'px';
      st.el.style.width = SW + 'px';
    }
    function measureRun() {
      VW = pin.clientWidth || window.innerWidth; VH = window.innerHeight;
      U = Math.round(VH * 0.62);
      M = Math.round(VW * 0.045); SW = Math.round(VW * 0.91); GAP = Math.round(VW * 0.035);
      track.style.height = Math.round(VH + T * U) + 'px';
      pin.style.setProperty('--nav', NAV + 'px'); pin.style.setProperty('--railh', RAILH + 'px');
      place(IX); S.forEach(function (s) { place(s); });
      HS = IX.el.offsetHeight || (VH - NAV - RAILH - 22);
      // the drawing fills its stage, and the arrival is scaled to sit inside it
      S.forEach(function (s) {
        var h = s.stage.clientHeight, w = s.stage.clientWidth;
        if (s.xvEl && h > 100) s.xvEl.style.setProperty('--xv-h', Math.round(h) + 'px');
        var fw = s.fit.offsetWidth, fh = s.fit.offsetHeight;
        if (fw && fh && w && h) s.fit.style.setProperty('--fit', Math.min(1.15, (w * 0.94) / fw, (h * 0.92) / fh).toFixed(3));
      });
      measureFly();
      cur = -2;
      S.concat([IX]).forEach(function (s) { s.last = {}; });
    }
    // where each printed folder name starts on the sheet, and where it ends up on the rail (pin coordinates,
    // camera at the index); measured with the camera and the sheet at rest
    function measureFly() {
      var keepW = world.style.transform, keepB = IX.body.style.transform;
      world.style.transform = 'none'; IX.body.style.transform = 'none';
      var pr = pin.getBoundingClientRect();
      var lines = [].slice.call(IX.body.querySelectorAll('.wi-d'));
      if (!flyLines.length) {
        lines.forEach(function (l) { var c = document.createElement('span'); c.className = 'wr-fl'; c.textContent = l.textContent; fly.appendChild(c); flyLines.push(c); });
      }
      // the printed names' resting places, from the layout itself: the list may still be mid-reveal
      // (moved or clipped), which a measured box would include
      flyFrom = lines.map(function (l) {
        var x = 0, y = 0, e = l;
        while (e && e !== pin) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; if (e === world || e === IX.el.parentNode) { break; } }
        return { x: x, y: y, h: l.offsetHeight, fs: parseFloat(getComputedStyle(l).fontSize) };
      });
      flyTo = railBtns.map(function (b) {
        var r = b.getBoundingClientRect(), cs = getComputedStyle(b);
        return { x: r.left - pr.left + parseFloat(cs.paddingLeft), y: r.top - pr.top + parseFloat(cs.paddingTop), fs: parseFloat(cs.fontSize) };
      });
      railX = railBtns.map(function (b) { var r = b.getBoundingClientRect(), tr = b.parentNode.getBoundingClientRect(); return { x: r.left - tr.left, w: r.width }; });
      flyLines.forEach(function (c, i) {
        var f = flyFrom[i]; if (!f) return;
        c.style.fontSize = f.fs + 'px'; c.style.lineHeight = f.h + 'px';
      });
      world.style.transform = keepW; IX.body.style.transform = keepB;
    }

    // ---------- painting one frame of the run ----------
    function setv(s, el, key, prop, v) {
      if (s.last[key] === v) return; s.last[key] = v;
      if (prop.charAt(0) === '-') el.style.setProperty(prop, v); else el.style[prop] = v;
    }
    // the lowest name leaves the sheet first, so the seven never cross on their way down to the rail
    function flyT(u, i) { var L0 = SEG[0].B; return io((u - 0.2 * L0 - (n - 1 - i) * 0.045) / (0.36 * L0)); }
    /* A jump from the rail or the index does not scroll through the builds in between: each would play its
       arrival and explode in a blur. The page goes straight to the target, and the camera glides there along the
       bench on its own clock, pulling back a little for the trip; the builds it passes stay closed. */
    var glide = null, lastP = 0, glideRaf = 0;
    function glideTick() {
      glideRaf = 0;
      if (!glide) return;
      paintRun(lastP, true);
      if (glide) glideRaf = requestAnimationFrame(glideTick);
    }
    function startGlide(k0, k1) {
      var from = Math.round(k0), to = Math.round(k1);
      if (from === to) return;
      glide = { k0: k0, k1: k1, from: from, to: to, t0: performance.now(), d: 980, p: -1 };
      if (!glideRaf) glideRaf = requestAnimationFrame(glideTick);
    }

    // ---------- the arrivals ----------
    /* Each build arrives in its own way, over the surface before it (or that surface leaves from on top of it).
       arrive(t, over, under): t 0 = the earlier surface alone, 1 = the later one alone; scrolling back runs the
       same frames backwards. A jump between builds far apart plays the target's own arrival over the one you
       left. Each returns what to set on the two stations; anything extra it draws, it draws itself. */
    function rectsPoly(R) {
      // several rectangles as one clip: each traced on its own, joined along a spine just off the left edge
      var pts = [], X = -24;
      R.forEach(function (r) {
        if (r[2] - r[0] < 0.5 || r[3] - r[1] < 0.5) return;
        var a = r[0].toFixed(1) + 'px ', b = r[2].toFixed(1) + 'px ', y0 = r[1].toFixed(1) + 'px', y1 = r[3].toFixed(1) + 'px';
        pts.push(X + 'px ' + y0, a + y0, b + y0, b + y1, a + y1, a + y0, X + 'px ' + y0);
      });
      return pts.length ? 'polygon(' + pts.join(',') + ')' : 'inset(0 0 100% 0)';
    }
    var ARR = {
      // the playground is set down on the index; two lines are typed and run, the source goes through run_nfa and
      // nfa.wasm and comes back as output, then the card opens into NFA's graph paper
      nfa: function (t, s) {
        var P = piece(s, '.wt-play');
        if (!P) return { over: { z: 3 }, under: { z: 2 } };
        if (P.key !== SW + 'x' + HS) {
          P.key = SW + 'x' + HS;
          P.c = P.el.querySelector('.wp-card');
          P.cw = Math.round(Math.min(760, SW * 0.6)); P.c.style.width = P.cw + 'px';
          P.ch = P.c.offsetHeight || 330;
          P.cx = Math.round((SW - P.cw) / 2); P.cy = Math.round((HS - P.ch) / 2);
          P.c.style.left = P.cx + 'px'; P.c.style.top = P.cy + 'px';
          P.l = [].slice.call(P.el.querySelectorAll('.wp-l')); P.car = [].slice.call(P.el.querySelectorAll('.wp-car'));
          P.run = P.el.querySelector('.wp-run'); P.w = P.el.querySelector('.wp-wire');
          P.st = [].slice.call(P.el.querySelectorAll('.wp-s')); P.out = P.el.querySelector('.wp-out');
        }
        vis(P, t > 0.001 && t < 0.999);
        var a = eo(t / 0.2);
        P.c.style.transform = 'translate3d(0,' + ((1 - a) * (HS - P.cy + 24)).toFixed(1) + 'px,0)';
        P.c.style.setProperty('--lift', (2 + 18 * (1 - a)).toFixed(1) + 'px');
        P.el.style.opacity = (1 - sm((t - 0.8) / 0.16)).toFixed(3);
        // typed a character at a time: 13 on the first line, 8 on the second
        var n = Math.floor(c01((t - 0.16) / 0.26) * 21 + 0.001), n1 = Math.min(13, n), n2 = Math.max(0, n - 13);
        P.l[0].style.width = n1 + 'ch'; P.l[1].style.width = n2 + 'ch';
        P.car[0].style.opacity = n < 13 && t > 0.1 ? '1' : '0';
        P.car[1].style.opacity = n >= 13 && t < 0.5 ? '1' : '0';
        // Run goes down under the finger and comes back up
        var pr = Math.sin(Math.PI * c01((t - 0.43) / 0.07));
        P.run.style.transform = 'translate3d(0,' + (2 * pr).toFixed(2) + 'px,0)';
        P.run.style.setProperty('--pr', pr.toFixed(3));
        var w = io((t - 0.5) / 0.2);
        P.w.style.transform = 'scaleX(' + w.toFixed(4) + ')';
        P.st.forEach(function (x, i) { x.style.setProperty('--on', sm((w - i * 0.42) / 0.12).toFixed(3)); });
        P.out.style.opacity = sm((t - 0.68) / 0.04).toFixed(3);
        var e = io((t - 0.74) / 0.24), k = 1 - e;
        return { over: { z: 3, pclip: t < 0.74 ? 'inset(0 0 100% 0)' : e >= 1 ? 'none' : 'inset(' + (P.cy * k).toFixed(1) + 'px ' + (P.cx * k).toFixed(1) + 'px ' + ((HS - P.cy - P.ch) * k).toFixed(1) + 'px ' + (P.cx * k).toFixed(1) + 'px round ' + (10 + 8 * e).toFixed(1) + 'px)' },
                 under: { z: 2, dim: 0.34 * a } };
      },
      // a board is pushed across the bench with an example position on it; the piece mover finds the pinned
      // knight's six moves and the legality filter tries and takes back each one; then the board opens into the page
      gambit: function (t, s) {
        var P = piece(s, '.wt-gb');
        if (!P) return { over: { z: 3 }, under: { z: 2 } };
        if (P.key !== SW + 'x' + HS) {
          P.key = SW + 'x' + HS;
          P.c = P.el.querySelector('.gw-card');
          P.cw = P.c.offsetWidth || 600; P.ch = P.c.offsetHeight || 360;
          P.cx = Math.round((SW - P.cw) / 2); P.cy = Math.round((HS - P.ch) / 2);
          P.c.style.left = P.cx + 'px'; P.c.style.top = P.cy + 'px';
          P.bd = P.el.querySelector('.gw-board'); P.sq = P.bd.offsetWidth / 8;
          P.m = [].slice.call(P.el.querySelectorAll('.gw-m')); P.g = P.el.querySelector('.gw-ghost');
          P.kn = P.el.querySelector('.gp-n'); P.hit = P.el.querySelector('.gw-hit'); P.ray = P.el.querySelector('.gw-ray');
          P.st = [].slice.call(P.el.querySelectorAll('.gw-steps li')); P.n = P.el.querySelector('.gw-n'); P.nv = -1;
          P.MV = [[0, 1], [0, 5], [2, 1], [2, 5], [3, 2], [3, 4]];
        }
        vis(P, t > 0.001 && t < 0.999);
        var a = eo(t / 0.2);
        P.c.style.transform = 'translate3d(0,' + (-(1 - a) * (P.cy + P.ch + 24)).toFixed(1) + 'px,0) rotate(' + (-(1 - a) * 3).toFixed(2) + 'deg)';
        P.c.style.setProperty('--lift', (2 + 16 * (1 - a)).toFixed(1) + 'px');
        P.el.style.opacity = (1 - sm((t - 0.8) / 0.16)).toFixed(3);
        // the piece mover: six destinations, one after another
        var nd = 0;
        P.m.forEach(function (m, i) { var q = c01((t - 0.21 - i * 0.022) / 0.02); if (q > 0.5) nd++; m.style.setProperty('--in', q.toFixed(3)); });
        if (nd !== P.nv) { P.nv = nd; P.n.textContent = String(nd); }
        // the legality filter: play, check, take back, six times
        // the first move is played slowly enough to follow; the other five only confirm it
        var W = [0.36, 0.52, 0.552, 0.584, 0.616, 0.648, 0.68], live = t > W[0] && t < W[6], cur = 0;
        while (cur < 5 && t >= W[cur + 1]) cur++;
        var u = c01((t - W[cur]) / (W[cur + 1] - W[cur]));
        var go = live ? io(u / 0.3) * (1 - io((u - 0.7) / 0.3)) : 0, chk = live ? sm((u - 0.25) / 0.1) * (1 - sm((u - 0.65) / 0.1)) : 0;
        var mv = P.MV[cur];
        P.g.style.transform = 'translate3d(' + ((mv[1] - 3) * P.sq * go).toFixed(1) + 'px,' + ((mv[0] - 1) * P.sq * go).toFixed(1) + 'px,0)';
        P.g.style.opacity = live && go > 0.02 ? '1' : '0';
        P.kn.style.opacity = (1 - 0.7 * (live ? sm(go * 3) : 0)).toFixed(3);
        P.m.forEach(function (m, i) { var w0 = W[i], w1 = W[i + 1]; m.style.setProperty('--x', sm((t - w0 - 0.7 * (w1 - w0)) / (0.3 * (w1 - w0))).toFixed(3)); });
        P.hit.style.opacity = chk.toFixed(3);
        // the pin stays drawn once it has been found: bishop, knight, king on one diagonal
        var done = sm((t - 0.66) / 0.04);
        P.ray.style.setProperty('--d', (1 - Math.max(chk, done)).toFixed(3));
        P.ray.style.opacity = Math.max(chk, 0.6 * done).toFixed(3);
        P.st[0].style.opacity = sm((t - 0.2) / 0.04).toFixed(3);
        P.st[1].style.opacity = sm((t - 0.35) / 0.04).toFixed(3);
        P.st[2].style.opacity = done.toFixed(3);
        var e = io((t - 0.74) / 0.24), k = 1 - e;
        return { over: { z: 3, pclip: t < 0.74 ? 'inset(0 0 100% 0)' : e >= 1 ? 'none' : 'inset(' + (P.cy * k).toFixed(1) + 'px ' + ((SW - P.cx - P.cw) * k).toFixed(1) + 'px ' + ((HS - P.cy - P.ch) * k).toFixed(1) + 'px ' + (P.cx * k).toFixed(1) + 'px round ' + (10 + 8 * e).toFixed(1) + 'px)' },
                 under: { z: 2, dim: 0.42 * a } };
      },
      // a printed strip feeds up over the walnut with one row on it; each value opens into the bytes record.cpp
      // writes for it, field by field; then the strip widens into the page
      nfadb: function (t, s) {
        var P = piece(s, '.wt-rec');
        if (!P) return { over: { z: 3 }, under: { z: 2 } };
        if (P.key !== SW + 'x' + HS) {
          P.key = SW + 'x' + HS; P.bh = 204;
          P.el.style.top = Math.round((HS - P.bh) / 2) + 'px';
          if (!P.g) P.g = [].slice.call(P.el.querySelectorAll('.rv')).map(function (g) {
            return { rt: g.querySelector('.rt'), b: [].slice.call(g.querySelectorAll('.rb b')), l: g.querySelector('.rl') };
          });
          P.cap = P.el.querySelector('.wr-cap');
        }
        vis(P, t > 0.001 && t < 0.999);
        var y0 = Math.round((HS - P.bh) / 2), a = eo(t / 0.24);
        var yy = (1 - a) * (HS - y0 + 16);
        P.el.style.transform = 'translate3d(0,' + yy.toFixed(1) + 'px,0)';
        // it comes up from behind the bench's front edge, so nothing of it shows below the bench
        P.el.style.clipPath = 'inset(-40px -12px ' + Math.max(0, y0 + yy + P.bh - HS).toFixed(1) + 'px -12px)';
        P.el.style.setProperty('--lift', (2 + 16 * (1 - a)).toFixed(1) + 'px');
        P.g.forEach(function (g, i) {
          var q = c01((t - 0.25 - i * 0.1) / 0.2), n = g.b.length;
          g.rt.style.transform = 'translate3d(0,' + (-5 * sm(q * 2)).toFixed(2) + 'px,0)';
          g.rt.style.opacity = (1 - 0.5 * sm(q * 2)).toFixed(3);
          // the bytes come out one at a time, the way a printer head would set them
          for (var j = 0; j < n; j++) g.b[j].style.opacity = c01(q * (n + 3) - j).toFixed(2);
          g.l.style.opacity = sm((q - 0.72) / 0.28).toFixed(3);
          g.l.style.setProperty('--w', sm((q - 0.55) / 0.45).toFixed(3));
        });
        P.cap.style.opacity = sm((t - 0.58) / 0.06).toFixed(3);
        var e = io((t - 0.64) / 0.3), bot = HS - y0 - P.bh;
        P.el.style.opacity = (1 - sm((t - 0.72) / 0.2)).toFixed(3);
        return { over: { z: 3, pclip: t < 0.64 ? 'inset(0 0 100% 0)' : e >= 1 ? 'none' : 'inset(' + (y0 * (1 - e)).toFixed(1) + 'px 0 ' + (bot * (1 - e)).toFixed(1) + 'px 0 round 18px)' },
                 under: { z: 2, dim: 0.42 * a } };
      },
      // the drawer comes out from under the front edge; its front is the phone's front panel, and its lamps are
      // the five checks node-health.sh runs every five minutes
      drawer: function (t, s) {
        var L = piece(s, '.wt-lip');
        var m = io(c01((t - 0.05) / 0.95)), ant = Math.sin(Math.PI * c01(t / 0.1)) * 6, y = Math.max(0, m * HS - ant);
        if (L) {
          if (!L.l) { L.l = [].slice.call(L.el.querySelectorAll('.wl-l')); L.inn = L.el.querySelector('.wl-in'); }
          vis(L, t > 0.001 && t < 0.999);
          L.el.style.transform = 'translate3d(0,' + (m * HS - ant).toFixed(1) + 'px,0)';
          L.l.forEach(function (x, k) { x.style.setProperty('--on', sm((t - 0.3 - k * 0.075) / 0.05).toFixed(3)); });
          L.inn.style.opacity = sm((t - 0.7) / 0.08).toFixed(3);
        }
        return { over: { z: 3, pclip: y <= 0 ? 'inset(0 0 100% 0)' : t >= 0.999 ? 'none' : 'inset(0 0 ' + (HS - y).toFixed(1) + 'px 0 round 18px)', btf: 'translate3d(0,' + (-(1 - m) * 70).toFixed(1) + 'px,0)' },
                 under: { z: 2, dim: 0.5 * m, tf: 'scale(' + (1 - 0.03 * m).toFixed(4) + ')' } };
      },
      // the walker brings an example repository down folder by folder; the filter marks what the model reads in
      // full; those rows open into the page first
      repo: function (t, s) {
        var P = piece(s, '.wt-tree');
        var DEP = [0, 0, 0, 0, 1, 1, 0, 1], KEPT = [1, 1, 1, 0, 0, 0, 0, 0], R = [], rows = DEP.length, rh = HS / rows, tx = SW * 0.05, ind = SW * 0.03, trunk = HS * eo(t / 0.42);
        if (P) {
          if (P.key !== SW + 'x' + HS) {
            P.key = SW + 'x' + HS;
            P.r = [].slice.call(P.el.querySelectorAll('.wtr')).map(function (e, i) {
              e.style.top = ((i + 0.5) * rh).toFixed(1) + 'px'; e.style.left = (tx + DEP[i] * ind + 16).toFixed(1) + 'px';
              return { e: e, n: e.querySelector('b'), g: e.querySelector('i') };
            });
          }
          vis(P, t > 0.001 && t < 0.999);
          P.el.style.opacity = (1 - sm((t - 0.74) / 0.16)).toFixed(3);
        }
        R.push([tx - 1.5, 0, tx + 1.5, trunk]);
        for (var i = 0; i < rows; i++) {
          var yc = (i + 0.5) * rh, st = (yc / HS) * 0.4, x0 = tx + DEP[i] * ind, lf = io((t - st) / 0.24), len = lf * (SW * 0.36 - DEP[i] * ind);
          if (P) {
            var r = P.r[i], fq = sm((t - 0.46 - i * 0.015) / 0.1);
            r.e.style.opacity = sm((lf - 0.45) / 0.5).toFixed(3);
            r.g.style.opacity = fq.toFixed(3);
            r.n.style.opacity = KEPT[i] ? '1' : (1 - 0.45 * fq).toFixed(3);
          }
          if (len <= 0) continue;
          if (DEP[i]) R.push([tx, yc - 1, x0, yc + 1]);
          var f = io((t - (KEPT[i] ? 0.58 : 0.66) - i * 0.012) / 0.28), th = rh * 0.52 + (rh + 1 - rh * 0.52) * f;
          R.push([x0 * (1 - f), yc - th / 2, x0 + len + (SW - x0 - len) * f, yc + th / 2]);
        }
        return { over: { z: 3, pclip: t >= 0.999 ? 'none' : rectsPoly(R) }, under: { z: 2, dim: 0.35 * t } };
      },
      // an example bill is dealt onto the bench and read line by line: the cleaner throws out what is not this
      // month's use and keeps one number, in kWh; then the bill opens into the page
      cbam: function (t, s) {
        var P = piece(s, '.wt-bill');
        if (!P) return { over: { z: 3 }, under: { z: 2 } };
        if (P.key !== SW + 'x' + HS) {
          P.key = SW + 'x' + HS;
          P.d = P.el.querySelector('.wb-doc'); P.sc = P.el.querySelector('.wb-scan');
          P.bw = Math.round(Math.min(460, SW * 0.4)); P.d.style.width = P.bw + 'px';
          P.bh = P.d.offsetHeight || 300;
          P.bx = Math.round(SW * 0.64 - P.bw / 2); P.by = Math.round((HS - P.bh) / 2);
          P.d.style.left = P.bx + 'px'; P.d.style.top = P.by + 'px';
          P.l = [].slice.call(P.el.querySelectorAll('.wb-l')).map(function (e) { return { e: e, y: (e.offsetTop + e.offsetHeight / 2) / P.bh, out: e.classList.contains('out') }; });
        }
        vis(P, t > 0.001 && t < 0.999);
        var r = 1 - eo(t / 0.26);
        P.d.style.transform = 'translate3d(' + (r * SW * 0.45).toFixed(1) + 'px,' + (r * 34).toFixed(1) + 'px,0) rotate(' + (r * 6).toFixed(2) + 'deg)';
        P.d.style.setProperty('--lift', (2 + 18 * r).toFixed(1) + 'px');
        var q = c01((t - 0.28) / 0.34);
        P.sc.style.transform = 'translate3d(0,' + (q * P.bh).toFixed(1) + 'px,0)';
        P.sc.style.opacity = (q > 0 && q < 1 ? Math.sin(Math.PI * q) : 0).toFixed(3);
        P.l.forEach(function (l) { l.e.style.setProperty('--p', sm((q - l.y) / 0.08).toFixed(3)); });
        var e = io((t - 0.66) / 0.3), k = 1 - e;
        P.el.style.opacity = (1 - sm((t - 0.72) / 0.18)).toFixed(3);
        return { over: { z: 3, pclip: t < 0.66 ? 'inset(0 0 100% 0)' : e >= 1 ? 'none' : 'inset(' + (P.by * k).toFixed(1) + 'px ' + ((SW - P.bx - P.bw) * k).toFixed(1) + 'px ' + ((HS - P.by - P.bh) * k).toFixed(1) + 'px ' + (P.bx * k).toFixed(1) + 'px round ' + (6 + 12 * e).toFixed(1) + 'px)' },
                 under: { z: 2, dim: 0.4 * (1 - r) } };
      },
      // three proposed actions meet the policy engine: one is allowed through, one waits for the PIN and then
      // goes, one is blocked; then the tray opens into the page
      mandate: function (t, s) {
        var P = piece(s, '.wt-gate');
        if (!P) return { over: { z: 3 }, under: { z: 2 } };
        if (P.key !== SW + 'x' + HS) {
          P.key = SW + 'x' + HS;
          P.tr = P.el.querySelector('.wg-tray');
          P.tw = Math.round(Math.min(760, SW * 0.62)); P.th = 340;
          P.tx = Math.round((SW - P.tw) / 2); P.ty = Math.round((HS - P.th) / 2);
          P.tr.style.cssText = 'left:' + P.tx + 'px;top:' + P.ty + 'px;width:' + P.tw + 'px;height:' + P.th + 'px';
          P.c = [].slice.call(P.el.querySelectorAll('.wg-c')).map(function (e) { return { e: e, st: e.querySelector('.wg-st'), d: [].slice.call(e.querySelectorAll('.wg-pad em')) }; });
        }
        vis(P, t > 0.001 && t < 0.999);
        var a = eo(t / 0.16);
        P.tr.style.transform = 'translate3d(0,' + ((1 - a) * 44).toFixed(1) + 'px,0)';
        P.tr.style.setProperty('--lift', (2 + 16 * (1 - a)).toFixed(1) + 'px');
        P.el.style.opacity = (sm(t / 0.08) * (1 - sm((t - 0.8) / 0.16))).toFixed(3);
        P.c.forEach(function (c, i) {
          var ar = io((t - 0.12 - i * 0.06) / 0.16), d = io((t - 0.38 - i * 0.08) / 0.14), y = -46 * (1 - ar), stamp = 0;
          if (i === 0) { y += 144 * d; stamp = sm((d - 0.5) / 0.4); }
          else if (i === 1) {
            c.d.forEach(function (x, k) { x.style.opacity = (0.18 + 0.82 * sm((t - 0.5 - k * 0.028) / 0.02)).toFixed(3); });
            stamp = sm((t - 0.47) / 0.04); y += 144 * io((t - 0.62) / 0.13);
          }
          else { y -= 10 * d; stamp = sm((d - 0.3) / 0.4); c.e.style.setProperty('--x', d.toFixed(3)); }
          c.e.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
          c.e.style.opacity = sm(ar * 1.6).toFixed(3);
          c.st.style.opacity = stamp.toFixed(3);
        });
        var e = io((t - 0.74) / 0.24), k = 1 - e;
        return { over: { z: 3, pclip: t < 0.74 ? 'inset(0 0 100% 0)' : e >= 1 ? 'none' : 'inset(' + (P.ty * k).toFixed(1) + 'px ' + (P.tx * k).toFixed(1) + 'px ' + ((HS - P.ty - P.th) * k).toFixed(1) + 'px ' + (P.tx * k).toFixed(1) + 'px round ' + (10 + 8 * e).toFixed(1) + 'px)' },
                 under: { z: 2, dim: 0.4 * a } };
      }
    };
    // an arrival's own pieces: one per station, found once, laid out again only when the bench changes size
    function piece(s, sel) {
      var P = s._pc || (s._pc = { el: s.el.querySelector(sel), key: '', v: null });
      return P.el ? P : null;
    }
    function vis(P, on) { if (P.v !== on) { P.v = on; P.el.style.visibility = on ? 'visible' : 'hidden'; } }
    function arrive(id) { return ARR[id] || ARR.nfadb; }
    function eo(t) { t = c01(t); return 1 - Math.pow(1 - t, 3); }
    // what a station is told when no arrival is touching it
    var REST = {};
    function applyRole(s, spec) {
      spec = spec || REST;
      setv(s, s.el, 'xz', 'zIndex', spec.z ? String(spec.z) : '');
      setv(s, s.el, 'xtf', 'transform', spec.tf || 'none');
      setv(s, s.el, 'xclip', 'clipPath', spec.clip || 'none');
      setv(s, s.dim, 'xdim', 'opacity', (spec.dim || 0).toFixed(3));
      var part = spec.part == null ? '' : spec.part.toFixed(3);
      var slab = s.el.querySelector('.ws-slab');
      setv(s, slab, 'xsop', 'opacity', part);
      setv(s, s.body, 'xbop', 'opacity', part);
      setv(s, slab, 'xpc', 'clipPath', spec.pclip || 'none');
      setv(s, s.body, 'xbc', 'clipPath', spec.pclip || 'none');
      if (s !== IX) setv(s, s.body, 'xbtf', 'transform', spec.btf || 'none');
    }
    function quiet(s) {
      // an arrival's own pieces put away once it is over
      if (s._pc && s._pc.el) vis(s._pc, false);
    }

    function paintRun(p, fromGlide) {
      // a scroll of the visitor's own during the glide takes the camera back at once
      if (glide && !fromGlide) { if (glide.p < 0) glide.p = p; else if (Math.abs(p - glide.p) > 0.0015) glide = null; }
      lastP = p;
      var u = p * T; uNow = u;
      var k = camAt(u), A = Math.floor(k), B = A + 1, t = k - A;
      if (t < 0.0005) { B = -1; t = 0; }
      // the camera eases between builds, but an arrival is told plain progress, so its middle steps get as much
      // scroll as its first and last
      var ta = B < 0 ? 0 : c01((u - (ST[A] + SEG[A].L - SEG[A].to)) / SEG[A].to);
      if (glide) {
        var gt = Math.min(1, (performance.now() - glide.t0) / glide.d), ge = gt < 0.5 ? 4 * gt * gt * gt : 1 - Math.pow(-2 * gt + 2, 3) / 2;
        A = Math.min(glide.from, glide.to); B = Math.max(glide.from, glide.to); t = glide.to > glide.from ? ge : 1 - ge;
        k = glide.from + (glide.to - glide.from) * ge; ta = glide.to > glide.from ? gt : 1 - gt;
        if (gt >= 1) { glide = null; k = camAt(u); A = Math.floor(k); B = A + 1; t = k - A; if (t < 0.0005) { B = -1; t = 0; } ta = B < 0 ? 0 : c01((u - (ST[A] + SEG[A].L - SEG[A].to)) / SEG[A].to); }
      }
      if (B > NW) B = -1;
      var dip = B < 0 ? 0 : Math.sin(Math.PI * t);
      var e = c01((u - ST[NW + 1]) / SEG[NW + 1].L), ee = io(e);
      // the camera holds its spot; between builds it rises a little and settles again, and at the end it lifts
      // off the bench
      var camX = 0, z = (1 - 0.03 * dip) * (1 - 0.3 * ee), lift = -10 * dip - VH * 0.18 * ee;
      world.style.transformOrigin = (VW / 2).toFixed(1) + 'px ' + (VH * 0.55).toFixed(1) + 'px';
      world.style.transform = 'translate3d(0,' + lift.toFixed(1) + 'px,0) scale(' + z.toFixed(4) + ')';
      // the wood slides on its own layer, and the paper comes up over the bench on one element: neither restyles
      // anything else
      var pan = Math.max(-1200, -k * 90).toFixed(1) + 'px';
      if (pan !== lastPan) { lastPan = pan; woodTop.style.setProperty('--pan', pan); }
      var fo = (ee * 0.92).toFixed(3);
      if (fo !== lastFade) { lastFade = fo; fade.style.opacity = fo; }
      // the index: the sheet settles onto the bench and its seven names lift off into the rail
      var L0 = SEG[0].B, tilt = io((u - 0.25 * L0) / (0.5 * L0));
      setv(IX, IX.body, 'tf', 'transform', 'perspective(1400px) rotateX(' + (tilt * 14).toFixed(2) + 'deg) scale(' + (1 - tilt * 0.035).toFixed(4) + ')');
      var anyFly = false;
      flyLines.forEach(function (c, i) {
        var f = flyT(u, i), a = flyFrom[i], b = flyTo[i];
        if (!a || !b) return;
        var orig = IX.body.querySelectorAll('.wi-d')[i];
        if (f <= 0 || f >= 1) {
          if (c.style.visibility !== 'hidden') c.style.visibility = 'hidden';
          if (orig && orig.style.opacity !== (f <= 0 ? '' : '0')) orig.style.opacity = f <= 0 ? '' : '0';
          return;
        }
        anyFly = true;
        if (orig && orig.style.opacity !== '0') orig.style.opacity = '0';
        var x0 = VW / 2 + (a.x - camX - VW / 2) * z, y0 = lift + VH * 0.55 + (a.y - VH * 0.55) * z;
        var sc = (1 + (b.fs / a.fs - 1) * f), x = x0 + (b.x - x0) * f, y = y0 + (b.y - y0) * f - Math.sin(Math.PI * f) * VH * 0.08;
        c.style.visibility = 'visible';
        c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + sc.toFixed(4) + ')';
        c.style.opacity = (1 - sm((f - 0.86) / 0.14)).toFixed(3);
      });
      fly.classList.toggle('on', anyFly);
      // the rail: each name appears as its printed copy lands; it leaves as the camera lifts off the bench
      var railIn = sm((u - 0.42 * L0) / (0.25 * L0)) * (1 - sm((e - 0.25) / 0.35));
      rail.style.opacity = railIn.toFixed(3);
      rail.classList.toggle('live', railIn > 0.6);
      railBtns.forEach(function (b, i) { var f = flyT(u, i); b.style.opacity = sm((f - 0.82) / 0.18).toFixed(3); });
      if (railIn > 0.6) rail.removeAttribute('inert'); else rail.setAttribute('inert', '');
      // the rail's brass bar follows the bench from name to name
      var kb = Math.max(0, Math.min(NW, k)) - 1;
      if (railX.length) {
        var i0 = Math.max(0, Math.min(railX.length - 1, Math.floor(kb))), i1 = Math.min(railX.length - 1, i0 + 1), tb = kb < 0 ? 0 : c01(kb - i0);
        var bx = railX[i0].x + (railX[i1].x - railX[i0].x) * tb, bw = railX[i0].w + (railX[i1].w - railX[i0].w) * tb;
        railBar.style.transform = 'translate3d(' + bx.toFixed(1) + 'px,0,0) scaleX(' + (bw / 100).toFixed(4) + ')';
        railBar.style.opacity = kb < -0.5 ? '0' : '1';
      }
      // who is on the bench: the one in front, or the two an arrival is between
      var ALL = [IX].concat(S), spec = null;
      // NFA-DB keeps the camera's eased progress: its pacing already read right
      if (B >= 0) spec = arrive(ALL[B].id)(ALL[B].id === 'nfadb' ? t : ta, ALL[B], ALL[A]);
      ALL.forEach(function (s) {
        var role = s.w === A ? (B < 0 ? 'solo' : 'under') : s.w === B ? 'over' : 'off';
        setv(s, s.el, 'vis', 'visibility', role === 'off' ? 'hidden' : '');
        applyRole(s, role === 'under' ? spec.under : role === 'over' ? spec.over : null);
        if (role !== 'over') quiet(s);
        if (s.p) paintStation(s, u, role);
      });
      var c = Math.round(k);
      if (c !== cur) {
        cur = c;
        railBtns.forEach(function (b, i) { b.setAttribute('aria-current', i === c - 1 ? 'true' : 'false'); });
        railIx.setAttribute('aria-current', c === 0 ? 'true' : 'false');
        S.forEach(function (s) { s.el.classList.toggle('cur', s.w === c); });
        IX.el.classList.toggle('cur', c === 0);
        pickLabel(c - 1);
      }
    }
    function paintStation(s, u, role) {
      var g = SEG[s.w], sh = shape(s), ul = u - ST[s.w];
      if (role === 'off') {
        // off the bench: still told where it is, so a jump past it leaves it put back together
        if (s.xv) s.xv.progress(c01(((ul - sh.xs * g.B) / (sh.xd * g.B) - 0.24) / 0.76));
        return;
      }
      var a = c01((ul + g.ti * 0.8) / (sh.aEnd * g.B + g.ti * 0.8));
      var x = c01((ul - sh.xs * g.B) / (sh.xd * g.B));
      var hold = sm((ul - (sh.xs + sh.xd) * g.B) / 0.12) * (1 - sm((ul - (g.L - g.to)) / 0.16));
      // arriving on a jump: it comes in as it will be when the camera lands
      if (glide && role === 'over') hold = 0;
      setv(s, s.sig, 'a', '--a', String(r3(a)));
      setv(s, s.copy, 'a', '--a', String(r3(a)));
      // the arrival steps back and lies down on the bench; the drawing comes up out of it
      var m = io(x / 0.34), xr = io(x);
      setv(s, s.sig, 'stf', 'transform', 'translate3d(0,' + (xr * 7).toFixed(2) + '%,0) rotateX(' + (xr * 58).toFixed(2) + 'deg) scale(' + (1 - xr * 0.2).toFixed(4) + ')');
      setv(s, s.sig, 'sop', 'opacity', (1 - xr * 0.82).toFixed(3));
      setv(s, s.model, 'mclip', 'clipPath', m >= 1 ? 'none' : 'inset(' + ((1 - m) * 100).toFixed(2) + '% 0 0 0 round 12px)');
      setv(s, s.model, 'mtf', 'transform', 'translate3d(0,' + ((1 - m) * 46).toFixed(1) + 'px,0)');
      setv(s, s.model, 'mvis', 'visibility', x <= 0 ? 'hidden' : '');
      setv(s, s.exit, 'h', 'opacity', hold.toFixed(3));
      setv(s, s.exit, 'hv', 'visibility', hold < 0.02 ? 'hidden' : '');
      if (s.xv) {
        s.xv.progress(c01((x - 0.24) / 0.76));
        // the drawing only answers the pointer while nothing is arriving
        var moving = role !== 'solo';
        if (s.moving !== moving) { s.moving = moving; if (s.xv.still) s.xv.still(!moving); }
      }
    }

    // ---------- stacked (narrow, short or reduced motion) ----------
    // stacked, the words are simply there; only the arrival plays, as it rises
    function paintStack(s, a) { s.sig.style.setProperty('--a', String(r3(a))); s.copy.style.setProperty('--a', '1'); }

    // ---------- modes ----------
    function clear() {
      if (scene) { scene.remove(); scene = null; }
      scenes.forEach(function (x) { x.remove(); }); scenes = [];
    }
    function resetStyles(s) {
      ['left', 'width', 'transform', 'transformOrigin', 'visibility', 'zIndex', 'clipPath'].forEach(function (k) { s.el.style[k] = ''; });
      s.dim.style.opacity = '';
      var slab = s.el.querySelector('.ws-slab');
      slab.style.opacity = slab.style.clipPath = '';
      s.body.style.opacity = s.body.style.clipPath = s.body.style.transform = '';
      quiet(s);
      if (s.p) {
        s.copy.style.transform = s.stage.style.transform = '';
        ['transform', 'opacity'].forEach(function (k) { s.sig.style[k] = ''; });
        ['clipPath', 'transform', 'visibility'].forEach(function (k) { s.model.style[k] = ''; });
        s.exit.style.opacity = s.exit.style.visibility = '';
        if (s.xv && s.xv.still) s.xv.still(true);
        s.moving = false;
      } else s.body.style.transform = '';
      s.last = {};
    }
    function outLabels() {
      S.forEach(function (s) { s.insp.querySelector('.wi-out').innerHTML = mode === 'run' ? 'Back to the bench <kbd>Esc</kbd>' : 'Close the build notes'; });
    }
    var portEl = intro.querySelector('[data-port="work"]');
    function toRun() {
      mode = 'run';
      section.classList.add('wr-run'); section.classList.remove('wr-stacked');
      IX.body.appendChild(intro);
      world.appendChild(IX.el);
      // the page's copper wire (fa/signal.js) plugs into the bench itself, not into a heading the camera moves
      if (portEl) { portEl.removeAttribute('data-port'); track.setAttribute('data-port', 'work'); }
      S.forEach(function (s) { world.appendChild(s.el); notesShut(s, true); });
      if (stack.parentNode) stack.remove();
      pin.style.display = '';
      outLabels();
      measureRun();
      scene = FA.Reel.add(track, { range: function () { var t = track.getBoundingClientRect().top + window.scrollY; return [t, t + T * U]; }, update: paintRun });
    }
    function toStack() {
      mode = 'stack';
      section.classList.remove('wr-run'); section.classList.add('wr-stacked');
      flyLines.forEach(function (c) { c.style.visibility = 'hidden'; });
      [].forEach.call(intro.querySelectorAll('.wi-d'), function (l) { l.style.opacity = ''; });
      host.insertBefore(intro, track);
      if (portEl) { track.removeAttribute('data-port'); portEl.setAttribute('data-port', 'work'); }
      track.style.height = '';
      pin.style.display = 'none';
      host.insertBefore(stack, pick);
      outLabels();
      resetStyles(IX);
      S.forEach(function (s) {
        resetStyles(s); stack.appendChild(s.el);
        s.xvEl && s.xvEl.style.setProperty('--xv-h', (s.p.view && s.p.view.h || 380) + 'px');
        s.fit.style.removeProperty('--fit');
        if (reduce) { paintStack(s, 1); if (s.xv) s.xv.progress(1); return; }
        scenes.push(FA.Reel.add(s.sig, { start: [0, 0.95], end: [0.55, 0.62], update: function (q) { paintStack(s, q); } }));
        if (s.xv) {
          var st = s.xvEl.querySelector('.xv-stage') || s.model;
          scenes.push(FA.Reel.add(st, { start: [0, 0.9], end: [0.55, 0.5], update: function (q) { s.xv.progress(q); } }));
        }
      });
      // the picker follows the build in view
      cur = -2;
    }
    function setMode() {
      var want = !reduce && runMq.matches ? 'run' : 'stack';
      if (insp >= 0) uninspect();
      if (want === mode) {
        if (mode === 'run') { measureRun(); FA.Reel.refresh(); } else FA.Reel.refresh();
        return;
      }
      clear();
      if (want === 'run') toRun(); else toStack();
      FA.Reel.refresh();
    }

    // ---------- going places ----------
    function wOf(id) {
      if (id === 'index') return 0;
      if (typeof id === 'number') return id + 1;
      for (var i = 0; i < S.length; i++) if (S[i].id === id) return i + 1;
      return -1;
    }
    function jump(y, now) { o.scrollToY(y, now); }
    // stacked, the notes open under the drawing: a part taken out from there is taken out where it can be seen.
    // On the bench the drawing is always in front, so nothing moves. Returns how long to wait for the scroll.
    function reveal(st) {
      if (mode === 'run') return 0;
      var r = st.getBoundingClientRect(), top = 76, vh = window.innerHeight;
      if (r.top >= top - 2 && r.bottom <= vh + 2) return 0;
      var room = vh - top, y = window.scrollY + r.top - top - Math.max(0, (room - r.height) * 0.25);
      o.scrollToY(Math.max(0, y), reduce);
      return reduce ? 0 : Math.min(700, 260 + Math.abs(y - window.scrollY) * 0.25);
    }
    function go(id, opts) {
      opts = opts || {};
      if (insp >= 0) uninspect();
      if (id === 'curiosity') { var b = document.getElementById('build'); if (b) jump(b.getBoundingClientRect().top + window.scrollY - 70, opts.now); return; }
      var w = wOf(id); if (w < 0) return;
      if (mode === 'run') {
        var top = track.getBoundingClientRect().top + window.scrollY, y = top + holdU(w) * U;
        var onBench = window.scrollY >= top - 2 && window.scrollY <= top + T * U + 2;
        // already on the bench: glide the camera, land the page in one step
        if (onBench && !reduce && !opts.now) { startGlide(camAt(uNow), w); jump(y, true); }
        else jump(y, opts.now);
      } else {
        var el = w === 0 ? intro : S[w - 1].el;
        jump(el.getBoundingClientRect().top + window.scrollY - (w === 0 ? 90 : 64), opts.now);
      }
      if (opts.focus !== false && w > 0) setTimeout(function () { var h = S[w - 1].el.querySelector('.ws-name'); if (h) h.focus({ preventScroll: true }); }, reduce ? 40 : 1100);
    }
    function onTo(e) {
      var b = e.target.closest('[data-to]'); if (!b) return;
      var to = b.getAttribute('data-to');
      go(to, { focus: to !== 'index' && to !== 'curiosity' });
      if (to === 'index' && mode === 'run') setTimeout(function () { var a = intro.querySelector('.wi'); if (a) a.focus({ preventScroll: true }); }, reduce ? 40 : 1100);
    }
    rail.addEventListener('click', onTo);
    S.forEach(function (s) { s.exit.addEventListener('click', onTo); });

    // keyboard: moving focus into a build that is off to the side brings the camera to it
    world.addEventListener('focusin', function (e) {
      if (mode !== 'run' || insp >= 0) return;
      pin.scrollLeft = 0; pin.scrollTop = 0;
      var st = e.target.closest('.ws'); if (!st) return;
      var w = +st.getAttribute('data-i') + 1;
      if (Math.abs(camAt(uNow) - w) > 0.02) go(w === 0 ? 'index' : w - 1, { now: true, focus: false });
    });

    // ---------- the picker (stacked) ----------
    var pickB = pick.querySelector('.wr-pick-b'), pickL = pick.querySelector('.wr-pick-l');
    function pickLabel(i) {
      pick.querySelector('.wr-pick-n').textContent = i < 0 ? 'Index' : (DIR[S[i].id] || S[i].id);
      pick.querySelector('.wr-pick-c').textContent = i < 0 ? '7 builds' : (i + 1) + ' of ' + n;
      [].forEach.call(pickL.querySelectorAll('[data-to]'), function (b) { b.setAttribute('aria-current', b.getAttribute('data-to') === (i < 0 ? 'index' : S[i].id) ? 'true' : 'false'); });
    }
    function pickOpen(on, back) {
      pickB.setAttribute('aria-expanded', String(on)); pickL.hidden = !on; pick.classList.toggle('open', on);
      if (on) { var c = pickL.querySelector('[aria-current="true"]') || pickL.querySelector('button'); c.focus(); }
      else if (back) pickB.focus();
    }
    pickB.addEventListener('click', function () { pickOpen(pickL.hidden, false); });
    pickL.addEventListener('click', function (e) { var b = e.target.closest('[data-to]'); if (!b) return; pickOpen(false, false); onTo(e); });
    pick.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pickL.hidden) { e.stopPropagation(); pickOpen(false, true); } });
    document.addEventListener('click', function (e) { if (!pickL.hidden && !pick.contains(e.target)) pickOpen(false, false); });
    if ('IntersectionObserver' in window) {
      // shown only while a build is on the screen, and it says which one
      var seen = {};
      var pio = new IntersectionObserver(function (es) {
        es.forEach(function (en) { seen[en.target.id || 'ix'] = en.isIntersecting ? en.intersectionRatio : 0; });
        if (mode !== 'stack') { pick.classList.remove('show'); return; }
        var best = null, bv = 0;
        Object.keys(seen).forEach(function (k) { if (seen[k] > bv) { bv = seen[k]; best = k; } });
        pick.classList.toggle('show', !!best && best !== 'ix');
        if (best && best !== 'ix') { var i = S.map(function (s) { return 'b-' + s.id; }).indexOf(best); if (i >= 0) pickLabel(i); }
        if (!best || best === 'ix') pickOpen(false, false);
      }, { threshold: [0, 0.15, 0.3, 0.5, 0.75], rootMargin: '-20% 0px -20% 0px' });
      S.forEach(function (s) { pio.observe(s.el); });
    }

    // ---------- the inspector ----------
    var insp = -1, nudgeT = 0, opener = null;
    function tab(s, which, focus) {
      if (!s.tabH) return;
      var on = which === 'try';
      s.tabH.setAttribute('aria-selected', String(!on)); s.tabT.setAttribute('aria-selected', String(on));
      s.tabH.tabIndex = on ? -1 : 0; s.tabT.tabIndex = on ? 0 : -1;
      if (on && !s.tryEl.getAttribute('data-built')) { s.tryEl.setAttribute('data-built', '1'); if (o.buildTry) o.buildTry(s.p, s.tryEl); }
      var show = on ? s.tryEl : s.howEl, hide = on ? s.howEl : s.tryEl;
      if (show.hidden || !hide.hidden) {
        hide.hidden = true; show.hidden = false;
        if (!reduce && show.animate) show.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
      }
      s.insp.classList.toggle('trying', on);
      s.el.classList.toggle('trying', on);
      if (mode === 'run') s.scroller.scrollTop = 0;
      if (focus) (on ? s.tabT : s.tabH).focus();
    }
    S.forEach(function (s) {
      if (!s.tabH) return;
      s.tabH.addEventListener('click', function () { tab(s, 'how'); });
      s.tabT.addEventListener('click', function () { tab(s, 'try'); });
      [s.tabH, s.tabT].forEach(function (b) { b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); tab(s, b === s.tabH ? 'try' : 'how', true); }
      }); });
    });
    function inC(t) { return insp >= 0 && t && t.closest && t.closest('.ws.inspect .wi-scroll'); }
    function nudge() {
      var b = S[insp] && S[insp].insp.querySelector('.wi-out'); if (!b) return;
      clearTimeout(nudgeT); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge');
      nudgeT = setTimeout(function () { b.classList.remove('nudge'); }, 700);
    }
    function onWheel(e) {
      var c = inC(e.target);
      if (c) {
        // the inspector scrolls; at its ends the wheel stops there instead of moving the page on
        e.stopPropagation();
        var atTop = c.scrollTop <= 0, atEnd = c.scrollTop + c.clientHeight >= c.scrollHeight - 1;
        if ((e.deltaY < 0 && atTop) || (e.deltaY > 0 && atEnd)) e.preventDefault();
        return;
      }
      if (e.target.closest && e.target.closest('.ws.inspect .xv-stage')) { e.preventDefault(); e.stopPropagation(); return; }
      e.preventDefault(); e.stopPropagation(); nudge();
    }
    var tY = 0;
    function onTouchStart(e) { tY = e.touches[0] ? e.touches[0].clientY : 0; }
    function onTouch(e) {
      var c = inC(e.target);
      if (c) {
        var dy = tY - (e.touches[0] ? e.touches[0].clientY : tY);
        var atTop = c.scrollTop <= 0, atEnd = c.scrollTop + c.clientHeight >= c.scrollHeight - 1;
        if ((dy < 0 && atTop) || (dy > 0 && atEnd)) e.preventDefault();
        return;
      }
      e.preventDefault();
    }
    var SCROLL_KEYS = { ' ': 1, PageDown: 1, PageUp: 1, Home: 1, End: 1, ArrowDown: 1, ArrowUp: 1 };
    function onKey(e) {
      if (e.key === 'Escape') { if (document.querySelector('.wr-pick.open')) return; e.preventDefault(); uninspect(true); return; }
      if (!SCROLL_KEYS[e.key] || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target;
      if (inC(t)) return; // inside the inspector the keys scroll it natively
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === ' ' && t && t.matches && t.matches('button, a, summary, [role="button"], [role="tab"]')) return;
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && t && t.closest && t.closest('.xv-stage')) return; // the drawing turns with the arrows
      // the page is held: the keys read the inspector instead
      e.preventDefault();
      var C = S[insp].scroller, pg = C.clientHeight * 0.85;
      var dy = { ' ': e.shiftKey ? -pg : pg, PageDown: pg, PageUp: -pg, ArrowDown: 60, ArrowUp: -60, Home: -1e6, End: 1e6 }[e.key];
      C.scrollBy({ top: dy, behavior: reduce ? 'auto' : 'smooth' });
    }
    function onDocClick(e) {
      // jumping somewhere else on the page ends inspecting first, so the jump is never held
      var a = e.target.closest && e.target.closest('a[href^="#"], [data-build], .nav a, #drawer a, .wr-rail [data-to]');
      if (a && !(S[insp] && S[insp].el.contains(a))) uninspect();
    }
    function onFocusOut(e) {
      var s = S[insp], to = e.relatedTarget;
      if (s && to && !s.el.contains(to) && !rail.contains(to)) uninspect();
    }
    function lock() {
      window.addEventListener('wheel', onWheel, { capture: true, passive: false });
      window.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
      window.addEventListener('touchmove', onTouch, { capture: true, passive: false });
      window.addEventListener('keydown', onKey, true);
      document.addEventListener('click', onDocClick, true);
      world.addEventListener('focusout', onFocusOut);
    }
    function unlock() {
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('touchstart', onTouchStart, { capture: true });
      window.removeEventListener('touchmove', onTouch, { capture: true });
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('click', onDocClick, true);
      world.removeEventListener('focusout', onFocusOut);
    }
    function scrollerTo(s, el) {
      if (!el) return;
      var y = el.getBoundingClientRect().top - s.scroller.getBoundingClientRect().top + s.scroller.scrollTop;
      s.scroller.scrollTo({ top: Math.max(0, y - 6), behavior: reduce ? 'auto' : 'smooth' });
    }
    function inspect(i, which, opts) {
      opts = opts || {};
      var s = S[i];
      if (mode !== 'run') { notesShut(s, false, which); return; }
      if (insp === i) { if (which) tab(s, which, true); return; }
      if (insp >= 0) uninspect();
      var top = track.getBoundingClientRect().top + window.scrollY, w = s.w, hu = holdU(w);
      // it has to be the build in front, held still: if the camera is moving or it has not come apart
      // yet, take it to the middle of its hold first
      var start = function () {
        insp = i; opener = opts.from || document.activeElement;
        if (lenis) lenis.scrollTo(window.scrollY, { immediate: true, force: true }); // no momentum carried in
        pin.classList.add('inspecting'); s.el.classList.add('inspect');
        s.insp.removeAttribute('inert');
        s.scroller.setAttribute('data-lenis-prevent', ''); s.scroller.setAttribute('tabindex', '-1');
        s.scroller.setAttribute('role', 'region'); s.scroller.setAttribute('aria-label', 'Notes on ' + strip(s.p.name));
        s.now.innerHTML = '<span>Inspecting <b>' + s.p.name + '</b></span>';
        tab(s, which === 'try' ? 'try' : 'how');
        lock();
        if (opts.part) setTimeout(function () { scrollerTo(s, s.parts); }, 60);
        setTimeout(function () {
          if (insp !== i) return;
          var f = which === 'try' && s.tabT ? s.tabT : (opts.part ? null : s.insp.querySelector('.wi-out'));
          if (f) f.focus({ preventScroll: true });
        }, reduce ? 0 : 380);
      };
      var u = uNow, g = SEG[w], sh = shape(s), h0 = ST[w] + (sh.xs + sh.xd) * g.B, h1 = ST[w] + g.L - g.to;
      if (u < h0 || u > h1 || Math.abs(camAt(u) - w) > 0.002) {
        var y = top + hu * U;
        if (Math.abs(window.scrollY - y) < 4) start();
        else if (lenis) lenis.scrollTo(y, { duration: reduce ? 0 : 0.6, force: true, onComplete: start });
        else { window.scrollTo({ top: y, behavior: 'instant' }); start(); }
      } else start();
    }
    function uninspect(back) {
      if (insp < 0) return;
      var s = S[insp];
      unlock(); insp = -1;
      pin.classList.remove('inspecting'); s.el.classList.remove('inspect', 'trying');
      s.insp.setAttribute('inert', '');
      s.scroller.removeAttribute('data-lenis-prevent'); s.scroller.removeAttribute('tabindex'); s.scroller.removeAttribute('role'); s.scroller.removeAttribute('aria-label');
      s.now.textContent = '';
      if (lenis) lenis.scrollTo(window.scrollY, { immediate: true, force: true });
      if (back) {
        var f = opener && s.el.contains(opener) && !s.insp.contains(opener) ? opener : s.el.querySelector('[data-insp]');
        if (f) f.focus({ preventScroll: true });
      }
      opener = null;
    }
    // stacked: the same inspector opens inline, under the build, and the page scrolls on through it
    function notesShut(s, shut, which) {
      var open = !shut;
      if (mode === 'run') { s.insp.setAttribute('inert', ''); s.insp.classList.remove('open'); s.notesBtn.setAttribute('aria-expanded', 'false'); return; }
      var was = s.insp.classList.contains('open');
      if (open && which) tab(s, which === 'try' ? 'try' : 'how');
      if (open === was) { if (open && which) scrollIntoNotes(s); return; }
      s.insp.classList.toggle('open', open);
      if (open) s.insp.removeAttribute('inert'); else s.insp.setAttribute('inert', '');
      s.notesBtn.setAttribute('aria-expanded', String(open));
      s.notesBtn.textContent = open ? 'Close the build notes' : 'Open the build notes';
      if (open) setTimeout(function () { scrollIntoNotes(s); FA.Reel.refresh(); }, reduce ? 0 : 120);
      else {
        setTimeout(function () { FA.Reel.refresh(); }, 500);
        var bt = s.notesBtn.getBoundingClientRect().top;
        if (bt < 60) jump(window.scrollY + bt - 140);
      }
    }
    function scrollIntoNotes(s) {
      var t = s.insp.getBoundingClientRect().top;
      if (t > window.innerHeight * 0.7 || t < 0) jump(window.scrollY + t - 90);
    }
    S.forEach(function (s, i) {
      s.insp.setAttribute('inert', '');
      s.el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-insp]');
        if (b && s.el.contains(b)) { inspect(i, b.getAttribute('data-insp'), { from: b }); }
      });
      s.notesBtn.addEventListener('click', function () { notesShut(s, s.insp.classList.contains('open')); });
      s.insp.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && mode === 'stack' && s.insp.classList.contains('open')) { e.preventDefault(); notesShut(s, true); s.notesBtn.focus({ preventScroll: true }); }
      });
      s.insp.querySelector('.wi-out').addEventListener('click', function () {
        if (mode === 'run') uninspect(true); else { notesShut(s, true); s.notesBtn.focus({ preventScroll: true }); }
      });
      // picking a part of the build in front (in the drawing or a balloon) opens its notes at that part
      var down = null;
      s.model.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; }, true);
      s.model.addEventListener('click', function (e) {
        if (mode !== 'run' || insp === i) return;
        if (!e.target.closest('.xv-part, .xv-tag')) return;
        if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; // that was a drag to turn it
        setTimeout(function () { inspect(i, 'how', { part: true, from: e.target.closest('.xv-stage') }); }, 0);
      }, true);
    });

    setMode();
    var rz = 0;
    window.addEventListener('resize', function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(setMode); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (mode === 'run') { measureRun(); FA.Reel.refresh(); } });

    return {
      go: go,
      mode: function () { return mode; },
      inspecting: function () { return insp; },
      inspect: function (id, which) { var w = wOf(id); if (w > 0) inspect(w - 1, which); }
    };
  }
  window.FA = window.FA || {};
  FA.Run = { mount: mount };
})();
