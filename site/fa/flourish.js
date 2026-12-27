/* Field Alive: two finishing touches, each tied to something the site already says.
   1. Headings assemble like the exploded drawings: every word is pulled out along one axis with a leader
      line back to its slot, and when the heading is revealed the words slide home and the leaders retract.
      (The motion itself is CSS, keyed to the existing .reveal.in; this only splits the words.)
   2. The coda: the name, set huge at the end of the page, arrives as its own bytes (4A 61 68 ...) and
      decodes into letters. Pointing at a letter shows its byte again; on a touch screen a tap runs the row.
   Reduced motion: words are plain and the coda shows its letters. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- 1. headings ----------
  if (!reduce) {
    [].forEach.call(document.querySelectorAll('.reveal .h-xl'), function (h) {
      if (h.querySelector('.w') || h.children.length) return;
      var parts = h.textContent.trim().split(/\s+/);
      h.setAttribute('aria-label', parts.join(' '));
      h.innerHTML = parts.map(function (w, i) {
        // the further along the heading, the further out the part was pulled, like an exploded view
        return '<span class="w" aria-hidden="true" style="--i:' + i + ';--d:' + (34 + i * 16) + '">' + w + '</span>';
      }).join(' ');
    });
  }

  // ---------- 2. the coda ----------
  var coda = document.getElementById('coda');
  if (coda) {
    var name = coda.getAttribute('data-name') || 'Jahin Tazwar';
    coda.innerHTML = '<span class="cd-row">' + name.split('').map(function (c, i) {
      var hex = c.charCodeAt(0).toString(16).toUpperCase();
      return '<span class="cc' + (c === ' ' ? ' sp' : '') + '" style="--i:' + i + '"><span class="cl">' + (c === ' ' ? '&nbsp;' : c) + '</span><span class="cb">' + hex + '</span></span>';
    }).join('') + '</span>';
    var row = coda.firstChild;
    // the row is set to the width of the page's column, whatever the screen
    // measured, not computed: phone browsers can size text a little off the set value, so settle in a few passes
    var fit = function () {
      var room = coda.clientWidth, s = 100;
      if (!room) return;
      for (var k = 0; k < 4; k++) {
        row.style.fontSize = s.toFixed(2) + 'px';
        var w = row.getBoundingClientRect().width;
        if (!w || Math.abs(w - room) < 2) break;
        s = Math.min(260, s * room / w);
      }
      if (row.getBoundingClientRect().width > room) row.style.fontSize = (s * 0.97).toFixed(2) + 'px';
    };
    fit();
    // measure in the real face: the 800 weight may not have been asked for yet when fonts.ready settles.
    // While the opening plays, wait: it asks everything to measure again when it lands
    var refit = function () { if (!document.documentElement.classList.contains('fa-intro')) fit(); };
    if (document.fonts && document.fonts.load) document.fonts.load('800 100px "Bricolage Grotesque"').then(refit, refit);
    window.addEventListener('load', refit);
    window.addEventListener('resize', refit);
    if (reduce || !('IntersectionObserver' in window)) coda.classList.add('decoded');
    else {
      coda.classList.add('raw');
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { coda.classList.add('decoded'); io.disconnect(); } });
      }, { threshold: 0.55 });
      io.observe(coda);
    }
    // touch screens have no pointing: a tap shows every byte in a wave, then the letters come back
    var peekT = 0;
    coda.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' || reduce) return;
      coda.classList.add('peek'); clearTimeout(peekT);
      peekT = setTimeout(function () { coda.classList.remove('peek'); }, 1500);
    });
  }

})();
