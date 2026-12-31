/* rd.js：在瀏覽器裡讀 R 套件的原始說明檔（.Rd），轉成網頁
   依 R 的 parseRd 規則分三種讀法：一般文字（T）、R 程式（R）、照抄（V）。只負責讀和排版，不改原作者的文字。 */
/* 授權：GPL-3（licenses/GPL-3.txt）。Copyright (c) 2026 吳榮彬 */
'use strict';
const RD = (() => {
  // 每個巨集的參數讀法；沒列出的一律當「一個文字參數」
  const A = { item: '*', section: 'TT', subsection: 'TT', href: 'VT', tabular: 'VT', if: 'TT', ifelse: 'TTT', enc: 'TT', method: 'TT', S3method: 'TT', S4method: 'TT',
    eqn: 'V?', deqn: 'V?', mjeqn: 'V?', mjdeqn: 'V?', mjseqn: 'V', mjsdeqn: 'V', insertRef: 'TT', insertCite: 'T', insertAllCited: 'T', figure: 'V?', url: 'V', verb: 'V', preformatted: 'V', kbd: 'V', samp: 'V', command: 'V', env: 'V', option: 'V', out: 'V', special: 'V',
    dontrun: 'V', alias: 'V', name: 'V', Rdversion: 'V', synopsis: 'V', RdOpts: 'V', docType: 'T',
    code: 'R', dontshow: 'R', donttest: 'R', testonly: 'R', dontdiff: 'R', examples: 'R', usage: 'R', Sexpr: 'R' };
  const ZERO = new Set(['R', 'dots', 'ldots', 'cr', 'tab', 'l', 'loadmathjax']);
  const MJ = { mjeqn: 'eqn', mjseqn: 'eqn', mjdeqn: 'deqn', mjsdeqn: 'deqn' };   // mathjaxr 套件的寫法
  const alpha = c => c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z';
  function parse(s) {
    s = s.replace(/\r\n?/g, '\n');
    if (/\\(re)?newcommand/.test(s)) s = expand(s);   // 先把作者自訂的巨集展開
    let p = 0; const n = s.length;
    const ws = () => { while (p < n && /\s/.test(s[p])) p++; };
    // 讀一個 {…}；mode：T 文字／R 程式／V 照抄
    function group(mode, eq) {
      if (s[p] !== '{') return null;
      p++; const c = mode === 'V' ? verb(eq) : body(mode, true);
      if (s[p] === '}') p++;
      return c;
    }
    function verb(eq) {
      let o = '', d = 1;
      while (p < n) {
        const c = s[p];
        if (c === '\\' && p + 1 < n && '\\%{}'.includes(s[p + 1])) { const e = s[p + 1]; if (eq || e === '{' || e === '}') o += c; o += e; p += 2; continue; }
        if (c === '%' && !eq) { while (p < n && s[p] !== '\n') p++; continue; }
        if (c === '{') d++; else if (c === '}' && --d === 0) break;
        o += c; p++;
      }
      return [{ t: '#', s: o }];
    }
    function body(mode, inner) {
      const out = []; let buf = '', d = 1, q = '';
      const flush = () => { if (buf) { out.push({ t: '#', s: buf }); buf = ''; } };
      while (p < n) {
        const c = s[p];
        if (c === '%') {                              // Rd 註解：整行都是註解就連換行一起拿掉
          const alone = /(^|\n)[ \t]*$/.test(buf) && (buf || !out.length || p === 0 || s[p - 1] === '\n');
          while (p < n && s[p] !== '\n') p++;
          if (alone && s[p - 1] !== undefined && buf.includes('\n') || (alone && !buf)) { buf = buf.replace(/[ \t]*$/, ''); p++; }
          continue;
        }
        if (mode === 'R' && c === '#' && !q) {         // R 註解：引號不算字串
          while (p < n && s[p] !== '\n') {
            if (s[p] === '\\' && '\\%{}'.includes(s[p + 1])) { buf += s[p + 1]; p += 2; continue; }
            if (s[p] === '\\' && alpha(s[p + 1] || '')) { const m = /^\\(dots|ldots|link|code|dontrun|donttest|dontshow)\b/.exec(s.slice(p, p + 12)); if (m) { flush(); out.push(macro('R')); continue; } }
            if (s[p] === '{') d++; else if (s[p] === '}') { if (d === 1 && inner) break; d--; }
            buf += s[p++];
          }
          continue;
        }
        if (c === '\\') {
          const e = s[p + 1] || '';
          if (mode === 'R') {
            if (e === '\\' || e === '%') {
              // 字串裡的 \\" ＝ R 的 \"：一起吃掉，才不會誤判字串結束
              if (q && e === '\\' && s[p + 2] === q) { buf += '\\' + q; p += 3; continue; }
              if (q && e === '\\' && s[p + 2] === '\\' && s[p + 3] === '\\') { buf += '\\\\'; p += 4; continue; }
              buf += e; p += 2; continue;
            }
            if (q) { if (e === q) { buf += '\\' + e; p += 2; continue; } if (!/^\\(link|var)\b/.test(s.slice(p, p + 6))) { buf += '\\'; p++; continue; } }
            else if (e === '{' || e === '}') { buf += e; p += 2; continue; }
            else if (!alpha(e)) { buf += '\\'; p++; continue; }
          } else if ('\\%{}'.includes(e)) { buf += e; p += 2; continue; }
          else if (!alpha(e)) { buf += '\\'; p++; continue; }
          flush(); const m = macro(mode); if (Array.isArray(m)) out.push(...m); else if (m) out.push(m); continue;
        }
        if (mode === 'R') {
          if (q) { if (c === q) q = ''; }
          else if (c === '"' || c === "'" || c === '`') q = c;
          else if (c === '{') d++; else if (c === '}') { if (d === 1 && inner) break; d--; }
        } else if (c === '}') { if (inner) break; p++; continue; }
        else if (c === '{') { flush(); p++; out.push({ t: '{', a: [body(mode, true)] }); if (s[p] === '}') p++; continue; }
        if (c === '#' && s[p - 1] === '\n' && /^#(ifdef|ifndef|endif)\b/.test(s.slice(p, p + 8))) {
          if (/^#ifdef\s+windows/.test(s.slice(p, p + 20))) { const k = s.indexOf('\n#endif', p); if (k > 0) p = k + 1; }
          while (p < n && s[p] !== '\n') p++; continue;
        }
        buf += c; p++;
      }
      flush(); return out;
    }
    function macro(mode) {
      p++; let name = ''; while (p < n && /[A-Za-z0-9]/.test(s[p])) name += s[p++];
      if (ZERO.has(name)) { if (s.startsWith('{}', p)) p += 2; return { t: name, a: [] }; }
      let opt = ''; if (s[p] === '[') { const k = s.indexOf(']', p); if (k > 0) { opt = s.slice(p + 1, k); p = k + 1; } }
      const spec = A[name] || 'T', a = [];
      if (spec === '*') { for (let i = 0; i < 2; i++) { const q0 = p; if (i) ws(); if (s[p] === '{') a.push(group('T')); else { p = q0; break; } } return { t: 'item', a }; }
      if (MJ[name]) name = MJ[name];
      const eq = name === 'eqn' || name === 'deqn';
      for (const k of spec) {
        if (k === '?') { const q0 = p; ws(); if (s[p] === '{') a.push(group('V', eq)); else p = q0; continue; }
        const q0 = p; ws(); if (s[p] !== '{') { p = q0; break; } a.push(group(k, eq));
      }
      return { t: name, a, opt };
    }
    return body('T', false).filter(x => x.t !== '#');
  }
  function expand(s) {
    const defs = {}; s = s.replace(/^[ \t]*\\(?:re)?newcommand\{\\?([A-Za-z0-9]+)\}\{((?:[^{}]|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*)\}[ \t]*\n?/gm, (_, k, v) => { defs[k] = v; return ''; });
    s = s.replace(/\\(re)?newcommand/g, '\\special');
    for (let i = 0; i < 4; i++) for (const k in defs) {
      const re = new RegExp('\\\\' + k + '(?![A-Za-z0-9])((?:\\{(?:[^{}]|\\{[^{}]*\\})*\\})*)', 'g');
      s = s.replace(re, (_, g) => { const args = g.match(/\{(?:[^{}]|\{[^{}]*\})*\}/g) || []; const need = Math.max(0, ...[...defs[k].matchAll(/#(\d)/g)].map(m => +m[1])); return defs[k].replace(/#(\d)/g, (_, j) => (args[j - 1] || '{}').slice(1, -1)) + args.slice(need).join(''); });
    }
    return s;
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safe = u => /^(https?:|mailto:)/i.test(u.trim()) ? u.trim() : '';
  // 純文字（用在標題、程式）
  function text(c) {
    if (!c) return '';
    return c.map(x => {
      if (x.t === '#') return x.s;
      const a = x.a || [], f = i => text(a[i]);
      switch (x.t) {
        case 'R': return 'R'; case 'dots': case 'ldots': return '...'; case 'cr': return '\n'; case 'tab': return '\t'; case 'l': case 'loadmathjax': case 'insertAllCited': return ''; case 'insertRef': case 'insertCite': return '[' + f(0) + ']';
        case 'dQuote': return '“' + f(0) + '”'; case 'sQuote': return '‘' + f(0) + '’';
        case 'method': case 'S3method': return f(0); case 'S4method': return f(0);
        case 'href': return f(1); case 'eqn': case 'deqn': return a[1] ? f(1) : f(0);
        case 'if': return /html|TRUE/.test(f(0)) ? f(1) : ''; case 'ifelse': return /html|TRUE/.test(f(0)) ? f(1) : f(2);
        case 'enc': return f(0); case 'doi': return 'doi:' + f(0); case 'figure': return alt(a); case 'Sexpr': case 'special': case 'out': case 'CRANpkg_': return '';
        default: return a.map(text).join('');
      }
    }).join('');
  }
  const alt = a => { const o = text(a[1]); const m = /alt\s*=\s*['"]([^'"]*)['"]/.exec(o); return m ? m[1] : /^options:/.test(o) ? '' : o; };
  // 用法與範例：R 自己印說明頁時的寫法（## Not run: 等）
  function code(c, kind) {
    return c.map(x => {
      if (x.t === '#') return x.s;
      const a = x.a || [], f = i => code(a[i] || [], kind);
      switch (x.t) {
        case 'dots': case 'ldots': return '...'; case 'R': return 'R'; case 'l': return '\\l';
        case 'dontrun': { const b = f(0); return b.includes('\n') ? '## Not run:' + (b.startsWith('\n') ? '' : '\n') + b.replace(/\s*$/, '\n') + '## End(Not run)' : '## Not run: ' + b.trim() + '\n## End(Not run)'; }
        case 'donttest': case 'dontdiff': return f(0).replace(/^\n/, '');
        case 'dontshow': case 'testonly': return "## Don't show:\n" + f(0).replace(/^\n/, '').replace(/\s*$/, '\n') + "## End(Don't show)";
        case 'method': case 'S3method': { const g = f(0), k = f(1); return k === 'default' ? `## Default S3 method:\n${g}` : `## S3 method for class '${k}'\n${g}`; }
        case 'S4method': return `## S4 method for signature '${f(1)}'\n${f(0)}`;
        case 'if': case 'ifelse': case 'Sexpr': case 'special': return kind === 'usage' ? text([x]) : text([x]);
        case '{': return '{' + f(0) + '}';
        default: return a.length ? f(a.length - 1) : '\\' + x.t;
      }
    }).join('');
  }
  // 說明文字 → HTML。link(套件, 主題, 顯示HTML) 由呼叫的人決定怎麼連
  function html(c, link) {
    const H = c => html(c, link);
    let o = '', para = '';
    const fl = () => { if (para.trim()) o += '<p>' + para.trim() + '</p>'; para = ''; };
    const block = h => { fl(); o += h; };
    for (const x of c || []) {
      const a = x.a || [], inl = i => H1(a[i]);
      if (x.t === '#') { const ps = x.s.split(/\n[ \t]*\n/); ps.forEach((t, i) => { if (i) fl(); para += esc(t); }); continue; }
      switch (x.t) {
        case 'itemize': case 'enumerate': { const g = x.t === 'itemize' ? 'ul' : 'ol', its = split(a[0]); block(`<${g}>${its.map(i => '<li>' + strip(H(i)) + '</li>').join('')}</${g}>`); break; }
        case 'describe': block('<dl>' + (a[0] || []).filter(i => i.t === 'item').map(i => `<dt>${H1(i.a[0])}</dt><dd>${strip(H(i.a[1]))}</dd>`).join('') + '</dl>'); break;
        case 'preformatted': block('<pre>' + esc(text(a[0]).replace(/^\n|\s+$/g, '')) + '</pre>'); break;
        case 'deqn': block('<p class="deqn">' + esc(text(a[1] && a[1][0]?.s?.trim() ? a[1] : a[0]).trim()) + '</p>'); break;
        case 'tabular': { const rows = [[[]]]; for (const y of a[1] || []) { const r = rows[rows.length - 1]; if (y.t === 'cr') rows.push([[]]); else if (y.t === 'tab') r.push([]); else r[r.length - 1].push(y); }
          block('<div class="tw"><table>' + rows.filter(r => text(r.flat()).trim()).map(r => '<tr>' + r.map(d => '<td>' + H1(d) + '</td>').join('') + '</tr>').join('') + '</table></div>'); break; }
        case 'subsection': block(`<h4>${H1(a[0])}</h4>` + H(a[1])); break;
        case 'if': if (/html|TRUE/.test(text(a[0]))) para += H1(a[1]); break;
        case 'ifelse': para += /html|TRUE/.test(text(a[0])) ? H1(a[1]) : H1(a[2]); break;
        case 'cr': para += '<br>'; break;
        case 'item': block('<p>• ' + a.map(H1).join('：') + '</p>'); break;
        default: para += inline(x, inl, link);
      }
    }
    // 整段沒有分段又沒有區塊時，照樣包成一段
    fl(); return o;
    function H1(d) { return inlineAll(d, link); }
  }
  const strip = h => /^<p>[^]*<\/p>$/.test(h) && h.indexOf('<p>', 3) < 0 && !/<(ul|ol|dl|pre|div|h4)/.test(h) ? h.slice(3, -4) : h;
  function split(c) { const its = []; for (const y of c || []) { if (y.t === 'item') its.push(y.a.length ? y.a.flat() : []); else if (its.length) its[its.length - 1].push(y); } return its; }
  function inlineAll(c, link) { return (c || []).map(x => x.t === '#' ? esc(x.s) : ['itemize', 'enumerate', 'describe', 'preformatted', 'tabular'].includes(x.t) ? html([x], link) : inline(x, i => inlineAll((x.a || [])[i], link), link)).join(''); }
  function inline(x, f, link) {
    const a = x.a || [], T = i => text(a[i]);
    switch (x.t) {
      case 'code': case 'verb': case 'kbd': case 'samp': case 'command': case 'env': case 'option': case 'file': return `<code>${f(0)}</code>`;
      case 'emph': case 'var': case 'dfn': case 'cite': return `<em>${f(0)}</em>`; case 'strong': case 'bold': case 'b': case 'acronym_': return `<b>${f(0)}</b>`;
      case 'link': case 'linkS4class': { const o = x.opt || ''; let pk = '', tp = T(0); if (o.startsWith('=')) tp = o.slice(1); else if (o.includes(':')) { [pk, tp] = o.split(':'); } else if (o) pk = o; return link ? link(pk, tp, f(0)) : f(0); }
      case 'url': { const u = T(0).trim(), h = safe(u); return h ? `<a href="${esc(h)}" target="_blank" rel="noopener">${esc(u)}</a>` : esc(u); }
      case 'href': { const h = safe(T(0)); return h ? `<a href="${esc(h)}" target="_blank" rel="noopener">${f(1) || esc(h)}</a>` : f(1); }
      case 'email': return esc(T(0)); case 'doi': { const d = T(0).trim(); return `<a href="https://doi.org/${encodeURI(d)}" target="_blank" rel="noopener">doi:${esc(d)}</a>`; }
      case 'eqn': return `<i class="eqn">${esc(T(a[1] && T(1).trim() ? 1 : 0))}</i>`;
      case 'figure': return esc(alt(a)); case 'Sexpr': case 'special': case 'out': return '';
      case 'if': return /html|TRUE/.test(T(0)) ? f(1) : ''; case 'ifelse': return /html|TRUE/.test(T(0)) ? f(1) : f(2);
      case 'sQuote': case 'dQuote': return (x.t[0] === 's' ? '‘' : '“') + f(0) + (x.t[0] === 's' ? '’' : '”');
      case 'loadmathjax': case 'insertAllCited': return ''; case 'insertRef': case 'insertCite': return '[' + f(0) + ']';
      case 'cr': return '<br>'; case 'tab': return ' '; case 'item': return a.map((_, i) => f(i)).join('：');
      default: return a.length ? a.map((_, i) => f(i)).join('') : esc(text([x]));
    }
  }
  // 一份 .Rd → 一頁
  const one = s => s.replace(/\s+/g, ' ').trim();
  function page(src, file) {
    const d = parse(src), get = t => d.find(x => x.t === t), txt = t => { const x = get(t); return x ? one(text(x.a[0])) : ''; };
    const pg = { file, name: txt('name') || file.replace(/\.[Rr]d$/, ''), title: txt('title'), type: txt('docType'),
      aliases: d.filter(x => x.t === 'alias').map(x => one(text(x.a[0]))), kw: d.filter(x => x.t === 'keyword').map(x => one(text(x.a[0]))),
      usage: get('usage') ? trim(code(get('usage').a[0], 'usage')) : '', ex: get('examples') ? trim(code(get('examples').a[0], 'ex')) : '',
      args: [], secs: [] };
    const ar = get('arguments'); if (ar) pg.args = (ar.a[0] || []).filter(x => x.t === 'item').map(x => [one(text(x.a[0])), x.a[1] || []]);
    for (const t of ['description', 'details', 'format', 'value', 'note', 'source', 'references', 'author', 'seealso']) { const x = get(t); if (x && text(x.a[0]).trim()) pg.secs.push([t, null, x.a[0]]); }
    d.filter(x => x.t === 'section').forEach(x => pg.secs.push(['section', one(text(x.a[0])), x.a[1] || []]));
    return pg;
  }
  const trim = s => s.replace(/^(\s*\n)+/, '').replace(/\s+$/, '').replace(/[ \t]+$/gm, '');
  return { parse, page, html, text, code, strip };
})();
if (typeof module !== 'undefined') module.exports = RD;
