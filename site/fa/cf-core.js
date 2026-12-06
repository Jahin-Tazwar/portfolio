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
      var p = s.problem || {}, cid = p.contestId || s.contestId || 0;
      return {
        id: s.id, t: s.creationTimeSeconds, v: s.verdict || 'TESTING', lang: s.programmingLanguage || '',
        cid: cid, idx: p.index || '', name: p.name || '', tags: (p.tags || []).slice(), url: problemUrl(cid, p.index || '')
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

  function summarize(subs, opts) {
    opts = opts || {};
    var verdicts = { ok: 0, wrong: 0, time: 0, other: 0, pending: 0 };
    var solved = {}, tagCount = {}, langCount = {}, lastAccepted = null;
    subs.forEach(function (s) {
      verdicts[group(s.v)]++;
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
      lastAccepted: lastAccepted, complete: opts.requested == null ? false : subs.length < opts.requested
    };
  }

  var api = { normalize: normalize, summarize: summarize, langFamily: langFamily, problemUrl: problemUrl, group: group };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.FA = root.FA || {}; root.FA.CF = api; }
})(typeof window !== 'undefined' ? window : this);
