/* 成語典（離線網頁版）
 * 教育部《成語典》內容（data/moe.json，22 欄）一律原樣呈現：不改字、不轉簡體、不刪節；
 * 只做版面呈現（換行、字型、顏色、可點的捷徑、典源注釋編號的上標）。
 * 情境大類、首字部首索引、成語家族、練習題、成語袋與行車紀錄屬「編者補充」。
 */
'use strict';
const APP_VERSION = '網站版 v0.2';
const BAG_KEY = 'idiomPWA_bag_v1';
const POOL_KEY = 'idiomPWA_pool_v1';
const TRAILS_KEY = 'idiomPWA_trails_v1';

// ---------- 資料欄位（與官方 XLSX 欄位順序相同） ----------
const F = { no: 0, w: 1, zy: 2, py: 3, def: 4, srcT: 5, srcX: 6, srcN: 7, srcR: 8, story: 9, cit: 10, sem: 11, cat: 12, ex: 13,
  snd: 14, same: 15, diff: 16, recEx: 17, syn: 18, ant: 19, ref: 20, type: 21 };
let META, M, SUPP, NOTES = {}, C = [];
// 簡編本四字詞（《成語典》沒收的）：欄位與《國語辭典》相同；在程式裡接在成語典後面編號（索引 ≥ N），網址用「x＋字詞號」
const X = { code: 0, word: 1, radical: 2, strokes: 3, residual: 4, porder: 5, zy: 6, vtype: 7, vzy: 8, py: 9, vpy: 10, syn: 11, ant: 12, def: 13, multi: 14 };
let N = 0, IDX = {}, HEAD = {}, MAIN = [], ISMAIN = [], TAGS_OF = [], TAG_IDX = {}, BOOK = [], BOOKPOS = {}, RAD = {}, FIRST = [];

const THEMES = ['😊 心情感受', '🧑 個性品德', '💬 說話寫作', '📚 學習聰明', '💪 努力勇敢', '🛠️ 做事方法',
  '👨‍👩‍👧 人際親情', '🍀 成敗順逆', '⏱️ 多少快慢', '🌄 景物聲色', '🏛️ 權力社會', '🌀 還有這些'];
const THEME_HINT = ['開心、難過、害怕、生氣', '小氣、驕傲、誠實、狡猾', '說話、寫文章', '讀書、聰明、笨', '認真、堅持、勇敢',
  '做事的方法好不好', '朋友、家人、愛情', '成功、失敗、運氣', '多少、快慢、大小', '風景、聲音、外表', '權力、社會、戰爭、錢', '其他各種說法'];
let TAG2THEME = {};
const STAR = ['', '⭐', '⭐⭐', '⭐⭐⭐'];
const STAR_TXT = ['☆ 還沒翻過', '⭐ 見過', '⭐⭐ 讀懂了', '⭐⭐⭐ 會用了'];
// 部首表（依部首筆畫排序，用來排「書頁順序」）
const RADICALS = '一丨丶丿乙亅二亠人儿入八冂冖冫几凵刀力勹匕匚匸十卜卩厂厶又口囗土士夂夊夕大女子宀寸小尢尸屮山巛工己巾干幺广廴廾弋弓彐彡彳心戈戶手支攴文斗斤方无日曰月木欠止歹殳毋比毛氏气水火爪父爻爿片牙牛犬玄玉瓜瓦甘生用田疋疒癶白皮皿目矛矢石示禸禾穴立竹米糸缶网羊羽老而耒耳聿肉臣自至臼舌舛舟艮色艸虍虫血行衣襾見角言谷豆豕豸貝赤走足身車辛辰辵邑酉釆里金長門阜隶隹雨青非面革韋韭音頁風飛食首香馬骨高髟鬥鬯鬲鬼魚鳥鹵鹿麥麻黃黍黑黹黽鼎鼓鼠鼻齊齒龍龜龠';
const RAD_STROKES = [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 10, 10, 10, 10, 10, 10, 10, 10, 11, 11, 11, 11, 11, 11, 12, 12, 12, 12, 13, 13, 13, 13, 14, 14, 15, 16, 16, 17];
const RAD_LIST = Array.from(RADICALS);
// 成語家族（編者設計：依看得見的字分門別類）
const PAIRS = ['東西', '大小', '前後', '左右', '上下', '南北', '天地', '有無', '千萬', '長短', '生死', '來去', '多少', '新舊', '是非',
  '出入', '明暗', '異同', '善惡', '古今', '進退', '輕重', '高低', '遠近', '得失', '真假', '苦樂', '悲喜', '興衰', '存亡',
  '始終', '動靜', '虛實', '陰陽', '內外', '文武', '先後', '老少', '男女', '貧富', '貴賤', '恩怨', '早晚', '深淺', '冷熱'];
const PAT_NAMES = ['清清楚楚（一一二二）', '津津有味（前面疊字）', '興致勃勃（後面疊字）', '自言自語（一、三同字）', '以毒攻毒（二、四同字）'];
const FAM_DEF = [
  { id: 'num', name: '🔢 數字', hint: '一石二鳥、三心二意', subs: ['一', ['二・兩・雙', '二兩雙'], '三', '四', '五', '六', '七', '八', '九', '十', '百', '千', '萬', '半'] },
  { id: 'ani', name: '🐯 動物', hint: '虎頭蛇尾、對牛彈琴', subs: ['馬', '虎', '龍', '牛', '魚', '雞', ['狗・犬', '狗犬'], '羊', '蛇', '狼', ['鳥・雀・燕・鴉', '鳥雀燕鴉'], ['鳳・鶴・鴻', '鳳鶴鴻'], '鼠', '兔', '猴', '象', '狐', '熊', '鹿', '龜', ['蟲・蜂・蝶・蛾', '蟲蜂蝶蛾'], '豬'] },
  { id: 'body', name: '🫀 身體', hint: '心口如一、手忙腳亂', subs: ['心', ['頭・首', '頭首'], '手', ['眼・目', '眼目'], '口', '身', ['面・臉', '面臉'], ['足・腳', '足腳'], '耳', '血', '鼻', '骨', '膽', '眉', ['舌・齒・牙', '舌齒牙'], ['髮・毛', '髮毛'], ['肝・腸・腹', '肝腸腹'], ['背・肩・腰', '背肩腰']] },
  { id: 'color', name: '🎨 顏色', hint: '白手起家、青出於藍', subs: ['白', ['紅・赤・朱', '紅赤朱'], '黃', '青', '綠', '黑', ['藍・紫', '藍紫']] },
  { id: 'nat', name: '🌦️ 天氣自然', hint: '風和日麗、山明水秀', subs: ['天', '風', '地', '水', '花', '山', '日', '火', '雲', '雨', '海', '月', ['雪・霜', '雪霜'], '星', '石', '草', ['木・林', '木林'], ['江・河', '江河'], '春', '秋', ['夏・冬', '夏冬']] },
  { id: 'pair', name: '↔️ 相對字', hint: '東張西望、大同小異', subs: PAIRS.map(p => [Array.from(p).join('・'), p]) },
  { id: 'pat', name: '👯 疊字句型', hint: '清清楚楚、自言自語', subs: PAT_NAMES.map(p => [p, p]) }];
let FAM = {};

