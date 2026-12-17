// 字的結構學辭典
// * 教育部《國語辭典簡編本》內容（data/dict.json）一律原樣呈現：不改字、不轉簡體、不刪節；
// * 部件拆分取自數位發展部「全字庫」屬性資料（data/chars.json 的 cns_parts、data/parts.*），依政府資料開放授權條款標示來源；
// * 結構型式、部件框與說明是編者補充（data/editor.json），未判定的字明白標示「待編者判定」。
'use strict';
const APP_VERSION = 'v0.1';
const BAG_KEY = 'jiegouPWA_bag_v1', POOL_KEY = 'jiegouPWA_pool_v1', SET_KEY = 'jiegouPWA_set_v1', TRAILS_KEY = 'jiegouPWA_trails_v1';
// 出版社展示品版：連到放在同一個上層資料夾的《國語辭典》《習字帖》；那本書不在時自動隱藏連結
const DICT_URL = '../../國語辭典/guoyu/index.html', XIZI_URL = '../../習字帖/xizi/index.html';
for (const [u, sel] of [[DICT_URL, '.dictlink:not(.xizi)'], [XIZI_URL, '.dictlink.xizi']]) { const t = new Image(); t.onerror = () => { const s = document.createElement('style'); s.textContent = sel + '{display:none!important}'; document.head.appendChild(s); }; t.src = u.replace('index.html', 'icons/icon-192.png'); }

const F = { ch: 0, n: 1, rad: 2, res: 3, lv: 4, freq: 5, radOrder: 6, codes: 7, parts: 8, cns: 9 };
const D = { code: 0, word: 1, radical: 2, strokes: 3, residual: 4, porder: 5, zy: 6, vtype: 7, vzy: 8, py: 9, vpy: 10, syn: 11, ant: 12, def: 13, multi: 14 };
const P = { name: 0, setName: 1, set: 2, n: 3, use: 4, k: 5 };
const TYPES = {
  single: ['獨體字', '一個部件就是一個字'], lr: ['左右', '左右並排'], lmr: ['左中右', '三個部件由左到右'],
  tb: ['上下', '上下疊起來'], tmb: ['上中下', '三層由上到下'], full: ['全包圍', '四面圍住'],
  top3: ['上三包圍', '上面和兩旁包住，開口朝下'], bot3: ['下三包圍', '下面和兩旁包住，開口朝上'], left3: ['左三包圍', '左邊和上下包住，開口朝右'],
  tl: ['左上包圍', '從左上方蓋下來'], tr: ['右上包圍', '從右上方包下來'], bl: ['左下包圍', '從左下方托住'],
  pin: ['品字形', '三個一樣的部件，上一下二'], sym: ['左右夾中', '兩旁對稱，中間穿過']
};
const POOL_LAB = { basic: '基礎字（第1–3級）', mid: '進階字（第4–5級）', adv: '精熟字（第6–7級）', all: '全部的字' };
const STAR = ['', '⭐', '⭐⭐', '⭐⭐⭐'];
const STAR_TXT = ['☆ 還沒翻過', '⭐ 看過', '⭐⭐ 拆過了', '⭐⭐⭐ 會拆了'];
const MODE_LAB = { flip: '翻一翻', type: '結構分類', part: '部件反查', search: '找字' };
const PAGE = 60;

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"'\r]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '\r': '' }[c]));
const enc = encodeURIComponent;
const fmt = n => n.toLocaleString('zh-TW');
const sample = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
const firstLine = s => String(s || '').split('\n').find(x => x.trim()) || '';
const toneless = s => String(s || '').replace(/[ˊˇˋ˙\s　]/g, '');
const plain = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').replace(/ü/g, 'v');

let META, C = [], IDX = {}, DICT = {}, PARTS = {}, ED = { chars: {}, sub: {} }, AUTO = {};
let SETS = {}, SET_CHARS = {}, POOLS = {}, BOOK = [], TYPE_KEYS = {}, ZY = {}, PY = {}, NAME2SET = {};
const row = ch => C[IDX[ch]];
const lvOf = ch => row(ch)[F.lv] || 9;
const byLv = a => a.slice().sort((x, y) => lvOf(x) - lvOf(y) || row(x)[F.freq] - row(y)[F.freq] || IDX[x] - IDX[y]);
const setOf = id => PARTS[id] ? PARTS[id][P.set] : 0;
const charSets = ch => [...new Set(row(ch)[F.parts].map(setOf))];
const setLabel = s => SETS[s].name;
const typeOf = ch => ED.chars[ch] ? ED.chars[ch].type : (AUTO[ch] || (row(ch)[F.parts].length === 1 ? 'single' : ''));
const autoType = ch => !ED.chars[ch] && !!typeOf(ch);   // 電腦初判

// ---------- 進度與設定 ----------
let BAG = {}, SET = { show: true };
try { BAG = JSON.parse(localStorage.getItem(BAG_KEY) || '{}'); } catch (e) {}
try { SET = Object.assign(SET, JSON.parse(localStorage.getItem(SET_KEY) || '{}')); } catch (e) {}
const saveSet = () => { try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) {} };
const level = ch => BAG[ch] || 0;
function setLevel(ch, l) { if (level(ch) >= l) return; BAG[ch] = l; try { localStorage.setItem(BAG_KEY, JSON.stringify(BAG)); } catch (e) {} }

