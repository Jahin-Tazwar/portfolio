/* Field Alive: project data.
   Every part, file name and connection below was read from the project's own repository
   (github.com/Jahin-Tazwar/*). If a repo changes, change this file, not the engine.

   Scene coordinates: x right, y toward the viewer, z up. A part's position is the centre of its
   footprint on the floor (x, y) and the height of its base (z). box = [width, depth, height].
   kinds: ui, stage, store, gate, model, doc, check, frame, ghost (planned, not built).
   status: an optional word shown beside a part that is only partly built, e.g. 'in progress'.
   links: [from, to, label, 'curve' | 'both' | 'planned']; planned links are drawn dashed. */
(function () {
  var GH = 'https://github.com/Jahin-Tazwar/';

  // small drawing helpers for the parts' faces
  function rows(lines, cls) { return '<div class="xa ' + (cls || '') + '">' + lines.map(function (l) { return '<i>' + l + '</i>'; }).join('') + '</div>'; }
  function bytes(list) { return '<div class="xa xa-bytes">' + list.map(function (b) { return '<b' + (b[1] ? ' class="' + b[1] + '"' : '') + '>' + b[0] + '</b>'; }).join('') + '</div>'; }
  var TREE = '<svg class="xa-svg" viewBox="0 0 60 40"><path d="M30 6L14 20M30 6L46 20M14 20L7 34M14 20L21 34M46 20L39 34M46 20L53 34"/><circle cx="30" cy="6" r="3.4"/><circle cx="14" cy="20" r="3"/><circle cx="46" cy="20" r="3"/><circle cx="7" cy="34" r="2.6"/><circle cx="21" cy="34" r="2.6"/><circle cx="39" cy="34" r="2.6"/><circle cx="53" cy="34" r="2.6"/></svg>';
  var CUT_TREE = '<svg class="xa-svg" viewBox="0 0 60 40"><path d="M30 6L14 20M30 6L46 20M14 20L7 34M14 20L21 34M46 20L39 34"/><path class="cut" d="M46 20L53 34"/><circle cx="30" cy="6" r="3.4"/><circle cx="14" cy="20" r="3"/><circle cx="46" cy="20" r="3"/><circle cx="7" cy="34" r="2.6"/><circle cx="21" cy="34" r="2.6"/><circle cx="39" cy="34" r="2.6"/><circle class="cut" cx="53" cy="34" r="2.6"/></svg>';

  var projects = [
    /* ------------------------------------------------------------------ NFA */
    { id: 'nfa', name: 'NFA', kind: 'My own programming language', badge: 'C to WebAssembly', st: 'C',
      // focus: what the build shows about the engineering, for a quick scan. chips: what it is built with
      focus: ['Interpreter design', 'Recursive-descent parsing', 'Nested scopes', 'C compiled to WebAssembly'],
      chips: ['C', 'Emscripten', 'React'],
      // does: the outcome, for anyone. blurb: how it works, shown beside the drawing. go: where to try it.
      does: 'Write a few lines of code in it and run them in your browser, on the NFA site.',
      blurb: 'A small dynamically typed language, written in C. Source goes through a lexer and a recursive-descent parser into a syntax tree, and a recursive evaluator walks that tree to run it. The same C compiles to WebAssembly, which is how the playground runs it with no server behind it.',
      tag: 'run it',
      go: [{ label: 'Visit the NFA site', live: true }, { label: 'Tokenize a line', act: 'try' }],
      live: 'https://nfa-lang.netlify.app',
      code: [{ label: 'interpreter', url: GH + 'NFA' }, { label: 'playground', url: GH + 'NFA-frontend' }],
      exp: 'nfa',
      view: {
        flow: 'Your code leaves the editor as text, becomes tokens, then a tree, then values, and comes back as printed output.',
        h: 380,
        parts: [
          { id: 'ui', name: 'Playground', file: 'NFA-frontend', kind: 'ui', box: [56, 110, 8], a: [-129, 0, 0], e: [-229, 0, 18],
            top: rows(['<em>print</em>(fib(10))', 'let x = 6 * 7', '&gt; 55'], 'xa-code'),
            what: 'A React editor and terminal. It loads nfa.wasm and hands your code to run_nfa.',
            why: 'So anyone can try the language without installing a C compiler.',
            tech: ['React', 'TypeScript', 'Vite'],
            without: { the: 'the playground', says: 'Nothing to type into and nothing to print to. The C still runs in a terminal through main.c, but nobody can try it in a browser.' } },
          { id: 'bridge', name: 'run_nfa bridge', file: 'web_bridge.c', kind: 'gate', box: [16, 96, 50], a: [-93, 0, 0], e: [-153, 0, 24],
            top: '',
            what: 'The one function exported to JavaScript. It builds a fresh symbol table with the built-ins, then parses and evaluates statements until the source runs out.',
            why: 'Emscripten compiles the same C files to WebAssembly. This is the only code that exists for the browser.',
            tech: ['C', 'Emscripten', 'emcc -O3'],
            without: { the: 'the run_nfa bridge', says: 'nfa.wasm exports nothing for JavaScript to call. The playground holds your code and has no way to hand it to the C.' } },
          { id: 'lexer', name: 'Lexer', file: 'lexer.c, token.h', kind: 'stage', box: [60, 96, 26], a: [-55, 0, 0], e: [-75, 0, 30],
            top: '<div class="xa xa-toks"><b class="k">let</b><b>x</b><b class="o">=</b><b class="n">6</b><b class="o">*</b><b class="n">7</b></div>',
            what: 'Reads the characters once and emits tokens: numbers, strings, names, operators such as == and &&, and the keywords let, fn, if, else and while.',
            why: 'Everything after it works with clean tokens instead of raw text.',
            tech: ['C'],
            without: { the: 'the lexer', says: 'The parser reads tokens from the lexer and nothing else. With no tokens to read, not one statement runs.' } },
          { id: 'parser', name: 'Parser', file: 'parser.c', kind: 'stage', box: [60, 96, 34], a: [5, 0, 0], e: [15, 0, 36],
            top: rows(['statement', ' expression', '  term', '   factor'], 'xa-gram'),
            what: 'Recursive descent: one function per grammar rule. Operator precedence falls out of which rule calls which.',
            why: 'It turns a flat stream of tokens into structure: expressions, blocks, function definitions.',
            tech: ['C', 'recursive descent'],
            without: { the: 'the parser', says: 'The tokens arrive and nothing gives them structure. No node comes back, which run_nfa reports as <code>Error: Parse failed.</code>' } },
          { id: 'ast', name: 'Syntax tree', file: 'ast.c, ast.h', kind: 'store', box: [56, 96, 18], a: [63, 0, 0], e: [113, 0, 42],
            top: TREE,
            what: 'The tree the parser builds, one node type per construct: numbers, strings, arrays, operators, assignments, calls, if expressions, loops, functions.',
            why: 'It is the contract between parsing and running. main.c can print it, which is how bugs get found.',
            tech: ['C', 'structs and pointers'],
            without: { the: 'the syntax tree', says: 'The parser understands the code and has nothing to build it into. With no tree between them, the evaluator has nothing to walk.' } },
          { id: 'eval', name: 'Evaluator', file: 'eval.c', kind: 'stage', box: [66, 96, 42], a: [124, 0, 0], e: [214, 0, 30],
            top: rows(['eval(node)', '&#8627; Value 42'], 'xa-code'),
            what: 'Walks the tree recursively and returns a Value: a number, string, array or function. if is an expression, and a function returns its last expression.',
            why: 'A tree-walking interpreter is the most direct way to see what each construct actually means.',
            tech: ['C', 'recursion'],
            without: { the: 'the evaluator', says: 'The code parses into a full tree and nothing happens. No value comes back, so <code>print(fib(10))</code> never prints 55.' } },
          { id: 'sym', name: 'Symbol table', file: 'symbol_table.c', kind: 'store', box: [66, 46, 22], a: [124, 71, 0], e: [214, 132, 8],
            top: rows(['x &nbsp; 42', 'print &nbsp;fn', '&#8593; parent'], 'xa-tab'),
            what: 'Scopes as a chain. Each table holds up to 100 variables and points to its parent; a lookup walks outward until it finds the name. print and len live in the global table.',
            why: 'Blocks, loops and function calls each get their own scope, so variables do not leak out.',
            tech: ['C', 'linked scopes'],
            without: { the: 'the symbol table', says: 'Names have nowhere to live. <code>let x</code> keeps nothing, and print is a name too, so the call ends in <code>Error: undefined variable \'print\'</code>.', cuts: [['eval', 'ui']] } }
        ],
        links: [
          ['ui', 'bridge', 'source text'], ['bridge', 'lexer', 'characters'], ['lexer', 'parser', 'tokens'],
          ['parser', 'ast', 'nodes'], ['ast', 'eval', 'tree'], ['eval', 'sym', 'names and values', 'both'],
          ['eval', 'ui', 'printed output', 'curve']
        ]
      } },

    /* ------------------------------------------------------------------ Gambit */
    { id: 'gambit', name: "NFA's Gambit", kind: 'A chess engine you can play', badge: 'C++17', st: 'C++',
      focus: ['Legal move generation', 'Minimax with alpha-beta pruning', 'Move ordering', 'Position evaluation'],
      chips: ['C++17', 'raylib', 'CMake', 'Emscripten'],
      does: 'Play a game against it in your browser. You take White; it looks a few moves ahead before it answers as Black.',
      blurb: 'Engine and GUI in C++17, every line hand-written. It generates every legal move, castling, en passant and promotion included, then runs a minimax search with alpha-beta pruning four plies deep, scoring each position by material and piece-square tables.',
      tag: 'play it',
      go: [{ label: 'Play a game', live: true }, { label: 'See how it searches', act: 'try' }],
      live: 'https://nfa-gambit.netlify.app',
      code: [{ label: 'engine and GUI', url: GH + 'NFA-Gambit' }],
      exp: 'gambit',
      view: {
        flow: 'The board feeds move generation, illegal moves are filtered out, the search scores what is left with the evaluation, and the GUI plays the best move back onto the board.',
        h: 440,
        parts: [
          { id: 'board', name: 'Board', file: 'Board.hpp, Board.cpp', kind: 'store', box: [124, 124, 14], a: [0, 0, 0], e: [-66, 132, 0],
            top: '<div class="xa xa-board"></div>',
            what: 'A mailbox board: 64 squares, each owning at most one Piece through a unique_ptr. It also tracks whose turn it is, castling rights and the en passant square.',
            why: 'Simple to read and to debug. Every other layer asks the board what is where.',
            tech: ['C++17', 'std::unique_ptr', 'std::optional'],
            without: { the: 'the board', says: 'Every layer asks the board what stands on a square. With no board there is no position: no pieces, no moves, nothing to search and nothing to draw.' } },
          { id: 'movers', name: 'Piece movers', file: 'Piece.hpp, Piece.cpp', kind: 'stage', box: [124, 124, 12], a: [0, 0, 14], e: [-33, 66, 80],
            top: '<div class="xa xa-pieces"><b>&#9817;</b><b>&#9816;</b><b>&#9815;</b><b>&#9814;</b><b>&#9813;</b><b>&#9812;</b></div>',
            what: 'One class per piece type, each overriding a virtual getMoves. They produce pseudo-legal moves: the right movement, before anyone checks whether the king is safe.',
            why: 'Each piece keeps its rules in one place.',
            tech: ['C++17', 'inheritance', 'virtual functions'],
            without: { the: 'the piece movers', says: 'getLegalMovesForSquare starts from <code>piece->getMoves</code>, so every list comes back empty. White is not in check and has no moves, so isStalemate is true and the game opens in stalemate.', spares: ['gui'] } },
          { id: 'legal', name: 'Legality filter', file: 'Board.cpp', kind: 'gate', box: [124, 124, 10], a: [0, 0, 26], e: [0, 0, 160],
            top: '<div class="xa xa-sieve"></div>',
            what: 'Plays each candidate move, asks whether its own king is attacked, then takes it back with UndoInfo. Handles pins, castling through check, en passant and promotion, and detects checkmate and stalemate.',
            why: 'Correct rules come first. A search over illegal moves is worthless.',
            tech: ['make / undo', 'attack detection'],
            without: { the: 'the legality filter', says: 'Pseudo-legal moves go straight to the search, so a pinned piece can walk away and leave its own king in check. isCheckMate needs a side with no legal moves, so checkmate never comes.', leaks: true } },
          { id: 'search', name: 'Search', file: 'Board::minimax', kind: 'stage', box: [124, 124, 12], a: [0, 0, 36], e: [33, -66, 240],
            top: CUT_TREE,
            what: 'Minimax with alpha-beta pruning, four plies deep, playing Black. Captures are tried first, most valuable victim by least valuable attacker (MVV-LVA), so cut-offs come sooner.',
            why: 'Pruning skips branches that cannot change the decision, which is what makes four plies affordable.',
            tech: ['minimax', 'alpha-beta', 'move ordering'],
            without: { the: 'the search', says: 'Nothing picks Black\'s reply. You can still move White on the board, but Black never answers.', spares: ['gui'] } },
          { id: 'eval', name: 'Evaluation', file: 'Board::eval', kind: 'stage', box: [124, 124, 10], a: [0, 0, 48], e: [66, -132, 320],
            top: '<div class="xa xa-heat"></div>',
            what: 'Scores a position from White\'s side: material (pawn 100, knight and bishop 300, rook 500, queen 900) plus a piece-square table per piece. The king switches to an endgame table once non-pawn material drops under 1300.',
            why: 'The search needs one number for every position it reaches.',
            tech: ['piece-square tables', 'game phase'],
            without: { the: 'the evaluation', says: 'minimax still ends every line at eval, but every position scores the same. Only checkmate tells one line from another, so the engine plays the first legal move in its list.', leaks: true } },
          { id: 'gui', name: 'GUI', file: 'src/gui', kind: 'ui', box: [104, 8, 76], a: [-132, 20, 0], e: [-236, 150, 20],
            front: '<div class="xa xa-win"><i></i><div class="xa-board sm"></div></div>',
            what: 'Draws the board with raylib, highlights legal destinations, handles click-to-move and the promotion picker. When it is Black\'s turn, it runs the search on its own thread, so the window keeps drawing while the engine thinks.',
            why: 'Kept apart on purpose: the engine knows nothing about raylib and the GUI knows no chess rules.',
            tech: ['raylib', 'CMake'],
            without: { the: 'the GUI', says: 'The engine still finds its move, and nothing shows it. There is no board to click and no way to play a move.' } }
        ],
        links: [
          ['board', 'movers', 'position'], ['movers', 'legal', 'pseudo-legal moves'], ['legal', 'search', 'legal moves'],
          ['search', 'eval', 'leaf positions, scores', 'both'], ['search', 'gui', 'best move', 'curve'], ['gui', 'board', 'playMove']
        ]
      } },

    /* ------------------------------------------------------------------ NFA-DB */
    { id: 'nfadb', name: 'NFA-DB', kind: 'A database, built from the bytes up', badge: 'C++23', st: 'C++',
      focus: ['Binary serialization', 'File-format validation', 'Page-based storage', 'Edge-case testing'],
      chips: ['C++23', 'std::expected', 'CMake'],
      does: 'The part of a database that keeps rows on disk, written from scratch. Encode a row here and see every byte it becomes.',
      blurb: 'Written in C++23 to learn how databases work. So far: a pager that hands out fixed 4096-byte pages, a file header that has to check out before anything opens, and a record format I defined byte by byte, each with its own tests. There is no SQL yet.',
      tag: 'try it',
      go: [{ label: 'Encode a row', act: 'try' }],
      code: [{ label: 'source', url: GH + 'nfa-db' }],
      exp: 'nfadb',
      view: {
        flow: 'Working today: a row encodes to bytes and decodes back, and the pager is the only thing that touches the file, one whole page at a time. Not yet: packing those row bytes into pages (only the page header is written), and the SQL front end after that.',
        h: 400,
        parts: [
          { id: 'pager', name: 'Pager', file: 'pager.hpp, pager.cpp', kind: 'gate', box: [170, 26, 44], a: [0, 70, 0], e: [0, 130, 0],
            top: rows(['nfa.bin'], 'xa-label'),
            what: 'Owns the file. create writes the header page and open checks it; readPage, writePage and allocatePage only ever move whole 4096-byte pages. Failures come back as std::expected values, not exceptions.',
            why: 'One door to the disk, so nothing else can read or write half a page.',
            tech: ['C++23', 'std::expected', 'std::fstream'],
            without: { the: 'the pager', says: 'Nothing owns the file. nfa.bin is never created, no page is read, written or allocated, and pager_test has nothing to run against.' } },
          { id: 'header', name: 'Header page', file: 'page 0', kind: 'doc', box: [140, 8, 104], a: [0, 44, 0], e: [-24, 56, 26],
            front: '<div class="xa xa-hex"><span>magic</span><b>4E 46 41 2D 44 42 00 00</b><span>version</span><b>01 00 00 00</b><span>page size</span><b>00 10 00 00</b></div>',
            what: 'The first page: eight bytes of magic that spell NFA-DB, then the format version (1) and the page size (4096).',
            why: 'open refuses a file whose magic, version or page size is wrong, or whose length is not a whole number of pages.',
            tech: ['binary file format'],
            without: { the: 'the header page', says: 'Page 0 is how open knows a file is NFA-DB, of this version and page size. With nothing written there, open finds a file shorter than one page and returns FILE_CORRUPTED, so the database never opens.' } },
          { id: 'rowpage', name: 'Row page', file: 'row_page.cpp', kind: 'store', status: 'in progress', box: [140, 8, 104], a: [0, 22, 0], e: [-48, -14, 52],
            front: '<div class="xa xa-hex"><span>free space at</span><b>04 00</b><span>rows</span><b>00 00</b><span>rows start at byte 4</span><b class="dim">&middot; &middot; &middot;</b></div>',
            what: 'The layout for a page that holds many rows: a 4-byte header (where free space starts, and how many rows, both 16-bit), then rows appended from byte 4. initPage writes that empty header today.',
            why: 'Many rows per page instead of one read per row. insertRow and readRows are declared but not written yet, so no row has reached a page so far.',
            tech: ['page layout', 'uint16 header'],
            without: { the: 'the row page', says: 'Nothing breaks, because nothing uses it yet. No row reaches a page so far; that is the next step.' } },
          { id: 'record', name: 'Record codec', file: 'record.cpp', kind: 'stage', box: [84, 40, 34], a: [124, 30, 0], e: [176, 60, 10],
            top: bytes([['07', 'k'], ['00'], ['00'], ['00'], ['05', 'l'], ['00'], ['00'], ['00'], ['41'], ['6C'], ['69'], ['63'], ['65']]),
            what: 'Turns a row into bytes against its schema. INTEGER is 4 bytes, little-endian. TEXT is a 4-byte length, then the bytes. Decoding reports how many bytes it consumed.',
            why: 'It writes byte by byte with shifts, so a file reads the same on any machine.',
            tech: ['std::variant', 'std::span', 'std::byte'],
            without: { the: 'the record codec', says: 'Rows have no byte format, so INTEGER and TEXT mean nothing on disk. main.cpp encodes a row before it opens nfa.bin, so the demo has nothing to start with. The pager does not use the codec and carries on.' } },
          { id: 'tests', name: 'Tests', file: 'tests/', kind: 'check', box: [56, 50, 28], a: [-124, 44, 0], e: [-206, 120, 0],
            top: rows(['pager_test', 'record_test'], 'xa-label'),
            what: 'About thirty hand-written cases: junk files, a wrong version, magic or page size, truncated files, empty and Unicode text, truncated records.',
            why: 'A storage layer is only as good as the broken files it refuses.',
            tech: ['CMake', 'plain asserts'],
            without: { the: 'the tests', says: 'The code still builds and main.cpp still opens nfa.bin. What is gone is the proof: about thirty cases, from junk files and a wrong version to truncated records, that show each failure is caught.' } },
          { id: 'sql', name: 'SQL front end', file: 'no files yet', kind: 'ghost', box: [140, 8, 104], a: [0, 0, 0], e: [-72, -84, 78],
            front: '<div class="xa xa-hex ghost"><span>not built yet</span><b>CREATE TABLE</b><b>INSERT</b><b>SELECT</b></div>',
            what: 'Not built yet. The next stage is a lexer and parser for CREATE TABLE, INSERT and SELECT.',
            why: 'Storage first, on purpose: get bytes on disk right before putting a language on top.',
            tech: ['planned'] }
        ],
        links: [
          ['tests', 'pager', 'cases'], ['pager', 'header', 'checks'], ['tests', 'record', 'cases'],
          ['record', 'rowpage', 'row bytes', 'planned'], ['rowpage', 'pager', 'filled pages', 'planned'], ['sql', 'record', 'rows', 'planned']
        ],
        // the tests drive the code, and main.cpp drives the pager and the codec on its own
        from: ['tests', 'pager', 'record'],
        cue: 'record'
      } },

    /* ------------------------------------------------------------------ Drawer Cloud
       Read from github.com/Jahin-Tazwar/drawercloud: node/phase0 + phase1 scripts, BACKUP.md, DECISIONS.md,
       PROGRESS.md (day-7 result, 2026-12-14). The phone's IPs, the second user and the photos stay out. */
    { id: 'drawer', name: 'Drawer Cloud', kind: 'A photo cloud on an old phone', badge: 'self-hosted', st: 'ops',
      focus: ['Servers on stock Android', 'Tailnet-only access', 'Encrypted nightly backups', 'Health checks and alerts'],
      chips: ['Ente', 'Postgres', 'versitygw', 'Termux', 'Tailscale', 'Bash', 'age'],
      does: 'A private photo cloud for two people, running on an old itel phone. Photos are encrypted on the device that takes them, so the server holds only encrypted files and encrypted keys, never a readable photo or a key that opens one. It ran 168 hours with no gap over three minutes, through two power cuts on battery.',
      blurb: 'Ente\'s open-source photo server (museum), Postgres and an S3 gateway (versitygw) run natively in Termux, with no root and no Docker. It is reachable only over Tailscale, with no ports forwarded. Each night the database and config are encrypted with age and sent to a second phone and to Google Drive. Spreading the photo files over several phones is designed, not built.',
      tag: 'explore it',
      go: [{ label: 'Visit the Drawer Cloud site', live: true }, { label: 'Explore the architecture', act: 'view' }],
      live: 'https://jahin-tazwar.github.io/drawercloud/',
      code: [{ label: 'scripts and build log', url: GH + 'drawercloud' }],
      exp: 'none',
      view: {
        flow: 'A photo is encrypted on the phone that took it. It reaches the itel only over the tailnet: museum keeps the account and the encrypted keys in Postgres, and the file goes straight to versitygw. Each night the database leaves the phone, encrypted again. Not built yet: a pool that spreads the files over more phones.',
        h: 420,
        parts: [
          { id: 'apps', name: 'Ente apps', file: 'phones and desktop', kind: 'ui', box: [48, 86, 10], a: [-172, 0, 0], e: [-262, 0, 40],
            top: rows(['encrypt', 'on device'], 'xa-label'),
            what: 'The stock Ente apps on each person\'s phone and computer, pointed at this server. They encrypt every photo and its key before upload.',
            why: 'The server only ever stores ciphertext, so a stolen phone or a curious admin sees nothing.',
            tech: ['Ente', 'end-to-end encryption'],
            without: { the: 'the Ente apps', says: 'Nothing encrypts a photo before it leaves the phone, and nothing else talks to the server. The itel keeps running and the nightly backup keeps copying the same database, but no photo arrives.' } },
          { id: 'ts', name: 'Tailscale', file: 'sshd-personal-cloud.conf', kind: 'gate', box: [16, 126, 50], a: [-120, 0, 0], e: [-182, 0, 70],
            top: '',
            what: 'The only way in. museum and versitygw listen on the phone\'s tailnet address, never on the home Wi-Fi. SSH takes keys only and accepts logins only from tailnet addresses.',
            why: 'Nothing is open to the internet: no port forwarding, no public address.',
            tech: ['Tailscale', 'OpenSSH'],
            without: { the: 'Tailscale', says: 'museum and versitygw listen only on the tailnet address. On boot run-ente.sh waits ten minutes for one, then gives up and starts neither. Nothing is forwarded from the home Wi-Fi, so there is no other way in.' } },
          { id: 'phone', name: 'itel A50', file: 'Android 14 Go, Termux', kind: 'frame', ring: 16, box: [270, 150, 12], a: [30, 0, 0], e: [40, 20, 0],
            top: '',
            what: 'A budget phone on Android 14 Go, running every service below in Termux on stock Android. No root and no Docker.',
            why: 'Old phones are free, small and come with a battery, which is how it ran through two power cuts.',
            tech: ['Android 14 Go', 'Termux'] },
          { id: 'museum', name: 'museum', file: 'build-museum.sh', kind: 'stage', box: [62, 70, 34], a: [-40, -14, 0], e: [-66, -30, 120],
            top: rows(['Ente API', ':8080'], 'xa-code'),
            what: 'Ente\'s server, written in Go and built from source on the phone. Two small patches: its metrics port binds to the phone only, and its database pools shrink to fit Postgres\' 30 connections.',
            why: 'It hands the apps their accounts, albums and upload links. It never holds a photo key in the clear.',
            tech: ['Go', 'built in Termux'],
            without: { the: 'museum', says: 'The apps cannot sign in, list albums or ask for an upload link, and versitygw only takes the uploads museum hands out. node-health.sh alerts that the Ente server is not answering.', cuts: [['ts', 'vgw']] } },
          { id: 'pg', name: 'Postgres', file: 'setup-postgres.sh', kind: 'store', box: [54, 60, 26], a: [34, -14, 0], e: [34, -30, 172],
            top: rows(['ente_db'], 'xa-label'),
            what: 'Accounts, albums and the encrypted key for every file. Tuned for a low-RAM phone: 30 connections, 64 MB of shared buffers.',
            why: 'Losing it makes every photo unreadable, even if the files survive. That is why it is the part that gets backed up.',
            tech: ['Postgres', 'pg_dump'],
            without: { the: 'Postgres', says: 'museum keeps accounts, albums and every file\'s encrypted key there, so it cannot sign anyone in. node-health.sh alerts that the database is down, and the 03:30 backup logs FAIL pg_dump.', cuts: [['ts', 'vgw']] } },
          { id: 'vgw', name: 'versitygw', file: 'run-ente.sh', kind: 'store', box: [58, 64, 30], a: [108, -14, 0], e: [134, -30, 120],
            top: rows(['S3', 'encrypted files'], 'xa-label'),
            what: 'An S3 gateway that stores each encrypted file as a plain file on the phone\'s flash. It runs with --fsync, so an upload is only confirmed once it is written, and --disableotmp, because Android\'s SELinux blocks the temp-file trick it uses by default.',
            why: 'Ente speaks S3, so the phone has to as well. The apps upload straight to it.',
            tech: ['versitygw', 'S3 API'],
            without: { the: 'versitygw', says: 'museum still signs people in and hands out upload links, but they point at an S3 gateway that is not there, so no photo is stored. node-health.sh alerts that photo storage is not answering.' } },
          { id: 'keep', name: 'Keep-alive', file: 'start-node.sh, heartbeat.sh, node-health.sh', kind: 'check', box: [228, 22, 10], a: [30, 42, 0], e: [40, 176, 8],
            top: rows(['wake lock &#10003; &nbsp; museum &#10003; &nbsp; disk &#10003;'], 'xa-label'),
            what: 'On boot, one script starts SSH, Postgres, cron and a supervisor that restarts museum and versitygw if they exit. A heartbeat retakes the wake lock that the phone\'s power manager strips after about ten seconds. Every five minutes a health check tests each service, the disk and the battery, then checks in with healthchecks.io, which sends an ntfy alert when the check-ins stop.',
            why: 'Android is built to stop background apps. A server on it has to notice, recover, and say so when it cannot.',
            tech: ['Bash', 'Termux:Boot', 'healthchecks.io', 'ntfy'],
            without: { the: 'the keep-alive', says: 'Nothing goes dark yet, which is the danger. The wake lock is stripped and never taken back, a service that exits stays down, and after a reboot nothing starts. Only healthchecks.io notices, once the check-ins stop.' } },
          { id: 'backup', name: 'Nightly backup', file: 'backup-ente.sh', kind: 'doc', box: [54, 52, 24], a: [212, -34, 0], e: [262, -40, 70],
            top: rows(['03:30', 'pg_dump + config', 'age &#8594; 2 places'], 'xa-code'),
            what: 'At 03:30, pg_dump plus the server config, encrypted with age to a key whose private half lives only in a password manager. One copy goes over the tailnet to a realme C11, through an SSH key that can run nothing but the receiving script; another goes to Google Drive. It keeps 14 nightly and a year of monthly copies, and a restore drill has passed.',
            why: 'The database is what makes the photos readable, so it leaves the house every night.',
            tech: ['pg_dump', 'age', 'rclone', 'cron'],
            without: { the: 'the nightly backup', says: 'Nothing leaves the phone. Postgres holds the only copy of every encrypted key, so if the phone dies the photo files cannot be read, even if they survive.' } },
          { id: 'pool', name: 'Storage pool', file: 'pool branch, not pushed', kind: 'ghost', box: [54, 58, 26], a: [212, 40, 0], e: [262, 90, 20],
            top: rows(['phone 1', 'phone 2', '&middot; &middot; &middot;'], 'xa-label'),
            what: 'Designed, not built. A pool backend for versitygw, in Go, that would spread the photo files over several phones and route each read to the one that holds it. The design is approved; early work sits on a branch that is not pushed.',
            why: 'Today each photo file exists once, on this phone. Google Photos keeps the originals until that changes.',
            tech: ['planned', 'Go'] }
        ],
        links: [
          ['apps', 'ts', 'encrypted on the device'], ['ts', 'museum', 'API calls'], ['ts', 'vgw', 'encrypted files', 'curve'],
          ['museum', 'pg', 'accounts, encrypted keys', 'both'], ['pg', 'backup', 'pg_dump', 'curve'],
          ['vgw', 'pool', 'photo files', 'planned']
        ]
      } },

    /* ------------------------------------------------------------------ Repo Explainer */
    { id: 'repo', name: 'Repo Explainer', kind: 'Read a codebase faster', badge: 'AI tool', st: 'tool',
      focus: ['Repository traversal', 'Choosing what the model reads', 'Prompt assembly', 'CLI and HTTP API'],
      chips: ['Node', 'Express', 'GitHub API', 'Ollama', 'React'],
      does: 'Give it a GitHub link and it explains the repository: what it does, the stack, the files that matter and how to run it.',
      blurb: 'Most of the work is plain code, not the model. It walks the repository and decides which files the model gets to read, and only then does a small model, ministral 3B through Ollama, write the explanation.',
      tag: 'use it',
      go: [{ label: 'Open the live app', live: true }],
      live: 'https://repodecode.netlify.app',
      code: [{ label: 'backend and CLI', url: GH + 'Repo-Decoder-BE' }, { label: 'frontend', url: GH + 'Repo-Decoder-FE' }],
      exp: 'none',
      view: {
        flow: 'A whole repository goes in at the bottom. Each layer keeps less and less until a small prompt reaches the model, and markdown comes out.',
        h: 410,
        parts: [
          { id: 'entry', name: 'CLI and API', file: 'bin/repoex.js, index.js', kind: 'ui', box: [190, 140, 12], a: [0, 0, 0], e: [0, 0, 0],
            top: rows(['$ repoex &lt;url&gt;', 'POST /api/v1/analyze'], 'xa-code'),
            what: 'Two ways into the same function: a command-line tool, repoex &lt;url&gt;, and an Express endpoint that the web front end calls.',
            why: 'The analysis is written once; the terminal and the website both reuse it.',
            tech: ['Node', 'Express'],
            without: { the: 'the CLI and API', says: 'Nothing takes a GitHub link. analyzeRepo still exists, but nothing calls it.' } },
          { id: 'walker', name: 'Repo walker', file: 'src/cloneRepo.js', kind: 'stage', box: [158, 116, 18], a: [0, 0, 12], e: [0, 0, 66],
            top: rows(['src/', '&nbsp; app.js', 'README.md', 'package.json'], 'xa-tab'),
            what: 'Downloads the repository through the GitHub contents API, folder by folder, and builds a directory tree as it goes.',
            why: 'No git binary is needed on the server, only HTTP.',
            tech: ['axios', 'GitHub REST API'],
            without: { the: 'the repo walker', says: 'analyzeRepo starts with cloneRepo, then reads README.md from the folder it made. With no folder that read throws, and the request ends in a 500.' } },
          { id: 'filter', name: 'Manifest filter', file: 'getProjectContext', kind: 'gate', box: [126, 94, 14], a: [0, 0, 30], e: [0, 0, 128],
            top: rows(['README.md &#10003;', 'package.json &#10003;', 'app.js &#10007;'], 'xa-tab'),
            what: 'Keeps only the files that describe a project: README, package.json, requirements.txt, go.mod, Cargo.toml, YAML, lock files, .env.example. Anything over 5,000 characters is cut short.',
            why: 'The model reads what matters and stays inside its context window.',
            tech: ['fs/promises', 'pattern matching'],
            without: { the: 'the manifest filter', says: 'getProjectContext returns nothing, so the prompt holds only the tree and the README. The model never sees package.json or a lock file, and guesses the stack and the run steps from the README.', leaks: true } },
          { id: 'prompt', name: 'Prompt', file: 'analyzeRepo.js', kind: 'doc', box: [98, 74, 8], a: [0, 0, 44], e: [0, 0, 184],
            top: rows(['1 what it does', '2 tech stack', '3 key files', '4 how to run'], 'xa-gram'),
            what: 'The tree, the README and the kept manifests, framed by four questions: what it does, the stack, the important files and how to run it.',
            why: 'A fixed shape of question gets a fixed shape of answer.',
            tech: ['prompt assembly'],
            without: { the: 'the prompt', says: 'Ollama gets an empty prompt. Given one, generate only loads the model and answers with nothing, so an empty explanation comes back.', leaks: true } },
          { id: 'model', name: 'Language model', file: 'Ollama, ministral-3:3b', kind: 'model', box: [70, 58, 30], a: [0, 0, 52], e: [0, 0, 236],
            top: rows(['3B'], 'xa-label'),
            what: 'A three-billion-parameter model served through Ollama writes the explanation.',
            why: 'The only step that is AI. Everything below it is ordinary code.',
            tech: ['Ollama'],
            without: { the: 'the language model', says: 'client.generate is the only call that writes words. With no model to answer it the request ends in a 500, and no markdown comes back.' } },
          { id: 'out', name: 'Explanation', file: 'Repo-Decoder-FE', kind: 'doc', box: [92, 70, 8], a: [118, 0, 0], e: [206, 30, 236],
            top: rows(['# what it does', '## stack', '## run it'], 'xa-code'),
            what: 'Markdown comes back to the caller. The React and TypeScript front end renders it.',
            why: 'Markdown reads well in a terminal and renders well on the web.',
            tech: ['React', 'TypeScript'],
            without: { the: 'the explanation page', says: 'The server still sends the markdown back as JSON, and nothing turns it into a page you can read.' } }
        ],
        links: [
          ['entry', 'walker', 'GitHub URL'], ['walker', 'filter', 'files and tree'], ['filter', 'prompt', 'context'],
          ['prompt', 'model', 'prompt'], ['model', 'out', 'markdown']
        ]
      } },

    /* ------------------------------------------------------------------ AI Math Notes */
    { id: 'math', offBench: true, name: 'AI Math Notes', kind: 'Handwritten math, understood', badge: 'applied AI', st: 'app',
      chips: ['React', 'canvas', 'Express', 'Gemini', 'MathJax'],
      blurb: 'Draw a problem on a canvas and it solves it: expressions, systems of equations, quadratics, even drawn geometry. Variables you assign stay known, so it works like a notebook instead of a one-shot calculator.',
      live: 'https://ai-math-notes.netlify.app',
      code: [{ label: 'frontend', url: GH + 'Calculator-FE' }, { label: 'backend', url: GH + 'Calculator-BE' }],
      exp: 'none',
      view: {
        flow: 'It is a loop: the drawing goes out with your variables, answers come back onto the canvas, and assignments feed the next run.',
        h: 400,
        ring: true,
        parts: [
          { id: 'canvas', name: 'Canvas', file: 'Calculator-FE', kind: 'ui', box: [92, 72, 8], polar: [200, 70, 170], z: [0, 14],
            top: '<svg class="xa-svg ink" viewBox="0 0 60 30"><path d="M6 22c3-12 8-12 9 0M20 16h8M24 12v8M34 10c6-2 8 4 3 7l-4 5h9M48 14h6M48 19h6"/></svg>',
            what: 'A full-window canvas in React with a palette of colours. Pressing run sends the drawing as a PNG data URL, together with every variable assigned so far.',
            why: 'Writing math by hand is faster than typing it.',
            tech: ['React', 'TypeScript', 'HTML canvas'] },
          { id: 'route', name: '/calculate route', file: 'Calculator-BE', kind: 'stage', box: [64, 54, 30], polar: [290, 66, 170], z: [0, 26],
            top: rows(['POST', '/calculate'], 'xa-code'),
            what: 'An Express route. It decodes the base64 image, writes it to a temporary PNG, has it analysed, then deletes the file.',
            why: 'Keeps the API key and the model call on the server.',
            tech: ['Node', 'Express'] },
          { id: 'gemini', name: 'Gemini', file: 'routes/utils.js', kind: 'model', box: [64, 64, 40], polar: [20, 66, 170], z: [0, 30],
            top: rows(['gemini-1.5', 'flash'], 'xa-label'),
            what: 'gemini-1.5-flash reads the image with a long prompt that names eight kinds of problem, from plain expressions and systems of equations to quadratics with imaginary roots and drawn geometry. It must answer as a list of expr, result and assign.',
            why: 'A strict answer format is what lets plain code use the result.',
            tech: ['Google Generative AI SDK'] },
          { id: 'answers', name: 'Answers', file: 'MathJax', kind: 'doc', box: [82, 62, 8], polar: [110, 70, 170], z: [0, 16],
            top: rows(['x = 4', '2 + 3 = 5'], 'xa-code'),
            what: 'Each answer becomes a LaTeX line and is typeset with MathJax on top of the canvas.',
            why: 'Results read like the notes they came from.',
            tech: ['MathJax', 'LaTeX'] },
          { id: 'vars', name: 'Variables', file: 'dict_of_vars', kind: 'store', box: [46, 46, 48], polar: [0, 0, 0], z: [0, 6],
            top: rows(['{ x: 4 }'], 'xa-label'),
            what: 'Answers marked assign: true are kept in dict_of_vars and sent with the next drawing, so x = 4 written on one run is known on the next.',
            why: 'Memory is what turns a calculator into a notebook.',
            tech: ['React state'] }
        ],
        links: [
          ['canvas', 'route', 'PNG and variables', 'curve'], ['route', 'gemini', 'image', 'curve'], ['gemini', 'answers', 'expr and result', 'curve'],
          ['answers', 'canvas', 'typeset', 'curve'], ['gemini', 'vars', 'assignments'], ['vars', 'canvas', 'next run']
        ]
      } },

    /* ------------------------------------------------------------------ CBAM */
    { id: 'cbam', name: 'CBAM Certify', kind: 'Emissions reports from energy bills', badge: 'Supabase', st: 'web',
      focus: ['AI document extraction', 'Data-cleaning rules', 'Emissions calculations', 'Per-user access checks'],
      chips: ['Python', 'FastAPI', 'React', 'Supabase', 'Vertex AI Search', 'Gemini'],
      does: 'A factory uploads its energy bills and gets back an emissions report per tonne of product, the figure EU CBAM reporting asks for. A minimum viable product, built with a team.',
      tag: 'explore it',
      go: [{ label: 'Explore the architecture', act: 'view' }, { code: true }],
      blurb: 'Gemini on Vertex AI reads the bills, a cleaner checks what it pulled out, and plain Python does the emissions maths. Supabase holds the files, the data and the accounts.',
      code: [{ label: 'backend', url: GH + 'CBAM-BE' }, { label: 'frontend', url: GH + 'CBAM-FE' }],
      exp: 'none',
      view: {
        flow: 'A bill goes up to storage, the AI reads it once, a strict cleaner keeps one number per month, and plain code turns a year of those numbers into the report. Every stage stands on Supabase.',
        h: 400,
        parts: [
          { id: 'dash', name: 'Dashboard', file: 'CBAM-FE, src/pages', kind: 'ui', box: [60, 88, 8], a: [-128, -6, 12], e: [-238, -12, 70],
            top: rows(['New audit', 'drop a bill here'], 'xa-label'),
            what: 'Where a factory team creates a project and drops in electricity, gas or fuel bills. Each file goes to Supabase Storage first; then the dashboard asks the API to process it by path, with the user\'s sign-in token.',
            why: 'The API never receives the file in the request, only where to find it and who is asking.',
            tech: ['React 19', 'TypeScript', 'Vite', 'Supabase JS'],
            without: { the: 'the dashboard', says: 'Nothing puts a bill in storage or asks the API to read one, so no energy row is ever written and no report is built.' } },
          { id: 'supa', name: 'Supabase', file: 'cbam_uploads, energy_data', kind: 'store', box: [292, 112, 12], a: [-6, 0, 0], e: [-6, 70, 0],
            top: rows(['cbam_uploads/', 'projects', 'energy_data', 'cbam_reports'], 'xa-code'),
            what: 'The bills sit in the cbam_uploads storage bucket. Projects, the cleaned energy rows and the finished reports are Postgres tables. It also handles sign-in, and the API checks every token against it.',
            why: 'Files, data and accounts in one service, so the whole pipeline reads and writes the same place.',
            tech: ['Supabase', 'Postgres', 'Storage', 'Auth'],
            without: { the: 'Supabase', says: 'The bill has nowhere to go, and the API checks every sign-in token with Supabase before it does anything, so every call is turned away.', cuts: [['dash', 'api']] } },
          { id: 'api', name: 'API', file: 'app.py', kind: 'gate', box: [18, 80, 46], a: [-84, -6, 12], e: [-146, -12, 114],
            top: '',
            what: 'Every route asks Supabase who the token belongs to, then checks the project belongs to that user. /upload-bills processes up to five files at once on a thread pool.',
            why: 'The backend holds the service-role key, which can write anywhere, so the ownership check has to live here.',
            tech: ['Python', 'FastAPI', 'Pydantic'],
            without: { the: 'the API', says: 'Bills reach storage and stay there. Reading a bill, cleaning it and building the report are all routes on the API, so the files sit in cbam_uploads unread.', cuts: [['supa', 'calc']] } },
          { id: 'eye', name: 'The Eye', file: 'ai/vision_analyze.py', kind: 'model', box: [56, 62, 34], a: [-36, -6, 12], e: [-50, -12, 70],
            top: rows(['strict auditor', 'temperature 0'], 'xa-code'),
            what: 'The processor first reads the file\'s opening bytes (%PDF, PK, a JPEG header) to know what it really is. Then Gemini on Vertex AI reads the bill, images, PDFs up to 20 pages, Excel or CSV, and returns one JSON object of energy readings, grounded in a Vertex AI Search data store.',
            why: 'It only extracts. It never calculates emissions, so the maths stays in code anyone can check.',
            tech: ['Vertex AI', 'Gemini', 'Vertex AI Search', 'PyMuPDF', 'pandas'],
            without: { the: 'the Eye', says: 'No bill is read, so no energy row is ever written. /upload-bills reports every file as failed, and the emissions maths has no year of data to work from.', cuts: [['supa', 'calc']] } },
          { id: 'clean', name: 'Cleaner', file: 'extraction_cleaner.py', kind: 'check', box: [44, 62, 26], a: [12, -6, 12], e: [44, -12, 114],
            top: rows(['1 value', 'per type', 'per month'], 'xa-label'),
            what: 'Keeps exactly one value per energy type per month. Meter readings, previous and estimated figures are thrown out, MWh becomes kWh before values are compared, and a total beats a table row.',
            why: 'A model can read the same bill three ways. The report needs one number it can defend.',
            tech: ['Python', 'plain rules'],
            without: { the: 'the cleaner', says: 'Whatever the model pulls out goes straight in, meter readings, last month\'s figure and estimates included. A bill read three ways can land three times, with no one number a month to defend.', leaks: true } },
          { id: 'calc', name: 'Emissions maths', file: 'calculations/, validation.py', kind: 'stage', box: [56, 62, 30], a: [62, -6, 12], e: [138, -12, 70],
            top: rows(['Scope 1 + 2', 'tCO2e / t'], 'xa-code'),
            what: 'Checks the year for missing months, totals energy by type, applies emission factors from factors.json (IEA 2025, IPCC 2006), then divides by production to get emissions per tonne and compares that with a benchmark for the sector.',
            why: 'CBAM asks for the emissions embedded in each tonne exported, and the factors used are kept with the result.',
            tech: ['Python', 'factors.json'],
            without: { the: 'the emissions maths', says: 'Energy rows build up in energy_data and nothing turns them into tCO2e per tonne, so the report has no figure to show.' } },
          { id: 'report', name: 'Report builder', file: 'reporting/', kind: 'doc', box: [64, 8, 72], a: [116, -6, 12], e: [236, -12, 110],
            front: '<div class="xa xa-hex"><span>sheets</span><b>Summary_Report</b><b>Energy_Data</b><b>Emission_Calculation</b><b>Audit_Trail</b><b>Methodology</b></div>',
            what: 'Builds the report in the transitional or the final CBAM format, quarter by quarter for the transitional period, and exports it to Excel with five sheets.',
            why: 'With an audit trail and a methodology sheet, a reviewer can follow every number back to its bill.',
            tech: ['Python', 'openpyxl'],
            without: { the: 'the report builder', says: 'The emissions per tonne are worked out and nothing writes them up: no CBAM format, no quarters, and no Excel file with its five sheets.' } }
        ],
        links: [
          ['dash', 'supa', 'the bill file', 'curve'], ['dash', 'api', 'file path, token'], ['api', 'eye', 'bill bytes'],
          ['eye', 'clean', 'raw JSON'], ['clean', 'supa', 'one value a month', 'curve'], ['supa', 'calc', 'a year of energy', 'curve'],
          ['calc', 'report', 'tCO2e per tonne'], ['report', 'dash', 'Excel, 5 sheets', 'curve']
        ]
      } },

    /* ------------------------------------------------------------------ Mandate */
    { id: 'mandate', name: 'MoneyWise', kind: 'An AI money assistant on a leash', badge: 'WeBank', st: 'agent',
      focus: ['Tool-calling AI agent', 'Rule-based guardrails', 'Prompt-injection screening', 'Tamper-evident audit log'],
      chips: ['TypeScript', 'Express', 'React', 'Zod', 'OpenRouter'],
      does: 'It can pay bills, save toward goals and cancel subscriptions, but only inside rules the customer signs. A hackathon prototype for the 2026 WeBank FinTechathon: it runs on a sandbox bank with made-up customers, and no real money moves.',
      blurb: 'The AI only proposes. Plain code checks every action against the signed rules, and only the customer\'s PIN approves it. Each step goes into an audit log chained by hashes, so a later edit would show.',
      tag: 'use it',
      go: [{ label: 'Open the live app', live: true }],
      live: 'https://moneywise-ffhs.onrender.com',
      code: [{ label: 'source', url: GH + 'mandate-finance-agent' }],
      exp: 'none',
      view: {
        flow: 'Proposals come in from three sides, but every one has to pass the policy engine before the executor, the only code that moves money, will act. Everything is written to the audit chain.',
        h: 420,
        parts: [
          { id: 'agent', name: 'Agent loop', file: 'agent/', kind: 'model', box: [74, 64, 34], polar: [180, 112, 214], z: [0, 30],
            top: rows(['14 tools', 'propose_*'], 'xa-label'),
            what: 'Up to six rounds of tool calls per message, with 14 tools. Read tools return numbers; propose tools can only suggest an action. Personal data is removed before anything reaches the model on OpenRouter.',
            why: 'The AI explains and suggests. None of its tools can approve, sign rules or change permissions.',
            tech: ['OpenRouter', 'TypeScript', 'SSE streaming'],
            without: { the: 'the agent loop', says: 'Nothing chats or suggests. The customer can still pay, save and cancel by hand, through the same policy engine, and an uploaded bill is still read and screened.' } },
          { id: 'analytics', name: 'Analytics', file: 'analytics/', kind: 'stage', box: [62, 52, 22], polar: [232, 116, 222], z: [0, 8],
            top: rows(['safe to spend', '$34.45 / day'], 'xa-code'),
            what: 'Plain math over the transactions: pay cycle, recurring payments, a 30-day forecast, safe-to-spend and budgets.',
            why: 'Every number is computed by code, never by the AI.',
            tech: ['TypeScript'],
            without: { the: 'analytics', says: 'Nothing works out bills, the forecast or safe to spend. The agent\'s read tools ask it for every figure, so it has none to give, and bill payments are checked against its bill list, so they are refused.', cuts: [['bills', 'policy']] } },
          { id: 'bills', name: 'Bill reader', file: 'documents/', kind: 'gate', box: [62, 52, 22], polar: [90, 112, 214], z: [0, 20],
            top: rows(['bill.pdf', 'scan: hidden text'], 'xa-code'),
            what: 'Pulls text and fields out of an uploaded PDF bill and scans it for hidden instructions. Whatever it finds becomes an untrusted proposal.',
            why: 'A bill can carry an attack, such as white text telling the AI to send $500 to a stranger.',
            tech: ['PDF text extraction', 'pattern rules'],
            without: { the: 'the bill reader', says: 'There is no way to upload a bill. Everything else works as before, which is the point: the bill reader only ever proposes, so losing it takes nothing else down.' } },
          { id: 'rules', name: 'Rule compiler', file: 'policy/compile.ts', kind: 'stage', box: [62, 52, 22], polar: [270, 112, 214], z: [0, 20],
            top: rows(['plain English', '&#8595; rules'], 'xa-gram'),
            what: 'Turns the rules a customer signs, written in plain English, into machine rules. No AI involved.',
            why: 'The rules the engine enforces must mean exactly what the customer agreed to.',
            tech: ['TypeScript', 'Zod'],
            without: { the: 'the rule compiler', says: 'Each customer starts with a signed set of rules, so the engine keeps enforcing those. What breaks is changing them: new rules in plain English have nothing to turn them into rules the engine reads.' } },
          { id: 'policy', name: 'Policy engine', file: 'policy/engine.ts', kind: 'frame', box: [132, 132, 14], ring: 26, polar: [0, 0, 0], z: [0, 96],
            top: '',
            what: 'Every money action goes through it, whoever asks: the AI, a bill or the customer. It answers allow, needs PIN, or blocked, with its reasons in plain English.',
            why: 'One deterministic gate means a fooled AI still cannot do damage.',
            tech: ['deterministic rules'],
            without: { the: 'the policy engine', says: 'Every proposal stops at the gate. Nothing decides allow, needs PIN or blocked, and the executor does no checking of its own, so nothing reaches it.' } },
          { id: 'exec', name: 'Executor', file: 'actions/', kind: 'gate', box: [64, 64, 30], polar: [0, 0, 0], z: [0, 0],
            top: rows(['PIN', '&#8226; &#8226; &#8226; &#8226;'], 'xa-label'),
            what: 'The only code that moves money. Actions outside the signed rules wait for the customer\'s PIN, and the hard rules (balance, floor, duplicates) are checked again after approval.',
            why: 'Approval is a human act, and the check happens twice.',
            tech: ['TypeScript'],
            without: { the: 'the executor', says: 'The engine still answers allow, needs PIN or blocked, and nothing acts on a yes. No payment posts, no money moves between accounts, and no subscription is cancelled.' } },
          { id: 'audit', name: 'Audit log', file: 'audit/, anchor/', kind: 'store', box: [62, 52, 26], polar: [0, 112, 222], z: [0, 4],
            top: rows(['#a1 &#8594; #7f', '&#8594; #c2'], 'xa-code'),
            what: 'A SHA-256 hash chain of every decision. Its fingerprint is published on the Base Sepolia test blockchain, so tampering would show.',
            why: 'You can prove what happened, not just log it.',
            tech: ['SHA-256', 'Base Sepolia'],
            without: { the: 'the audit log', says: 'Money still moves, and nothing records it. There is no record of who approved what, and no chain of hashes to show a later edit.' } }
        ],
        links: [
          ['analytics', 'agent', 'numbers'], ['agent', 'policy', 'proposals'], ['bills', 'policy', 'untrusted proposals'],
          ['rules', 'policy', 'signed rules'], ['policy', 'exec', 'allow, or PIN-approved'], ['exec', 'audit', 'decisions and actions', 'curve']
        ],
        // proposals come in from three sides, and the rules are signed by the customer
        from: ['agent', 'analytics', 'bills', 'rules']
      } }

    /* ------------------------------------------------------------------ CUET Lab (no drawing yet) */
    , { id: 'cuetlab', offBench: true, name: 'CUET Virtual Lab', kind: 'Physics labs, before the lab', badge: 'web', st: 'web',
      chips: ['React 19', 'TypeScript', 'Vite', 'KaTeX'],
      blurb: 'Nine physics lab experiments for CUET students, in the browser, driven by real mathematical simulations instead of canned animations, so you can practise before touching the equipment.',
      live: 'https://cuet-lab.netlify.app',
      code: [{ label: 'source', url: GH + 'Lab-CUET' }],
      exp: 'none' }
  ];

  // polar placement: [angleDeg, assembledRadius, explodedRadius] + z: [assembledZ, explodedZ]
  projects.forEach(function (p) {
    if (!p.view) return;
    p.view.parts.forEach(function (pt, i) {
      pt.n = i + 1;
      if (pt.polar) {
        var a = pt.polar[0] * Math.PI / 180;
        pt.a = [Math.cos(a) * pt.polar[1], Math.sin(a) * pt.polar[1], pt.z[0]];
        pt.e = [Math.cos(a) * pt.polar[2], Math.sin(a) * pt.polar[2], pt.z[1]];
      }
    });
  });

  window.FA = window.FA || {};
  // offBench builds keep their data here but are not shown on the page
  window.FA.projects = projects.filter(function (p) { return !p.offBench; });
})();