// ---------- 小工具 ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ri = no => IDX[no];
const isX = i => i >= N;
const XR = i => C[i - N];
const word = i => isX(i) ? XR(i)[X.word] : M[i][F.w];
const noOf = i => isX(i) ? 'x' + XR(i)[X.code] : M[i][F.no];
const fmt = n => n.toLocaleString('zh-TW');
const sample = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
const chars = s => Array.from(s);
const lines = s => String(s ?? '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);   // 只用於切出例句、題目，不改原文
const firstLine = s => (String(s ?? '').split(/\r?\n/).find(x => x.trim()) || '').trim();
// 列表預覽：語義說明第一行（沒有就用釋義第一行），原文照錄；過長時由 CSS 以「…」截斷
const preview = i => isX(i) ? firstLine(XR(i)[X.def]) : (firstLine(M[i][F.sem]) || firstLine(M[i][F.def]));
const pol = i => isX(i) ? '' : /褒義/.test(M[i][F.sem]) ? '褒' : /貶義/.test(M[i][F.sem]) ? '貶' : '';
const sortKey = i => isX(i) ? 1e7 + i : (ISMAIN[i] ? 0 : 1e6) + +M[i][F.no];   // 主條（依編號）→ 非主條 → 簡編本
function mark(s, w) { s = String(s ?? ''); if (!w) return esc(s); return s.split(w).map(esc).join(`<mark>${esc(w)}</mark>`); }
// 「視錢如命、愛財如命」→ 可點的詞（只用來做連結，畫面上的原文另行照錄）
const terms = s => [...new Set(String(s || '').split(/[、，,；;\s　]+/).map(x => x.trim()).filter(Boolean))];
const mainOf = i => { if (isX(i) || ISMAIN[i]) return i; const t = (SUPP.redir[noOf(i)] || []).map(ri).find(j => j !== undefined && ISMAIN[j]); return t ?? i; };

// 捷徑：文字裡凡是《成語典》也收錄的成語（三字以上），加上可點的連結；只加標記，原文一字不改。
// 由左至右、最長者優先；本條成語只加底色不加連結。
let XMAX = 0;
function linkify(text, self) {
  const a = chars(String(text ?? '')); let out = '', k = 0;
  const selfA = self ? chars(self) : [];
  while (k < a.length) {
    if (selfA.length && a.slice(k, k + selfA.length).join('') === self) { out += `<mark>${esc(self)}</mark>`; k += selfA.length; continue; }
    let hit = 0;
    for (let n = Math.min(XMAX, a.length - k); n >= 3; n--) { const w = a.slice(k, k + n).join(''); if (HEAD[w] !== undefined && w !== self) { hit = n; break; } }
    if (hit) { const w = a.slice(k, k + hit).join(''); out += `<a class="xref" href="${BASE}${noOf(HEAD[w])}">${esc(w)}</a>`; k += hit; }
    else { out += esc(a[k]); k++; }
  }
  return out;
}

// ---------- 成語袋（存在本機瀏覽器） ----------
let BAG = {};
try { BAG = JSON.parse(localStorage.getItem(BAG_KEY) || '{}'); } catch (e) { BAG = {}; }
const level = no => BAG[no] || 0;
function setLevel(no, l) { if (level(no) >= l) return; BAG[no] = l; try { localStorage.setItem(BAG_KEY, JSON.stringify(BAG)); } catch (e) {} }
const seenN = keys => keys.reduce((a, i) => a + (level(noOf(i)) >= 1 ? 1 : 0), 0);

// ---------- 載入 ----------
async function fetchJSON(url, w) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const j = await r.json(); const b = $('#lbar'); if (b) b.style.width = w + '%'; return j;
}
async function load() {
  META = await fetchJSON('data/meta.json', 10);
  const [moe, supp, notes, cx] = await Promise.all([fetchJSON('data/moe.json', 70), fetchJSON('data/supp.json', 85),
    fetch('data/editor_notes.json').then(r => r.ok ? r.json() : { notes: {} }).catch(() => ({ notes: {} })), fetchJSON('data/concised4.json', 95)]);
  M = moe; SUPP = supp; NOTES = notes.notes || {}; N = M.length; C = cx;
  for (let i = 0; i < N; i++) {
    IDX[noOf(i)] = i; HEAD[word(i)] = i; ISMAIN[i] = M[i][F.type] === '主條成語';
    const n = chars(word(i)).length; if (n > XMAX && n <= 12) XMAX = n;
    if (ISMAIN[i]) MAIN.push(i);
    TAGS_OF[i] = [...M[i][F.cat].matchAll(/「(.+?)」/g)].map(m => m[1]);
    if (ISMAIN[i]) for (const t of TAGS_OF[i]) (TAG_IDX[t] ||= []).push(i);
    FIRST[i] = chars(word(i))[0];
  }
  MAIN.sort((a, b) => +noOf(a) - +noOf(b));
  for (let j = 0; j < C.length; j++) { const i = N + j; IDX[noOf(i)] = i; ISMAIN[i] = false; TAGS_OF[i] = []; FIRST[i] = chars(word(i))[0]; if (HEAD[word(i)] === undefined) HEAD[word(i)] = i; }   // 《成語典》主條編號大致由常見到冷僻，當作常見度
  for (const [t, th] of SUPP.themes) TAG2THEME[t] = th === '🌀 其他' ? '🌀 還有這些' : th;
  for (const [c, r, s] of SUPP.rad) RAD[c] = { r, s };
  const ro = i => { const x = RAD[FIRST[i]]; return x ? RAD_LIST.indexOf(x.r) : 999; };
  BOOK = MAIN.slice().sort((a, b) => ro(a) - ro(b) || ((RAD[FIRST[a]] || {}).s ?? 99) - ((RAD[FIRST[b]] || {}).s ?? 99) ||
    FIRST[a].localeCompare(FIRST[b]) || chars(word(a)).length - chars(word(b)).length || word(a).localeCompare(word(b)));
  BOOK.forEach((i, k) => BOOKPOS[i] = k);
  buildFamilies();
  $('#ver').textContent = APP_VERSION;
  $('#foot').innerHTML = `辭典內容：中華民國教育部（Ministry of Education, R.O.C.）。《成語典》（版本編號：${esc(META.version)}）網址：<a href="http://dict.idioms.moe.edu.tw/" target="_blank" rel="noopener">http://dict.idioms.moe.edu.tw/</a>；中華民國教育部（Ministry of Education, R.O.C.）。《國語辭典簡編本》（版本編號：${esc(META.concised.version)}）網址：<a href="http://dict.concised.moe.edu.tw/" target="_blank" rel="noopener">http://dict.concised.moe.edu.tw/</a>。依「創用CC－姓名標示－禁止改作 臺灣3.0版」授權使用，內容未經修改。
    標為「編者補充」的情境大類、首字部首索引、成語家族與練習題由本書編者整理。<a href="#/about">完整出處與公眾授權使用說明 ›</a>`;
  window.addEventListener('hashchange', route);
  route();
}
function buildFamilies() {
  const w4 = i => chars(word(i)).length === 4, c = (i, k) => chars(word(i))[k];
  const pats = [i => w4(i) && c(i, 0) === c(i, 1) && c(i, 2) === c(i, 3) && c(i, 0) !== c(i, 2),
    i => w4(i) && c(i, 0) === c(i, 1) && c(i, 2) !== c(i, 3), i => w4(i) && c(i, 2) === c(i, 3) && c(i, 0) !== c(i, 1),
    i => w4(i) && c(i, 0) === c(i, 2) && c(i, 1) !== c(i, 3), i => w4(i) && c(i, 1) === c(i, 3) && c(i, 0) !== c(i, 2)];
  for (const fd of FAM_DEF) {
    const subs = {}, hl = {};
    for (const s of fd.subs) {
      const [lab, v] = Array.isArray(s) ? s : [s, s];
      let keys;
      if (fd.id === 'pat') keys = MAIN.filter(pats[PAT_NAMES.indexOf(v)]);
      else if (fd.id === 'pair') { const [a, b] = chars(v); keys = MAIN.filter(i => w4(i) && ((c(i, 0) === a && c(i, 2) === b) || (c(i, 1) === a && c(i, 3) === b) || (c(i, 0) === b && c(i, 2) === a) || (c(i, 1) === b && c(i, 3) === a))); }
      else { const cs = chars(v); keys = MAIN.filter(i => cs.some(x => word(i).includes(x))); }
      if (keys.length >= 3) { subs[lab] = keys; hl[lab] = fd.id === 'pat' ? [] : chars(v); }
    }
    FAM[fd.id] = { ...fd, subs, hl, all: [...new Set(Object.values(subs).flat())] };
  }
}

