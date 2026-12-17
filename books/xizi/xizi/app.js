/* 習字帖（離線網頁版）・授權洽談用展示版
 * 筆畫與筆順：教育部「常用國字標準字體筆順學習網」，經 g0v/zh-stroke-data 整理（data/strokes/*.json），座標原樣使用。
 *   教育部聲明該網站資料不得用於商業用途；本版僅供非商業展示與授權洽談，不販售。
 * 注音與釋義：教育部《國語辭典簡編本》原文（data/dict.json），一律原樣呈現，不改字、不刪節。
 * 分級、字頻、部件分類、練習紙、考考我、習字袋屬「編者補充」。
 */
'use strict';
const APP_VERSION = '網站版 v0.2・公益';
const EDITION = '非營利教育公益版・不販售・不收費・不放廣告';
const BAG_KEY = 'xiziPWA_bag_v1', POOL_KEY = 'xiziPWA_pool_v1', SET_KEY = 'xiziPWA_set_v1', TRAILS_KEY = 'xiziPWA_trails_v1';
// 國語辭典的位置：與本書放在同一個上層資料夾時才有連結；只下載本書時自動隱藏
const DICT_URL = '../../國語辭典/guoyu/index.html';
{ const t = new Image(); t.onerror = () => { const s = document.createElement('style'); s.textContent = '.dictlink{display:none!important}'; document.head.appendChild(s); }; t.src = DICT_URL.replace('index.html', 'icons/icon-192.png'); }

// ---------- 資料 ----------
const F = { ch: 0, n: 1, rad: 2, radOrder: 3, radStrokes: 4, residual: 5, lv: 6, freq: 7, kind: 8, zyk: 9, pyk: 10, codes: 11 };
const D = { code: 0, word: 1, radical: 2, strokes: 3, residual: 4, porder: 5, zy: 6, vtype: 7, vzy: 8, py: 9, vpy: 10, syn: 11, ant: 12, def: 13, multi: 14 };
let META, C = [], DICT = {}, IDX = {}, ORD = {}, POOLS = {}, LV_KEYS = [], RAD_KEYS = {};
const SHARDS = {}, STROKES = {};

const POOL_LAB = { basic: '基礎字（第1–3級）', mid: '進階字（第4–5級）', adv: '精熟字（第6–7級）', all: '全部的字', bpmf: '注音符號' };
const LV_LAB = ['注音符號', '第1級', '第2級', '第3級', '第4級', '第5級', '第6級', '第7級'];
const LV_HINT = ['ㄅㄆㄇ・最先寫', '最先學的字', '基礎', '基礎', '進階', '進階', '精熟', '精熟・最後學'];
const RAD_LAB = { 水: '💧 水・氵', 手: '✋ 手・扌', 口: '👄 口', 人: '🧍 人・亻', 木: '🌳 木', 心: '❤️ 心・忄', 艸: '🌱 草・艹', 言: '💬 言', 糸: '🧵 糸',
  辵: '🚶 辶（走之）', 土: '🟫 土', 肉: '🍖 肉・月（肉字旁）', 女: '👩 女', 火: '🔥 火・灬', 日: '☀️ 日', 貝: '💰 貝', 宀: '🏠 宀（寶蓋頭）', 金: '🪙 金',
  竹: '🎋 竹・⺮', 刀: '🔪 刀・刂', 目: '👁️ 目', 虫: '🐛 虫', 阜: '⛰️ 阝（左耳旁）', 衣: '👕 衣・衤', 石: '🪨 石', 頁: '📄 頁', 犬: '🐕 犬・犭', 禾: '🌾 禾',
  車: '🚗 車', 足: '🦶 足' };
const STAR = ['', '⭐', '⭐⭐', '⭐⭐⭐'];
const STAR_TXT = ['☆ 還沒翻過', '⭐ 看過', '⭐⭐ 看完筆順了', '⭐⭐⭐ 會寫了'];
const INK = '#262b36', RED = '#d6452b', FAINT = '#e3e6ed', TRACE = '#c9cdd6';

// ---------- 小工具 ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"'\r]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '\r': '&#13;' }[c]));
const enc = encodeURIComponent;
const fmt = n => n.toLocaleString('zh-TW');
const sample = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
const row = ch => C[IDX[ch]];
const lv = ch => row(ch)[F.lv] || 9;
const isBp = ch => row(ch)[F.kind] === 'bpmf';
const ents = ch => row(ch)[F.codes].map(c => DICT[c]);
const firstLine = s => String(s || '').split('\n').find(x => x.trim()) || '';
const byOrd = a => a.slice().sort((x, y) => ORD[x] - ORD[y]);
const byStrokes = a => a.slice().sort((x, y) => row(x)[F.n] - row(y)[F.n] || ORD[x] - ORD[y]);

// ---------- 設定與習字袋（存在本機瀏覽器） ----------
let BAG = {}, SET = { speed: 1.2, grid: 'g-mi', gs: 2, guide: true, sheet: 'm' };
try { BAG = JSON.parse(localStorage.getItem(BAG_KEY) || '{}'); } catch (e) {}
try { SET = Object.assign(SET, JSON.parse(localStorage.getItem(SET_KEY) || '{}')); } catch (e) {}
if (SET.grid === 'g-none') { SET.grid = 'g-mi'; SET.gs = 0; }   // 舊設定「不要格子」改成格線「關」
const GS_LAB = ['關', '淡', '中', '深'];
const gsHTML = () => `<div class="gsrow" role="group" aria-label="格線清晰度"><span>格線</span>${GS_LAB.map((l, k) => `<button class="gsb ${SET.gs === k ? 'on' : ''}" data-act="gs" data-v="${k}" aria-pressed="${SET.gs === k}">${l}</button>`).join('')}</div>`;
const saveSet = () => { try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) {} applySet(); };
function applySet() { document.body.classList.remove('g-mi', 'g-tian', 'g-none', 'gs-0', 'gs-1', 'gs-2', 'gs-3'); document.body.classList.add(SET.grid, 'gs-' + SET.gs);
  document.querySelectorAll('.gsb').forEach(b => { const on = +b.dataset.v === SET.gs; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); document.body.classList.toggle('no-guide', !SET.guide); }
const level = ch => BAG[ch] || 0;
function setLevel(ch, l) { if (level(ch) >= l) return; BAG[ch] = l; try { localStorage.setItem(BAG_KEY, JSON.stringify(BAG)); } catch (e) {} }
const seenN = keys => keys.reduce((a, k) => a + (level(k) >= 1 ? 1 : 0), 0);

// ---------- 載入 ----------
async function fetchJSON(url, w) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const j = await r.json(); const b = $('#lbar'); if (b && w) b.style.width = w + '%'; return j;
}
function strokesOf(ch) { return STROKES[ch]; }
function loadStrokes(ch) {
  if (STROKES[ch]) return Promise.resolve(STROKES[ch]);
  const s = ch.codePointAt(0) % 64;
  SHARDS[s] ||= fetchJSON(`data/strokes/${String(s).padStart(2, '0')}.json`).then(d => { Object.assign(STROKES, d); return d; });
  return SHARDS[s].then(() => STROKES[ch]);
}
async function load() {
  applySet();
  META = await fetchJSON('data/meta.json', 10);
  const [chars, dict] = await Promise.all([fetchJSON('data/chars.json', 50), fetchJSON('data/dict.json', 90)]);
  C = chars; for (const r of dict) DICT[r[D.code]] = r;
  C.forEach((r, i) => { IDX[r[F.ch]] = i; });
  const ordered = C.map(r => r[F.ch]).sort((a, b) => (lv(a) - lv(b)) || ((row(b)[F.freq] || 0) - (row(a)[F.freq] || 0)) || (row(a)[F.n] - row(b)[F.n]) || (IDX[a] - IDX[b]));
  ordered.forEach((ch, k) => { ORD[ch] = k; });
  const chs = C.filter(r => r[F.kind] === 'char').map(r => r[F.ch]);
  POOLS = { basic: chs.filter(c => lv(c) <= 3), mid: chs.filter(c => lv(c) === 4 || lv(c) === 5), adv: chs.filter(c => lv(c) === 6 || lv(c) === 7),
    all: chs, bpmf: C.filter(r => r[F.kind] === 'bpmf').map(r => r[F.ch]) };
  LV_KEYS = [POOLS.bpmf, ...[1, 2, 3, 4, 5, 6, 7].map(l => byStrokes(chs.filter(c => row(c)[F.lv] === l)))];
  for (const c of chs) (RAD_KEYS[row(c)[F.rad]] ||= []).push(c);
  $('#ver').textContent = APP_VERSION;
  $('#foot').innerHTML = `<b>${EDITION}</b>。筆畫與筆順：中華民國教育部「常用國字標準字體筆順學習網」（著作權屬教育部，不得用於商業用途），資料經 <a href="https://github.com/g0v/zh-stroke-data" target="_blank" rel="noopener">g0v/zh-stroke-data</a> 整理。
    注音與釋義：中華民國教育部（Ministry of Education, R.O.C.）。《國語辭典簡編本》（版本編號：${esc(META.dict.version)}）網址：<a href="https://dict.concised.moe.edu.tw/" target="_blank" rel="noopener">https://dict.concised.moe.edu.tw/</a>，依「創用CC－姓名標示－禁止改作 臺灣3.0版」授權使用，內容未經修改。
    標為「編者補充」的分級取自國家教育研究院〈臺灣華語文能力基準（TBCL）〉。<a href="#/about">完整出處與授權 ›</a>`;
  window.addEventListener('hashchange', route);
  route();
}

