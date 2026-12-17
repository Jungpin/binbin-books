// 彬彬公益出版社：讓辭典在雙擊 index.html（file://）時也能讀到資料。
// 資料檔 data/*.json、legal/*.txt 改包成同名 .js（原文位元組原封不動放在裡面），用 <script> 載入；
// 程式原本的 fetch() 不用改，這裡攔下 data/ 與 legal/ 的請求改從 .js 取。放上網站時一樣可用。
(function () {
  window.__BB = window.__BB || {};
  var nativeFetch = window.fetch ? window.fetch.bind(window) : null, pending = {};
  function load(p) {
    if (p in window.__BB) return Promise.resolve();
    return pending[p] || (pending[p] = new Promise(function (ok, ng) {
      var s = document.createElement('script'); s.src = p + '.js'; s.async = true;
      s.onload = function () { p in window.__BB ? ok() : ng(new Error(p)); };
      s.onerror = function () { delete pending[p]; ng(new Error(p)); };
      document.head.appendChild(s);
    }));
  }
  window.fetch = function (u, o) {
    var p = typeof u === 'string' ? u.replace(/^\.\//, '') : '';
    if (/^(data|legal)\//.test(p)) {
      return load(p).then(function () {
        var v = window.__BB[p];
        return { ok: true, status: 200,
          json: function () { return Promise.resolve(typeof v === 'string' ? JSON.parse(v) : v); },
          text: function () { return Promise.resolve(typeof v === 'string' ? v : JSON.stringify(v)); } };
      }, function () { return { ok: false, status: 404, json: function () { return Promise.reject(new Error(p)); }, text: function () { return Promise.resolve(''); } }; });
    }
    return nativeFetch(u, o);
  };
})();