// ---------- 狀態與路由 ----------
let BASE = '#/card/';
let CTX = null;
const MODE_LAB = { flip: '翻一翻', theme: '我想說', search: '找字', family: '成語家族' };
let TMODE = null;
let TRAILS = { flip: [], theme: [], search: [], family: [] };
try { TRAILS = Object.assign(TRAILS, JSON.parse(localStorage.getItem(TRAILS_KEY) || '{}')); } catch (e) {}
const saveTrail = () => { try { for (const m in TRAILS) TRAILS[m] = TRAILS[m].slice(-300); localStorage.setItem(TRAILS_KEY, JSON.stringify(TRAILS)); } catch (e) {} };
const trailOf = () => TMODE ? (TRAILS[TMODE] ||= []) : [];
const ST = { pool: localStorage.getItem(POOL_KEY) || '500', panel: 'none', quiz: null, picked: null, pg: {}, open: {}, from: null, cur: null, review: false, q: '' };
function go(h) { if (location.hash === h) route(); else location.hash = h; }
function route() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [view, ...rest] = h.split('/');
  const v = view || 'card';
  if (v !== 'card') ST.from = h;
  const cx = makeCtx(v, rest); CTX = cx ? cx.ctx : null; BASE = CTX ? CTX.base : '#/card/';
  TMODE = CTX ? CTX.mode : (['bag', 'about'].includes(v) ? null : 'flip');
  renderNav(v === 'radical' ? 'search' : v === 'about' ? '' : v);
  const main = $('#main');
  if (v === 'card') main.innerHTML = cardView(rest[0]);
  else if (cx && cx.code) main.innerHTML = cardView(cx.code);
  else if (v === 'theme') main.innerHTML = themeView(rest);
  else if (v === 'family') main.innerHTML = familyView(rest);
  else if (v === 'search') { main.innerHTML = searchView(); bindSearch(); }
  else if (v === 'radical') main.innerHTML = radicalView(rest);
  else if (v === 'bag') main.innerHTML = bagView();
  else if (v === 'about') { main.innerHTML = aboutView(); loadLicense(); }
  else main.innerHTML = cardView();
  if (v !== 'search' || (cx && cx.code)) window.scrollTo(0, 0);
  const tr = document.getElementById('trailrow'); if (tr) { const now = tr.querySelector('.now'); tr.scrollLeft = now ? now.offsetLeft - tr.clientWidth / 2 : tr.scrollWidth; }
}
// 依網址判斷在哪一條路線、哪一張清單，以及有沒有打開某一張卡片
function makeCtx(v, r) {
  const enc = encodeURIComponent;
  if (v === 'theme' && r[0] && r[1]) { const th = r[0], t = r[1];
    return { code: r[2], ctx: { mode: 'theme', base: `#/theme/${enc(th)}/${enc(t)}/`, listHref: `#/theme/${enc(th)}/${enc(t)}`, listLabel: `用在「${t}」`, keys: TAG_IDX[t] || [] } }; }
  if (v === 'family' && r[0] && r[1]) { const f = FAM[r[0]], s = r[1];
    return { code: r[2], ctx: { mode: 'family', base: `#/family/${enc(r[0])}/${enc(s)}/`, listHref: `#/family/${enc(r[0])}/${enc(s)}`, listLabel: `「${s}」家族`, keys: (f && f.subs[s]) || [] } }; }
  if (v === 'radical' && r[0] && r[1]) { const rr = r[0], ch = r[1];
    return { code: r[2], ctx: { mode: 'search', base: `#/radical/${enc(rr)}/${enc(ch)}/`, listHref: `#/radical/${enc(rr)}/${enc(ch)}`, listLabel: `「${ch}」開頭`, keys: MAIN.filter(i => FIRST[i] === ch) } }; }
  if (['theme', 'family', 'radical'].includes(v)) return { ctx: { mode: v === 'radical' ? 'search' : v, base: '#/card/', listHref: '#/' + v, listLabel: MODE_LAB[v] || '查部首', keys: [] } };
  if (v === 'search') return { code: r[0] === 'c' ? r[1] : undefined, ctx: { mode: 'search', base: '#/search/c/', listHref: '#/search', listLabel: ST.q ? `找字「${ST.q}」` : '找字', keys: ST.searchKeys || [] } };
  return null;
}
function renderNav(cur) {
  const it = [['card', '🎲', '翻一翻'], ['theme', '💬', '我想說'], ['search', '🔤', '找字'], ['family', '🧩', '成語家族'], ['bag', '🎒', '成語袋']];
  $('#nav').innerHTML = it.map(x => `<a href="#/${x[0]}" class="${cur === x[0] ? 'on' : ''}"><span>${x[1]}</span>${x[2]}</a>`).join('');
}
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
  if (act === 'review') { const weak = Object.keys(BAG).filter(k => BAG[k] <= 2 && IDX[k] !== undefined && ISMAIN[IDX[k]]); if (weak.length) { ST.review = true; go('#/card/' + sample(weak)); } return; }
});
document.addEventListener('change', e => {
  if (e.target.id === 'poolsel') { ST.pool = e.target.value; try { localStorage.setItem(POOL_KEY, ST.pool); } catch (x) {} rerender(); }
});
document.addEventListener('toggle', e => { const d = e.target; if (d.tagName === 'DETAILS' && d.dataset.sec) ST.open['sec_' + d.dataset.sec] = d.open; }, true);
function rerender() { const y = window.scrollY; route(); window.scrollTo(0, y); }
let sx = null;
document.addEventListener('touchstart', e => { if (e.target.closest('#card')) sx = e.touches[0].clientX; }, { passive: true });
document.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) flipTo(dx < 0 ? 1 : -1); });
document.addEventListener('keydown', e => {
  if (/input|select|textarea/i.test(e.target.tagName) || !document.getElementById('card')) return;
  if (e.key === 'ArrowRight') flipTo(1); else if (e.key === 'ArrowLeft') flipTo(-1);
});
const poolKeys = () => ST.pool === 'all' ? MAIN : MAIN.slice(0, +ST.pool || 500);
function randomOne() {
  ST.from = null;
  const weak = Object.keys(BAG).filter(k => BAG[k] <= 2 && k !== ST.cur && IDX[k] !== undefined && ISMAIN[IDX[k]]);
  if (weak.length >= 5 && Math.random() < 0.3) { ST.review = true; return go('#/card/' + sample(weak)); }
  ST.review = false;
  let i; do { i = sample(poolKeys()); } while (noOf(i) === ST.cur);
  go('#/card/' + noOf(i));
}
function flipTo(d) {
  if (ST.cur === null) return;
  const i = ri(ST.cur);
  if (CTX) { const p = CTX.keys.indexOf(i) + d; if (p >= 0 && p < CTX.keys.length) go(BASE + noOf(CTX.keys[p])); return; }
  const p = BOOKPOS[mainOf(i)]; if (p === undefined) return;
  const q = p + d; if (q >= 0 && q < BOOK.length) { ST.review = false; go('#/card/' + noOf(BOOK[q])); }
}