// ---------- 編者判定（存在這台電腦的瀏覽器，可匯出成 data/editor.json） ----------
const EDIT_KEY = 'jiegouPWA_edits_v1';
let EDITS = {}; try { EDITS = JSON.parse(localStorage.getItem(EDIT_KEY) || '{}'); } catch (e) {}
const saveEdits = () => { try { localStorage.setItem(EDIT_KEY, JSON.stringify(EDITS)); } catch (e) {} };
function buildTypeKeys() { TYPE_KEYS = {}; for (const ch of BOOK) { const t = typeOf(ch); (TYPE_KEYS[t || 'todo'] ||= []).push(ch); } for (const t in TYPE_KEYS) TYPE_KEYS[t] = byLv(TYPE_KEYS[t]); }
const partNames = ch => row(ch)[F.parts].map(id => PARTS[id][P.name] || setLabel(setOf(id)) || '').filter(Boolean);
function editHTML(ch) {
  const ed = ED.chars[ch] || {}, mine = EDITS[ch], t = ST.etype || ed.type || '';
  const parts = ST.eparts ?? (ed.parts ? ed.parts.join(' ') : partNames(ch).join(' '));
  const nTodo = C.length - Object.keys(ED.chars).length;
  return `<h3>✏️ 編者判定「<span class="kai">${esc(ch)}</span>」的結構</h3>
   <div class="hint">${mine ? '這個字你改過了（存在這台電腦）。' : ED.base[ch] ? '目前是書裡已有的判定。' : '這個字目前是電腦初判，可以直接改。'}點一種結構，部件用空白隔開（外框寫在最前面），再按儲存。</div>
   <div class="etypes">${Object.keys(TYPES).map(k => `<button class="etype ${t === k ? 'on' : ''}" data-act="etype" data-v="${k}" title="${esc(TYPES[k][1])}">${shapeSVG(k, [], 40, 2)}<span>${esc(TYPES[k][0])}</span></button>`).join('')}</div>
   <label class="elab">部件（第一層）<input id="eparts" class="einput kai" value="${esc(parts)}" autocomplete="off"></label>
   <div class="hint">全字庫的部件：${esc(partNames(ch).join('、')) || '（無名稱）'}</div>
   <label class="elab">編者說明<textarea id="enote" class="einput" rows="2">${esc(ST.enote ?? ed.note ?? '')}</textarea></label>
   <div class="ebtns"><button class="btn-soft" data-act="esave" ${t ? '' : 'disabled'}>💾 儲存</button><button class="btn-soft" data-act="enext">儲存並跳到下一個初判字 ›</button>${mine ? '<button class="btn-soft" data-act="eundo">↩ 取消我的修改</button>' : ''}</div>
   <div class="hint">你已判定 ${fmt(Object.keys(EDITS).length)} 字・還有 ${fmt(nTodo)} 字是電腦初判。判定結果存在這台電腦的瀏覽器；到「出處與授權」頁可以匯出 editor.json 交給我放進書裡。</div>`;
}
function saveEdit(ch) {
  const t = ST.etype || (ED.chars[ch] || {}).type || typeOf(ch); if (!t) return false;
  const pi = $('#eparts'), ni = $('#enote');
  const parts = (pi ? pi.value : '').trim().split(/[\s,，、＋+]+/).filter(Boolean);
  EDITS[ch] = { type: t, parts: parts.length ? parts : partNames(ch), note: (ni ? ni.value : '').trim() }; ED.chars[ch] = EDITS[ch];
  saveEdits(); buildTypeKeys(); ST.etype = ST.eparts = ST.enote = null; return true;
}
function exportEdits() {
  const out = { _說明: ED._說明, sub: ED.sub, chars: Object.assign({}, ED.base, EDITS) };
  const txt = JSON.stringify(out, null, 1);
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'editor.json'; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
  try { navigator.clipboard.writeText(txt); } catch (e) {}
  const m = $('#exmsg'); if (m) m.textContent = `已匯出 ${fmt(Object.keys(out.chars).length)} 字（下載 editor.json，也複製到剪貼簿了）。`;
}

// ---------- 載入 ----------
// 資料用 <script> 載入（data/*.js），雙擊 index.html 或在沙盒頁面都能用，不需要 fetch。
function loadData(name, pct) {
  return new Promise((ok, ng) => {
    if (window.JG_DATA && window.JG_DATA[name]) return ok(window.JG_DATA[name]);
    const s = document.createElement('script'); s.src = 'data/' + name + '.js';
    s.onload = () => { const b = $('#lbar'); if (b) b.style.width = pct + '%'; window.JG_DATA && window.JG_DATA[name] ? ok(window.JG_DATA[name]) : ng(new Error('data/' + name + '.js 內容不完整')); };
    s.onerror = () => ng(new Error('讀不到 data/' + name + '.js'));
    document.head.appendChild(s);
  });
}
async function boot() {
  try {
    META = await loadData('meta', 10);
    const [c, d, p, e, au] = await Promise.all([loadData('chars', 40), loadData('dict', 80), loadData('parts', 90), loadData('editor', 95), loadData('auto', 97).catch(() => ({}))]);
    AUTO = au;
    C = c; PARTS = p; ED = e; ED.base = Object.assign({}, e.chars); Object.assign(ED.chars, EDITS);
    d.forEach(m => { DICT[m[D.code]] = m; });
    C.forEach((r, i) => { IDX[r[F.ch]] = i; });
    for (const id in PARTS) { const q = PARTS[id], s = q[P.set]; (SETS[s] ||= { ids: [], name: '' }).ids.push(+id); }
    for (const s in SETS) { const S = SETS[s]; S.ids.sort((a, b) => PARTS[b][P.use] - PARTS[a][P.use]);
      const p0 = PARTS[S.ids[0]]; S.name = p0[P.setName] || S.ids.map(i => PARTS[i][P.name]).find(x => x) || ''; S.main = S.ids[0];
      if (S.name && !NAME2SET[S.name]) NAME2SET[S.name] = +s;
      S.ids.forEach(i => { const nm = PARTS[i][P.name]; if (nm && !NAME2SET[nm]) NAME2SET[nm] = +s; }); }
    BOOK = C.map(r => r[F.ch]).sort((a, b) => row(a)[F.radOrder] - row(b)[F.radOrder] || row(a)[F.res] - row(b)[F.res] || IDX[a] - IDX[b]);
    for (const ch of BOOK) {
      charSets(ch).forEach(s => (SET_CHARS[s] ||= []).push(ch));
      const E = row(ch)[F.codes].map(k => DICT[k]).filter(Boolean);
      ZY[ch] = E.map(m => toneless(m[D.zy])); PY[ch] = E.map(m => plain(m[D.py]));
    }
    buildTypeKeys();
    for (const s in SET_CHARS) SET_CHARS[s] = byLv(SET_CHARS[s]);
    const L = ch => row(ch)[F.lv];
    POOLS = { basic: BOOK.filter(c => L(c) && L(c) <= 3), mid: BOOK.filter(c => L(c) >= 4 && L(c) <= 5), adv: BOOK.filter(c => L(c) >= 6), all: BOOK };
    $('#ver').textContent = APP_VERSION;
    $('#foot').innerHTML = `注音、拼音、部首、筆畫與「📖 辭典原文」取自中華民國教育部《國語辭典簡編本》（版本編號：${esc(META.dict.version)}），原樣呈現。
      部件拆分與部件圖取自數位發展部「全字庫」屬性資料（${esc(META.cns.version)}）。標為「編者補充」的結構型式、部件框與說明為編者撰寫；分級取自國家教育研究院〈臺灣華語文能力基準（TBCL）〉。<a href="#/about">完整出處與授權 ›</a>`;
    window.addEventListener('hashchange', route);
    route();
  } catch (err) {
    $('#main').innerHTML = `<div class="loading">資料載入失敗：${esc(err.message)}<br>請確認 data 資料夾和 index.html 放在一起，然後重新整理（Ctrl+F5）。</div>`;
  }
}
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});

