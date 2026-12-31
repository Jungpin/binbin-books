/* 翻翻R宇宙 app.js（試用版 v0.6，2026-12-31）
   只有一本書：讀者選主題和套件，書就去 CRAN 的 GitHub 鏡像（github.com/cran）拿那個套件的原始說明檔，
   當場排成「介紹頁＋低中高三章」。有人工中文版的套件（data/zh/<套件>.js）會套上中文，其他的自動組書。 */
/* 授權：MIT（licenses/MIT.txt）；裡面的中文說明文字 CC BY-NC-SA 4.0。詳見 授權.txt */
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RAW = 'https://raw.githubusercontent.com/cran/';
const ZH_PKGS = new Set(['forecast']);            // 有完整中文版的套件
const CHN = ['', '第一章・低', '第二章・中', '第三章・高'], LVN = ['數據', '低', '中', '高'];
const BASE = new Set(['base', 'stats', 'utils', 'graphics', 'grDevices', 'methods', 'datasets', 'tools', 'grid', 'splines', 'stats4', 'parallel', 'compiler', 'tcltk']);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('rverse_' + k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem('rverse_' + k, JSON.stringify(v)); } catch (e) { } };
let VIEW, VZ, ZH, LIST = new Map(), BOOK = null, seq = 0;   // VIEW、VZ：目前主題的名單與中文；ZH：各主題共用
const url = (...a) => '#/' + [VIEW.id, ...a].map(encodeURIComponent).join('/');
const theme = t => ZH.themes[t] || t;

// 書自己的資料用 <script> 載入，這樣雙擊 index.html 也讀得到（瀏覽器不准網頁用 fetch 讀電腦裡的檔案）
const data = (k, f) => window.RV_DATA?.[k] ? Promise.resolve(RV_DATA[k]) : new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = f; s.onload = () => window.RV_DATA?.[k] ? ok(RV_DATA[k]) : no(new Error(f)); s.onerror = () => no(new Error('少了檔案 ' + f)); document.head.append(s);
});

// ---------- 啟動與換頁 ----------
async function start() {
  if (/^http/.test(location.protocol)) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); }
  ZH = await data('zh', 'data/views/zh.js');
  addEventListener('hashchange', route); await route();
}
// 換主題：只載入選到的那一份，載過的留著
function openTheme(t, v, z) {
  if (VIEW && VIEW.id === t) return;
  if (VIEW) Object.assign(FIND, { q: '', g: -1, c: 0, n: 0 });
  VIEW = v; VZ = z; LIST = new Map(v.pkgs.map(p => [p.n, p])); IDX = null; save('theme', t);
}
async function route() {
  const my = ++seq;
  let p; try { p = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); } catch (e) { p = ['']; }
  scrollTo(0, 0); document.body.classList.remove('cardpage');
  const last = load('theme', ''), t = ZH.open[p[0]] ? p.shift() : p[0] === 'b' ? 'TimeSeries' : ZH.open[last] ? last : 'TimeSeries';
  try { const [v, z] = await Promise.all([data(t, `data/views/${t}.js`), data(t + '_zh', `data/views/${t}_zh.js`)]); if (my !== seq) return; openTheme(t, v, z); }
  catch (e) { if (my === seq) $('#view').innerHTML = `<div class="panel"><h2>「${esc(theme(t))}」這個主題沒有打開</h2><p>${esc(e.message)}。請確認整個資料夾都在。</p><a class="btn" href="#/TimeSeries">回到時間序列</a></div>`; return; }
  if (p[0] === 'about') { tabs(''); return showAbout(); }
  if (p[0] !== 'b' || !LIST.has(p[1])) { tabs('home'); return showCover(); }
  if (!BOOK || BOOK.n !== p[1]) {
    showWait(p[1]); const slow = setTimeout(() => { if (my === seq && $('#pt')) $('#pg').insertAdjacentHTML('afterend', '<p class="note">網路有點慢，還在等。也可以先按下面的「選套件」換一個。</p>'); }, 12000);
    try { const b = await openBook(p[1], (i, n, t) => { if (my === seq) wait(i, n, t); }); if (my !== seq) return; BOOK = b; }
    catch (e) { if (my === seq) showFail(p[1], e); return; } finally { clearTimeout(slow); }
  }
  save('last', BOOK.n);
  if (p[2] === 'c' && /^[123]$/.test(p[3])) return showChapter(+p[3]);
  if (p[2] === 'f' && BOOK.by.has(p[3])) return showCard(BOOK.by.get(p[3]));
  if (p[2] === 'find') return showFind();
  showIntro();
}
function tabs(on) {
  const b = BOOK && LIST.has(BOOK.n) ? BOOK.n : load('last', ''), ok = LIST.has(b);
  const T = [['home', '📚', '選套件', url()], ['intro', '📖', '介紹頁', url('b', b)], ['c1', '1️⃣', '低', url('b', b, 'c', 1)], ['c2', '2️⃣', '中', url('b', b, 'c', 2)], ['c3', '3️⃣', '高', url('b', b, 'c', 3)], ['find', '🔤', '找函式', url('b', b, 'find')]];
  $('#tabs').innerHTML = T.map(([k, i, l, h]) => k === 'home' || ok ? `<a href="${h}" class="${k === on ? 'on' : ''}"><span>${i}</span>${l}</a>` : `<a class="off" aria-disabled="true"><span>${i}</span>${l}</a>`).join('');
}