// ---------- 狀態與路由 ----------
let BASE = '#/card/', CTX = null, TMODE = null;
const MODE_LAB = { flip: '翻一翻', step: '一步一腳印', sit: '分門別類', search: '找字' };
let TRAILS = { flip: [], step: [], sit: [], search: [] };
try { TRAILS = Object.assign(TRAILS, JSON.parse(localStorage.getItem(TRAILS_KEY) || '{}')); } catch (e) {}
const saveTrail = () => { try { for (const m in TRAILS) TRAILS[m] = TRAILS[m].slice(-300); localStorage.setItem(TRAILS_KEY, JSON.stringify(TRAILS)); } catch (e) {} };
const trailOf = () => TMODE ? (TRAILS[TMODE] ||= []) : [];
const ST = { pool: localStorage.getItem(POOL_KEY) || 'basic', panel: 'none', quiz: null, picked: null, pg: {}, open: {}, from: null, cur: null, review: false, q: '',
  mode: 'write', n: 0, armed: false, anim: false, cmp: null, mine: [], stroke: null };
function go(h) { if (location.hash === h) route(); else location.hash = h; }
function route() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [view, ...rest] = h.split('/');
  const v = view || 'card';
  if (v !== 'card' && v !== 'about') ST.from = h;
  const cx = makeCtx(v, rest); CTX = cx ? cx.ctx : null; BASE = CTX ? CTX.base : '#/card/';
  TMODE = CTX ? CTX.mode : (v === 'card' ? 'flip' : null);
  renderNav(v === 'radical' ? 'search' : v);
  const main = $('#main');
  if (v === 'card') cardView(rest[0]);
  else if (cx && cx.ch) cardView(cx.ch);
  else if (v === 'step') main.innerHTML = stepView(rest);
  else if (v === 'sit') main.innerHTML = sitView(rest);
  else if (v === 'search') { main.innerHTML = searchView(); bindSearch(); }
  else if (v === 'radical') main.innerHTML = radicalView(rest[0]);
  else if (v === 'bag') main.innerHTML = bagView();
  else if (v === 'about') { main.innerHTML = aboutView(); loadLicense(); }
  else cardView();
  if (v !== 'search' || (cx && cx.ch)) window.scrollTo(0, 0);
  const tr = document.getElementById('trailrow'); if (tr) { const now = tr.querySelector('.now'); tr.scrollLeft = now ? now.offsetLeft - tr.clientWidth / 2 : tr.scrollWidth; }
}
function famKeys(r) { const k = RAD_KEYS[r] || []; const a = byStrokes(k.filter(c => row(c)[F.lv])); return { a, b: byStrokes(k.filter(c => !row(c)[F.lv])) }; }
function radicalChars(r) { return C.filter(x => x[F.kind] === 'char' && x[F.radOrder] < 999 && x[F.rad] === r).sort((a, b) => a[F.residual] - b[F.residual] || IDX[a[F.ch]] - IDX[b[F.ch]]).map(x => x[F.ch]); }
function makeCtx(v, r) {
  if (v === 'step' && r[0] !== undefined && r[0] !== '') { const l = +r[0];
    return { ch: r[1], ctx: { mode: 'step', base: `#/step/${l}/`, listHref: `#/step/${l}`, listLabel: l === 0 ? '注音符號' : `常用字・${LV_LAB[l]}`, keys: LV_KEYS[l] || [] } }; }
  if (v === 'sit' && r[0]) { const s = r[0], fk = famKeys(s);
    return { ch: r[1], ctx: { mode: 'sit', base: `#/sit/${enc(s)}/`, listHref: `#/sit/${enc(s)}`, listLabel: (RAD_LAB[s] || s).replace(/^\S+ /, ''), keys: fk.a.concat(fk.b) } }; }
  if (v === 'radical' && r[0]) { const rr = r[0];
    return { ch: r[1], ctx: { mode: 'search', base: `#/radical/${enc(rr)}/`, listHref: `#/radical/${enc(rr)}`, listLabel: `部首「${rr}」`, keys: radicalChars(rr) } }; }
  if (v === 'step' || v === 'sit' || v === 'radical') return { ctx: { mode: v === 'radical' ? 'search' : v, base: '#/card/', listHref: '#/' + v, listLabel: MODE_LAB[v] || '查部首', keys: [] } };
  if (v === 'search') return { ch: r[0] === 'c' ? r[1] : undefined, ctx: { mode: 'search', base: '#/search/c/', listHref: '#/search', listLabel: ST.q ? `找字「${ST.q}」` : '找字', keys: ST.searchKeys || [] } };
  return null;
}
function renderNav(cur) {
  const it = [['card', '🎲', '翻一翻'], ['step', '👣', '一步一腳印'], ['sit', '🗂️', '分門別類'], ['search', '🔤', '找字'], ['bag', '🎒', '習字袋']];
  $('#nav').innerHTML = it.map(x => `<a href="#/${x[0]}" class="${cur === x[0] ? 'on' : ''}"><span>${x[1]}</span>${x[2]}</a>`).join('');
}
function rerender() { const y = window.scrollY; route(); window.scrollTo(0, y); }