// ---------- 路由 ----------
let BASE = '#/card/', CTX = null, TMODE = null;
let TRAILS = { flip: [], type: [], part: [], search: [] };
try { TRAILS = Object.assign(TRAILS, JSON.parse(localStorage.getItem(TRAILS_KEY) || '{}')); } catch (e) {}
const saveTrail = () => { try { for (const m in TRAILS) TRAILS[m] = TRAILS[m].slice(-300); localStorage.setItem(TRAILS_KEY, JSON.stringify(TRAILS)); } catch (e) {} };
const trailOf = () => TMODE ? (TRAILS[TMODE] ||= []) : [];
let POOL = 'basic'; try { POOL = localStorage.getItem(POOL_KEY) || 'basic'; } catch (e) {}
const ST = { panel: 'none', quiz: null, picked: null, pg: {}, cur: null, review: false, q: '', from: null, trailJump: null };
function go(h) { if (location.hash === h) route(); else location.hash = h; }
function route() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [view, ...rest] = h.split('/');
  const v = view || 'card';
  const cx = makeCtx(v, rest); CTX = cx ? cx.ctx : null; BASE = CTX ? CTX.base : '#/card/';
  TMODE = CTX ? CTX.mode : (v === 'card' ? 'flip' : null);
  renderNav(v);
  const main = $('#main');
  if (v === 'card') cardView(rest[0]);
  else if (cx && cx.ch) cardView(cx.ch);
  else if (v === 'type') main.innerHTML = typeView(rest[0]);
  else if (v === 'part') main.innerHTML = partView(rest[0]);
  else if (v === 'search') { main.innerHTML = searchView(); bindSearch(); }
  else if (v === 'bag') main.innerHTML = bagView();
  else if (v === 'about') main.innerHTML = aboutView();
  else cardView();
  if (v !== 'search' || (cx && cx.ch)) window.scrollTo(0, 0);
  const tr = document.getElementById('trailrow'); if (tr) { const now = tr.querySelector('.now'); tr.scrollLeft = now ? now.offsetLeft - tr.clientWidth / 2 : tr.scrollWidth; }
}
const parseSets = s => String(s || '').split(',').map(Number).filter(x => SETS[x]);
function partKeys(sets) { if (!sets.length) return []; let a = SET_CHARS[sets[0]] || []; for (const s of sets.slice(1)) { const b = new Set(SET_CHARS[s] || []); a = a.filter(c => b.has(c)); } return a; }
function makeCtx(v, r) {
  if (v === 'type' && r[0] && r[1]) { const t = r[0];
    return { ch: r[1], ctx: { mode: 'type', base: `#/type/${t}/`, listHref: `#/type/${t}`, listLabel: t === 'todo' ? '待編者判定' : `結構「${TYPES[t][0]}」`, keys: TYPE_KEYS[t] || [] } }; }
  if (v === 'part' && r[0] && r[1]) { const ss = parseSets(r[0]);
    return { ch: r[1], ctx: { mode: 'part', base: `#/part/${r[0]}/`, listHref: `#/part/${r[0]}`, listLabel: `部件「${ss.map(setLabelOrImg).join('＋')}」`, keys: partKeys(ss) } }; }
  if (v === 'search' && r[0] === 'c') return { ch: r[1], ctx: { mode: 'search', base: '#/search/c/', listHref: '#/search', listLabel: ST.q ? `找字「${ST.q}」` : '找字', keys: ST.searchKeys || [] } };
  if (v === 'type' || v === 'part' || v === 'search') return { ctx: { mode: v, base: '#/card/', listHref: '#/' + v, listLabel: MODE_LAB[v], keys: [] } };
  return null;
}
const setLabelOrImg = s => setLabel(s) || '#' + SETS[s].main;
function renderNav(cur) {
  const it = [['card', '🎲', '翻一翻'], ['type', '🏗️', '結構分類'], ['part', '🧩', '部件反查'], ['search', '🔤', '找字'], ['bag', '🎒', '結構袋']];
  $('#nav').innerHTML = it.map(x => `<a href="#/${x[0]}" class="${cur === x[0] ? 'on' : ''}"><span>${x[1]}</span>${x[2]}</a>`).join('');
}
function rerender() { const y = window.scrollY; route(); window.scrollTo(0, y); }

// ---------- 部件圖 ----------
function sp(id, size = 40, title = '') {
  const q = PARTS[id]; if (!q) return '';
  const cols = META.sprite.cols, k = q[P.k], x = (k % cols) * size, y = Math.floor(k / cols) * size;
  const t = title || q[P.name] || setLabel(q[P.set]) || ('全字庫部件 ' + id);
  return `<i class="sp" role="img" aria-label="${esc(t)}" title="${esc(t)}" style="width:${size}px;height:${size}px;background-size:${cols * size}px auto;background-position:-${x}px -${y}px"></i>`;
}
const setTile = (s, size = 40) => sp(SETS[s].main, size, setLabel(s));

