/* Field Alive: Codeforces activity, drawn as a logic analyzer.
   Lane one is every submission: up for accepted, down for wrong answer, a shorter dip for time or
   memory limit, a tick for anything else. The lanes under it are the topics I solve most; each solved
   problem raises a pulse on every topic it carries. Move along the trace (pointer, touch or arrow
   keys) and the readout names the submission. No rating of any kind is fetched or shown.
   Data: /api/codeforces (a cached Netlify Function), then the public API directly, then a saved
   snapshot. One request per visit at most, and none at all while the browser's copy is fresh. */
(function () {
  var HANDLE = 'tazwarjahin', KEY = 'cf:' + HANDLE + ':v1', FRESH = 30 * 60 * 1000;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var NS = 'http://www.w3.org/2000/svg';
  var VERDICT = { ok: 'accepted', wrong: 'wrong answer', time: 'over the limit', other: 'not accepted', pending: 'being judged' };

  function esc(s) { return String(s).replace(/[<>&"]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]; }); }
  function day(t) { var d = new Date(t * 1000); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  function ago(ms) {
    var m = Math.round(ms / 60000);
    if (m < 2) return 'just now'; if (m < 60) return m + ' minutes ago';
    var h = Math.round(m / 60); if (h < 36) return h + (h === 1 ? ' hour ago' : ' hours ago');
    var d = Math.round(h / 24); return d + ' days ago';
  }
  function timeout(p, ms) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error('timeout')); }, ms); })]); }

  // ---------- data ----------
  // any = true returns the browser's last live copy however old it is, for when nothing answers
  function readCache(any) {
    try { var c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c && c.result && (any || Date.now() - c.fetchedAt < FRESH)) return c; } catch (e) {}
    return null;
  }
  function writeCache(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function load(base) {
    var cached = readCache();
    if (cached) return Promise.resolve({ data: cached, how: 'live' });
    function json(r) { if (!r.ok) throw new Error(r.status); return r.json(); }
    return timeout(fetch('/api/codeforces', { headers: { accept: 'application/json' } }).then(json), 7000)
      .then(function (d) { if (!d.result) throw new Error('bad'); return d; })
      .catch(function () {
        return timeout(fetch('https://codeforces.com/api/user.status?handle=' + HANDLE + '&from=1&count=1000').then(json), 8000)
          .then(function (b) { if (b.status !== 'OK') throw new Error(b.comment); return { handle: HANDLE, requested: 1000, fetchedAt: Date.now(), result: b.result }; });
      })
      .then(function (d) { writeCache(d); return { data: d, how: 'live' }; })
      .catch(function () {
        // nothing live answered: show the newest saved copy, this browser's own or the one shipped with the site,
        // and say that it is a saved copy and from when
        var mine = readCache(true);
        return timeout(fetch(base + 'data/codeforces-snapshot.json').then(json), 6000)
          .then(function (d) { return { data: mine && mine.fetchedAt > d.fetchedAt ? mine : d, how: 'saved' }; },
                function (err) { if (mine) return { data: mine, how: 'saved' }; throw err; });
      });
  }

  // ---------- drawing ----------
  function mount(host, opts) {
    opts = opts || {};
    var CF = window.FA && FA.CF; if (!CF || !host) return null;
    var reduce = !!opts.reduce;
    var stateEl = host.querySelector('.scope-state'), body = host.querySelector('.scope-body'), read = host.querySelector('.scope-read'), sum = host.querySelector('.scope-sum');
    var subs = [], info = null, xs = [], idx = -1, svg = null, cursor = null, mark = null, laneTags = [], geo = null, powered = false, drawn = false, started = false;

    function setState(html, cls) { stateEl.innerHTML = html; stateEl.className = 'scope-state' + (cls ? ' ' + cls : ''); }
    setState('<i class="blk" aria-hidden="true"></i>listening on codeforces.com', 'wait');

    function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; }

    function draw() {
      if (!subs.length) return;
      var W = Math.max(280, body.clientWidth), narrow = W < 560;
      var labelW = narrow ? 0 : 168, pad = 14, laneH = narrow ? 34 : 38, top = narrow ? 20 : 10;
      laneTags = info.tags.slice(0, narrow ? 3 : 5);
      var lanes = 1 + laneTags.length, H = top + lanes * laneH + 26;
      var t0 = subs[0].t - 4 * 86400, t1 = Math.max(subs[subs.length - 1].t, Date.now() / 1000) + 2 * 86400;
      var x0 = labelW + pad, x1 = W - pad;
      function X(t) { return x0 + (t - t0) / (t1 - t0) * (x1 - x0); }
      geo = { x0: x0, x1: x1, laneH: laneH, top: top, H: H };
      body.innerHTML = '';
      svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', W); svg.setAttribute('height', H);
      svg.setAttribute('aria-hidden', 'true'); body.appendChild(svg);
      var g = el('g', { class: 'tr' });

      // month ticks along the bottom
      var d = new Date(t0 * 1000); d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      while (d.getTime() / 1000 < t1) {
        var mx = X(d.getTime() / 1000);
        el('line', { class: 'tick', x1: mx, x2: mx, y1: top, y2: H - 18 }, g);
        el('text', { class: 'mo', x: mx + 4, y: H - 5 }, g).textContent = MONTHS[d.getMonth()];
        d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      }

      // lane one: every submission, high for accepted, low for the rest
      var y = top + laneH * 0.62, path = 'M' + x0 + ' ' + y;
      xs = subs.map(function (s) { return X(s.t); });
      subs.forEach(function (s, i) {
        var gp = CF.group(s.v), x = xs[i], h = gp === 'ok' ? -15 : gp === 'wrong' ? 10 : gp === 'time' ? 7 : gp === 'pending' ? 0 : 4;
        path += 'H' + x.toFixed(1) + 'V' + (y + h).toFixed(1) + 'H' + (x + 2.4).toFixed(1) + 'V' + y.toFixed(1);
      });
      path += 'H' + x1;
      el('text', { class: 'lab', x: narrow ? x0 : 0, y: narrow ? y - 20 : y + 4 }, g).textContent = 'every submission';
      if (!narrow) el('text', { class: 'num', x: labelW - 8, y: y + 4, 'text-anchor': 'end' }, g).textContent = subs.length;
      el('path', { class: 'lane0', d: path }, g);
      // fails get their own colour, drawn over the shared line
      subs.forEach(function (s, i) {
        var gp = CF.group(s.v); if (gp === 'ok' || gp === 'pending') return;
        el('line', { class: 'fail ' + gp, x1: xs[i] + 1.2, x2: xs[i] + 1.2, y1: y, y2: y + (gp === 'wrong' ? 10 : gp === 'time' ? 7 : 4) }, g);
      });

      // topic lanes: one pulse per solved problem that carries the topic, at the time it was first solved
      var firstOk = {};
      subs.forEach(function (s, i) { var k = s.cid + '/' + s.idx; if (s.v === 'OK' && firstOk[k] == null) firstOk[k] = i; });
      laneTags.forEach(function (tg, li) {
        var ly = top + laneH * (li + 1) + laneH * 0.62, p = 'M' + x0 + ' ' + ly;
        Object.keys(firstOk).map(function (k) { return firstOk[k]; }).sort(function (a, b) { return a - b; }).forEach(function (i) {
          if (subs[i].tags.indexOf(tg.tag) < 0) return;
          p += 'H' + xs[i].toFixed(1) + 'V' + (ly - 11) + 'H' + (xs[i] + 2.4).toFixed(1) + 'V' + ly;
        });
        p += 'H' + x1;
        el('text', { class: 'lab', x: narrow ? x0 : 0, y: narrow ? ly - 16 : ly + 4 }, g).textContent = tg.tag;
        if (!narrow) el('text', { class: 'num', x: labelW - 8, y: ly + 4, 'text-anchor': 'end' }, g).textContent = tg.n;
        el('path', { class: 'lane', 'data-tag': tg.tag, d: p }, g);
      });

      // the newest submission keeps a slow heartbeat
      el('circle', { class: 'now', cx: xs[xs.length - 1] + 1.2, cy: y, r: 3.2 }, g);
      cursor = el('line', { class: 'cur', y1: top - 4, y2: H - 18 });
      mark = el('circle', { class: 'mk', r: 4.5, cy: y });
      drawn = true;
      if (idx >= 0) pick(idx, true); else { cursor.style.opacity = 0; mark.style.opacity = 0; }
      if (powered) sweep();
    }

    function pick(i, quiet) {
      if (!subs.length) return;
      i = Math.max(0, Math.min(subs.length - 1, i));
      if (i === idx && !quiet) return;
      idx = i;
      var s = subs[idx], x = xs[idx] + 1.2, gp = CF.group(s.v);
      cursor.setAttribute('x1', x); cursor.setAttribute('x2', x); cursor.style.opacity = 1;
      mark.setAttribute('cx', x); mark.style.opacity = 1; mark.setAttribute('class', 'mk ' + gp);
      svg.querySelectorAll('.lane').forEach(function (l) { l.classList.toggle('hit', s.v === 'OK' && s.tags.indexOf(l.getAttribute('data-tag')) >= 0); });
      read.innerHTML = '<a class="ink ink-d" href="' + s.url + '" target="_blank" rel="noopener">' + esc(s.name) + '<span class="sr"> on Codeforces (opens in a new tab)</span></a>'
        + '<span class="pid">' + esc(s.cid + s.idx) + '</span><span class="v ' + gp + '">' + VERDICT[gp] + '</span>'
        + '<span>' + esc(CF.langFamily(s.lang)) + '</span><span>' + day(s.t) + '</span>'
        + (s.tags.length ? '<span class="tags">' + s.tags.map(esc).join(', ') + '</span>' : '');
    }

    // ---------- pointer, touch, keyboard ----------
    function nearest(clientX) {
      var r = svg.getBoundingClientRect(), x = (clientX - r.left) * (svg.viewBox.baseVal.width / r.width), best = 0, bd = 1e9;
      for (var i = 0; i < xs.length; i++) { var dd = Math.abs(xs[i] - x); if (dd <= bd) { bd = dd; best = i; } }
      return best;
    }
    // scrubbing with a pointer would make a screen reader read every submission it passes, so the readout
    // only speaks for keyboard steps
    function byPointer(e) { if (!drawn) return; read.setAttribute('aria-live', 'off'); pick(nearest(e.clientX)); }
    // a finger picks on release, or scrubs once it moves sideways; a vertical start is the page scrolling
    var tdown = null;
    body.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') tdown = { x: e.clientX, y: e.clientY, scrub: false }; else byPointer(e); });
    body.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'touch') { byPointer(e); return; }
      if (!tdown) return;
      if (!tdown.scrub) { var dx = Math.abs(e.clientX - tdown.x), dy = Math.abs(e.clientY - tdown.y); if (dx + dy < 6) return; if (dy > dx) { tdown = null; return; } tdown.scrub = true; }
      byPointer(e);
    });
    body.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch' && tdown) { byPointer(e); tdown = null; } });
    body.addEventListener('pointercancel', function () { tdown = null; });
    body.addEventListener('keydown', function (e) {
      if (!drawn) return;
      read.setAttribute('aria-live', 'polite');
      var k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowLeft' || k === 'Home' || k === 'End') {
        e.preventDefault();
        pick(k === 'Home' ? 0 : k === 'End' ? subs.length - 1 : (idx < 0 ? subs.length - 1 : idx + (k === 'ArrowRight' ? 1 : -1)));
      }
    });
    body.addEventListener('focus', function () { if (drawn && idx < 0) pick(subs.length - 1); });

    // ---------- the signal arrives: the trace records left to right ----------
    function sweep() {
      if (!svg || reduce || host.classList.contains('swept')) return;
      host.classList.add('swept');
      var tr = svg.querySelector('.tr');
      if (tr && tr.animate) tr.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: 1500, easing: 'cubic-bezier(0.45,0,0.55,1)' });
      var scan = el('line', { class: 'scan', x1: geo.x0, x2: geo.x0, y1: 0, y2: geo.H });
      if (scan.animate) scan.animate([{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(' + (geo.x1 - geo.x0) + 'px)', opacity: 1, offset: 0.97 }, { transform: 'translateX(' + (geo.x1 - geo.x0) + 'px)', opacity: 0 }],
        { duration: 1500, easing: 'cubic-bezier(0.45,0,0.55,1)', fill: 'forwards' }).onfinish = function () { scan.remove(); };
    }

    function summary(how, data) {
      var c = info.complete, first = info.first ? MONTHS[new Date(info.first * 1000).getMonth()] + ' ' + new Date(info.first * 1000).getFullYear() : '';
      var langs = info.langs.map(function (l) { return l.name + ' ' + l.n; }).join(', ');
      var asOf = how === 'saved' ? 'As of ' + day(data.fetchedAt / 1000) + ', ' : '';
      sum.innerHTML = asOf + (c ? (asOf ? 'all ' : 'All ') + info.total + ' of my submissions since ' + first + ': ' : (asOf ? 'my latest ' : 'My latest ') + info.total + ' submissions: ')
        + '<b>' + info.solved + '</b> different problems solved, ' + info.accepted + ' accepted runs. Languages: ' + langs + '.'
        + (info.lastAccepted ? ' Most recent solve: <a class="ink ink-d" href="' + info.lastAccepted.url + '" target="_blank" rel="noopener">' + esc(info.lastAccepted.name) + '<span class="sr"> (opens in a new tab)</span></a>, ' + day(info.lastAccepted.t) + '.' : '');
      if (how === 'saved') setState('Codeforces is not answering, so this is a saved copy from ' + day(data.fetchedAt / 1000) + '.', 'snap');
      // the CDN may keep serving a copy while it refreshes; past two hours it is not called live
      else if (Date.now() - data.fetchedAt < 2 * 3600 * 1000) setState('<i class="dot" aria-hidden="true"></i>live from codeforces.com, fetched ' + ago(Date.now() - data.fetchedAt), 'live');
      else setState('from codeforces.com, fetched ' + ago(Date.now() - data.fetchedAt), 'snap');
    }

    function start() {
      if (started) return; started = true;
      load(opts.base || '').then(function (r) {
        subs = CF.normalize(r.data.result);
        info = CF.summarize(subs, { requested: r.data.requested });
        if (!subs.length) { setState('No submissions yet.', 'snap'); body.innerHTML = ''; host.classList.add('no-data'); return; }
        summary(r.how, r.data);
        host.classList.add('has-data');
        draw();
      }).catch(function () {
        setState('No signal from Codeforces right now. The profile link still works.', 'snap');
        host.classList.add('no-data');
      });
    }
    if (window.IntersectionObserver) new IntersectionObserver(function (es, ob) { if (es[0].isIntersecting) { ob.disconnect(); start(); } }, { rootMargin: '900px 0px' }).observe(host);
    else start();
    var rw = 0, lastW = body.clientWidth;
    window.addEventListener('resize', function () { clearTimeout(rw); rw = setTimeout(function () { if (body.clientWidth !== lastW) { lastW = body.clientWidth; draw(); } }, 150); });

    return { power: function () { powered = true; start(); if (drawn) sweep(); } };
  }

  window.FA = window.FA || {};
  window.FA.Codeforces = { mount: mount };
})();
