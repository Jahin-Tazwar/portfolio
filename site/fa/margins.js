/* Field Alive: "Off the clock" as a notebook page. Three pencil sketches sit in the margin, each next
   to the thing it is about, and each one inks in when you play with it. FA.Margins.mount(host, opts). */
(function () {
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  var PITCH =
    '<svg class="mg-svg" viewBox="0 0 280 180" aria-hidden="true">'
    + '<g class="pen">'
    + '<rect x="6" y="6" width="268" height="168" rx="2"/><path d="M6 60A30 30 0 0 1 6 120"/>'
    + '<rect x="214" y="40" width="60" height="100"/><rect x="252" y="68" width="22" height="44"/>'
    + '<path d="M214 72A26 26 0 0 0 214 108"/><rect x="274" y="76" width="6" height="28" class="goal"/>'
    + '<path class="x" d="M176 66l8 8m0-8l-8 8M221 116l8 8m0-8l-8 8M199 90l7 7m0-7l-7 7"/>'
    + '</g>'
    + '<g class="plan">'
    + '<path id="mgP1" d="M40 120L128 42"/><path id="mgR1" d="M132 40L198 34"/><path id="mgR2" d="M170 124Q214 120 236 98"/>'
    + '<path id="mgP2" d="M200 34Q238 40 238 90"/><path id="mgP3" d="M240 94L277 88"/>'
    + '</g>'
    + '<g class="inked"><path data-k="P1" class="pass"/><path data-k="R1" class="run"/><path data-k="R2" class="run"/><path data-k="P2" class="pass"/><path data-k="P3" class="pass"/></g>'
    + '<circle class="pl" id="mgA" cx="40" cy="120" r="5.5"/><circle class="pl" id="mgB" cx="132" cy="40" r="5.5"/><circle class="pl" id="mgC" cx="170" cy="124" r="5.5"/>'
    + '<circle class="ball" id="mgBall" cx="40" cy="120" r="3"/>'
    + '<g class="seven"><circle cx="252" cy="120" r="10"/><text x="252" y="124.5">7</text></g>'
    + '</svg>';

  var MAP =
    '<svg class="mg-svg" viewBox="0 0 260 190" aria-hidden="true">'
    + '<g class="pen">'
    + '<path d="M10 180L10 60L70 60L70 10L250 10L250 120L180 120L180 180Z"/>'
    + '<rect x="120" y="50" width="22" height="22"/><rect x="196" y="28" width="16" height="26"/><rect x="58" y="112" width="30" height="16"/>'
    + '<rect class="site" x="158" y="62" width="74" height="50"/><text class="lbl" x="195" y="93">A</text>'
    + '<path class="me" d="M30 158l7 12h-14z"/>'
    + '</g>'
    + '<path class="dart" d="M30 160Q70 60 150 84"/>'
    + '<circle class="ring" cx="150" cy="84" r="150"/>'
    + '<g class="marks"></g>'
    + '<path class="call" d="M36 150Q110 150 176 104"/>'
    + '</svg>';

  // the home lab, as a drawing: a phone away from home reaches the house over Tailscale, wakes the PC, and the
  // PC streams back. It only animates the sketch; nothing here touches a network.
  var LAB =
    '<svg class="mg-svg" viewBox="0 0 280 190" aria-hidden="true">'
    + '<g class="pen">'
    + '<path d="M140 74L206 26L272 74V178H140Z"/>'
    + '<rect class="ph-body" x="22" y="112" width="26" height="44" rx="4"/>'
    + '<path d="M198 131h66M202 131v47M260 131v47M230 120v11M222 131h16"/>'
    + '<rect x="204" y="86" width="52" height="34" rx="2"/>'
    + '<g class="old"><rect x="150" y="150" width="13" height="24" rx="2.5"/><rect x="167" y="150" width="13" height="24" rx="2.5"/><rect x="184" y="150" width="13" height="24" rx="2.5"/>'
    + '<path d="M152.5 168l3-4.5 2.2 2.8 1.6-1.6 2.2 3.3zM169.5 168l3-4.5 2.2 2.8 1.6-1.6 2.2 3.3zM186.5 168l3-4.5 2.2 2.8 1.6-1.6 2.2 3.3z"/></g>'
    + '</g>'
    + '<g class="plan"><path id="mgTail" d="M35 110C62 40 116 44 140 98"/><path id="mgLan" d="M140 98L204 104"/></g>'
    + '<text class="lbl" x="86" y="40">tailnet</text>'
    + '<text class="lbl lbl-old" x="173" y="145">photo cloud</text>'
    + '<text class="zz" x="262" y="82">z z</text>'
    + '<rect class="scr" x="207" y="89" width="46" height="28" rx="1"/>'
    + '<rect class="ph-scr" x="25" y="117" width="20" height="32" rx="1.5"/>'
    + '<path class="stream" d="M206 112L146 106C112 62 66 60 40 112"/>'
    + '<g class="pkt"><rect x="-10" y="-6.5" width="20" height="13" rx="2"/><text x="0" y="3">FF</text></g>'
    + '</svg>';

  // an impossible fork, cut into five frames
  var FORK =
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><g id="mgFork" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">'
    + '<path d="M20 8H280M20 102H280M280 8V102M250 43V67M20 43H250M20 67H250M20 32H150M20 78H150"/>'
    + '<ellipse cx="20" cy="20" rx="5" ry="12"/><ellipse cx="20" cy="55" rx="5" ry="12"/><ellipse cx="20" cy="90" rx="5" ry="12"/>'
    + '</g></svg>';

  var SPOTS = [[204, 26], [130, 96], [224, 98], [96, 38], [158, 150], [236, 60], [104, 80]];

  function mount(host, opts) {
    opts = opts || {};
    var reduce = !!opts.reduce;
    host.innerHTML = FORK
      + '<div class="mg-page">'
      + row('madrid', '<button type="button" class="mg-doodle" id="mgPitch" aria-describedby="mgMadridNote">' + PITCH + '<span class="mg-hint">play the counter</span></button>',
          'Real Madrid', 'Madridista, a Ronaldo guy. The part of the week that is not a problem to solve.')
      + row('val', '<button type="button" class="mg-doodle" id="mgMap" aria-describedby="mgValNote">' + MAP + '<span class="mg-hint">throw recon</span></button>',
          'Valorant, Initiator main', 'The role that reads the round and sets up the team. Not an accident that it is the one I play.')
      + row('film', '<div class="mg-reel" role="group" aria-label="Five film frames, out of order. Pick two frames to swap them." id="mgReel"></div><span class="mg-hint" id="mgReelHint">put the frames in order</span>',
          'Mind-benders', 'The ones you reassemble afterward. Same pull as opening a system to see how it runs.')
      + row('lab', '<button type="button" class="mg-doodle" id="mgLab" aria-describedby="mgLabNote">' + LAB + '<span class="mg-hint">trace a wake-up</span></button>',
          'Rabbit holes', '<ul class="mg-list">'
          + '<li><b>A photo cloud</b> of my own, Google Photos style, running on old Android phones.</li>'
          + '<li><b>A home lab</b> for reaching my PC from anywhere: Tailscale, Wake&#8209;on&#8209;LAN and Sunshine.</li>'
          + '<li><b>Everyday tech</b>, opened up to see how it works underneath.</li></ul>')
      + '</div>';

    function row(k, doodle, h, p) {
      var notes = { madrid: 'mgMadridNote', val: 'mgValNote', film: 'mgFilmNote', lab: 'mgLabNote' };
      return '<div class="mg-row mg-' + k + '"><div class="mg-margin">' + doodle + '</div>'
        + '<div class="mg-text"><h3>' + h + '</h3>' + (p.charAt(0) === '<' ? p : '<p>' + p + '</p>') + '<p class="mg-note" id="' + notes[k] + '" aria-live="polite"></p></div></div>';
    }

    // ---------- football: a counter you set off ----------
    var pitch = host.querySelector('#mgPitch'), madNote = host.querySelector('#mgMadridNote');
    var plan = {}; ['P1', 'R1', 'R2', 'P2', 'P3'].forEach(function (k) { plan[k] = pitch.querySelector('#mg' + k); });
    var ink = {}; pitch.querySelectorAll('.inked path').forEach(function (p) { var k = p.getAttribute('data-k'); p.setAttribute('d', plan[k].getAttribute('d')); ink[k] = p; });
    var len = {}; Object.keys(ink).forEach(function (k) { len[k] = ink[k].getTotalLength ? ink[k].getTotalLength() : 100; });
    var A = pitch.querySelector('#mgA'), B = pitch.querySelector('#mgB'), C = pitch.querySelector('#mgC'), ball = pitch.querySelector('#mgBall');
    var steps = [
      { d: 620, run: function (t) { draw('P1', t); move(ball, 'P1', t); } },
      { d: 760, run: function (t) { draw('R1', t); draw('R2', t); move(B, 'R1', t); move(ball, 'R1', t); move(C, 'R2', t); } },
      { d: 640, run: function (t) { draw('P2', t); move(ball, 'P2', t); } },
      { d: 360, run: function (t) { draw('P3', t); move(ball, 'P3', t); } }
    ];
    function draw(k, t) { ink[k].style.strokeDasharray = len[k]; ink[k].style.strokeDashoffset = (len[k] * (1 - t)).toFixed(1); }
    function move(el, k, t) { var p = plan[k].getPointAtLength(len[k] * t); el.setAttribute('cx', p.x.toFixed(1)); el.setAttribute('cy', p.y.toFixed(1)); }
    function resetPitch() {
      Object.keys(ink).forEach(function (k) { draw(k, 0); });
      [[A, 40, 120], [B, 132, 40], [C, 170, 124], [ball, 40, 120]].forEach(function (q) { q[0].setAttribute('cx', q[1]); q[0].setAttribute('cy', q[2]); });
      pitch.classList.remove('done');
    }
    var pitchTok = 0;
    function playPitch() {
      var my = ++pitchTok; resetPitch(); pitch.classList.add('playing'); madNote.textContent = '';
      if (reduce) { steps.forEach(function (s) { s.run(1); }); endPitch(); return; }
      var i = 0, t0 = performance.now();
      (function tick(now) {
        if (my !== pitchTok) return;
        var s = steps[i], t = Math.min(1, (now - t0) / s.d);
        s.run(ease(t));
        if (t >= 1) { i++; t0 = now; if (i >= steps.length) { endPitch(); return; } }
        requestAnimationFrame(tick);
      })(t0);
    }
    function endPitch() { pitch.classList.remove('playing'); pitch.classList.add('done'); madNote.textContent = 'Three passes, end to end. The 7 finishes it.'; }
    resetPitch();
    pitch.addEventListener('click', playPitch);

    // ---------- Initiator: recon shows the team what is there ----------
    var map = host.querySelector('#mgMap'), marksG = map.querySelector('.marks'), valNote = host.querySelector('#mgValNote');
    var NS = 'http://www.w3.org/2000/svg', mapTok = 0;
    function throwRecon() {
      var my = ++mapTok;
      map.classList.remove('thrown', 'scanned'); marksG.innerHTML = ''; valNote.textContent = '';
      var pool = SPOTS.slice(), pick = [];
      var n = 2 + Math.floor(Math.random() * 2);
      while (pick.length < n) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      pick.forEach(function (s) {
        var d = Math.hypot(s[0] - 150, s[1] - 84), g = document.createElementNS(NS, 'path');
        g.setAttribute('d', 'M' + s[0] + ' ' + (s[1] - 6) + 'l6 6l-6 6l-6 -6z');
        g.setAttribute('class', 'mk'); g.style.transitionDelay = reduce ? '0s' : (0.55 + d / 150 * 0.9).toFixed(2) + 's';
        marksG.appendChild(g);
      });
      void map.getBoundingClientRect();
      map.classList.add('thrown');
      setTimeout(function () {
        if (my !== mapTok) return;
        map.classList.add('scanned');
        valNote.textContent = n + ' spotted. Now the team knows where to go.';
      }, reduce ? 0 : 1700);
    }
    map.addEventListener('click', throwRecon);

    // ---------- rabbit holes: how waking the PC from away works, drawn (no real network) ----------
    var lab = host.querySelector('#mgLab'), labNote = host.querySelector('#mgLabNote'), pkt = lab.querySelector('.pkt');
    var tail = lab.querySelector('#mgTail'), lan = lab.querySelector('#mgLan'), stream = lab.querySelector('.stream');
    var tl = tail.getTotalLength(), ll = lan.getTotalLength(), sl = stream.getTotalLength(), labTok = 0;
    function along(path, l, t) { var q = path.getPointAtLength(l * t); pkt.setAttribute('transform', 'translate(' + q.x.toFixed(1) + ',' + q.y.toFixed(1) + ')'); }
    function drawStream(t) { stream.style.strokeDasharray = sl; stream.style.strokeDashoffset = (sl * (1 - t)).toFixed(1); }
    function resetLab() { lab.classList.remove('sent', 'awake', 'streaming'); drawStream(0); along(tail, tl, 0); }
    function endLab() {
      lab.classList.add('awake', 'streaming'); drawStream(1);
      labNote.textContent = 'Only a drawing. At home, the magic packet is six FF bytes, then the PC\'s MAC address sixteen times; the PC wakes and Sunshine streams its desktop to the phone.';
    }
    function playLab() {
      var my = ++labTok; resetLab(); labNote.textContent = '';
      void lab.getBoundingClientRect(); lab.classList.add('sent');
      if (reduce) { endLab(); return; }
      var parts = [
        { d: 900, run: function (t) { along(tail, tl, t); } },
        { d: 420, run: function (t) { along(lan, ll, t); } },
        { d: 520, run: function (t) { if (t > 0) lab.classList.add('awake'); } },
        { d: 820, run: function (t) { drawStream(t); } }
      ];
      var i = 0, t0 = performance.now();
      (function tick(now) {
        if (my !== labTok) return;
        var s = parts[i], t = Math.min(1, (now - t0) / s.d);
        s.run(ease(t));
        if (t >= 1) { i++; t0 = now; if (i >= parts.length) { endLab(); return; } }
        requestAnimationFrame(tick);
      })(t0);
    }
    resetLab();
    lab.addEventListener('click', playLab);

    // ---------- films: frames out of order ----------
    var reel = host.querySelector('#mgReel'), filmNote = host.querySelector('#mgFilmNote'), reelHint = host.querySelector('#mgReelHint');
    var order = [2, 0, 4, 1, 3], picked = null;
    var frames = [0, 1, 2, 3, 4].map(function (i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'mg-frame';
      b.setAttribute('data-f', i); b.setAttribute('aria-pressed', 'false');
      b.innerHTML = '<span class="mg-fn" aria-hidden="true">' + (i + 1) + '</span><svg viewBox="' + (i * 60) + ' 0 60 110" aria-hidden="true"><use href="#mgFork"/></svg>';
      b.addEventListener('click', function () { pick(i); });
      return b;
    });
    function label() {
      frames.forEach(function (b, i) { b.setAttribute('aria-label', 'Frame ' + (i + 1) + ', in position ' + (order.indexOf(i) + 1)); });
    }
    function layout() { order.forEach(function (i) { reel.appendChild(frames[i]); }); label(); }
    function solved() { return order.every(function (v, i) { return v === i; }); }
    function pick(i) {
      if (reel.classList.contains('solved')) return;
      if (picked === null) { picked = i; frames[i].setAttribute('aria-pressed', 'true'); filmNote.textContent = 'Frame ' + (i + 1) + ' picked. Pick another to swap.'; return; }
      if (picked === i) { frames[i].setAttribute('aria-pressed', 'false'); picked = null; filmNote.textContent = ''; return; }
      var a = order.indexOf(picked), b = order.indexOf(i); order[a] = i; order[b] = picked;
      frames[picked].setAttribute('aria-pressed', 'false');
      var was = picked; picked = null; layout();
      if (solved()) {
        reel.classList.add('solved'); reelHint.innerHTML = '<button type="button" class="mg-again">scramble them again</button>';
        var again = reelHint.querySelector('.mg-again');
        again.addEventListener('click', scramble); again.focus();
        filmNote.textContent = 'In order. Now count the prongs.';
      } else { frames[i].focus(); filmNote.textContent = 'Swapped frames ' + (was + 1) + ' and ' + (i + 1) + '.'; }
    }
    function scramble() {
      do { order.sort(function () { return Math.random() - 0.5; }); } while (solved());
      reel.classList.remove('solved'); reelHint.textContent = 'put the frames in order'; filmNote.textContent = '';
      layout(); frames[order[0]].focus();
    }
    layout();

    return { playMadrid: function () { playPitch(); }, pitch: pitch };
  }

  window.FA = window.FA || {};
  window.FA.Margins = { mount: mount };
})();