// ---------- 結構框 ----------
const R = { single: [[0, 0, 1, 1]], lr: [[0, 0, .46, 1], [.48, 0, .52, 1]], lmr: [[0, 0, .31, 1], [.33, 0, .34, 1], [.69, 0, .31, 1]], tb: [[0, 0, 1, .46], [0, .48, 1, .52]], tmb: [[0, 0, 1, .31], [0, .33, 1, .34], [0, .69, 1, .31]], pin: [[.27, 0, .46, .47], [0, .51, .48, .49], [.52, .51, .48, .49]], sym: [[0, 0, .4, .56], [.6, 0, .4, .56], [0, .6, 1, .4]] };
const E = { full: ['M0 0H1V1H0Z', [.2, .2, .6, .6], [.03, .08]], top3: ['M0 1V0H1V1', [.2, .22, .6, .74], [.04, .12]], bot3: ['M0 0V1H1V0', [.2, .04, .6, .74], [.04, .95]], left3: ['M1 0H0V1H1', [.22, .2, .74, .6], [.04, .12]], tl: ['M1 0H0V1', [.24, .24, .72, .72], [.04, .12]], tr: ['M0 0H1V1', [.04, .24, .72, .72], [.82, .12]], bl: ['M0 0V1H1', [.24, .04, .72, .72], [.04, .95]] };
function regions(t, p) {
  if (R[t]) return { boxes: R[t].map((r, i) => [r, p[i] ?? '']) };
  const [path, [x, y, w, h], lab] = E[t], inn = p.slice(1), n = Math.max(1, inn.length);
  return { path, out: [lab, p[0] ?? ''], boxes: (inn.length ? inn : ['']).map((c, i) => [[x, y + i * h / n, w, h / n - (n > 1 ? .02 : 0)], c]) };
}
const sc = (d, o, s) => d.replace(/[\d.]+/g, v => +v * s + o);
function shapeSVG(t, p, size = 52, pad = 3) {
  const s = size - 2 * pad, g = regions(t, p); let o = '';
  if (g.path) o += `<path d="${sc(g.path, pad, s)}"/><text x="${pad + g.out[0][0] * s}" y="${pad + g.out[0][1] * s}" font-size="${s * .16}" dominant-baseline="central">${esc(g.out[1])}</text>`;
  o += g.boxes.map(([[x, y, w, h], c]) => `<rect x="${pad + x * s}" y="${pad + y * s}" width="${w * s}" height="${h * s}" rx="${s * .03}"/><text x="${pad + (x + w / 2) * s}" y="${pad + (y + h / 2) * s}" font-size="${Math.min(w, h) * s * .5}" text-anchor="middle" dominant-baseline="central" class="kai">${esc(c)}</text>`).join('');
  return `<svg viewBox="0 0 ${size} ${size}" class="dg" aria-hidden="true">${o}</svg>`;
}
function boardSVG(ch) {
  const N = 2048, pad = 230, s = N - 2 * pad, t = typeOf(ch), ed = ED.chars[ch] || (t ? { type: t, parts: [] } : null); let ov = '';
  if (ed && SET.show && t !== 'single') { const g = regions(ed.type, ed.parts);
    if (g.path) ov += `<path d="${sc(g.path, pad - 60, s + 120)}"/>`;
    ov += g.boxes.map(([[x, y, w, h], p]) => `<rect x="${pad + x * s}" y="${pad + y * s}" width="${w * s}" height="${h * s}" rx="30"/><text x="${pad + x * s + 40}" y="${pad + y * s + 130}" font-size="120">${esc(p)}</text>`).join('');
    if (g.out) ov += `<text x="${pad + g.out[0][0] * s - 40}" y="${pad + g.out[0][1] * s}" font-size="120" dominant-baseline="central">${esc(g.out[1])}</text>`; }
  return `<svg class="board" viewBox="0 0 ${N} ${N}" role="img" aria-label="${esc(ch)}">
   <rect x="0" y="0" width="${N}" height="${N}" fill="#fff" stroke="#e6a79d" stroke-width="10"/>
   <g stroke="#f0c7bf" stroke-width="5" stroke-dasharray="30 24"><line x1="${N / 2}" y1="0" x2="${N / 2}" y2="${N}"/><line x1="0" y1="${N / 2}" x2="${N}" y2="${N / 2}"/><line x1="0" y1="0" x2="${N}" y2="${N}"/><line x1="${N}" y1="0" x2="0" y2="${N}"/></g>
   <text x="${N / 2}" y="${N / 2}" font-size="${N * .8}" text-anchor="middle" dominant-baseline="central" fill="#262b36" class="kai">${esc(ch)}</text>
   <g class="bxs">${ov}</g></svg>`;
}

// ---------- 頁面內的動作 ----------
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  e.preventDefault();
  const act = a.dataset.act, v = a.dataset.v;
  if (act === 'rand') return randomOne();
  if (act === 'trail') { const t = trailOf()[+v]; if (t) { ST.trailJump = +v; go(t.h + enc(t.c)); } return; }
  if (act === 'trailclear') { if (TMODE) TRAILS[TMODE] = []; saveTrail(); return rerender(); }
  if (act === 'flip') return flipTo(+v);
  if (act === 'show') { SET.show = !SET.show; saveSet(); return rerender(); }
  if (act === 'panel') { ST.panel = ST.panel === v ? 'none' : v;
    if (ST.panel === 'split') setLevel(ST.cur, 2);
    if (ST.panel === 'quiz') newQuiz();
    rerender(); const p = $('#panelbox .panel'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
  if (act === 'pick') { if (ST.picked !== null) return; ST.picked = +v; if (ST.quiz.opts[ST.picked] === ST.quiz.ans) setLevel(ST.cur, 3); return rerender(); }
  if (act === 'newq') { newQuiz(); return rerender(); }
  if (act === 'etype') { const pi = $('#eparts'), ni = $('#enote'); ST.eparts = pi ? pi.value : null; ST.enote = ni ? ni.value : null; ST.etype = v; return rerender(); }
  if (act === 'esave') { saveEdit(ST.cur); return rerender(); }
  if (act === 'enext') { saveEdit(ST.cur); const nx = BOOK.slice(BOOK.indexOf(ST.cur) + 1).concat(BOOK).find(c => c !== ST.cur && !ED.chars[c]); ST.panel = 'edit'; ST.keepPanel = true; if (nx) go('#/card/' + enc(nx)); return; }
  if (act === 'eundo') { delete EDITS[ST.cur]; saveEdits(); if (ED.base[ST.cur]) ED.chars[ST.cur] = ED.base[ST.cur]; else delete ED.chars[ST.cur]; buildTypeKeys(); ST.etype = ST.eparts = ST.enote = null; return rerender(); }
  if (act === 'export') return exportEdits();
  if (act === 'pg') { ST.pg[a.dataset.id] = +v; return rerender(); }
  if (act === 'review') { const weak = Object.keys(BAG).filter(k => BAG[k] <= 2 && IDX[k] !== undefined); if (weak.length) { ST.review = true; go('#/card/' + enc(sample(weak))); } return; }
});
document.addEventListener('change', e => {
  if (e.target.id === 'poolsel') { POOL = e.target.value; try { localStorage.setItem(POOL_KEY, POOL); } catch (x) {} randomOne(); }
});
let sx = null;
document.addEventListener('touchstart', e => { sx = e.target.closest('#card') ? e.touches[0].clientX : null; }, { passive: true });
document.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) flipTo(dx < 0 ? 1 : -1); });
document.addEventListener('keydown', e => {
  if (!$('#card') || /input|select|textarea/i.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') flipTo(1); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') flipTo(-1);
});
function randomOne() {
  const weak = Object.keys(BAG).filter(k => BAG[k] <= 2 && k !== ST.cur && IDX[k] !== undefined);
  if (weak.length >= 5 && Math.random() < 0.3) { ST.review = true; return go('#/card/' + enc(sample(weak))); }
  ST.review = false;
  const pool = POOLS[POOL] || POOLS.basic; let c; do { c = sample(pool); } while (c === ST.cur && pool.length > 1);
  go('#/card/' + enc(c));
}
function flipTo(d) {
  if (!ST.cur) return;
  if (CTX) { const p = CTX.keys.indexOf(ST.cur) + d; if (p >= 0 && p < CTX.keys.length) go(BASE + enc(CTX.keys[p])); return; }
  const p = BOOK.indexOf(ST.cur) + d; if (p >= 0 && p < BOOK.length) { ST.review = false; go('#/card/' + enc(BOOK[p])); }
}
function recordTrail(ch) {
  const t = trailOf(), h = BASE;
  if (ST.trailJump !== null) { ST.trailPos = ST.trailJump; ST.trailJump = null; return; }
  if (!t.length || t[t.length - 1].c !== ch) t.push({ c: ch, h }); ST.trailPos = t.length - 1; saveTrail();
}
function trailHTML() {
  const t = trailOf(); if (!t.length) return '';
  return `<div class="trail"><div class="trail-h">🚗 行車紀錄・${MODE_LAB[TMODE] || ''}（${t.length} 步）<button class="btn-soft mini" data-act="trailclear">清除</button></div>
   <div class="trail-row" id="trailrow">${t.map((x, i) => `${i ? '<span class="arr">›</span>' : ''}<a href="#" data-act="trail" data-v="${i}" class="kai ${i === ST.trailPos ? 'now' : ''}"><small>${i + 1}</small>${esc(x.c)}</a>`).join('')}</div></div>`;
}

