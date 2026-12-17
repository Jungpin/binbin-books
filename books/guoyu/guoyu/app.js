/* 國語辭典（離線網頁版）
 * 教育部《國語辭典簡編本》內容（data/moe.json）一律原樣呈現：不改字、不轉簡體、不刪節；
 * 只做版面呈現（換行、字型、顏色標示）。分級、情境、詞頻、練習題與生字袋屬「編者補充」。
 */
'use strict';
const APP_VERSION = '網站版 v0.6';
const BAG_KEY = 'guoyuPWA_bag_v1';
const POOL_KEY = 'guoyuPWA_pool_v1';

// ---------- 資料欄位 ----------
const F = { code: 0, word: 1, radical: 2, strokes: 3, residual: 4, porder: 5, zy: 6, vtype: 7, vzy: 8, py: 9, vpy: 10, syn: 11, ant: 12, def: 13, multi: 14 };
const G = { zyk: 0, pyk: 1, radOrder: 2, radStrokes: 3, isChar: 4, lv: 5, charLv: 6, sit: 7, freq: 8 };
let META, M, S, TC, NOTES = {};
let N = 0, IDX = {}, HEAD = {}, CHAR_MAIN = {}, ORD = [], POOLS = {}, BOOKS = {}, LV_CHARS = [], LV_WORDS = [], SITS = [];

const POOL_LAB = { basic: '基礎詞（第1–3級）', mid: '進階詞（第4–5級）', adv: '精熟詞（第6–7級）', all: '全部' };
const SIT_ICON = { '核心詞': '🌟 最常用的詞', '日常起居': '🏠 日常起居', '餐飲、烹飪': '🍜 吃東西・做菜', '購物、商店': '🛒 買東西',
  '交通、旅遊': '🚌 交通・旅遊', '教育、學習': '📚 上學・學習', '休閒、娛樂': '🎮 休閒・娛樂', '社交、人際': '🤝 朋友・人際',
  '情緒、態度': '😊 心情・態度', '身體、醫療': '🩺 身體・看病', '個人資料': '🪪 介紹自己', '職業': '💼 工作・職業',
  '自然環境': '🌳 大自然', '安全': '🦺 安全', '社會': '🏛️ 社會', '文化': '🎎 文化', '公共服務': '🏤 公共服務', '科技': '💻 科技', '其他': '📦 還有這些' };
const LV_LAB = ['', '第1級', '第2級', '第3級', '第4級', '第5級', '第6級', '第7級'];
const LV_HINT = ['', '基礎・最先學', '基礎', '基礎', '進階', '進階', '精熟', '精熟・最後學'];
const STAR = ['', '⭐', '⭐⭐', '⭐⭐⭐'];
const STAR_TXT = ['☆ 還沒翻過', '⭐ 見過', '⭐⭐ 讀懂了', '⭐⭐⭐ 會用了'];

