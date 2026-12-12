/* The NFA interpreter, Jahin's C compiled to WebAssembly with Emscripten (nfa.js and nfa.wasm are the
   playground's own build, copied from NFA/frontend/public). It runs here, off the page's thread, so a
   loop that never ends can be stopped by ending the worker.
   Every program gets a fresh instance: run_nfa keeps its result in a static buffer, and an error ends
   the runtime with exit(1), so a reused instance would carry state from the last run. */
importScripts('nfa.js');
var bin = null;
function load() {
  if (bin) return Promise.resolve(null);
  var t0 = performance.now();
  return fetch('nfa.wasm').then(function (r) { return r.arrayBuffer(); }).then(function (b) {
    bin = b; return { bytes: b.byteLength, ms: performance.now() - t0 };
  });
}
onmessage = function (e) {
  var d = e.data;
  load().then(function (boot) {
    if (d.t === 'boot') { postMessage({ t: 'boot', bytes: bin.byteLength, ms: boot ? boot.ms : 0 }); return; }
    var out = '', cut = false;
    function w(s) { if (out.length > 4000) { cut = true; return; } out += s + '\n'; }
    var t1 = performance.now();
    return createNfaModule({ wasmBinary: bin, print: w, printErr: w }).then(function (M) {
      var t2 = performance.now(), ret = '', err = null;
      try { ret = M.ccall('run_nfa', 'string', ['string'], [d.code]); } catch (x) { err = String((x && x.message) || x); }
      postMessage({ t: 'done', id: d.id, out: out, ret: ret || '', err: err, cut: cut, initMs: t2 - t1, runMs: performance.now() - t2 });
    });
  }).catch(function (x) { postMessage({ t: 'fail', id: d.id, err: String((x && x.message) || x) }); });
};