// ---------- 字卡 ----------
function cardView(ch) {
  if (ch === undefined || IDX[ch] === undefined) { ch = sample(POOLS[POOL] || POOLS.basic); history.replaceState(null, '', '#/card/' + enc(ch)); }
  if (ST.cur !== ch) { ST.panel = ST.keepPanel ? ST.panel : 'none'; ST.keepPanel = false; ST.quiz = null; ST.picked = null; ST.etype = ST.eparts = ST.enote = null; }
  ST.cur = ch; setLevel(ch, 1);
  if (TMODE) recordTrail(ch);
  const keys = CTX ? CTX.keys : BOOK, pos = keys.indexOf(ch), ed = ED.chars[ch];
  const head = CTX ? `<a class="back" href="${CTX.listHref}">‹ 回${esc(CTX.listLabel)}清單</a>${pos >= 0 ? `<span class="hint">　第 ${fmt(pos + 1)}／${fmt(keys.length)} 字</span>` : ''}` : '';
  const ps = row(ch)[F.parts];
  $('#main').innerHTML = `${head}${trailHTML()}
  <div class="toolbar">${CTX ? '' : '<button class="btn-big" data-act="rand">🎲 亂翻一字</button>'}${typeOf(ch) && typeOf(ch) !== 'single' ? `<button class="btn-big ${SET.show ? 'on' : ''}" data-act="show">${SET.show ? '🫥 收起結構框' : '🔲 顯示結構框'}</button>` : ''}</div>
  <div class="cardgrid">
   <div id="card" class="card">
    ${boardSVG(ch)}
    <div class="legend">${ed ? `橘色虛線框＝編者標的部件位置（${esc(TYPES[ed.type][0])}）` : !typeOf(ch) ? '這個字的結構型式還沒判定' : typeOf(ch) === 'single' ? '獨體字：一個部件就是一個字（電腦初判）' : `橘色虛線框＝電腦依字形初判的結構（${esc(TYPES[typeOf(ch)][0])}），可能有錯，可在「✏️ 編者判定結構」修改`}</div>
    <div class="cnsrow" title="數位發展部全字庫部件">${ps.map((id, i) => `${i ? '<span class="op">＋</span>' : ''}<a href="#/part/${setOf(id)}">${sp(id, 44)}</a>`).join('')}</div>
    <div class="count">${CTX ? '清單' : '書頁'}第 ${fmt(pos + 1)}／${fmt(keys.length)} 字</div>
    <div class="ctl"><button class="btn-soft" data-act="flip" data-v="-1" ${pos <= 0 ? 'disabled' : ''}>‹ ${CTX ? '上一字' : '前一頁'}</button><button class="btn-soft ${ST.panel === 'split' ? 'on' : ''}" data-act="panel" data-v="split">🧱 拆一拆</button><button class="btn-soft" data-act="flip" data-v="1" ${pos >= keys.length - 1 ? 'disabled' : ''}>${CTX ? '下一字' : '後一頁'} ›</button></div>
    ${CTX ? '' : `<div class="poolsel">亂翻範圍 <select id="poolsel">${Object.keys(POOL_LAB).map(v => `<option value="${v}" ${v === POOL ? 'selected' : ''}>${POOL_LAB[v]} ${fmt(POOLS[v].length)} 字</option>`).join('')}</select></div>`}
   </div>
   <div class="side"><div class="card info">${infoHTML(ch)}</div><div id="panelbox">${panelHTML(ch)}${moeHTML(ch)}</div></div>
  </div>`;
}
function infoHTML(ch) {
  const r = row(ch), E = r[F.codes].map(k => DICT[k]).filter(Boolean), e0 = E[0], t = typeOf(ch);
  const badges = [];
  if (r[F.lv]) badges.push(`<span class="badge" title="編者補充：國教院 TBCL">常用字・第${r[F.lv]}級</span>`); else badges.push('<span class="badge gray">比較少用的字</span>');
  badges.push(t ? `<span class="badge" title="${autoType(ch) ? '電腦依全字庫部件與字形初判' : '編者判定'}">結構・${esc(TYPES[t][0])}${autoType(ch) ? '（初判）' : ''}</span>` : '<span class="badge gray">結構・待判定</span>');
  badges.push(`<span class="badge plain">共 ${r[F.n]} 畫</span>`, `<span class="badge plain">部首「${esc(r[F.rad])}」</span>`, `<span class="badge plain">${r[F.parts].length} 個部件</span>`);
  return `${ST.review ? '<div class="hint">🔁 複習一下這個字</div>' : ''}
   <div class="chline"><span class="big kai">${esc(ch)}</span>${e0 ? `<span class="zy">${esc(e0[D.zy].trim())}</span><span class="py">${esc(e0[D.py].trim())}</span>` : ''}</div>
   <div class="badges">${badges.join('')}</div>
   ${e0 ? `<div class="short moe-line" title="教育部《國語辭典簡編本》原文第一行">${esc(firstLine(e0[D.def]))}</div>` : ''}
   ${E.length > 1 ? `<div class="line">這個字也唸：${E.slice(1).map(x => `<span class="chip">${esc(x[D.zy].trim())}</span>`).join('')}（見下方「辭典原文」）</div>` : ''}
   <div class="stars">${STAR_TXT[level(ch)]}</div>
   <div class="acts">${[['split', '🧱 拆一拆'], ['fam', '🧩 同部件的字'], ['same', '🏗️ 長得像的字'], ['quiz', '🎯 考考我']].map(x => `<button class="btn-soft ${ST.panel === x[0] ? 'on' : ''}" data-act="panel" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
   <button class="btn-soft editbtn ${ST.panel === 'edit' ? 'on' : ''}" data-act="panel" data-v="edit">✏️ 編者判定結構${ED.chars[ch] ? '' : '（目前是電腦初判）'}</button>
   <div class="links">${e0 ? `<a class="dictlink" href="${DICT_URL}#/card/${enc(e0[D.code])}" target="_blank" rel="noopener">📗 到《國語辭典》看「${esc(ch)}」的詞語 ›</a>` : ''}<a class="dictlink xizi" href="${XIZI_URL}#/card/${enc(ch)}" target="_blank" rel="noopener">🖌️ 到《習字帖》看筆順 ›</a></div>
   <div class="hint" style="margin-top:8px">先猜猜看它由哪些部件組成，再按「🧱 拆一拆」對答案，得 ⭐⭐；「考考我」答對得 ⭐⭐⭐。</div>
   <div class="teacher">老師用：部首「${esc(r[F.rad])}」・部首外 ${r[F.res]} 畫・全字庫 ${esc(r[F.cns])}・Unicode U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}</div>`;
}
function pager(id, total) {
  const pg = ST.pg[id] || 0, n = Math.ceil(total / PAGE); if (n <= 1) return '';
  return `<div class="pgr"><button class="btn-soft" data-act="pg" data-id="${id}" data-v="${pg - 1}" ${pg <= 0 ? 'disabled' : ''}>‹ 上一頁</button><span>${pg + 1}／${n}</span><button class="btn-soft" data-act="pg" data-id="${id}" data-v="${pg + 1}" ${pg >= n - 1 ? 'disabled' : ''}>下一頁 ›</button></div>`;
}
const pageOf = (id, a) => { const pg = ST.pg[id] || 0; return a.slice(pg * PAGE, pg * PAGE + PAGE); };
const miniList = (a, base, cur) => `<div class="mini-list">${a.map(x => `<a href="${base}${enc(x)}" class="kai ${x === cur ? 'now' : ''}">${esc(x)}</a>`).join('')}</div>`;
function tree(p) { return p.map(x => ED.sub[x] ? `${esc(x)}<span class="sub">（${ED.sub[x].map(esc).join('＋')}）</span>` : esc(x)).join('<span class="op">＋</span>'); }
function panelHTML(ch) {
  if (ST.panel === 'none') return '';
  const r = row(ch), ed = ED.chars[ch], ps = r[F.parts]; let b = '';
  if (ST.panel === 'split') {
    b = `<h3>🧱 拆一拆</h3>
     <div class="src">全字庫部件（依全字庫的順序）</div>
     <div class="cnsbig">${ps.map((id, i) => `${i ? '<span class="op">＋</span>' : ''}<a href="#/part/${setOf(id)}" class="pc">${sp(id, 64)}<small>${esc(PARTS[id][P.name] || setLabel(setOf(id)) || '')}</small></a>`).join('')}</div>
     <div class="supp-box"><div class="tagline">📝 編者補充</div>
     ${ed ? `<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${shapeSVG(ed.type, ed.parts, 110)}<div><b>${esc(TYPES[ed.type][0])}</b>：${esc(TYPES[ed.type][1])}<div class="tree kai">${esc(ch)}<span class="op">＝</span>${tree(ed.parts)}</div></div></div><p style="margin:6px 0 0">${esc(ed.note)}</p>`
      : autoType(ch) ? `<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${shapeSVG(typeOf(ch), [], 110)}<div><b>${esc(TYPES[typeOf(ch)][0])}</b>（電腦初判）：${esc(TYPES[typeOf(ch)][1])}<div class="hint">電腦依全字庫部件與字形判斷，可能有錯；字理說明待編者補寫。</div></div></div>`
      : '<p style="margin:0">這個字的結構型式（左右、上下、包圍…）和字理說明，待編者判定與撰寫。</p>'}</div>`;
  }
  if (ST.panel === 'fam') {
    b = `<h3>🧩 同部件的字</h3>${charSets(ch).map(s => { const a = SET_CHARS[s] || [], id = 'fam' + s;
      return `<div class="strk">${setTile(s, 32)} 有「${esc(setLabel(s) || '這個部件')}」的字（${fmt(a.length)}）${a.length > 1 ? `<a class="more" href="#/part/${s}">全部看 ›</a>` : ''}</div>${miniList(a.slice(0, 24), `#/part/${s}/`, ch)}`; }).join('')}
     <div class="hint">依全字庫部件，同一個部件的變形算在一起（例如亻和人）。</div>`;
  }
  if (ST.panel === 'same') {
    const key = charSets(ch).sort((x, y) => x - y).join(',');
    const twins = partKeys(charSets(ch)).filter(c => c !== ch && charSets(c).sort((x, y) => x - y).join(',') === key);
    const t = typeOf(ch);
    b = `<h3>🏗️ 長得像的字</h3>
     <div class="strk">部件完全一樣、只是位置或寫法不同的字（${fmt(twins.length)}）</div>${twins.length ? miniList(twins.slice(0, 40), '#/card/', ch) : '<div class="hint">沒有部件完全一樣的字。</div>'}
     ${t ? `<div class="strk">同樣是「${esc(TYPES[t][0])}」的字（${fmt((TYPE_KEYS[t] || []).length)}）<a class="more" href="#/type/${t}">全部看 ›</a></div>${miniList((TYPE_KEYS[t] || []).slice(0, 24), `#/type/${t}/`, ch)}` : ''}`;
  }
  if (ST.panel === 'edit') b = editHTML(ch);
  if (ST.panel === 'quiz') {
    const q = ST.quiz;
    b = `<h3>🎯 考考我：哪一個部件藏在「<span class="kai">${esc(ch)}</span>」裡面？</h3>
     <div class="qopts">${q.opts.map((s, i) => `<button class="qopt ${ST.picked !== null ? (s === q.ans ? 'right' : i === ST.picked ? 'wrong' : '') : ''}" data-act="pick" data-v="${i}" ${ST.picked !== null ? 'disabled' : ''}>${setTile(s, 56)}<span>${esc(setLabel(s))}</span></button>`).join('')}</div>
     ${ST.picked === null ? '' : (q.opts[ST.picked] === q.ans ? '<div class="ok">答對了！收成 ⭐⭐⭐</div>' : `<div class="ng">再看看：「${esc(ch)}」裡有的是「${esc(setLabel(q.ans) || '左邊打勾的那個')}」。</div>`)}
     ${ST.picked === null ? '' : '<button class="btn-soft mini" data-act="newq" style="margin-top:8px">換一題</button>'}`;
  }
  return `<div class="panel ${ST.panel === 'split' ? '' : 'supp'}">${b}</div>`;
}
function newQuiz() {
  const mine = charSets(ST.cur), ans = sample(mine), have = new Set(mine);
  const n0 = PARTS[SETS[ans].main][P.n];
  const pool = Object.keys(SETS).map(Number).filter(s => !have.has(s) && (SET_CHARS[s] || []).length >= 15 && setLabel(s));
  const near = shuffle(pool.filter(s => Math.abs(PARTS[SETS[s].main][P.n] - n0) <= 2)), opts = near.slice(0, 3);
  for (const s of shuffle(pool)) { if (opts.length >= 3) break; if (!opts.includes(s)) opts.push(s); }
  ST.quiz = { ans, opts: shuffle([ans, ...opts]) }; ST.picked = null;
}
function moeHTML(ch) {
  const E = row(ch)[F.codes].map(k => DICT[k]).filter(Boolean); if (!E.length) return '';
  const rowH = (k, v) => String(v ?? '').trim() ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '';
  return `<section class="panel moe" aria-label="教育部原文"><h3>📖 辭典原文</h3>
   <div class="src">教育部《國語辭典簡編本》（版本編號：${esc(META.dict.version)}）・單字條目 ${E.length} 筆，原樣呈現</div>
   ${E.map((m, k) => `<details ${k === 0 ? 'open' : ''}><summary>${esc(m[D.word])}　${esc(m[D.zy].trim())}<small>字詞號 ${esc(m[D.code])}</small></summary>
    <dl>${rowH('注音', m[D.zy])}${rowH('漢語拼音', m[D.py])}${rowH('部首', m[D.radical])}${rowH('總筆畫', m[D.strokes])}${rowH('部首外筆畫', m[D.residual])}
     ${rowH('變體類型', m[D.vtype])}${rowH('變體注音', m[D.vzy])}${rowH('變體拼音', m[D.vpy])}${rowH('相似詞', m[D.syn])}${rowH('相反詞', m[D.ant])}</dl>
    <div class="def">${esc(m[D.def].trim())}</div>${String(m[D.multi] || '').trim() ? `<div class="line">${esc(m[D.multi])}</div>` : ''}</details>`).join('')}</section>`;
}

// ---------- 清單 ----------
function listHTML(keys, base, id) {
  return `${pager(id, keys.length)}<div class="list">${pageOf(id, keys).map(c => { const r = row(c), e0 = DICT[r[F.codes][0]], t = typeOf(c);
    return `<a href="${base}${enc(c)}"><span class="st">${STAR[level(c)]}</span><b class="kai">${esc(c)}</b><span class="zs">${e0 ? esc(e0[D.zy].trim()) : ''}</span><span>${t ? esc(TYPES[t][0]) + '・' : ''}${r[F.parts].length} 個部件${r[F.lv] ? `・第${r[F.lv]}級` : ''}</span></a>`; }).join('')}</div>${pager(id, keys.length)}`;
}
function typeView(t) {
  if (t && (TYPES[t] || t === 'todo')) {
    const keys = TYPE_KEYS[t] || [];
    return `<a class="back" href="#/type">‹ 回結構分類</a><h2 class="lh">${t === 'todo' ? '待編者判定' : esc(TYPES[t][0])}<small>${fmt(keys.length)} 字・${t === 'todo' ? '全字庫已拆好部件，結構型式等編者判定' : esc(TYPES[t][1])}${t !== 'todo' ? '・含電腦初判' : ''}</small></h2>${listHTML(keys, `#/type/${t}/`, 'type' + t)}`;
  }
  const n = TYPE_KEYS.todo ? TYPE_KEYS.todo.length : 0, nEd = Object.keys(ED.chars).length;
  return `<p class="hint">字可以照「部件怎麼擺」分成這幾種。點一種看看有哪些字。</p>
   <p class="hint">編者判定 ${fmt(nEd)} 字；其餘 ${fmt(C.length - nEd - n)} 字由電腦依全字庫部件與字形初判（字卡上標「初判」，可能有錯，可在字卡的「✏️ 編者判定結構」修改）${n ? `；還有 ${fmt(n)} 字待判定` : ''}。</p>
   <div class="themes">${Object.keys(TYPES).map(k => { const a = TYPE_KEYS[k] || [], ex = ED.chars[a.find(c => ED.chars[c])];
     return `<a href="#/type/${k}">${shapeSVG(k, ex ? ex.parts : [])}<div>${esc(TYPES[k][0])} <span class="cnt">${fmt(a.length)} 字</span><small>${esc(TYPES[k][1])}</small><span class="ex kai">${a.slice(0, 8).map(esc).join('')}</span></div></a>`; }).join('')}
    ${n ? '' : '<!--'}<a href="#/type/todo" class="todo"><span class="todo-ic">？</span><div>待編者判定 <span class="cnt">${fmt(n)} 字</span><small>部件已拆好，等編者標結構</small><span class="ex kai">${(TYPE_KEYS.todo || []).slice(0, 8).map(esc).join('')}</span></div></a>${n ? '' : '-->'}</div>`;
}
function partView(arg) {
  const sel = parseSets(arg);
  if (sel.length) {
    const keys = partKeys(sel), rel = {};
    keys.forEach(c => charSets(c).forEach(s => { if (!sel.includes(s)) rel[s] = (rel[s] || 0) + 1; }));
    const more = Object.keys(rel).map(Number).sort((a, b) => rel[b] - rel[a]).slice(0, 30);
    const vs = sel.map(s => SETS[s].ids.length > 1 ? `<div class="hint">${setTile(s, 24)}「${esc(setLabel(s))}」的寫法：${SETS[s].ids.map(i => sp(i, 32)).join('')}</div>` : '').join('');
    return `<a class="back" href="#/part">‹ 回部件反查</a>
     <h2 class="lh">${sel.map(s => `<a class="selp" href="#/part/${sel.filter(x => x !== s).join(',')}" title="拿掉這個部件">${setTile(s, 44)}<span>${esc(setLabel(s))}</span><i>✕</i></a>`).join('<span class="op">＋</span>')}<small>同時有這${sel.length > 1 ? '些' : '個'}部件的字：${fmt(keys.length)} 字</small></h2>${vs}
     ${more.length ? `<div class="strk">再加一個部件縮小範圍：</div><div class="grid-part small">${more.map(s => `<a href="#/part/${sel.concat(s).join(',')}">${setTile(s, 36)}<small>${rel[s]}</small></a>`).join('')}</div>` : ''}
     ${listHTML(keys, `#/part/${sel.join(',')}/`, 'part' + sel.join('_'))}`;
  }
  const all = Object.keys(SETS).map(Number).filter(s => (SET_CHARS[s] || []).length);
  const byN = {}; all.forEach(s => (byN[PARTS[SETS[s].main][P.n]] ||= []).push(s));
  return `<p class="hint">點一個部件，看它藏在哪些字裡；再點第二個部件，可以找同時有兩個部件的字。小數字是收錄的字裡有幾個用到它。部件依筆畫排列，資料取自全字庫。</p>
   ${Object.keys(byN).sort((a, b) => a - b).map(n => `<div class="strk">${n} 畫</div><div class="grid-part">${byN[n].sort((a, b) => SET_CHARS[b].length - SET_CHARS[a].length).map(s => `<a href="#/part/${s}">${setTile(s, 40)}<small>${SET_CHARS[s].length}</small></a>`).join('')}</div>`).join('')}`;
}
function searchKeys(q) {
  q = q.trim(); if (!q) return [];
  const hz = [...q].filter(c => IDX[c] !== undefined);
  if (hz.length) return [...new Set(hz)];
  const z = toneless(q), p = plain(q);
  if (/^[ㄅ-ㄩ]+$/.test(z)) return byLv(BOOK.filter(c => ZY[c].some(x => x === z)));
  if (/^[a-zv]+$/.test(p)) return byLv(BOOK.filter(c => PY[c].some(x => x === p)));
  return [];
}
function searchView() {
  const keys = ST.searchKeys = searchKeys(ST.q);
  const ps = [...ST.q.trim()].map(c => NAME2SET[c]).filter(Boolean);
  return `<input class="search" id="q" placeholder="打字、注音或拼音（如：休、ㄒㄧㄡ、xiu）" value="${esc(ST.q)}" autocomplete="off">
   ${ps.length ? `<div class="line">想找「有這個部件」的字嗎？<a href="#/part/${[...new Set(ps)].join(',')}">${[...new Set(ps)].map(s => setTile(s, 28)).join('＋')} 用部件反查 ›</a></div>` : ''}
   <div id="sres">${ST.q.trim() ? (keys.length ? listHTML(keys, '#/search/c/', 'search') : '<p class="hint">找不到。可以打字、注音（不必打聲調）或拼音（不必打聲調）。</p>') : '<p class="hint">收錄《國語辭典簡編本》全部 ' + fmt(C.length) + ' 個單字。</p>'}</div>`;
}
function bindSearch() {
  const q = $('#q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length);
  q.addEventListener('input', () => { ST.q = q.value; ST.pg.search = 0; const y = window.scrollY; $('#main').innerHTML = searchView(); bindSearch(); window.scrollTo(0, y); });
}
function bagView() {
  const ks = byLv(Object.keys(BAG).filter(k => IDX[k] !== undefined)), n = l => ks.filter(c => level(c) === l).length;
  return `<div class="bagbar"><div><b>${n(1)}</b>⭐ 看過</div><div><b>${n(2)}</b>⭐⭐ 拆過了</div><div><b>${n(3)}</b>⭐⭐⭐ 會拆了</div></div>
   ${ks.some(c => level(c) <= 2) ? '<button class="btn-big" data-act="review" style="margin-bottom:12px">🔁 複習兩星以下的</button>' : ''}
   ${ks.length ? listHTML(ks, '#/card/', 'bag') : '<p class="hint">還沒有翻過的字。到「翻一翻」翻翻看吧。</p>'}`;
}
function aboutView() {
  return `<div class="about">
   <div class="edition">字的結構學辭典 ${APP_VERSION}・收錄 ${fmt(C.length)} 字</div>
   <h2>辭典原文</h2>
   <div class="attr">中華民國教育部（Ministry of Education, R.O.C.）。《國語辭典簡編本》（版本編號：${esc(META.dict.version)}）https://dict.concised.moe.edu.tw/</div>
   <p>注音、拼音、部首、筆畫與「📖 辭典原文」依 CC BY-ND 3.0 TW 原樣呈現，未修改。完整授權說明見 <a href="legal/conciseddict_license.txt" target="_blank">legal/conciseddict_license.txt</a>。</p>
   <h2>部件拆分</h2>
   <div class="attr">數位發展部，全字庫，https://www.cns11643.gov.tw/（屬性資料版本 ${esc(META.cns.version)}）</div>
   <p>每個字的部件與部件圖取自全字庫屬性資料（CNS_component、CNS_component_ref、CNS_component_word 與部件圖檔），依「政府資料開放授權條款－第 1 版」使用。全字庫若有一字多種拆法，本書取第一種。說明見 <a href="legal/cns11643_license.txt" target="_blank">legal/cns11643_license.txt</a>。</p>
   <h2>編者補充</h2>
   <p>橘色框與「📝 編者補充」的內容（結構型式、部件框、拆分層次、字理說明、考考我）為編者撰寫。全字庫只列部件、不標結構型式。編者判定過的字以編者為準；其餘的字由電腦依全字庫部件、簡編本部首位置與全字庫正楷體字形初判，字卡上標「初判」，可能有錯，歡迎指正。分級取自國家教育研究院〈臺灣華語文能力基準（TBCL）〉。</p>
   <h2>編者判定</h2>
   <p>在字卡按「✏️ 編者判定結構」做的判定，存在這台電腦的瀏覽器（目前 ${fmt(Object.keys(EDITS).length)} 字）。按下面的按鈕匯出 editor.json，交給我放進書裡，其他電腦和線上版才看得到。</p>
   <button class="btn-big" data-act="export">⬇ 匯出 editor.json</button> <span id="exmsg" class="hint"></span>
   <h2>資料版本</h2>
   <pre>簡編本：${esc(META.dict.version)}・${fmt(META.dict.rows)} 筆單字條目・sha ${esc(META.dict_sha[0])}
全字庫：${esc(META.cns.version)}・${fmt(META.cns.parts)} 個部件・sha ${esc(META.parts_sha[0])}
收錄字：${fmt(C.length)} 字・sha ${esc(META.chars_sha[0])}</pre></div>`;
}
boot();