// ---------- 小工具 ----------
const $ = s => document.querySelector(s);
// 跳脫 HTML；CR 寫成 &#13;，否則瀏覽器解析時會把官方的 CRLF 換行併成 LF（畫面文字要與原文逐字相同）
const esc = s => String(s ?? '').replace(/[&<>"'\r]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '\r': '&#13;' }[c]));
const ri = code => IDX[code];
const word = i => M[i][F.word];
const lv = i => S[i][G.lv] || 9;
const isChar = i => S[i][G.isChar] === 1;
const fmt = n => n.toLocaleString('zh-TW');
const sample = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
const chars = s => Array.from(s);
const nch = i => chars(word(i)).length;
// 把字串中出現的 w 用標記包起來（只加標記，不改任何字）
function mark(s, w, tag = 'mark') {
  s = String(s ?? ''); if (!w) return esc(s);
  return s.split(w).map(esc).join(`<${tag}>${esc(w)}</${tag}>`);
}
// 捷徑：釋義裡凡是本辭典也收錄的詞（兩字以上），加上可點的連結；只加標記，原文一字不改。
// 由左至右、最長詞優先；不連單字，也不連「比喻、形容、表示」這類解釋用語，避免滿頁都是連結。
const XREF_STOP = new Set(['比喻', '形容', '表示', '用來', '用於', '用以', '指稱', '泛指', '亦作', '也作', '亦稱', '也稱', '通常', '或是', '以及',
  '例如', '一種', '一般', '某種', '之一', '可以', '沒有', '就是', '所以', '因為', '如果', '但是', '而且', '或者', '我們', '你們', '他們', '自己',
  '這個', '那個', '這樣', '那樣', '什麼', '如此', '一個', '一些', '一樣', '不是', '也是', '還是', '只是', '的人', '的事', '東西', '事物', '意思']);
let XMAX = 0;
function linkify(text, self) {
  if (!XMAX) for (const w in HEAD) { const n = chars(w).length; if (n > XMAX && n <= 12) XMAX = n; }
  const a = chars(String(text ?? '')); let out = '', k = 0;
  const selfA = self ? chars(self) : [];
  while (k < a.length) {
    if (selfA.length && a.slice(k, k + selfA.length).join('') === self) { out += `<mark>${esc(self)}</mark>`; k += selfA.length; continue; }
    let hit = 0;
    for (let n = Math.min(XMAX, a.length - k); n >= 2; n--) {
      const w = a.slice(k, k + n).join('');
      if (HEAD[w] && w !== self && !XREF_STOP.has(w)) { hit = n; break; }
    }
    if (hit) { const w = a.slice(k, k + hit).join(''); out += `<a class="xref" href="${BASE}${M[HEAD[w][0]][F.code]}">${esc(w)}</a>`; k += hit; }
    else { out += esc(a[k]); k++; }
  }
  return out;
}
// 列表預覽：釋義第一行，原文照錄；過長時由 CSS 以「…」截斷顯示
const preview = i => M[i][F.def].split('\n')[0];
// 「[似]弟子、門生」→ 可點的詞（只用來做連結，畫面仍顯示原文）
function plainTerms(s) {
  s = String(s || '').replace(/\[(似|反)\]/g, '').replace(/(^|、|\s)\d+\./g, '$1');
  return [...new Set(s.split(/[、，,\s　]+/).map(x => x.trim()).filter(Boolean))];
}
function examples(i) {
  const out = []; const re = /\[例\]([^\n　\[]*)/g; let m;
  while ((m = re.exec(M[i][F.def]))) if (m[1].trim()) out.push(m[1].trim());
  return out;
}
// 第一個義項的說明（只取原文片段，供練習題選項使用；作答後一律可看全文）
function firstMeaning(i) {
  const l = M[i][F.def].split('\n').find(x => x.trim()) || '';
  return l.replace(/^1\./, '').split('[例]')[0].trim();
}

// ---------- 生字袋（存在本機瀏覽器） ----------
let BAG = {};
try { BAG = JSON.parse(localStorage.getItem(BAG_KEY) || '{}'); } catch (e) { BAG = {}; }
const level = code => BAG[code] || 0;
function setLevel(code, l) { if (level(code) >= l) return; BAG[code] = l; try { localStorage.setItem(BAG_KEY, JSON.stringify(BAG)); } catch (e) {} }
const seenN = keys => keys.reduce((a, k) => a + (level(k) >= 1 ? 1 : 0), 0);

// ---------- 載入 ----------
async function fetchJSON(url, w) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const j = await r.json(); const b = $('#lbar'); if (b) b.style.width = w + '%'; return j;
}
async function load() {
  META = await fetchJSON('data/meta.json', 10);
  const [moe, supp, notes] = await Promise.all([fetchJSON('data/moe.json', 70), fetchJSON('data/supp.json', 85),
    fetch('data/editor_notes.json').then(r => r.ok ? r.json() : { notes: {} }).catch(() => ({ notes: {} }))]);
  M = moe; S = supp.rows; TC = supp.tbcl_chars; NOTES = notes.notes || {};
  N = M.length;
  for (let i = 0; i < N; i++) { IDX[M[i][F.code]] = i; (HEAD[word(i)] ||= []).push(i); }
  ORD = new Float64Array(N);
  for (let i = 0; i < N; i++) ORD[i] = lv(i) * 1e8 + (S[i][G.freq] || 1e7) + (+M[i][F.porder] || 0) / 10;
  const byOrd = a => a.slice().sort((x, y) => ORD[x] - ORD[y]);
  for (const w in HEAD) HEAD[w] = byOrd(HEAD[w]);
  for (let i = 0; i < N; i++) if (isChar(i)) {
    const w = word(i), c = CHAR_MAIN[w];
    if (c === undefined || lv(i) < lv(c) || (lv(i) === lv(c) && +M[i][F.porder] < +M[c][F.porder])) CHAR_MAIN[w] = i;
  }
  const all = [...Array(N).keys()];
  POOLS = { basic: all.filter(i => lv(i) <= 3), mid: all.filter(i => lv(i) === 4 || lv(i) === 5), adv: all.filter(i => lv(i) === 6 || lv(i) === 7), all };
  BOOKS = POOLS; // 資料已依部首、筆畫（書頁順序）排好
  const tc = TC.filter(r => CHAR_MAIN[r[0]] !== undefined).sort((a, b) => a[1] - b[1] || b[2] - a[2]);
  for (let l = 1; l <= 7; l++) {
    LV_CHARS[l] = tc.filter(r => r[1] === l).map(r => CHAR_MAIN[r[0]]);
    LV_WORDS[l] = byOrd(all.filter(i => lv(i) === l && nch(i) >= 2));
  }
  SITS = Object.keys(SIT_ICON).filter(s => all.some(i => sit2(i) === s));
  $('#ver').textContent = APP_VERSION;
  $('#foot').innerHTML = `辭典內容：中華民國教育部（Ministry of Education, R.O.C.）。《國語辭典簡編本》（版本編號：${esc(META.version)}）網址：<a href="https://dict.concised.moe.edu.tw/" target="_blank" rel="noopener">https://dict.concised.moe.edu.tw/</a>，依「創用CC－姓名標示－禁止改作 臺灣3.0版」授權使用，內容未經修改。
    標為「編者補充」的分級、情境與詞頻取自國家教育研究院〈臺灣華語文能力基準（TBCL）〉。<a href="#/about">完整出處與公眾授權使用說明 ›</a>`;
  window.addEventListener('hashchange', route);
  route();
}
const sit2 = i => lv(i) <= 7 ? (S[i][G.sit] || '其他') : '';

// ---------- 狀態與路由 ----------
let BASE = '#/card/';          // 卡片連結的基底：一般是 #/card/；在一步一腳印、分門別類、找字裡會帶著所在位置
let CTX = null;                // 目前所在的學習路線 {mode, base, listHref, listLabel, keys}
const MODE_LAB = { flip: '翻一翻', step: '一步一腳印', sit: '分門別類', search: '找字' };
let TMODE = null;              // 目前記錄到哪一份行車紀錄
const TRAILS_KEY = 'guoyuPWA_trails_v2';
let TRAILS = { flip: [], step: [], sit: [], search: [] };   // 行車紀錄：每條路線各一份 [{c: 字詞號, h: 卡片基底, lab: 所在清單, t: 時間}]
try { TRAILS = Object.assign(TRAILS, JSON.parse(localStorage.getItem(TRAILS_KEY) || '{}')); } catch (e) {}
try { const old = JSON.parse(localStorage.getItem('guoyuPWA_trail_v1') || '[]');   // 舊版只有一步一腳印的紀錄
  if (old.length && !TRAILS.step.length) TRAILS.step = old.map(t => ({ c: t.c, h: `#/step/${t.l}/${t.k}/`, lab: `${LV_LAB[t.l]}・${t.k === 'char' ? '認字' : '認詞'}`, t: t.t }));
  localStorage.removeItem('guoyuPWA_trail_v1'); } catch (e) {}
const saveTrail = () => { try { for (const m in TRAILS) TRAILS[m] = TRAILS[m].slice(-300); localStorage.setItem(TRAILS_KEY, JSON.stringify(TRAILS)); } catch (e) {} };
const trailOf = () => TMODE ? (TRAILS[TMODE] ||= []) : [];
const ST = { pool: localStorage.getItem(POOL_KEY) || 'basic', panel: 'none', quiz: null, picked: null, pg: {}, open: {}, from: null, cur: null, review: false, q: '' };
function go(h) { if (location.hash === h) route(); else location.hash = h; }
function route() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [view, ...rest] = h.split('/');
  const v = view || 'card';
  if (v !== 'card') ST.from = h;
  const cx = makeCtx(v, rest); CTX = cx ? cx.ctx : null; BASE = CTX ? CTX.base : '#/card/';
  TMODE = CTX ? CTX.mode : (v === 'card' || !['bag', 'about'].includes(v) ? 'flip' : null);
  renderNav(v === 'radical' ? 'search' : v === 'about' ? '' : v);
  const main = $('#main');
  if (v === 'card') main.innerHTML = cardView(rest[0]);
  else if (cx && cx.code) main.innerHTML = cardView(cx.code);
  else if (v === 'step') main.innerHTML = stepView(rest);
  else if (v === 'sit') main.innerHTML = sitView(rest);
  else if (v === 'search') { main.innerHTML = searchView(); bindSearch(); }
  else if (v === 'radical') main.innerHTML = radicalView(rest[0]);
  else if (v === 'bag') main.innerHTML = bagView();
  else if (v === 'about') { main.innerHTML = aboutView(); loadLicense(); }
  else main.innerHTML = cardView();
  if (v !== 'search' || (cx && cx.code)) window.scrollTo(0, 0);
  const tr = document.getElementById('trailrow'); if (tr) { const now = tr.querySelector('.now'); tr.scrollLeft = now ? now.offsetLeft - tr.clientWidth / 2 : tr.scrollWidth; }
}
// 依網址判斷在哪一條路線、哪一張清單，以及有沒有打開某一張卡片
function makeCtx(v, r) {
  const enc = encodeURIComponent;
  if (v === 'step' && r[0] && r[1]) { const l = +r[0], k = r[1];
    return { code: r[2], ctx: { mode: 'step', base: `#/step/${l}/${k}/`, listHref: `#/step/${l}/${k}`, listLabel: `${LV_LAB[l]}・${k === 'char' ? '認字' : '認詞'}`, keys: k === 'char' ? LV_CHARS[l] : LV_WORDS[l] } }; }
  if (v === 'sit' && r[0] && r[1]) { const s = r[0], l = +r[1];
    return { code: r[2], ctx: { mode: 'sit', base: `#/sit/${enc(s)}/${l}/`, listHref: `#/sit/${enc(s)}/${l}`, listLabel: `${(SIT_ICON[s] || s).replace(/^\S+ /, '')}・${LV_LAB[l]}`, keys: sitKeys(s, l) } }; }
  if (v === 'radical' && r[0]) { const rr = r[0];
    return { code: r[1], ctx: { mode: 'search', base: `#/radical/${enc(rr)}/`, listHref: `#/radical/${enc(rr)}`, listLabel: `部首「${rr}」`, keys: radicalChars(rr) } }; }
  if (v === 'step' || v === 'sit' || v === 'radical') return { ctx: { mode: v === 'radical' ? 'search' : v, base: '#/card/', listHref: '#/' + v, listLabel: MODE_LAB[v] || '查部首', keys: [] } };
  if (v === 'search') return { code: r[0] === 'c' ? r[1] : undefined, ctx: { mode: 'search', base: '#/search/c/', listHref: '#/search', listLabel: ST.q ? `找字「${ST.q}」` : '找字', keys: ST.searchKeys || [] } };
  return null;
}
function sitKeys(s, l) { return POOLS.all.filter(i => sit2(i) === s && lv(i) === l).sort((a, b) => ORD[a] - ORD[b]); }
function radicalChars(r) {
  const seen = new Set();
  return POOLS.all.filter(i => isChar(i) && S[i][G.radOrder] < 999 && M[i][F.radical].trim() === r && !seen.has(word(i)) && seen.add(word(i)))
    .sort((a, b) => (+M[a][F.residual]) - (+M[b][F.residual]) || a - b).map(i => CHAR_MAIN[word(i)]);
}
function renderNav(cur) {
  const it = [['card', '🎲', '翻一翻'], ['step', '👣', '一步一腳印'], ['sit', '🗂️', '分門別類'], ['search', '🔤', '找字'], ['bag', '🎒', '生字袋']];
  $('#nav').innerHTML = it.map(x => `<a href="#/${x[0]}" class="${cur === x[0] ? 'on' : ''}"><span>${x[1]}</span>${x[2]}</a>`).join('');
}
// 頁面內的動作（不改網址）
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  e.preventDefault();
  const act = a.dataset.act, v = a.dataset.v;
  if (act === 'rand') return randomOne();
  if (act === 'trail') { const t = trailOf()[+v]; if (t) { ST.trailJump = +v; go(t.h + t.c); } return; }
  if (act === 'trailclear') { if (TMODE) TRAILS[TMODE] = []; saveTrail(); ST.trailPos = null; return rerender(); }
  if (act === 'flip') return flipTo(+v);
  if (act === 'panel') { ST.panel = ST.panel === v ? 'none' : v; if (ST.panel === 'quiz') newQuiz(); return rerender(); }
  if (act === 'newq') { newQuiz(); return rerender(); }
  if (act === 'pick') { if (ST.picked !== null) return; ST.picked = v; if (v === ST.quiz.answer) setLevel(ST.cur, 3); return rerender(); }
  if (act === 'gotit') { setLevel(ST.cur, 2); return rerender(); }
  if (act === 'pg') { ST.pg[a.dataset.id] = +v; return rerender(); }
  if (act === 'acc') { ST.open[a.dataset.id] = v; return rerender(); }
  if (act === 'review') { const weak = Object.keys(BAG).filter(k => BAG[k] <= 2 && IDX[k] !== undefined); if (weak.length) { ST.review = true; go('#/card/' + sample(weak)); } return; }
});
document.addEventListener('change', e => {
  if (e.target.id === 'poolsel') { ST.pool = e.target.value; try { localStorage.setItem(POOL_KEY, ST.pool); } catch (x) {} rerender(); }
});
function rerender() { const y = window.scrollY; route(); window.scrollTo(0, y); }
let sx = null;
document.addEventListener('touchstart', e => { if (e.target.closest('#card')) sx = e.touches[0].clientX; }, { passive: true });
document.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) flipTo(dx < 0 ? 1 : -1); });
document.addEventListener('keydown', e => {
  if (!location.hash.startsWith('#/card') || /input|select|textarea/i.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight') flipTo(1); else if (e.key === 'ArrowLeft') flipTo(-1);
});

function randomOne() {
  ST.from = null;
  const weak = Object.keys(BAG).filter(k => BAG[k] <= 2 && k !== ST.cur && IDX[k] !== undefined);
  if (weak.length >= 5 && Math.random() < 0.3) { ST.review = true; return go('#/card/' + sample(weak)); }
  ST.review = false;
  let i; do { i = sample(POOLS[ST.pool] || POOLS.basic); } while (M[i][F.code] === ST.cur);
  go('#/card/' + M[i][F.code]);
}
function flipTo(d) {
  if (ST.cur === null) return;
  if (CTX) { const p = CTX.keys.indexOf(ri(ST.cur)) + d; if (p >= 0 && p < CTX.keys.length) go(BASE + M[CTX.keys[p]][F.code]); return; }
  let b = BOOKS[ST.pool] || BOOKS.all; let p = b.indexOf(ri(ST.cur));
  if (p < 0) { b = BOOKS.all; p = b.indexOf(ri(ST.cur)); }
  p += d; if (p >= 0 && p < b.length) { ST.review = false; go('#/card/' + M[b[p]][F.code]); }
}

// ---------- 共用：列表一次 5 條 ----------
function itemHTML(i, hl = []) {
  const w = word(i), code = M[i][F.code];
  const wd = hl.length ? chars(w).map(c => hl.includes(c) ? `<span class="hk">${esc(c)}</span>` : esc(c)).join('') : esc(w);
  return `<a href="${BASE}${code}"><span class="st">${STAR[level(code)]}</span><b>${wd}</b>${HEAD[w].length > 1 ? `<span class="zs">${esc(M[i][F.zy])}</span>` : ''}<span>${esc(preview(i))}</span></a>`;
}
function batchHTML(id, keys, { size = 5, progress = false, hl = [], sorted = false } = {}) {
  keys = [...new Set(keys)]; if (!keys.length) return '';
  if (!sorted) keys.sort((a, b) => ORD[a] - ORD[b]);
  const P = Math.max(1, Math.ceil(keys.length / size));
  let start = 1;
  if (progress) { const u = keys.findIndex(i => !level(M[i][F.code])); if (u >= 0) start = Math.floor(u / size) + 1; }
  const p = Math.min(Math.max(1, ST.pg[id] || start), P);
  const codes = keys.map(i => M[i][F.code]);
  let h = '';
  if (progress) { const k = seenN(codes); h += `<div class="hint">已認識 ${k}／${keys.length}</div><div class="pbar"><div style="width:${(100 * k / keys.length).toFixed(0)}%"></div></div>`; }
  h += `<div class="list">${keys.slice((p - 1) * size, p * size).map(i => itemHTML(i, hl)).join('')}</div>`;
  if (P > 1) h += `<div class="pgr"><button class="btn-soft" data-act="pg" data-id="${esc(id)}" data-v="${p - 1}" ${p === 1 ? 'disabled' : ''}>‹ 上一批</button><span>第 ${p}／${P} 批</span><button class="btn-soft" data-act="pg" data-id="${esc(id)}" data-v="${p + 1}" ${p === P ? 'disabled' : ''}>下一批 ›</button></div>`;
  return h;
}
const accHTML = (grp, id, open, title, n) => `<a class="acc ${id === open ? 'open' : ''}" data-act="acc" data-id="${esc(grp)}" data-v="${esc(id)}">${id === open ? '▾ ' : '▸ '}${esc(title)}<small>${fmt(n)} 條</small></a>`;
function backHTML() {
  if (!ST.from) return '';
  const lab = { step: '一步一腳印', sit: '分門別類', search: '找字', radical: '查部首', bag: '生字袋' }[ST.from.split('/')[0]];
  return lab ? `<a class="back" href="#/${esc(ST.from)}">‹ 回${lab}</a>` : '';
}
function linkTo(w, label = w, extra = '') {
  const cc = HEAD[w];
  return cc ? `<a href="${BASE}${M[cc[0]][F.code]}">${esc(label)}${extra}</a>` : `<a class="dead">${esc(label)}</a>`;
}
// 詞裡第 k 個字，用同一個唸法找單字條目
function charIn(i, k) {
  const ch = chars(word(i))[k]; const cc = (HEAD[ch] || []).filter(isChar);
  if (!cc.length) return null;
  const syl = M[i][F.zy].trim().split(/[\s　]+/);
  if (syl.length === nch(i)) {
    const off = s => s.replace(/[ˊˇˋ˙\s　]/g, '');
    const exact = cc.find(c => M[c][F.zy].trim() === syl[k]);
    if (exact !== undefined) return exact;
    const near = cc.find(c => off(M[c][F.zy]) === off(syl[k]));
    if (near !== undefined) return near;
  }
  return CHAR_MAIN[ch] ?? cc[0];
}

// ---------- 卡片 ----------
function cardView(code) {
  if (code === undefined || ri(code) === undefined) {
    const i = sample(POOLS[ST.pool] || POOLS.basic); history.replaceState(null, '', '#/card/' + M[i][F.code]); code = M[i][F.code];
  }
  if (ST.cur !== code) { ST.panel = 'none'; ST.quiz = null; ST.picked = null; }
  ST.cur = code; setLevel(code, 1);
  if (TMODE) recordTrail(code);
  const i = ri(code), w = word(i), ch = isChar(i);
  const others = HEAD[w].filter(j => j !== i);
  const cl = S[i][G.charLv];
  const badges = [];
  if (ch && cl) badges.push(`常用字・第${cl}級`); else if (lv(i) <= 7) badges.push(`第${lv(i)}級`);
  if (sit2(i) && sit2(i) !== '其他') badges.push(SIT_ICON[sit2(i)].replace(/^\S+ /, ''));
  const wl = chars(w).length;
  const pos = CTX ? CTX.keys.indexOf(i) : -1;
  const head = CTX ? `<a class="back" href="${CTX.listHref}">‹ 回${esc(CTX.listLabel)}${CTX.mode === 'search' && !CTX.listHref.startsWith('#/radical') ? '' : '清單'}</a>
    ${pos >= 0 ? `<span class="hint">　第 ${pos + 1}／${CTX.keys.length} 條</span>` : '<span class="hint">　（從清單岔出去看的）</span>'}${trailHTML()}`
    : `${backHTML()}<button class="btn-big" data-act="rand">🎲 亂翻一頁</button>${trailHTML()}`;
  return `${head}
  <div class="cardgrid"><div>
   <div id="card" class="card">
    ${ST.review ? '<div class="hint" style="text-align:center">🔁 複習一下這條</div>' : ''}
    <div class="word ${wl >= 7 ? 'w7' : wl >= 5 ? 'w5' : ''}">${esc(w)}</div>
    <div class="zy">${esc(M[i][F.zy])}</div><div class="py">${esc(M[i][F.py])}</div>
    <div class="badges">${badges.map(b => `<span class="badge" title="編者補充：國教院 TBCL">${esc(b)}</span>`).join('')}${lv(i) > 7 && !(ch && cl) ? '<span class="badge gray">辭典裡的詞</span>' : ''}</div>
    ${!ch ? `<div class="line" style="text-align:center">一個字一個字看：</div><div class="chars">${chars(w).map((c, k) => { const j = charIn(i, k); return j === null ? `<a class="dead">${esc(c)}</a>` : `<a href="${BASE}${M[j][F.code]}">${esc(c)}</a>`; }).join('')}</div>` : ''}
    ${others.length ? `<div class="line">${ch ? '這個字也唸：' : '也唸：'}${others.map(o => `<a href="${BASE}${M[o][F.code]}">${esc(M[o][F.zy])}</a>`).join('')}</div>` : ''}
    <div class="stars">${STAR_TXT[level(code)]}</div>
    <div class="flip"><button class="btn-soft" data-act="flip" data-v="-1" ${CTX && pos <= 0 ? 'disabled' : ''}>${CTX ? '‹ 清單上一條' : '‹ 前一頁'}</button><button class="btn-soft" data-act="flip" data-v="1" ${CTX && (pos < 0 || pos >= CTX.keys.length - 1) ? 'disabled' : ''}>${CTX ? '清單下一條 ›' : '後一頁 ›'}</button></div>
    ${CTX ? '' : `<div class="poolsel">亂翻範圍 <select id="poolsel">${Object.keys(POOL_LAB).map(v => `<option value="${v}" ${v === ST.pool ? 'selected' : ''}>${POOL_LAB[v]} ${fmt(POOLS[v].length)} 條</option>`).join('')}</select></div>`}
   </div>
   ${moeHTML(i)}
  </div>
  <div class="side">
   <div class="acts">${[['fam', ch ? '🧱 有這個字的詞' : '🧱 每個字的意思'], ['rel', '🔗 像它的・相反的'], ['quiz', '🎯 考考我'], ['supp', '📝 編者補充']].map(x => `<button class="btn-soft ${ST.panel === x[0] ? 'on' : ''}" data-act="panel" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
   ${ST.panel === 'fam' ? (ch ? charFamHTML(i) : wordCharsHTML(i)) : ST.panel === 'rel' ? relHTML(i) : ST.panel === 'quiz' ? quizHTML() : ST.panel === 'supp' ? suppHTML(i) : ''}
   <div class="panel"><button class="btn-soft" data-act="gotit">${level(code) >= 2 ? '✔ 已經收成「讀懂了」' : '我讀完全部解釋了 ⭐⭐'}</button>
   <div class="hint" style="margin-top:6px">綠框「辭典原文」是教育部《國語辭典簡編本》內容，原樣呈現；橘色標籤、橘框與各學習功能是編者補充。</div></div>
  </div></div>`;
}
// ---------- 行車紀錄（一步一腳印、分門別類、找字各自記下走過的每一步） ----------
function recordTrail(code) {
  const T = trailOf();
  if (ST.trailJump !== undefined && ST.trailJump !== null) { ST.trailPos = ST.trailJump; ST.trailJump = null; return; }
  const last = T[T.length - 1];
  if (!last || last.c !== code) { T.push({ c: code, h: BASE, lab: CTX ? CTX.listLabel : '翻一翻', t: Date.now() }); saveTrail(); }
  ST.trailPos = T.length - 1;
}
function trailHTML(listMode = false) {
  const T = trailOf(); if (!T.length) return '';
  const cur = listMode ? -1 : (ST.trailPos ?? T.length - 1);
  const n = T.length, from = Math.max(0, n - 60);
  const time = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  return `<div class="trail"><div class="trail-h">🎥 ${MODE_LAB[TMODE]}行車紀錄・走過 ${n} 步${n > 60 ? `（顯示最近 60 步）` : ''}
     <a href="#" data-act="trailclear" class="hint">清除</a></div>
    <div class="trail-row" id="trailrow">${T.slice(from).map((t, k) => { const j = ri(t.c); if (j === undefined) return '';
      const idx = from + k;
      return `<a href="#" data-act="trail" data-v="${idx}" class="${idx === cur ? 'now' : ''}" title="${esc(t.lab || '')}・${time(t.t)}"><small>${idx + 1}</small>${esc(word(j))}</a>`; }).join('<span class="arr">›</span>')}</div>
    ${listMode ? `<div class="hint">點任何一步就回到那裡；最後一步是「${esc(word(ri(T[n - 1].c)) || '')}」（${esc(T[n - 1].lab || '')}）。</div>` : ''}</div>`;
}
// 教育部原文：所有欄位原樣呈現
function moeHTML(i) {
  const m = M[i], w = word(i), ch = isChar(i);
  const row = (k, v, link) => String(v ?? '').trim() ? `<dt>${k}</dt><dd>${link ? linkify(v, w) : esc(v)}</dd>` : '';
  return `<section class="panel moe" aria-label="教育部原文">
   <h3>📖 辭典原文</h3>
   <div class="src">教育部《國語辭典簡編本》（版本編號：${esc(META.version)}）・字詞號 ${esc(m[F.code])}</div>
   <dl>
    ${row('字詞名', m[F.word])}
    ${row('部首', m[F.radical])}${row('總筆畫', m[F.strokes])}${row('部首外筆畫', m[F.residual])}
    ${row('注音', m[F.zy])}${row('漢語拼音', m[F.py])}
    ${row('變體類型', m[F.vtype])}${row('變體注音', m[F.vzy])}${row('變體拼音', m[F.vpy])}
    ${row('相似詞', m[F.syn], true)}${row('相反詞', m[F.ant], true)}
   </dl>
   <div class="def">${linkify(m[F.def], ch ? '' : w)}</div>
   <div class="hint" style="margin-top:4px">有虛線的詞辭典裡也查得到，點一下就跳過去（連結是編者加的捷徑，原文未改）。</div>
   ${String(m[F.multi]).trim() ? `<div class="line">多音參見訊息：${esc(m[F.multi])}</div>` : ''}
   ${!ch ? '<div class="hint" style="margin-top:6px">詞條的部首與筆畫依教育部資料標示（為第一個字的部首）。</div>' : ''}
  </section>`;
}
function suppHTML(i) {
  const code = M[i][F.code], note = NOTES[code];
  const fr = S[i][G.freq];
  return `<div class="panel supp"><h3>📝 編者補充</h3>
   ${note ? `<div class="note">${esc(note)}</div>` : '<div class="hint">這一條目前沒有編者補充說明。</div>'}
   <div class="line">TBCL 分級：${lv(i) <= 7 ? LV_LAB[lv(i)] : '未列入'}${isChar(i) && S[i][G.charLv] ? `；常用字第 ${S[i][G.charLv]} 級` : ''}</div>
   <div class="line">生活情境：${sit2(i) && sit2(i) !== '其他' ? esc(sit2(i)) : '—'}</div>
   <div class="line">詞頻排名：${fr ? fmt(fr) : '—'}</div>
   <div class="hint" style="margin-top:6px">分級、情境與詞頻來源：國家教育研究院〈臺灣華語文能力基準（TBCL）〉；非教育部辭典內容。</div></div>`;
}
function charFamHTML(i) {
  const ch = word(i);
  const k = [];
  for (let j = 0; j < N; j++) if (nch(j) >= 2 && word(j).includes(ch)) k.push(j);
  k.sort((a, b) => ORD[a] - ORD[b]);
  const a = k.filter(j => lv(j) <= 7), b = k.filter(j => lv(j) > 7);
  const open = ST.open['fam' + ch] || 'a';
  return `<div class="panel"><h3>🧱 有「${esc(ch)}」的詞</h3>
   ${!k.length ? '<div class="hint">辭典裡沒有其他含這個字的詞。</div>' : ''}
   ${a.length ? accHTML('fam' + ch, 'a', open, '常用的詞（TBCL 有分級）', a.length) + (open === 'a' ? batchHTML('fa_' + ch, a, { progress: true, hl: [ch], sorted: true }) : '') : ''}
   ${b.length ? accHTML('fam' + ch, 'b', open, '辭典裡還有這些', b.length) + (open === 'b' ? batchHTML('fb_' + ch, b, { hl: [ch], sorted: true }) : '') : ''}
   <div class="hint" style="margin-top:6px">先學常用的，一次 5 條。認識一個字，就認識一整串詞。</div></div>`;
}
function wordCharsHTML(i) {
  const ks = chars(word(i)).map((c, k) => charIn(i, k)).filter(j => j !== null);
  return `<div class="panel"><h3>🧱 每個字的意思</h3><div class="list">${ks.map(j => itemHTML(j)).join('')}</div>
   <div class="hint">點一個字進去，可以看到「有這個字的詞」。</div></div>`;
}
function relHTML(i) {
  const chips = v => !v.length ? '<span class="hint">（辭典沒有寫）</span>' :
    `<div class="chips">${v.map(x => { const cc = HEAD[x]; return cc ? linkTo(x, x, `<small> ${level(M[cc[0]][F.code]) ? STAR[level(M[cc[0]][F.code])] : '☆'}</small>`) : `<a class="dead">${esc(x)}</a>`; }).join('')}</div>`;
  return `<div class="panel"><h3>🟢 意思很像</h3>${chips(plainTerms(M[i][F.syn]))}
   <h3 style="margin-top:8px">🔴 意思相反</h3>${chips(plainTerms(M[i][F.ant]))}
   <div class="hint">詞語取自辭典原文的「相似詞」「相反詞」欄；虛線的詞辭典裡沒有獨立條目。</div></div>`;
}

// ---------- 考考我（編者設計的練習） ----------
function sharesChar(j, w) { const s = word(j); return chars(w).some(c => s.includes(c)); }
function quizFillWord(i) {
  const w = word(i), n = nch(i);
  const ex = examples(i).filter(e => e.includes(w) && chars(e).length >= n + 4 && /[。！？]$/.test(e));
  if (!ex.length) return null;
  const s = sample(ex);
  const bad = new Set([...plainTerms(M[i][F.syn]), ...plainTerms(M[i][F.ant]), w]);
  const lo = lv(i) <= 7 ? Math.max(1, lv(i) - 1) : 1, hi = lv(i) <= 7 ? Math.min(7, lv(i) + 1) : 7;
  const seen = new Set(); const pool = [];
  for (const j of shuffle(POOLS.all)) {
    if (nch(j) !== n || lv(j) < lo || lv(j) > hi || sit2(j) === sit2(i) || bad.has(word(j)) || seen.has(word(j)) || sharesChar(j, w)) continue;
    seen.add(word(j)); pool.push(j); if (pool.length === 2) break;
  }
  if (pool.length < 2) return null;
  const opts = shuffle([i, ...pool]);
  return { title: '🎯 空格裡填哪一個？', stem: s.split(w).join('＿＿'), source: s, opts: opts.map(word), idx: opts, answer: w };
}
function quizFillChar(i) {
  const ch = word(i);
  let ex = examples(i).filter(e => e.includes(ch) && !/[。！？，]/.test(e) && e.split('、').every(x => chars(x).length <= 4));
  if (!ex.length) return null;
  const src = sample(ex); const items = src.split('、').filter(x => x.includes(ch));
  const cap = Math.max(3, S[i][G.charLv] || 3) + 1;
  const ok = [];
  for (const r of shuffle(TC.filter(r => r[1] <= cap && r[0] !== ch))) {
    if (!items.some(x => HEAD[x.split(ch).join(r[0])])) ok.push(r[0]);
    if (ok.length === 2) break;
  }
  if (ok.length < 2) return null;
  const opts = shuffle([ch, ...ok]);
  return { title: '🎯 哪一個字放得進空格？', stem: items.map(x => x.split(ch).join('＿')).join('、'), source: src, opts, idx: opts.map(c => CHAR_MAIN[c] ?? null), answer: ch };
}
function quizMeaning(i) {
  const m = firstMeaning(i); if (!m || /^同「|見「/.test(m)) return null;
  const bad = new Set([...plainTerms(M[i][F.syn]), ...plainTerms(M[i][F.ant]), word(i)]);
  const pool = [];
  for (const j of shuffle(POOLS.all)) {
    if (isChar(j) !== isChar(i) || lv(j) > 7 || sit2(j) === sit2(i) || bad.has(word(j))) continue;
    if (!isChar(i) && sharesChar(j, word(i))) continue;
    const mj = firstMeaning(j); if (!mj || mj === m || /^同「|見「/.test(mj) || M[i][F.def].includes(mj)) continue;
    pool.push(j); if (pool.length === 2) break;
  }
  if (pool.length < 2) return null;
  const opts = shuffle([i, ...pool]);
  return { title: `🎯「${word(i)}」是什麼意思？`, stem: null, opts: opts.map(firstMeaning), idx: opts, answer: m, meaning: true };
}
function newQuiz() {
  ST.picked = null; const i = ri(ST.cur);
  const fill = isChar(i) ? quizFillChar(i) : quizFillWord(i);
  const q = fill && Math.random() < 0.6 ? fill : quizMeaning(i);
  ST.quiz = q || fill;
}
function quizHTML() {
  const q = ST.quiz;
  if (!q) return '<div class="panel">這條暫時出不了題（辭典沒有合適的例句）。翻下一條試試。</div>';
  const done = ST.picked !== null;
  return `<div class="panel"><h3>${esc(q.title)}</h3>${q.stem ? `<div class="short">${esc(q.stem)}</div>` : ''}
   ${q.opts.map(o => `<button class="opt ${done ? (o === q.answer ? 'right' : o === ST.picked ? 'wrong' : '') : ''}" data-act="pick" data-v="${esc(o)}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('')}
   ${done ? `${ST.picked === q.answer ? '<div class="ok">✅ 答對了！收成「會用了 ⭐⭐⭐」</div>' : `<div class="ng">❌ 答案是：${esc(q.answer)}</div>`}
     ${q.source ? `<div class="hint" style="margin-top:6px">辭典原文例句：${esc(q.source)}</div>` : ''}
     <div class="hint" style="margin-top:6px">${q.idx.map((j, k) => j === null || j === undefined ? '' : `<div><a href="${BASE}${M[j][F.code]}">「${esc(word(j))}」</a>${q.meaning ? '' : ' ' + esc(preview(j))}</div>`).join('')}</div>
     <button class="btn-soft" style="margin-top:8px" data-act="newq">再一題</button>` : ''}
   <div class="hint" style="margin-top:8px">練習題為編者設計，題幹與選項取自辭典原文；作答後可點進各條目看完整原文。</div></div>`;
}

// ---------- 一步一腳印 ----------
function stepView([l, kind]) {
  if (!l) return `${trailHTML(true)}<div class="hint" style="margin-bottom:8px">從第 1 級開始，一級一級往上爬（分級為編者補充，依國教院 TBCL）。選一級：</div>
    <div class="themes">${[1, 2, 3, 4, 5, 6, 7].map(l => { const k = [...LV_CHARS[l], ...LV_WORDS[l]].map(i => M[i][F.code]);
      return `<a href="#/step/${l}">${LV_LAB[l]}<small>${LV_HINT[l]}</small><small>字 ${fmt(LV_CHARS[l].length)}・詞 ${fmt(LV_WORDS[l].length)}</small><small>已認識 ${fmt(seenN(k))}／${fmt(k.length)}</small></a>`; }).join('')}</div>`;
  l = +l;
  if (!kind) return `<a class="back" href="#/step">‹ 回選級</a><h3>${LV_LAB[l]}</h3>
    <div class="hint" style="margin-bottom:8px">先認字，再認詞；一次只做一件：</div>
    <div class="themes"><a href="#/step/${l}/char">🔤 認字<small>${fmt(LV_CHARS[l].length)} 個常用字</small><small>已認識 ${seenN(LV_CHARS[l].map(i => M[i][F.code]))}</small></a>
    <a href="#/step/${l}/word">📝 認詞<small>${fmt(LV_WORDS[l].length)} 個詞</small><small>已認識 ${seenN(LV_WORDS[l].map(i => M[i][F.code]))}</small></a></div>`;
  const keys = kind === 'char' ? LV_CHARS[l] : LV_WORDS[l];
  return `<a class="back" href="#/step/${l}">‹ 回${LV_LAB[l]}</a><h3>${LV_LAB[l]}・${kind === 'char' ? '認字' : '認詞'}</h3>${trailHTML(true)}
    ${batchHTML('st_' + l + kind, keys, { progress: true, sorted: true })}
    <div class="hint" style="margin-top:8px">點一條進去看，看過的會打星。這一批都看過了，再按「下一批」。</div>`;
}
// ---------- 分門別類 ----------
function sitView([s, l]) {
  if (!s) return `${trailHTML(true)}<div class="hint" style="margin-bottom:8px">不用認得字，先選生活裡的一個場合（情境分類為編者補充，依國教院 TBCL）：</div>
    <div class="themes">${SITS.map(s => { const k = POOLS.all.filter(i => sit2(i) === s); return `<a href="#/sit/${encodeURIComponent(s)}">${SIT_ICON[s]}<small>${fmt(k.length)} 個詞・已認識 ${seenN(k.map(i => M[i][F.code]))}</small></a>`; }).join('')}</div>`;
  const k = POOLS.all.filter(i => sit2(i) === s);
  if (!l) { const lvs = [...new Set(k.map(lv))].sort();
    return `<a class="back" href="#/sit">‹ 回分門別類</a><h3>${esc(SIT_ICON[s] || s)}</h3>${trailHTML(true)}<div class="hint">從簡單的開始，選一級（右邊是 已認識／全部）：</div>
     <div class="chips">${lvs.map(l => { const kk = k.filter(i => lv(i) === l); return `<a href="#/sit/${encodeURIComponent(s)}/${l}">${LV_LAB[l]}<small> ${seenN(kk.map(i => M[i][F.code]))}／${kk.length}</small></a>`; }).join('')}</div>`; }
  const kk = sitKeys(s, +l);
  return `<a class="back" href="#/sit/${encodeURIComponent(s)}">‹ 回${esc(SIT_ICON[s] || s)}</a><h3>${esc(SIT_ICON[s] || s)}・${LV_LAB[+l]}</h3>${trailHTML(true)}${batchHTML('si_' + s + l, kk, { progress: true, sorted: true })}`;
}
// ---------- 找字 ----------
function searchView() {
  return `<div class="hint">打一個認得的字、詞，或用注音、拼音找（例如：學、ㄒㄩㄝ、xue）</div>
   ${trailHTML(true)}
   <input id="q" class="search" type="search" placeholder="打一個字、注音或拼音…" value="${esc(ST.q)}" autocomplete="off">
   <div id="sres">${searchRes(ST.q)}</div>
   <div style="margin-top:16px"><a class="hint" href="#/radical">會查部首？用部首查 ›</a></div>`;
}
function bindSearch() {
  const el = $('#q'); let t = null;
  el.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { ST.q = el.value; ST.pg = {}; $('#sres').innerHTML = searchRes(ST.q); }, 200); });
  if (!ST.q) el.focus();
}
function searchRes(q) {
  q = (q || '').trim(); if (!q) return '';
  let Gs;
  if (/^[ㄅ-ㄩˊˇˋ˙\s　]+$/.test(q)) {
    const key = q.replace(/[ˊˇˋ˙\s　]/g, '');
    Gs = [{ id: 'z', t: `注音是「${q}」開頭`, k: POOLS.all.filter(i => S[i][G.zyk].startsWith(key)) }];
  } else if (/^[A-Za-zü\s]+$/.test(q)) {
    const key = q.toLowerCase().replace(/ü/g, 'v').replace(/[^a-z]/g, '');
    Gs = [{ id: 'p', t: `拼音是「${q}」開頭`, k: POOLS.all.filter(i => S[i][G.pyk].startsWith(key)) }];
  } else {
    const a = chars(q).length === 1 ? (HEAD[q] || []) : (HEAD[q] || []);
    const as = new Set(a);
    const b = POOLS.all.filter(i => !as.has(i) && word(i).includes(q));
    const bs = new Set(b);
    const c = POOLS.all.filter(i => !as.has(i) && !bs.has(i) && M[i][F.def].includes(q));
    Gs = [{ id: 'a', t: `「${q}」這個${chars(q).length === 1 ? '字' : '詞'}`, k: a }, { id: 'b', t: `詞裡有「${q}」`, k: b }, { id: 'c', t: `解釋裡有「${q}」`, k: c }];
  }
  Gs = Gs.filter(g => g.k.length);
  if (!Gs.length) return `<div class="hint" style="margin-top:10px">《國語辭典簡編本》沒有找到「${esc(q)}」。換一個字試試看。</div>`;
  const grp = 'search:' + q; let open = ST.open[grp]; if (!Gs.some(g => g.id === open)) open = Gs[0].id;
  const og = Gs.find(g => g.id === open); ST.searchKeys = og.k.slice().sort((a, b) => ORD[a] - ORD[b]);
  return `<div class="hint" style="margin-top:6px">常用的排前面，一次看一類，每次 5 條：</div>` +
    Gs.map(g => accHTML(grp, g.id, open, g.t, g.k.length) + (g.id === open ? batchHTML('s_' + g.id + '_' + q, g.k, { hl: 'ab'.includes(g.id) ? chars(q) : [] }) : '')).join('');
}
// ---------- 查部首（部首、筆畫皆為教育部原文欄位） ----------
function radicalView(r) {
  const ch1 = POOLS.all.filter(i => isChar(i) && S[i][G.radOrder] < 999);
  if (r) {
    const seen = new Set();
    const rows = ch1.filter(i => M[i][F.radical].trim() === r && !seen.has(word(i)) && seen.add(word(i)));
    const by = {}; rows.forEach(i => (by[+M[i][F.residual]] ||= []).push(i));
    return `<a class="back" href="#/radical">‹ 回部首表</a><h3>部首「${esc(r)}」</h3>${trailHTML(true)}<div class="hint">常用字（TBCL 有分級）用深色，點字看它的卡片：</div>` +
      Object.keys(by).sort((a, b) => a - b).map(n => `<div class="strk">部首外 ${n} 畫</div><div class="grid-rad">${by[n].map(i => `<a href="${BASE}${M[CHAR_MAIN[word(i)]][F.code]}" class="${S[i][G.charLv] ? '' : 'rare'}">${esc(word(i))}</a>`).join('')}</div>`).join('');
  }
  const seen = new Map();
  ch1.forEach(i => { const rr = M[i][F.radical].trim(); if (!seen.has(rr)) seen.set(rr, [S[i][G.radOrder], S[i][G.radStrokes]]); });
  const rad = [...seen.entries()].sort((a, b) => a[1][0] - b[1][0]);
  const by = {}; rad.forEach(([x, [, s]]) => (by[s] ||= []).push(x));
  return `<a class="back" href="#/search">‹ 回找字</a>${trailHTML(true)}<div class="hint">會查部首的人用這裡：點部首 → 點字 → 看卡片</div>` +
    Object.keys(by).sort((a, b) => a - b).map(s => `<div class="strk">部首 ${s} 畫</div><div class="grid-rad">${by[s].map(x => `<a href="#/radical/${encodeURIComponent(x)}">${esc(x)}</a>`).join('')}</div>`).join('');
}
// ---------- 生字袋 ----------
function bagView() {
  const ks = Object.keys(BAG).filter(k => IDX[k] !== undefined);
  const cnt = l => ks.filter(k => BAG[k] === l).length;
  const Gs = [['b1', '⭐ 見過，還沒讀懂', 1], ['b2', '⭐⭐ 讀懂了，還沒考過', 2], ['b3', '⭐⭐⭐ 會用了', 3]]
    .map(([id, t, l]) => ({ id, t, k: ks.filter(k => BAG[k] === l).map(ri) })).filter(g => g.k.length);
  let open = ST.open.bag; if (!Gs.some(g => g.id === open)) open = Gs[0]?.id;
  return `<div class="bagbar"><div><b>${cnt(1)}</b>⭐ 見過</div><div><b>${cnt(2)}</b>⭐⭐ 讀懂</div><div><b>${cnt(3)}</b>⭐⭐⭐ 會用</div></div>
   ${ks.some(k => BAG[k] <= 2) ? '<button class="btn-big" data-act="review">🔁 複習一條還不熟的</button>' : ''}
   <div class="hint">翻過就自動收進來；讀完全部解釋按「我讀完全部解釋了」得兩顆星；「考考我」答對得三顆星。生字袋只存在這台裝置的瀏覽器裡，換裝置或清除瀏覽資料會不見。</div>
   ${Gs.map(g => accHTML('bag', g.id, open, g.t, g.k.length) + (g.id === open ? batchHTML('bag_' + g.id, g.k, { size: 10 }) : '')).join('')}`;
}
// ---------- 出處與授權 ----------
function aboutView() {
  return `<div class="about">
  <h2>辭典內容出處</h2>
  <p>本電子辭典的條目內容（字詞名、部首、筆畫、注音、漢語拼音、變體、相似詞、相反詞、釋義、多音參見訊息）全部取自教育部《國語辭典簡編本》，依原文呈現，未作任何修改，亦未轉為簡化字；僅作版面排列與換行顯示。</p>
  <p class="attr">中華民國教育部（Ministry of Education, R.O.C.）。《國語辭典簡編本》（版本編號：${esc(META.version)}）網址： http://dict.concised.moe.edu.tw/</p>
  <p>收錄條目：${fmt(META.count)} 條。資料取自教育部國語辭典公眾授權網提供之下載檔。</p>
  <h2>授權條款</h2>
  <p>教育部《國語辭典簡編本》採用「創用CC－姓名標示－禁止改作 臺灣3.0版授權條款」釋出，條款全文見 <a href="http://creativecommons.org/licenses/by-nd/3.0/tw/legalcode" target="_blank" rel="noopener">http://creativecommons.org/licenses/by-nd/3.0/tw/legalcode</a>。</p>
  <h2>《國語辭典簡編本》公眾授權使用說明（全文）</h2>
  <pre id="lic">載入中…</pre>
  <h2>編者補充</h2>
  <p>以下內容不屬於教育部辭典，由本書編者整理，並在畫面上以橘色框或「編者補充」標示，與辭典原文分開呈現：</p>
  <ul>
   <li>詞語與漢字分級、生活情境分類、詞頻排名：取自國家教育研究院〈臺灣華語文能力基準（TBCL）〉。</li>
   <li>「一步一腳印」「分門別類」「亂翻」「考考我」「生字袋」等學習功能與練習題設計；練習題的題幹與選項取自辭典原文，作答後可查看條目全文。</li>
   <li>條目的編者補充說明（如有）。</li>
  </ul>
  <h2>勘誤回饋</h2>
  <p>依公眾授權使用說明，如發現辭典原始內容有錯誤或遺漏，本書編者同意無償提供完整資訊予教育部參考。</p>
  <h2>版本</h2>
  <p>電子辭典 ${APP_VERSION}；資料版本 ${esc(META.version)}；原文資料檢核碼 ${esc(META.moe_sha[0])}。生字袋與設定只存在您的裝置上，本程式不會上傳任何資料。</p>
  </div>`;
}
async function loadLicense() {
  try { const t = await (await fetch('legal/conciseddict_license.txt')).text(); const el = $('#lic'); if (el) el.textContent = t; }
  catch (e) { const el = $('#lic'); if (el) el.textContent = '（無法載入，請重新整理）'; }
}

// ---------- 啟動 ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
load().catch(e => { $('#main').innerHTML = `<div class="loading"><p>辭典資料載入失敗：${esc(e.message)}</p><p class="hint">請確認網路後重新整理。若是直接用檔案總管開啟 index.html，請改用網址或本機伺服器開啟。</p></div>`; });