// ---------- 頁面內的動作 ----------
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  e.preventDefault();
  const act = a.dataset.act, v = a.dataset.v, N = ST.cur ? row(ST.cur)[F.n] : 0;
  if (act === 'rand') return randomOne();
  if (act === 'trail') { const t = trailOf()[+v]; if (t) { ST.trailJump = +v; go(t.h + enc(t.c)); } return; }
  if (act === 'trailclear') { if (TMODE) TRAILS[TMODE] = []; saveTrail(); ST.trailPos = null; return rerender(); }
  if (act === 'flip') return flipTo(+v);
  if (act === 'play') { ST.mode = 'play'; ST.n = N; ST.anim = true; ST.armed = false; return renderBoard(); }
  if (act === 'stp') { const d = +v; let n = ST.mode === 'step' ? ST.n + d : (d > 0 ? 1 : N - 1);
    ST.n = Math.max(0, Math.min(N, n)); ST.mode = 'step'; ST.anim = true; if (ST.n === N) setLevel(ST.cur, 2); return renderBoard(); }
  if (act === 'stepto') { ST.mode = 'step'; ST.n = +v; ST.anim = true; if (ST.n === N) setLevel(ST.cur, 2); renderBoard(); $('#card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (act === 'startwrite') { if (ST.mode === 'write') ST.armed = !ST.armed; else { ST.mode = 'write'; ST.armed = true; ST.mine = []; ST.cmp = null; if (ST.panel === 'mine') { ST.panel = 'none'; renderSide(); } } return renderBoard(); }
  if (act === 'undo') { ST.mine.pop(); return drawMine(); }
  if (act === 'clear') { ST.mine = []; return drawMine(); }
  if (act === 'check') return checkMine();
  if (act === 'panel') { ST.panel = ST.panel === v ? 'none' : v;
    if (ST.panel === 'quiz') { newQuiz(); ST.mode = 'still'; ST.n = N; ST.armed = false; renderBoard(); }
    renderSide(); const p = $('#panelbox .panel'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
  if (act === 'newq') { newQuiz(); return renderSide(); }
  if (act === 'pick') { if (ST.picked !== null) return; ST.picked = +v; if (ST.picked === ST.quiz.answer) setLevel(ST.cur, 3); return renderSide(); }
  if (act === 'sheet') { SET.sheet = v; saveSet(); return renderSide(); }
  if (act === 'print') return printSheet();
  if (act === 'gs') { SET.gs = +v; return saveSet(); }
  if (act === 'pg') { ST.pg[a.dataset.id] = +v; return a.closest('#panelbox') ? renderSide() : rerender(); }
  if (act === 'acc') { ST.open[a.dataset.id] = v; return a.closest('#panelbox') ? renderSide() : rerender(); }
  if (act === 'review') { const weak = Object.keys(BAG).filter(k => BAG[k] <= 2 && IDX[k] !== undefined); if (weak.length) { ST.review = true; go('#/card/' + enc(sample(weak))); } return; }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'poolsel') { ST.pool = t.value; try { localStorage.setItem(POOL_KEY, ST.pool); } catch (x) {} randomOne(); }
  if (t.id === 'spd') { SET.speed = parseFloat(t.value); saveSet(); }
  if (t.id === 'grd') { SET.grid = t.value; saveSet(); }
  if (t.id === 'gdc') { SET.guide = t.checked; saveSet(); }
});
let sx = null;
document.addEventListener('touchstart', e => { sx = (e.target.closest('#card') && !e.target.closest('#bd.pad')) ? e.touches[0].clientX : null; }, { passive: true });
document.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) flipTo(dx < 0 ? 1 : -1); });
document.addEventListener('keydown', e => {
  if (!$('#bd') || /input|select|textarea/i.test(e.target.tagName)) return;
  const N = row(ST.cur)[F.n];
  if (e.key === 'ArrowRight') { e.preventDefault(); let n = ST.mode === 'step' ? ST.n + 1 : 1; ST.n = Math.min(N, n); ST.mode = 'step'; ST.anim = true; if (ST.n === N) setLevel(ST.cur, 2); renderBoard(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); let n = ST.mode === 'step' ? ST.n - 1 : N - 1; ST.n = Math.max(0, n); ST.mode = 'step'; ST.anim = true; renderBoard(); }
  else if (e.key === ' ') { e.preventDefault(); if ($('#bd.pad')) checkMine(); else { ST.mode = 'play'; ST.n = N; ST.anim = true; renderBoard(); } }
  else if (e.key === 'PageDown') flipTo(1); else if (e.key === 'PageUp') flipTo(-1);
});
function randomOne() {
  ST.from = null;
  const weak = Object.keys(BAG).filter(k => BAG[k] <= 2 && k !== ST.cur && IDX[k] !== undefined);
  if (weak.length >= 5 && Math.random() < 0.3) { ST.review = true; return go('#/card/' + enc(sample(weak))); }
  ST.review = false;
  const pool = POOLS[ST.pool] || POOLS.basic; let c; do { c = sample(pool); } while (c === ST.cur && pool.length > 1);
  go('#/card/' + enc(c));
}
function flipTo(d) {
  if (!ST.cur) return;
  if (CTX) { const p = CTX.keys.indexOf(ST.cur) + d; if (p >= 0 && p < CTX.keys.length) go(BASE + enc(CTX.keys[p])); return; }
  let b = POOLS[ST.pool] || POOLS.all; let p = b.indexOf(ST.cur);       // 書頁順序：依部首、部首外筆畫
  if (p < 0) { b = C.map(r => r[F.ch]); p = b.indexOf(ST.cur); }
  p += d; if (p >= 0 && p < b.length) { ST.review = false; go('#/card/' + enc(b[p])); }
}

// ---------- 畫字 ----------
const SVG0 = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2048 2048"';
const GRID = '<g class="grid"><rect x="0" y="0" width="2048" height="2048" fill="none" stroke="#e6a79d" stroke-width="2" vector-effect="non-scaling-stroke"/>' +
  '<g stroke="#f0c9c2" stroke-width="1" vector-effect="non-scaling-stroke"><line x1="0" y1="1024" x2="2048" y2="1024"/><line x1="1024" y1="0" x2="1024" y2="2048"/>' +
  '<g class="diag"><line x1="0" y1="0" x2="2048" y2="2048"/><line x1="2048" y1="0" x2="0" y2="2048"/></g></g></g>';
