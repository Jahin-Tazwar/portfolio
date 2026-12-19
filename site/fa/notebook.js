/* Field Alive: "Things a build taught me" as an engineering notebook. The stories stay in the page's
   HTML (they are read from the .note cards); this turns them into one open notebook with a bookmark per
   story. The first story is open from the start, so nothing is buried. Picking another bookmark turns
   the page: the old leaf lifts off its spine and falls away while the new page is already underneath,
   and the new page's margin drawing inks itself in. Keyboard switching skips the turn (it is instant),
   and so does reduced motion. FA.Notebook.mount(notesEl, { reduce }). */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  // margin drawings, one per story, in the same order as the cards
  var DRAW = [
    // find the layer first: five layers, and the one where the bug lives
    function (g) {
      var names = ['lexer', 'parser', 'syntax tree', 'evaluator', 'symbol table'];
      var h = '';
      names.forEach(function (n, i) {
        var y = 8 + i * 26;
        h += '<rect class="ink" x="10" y="' + y + '" width="128" height="20" rx="3"/><text x="74" y="' + (y + 14) + '">' + n + '</text>';
      });
      h += '<path class="ink mark" d="M146 69l14-6M146 69l14 6M146 69h28"/><rect class="ink hit" x="6" y="56" width="136" height="28" rx="5"/>';
      return h;
    },
    // a file has to prove it: four checks, and the one not written yet
    function () {
      var rows = ['magic bytes', 'version', 'page size', 'whole pages'], h = '';
      rows.forEach(function (n, i) {
        var y = 10 + i * 24;
        h += '<rect class="ink" x="10" y="' + y + '" width="14" height="14" rx="2"/><path class="ink tick" d="M13 ' + (y + 7) + 'l3.5 4 6-8"/><text class="l" x="32" y="' + (y + 11) + '">' + n + '</text>';
      });
      h += '<rect class="ink dash" x="10" y="106" width="14" height="14" rx="2"/><text class="l faint" x="32" y="117">torn page: not yet</text>';
      return h;
    },
    // alpha-beta: one reply proves worse, so the rest of that branch is never read
    function () {
      return '<path class="ink" d="M90 10L40 50M90 10L140 50M40 50L18 92M40 50L62 92M140 50L118 92M140 50L162 92"/>'
        + '<circle class="ink" cx="90" cy="10" r="5"/><circle class="ink" cx="40" cy="50" r="5"/><circle class="ink" cx="140" cy="50" r="5"/>'
        + '<text x="18" y="108">3</text><text x="62" y="108">5</text><text x="118" y="108">2</text><text class="faint" x="162" y="108">?</text>'
        + '<path class="ink cut" d="M146 64l30 26M176 64l-30 26"/><text x="95" y="130">2 is worse than 3: stop here</text>';
    }
  ];

  function mount(host, opts) {
    if (!host) return null;
    var reduce = !!(opts && opts.reduce);
    var cards = [].slice.call(host.querySelectorAll('.note')).map(function (n) {
      var b = n.querySelector('h4 button');
      return { k: n.querySelector('.k').textContent, title: b.childNodes[0].textContent.trim(), body: n.querySelector('.body').innerHTML };
    });
    if (!cards.length) return null;
    host.classList.add('nb');
    host.innerHTML = '<div class="nb-tabs" role="tablist" aria-label="Things a build taught me">'
      + cards.map(function (c, i) {
          return '<button type="button" role="tab" id="nbt' + i + '" aria-controls="nbPage" aria-selected="' + (i === 0) + '"' + (i ? ' tabindex="-1"' : '') + '><span class="k">' + c.k + '</span>' + c.title + '</button>';
        }).join('')
      + '</div><div class="nb-book"><article class="nb-page" id="nbPage" role="tabpanel" tabindex="0"></article></div>';
    var tabs = [].slice.call(host.querySelectorAll('[role="tab"]')), page = host.querySelector('.nb-page'), book = host.querySelector('.nb-book');
    var cur = -1, inkAnims = [], bookAnim = null;
    function fill(i) {
      var c = cards[i];
      page.setAttribute('aria-labelledby', 'nbt' + i);
      page.innerHTML = '<div class="nb-text"><span class="nb-k">' + c.k + '</span><h4>' + c.title + '</h4><p>' + c.body + '</p></div>'
        + '<svg class="nb-draw" viewBox="0 0 190 136" aria-hidden="true">' + DRAW[i % DRAW.length]() + '</svg>';
    }
    // the drawing inks in stroke by stroke, the way it was drawn in the margin
    function ink() {
      inkAnims.forEach(function (a) { a.cancel(); }); inkAnims = [];
      if (reduce || !Element.prototype.animate) return;
      var paths = [].slice.call(page.querySelectorAll('.nb-draw .ink')), texts = [].slice.call(page.querySelectorAll('.nb-draw text'));
      paths.forEach(function (p, j) {
        var L = p.getTotalLength ? p.getTotalLength() : 200;
        p.style.strokeDasharray = L + ' ' + L;
        var late = p.classList.contains('hit') || p.classList.contains('cut') || p.classList.contains('mark') || p.classList.contains('tick');
        var d = late ? 520 + j * 70 : j * 45;
        inkAnims.push(p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: late ? 380 : 300, delay: 120 + d, easing: 'cubic-bezier(0.45,0,0.55,1)', fill: 'backwards' }));
      });
      texts.forEach(function (t, j) { inkAnims.push(t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 200 + j * 50, fill: 'backwards' })); });
    }
    function show(i, how) {
      if (i === cur) return;
      var first = cur < 0;
      var turn = how === 'pointer' && cur >= 0 && !reduce && !!Element.prototype.animate;
      if (turn) {
        // the old page becomes a loose leaf that turns away on its spine, over the new page
        var leaf = page.cloneNode(true);
        leaf.removeAttribute('id'); leaf.removeAttribute('role'); leaf.removeAttribute('tabindex'); leaf.setAttribute('aria-hidden', 'true');
        leaf.className = 'nb-page nb-leaf';
        book.appendChild(leaf);
        var dir = i > cur ? -1 : 1;
        leaf.style.transformOrigin = dir < 0 ? 'left center' : 'right center';
        var a = leaf.animate([
          { transform: 'rotateY(0deg)', filter: 'brightness(1)' },
          { transform: 'rotateY(' + (dir * 62) + 'deg)', filter: 'brightness(0.92)', offset: 0.55 },
          { transform: 'rotateY(' + (dir * 100) + 'deg)', filter: 'brightness(0.85)', opacity: 0 }
        ], { duration: 520, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' });
        a.onfinish = a.oncancel = function () { leaf.remove(); };
      }
      cur = i;
      tabs.forEach(function (t, j) { t.setAttribute('aria-selected', String(j === i)); t.tabIndex = j === i ? 0 : -1; });
      // a story of a different length grows or shortens the book instead of making the page below jump
      var h0 = book.offsetHeight;
      if (bookAnim) { bookAnim.cancel(); bookAnim = null; }
      fill(i);
      var h1 = book.offsetHeight;
      if (Math.abs(h1 - h0) > 2 && !reduce && book.animate && !first) {
        bookAnim = book.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 360, easing: 'cubic-bezier(0.32,0.72,0,1)' });
        bookAnim.onfinish = function () { bookAnim = null; };
      }
      if (how !== 'key') ink();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function (e) { show(i, e.detail === 0 ? 'key' : 'pointer'); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length, to = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') to = (i + 1) % n;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') to = (i - 1 + n) % n;
        else if (k === 'Home') to = 0; else if (k === 'End') to = n - 1;
        if (to == null) return;
        e.preventDefault(); tabs[to].focus(); show(to, 'key');
      });
    });
    show(0, 'key');
    // the first drawing inks when the notebook is first seen
    if (window.FA && FA.M) FA.M.seen(book, ink, { threshold: 0.5 });
    return { show: show };
  }
  window.FA = window.FA || {};
  window.FA.Notebook = { mount: mount };
})();