// ---------- 共用：列表一次 5 條 ----------
function itemHTML(i, hl = []) {
  const w = word(i), no = noOf(i);
  const wd = hl.length ? chars(w).map(c => hl.includes(c) ? `<span class="hk">${esc(c)}</span>` : esc(c)).join('') : esc(w);
  return `<a href="${BASE}${no}"><span class="st">${STAR[level(no)]}</span><b>${wd}</b>${isX(i) ? '<span class="badge xb">簡編本</span> ' : ISMAIN[i] ? '' : '<span class="badge nm">非主條</span> '}<span>${esc(preview(i))}</span></a>`;
}
function batchHTML(id, keys, { size = 5, progress = false, hl = [], sorted = false } = {}) {
  keys = [...new Set(keys)]; if (!keys.length) return '';
  if (!sorted) keys.sort((a, b) => sortKey(a) - sortKey(b));
  const P = Math.max(1, Math.ceil(keys.length / size));
  let start = 1;
  if (progress) { const u = keys.findIndex(i => !level(noOf(i))); if (u >= 0) start = Math.floor(u / size) + 1; }
  const p = Math.min(Math.max(1, ST.pg[id] || start), P);
  let h = '';
  if (progress) { const k = seenN(keys); h += `<div class="hint">已認識 ${k}／${keys.length} 條</div><div class="pbar"><div style="width:${(100 * k / keys.length).toFixed(0)}%"></div></div>`; }
  h += `<div class="list">${keys.slice((p - 1) * size, p * size).map(i => itemHTML(i, hl)).join('')}</div>`;
  if (P > 1) h += `<div class="pgr"><button class="btn-soft" data-act="pg" data-id="${esc(id)}" data-v="${p - 1}" ${p === 1 ? 'disabled' : ''}>‹ 上一批</button><span>第 ${p}／${P} 批</span><button class="btn-soft" data-act="pg" data-id="${esc(id)}" data-v="${p + 1}" ${p === P ? 'disabled' : ''}>下一批 ›</button></div>`;
  return h;
}
const accHTML = (grp, id, open, title, n) => `<a class="acc ${id === open ? 'open' : ''}" data-act="acc" data-id="${esc(grp)}" data-v="${esc(id)}">${id === open ? '▾ ' : '▸ '}${esc(title)}<small>${fmt(n)} 條</small></a>`;
function backHTML() {
  if (!ST.from) return '';
  const lab = { theme: '我想說', search: '找字', radical: '查部首', bag: '成語袋', family: '成語家族' }[ST.from.split('/')[0]];
  return lab ? `<a class="back" href="#/${esc(ST.from)}">‹ 回${lab}</a>` : '';
}

