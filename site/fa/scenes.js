/* Field Alive: scroll scenes that belong to no single module. Each is a stretch of scroll (fa/reel.js), so
   it plays as far as you have scrolled and runs backwards when you scroll back. Mounted once the page's own
   script has built its sections (DOMContentLoaded comes after it).
     Work          each flagship close-up is set down on the bench as it arrives, from a slight tilt
     Off the clock the notebook is picked up off the desk as it comes up the page, and laid back as it goes
     Say hello     the shell's scrollback fills in as you come down to it: the whole visit, as history
   Reduced motion: final states, nothing moves. */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sm(t) { return t * t * (3 - 2 * t); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  // ---------- Work: set down on the bench ----------
  function setDown() {
    document.querySelectorAll('.spec .sp-grid').forEach(function (g) {
      var last = '';
      FA.Reel.add(g, { start: [0, 1], end: [0, 0.42], update: function (p) {
        var e = 1 - sm(p), t = e > 0.001 ? 'perspective(1600px) translateY(' + (e * 46).toFixed(1) + 'px) rotateX(' + (e * 9).toFixed(2) + 'deg) scale(' + (1 - e * 0.035).toFixed(4) + ')' : '';
        if (t !== last) { last = t; g.style.transform = t; g.style.opacity = e > 0.001 ? (1 - e * 0.5).toFixed(3) : ''; }
      } });
    });
  }

  // ---------- Off the clock: picked up off the desk ----------
  function notebook() {
    var m = document.getElementById('margins'); if (!m) return;
    var last = '', pIn = 1, pOut = 0;
    function paint() {
      var e1 = 1 - sm(pIn), e2 = sm(pOut), t = '', o = '';
      // coming up the page the sheet lies back on the desk, its top edge held: it stands up as you reach it
      if (e1 > 0.001) { t = 'perspective(1500px) rotateX(' + (e1 * 30).toFixed(2) + 'deg) translateY(' + (e1 * 30).toFixed(1) + 'px)'; o = '50% 0'; }
      // as the last of it goes up off the screen it is laid back down, its bottom edge held
      else if (e2 > 0.001) { t = 'perspective(1500px) rotateX(' + (-e2 * 12).toFixed(2) + 'deg)'; o = '50% 100%'; }
      if (t === last) return;
      last = t; m.style.transform = t; m.style.transformOrigin = o;
    }
    FA.Reel.add(m, { start: [0, 1], end: [0, 0.3], update: function (p) { pIn = p; paint(); } });
    FA.Reel.add(m, { start: [1, 0.5], end: [1, 0], update: function (p) { pOut = p; paint(); } });
  }

  // ---------- Say hello: the visit, as shell history ----------
  // Every line is something the visitor has just scrolled past, said the way a shell would say it. The block
  // keeps its full height from the start (the lines are only masked), so nothing below it moves.
  function scrollback() {
    var out = document.getElementById('replOut'); if (!out) return;
    var lines = [
      ['cd ~/bench && ls', 'nfa  gambit  nfa-db  drawer-cloud  repo-explainer  cbam-certify  moneywise'],
      ['cat questions | head -1', 'how does a language actually run?'],
      ['trace --tools', 'every tool on the board, wired to a build that used it'],
      ['lamp --on', 'a wall of notes, read by lamplight'],
      ['git log --graph --oneline', '* forked into three builds, merged back at CUET'],
      ['cat margins.txt', 'the person holding the pen']
    ];
    var box = document.createElement('div'); box.className = 'repl-hist'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = lines.map(function (l) {
      return '<div class="rh"><span class="rh-c"><span class="ps">$</span> ' + l[0] + '</span><span class="rh-o">' + l[1] + '</span></div>';
    }).join('');
    out.parentNode.insertBefore(box, out);
    var rows = [].slice.call(box.children);
    if (reduce) { rows.forEach(function (r) { r.style.setProperty('--k', 1); r.classList.add('done'); }); return; }
    var lastK = [];
    FA.Reel.add(box, { start: [0, 1], end: [1, 0.55], update: function (p) {
      var n = rows.length;
      rows.forEach(function (r, i) {
        // each command types itself over its own slice of the scroll, then its output lands
        var k = clamp((p * (n + 0.4) - i) / 0.85);
        if (lastK[i] === k) return;
        lastK[i] = k;
        r.style.setProperty('--k', k.toFixed(3));
        r.classList.toggle('done', k >= 1);
      });
    } });
  }

  function mount() {
    if (!window.FA || !FA.Reel) return;
    if (!reduce) { setDown(); notebook(); }
    scrollback();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else setTimeout(mount, 0);
})();