// ---------- 📚 封面：選主題、選套件 ----------
const catZh = i => { const e = VIEW.cats[i - 1]; return (VZ.cats[e] || [e])[0]; };
function row(p) {
  const zh = ZH_PKGS.has(p.n);
  return `<li><a href="${url('b', p.n)}"><span class="n">${esc(p.n)}</span><span class="z">${esc(p.t)}<small>${p.c.slice(0, 3).map(i => esc(catZh(i))).join('・')}${p.c.length > 3 ? '…' : ''}</small></span><span class="s">${zh ? '<span class="tag full">完整中文版</span>' : '<span class="tag auto">自動組書</span>'}</span></a></li>`;
}
// 搜尋：每個關鍵字都要符合；中文會比對用途的中文名稱與說明，也會換成常見的英文說法再找
const FIND = { q: '', g: -1, c: 0, n: 0 }, STEP = 20;
const words = q => q.toLowerCase().split(/[\s,，、。;；]+/).filter(Boolean).flatMap(cutZh);
// 中文連著打（例如「股票預測」）：認得的詞拆開來，「的、分析、資料、模型…」這類字略過；有不認得的字就整串照原樣找
function cutZh(w) {
  index(); if (!/^[^\x00-\x7f]+$/.test(w) || SYN.some(([z]) => z === w) || IDX.some(x => x.cz.includes(w))) return [w];
  const o = []; let r = w;
  while (r) { const y = SYN.find(([z]) => r.startsWith(z)); if (y) { o.push(y[0]); r = r.slice(y[0].length); continue; } const m = /^(的|和|與|分析|資料|模型|套件|方法|工具|函式)/.exec(r); if (!m) return [w]; r = r.slice(m[0].length); }
  return o.length ? o : [w];
}
let IDX = null, SYN = null;
function index() {
  if (IDX) return IDX;
  SYN = ZH.syn.flatMap(([z, e]) => { const t = e.split(' ').map(w => w.replace(/_/g, ' ')); const zs = z.split(' '); return zs.map(w => [w, t, zs]); }).sort((x, y) => y[0].length - x[0].length);
  return IDX = VIEW.pkgs.map(p => ({ p, name: p.n.toLowerCase(), kw: ' ' + (ZH.kw[p.n] || '') + ' ', en: ' ' + p.t.toLowerCase(), cz: p.c.map(catZh).join(' '), cd: p.c.map(i => (VZ.cats[VIEW.cats[i - 1]] || ['', ''])[1]).join(' ') + ' ' + p.c.map(i => VIEW.cats[i - 1].toLowerCase()).join(' ') }));
}
// 一個關鍵字對一個套件的分數；0 ＝不符合
function hit(x, w) {
  if (x.name === w) return 100; if (x.name.startsWith(w)) return 40; if (x.name.includes(w)) return 25;
  if (x.en.includes(w)) return 15; if (x.cz.includes(w)) return 12;
  const y = /[^\x00-\x7f]/.test(w) && SYN.find(([z]) => z === w);
  if (x.kw.includes(w) || y && y[2].some(z => x.kw.includes(' ' + z + ' '))) return 13;
  if (y && y[1].some(t => new RegExp('[^a-z]' + t).test(x.en) || t.length > 4 && x.name.includes(t))) return 14;
  if (y && y[2].some(z => x.cz.includes(z))) return 12;
  return x.cd.includes(w) ? 5 : 0;
}
const groupCats = g => VZ.groups[g][1].map(e => VIEW.cats.indexOf(e) + 1);
function search(q, g, c) {
  const W = words(q), G = g >= 0 ? groupCats(g) : null, out = [];
  for (const x of index()) {
    if (c ? !x.p.c.includes(c) : G && !x.p.c.some(i => G.includes(i))) continue;
    let s = 0; for (const w of W) { const h = hit(x, w); if (!h) { s = -1; break; } s += h; }
    if (s >= 0) out.push([s + (ZH_PKGS.has(x.p.n) ? 3 : 0) + (x.p.k ? 2 : 0), x.p]);
  }
  return out.sort((x, y) => y[0] - x[0] || x[1].n.localeCompare(y[1].n)).map(x => x[1]);
}
function showCover() {
  $('#view').innerHTML = `<section class="cover"><h1>翻翻R宇宙</h1><p>你選套件，書就翻給你輕鬆讀</p></section>
  <div class="panel">
    <div class="pick"><label for="th"><b>① 選主題</b></label><select id="th">${ZH.areas.map(([a, x]) => `<optgroup label="${esc(a)}">${x.filter(k => ZH.open[k]).map(k => `<option value="${k}"${k === VIEW.id ? ' selected' : ''}>${esc(theme(k))}（${ZH.open[k].n} 個套件）</option>`).join('')}</optgroup>`).join('')}</select></div>
    <div class="pick"><label for="q"><b>② 找套件</b></label><input type="search" id="q" placeholder="例如：${esc(ZH.open[VIEW.id].h)}（中英文都可以）" autocomplete="off" value="${esc(FIND.q)}"></div>
    <div class="fchips" id="gs" role="group" aria-label="用途"></div><div class="fchips sub" id="cs" role="group" aria-label="細分用途"></div>
    <p class="hint" id="cap" role="status"></p><div id="none"></div><ul class="list" id="lst"></ul><div class="bar"><button class="btn" id="more" hidden></button><span class="hint" id="cnt"></span></div>
  </div>`;
  const chip = (k, v, on, t, n) => `<button type="button" data-${k}="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}"${n || on ? '' : ' disabled'}>${esc(t)}<small>${n}</small></button>`;
  const go = o => { Object.assign(FIND, { n: 0 }, o); if (o.q !== undefined && $('#q').value !== o.q) $('#q').value = o.q; draw(); };
  const draw = () => {
    const { q, g, c } = FIND, W = words(q), plain = !W.length && g < 0;
    let a = search(q, g, c);
    if (plain) a.sort((x, y) => ZH_PKGS.has(y.n) - ZH_PKGS.has(x.n) || y.k - x.k || x.n.localeCompare(y.n));
    const first = plain && VIEW.pkgs.filter(p => p.k).length || STEP, lim = first + FIND.n * STEP, seen = Math.min(lim, a.length);
    $('#gs').innerHTML = chip('g', -1, g < 0, '不限用途', search(q, -1, 0).length) + VZ.groups.map(([z], i) => chip('g', i, i === g, z, search(q, i, 0).length)).join('');
    const sub = g >= 0 ? groupCats(g) : [];
    $('#cs').innerHTML = sub.length > 1 ? chip('c', 0, !c, '這一類全部', search(q, g, 0).length) + sub.map(i => chip('c', i, i === c, catZh(i), search(q, g, i).length)).join('') : '';
    $('#cap').textContent = c ? (VZ.cats[VIEW.cats[c - 1]] || ['', ''])[1] + '。' : plain && !VIEW.pkgs.some(p => p.k) ? '還沒有想法的話，可以先點一個用途，或從下面開始翻：' : plain ? '還沒有想法的話，先從這個主題的核心套件開始（CRAN 的主題維護者選的）：' : '';
    $('#lst').innerHTML = a.slice(0, seen).map(row).join('');
    $('#cnt').textContent = a.length ? `已列出 ${seen}／共 ${a.length} 個` : '';
    const m = $('#more'); m.hidden = seen >= a.length; m.textContent = `再看 ${Math.min(STEP, a.length - seen)} 個`;
    $('#none').innerHTML = a.length ? '' : relax(q, g, c, W); if (!a.length) elsewhere(q);
    if (seen > 60 && seen < a.length) $('#cnt').textContent += '。再加一個關鍵字，會比較快找到。';
  };
  // 找不到時，只提供真的找得到東西的放寬方法
  function relax(q, g, c, W) {
    const o = [];
    if (c) o.push(['這一類全部都找', { c: 0 }, search(q, g, 0).length]);
    if (g >= 0) o.push(['不限用途', { g: -1, c: 0 }, search(q, -1, 0).length]);
    if (W.length > 1) W.forEach((w, i) => { const r = W.filter((_, j) => j !== i).join(' '); o.push([`拿掉「${w}」`, { q: r }, search(r, g, c).length]); });
    const ok = o.filter(x => x[2]); relax.o = ok;
    return `<div class="none"><p><b>沒有找到。</b>${ok.length ? '可以這樣放寬：' : '換個說法試試看，例如「' + esc(ZH.open[VIEW.id].h) + '」，或直接打套件的英文名稱。'}</p><div class="bar">${ok.map((x, i) => `<button class="btn" data-r="${i}">${esc(x[0])}（${x[2]} 個）</button>`).join('')}<button class="btn" data-r="x">全部清除，重新找</button></div><div id="else"></div></div>`;
  }
  // 名稱對得上、但收在別的主題的套件
  async function elsewhere(q) {
    const s = q.trim().toLowerCase(); if (!/^[a-z][a-z0-9.]+$/.test(s)) return;
    let A; try { A = await data('all', 'data/views/all.js'); } catch (e) { return; }
    const f = Object.keys(A.w).filter(n => n.toLowerCase().startsWith(s) && !LIST.has(n)).sort((x, y) => x.length - y.length || x.localeCompare(y)).slice(0, 6), box = $('#else');
    if (box && FIND.q === q && f.length) box.innerHTML = `<p>別的主題有：</p><div class="bar">${f.map(n => `<a class="btn" href="#/${A.ids[A.w[n][0]]}/b/${encodeURIComponent(n)}">${esc(n)}（${esc(theme(A.ids[A.w[n][0]]))}）</a>`).join('')}</div>`;
  }
  $('#th').onchange = e => { location.hash = '#/' + e.target.value; };
  $('#q').oninput = e => go({ q: e.target.value });
  $('#gs').onclick = e => { const b = e.target.closest('button'); if (b) { go({ g: +b.dataset.g, c: 0 }); $('#gs .on').focus(); } };
  $('#cs').onclick = e => { const b = e.target.closest('button'); if (b) { go({ c: +b.dataset.c }); $('#cs .on').focus(); } };
  $('#none').onclick = e => { const b = e.target.closest('button'); if (b) { go(b.dataset.r === 'x' ? { q: '', g: -1, c: 0 } : relax.o[b.dataset.r][1]); $('#q').focus(); } };
  $('#more').onclick = () => { const k = $$('#lst li').length; go({ n: FIND.n + 1 }); const nx = $$('#lst li a')[k]; if (nx) nx.focus({ preventScroll: true }); };
  draw();
}