// ---------- 卡片 ----------
function cardView(code) {
  if (code === undefined || ri(code) === undefined) {
    const i = sample(poolKeys()); history.replaceState(null, '', '#/card/' + noOf(i)); code = noOf(i);
  }
  if (ST.cur !== code) { ST.panel = 'none'; ST.quiz = null; ST.picked = null; }
  ST.cur = code; setLevel(code, 1);
  if (TMODE) recordTrail(code);
  const i = ri(code), w = word(i), wl = chars(w).length;
  if (isX(i)) return xCardView(i, code);
  const pos = CTX ? CTX.keys.indexOf(i) : -1;
  const head = CTX ? `<a class="back" href="${CTX.listHref}">‹ 回${esc(CTX.listLabel)}${CTX.mode === 'search' && !CTX.listHref.startsWith('#/radical') ? '' : '清單'}</a>
    ${pos >= 0 ? `<span class="hint">　第 ${pos + 1}／${CTX.keys.length} 條</span>` : '<span class="hint">　（從清單岔出去看的）</span>'}${trailHTML()}`
    : `${backHTML()}<button class="btn-big" data-act="rand">🎲 亂翻一頁</button>${trailHTML()}`;
  const tgs = TAGS_OF[i];
  const tgt = ISMAIN[i] ? null : (SUPP.redir[code] || []).map(ri).filter(j => j !== undefined);
  return `${head}
  <div class="cardgrid"><div>
   <div id="card" class="card">
    ${ST.review ? '<div class="hint" style="text-align:center">🔁 複習一下這條</div>' : ''}
    <div class="word ${wl >= 7 ? 'w7' : wl >= 5 ? 'w5' : ''}">${esc(w)}</div>
    <div class="zy">${esc(M[i][F.zy])}</div><div class="py">${esc(M[i][F.py])}</div>
    ${tgt ? `<div class="seeto">這是《成語典》的非主條成語。${tgt.length ? '主條：' + tgt.map(j => `<a href="${BASE}${noOf(j)}">${esc(word(j))}</a>`).join('、') : ''}</div>` : ''}
    ${tgs.length ? `<div class="taglink">用在：${tgs.map(t => `<a href="#/theme/${encodeURIComponent(TAG2THEME[t] || THEMES[11])}/${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</div>` : ''}
    <div class="stars">${STAR_TXT[level(code)]}</div>
    <div class="flip"><button class="btn-soft" data-act="flip" data-v="-1" ${CTX && pos <= 0 ? 'disabled' : ''}>${CTX ? '‹ 清單上一條' : '‹ 前一頁'}</button><button class="btn-soft" data-act="flip" data-v="1" ${CTX && (pos < 0 || pos >= CTX.keys.length - 1) ? 'disabled' : ''}>${CTX ? '清單下一條 ›' : '後一頁 ›'}</button></div>
    ${CTX ? '' : `<div class="poolsel">亂翻範圍 <select id="poolsel">${[['500', '最常見 500 條'], ['1000', '最常見 1,000 條'], ['all', `全部主條 ${fmt(MAIN.length)} 條`]].map(([v, l]) => `<option value="${v}" ${v === ST.pool ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`}
   </div>
   ${moeHTML(i)}
  </div>
  <div class="side">
   <div class="acts">${[['rel', '🔗 像它的・相反的'], ['quiz', '🎯 考考我'], ['fam', '🧩 同一個字開頭'], ['supp', '📝 編者補充']].map(x => `<button class="btn-soft ${ST.panel === x[0] ? 'on' : ''}" data-act="panel" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
   ${ST.panel === 'rel' ? relHTML(i) : ST.panel === 'quiz' ? quizHTML() : ST.panel === 'fam' ? firstCharHTML(i) : ST.panel === 'supp' ? suppHTML(i) : ''}
   <div class="panel"><button class="btn-soft" data-act="gotit">${level(code) >= 2 ? '✔ 已經收成「讀懂了」' : '我讀完故事和用法了 ⭐⭐'}</button>
   <div class="hint" style="margin-top:6px">綠框「辭典原文」是教育部《成語典》內容，原樣呈現；橘框與各學習功能是編者補充。</div></div>
  </div></div>`;
}
// ---------- 行車紀錄（每個分頁各自記下走過的每一步） ----------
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
  return `<div class="trail"><div class="trail-h">🎥 ${MODE_LAB[TMODE]}行車紀錄・走過 ${n} 步${n > 60 ? '（顯示最近 60 步）' : ''}
     <a href="#" data-act="trailclear" class="hint">清除</a></div>
    <div class="trail-row" id="trailrow">${T.slice(from).map((t, k) => { const j = ri(t.c); if (j === undefined) return '';
      const idx = from + k;
      return `<a href="#" data-act="trail" data-v="${idx}" class="${idx === cur ? 'now' : ''}" title="${esc(t.lab || '')}・${time(t.t)}"><small>${idx + 1}</small>${esc(word(j))}</a>`; }).join('<span class="arr">›</span>')}</div>
    ${listMode ? `<div class="hint">點任何一步就回到那裡；最後一步是「${esc(word(ri(T[n - 1].c)) || '')}」（${esc(T[n - 1].lab || '')}）。</div>` : ''}</div>`;
}

// ---------- 教育部原文：22 欄全部原樣呈現 ----------
// 典源文獻內容：原始資料以「*數字*」標出要注解的字詞（與「典源注解」逐條對應）。
// 畫面上把數字排成上標、字詞加底線、各段接成一段文字，與教育部網站的呈現方式相同；文字本身不增刪。
// 每條最下方「原始資料」可看到未經排版的逐字內容。
function sourceHTML(s) {
  const segs = String(s).split(/\r?\n/);
  return segs.map((x, k) => {
    const m = x.match(/^\*(\d+)\*([\s\S]*)$/);
    if (m) return `<sup class="fn">${esc(m[1])}</sup><span class="fnt">${esc(m[2])}</span>`;
    if (x.startsWith('#')) return `${k ? '<br>' : ''}<span class="hs">#</span>${esc(x.slice(1))}`;
    return esc(x);
  }).join('');
}
// 辨識例句：原始資料以 Tab 分欄（〇／ㄨ），排成表格；字元不變。
function recTableHTML(s) {
  const L = String(s).split(/\r?\n/).filter(x => x.trim());
  if (L.length < 2 || !L[0].includes('\t')) return `<div class="fv">${esc(s)}</div>`;
  const hd = L[0].split('\t');
  return `<table class="rec"><tr>${hd.map(h => `<th>${esc(h)}</th>`).join('')}<th>例句</th></tr>${L.slice(1).map(l => {
    const c = l.split('\t'); return `<tr>${c.map((x, k) => `<td class="${k < hd.length ? 'mk' : ''}">${esc(x)}</td>`).join('')}</tr>`; }).join('')}</table>`;
}
function moeHTML(i) {
  const m = M[i], w = word(i);
  const has = k => String(m[k] ?? '').trim() !== '';
  const fv = (k, link = true, big = false) => has(k) ? `<div class="fv ${big ? 'big' : ''}">${link ? linkify(m[k], w) : esc(m[k])}</div>` : '';
  const lab = k => `<div class="hint">${esc(META.cols[k])}</div>`;
  const sec = (id, title, body, open, sub = '') => body ? `<details data-sec="${id}" ${(ST.open['sec_' + id] ?? open) ? 'open' : ''}><summary>${title}${sub ? `<small>${esc(sub)}</small>` : ''}</summary>${body}</details>` : '';
  const chipsRaw = k => has(k) ? `<div class="fv">${esc(m[k])}</div><div class="chips">${terms(m[k]).map(x => HEAD[x] !== undefined ? `<a href="${BASE}${noOf(HEAD[x])}">${esc(x)}</a>` : `<a class="dead">${esc(x)}</a>`).join('')}</div>` : '';
  const usage = [has(F.sem) ? lab(F.sem) + fv(F.sem) : '', has(F.cat) ? lab(F.cat) + fv(F.cat, false) : '', has(F.ex) ? lab(F.ex) + fv(F.ex) : ''].join('');
  const src = [has(F.srcT) ? lab(F.srcT) + fv(F.srcT, false) : '', has(F.srcX) ? lab(F.srcX) + `<div class="fv">${sourceHTML(m[F.srcX])}</div>` : '',
    has(F.srcN) ? lab(F.srcN) + fv(F.srcN, false) : '', has(F.srcR) ? lab(F.srcR) + fv(F.srcR, false) : ''].join('');
  const rec = [has(F.snd) ? lab(F.snd) + fv(F.snd) : '', has(F.same) ? lab(F.same) + fv(F.same) : '', has(F.diff) ? lab(F.diff) + fv(F.diff) : '',
    has(F.recEx) ? lab(F.recEx) + recTableHTML(m[F.recEx]) : ''].join('');
  const rel = [has(F.syn) ? lab(F.syn) + chipsRaw(F.syn) : '', has(F.ant) ? lab(F.ant) + chipsRaw(F.ant) : '', has(F.ref) ? lab(F.ref) + chipsRaw(F.ref) : ''].join('');
  const raw = META.cols.map((c, k) => `【${c}】\n${m[k]}`).join('\n\n');
  return `<section class="panel moe" aria-label="教育部原文">
   <h3>📖 辭典原文</h3>
   <div class="src">教育部《成語典》（版本編號：${esc(META.version)}）・編號 ${esc(m[F.no])}・${esc(m[F.type])}</div>
   ${sec('def', '釋義', fv(F.def, true, true), true)}
   ${sec('usage', '用法說明', usage, true)}
   ${sec('story', '典故說明', fv(F.story), ISMAIN[i])}
   ${sec('src', '典源', src, false, m[F.srcT])}
   ${sec('cit', '書證', fv(F.cit), false)}
   ${sec('rec', '辨識', rec, false)}
   ${sec('rel', '近義・反義・參考詞語', rel, false)}
   ${sec('raw', '原始資料（逐字，未排版）', `<pre class="raw">${esc(raw)}</pre>`, false)}
   <div class="hint" style="margin-top:4px">有虛線的成語《成語典》也查得到，點一下就跳過去（連結是編者加的捷徑，原文未改）。</div>
  </section>`;
}
const XHINT = '《國語辭典簡編本》有收、《成語典》沒收的四字詞，不一定都是成語。';
const xTerms = s => [...new Set(String(s || '').replace(/\[(似|反)\]/g, '').replace(/(^|、|\s)\d+\./g, '$1').split(/[、，,\s\u3000]+/).map(x => x.trim()).filter(Boolean))];
function xCardView(i, code) {
  const r = XR(i), w = word(i), pos = CTX ? CTX.keys.indexOf(i) : -1;
  const others = C.map((_, j) => N + j).filter(j => j !== i && word(j) === w);
  const head = CTX ? `<a class="back" href="${CTX.listHref}">‹ 回${esc(CTX.listLabel)}${CTX.mode === 'search' && !CTX.listHref.startsWith('#/radical') ? '' : '清單'}</a>
    ${pos >= 0 ? `<span class="hint">　第 ${pos + 1}／${CTX.keys.length} 條</span>` : '<span class="hint">　（從清單岔出去看的）</span>'}${trailHTML()}`
    : `${backHTML()}<button class="btn-big" data-act="rand">🎲 亂翻一頁</button>${trailHTML()}`;
  const chips = k => { const v = xTerms(r[k]); return !v.length ? '<span class="hint">（辭典沒有寫）</span>' :
    `<div class="chips">${v.map(x => { const j = HEAD[x]; return j !== undefined ? `<a href="${BASE}${noOf(j)}">${esc(x)}</a>` : `<a class="dead">${esc(x)}</a>`; }).join('')}</div>`; };
  return `${head}
  <div class="cardgrid"><div>
   <div id="card" class="card">
    <div class="hint" style="text-align:center">📗 取自《國語辭典簡編本》</div>
    <div class="word">${esc(w)}</div>
    <div class="zy">${esc(r[X.zy])}</div><div class="py">${esc(r[X.py])}</div>
    ${others.length ? `<div class="taglink">也唸：${others.map(o => `<a href="${BASE}${noOf(o)}">${esc(XR(o)[X.zy])}</a>`).join('')}</div>` : ''}
    <div class="seeto">《成語典》沒有收這條，所以沒有故事和練習題，最多兩顆星。</div>
    <div class="stars">${STAR_TXT[level(code)]}</div>
    ${CTX ? `<div class="flip"><button class="btn-soft" data-act="flip" data-v="-1" ${pos <= 0 ? 'disabled' : ''}>‹ 清單上一條</button><button class="btn-soft" data-act="flip" data-v="1" ${pos < 0 || pos >= CTX.keys.length - 1 ? 'disabled' : ''}>清單下一條 ›</button></div>` : ''}
   </div>
   ${xMoeHTML(i)}
  </div>
  <div class="side">
   <div class="panel"><h3>🟢 意思很像</h3>${chips(X.syn)}<h3 style="margin-top:8px">🔴 意思相反</h3>${chips(X.ant)}
    <div class="hint">取自辭典原文的「相似詞」「相反詞」欄。</div></div>
   ${NOTES[code] ? `<div class="panel supp"><h3>📝 編者補充</h3><div class="note">${esc(NOTES[code])}</div></div>` : ''}
   <div class="panel"><button class="btn-soft" data-act="gotit">${level(code) >= 2 ? '✔ 已經收成「讀懂了」' : '我讀懂了 ⭐⭐'}</button>
   <div class="hint" style="margin-top:6px">綠框「辭典原文」是教育部《國語辭典簡編本》內容，原樣呈現。</div></div>
  </div></div>`;
}
function xMoeHTML(i) {
  const r = XR(i), w = word(i), cols = META.concised.cols;
  const row = (k, link) => String(r[k] ?? '').trim() ? `<dt>${esc(cols[k].replace(/ 1:.*$/, ''))}</dt><dd>${link ? linkify(r[k], w) : esc(r[k])}</dd>` : '';
  const raw = cols.map((c, k) => `【${c}】\n${r[k]}`).join('\n\n');
  return `<section class="panel moe" aria-label="教育部原文">
   <h3>📖 辭典原文</h3>
   <div class="src">教育部《國語辭典簡編本》（版本編號：${esc(META.concised.version)}）・字詞號 ${esc(r[X.code])}</div>
   <dl>${row(X.word)}${row(X.radical)}${row(X.strokes)}${row(X.residual)}${row(X.zy)}${row(X.py)}${row(X.vtype)}${row(X.vzy)}${row(X.vpy)}${row(X.syn, true)}${row(X.ant, true)}</dl>
   <div class="fv big" style="margin-top:8px">${linkify(r[X.def], w)}</div>
   ${String(r[X.multi]).trim() ? `<div class="line">多音參見訊息：${esc(r[X.multi])}</div>` : ''}
   <details data-sec="xraw"><summary>原始資料（逐字，未排版）</summary><pre class="raw">${esc(raw)}</pre></details>
   <div class="hint" style="margin-top:4px">有虛線的詞本書也查得到，點一下就跳過去（連結是編者加的捷徑，原文未改）。</div>
  </section>`;
}
function suppHTML(i) {
  const no = noOf(i), note = NOTES[no], r = RAD[FIRST[i]];
  const th = [...new Set(TAGS_OF[i].map(t => TAG2THEME[t]).filter(Boolean))];
  return `<div class="panel supp"><h3>📝 編者補充</h3>
   ${note ? `<div class="note">${esc(note)}</div>` : '<div class="hint">這一條目前沒有編者補充說明。</div>'}
   <div class="line">情境大類：${th.length ? th.map(t => `<a href="#/theme/${encodeURIComponent(t)}">${esc(t)}</a>`).join('') : '—'}</div>
   <div class="line">首字「${esc(FIRST[i])}」：${r ? `部首 <a href="#/radical/${encodeURIComponent(r.r)}">${esc(r.r)}</a>，部首外 ${r.s} 畫` : '尚未推定部首'}</div>
   <div class="hint" style="margin-top:6px">情境大類是編者把《成語典》「使用類別」歸成的 12 類；首字部首依教育部《國語辭典簡編本》以該字開頭的詞條推定。兩者都不是《成語典》原有欄位。</div></div>`;
}
function firstCharHTML(i) {
  const ch = FIRST[i], k = MAIN.filter(j => FIRST[j] === ch);
  return `<div class="panel"><h3>🧩「${esc(ch)}」開頭的成語</h3>${batchHTML('fc_' + ch, k, { progress: true, hl: [ch] })}
   <div class="hint" style="margin-top:6px">一次 5 條，看過的會打星。</div></div>`;
}
function relHTML(i) {
  const chips = k => { const v = terms(M[i][k]); return !v.length ? '<span class="hint">（辭典沒有寫）</span>' :
    `<div class="chips">${v.map(x => { const j = HEAD[x]; return j !== undefined ? `<a href="${BASE}${noOf(j)}">${esc(x)}<small> ${STAR[level(noOf(j))] || '☆'}</small></a>` : `<a class="dead">${esc(x)}</a>`; }).join('')}</div>`; };
  return `<div class="panel"><h3>🟢 意思很像</h3>${chips(F.syn)}
   <h3 style="margin-top:8px">🔴 意思相反</h3>${chips(F.ant)}
   <div class="hint">取自辭典原文的「近義成語」「反義成語」欄；灰色虛線的《成語典》沒有獨立條目，所以點不進去。</div></div>`;
}

// ---------- 考考我（編者設計的練習） ----------
function quizFill(i) {
  const w = word(i), ex = lines(M[i][F.ex]).filter(s => s.includes(w));
  if (!ex.length) return null;
  const s = sample(ex);
  const bad = new Set([...terms(M[i][F.syn]), ...terms(M[i][F.ant]), w]);
  const ants = terms(M[i][F.ant]).map(x => HEAD[x]).filter(j => j !== undefined && ISMAIN[j]);
  const p0 = pol(i), nn = chars(w).length;
  const pool = shuffle(MAIN.slice(0, 800)).filter(j => j !== i && !bad.has(word(j)) && chars(word(j)).length === nn && (!p0 || pol(j) !== p0));
  const d = [...(ants.length ? [sample(ants)] : []), ...pool].filter((j, k, a) => a.indexOf(j) === k).slice(0, 3);
  if (d.length < 3) return null;
  const opts = shuffle([i, ...d]);
  return { title: '🎯 空格裡填哪一個？', stem: s.split(w).join('＿＿＿＿'), source: s, opts: opts.map(word), idx: opts, answer: w };
}
function quizRecog(i) {
  const L = lines(M[i][F.recEx]); if (L.length < 2) return null;
  const hd = L[0].split('\t'); const rows = L.slice(1).map(l => l.split('\t')).filter(r => r.length >= 3);
  if (hd.length < 2 || !rows.length) return null;
  const r = sample(rows), ok = [0, 1].map(k => /[〇○]/.test(r[k]));
  const ans = ok[0] && ok[1] ? '兩個都可以' : !ok[0] && !ok[1] ? '兩個都不行' : hd[ok[0] ? 0 : 1];
  const opts = [hd[0], hd[1], '兩個都可以']; if (ans === '兩個都不行') opts.push(ans);
  return { title: `🎯「${hd[0]}」和「${hd[1]}」，哪個放得進空格？`, stem: r[2].replace(/∼/g, '＿＿＿＿'), source: r[2], opts, idx: [HEAD[hd[0]], HEAD[hd[1]]], answer: ans };
}
function newQuiz() {
  ST.picked = null; const i = ri(ST.cur);
  let q = Math.random() < 0.5 ? quizRecog(i) : null; if (!q) q = quizFill(i); if (!q) q = quizRecog(i);
  ST.quiz = q;
}
function quizHTML() {
  const q = ST.quiz;
  if (!q) return '<div class="panel">這條暫時出不了題（辭典沒有合適的例句）。翻下一條試試。</div>';
  const done = ST.picked !== null;
  return `<div class="panel"><h3>${esc(q.title)}</h3><div class="ex">${esc(q.stem)}</div>
   ${q.opts.map(o => `<button class="opt ${done ? (o === q.answer ? 'right' : o === ST.picked ? 'wrong' : '') : ''}" data-act="pick" data-v="${esc(o)}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('')}
   ${done ? `${ST.picked === q.answer ? '<div class="ok">✅ 答對了！收成「會用了 ⭐⭐⭐」</div>' : `<div class="ng">❌ 答案是：${esc(q.answer)}</div>`}
     <div class="hint" style="margin-top:6px">辭典原文例句：${esc(q.source)}</div>
     <div class="hint" style="margin-top:6px">${q.idx.map(j => j === undefined ? '' : `<div><a href="${BASE}${noOf(j)}">「${esc(word(j))}」</a> ${esc(preview(j))}</div>`).join('')}</div>
     <button class="btn-soft" style="margin-top:8px" data-act="newq">再一題</button>` : ''}
   <div class="hint" style="margin-top:8px">練習題為編者設計，題目取自辭典原文例句；作答後可看原句，也可點進各條目看完整原文。</div></div>`;
}

// ---------- 我想說（編者把「使用類別」歸成 12 大類） ----------
function themeView([th, tag]) {
  if (!th) return `${trailHTML(true)}<div class="hint" style="margin-bottom:8px">不用認得字，先想你想說什麼（大類為編者補充）：</div>
    <div class="themes">${THEMES.map((t, k) => { const ks = [...new Set(Object.keys(TAG_IDX).filter(g => (TAG2THEME[g] || THEMES[11]) === t).flatMap(g => TAG_IDX[g]))];
      return `<a href="#/theme/${encodeURIComponent(t)}">${t}<small>${THEME_HINT[k]}</small><small>已認識 ${seenN(ks)}／${ks.length}</small></a>`; }).join('')}</div>`;
  if (!tag) {
    const tg = Object.keys(TAG_IDX).filter(g => (TAG2THEME[g] || THEMES[11]) === th).sort((a, b) => TAG_IDX[b].length - TAG_IDX[a].length);
    const id = 'chip_' + th, P = Math.max(1, Math.ceil(tg.length / 12)), p = Math.min(Math.max(1, ST.pg[id] || 1), P);
    return `<a class="back" href="#/theme">‹ 回大類</a><h3>${esc(th)}</h3>${trailHTML(true)}<div class="hint">選一個更細的意思（右邊是 已認識／全部）：</div>
     <div class="chips">${tg.slice((p - 1) * 12, p * 12).map(g => `<a href="#/theme/${encodeURIComponent(th)}/${encodeURIComponent(g)}">${esc(g)}<small> ${seenN(TAG_IDX[g])}／${TAG_IDX[g].length}</small></a>`).join('')}</div>
     ${P > 1 ? `<div class="pgr"><button class="btn-soft" data-act="pg" data-id="${esc(id)}" data-v="${p - 1}" ${p === 1 ? 'disabled' : ''}>‹ 上一批</button><span>第 ${p}／${P} 批</span><button class="btn-soft" data-act="pg" data-id="${esc(id)}" data-v="${p + 1}" ${p === P ? 'disabled' : ''}>下一批 ›</button></div>` : ''}
     <div class="hint" style="margin-top:8px">細類的名稱取自《成語典》各條「使用類別」的原文。</div>`;
  }
  return `<a class="back" href="#/theme/${encodeURIComponent(th)}">‹ 回${esc(th)}</a><h3>用在「${esc(tag)}」的成語</h3>${trailHTML(true)}
    ${batchHTML('tag_' + tag, TAG_IDX[tag] || [], { progress: true })}`;
}
// ---------- 成語家族 ----------
function familyView([fid, sub]) {
  if (!fid || !FAM[fid]) return `${trailHTML(true)}<div class="hint" style="margin-bottom:8px">含同一個字的成語放在一起，比較好記。選一個家族，一次只學 5 條（家族分法為編者補充）：</div>
    <div class="themes">${Object.values(FAM).map(f => `<a href="#/family/${f.id}">${f.name}<small>${f.hint}</small><small>已認識 ${seenN(f.all)}／${f.all.length}</small></a>`).join('')}</div>`;
  const f = FAM[fid];
  if (!sub) { const nm = Object.keys(f.subs);
    return `<a class="back" href="#/family">‹ 回家族</a><h3>${f.name}</h3>${trailHTML(true)}<div class="hint">選一個字（右邊是 已認識／全部）：</div>
     <div class="chips">${nm.map(n => `<a href="#/family/${fid}/${encodeURIComponent(n)}">${esc(n)}<small> ${seenN(f.subs[n])}／${f.subs[n].length}</small></a>`).join('')}</div>`; }
  return `<a class="back" href="#/family/${fid}">‹ 回${f.name}</a><h3>「${esc(sub)}」家族</h3>${trailHTML(true)}
    ${batchHTML('fam_' + fid + sub, f.subs[sub] || [], { progress: true, hl: f.hl[sub] || [] })}
    <div class="hint" style="margin-top:8px">點一條進去看，看過的會打星。這一批都看過了，再按「下一批」。</div>`;
}
// ---------- 找字 ----------
function searchView() {
  return `<div class="hint">打一個認得的字，或用注音、拼音找（例如：馬、怕、ㄇㄚˇ、ma）</div>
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
  const all = [...Array(N).keys()], K = SUPP.keys, XS = C.map((_, j) => N + j);
  const xzy = i => XR(i)[X.zy].replace(/[ˊˇˋ˙\s\u3000]/g, ''), xpy = i => XR(i)[X.py].normalize('NFD').replace(/\u0308/g, 'v').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  let Gs;
  if (/^[ㄅ-ㄩˊˇˋ˙\s　]+$/.test(q)) { const key = q.replace(/[ˊˇˋ˙\s　]/g, ''); Gs = [{ id: 'z', t: `注音是「${q}」開頭`, k: all.filter(i => K[i][0].startsWith(key)) }, { id: 'x', t: `📗 四字詞的注音是「${q}」開頭`, k: XS.filter(i => xzy(i).startsWith(key)), hint: XHINT }]; }
  else if (/^[A-Za-zü\s]+$/.test(q)) { const key = q.toLowerCase().replace(/ü/g, 'v').replace(/[^a-z]/g, ''); Gs = [{ id: 'p', t: `拼音是「${q}」開頭`, k: all.filter(i => K[i][1].startsWith(key)) }, { id: 'x', t: `📗 四字詞的拼音是「${q}」開頭`, k: XS.filter(i => xpy(i).startsWith(key)), hint: XHINT }]; }
  else {
    const a = MAIN.filter(i => word(i).includes(q)), as = new Set(a);
    const v = all.filter(i => !ISMAIN[i] && word(i).includes(q));
    const b = MAIN.filter(i => !as.has(i) && (M[i][F.sem].includes(q) || M[i][F.def].includes(q) || M[i][F.cat].includes(q))), bs = new Set(b);
    const c = chars(q).length >= 2 ? MAIN.filter(i => !as.has(i) && !bs.has(i) && [F.ex, F.story, F.cit, F.srcX].some(k => M[i][k].includes(q))) : [];
    const xw = XS.filter(i => word(i).includes(q));
    Gs = [{ id: 'a', t: `成語裡有「${q}」`, k: a }, { id: 'v', t: `非主條成語裡有「${q}」`, k: v, hint: '《成語典》另收的異體、變形說法，點進去可以連到主條。' },
      { id: 'x', t: `📗 四字詞裡有「${q}」`, k: xw, hint: XHINT },
      { id: 'b', t: `意思裡有「${q}」`, k: b }, { id: 'c', t: '例句、故事或出處裡出現過', k: c, hint: `下面這些成語的例句、典故說明、書證或典源裡，出現過「${q}」。` }];
  }
  Gs = Gs.filter(g => g.k.length);
  if (!Gs.length) return `<div class="hint" style="margin-top:10px">《成語典》和《國語辭典簡編本》的四字詞都沒有找到「${esc(q)}」。換一個字試試看。</div>`;
  const grp = 'search:' + q; let open = ST.open[grp]; if (!Gs.some(g => g.id === open)) open = Gs[0].id;
  const og = Gs.find(g => g.id === open); ST.searchKeys = og.k.slice().sort((x, y) => sortKey(x) - sortKey(y));
  return `<div class="hint" style="margin-top:6px">常見的排前面，一次看一類，每次 5 條：</div>` +
    Gs.map(g => accHTML(grp, g.id, open, g.t, g.k.length) + (g.id === open ? (g.hint ? `<div class="hint">${esc(g.hint)}</div>` : '') + batchHTML('s_' + g.id + '_' + q, g.k, { hl: 'avx'.includes(g.id) ? chars(q) : [] }) : '')).join('');
}
// ---------- 查部首（首字部首索引為編者補充） ----------
function radicalView([r, ch]) {
  if (r && ch) return `<a class="back" href="#/radical/${encodeURIComponent(r)}">‹ 回上一層</a><h3>「${esc(ch)}」開頭的成語</h3>${trailHTML(true)}
    ${batchHTML('ch_' + ch, MAIN.filter(i => FIRST[i] === ch), { progress: true, hl: [ch] })}`;
  const used = new Set(MAIN.map(i => FIRST[i]));
  if (r === '其他') { const cs = [...used].filter(c => !RAD[c]).sort();
    return `<a class="back" href="#/radical">‹ 回部首表</a><h3>還沒推定部首的字</h3>${trailHTML(true)}<div class="grid-rad">${cs.map(c => `<a href="#/radical/其他/${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}</div>`; }
  if (r) {
    const cs = SUPP.rad.filter(x => x[1] === r && used.has(x[0])).sort((a, b) => a[2] - b[2]);
    const by = {}; cs.forEach(x => (by[x[2]] ||= []).push(x[0]));
    return `<a class="back" href="#/radical">‹ 回部首表</a><h3>部首「${esc(r)}」</h3>${trailHTML(true)}` +
      Object.keys(by).sort((a, b) => a - b).map(n => `<div class="strk">部首外 ${n} 畫</div><div class="grid-rad">${by[n].map(c => `<a href="#/radical/${encodeURIComponent(r)}/${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}</div>`).join('');
  }
  const rs = new Set(SUPP.rad.filter(x => used.has(x[0])).map(x => x[1]));
  const by = {}; RAD_LIST.forEach((x, k) => { if (rs.has(x)) (by[RAD_STROKES[k]] ||= []).push(x); });
  return `<a class="back" href="#/search">‹ 回找字</a>${trailHTML(true)}<div class="hint">會查部首的人用這裡：點部首 → 點成語的第一個字 → 看成語（首字部首索引為編者補充）</div>` +
    Object.keys(by).sort((a, b) => a - b).map(s => `<div class="strk">部首 ${s} 畫</div><div class="grid-rad">${by[s].map(x => `<a href="#/radical/${encodeURIComponent(x)}">${esc(x)}</a>`).join('')}</div>`).join('') +
    `<div class="strk">還沒推定部首的字</div><div class="grid-rad"><a href="#/radical/其他">…</a></div>`;
}
// ---------- 成語袋 ----------
function bagView() {
  const ks = Object.keys(BAG).filter(k => IDX[k] !== undefined);
  const cnt = l => ks.filter(k => BAG[k] === l).length;
  const Gs = [['b1', '⭐ 見過，還沒讀懂', k => BAG[k] === 1], ['b2', '⭐⭐ 讀懂了，還沒考過', k => BAG[k] === 2 && !isX(IDX[k])], ['b3', '⭐⭐⭐ 會用了', k => BAG[k] === 3],
    ['bx', '📗 讀懂的簡編本四字詞', k => BAG[k] === 2 && isX(IDX[k])]]
    .map(([id, t, f]) => ({ id, t, k: ks.filter(f).map(ri) })).filter(g => g.k.length);
  let open = ST.open.bag; if (!Gs.some(g => g.id === open)) open = Gs[0]?.id;
  return `<div class="bagbar"><div><b>${cnt(1)}</b>⭐ 見過</div><div><b>${cnt(2)}</b>⭐⭐ 讀懂</div><div><b>${cnt(3)}</b>⭐⭐⭐ 會用</div></div>
   ${ks.some(k => BAG[k] <= 2 && ISMAIN[IDX[k]]) ? '<button class="btn-big" data-act="review">🔁 複習一條還不熟的</button>' : ''}
   <div class="hint">翻過就自動收進來；讀完按「我讀完故事和用法了」得兩顆星；「考考我」答對得三顆星。成語袋只存在這台裝置的瀏覽器裡，換裝置或清除瀏覽資料會不見。</div>
   ${Gs.map(g => accHTML('bag', g.id, open, g.t, g.k.length) + (g.id === open ? batchHTML('bag_' + g.id, g.k, { size: 10 }) : '')).join('')}`;
}
// ---------- 出處與授權 ----------
function aboutView() {
  return `<div class="about">
  <h2>辭典內容出處</h2>
  <p>本電子成語典的條目內容（編號、成語、注音、漢語拼音、釋義、典源、典故說明、書證、用法說明、辨識、近義成語、反義成語、參考詞語、主條／非主條）全部取自教育部《成語典》，22 個欄位依原文呈現，未作任何修改，亦未轉為簡化字。</p>
  <p class="attr">中華民國教育部（Ministry of Education, R.O.C.）。《成語典》（版本編號：${esc(META.version)}）網址： http://dict.idioms.moe.edu.tw/</p>
  <p>收錄條目：${fmt(META.count)} 條（主條成語 ${fmt(MAIN.length)} 條、非主條成語 ${fmt(META.count - MAIN.length)} 條）。資料取自教育部國語辭典公眾授權網提供之下載檔 dict_idioms_${esc(META.version)}，並已逐筆比對與官方檔案完全相同。</p>
  <p>版面呈現方式：換行依原文；「典源文獻內容」中以「*數字*」標示的注解字詞，畫面上以上標數字與底線顯示（對應「典源注解」）；「辨識－例句」中以 Tab 分隔的資料排成表格；文中出現的其他成語加上可點的虛線捷徑。以上都只是排版，文字本身不增刪；每條最下方的「原始資料」可查看未經排版的逐字內容。</p>
  <h2>補充：《國語辭典簡編本》的四字詞</h2>
  <p>有些常用的四字詞《成語典》沒有收（例如「膽大心細」）。本書另從教育部《國語辭典簡編本》挑出《成語典》沒收的四字詞 ${fmt(META.concised.words)} 個（${fmt(META.concised.count)} 筆），只出現在「找字」與文中捷徑，卡片上標明「取自《國語辭典簡編本》」，15 個欄位依原文呈現、未作任何修改，並已與官方檔案逐筆比對相同。挑選哪些詞是編者的整理，所選的詞不一定都是成語。</p>
  <p class="attr">中華民國教育部（Ministry of Education, R.O.C.）。《國語辭典簡編本》（版本編號：${esc(META.concised.version)}）網址： http://dict.concised.moe.edu.tw/</p>
  <h2>授權條款</h2>
  <p>教育部《成語典》與《國語辭典簡編本》都採用「創用CC－姓名標示－禁止改作 臺灣3.0版授權條款」釋出，條款全文見 <a href="http://creativecommons.org/licenses/by-nd/3.0/tw/legalcode" target="_blank" rel="noopener">http://creativecommons.org/licenses/by-nd/3.0/tw/legalcode</a>。</p>
  <h2>《成語典》公眾授權使用說明（全文）</h2>
  <pre id="lic">載入中…</pre>
  <h2>《國語辭典簡編本》公眾授權使用說明（全文）</h2>
  <pre id="lic2">載入中…</pre>
  <h2>編者補充</h2>
  <p>以下內容不屬於教育部《成語典》，由本書編者整理，並在畫面上以橘色框或「編者補充」標示，與辭典原文分開呈現：</p>
  <ul>
   <li>情境大類：編者把《成語典》各條「使用類別」中的 1,177 個細類，歸成「心情感受」「個性品德」等 12 大類。細類名稱本身取自原文。</li>
   <li>首字部首索引：《成語典》原始資料沒有部首欄位。編者以成語第一個字為鍵，參照教育部《國語辭典簡編本》所有以該字開頭的詞條，採出現次數最多的部首與部首外筆畫建立索引（首字 1,340 個，可對應 1,323 個；其餘 17 個列在「還沒推定部首的字」）。「前一頁／後一頁」的書頁順序也依此排列。</li>
   <li>「我想說」「成語家族」「亂翻」「考考我」「成語袋」「行車紀錄」等學習功能與練習題設計；練習題取自辭典原文例句，作答後顯示原句。</li>
   <li>條目的編者補充說明（如有）。</li>
  </ul>
  <h2>勘誤回饋</h2>
  <p>依公眾授權使用說明，如發現辭典原始內容有錯誤或遺漏，本書編者同意無償提供完整資訊予教育部參考。</p>
  <h2>版本</h2>
  <p>電子成語典 ${APP_VERSION}；資料版本 ${esc(META.version)}；原文檢核碼 ${esc(META.official_sha.slice(0, 12))}（與官方檔逐筆比對）。成語袋、行車紀錄與設定只存在您的裝置上，本程式不會上傳任何資料。</p>
  </div>`;
}
async function loadLicense() {
  fetch('legal/conciseddict_license.txt').then(r => r.text()).then(t => { const el = $('#lic2'); if (el) el.textContent = t; }).catch(() => {});
  try { const t = await (await fetch('legal/idiomsdict_license.txt')).text(); const el = $('#lic'); if (el) el.textContent = t; }
  catch (e) { const el = $('#lic'); if (el) el.textContent = '（無法載入，請重新整理）'; }
}

// ---------- 啟動 ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
load().catch(e => { $('#main').innerHTML = `<div class="loading"><p>成語典資料載入失敗：${esc(e.message)}</p><p class="hint">請確認網路後重新整理。若是直接用檔案總管開啟 index.html，請改用「開啟成語典.bat」或網址開啟。</p></div>`; });