function boardSVG(ch, s, n, mode, armed) {
  const g = s.map((st, i) => { const k = i + 1;
    const state = mode === 'still' ? 'done' : (mode === 'play' || mode === 'write') ? 'todo' : k < n ? 'done' : k === n ? 'cur' : 'todo';
    const br = ((mode === 'play' || state === 'cur') && mode !== 'write') ?
      `<polyline class="br" points="${st[1]}" stroke="${RED}" stroke-width="${st[2]}" data-len="${st[3]}" clip-path="url(#bc${k})" style="stroke-dasharray:${st[3]};stroke-dashoffset:${st[3]}"/>` : '';
    return `<g class="stk${state === 'cur' ? ' cur' : ''}"><clipPath id="bc${k}"><path d="${st[0]}"/></clipPath><path class="ol" d="${st[0]}" fill="${state === 'done' ? INK : FAINT}"/>${br}</g>`; }).join('');
  return `${SVG0} id="bd" class="board${mode === 'write' && armed ? ' pad' : ''}" data-mode="${mode}" role="img" aria-label="${esc(ch)} 筆順">${GRID}${g}${mode === 'write' ? '<g id="mine"></g>' : ''}</svg>`;
}
const defsSVG = s => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${s.map((st, i) => `<path id="u${i + 1}" d="${st[0]}"/>`).join('')}</defs></svg>`;
function tileSVG(N, inkUpto, { red = [], faint = true, trace = false, cls = 'tile' } = {}) {
  let u = '';
  for (let k = 1; k <= N; k++) { const f = trace ? TRACE : red.includes(k) ? RED : k <= inkUpto ? INK : faint ? FAINT : ''; if (f) u += `<use href="#u${k}" fill="${f}"/>`; }
  return `${SVG0} class="${cls}">${GRID}${u}</svg>`;
}
const dur = br => Math.max(260, (+br.getAttribute('data-len')) / SET.speed);
function brush(br, ms, done) {
  const L = br.getAttribute('data-len'); br.style.display = ''; br.style.transition = 'none'; br.style.strokeDasharray = L; br.style.strokeDashoffset = L;
  br.getBoundingClientRect(); br.style.transition = `stroke-dashoffset ${ms}ms linear`; br.style.strokeDashoffset = '0'; setTimeout(done, ms + 40);
}
let TOK = 0;
function runBoard() {
  const b = $('#bd'); if (!b) return; const tok = ++TOK, mode = b.getAttribute('data-mode');
  if (mode === 'play') { const gs = b.querySelectorAll('g.stk'); let i = 0;
    (function next() { if (tok !== TOK) return;
      if (i >= gs.length) { ST.mode = 'still'; setLevel(ST.cur, 2); const s = $('#stars'); if (s) s.textContent = STAR_TXT[level(ST.cur)]; return; }
      const g = gs[i], br = g.querySelector('.br'), ol = g.querySelector('.ol');
      brush(br, dur(br), () => { if (tok !== TOK) return; ol.setAttribute('fill', INK); br.style.display = 'none'; i++; setTimeout(next, 220 / SET.speed); }); })(); }
  if (mode === 'step') { const g = b.querySelector('g.stk.cur'); if (!g) return; const br = g.querySelector('.br'), ol = g.querySelector('.ol');
    brush(br, dur(br), () => { if (tok !== TOK) return; ol.setAttribute('fill', RED); br.style.display = 'none'; }); }
}
// 大字板與下方按鈕（不重畫整頁，筆順動畫才不會被打斷）
function renderBoard() {
  const box = $('#boardbox'); if (!box) return;
  const ch = ST.cur, s = strokesOf(ch);
  if (!s) { box.innerHTML = '<div class="loading">正在載入筆順…</div>'; return; }
  const N = s.length; let mode = ST.mode;
  if (mode === 'play' && !ST.anim) mode = 'still';
  const anim = ST.anim; ST.anim = false; TOK++;
  const btn = (lab, act, v = '', cls = 'btn-soft', dis = false) => `<button class="${cls}" data-act="${act}" data-v="${v}" ${dis ? 'disabled' : ''}>${lab}</button>`;
  const pos = CTX ? CTX.keys.indexOf(ch) : -1;
  const flip = mid => `<div class="ctl">${btn(CTX ? '‹ 清單上一字' : '‹ 前一字', 'flip', -1, 'btn-soft', CTX && pos <= 0)}${mid}${btn(CTX ? '清單下一字 ›' : '後一字 ›', 'flip', 1, 'btn-soft', CTX && (pos < 0 || pos >= CTX.keys.length - 1))}</div>`;
  let h = boardSVG(ch, s, ST.n, mode, ST.armed);
  if (mode === 'write') {
    h += `<div class="count">${ST.armed ? `照你的想法寫（已寫 <span id="mycount">${ST.mine.length}</span> 筆）` : '先按上面「✍ 開始寫」才能寫'}</div>
      <div class="ctl">${btn('↶ 擦掉一筆', 'undo')}${btn('📖 對答案', 'check', '', 'btn-soft btn-play')}${btn('🧽 全部擦掉', 'clear')}</div>${flip(btn('不寫，直接看', 'play'))}`;
  } else {
    h += `<div class="count">${mode === 'step' ? (ST.n === 0 ? '按「下一筆 ›」開始寫第一筆' : `第 ${ST.n}／${N} 筆（教育部）`) : `教育部的寫法：共 ${N} 畫`}</div>
      ${ST.cmp && ST.cmp.ch === ch ? cmpSummary(ST.cmp) : ''}
      <div class="ctl">${btn('‹ 上一筆', 'stp', -1)}${btn('▶︎ 寫一次', 'play', '', 'btn-soft btn-play')}${btn('下一筆 ›', 'stp', 1)}</div>${flip(btn('我再寫一次', 'startwrite'))}`;
  }
  box.innerHTML = h;
  const sb = $('#startbtn'); if (sb) { sb.textContent = mode === 'write' && ST.armed ? '✋ 停筆（可以捲動畫面）' : '✍ 開始寫'; sb.classList.toggle('on', mode === 'write' && ST.armed); }
  if (mode === 'write') drawMine();
  if (anim) setTimeout(runBoard, 30);
}

// ---------- 自己寫 vs 教育部 ----------
function svgPt(svg, e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [Math.round(q.x), Math.round(q.y)]; }
function drawMine() {
  const g = $('#mine'); if (!g) return; const all = ST.mine.concat(ST.stroke ? [ST.stroke] : []);
  g.innerHTML = all.map((st, i) => `<polyline points="${st.map(p => p.join(',')).join(' ')}" fill="none" stroke="${INK}" stroke-width="95" stroke-linecap="round" stroke-linejoin="round"/><text class="mine-n" x="${st[0][0] - 40}" y="${st[0][1] - 50}">${i + 1}</text>`).join('');
  const c = $('#mycount'); if (c) c.textContent = ST.mine.length;
}
document.addEventListener('pointerdown', e => { const b = e.target.closest('#bd.pad'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} ST.stroke = [svgPt(b, e)]; drawMine(); });
document.addEventListener('pointermove', e => { if (!ST.stroke) return; const b = $('#bd.pad'); if (!b) return; const p = svgPt(b, e), l = ST.stroke[ST.stroke.length - 1];
  if (Math.abs(p[0] - l[0]) + Math.abs(p[1] - l[1]) > 14) { ST.stroke.push(p); drawMine(); } });
const endStroke = () => { if (!ST.stroke) return; ST.mine.push(ST.stroke); ST.stroke = null; drawMine(); };
document.addEventListener('pointerup', endStroke); document.addEventListener('pointercancel', endStroke);
function resample(m, n = 20) {
  if (m.length === 1) m = [m[0], m[0]];
  const d = [0]; for (let i = 1; i < m.length; i++) d.push(d[i - 1] + Math.hypot(m[i][0] - m[i - 1][0], m[i][1] - m[i - 1][1]));
  const L = d[d.length - 1]; if (L === 0) return Array(n).fill(m[0]);
  const out = []; let j = 0;
  for (let k = 0; k < n; k++) { const t = L * k / (n - 1); while (j < d.length - 2 && d[j + 1] < t) j++;
    const f = d[j + 1] === d[j] ? 0 : (t - d[j]) / (d[j + 1] - d[j]); out.push([m[j][0] + f * (m[j + 1][0] - m[j][0]), m[j][1] + f * (m[j + 1][1] - m[j][1])]); }
  return out;
}
const trackPts = tr => String(tr).trim().split(/\s+/).map(p => p.split(',').map(Number)).filter(p => p.length === 2 && !p.some(isNaN));
function compareStrokes(mine, s) {
  const Mm = s.map(st => { const m = trackPts(st[1]); return m.length ? resample(m) : null; }), U = mine.map(m => resample(m));
  const nu = U.length, nm = Mm.length, D2 = [], R = [];
  const md = (a, b) => a.reduce((t, p, i) => t + Math.hypot(p[0] - b[i][0], p[1] - b[i][1]), 0) / a.length;
  for (let i = 0; i < nu; i++) { D2.push([]); R.push([]); for (let k = 0; k < nm; k++) {
    if (!Mm[k]) { D2[i].push(Infinity); R[i].push(false); continue; }
    const f = md(U[i], Mm[k]), b = md(U[i], Mm[k].slice().reverse()); D2[i].push(Math.min(f, b)); R[i].push(b < f); } }
  const kOf = Array(nu).fill(null), rev = Array(nu).fill(false);
  for (;;) { let best = Infinity, bi = -1, bk = -1;                       // 由最像的開始配對，一筆配一筆
    for (let i = 0; i < nu; i++) if (kOf[i] === null) for (let k = 0; k < nm; k++) if (!kOf.includes(k + 1) && D2[i][k] < best) { best = D2[i][k]; bi = i; bk = k; }
    if (bi < 0 || best > 420) break;                                      // 差太遠就不硬配
    kOf[bi] = bk + 1; rev[bi] = R[bi][bk]; }
  return { k: kOf, rev, nu, nm };
}
function checkMine() {
  const s = strokesOf(ST.cur); if (!s) return;
  const mine = ST.mine.filter(m => m.length >= 1);
  ST.cmp = mine.length ? Object.assign(compareStrokes(mine, s), { mine: mine.map(m => m.slice()), ch: ST.cur }) : null;
  ST.mode = 'play'; ST.n = s.length; ST.anim = true; ST.armed = false; renderBoard();
  if (ST.panel === 'mine') renderSide();
}
function cmpSummary(c) {
  const ok = [], diff = [], rv = [], unk = [];
  c.k.forEach((k, i) => { if (k === null) unk.push(i + 1); else { if (k === i + 1) ok.push(i + 1); else diff.push(i + 1); if (c.rev[i]) rv.push(i + 1); } });
  const msg = (c.nu === c.nm && ok.length === c.nm && !rv.length) ? '🎉 你寫的筆順跟教育部完全一樣！' :
    `你寫了 ${c.nu} 筆，教育部是 ${c.nm} 畫。` + (ok.length ? `順序一樣的有 ${ok.length} 筆。` : '') + (diff.length ? `順序不一樣：你的第 ${diff.join('、')} 筆。` : '') +
    (rv.length ? `方向可能寫反了：你的第 ${rv.join('、')} 筆。` : '') + (unk.length ? `看不出是哪一筆：你的第 ${unk.join('、')} 筆。` : '');
  return `<div class="cmp">${msg} <a href="#" data-act="panel" data-v="mine">看我寫的每一筆 ›</a></div>`;
}
function mineSVG(mine, upto) {
  return `${SVG0} class="tile">${GRID}${mine.slice(0, upto).map((m, i) => `<polyline points="${m.map(p => p.join(',')).join(' ')}" fill="none" stroke="${i === upto - 1 ? RED : INK}" stroke-width="95" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;
}

// ---------- 共用：列表 ----------
function itemHTML(ch) {
  const r = row(ch), e = r[F.codes].length ? DICT[r[F.codes][0]] : null;
  const zy = isBp(ch) ? '注音符號' : e ? e[D.zy].trim() : '';
  return `<a href="${BASE}${enc(ch)}"><span class="st">${STAR[level(ch)]}</span><b>${esc(ch)}</b><span class="zs">${esc(zy)}</span><span>${r[F.n]} 畫${e ? '・' + esc(firstLine(e[D.def])) : ''}</span></a>`;
}
function batchHTML(id, keys, { size = 5, progress = false, sorted = false } = {}) {
  keys = [...new Set(keys)]; if (!keys.length) return '';
  if (!sorted) keys = byOrd(keys);
  const P = Math.max(1, Math.ceil(keys.length / size));
  let start = 1;
  if (progress) { const u = keys.findIndex(c => !level(c)); if (u >= 0) start = Math.floor(u / size) + 1; }
  const p = Math.min(Math.max(1, ST.pg[id] || start), P);
  let h = '';
  if (progress) { const k = seenN(keys); h += `<div class="hint">已看過 ${k}／${keys.length}</div><div class="pbar"><div style="width:${(100 * k / keys.length).toFixed(0)}%"></div></div>`; }
  h += `<div class="list">${keys.slice((p - 1) * size, p * size).map(itemHTML).join('')}</div>`;
  if (P > 1) h += `<div class="pgr"><button class="btn-soft" data-act="pg" data-id="${esc(id)}" data-v="${p - 1}" ${p === 1 ? 'disabled' : ''}>‹ 上一批</button><span>第 ${p}／${P} 批</span><button class="btn-soft" data-act="pg" data-id="${esc(id)}" data-v="${p + 1}" ${p === P ? 'disabled' : ''}>下一批 ›</button></div>`;
  return h;
}
const accHTML = (grp, id, open, title, n) => `<a class="acc ${id === open ? 'open' : ''}" data-act="acc" data-id="${esc(grp)}" data-v="${esc(id)}">${id === open ? '▾ ' : '▸ '}${esc(title)}<small>${fmt(n)} 個字</small></a>`;
function backHTML() {
  if (!ST.from) return '';
  const lab = { step: '一步一腳印', sit: '分門別類', search: '找字', radical: '查部首', bag: '習字袋' }[ST.from.split('/')[0]];
  return lab ? `<a class="back" href="#/${esc(ST.from)}">‹ 回${lab}</a>` : '';
}

// ---------- 卡片 ----------
function cardView(ch) {
  if (ch === undefined || IDX[ch] === undefined) {
    ch = sample(POOLS[ST.pool] || POOLS.basic); history.replaceState(null, '', '#/card/' + enc(ch));
  }
  if (ST.cur !== ch) { ST.panel = 'none'; ST.quiz = null; ST.picked = null; ST.mode = 'write'; ST.armed = false; ST.cmp = null; ST.mine = []; ST.n = 0; }
  ST.cur = ch; setLevel(ch, 1);
  if (TMODE) recordTrail(ch);
  const pos = CTX ? CTX.keys.indexOf(ch) : -1;
  const head = CTX ? `<a class="back" href="${CTX.listHref}">‹ 回${esc(CTX.listLabel)}${CTX.mode === 'search' && !CTX.listHref.startsWith('#/radical') ? '' : '清單'}</a>
    ${pos >= 0 ? `<span class="hint">　第 ${pos + 1}／${CTX.keys.length} 字</span>` : '<span class="hint">　（從清單岔出去看的）</span>'}${trailHTML()}`
    : `${backHTML()}${trailHTML()}`;
  $('#main').innerHTML = `${head}
  <div class="toolbar">${CTX ? '' : '<button class="btn-big" data-act="rand">🎲 亂翻一字</button>'}<button id="startbtn" class="btn-big" data-act="startwrite">✍ 開始寫</button></div>
  <div class="cardgrid">
   <div id="card" class="card">
    <div id="boardbox"></div>
    ${gsHTML()}
    ${CTX ? '' : `<div class="poolsel">亂翻範圍 <select id="poolsel">${Object.keys(POOL_LAB).map(v => `<option value="${v}" ${v === ST.pool ? 'selected' : ''}>${POOL_LAB[v]} ${fmt(POOLS[v].length)} 個</option>`).join('')}</select></div>`}
    <details class="set"><summary>⚙ 設定</summary>
     <div class="setrow"><label class="sel">速度 <select id="spd">${[['0.6', '慢'], ['1.2', '中'], ['2.4', '快']].map(o => `<option value="${o[0]}" ${+o[0] === SET.speed ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>
      <label class="sel">格子 <select id="grd">${[['g-mi', '米字格'], ['g-tian', '田字格']].map(o => `<option value="${o[0]}" ${o[0] === SET.grid ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label></div>
     <div class="setrow"><label class="sel"><input type="checkbox" id="gdc" ${SET.guide ? 'checked' : ''}> 自己寫的時候，格子裡顯示淡淡的字</label></div>
    </details>
   </div>
   <div class="side"><div class="card info">${infoHTML(ch)}</div><div id="panelbox"></div></div>
  </div>
  <div class="demo-note">🔖 ${EDITION}：筆順資料著作權屬中華民國教育部，本版僅供非營利教育使用，不作任何商業使用。</div>`;
  if (strokesOf(ch)) { renderBoard(); renderSide(); }
  else { renderBoard(); loadStrokes(ch).then(() => { if (ST.cur === ch) { renderBoard(); renderSide(); } })
    .catch(e => { const b = $('#boardbox'); if (b) b.innerHTML = `<div class="loading">筆順載入失敗：${esc(e.message)}</div>`; }); }
}
function infoHTML(ch) {
  const r = row(ch), bp = isBp(ch), E = ents(ch), e0 = E[0];
  const badges = [];
  if (bp) badges.push('<span class="badge plain">注音符號</span>');
  if (r[F.lv]) badges.push(`<span class="badge" title="編者補充：國教院 TBCL">常用字・第${r[F.lv]}級</span>`);
  else if (!bp) badges.push('<span class="badge gray">比較少用的字</span>');
  badges.push(`<span class="badge plain">共 ${r[F.n]} 畫</span>`);
  if (r[F.rad]) badges.push(`<span class="badge plain">部首「${esc(r[F.rad])}」</span>`);
  return `${ST.review ? '<div class="hint">🔁 複習一下這個字</div>' : ''}
   <div class="chline"><span class="big">${esc(ch)}</span>${e0 ? `<span class="zy">${esc(e0[D.zy].trim())}</span><span class="py">${esc(e0[D.py].trim())}</span>` : ''}</div>
   <div class="badges">${badges.join('')}</div>
   ${bp ? '<div class="short">拼音用的符號。先學會寫注音，查字、讀字都方便。</div>' : e0 ? `<div class="short moe-line" title="教育部《國語辭典簡編本》原文第一行">${esc(firstLine(e0[D.def]))}</div>` : '<div class="hint" style="margin-top:10px">《國語辭典簡編本》沒有收這個字，這裡只看筆順。</div>'}
   ${E.length > 1 ? `<div class="line">這個字也唸：${E.slice(1).map(x => `<span class="chip">${esc(x[D.zy].trim())}</span>`).join('')}（見下方「辭典原文」）</div>` : ''}
   <div class="stars" id="stars">${STAR_TXT[level(ch)]}</div>
   <div class="acts">${[['order', '🖌️ 一筆一筆看'], ['fam', bp ? '🧩 其他注音符號' : '🧩 同部件的字'], ['sheet', '📝 練習紙'], ['quiz', '🎯 考考我']]
     .map(x => `<button class="btn-soft ${ST.panel === x[0] ? 'on' : ''}" data-act="panel" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
   ${E.length ? `<a class="dictlink" href="${DICT_URL}#/card/${enc(e0[D.code])}" target="_blank" rel="noopener">📗 到《國語辭典》看「${esc(ch)}」的詞語 ›</a>` : ''}
   <div class="hint" style="margin-top:8px">先按「✍ 開始寫」自己寫，再按「對答案」看教育部怎麼寫；看完得 ⭐⭐，「考考我」答對得 ⭐⭐⭐。</div>
   <div class="teacher">${r[F.rad] ? `老師用：部首「${esc(r[F.rad])}」・部首外 ${r[F.residual]} 畫・` : ''}Unicode U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}</div>`;
}
// 右邊：學習面板＋辭典原文
function renderSide() {
  const box = $('#panelbox'); if (!box) return;
  document.querySelectorAll('.acts .btn-soft').forEach(b => b.classList.toggle('on', b.dataset.v === ST.panel));
  const ch = ST.cur, s = strokesOf(ch);
  let p = '';
  if (ST.panel !== 'none') {
    const body = !s && ST.panel !== 'fam' ? '<div class="hint">正在載入筆順…</div>' :
      ST.panel === 'order' ? orderHTML(ch, s) : ST.panel === 'fam' ? famHTML(ch) : ST.panel === 'sheet' ? sheetHTML(ch, s) : ST.panel === 'quiz' ? quizHTML(ch, s) : ST.panel === 'mine' ? mineHTML(ch, s) : '';
    p = `<div class="panel ${ST.panel === 'fam' ? '' : 'supp'}">${body}</div>`;
  }
  box.innerHTML = p + moeHTML(ch);
}
function moeHTML(ch) {
  const E = ents(ch); if (!E.length) return '';
  const rowH = (k, v) => String(v ?? '').trim() ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '';
  return `<section class="panel moe" aria-label="教育部原文"><h3>📖 辭典原文</h3>
   <div class="src">教育部《國語辭典簡編本》（版本編號：${esc(META.dict.version)}）・單字條目 ${E.length} 筆，原樣呈現</div>
   ${E.map((m, k) => `<details ${k === 0 ? 'open' : ''}><summary>${esc(m[D.word])}　${esc(m[D.zy].trim())}<small>字詞號 ${esc(m[D.code])}</small></summary>
    <dl>${rowH('注音', m[D.zy])}${rowH('漢語拼音', m[D.py])}${rowH('部首', m[D.radical])}${rowH('總筆畫', m[D.strokes])}${rowH('部首外筆畫', m[D.residual])}
     ${rowH('變體類型', m[D.vtype])}${rowH('變體注音', m[D.vzy])}${rowH('變體拼音', m[D.vpy])}${rowH('相似詞', m[D.syn])}${rowH('相反詞', m[D.ant])}</dl>
    <div class="def">${esc(m[D.def])}</div>${String(m[D.multi] || '').trim() ? `<div class="def">${esc(m[D.multi])}</div>` : ''}
    <a class="dictlink" href="${DICT_URL}#/card/${enc(m[D.code])}" target="_blank" rel="noopener">在《國語辭典》開啟這一筆 ›</a></details>`).join('')}
  </section>`;
}
function recordTrail(ch) {
  const T = trailOf();
  if (ST.trailJump !== undefined && ST.trailJump !== null) { ST.trailPos = ST.trailJump; ST.trailJump = null; return; }
  const last = T[T.length - 1];
  if (!last || last.c !== ch || last.h !== BASE) { T.push({ c: ch, h: BASE, lab: CTX ? CTX.listLabel : '翻一翻', t: Date.now() }); saveTrail(); }
  ST.trailPos = T.length - 1;
}
function trailHTML(listMode = false) {
  const T = trailOf(); if (!T.length) return '';
  const cur = listMode ? -1 : (ST.trailPos ?? T.length - 1);
  const n = T.length, from = Math.max(0, n - 60);
  const time = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  return `<div class="trail"><div class="trail-h">🎥 ${MODE_LAB[TMODE]}行車紀錄・走過 ${n} 步${n > 60 ? '（顯示最近 60 步）' : ''}
     <a href="#" data-act="trailclear" class="hint">清除</a></div>
    <div class="trail-row" id="trailrow">${T.slice(from).map((t, k) => { if (IDX[t.c] === undefined) return ''; const idx = from + k;
      return `<a href="#" data-act="trail" data-v="${idx}" class="${idx === cur ? 'now' : ''}" title="${esc(t.lab || '')}・${time(t.t)}"><small>${idx + 1}</small>${esc(t.c)}</a>`; }).join('<span class="arr">›</span>')}</div>
    ${listMode ? `<div class="hint">點任何一步就回到那裡；最後一步是「${esc(T[n - 1].c)}」（${esc(T[n - 1].lab || '')}）。</div>` : ''}</div>`;
}

// ---------- 面板 ----------
function orderHTML(ch, s) {
  const N = s.length;
  return `<h3>🖌️「${esc(ch)}」的筆順：共 ${N} 畫</h3>${defsSVG(s)}
   <div class="order">${s.map((_, i) => `<a href="#" data-act="stepto" data-v="${i + 1}" title="到大字板看第 ${i + 1} 筆">${tileSVG(N, i, { red: [i + 1] })}第 ${i + 1} 筆</a>`).join('')}</div>
   <div class="hint" style="margin-top:8px">紅色是這一筆要寫的。點任何一格，大字板就跳到那一筆，寫給你看。</div>`;
}
function famHTML(ch) {
  if (isBp(ch)) return `<h3>🧩 全部的注音符號</h3>${batchHTML('fam_bpmf', POOLS.bpmf, { size: 10, progress: true, sorted: true })}`;
  const r = row(ch)[F.rad]; if (!r) return '<div class="hint">這個字沒有部首資料。</div>';
  const { a, b } = famKeys(r); const A = a.filter(c => c !== ch), B = b.filter(c => c !== ch);
  const open = ST.open.fam || 'a';
  return `<h3>🧩 也有「${esc(r)}」這個部件的字</h3><div class="hint">同一個部件，寫法都一樣：練一個，會一串。筆畫少的排前面。</div>
   ${A.length ? accHTML('fam', 'a', open, '常用字', A.length) + (open === 'a' ? batchHTML('fa_' + r, A, { progress: true, sorted: true }) : '') : ''}
   ${B.length ? accHTML('fam', 'b', open, '比較少用的字', B.length) + (open === 'b' ? batchHTML('fb_' + r, B, { sorted: true }) : '') : ''}
   <div style="margin-top:8px"><a class="hint" href="#/sit/${enc(r)}">到「分門別類」整組練 ›</a></div>`;
}
function sheetHTML(ch, s) {
  const N = s.length, e0 = ents(ch)[0];
  const cfg = { s: [1, 3], m: [2, 5], l: [2, 8] }[SET.sheet] || [2, 5], per = 10;
  const box = svg => `<div class="bx">${svg}</div>`;
  const blank = tileSVG(N, 0, { faint: false }), trace = tileSVG(N, 0, { trace: true });
  let rows = `<div class="lab">① 看筆順</div><div class="row">${s.map((_, i) => box(tileSVG(N, i, { red: [i + 1], faint: false }))).join('')}</div><div class="lab">② 照著描</div>`;
  for (let r = 0; r < cfg[0]; r++) rows += `<div class="row">${box(trace).repeat(per)}</div>`;
  rows += '<div class="lab">③ 自己寫</div>';
  for (let r = 0; r < cfg[1]; r++) rows += `<div class="row">${box(trace)}${box(blank).repeat(per - 1)}</div>`;
  return `<h3>📝 練習紙</h3>
   <div class="toolbar"><button class="btn-big" data-act="print">🖨️ 列印這張（A4）</button>
    <span class="sel">練習格 ${[['s', '少'], ['m', '中'], ['l', '多']].map(o => `<button class="btn-soft mini ${SET.sheet === o[0] ? 'on' : ''}" data-act="sheet" data-v="${o[0]}">${o[1]}</button>`).join('')}</span></div>
   <div id="sheet" class="sheet">${defsSVG(s)}
    <div class="sh"><span><b>${esc(ch)}</b> ${e0 ? esc(e0[D.zy].trim()) : ''}　共 ${N} 畫</span><span>姓名：＿＿＿＿＿＿　日期：＿＿＿＿＿</span></div>${rows}
    <div class="sheet-foot">筆順：教育部「常用國字標準字體筆順學習網」（經 g0v/zh-stroke-data 整理）・習字帖 ${EDITION}</div></div>
   ${gsHTML()}<div class="hint" style="margin-top:6px">練習紙的格線跟大字板同一個設定：清晰度用上面的「關／淡／中／深」，米字格或田字格在大字板下方「⚙ 設定」切換。印出來時只會印這張紙。</div>`;
}
function newQuiz() {
  ST.picked = null; const N = row(ST.cur)[F.n];
  if (N >= 3) { const k = N === 3 ? 1 : 1 + Math.floor(Math.random() * (N - 2));
    const d = shuffle([...Array(N - k).keys()].map(x => x + k + 1)).slice(0, 2);
    ST.quiz = { type: 'next', k, opts: shuffle([k, ...d]), answer: k }; }
  else ST.quiz = { type: 'count', opts: shuffle([N, N + 1, N + 2]), answer: N };
}
function quizHTML(ch, s) {
  const q = ST.quiz; if (!q) return ''; const N = s.length, done = ST.picked !== null;
  const mk = o => !done ? '' : o === q.answer ? 'right' : o === ST.picked ? 'wrong' : '';
  const res = done ? `${ST.picked === q.answer ? '<div class="ok">✅ 答對了！收成「會寫了 ⭐⭐⭐」</div>' : '<div class="ng">❌ 不是這一筆，綠色框才對。</div>'}
    <div class="toolbar" style="margin-top:8px"><button class="btn-soft mini" data-act="newq">再一題</button>${q.type === 'next' ? `<button class="btn-soft mini" data-act="stepto" data-v="${q.k}">到大字板看第 ${q.k} 筆怎麼寫</button>` : ''}</div>` : '';
  if (q.type === 'count') return `<h3>🎯「${esc(ch)}」一共幾畫？</h3><div class="qopts">${q.opts.map(o => `<button class="qopt ${mk(o)}" style="font-size:24px" data-act="pick" data-v="${o}" ${done ? 'disabled' : ''}>${o} 畫</button>`).join('')}</div>${res}`;
  return `<h3>🎯「${esc(ch)}」的第 ${q.k} 筆，寫哪一筆？</h3>${defsSVG(s)}
   <div class="quiz"><div>${tileSVG(N, q.k - 1)}<div class="hint" style="text-align:center">${q.k === 1 ? '還沒開始寫' : `前面 ${q.k - 1} 筆已經寫好（黑色）`}</div></div>
    <div><div class="hint" style="margin-bottom:6px">下面哪一格的紅色，是接下來要寫的那一筆？</div>
     <div class="qopts">${q.opts.map(o => `<button class="qopt ${mk(o)}" data-act="pick" data-v="${o}" ${done ? 'disabled' : ''}>${tileSVG(N, q.k - 1, { red: [o] })}</button>`).join('')}</div>${res}</div></div>`;
}
function mineHTML(ch, s) {
  const c = ST.cmp; if (!c || c.ch !== ch) return '<div class="hint">先按「✍ 開始寫」在大字板上自己寫，再按「📖 對答案」。</div>';
  return `<h3>✍ 我寫的「${esc(ch)}」vs 教育部</h3>
   <div class="mytiles">${c.mine.map((_, i) => { const k = c.k[i], good = k === i + 1 && !c.rev[i];
     return `<div>${mineSVG(c.mine, i + 1)}<div class="${good ? 'good' : 'diff'}">我的第 ${i + 1} 筆 ${good ? '✓' : k === null ? '？' : `<br><a href="#" data-act="stepto" data-v="${k}">教育部第 ${k} 筆${c.rev[i] ? '・方向反了' : ''}</a>`}</div></div>`; }).join('')}</div>
   <div class="hint" style="margin-top:8px">紅色是那一筆。點「教育部第幾筆」，大字板就跳到那一筆寫給你看。電腦比對只看形狀和位置，僅供參考。</div>`;
}
function printSheet() {
  const s = $('#sheet'); if (!s) return; const ph = document.createComment('sheet'); s.parentNode.insertBefore(ph, s);
  const z = document.createElement('div'); z.id = 'printzone'; document.body.appendChild(z); z.appendChild(s); document.body.classList.add('printing');
  let back = false; const done = () => { if (back) return; back = true; ph.parentNode.insertBefore(s, ph); ph.remove(); z.remove(); document.body.classList.remove('printing'); };
  window.addEventListener('afterprint', done, { once: true }); window.print(); setTimeout(() => { if (!matchMedia('print').matches) done(); }, 1500);
}

// ---------- 一步一腳印 ----------
function stepView(r) {
  if (r[0] === undefined || r[0] === '') return `${trailHTML(true)}<div class="hint" style="margin-bottom:10px">從注音符號開始，再一級一級往上寫。每一級筆畫少的先。選一級：</div>
   <div class="themes">${LV_KEYS.map((k, l) => `<a href="#/step/${l}">${LV_LAB[l]}<small>${LV_HINT[l]}</small><small>${fmt(k.length)} 個字・已看過 ${fmt(seenN(k))}</small></a>`).join('')}</div>
   <div class="hint" style="margin-top:10px">分級：國家教育研究院〈臺灣華語文能力基準（TBCL）〉（編者補充）。</div>`;
  const l = +r[0];
  return `<a class="back" href="#/step">‹ 回選級</a><h3>${l === 0 ? '注音符號' : '常用字・' + LV_LAB[l]}</h3>${trailHTML(true)}
   ${batchHTML('st_' + l, LV_KEYS[l] || [], { progress: true, sorted: true })}
   <div class="hint" style="margin-top:8px">點一個字進去，先自己寫，再看教育部寫一次。這一批都看過了，再按「下一批」。</div>`;
}
// ---------- 分門別類（同部件） ----------
function sitView(r) {
  if (!r[0]) return `${trailHTML(true)}<div class="hint" style="margin-bottom:10px">同一個部件，寫法都一樣：練一個，會一串。先選一個部件：</div>
   <div class="themes">${Object.keys(RAD_LAB).filter(x => RAD_KEYS[x]).map(x => { const k = famKeys(x).a; return `<a href="#/sit/${enc(x)}">${RAD_LAB[x]}<small>${k.length} 個常用字・已看過 ${seenN(k)}</small></a>`; }).join('')}</div>`;
  const x = r[0], { a, b } = famKeys(x), open = ST.open['sit_' + x] || 'a';
  return `<a class="back" href="#/sit">‹ 回分門別類</a><h3>${esc(RAD_LAB[x] || x)}</h3>${trailHTML(true)}<div class="hint">筆畫少的排前面，一次 5 個。</div>
   ${a.length ? accHTML('sit_' + x, 'a', open, '常用字', a.length) + (open === 'a' ? batchHTML('ra_' + x, a, { progress: true, sorted: true }) : '') : ''}
   ${b.length ? accHTML('sit_' + x, 'b', open, '比較少用的字', b.length) + (open === 'b' ? batchHTML('rb_' + x, b, { sorted: true }) : '') : ''}`;
}
// ---------- 找字 ----------
function searchView() {
  return `${trailHTML(true)}<div class="hint">打字（可以一次打好幾個，例如「學習」）、注音、拼音，或筆畫數（例如 5）</div>
   <input id="q" class="search" type="search" value="${esc(ST.q)}" placeholder="打字、注音、拼音或筆畫數…" autocomplete="off">
   <div id="sres">${searchRes()}</div>
   <div style="margin-top:16px"><a class="hint" href="#/radical">會查部首？用部首查 ›</a></div>`;
}
function bindSearch() {
  const q = $('#q'); if (!q) return; let comp = false;
  const upd = () => { ST.q = q.value; $('#sres').innerHTML = searchRes(); };
  q.addEventListener('compositionstart', () => { comp = true; }); q.addEventListener('compositionend', () => { comp = false; upd(); });
  q.addEventListener('input', () => { if (!comp) upd(); });
  if (!ST.q) q.focus();
}
function searchRes() {
  const q = ST.q.trim(); ST.searchKeys = []; if (!q) return '';
  const chs = POOLS.all; let G = [], note = '';
  if (/^\d+$/.test(q)) { const k = chs.filter(c => row(c)[F.n] === +q);
    G = [{ id: 'n1', t: `${q} 畫的常用字`, k: byOrd(k.filter(c => row(c)[F.lv])) }, { id: 'n2', t: `${q} 畫的其他字`, k: byOrd(k.filter(c => !row(c)[F.lv])) }]; }
  else if (/^[ㄅ-ㄩˊˇˋ˙ 　]+$/.test(q)) { const key = q.replace(/[ˊˇˋ˙ 　]/g, '');
    G = [{ id: 'b', t: `注音符號「${q}」本身怎麼寫`, k: Array.from(q.replace(/[\s　]/g, '')).filter(c => POOLS.bpmf.includes(c)), sorted: true },
         { id: 'z', t: `注音是「${q}」開頭的字`, k: byOrd(chs.filter(c => row(c)[F.zyk].startsWith(key))) }]; }
  else if (/^[A-Za-zü ]+$/.test(q)) { const key = q.toLowerCase().replace(/ü/g, 'v').replace(/[^a-z]/g, '');
    G = [{ id: 'p', t: `拼音是「${q}」開頭的字`, k: byOrd(chs.filter(c => row(c)[F.pyk].startsWith(key))) }]; }
  else { const cs = [...new Set(Array.from(q.replace(/\s/g, '')))]; const miss = cs.filter(c => IDX[c] === undefined);
    if (miss.length) note = `<div class="hint" style="margin-top:6px">沒有筆順資料：${esc(miss.join('、'))}</div>`;
    G = [{ id: 'a', t: '你打的字', k: cs.filter(c => IDX[c] !== undefined), sorted: true }]; }
  G = G.filter(g => g.k.length);
  if (!G.length) return `${note}<div class="hint" style="margin-top:10px">沒有找到「${esc(q)}」。換一個試試看。</div>`;
  let open = ST.open.search; if (!G.some(g => g.id === open)) open = G[0].id;
  ST.searchKeys = G.find(g => g.id === open).k;
  return note + G.map(g => accHTML('search', g.id, open, g.t, g.k.length) + (g.id === open ? batchHTML(`s_${g.id}_${q}`, g.k, { size: g.sorted ? 10 : 5, sorted: true }) : '')).join('');
}
// ---------- 查部首 ----------
function radicalView(r) {
  if (r) { const k = radicalChars(r), by = {};
    for (const c of k) (by[row(c)[F.residual]] ||= []).push(c);
    return `<a class="back" href="#/radical">‹ 回部首表</a><h3>部首「${esc(r)}」</h3>${trailHTML(true)}<div class="hint">常用字（TBCL 有分級）用深色，點字看它怎麼寫：</div>` +
      Object.keys(by).sort((a, b) => a - b).map(s => `<div class="strk">部首外 ${s} 畫</div><div class="grid-rad">${by[s].map(c => `<a href="#/radical/${enc(r)}/${enc(c)}" class="${row(c)[F.lv] ? '' : 'rare'}">${esc(c)}</a>`).join('')}</div>`).join(''); }
  const seen = new Set(), rt = [];
  C.filter(x => x[F.kind] === 'char' && x[F.radOrder] < 999).sort((a, b) => a[F.radOrder] - b[F.radOrder]).forEach(x => { if (!seen.has(x[F.rad])) { seen.add(x[F.rad]); rt.push(x); } });
  const by = {}; for (const x of rt) (by[x[F.radStrokes]] ||= []).push(x[F.rad]);
  return `<a class="back" href="#/search">‹ 回找字</a>${trailHTML(true)}<div class="hint">會查部首的人用這裡：點部首 → 點字 → 看它寫</div>` +
    Object.keys(by).sort((a, b) => a - b).map(s => `<div class="strk">部首 ${s} 畫</div><div class="grid-rad">${by[s].map(x => `<a href="#/radical/${enc(x)}">${esc(x)}</a>`).join('')}</div>`).join('');
}
// ---------- 習字袋 ----------
function bagView() {
  const ks = Object.keys(BAG).filter(k => IDX[k] !== undefined), cnt = l => ks.filter(k => BAG[k] === l).length;
  const Gs = [['b1', '⭐ 看過，還沒看完筆順', 1], ['b2', '⭐⭐ 看完筆順，還沒考過', 2], ['b3', '⭐⭐⭐ 會寫了', 3]].map(([id, t, l]) => ({ id, t, k: ks.filter(k => BAG[k] === l) })).filter(g => g.k.length);
  let open = ST.open.bag; if (!Gs.some(g => g.id === open)) open = Gs[0]?.id;
  return `<div class="bagbar"><div><b>${cnt(1)}</b>⭐ 看過</div><div><b>${cnt(2)}</b>⭐⭐ 看完筆順</div><div><b>${cnt(3)}</b>⭐⭐⭐ 會寫</div></div>
   ${ks.some(k => BAG[k] <= 2) ? '<button class="btn-big" data-act="review">🔁 複習一個還不熟的字</button>' : ''}
   <div class="hint">翻過就自動收進來；看它寫完一次得兩顆星；「考考我」答對得三顆星。習字袋只存在這台裝置的瀏覽器裡，換裝置或清除瀏覽資料會不見。</div>
   ${Gs.map(g => accHTML('bag', g.id, open, g.t, g.k.length) + (g.id === open ? batchHTML('bag_' + g.id, g.k, { size: 10 }) : '')).join('')}`;
}
// ---------- 出處與授權 ----------
function aboutView() {
  const s = META.strokes;
  return `<div class="about">
  <div class="edition">🔖 ${EDITION}</div>
  <p>本程式是彬彬公益出版社「公益工具書」書系的筆順練習工具，免費公開給學生、家長與老師使用。本版<b>不販售、不收費、不放廣告</b>，也不上架任何商店。筆順資料比照 g0v/zh-stroke-data 與萌典等公益專案的做法，以非營利教育目的、依著作權法第 50 條合理使用；<b>教育部如認為不宜，通知後即下架</b>。我們同時向教育部申請筆順資料的正式授權。</p>
  <h2>筆畫與筆順資料</h2>
  <p class="attr">中華民國教育部（Ministry of Education, R.O.C.）。「常用國字標準字體筆順學習網」 https://stroke-order.learningweb.moe.edu.tw/</p>
  <p>本程式顯示的 ${fmt(s.chars)} 個字（含 37 個注音符號）、共 ${fmt(s.strokes)} 筆的筆畫外框與書寫順序，取自開源專案 <a href="https://github.com/g0v/zh-stroke-data" target="_blank" rel="noopener">g0v/zh-stroke-data</a>（常用國字標準字體筆劃 XML 資料檔）整理自上述網站的資料，座標原樣使用，未修改字形或筆順。紅色書寫動畫的運筆路徑、練習紙、考考我與「自己寫 vs 教育部」比對是本程式根據這些資料畫出來的。</p>
  <h3>教育部的聲明</h3>
  <blockquote>「常用國字標準字體筆順學習網」著作權係中華民國教育部所有。其目的為提供本部標準楷體字之筆順教學利用，不得用於商業用途。</blockquote>
  <h3>g0v/zh-stroke-data 的授權說明（原文照錄，2026-12-05 查閱）</h3>
  <blockquote>「筆劃 XML 資料檔」不屬於教育部上述授權範圍，而是自網頁版自行取得，為非營利之教育目的，依著作權法第50條，「以中央或地方機關或公法人之名義公開發表之著作，在合理 範圍內，得重製、公開播送或公開傳輸。」<br><br>
  除前述資料檔之外，本目錄下的所有其他檔案，由作者林佑安在法律許可的範圍內，拋棄該著作依著作權法所享有之權利，包括所有相關 與鄰接的法律權利，並宣告將該著作貢獻至公眾領域。</blockquote>
  <p>也就是說：g0v 專案的程式碼屬公眾領域，但<b>筆畫資料本身沒有開放授權</b>，g0v 是以非營利教育目的、以合理使用取得；該專案沒有另附 LICENSE 檔。注音符號調號的筆順，g0v 註明取自 <a href="https://github.com/caasi/bopomofo-handbook" target="_blank" rel="noopener">caasi/bopomofo-handbook</a>（2016 年注音符號手冊）。感謝 g0v 社群與林佑安（caasi）等貢獻者。</p>
  <p><b>因此本程式若要販售、收費或作其他商業使用，必須先取得教育部對筆順資料的授權。</b></p>
  <h2>注音與釋義</h2>
  <p class="attr">中華民國教育部（Ministry of Education, R.O.C.）。《國語辭典簡編本》（版本編號：${esc(META.dict.version)}）網址： http://dict.concised.moe.edu.tw/</p>
  <p>卡片上的注音、漢語拼音、釋義第一行，以及「辭典原文」綠框，全部取自《國語辭典簡編本》單字條目（${fmt(META.dict.rows)} 筆），依原文呈現，未作任何修改，亦未轉為簡化字。依「創用CC－姓名標示－禁止改作 臺灣3.0版授權條款」使用，條款全文見 <a href="http://creativecommons.org/licenses/by-nd/3.0/tw/legalcode" target="_blank" rel="noopener">http://creativecommons.org/licenses/by-nd/3.0/tw/legalcode</a>。</p>
  <h3>《國語辭典簡編本》公眾授權使用說明（全文）</h3>
  <pre id="lic">載入中…</pre>
  <h2>編者補充</h2>
  <ul>
   <li>常用字分級（第1–7級）與字頻排序：取自國家教育研究院〈臺灣華語文能力基準（TBCL）〉，授權範圍尚待確認。</li>
   <li>「一步一腳印」「分門別類」「亂翻」「考考我」「練習紙」「習字袋」「行車紀錄」等學習功能，以及部件分組的生活說法。</li>
  </ul>
  <h2>和《國語辭典》的連結</h2>
  <p>卡片上的「到《國語辭典》看詞語」會在新分頁打開同一個字的辭典條目（兩本書放在同一個上層資料夾時才會出現這個連結）。</p>
  <h2>版本</h2>
  <p>習字帖 ${APP_VERSION}；筆順資料檢核碼 ${esc(s.sha)}；辭典資料 ${esc(META.dict.version)}（檢核碼 ${esc(META.dict_sha[0])}）。習字袋與設定只存在您的裝置上，本程式不會上傳任何資料。</p>
  </div>`;
}
async function loadLicense() {
  try { const t = await (await fetch('legal/conciseddict_license.txt')).text(); const el = $('#lic'); if (el) el.textContent = t; }
  catch (e) { const el = $('#lic'); if (el) el.textContent = '（無法載入，請重新整理）'; }
}

// ---------- 啟動 ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
load().catch(e => { $('#main').innerHTML = `<div class="loading"><p>資料載入失敗：${esc(e.message)}</p><p class="hint">請確認網路後重新整理。若是直接用檔案總管開啟 index.html，請改用「開啟習字帖.bat」。</p></div>`; });
