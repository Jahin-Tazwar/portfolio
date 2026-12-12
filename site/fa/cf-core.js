/* Field Alive: Codeforces numbers, computed only from what the public API returns.
   Works in the browser (window.FA.CF) and in Node (module.exports) so the tests run on the same code.
   normalize() takes user.status results (raw or already normalized) and returns them oldest first.
   summarize() never invents a figure: "complete" is true only when Codeforces returned fewer
   submissions than were asked for, which means the list is the whole history. */
(function (root) {
  function langFamily(s) {
    s = String(s || '');
    if (/c\+\+|g\+\+|clang\+\+|msvc/i.test(s)) return 'C++';
    if (/^gnu c\b|^c\d|\bc11\b|\bc17\b|^clang\b/i.test(s)) return 'C';
    if (/pypy|python/i.test(s)) return 'Python';
    if (/kotlin/i.test(s)) return 'Kotlin';
    if (/java\b/i.test(s)) return 'Java';
    if (/rust/i.test(s)) return 'Rust';
    if (/go\b/i.test(s)) return 'Go';
    if (/c#|mono|\.net/i.test(s)) return 'C#';
    if (/javascript|node/i.test(s)) return 'JavaScript';
    return s.split(/[\s(]/)[0] || 'other';
  }

  function problemUrl(cid, idx) {
    if (!cid) return 'https://codeforces.com/problemset';
    return 'https://codeforces.com/' + (cid >= 100000 ? 'gym' : 'contest') + '/' + cid + '/problem/' + idx;
  }

  function normalize(list) {
    return (list || []).map(function (s) {
      if (s && s.t != null && s.url) return s; // already normalized
      var p = s.problem || {}, cid = p.contestId || s.contestId || 0, pt = (s.author && s.author.participantType) || s.participantType || '';
      return {
        id: s.id, t: s.creationTimeSeconds, v: s.verdict || 'TESTING', lang: s.programmingLanguage || '',
        cid: cid, idx: p.index || '', name: p.name || '', tags: (p.tags || []).slice(), url: problemUrl(cid, p.index || ''),
        // tests passed before the run stopped; for an accepted run that is every test there is
        passed: s.passedTestCount || 0,
        // submitted while the contest was running, as a contestant (in or out of the official standings)
        live: pt === 'CONTESTANT' || pt === 'OUT_OF_COMPETITION'
      };
    }).sort(function (a, b) { return a.t - b.t || a.id - b.id; });
  }

  function group(v) {
    if (v === 'OK') return 'ok';
    if (v === 'WRONG_ANSWER') return 'wrong';
    if (v === 'TIME_LIMIT_EXCEEDED' || v === 'MEMORY_LIMIT_EXCEEDED' || v === 'IDLENESS_LIMIT_EXCEEDED') return 'time';
    if (v === 'TESTING' || v === 'SUBMITTED') return 'pending';
    return 'other';
  }

  // the day a submission was made on the clock in Chittagong (UTC+6, no daylight saving)
  function dayKey(t) { return Math.floor((t + 6 * 3600) / 86400); }

  // every problem that took more than one run, each with its runs in order: what failed, and how far it got
  function trails(subs) {
    var by = {}, order = [];
    subs.forEach(function (s) {
      var k = s.cid + '/' + s.idx;
      if (!by[k]) { by[k] = { cid: s.cid, idx: s.idx, name: s.name, url: s.url, runs: [], solved: false, last: 0 }; order.push(k); }
      by[k].runs.push({ g: group(s.v), passed: s.passed || 0, t: s.t, live: !!s.live });
      if (s.v === 'OK') by[k].solved = true;
      by[k].last = s.t;
    });
    return order.map(function (k) { return by[k]; })
      .filter(function (x) { return x.runs.length > 1; })
      .sort(function (a, b) { return b.last - a.last; });
  }

  function summarize(subs, opts) {
    opts = opts || {};
    var verdicts = { ok: 0, wrong: 0, time: 0, other: 0, pending: 0 };
    var solved = {}, tagCount = {}, langCount = {}, lastAccepted = null, firstRun = {}, days = {}, live = {};
    subs.forEach(function (s) {
      verdicts[group(s.v)]++;
      var pk = s.cid + '/' + s.idx;
      if (firstRun[pk] == null) firstRun[pk] = s.v;
      days[dayKey(s.t)] = 1;
      if (s.live) {
        if (!live[s.cid]) live[s.cid] = { cid: s.cid, t: s.t, solved: [] };
        if (s.v === 'OK' && live[s.cid].solved.indexOf(s.idx) < 0) live[s.cid].solved.push(s.idx);
      }
      var fam = langFamily(s.lang); langCount[fam] = (langCount[fam] || 0) + 1;
      if (s.v === 'OK') {
        lastAccepted = s;
        var key = s.cid + '/' + s.idx;
        if (!solved[key]) { solved[key] = s; s.tags.forEach(function (t) { tagCount[t] = (tagCount[t] || 0) + 1; }); }
      }
    });
    function ranked(obj, k) {
      return Object.keys(obj).map(function (x) { var o = { n: obj[x] }; o[k] = x; return o; })
        .sort(function (a, b) { return b.n - a.n || (a[k] < b[k] ? -1 : 1); });
    }
    return {
      total: subs.length, accepted: verdicts.ok, solved: Object.keys(solved).length, verdicts: verdicts,
      tags: ranked(tagCount, 'tag'),
      langs: ranked(langCount, 'name').map(function (l) { return { name: l.name, n: l.n }; }),
      first: subs.length ? subs[0].t : null, last: subs.length ? subs[subs.length - 1].t : null,
      lastAccepted: lastAccepted,
      firstTry: Object.keys(solved).filter(function (k) { return firstRun[k] === 'OK'; }).length,
      activeDays: Object.keys(days).length,
      contests: Object.keys(live).map(function (k) { live[k].solved.sort(); return live[k]; }).sort(function (a, b) { return b.t - a.t; }),
      complete: opts.requested == null ? false : subs.length < opts.requested
    };
  }

  var api = { normalize: normalize, summarize: summarize, trails: trails, langFamily: langFamily, problemUrl: problemUrl, group: group };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.FA = root.FA || {}; root.FA.CF = api; }
})(typeof window !== 'undefined' ? window : this);
