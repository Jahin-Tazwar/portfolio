/* Field Alive: Off the clock, a pop-up notebook. The book lies on the desk, closed. Scrolling lifts it, opens
   the cover, and turns the leaves one at a time. On each spread the interest is written on the left page and
   its scene stands up out of the right page as the leaf before it lands: the counter-attack draws itself
   across the pitch, the recon dart flies and the scan finds who is there, the film strip unrolls off its reel,
   and the wake-up packet crosses to the house before the phone comes apart into its layers. Between spreads
   one object rides over the turning page and becomes the first thing on the next one: the ball becomes the
   dart, the scan ring becomes the film reel, the last frame becomes the phone's screen.
   Everything is a function of scroll position, so it plays backwards too. Each scene also keeps a toy you can
   play by hand (copied from the old margins notebook, which is no longer loaded). On a phone the book becomes
   a top-bound notepad: one page per interest, flipped up and over.
   FA.Life.mount(section, { reduce, go }) -> { showMadrid } or null. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function io(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }

  // ---------- the scenes (each in a 300 x 300 box; pop-ups are placed in percent of it) ----------
  var PITCH =
    '<svg class="lf-flat" viewBox="0 0 280 180" style="left:3%;top:20%;width:94%;height:60.4%" aria-hidden="true">'
    + '<g class="pen"><rect x="6" y="6" width="268" height="168" rx="2"/><path d="M140 6V174"/><circle cx="140" cy="90" r="22"/><path d="M6 60A30 30 0 0 1 6 120"/>'
    + '<rect x="214" y="40" width="60" height="100"/><rect x="252" y="68" width="22" height="44"/><path d="M214 72A26 26 0 0 0 214 108"/>'
    + '<path class="x" d="M176 66l8 8m0-8l-8 8M221 116l8 8m0-8l-8 8M199 90l7 7m0-7l-7 7"/></g>'
    + '<g class="plan"><path data-k="P1" d="M40 120L128 42"/><path data-k="R1" d="M132 40L198 34"/><path data-k="R2" d="M170 124Q214 120 236 98"/>'
    + '<path data-k="P2" d="M200 34Q238 40 238 90"/><path data-k="P3" d="M240 94L277 88"/></g>'
    + '<g class="inked"><path data-k="P1" class="pass"/><path data-k="R1" class="run"/><path data-k="R2" class="run"/><path data-k="P2" class="pass"/><path data-k="P3" class="pass"/></g>'
    + '<circle class="pl" data-p="A" cx="40" cy="120" r="5.5"/><circle class="pl" data-p="B" cx="132" cy="40" r="5.5"/><circle class="pl" data-p="C" cx="170" cy="124" r="5.5"/>'
    + '<circle class="ball" cx="40" cy="120" r="3.2"/></svg>'
    + '<div class="lf-pop goal" style="left:89%;top:40%;width:9%;height:16%;--a:-72deg"><svg viewBox="0 0 30 36" preserveAspectRatio="none"><path class="post" d="M2 36V2H28V36"/><path class="net" d="M2 8H28M2 15H28M2 22H28M2 29H28M8 2V36M15 2V36M22 2V36"/></svg></div>'
    + '<div class="lf-pop flag" style="left:2.6%;top:16%;width:3%;height:5%;--a:-80deg"><i></i></div>'
    + '<div class="lf-pop flag" style="left:2.6%;top:75.5%;width:3%;height:5%;--a:-80deg"><i></i></div>'
    + '<div class="lf-pop shirt" style="left:79%;top:54%;width:15%;height:18%;--a:-74deg;--v:min(var(--fin, 0), var(--up, 0))"><svg viewBox="0 0 40 40"><path d="M12 4L4 10L8 18L12 15V38H28V15L32 18L36 10L28 4C26 8 14 8 12 4Z"/><text x="20" y="31">7</text></svg></div>';

  var MAP =
    '<svg class="lf-flat" viewBox="0 0 260 190" style="left:4%;top:14%;width:92%;height:67.2%" aria-hidden="true">'
    + '<g class="pen"><path d="M10 180L10 60L70 60L70 10L250 10L250 120L180 120L180 180Z"/>'
    + '<rect x="120" y="50" width="22" height="22"/><rect x="196" y="28" width="16" height="26"/><rect x="58" y="112" width="30" height="16"/>'
    + '<rect class="site" x="158" y="62" width="74" height="50"/><text class="lbl" x="195" y="93">A</text><path class="me" d="M30 158l7 12h-14z"/></g>'
    + '<path class="dart" d="M30 160Q70 60 150 84"/><circle class="ring" cx="150" cy="84" r="0"/><g class="marks"></g>'
    + '<path class="call" d="M36 150Q110 150 176 104"/></svg>'
    + '<div class="lf-pop crate" style="left:46.5%;top:15.6%;width:7.8%;height:15%;--a:-70deg;--d:0"></div>'
    + '<div class="lf-pop crate" style="left:73.4%;top:14.6%;width:5.7%;height:17%;--a:-70deg;--d:0.15"></div>'
    + '<div class="lf-pop crate" style="left:24.6%;top:46.2%;width:10.6%;height:12%;--a:-70deg;--d:0.3"></div>'
    + '<div class="lf-pop wall" style="left:4.9%;top:24.6%;width:22%;height:11%;--a:-80deg;--d:0.1"></div>'
    + '<div class="lf-pop wall" style="left:66%;top:52%;width:28%;height:11%;--a:-80deg;--d:0.25"></div>';

  var FILM =
    '<svg class="lf-flat" viewBox="0 0 300 300" style="left:0;top:0;width:100%;height:100%" aria-hidden="true">'
    + '<g class="pen"><path d="M30 214H276M30 220H276" /><text class="lbl" x="153" y="250">count the prongs</text></g></svg>'
    + '<div class="lf-pop strip" style="left:10%;top:22%;width:84%;height:48%;--a:-38deg">'
    + '<div class="lf-roll"><div class="lf-reel" role="group" aria-label="Five film frames, out of order. Pick two frames to swap them."></div></div></div>'
    + '<div class="lf-pop spool" style="left:2%;top:46%;width:14%;height:24%;--a:-38deg"><svg viewBox="0 0 40 40" class="lf-spin"><circle cx="20" cy="20" r="18"/><circle cx="20" cy="20" r="4"/><path d="M20 4V12M20 28V36M4 20H12M28 20H36"/></svg></div>';

  var LAB =
    '<svg class="lf-flat" viewBox="0 0 300 300" style="left:0;top:0;width:100%;height:100%" aria-hidden="true">'
    + '<path class="tail" d="M36 236C70 150 150 146 188 240"/><text class="lbl" x="104" y="168">tailnet</text>'
    + '<path class="stream" d="M196 246C150 196 86 196 42 242"/>'
    + '<g class="pkt"><rect x="-10" y="-6.5" width="20" height="13" rx="2"/><text x="0" y="3">FF</text></g></svg>'
    + '<div class="lf-pop phone" style="left:6%;top:58%;width:10%;height:22%;--a:-66deg">'
    + '<i class="ly back"><span>back</span></i><i class="ly batt"><span>battery</span></i><i class="ly board"><span>board</span></i><i class="ly scr"><span>screen</span></i><i class="ly glass"><span>glass</span></i></div>'
    + '<div class="lf-pop house" style="left:52%;top:40%;width:44%;height:42%;--a:-70deg"><svg viewBox="0 0 130 124">'
    + '<path class="wallp" d="M4 40L65 4L126 40V122H4Z"/><rect class="mon" x="64" y="52" width="46" height="30" rx="2"/><rect class="scrn" x="67" y="55" width="40" height="24" rx="1"/>'
    + '<path class="pen2" d="M58 96h58M62 96v26M112 96v26M87 82v14M79 96h16"/>'
    + '<g class="old"><rect x="12" y="98" width="11" height="20" rx="2"/><rect x="27" y="98" width="11" height="20" rx="2"/><rect x="42" y="98" width="11" height="20" rx="2"/></g>'
    + '<text class="lbl" x="33" y="92">everyday tech</text><text class="zz" x="118" y="48">z z</text></svg></div>';

  var COVER = '<div class="lf-cover-art"><span class="lf-band" aria-hidden="true"></span><p class="lf-label">off the clock</p></div>';

  var ITEMS = [
    { k: 'madrid', h: 'Real Madrid', p: '<p>Madridista, a Ronaldo guy. The part of the week that is not a problem to solve.</p>', scene: PITCH, toy: 'play the counter' },
    { k: 'val', h: 'Valorant, Initiator main', p: '<p>The role that reads the round and sets up the team. Not an accident that it is the one I play.</p>', scene: MAP, toy: 'throw recon' },
    { k: 'film', h: 'Mind-benders', p: '<p>The ones you reassemble afterward. Same pull as opening a system to see how it runs.</p>', scene: FILM, toy: null },
    { k: 'lab', h: 'Rabbit holes', p: '<ul class="lf-list"><li><b>A home lab</b> for reaching my PC from anywhere: Tailscale, Wake&#8209;on&#8209;LAN and Sunshine.</li>'
      + '<li><b>Everyday tech</b>, opened up to see how it works underneath.</li></ul>', scene: LAB, toy: 'trace a wake-up' }
  ];
  var SPOTS = [[204, 26], [130, 96], [224, 98], [96, 38], [158, 150], [236, 60], [104, 80]];
  var FORK = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><g id="lfFork" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">'
    + '<path d="M20 8H280M20 102H280M280 8V102M250 43V67M20 43H250M20 67H250M20 32H150M20 78H150"/>'
    + '<ellipse cx="20" cy="20" rx="5" ry="12"/><ellipse cx="20" cy="55" rx="5" ry="12"/><ellipse cx="20" cy="90" rx="5" ry="12"/></g></svg>';

  // the turns and the holds, in scroll progress
  var TURN = [[0.07, 0.16], [0.33, 0.41], [0.55, 0.63], [0.75, 0.83]];
  var PLAY = [[0.18, 0.31], [0.43, 0.53], [0.645, 0.725], [0.85, 0.97]];
  var STOP = [0.245, 0.48, 0.685, 0.91];
  // what rides over each turn: from (old scene) -> to (new scene), in scene percent
  var FLY = [null, { a: [93, 52], b: [14.6, 72.4], c: 'ball' }, { a: [57.1, 45.6], b: [9, 58], c: 'ring' }, { a: [88, 44], b: [11, 66], c: 'frame' }];

  function textPage(it) {
    return '<div class="lf-text"><h3>' + it.h + '</h3>' + it.p + '<p class="lf-note" id="lf-note-' + it.k + '" aria-live="polite"></p></div>';
  }
  function scenePage(it) {
    return '<div class="lf-scene" data-s="' + it.k + '">' + it.scene + '</div>'
      + (it.toy ? '<button type="button" class="lf-toy" data-toy="' + it.k + '" aria-describedby="lf-note-' + it.k + '">' + it.toy + '</button>'
               : '<p class="lf-toy lf-hint" id="lf-hint-film">put the frames in order</p>');
  }

  function mount(section, opts) {
    opts = opts || {};
    if (!section || !window.FA || !FA.Reel) return null;
    var host = section.querySelector('#lifeBook'), head = section.querySelector('.shead');
    if (!host) return null;
    var reduce = !!opts.reduce;
    var flat = reduce || window.innerHeight < 520 || window.innerWidth < 330;
    var track, pin, stage, book, leaves = [], faces = [], fly = null, hud = null, mode = '';
    var P = 0, seen = true;

    // ---------- build ----------
    function build() {
      var narrow = window.innerWidth < 900;
      mode = flat ? 'flat' : narrow ? 'pad' : 'book';
      host.innerHTML = '';
      track = document.createElement('div'); track.className = 'lf lf-m-' + mode;
      if (flat) {
        track.innerHTML = FORK + ITEMS.map(function (it) { return '<div class="lf-spread lf-' + it.k + '">' + textPage(it) + '<div class="lf-sc">' + scenePage(it) + '</div></div>'; }).join('');
        host.appendChild(track);
        wire();
        ITEMS.forEach(function (it, i) { draw(i, 1); });
        return;
      }
      pin = document.createElement('div'); pin.className = 'lf-pin';
      if (head) { hud = document.createElement('div'); hud.className = 'lf-hud wrap'; hud.appendChild(head); pin.appendChild(hud); }
      stage = document.createElement('div'); stage.className = 'lf-stage';
      book = document.createElement('div'); book.className = 'lf-book';
      var html = '<div class="lf-board lf-left" aria-hidden="true"></div><div class="lf-board lf-right" aria-hidden="true"></div><div class="lf-block" aria-hidden="true"></div>';
      // leaves: [front, back]
      var L = [];
      if (mode === 'book') {
        L.push([COVER, textPage(ITEMS[0])]);
        for (var i = 0; i < 4; i++) L.push([scenePage(ITEMS[i]), i < 3 ? textPage(ITEMS[i + 1]) : '']);
      } else {
        L.push([COVER, '']);
        for (var j = 0; j < 4; j++) L.push([textPage(ITEMS[j]) + scenePage(ITEMS[j]), '']);
      }
      L.forEach(function (f, i) {
        html += '<div class="lf-leaf" data-i="' + i + '"><div class="lf-face lf-front' + (i ? '' : ' lf-cover') + '">' + f[0] + '</div>'
          + '<div class="lf-face lf-back' + (i ? '' : ' lf-inside') + '">' + f[1] + '</div></div>';
      });
      html += '<div class="lf-fly" aria-hidden="true"><i class="ball"></i><i class="dart"></i><i class="ring"></i><i class="spool"></i><i class="frame"></i><i class="scr"></i></div>';
      book.innerHTML = FORK + html;
      stage.appendChild(book); pin.appendChild(stage);
      track.appendChild(pin); host.appendChild(track);
      leaves = [].slice.call(book.querySelectorAll('.lf-leaf'));
      faces = leaves.map(function (l) { return { f: l.querySelector('.lf-front'), b: l.querySelector('.lf-back') }; });
      fly = book.querySelector('.lf-fly');
      section.classList.add('lf-on');
      host.removeAttribute('data-port'); track.setAttribute('data-port', 'life'); track.setAttribute('data-port-x', '.lf-hud h2'); track.setAttribute('data-port-y', '.lf-hud h2');
      wire();
      size();
    }

    // ---------- sizes (on layout only) ----------
    var pw = 0, ph = 0, sceneBox = null;
    function size() {
      if (flat) return;
      var W = window.innerWidth, H = window.innerHeight;
      track.style.height = Math.round(H * (mode === 'book' ? 7.2 : 7.8)) + 'px';
      var top = hud ? hud.offsetHeight + 70 : 90;
      if (mode === 'book') { pw = Math.min(540, (W - 140) / 2); ph = Math.min(pw * 1.28, (H - top - 40) / 0.96); pw = Math.min(pw, ph / 1.2); }
      // one page at a time: a phone gets a tall page, a tablet a wider one, so neither is a long empty strip
      else { var wide = W >= 700; pw = Math.min(W - 36, wide ? 600 : 460); ph = Math.min(pw * (wide ? 1.2 : 1.62), (H - top - 30) / 0.92); }
      book.style.width = (mode === 'book' ? pw * 2 : pw) + 'px'; book.style.height = ph + 'px';
      book.style.setProperty('--pw', pw + 'px'); book.style.setProperty('--ph', ph + 'px');
      stage.style.paddingTop = top + 'px';
      // where the scene sits on its page, so the riders line up with it
      var pg = leaves[leaves.length - 1], sc = pg.querySelector('.lf-scene'), x = 0, y = 0, e = sc;
      while (e && e !== pg) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      sceneBox = { x: x + (mode === 'book' ? pw : 0), y: y, w: sc.offsetWidth, h: sc.offsetHeight };
      frame();
    }

    // ---------- the toys and the scroll-drawn states ----------
    var S = {};
    function wire() {
      var root = track;
      // football
      var pitch = root.querySelector('[data-s="madrid"]');
      if (pitch) {
        var plan = {}, ink = {}, len = {};
        pitch.querySelectorAll('.plan path').forEach(function (p) { plan[p.getAttribute('data-k')] = p; });
        pitch.querySelectorAll('.inked path').forEach(function (p) { var k = p.getAttribute('data-k'); p.setAttribute('d', plan[k].getAttribute('d')); ink[k] = p; len[k] = p.getTotalLength ? p.getTotalLength() : 100; });
        var pl = {}; pitch.querySelectorAll('.pl').forEach(function (c) { pl[c.getAttribute('data-p')] = c; });
        var ball = pitch.querySelector('.ball');
        var home = { A: [40, 120], B: [132, 40], C: [170, 124] };
        S.madrid = { el: pitch, note: root.querySelector('#lf-note-madrid'), draw: function (t) {
          var w = [620, 760, 640, 360], tot = 2380, at = t * tot, parts = [];
          for (var i = 0, acc = 0; i < 4; i++) { parts.push(ease(clamp((at - acc) / w[i], 0, 1))); acc += w[i]; }
          function d(k, v) { ink[k].style.strokeDasharray = len[k]; ink[k].style.strokeDashoffset = (len[k] * (1 - v)).toFixed(1); }
          function mv(el, k, v) { var q = plan[k].getPointAtLength(len[k] * v); el.setAttribute('cx', q.x.toFixed(1)); el.setAttribute('cy', q.y.toFixed(1)); }
          d('P1', parts[0]); d('R1', parts[1]); d('R2', parts[1]); d('P2', parts[2]); d('P3', parts[3]);
          pl.A.setAttribute('cx', home.A[0]); pl.A.setAttribute('cy', home.A[1]);
          if (parts[1] > 0) { mv(pl.B, 'R1', parts[1]); mv(pl.C, 'R2', parts[1]); } else { pl.B.setAttribute('cx', home.B[0]); pl.B.setAttribute('cy', home.B[1]); pl.C.setAttribute('cx', home.C[0]); pl.C.setAttribute('cy', home.C[1]); }
          var k = parts[3] > 0 ? 'P3' : parts[2] > 0 ? 'P2' : parts[1] > 0 ? 'R1' : 'P1';
          mv(ball, k, k === 'P3' ? parts[3] : k === 'P2' ? parts[2] : k === 'R1' ? parts[1] : parts[0]);
          pitch.style.setProperty('--fin', sm(seg(t, 0.9, 1)).toFixed(3));
          pitch.classList.toggle('scored', t >= 0.985);
          S.madrid.note.textContent = t >= 0.985 ? 'Three passes, end to end. The 7 finishes it.' : '';
        } };
      }
      // recon
      var map = root.querySelector('[data-s="val"]');
      if (map) {
        var dart = map.querySelector('.dart'), ring = map.querySelector('.ring'), marksG = map.querySelector('.marks');
        var dl = dart.getTotalLength ? dart.getTotalLength() : 160, spots = [SPOTS[1], SPOTS[2], SPOTS[4]];
        function lay() {
          marksG.innerHTML = '';
          spots.forEach(function (s) { var g = document.createElementNS(NS, 'path'); g.setAttribute('d', 'M' + s[0] + ' ' + (s[1] - 6) + 'l6 6l-6 6l-6 -6z'); g.setAttribute('class', 'mk'); g._d = Math.hypot(s[0] - 150, s[1] - 84); marksG.appendChild(g); });
        }
        lay();
        S.val = { el: map, note: root.querySelector('#lf-note-val'), draw: function (t) {
          var a = ease(seg(t, 0, 0.38)), b = seg(t, 0.38, 0.82);
          dart.style.strokeDasharray = dl; dart.style.strokeDashoffset = (dl * (1 - a)).toFixed(1);
          var r = 150 * ease(b); ring.setAttribute('r', r.toFixed(1)); ring.style.opacity = b > 0 ? (0.9 * (1 - b * 0.7)).toFixed(2) : 0;
          [].forEach.call(marksG.children, function (m) { m.classList.toggle('on', b > 0 && r >= m._d); });
          var n = spots.length;
          S.val.note.textContent = t >= 0.9 ? n + ' spotted. Now the team knows where to go.' : '';
          map.classList.toggle('called', t >= 0.9);
        }, reroll: function () {
          var pool = SPOTS.slice(); spots = []; var n = 2 + Math.floor(Math.random() * 2);
          while (spots.length < n) spots.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
          lay();
        } };
      }
      // films
      var film = root.querySelector('[data-s="film"]');
      if (film) {
        var reel = film.querySelector('.lf-reel'), roll = film.querySelector('.lf-roll'), spin = film.querySelector('.lf-spin');
        var note = root.querySelector('#lf-note-film'), hint = root.querySelector('#lf-hint-film');
        var order = [2, 0, 4, 1, 3], picked = null;
        var frames = [0, 1, 2, 3, 4].map(function (i) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'lf-frame'; b.setAttribute('aria-pressed', 'false');
          b.innerHTML = '<span class="lf-fn" aria-hidden="true">' + (i + 1) + '</span><svg viewBox="' + (i * 60) + ' 0 60 110" aria-hidden="true"><use href="#lfFork"/></svg>';
          b.addEventListener('click', function () { pick(i); });
          return b;
        });
        function labels() { frames.forEach(function (b, i) { b.setAttribute('aria-label', 'Frame ' + (i + 1) + ', in position ' + (order.indexOf(i) + 1)); }); }
        function place() { order.forEach(function (i) { reel.appendChild(frames[i]); }); labels(); }
        function solved() { return order.every(function (v, i) { return v === i; }); }
        function pick(i) {
          if (reel.classList.contains('solved')) return;
          if (picked === null) { picked = i; frames[i].setAttribute('aria-pressed', 'true'); note.textContent = 'Frame ' + (i + 1) + ' picked. Pick another to swap.'; return; }
          if (picked === i) { frames[i].setAttribute('aria-pressed', 'false'); picked = null; note.textContent = ''; return; }
          var a = order.indexOf(picked), b = order.indexOf(i); order[a] = i; order[b] = picked;
          frames[picked].setAttribute('aria-pressed', 'false');
          var was = picked; picked = null; place();
          if (solved()) {
            reel.classList.add('solved'); film.classList.add('solved');
            hint.innerHTML = '<button type="button" class="lf-again">scramble them again</button>';
            var again = hint.querySelector('.lf-again'); again.addEventListener('click', scramble); again.focus({ preventScroll: true });
            note.textContent = 'In order. Now count the prongs.';
          } else { frames[i].focus({ preventScroll: true }); note.textContent = 'Swapped frames ' + (was + 1) + ' and ' + (i + 1) + '.'; }
        }
        function scramble() {
          do { order.sort(function () { return Math.random() - 0.5; }); } while (solved());
          reel.classList.remove('solved'); film.classList.remove('solved'); hint.textContent = 'put the frames in order'; note.textContent = '';
          place(); frames[order[0]].focus({ preventScroll: true });
        }
        place();
        S.film = { el: film, draw: function (t) {
          var u = ease(t);
          roll.style.clipPath = 'inset(-12% ' + ((1 - u) * 100).toFixed(1) + '% -12% 0)';
          spin.style.transform = 'rotate(' + (u * 900).toFixed(0) + 'deg)';
        } };
      }
      // the home lab, drawn (nothing here touches a network)
      var lab = root.querySelector('[data-s="lab"]');
      if (lab) {
        var tail = lab.querySelector('.tail'), stream = lab.querySelector('.stream'), pkt = lab.querySelector('.pkt');
        var tl = tail.getTotalLength ? tail.getTotalLength() : 200, sl = stream.getTotalLength ? stream.getTotalLength() : 200;
        var labNote = root.querySelector('#lf-note-lab');
        S.lab = { el: lab, note: labNote, draw: function (t, noOpen) {
          var a = ease(seg(t, 0, 0.34)), w = seg(t, 0.36, 0.44), s = ease(seg(t, 0.46, 0.7)), x = noOpen ? 0 : io(seg(t, 0.76, 1));
          var q = tail.getPointAtLength(tl * a); pkt.setAttribute('transform', 'translate(' + q.x.toFixed(1) + ',' + q.y.toFixed(1) + ')');
          pkt.style.opacity = a > 0 && w < 1 ? 1 : 0;
          lab.classList.toggle('awake', w > 0.5);
          stream.style.strokeDasharray = sl; stream.style.strokeDashoffset = (sl * (1 - s)).toFixed(1);
          lab.style.setProperty('--ex', x.toFixed(3));
          lab.classList.toggle('open', x > 0.5);
          labNote.textContent = s >= 1 ? 'Only a drawing. At home, the magic packet is six FF bytes, then the PC\'s MAC address sixteen times; the PC wakes and Sunshine streams its desktop to the phone.' : '';
        } };
      }
      // the toys play their own scene over a few seconds; the next scroll movement hands it back to the scroll
      root.querySelectorAll('.lf-toy[data-toy]').forEach(function (b) {
        b.addEventListener('click', function () { playToy(b.getAttribute('data-toy')); });
      });
    }
    var toyTok = 0, toyOn = null;
    function playToy(k) {
      var sc = S[k]; if (!sc) return;
      var my = ++toyTok; toyOn = k;
      if (k === 'val') sc.reroll();
      var dur = { madrid: 2400, val: 1900, lab: 2700 }[k] || 2000, end = k === 'lab' ? 0.72 : 1;
      if (reduce) { sc.draw(end, true); return; }
      var t0 = performance.now();
      (function tick(now) {
        if (my !== toyTok) return;
        var t = Math.min(1, (now - t0) / dur);
        sc.draw(t * end, true);
        if (t < 1) requestAnimationFrame(tick);
      })(t0);
    }
    function draw(i, t) { var sc = S[ITEMS[i].k]; if (sc) sc.draw(t); }

    // ---------- a frame ----------
    var lastSpread = -1, lastT = [-1, -1, -1, -1];
    function frame() {
      if (flat || !book) return;
      var p = P, book2 = mode === 'book';
      var q = TURN.map(function (r) { return io(seg(p, r[0], r[1])); });
      q.push(0);
      // the book: lying flat and closed, lifted toward you, then open
      var lift = io(seg(p, 0, 0.07));
      var tilt = book2 ? 62 - 30 * lift : 58 - 36 * lift;
      var slide = book2 ? -pw / 2 * (1 - q[0]) : 0;
      var drop = (1 - lift) * 90;
      book.style.transform = 'translate3d(' + slide.toFixed(1) + 'px,' + drop.toFixed(1) + 'px,0) rotateX(' + tilt.toFixed(2) + 'deg)';
      // the leaves
      var spread = 0;
      leaves.forEach(function (l, i) {
        var a = q[i] * 180, turned = q[i] >= 0.5; if (turned) spread = i + 1;
        var z = turned ? i * 0.7 : (leaves.length - i) * 0.7;
        if (q[i] > 0 && q[i] < 1) z += 3;
        l.style.transform = 'translateZ(' + z.toFixed(1) + 'px) ' + (book2 ? 'rotateY(' + (-a).toFixed(2) + 'deg)' : 'rotateX(' + a.toFixed(2) + 'deg)');
        // a page bends a little while it is in the air
        l.style.setProperty('--bend', Math.sin(q[i] * Math.PI).toFixed(3));
        // the scene on its front stands as the leaf before it lands, and folds as it turns away
        var up = i === 0 ? 0 : sm(seg(q[i - 1], 0.5, 0.92)) * (1 - sm(seg(q[i], 0, 0.32)));
        faces[i].f.style.setProperty('--up', up.toFixed(3));
        faces[i].f.style.visibility = q[i] >= 0.5 ? 'hidden' : '';
        faces[i].b.style.visibility = q[i] < 0.5 ? 'hidden' : '';
      });
      // only the open pages take focus and clicks; leaves deep in either stack are not drawn at all
      if (spread !== lastSpread) {
        lastSpread = spread;
        leaves.forEach(function (l, i) {
          l.style.pointerEvents = (i === spread || (book2 && i === spread - 1)) ? '' : 'none';
          l.style.display = (i >= spread - 2 && i <= spread + 1) ? '' : 'none';
          var fOpen = i === spread, bOpen = book2 && i === spread - 1;
          faces[i].f.inert = !fOpen; faces[i].b.inert = !bOpen;
          if (fOpen) faces[i].f.removeAttribute('aria-hidden'); else faces[i].f.setAttribute('aria-hidden', 'true');
          if (bOpen) faces[i].b.removeAttribute('aria-hidden'); else faces[i].b.setAttribute('aria-hidden', 'true');
        });
      }
      // the scenes draw themselves while their spread is open
      for (var k = 0; k < 4; k++) {
        var t = seg(p, PLAY[k][0], PLAY[k][1]);
        if (t !== lastT[k]) { lastT[k] = t; if (toyOn === ITEMS[k].k) { toyOn = null; toyTok++; } draw(k, t); }
      }
      // the rider over each turn
      var ride = -1;
      for (var j = 1; j < 4; j++) if (q[j] > 0 && q[j] < 1) ride = j;
      if (ride < 0 || !sceneBox) fly.style.visibility = 'hidden';
      else {
        var f = FLY[ride], t2 = q[ride], u = io(t2);
        var x = sceneBox.x + sceneBox.w * (f.a[0] + (f.b[0] - f.a[0]) * u) / 100, y = sceneBox.y + sceneBox.h * (f.a[1] + (f.b[1] - f.a[1]) * u) / 100;
        var hz = Math.sin(Math.PI * t2) * Math.min(220, pw * 0.5) + 6;
        fly.style.visibility = '';
        fly.className = 'lf-fly c-' + f.c + (t2 > 0.5 ? ' late' : '');
        fly.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,' + hz.toFixed(1) + 'px) rotateX(' + (-tilt).toFixed(1) + 'deg)';
      }
    }

    // ---------- scroll ----------
    build();
    var reel = null;
    function hook() {
      if (reel) { reel.remove(); reel = null; }
      if (flat) return;
      reel = FA.Reel.add(track, { start: [0, 0], end: [1, 1], update: function (p) { P = p; frame(); } });
    }
    hook();
    var lastW = window.innerWidth;
    window.addEventListener('resize', function () {
      var w = window.innerWidth;
      var want = flat ? 'flat' : w < 900 ? 'pad' : 'book';
      if (want !== mode) { if (hud && head) { section.querySelector('.wrap').insertBefore(head, host); } section.classList.remove('lf-on'); lastSpread = -1; lastT = [-1, -1, -1, -1]; build(); hook(); }
      else if (Math.abs(w - lastW) > 2 || !flat) { size(); if (reel) reel.refresh(); }
      lastW = w;
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { size(); if (reel) reel.refresh(); });

    function scrollToStop(i) {
      if (flat || !track) { var el = track.querySelectorAll('.lf-spread')[i]; if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); return; }
      var r = track.getBoundingClientRect(), top = r.top + window.scrollY, range = track.offsetHeight - window.innerHeight;
      var y = Math.round(top + STOP[i] * range);
      if (opts.go) opts.go(y); else window.scrollTo({ top: y, behavior: 'smooth' });
    }
    return {
      track: track,
      showMadrid: function () {
        scrollToStop(0);
        setTimeout(function () { var b = track.querySelector('[data-toy="madrid"]'); if (b) { b.focus({ preventScroll: true }); playToy('madrid'); } }, reduce ? 50 : 1300);
      }
    };
  }

  window.FA = window.FA || {};
  window.FA.Life = { mount: mount };
})();