// ---------- 等一等 ----------
function showWait(n) {
  tabs('');
  $('#view').innerHTML = `<div class="wait" role="status"><div class="flipbook" aria-hidden="true"><i></i><i></i><i></i></div><h2>正在翻到 ${esc(n)}…</h2><progress id="pg" max="1"></progress><p id="pt" class="hint">去拿套件的原始說明檔</p></div>`;
}
function wait(i, n, t) { const g = $('#pg'); if (!g) return; if (n) { g.max = n; g.value = i; } $('#pt').textContent = t; }
function showFail(n, e) {
  $('#view').innerHTML = `<div class="panel"><h2>${esc(n)} 沒有翻開</h2><p>${esc(e.message || e)}</p><div class="bar"><button class="btn p" id="again">再試一次</button><a class="btn" href="${url()}">選別的套件</a><a class="btn" target="_blank" rel="noopener" href="https://cran.r-project.org/package=${encodeURIComponent(n)}">到 CRAN 看原網頁</a></div></div>`;
  $('#again').onclick = route;
}

// ---------- 去拿套件的原始檔 ----------
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function grab(u) {
  for (let i = 0; ; i++) {
    let r = null, b = null; try { r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (r.ok) b = await r.arrayBuffer(); } catch (e) { r = null; }
    if (b) { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); } }
    if (r && r.status === 404) return null;
    if (i >= 3) throw new Error(r ? (r.status === 429 ? '拿資料的次數太多，GitHub 請我們等一下。過幾分鐘再試。' : `資料來源回應 ${r.status}。`) : '連不上資料來源（raw.githubusercontent.com）。請檢查網路。');
    await sleep(600 * 2 ** i);
  }
}
async function pool(a, k, f) { let i = 0; await Promise.all(Array.from({ length: k }, async () => { while (i < a.length) { const j = i++; await f(a[j], j); } })); }
function dcf(t) { const o = {}; let k = ''; for (const l of t.split(/\r?\n/)) { const m = /^([A-Za-z@/.\-0-9]+):\s*(.*)$/.exec(l); if (m) { k = m[1]; o[k] = m[2]; } else if (k && /^\s/.test(l)) o[k] += ' ' + l.trim(); } return o; }
// 翻過的套件存在瀏覽器的 IndexedDB（雙擊打開和放在網站上都能用）；存不了也不影響閱讀
const idb = () => new Promise((ok, no) => { const q = indexedDB.open('rverse', 1); q.onupgradeneeded = () => q.result.createObjectStore('src'); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => no(q.error); });
async function store(mode, f) { try { const d = await idb(); return await new Promise((ok, no) => { const t = d.transaction('src', mode), q = f(t.objectStore('src')); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }); } catch (e) { return null; } }
async function source(n, tick) {
  const old = await store('readonly', o => o.get(n));
  let d; try { d = await grab(`${RAW}${n}/HEAD/DESCRIPTION`); } catch (e) { if (old) return { ...old, offline: true }; throw e; }
  if (d === null) throw new Error('CRAN 的 GitHub 鏡像裡找不到這個套件。');
  const v = dcf(d).Version;
  if (old && old.v === v) return old;
  const [ns, md] = await Promise.all([grab(`${RAW}${n}/HEAD/NAMESPACE`), grab(`${RAW}${n}/HEAD/MD5`)]);
  if (md === null) throw new Error('這個套件沒有檔案清單，書不知道要拿哪些頁。');
  const files = md.split(/\r?\n/).map(l => l.replace(/^\S+\s+\*?/, '')).filter(Boolean);
  const man = files.filter(f => /^man\/(unix\/)?[^/]+\.[Rr]d$/.test(f)), mac = files.filter(f => /^man\/macros\/[^/]+\.[Rr]d$/.test(f));
  const src = {}; let done = 0; const miss = [];
  await pool([...mac, ...man], 10, async f => { try { src[f] = await grab(`${RAW}${n}/HEAD/${f.split('/').map(encodeURIComponent).join('/')}`); if (src[f] === null) miss.push(f); } catch (e) { miss.push(f); } tick(++done, man.length + mac.length, `拿到第 ${done} / ${man.length + mac.length} 頁說明`); });
  if (man.length && miss.length > man.length / 2) throw new Error('大部分的說明頁都沒拿到，可能是網路不穩或拿太多次。過幾分鐘再試。');
  const o = { v, d, ns: ns || '', src, miss, doc: files.filter(f => /^inst\/doc\/[^/]+\.(html|pdf)$/.test(f)).map(f => f.slice(9)), at: new Date().toISOString().slice(0, 10) };
  if (!miss.length) await store('readwrite', st => st.put(o, n));
  return o;
}

