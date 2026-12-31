/* grade.js：沒有人工分級的套件，用固定規則暫分低、中、高（書上一律標「自動分級」）
   規則只看說明頁的外表：參數多不多、有沒有公式和參考文獻、標題裡的字。分數由低排到高，平均切成三章。 */
/* 授權：MIT（licenses/MIT.txt） */
'use strict';
const GRADE = (() => {
  const HI = /\b(bayes\w*|bootstrap\w*|garch|mcmc|gibbs|posterior|likelihood|state[- ]space|kalman|neural|multivariate|nonlinear|non-linear|cross[- ]validation|unit[- ]roots?|cointegrat\w*|wavelets?|spectral|spectrum|kernel|copula|regime|markov|stochastic|simulat\w*|asymptotic|covariance|variational|particle|fractional\w*|optimi[sz]\w*|gradient|hessian|score|diebold|tbats|bats|bagged|vector autoregressi\w*|var model|vecm)\b/i;
  const LO = /\b(plots?|ggplot|print|display|histogram|mean|average|number of|days?|months?|dates?|convert|coerce|extract|subset\w*|summary|is an?|accuracy|naive|random walk|lag|merge|read|names?|dimensions?|missing values|index|season(al)? plot)\b/i;
  const count = (c, f) => (c || []).reduce((n, x) => n + (f(x) ? 1 : 0) + (x.a || []).reduce((m, y) => m + count(y, f), 0), 0);
  function score(p) {
    let s = 0;
    s += Math.min(p.args.length, 20) * 0.15;
    const eq = p.secs.reduce((n, x) => n + count(x[2], y => /^(mj)?s?d?eqn$|^eqn$/.test(y.t)), 0); s += Math.min(eq, 8) * 0.2;
    if (p.secs.some(x => x[0] === 'references')) s += 1;
    if (HI.test(p.title)) s += 1.6; if (LO.test(p.title)) s -= 1.2;
    if (p.type === 'class' || /-class$|-method/.test(p.name)) s += 1.2;
    if (/^(print|summary|plot|format|as|is|head|tail|length|names|dim)[._]/.test(p.name)) s -= 0.8;
    s += Math.min(p.ex.split('\n').filter(l => l.trim() && !/^\s*#/.test(l)).length, 40) * 0.02;
    return s;
  }
  function split(list) {
    const a = list.map(p => [score(p), p]).sort((x, y) => x[0] - y[0] || x[1].name.localeCompare(y[1].name));
    return a.map(([s, p], i) => ({ p, s, lv: 1 + Math.min(2, Math.floor(i * 3 / a.length)) }));
  }
  return { score, split };
})();
if (typeof module !== 'undefined') module.exports = GRADE;