// ---------- 把原始檔排成一本 ----------
function exportsOf(ns) {
  const t = ns.replace(/#.*$/gm, ''), ex = new Set(), pat = [], s3 = new Set();
  for (const m of t.matchAll(/\bexport(?:Methods|Classes)?\s*\(([^)]*)\)/g)) m[1].split(',').forEach(x => { x = x.trim().replace(/^["'`]|["'`]$/g, ''); if (x) ex.add(x); });
  for (const m of t.matchAll(/\bexportPattern\s*\(\s*(["'])(.*?)\1/g)) { try { pat.push(new RegExp(m[2].replace(/\\\\/g, '\\').replace(/\[\[:alpha:\]\]/g, '[A-Za-z]').replace(/\[:alpha:\]/g, 'A-Za-z').replace(/\[:alnum:\]/g, 'A-Za-z0-9'))); } catch (e) { } }
  for (const m of t.matchAll(/\bS3method\s*\(\s*["'`]?([^,"'`]+)["'`]?\s*,\s*["'`]?([^,"'`)]+)["'`]?/g)) s3.add(m[1].trim() + '.' + m[2].trim());
  return { has: x => ex.has(x) || pat.some(r => r.test(x)), s3 };
}
async function openBook(n, tick) {
  const s = await source(n, tick); tick(0, 0, '排版中');
  let zh = null; if (ZH_PKGS.has(n)) zh = await data('zh_' + n, `data/zh/${n}.js`);
  await sleep(0);
  const d = dcf(s.d), E = exportsOf(s.ns), pre = Object.keys(s.src).filter(f => f.startsWith('man/macros/')).map(f => s.src[f]).join('\n');
  const pages = [], bad = []; let hid = 0;
  for (const f of Object.keys(s.src)) {
    if (f.startsWith('man/macros/') || s.src[f] === null) continue;
    let p; const base = f.split('/').pop();
    try { p = RD.page((pre ? pre + '\n' : '') + s.src[f], base); } catch (e) { bad.push(base); continue; }
    p.k = base.replace(/\.[Rr]d$/, '');
    const pub = p.aliases.filter(a => E.has(a)), meth = p.aliases.filter(a => E.s3.has(a));
    // 有些作者把函式頁也標成 datasets；用法裡真的有「函式(」就當函式
    p.isData = p.type === 'data' || p.kw.includes('datasets') && !pub.some(a => p.usage.includes(a + '('));
    // 有些小套件把唯一的函式寫在套件總說明頁裡（例如 dynatopGIS），這種頁要留下來
    const top = (p.type === 'package' || /-package$/.test(p.name)) && !(pub.length && p.ex);
    if (top || p.kw.includes('internal') || p.type === 'import' || (!p.isData && !pub.length && !meth.length && !/-(class|method)/.test(p.aliases.join(' ')))) { hid++; if (top) continue; if (!(zh && zh.pages.some(x => x.k === p.k))) continue; hid--; }
    p.fns = pub.length ? pub : meth.length ? meth : p.aliases;
    p.f = pub.includes(p.name) ? p.name : pub[0] || (meth.includes(p.name) ? p.name : meth[0]) || p.name;
    pages.push(p);
  }
  const b = { n, d, v: s.v, at: s.at, offline: s.offline, miss: s.miss, bad, hid, doc: s.doc, zh, by: new Map(), topic: new Map(), ch: [[], [], [], []] };
  pages.forEach(p => p.aliases.forEach(a => { if (!b.topic.has(a)) b.topic.set(a, p); }));
  const left = new Map(pages.map(p => [p.k, p]));
  if (zh) for (const z of zh.pages) { const p = left.get(z.k); if (!p) continue; left.delete(z.k); Object.assign(p, { f: z.f, zh: z.zh, what: z.what, see: z.see, demo: z.demo, tidy: z.tidy, lv: z.lv, hand: true }); b.ch[z.lv].push(p); }
  const rest = [...left.values()];
  rest.filter(p => p.isData).forEach(p => { p.lv = 0; b.ch[0].push(p); });
  GRADE.split(rest.filter(p => !p.isData)).forEach(({ p, lv }) => { p.lv = lv; b.ch[lv].push(p); });
  b.order = [...b.ch[1], ...b.ch[0], ...b.ch[2], ...b.ch[3]]; b.order.forEach(p => b.by.set(p.k, p));
  if (!b.order.length && !pages.length) b.empty = true;
  return b;
}

// ---------- 📖 介紹頁：每個套件都用同一條「公式」 ----------
const ed = '<span class="edlab">編者補充</span>', or = '<span class="orlab">原作者的話</span>', au = '<span class="aulab">自動產生</span>';
const linkify = t => esc(t).replace(/&lt;doi:\s*([^&\s]+?)&gt;/gi, (_, d) => `<a href="https://doi.org/${encodeURI(d.replace(/&amp;/g, '&'))}" target="_blank" rel="noopener">doi:${d}</a>`).replace(/&lt;(https?:\/\/[^&\s]+(?:&amp;[^&\s]+)*)&gt;/g, (_, u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
function shortest(b) {
  if (b.zh) return { p: b.by.get(b.zh.intro.short.page), code: b.zh.intro.short.code, say: b.zh.intro.short.say };
  const c = b.order.filter(p => !p.isData && p.ex).map(p => { const code = p.ex.replace(/^## (Not run:|Don't show:)[^]*?^## End\((Not run|Don't show)\)$/gm, '').trim(); return { p, code, k: code.split('\n').filter(l => l.trim() && !/^\s*#/.test(l)).length }; }).filter(x => x.k);
  if (!c.length) return null;
  const nm = b.n.toLowerCase(), g = x => (x.p.fns.some(f => f.toLowerCase() === nm) ? -4 : 0) + (x.k < 2 ? 2 : 0) + Math.max(0, x.k - 3) + (x.p.lv - 1) * 1.5 - (/\bplot\s*\(|autoplot/.test(x.code) ? 1.5 : 0);
  return c.sort((x, y) => g(x) - g(y))[0];
}
function people(d) {
  let a = (d.Author || '').replace(/\s*\((?:[^()]|\([^()]*\))*\)/g, '').replace(/\s*<[^>]*>/g, '');
  if (!a) a = [...(d['Authors@R'] || '').matchAll(/person\(\s*(?:given\s*=\s*)?"([^"]+)"\s*,\s*(?:family\s*=\s*)?"([^"]+)"/g)].map(m => m[1] + ' ' + m[2]).join(', ');
  return a || (d.Maintainer || '').replace(/\s*<.*$/, '');
}
function bookHead(b) {
  return `<div class="bookhead"><b>${esc(b.n)}</b> <span>${esc(b.v)}</span> ${b.zh ? '<span class="tag full">完整中文版</span>' : '<span class="tag auto">自動組書</span>'}</div>`;
}
function notes(b) {
  const o = [];
  if (b.zh && b.zh.version !== b.v) o.push(`中文導讀依 ${b.zh.version} 版寫成，現在 CRAN 上是 ${b.v} 版。新增的說明頁用原文和自動分級補在各章後面。`);
  if (b.offline) o.push(`現在連不上資料來源，這是 ${b.at} 存下來的內容。`);
  if (b.miss.length || b.bad.length) o.push(`有 ${b.miss.length + b.bad.length} 頁沒拿到或讀不懂，這本少了這幾頁：${[...b.miss.map(f => f.split('/').pop()), ...b.bad].slice(0, 8).join('、')}${b.miss.length + b.bad.length > 8 ? '…' : ''}`);
  return o.map(t => `<p class="note">${esc(t)}</p>`).join('');
}
function showIntro() {
  tabs('intro');
  const b = BOOK, d = b.d, it = b.zh && b.zh.intro, L = LIST.get(b.n), sh = shortest(b);
  const web = (d.URL || '').split(/[\s,]+/).filter(u => /^https?:/.test(u));
  $('#view').innerHTML = `${bookHead(b)}${notes(b)}
  <article class="intro">
    <h1>${esc(b.n)}</h1><p class="sub">${esc(d.Title || L.t)}</p>
    <section><h2><i>1</i>這個套件解決什麼問題</h2>${it ? it.solve.map(x => `<p class="edp">${x}</p>`).join('') + ed : ''}
      <blockquote class="orig">${linkify(d.Description || '')}</blockquote>${or}</section>
    <section><h2><i>2</i>什麼時候會用到它</h2>${it ? `<ul class="edp">${it.when.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${ed}` : `<p class="edp">CRAN 的「${esc(theme(VIEW.id))}」主題把它放在${L.c.length > 1 ? '這幾類' : '這一類'}：</p><ul class="edp">${L.c.map(i => { const z = VZ.cats[VIEW.cats[i - 1]] || [VIEW.cats[i - 1], '']; return `<li><b>${esc(z[0])}</b>：${esc(z[1])}</li>`; }).join('')}</ul>${ed}`}<p class="hint" id="also"></p></section>
    <section><h2><i>3</i>先跑一小段看看</h2>${sh ? `<div id="stagebox"></div>` : '<p class="hint">這個套件的說明頁沒有可以直接執行的範例。</p>'}</section>
    <section><h2><i>4</i>三章地圖</h2>${b.empty || !b.order.length ? '<p class="hint">這個套件沒有公開函式的說明頁。</p>' : `<div class="map">${[1, 2, 3].map(l => `<div class="mcol l${l}"><h3><a href="${url('b', b.n, 'c', l)}">${CHN[l]}</a><small>（${b.ch[l].length} 頁）</small></h3>${it ? `<p>${esc(it.levels[l - 1])}</p>` : ''}<div class="chips">${b.ch[l].slice(0, 14).map(p => `<a class="chip" href="${url('b', b.n, 'f', p.k)}">${esc(p.f)}</a>`).join('')}${b.ch[l].length > 14 ? `<a class="chip" href="${url('b', b.n, 'c', l)}">還有 ${b.ch[l].length - 14} 個…</a>` : ''}</div></div>`).join('')}</div>
      ${it ? ed : `<p class="hint">${au} 難易是用固定規則暫分的：看參數多不多、有沒有公式和參考文獻。只能當作翻書的順序，不代表真正的學術難度。</p>`}`}</section>
    <section><h2><i>5</i>作者、版本、授權</h2><table class="meta">
      <tr><th>作者</th><td>${esc(people(d))}</td></tr><tr><th>維護者</th><td>${esc((d.Maintainer || '').replace(/\s*<.*$/, ''))}</td></tr>
      <tr><th>版本</th><td>${esc(b.v)}${d['Date/Publication'] ? `（${esc(d['Date/Publication'].slice(0, 10))} 在 CRAN 發布）` : ''}</td></tr><tr><th>授權</th><td>${esc(d.License || '')}</td></tr>
      <tr><th>原始出處</th><td><a target="_blank" rel="noopener" href="https://cran.r-project.org/package=${encodeURIComponent(b.n)}">CRAN 官方頁</a>${web.map(u => `・<a target="_blank" rel="noopener" href="${esc(u)}">${esc(u.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a>`).join('')}</td></tr>
      ${b.doc.length ? `<tr><th>作者寫的長篇教學</th><td>${b.doc.map(f => `<a target="_blank" rel="noopener" href="https://cran.r-project.org/web/packages/${encodeURIComponent(b.n)}/vignettes/${encodeURIComponent(f)}">${esc(f)}</a>`).join('・')}</td></tr>` : ''}</table>
      <p class="edp">這份讀本不是官方文件，也沒有經過套件作者審閱。說明原文和範例的著作權屬於上列作者，依原套件的授權使用；寫論文請引用原作者。${it ? esc(it.tip) : ''}</p>${b.hid ? `<p class="hint">另有 ${b.hid} 頁內部用或總覽的說明頁，沒有放進三章。</p>` : ''}</section>
    ${b.order.length ? `<p><a class="btn p big" href="${url('b', b.n, 'c', 1)}">翻到第一章 ▶</a></p>` : ''}
  </article>`;
  data('all', 'data/views/all.js').then(A => {   // 同一個套件也收在哪些主題
    const o = (A.w[b.n] || []).map(i => A.ids[i]).filter(t => t !== VIEW.id), box = $('#also');
    if (box && o.length) box.innerHTML = `也收在這些主題：${o.map(t => `<a href="#/${t}/b/${encodeURIComponent(b.n)}">${esc(theme(t))}</a>`).join('、')}`;
  }).catch(() => { });
  if (sh) stage({ ...sh.p, ex: sh.code, tidy: null, demo: null, excerpt: true }, sh.say);
}

// ---------- 三章 ----------
const item = p => `<li><a href="${url('b', BOOK.n, 'f', p.k)}"><span class="n">${esc(p.f)}</span><span class="z">${p.zh ? esc(p.zh) + `<small>${esc(p.title)}</small>` : esc(p.title)}</span><span class="s">${p.ex || p.demo ? '' : '<span class="hint">沒有範例</span>'}</span></a></li>`;
function showChapter(l) {
  tabs('c' + l); const b = BOOK, a = b.ch[l], it = b.zh && b.zh.intro;
  $('#view').innerHTML = `${bookHead(b)}<div class="panel ch l${l}"><h1>${CHN[l]}<small>（${a.length} 頁）</small></h1>
    <p>${it ? esc(it.levels[l - 1]) + ' ' + ed : `${au} 這一章是用規則自動分出來的，順序也是。`}</p>
    ${a.length ? `<div class="bar"><a class="btn p" href="${url('b', b.n, 'f', a[0].k)}">從第一頁開始翻 ▶</a></div>` : '<p class="hint">這一章沒有函式。</p>'}
    <ul class="list">${a.map(item).join('')}</ul>
    ${l === 1 && b.ch[0].length ? `<h2>隨書附的數據<small>（${b.ch[0].length} 頁）</small></h2><p class="hint">套件附贈的練習資料，不算函式，放在第一章後面。</p><ul class="list">${b.ch[0].map(item).join('')}</ul>` : ''}
    <div class="bar">${l > 1 ? `<a class="btn" href="${url('b', b.n, 'c', l - 1)}">◀ ${CHN[l - 1]}</a>` : ''}${l < 3 ? `<a class="btn" href="${url('b', b.n, 'c', l + 1)}">${CHN[l + 1]} ▶</a>` : ''}</div></div>`;
}
function showFind() {
  tabs('find'); const b = BOOK;
  $('#view').innerHTML = `${bookHead(b)}<div class="panel"><h2>找函式</h2><div class="bar"><input type="search" id="q" placeholder="函式名稱或說明" autocomplete="off"></div><ul class="list" id="lst"></ul></div>`;
  const draw = () => { const s = $('#q').value.trim().toLowerCase(); $('#lst').innerHTML = b.order.filter(p => !s || [p.f, p.title, p.zh || '', p.what || '', ...p.aliases].some(x => x.toLowerCase().includes(s))).map(item).join('') || '<li class="hint pad">這個套件裡找不到。</li>'; };
  $('#q').oninput = draw; draw();
}

// ---------- 函式卡片（版面 A：範例程式碼是主角） ----------
const SEC = { description: '說明', details: '細節', format: '資料格式', value: '回傳什麼', note: '附註', source: '資料來源', references: '參考文獻', author: '作者', seealso: '另請參考' };
function rdLink(pk, tp, h) {
  if (pk && pk !== BOOK.n) return LIST.has(pk) ? `<a href="${url('b', pk)}">${h}</a>` : h;
  const p = BOOK.topic.get(tp.replace(/\(\)$/, '').trim()); return p && BOOK.by.has(p.k) ? `<a href="${url('b', BOOK.n, 'f', p.k)}">${h}</a>` : h;
}
function helpHtml(p) {
  const H = c => RD.html(c, rdLink), out = [];
  const sec = (t, h) => out.push(`<h3>${t}</h3>${h}`);
  const [head, tail] = [p.secs.filter(x => x[0] === 'description'), p.secs.filter(x => x[0] !== 'description')];
  head.forEach(x => sec(SEC.description, H(x[2])));
  if (p.usage) sec('用法', `<pre>${esc(p.usage)}</pre>`);
  if (p.args.length) sec('參數', `<div class="tw"><table>${p.args.map(a => `<tr><td><code>${esc(a[0])}</code></td><td>${RD.strip(H(a[1]))}</td></tr>`).join('')}</table></div>`);
  tail.forEach(x => sec(x[0] === 'section' ? esc(x[1]) : SEC[x[0]], H(x[2])));
  return `<div class="rd orig"><h2>${esc(p.title)}</h2>${out.join('')}</div>`;
}
function showCard(p) {
  tabs(p.lv ? 'c' + p.lv : 'c1'); document.body.classList.add('cardpage');
  const b = BOOK, i = b.order.indexOf(p), pv = b.order[i - 1], nx = b.order[i + 1], cl = p.lv || 1;
  const nav = `<div class="flipnav"><span>${pv ? `<a class="btn" href="${url('b', b.n, 'f', pv.k)}">◀ 上一頁</a>` : ''}</span><a class="pos" href="${url('b', b.n, 'c', cl)}">${p.lv ? CHN[p.lv] : '隨書附的數據'}・第 ${b.ch[p.lv].indexOf(p) + 1} / ${b.ch[p.lv].length} 頁</a><span>${nx ? `<a class="btn p" href="${url('b', b.n, 'f', nx.k)}">下一頁 ▶</a>` : ''}</span></div>`;
  $('#view').innerHTML = `${bookHead(b)}${nav}
  <div class="cardhead"><span class="nm">${esc(p.f)}</span><span class="zh">${esc(p.zh || p.title)}</span><span class="tag lvt l${p.lv}">${p.lv ? '難度 ' + LVN[p.lv] : '數據'}${p.lv ? (p.hand ? '（建議）' : '（自動分級）') : ''}</span>
    ${p.what ? `<div class="whatline">${esc(p.what)} ${ed}</div>` : ''}</div>
  <div id="stagebox"></div>
  <div class="subtabs"><div class="subnav">${[['help', '說明頁原文'], ['fns', `這一頁收的名稱（${p.aliases.length}）`], ['src', '出處']].map(([k, l]) => `<button data-sub="${k}" aria-expanded="false">${l}</button>`).join('')}</div>
    <div class="subpane" id="help"></div>
    <div class="subpane" id="fns"><div class="chips">${p.aliases.map(a => `<span class="chip">${esc(a)}</span>`).join('')}</div></div>
    <div class="subpane" id="src"><p>原文取自 ${esc(b.n)} ${esc(b.v)} 的 <a target="_blank" rel="noopener" href="https://github.com/cran/${encodeURIComponent(b.n)}/blob/HEAD/man/${encodeURIComponent(p.file)}">man/${esc(p.file)}</a>，作者 ${esc(people(b.d))}，授權 ${esc(b.d.License || '')}。</p></div></div>${nav}`;
  $$('[data-sub]').forEach(x => x.onclick = () => {
    const close = x.classList.contains('on'); if (x.dataset.sub === 'help' && !$('#help').innerHTML) $('#help').innerHTML = helpHtml(p);
    $$('[data-sub]').forEach(y => { const on = !close && y === x; y.classList.toggle('on', on); y.setAttribute('aria-expanded', on); });
    $$('.subpane').forEach(y => y.classList.toggle('on', !close && y.id === x.dataset.sub));
  });
  stage(p, p.see);
}

// ---------- 範例舞台 ----------
function stage(p, say) {
  const src = p.ex || p.demo || '', t = p.ex && p.tidy && p.tidy.code !== p.ex ? p.tidy : null, mode0 = t ? load('stage', innerWidth < 760 ? 'orig' : 'both') : 'orig';
  const who = p.ex ? (p.excerpt && BOOK.zh ? '原文節錄（可以直接改）' : '原文（可以直接改）') : '編者示範（可以直接改）';
  const box = $('#stagebox');
  if (!src) { box.innerHTML = `<section class="stage"><p>${esc(say || '這一頁原作者沒有附範例。先看看它怎麼用：')}</p>${p.usage ? `<pre class="usage">${esc(p.usage)}</pre>` : ''}</section>`; return; }
  const nr = /^## Not run:/m.test(src);
  box.innerHTML = `<section class="stage mode-${mode0}" id="runbox">
    ${say ? `<p class="see">${esc(say)} ${ed}</p>` : ''}
    <div class="stagebar">${t ? `<div class="seg">${[['orig', '原文'], ['tidy', '整理版'], ['both', '並排']].map(([m, l]) => `<button data-mode="${m}" class="${m === mode0 ? 'on' : ''}">${l}</button>`).join('')}</div>` : ''}
      <button class="btn p" id="run">▶ 執行</button><button class="btn" id="reset">還原</button><button class="btn" id="copy">複製</button><span class="hint" id="msg" role="status"></span></div>
    <div class="codes"><div class="cpane"><label class="clab" id="clab" for="code"></label><textarea id="code" spellcheck="false" wrap="off" autocapitalize="off"></textarea></div>
      ${t ? `<div class="cpane ref"><div class="clab">整理版 <small>${t.named ? '已補參數名稱，輸出和原文比對過' : '只重新排版'}</small> <button class="btn sm" id="useTidy">放進左邊執行</button></div><pre>${esc(t.code)}</pre></div>` : ''}</div>
    ${nr ? '<p class="hint">「## Not run:」到「## End(Not run)」之間，是原作者標明不要自動執行的部分（可能很慢或需要別的東西），按執行會跳過。想試的話，把這兩行刪掉再執行。</p>' : ''}
    ${t && t.why ? `<p class="hint">${esc(t.why)}</p>` : ''}
    <pre class="out" id="out" hidden></pre><div id="imgs"></div></section>`;
  const st = $('#runbox'); let mode = mode0;
  const set = (s, lab) => { const el = $('#code'); el.value = s; $('#clab').textContent = lab; const n = Math.max(s.split('\n').length, mode === 'both' && t ? t.code.split('\n').length : 0); el.style.height = Math.min(n * 23.25 + 34, 900) + 'px'; };
  const apply = m => { mode = m; st.className = 'stage mode-' + m; $$('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m)); m === 'tidy' ? set(t.code, '整理版（可以直接改）') : set(src, who); };
  apply(mode0); $$('[data-mode]').forEach(b => b.onclick = () => { save('stage', b.dataset.mode); apply(b.dataset.mode); });
  if ($('#useTidy')) $('#useTidy').onclick = () => set(t.code, '整理版（可以直接改）');
  $('#reset').onclick = () => apply(mode);
  $('#copy').onclick = async () => { try { await navigator.clipboard.writeText($('#code').value); $('#msg').textContent = '複製好了'; } catch (e) { $('#code').select(); $('#msg').textContent = '請按 Ctrl+C 複製'; } };
  $('#run').onclick = () => runCode(BOOK);
}

// ---------- webR：在瀏覽器裡跑 R ----------
let webR = null, booting = null; const have = new Map();
function setRS(t, c) { const e = $('#rs'); e.textContent = t; e.className = 'rs ' + (c || ''); }
function boot() {
  return booting ||= (async () => {
    setRS('R：載入中…', 'busy');
    let mod; try { mod = await import('https://webr.r-wasm.org/v0.6.1/webr.mjs'); } catch (e) { throw new Error('連不上 webr.r-wasm.org，所以拿不到瀏覽器版的 R。請檢查網路，再重新整理這一頁。'); } const w = new mod.WebR(); await Promise.race([w.init(), sleep(180000).then(() => { throw new Error('下載 R 等了三分鐘還沒好，可能是網路太慢，或這個網路擋住了 webr.r-wasm.org。可以再按一次執行，或複製程式到自己的 RStudio。'); })]); webR = w; setRS('R：就緒', 'ok'); return w;
  })().catch(e => { booting = null; setRS('R：載入失敗', ''); throw e; });
}
const skipNotRun = c => c.replace(/^## Not run:[ \t]*\n([^]*?)^## End\(Not run\)/gm, (_, x) => x.replace(/^/gm, '# '));
function need(code) {
  const s = new Set(); for (const m of code.replace(/^\s*#.*$/gm, '').matchAll(/\b(?:library|require|requireNamespace)\s*\(\s*["']?([A-Za-z][A-Za-z0-9.]*)|\b([A-Za-z][A-Za-z0-9.]*):::?/g)) { const p = m[1] || m[2]; if (!BASE.has(p)) s.add(p); } return [...s];
}
const RUN = `tryCatch(local({ for (.e in parse(text = .rv_code, keep.source = FALSE)) { .r <- withVisible(eval(.e, globalenv())); if (.r$visible) print(.r$value) } }),
  error = function(e) cat("Error: ", conditionMessage(e), "\\n", sep = "", file = stderr()))`;
async function runCode(b) {
  const code = skipNotRun($('#code').value), out = $('#out'), msg = $('#msg'), imgs = $('#imgs'), btn = $('#run');
  out.hidden = false; out.textContent = ''; imgs.textContent = ''; btn.disabled = true;
  const add = (t, c) => { const s = document.createElement('span'); if (c) s.className = c; s.textContent = t + '\n'; out.append(s); };
  try {
    msg.textContent = webR ? '執行中…' : '第一次執行要先下載 R，約 30 MB，請等一下…';
    const w = await boot();
    for (const p of [b.n, ...need(code)]) {
      if (have.get(p)) continue;
      msg.textContent = `安裝套件 ${p}…`; try { await w.installPackages([p], { quiet: true }); } catch (e) { }
      const v = await w.evalRString(`tryCatch(suppressWarnings(as.character(getNamespaceVersion("${p}"))), error = function(e) "")`);
      if (v) have.set(p, v); else if (p === b.n) throw new Error(`瀏覽器版的 R 載不進 ${p} 套件，所以這裡跑不了。請複製程式，貼到自己電腦的 RStudio 執行。`); else add(`（套件 ${p} 裝不起來，下面的結果可能出錯）`, 'warn');
    }
    if (have.get(b.n) !== b.v) add(`（瀏覽器裡裝到的是 ${b.n} ${have.get(b.n)}，這本書的說明是 ${b.v}，結果可能有小差別）`, 'msg');
    msg.textContent = '執行中…';
    await w.evalRVoid(`{ rm(list = ls(globalenv()), envir = globalenv()); suppressWarnings(suppressPackageStartupMessages(library("${b.n}", character.only = TRUE))) }`);
    await w.objs.globalEnv.bind('.rv_code', code);
    const sh = await new w.Shelter();
    try {
      const r = await sh.captureR(RUN, { withAutoprint: false, captureStreams: true, captureConditions: true, captureGraphics: { width: 720, height: 480 } });
      for (const o of r.output) {
        if (o.type === 'stdout') add(o.data); else if (o.type === 'stderr') add(o.data, o.data.startsWith('Error') ? 'err' : 'msg');
        else { let m = o.type; try { m = (await (await o.data.get('message')).toArray())[0]; } catch (e) { } add((o.type === 'warning' ? '警告：' : '') + String(m).trimEnd(), o.type === 'warning' ? 'warn' : 'msg'); }
      }
      for (const im of r.images) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); imgs.append(c); }
      if (!r.output.length && !r.images.length) add('（執行完成，這段程式沒有印出東西）', 'msg');
    } finally { sh.purge(); }
    msg.textContent = '執行完成';
  } catch (e) { add(e && e.message ? e.message : String(e), 'err'); msg.textContent = '沒有跑成功'; }
  btn.disabled = false;
}

// ---------- 關於 ----------
function showAbout() {
  $('#view').innerHTML = `<div class="panel about"><h1>關於這本</h1>
  <p>R 有幾萬個套件，每個都附說明，但說明多半是寫給已經會的人看的。這本書讓你選一個主題、選一個套件，等一等，那個套件就在書裡排成一份好讀的讀本：一頁介紹，加上由淺到深的三章，每個函式都從範例開始看。</p>
  <h2>內容從哪裡來</h2><p>你選了套件之後，你的瀏覽器會直接去 <a href="https://github.com/cran" target="_blank" rel="noopener">github.com/cran</a>（CRAN 的 GitHub 唯讀鏡像）拿原作者的說明檔，當場排版。拿過的會存在你的瀏覽器裡，下次翻得比較快。</p>
  <p>各主題的套件名單和分類，取自 CRAN Task Views。名單上有些套件已經不在 CRAN，所以沒有收：</p><div class="tw"><table><tr><th>主題</th><th>套件</th><th>名單版本</th><th>維護者</th><th>沒有收的</th></tr>${Object.entries(ZH.open).map(([k, o]) => `<tr><td><a href="#/${k}">${esc(theme(k))}</a></td><td>${o.n}</td><td>${esc(o.v)}</td><td>${esc(o.m)}</td><td>${esc(o.gone.join('、') || '無')}</td></tr>`).join('')}</table></div>
  <h2>哪些是原作者寫的，哪些是我們加的</h2><ul><li><b class="g">原作者</b>：套件描述、說明頁原文、標示「原文」的範例。只重新排版，沒有改字。</li><li><b class="o">編者補充</b>：中文介紹、中文標題、難易建議、範例導讀、整理版。Claude 撰寫，待吳榮彬審。forecast 的中文導讀和整理版改寫自 GPL-3 授權的內容，同樣以 GPL-3 提供。</li><li><b>自動產生</b>：沒有中文版的套件，難易和「先跑一小段」的範例都由固定規則挑選，沒有人看過。</li></ul>
  <h2>自動分級準不準</h2><p>拿 forecast 的 90 頁來比，自動分級和編者的分級完全相同的有 43 頁，差一級以內的有 83 頁。所以它只適合當作翻書的順序。</p>
  <h2>執行程式</h2><p>按「執行」時，程式只在你的瀏覽器裡跑（使用 webR），不會送到別的地方。不是每個套件都能在瀏覽器裡跑；跑不了時，請複製到自己的 RStudio。</p>
  <h2>出版資料</h2><div class="tw"><table><tr><th>書名</th><td>翻翻R宇宙：你選套件，書就翻給你輕鬆讀</td></tr><tr><th>書系</th><td>人機對話協作系列叢書　編號 001</td></tr><tr><th>作者</th><td>吳榮彬、Claude</td></tr><tr><th>出版</th><td>彬彬公益出版社</td></tr><tr><th>版本</th><td>試用版 v0.6（2026-12-31）</td></tr><tr><th>授權</th><td>這本書分開標示：<br>・forecast 的中文版、讀說明檔的程式（rd.js）：<a href="licenses/GPL-3.txt" target="_blank">GPL-3</a><br>・其他程式：<a href="licenses/MIT.txt" target="_blank">MIT</a><br>・書皮、介紹文字、用途的中文名稱和說明：<a href="licenses/CC-BY-NC-SA-4.0.txt" target="_blank">CC BY-NC-SA 4.0</a>（不得商用）<br>・各套件的說明和範例：屬於原作者，依各套件自己的授權<br>詳細說明在<a href="授權.txt" target="_blank">授權.txt</a></td></tr></table></div></div>`;
}
start().catch(e => { $('#view').innerHTML = `<p class="pad">書沒有打開：${esc(e.message)}。請確認整個資料夾都在，而且 ZIP 檔已經先解壓縮，再打開 index.html。</p>`; });
