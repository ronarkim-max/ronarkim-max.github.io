const $day = (() => {

// 날짜 셈. 날짜는 2027-01-05 모양의 글자로만 다룬다
const p2 = n => String(n).padStart(2, '0'), iso = (y, m, d) => `${y}-${p2(m)}-${p2(d)}`, last = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const D = {
  ok: s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return !!m && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= last(+m[1], +m[2]); },
  ko: s => { const [y, m, d] = s.split('-').map(Number); return `${y}. ${m}. ${d}.`; },
  today: () => { const t = new Date(); return iso(t.getFullYear(), t.getMonth() + 1, t.getDate()); },
  addM: (s, n) => { const [y, m, d] = s.split('-').map(Number), k = y * 12 + m - 1 + n, Y = Math.floor(k / 12), M = k % 12 + 1; return iso(Y, M, Math.min(d, last(Y, M))); },
  addD: (s, n) => { const [y, m, d] = s.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d + n)); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); },
};
/** 반기에 한 번 이상 하는 측정의 다음 기간. 앞 측정에서 3개월 이상 지나야 한다(시행규칙 제190조제1항, 측정 고시 제4조제2항) */
function nextEnv(l) { if (!D.ok(l)) return null; const [y, m] = l.split('-').map(Number), a = m <= 6 ? iso(y, 7, 1) : iso(y + 1, 1, 1), b = m <= 6 ? iso(y, 12, 31) : iso(y + 1, 6, 30), c = D.addM(l, 3); return { from: c > a ? c : a, to: b }; }
/** 특수건강진단의 다음 날짜. 주기는 달 */
const nextExam = (l, cyc) => D.ok(l) && cyc ? D.addM(l, cyc) : '';

return { D, nextEnv, nextExam };
})();
const $judge = (() => {

// 제품의 성분과 공정 조건으로 법정 목록에 드는지 본다. 화면과 상관없는 함수만 둔다
// y 해당, e 적힌 범위가 기준에 걸침, c 조건이 맞을 때 해당, u 함유량을 몰라 판단 못 함, n 기준 미만
const V = { y: '해당', e: '함유량 확인', c: '조건 확인', u: '함유량 모름', n: '기준 미만' };
const RANK = 'yecun';
/** 함유량을 적은 그대로 두고 %만 채운다. "30~40" → "30~40%", "99 이상" → "99% 이상" */
const pctT = s => { const t = String(s ?? '').trim(); return !/\d/.test(t) || /%|％|퍼센트|ppm|㎎|mg/i.test(t) ? t : t.replace(/(\d)(?=[^\d]*$)/, '$1%'); };
/** 노출기준 한 줄의 글. k 는 t(하루 8시간 평균) 또는 s(15분 평균). 앞의 C는 최고노출기준 */
const oelT = (r, k) => [[r[k + 'p'], 'ppm'], [r[k + 'm'], '㎎/㎥']].filter(x => x[0] && x[0] !== '-').map(([v, u]) => /개/.test(v) ? v.replace('cm3', '㎤') : `${v.replace(/^C(?=\d)/, 'C ')} ${u}`).join(', ');
/** 고시의 영문 이름에 'as Pb'처럼 적힌 환산 기준. (납으로 환산) */
const asT = r => { if (!r.as) return ''; const c = r.as.charCodeAt(r.as.length - 1) - 0xAC00, j = c >= 0 && c < 11172 ? c % 28 : 0; return `(${r.as}${j && j !== 8 ? '으로' : '로'} 환산)`; };
const worst = L => L.length ? [...L].sort((a, b) => RANK.indexOf(a.v) - RANK.indexOf(b.v))[0].v : '';
const on = v => v === 'y' || v === 'e' || v === 'c' || v === 'u';
const LIST = [
  ['env', '작업환경측정 대상', '산업안전보건법 시행규칙 별표 21'], ['exam', '특수건강진단 대상', '산업안전보건법 시행규칙 별표 22'], ['ctl', '관리대상 유해물질', '안전보건규칙 별표 12'], ['sp', '특별관리물질', '안전보건규칙 별표 12'],
  ['permit', '허가대상 유해물질', '산업안전보건법 시행령 제88조'], ['ban', '제조 등이 금지되는 물질', '산업안전보건법 시행령 제87조'], ['limit', '허용기준이 있는 물질', '산업안전보건법 시행규칙 별표 19'],
];
// ── 함유량 글을 범위로 읽는다. "5~10%", "≥99.5", "<1", "1 미만", "60 이상", "약 30"
function pctOf(s) {
  const t = String(s ?? '').normalize('NFKC').replace(/[∼〜～]/g, '~').replace(/[–—−‐‑‒]/g, '-').replace(/퍼센트/g, '%').replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2').replace(/\s+/g, ' ').trim();
  if (!t) return { known: false }; if (/잔량|나머지|잔부|balance|remainder/i.test(t) && !/\d/.test(t)) return { known: false, rest: true };
  const N = [...t.matchAll(/(>=|<=|=>|=<|≥|≤|≧|≦|>|<)?\s*(\d+(?:\.\d+)?)\s*%?\s*(이상|이하|미만|초과)?/g)].map(m => ({ n: +m[2], lo: /^(>|≥|≧|=>)/.test(m[1] || '') || /이상|초과/.test(m[3] || ''), hi: /^(<|≤|≦|=<)/.test(m[1] || '') || /이하|미만/.test(m[3] || ''), open: /^[<>]$/.test(m[1] || '') || /미만|초과/.test(m[3] || '') })).filter(x => x.n <= 100);
  if (!N.length) return { known: false }; const [a, b] = N;
  if (b) { const [x, y] = a.hi && !b.hi || a.n > b.n ? [b, a] : [a, b]; return { known: true, lo: x.n, hi: y.n, lt: y.open, gt: x.open }; }
  if (a.lo) return { known: true, lo: a.n, hi: 100, gt: a.open }; if (a.hi) return { known: true, lo: 0, hi: a.n, lt: a.open }; return { known: true, lo: a.n, hi: a.n };
}
/** th 이상이면 해당(over 는 th 를 넘어야 해당) */
function cmp(p, th, over) { if (p.rest) return 'y'; if (!p.known) return 'u'; if (over) return p.lo > th || p.gt && p.lo >= th ? 'y' : p.hi <= th ? 'n' : 'e'; return p.lo >= th ? 'y' : p.hi < th || p.hi === th && p.lt ? 'n' : 'e'; }
// 특별관리물질이 되는 데 조건이 붙은 두 물질
const COND = { '8052-41-3': '벤젠이 0.1% 이상 들어 있을 때', '7664-93-9': 'pH 2.0 이하인 강산일 때' };
const soft = v => v === 'y' ? 'c' : v;
const find = (c, X) => (c.cas && X.subs[c.cas]) || (c.el && X.el.find(e => e.id === c.el)) || null;
/** 성분 하나 */
function judgeOne(s, pct) {
  const p = pctOf(pct), L = [], th1 = s.cas === '98-07-7' ? .5 : 1, put = (k, t, v, x = {}) => L.push({ k, t, v, ...x }), q0 = x => x.q && !/제외/.test(x.q) ? `${x.q}${/흄$/.test(x.q) ? '이' : '가'} 생기는 작업일 때` : '';
  for (const x of s.env || []) { const v = cmp(p, th1), q = s.ask || q0(x); put('env', x.ko, q ? soft(v) : v, { th: th1, q }); }
  for (const x of s.exam || []) { const v = cmp(p, th1), q = s.ask || q0(x); put('exam', x.ko, q ? soft(v) : v, { th: th1, q, when: s.when }); }
  if (s.dust) { const w = s.dust.startsWith('석면') ? [12, 12] : [12, 24], q = '가루가 날리는 작업일 때'; put('env', s.dust, 'c', { q }); put('exam', s.dust, 'c', { q, when: w }); }
  if (s.ctl) { const q = COND[s.cas] || '', c = s.ctl, sp = c.sp ? cmp(p, c.th) : 'n', v = cmp(p, q ? 1 : c.th); put('ctl', c.ko, v === 'n' && q && sp !== 'n' ? 'c' : v, { th: q ? 1 : c.th, q: v === 'n' && q ? q : '' }); if (c.sp) put('sp', s.ko, q ? soft(sp) : sp, { th: c.th, q }); }
  if (s.permit) put('permit', s.permit, cmp(p, th1, true), { th: th1, over: 1 });
  if (s.ban) { const paint = s.cas === '1319-46-6', match = s.cas === '12185-10-3', v = match ? 'c' : cmp(p, paint ? 2 : 1, true); put('ban', s.ban.replace(/\(.*\)/, ''), paint ? soft(v) : v, { th: match ? 0 : paint ? 2 : 1, over: 1, q: paint ? '페인트에 섞여 있을 때' : match ? '성냥에 쓴 때' : '' }); }
  if (s.cas === '71-43-2' && cmp(p, 5, true) !== 'n' && p.known) put('ban', '벤젠을 포함하는 고무풀', 'c', { th: 5, over: 1, q: '고무풀일 때' });
  if (s.limit) put('limit', s.limit[0].ko, p.known && p.hi === 0 ? 'n' : 'y', {});
  return { p, L };
}
// ── CAS 번호가 없어도 작업에서 생기는 것으로 정해지는 제품. when 은 [배치 뒤 첫 검진까지 달, 그 뒤 주기 달]
const KIND = [
  ['', '보통 제품', '', ''], ['mwf', '절삭유, 연삭유(금속가공유)', '금속가공유', '금속가공유; 미네랄 오일 미스트', [6, 12], '기계에 뿌려 미스트가 생기는 작업일 때'], ['weld', '용접봉, 용접 와이어', '용접 흄', '용접 흄', [6, 12], '용접할 때'],
  ['stone', '시멘트, 모래, 돌가루, 연마재', '광물성 분진', '광물성 분진', [12, 24], '가루가 날리는 작업일 때'], ['wood', '목재, 톱밥', '목재 분진', '목재 분진', [12, 24], '가루가 날리는 작업일 때'], ['glass', '유리섬유', '유리섬유', '유리 섬유', [6, 12], '가루가 날리는 작업일 때'],
  ['grain', '곡물, 사료, 밀가루', '곡물 분진', '곡물 분진', [6, 12], '가루가 날리는 작업일 때'], ['cotton', '면, 솜', '면 분진', '면 분진', [12, 12], '가루가 날리는 작업일 때'],
];
/** 제품 하나. L 은 목록마다의 결과, blank 는 우리 자료에서 찾지 못한 성분 */
function judgeItem(it, X) {
  const comps = (it.mix || []).filter(c => (c.cas || '').trim() || (c.nm || '').trim() || c.el).map(c => { const sub = find(c, X), r = sub ? judgeOne(sub, c.pct) : { p: pctOf(c.pct), L: [] }; return { c, sub, p: r.p, L: r.L, nm: (c.nm || '').trim() || sub?.ko || c.cas }; });
  const L = comps.flatMap(x => x.L.map(l => ({ ...l, from: x.nm, cas: x.sub.cas || '', pct: x.c.pct || '', sub: x.sub }))), K = KIND.find(k => k[0] && k[0] === it.kind);
  if (K) { const v = K[0] === 'weld' && (it.pr || []).length ? 'y' : 'c'; L.push({ k: 'env', t: K[2], v, q: K[5], from: K[1], kind: 1 }); L.push({ k: 'exam', t: K[3], v, q: K[5], when: K[4], from: K[1], kind: 1 }); } // 용접봉은 쓰면 흄이 생긴다
  return { it, comps, L, blank: comps.filter(x => !x.sub), empty: !comps.length && !K, of: k => L.filter(l => l.k === k), v: k => worst(L.filter(l => l.k === k)) };
}
// ── 공정. 임시 작업, 단시간 작업, 허용소비량으로 측정에서 빠지는지 본다
const n0 = s => { const m = String(s ?? '').replace(/,/g, '').match(/\d+(?:\.\d+)?/); return m ? +m[0] : null; };
/** 허용소비량. 바닥에서 4m 위는 빼고, 150㎥ 를 넘으면 150㎥ 로 본다(안전보건규칙 제421조) */
function allow(floor, high) { const f = n0(floor), h = n0(high); if (!f || !h) return null; const vol = f * Math.min(h, 4), use = Math.min(vol, 150); return { vol: Math.round(vol * 10) / 10, use: Math.round(use * 10) / 10, g: Math.round(use / 15 * 100) / 100 }; }
const merge = (L, key) => { const m = new Map(); for (const l of L) { const o = m.get(l.t) || { t: l.t, L: [], from: [], q: new Set(), when: null, spec: false }; o.L.push(l); if (!o.from.includes(l.pr)) o.from.push(l.pr); if (l.q) o.q.add(l.q); if (l.when) o.when = o.when ? [Math.min(o.when[0], l.when[0]), Math.min(o.when[1], l.when[1])] : l.when; m.set(l.t, o); } return [...m.values()].map(o => ({ ...o, v: worst(o.L), q: [...o.q].join(', ') })); };
function judgeProc(pr, J, X) {
  const mine = J.filter(j => (j.it.pr || []).includes(pr.id)), get = k => mine.flatMap(j => j.of(k).filter(l => on(l.v)).map(l => ({ ...l, pr: j.it.t || '이름 없는 제품' }))), a = allow(pr.floor, pr.high), g = n0(pr.gph), light = a && g !== null && !pr.under && g <= a.g;
  const env = merge(get('env')).map(o => { const strict = o.L.some(l => l.sub && (l.sub.permit || l.sub.ctl?.sp && !(l.sub.cas === '8052-41-3'))), ctl = o.L.every(l => l.sub?.ctl);
    let out = ''; if ((pr.kind === 'temp' || pr.kind === 'short') && !strict) out = pr.kind === 'temp' ? '임시 작업' : '단시간 작업'; else if (light && ctl && !strict) out = '허용소비량 이하'; return { ...o, strict, out }; });
  return { pr, items: mine, env, exam: merge(get('exam')), sp: merge(get('sp')), permit: merge(get('permit')), ban: merge(get('ban')), ctl: merge(get('ctl')), allow: a, g, light, must: env.filter(e => !e.out) };
}
/** 회사 전체 */
function judgeAll(S, X) { const J = S.it.map(it => judgeItem(it, X)), P = S.pr.map(p => judgeProc(p, J, X)); return { J, P, free: J.filter(j => !(j.it.pr || []).some(id => S.pr.some(p => p.id === id))) }; }

return { KIND, LIST, V, allow, asT, cmp, find, judgeAll, judgeItem, judgeOne, judgeProc, n0, oelT, on, pctOf, pctT, worst };
})();
const $ghs = (() => {

// 분류에서 경고표지 요소를 뽑는다. 표는 고용노동부고시 「화학물질의 분류·표시 및 물질안전보건자료에 관한 기준」 별표 2 제1장, 규칙은 제6조의2
// 한 줄: 구분 | 신호어 | 유해·위험 문구 | 그림문자 | 예방 | 대응 | 저장 | 폐기
const T = `
폭발성 물질#물리#expl
불안정한 폭발성 물질|위험|H200|GHS01|P201 P250 P280|P370+P372+P380+P373|P401|P501
등급 1.1|위험|H201|GHS01|P210 P230 P234 P240 P250 P280|P370+P372+P380+P373|P401|P501
등급 1.2|위험|H202|GHS01|P210 P230 P234 P240 P250 P280|P370+P372+P380+P373|P401|P501
등급 1.3|위험|H203|GHS01|P210 P230 P234 P240 P250 P280|P370+P372+P380+P373|P401|P501
등급 1.4|경고|H204|GHS01|P210 P234 P240 P250 P280|P370+P380+P375 P370+P372+P380+P373|P401|P501
등급 1.5|위험|H205||P210 P230 P234 P240 P250 P280|P370+P372+P380+P373|P401|P501
인화성 가스#물리#fgas
구분 1|위험|H220|GHS02|P210|P377 P381|P403|
구분 2|경고|H221||P210|P377 P381|P403|
자연발화성 가스|위험|H232|GHS02|P222 P280|||
에어로졸#물리#aero
구분 1|위험|H222 H229|GHS02|P210 P211 P251||P410+P412|
구분 2|경고|H223 H229|GHS02|P210 P211 P251||P410+P412|
구분 3|경고|H229||P210 P251||P410+P412|
산화성 가스#물리#ogas
구분 1|위험|H270|GHS03|P220 P244|P370+P376|P403|
고압가스#물리#pgas
압축가스|경고|H280|GHS04|||P410+P403|
액화가스|경고|H280|GHS04|||P410+P403|
냉동액화가스|경고|H281|GHS04|P282|P336+P315|P403|
용해가스|경고|H280|GHS04|||P410+P403|
인화성 액체#물리#fliq
구분 1|위험|H224|GHS02|P210 P233 P240 P241 P242 P243 P280|P303+P361+P353 P370+P378|P403+P235|P501
구분 2|위험|H225|GHS02|P210 P233 P240 P241 P242 P243 P280|P303+P361+P353 P370+P378|P403+P235|P501
구분 3|경고|H226|GHS02|P210 P233 P240 P241 P242 P243 P280|P303+P361+P353 P370+P378|P403+P235|P501
구분 4|경고|H227||P210 P280|P370+P378|P403|P501
인화성 고체#물리#fsol
구분 1|위험|H228|GHS02|P210 P240 P241 P280|P370+P378||
구분 2|경고|H228|GHS02|P210 P240 P241 P280|P370+P378||
자기반응성 물질 및 혼합물#물리#self
형식 A|위험|H240|GHS01|P210 P234 P235 P240 P280|P370+P372+P380+P373|P403 P411 P420|P501
형식 B|위험|H241|GHS01 GHS02|P210 P234 P235 P240 P280|P370+P380+P375[+P378]|P403 P411 P420|P501
형식 C 및 D|위험|H242|GHS02|P210 P234 P235 P240 P280|P370+P378|P403 P411 P420|P501
형식 E 및 F|경고|H242|GHS02|P210 P234 P235 P240 P280|P370+P378|P403 P411 P420|P501
자연발화성 액체#물리#pyl
구분 1|위험|H250|GHS02|P210 P222 P231+P232 P233 P280|P302+P334 P370+P378||
자연발화성 고체#물리#pys
구분 1|위험|H250|GHS02|P210 P222 P231+P232 P233 P280|P302+P335+P334 P370+P378||
자기발열성 물질 및 혼합물#물리#heat
구분 1|위험|H251|GHS02|P235 P280||P407 P410 P413 P420|
구분 2|경고|H252|GHS02|P235 P280||P407 P410 P413 P420|
물반응성 물질 및 혼합물#물리#water
구분 1|위험|H260|GHS02|P223 P231+P232 P280|P302+P335+P334 P370+P378|P402+P404|P501
구분 2|위험|H261|GHS02|P223 P231+P232 P280|P302+P335+P334 P370+P378|P402+P404|P501
구분 3|경고|H261|GHS02|P231+P232 P280|P370+P378|P402+P404|P501
산화성 액체#물리#oliq
구분 1|위험|H271|GHS03|P210 P220 P280 P283|P306+P360 P371+P380+P375 P370+P378|P420|P501
구분 2|위험|H272|GHS03|P210 P220 P280|P370+P378||P501
구분 3|경고|H272|GHS03|P210 P220 P280|P370+P378||P501
산화성 고체#물리#osol
구분 1|위험|H271|GHS03|P210 P220 P280 P283|P306+P360 P371+P380+P375 P370+P378|P420|P501
구분 2|위험|H272|GHS03|P210 P220 P280|P370+P378||P501
구분 3|경고|H272|GHS03|P210 P220 P280|P370+P378||P501
유기과산화물#물리#orgp
형식 A|위험|H240|GHS01|P210 P234 P235 P240 P280|P370+P372+P380+P373|P403 P410 P411 P420|P501
형식 B|위험|H241|GHS01 GHS02|P210 P234 P235 P240 P280|P370+P380+P375[+P378]|P403 P410 P411 P420|P501
형식 C 및 D|위험|H242|GHS02|P210 P234 P235 P240 P280|P370+P378|P403 P410 P411 P420|P501
형식 E 및 F|경고|H242|GHS02|P210 P234 P235 P240 P280|P370+P378|P403 P410 P411 P420|P501
금속 부식성 물질#물리#metal
구분 1|경고|H290|GHS05|P234|P390|P406|
급성 독성(경구)#건강#oral
구분 1|위험|H300|GHS06|P264 P270|P301+P310 P321 P330|P405|P501
구분 2|위험|H300|GHS06|P264 P270|P301+P310 P321 P330|P405|P501
구분 3|위험|H301|GHS06|P264 P270|P301+P310 P321 P330|P405|P501
구분 4|경고|H302|GHS07|P264 P270|P301+P312 P330||P501
급성 독성(경피)#건강#derm
구분 1|위험|H310|GHS06|P262 P264 P270 P280|P302+P352 P310 P321 P361+P364|P405|P501
구분 2|위험|H310|GHS06|P262 P264 P270 P280|P302+P352 P310 P321 P361+P364|P405|P501
구분 3|위험|H311|GHS06|P280|P302+P352 P312 P321 P361+P364|P405|P501
구분 4|경고|H312|GHS07|P280|P302+P352 P312 P321 P362+P364||P501
급성 독성(흡입)#건강#inha
구분 1|위험|H330|GHS06|P260 P271 P284|P304+P340 P310 P320|P403+P233 P405|P501
구분 2|위험|H330|GHS06|P260 P271 P284|P304+P340 P310 P320|P403+P233 P405|P501
구분 3|위험|H331|GHS06|P261 P271|P304+P340 P311 P321|P403+P233 P405|P501
구분 4|경고|H332|GHS07|P261 P271|P304+P340 P312||
피부 부식성/피부 자극성#건강#skin
구분 1|위험|H314|GHS05|P260 P264 P280|P301+P330+P331 P303+P361+P353 P363 P304+P340 P310 P321 P305+P351+P338|P405|P501
구분 2|경고|H315|GHS07|P264 P280|P302+P352 P321 P332+P313 P362+P364||
심한 눈 손상성/눈 자극성#건강#eye
구분 1|위험|H318|GHS05|P280|P305+P351+P338 P310||
구분 2A|경고|H319|GHS07|P264 P280|P305+P351+P338 P337+P313||
구분 2B|경고|H320||P264|P305+P351+P338 P337+P313||
호흡기 과민성#건강#resp
구분 1|위험|H334|GHS08|P261 P284|P304+P340 P342+P311||P501
피부 과민성#건강#sens
구분 1|경고|H317|GHS07|P261 P272 P280|P302+P352 P333+P313 P321 P362+P364||P501
생식세포 변이원성#건강#muta
구분 1A|위험|H340|GHS08|P201 P202 P280|P308+P313|P405|P501
구분 1B|위험|H340|GHS08|P201 P202 P280|P308+P313|P405|P501
구분 2|경고|H341|GHS08|P201 P202 P280|P308+P313|P405|P501
발암성#건강#carc
구분 1A|위험|H350|GHS08|P201 P202 P280|P308+P313|P405|P501
구분 1B|위험|H350|GHS08|P201 P202 P280|P308+P313|P405|P501
구분 2|경고|H351|GHS08|P201 P202 P280|P308+P313|P405|P501
생식독성#건강#repr
구분 1A|위험|H360|GHS08|P201 P202 P280|P308+P313|P405|P501
구분 1B|위험|H360|GHS08|P201 P202 P280|P308+P313|P405|P501
구분 2|경고|H361|GHS08|P201 P202 P280|P308+P313|P405|P501
수유독성||H362||P201 P260 P263 P264 P270|P308+P313||
특정표적장기 독성(1회 노출)#건강#once
구분 1|위험|H370|GHS08|P260 P264 P270|P308+P311 P321|P405|P501
구분 2|경고|H371|GHS08|P260 P264 P270|P308+P311|P405|P501
구분 3(호흡기 자극)|경고|H335|GHS07|P261 P271|P304+P340 P312|P403+P233 P405|P501
구분 3(마취 영향)|경고|H336|GHS07|P261 P271|P304+P340 P312|P403+P233 P405|P501
특정표적장기 독성(반복 노출)#건강#many
구분 1|위험|H372|GHS08|P260 P264 P270|P314||P501
구분 2|경고|H373|GHS08|P260|P314||P501
흡인 유해성#건강#aspi
구분 1|위험|H304|GHS08||P301+P310 P331|P405|P501
구분 2|경고|H305|GHS08||P301+P310 P331|P405|P501
수생환경 유해성#환경#aqua
급성 1|경고|H400|GHS09|P273|P391||P501
만성 1|경고|H410|GHS09|P273|P391||P501
만성 2||H411|GHS09|P273|P391||P501
만성 3||H412||P273|||P501
만성 4||H413||P273|||P501
오존층 유해성#환경#ozon
구분 1|경고|H420|GHS07||||P502
`;
const w = s => (s || '').trim().split(/\s+/).filter(Boolean);
const CLASS = (() => { const out = []; for (const l of T.trim().split('\n')) { if (l.includes('#')) { const [ko, part, id] = l.split('#'); out.push({ id, ko, part, cats: [] }); continue; } const [cat, sig, h, pic, a, b, c, d] = l.split('|'); out.at(-1).cats.push({ cat, sig, h: w(h), pic: w(pic), p: [w(a), w(b), w(c), w(d)] }); } return out; })();
const PTYPE = ['예방', '대응', '저장', '폐기'];
const at = (id, i) => { const c = CLASS.find(c => c.id === id); return { c, k: c.cats[i], id: `${id}:${i}` }; };
/** 분류 이름표 "fliq:1" 을 푼다 */
const catOf = key => { const [id, i] = String(key).split(':'), c = CLASS.find(c => c.id === id), k = c?.cats[+i]; return k ? { c, k, id: key } : null; };
const catName = key => { const x = catOf(key); return x ? `${x.c.ko} ${x.k.cat}` : ''; };
// H 코드 하나가 여러 구분에 쓰일 때 먼저 고르는 자리. 나머지는 화면에서 바꾼다
const FIRST = { H280: 'pgas:0', H300: 'oral:1', H310: 'derm:1', H330: 'inha:1', H340: 'muta:1', H350: 'carc:1', H360: 'repr:1', H228: 'fsol:0', H240: 'self:0', H241: 'self:1', H242: 'orgp:2', H250: 'pyl:0', H261: 'water:1', H271: 'oliq:0', H272: 'oliq:1', H229: 'aero:2' };
const byH = h => { if (FIRST[h]) return FIRST[h]; for (const c of CLASS) { const i = c.cats.findIndex(k => k.h[0] === h); if (i >= 0) return `${c.id}:${i}`; } return ''; };
/** 상태에 맞춰 H 코드를 분류로 바꾼다. state: 액체 고체 가스 */
function fromH(hs, state = '') {
  const L = [...new Set(hs)], out = []; for (const h of L) { let k = byH(h); if (!k) continue; if (state === '고체') k = { 'pyl:0': 'pys:0', 'oliq:0': 'osol:0', 'oliq:1': 'osol:1' }[k] || k; if (h === 'H229' && (L.includes('H222') || L.includes('H223'))) continue; out.push(k); }
  return tidy(out);
}
// 같은 종류에서는 더 센 구분만 남기고, 부식성이 있으면 피부·눈 자극과 눈 손상을 뺀다(제6조의2제4항 단서: 중복되는 문구 생략)
const ONE = new Set(['fgas', 'aero', 'fliq', 'fsol', 'oral', 'derm', 'inha', 'skin', 'eye', 'muta', 'carc', 'many', 'aspi']);
function tidy(keys) {
  const best = new Map(), out = []; for (const k of [...new Set(keys)]) { const [id, i] = k.split(':'); if (!catOf(k)) continue; if (ONE.has(id)) { if (!best.has(id) || +i < best.get(id)) best.set(id, +i); } else out.push(k); }
  for (const [id, i] of best) out.push(`${id}:${i}`);
  const rep = out.filter(k => /^repr:[012]$/.test(k)).sort(); let L = out.filter(k => !/^repr:[012]$/.test(k) || k === rep[0]); if (L.includes('skin:0')) L = L.filter(k => !k.startsWith('eye:'));
  if (L.includes('once:0')) L = L.filter(k => k !== 'once:1'); const chr = L.filter(k => /^aqua:[1234]$/.test(k)).sort(); L = L.filter(k => !/^aqua:[1234]$/.test(k) || k === chr[0]);
  const ord = k => { const [id, i] = k.split(':'); return CLASS.findIndex(c => c.id === id) * 10 + +i; }; return L.sort((a, b) => ord(a) - ord(b));
}
// ── 예방조치 문구의 빈 자리를 채운다
const FORM = { 액체: '미스트/증기/스프레이', 고체: '분진/흄', 가스: '가스' };
function fill(code, text, { state = '', ext = '' } = {}) {
  const f = FORM[state]; let s = text;
  if (/P26[01]/.test(code) && f) s = s.replace('분진/흄/가스/미스트/증기/스프레이', f);
  s = s.replace('안면보호구를(을)', '안면보호구를').replace(/(가스|스프레이|흄)를\(을\)/, '$1를').replace('흄를', '흄을').replace('다량의 물/…(으)로', '다량의 물로').replace('의료기관/의사/…의', '의료기관/의사의').replace('취급 후에는 …을(를)', '취급 후에는 손을').replace('방폭형 [전기/환기/조명/…]설비', '방폭형 전기/환기/조명 설비').replace('연마/충격/마찰/…을(를) 가하지', '연마/충격/마찰을 가하지').replace('불활성 기체/… 하에서', '불활성 기체 하에서')
    .replace('불을 끄기 위해 …을(를) 사용하시오', ext ? `불을 끄기 위해 ${ext} 사용하시오` : '물질안전보건자료에 적힌 소화제로 불을 끄시오').replace('긴급히 …처치를 하시오', '물질안전보건자료의 응급조치 요령에 따라 긴급히 처치하시오').replace('…처치를 하시오', '물질안전보건자료의 응급조치 요령에 따라 처치하시오')
    .replace('…(으)로 젖은 상태를', '물질안전보건자료에 적힌 물질로 젖은 상태를').replace('…℃를 넘지', '물질안전보건자료에 적힌 온도를 넘지').replace('…㎏ 이상으로 보관 시 ', '').replace('[환기가 잘 되지 않는 경우] ', '환기가 잘 되지 않으면 ').replace('시오[또는 젖은 붕대로 감싸시오]', '거나 젖은 붕대로 감싸시오').replace('담그거나', '담그거나').replace('씻으시오[또는 샤워하시오]', '씻거나 샤워하시오').replace(/ ?\[(불을 끄기.*?|물질안전보건자료에 적힌 소화제로.*?)\]/, ' $1');
  s = s.replace('담그거나 젖은', '담그거나 젖은').replace('물에 담그시오', '물에 담그시오'); return /[.\]]$/.test(s) ? s : s + '.';
}
const fillH = t => t.replace(/\(주\d\)/g, '');
// ── 예방조치 문구에서 겹치는 것을 줄인다. 왼쪽이 있으면 오른쪽을 뺀다(제6조의2제5항제1호)
const OVER = [['P260', 'P261'], ['P301+P310', 'P310 P301+P312 P311 P312'], ['P310', 'P311 P312 P314 P313'], ['P311', 'P312 P314'], ['P301+P330+P331', 'P330 P331'], ['P303+P361+P353', 'P302+P352 P361+P364 P362+P364'], ['P361+P364', 'P362+P364 P363'], ['P362+P364', 'P363'], ['P308+P311', 'P308+P313'], ['P403+P235', 'P403'], ['P403+P233', 'P403 P233'], ['P410+P403', 'P403'], ['P320', 'P321'], ['P370+P380+P375[+P378]', 'P370+P378'], ['P201', 'P202']];
// 여섯 개만 적을 때 먼저 남기는 차례. 앞이 먼저다
const PRI = 'P280 P210 P260 P201 P261 P220 P223 P222 P231+P232 P244 P271 P284 P262 P273 P211 P250 P282 P234 P240 P243 P242 P241 P233 P235 P251 P230 P283 P202 P264 P270 P272 P263 | P301+P330+P331 P305+P351+P338 P304+P340 P301+P310 P303+P361+P353 P302+P352 P308+P313 P308+P311 P342+P311 P310 P331 P302+P335+P334 P302+P334 P336+P315 P370+P372+P380+P373 P370+P380+P375[+P378] P371+P380+P375 P370+P376 P377 P370+P378 P381 P391 P390 P314 P311 P312 P301+P312 P333+P313 P337+P313 P332+P313 P330 P306+P360 P370+P380+P375 P361+P364 P362+P364 P363 P320 P321 | P403+P235 P403+P233 P410+P403 P405 P410+P412 P403 P402+P404 P406 P420 P411 P410 P407 P413 P401 | P501 P502'.split(' | ').map(w);
/** P 코드 목록을 예방, 대응, 저장, 폐기로 나눈다. 고시에 없는 조합은 하나씩 풀고, 그래도 없으면 버린다 */
function group(codes, PH) { const o = [[], [], [], []], seen = new Set(); for (const c of codes) for (const k of PH[c] ? [c] : c.split('+')) { const i = +k[1] - 2; if (k !== c && /^P(30[1-8]|33[237]|342|37[01])$/.test(k)) continue; if (!PH[k] || i < 0 || i > 3 || seen.has(k)) continue; seen.add(k); o[i].push(k); } return o.map((S, i) => S.sort((a, b) => (PRI[i].indexOf(a) + 1 || 99) - (PRI[i].indexOf(b) + 1 || 99))); }
/** 분류 목록 → 표지에 적을 것. pics 는 그림문자 우선순위를 적용한 뒤, four 는 5개 이상일 때 고른 네 개 */
function label(keys, PH, opt = {}) {
  const L = tidy(keys).map(catOf), has = id => L.some(x => x.c.id === id), on = f => L.some(f), raw = new Set(L.flatMap(x => x.k.pic)), why = [];
  let pics = [...raw].sort();
  // 제6조의2제2항 1~3호. 감탄부호가 다른 까닭으로도 붙으면(마취 영향, 호흡기 자극, 오존층, 급성 독성 구분 4) 2호와 3호로는 빼지 않는다
  const ex = L.filter(x => x.k.pic.includes('GHS07')).map(x => x.id), irr = ex.filter(k => /^(skin:1|eye:1)$/.test(k)), sen = ex.filter(k => /^(skin:1|eye:1|sens:0)$/.test(k));
  if (raw.has('GHS06') && raw.has('GHS07')) { pics = pics.filter(p => p !== 'GHS07'); why.push('해골 그림문자가 있어 감탄부호를 뺐습니다(제6조의2제2항제1호)'); }
  else if (raw.has('GHS07') && on(x => x.id === 'skin:0' || x.id === 'eye:0') && irr.length === ex.length) { pics = pics.filter(p => p !== 'GHS07'); why.push('부식성 그림문자가 있어 피부·눈 자극성의 감탄부호를 뺐습니다(제2호)'); }
  else if (raw.has('GHS07') && has('resp') && sen.length === ex.length) { pics = pics.filter(p => p !== 'GHS07'); why.push('호흡기 과민성 그림문자가 있어 감탄부호를 뺐습니다(제3호)'); }
  const PO = ['GHS06', 'GHS05', 'GHS08', 'GHS02', 'GHS01', 'GHS03', 'GHS07', 'GHS09', 'GHS04'], four = pics.length > 4 ? PO.filter(p => pics.includes(p)).slice(0, 4).sort() : pics;
  const sig = on(x => x.k.sig === '위험') ? '위험' : on(x => x.k.sig === '경고') ? '경고' : '';
  const h = [...new Set(L.flatMap(x => x.k.h))].sort(), p = [0, 1, 2, 3].map(i => { let S = [...new Set(L.flatMap(x => x.k.p[i]))]; return S; }), all = new Set(p.flat());
  for (const [a, b] of OVER) if (all.has(a)) for (const x of w(b)) all.delete(x); let pp = p.map((S, i) => S.filter(x => all.has(x)).sort((a, b) => PRI[i].indexOf(a) - PRI[i].indexOf(b)));
  if (opt.codes?.length) pp = group(opt.codes, PH); // MSDS 2번 항목에 적힌 예방조치 문구가 있으면 그것을 쓴다
  // 여섯 개 고르기: 종류마다 하나씩 넣고 남는 자리는 대응, 예방 차례로 채운다
  const total = pp.reduce((n, S) => n + S.length, 0), take = [0, 0, 0, 0]; if (total > 6) { let left = 6; pp.forEach((S, i) => { if (S.length) { take[i] = 1; left--; } }); for (const i of [0, 1, 0, 1, 1, 0, 2, 0, 1, 2]) { if (!left) break; if (take[i] < pp[i].length) { take[i]++; left--; } } } else pp.forEach((S, i) => take[i] = S.length);
  // 한 칸 안에서 되풀이되는 문장은 한 번만 적는다(제6조의2제5항제1호). "환기가 잘 되는 곳에 보관하시오"처럼
  const say = S => { const seen = new Set(); return S.map(c => [c, fill(c, PH[c] || '', opt).split('. ').map((x, i, a) => i < a.length - 1 ? x + '.' : x).filter(x => x.includes(':') || !seen.has(x) && seen.add(x)).join(' ')]).filter(x => x[1]); };
  return { keys: L.map(x => x.id), sig, pics, four, why, h: h.map(c => [c, fillH(PH[c] || '')]), p: pp.map(say), six: pp.map((S, i) => say(S.slice(0, take[i]))), cut: total > 6, total };
}
// ── 유해·위험 문구를 비슷한 것끼리 묶는다(제6조의2제4항 단서). 급성 독성만 묶는다
function joinH(h, PH) { const S = h.map(x => x[0]), out = []; let L = [...h]; for (const g of [['H300', 'H310', 'H330'], ['H301', 'H311', 'H331'], ['H302', 'H312', 'H332']]) { const on = g.filter(c => S.includes(c)); if (on.length > 1) { const k = on.join('+'); out.push([k, PH[k]]); L = L.filter(x => !on.includes(x[0])); } } return [...L, ...out].sort((a, b) => a[0] < b[0] ? -1 : 1); }
// 해가 큰 것부터 늘어놓는다. 요약과 교육 자료에서 몇 가지만 적을 때 쓴다
const SEV = w('H330 H310 H300 H350 H340 H360 H200 H201 H202 H203 H205 H240 H241 H250 H260 H271 H220 H232 H224 H222 H314 H318 H334 H370 H372 H331 H311 H301 H304 H225 H270 H272 H261 H242 H251 H228 H204 H351 H341 H361 H362 H371 H373 H317 H221 H223 H226 H252 H280 H281 H302 H312 H332 H315 H319 H335 H336 H305 H320 H227 H229 H290 H400 H410 H411 H412 H413 H420');
const sever = H => { const r = k => Math.min(...k.split('+').map(c => SEV.indexOf(c) + 1 || 99)); return [...H].sort((a, b) => r(a[0]) - r(b[0])); };
// ── 표지 규격(별표 3)
const SIZE = [[500, 450, '500ℓ 이상'], [200, 300, '200ℓ 이상 500ℓ 미만'], [50, 180, '50ℓ 이상 200ℓ 미만'], [5, 90, '5ℓ 이상 50ℓ 미만']];
/** 용량(ℓ)과 5ℓ 미만 용기의 옆면적(㎠) → 표지에 필요한 넓이(㎠)와 그림문자 하나의 넓이(㎠) */
function sizeOf(liter, side = 0) { const r = SIZE.find(x => liter >= x[0]), a = r ? r[1] : side > 0 ? side * .05 : null; return { area: a, pic: a === null ? .5 : Math.max(.5, a / 40), small: liter <= .1, t: r ? r[2] : '5ℓ 미만' }; }
// ── MSDS 글을 붙여 넣으면 코드와 CAS 번호를 찾는다
const CASRE = /(?<!\d)(\d{2,7})\s*[-‐‑‒–—−]\s*(\d{2})\s*[-‐‑‒–—−]\s*(\d)(?!\d)/g;
const okCas = c => { const d = c.replace(/-/g, ''), k = +d.at(-1); let s = 0; for (let i = 0; i < d.length - 1; i++) s += +d[d.length - 2 - i] * (i + 1); return s % 10 === k; };
function readMsds(text) {
  const t = String(text || '').normalize('NFKC'), h = [...new Set([...t.matchAll(/H\s?([2-4]\d{2})(?!\d)/g)].map(m => 'H' + m[1]))], cas = [], seen = new Set();
  for (const line of t.split(/\r?\n/)) { const ms = [...line.matchAll(CASRE)]; ms.forEach((m, i) => { const c = `${m[1]}-${m[2]}-${m[3]}`; if (!okCas(c) || seen.has(c)) return; seen.add(c); const rest = line.slice(m.index + m[0].length, ms[i + 1]?.index), q = rest.match(/([<>≤≥=~]?\s*\d+(?:\.\d+)?\s*(?:%|퍼센트)?\s*(?:[-~∼–]|이상|초과)?\s*(?:[<≤]?\s*\d+(?:\.\d+)?)?\s*(?:%|퍼센트|미만|이하)?)/); cas.push({ cas: c, pct: (q?.[1] || '').replace(/퍼센트/g, '%').replace(/\s+/g, ' ').trim(), before: line.slice(ms[i - 1] ? ms[i - 1].index + ms[i - 1][0].length : 0, m.index).replace(/\s+/g, ' ').trim() }); }); }
  const p = [...new Set([...t.matchAll(/P\s?([2-5]\d{2})(?:\s*\+\s*P\s?([2-5]\d{2}))?(?:\s*\+\s*P\s?([2-5]\d{2}))?(?:\s*\+\s*P\s?([2-5]\d{2}))?(?!\d)/g)].map(m => m.slice(1).filter(Boolean).map(x => 'P' + x).join('+')))];
  const sig = /신\s*호\s*어[^가-힣A-Za-z]{0,6}(위험|경고)/.exec(t)?.[1] || '', cat = []; // 코드가 없는 글에서는 분류 이름과 구분을 읽는다
  if (!h.length) for (const c of CLASS) { const nm = c.ko.replace(/[()/\s]/g, ''), flat = t.replace(/[()/\s:,·ㆍ-]/g, ''); const i = flat.indexOf(nm); if (i < 0) continue; const m = flat.slice(i + nm.length, i + nm.length + 14).match(/^구분?(1A|1B|1C|2A|2B|[1-5])/); if (m) { const want = m[1], ex = c.cats.findIndex(k => k.cat.replace(/[^0-9AB]/g, '') === want), j = ex >= 0 ? ex : c.cats.findIndex(k => k.cat.replace(/[^0-9]/g, '') === want.replace(/[^0-9]/g, '')); if (j >= 0) cat.push(`${c.id}:${j}`); } }
  const g = !h.length && /고압\s*가스[^가-힣]{0,6}(?:구분)?[^가-힣]{0,6}(압축|냉동\s*액화|액화|용해)\s*가스/.exec(t); if (g) cat.push('pgas:' + ['압축', '액화', '냉동액화', '용해'].indexOf(g[1].replace(/\s/g, ''))); // 고압가스는 구분 번호 대신 상태로 적는다
  return { h, p, cas, sig, cat, ...headOf(t) };
}
// 1항과 16항에서 제품명, 회사, 전화, 고친 날을 읽는다. 값이 같은 줄이나 다음 줄에 있다
const HEADS = [['t', /(?:^|\n)[\s가-하.\d)○•·-]*(?:제\s*품\s*명|제품\s*식별자|제품의\s*명칭)\s*[:：]?[ \t]*/], ['maker', /(?:회\s*사\s*명|제조사|공급자\s*명|공급업체|제조자\s*명)\s*[:：]?[ \t]*/], ['addr', /(?:주\s*소)\s*[:：]?[ \t]*/], ['tel', /(?:긴급\s*(?:연락)?\s*전화\s*(?:번호)?|긴급\s*연락처)\s*[:：]?[ \t]*/]];
function headOf(t) {
  const o = {}, cut = s => s.replace(/^[\s:：|]+/, '').replace(/\s{3,}.*$/, '').replace(/\s+/g, ' ').trim().slice(0, 80); for (const [k, re] of HEADS) { const m = re.exec(t); if (!m) continue; const rest = t.slice(m.index + m[0].length).split('\n'); const v = cut(rest[0]) || cut(rest.find(x => x.trim()) || ''); if (v && !/^[가-하]\.|^\d+\.|^(제품의|권고|사용상|공급자|제조자|주소|회사명)/.test(v)) o[k] = v; }
  const r = /(?:최종\s*)?개정\s*(?:일자|일|날짜)[^\d]{0,14}(20\d{2})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})/.exec(t) || /최초\s*작성\s*일자?[^\d]{0,8}(20\d{2})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})/.exec(t); if (r) o.rev = `${r[1]}-${r[2].padStart(2, '0')}-${r[3].padStart(2, '0')}`; return o;
}

return { CLASS, PTYPE, SIZE, byH, catName, catOf, fill, fillH, fromH, group, headOf, joinH, label, okCas, readMsds, sever, sizeOf, tidy };
})();
const $pict = (() => {

// GHS 그림문자 아홉 가지. 고시 제8조: 바탕은 흰색, 그림은 검은색, 테두리는 빨간색
// 200x200 칸에 한가운데가 (100,100)인 마름모로 그린다. u() 는 격자에서 읽은 자리를 이 칸으로 옮긴다
const r1 = v => Math.round(v * 10) / 10, X = x => r1(100 + (x - 95.6) * 1.0146), Y = y => r1(100 + (y - 104) * 1.0146);
const pts = s => s.trim().split(/\s+/).map(p => p.split(',').map(Number));
const u = s => 'M' + pts(s).map(([x, y]) => X(x) + ' ' + Y(y)).join('L') + 'Z';              // 격자 자리
const q = s => 'M' + pts(s).map(([x, y]) => r1(x) + ' ' + r1(y)).join('L') + 'Z';            // 칸 자리
const p = d => `<path d="${d}"/>`;

const FLAME = u(`95.6,47 97.2,55.3 102.4,65 105.9,74.7 106.5,79.2 105.6,84.2 108.2,83.2 110.7,80.8 112.4,74.9 113.2,66.5 116.7,73.2 117.5,80.3 117.4,87.6 115.3,93
 120.9,90.6 125.4,82.6 128,88.4 126.3,96 123.6,103.1 128.9,102.4 130.7,97.4 130.6,110 127.6,122.6 118.7,131.4 104.1,133.7
 112.9,125.6 115.6,117.4 113.4,111 113.2,104 111.5,107.7 107.4,110.8 104,114.2 104,103.6 102.3,97 99.1,92 95.6,88.6 95.6,95.4 92.3,105 92.6,114 87.6,110 85.6,107.6 84.1,104 83.6,109.4 80.6,115.6 80.8,121.6 85.6,128.4 95.4,133.8
 85.2,132.9 74.2,128.4 66.2,120.4 63.1,109.5 60.9,101.6 60.2,96.7 63.1,99.6 65.3,102.5 68.6,105 74.3,105.9 72,100.7 70.2,96 69.6,91 69.5,85.8 68.8,78.3 72.3,81.9 76.4,87.8 79.3,89.6 78,85.4 78.1,80 78.7,74 79.6,69.9 78.7,65.6 82.1,66.4 84.2,68.6 85.6,72.5 86.4,77.2 88.9,82.2 91.1,77.2 92.2,72.6 93,65.5 93,56 93.9,52.2`);

const CROWN = u(`95.6,33.8 97.6,41.9 100.5,49.5 102.5,55.6 102.5,64.4 106.3,62.4 108.3,58.7 109.2,54 109.2,51.6 114.2,62.5 114.2,68 113.3,73.2 117,71.5 119,69.4 120.1,66.3 122.1,73.5 120.1,80 119.2,84.9 122.9,83.2 125.7,78
 128.5,89.9 128.5,100.1 125.7,109.4 120.4,117 118,112 120.4,104.3 120.9,98 120.9,91.2 115,95.8 113.4,98.4 111.6,95.3 109.2,79.5 102.4,91.4 99.5,81.5 98.5,75.3 93.8,69.8 93.6,75.3 89.9,82.8 89.9,90 87.4,90.6 84.8,84 82.9,75.6 81.8,82.3 80,88.8 81.6,94.4 76.8,92.8 74.8,91.7 71.3,88.2
 72,92 73.2,97.5 73.2,106 73.8,113 71.2,117.4 66,106 64.2,97.5 64.2,86 63.3,77.2 67.4,80.2 72,83 71.1,78 71.1,68.3 70.1,62.4 73.7,66.7 75.9,70.2 79.9,72.2 78.9,63.6 79.7,57.7 81.8,53.7 80.9,50 85.1,55.2 85.8,57.7 87,60 89.7,63.3 91.8,58 93.5,49.5 93.5,43.2`);

// 폭탄: 격자 1.448배 자리에서 읽었다
const b = s => 'M' + pts(s).map(([x, y]) => X(95.6 + (x - 66) * 1.448) + ' ' + Y(8.4 + (y - 36.6) * 1.448)).join('L') + 'Z';
const RAY = ['71.9,67.2 73.7,68 64.2,95.4 62.1,94.4', '66.9,76 67.9,76.6 62.6,94', '71.5,80.2 72.5,81 64.3,95.8', '84.6,75.7 85.5,76.6 62.6,101', '85.5,84.9 85.5,86.8 65,99.9', '101.2,91.2 101.7,92.3 64.4,101.3', '106.3,95.2 106.3,96.6 66,102.4', '78.6,93.8 78.9,95 65,100.2', '100.8,104.6 101.4,105.3 66.7,103.9', '82,107 81.6,109.2 66.9,105.2', '76.2,111.4 76.5,112.6 66.6,106.4', '77,114.6 76.4,115.5 66.3,107', '73.8,113.7 73.4,114.7 65.8,107.4',
  '33.4,102.1 33.6,102.9 53.8,103.6', '44.3,100.5 44,101.3 55.3,102.6', '47.7,98.4 47.9,99.2 54.5,102.2', '49.3,97.1 49.5,98 55.5,102', '30,107.1 30,107.9 52.6,105', '33.4,109.4 33,110.3 52.6,105.5', '46.4,107.4 46.2,108.1 53,105.6', '42.7,111.6 42.4,112.5 53.2,106.1', '41.6,117.1 42.8,118.4 54.5,107.5'];
const BIT = ['62.2,78.5 63.7,78.6 64.3,77.4 65.1,77.4 65.8,79.7 63.7,82.4 63.3,80.7 62.2,80.5', '71.7,83.9 72.6,84.3 73,83.8 73.3,85.3 72.2,87.2 71.2,86.1', '90.3,86.3 92.8,85.7 94,82.9 95.7,85.3 95.7,88.8 93.4,87.5 90.5,88.5', '82.1,92.2 83.4,90.9 85.9,93.4 82.3,93', '67,94.8 69,92.8 71.6,92.7 73.5,90.9 71.8,94.2 69.6,95.7 68.6,94.6', '77.1,102.1 77.8,101.6 79.8,100.6 84.6,102.6 83,104.5 79.8,104 77.9,104.2', '70.5,107.5 72,107 75.4,107.7 76.8,108.4 76.6,109.9 72.8,109.2 70.5,108.5',
  '43,103.6 44,102.4 45.3,102.7 47.2,103.2 47.1,104 45.5,105.3 43.4,104.8', '36.1,104.6 37.5,104.2 39.8,106.1 36.1,105.9', '41.7,108.7 44.1,108.5 44.1,109.7 42.9,109.8', '49.9,111.5 51.4,110.6 53,111.6 52.3,112.8 50.6,112.9', '36.6,112.3 37.5,112 39.9,112.6 38.4,114 37.8,115.5 36.5,113.9'];
const BOMB = p(`M80.1 97.1A12.6 12.6 0 0 1 101.2 91.5L96.6 91.6L95.9 93.7L92.5 93.4L93.5 96.2L90.9 99.4L86.2 97L81.5 97.3Z`) + p(`M79.5 101L84.8 102.4L88.3 99.4L93.4 103.7L97 101V98.8L99.4 101L102 102.4A12.6 12.6 0 0 1 79.5 101Z`);

// 부식: 왼쪽 반을 그리고 시험관만 뒤집어 쓴다
const TUBE = `<path d="${'M' + X(58.4) + ' ' + Y(67.4) + 'L' + X(61.8) + ' ' + Y(70.1) + 'L' + X(88.6) + ' ' + Y(66.1) + 'A4.9 4.9 0 0 1 ' + X(90.2) + ' ' + Y(75.5) + 'L' + X(64) + ' ' + Y(79.9) + 'Q' + X(62.2) + ' ' + Y(80.3) + ' ' + X(62.6) + ' ' + Y(82) + 'Q' + X(64.6) + ' ' + Y(87.6) + ' ' + X(60.8) + ' ' + Y(88.2) + 'Q' + X(57) + ' ' + Y(87.6) + ' ' + X(59.4) + ' ' + Y(82) + 'Q' + X(60.2) + ' ' + Y(80) + ' ' + X(60) + ' ' + Y(78) + 'Z'}"/><path fill="#fff" d="${'M' + X(61.2) + ' ' + Y(72.4) + 'L' + X(88.6) + ' ' + Y(68.3) + 'A2.7 2.7 0 0 1 ' + X(89.4) + ' ' + Y(73.6) + 'L' + X(61.8) + ' ' + Y(76) + 'Z'}"/><path d="${'M' + X(60.3) + ' ' + Y(87.6) + 'Q' + X(60.8) + ' ' + Y(92) + ' ' + X(62.2) + ' ' + Y(95) + 'A2.5 2.9 0 1 1 ' + X(57.9) + ' ' + Y(95) + 'Q' + X(59.6) + ' ' + Y(92) + ' ' + X(60.3) + ' ' + Y(87.6) + 'Z'}"/>`;
const wave = (x, y, s, k = 1) => `<path d="M${r1(x)} ${r1(y)}q${r1(2.4 * s * k)} ${r1(2.2 * k)} ${r1(1.9 * s * k)} ${r1(4.4 * k)}q${r1(-.6 * s * k)} ${r1(2.6 * k)} ${r1(1.8 * s * k)} ${r1(4 * k)}q${r1(1.6 * s * k)} ${r1(1.6 * k)} ${r1(1.4 * s * k)} ${r1(3.6 * k)}q${r1(0)} ${r1(1.6 * k)} ${r1(1.8 * s * k)} ${r1(2.6 * k)}"/>`;
const ACID = TUBE + `<g transform="translate(200.4 -1.2) scale(-1 1)">${TUBE}</g>` +
  p(`M36.2 100.4L${X(54)} ${Y(104.7)}Q${X(55.4)} ${Y(107.6)} ${X(60.3)} ${Y(107.7)}Q${X(65)} ${Y(107.6)} ${X(66.4)} ${Y(104.9)}L90.1 101.2L90 110.9L36.1 110.1Z`) +
  `<g fill="none" stroke="#111" stroke-width="2.3">${wave(52, 85.6, 1)}${wave(57.4, 89.4, 1, .78)}${wave(75.6, 85.2, -1)}${wave(70.4, 88.2, -1, .8)}${wave(122.6, 78.6, 1, .8)}${wave(127.6, 76.6, 1, .84)}${wave(149.6, 75.6, -1, .84)}${wave(144.6, 78.4, -1, .8)}</g>` +
  `<g fill="none" stroke="#111" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M151 95.6L143 92.6Q138 90.8 133.6 92.8Q129.4 94.6 124.2 93.4Q120.4 92.8 120.6 95.2Q121 97.6 126.6 98.4"/><path d="M126.6 98.4L116.4 97.8Q113.4 97.9 113.4 99.9Q113.4 101.8 116.4 101.9L126 102.2"/><path d="M116.4 101.9L112.4 101.8Q109.6 102 109.6 104.1Q109.6 106.2 112.4 106.3L126 106.6"/><path d="M113.6 106.3Q111.8 106.8 112 108.6Q112.3 110.4 115 110.5L126.4 110.7"/><path d="M116.4 110.6Q115 111.6 115.8 113.2Q116.6 114.6 119.4 114.6L130.6 115.4Q138 116.8 143.4 114.6L151 111.8"/><path d="M132.8 92.9Q130.6 97 134.4 99.6Q137.2 101.4 140.4 101.8"/></g>`;

// 해골: 검은 덩어리 위에 흰 속을 덮어 테두리를 만든다
const SK = 'M100.6 47.6C92 47.6 86.6 51 82.8 55L75.6 61.8C71.6 65.6 71.8 69.6 73.4 73.8C74.6 77 76.8 79.4 78.2 81.2C77.4 85 77 88.6 79 91.4C80.8 94 84.6 95 87.4 97L87.2 104.2C87.6 111.4 95.2 116 100.6 116C106 116 113.6 111.4 114 104.2L113.8 97C116.6 95 120.4 94 122.2 91.4C124.2 88.6 123.8 85 123 81.2C124.4 79.4 126.6 77 127.8 73.8C129.4 69.6 129.6 65.6 125.6 61.8L118.4 55C114.6 51 109.2 47.6 100.6 47.6Z';
const ENDS = [[57.4, 82], [54.2, 91.2], [143.8, 82], [147, 91.2], [57.6, 126.2], [54, 117], [143.6, 126.2], [147.2, 117]];
const BONES = (w, r, c) => `<g stroke="${c}" stroke-width="${w}" fill="${c}"><path d="M58 88L143 120.4M143.2 88L58.2 120.4"/></g><g fill="${c}">${ENDS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
const KNOB = [[58.6, 87.4], [142.6, 87.4], [58.8, 121], [142.4, 121]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="#fff"/>`).join('');
const SKULL = BONES(11.6, 6.6, '#111') + BONES(5.8, 3.7, '#fff') + KNOB + `<path d="${SK}" stroke="#111" stroke-width="5.8" stroke-linejoin="round"/><path fill="#fff" d="${SK}"/>` +
  p('M83 78.4H94.4C97.8 78.4 98 81.2 97 83C95 86.4 92.2 89 89 89C84.8 89 81.6 86 80.8 81.8C80.4 79.6 81 78.4 83 78.4Z') + p('M118.2 78.4H106.8C103.4 78.4 103.2 81.2 104.2 83C106.2 86.4 109 89 112.2 89C116.4 89 119.6 86 120.4 81.8C120.8 79.6 120.2 78.4 118.2 78.4Z') +
  p('M100.6 89.6C98.6 89.6 97.4 91.4 96.8 93.8C96.2 96 95 97 94.6 98.8C94.2 101 96.2 101.8 98 101.2C99.4 100.7 101.8 100.7 103.2 101.2C105 101.8 107 101 106.6 98.8C106.2 97 105 96 104.4 93.8C103.8 91.4 102.6 89.6 100.6 89.6Z') +
  `<path fill="none" stroke="#111" stroke-width="2.7" stroke-linecap="round" d="M82 66.6C79 69.4 78.6 73 79.4 77M119.2 66.6C122.2 69.4 122.6 73 121.8 77M88.6 98.4C91.8 100 92.6 101.4 92.6 104.6C94.4 107.4 97.6 108.2 100.6 108.2C103.6 108.2 106.8 107.4 108.6 104.6C108.6 101.4 109.4 100 112.6 98.4"/>`;

// 건강 유해성: 가슴에 여섯 갈래로 갈라진 별
const ARM = [[101, 78, 0], [71, 100.4, 1], [131.4, 100.4, 2], [68.6, 137.4, 3], [133.6, 137.4, 4], [101, 168, 5]];
const star = (() => { const c = [101, 121], out = []; const A = ARM.map(([x, y]) => [Math.atan2(y - c[1], x - c[0]), Math.hypot(x - c[0], y - c[1])]).sort((a, b) => a[0] - b[0]);
  A.forEach(([t, l], i) => { const n = A[(i + 1) % A.length][0] + (i === A.length - 1 ? Math.PI * 2 : 0), m = (t + n) / 2; out.push([c[0] + Math.cos(t) * l, c[1] + Math.sin(t) * l], [c[0] + Math.cos(m) * 9.6, c[1] + Math.sin(m) * 9.6]); }); return 'M' + out.map(([x, y]) => r1(x) + ' ' + r1(y)).join('L') + 'Z'; })();
const DUST = [[92, 112, 1.9], [95.6, 107.4, 1.3], [106.4, 107.6, 1.5], [109.6, 113.2, 2], [90.6, 118.6, 1.3], [111.8, 119.4, 1.4], [92.6, 128.8, 1.9], [97.4, 133.2, 1.3], [108.6, 129.4, 1.8], [104.6, 134.4, 1.2], [84.6, 112.6, 1.3], [117.4, 112.4, 1.3], [85.4, 126.6, 1.3], [116.8, 127, 1.3], [98.8, 98.4, 1.2], [103.4, 94, 1.1], [99, 144, 1.1], [103, 150, 1.1]];
const BODY = p('M100.6 38C87.6 38 79.4 48.4 79.6 60.6C79.8 71.4 84 81.6 88.8 87.4L88.2 94.4L72 100.2C62.4 103.6 55 105.6 55 113.6V123.2L100.8 167.6L148.4 123.2V113.6C148.4 105.6 140.8 103.6 131 100.2L112.8 94.4V87.4C117.6 81.6 121.6 71.4 121.8 60.6C122 48.4 113.6 38 100.6 38Z') + `<path fill="#fff" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" d="${star}"/>` + `<g>${DUST.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;

// 환경: 마른 나무와 물고기
const TREE = u(`78.7,122 79,97.5 69.5,92.5 68,92.3 66.1,93 64.7,90.3 69,87.3 72,85.9 73.2,86.2 77.4,88.3 76.3,86 66.7,78.2 66.7,73.3 76.3,79.1 75.5,74.9 73.3,71 70.9,66.4 73.9,64.1 77.8,70 78.6,67.4 82.8,66.4 81.7,72 81.7,76.5 83,81 85.1,88.2 87.6,84.6 87.6,81 87,70 86.9,67.8 90.7,67.8 91.7,75.5 99.9,66.1 99.9,71.8 94.5,79 92.8,82.6 93.1,85 92.7,87.8 94,87.4 98,87 100,85.5 104.8,80.5 107.3,82.3 100.5,93 98,93.3 96.5,93.9 90.7,100.6 90.7,122`);
const FISH = 'M101.6 117.4C105.4 107.4 112.4 98.4 121.6 95.6C126.4 94.2 131.4 94 135.4 95.2C135.4 101.6 132.6 108 126 112.6C120 116.6 111.4 117.2 104.6 119.6Z';
const ENVI = p(TREE) + p(`M67.8 98H${X(110.8)}V101.8H67.8Z`) + p(q('67.6,126 74.4,123.4 81.4,121.6 84.6,118.6 79.6,114.2 84,112.6 88,115.6 95.4,114 96.6,118.4 104.4,119 116.4,112.8 125.4,114.4 133.6,111.6 130.4,117.4 136.4,120.8 136.8,130.2 67.6,129.6')) +
  `<path fill="#fff" stroke="#111" stroke-width="2.5" stroke-linejoin="round" d="${FISH}"/>` + p('M97.6 114.6L107.4 111.8L103.4 121.6Z') + `<circle cx="129" cy="99.4" r="1.5"/>` + `<path fill="none" stroke="#111" stroke-width="1.5" stroke-linecap="round" d="M122.8 98.4Q125.4 102.4 124 107.4M114.4 104.4L120 101.4M112.6 109.4L119 105.8"/>`;

const SYM = {
  GHS01: BOMB + RAY.map(s => p(b(s))).join('') + BIT.map(s => p(b(s))).join(''),
  GHS02: p(FLAME) + '<path d="M72.4 136.4H130.8V142.6H72.4Z"/>',
  GHS03: p(CROWN) + '<path fill-rule="evenodd" d="M100.4 82.6A25.4 25.4 0 1 1 100.3 82.6ZM100.4 89.9A18.1 18.1 0 1 0 100.5 89.9Z"/><path d="M75.4 133.4H128V141H75.4Z"/>',
  GHS04: '<g transform="rotate(-15.4 100 100)"><path d="M61.4 87.6H121.6Q126.6 87.6 129 92Q130.6 94.6 133.6 94.6H146.4Q150.4 94.6 150.4 98.4T146.4 102.2H133.6Q130.6 102.2 129 104.8Q126.6 109.4 121.6 109.4H61.4Q52.6 109.4 52.6 98.5T61.4 87.6Z"/></g>',
  GHS05: ACID, GHS06: SKULL,
  GHS07: '<path d="M100 49.6C108.6 49.6 114.6 52.8 114.2 58.8L107.4 106Q106.4 112.2 100 112.2T92.6 106L85.8 58.8C85.4 52.8 91.4 49.6 100 49.6Z"/><circle cx="100" cy="129.8" r="11"/>',
  GHS08: BODY, GHS09: ENVI,
};
const PICNAME = { GHS01: '폭발하는 폭탄', GHS02: '불꽃', GHS03: '원 위의 불꽃', GHS04: '가스실린더', GHS05: '부식성', GHS06: '해골과 X자형 뼈', GHS07: '감탄부호', GHS08: '건강 유해성', GHS09: '환경' };
// 그림문자마다 이름과 뜻. 어떤 분류에 붙는지는 고시 별표 2 를 따랐다
const PICMEAN = { GHS01: ['폭발하는 폭탄', '폭발할 수 있습니다. 충격, 마찰, 열을 피합니다.'], GHS02: ['불꽃', '불이 잘 붙습니다. 불꽃과 뜨거운 것을 가까이하지 않습니다.'], GHS03: ['원 위의 불꽃', '산소를 내어 다른 것이 세게 타게 합니다. 기름과 걸레에서 떨어뜨립니다.'], GHS04: ['가스실린더', '눌러 담은 가스입니다. 뜨거워지면 용기가 터질 수 있습니다.'], GHS05: ['부식성', '피부와 눈에 화상을 입히거나 금속을 녹입니다.'], GHS06: ['해골과 X자형 뼈', '적은 양으로도 목숨이 위험합니다. 급성 독성이 센 물질에 붙습니다.'], GHS07: ['감탄부호', '피부와 눈을 자극하거나 알레르기, 졸음, 어지럼을 일으킵니다.'], GHS08: ['건강 유해성', '암, 유전자 변화, 태아의 이상, 천식, 장기 손상을 일으킬 수 있습니다. 바로 아프지 않아도 해가 쌓입니다.'], GHS09: ['환경', '물속 생물에 해롭습니다. 하수구에 버리지 않습니다.'] };
const FRAME = '<path fill="#fff" d="M100 3L197 100L100 197L3 100Z"/><path fill="#d5171e" fill-rule="evenodd" d="M100 2L198 100L100 198L2 100ZM100 18.4L18.4 100L100 181.6L181.6 100Z"/>';
const SYMBOL = SYM;
/** 그림문자 하나. size 를 주면 너비와 높이를 적는다 */
const pic = (id, { size = '', cls = '', alt = PICNAME[id] } = {}) => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 200 200"${size ? ` width="${size}" height="${size}"` : ''} role="img" aria-label="${alt}">${FRAME}<g fill="#111">${SYM[id]}</g></svg>`;

return { FRAME, PICMEAN, PICNAME, SYMBOL, pic };
})();
const $label = (() => {
const { label, joinH, sizeOf, PTYPE } = $ghs;
const { pic, PICNAME } = $pict;
// 경고표지. 넣을 것은 시행규칙 제170조와 고시 제6조의2, 크기는 고시 별표 3 을 따른다


const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
// A4 라벨지. [이름표, 칸 수, 열, 줄, 너비, 높이(mm), 폼텍 제품 번호]. 크기는 한국폼텍 카탈로그에 적힌 값이고, 여백은 종이 한가운데에 놓이게 셈한다
const SHEETS = [['a1', 1, 1, 1, 190, 277, '3130'], ['a2', 2, 1, 2, 200, 140, '3120'], ['a3', 3, 1, 3, 200, 93, '3203'], ['a4', 4, 2, 2, 99.1, 140, '3118'], ['a6', 6, 2, 3, 99.1, 93.1, '3116'], ['a8', 8, 2, 4, 99.1, 67.7, '3114'], ['a12', 12, 3, 4, 63.5, 70, '3112'], ['a14', 14, 2, 7, 99.1, 38.1, '3108'], ['a16', 16, 2, 8, 99.1, 33.9, '3107'], ['a21', 21, 3, 7, 63.5, 38.1, '3105'], ['a24', 24, 3, 8, 64, 34, '3106']];
const sheetOf = id => { const [k, n, cols, rows, w, h, no] = SHEETS.find(s => s[0] === id) || SHEETS[4], gap = cols > 1 ? 2.5 : 0; return { id: k, n, cols, rows, w, h, no, gap, left: (210 - cols * w - (cols - 1) * gap) / 2, top: (297 - rows * h) / 2, cm2: Math.round(w * h) / 100 }; };
/** 그림문자 하나의 너비(mm). 마름모 넓이가 표지의 40분의 1 이상, 0.5㎠ 이상 */
const picMm = (w, h) => Math.max(10, Math.sqrt(2 * w * h / 40));
const partsOf = (it, X) => { const L = label(it.h || [], X.ph, { state: it.st, codes: it.p }); return { ...L, H: joinH(L.h, X.ph) }; };
const nb = t => `<span class="nb">${t}</span>`, who1 = it => [esc((it.maker || '').trim()), esc((it.addr || '').trim()), (it.tel || '').trim() ? nb(esc(it.tel.trim())) : ''].filter(Boolean).join(', ');
const say = (L, code) => L.map(([c, t]) => `<span>${code ? `<i>${esc(c)}</i> ` : ''}${esc(t)}</span>`).join(' ');
/** 표지 한 장. o: w h(mm) code(문구 앞에 코드) short(100㎖ 이하) extra(더 적을 줄) max(글자 크기) line(공급자 자리를 손으로 적을 줄로) */
function labelHtml(it, X, o = {}) {
  const w = o.w || 99.1, h = o.h || 93.1, L = partsOf(it, X), tight = h < 40 && w > 80 && !o.short, wide = tight || w / h >= 1.4 && w > 80, pw = picMm(w, h), who = who1(it), max = o.max || (h > 200 ? 17 : w > 150 ? 14 : 10.5);
  // 그림문자를 한 줄에 놓고 신호어까지 옆에 둘 자리가 없으면 신호어를 이름 줄로 올린다(up). 한 줄에도 못 놓거나 낮은 칸이면 마름모를 엇갈려 놓아 높이를 줄인다(zig)
  const n = L.four.length, room = w - 4.9, row = n * pw + (n - 1) * .4, zig = tight || !wide && n > 2 && row > room, up = !tight && !wide && !zig && !!L.sig && n > 0 && row + 1.6 + 1.45 * max > room;
  const pos = [[0, 0], [1, 0], [.5, .5], [1.5, .5]], st = pw + .5, pics = L.four.map((p, i) => zig ? `<span style="left:${(pos[i][0] * st).toFixed(2)}mm;top:${(pos[i][1] * st).toFixed(2)}mm">${pic(p)}</span>` : pic(p)).join(''), top = `<div class="lb-p${zig ? ' zig' : ''}"${zig ? ` style="width:${((n > 3 ? 2.5 : Math.min(n, 2)) * st - .5).toFixed(2)}mm;height:${(n > 2 ? 1.5 * st : pw).toFixed(2)}mm"` : ''}>${pics}</div>`, sig = L.sig ? `<b class="lb-s">${L.sig}</b>` : '', P = (S, cls, hide) => `<div class="lb-c ${cls}"${hide ? ' hidden' : ''}>${S.map((x, i) => x.length ? `<p><b>${PTYPE[i]}</b> ${say(x, o.code)}</p>` : '').join(' ')}${cls === 'six' ? ' <p>그 밖의 예방조치 문구는 물질안전보건자료를 보세요.</p>' : ''}</div>`;
  const body = o.short || !L.h.length ? '' : `<div class="lb-h">${L.H.map(([c, t]) => `<p>${o.code ? `<i>${esc(c)}</i> ` : ''}${esc(t)}${tight ? '.' : ''}</p>`).join(' ')}</div>${P(L.p, 'all')}${L.cut ? P(L.six, 'six', 1) : ''}`;
  return `<div class="lb${wide ? ' wide' : ''}${tight ? ' tight' : ''}${up ? ' up' : ''}${o.short ? ' short' : ''}${w > 90 ? ' ka' : ''}" data-fit data-max="${max}" style="width:${w}mm;height:${h}mm;--pw:${Math.round(pw * 100) / 100}mm"><div class="lb-n"><b>${esc(it.t) || '제품명'}</b>${tight || up ? sig : ''}${o.extra ? `<small>${esc(o.extra)}</small>` : ''}</div><div class="lb-g">${top}${tight || up ? '' : sig}</div><div class="lb-b">${body}</div><p class="lb-f${!who && o.line ? ' ln0' : ''}">${who ? `공급자: ${who}` : o.line ? `공급자<i></i>${h > 60 ? '주소<i></i>' : ''}긴급전화<i></i>` : '공급자: 이름, 주소, 긴급전화번호를 적습니다'}</p></div>`;
}
// ── 라벨지에 찍는 경고표지. L: [{ it, n }], o: { sheet, start(비울 칸), code, dx, dy(mm) }
function labelPages(L, X, o = {}) {
  const s = sheetOf(o.sheet), cells = [...Array(Math.max(0, o.start || 0)).fill(null), ...L.flatMap(({ it, n = 1, extra }) => Array(n).fill({ it, extra }))], P = []; for (let i = 0; i < cells.length; i += s.n) P.push(cells.slice(i, i + s.n));
  const small = s.w < 80 && s.h < 50; return P.map(C => `<div class="lbs">${C.map((c, i) => { if (!c) return ''; const col = i % s.cols, row = Math.floor(i / s.cols), x = s.left + col * (s.w + s.gap) + (Number(o.dx) || 0), y = s.top + row * s.h + (Number(o.dy) || 0); return `<div class="lbc" style="left:${x.toFixed(2)}mm;top:${y.toFixed(2)}mm;width:${s.w}mm;height:${s.h}mm">${labelHtml(c.it, X, { w: s.w - 4, h: s.h - 4, code: o.code, extra: c.extra, short: o.short ?? small, line: o.line })}</div>`; }).join('')}</div>`);
}
/** 글자를 칸에 맞춘다. 다 들어가면 2, 예방조치 문구를 여섯 개로 줄여 들어가면 1, 그래도 넘치면 0 */
function fit(el, min = 5) {
  const max = Number(el.dataset.max) || 10.5, set = v => el.style.setProperty('--fs', v + 'pt'), ok = () => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1, all = el.querySelector('.lb-c.all'), six = el.querySelector('.lb-c.six');
  const go = () => { set(max); if (ok()) return max; set(min); if (!ok()) return 0; let a = min, b = max; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; set(m); if (ok()) a = m; else b = m; } set(a); return a; };
  if (all) all.hidden = false; if (six) six.hidden = true; let r = go(), how = 2; if ((!r || r < 5.6) && six) { all.hidden = true; six.hidden = false; r = go(); how = 1; } if (!r) how = 0; el.classList.toggle('over', !how); el.dataset.how = how; el.dataset.fs = r.toFixed ? r.toFixed(1) : r; return how;
}
/** 용기 크기에 맞는 라벨지를 고른다. liter 용량(ℓ) */
function pickSheet(liter) { const need = sizeOf(liter).area; if (need === null) return 'a14'; const L = SHEETS.map(s => sheetOf(s[0])).filter(s => s.cm2 >= need).sort((a, b) => a.cm2 - b.cm2); return L[0]?.id || ''; }
/** 용기 용량 고르기와 그에 맞는 라벨지. 100㎖ 이하는 문구를 빼도 되므로 작은 칸을 쓴다(고시 제6조) */
const VOL = [['0.1', '100㎖(100g) 이하'], ['1', '5ℓ 미만'], ['5', '5ℓ 이상 50ℓ 미만'], ['50', '50ℓ 이상 200ℓ 미만'], ['200', '200ℓ 이상 500ℓ 미만'], ['500', '500ℓ 이상']], sheetFor = v => v === '0.1' ? 'a21' : pickSheet(+v);

return { PICNAME, SHEETS, VOL, esc, fit, labelHtml, labelPages, partsOf, picMm, pickSheet, sheetFor, sheetOf, sizeOf };
})();
const $ppe = (() => {

// 보호구 그림. 지시 표지처럼 파란 원 안에 흰 도형으로 그린다. deck/ppe.mjs 에서 화학물질 작업에 쓰는 것만 옮겼다
const W = '#fff', B = '#005BAC';
const D = (d, c = W) => `<path d="${d}" fill="${c}"/>`, S = (d, w = 10, c = W) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const C = (x, y, r, c = W) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`, R = (x, y, w, h, r = 0, c = W) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
// 앞을 보는 얼굴과 어깨
const head = C(100, 86, 40) + D('M36 172C36 140 62 130 100 130S164 140 164 172Z');
const suit = D('M74 44H126L152 60L168 116L148 122L138 92V168H106V126H94V168H62V92L52 122L32 116L48 60Z') + C(100, 28, 17);
const flake = (x, y, r) => [0, 60, 120].map(a => `<g transform="rotate(${a} ${x} ${y})">${S(`M${x} ${y - r}V${y + r}`, 7, B)}</g>`).join('');
const glove = D('M66 170V112L46 88C40 80 50 70 58 77L72 92V46C72 34 88 34 88 46V84H92V36C92 24 109 24 109 36V84H113V42C113 30 129 30 129 42V88H133V58C133 47 148 47 148 58V118C148 134 140 146 136 154V170Z') + R(62, 150, 78, 7, 0, B);
// 추울 때 쓰는 장갑: 장갑에 눈 결정을 얹는다
const GLOVECOLD = glove + flake(103, 122, 22);
const PPE = {
  helmet: D('M36 112C36 66 62 40 100 40S164 66 164 112Z') + R(24, 112, 152, 17, 8.5) + S('M100 42V96', 9, B) + S('M70 54C62 66 60 80 60 96', 7, B) + S('M130 54C138 66 140 80 140 96', 7, B) + D('M58 134H142C140 156 124 170 100 170S60 156 58 134Z') + D('M70 134H130C129 148 118 158 100 158S71 148 70 134Z', B),
  goggles: D('M22 78H178V92H22Z') + D('M34 66H94C98 66 100 74 100 78C100 74 102 66 106 66H166C172 66 174 72 174 78C174 112 160 134 138 134C118 134 108 122 100 108C92 122 82 134 62 134C40 134 26 112 26 78C26 72 28 66 34 66Z') + D('M42 80H86C88 104 78 120 62 120C48 120 40 104 42 80Z', B) + D('M114 80H158C160 104 152 120 138 120C122 120 112 104 114 80Z', B),
  shield: D('M50 40C60 28 140 28 150 40L160 120C156 158 130 176 100 176S44 158 40 120Z') + R(60, 72, 80, 32, 5, B) + R(68, 79, 64, 18, 3) + S('M30 62L46 70M170 62L154 70', 9),
  dust: head + D('M66 84L134 84C140 104 128 122 100 126C72 122 60 104 66 84Z', B) + D('M73 91H127C130 104 120 115 100 118C80 115 70 104 73 91Z') + C(100, 104, 8, B) + S('M62 78L70 88M138 78L130 88', 5, B) + C(84, 74, 5, B) + C(116, 74, 5, B),
  gas: D('M54 82C54 50 74 32 100 32S146 50 146 82V112C146 132 126 148 100 148S54 132 54 112Z') + D('M66 72H94V92C94 98 66 98 66 86ZM106 72H134V86C134 98 106 98 106 92Z', B) + C(100, 122, 13, B) + C(52, 136, 25) + C(148, 136, 25) + C(52, 136, 14, B) + C(148, 136, 14, B) + S('M42 136H62M138 136H158', 5),
  air: D('M34 74C34 46 52 30 76 30S118 46 118 74V98C118 116 100 130 76 130S34 116 34 98Z') + R(46, 60, 60, 26, 9, B) + C(76, 108, 10, B) + S('M76 118C76 158 118 160 128 132', 10) + R(126, 66, 42, 106, 20) + R(138, 48, 18, 20, 3) + S('M134 92H160M134 146H160', 6, B),
  ear: head + S('M52 90C48 34 152 34 148 90', 11) + R(38, 74, 26, 42, 11) + R(136, 74, 26, 42, 11) + S('M66 74V116M134 74V116', 5, B),
  glove,
  shoe: D('M50 40H104V92C112 106 134 108 152 114C166 118 170 128 170 142H50Z') + R(44, 148, 130, 17, 5) + D('M136 114C154 116 160 124 161 136H128C126 126 128 118 136 114Z', B) + S('M104 66H86M106 84H88', 6, B),
  boot: D('M62 28H116V108C124 122 144 122 156 128C166 132 168 140 168 150H62Z') + R(56, 156, 116, 16, 5) + S('M64 48H114', 7, B),
  apron: S('M76 40C76 20 124 20 124 40', 8) + D('M72 40H128V80C140 86 150 90 158 92V168C120 178 80 178 42 168V92C50 90 60 86 72 80Z') + R(74, 112, 52, 32, 5, B) + R(80, 118, 40, 20, 2) + S('M42 96L22 90M158 96L178 90', 8),
  suit: suit + S('M100 52V118', 6, B),
  cold: suit + flake(100, 82, 20),
};
const PPENAME = { helmet: '안전모', goggles: '보안경', shield: '보안면', dust: '방진마스크', gas: '방독마스크', air: '송기마스크', ear: '귀마개', glove: '보호장갑', boot: '보호장화', apron: '앞치마', suit: '보호복', cold: '저온용 장갑', shoe: '안전화' };
const ppe = (id, { size = '', cls = '', alt = PPENAME[id] } = {}) => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 200 200"${size ? ` width="${size}" height="${size}"` : ''} role="img" aria-label="${alt}"><circle cx="100" cy="100" r="99" fill="#005BAC"/><g transform="translate(29 29) scale(.71)">${id === 'cold' ? GLOVECOLD : PPE[id]}</g></svg>`;

return { PPE, PPENAME, ppe };
})();
const $care = (() => {
const { catOf } = $ghs;
// 분류와 물질로 작업공정별 관리 요령의 기본 글을 만든다(시행규칙 제168조). 사람이 고쳐 쓰는 처음 글이고, 제품의 물질안전보건자료가 앞선다
// 근거: 고시 별표 2 의 예방조치 문구, 안전보건규칙 제225조(위험물질), 제234조(가스 용기), 제238조(기름 걸레), 제450조와 제451조(보호구), 보호구 안전인증 고시 별표 4와 5
// 응급처치 문장은 중앙응급의료센터 E-Gen 과 질병관리청 자료에서 확인한 것을 교육 자료(deck/aid.mjs)와 같게 썼다

// 새면 산소를 밀어내 숨이 막히는 가스. 냄새가 없거나 약해 알아채기 어렵다
const ASPH = new Set(['7727-37-9', '7440-37-1', '124-38-9', '7440-59-7', '7440-01-9', '7439-90-9', '7440-63-3', '2551-62-4', '75-45-6', '811-97-2', '354-33-6', '75-10-5', '420-46-2', '75-71-8', '75-69-4', '76-13-1', '1333-74-0', '74-82-8', '74-84-0', '74-98-6', '106-97-8', '75-28-5', '68476-85-7', '8006-14-2', '115-07-1', '74-85-1', '74-86-2']);
// 섞으면 안 되는 것. 물질마다 한 줄
const MIX = {
  '7681-52-9': '산성 세제나 식초와 섞으면 염소가스가 나옵니다. 다른 세제와 섞지 않습니다.', '7778-54-3': '산과 만나면 염소가스가 나옵니다. 기름과 톱밥에도 닿지 않게 합니다.', '2893-78-9': '산과 만나면 염소가스가 나옵니다. 젖은 채로 밀폐하지 않습니다.', '87-90-1': '산과 만나면 염소가스가 나옵니다. 다른 소독제와 섞지 않습니다.',
  '7647-01-0': '락스와 섞으면 염소가스가 나옵니다. 시안화물, 황화물과도 섞지 않습니다.', '7664-93-9': '락스, 시안화물, 황화물과 섞지 않습니다. 물에 섞을 때 열이 많이 납니다.', '7697-37-2': '알코올, 아세톤, 톱밥, 걸레와 닿지 않게 합니다. 불이 나거나 폭발할 수 있습니다.', '7664-38-2': '락스, 시안화물, 황화물과 섞지 않습니다.', '64-19-7': '락스, 질산과 섞지 않습니다.', '7664-39-3': '유리 용기에 담지 않습니다. 유리를 녹입니다.',
  '1336-21-6': '락스와 섞으면 클로라민이라는 독한 가스가 나옵니다.', '7664-41-7': '락스와 만나면 클로라민이라는 독한 가스가 나옵니다.', '7722-84-1': '금속가루, 기름, 걸레와 닿지 않게 합니다. 마개를 꽉 막지 않고 숨구멍이 있는 마개를 씁니다.', '1310-73-2': '알루미늄, 아연 용기에 담지 않습니다. 수소가 나옵니다.', '1310-58-3': '알루미늄, 아연 용기에 담지 않습니다. 수소가 나옵니다.', '143-33-9': '산과 만나면 시안화수소가 나옵니다. 산을 쓰는 곳과 떼어 보관합니다.', '151-50-8': '산과 만나면 시안화수소가 나옵니다. 산을 쓰는 곳과 떼어 보관합니다.', '1313-82-2': '산과 만나면 황화수소가 나옵니다. 산을 쓰는 곳과 떼어 보관합니다.',
  '75-09-2': '불꽃이나 뜨거운 표면에 닿으면 포스겐 같은 독한 가스가 나옵니다.', '79-01-6': '용접 불꽃이나 뜨거운 표면에 닿으면 포스겐 같은 독한 가스가 나옵니다.', '127-18-4': '용접 불꽃이나 뜨거운 표면에 닿으면 포스겐 같은 독한 가스가 나옵니다.', '67-66-3': '불꽃이나 뜨거운 표면에 닿으면 포스겐 같은 독한 가스가 나옵니다.', '67-64-1': '과산화수소, 락스와 섞지 않습니다.', '7782-44-7': '기름 묻은 손, 장갑, 공구로 밸브를 만지지 않습니다. 옷의 먼지를 털 때 쓰지 않습니다.', '74-86-2': '구리나 은으로 된 배관과 이음쇠를 쓰지 않습니다. 용기를 눕히지 않습니다.', '101-68-8': '물이 들어간 용기를 밀폐하지 않습니다. 이산화탄소가 생겨 터질 수 있습니다.', '584-84-9': '물이 들어간 용기를 밀폐하지 않습니다. 이산화탄소가 생겨 터질 수 있습니다.', '26471-62-5': '물이 들어간 용기를 밀폐하지 않습니다. 이산화탄소가 생겨 터질 수 있습니다.',
  '822-06-0': '물이 들어간 용기를 밀폐하지 않습니다. 이산화탄소가 생겨 터질 수 있습니다.', '28182-81-2': '물이 들어간 용기를 밀폐하지 않습니다. 이산화탄소가 생겨 터질 수 있습니다.', '4098-71-9': '물이 들어간 용기를 밀폐하지 않습니다. 이산화탄소가 생겨 터질 수 있습니다.', '9016-87-9': '물이 들어간 용기를 밀폐하지 않습니다. 이산화탄소가 생겨 터질 수 있습니다.',
};
// 방독마스크 정화통. 보호구 안전인증 고시 별표 5 의 종류와 겉면 색
const CART = { '7664-41-7': '암모니아용(녹색)', '1336-21-6': '암모니아용(녹색)', '7782-50-5': '할로겐용(회색)', '7726-95-6': '할로겐용(회색)', '7681-52-9': '할로겐용(회색)', '7783-06-4': '황화수소용(회색)', '74-90-8': '시안화수소용(회색)', '7446-09-5': '아황산용(노란색)' };
// 유기화합물용 정화통이 금방 듣지 않게 되거나 걸러 내지 못하는 것. 송기마스크가 먼저다
const SOON = new Set(['67-56-1', '75-09-2', '74-87-3', '75-01-4', '50-00-0', '630-08-0', '10102-43-9', '10102-44-0', '75-21-8', '74-83-9', '75-44-5', '7803-51-2', '7784-42-1', '7783-54-2', '10028-15-6']);
const organic = s => !!s && ((s.env || []).concat(s.exam || []).some(x => x.g === '유기화합물') || s.ctl?.g === '유기화합물' || /^C\d*H/.test(s.f || ''));
const cart = s => !s ? '' : CART[s.cas] || (organic(s) ? '유기화합물용(갈색)' : '');
const by = keys => { const K = keys.map(catOf).filter(Boolean), id = new Set(K.map(k => k.id)); return { K, has: (...a) => a.some(x => x.includes(':') ? id.has(x) : K.some(k => k.c.id === x)) }; };
// 성분보다 하는 일에서 해가 생기는 제품. 분류만 보고 만든 글로는 빠지는 것을 적는다. 이름은 judge.js 의 KIND 와 같다
// 근거: 안전보건규칙 제32조(보안면), 제95조(도는 기계의 장갑), 제607조와 제614조(분진 작업), 제619조의2(산소농도), 보호구 안전인증 고시 별표 4(방진마스크 1급: 금속흄처럼 열로 생기거나 기계로 생기는 분진)
const WORK = {
  weld: { ppe: [['shield', '용접용 보안면', '아크 빛과 불티에서 눈과 얼굴을 지킵니다'], ['dust', '방진마스크 1급 이상', '용접 흄을 마시지 않게 합니다'], ['glove', '용접용 가죽장갑', '불티와 뜨거운 쇠에 데지 않게 합니다'], ['apron', '용접용 앞치마', '불티가 옷에 붙지 않게 합니다']],
    do: ['국소배기장치나 이동식 흡입기의 흡입구를 용접하는 곳 가까이에 둡니다.', '얼굴을 흄이 올라오는 자리에서 비켜 둡니다.', '도금이나 페인트가 있는 자리는 벗겨 낸 뒤에 용접합니다.', '탱크처럼 좁은 곳에서는 산소농도를 재고 환기합니다. 환기가 모자라면 송기마스크를 씁니다.', '불티가 튀는 자리의 타는 물건을 치우고 소화기를 둡니다.', '가림막을 세워 옆 사람이 아크 빛을 보지 않게 합니다.'],
    aid: ['눈: 아크 빛을 본 뒤 아프고 눈물이 나면 비비지 않고 병원에 갑니다.', '피부: 데면 흐르는 찬물에 20분 이상 식힙니다. 물집을 터뜨리지 않고 붙은 것을 떼지 않습니다.', '흡입: 신선한 공기가 있는 곳으로 옮기고 옷을 느슨하게 풉니다. 몸이 불편하면 병원에 갑니다.'],
    spill: ['남은 용접봉과 슬래그는 식은 뒤에 금속통에 담습니다.'], fire: ['용접을 멈추고 전원을 끈 뒤 소화기로 끕니다. 끌 수 없으면 바로 대피합니다.'] },
  mwf: { ppe: [['goggles', '보안경', '절삭유와 쇳조각이 눈에 튀는 것을 막습니다'], ['glove', '기름이 스미지 않는 장갑', '절삭유를 갈거나 보충할 때 씁니다'], ['dust', '방진마스크 1급 이상', '기름안개가 가라앉지 않을 때 씁니다']],
    do: ['덮개를 닫고 돌립니다. 기름안개가 가라앉은 뒤에 덮개를 엽니다.', '집진기나 국소배기장치를 켭니다.', '도는 기계 앞에서는 면장갑처럼 말려 들어갈 수 있는 장갑을 끼지 않습니다.', '압축공기로 손과 옷에 묻은 기름을 불지 않습니다.', '냄새가 나거나 색이 변하면 절삭유를 새것으로 갑니다.', '기름에 젖은 작업복은 바로 갈아입고, 손을 비누로 씻습니다.', '바닥에 흐른 기름은 바로 닦습니다.'] },
  stone: { ppe: [['goggles', '보안경', '가루가 눈에 들어가는 것을 막습니다'], ['dust', '방진마스크 1급 이상', '돌가루를 마시지 않게 합니다'], ['glove', '물이 스미지 않는 장갑', '젖은 가루가 피부에 닿지 않게 합니다']],
    do: ['물을 뿌리거나 국소배기장치를 켜서 가루가 날리지 않게 합니다.', '포대는 낮은 곳에서 천천히 뜯어 붓습니다.', '떨어진 가루는 쓸지 않고 진공청소기나 젖은 걸레로 치웁니다.', '압축공기로 옷과 바닥의 가루를 불지 않습니다.', '젖은 시멘트가 스민 옷과 장갑은 바로 벗고 씻습니다.', '일이 끝나면 손과 얼굴을 씻고 작업복을 갈아입습니다.'] },
  wood: { ppe: [['goggles', '보안경', '나뭇조각이 눈에 튀는 것을 막습니다'], ['dust', '방진마스크 1급 이상', '나무 가루를 마시지 않게 합니다']],
    do: ['톱과 샌더에 집진기를 잇고, 켠 뒤에 작업합니다.', '쌓인 톱밥은 진공청소기로 치웁니다. 압축공기로 불지 않습니다.', '톱밥이 쌓인 곳에서 용접하거나 담배를 피우지 않습니다. 떠 있는 가루에 불이 붙으면 폭발합니다.', '모터와 전등에 쌓인 가루를 자주 닦습니다.', '도는 기계 앞에서는 면장갑처럼 말려 들어갈 수 있는 장갑을 끼지 않습니다.', '일이 끝나면 손과 얼굴을 씻고 작업복을 갈아입습니다.'],
    spill: ['쏟은 가루는 불꽃이 나지 않는 진공청소기나 젖은 걸레로 치웁니다.'], fire: ['물이나 분말 소화기로 끕니다. 가루가 날리지 않게 물을 안개처럼 뿌립니다.', '소화기로 끌 수 없으면 바로 대피합니다.'] },
  glass: { ppe: [['goggles', '보안경', '섬유 조각이 눈에 들어가는 것을 막습니다'], ['dust', '방진마스크 1급 이상', '가는 섬유를 마시지 않게 합니다'], ['glove', '보호장갑', '섬유가 피부를 찌르지 않게 합니다']],
    do: ['긴소매 옷을 입고 소매와 목을 여밉니다.', '되도록 칼로 자르고, 톱으로 자를 때는 국소배기장치를 켭니다.', '피부가 따가우면 문지르지 않고 흐르는 물로 씻습니다.', '떨어진 조각은 쓸지 않고 진공청소기나 젖은 걸레로 치웁니다.', '작업복은 다른 옷과 따로 세탁합니다.'] },
  grain: { ppe: [['dust', '방진마스크 1급 이상', '곡물 가루를 마시지 않게 합니다'], ['goggles', '보안경', '가루가 눈에 들어가는 것을 막습니다']],
    do: ['붓거나 빻을 때 집진기나 국소배기장치를 켭니다.', '가루가 떠 있는 곳에서 불꽃이 나는 일을 하지 않습니다. 폭발할 수 있습니다.', '쌓인 가루는 진공청소기로 치웁니다. 압축공기로 불지 않습니다.', '저장조에 들어가기 전에 산소농도를 재고 환기합니다.', '기침이나 콧물이 이어지면 바로 알립니다.'],
    spill: ['쏟은 가루는 불꽃이 나지 않는 진공청소기나 젖은 걸레로 치웁니다.'], fire: ['가루가 날리지 않게 물을 안개처럼 뿌립니다.', '소화기로 끌 수 없으면 바로 대피합니다.'] },
  cotton: { ppe: [['dust', '방진마스크 1급 이상', '솜먼지를 마시지 않게 합니다']],
    do: ['솜을 트거나 실을 뽑는 기계의 국소배기장치를 켭니다.', '쌓인 솜먼지는 진공청소기로 치웁니다. 압축공기로 불지 않습니다.', '솜먼지가 쌓인 곳에 불씨를 두지 않습니다.', '쉬고 나온 날 가슴이 답답하면 바로 알립니다.'],
    spill: ['흩어진 솜은 진공청소기로 치웁니다.'], fire: ['물이나 분말 소화기로 끕니다. 속에서 다시 탈 수 있으니 끝까지 적십니다.'] },
};
// 끓지 않으면 증기가 거의 없는 부식성 액체. 안개처럼 튈 때 방진마스크로 막는다
const MIST = new Set(['1310-73-2', '1310-58-3', '7664-38-2', '6834-92-0', '1344-09-8', '497-19-8']);
// 가루이면서 상온에서 증기도 나오는 고체. 노출기준이 ppm 으로 정해진 것과 크레졸, 펜타클로로페놀(NIOSH 는 유기화합물 정화통에 방진 필터를 함께 쓰라고 권한다). 요오드화칼륨은 소금이라 뺀다
const FUMY = new Set(['95-48-7', '106-44-5', '87-86-5']), fumy = s => !!s && s.cas !== '7681-11-0' && (FUMY.has(s.cas) || (s.oel || []).some(r => /\d/.test(r.tp || '')));
/** 갖출 보호구. id 는 보호구 그림 이름, kind 는 제품 종류(judge.js 의 KIND) */
function ppeOf(keys, s, st = s?.st || '', kind = '') {
  if (WORK[kind]) return WORK[kind].ppe.map(([id, t, why]) => ({ id, t, why }));
  const { has } = by(keys), P = [], add = (id, t, why) => P.push({ id, t, why }), cas = s?.cas || '', asph = ASPH.has(cas), cor = has('skin:0'), liq = st === '액체' || !st, gas = st === '가스', sol = st === '고체';
  if (cor || has('eye:0')) { add('goggles', '고글형 보안경', '눈에 들어가면 시력을 잃을 수 있습니다'); if (cor) add('shield', '보안면', '옮겨 담거나 뚜껑을 열 때 튈 수 있습니다'); } else if (has('eye', 'skin') || liq) add('goggles', '보안경', '튀어서 눈에 들어가는 것을 막습니다');
  if (has('pgas:2')) add('cold', '저온용 보호장갑', '닿으면 얼어붙습니다'); else if (cor || has('skin', 'derm', 'sens', 'aspi') || liq && keys.length) add('glove', '화학물질용 안전장갑', has('derm') ? '피부로도 몸에 들어갑니다' : cor ? '피부에 화상을 입힙니다' : has('sens') ? '알레르기가 생길 수 있습니다' : '피부에 바로 닿지 않게 합니다'); else if (gas || sol) add('glove', '보호장갑', gas ? '용기를 옮기고 밸브를 다룰 때 씁니다' : '가루가 손에 묻는 것을 막습니다');
  if (cor || has('derm:0', 'derm:1', 'derm:2')) { add('suit', '불침투성 보호복', '옷에 스미면 오래 닿습니다'); add('boot', '보호장화', '흘린 것을 밟을 때 발을 지킵니다'); } else if (sol && has('carc', 'repr', 'muta')) add('suit', '보호복', '작업복에 묻은 가루를 집으로 가져가지 않습니다');
  if (gas && (asph || has('inha:0', 'inha:1')) || SOON.has(cas) && !sol) add('air', '송기마스크', asph ? '산소가 모자란 곳에서 방독마스크는 소용이 없습니다' : SOON.has(cas) ? '방독마스크 정화통이 금방 듣지 않게 되거나 걸러 내지 못합니다' : '적은 양을 마셔도 위험합니다'); else if (gas && has('inha', 'skin', 'carc', 'resp', 'once', 'many')) add('gas', `방독마스크 ${cart(s)}`.trim(), '새었을 때 마시지 않게 합니다');
  if (sol && !has('pyl', 'pys') && keys.length && fumy(s)) add('gas', `방독마스크(방진 겸용) ${cart(s)}`.trim(), cart(s) ? '가루와 함께 증기도 나옵니다' : '가루와 함께 증기도 나옵니다. 정화통은 물질안전보건자료 8번 항목에 적힌 것을 고릅니다'); else if (sol && !has('pyl', 'pys')) { if (keys.length) add('dust', has('carc:0', 'carc:1', 'inha:0', 'inha:1') ? '방진마스크 특급' : '방진마스크 1급 이상', '가루를 옮기거나 부을 때 마시지 않게 합니다'); } else if (liq && cor && MIST.has(cas)) add('dust', '방진마스크 1급 이상', '안개처럼 튈 때 마시지 않게 합니다'); else if (liq && !SOON.has(cas) && has('inha', 'once', 'many', 'carc', 'muta', 'repr', 'resp', 'skin:0', 'fliq:0', 'fliq:1')) { const c = cart(s); add('gas', c ? `방독마스크 ${c}` : '방독마스크', c ? '환기만으로 증기를 없앨 수 없을 때 씁니다' : '정화통은 물질안전보건자료 8번 항목에 적힌 것을 고릅니다'); }
  return P;
}
/** 관리 요령 네 칸의 글. do 취급 주의, aid 응급조치, spill 새었을 때, fire 불이 났을 때. kind 제품 종류, mix 함께 든 물질의 CAS 번호 */
function care(keys, s, st = s?.st || '', { kind = '', mix = [] } = {}) {
  const { has } = by(keys), D = [], A = [], cas = s?.cas || '', asph = ASPH.has(cas), cor = has('skin:0'), liq = st === '액체' || !st, gas = st === '가스', sol = st === '고체', fl = has('fliq:0', 'fliq:1', 'fliq:2'), wet = has('water'), ox = has('ogas', 'oliq', 'osol'), org = organic(s), cmr = has('carc:0', 'carc:1', 'muta:0', 'muta:1', 'repr:0', 'repr:1');
  const d = (on, ...t) => { if (on) D.push(...t); };
  d(cor, '보호구를 모두 갖춘 뒤에 뚜껑을 엽니다.'); d(cor && !gas && !wet && !org, '물에 섞을 때는 물에 약품을 조금씩 넣습니다. 약품에 물을 붓지 않습니다.'); d(true, ...[cas, ...mix.filter(c => c !== '67-64-1')].map(c => MIX[c]).filter(Boolean).slice(0, 2));
  d(fl || has('fgas', 'aero', 'fsol', 'pyl', 'pys'), '용접, 담배, 난로처럼 불꽃이 나는 것을 가까이 두지 않습니다.'); d(fl, '옮겨 담을 때는 두 용기를 전선으로 잇고 접지합니다.'); d(has('fliq:3'), '가열하거나 뜨거운 곳에 두지 않습니다.');
  d(asph, '좁은 곳에 새면 산소가 모자라 바로 쓰러집니다. 들어가기 전에 산소농도를 재고 환기합니다.'); d(gas, '용기를 세워 묶고 온도를 40℃ 이하로 둡니다. 밸브는 천천히 엽니다.', '쓰고 나면 밸브를 잠그고, 옮길 때는 캡을 씌웁니다.'); d(has('fgas'), '이음 부분은 비눗물이나 가스검지기로 새는지 확인합니다.');
  d(has('pgas:2'), '배관과 용기를 맨손으로 만지지 않습니다. 살이 얼어붙습니다.'); d(ox && cas !== '7782-44-7', '기름, 걸레, 톱밥, 종이처럼 타는 것과 떨어뜨려 둡니다.'); d(has('expl', 'self', 'orgp'), '떨어뜨리거나 두드리거나 가열하지 않습니다.'); d(wet, '물, 젖은 손, 젖은 용기에 닿지 않게 합니다.'); d(has('heat'), '한곳에 많이 쌓지 않고 바람이 통하게 둡니다.');
  d(!gas && has('inha', 'once', 'many', 'resp', 'carc', 'muta', 'repr') || fl, sol ? '가루가 날리지 않게 천천히 붓고, 국소배기장치를 켭니다.' : '국소배기장치를 켭니다. 없으면 창과 문을 열어 바람이 통하게 합니다.');
  d(sol && keys.length > 0 && !wet && !ox, '떨어진 가루는 쓸지 않고 진공청소기나 젖은 걸레로 치웁니다.'); d(cmr, '맡은 사람 말고는 작업하는 곳에 들어가지 않습니다.'); d(has('repr'), '임신했거나 임신을 준비하면 먼저 알리고 작업을 바꿉니다.'); d(has('derm'), '장갑과 옷이 젖으면 바로 갈아입습니다. 피부로도 몸에 들어갑니다.');
  d(has('sens', 'resp'), '한번 알레르기가 생기면 적은 양에도 다시 생깁니다. 가려움이나 기침이 나면 바로 알립니다.'); d(!cor && !has('derm', 'sens') && has('skin', 'eye'), '피부와 눈에 닿지 않게 하고, 맨손으로 닦지 않습니다.');
  if (WORK[kind]) { const more = [...new Set(D)].filter(t => !/^(보호구를 모두|옮겨 담을 때는|국소배기장치를 켭|가루가 날리지|떨어진 가루|피부와 눈에 닿지)/.test(t)); D.length = 0; D.push(...WORK[kind].do, ...more.slice(0, 2)); }
  d(liq && keys.length > 0, '음료수 병이나 이름 없는 통에 옮겨 담지 않습니다. 쓰지 않을 때는 뚜껑을 닫습니다.'); d(fl, '묻은 걸레와 종이는 뚜껑 있는 금속통에 버립니다.'); d(has('aqua'), '하수구와 땅에 흘려보내지 않습니다.'); if (!D.length) D.push('쓰지 않을 때는 뚜껑을 닫고, 원래 용기에 보관합니다.', '작업이 끝나면 손을 씻습니다.');
  // 응급조치
  const a = t => A.push(t); if (!gas || has('eye', 'skin')) a('눈: 흐르는 물로 15분 이상 씻고 비비지 않습니다. 콘택트렌즈는 쉽게 빠지면 빼고 계속 씻습니다.' + (cor || has('eye:0') ? ' 바로 병원에 갑니다.' : ''));
  if (has('pgas:2')) a('피부: 언 자리를 문지르지 않고 미지근한 물로 녹입니다. 바로 병원에 갑니다.'); else if (cas === '7664-39-3') a('피부: 묻은 옷을 벗고 흐르는 물로 씻으면서 글루콘산칼슘 젤을 바릅니다. 아프지 않아도 바로 병원에 갑니다.'); else if (!gas || cor) a(`피부: 묻은 옷과 신발을 벗고 흐르는 물${cor ? '' : '과 비누'}로 20분 이상 씻습니다.` + (cor || has('derm:0', 'derm:1', 'derm:2') ? ' 바로 병원에 갑니다.' : ''));
  a('흡입: 신선한 공기가 있는 곳으로 옮기고 옷을 느슨하게 풉니다. 숨을 쉬지 않으면 119의 안내에 따라 심폐소생술을 합니다.'); if (!gas) a(cor || has('aspi') ? '삼킴: 억지로 토하게 하지 않습니다. 입을 헹구고 바로 119에 알립니다.' : '삼킴: 입을 헹굽니다. 몸이 불편하면 병원에 갑니다.'); if (asph) a('쓰러진 사람을 구하러 맨몸으로 들어가지 않습니다. 공기호흡기나 송기마스크를 쓴 사람만 들어갑니다.');
  a('병원에 갈 때 제품 용기나 물질안전보건자료를 가져갑니다.');
  const spill = gas ? ['밸브를 잠글 수 있으면 잠그고, 문과 창을 열고 나옵니다.', ...(has('fgas') ? ['전기 스위치를 켜거나 끄지 않습니다.'] : []), ...(has('inha:0', 'inha:1', 'inha:2') ? ['바람이 불어오는 쪽으로 물러나 119에 물질 이름을 알립니다.'] : [])]
    : sol ? [wet ? '마른 모래나 마른 흙으로 덮습니다. 물을 뿌리지 않습니다.' : ox ? '깨끗하고 마른 삽으로 쓸어 담습니다. 톱밥이나 걸레로 덮지 않습니다.' : '가루가 날리지 않게 젖은 걸레나 진공청소기로 치웁니다.', '뚜껑 있는 통에 담아 이름을 적습니다.']
      : [...(fl ? ['불씨를 모두 끄고 사람을 내보낸 뒤 환기합니다.'] : ['사람을 내보내고 환기합니다.']), cas === '7664-39-3' ? '소석회나 탄산칼슘 같은 중화 흡착제로 덮습니다. 모래로 덮으면 독한 가스가 나올 수 있습니다.' : has('oliq') ? '마른 모래나 흙으로 덮습니다. 톱밥, 종이, 걸레로 닦지 않습니다. 불이 날 수 있습니다.' : cor ? '약품용 흡착포나 마른 모래로 덮어 플라스틱 통에 담습니다.' : '흡착포나 마른 모래로 덮어 뚜껑 있는 통에 담습니다.', ...(has('aqua') || cor ? ['하수구로 들어가지 않게 둘레를 막습니다.'] : [])];
  const water = /^(67-56-1|64-17-5|67-63-0|67-64-1|71-23-8)$/.test(cas), fire = has('fgas') ? ['새는 것을 막을 수 없으면 불을 끄려 하지 않고 대피합니다.', '용기에 물을 뿌려 식힙니다.'] : wet || has('pyl', 'pys') ? ['마른 모래, 팽창질석, 금속 화재용 소화기를 씁니다. 물을 뿌리지 않습니다.'] : fl ? [water ? '분말, 이산화탄소, 알코올용 포 소화기를 씁니다.' : '포, 분말, 이산화탄소 소화기를 씁니다. 물줄기를 바로 쏘면 불이 번집니다.', '소화기로 끌 수 없으면 바로 대피합니다.'] : ox ? ['물을 많이 뿌려 식힙니다.', '스스로 타지 않지만 다른 것을 세게 타게 합니다.'] : gas ? ['용기에 물을 뿌려 식힙니다. 뜨거워진 용기는 터질 수 있으니 물러납니다.'] : has('fliq:3', 'fsol') ? ['포, 분말, 이산화탄소 소화기를 씁니다.'] : ['주변에서 타는 것에 맞는 소화기를 씁니다.', ...(cor || has('inha') ? ['연기에 독한 가스가 섞일 수 있어 바람을 등지고 물러납니다.'] : [])];
  const K = WORK[kind] || {}; return { do: [...new Set(D)], aid: K.aid || A, spill: K.spill || spill, fire: K.fire || fire };
}
/** 유해성과 위험성을 건강·환경·물리로 나눈다. 문구는 고시 별표 2 의 유해·위험 문구 그대로 */
function hazOf(keys, PH) { const o = { 건강: [], 환경: [], 물리: [] }; for (const x of by(keys).K) for (const h of x.k.h) { const t = (PH[h] || '').replace(/\(주\d\)/g, ''); if (t && !o[x.c.part].includes(t)) o[x.c.part].push(t); } return o; }

return { ASPH, MIX, care, cart, hazOf, ppeOf };
})();
const $docs = (() => {
const { esc, partsOf } = $label;
const { catOf } = $ghs;
const { pic, PICNAME } = $pict;
const { ppe } = $ppe;
const { care, ppeOf, hazOf } = $care;
const { D, nextEnv, nextExam } = $day;
const { V, LIST, KIND, on, worst, pctT } = $judge;
// 화학물질 서류. 모두 (S 저장 내용, R 판단 결과, X 자료, o 선택) → HTML 글자열
// docx.js 가 같은 HTML 을 워드로 바꾸므로 쓰는 태그는 h1~h3, p, ul, li, table, tr, th, td, b, small, br, span, div, section 뿐이다. 그림은 pg()와 pp()로만 넣는다







const nl = s => esc(s).replace(/\n/g, '<br>'); const blank = (w = 90) => `<span class="ln" style="min-width:${w}px"></span>`, or = (v, w) => String(v ?? '').trim() ? esc(v) : blank(w), nb = h => `<span class="nb">${h}</span>`, dt = s => D.ok(s) ? nb(D.ko(s)) : '', day = (s, w = 100) => dt(s) || blank(w), box = v => v ? '■' : '□';
const pg = (id, mm = 12) => `<span class="pg" data-p="${id}" data-s="${mm}" style="width:${mm}mm;height:${mm}mm">${pic(id)}</span>`;
const pp = (id, mm = 12) => `<span class="pg pp" data-p="${id}" data-s="${mm}" style="width:${mm}mm;height:${mm}mm">${ppe(id)}</span>`;
const src = t => `<p class="src">${t}</p>`, sign = (last = '대표자') => `<table class="appr"><tr><th rowspan="2">결재</th><th>담당</th><th>검토</th><th>${last}</th></tr><tr><td></td><td></td><td></td></tr></table>`, head = (t, last = '대표자') => last ? `<div class="top"><h1>${esc(t)}</h1>${sign(last)}</div>` : `<h1>${esc(t)}</h1>`;
const pad = (L, n, f) => [...L, ...Array(Math.max(0, n - L.length)).fill(null)].map(f).join(''), ul = L => L.length ? `<ul>${L.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
const nm = it => (it.t || '').trim() || '이름 없는 제품';
const cap = (S, more = '') => `<table class="meta"><tr><th>회사</th><td>${or(S.co.name, 150)}</td><th>담당</th><td>${or(S.co.who, 90)}</td>${more}</tr></table>`;
const procs = (S, it) => S.pr.filter(p => (it.pr || []).includes(p.id)), pnames = (S, it) => procs(S, it).map(p => p.t).filter(Boolean).join(', ');

// ── 제품 하나의 글. 사람이 고쳐 쓴 것이 있으면 그것을 쓴다
const WATER = '7732-18-5';
/** 물을 뺀 성분을 많이 든 차례로 */
const dry = j => j.comps.filter(c => c.sub && !c.sub.id && c.sub.cas !== WATER).sort((a, b) => (b.p.known ? b.p.hi : 0) - (a.p.known ? a.p.hi : 0));
function mainSub(j) {
  const L = dry(j), wet = j.comps.some(c => c.sub?.cas === WATER), n = j.comps.filter(c => c.sub?.cas !== WATER).length, a = L[0]; if (a && (L.length === 1 && n === 1 || a.p.known && a.p.lo >= 50)) return { ...a.sub, st: j.it.st || (wet ? '액체' : a.sub.st) };
  const org = L.some(c => (c.sub.env || []).concat(c.sub.exam || []).some(x => x.g === '유기화합물') || c.sub.ctl?.g === '유기화합물'); return { cas: '', st: j.it.st || a?.sub.st || '', f: org ? 'CH' : '' };
}
const lines = s => String(s || '').split('\n').map(t => t.replace(/^[\s·•-]+/, '').trim()).filter(Boolean);
function textsOf(j) { const it = j.it, m = mainSub(j), st = it.st || m.st, mix = [...j.comps].filter(c => c.c.cas && c.c.cas !== WATER && (!c.p.known || c.p.hi >= 1)).sort((a, b) => (b.p.hi || 0) - (a.p.hi || 0)).map(c => c.c.cas.trim()), d = care(it.h || [], m, st, { kind: it.kind, mix }), own = (k, v) => lines(it[k]).length ? lines(it[k]) : v, P = Array.isArray(it.ppe) && it.ppe.length ? it.ppe.map(p => ({ id: p.id, t: p.t || '', why: '' })) : ppeOf(it.h || [], m, st, it.kind); return { do: own('care', d.do), aid: own('aid', d.aid), spill: own('spill', d.spill), fire: own('fire', d.fire), ppe: P, sub: m }; }
// 노출기준 고시에 화합물 묶음으로 적힌 구분. [발암성, 생식세포 변이원성, 생식독성]
const GRP = { '납 및 그 무기화합물': ['1B', '', '1A'], '카드뮴 및 그 화합물': ['1A', '2', '2'], '크롬 및 그 화합물': ['1A', '', ''], '니켈 및 그 무기화합물, 니켈 카르보닐': ['1A', '', ''], '수은 및 그 화합물': ['', '', '1B'] };
// 고시의 한 번호에 여러 형태가 함께 적힌 것. 이 번호가 가리키는 형태의 구분만 적는다
const OWN = { '7439-92-1': ['2', '', '1A'], '7440-02-0': ['2', '', ''], '7440-47-3': ['', '', ''], '7439-98-7': ['', '', ''], '1309-64-4': ['2(쓰는 곳), 1B(만드는 곳)', '', ''] };
/** 발암성, 생식세포 변이원성, 생식독성 구분. 노출기준 고시에 이 물질로 적힌 것이 먼저고(조건이 있으면 함께), 없으면 고시의 화합물 묶음과 참고 분류 가운데 센 것 */
function cmrOf(s, keys = []) {
  const G = { carc: '발암성', muta: '생식세포 변이원성', repr: '생식독성' }, o = [], own = OWN[s?.cas], grp = s?.ctl?.sp ? GRP[s.ctl.ko] || [] : [];
  Object.entries(G).forEach(([k, t], i) => { const W = (s?.oel || []).filter(r => r[k] && !r.grp).sort((a, b) => a[k] < b[k] ? -1 : 1), ref = (s?.ref?.k || keys).filter(x => x.startsWith(k + ':') && x !== 'repr:3').map(x => catOf(x)?.k.cat.replace('구분 ', '')), v = own ? own[i] : W[0] ? W[0][k] + (W[0].if ? ` (${W[0].if})` : '') : [grp[i], ...ref].filter(Boolean).sort()[0]; if (v) o.push(`${t} ${v}`); }); return o;
}
const mark = v => v === 'y' ? '<b>해당</b>' : v === 'n' || !v ? '-' : V[v], verdict = l => l.v === 'y' ? '해당' : l.v === 'c' ? `${l.q}` : l.v === 'e' ? `함유량 확인 (기준 ${l.th}%)` : l.v === 'u' ? '함유량을 몰라 확인 필요' : `기준 ${l.th}% 미만`;
const when = w => w ? `${w[0]}개월 안에 첫 검진, 그 뒤 ${w[1]}개월마다` : '', sigOf = L => L.sig ? `<b>${L.sig}</b>` : '', picsOf = (L, mm = 9) => L.four.map(p => pg(p, mm)).join('');
const short = (L, n) => L.slice(0, n), hazLine = h => [['건강', h.건강], ['환경', h.환경], ['물리', h.물리]].filter(x => x[1].length).map(([k, L]) => `<b>${k}</b> ${esc(L.join(', '))}`).join('<br>');
const NOH = 'MSDS 2번 항목에 유해성과 위험성 분류가 없는 제품입니다.';

// ── 작업공정별 관리 요령: 제품마다 한 장
function rule1(S, X, j) {
  const it = j.it, L = partsOf(it, X), T = textsOf(j), hz = hazOf(it.h || [], X.ph), wash = (S.co.wash || '').trim();
  return one(`<table class="hd"><tr><td class="no0" style="width:${L.four.length > 2 ? 46 : 60}%"><p class="kick">작업공정별 관리 요령</p><h1>${esc(nm(it))}</h1><p>쓰는 공정: ${or(pnames(S, it), 150)}</p></td><td class="no0 r">${picsOf(L, L.four.length > 3 ? 21 : 24)}${L.sig ? `<p class="sgn">${L.sig}</p>` : ''}</td></tr></table>
<table class="big rl"><tr><th>유해성·위험성</th><td>${(it.h || []).length ? hazLine(hz) : NOH}</td></tr><tr><th>취급 주의사항</th><td>${ul(T.do)}</td></tr><tr><th>적절한 보호구</th><td>${gear(T.ppe, 13) || '보안경과 보호장갑'}</td></tr><tr><th>응급조치 요령</th><td>${ul(T.aid)}</td></tr><tr><th>사고 시 대처방법</th><td>${ul([...T.spill, ...T.fire])}</td></tr></table>
<table class="meta"><tr><th>담당</th><td>${or(S.co.who, 80)}</td><th>연락처</th><td>${or(S.co.tel, 90)}</td><th>병원</th><td>${or([S.co.hosp, S.co.hosptel].filter(Boolean).join(' '), 110)}</td></tr><tr><th>신고</th><td>119</td><th>세척시설</th><td>${or(wash, 90)}</td><th>MSDS</th><td>${or(it.at, 110)}</td></tr></table>
${src(`산업안전보건법 제114조제2항, 시행규칙 제168조에 따라 게시합니다. 물질안전보건자료(MSDS)의 내용이 이 요령보다 앞섭니다.${D.ok(it.rev) ? ` MSDS 개정일 ${dt(it.rev)}` : ''}`)}`);
}
/** 보호구 그림과 이름. 그림과 이름이 떨어지지 않게 묶는다 */
function gear(L, mm) { return L.map(p => nb(`${pp(p.id, mm)} <b>${esc(p.t)}</b>`)).join(' &nbsp; '); }
/** 벽에 붙이는 한 장. 종이를 채우도록 fitOne 이 글자를 키운다 */
function one(h) { return `<div class="one" data-one><div class="zz">${h}</div></div>`; }
function fitOne(el, max = 1.5) { // 배율을 1% 눈금에서 고른다. 장마다 다른 배율로 재면 브라우저가 글자 크기마다 글자를 새로 다듬느라 느리다
  const z = el.firstElementChild, lim = el.offsetWidth * 269 / 187, top = Math.round(max * 100) - 70, at = i => (70 + i) / 100; let a = 0, b = top + 1, i = Math.min(top, 40);
  for (let n = 0; b - a > 1; n++) { z.style.zoom = at(i); const H = el.offsetHeight, g = Math.floor(at(i) * Math.sqrt(lim / H) * 100) - 70; if (H <= lim) a = i; else b = i; i = n < 3 && g > a && g < b ? g : n < 5 ? (H <= lim ? a + 1 : b - 1) : (a + b) >> 1; }
  z.style.zoom = at(a); return at(a); }
const hazard = j => (j.it.h || []).length > 0;
const none = t => `<p class="sum">${t}</p>`;

/** 목록에 적는 MSDS 번호 */
const numT = it => it.msds !== 'y' ? '' : it.no === '-' ? (it.h || []).length ? '<b>MSDS 번호 없음</b>' : '' : (it.no || '').split(',').map(s => s.trim()).filter(Boolean).map(s => nb(esc(s))).join('<br>');
// ── 서류 목록. need 는 이 서류가 필요한지, why 는 근거
const DOC = {
  list: { t: 'MSDS 목록과 관리대장', d: '제품마다 공급자, 공정, 신호어, 법정 목록, 개정일, 게시 장소', land: 1, law: '산업안전보건법 제114조제1항', f(S, R, X) {
    const row = j => { if (!j) return `<tr class="s3">${'<td></td>'.repeat(13)}</tr>`; const it = j.it, L = partsOf(it, X); return `<tr><td class="c">${R.J.indexOf(j) + 1}</td><td><b>${esc(nm(it))}</b>${it.use ? `<br><small>${esc(it.use)}</small>` : ''}${numT(it) ? `<br><small>${numT(it)}</small>` : ''}</td><td>${esc(it.maker || '')}${it.tel ? `<br><small>${nb(esc(it.tel))}</small>` : ''}</td><td>${esc(pnames(S, it))}</td><td class="c">${esc(it.amt || '')}</td>${it.msds === 'out' ? '<td class="c" colspan="2"><small>MSDS 제외 제품</small></td>' : `<td class="c">${picsOf(L, 7)}</td><td class="c">${sigOf(L)}</td>`}<td class="c">${mark(j.v('env'))}</td><td class="c">${mark(j.v('exam'))}</td><td class="c">${mark(j.v('ctl'))}</td><td class="c">${mark(j.v('sp'))}</td><td class="c">${it.msds === 'ask' ? '<b>요청 중</b>' : `<small>${dt(it.rev)}</small>`}</td><td>${esc(it.at || '')}</td></tr>`; };
    return `${head('물질안전보건자료(MSDS) 목록과 관리대장')}${cap(S, `<th>작성일</th><td>${day(S.day)}</td>`)}<table class="sheet"><thead><tr><th style="width:4%">번호</th><th style="width:15%">제품명과 용도</th><th style="width:11.5%">공급자와 전화</th><th style="width:8%">쓰는 공정</th><th style="width:6%">월<br>사용량</th><th style="width:12%">그림문자</th><th style="width:5%">신호어</th><th style="width:5.5%">작업환경<br>측정</th><th style="width:5.5%">특수건강<br>진단</th><th style="width:5.5%">관리대상<br>유해물질</th><th style="width:5.5%">특별관리<br>물질</th><th style="width:8%">MSDS<br>개정일</th><th style="width:8.5%">게시 장소</th></tr></thead><tbody>${pad(R.J, 10, row)}</tbody></table>${src('근거: 산업안전보건법 제114조제1항, 시행규칙 제167조. 조건 확인은 가루나 흄이 생길 때처럼 작업 조건에 따라 해당한다는 뜻이고, 자세한 까닭은 제품별 법정 목록 판단표에 있습니다.')}`; } },
  rule: { t: '작업공정별 관리 요령', d: '제품마다 한 장. 작업장에 붙이는 게시물', law: '산업안전보건법 제114조제2항, 시행규칙 제168조', per: 'it', need: hazard, f(S, R, X, o = {}) { const L = R.J.filter(j => o.id ? j.it.id === o.id : hazard(j)); return L.map((j, i) => i ? `<section class="brk">${rule1(S, X, j)}</section>` : rule1(S, X, j)).join('') || none('유해성·위험성 분류를 넣은 제품이 없습니다.'); } },
  group: { t: '공정별 관리 요령 묶음표', d: '한 공정에서 쓰는 제품을 표 하나로', land: 1, law: '시행규칙 제168조제3항', per: 'pr', f(S, R, X, o = {}) {
    const L = R.P.filter(p => o.id ? p.pr.id === o.id : p.items.some(hazard)); const one = p => `${`<h1>${esc(p.pr.t || '공정')} 관리 요령</h1>`}${cap(S, `<th>장소</th><td>${or(p.pr.place, 90)}</td>`)}<table class="sheet"><thead><tr><th style="width:15%">제품명과 신호어</th><th style="width:19%">유해성·위험성</th><th style="width:27%">취급 주의사항</th><th style="width:14%">적절한 보호구</th><th style="width:25%">응급조치와 사고 시 대처</th></tr></thead><tbody>${p.items.filter(hazard).map(j => { const T = textsOf(j), P = partsOf(j.it, X), A = T.aid.filter(t => /^(눈|피부|흡입|삼킴)/.test(t)); return `<tr><td class="c"><b>${esc(nm(j.it))}</b><br>${picsOf(P, 9)}${P.sig ? `<br>${sigOf(P)}` : ''}</td><td>${hazLine(hazOf(j.it.h, X.ph))}</td><td>${ul(short(T.do, 5))}</td><td>${T.ppe.map(x => esc(x.t)).join('<br>')}</td><td>${ul([...short(A, 3), T.spill[0]].filter(Boolean))}</td></tr>`; }).join('')}</tbody></table>${src('근거: 산업안전보건법 제114조제2항, 시행규칙 제168조제3항. 유해성·위험성이 비슷한 제품을 묶어 게시할 수 있습니다.')}`;
    return L.map((p, i) => i ? `<section class="brk">${one(p)}</section>` : one(p)).join('') || none('공정에 이은 제품이 없습니다. 제품 화면에서 쓰는 공정을 고르세요.'); } },
  why: { t: '제품별 법정 목록 판단표', d: '성분과 함유량, 기준, 해당하는 목록과 까닭', land: 1, law: '시행규칙 별표 21과 22, 안전보건규칙 별표 12', f(S, R) {
    const one = j => { const C = j.comps, K = j.L.filter(l => l.kind); return `<tr class="u"><th colspan="8">${esc(nm(j.it))} <small>${esc([j.it.maker, D.ok(j.it.rev) ? `MSDS 개정일 ${D.ko(j.it.rev)}` : ''].filter(Boolean).join(', '))}</small></th></tr>${C.map(c => { const at = k => { const L = c.L.filter(l => l.k === k); return L.length ? L.map(l => `${l.v === 'y' ? '<b>해당</b>' : esc(verdict(l))}`).join('<br>') : '-'; }; return `<tr><td>${esc(c.nm)}</td><td class="c">${nb(esc(c.c.cas || ''))}</td><td class="c">${esc(pctT(c.c.pct) || '모름')}</td>${c.sub ? `<td class="c sm">${at('env')}</td><td class="c sm">${at('exam')}</td><td class="c sm">${at('ctl')}</td><td class="c sm">${at('sp')}</td><td class="c sm">${[...c.L.filter(l => (l.k === 'permit' || l.k === 'ban') && on(l.v)).map(l => `${LIST.find(x => x[0] === l.k)[1]}: ${verdict(l)}`), ...(c.L.some(l => l.k === 'limit') ? ['허용기준 있음'] : [])].map(esc).join('<br>') || '-'}</td>` : '<td colspan="5" class="sm">자료에 없는 성분입니다. CAS 번호로 목록을 직접 확인하세요.</td>'}</tr>`; }).join('')}${K.length ? `<tr><td>${esc(KIND.find(k => k[0] === j.it.kind)[1])}</td><td class="c">-</td><td class="c">-</td><td class="c sm">${K[0].v === 'y' ? '<b>해당</b>' : esc(K[0].q)}</td><td class="c sm">${K[1].v === 'y' ? '<b>해당</b>' : esc(K[1].q)}</td><td class="c">-</td><td class="c">-</td><td class="c">-</td></tr>` : ''}${!C.length && !K.length ? '<tr><td colspan="8">적은 성분이 없습니다.</td></tr>' : ''}`; };
    return `${head('제품별 법정 목록 판단표')}${cap(S, `<th>작성일</th><td>${day(S.day)}</td>`)}<table class="sheet"><thead><tr><th style="width:17%">성분</th><th style="width:9%">CAS 번호</th><th style="width:9%">함유량</th><th style="width:14%">작업환경측정</th><th style="width:14%">특수건강진단</th><th style="width:13%">관리대상 유해물질</th><th style="width:12%">특별관리물질</th><th style="width:12%">그 밖</th></tr></thead><tbody>${R.J.map(one).join('') || '<tr><td colspan="8">적은 제품이 없습니다.</td></tr>'}</tbody></table>${src('기준: 작업환경측정과 특수건강진단 대상은 1% 이상(벤조트리클로라이드 0.5% 이상), 관리대상 유해물질은 1% 이상, 특별관리물질은 0.1% 이상이고 안전보건규칙 별표 12에 0.3%로 적힌 물질은 0.3% 이상입니다. 허가대상은 1% 초과(벤조트리클로라이드 0.5% 초과)입니다. 함유량을 모르는 성분은 공급자에게 확인하세요.')}`; } },
  env: { t: '작업환경측정 대상 유해인자 목록', d: '공정마다 무엇을 측정하는지. 측정기관에 보내는 표', land: 1, law: '산업안전보건법 제125조, 시행규칙 제186조와 별표 21', f(S, R) {
    const rows = R.P.filter(p => p.env.length).map(p => { const n = nextEnv(p.pr.last); return p.env.map((e, i) => `<tr>${i ? '' : `<td rowspan="${p.env.length}"><b>${esc(p.pr.t)}</b><br><small>${esc(p.pr.place || '')}</small></td><td rowspan="${p.env.length}" class="c">${esc(p.pr.n || '')}</td>`}<td>${esc(e.t)}</td><td>${esc(e.from.join(', '))}</td><td>${e.out ? `측정 제외: ${e.out}` : e.v === 'y' ? '<b>측정 대상</b>' : `확인: ${esc(e.v === 'c' ? e.q : V[e.v])}`}</td>${i ? '' : `<td rowspan="${p.env.length}" class="c">${dt(p.pr.last) || (p.must.length ? '아직 없음' : '-')}</td><td rowspan="${p.env.length}" class="c">${!p.must.length ? '-' : n ? `${dt(n.from)}<br>~ ${dt(n.to)}` : '대상이 된 날부터<br>30일 안'}</td>`}</tr>`).join(''); }).join('');
    const A = R.P.filter(p => p.allow && p.g !== null); return `${head('작업환경측정 대상 유해인자 목록')}${cap(S, `<th>작성일</th><td>${day(S.day)}</td>`)}<table class="sheet"><thead><tr><th style="width:15%">공정과 장소</th><th style="width:7%">근로자 수</th><th style="width:19%">유해인자</th><th style="width:20%">들어 있는 제품</th><th style="width:19%">판단</th><th style="width:9%">지난 측정일</th><th style="width:11%">다음 측정 기간</th></tr></thead><tbody>${rows || '<tr><td colspan="7">측정 대상 유해인자가 있는 공정이 없습니다.</td></tr>'}</tbody></table>
${A.length ? `<h2>허용소비량 계산</h2><table class="sheet"><tr><th>공정</th><th>작업장 공기 부피</th><th>허용소비량</th><th>실제 소비량</th><th>결과</th></tr>${A.map(p => `<tr><td>${esc(p.pr.t)}</td><td class="c">${p.allow.vol}㎥${p.allow.vol > 150 ? ' (150㎥로 계산)' : ''}</td><td class="c">1시간에 ${p.allow.g}g</td><td class="c">1시간에 ${p.g}g</td><td class="c">${p.pr.under ? '지하실이나 환기가 불충분한 곳이라 적용하지 않음' : p.light ? '이하. 특별관리물질 말고는 측정하지 않을 수 있음' : '초과. 측정 대상'}</td></tr>`).join('')}</table>` : ''}
${src('주기: 반기에 1회 이상이고, 앞 측정에서 3개월 이상 지나야 합니다. 노출기준을 넘으면 3개월에 1회 이상으로 늘어나는 경우가 있고, 최근 2회 연속 노출기준 미만이면 연 1회로 줄일 수 있습니다(허가대상과 특별관리물질 제외, 시행규칙 제190조). 소음과 고열은 이 표에 없으니 따로 확인하세요.')}`; } },
  exam: { t: '특수건강진단 대상과 시기', d: '공정마다 받아야 하는 건강진단과 다음 날짜', land: 1, law: '산업안전보건법 제130조, 시행규칙 제201조와 별표 22, 23', f(S, R) {
    const rows = R.P.filter(p => p.exam.length).map(p => p.exam.map((e, i) => `<tr>${i ? '' : `<td rowspan="${p.exam.length}"><b>${esc(p.pr.t)}</b></td><td rowspan="${p.exam.length}" class="c">${esc(p.pr.n || '')}</td>`}<td>${esc(e.t)}</td><td>${esc(e.from.join(', '))}</td><td>${e.v === 'y' ? '<b>대상</b>' : `확인: ${esc(e.v === 'c' ? e.q : V[e.v])}`}</td><td class="c">${nb(`${e.when[0]}개월 안`)}</td><td class="c">${nb(`${e.when[1]}개월`)}</td><td class="c">${D.ok(p.pr.exam) ? dt(nextExam(p.pr.exam, e.when[1])) : ''}</td></tr>`).join('')).join('');
    return `${head('특수건강진단 대상과 시기')}${cap(S, `<th>작성일</th><td>${day(S.day)}</td>`)}<table class="sheet"><thead><tr><th style="width:13%">공정</th><th style="width:7%">근로자 수</th><th style="width:19%">대상 유해인자</th><th style="width:19%">들어 있는 제품</th><th style="width:16%">판단</th><th style="width:9%">배치 뒤<br>첫 검진</th><th style="width:7%">주기</th><th style="width:10%">다음 검진</th></tr></thead><tbody>${rows || '<tr><td colspan="8">특수건강진단 대상 유해인자가 있는 공정이 없습니다.</td></tr>'}</tbody></table>${src('배치하기 전에 배치전건강진단을 먼저 합니다(산업안전보건법 제130조제2항). 노출기준 이상으로 측정된 공정과 직업병 유소견자가 나온 공정은 다음 검진 주기를 2분의 1로 줄입니다(시행규칙 제202조제2항). 노출되는 근로자인지는 검진기관과 상의해 정하세요. 소음, 야간작업, 진동, 방사선은 이 표에 없습니다.')}`; } },
};

return { DOC, NOH, blank, box, cap, cmrOf, day, dt, fitOne, gear, hazLine, hazard, head, mainSub, mark, nb, nl, nm, none, numT, one, or, pad, pg, picsOf, pnames, pp, procs, short, sigOf, sign, src, textsOf, ul, verdict, when };
})();
const $sign = (() => {

// 게시물에 쓰는 금지 표지. 흰 바탕, 빨간 동그라미와 빗금, 검은 그림(시행규칙 별표 7의 금지표지 색)
const K = '#15191B', RED = '#C8102E';
const G = {
  nogo: `<circle cx="100" cy="52" r="15" fill="${K}"/><path d="M76 74H124C131 74 135 79 135 86V122H123V94H119V160H103V126H97V160H81V94H77V122H65V86C65 79 69 74 76 74Z" fill="${K}"/>`,
  nosmoke: `<path d="M38 104H132V120H38Z" fill="${K}"/><path d="M138 104H146V120H138ZM152 104H160V120H152Z" fill="${K}"/><path d="M142 94C142 82 128 84 128 72S140 62 138 50M156 94C156 78 142 78 144 66S156 58 152 46" fill="none" stroke="${K}" stroke-width="6" stroke-linecap="round"/>`,
  nofood: `<path d="M102 76H146L139 148H109Z" fill="${K}"/><path d="M98 66H150V74H98Z" fill="${K}"/><path d="M127 66L135 40" stroke="${K}" stroke-width="6" stroke-linecap="round"/><path d="M42 104C42 88 90 88 90 104ZM42 126H90V130C90 140 84 144 76 144H56C48 144 42 140 42 130Z" fill="${K}"/><path d="M38 110H94V120H38Z" fill="${K}"/>`,
  nofire: `<path d="M94 92H108V158H94Z" fill="${K}"/><path d="M101 38C112 54 126 62 126 80C126 92 116 100 101 100S76 92 76 80C76 70 84 66 86 56C92 60 94 64 95 70C100 62 102 52 101 38Z" fill="${K}"/><path d="M101 72C107 80 110 82 110 88C110 93 106 96 101 96S92 93 92 88C92 82 97 80 101 72Z" fill="#fff"/>`,
};
const SIGNNAME = { nogo: '출입금지', nosmoke: '금연', nofood: '음식물 금지', nofire: '화기금지' };
const sign = (id, { cls = '', alt = SIGNNAME[id] } = {}) => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 200 200" role="img" aria-label="${alt}"><circle cx="100" cy="100" r="90" fill="#fff" stroke="${RED}" stroke-width="18"/>${G[id]}<path d="M37 37L163 163" stroke="${RED}" stroke-width="17"/></svg>`;

return { SIGNNAME, sign };
})();
const $docs2 = (() => {
const { DOC, nl, nb, dt, blank, or, day, box, pg, pp, gear, one, src, head, pad, ul, nm, cap, procs, pnames, mainSub, textsOf, cmrOf, short, hazard, none, sigOf, picsOf } = $docs;
const { esc, partsOf, labelPages } = $label;
const { PTYPE, sever } = $ghs;
const { PICMEAN } = $pict;
const { D } = $day;
const { on, V, pctT } = $judge;
const { sign, SIGNNAME } = $sign;
// 서류 뒤쪽 열 종: 경고표지(워드용), 고지문, 취급일지, 교육일지, 교육 자료, 요청서, 게시 문구, 점검표, 도입 확인표, 비상 대응표







const ps = (id, mm = 60) => `<span class="pg ps" data-p="${id}" data-s="${mm}" style="width:${mm}mm;height:${mm}mm">${sign(id)}</span>`;
const uniq = L => [...new Set(L)], brk = L => L.map((h, i) => i ? `<section class="brk">${h}</section>` : h).join('');
/** 특별관리물질이 든 제품. 물질마다 묶는다 */
function spOf(R) { const m = new Map(); for (const j of R.J) for (const l of j.of('sp')) if (on(l.v)) { const k = l.t; if (!m.has(k)) m.set(k, { t: k, sub: l.sub, L: [] }); m.get(k).L.push({ j, l }); } return [...m.values()]; }
const ctlAny = R => R.J.some(j => on(j.v('ctl'))), any = (R, f) => R.J.some(j => (j.it.h || []).some(k => f.test(k)));

const labelTable = (it, X) => { const L = partsOf(it, X), who = [it.maker, it.addr, it.tel].filter(Boolean).map(esc).join(', '); return `<table class="lbt"><tr><td class="c"><h1>${esc(nm(it))}</h1></td></tr><tr><td class="c">${picsOf(L, 30)}${L.sig ? `<p class="sgn">${L.sig}</p>` : ''}</td></tr><tr><td><p><b>유해·위험 문구</b></p>${ul(L.H.map(x => x[1]))}</td></tr><tr><td><p><b>예방조치 문구</b></p>${L.p.map((x, i) => x.length ? `<p><b>${PTYPE[i]}</b> ${x.map(y => esc(y[1])).join(' ')}</p>` : '').join('')}</td></tr><tr><td>${who ? `공급자: ${who}` : '공급자: 이름, 주소, 긴급전화번호를 적습니다'}</td></tr></table>`; };

// 시행규칙 별표 5 제6호의 교육 내용과 제169조제1항의 교육 시기
const SIX = ['대상화학물질의 명칭(또는 제품명)', '물리적 위험성 및 건강 유해성', '취급상의 주의사항', '적절한 보호구', '응급조치 요령 및 사고시 대처방법', '물질안전보건자료 및 경고표지를 이해하는 방법'], WHEN = [['put', '취급 작업에 배치'], ['new', '새 물질 도입'], ['chg', '유해성·위험성 정보 변경']];

const D2 = {
  label: { t: '경고표지', d: '옮겨 담은 통에 붙이는 표지. 라벨지 크기를 골라 찍습니다', law: '산업안전보건법 제115조제2항, 시행규칙 제170조', per: 'it', f(S, R, X, o = {}) { const L = R.J.filter(j => o.id ? j.it.id === o.id : hazard(j)); return brk(L.map(j => labelTable(j.it, X))) || none('유해성·위험성 분류를 넣은 제품이 없습니다.'); } },
  notice: { t: '특별관리물질 고지문', d: '발암성, 생식세포 변이원성, 생식독성 가운데 무엇인지 알리는 게시물', law: '안전보건규칙 제440조', off: R => spOf(R).length ? '' : '특별관리물질이 든 제품이 없습니다.', f(S, R, X) {
    const L = spOf(R); return brk(L.map(({ t, sub, L: P }) => { const c = cmrOf(sub, sub?.ref?.k || []), T = textsOf(P[0].j), pr = uniq(P.flatMap(p => procs(S, p.j.it).map(x => x.t))).filter(Boolean), k = c.join(' ');
      const tell = [/발암성/.test(k) && '암을 일으키거나 일으킬 수 있는 물질입니다.', /변이원성/.test(k) && '유전자를 바꾸어 자손에게 이어질 수 있는 물질입니다.', /생식독성/.test(k) && '임신과 태아에 해를 줄 수 있는 물질입니다. 임신했거나 임신을 준비하면 먼저 알립니다.'].filter(Boolean);
      return one(`<p class="kick">특별관리물질 고지</p><h1 class="xl">${esc(t)}</h1><p class="lead">이 물질은 안전보건규칙 별표 12의 <b>특별관리물질</b>입니다.</p><table class="big rl"><tr><th>구분</th><td class="xlg">${c.length ? c.map(x => `<b>${esc(x)}</b>`).join('<br>') : blank(200)}</td></tr><tr><th>뜻</th><td>${ul(tell) || blank(200)}</td></tr><tr><th>든 제품</th><td>${P.map(p => `${esc(nm(p.j.it))}${p.l.pct ? ` (${esc(pctT(p.l.pct))})` : ''}${p.l.v === 'y' ? '' : ` <small>확인: ${esc(p.l.q || V[p.l.v])}</small>`}`).join('<br>')}</td></tr><tr><th>쓰는 공정</th><td>${esc(pr.join(', ')) || blank(160)}</td></tr><tr><th>지킬 것</th><td>${ul(['맡은 사람 말고는 이 물질을 쓰는 곳에 들어오지 않습니다.', '국소배기장치를 켠 뒤에 작업합니다.', '작업한 날마다 취급일지에 이름, 취급량, 작업내용, 착용한 보호구를 적습니다.', '작업장에서 먹거나 담배를 피우지 않고, 나갈 때 손과 얼굴을 씻습니다.'])}</td></tr><tr><th>보호구</th><td>${gear(T.ppe, 14)}</td></tr></table>${src('근거: 안전보건규칙 제440조. 구분은 고용노동부 노출기준 고시와 유럽연합 등의 분류를 옮겼습니다. 공급자가 준 물질안전보건자료 11번 항목과 맞추어 보세요.')}`); })) || none('특별관리물질이 든 제품이 없습니다.'); } },
  log: { t: '특별관리물질 취급일지', d: '이름, 물질, 취급량, 작업내용, 보호구, 사고를 적는 표', land: 1, law: '안전보건규칙 제439조', hs: .86, off: R => spOf(R).length ? '' : '특별관리물질이 든 제품이 없습니다.', f(S, R, X, o = {}) {
    const N = spOf(R), rows = o.blank ? [] : (S.log?.sp || []).slice().sort((a, b) => a.d < b.d ? -1 : 1), row = x => x ? `<tr><td class="c">${dt(x.d)}</td><td class="c">${esc(x.who)}</td><td>${esc(x.t)}</td><td class="c">${esc(x.amt)}</td><td>${esc(x.job)}</td><td>${esc(x.ppe)}</td><td>${nl(x.acc)}</td><td></td></tr>` : `<tr class="s3">${'<td></td>'.repeat(8)}</tr>`;
    return `${head('특별관리물질 취급일지')}${cap(S, `<th>기간</th><td>${blank(120)}</td>`)}<p class="sum">취급하는 특별관리물질: ${N.map(x => `<b>${esc(x.t)}</b>`).join(', ') || blank(260)}</p><table class="sheet"><thead><tr><th style="width:9%">날짜</th><th style="width:10%">근로자 이름</th><th style="width:14%">물질 이름</th><th style="width:9%">취급량</th><th style="width:19%">작업내용</th><th style="width:15%">착용한 보호구</th><th style="width:17%">누출·오염·흡입 사고의 피해와 조치</th><th style="width:7%">확인</th></tr></thead><tbody>${pad(rows, 12, row)}</tbody></table>${src('근거: 산업안전보건법 제164조제1항제3호, 안전보건규칙 제439조. 사고가 없으면 비워 둡니다.')}`; } },
  edu: { t: 'MSDS 교육일지', d: '교육 시기, 내용 여섯 가지, 참석자 명단', law: '산업안전보건법 제114조제3항, 시행규칙 제169조와 별표 5', f(S, R, X, o = {}) {
    const e = o.edu || {}, J = R.J.filter(j => !e.it?.length || e.it.includes(j.it.id)).filter(hazard), P = (e.who || '').split(/[,，\n]/).map(s => s.trim()).filter(Boolean), n = Math.max(J.length > 5 ? 30 : 12, Math.ceil(P.length / 2) * 2), half = n / 2;
    return `${head('물질안전보건자료(MSDS) 교육일지')}<table class="meta"><tr><th>회사</th><td>${or(S.co.name, 130)}</td><th>교육 날짜</th><td>${day(e.d)}</td></tr><tr><th>장소</th><td>${or(e.place, 130)}</td><th>시간</th><td>${or(e.time, 130)}</td></tr><tr><th>강사</th><td>${or(e.by, 130)}</td><th>대상 공정</th><td>${or((e.pr || []).map(id => S.pr.find(p => p.id === id)?.t).filter(Boolean).join(', '), 130)}</td></tr><tr><th>교육 시기</th><td colspan="3">${WHEN.map(([k, t]) => `${box(e.kind === k)} ${t}`).join(' &nbsp;&nbsp; ')}</td></tr></table>
<h2>교육한 제품</h2><table class="sheet"><tr><th style="width:22%">제품명</th><th style="width:26%">그림문자와 신호어</th><th>유해성·위험성</th></tr>${J.length ? short(J, 12).map(j => { const L = partsOf(j.it, X), A = sever(L.H).map(x => x[1]); return `<tr><td><b>${esc(nm(j.it))}</b></td><td class="c">${nb(`${picsOf(L, 8)} ${sigOf(L)}`)}</td><td>${esc(short(A, 4).join(', '))}${A.length > 4 ? ` 등 ${A.length}가지` : ''}</td></tr>`; }).join('') : pad([], 4, () => '<tr class="s3"><td></td><td></td><td></td></tr>')}</table>${J.length > 12 ? `<p>그 밖의 제품 ${J.length - 12}가지는 물질안전보건자료 목록에 있습니다.</p>` : ''}
<h2>교육 내용</h2><table class="sheet"><tr><th style="width:7%">확인</th><th>시행규칙 별표 5의 교육 내용</th><th style="width:38%">쓴 자료</th></tr>${SIX.map((t, i) => `<tr><td class="c">${box(e.six?.[i])}</td><td>${t}</td>${i ? '' : `<td rowspan="6">${nl(e.mat || '')}</td>`}</tr>`).join('')}</table>
<div class="avoid"><h2>참석한 사람</h2><table class="sheet sig"><tr><th style="width:8%">번호</th><th style="width:18%">이름</th><th>서명</th><th style="width:8%">번호</th><th style="width:18%">이름</th><th>서명</th></tr>${Array.from({ length: half }, (_, i) => `<tr class="s2"><td class="c">${i + 1}</td><td class="c">${esc(P[i] || '')}</td><td></td><td class="c">${half + i + 1}</td><td class="c">${esc(P[half + i] || '')}</td><td></td></tr>`).join('')}</table></div>${src('근거: 시행규칙 제169조제3항은 교육시간과 내용 등을 기록하여 보존하도록 정합니다. 유해성·위험성이 비슷한 제품은 묶어서 교육할 수 있고, 교육한 시간만큼 안전보건교육을 한 것으로 봅니다.')}`; } },
  teach: { t: 'MSDS 교육 자료', d: '그림문자 뜻, 우리 제품, 보호구와 응급조치, 확인 문제', law: '시행규칙 별표 5', f(S, R, X) {
    const J = R.J.filter(hazard), ids = uniq(J.flatMap(j => partsOf(j.it, X).pics)).sort(), all = Object.keys(PICMEAN), use = id => J.filter(j => partsOf(j.it, X).pics.includes(id)).map(j => nm(j.it)), P = uniq(J.flatMap(j => textsOf(j).ppe.map(p => p.id + '|' + p.t))).map(s => s.split('|')).sort((a, b) => a[0] < b[0] ? -1 : 1), gc = P.some(p => p[1].length > 13) ? 2 : 3; // 이름이 긴 보호구가 있으면 두 칸으로 놓는다
    const table = (L, own) => `<table class="sheet pics"><tr><th style="width:15%">그림문자</th><th style="width:20%">이름</th><th>뜻</th>${own ? '<th style="width:32%">우리 회사 제품</th>' : ''}</tr>${L.map(id => `<tr><td class="c">${pg(id, 15)}</td><td class="c"><b>${PICMEAN[id][0]}</b></td><td>${PICMEAN[id][1]}</td>${own ? `<td>${esc(use(id).join(', ')) || '-'}</td>` : ''}</tr>`).join('')}</table>`;
    const Q = quiz(J, X), pr = x => `<div class="avoid"><h2>${esc(x.t || '공정')}</h2><table class="sheet"><tr><th style="width:21%">제품</th><th style="width:26%">가장 조심할 것</th><th style="width:22%">보호구</th><th>몸에 닿거나 마셨을 때</th></tr>${R.J.filter(j => hazard(j) && (j.it.pr || []).includes(x.id)).map(j => { const T = textsOf(j), L = partsOf(j.it, X), top = sever(L.H).slice(0, 2).map(y => y[1]); return `<tr><td><b>${esc(nm(j.it))}</b>${L.sig ? `<br>${sigOf(L)}` : ''}</td><td>${esc(top.join(', '))}</td><td>${T.ppe.map(p => esc(p.t)).join('<br>')}</td><td>${ul(short(T.aid.filter(t => /^(눈|피부|흡입)/.test(t)), 3))}</td></tr>`; }).join('')}</table></div>`, PR = S.pr.filter(p => R.J.some(j => hazard(j) && (j.it.pr || []).includes(p.id)));
    return `<p class="kick">물질안전보건자료(MSDS) 교육</p><h1>${S.co.name ? `${esc(S.co.name)} ` : ''}화학물질 안전 교육 자료</h1><p>우리가 쓰는 제품 ${J.length}가지를 다룹니다. 물질안전보건자료 원본은 ${or(uniq(R.J.map(j => j.it.at).filter(Boolean)).join(', '), 120)}에 있습니다.</p><h2>1. 그림문자가 말하는 것</h2>${table(ids.length ? ids : all, ids.length > 0)}
<section class="brk"><h2>2. 표지에서 먼저 볼 세 가지</h2>${ul(['신호어. “위험”은 해가 더 크고 “경고”는 그보다 작습니다. 신호어가 없는 제품도 있습니다.', '유해·위험 문구. 무엇이 어떻게 해로운지 한 줄씩 적혀 있습니다.', '예방조치 문구. 예방, 대응, 저장, 폐기 순서로 무엇을 해야 하는지 적혀 있습니다.'])}<h2>3. 물질안전보건자료에서 찾아볼 곳</h2><table class="sheet"><tr><th style="width:22%">알고 싶은 것</th><th>볼 항목</th></tr>${[['무엇이 해로운가', '2번 유해성·위험성'], ['몸에 닿거나 마셨을 때', '4번 응급조치 요령'], ['불이 났을 때', '5번 폭발·화재 시 대처방법'], ['새거나 쏟았을 때', '6번 누출 사고 시 대처방법'], ['다룰 때와 보관할 때', '7번 취급 및 저장방법'], ['보호구', '8번 노출방지 및 개인보호구']].map(([a, b]) => `<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join('')}</table><h2>4. 우리가 쓰는 보호구</h2><table class="grid3"><tr>${P.length ? chunk(P, gc).map(r => r.map(([id, t]) => `<td class="no0" style="width:${gc === 2 ? 50 : 33}%">${nb(`${pp(id, 14)} <b>${esc(t)}</b>`)}</td>`).join('') + '<td class="no0"></td>'.repeat(gc - r.length)).join('</tr><tr>') : '<td class="no0">보호구를 고른 제품이 없습니다.</td>'}</tr></table></section>
<section class="brk"><h2>5. 공정마다 조심할 것</h2>${PR.map(pr).join('') || none('공정에 이은 제품이 없습니다.')}</section><section class="brk"><h2>6. 확인 문제</h2><table class="sheet qz"><tr><th style="width:7%">번호</th><th>문제</th><th style="width:16%">답</th></tr>${Q.map(([q], i) => `<tr class="s5"><td class="c">${i + 1}</td><td>${esc(q)}</td><td class="c">O &nbsp;&nbsp; X</td></tr>`).join('')}</table><p>이름: ${blank(150)}</p><h2>강사용 답</h2>${ul(Q.map(([, a, w], i) => `${i + 1}번 ${a}. ${w}`))}</section>`; } },
  ask: { t: 'MSDS 요청서', d: '공급자마다 한 장. 빠진 자료와 모르는 함유량을 묻는 편지', law: '산업안전보건법 제111조', off: R => asks(R).length ? '' : '자료를 받아야 하는 제품이나 함유량을 모르는 성분이 없습니다.', f(S, R) {
    const L = asks(R); return brk(L.map(([maker, J]) => `<h1 class="c">물질안전보건자료(MSDS) 요청</h1><table class="meta"><tr><th>받는 곳</th><td>${or(maker, 200)}</td></tr><tr><th>보내는 곳</th><td>${or(S.co.name, 200)}</td></tr><tr><th>담당</th><td>${or([S.co.who, S.co.tel].filter(Boolean).join(', '), 200)}</td></tr><tr><th>날짜</th><td>${day(S.day)}</td></tr></table><p>귀사의 제품을 쓰고 있습니다. 아래 자료를 보내 주시기 바랍니다. 물질안전보건자료대상물질을 양도하거나 제공하는 자는 물질안전보건자료를 제공해야 하고(산업안전보건법 제111조제1항), 받은 쪽이 요청하면 다시 제공해야 합니다(시행규칙 제160조제2항). 제공하는 자료에는 안전보건공단 시스템에 제출할 때 받은 번호를 반영해야 합니다(시행규칙 제160조제1항).</p><table class="sheet big2"><tr><th style="width:26%">제품명</th><th>요청하는 내용</th></tr>${J.map(j => `<tr><td><b>${esc(nm(j.it))}</b>${j.it.use ? `<br><small>${esc(j.it.use)}</small>` : ''}</td><td>${ul(wants(j))}</td></tr>`).join('')}</table><h2>함유량을 묻는 까닭</h2><p>작업환경측정과 특수건강진단 대상인지, 관리대상 유해물질과 특별관리물질인지가 성분의 함유량(1%, 0.3%, 0.1%)으로 갈립니다. 정확한 값을 적기 어려우면 이 기준을 넘는지만 알려 주셔도 됩니다.</p><h2>받을 곳</h2><p>전자우편: ${blank(260)}</p><p>팩스: ${blank(260)}</p><p class="end">${day(S.day)}</p><p class="end">${or(S.co.name, 160)} ${S.co.ceo ? `대표 ${esc(S.co.ceo)}` : ''}</p>`)) || none('자료를 받아야 하는 제품이나 함유량을 모르는 성분이 없습니다.'); } },
  post: { t: '작업장 게시 문구', d: '관계자 외 출입금지, 금연과 음식물 금지, 저장장소 표시', law: '안전보건규칙 제443조, 제446조, 제447조', off: R => ctlAny(R) ? '' : '관리대상 유해물질이 든 제품이 없습니다.', f(S, R) {
    const N = uniq(R.J.filter(j => on(j.v('ctl'))).map(j => nm(j.it))), list = N.length ? `<p class="xs">쓰는 제품: ${esc(N.join(', '))}</p>` : ''; const post = (p, t, s, b, law) => `<div class="post"><p class="c">${p}</p><p class="big1">${t}</p><p class="big2">${s}</p>${b}<p class="law">${law}</p></div>`;
    return brk([post(ps('nogo', 105), '관계자 외 출입금지', '관리대상 유해물질을 쓰는 곳입니다', list, '안전보건규칙 제446조제1항'), post(`${ps('nosmoke', 82)} ${ps('nofood', 82)}`, '담배와 음식물 금지', '이곳에서 담배를 피우거나 먹고 마시지 않습니다', list, '안전보건규칙 제447조제1항'), post(ps('nogo', 105), '유해물질 저장장소', '맡은 사람 말고는 들어오지 않습니다', `<p class="xs">${nb(`담당 ${or(S.co.who, 90)}`)} &nbsp; ${nb(`연락처 ${or(S.co.tel, 120)}`)}</p>`, '안전보건규칙 제443조제1항')]); } },
  check: { t: '화학물질 관리 점검표', d: '달마다 돌아보는 표. 우리 회사에 해당하는 줄만 나옵니다', law: '산업안전보건법과 안전보건규칙', hs: .88, f(S, R) {
    const L = checks(R);
    return `${head('화학물질 관리 점검표')}${cap(S, `<th>점검한 날</th><td>${blank(110)}</td>`)}<table class="sheet ck"><thead><tr><th style="width:5.5%">번호</th><th>점검할 것</th><th style="width:18%">근거</th><th style="width:6%">양호</th><th style="width:6%">불량</th><th style="width:19%">고칠 것과 날짜</th></tr></thead><tbody>${L.map((x, i) => `<tr class="s2"><td class="c">${i + 1}</td><td>${x[1]}</td><td class="sm">${x[2]}</td><td></td><td></td><td></td></tr>`).join('')}</tbody></table>${src('법은 산업안전보건법, 고시는 화학물질의 분류·표시 및 물질안전보건자료에 관한 기준입니다. 점검 주기는 법에 정해져 있지 않습니다. 한 달에 한 번을 권합니다.')}`; } },
  new: { t: '새 화학물질 도입 확인표', d: '구매하기 전과 들여온 뒤에 볼 것', law: '시행규칙 제169조, 제190조, 제203조', f(S) {
    const T = (t, L) => `<h2>${t}</h2><table class="sheet ck"><tr><th style="width:8%">확인</th><th>할 일</th><th style="width:34%">적을 것</th></tr>${L.map(([a, b]) => `<tr class="s2"><td class="c">□</td><td>${a}</td><td class="sm">${b || ''}</td></tr>`).join('')}</table>`;
    return `${head('새 화학물질 도입 확인표')}<table class="meta"><tr><th>제품명</th><td>${blank(170)}</td><th>공급자</th><td>${blank(150)}</td></tr><tr><th>쓰는 공정</th><td>${blank(170)}</td><th>들어올 날</th><td>${blank(150)}</td></tr></table>${T('구매하기 전', [['공급자에게 MSDS를 받았다', '개정일'], ['2번 항목에서 그림문자, 신호어, 유해·위험 문구를 확인했다', '신호어'], ['3번 항목에서 성분의 CAS 번호와 함유량을 확인했다', ''], ['금지물질이나 허가대상 물질이 들어 있지 않다', '법 제117조, 제118조'], ['특별관리물질, 관리대상 유해물질인지 확인했다', ''], ['같은 일을 하는 덜 해로운 제품이 있는지 찾아보았다', ''], ['환기, 보호구, 소화기, 세척시설이 이 제품에 맞는다', ''], ['보관할 곳과 버리는 방법을 정했다', '']])}${T('들여온 뒤', [['목록에 올리고 MSDS를 게시하거나 비치했다', '법 제114조제1항'], ['관리 요령을 공정에 게시했다', '법 제114조제2항'], ['용기에 경고표지가 있고, 옮겨 담을 통에도 붙였다', '법 제115조제2항'], ['쓰는 사람을 교육하고 일지를 남겼다', '시행규칙 제169조제1항제2호'], ['작업환경측정 대상이면 30일 안에 측정한다', '시행규칙 제190조제1항'], ['특수건강진단 대상이면 배치하기 전에 건강진단을 받게 했다', '법 제130조제2항'], ['위험성평가에 이 제품을 넣었다', '법 제36조']])}<p>확인한 사람: ${blank(140)} &nbsp; 날짜: ${blank(120)}</p>`; } },
  emer: { t: '비상 대응표와 연락망', d: '새거나 불이 나거나 다쳤을 때 볼 한 장', law: '안전보건규칙 제436조, 제438조', f(S, R, X) {
    const J = R.J.filter(hazard); return `<h1>화학물질 비상 대응표</h1><table class="sheet tel"><tr><th>119</th><th>담당</th><th>병원</th><th>대표자</th></tr><tr><td class="c">물질 이름, 장소, 다친 사람 수를 말합니다</td><td class="c">${or(S.co.who, 80)}<br>${or(S.co.tel, 100)}</td><td class="c">${or(S.co.hosp, 80)}<br>${or(S.co.hosptel, 100)}</td><td class="c">${or(S.co.ceo, 80)}<br>${blank(100)}</td></tr></table><h2>누구나 이 순서로</h2>${ul(['작업을 멈추고 둘레 사람에게 큰 소리로 알립니다.', '바람을 등지고 물러납니다. 쓰러진 사람이 있어도 보호구 없이 들어가지 않습니다.', '119에 물질 이름을 알립니다. 이름을 모르면 용기의 표지를 읽어 줍니다.', '치울 때까지 관계없는 사람이 들어오지 않게 막고 출입금지를 써 붙입니다.', '병원에 갈 때 물질안전보건자료를 가져갑니다.'])}<h2>제품마다 할 일</h2><table class="sheet"><thead><tr><th style="width:18%">제품</th><th style="width:27%">새었을 때</th><th style="width:26%">불이 났을 때</th><th>눈과 피부에 닿았을 때</th></tr></thead><tbody>${J.map(j => { const T = textsOf(j), L = partsOf(j.it, X); return `<tr><td class="c"><b>${esc(nm(j.it))}</b><br>${picsOf(L, 8)}</td><td>${ul(T.spill)}</td><td>${ul(T.fire)}</td><td>${ul(short(T.aid.filter(t => /^(눈|피부)/.test(t)), 2)) || '해당하는 내용이 없습니다.'}</td></tr>`; }).join('') || '<tr><td colspan="4">유해성·위험성 분류를 넣은 제품이 없습니다.</td></tr>'}</tbody></table>${src('근거: 안전보건규칙 제436조(이상사태의 응급조치), 제438조(작업 중지, 대피, 출입금지 게시).')}`; } },
};
/** 달마다 볼 것 가운데 이 회사에 해당하는 줄. [_, 글, 근거] */
function checks(R) {
  const c = ctlAny(R), sp = spOf(R).length > 0, env = R.P.some(p => p.must.length), ex = R.P.some(p => p.exam.length), cor = any(R, /^skin:0/), fl = any(R, /^(fliq:[0-2]|fgas|aero|fsol)/), gas = R.J.some(j => mainSub(j).st === '가스');
  return [[1, '쓰는 제품마다 MSDS가 있고 개정일이 최신이다', '법 제114조제1항'], [1, 'MSDS를 일하는 사람이 바로 볼 수 있는 곳에 두었다', '시행규칙 제167조'], [1, '공정마다 관리 요령을 게시했다', '법 제114조제2항'], [1, '옮겨 담은 통과 분무기에 경고표지가 붙어 있다', '법 제115조제2항'], [1, '표지가 떨어지거나 지워진 통이 없다', '고시 제5조'], [1, '새로 온 사람과 새 제품에 대해 교육하고 일지를 남겼다', '시행규칙 제169조'], [1, '뚜껑이 닫혀 있고 새는 곳이 없다', '안전보건규칙 제433조, 제443조'], [1, '보호구가 사람 수만큼 있고, 정화통을 갈 때가 지나지 않았다', '안전보건규칙 제32조'],
      [c, '국소배기장치가 켜지고 빨아들인다', '안전보건규칙 제422조, 제429조'], [c, '저장장소에 관계자 외 출입금지 표시가 있고 증기가 밖으로 빠진다', '안전보건규칙 제443조'], [c, '금연과 음식물 금지를 게시했다', '안전보건규칙 제447조'], [c, '빈 통을 밀폐하거나 바깥 정해진 곳에 모아 두었다', '안전보건규칙 제444조'], [c, '손과 얼굴을 씻는 곳에 물과 비누가 있다', '안전보건규칙 제448조'], [cor, '눈과 몸을 바로 씻을 수 있는 세척시설에 물이 나온다', '안전보건규칙 제451조'], [sp, '특별관리물질 고지문이 붙어 있고 취급일지를 적고 있다', '안전보건규칙 제439조, 제440조'],
      [fl, '불이 붙는 제품 가까이에 화기와 전열기가 없다', '안전보건규칙 제239조'], [fl, '소화기가 제자리에 있고 압력이 정상이다', '안전보건규칙 제243조'], [gas, '가스 용기를 세워 묶었고 빈 용기와 나누어 두었다', '안전보건규칙 제234조'], [env, '작업환경측정 기간을 넘기지 않았다', '법 제125조'], [ex, '특수건강진단 날짜를 넘긴 사람이 없다', '법 제130조']].filter(x => x[0]);
}
const chunk = (L, n) => { const o = []; for (let i = 0; i < L.length; i += n) o.push(L.slice(i, i + n)); return o; };
/** 공급자에게 물을 것이 있는 제품을 공급자마다 묶는다 */
function asks(R) { const m = new Map(); for (const j of R.J) if (wants(j).length) { const k = (j.it.maker || '').trim(); if (!m.has(k)) m.set(k, []); m.get(k).push(j); } return [...m]; }
function wants(j) { const it = j.it, o = []; if (it.msds === 'out') return o; if (it.msds === 'ask') o.push('물질안전보건자료 전체(16개 항목). MSDS 번호가 적힌 것'); else if (it.no === '-' && (it.h || []).length) o.push('MSDS 번호(제출번호)가 적힌 지금의 물질안전보건자료. 받아 둔 자료에는 번호가 없습니다'); const u = j.comps.filter(c => !c.p.known && !c.p.rest).map(c => c.nm); if (u.length) o.push(`함유량: ${u.join(', ')}`); const e = j.comps.filter(c => c.L.some(l => l.v === 'e')); for (const c of e) o.push(`${c.nm}의 정확한 함유량. 적힌 범위(${pctT(c.c.pct)})가 기준 ${uniq(c.L.filter(l => l.v === 'e').map(l => l.th + '%')).join(', ')}에 걸칩니다`); return o; }
/** 우리 제품으로 만드는 O, X 문제 다섯 */
function quiz(J, X) {
  const by = f => J.find(j => (j.it.h || []).some(k => f.test(k))), Q = [], a = by(/^fliq:[0-2]/), b = by(/^skin:0/), c = by(/^(carc|muta|repr):[01]/), g = by(/^(pgas|fgas)/), d = by(/^(many|once|inha)/);
  if (a) Q.push([`${nm(a.it)}을(를) 닦은 걸레는 뚜껑 있는 금속통에 버린다.`, 'O', '남은 증기에 불이 붙을 수 있습니다.']); if (b) Q.push([`${nm(b.it)}이(가) 눈에 들어가면 먼저 안약을 넣는다.`, 'X', '흐르는 물로 15분 이상 씻고 바로 병원에 갑니다.']); if (c) Q.push([`${nm(c.it)}은(는) 냄새가 나지 않으면 마셔도 괜찮다.`, 'X', '냄새로는 알 수 없습니다. 환기하고 마스크를 씁니다.']); if (g) Q.push([`${nm(g.it)} 용기는 눕혀서 굴려 옮긴다.`, 'X', '캡을 씌우고 세워서 손수레로 옮깁니다.']); if (d && Q.length < 4) Q.push([`${nm(d.it)}을(를) 쓸 때는 창을 닫는다.`, 'X', '국소배기장치를 켜거나 창과 문을 열어 바람이 통하게 합니다.']);
  const more = [['옮겨 담은 작은 통에도 경고표지를 붙인다.', 'O', '사업장에서 쓰는 용기에도 표지를 붙여야 합니다(산업안전보건법 제115조제2항).'], ['그림문자가 없는 통에 든 것은 물로 보아도 된다.', 'X', '이름을 모르면 열거나 냄새를 맡지 않고 담당자에게 알립니다.'], ['물질안전보건자료의 4번 항목에는 응급조치 요령이 있다.', 'O', '눈, 피부, 흡입, 삼켰을 때로 나뉘어 있습니다.'], ['쓰러진 사람을 보면 보호구가 없어도 바로 들어가 끌어낸다.', 'X', '같은 가스를 마셔 함께 쓰러질 수 있습니다. 119에 알리고 보호구를 갖춘 사람이 들어갑니다.'], ['신호어 “위험”은 “경고”보다 해가 크다는 뜻이다.', 'O', '표지에는 두 가지 가운데 하나만 적습니다.']];
  return [...Q, ...more].slice(0, 5).map(([q, x, w]) => [josa(q), x, w]);
}
// 을(를), 이(가), 은(는)을 앞 글자의 받침에 맞춘다
const josa = s => s.replace(/(.)(을\(를\)|이\(가\)|은\(는\))/g, (_, c, p) => { const k = c.charCodeAt(0) - 0xAC00, [a, b] = p === '을(를)' ? '을를' : p === '이(가)' ? '이가' : '은는'; return k >= 0 && k < 11172 ? c + (k % 28 ? a : b) : /[0-9A-Za-z)%]/.test(c) ? c + (/[013678lmnrLMNR]/.test(c) ? a : b) : c + p; });
const ALL = { list: DOC.list, why: DOC.why, rule: DOC.rule, group: DOC.group, label: D2.label, notice: D2.notice, log: D2.log, edu: D2.edu, teach: D2.teach, env: DOC.env, exam: DOC.exam, ask: D2.ask, post: D2.post, check: D2.check, new: D2.new, emer: D2.emer };

return { ALL, SIX, WHEN, asks, checks, josa, labelPages, quiz, spOf, wants };
})();
const $msds = (() => {
const { byH, catOf, fromH, okCas, tidy } = $ghs;
// MSDS 글(PDF에서 읽었거나 붙여 넣은 글)에서 제품 하나를 읽는다. 짐작한 것과 못 찾은 것은 q 에 적어 사람이 확인하게 한다

const norm = s => String(s || '').replace(/[\u318d・･‧∙•⋅]/g, '·').replace(/[\u2460-\u2473\u2776-\u277f]/g, '|').normalize('NFKC').replace(/[∼〜～]/g, '~').replace(/[‐‑‒–—−]/g, '-').replace(/\r/g, '').replace(/[\t\u00a0\ue000-\uf8ff]/g, ' '); // 끝의 범위는 Wingdings 글머리표
const NONE = /^[\s\-·:()/]*(?:자료\s*없음|해당\s*없음|해당\s*사항\s*없음|없음|적용\s*(?:안\s*됨|되지\s*않음)|자료\s*없슴|N\/?A|not\s*applicable|no\s*data(?:\s*available)?|[-–])?[\s\-·:.()/]*$/i;

// ── 쪽마다 되풀이되는 머리글과 바닥글을 뺀다. 표 가운데에 끼어 이름을 끊는다
function body(pages) {
  if (pages.length < 2) return pages.join('\n'); const key = l => l.replace(/\d+/g, '#').replace(/\s+/g, ' ').trim(), P = pages.map(p => p.split('\n')), n = new Map();
  for (const L of P) for (const k of new Set([...L.slice(0, 9), ...L.slice(-4)].map(key))) n.set(k, (n.get(k) || 0) + 1);
  const need = Math.max(2, Math.ceil(P.length / 2)); return P.map((L, p) => L.filter((l, i) => !(i < 9 && p || i >= L.length - 4 && (p || i > 12)) || NONE.test(l) || n.get(key(l)) < need).join('\n')).join('\n');
}

// ── 16개 항목으로 나눈다. 번호는 맞아야 하고, 번호가 없으면 제목만 있는 줄이어야 한다
const HEAD = ['', '(?:화학)?(?:제품|물질)(?:과|및)?(?:제조|공급|제조자|공급자)?(?:회사|업체|정보)|identification|chemicalproduct|product', '유해성?위험성|위험성?유해성|hazard', '구성성분|구성물질|성분및|조성|성분의명칭|혼합물의성분|composition', '응급조치|응급처치|구급조치|firstaid', '(?:폭발|화재)(?:시|및|의)?(?:화재|폭발)?|소화|소방|fire', '누출|유출|accidental', '(?:안전한)?취급(?:및|과)?저장|저장및취급|취급방법|handling', '노출방지|누출방지및개인|폭로방지|개인보호|exposure', '물리화학|이화학|물리적|물리및화학|physical', '안정성|안전성및반응성|반응성|stability', '독성에|독성정보|독성|toxicolog', '환경에|환경영향|생태|ecolog', '폐기|disposal', '운송|수송|transport', '법적|법규|규제|regulat', '그밖|기타|other'].map(s => s && new RegExp(`^(?:${s})`));
const flat = l => l.toLowerCase().replace(/[\s.,:;·|()[\]<>{}"'*#\-_○◌●■□▶▷◎◆▪※/]/g, ''), ROMAN = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi'];
const BARE = [0, /^화학제품과회사에관한정보$/, /^유해성?위험성$/, /^구성성분의명칭및함유량$/, /^응급조치요령$/, /^폭발화재시대처방법$/, /^누출사고시대처방법$/, /^취급및저장방법$/, /^노출방지및개인보호구$/, /^물리화학적특성$/, /^안정성및반응성$/, /^독성에관한정보$/, /^환경에미치는영향$/, /^폐기시주의사항$/, /^운송에필요한정보$/, /^법적규제현황$/, /^그밖의참고사항$/];
function sections(text) {
  const L = text.split('\n'), F = L.map(flat), at = []; let from = 0; const a = F.findIndex(f => /^2(?:구성성분|성분|조성)/.test(f)), b = F.findIndex((f, i) => i > a && /^3(?:유해성?위험성|위험성?유해성)/.test(f)); if (a > 0 && b > a) { const e = F.findIndex((f, i) => i > b && /^4(?:응급)/.test(f)), one = F.findIndex(f => /^1(?:화학)?제품/.test(f)), S = (i, j) => L.slice(i, j < 0 ? undefined : j).join('\n'), T = sections(L.slice(Math.max(0, e)).join('\n')), O = { 1: S(Math.max(0, one), a), 2: S(b, e), 3: S(a, b) }; return { of: n => O[n] ?? T.of(n), at: [0, 0, a, b], has: n => n in O || T.has(n), old: true }; }
  for (let n = 1; n <= 16; n++) for (let i = from; i < L.length; i++) { const f = F[i]; if (!f) continue; const m = /^(?:제|section)?(\d{1,2}|[ivx]+(?![a-z]))(?:항|장|절)?(.*)$/.exec(f), no = m && (/\d/.test(m[1]) ? +m[1] : ROMAN.indexOf(m[1])); if (m && no === n && HEAD[n].test(m[2]) || BARE[n].test(f)) { at[n] = i; from = i + 1; break; } }
  const of = n => { if (at[n] === undefined) return ''; const e = at.slice(n + 1).find(x => x !== undefined); return L.slice(at[n], e).join('\n'); }; return { of, at, has: n => at[n] !== undefined };
}

// ── 2항. 분류 이름과 구분. 코드(H225)만으로는 구분 1A와 1B를 가릴 수 없어 이름을 함께 읽는다
const squash = s => s.replace(/(?<=구분\s*3\s*[,:(]?\s*)H\s?336/g, '마취').replace(/(?<=구분\s*3\s*[,:(]?\s*)H\s?335/g, '호흡기자극').replace(/H\s?\d{3}[A-Za-z]{0,2}/g, '|').replace(/\n\s*(?:\(?\d{1,2}\s*[.)]|[가나다라마바사아자차카타파하]\s*[.)]|[-·*○◌●■□▶▷◎◆▪|])\s*/g, '|').replace(/[A-Za-z]{2,}/g, '').replace(/물질|구분|카테고리|및\s*혼합물|[\s.,:;·()[\]\-_/=<>]/g, '');
const NAME = { expl: '폭발성', fgas: '인화성가스', aero: '(?:인화성)?에어[로러]졸', ogas: '산화성가스', fliq: '인화성액체', fsol: '인화성고체', self: '자기반응성', pyl: '자연발화성액체', pys: '자연발화성고체', heat: '자기발열성', water: '물반응성|금수성', oliq: '산화성액체', osol: '산화성고체', orgp: '유기과산화물', metal: '금속부식성', skin: '피부부식성?(?:또는|및)?(?:피부)?(?:자극성)?|피부자극성', eye: '심한눈손상성?(?:또는|및)?(?:심한)?눈?(?:자극성)?|눈자극성', resp: '호흡기과민성', sens: '피부과민성', muta: '생식세포변이원성', carc: '발암성', repr: '생식독성', once: '특정표적장기(?:전신)?독성(?:1회|단회|일회)노출?', many: '특정표적장기(?:전신)?독성반복노출?', aspi: '흡인유해성', ozon: '오존층유해성?' };
function classes(s) {
  const t = squash(norm(s)), out = [], put = (id, i) => { if (i >= 0 && catOf(`${id}:${i}`)) out.push(`${id}:${i}`); }, no = c => +c[0];
  for (const [id, re] of Object.entries(NAME)) for (const m of t.matchAll(new RegExp(`(?:${re})(1[ABC]?|2[AB]?|[3-5]|등급1[1-5]|불안정|형식[A-G]|수유)([가-힣]{0,14})`, 'g'))) {
    const c = m[1], x = m[2]; if (/^등급/.test(c)) { if (id === 'expl') put(id, +c[3]); continue; } if (c === '불안정') { if (id === 'expl') put(id, 0); continue; } if (/^형식/.test(c)) { if (id === 'self' || id === 'orgp') put(id, { A: 0, B: 1, C: 2, D: 2, E: 3, F: 3 }[c[2]] ?? -1); continue; } if (c === '수유') { if (id === 'repr') put(id, 3); continue; }
    if (id === 'expl' || id === 'self' || id === 'orgp') continue; if (id === 'eye') put(id, no(c) === 1 ? 0 : c === '2B' ? 2 : no(c) === 2 ? 1 : -1); else if (/^(muta|carc|repr)$/.test(id)) put(id, c === '1A' ? 0 : no(c) === 1 ? 1 : no(c) === 2 ? 2 : -1);
    else if (id === 'once') { if (no(c) < 3) put(id, no(c) - 1); else if (no(c) === 3) { const a = /마취|졸음|현기증/.test(x), b = /호흡|자극/.test(x); if (a) put(id, 3); if (b || !a) put(id, 2); } } else put(id, no(c) - 1);
  }
  const ROUTE = { 경구: 'oral', 경피: 'derm', 흡입: 'inha' }; for (const m of t.matchAll(/급성독성((?:(?:경구|경피|흡입(?:증기|가스|분진및미스트|분진미스트|분진|미스트)?)[1-5][가-힣]{0,4}?)+)/g)) for (const r of m[1].matchAll(/(경구|경피|흡입)[^\d]*([1-5])/g)) put(ROUTE[r[1]], +r[2] - 1);
  for (const m of t.matchAll(/급성(경구|경피|흡입)독성(?:증기|가스|분진및미스트|분진미스트|분진|미스트)?([1-4])/g)) put(ROUTE[m[1]], +m[2] - 1); for (const m of t.matchAll(/급성독성([1-4])(경구|경피|흡입)/g)) put(ROUTE[m[2]], +m[1] - 1);
  for (const m of t.matchAll(/(급성|만성|단기|장기)?수생환경유해성?((?:(?:단기|장기)?(?:급성|만성)?[1-4])+)/g)) for (const r of m[2].matchAll(/(급성|만성)?([1-4])/g)) { const k = r[1] || (/급성|단기/.test(m[1] || '') ? '급성' : '만성'); if (k === '만성') put('aqua', +r[2]); else if (r[2] === '1') put('aqua', 0); }
  for (const m of t.replace(/(?<!고압가스[^|]{0,8})압축가스(?=(?:냉동액화|액화|용해)가스)/g, '고압가스').matchAll(/(냉동액화|압축|액화|용해)가스/g)) if (/고압가스/.test(m.input.slice(Math.max(0, m.index - 12), m.index))) put('pgas', ['압축', '액화', '냉동액화', '용해'].indexOf(m[1]));
  return tidy(out);
}
const codesOf = s => [...new Set([...s.matchAll(/H\s?([2-4]\d{2})(?!\d)/g)].map(m => 'H' + m[1]))].filter(byH);
const warnsOf = s => [...new Set([...s.matchAll(/P\s?([2-5]\d{2})(?:\s*\+\s*P\s?([2-5]\d{2}))?(?:\s*\+\s*P\s?([2-5]\d{2}))?(?:\s*\+\s*P\s?([2-5]\d{2}))?(?!\d)/g)].map(m => m.slice(1).filter(Boolean).map(x => 'P' + x).join('+')))];
/** 코드가 하나도 없는 옛 서식은 문구로 찾는다. 긴 문구부터 지워 가며 견준다 */
function byText(s, PH) { let t = s.replace(/[\s·.,/]/g, ''); const out = []; for (const [k, v] of Object.entries(PH || {}).filter(x => /^H\d{3}$/.test(x[0])).map(([k, v]) => [k, v.replace(/\(.*?\)/g, '').replace(/[\s·.,/]/g, '')]).filter(x => x[1].length > 6).sort((a, b) => b[1].length - a[1].length)) if (t.includes(v)) { out.push(k); t = t.split(v).join('|'); } return out; }

// ── 3항. 성분 표. 칸은 빈칸 세 개로 떨어져 있다
const CASRE = /(?<![\d-])(\d{2,7})\s*-\s*(\d{2})\s*-\s*0?(\d)(?![\d-])/g, cells = s => s.split(/\s{3,}/).map(x => x.trim()).filter(Boolean);
const NUM = '\\d{1,3}(?:[.,]\\d+)?', PCT = new RegExp(`^(?:약|ca\\.?|approx\\.?|평균|최대|최소|max\\.?|min\\.?|up\\s*to)?\\s*[<>≤≥≦≧=~]*\\s*${NUM}\\s*(?:[%<>≤≥≦≧=~\\-\\s]|이상|이하|초과|미만|to|및|wt|vol|중량|부피|무게|\\(?w\\/w\\)?|\\(?v\\/v\\)?|\\(?w\\/v\\)?|\\(|\\)|${NUM})*$`, 'i'), WORD = /^(?:잔\s*량|잔여량?|나머지|잔부|balance|bal\.?|remainder|rem\.?|rest)\s*(?:\([^)]{0,12}\))?$/i;
const isPct = c => WORD.test(c) || PCT.test(c) && !/^\d{1,3}$/.test(c) || /^(?:100|[1-9]?\d)$/.test(c), ids = s => s.replace(/\b(?:KE|EC|EU|ENCS|TSCA)\s*-?\s?\d[\d-]*/gi, '   ').replace(/(?<![\d.])\d{1,6}-\d{1,10}-\d{1,6}(?:-[\dX]+)?(?![\d.])/gi, '   ').replace(/제\s*\d{2}-\d{3,4}-?\d*\s*호?/g, '   ');
const tight = s => s.replace(/([<>≤≥≦≧=~])\s+(?=[\d<>≤≥=])/g, '$1 ').replace(/(\d)\s+(?=%|~|-\s*[<>≤≥\d])/g, '$1 ').replace(/-\s+(?=[<>≤≥\d])/g, '- ');
const SECRET = /영업\s*(?:상\s*)?비밀|비공개|대외비|기밀|대체\s*자료|trade\s*secret|proprietary|confidential/i, HEADROW = /CAS|함유량|함량|물질명|관용명|이명|성분명|식별번호/i, tidyPct = s => WORD.test(s.trim()) ? (/\d/.test(s) ? s.replace(/^[^\d<>≤≥=]+|\)\s*$/g, '') : '나머지') : s.replace(/^\s*(?:최대|max\.?|up\s*to)\s*(?=\d)/i, '≤').replace(/^\s*(?:최소|min\.?)\s*(?=\d)/i, '≥').replace(/퍼센트/g, '%').replace(/\s*(?:\(?(?:w\/w|v\/v|w\/v)\)?|wt|vol|중량|부피|무게)\s*/gi, ' ').replace(/\(\s*\)?|\)/g, ' ').replace(/\s+/g, ' ').trim();
/** 8항부터 "- [물질명] : 값"으로 성분을 차례대로 되풀이해 적는 서식이 많다. 표에서 끊긴 이름을 여기서 얻는다 */
function listed(text) { const out = []; for (const m of text.matchAll(/^[ \t]*[-○·*]\s*\[(.{2,240}?)\s*\]\s*:/gms)) { const n = m[1].replace(/\s+/g, ' ').trim(); if (out.at(-1) === n) continue; if (out.includes(n)) break; out.push(n); } return out; }
/** 함유량 칸이 여러 개인 표. 한 자료에 여러 제품을 적은 것이라 첫 칸이 맞는지 사람이 보아야 한다 */
const manyCols = s => s.split('\n').filter(l => { const m = [...l.matchAll(CASRE)]; return m.length === 1 && cells(tight(ids(l.slice(m[0].index + m[0][0].length)))).filter(isPct).length > 1; }).length > 1;
function mixOf(sec, X, later = '') {
  const L = sec.split('\n'), used = new Set(), rows = [], H = L.find(l => /CAS/i.test(l) && /함유|함량|농도|%|content|conc/i.test(l) && !(l.match(CASRE) || []).length) || '', first = H && H.search(/함유|함량|농도|content|conc/i) < H.search(/CAS/i);
  const name = s => { const c = cells(s.replace(/CAS\s*-?\s*(?:No\.?|번호|number|#)?\s*[:.]?/gi, '   ').replace(/(?:화학\s*)?(?:물질|성분)\s*명\s*:/g, '   ')).map(x => x.replace(/^[·|\-○◌*]\s*|^\d{1,2}[.)]\s+/, '').trim()).filter(x => x && !NONE.test(x) && !/^\d{1,2}$/.test(x)); return c[0] || ''; };
  L.forEach((l, i) => {
    const ms = [...l.matchAll(CASRE)].filter(m => okCas(`${m[1]}-${m[2]}-${m[3]}`)); if (!ms.length) return; used.add(i);
    ms.forEach((m, j) => {
      const cas = `${m[1]}-${m[2]}-${m[3]}`, before = l.slice(j ? ms[j - 1].index + ms[j - 1][0].length : 0, m.index), after = tight(ids(l.slice(m.index + m[0].length, ms[j + 1]?.index))).replace(/^\s*[/,)]\s*/, '   '), A = cells(after), B = cells(ids(before));
      let pct = '', nm = name(before); if (first) { const b = B.filter((c, k) => k && isPct(c)).at(-1); if (b) { pct = b; if (nm === b) nm = ''; } } if (!pct) pct = A.find(isPct) || ''; if (!nm) { const c = A[0] || ''; if (c && !isPct(c) && !NONE.test(c) && !/^(?:EC|EINECS|REACH|KE|등록|식별)/i.test(c) && c.length > 1) nm = c; } // CAS 번호가 먼저 나오는 표
      if (!pct && !first && i > 1 && !used.has(i - 1)) { const u = cells(tight(L[i - 1])), q = u.length > 1 && isPct(u.at(-1)) ? u : []; if (q.length) { pct = q.at(-1); if (!nm) nm = q[0]; used.add(i - 1); } }
      if (!pct) pct = (after.match(new RegExp(`[<>≤≥≦≧=~]*\\s*${NUM}\\s*%?\\s*(?:이상|초과)?\\s*[-~]\\s*[<>≤≥≦≧=]*\\s*${NUM}\\s*%?\\s*(?:이하|미만)?|[<>≤≥≦≧=]*\\s*${NUM}\\s*%`)) || [''])[0];
      if (/(?:[~-]|이상|초과|>=?|≥)\s*$/.test(pct) || pct && /(?:[~-])\s*$/.test(after.trim())) { const q = cells(ids(L[i + 1] || '')).filter(isPct).at(-1); if (q) { pct += ' ' + q; used.add(i + 1); } } // 함유량이 다음 줄로 넘어간 표
      if (!pct && !first) for (let k = i + 1; k <= i + 3 && k < L.length && !L[k].match(CASRE); k++) { const c = cells(L[k]), v = /함유|함량|농도/.test(L[k]) ? L[k].replace(/^.*?(?:함\s*유\s*량|함\s*량|농\s*도)\s*(?:\([^)]*\))?\s*:?/, '').trim() : c.length === 1 ? c[0] : ''; if (v && isPct(v)) { pct = v; used.add(k); break; } }
      rows.push({ i, cas, nm, pct: tidyPct(pct) });
    });
  });
  // 이름이 여러 줄이면 이어 붙인다. 우리 자료에 있는 물질은 자료의 이름을 쓴다. 가운데 맞춤 표는 이름이 CAS 번호 줄의 위아래로 갈린다
  const HC = H || L.find(l => /CAS/i.test(l) && /물질\s*명|성분\s*명|관용\s*명|이명/.test(l) && !(l.match(CASRE) || []).length) || '', cols = Math.max(1, cells(HC.slice(0, Math.max(0, HC.search(/CAS/i)))).length), one = (i, n = 1) => { if (i < 1 || i >= L.length || used.has(i) || HEADROW.test(L[i]) || L[i].search(CASRE) >= 0) return ''; const c = cells(L[i]); return c.length > 0 && c.length <= n && !c.some(isPct) && !isPct(c[0]) && c[0].length <= 70 && !/^[※*]|상기|본\s*제품|입니다|없음|^\(?주\)|^page|쪽$|^[가나다라마바]\.|항\s*참조|^(?:EINECS|EC|INDEX|REACH|KE)\b|^(?:분류|등록|식별)|[HRP]\s?\d{2,3}\b/i.test(c[0]) ? c[0] : ''; }, num = s => /^\d{1,2}\s*[.)]\s*(?=[가-힣A-Za-z])/.test(s), cut = s => s.replace(/^\d{1,2}\s*[.)]\s*(?=[가-힣A-Za-z])/, '');
  const mid = rows.some(r => !r.nm && one(r.i - 1, cols)) || !!rows[0] && !!one(rows[0].i - 1) && !HEADROW.test(L[rows[0].i - 1]);
  const names = listed(later), semi = s => /\s;\s|;\s*$|^\s*;/.test(s), above = r => { const p = rows[rows.indexOf(r) - 1]?.i ?? 0; for (let k = r.i - 1; k > p && k >= r.i - 7 && !used.has(k); k--) { const c = cells(L[k]); if (c.length > 1 && c.length <= cols && !semi(c[0]) && !c.some(isPct) && !HEADROW.test(L[k])) return k; } return -1; }; // 관용명이 여러 줄이라 이름이 몇 줄 위에 있는 표
  for (const r of rows) { const sub = X?.subs?.[r.cas]; if (sub) { r.nm = sub.ko; r.done = 1; continue; } if (cols > 1 && semi(r.nm || L[r.i - 1] || '')) { const k = above(r); if (k >= 0) { r.nm = cut(cells(L[k])[0]); r.done = 1; used.add(k); continue; } } const B = cells(ids(L[r.i].slice(0, L[r.i].search(CASRE)))).filter(x => !/^\d{1,2}$/.test(x)), wide = r.nm ? 1 : cols, up = one(r.i - 1, wide), dn = one(r.i + 1, wide);
    if (!r.nm && up) { r.nm = cut(up); used.add(r.i - 1); if (dn && !num(dn)) { r.nm += ' ' + dn; used.add(r.i + 1); } r.done = 1; } else if (mid && !first && B.length < cols && up && dn && !num(dn)) { r.nm = `${cut(up)} ${dn}`; used.add(r.i - 1).add(r.i + 1); r.done = 1; } }
  rows.forEach((r, k) => { if (r.done) return; const end = Math.min(rows[k + 1]?.i ?? L.length, r.i + 4); for (let i = r.i + 1; i < end; i++) { const c = one(i); if (!c || num(c)) break; r.nm += ' ' + c; used.add(i); } });
  for (const r of rows) r.nm = cut(r.nm.replace(/([-(]) /g, '$1').trim());
  // CAS 번호를 숨긴 줄
  L.forEach((l, i) => { if (!i || used.has(i) || HEADROW.test(l) || /^\s*[※*]/.test(l)) return; const c = cells(ids(l)), p = c.slice(1).filter(isPct).at(-1); if (!p || c.length < 2 || !(SECRET.test(l) || c.length > 2)) return; const nm = c.find(x => !SECRET.test(x) && !isPct(x) && !NONE.test(x)) || ''; rows.push({ i, cas: '', nm: nm || '영업비밀', pct: tidyPct(p) }); });
  const seen = new Set(), R = rows.sort((a, b) => a.i - b.i).filter(r => !r.cas || !seen.has(r.cas) && seen.add(r.cas)); if (names.length === R.length) R.forEach((r, i) => { if (!X?.subs?.[r.cas] && r.cas) r.nm = names[i]; });
  return R.map(({ cas, nm, pct }) => ({ cas, nm: nm.replace(/[;,]\s*$/, '').slice(0, 90), pct: pct.slice(0, 24), el: '' })).slice(0, 40);
}

// ── 1항. 이름표 뒤의 값을 읽는다. 값이 같은 줄에 없으면 다음 줄을 본다
const BUL = '(?:[\\s·|\\-○◌●■□▶▷◎◆▪*※]|[Oo\u3147\u110b](?=\\s))*', LEAD = `^${BUL}(?:\\(?\\d{1,2}\\s*[.)]\\s*|[가나다라마바사아자차카타파하]\\s*[.)]\\s*)*${BUL}`, LABEL = /^(?:제품의|제품\s*(?:코드|형태|번호|분류)|상품|CAS|화학식|분자식|동의어|기타\s*(?:식별|정보)|권고|권장|웹\s*사이트|사용상|공급자|제조자|유통|수입|주\s*소|회\s*사|담당|긴급|용도|전\s*화|작성|화학제품|정보|팩스|fax|e-?mail|홈페이지|제품\s*정보)/i;
const val = s => s.replace(/^\s*(?:\/|및|,)\s*(?:긴급\s*)?(?:전화|연락|주소)[가-힣\s]{0,8}?(?=\s{3}|:|$)/, '').replace(/^[\s:|·\-=]+/, '').replace(/\s{3,}.*$/, '').replace(/\s+/g, ' ').trim();
let AT = -1; // field 가 값을 찾은 줄
function field(L, re, ok = () => true) {
  AT = -1; const R = new RegExp(`${LEAD}(?:${re})(?:\\s*\\([^)]*\\))?`, 'i'); for (let i = 0; i < L.length; i++) { const m = R.exec(L[i]); if (!m) continue; const rest = L[i].slice(m[0].length); if (/^[가-힣A-Za-z]/.test(rest) && !/\s$/.test(m[0]) && !/^(?:\(주\)|주식회사)/.test(rest)) { const v = val(rest); if (/^[^\s:]{0,8}\s*:/.test(rest) || !/^[가-힣]+\s*(?:주식회사|\(주\))/.test(rest)) continue; if (v && ok(v)) { AT = i; return v; } }
    let v = val(rest); if (v && !LABEL.test(v) && ok(v)) { AT = i; return v; } if (v) continue; for (let k = i + 1; k <= i + 2 && k < L.length; k++) { const again = R.exec(L[k]); v = val(again ? L[k].slice(again[0].length) : L[k].replace(new RegExp(LEAD), '')); if (!v) continue; if (LABEL.test(v) || !ok(v)) break; AT = k; return v; } } return '';
}
/** 다음 줄로 이어진 제품명. 괄호가 열려 있거나, 이름만 있고 모델 번호가 다음 줄에 있을 때만 잇는다 */
function more(L, v) {
  if (AT < 0 || !v) return v; const open = s => (s.match(/\(/g) || []).length > (s.match(/\)/g) || []).length;
  for (let j = AT + 1; j <= AT + 3 && j < L.length; j++) { const n = L[j].replace(/\s+/g, ' ').trim(); if (!n || LABEL.test(n.replace(new RegExp(LEAD), '')) || /^(?:\(?\d{1,2}|[가나다라마바사아자차카타파하])\s*[.)]\s/.test(n) || /MSDS|CAS|번호|\bUN\b|\bRev|\bVer|www|https?:|@|\bTEL|\bFAX|개정|전화/i.test(n)) break; if (open(v) || !/\d/.test(v) && /[A-Za-z]{2,}[^가-힣]*\d/.test(n) && n.length < 70) v += ' ' + n; else break; }
  if (v.length > 80) { const a = v.indexOf('('), b = v.lastIndexOf(')'); if (a > 8 && b - a > 40) v = `${v.slice(0, a).trim()} ${v.slice(b + 1).trim()}`.trim(); } if (v.length > 80 && v.lastIndexOf(',', 80) > 30) v = v.slice(0, v.lastIndexOf(',', 80)); return v;
}
function phone(s) {
  const t = norm(s).replace(/(?:fax|팩스|전\s*송|F\s*\.)\s*(?:번호)?\s*[.:]?\s*[\d\-\s()+.~]+/gi, ' ').replace(/(82\s*[)\-.]?\s*)\(\s*0\s*\)\s*/g, '$1'), m = /(?<!\d)(?:\(?\+?\s*82\s*\)?[\s\-.]*)?\(?(0?\d{1,3})\)?[\s\-.)]*(\d{3,4})\s*[-.\s]\s*(\d{4})(?!\d)/.exec(t), n = /(?<!\d)(1[5-8]\d{2})\s*-\s*(\d{4})(?!\d)/.exec(t);
  if (n && (!m || n.index <= m.index)) return `${n[1]}-${n[2]}`; if (!m) return ''; const kr = /^\(?\+?\s*82/.test(m[0]); if (!m[1].startsWith('0') && !kr) return m[1].length === 3 ? `${m[1]}-${m[2]}-${m[3]}` : ''; const a = m[1].startsWith('0') ? m[1] : '0' + m[1]; return a.length > 4 || /^0[01]?$/.test(a) ? '' : `${a}-${m[2]}-${m[3]}`;
}
const FIRM = /\(주\)|\(유\)|주식회사|유한회사|유한책임회사|\bCo\s*[.,]|\bLtd|\bInc\b|\bCorp|GmbH|\bLLC\b|\bPLC\b/i, CITY = '(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|충북|충남|전라|전북|전남|경상|경북|경남|제주)', ADDR = new RegExp(`${CITY}\\S*\\s.*?(?:로|길|동|읍|면|리|가)\\s*\\d|[가-힣]+(?:구|군|시)\\s+[가-힣0-9]+(?:로|길)\\s*\\d`);
// 왼쪽 칸이 '다. 공급자 정보'이고 오른쪽 칸이 '회사명: …'인 표는 두 칸이 한 줄로 나온다. 왼쪽 칸 뒤에서 줄을 나눈다
const SIDE = /^(.{0,60}?(?:정\s*보|제\s*한)(?:\s*\([^)\n]{0,40}\))?)\s+(?=(?:(?:제품의\s*)?권고\s*용도|사용상의\s*제한|회\s*사\s*명|업\s*체\s*명|상\s*호|(?:제\s*조|공\s*급|수\s*입)\s*(?:자|사|원|업체|회사)(?:\s*명)?|주\s*소|긴급\s*(?:연락)?\s*(?:전화|연락)\s*(?:번호|처)?|전\s*화\s*(?:번호)?|연\s*락\s*처)(?:\s*:|\s{3,}))/gm;
function firm(sec) {
  const L = sec.replace(SIDE, '$1\n').split('\n').slice(1), o = {}, no = v => !/@|https?:|www\./i.test(v);
  o.t = field(L, '(?:제\\s*|상\\s*)?품\\s*명(?:\\s*칭)?|제품\\s*식별자|제품의\\s*명칭|product\\s*(?:name|identifier)|trade\\s*name'); o.t = more(L, o.t || field(L, '(?:화학\\s*)?물질\\s*명(?:\\s*칭)?')).replace(/[\s/,]+$/, '');
  o.maker = field(L, '(?:(?:제\\s*조|생\\s*산|공\\s*급|수\\s*입|판\\s*매)(?:\\s*(?:및|/|·|,)\\s*(?:제\\s*조|생\\s*산|공\\s*급|수\\s*입|판\\s*매|유\\s*통))*\\s*)?회\\s*사\\s*명|업\\s*체\\s*명|상\\s*호|(?:제\\s*조|공\\s*급|수\\s*입|판\\s*매)\\s*(?:자|사|원|업체|회사|업자)(?!\\s*정보|\\s*[/,·]|\\s*및)|manufacturer|supplier|company(?:\\s*name)?', v => no(v) && !/^[\d/]|^and\b|정보$/i.test(v) && !(ADDR.test(v) && !FIRM.test(v))).replace(new RegExp(`(?<=\\S)\\s*(?:본사\\s*:\\s*)?${CITY}(?:특별시|광역시|시|도|특별자치도|특별자치시)?\\s.*$`), '').replace(/[\s,/]+$/, '');
  if (!o.maker) o.maker = field(L, '(?:제조|공급|수입|유통)(?:자|사|업자|업체|회사)(?:\\s*[/,·]\\s*(?:제조|공급|수입|유통|판매)(?:자|사|업자|업체|회사))*\\s*정\\s*보', v => no(v) && v.length < 46 && !/^\d|정보$/.test(v) && (!ADDR.test(v) || FIRM.test(v)));
  if (!o.maker) for (const l of L) { const c = cells(l).find(x => FIRM.test(x) && no(x)); if (c) { const v = c.replace(new RegExp(LEAD), '').replace(/^(?:\s|공급자|제조자|수입자|유통자|유통업자|공급회사|제조회사|제조사|공급사|회사|정보|명|및|\/|,|:)+/, '').trim(); if (v && v.length < 46 && !/[.다]$/.test(v.replace(/(?:Ltd|Inc|Corp|Co)\.$/i, ''))) { o.maker = v; break; } } }
  o.addr = (field(L, '(?:사업장\\s*|본\\s*사\\s*)?주\\s*소|소\\s*재\\s*지|address', no) || (cells(L.find(l => ADDR.test(l)) || '').find(x => ADDR.test(x)) || '').replace(new RegExp(`^.*?(?=${CITY}(?:특별시|광역시|특별자치시|특별자치도|시|도)?\\s+[가-힣]+(?:시|군|구)\\b|${CITY}(?:특별시|광역시|특별자치시|특별자치도|시|도)?\\s+[가-힣]+(?:시|군|구)\\s)`), '')).replace(/^\S{1,5}\)\s*(?=\S)/, '').replace(/^[([]?\s*(?:우\s*)?\d{3}-?\d{2,3}\s*[)\]]?\s*(?=[가-힣])/, '').replace(new RegExp(LEAD), '').replace(/^[[(]?(?:본\s*사|공\s*장|사업장|사무소)\s*[:)\]]\s*/, '').replace(/^\(?우\)?\s*:?\s*\d{3}-?\d{2,3}\s*/, '').replace(/[\s,]*(?:\(본사\)\s*)?(?:\bTEL\b|전\s*화|\bFAX\b|팩\s*스|☎|홈페이지|E-?mail).*$/i, '').replace(/[\s,]*(?:\b\d{5}\b)?[\s,]*$/, '');
  const tel = re => { for (let i = 0; i < L.length; i++) { const m = new RegExp(re, 'i').exec(L[i]); if (!m) continue; const p = phone(L[i].slice(m.index + m[0].length)) || (cells(L[i].slice(m.index + m[0].length)).length ? '' : phone(L[i + 1] || '')) || phone(L[i + 1] || ''); if (p) return p; } return ''; };
  o.tel = tel('긴급\\s*(?:연락)?\\s*(?:전화|연락)\\s*(?:번호|처)?|긴급\\s*연락') || tel('전\\s*화|연\\s*락\\s*처|\\bTEL\\b|phone') || L.map(phone).find(Boolean) || L.map(l => /fax|팩스/i.test(l) ? '' : (/(?<![\d+])\+(?!82)\d{1,3}(?:[\s().-]{0,2}\d){6,14}(?!\d)/.exec(l) || [''])[0].replace(/\s*\(0\)\s*/, ' ')).find(Boolean) || ''; // 국내 번호가 없으면 해외 공급자의 번호
  o.use = field(L, '제품의\\s*권고\\s*용도(?!와|\\s*와|\\s*및)|권고\\s*(?:되는\\s*)?용도(?!와|\\s*와|\\s*및|\\s*외)|확인된\\s*용도|식별된\\s*용도|일반적\\s*(?:인\\s*)?용도|권장\\s*(?:되는\\s*)?(?:사용\\s*)?용도|권장\\s*사용(?!\\s*상|\\s*기)|순물질\\s*/\\s*혼합물의\\s*용도|용\\s*도(?!\\s*분류|\\s*목록|\\s*외|\\s*와|\\s*체계)|recommended\\s*use|identified\\s*uses?', v => !/^(?:분류|체계|외|이외|와|및)/.test(v)).replace(/\s*[;.]\s*[^;.]*시오\s*\.?$/, '').replace(/(?<![\d.])\d{1,2}(?:\.\d+)?\s*[.)]?\s+(?=[가-힣])/g, '').replace(/\s*(?:사용상의|일반소비자용).*$/, '').trim();
  if (!o.use) o.use = field(L, '제품의\\s*권고\\s*용도\\s*(?:와|및)\\s*사용상의\\s*제한').replace(/\s*(?:이?외|외의?)\s*(?:의\s*용도(?:로)?\s*)?사용\s*금지.*$/, '');
  if (o.use.length > 40) o.use = o.use.slice(0, Math.max(o.use.slice(0, 41).lastIndexOf(','), o.use.slice(0, 41).lastIndexOf(';'), 0) || 60); if (o.use.lastIndexOf('(') > o.use.lastIndexOf(')')) o.use = o.use.slice(0, o.use.lastIndexOf('(')); o.use = o.use.replace(/[\s,;.]+$/, '');
  return o;
}

// ── 9항의 상태, 고친 날짜, 제품 종류
function stateOf(sec, keys = []) {
  const t = sec.split('\n').slice(0, 16).join('\n').replace(/인화성\s*\([^)]*\)/g, ' '), m = /(페이스트|그리스|반고체|겔|크림)|(액체|액상|유체|용액|오일상)|(고체|고형|분말|가루|결정|과립|펠렛|펠릿|와이어|판상|괴상|분체|플레이크|블록|\bsolid\b|\bpowder\b)|(기체|가스상|압축\s*가스|액화\s*가스|\bgas\b)|(\bliquid\b)/i.exec(t);
  if (m) return m[1] ? { st: '액체', q: 1 } : { st: m[2] || m[5] ? '액체' : m[3] ? '고체' : '가스' }; const k = keys.map(x => x.split(':')[0]); return k.some(x => /^(fliq|oliq|pyl)$/.test(x)) ? { st: '액체' } : k.some(x => /^(fgas|pgas|ogas|aero)$/.test(x)) ? { st: '가스' } : k.some(x => /^(fsol|osol|pys)$/.test(x)) ? { st: '고체' } : { st: '액체', q: 1 };
}
const p2 = n => String(n).padStart(2, '0'), YMD = '(20\\d{2})\\s*[-./년]\\s*(\\d{1,2})\\s*[-./월]\\s*(\\d{1,2})', okD = (y, m, d) => +m >= 1 && +m <= 12 && +d >= 1 && +d <= 31;
function dateOf(text) {
  const pick = re => { const L = []; for (const m of text.matchAll(new RegExp(`(?:${re})[^\\n]{0,28}?(?:\\n[^\\n]{0,24}?)?${YMD}`, 'gi'))) if (okD(m[1], m[2], m[3])) L.push(`${m[1]}-${p2(m[2])}-${p2(m[3])}`); return L.sort().at(-1) || ''; };
  const a = pick('(?:개\\s*정|수\\s*정)\\s*(?:일\\s*자|일|날\\s*짜|년\\s*월\\s*일|(?=\\s*:))|revision\\s*date|revised|date\\s*of\\s*revision'); if (a) return a;
  const L = [...text.matchAll(/(?:(?:개\s*정|수\s*정)\s*(?:일\s*자|일|(?=\s*:))|revision\s*date|revised)[^\n]{0,20}?(\d{1,2})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(20\d{2})/gi)].map(m => +m[1] > 12 && okD(m[3], m[2], m[1]) ? `${m[3]}-${p2(m[2])}-${p2(m[1])}` : +m[2] > 12 && okD(m[3], m[1], m[2]) ? `${m[3]}-${p2(m[1])}-${p2(m[2])}` : '').filter(Boolean); if (L.length) return L.sort().at(-1); // 08-7-2025 처럼 날과 달을 가릴 수 없으면 비운다
  if (/(?:(?:개\s*정|수\s*정)\s*(?:일\s*자|일|(?=\s*:))|revision\s*date|revised)[^\n]{0,20}?\d{1,2}\s*[-./]\s*\d{1,2}\s*[-./]\s*20\d{2}/i.test(text)) return ''; const k = text.search(/개\s*정\s*(?:일\s*자|이\s*력|내\s*용)/), T = k < 0 ? [] : [...text.slice(k, k + 1600).matchAll(new RegExp(YMD, 'g'))].filter(m => okD(m[1], m[2], m[3])).map(m => `${m[1]}-${p2(m[2])}-${p2(m[3])}`).sort(); if (T.length) return T.at(-1); return pick('(?:최초\\s*)?작\\s*성\\s*(?:일\\s*자|일)|발행\\s*일|\\bdate\\b|제\\s*정\\s*(?:일\\s*자|일)');
}
/** MSDS 번호(제출번호). 공단 시스템에 제출하면 붙고, 자료에 적어 제공하게 되어 있다(시행규칙 제160조제1항). 없으면 '-' */
const numberOf = text => [...new Set([...text.matchAll(/(?<![A-Za-z])([A-Z]{2}\d{5})\s*-\s*(\d{10}|\d{4}-\d{2}-\d{4})(?!\d)/g)].map(m => `${m[1]}-${m[2]}`))].slice(0, 2).join(', ') || '-';
const kindOf = (t, use = '', st = '') => { const s = `${t} ${use}`; if (st === '고체' && /용접/.test(use) && !/방지|세척|세정|보호/.test(use)) return 'weld'; return /절삭유|연삭유|절연삭|금속\s*가공유|습동면?\s*겸용\s*절삭|cutting\s*(?:fluid|oil)|grinding\s*(?:fluid|oil)|coolant/i.test(s) && !/냉각수|부동액|antifreeze/i.test(s) ? 'mwf' : /용접\s*(?:봉|와이어|재료|선재)|피복\s*아크|플럭스\s*코어드|솔리드\s*와이어|서브머지드|welding\s*(?:wire|electrode|rod|consumable)/i.test(s) ? 'weld' : /시멘트|모르[타탈]르?|몰탈|레미콘|규사|그라우트|\bcement\b/i.test(t) && st !== '가스' ? 'stone' : /유리\s*(?:섬유|솜|면)|글라스\s*울|glass\s*(?:wool|fib)/i.test(t) ? 'glass' : /톱밥|목분/.test(t) ? 'wood' : ''; };

/** 확인이 필요한 까닭 */
const ASK = {
  old: 'GHS 분류가 없는 옛 서식으로 보입니다. 공급자에게 지금 기준의 물질안전보건자료를 요청해 주세요.',
  none: 'MSDS의 항목 제목을 찾지 못했습니다. 물질안전보건자료가 맞는지 보고 내용을 직접 적어 주세요.', t: '제품명을 찾지 못해 파일 이름을 넣었습니다.', maker: '공급자 이름을 찾지 못했습니다. 경고표지에 꼭 들어가는 내용입니다.', tel: '공급자 전화번호를 찾지 못했습니다. 경고표지에 꼭 들어가는 내용입니다.', st: '상태(액체, 고체, 가스)를 확실히 읽지 못했습니다. 9항을 보고 맞는지 확인해 주세요.',
  haz: '유해성·위험성 분류를 찾지 못했습니다. 2항을 보고, 분류가 있으면 골라 주세요.', sig: '표지에 나오는 신호어가 MSDS의 신호어와 다릅니다. 2항의 분류를 견주어 주세요.', mix: '성분과 CAS 번호를 찾지 못했습니다. 3항을 보고 적어 주세요.', pct: '함유량을 읽지 못한 성분이 있습니다.', cols: '함유량 칸이 여러 개인 자료입니다. 여러 제품을 함께 적은 것이면 3항에서 쓰는 제품의 칸을 보고 함유량을 고쳐 주세요. 지금은 첫 번째 칸이 들어 있습니다.', hid: 'CAS 번호가 없는 성분이 있습니다. 대체자료(영업비밀)로 적힌 것인지 3항을 확인해 주세요.', no: 'MSDS 번호(제출번호)가 없는 자료입니다. 2026년 1월 16일부터 유통되는 자료에는 번호가 있어야 합니다. 공급자에게 번호가 적힌 자료를 요청하세요.',
  many: '한 파일에 여러 제품의 자료가 들어 있어 나누어 읽었습니다. 제품마다 내용이 맞는지 확인해 주세요.', rev: '개정일을 찾지 못했습니다. 16항이나 첫 쪽을 보고 적어 주세요.',
};
/** 여러 제품의 자료를 한 파일로 묶은 것을 쪽에서 나눈다. 앞 제품의 8항 뒤에 1항이 다시 나오면 새 제품이다 */
function split(pages) {
  const out = [[]]; let seen = 0; for (const p of pages) { const F = norm(p).split('\n').map(flat), no = F.map(f => { const m = /^(?:제|section)?(\d{1,2})(?:항|장|절)?(.*)$/.exec(f); return m && +m[1] >= 1 && +m[1] <= 16 && HEAD[+m[1]].test(m[2]) ? +m[1] : f ? BARE.findIndex((b, i) => i && b.test(f)) : 0; }).filter(n => n > 0); if (no[0] === 1 && seen >= 8) { out.push([]); seen = 0; } out.at(-1).push(p); seen = Math.max(seen, ...no); }
  return out.reduce((L, g) => { const S = sections(g.map(norm).join('\n')); if (L.length && !(S.has(2) && S.has(3))) L.at(-1).push(...g); else L.push(g); return L; }, []); // 16항의 고친 내역에 1항 제목이 나오는 자료를 가르지 않는다
}
/** r: pdfText 의 결과 또는 { text }. name: 파일 이름. X: 자료 */
function readSheet(r, X, name = '') {
  const pages = (r.pages || [r.text || '']).map(norm), all = pages.join('\n'), text = body(pages), S = sections(text), q = [], found = [1, 2, 3].filter(S.has).length, whole = found ? '' : text;
  const s2 = S.has(2) ? S.of(2) : S.has(3) ? '' : whole, s3 = S.of(3) || whole, f = firm(S.of(1) || '\n' + (found ? text.split('\n').slice(0, S.at[2] ?? S.at[3]).join('\n') : text)), C = classes(s2); let H = codesOf(s2); if (!H.length && !C.length) H = byText(s2, X?.ph);
  if (C.includes('once:2') && !C.includes('once:3') && H.includes('H336') && !H.includes('H335')) C.splice(C.indexOf('once:2'), 1, 'once:3'); // 구분 3의 까닭을 적지 않고 문구만 적은 자료
  if (C.some(k => /^aero:/.test(k))) H = H.filter(x => !/^H22[0-8]$/.test(x) || x === 'H222' || x === 'H223'); // 에어로졸은 인화성 가스·액체로 다시 분류하지 않는다
  const st0 = stateOf(S.of(9), C), st = st0.st, h = tidy([...C, ...H.filter(x => !C.some(k => catOf(k).k.h.includes(x))).flatMap(x => fromH([x], st))]), mix = mixOf(s3, X, S.of(8)), sg = /신\s*호\s*어(?:\s*\([^)\n]{0,24}\))?[^가-힣A-Za-z]{0,160}(위험|경고|danger|warning)(?![가-힣])/i.exec(s2)?.[1] || /신\s*호\s*어(?:[^\n]*\n){1,6}?\s*(위험|경고|danger|warning)\s*[.!]?\s*(?:\n|$)/i.exec(s2)?.[1] || '', sig = /위험|danger/i.test(sg) ? '위험' : sg ? '경고' : '';
  const nil = /(?:분류|신\s*호\s*어|그림\s*문자)[^\n]{0,20}(?:\n[^\n]{0,12})?(?:해당\s*(?:사항\s*)?없음|분류되지\s*않|유해성?.{0,6}없|없음)/.test(s2) || /유해하지\s*않은|분류\s*기준에\s*해당(?:되지|하지)\s*않/.test(s2), nomix = !mix.length && S.has(3) && /해당\s*(?:사항\s*)?없음|유해\s*(?:성분|물질)[^\n]{0,14}(?:없|않)/.test(s3), base = String(name).replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').trim(), it = { t: f.t.slice(0, 80) || base.slice(0, 80), maker: f.maker.slice(0, 60), addr: f.addr.slice(0, 90), tel: f.tel, use: f.use.slice(0, 60), st, kind: kindOf(f.t, f.use, st), h, p: warnsOf(s2), mix, msds: 'y', rev: dateOf(all), no: numberOf(all), nh: !h.length && nil };
  const want = h.map(catOf).some(x => x.k.sig === '위험') ? '위험' : h.map(catOf).some(x => x.k.sig === '경고') ? '경고' : ''; const old = !h.length && !nil && (S.old || /\bR\s?\d{2}(?:\/\d{2})*\b/.test(s2)); if (old) q.push('old'); if (!S.at.length) q.push('none'); if (!f.t) q.push('t'); if (!it.maker) q.push('maker'); if (!it.tel) q.push('tel'); if (st0.q) q.push('st'); if (!h.length && !nil && !old) q.push('haz'); if (sig && want !== sig) q.push('sig'); if (!mix.length && !nomix) q.push('mix'); if (mix.some(m => m.cas && !m.pct)) q.push('pct'); if (mix.length > 1 && manyCols(s3)) q.push('cols'); if (mix.some(m => !m.cas)) q.push('hid'); if (!it.rev) q.push('rev'); if (it.no === '-' && h.length) q.push('no');
  return { ...it, q: q.includes('none') ? ['none'] : q, sig };
}

return { ASK, body, classes, dateOf, firm, kindOf, listed, manyCols, mixOf, norm, numberOf, phone, readSheet, sections, split, stateOf };
})();
const $pdf = (() => {

// PDF 에서 글자를 꺼낸다. 바깥 도구를 쓰지 않고, 파일은 이 컴퓨터 밖으로 나가지 않는다
// pdfText(Uint8Array) → { text, n(쪽수), err }  err: 'bad' 읽지 못함, 'enc' 보호된 파일, 'scan' 글자가 없음, 'font' 글자를 알아볼 수 없음

// ── 압축 풀기(deflate). 깨진 데서 멈추고 거기까지를 돌려준다
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], CO = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
function tree(L) { const cnt = new Uint16Array(16), off = new Uint16Array(16), sym = new Uint16Array(L.length); for (const l of L) cnt[l]++; cnt[0] = 0; for (let i = 1; i < 16; i++) off[i] = off[i - 1] + cnt[i - 1]; L.forEach((l, s) => { if (l) sym[off[l]++] = s; }); return { cnt, sym }; }
let FIX = null;
function inflate(b, raw = false) {
  let p = 0, bit = 0, n = 0, o = new Uint8Array(Math.max(1024, b.length * 4)), k = 0;
  if (!raw && b.length > 2 && (b[0] & 15) === 8 && ((b[0] << 8) + b[1]) % 31 === 0) p = 2;
  const need = m => { if (k + m > o.length) { const q = new Uint8Array(Math.max(o.length * 2, k + m)); q.set(o); o = q; } }, bits = c => { while (n < c) { if (p >= b.length) throw 0; bit |= b[p++] << n; n += 8; } const v = bit & (1 << c) - 1; bit >>>= c; n -= c; return v; };
  const code = t => { let c = 0, first = 0, i = 0; for (let l = 1; l < 16; l++) { c |= bits(1); const m = t.cnt[l]; if (c - m < first) return t.sym[i + (c - first)]; i += m; first = first + m << 1; c <<= 1; } throw 0; };
  try {
    for (let last = 0; !last;) {
      last = bits(1); const type = bits(2);
      if (type === 0) { bit = 0; n = 0; const len = b[p] | b[p + 1] << 8; p += 4; need(len); o.set(b.subarray(p, p + len), k); k += Math.min(len, b.length - p); p += len; if (p > b.length) throw 0; continue; }
      if (type === 3) throw 0; let lt, dt;
      if (type === 1) { if (!FIX) { const a = new Uint8Array(288); a.fill(8, 0, 144); a.fill(9, 144, 256); a.fill(7, 256, 280); a.fill(8, 280); FIX = [tree(a), tree(new Uint8Array(30).fill(5))]; } [lt, dt] = FIX; }
      else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, c = new Uint8Array(19); for (let i = 0; i < hc; i++) c[CO[i]] = bits(3); const ct = tree(c), L = new Uint8Array(hl + hd); for (let i = 0; i < hl + hd;) { const s = code(ct); if (s < 16) L[i++] = s; else { const [v, r] = s === 16 ? [L[i - 1], 3 + bits(2)] : s === 17 ? [0, 3 + bits(3)] : [0, 11 + bits(7)]; for (let j = 0; j < r; j++) L[i++] = v; } } lt = tree(L.subarray(0, hl)); dt = tree(L.subarray(hl)); }
      for (;;) { const s = code(lt); if (s === 256) break; if (s < 256) { need(1); o[k++] = s; continue; } const len = LB[s - 257] + bits(LX[s - 257]), d = code(dt), dist = DB[d] + bits(DX[d]); if (dist > k) throw 0; need(len); for (let i = 0; i < len; i++, k++) o[k] = o[k - dist]; }
    }
  } catch (e) { if (e !== 0 && !(e instanceof RangeError)) throw e; }
  return o.subarray(0, k);
}
function lzw(b, early = 1) { let p = 0, bit = 0, n = 0, w = 9, D = [], prev = null; const o = [], next = () => { while (n < w) { if (p >= b.length) return 257; bit = (bit << 8 | b[p++]) & 0xffffff; n += 8; } n -= w; return bit >>> n & (1 << w) - 1; }, base = () => { D = Array.from({ length: 258 }, (_, i) => i < 256 ? [i] : []); w = 9; prev = null; }; base(); for (;;) { const c = next(); if (c === 257) break; if (c === 256) { base(); continue; } const e = D[c] || (prev && [...prev, prev[0]]); if (!e) break; for (const x of e) o.push(x); if (prev) D.push([...prev, e[0]]); prev = e; const s = D.length + early; w = s >= 2048 ? 12 : s >= 1024 ? 11 : s >= 512 ? 10 : 9; } return Uint8Array.from(o); }
function a85(b) { const o = []; let t = [], z = 0; for (const c of b) { if (c === 126) break; if (c <= 32) continue; if (c === 122 && !t.length) { o.push(0, 0, 0, 0); continue; } if (c < 33 || c > 117) continue; t.push(c - 33); if (t.length === 5) { z = t.reduce((a, x) => a * 85 + x, 0); o.push(z / 16777216 & 255, z >>> 16 & 255, z >>> 8 & 255, z & 255); t = []; } } if (t.length > 1) { const k = t.length; while (t.length < 5) t.push(84); z = t.reduce((a, x) => a * 85 + x, 0); o.push(...[z / 16777216 & 255, z >>> 16 & 255, z >>> 8 & 255].slice(0, k - 1)); } return Uint8Array.from(o); }
const hexv = c => c >= 48 && c <= 57 ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1;
function hex(b) { const o = []; let h = -1; for (const c of b) { if (c === 62) break; const v = hexv(c); if (v < 0) continue; if (h < 0) h = v; else { o.push(h << 4 | v); h = -1; } } if (h >= 0) o.push(h << 4); return Uint8Array.from(o); }
function png(b, col) { const row = col + 1, n = Math.floor(b.length / row), o = new Uint8Array(n * col); for (let y = 0; y < n; y++) { const t = b[y * row]; for (let x = 0; x < col; x++) { const v = b[y * row + 1 + x], a = x ? o[y * col + x - 1] : 0, u = y ? o[(y - 1) * col + x] : 0; o[y * col + x] = t === 0 ? v : t === 1 ? v + a : t === 2 ? v + u : t === 3 ? v + (a + u >> 1) : v + u; } } return o; } // xref 스트림은 구성 요소가 1바이트라 이걸로 된다

// ── 보호된 파일. 여는 암호가 없고 글 복사가 허용된 것만 푼다(표준 보호 방식 R2~R4)
const cat = (...L) => { const o = new Uint8Array(L.reduce((n, x) => n + x.length, 0)); let k = 0; for (const x of L) { o.set(x, k); k += x.length; } return o; };
function md5(m) {
  const R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21], n = (m.length + 8 >> 6) + 1, b = new Uint8Array(n * 64), v = new DataView(b.buffer), h = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476]; b.set(m); b[m.length] = 128; v.setUint32(n * 64 - 8, m.length * 8, true);
  for (let o = 0; o < n * 64; o += 64) { let [A, B, C, D] = h; for (let i = 0; i < 64; i++) { const q = i >> 4, f = q === 0 ? B & C | ~B & D : q === 1 ? D & B | ~D & C : q === 2 ? B ^ C ^ D : C ^ (B | ~D), g = q === 0 ? i : q === 1 ? (5 * i + 1) % 16 : q === 2 ? (3 * i + 5) % 16 : 7 * i % 16, x = A + f + (Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0) + v.getInt32(o + g * 4, true) | 0, r = R[q * 4 + i % 4]; A = D; D = C; C = B; B = B + (x << r | x >>> 32 - r) | 0; } h[0] = h[0] + A | 0; h[1] = h[1] + B | 0; h[2] = h[2] + C | 0; h[3] = h[3] + D | 0; }
  const o = new Uint8Array(16), w = new DataView(o.buffer); h.forEach((x, i) => w.setInt32(i * 4, x, true)); return o;
}
function rc4(k, b) { const S = new Uint8Array(256).map((_, i) => i), o = new Uint8Array(b.length); for (let i = 0, j = 0; i < 256; i++) { j = j + S[i] + k[i % k.length] & 255; [S[i], S[j]] = [S[j], S[i]]; } for (let n = 0, i = 0, j = 0; n < b.length; n++) { i = i + 1 & 255; j = j + S[i] & 255; [S[i], S[j]] = [S[j], S[i]]; o[n] = b[n] ^ S[S[i] + S[j] & 255]; } return o; }
let AES = null; const x2 = a => a << 1 ^ (a & 128 ? 0x11b : 0), gm = (a, n) => { let r = 0; for (; n; n >>= 1, a = x2(a)) if (n & 1) r ^= a; return r & 255; };
function aes(k, b) { // CBC. 앞 16바이트가 첫 값이고 끝의 채움을 뗀다
  if (!AES) { const S = new Uint8Array(256), I = new Uint8Array(256); let p = 1, q = 1; do { p = (p ^ x2(p)) & 255; q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 128) q ^= 9; const r = n => (q << n | q >> 8 - n) & 255; S[p] = q ^ r(1) ^ r(2) ^ r(3) ^ r(4) ^ 99; } while (p !== 1); S[0] = 99; S.forEach((v, i) => I[v] = i); AES = { S, I, M: [14, 11, 13, 9].map(n => new Uint8Array(256).map((_, i) => gm(i, n))) }; }
  const { S, I, M } = AES, nk = k.length >> 2, nr = nk + 6, W = new Uint8Array(16 * (nr + 1)); W.set(k); for (let i = nk, c = 1; i < 4 * (nr + 1); i++) { let t = [...W.subarray(i * 4 - 4, i * 4)]; if (i % nk === 0) { t = [S[t[1]] ^ c, S[t[2]], S[t[3]], S[t[0]]]; c = x2(c) & 255; } else if (nk > 6 && i % nk === 4) t = t.map(x => S[x]); for (let j = 0; j < 4; j++) W[i * 4 + j] = W[(i - nk) * 4 + j] ^ t[j]; }
  const n = Math.max(0, (b.length >> 4) - 1), o = new Uint8Array(n * 16), s = new Uint8Array(16), t = new Uint8Array(16);
  for (let q = 0; q < n; q++) { const at = 16 + q * 16; for (let i = 0; i < 16; i++) s[i] = b[at + i] ^ W[nr * 16 + i]; for (let r = nr - 1; r >= 0; r--) { for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) t[(c + i) % 4 * 4 + i] = I[s[c * 4 + i]]; for (let i = 0; i < 16; i++) t[i] ^= W[r * 16 + i]; if (r) for (let c = 0; c < 16; c += 4) for (let i = 0; i < 4; i++) s[c + i] = M[0][t[c + i]] ^ M[1][t[c + (i + 1) % 4]] ^ M[2][t[c + (i + 2) % 4]] ^ M[3][t[c + (i + 3) % 4]]; else s.set(t); } for (let i = 0; i < 16; i++) o[q * 16 + i] = s[i] ^ b[at - 16 + i]; }
  const z = o[o.length - 1]; return z > 0 && z <= 16 ? o.subarray(0, o.length - z) : o;
}
const PAD = hex([...'28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A'].map(c => c.charCodeAt(0)));
/** 여는 암호 없이 열리고 복사가 허용되었으면 (번호, 세대, 바이트) → 푼 바이트, 아니면 null */
function unlock(E, id) {
  const R = E?.R, V = E?.V, P = E?.P | 0; if (E?.Filter !== '/Standard' || !(V === 1 || V === 2 || V === 4) || !(P & 16) || !(E.O instanceof Uint8Array)) return null; const cf = V === 4 ? E.CF?.[String(E.StmF || '').slice(1)]?.CFM : '/V2', n = V === 1 ? 5 : V === 4 ? 16 : (E.Length || 40) / 8; if (V === 4 && E.StmF !== '/Identity' && !cf) return null;
  let k = md5(cat(PAD, E.O.subarray(0, 32), Uint8Array.of(P, P >> 8, P >> 16, P >> 24), id, R >= 4 && E.EncryptMetadata === false ? Uint8Array.of(255, 255, 255, 255) : [])).subarray(0, n); if (R >= 3) for (let i = 0; i < 50; i++) k = md5(k).subarray(0, n);
  let u; if (R === 2) u = rc4(k, PAD); else { u = rc4(k, md5(cat(PAD, id))); for (let i = 1; i < 20; i++) u = rc4(k.map(x => x ^ i), u); } if (u.some((x, i) => x !== E.U[i])) return null; if (V === 4 && E.StmF === '/Identity') return (_, __, b) => b;
  const A = cf === '/AESV2'; return (num, gen, b) => { const q = md5(cat(k, Uint8Array.of(num, num >> 8, num >> 16, gen, gen >> 8), A ? Uint8Array.of(115, 65, 108, 84) : [])).subarray(0, Math.min(16, n + 5)); return A ? aes(q, b) : rc4(q, b); };
}

// ── 값 읽기. 이름은 '/Name', 글자열은 Uint8Array, 가리킴은 { r }, 연산자는 { op }
const WS = new Uint8Array(256), DL = new Uint8Array(256); for (const c of [0, 9, 10, 12, 13, 32]) WS[c] = 1; for (const c of '()<>[]{}/%') DL[c.charCodeAt(0)] = 1;
class Lex {
  constructor(b, p = 0) { this.b = b; this.p = p; }
  ws() { const b = this.b; for (;;) { while (WS[b[this.p]] && this.p < b.length) this.p++; if (b[this.p] !== 37) return; while (this.p < b.length && b[this.p] !== 10 && b[this.p] !== 13) this.p++; } }
  word() { const b = this.b, a = this.p; while (this.p < b.length && !WS[b[this.p]] && !DL[b[this.p]]) this.p++; let s = ''; for (let i = a; i < this.p; i++) s += String.fromCharCode(b[i]); return s; }
  str() { const b = this.b, o = []; let d = 1; this.p++; for (; this.p < b.length;) { let c = b[this.p++]; if (c === 92) { c = b[this.p++]; const i = 'nrtbf'.indexOf(String.fromCharCode(c)); if (i >= 0) o.push([10, 13, 9, 8, 12][i]); else if (c >= 48 && c <= 55) { let v = c - 48; for (let j = 0; j < 2 && b[this.p] >= 48 && b[this.p] <= 55; j++) v = v * 8 + b[this.p++] - 48; o.push(v & 255); } else if (c === 13) { if (b[this.p] === 10) this.p++; } else if (c !== 10) o.push(c); } else if (c === 40) { d++; o.push(c); } else if (c === 41) { if (!--d) break; o.push(c); } else o.push(c); } return Uint8Array.from(o); }
  val() {
    this.ws(); const b = this.b, c = b[this.p]; if (this.p >= b.length) return undefined;
    if (c === 47) { this.p++; return '/' + this.word().replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))); }
    if (c === 40) return this.str();
    if (c === 60) { if (b[this.p + 1] === 60) { this.p += 2; const o = Object.create(null); for (;;) { this.ws(); if (this.p >= b.length) return o; if (b[this.p] === 62) { this.p += 2; return o; } const k = this.val(); if (typeof k !== 'string') { if (k === undefined || k?.op) return o; continue; } o[k.slice(1)] = this.val(); } } const e = b.indexOf(62, this.p), z = e < 0 ? b.length : e, s = hex(b.subarray(this.p + 1, z)); this.p = z + 1; return s; }
    if (c === 91) { this.p++; const o = []; for (;;) { this.ws(); if (this.p >= b.length) return o; if (b[this.p] === 93) { this.p++; return o; } const v = this.val(); if (v === undefined) return o; o.push(v); } }
    if (DL[c]) { this.p++; return { op: String.fromCharCode(c) }; }
    const w = this.word(); if (/^[+-]?(\d+\.?\d*|\.\d+)(-\d*)?$/.test(w)) { const n = parseFloat(w); if (/^\d+$/.test(w)) { const q = this.p; this.ws(); if (b[this.p] >= 48 && b[this.p] <= 57) { const g = this.word(); this.ws(); if (/^\d+$/.test(g) && b[this.p] === 82 && (WS[b[this.p + 1]] || DL[b[this.p + 1]] || this.p + 1 >= b.length)) { this.p++; return { r: n }; } } this.p = q; } return n; }
    return w === 'true' ? true : w === 'false' ? false : w === 'null' ? null : { op: w };
  }
}
const bin = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return s; };

class Pdf {
  constructor(b) {
    this.b = b; this.o = new Map(); this.enc = false; this.root = null; this.open = null; let E = null, id = null; const s = bin(b), re = /(\d+)\s+(\d+)\s+obj/g, packs = [];
    for (let m; m = re.exec(s);) {
      const x = new Lex(b, re.lastIndex), v = x.val(), e = { v, at: m.index, id: [+m[1], +m[2]] }; x.ws();
      if (v && typeof v === 'object' && !v.op && s.startsWith('stream', x.p)) { let a = x.p + 6; if (b[a] === 13) a++; if (b[a] === 10) a++; let z = typeof v.Length === 'number' ? a + v.Length : -1; if (z < 0 || !/^\s{0,2}endstream/.test(s.slice(z, z + 12))) { z = s.indexOf('endstream', a); if (z < 0) z = b.length; else if (b[z - 1] === 10) z -= b[z - 2] === 13 ? 2 : 1; } e.s = [a, z]; re.lastIndex = Math.max(z, x.p); } else re.lastIndex = Math.max(x.p - 1, re.lastIndex);
      this.o.set(+m[1], e); if (v?.Type === '/ObjStm') packs.push(e); if (v?.Type === '/XRef') { if (v.Encrypt) E = v.Encrypt; if (v.ID) id = v.ID; if (v.Root) this.root = v.Root; }
    }
    for (const m of s.matchAll(/trailer/g)) { const v = new Lex(b, m.index + 7).val(); if (v?.Encrypt) E = v.Encrypt; if (v?.ID) id = v.ID; if (v?.Root) this.root = v.Root; }
    if (E) { this.open = unlock(this.get(E), this.get(id)?.[0] || new Uint8Array()); if (!this.open) { this.enc = true; return; } }
    for (const e of packs) { const d = this.data(e), x = new Lex(d), n = this.get(e.v.N), f = this.get(e.v.First), H = []; for (let i = 0; i < n; i++) H.push([x.val(), x.val()]); for (const [num, off] of H) { const old = this.o.get(num); if (typeof num === 'number' && (!old || old.at < e.at)) this.o.set(num, { v: new Lex(d, f + off).val(), at: e.at }); } }
  }
  ent(x) { for (let i = 0; i < 12 && x?.r !== undefined; i++) { const e = this.o.get(x.r); if (!e || e.s) return e || null; x = e.v; } return x && typeof x === 'object' ? { v: x } : null; }
  get(x) { for (let i = 0; i < 12 && x?.r !== undefined; i++) x = this.o.get(x.r)?.v; return x ?? null; }
  data(e) { if (!e?.s) return new Uint8Array(); if (e.d) return e.d; let d = this.b.subarray(...e.s); if (this.open && e.v.Type !== '/XRef') d = this.open(...e.id, d); const F = [this.get(e.v.Filter)].flat().map(f => this.get(f)).filter(Boolean), P = [this.get(e.v.DecodeParms)].flat().map(p => this.get(p)); F.forEach((f, i) => { const p = P[i]; if (f === '/FlateDecode' || f === '/Fl') d = inflate(d); else if (f === '/LZWDecode' || f === '/LZW') d = lzw(d, this.get(p?.EarlyChange) ?? 1); else if (f === '/ASCII85Decode' || f === '/A85') d = a85(d); else if (f === '/ASCIIHexDecode' || f === '/AHx') d = hex(d); else d = new Uint8Array(); if (this.get(p?.Predictor) >= 10) d = png(d, this.get(p.Columns) || 1); }); return e.d = d; }
  pages() {
    const out = [], seen = new Set(), walk = (ref, inh) => { const d = this.get(ref); if (!d || seen.has(d) || out.length > 400) return; seen.add(d); const h = { res: d.Resources ?? inh.res, rot: d.Rotate ?? inh.rot, box: d.MediaBox ?? inh.box }, K = this.get(d.Kids); if (Array.isArray(K)) K.forEach(k => walk(k, h)); else out.push({ d, ...h }); }, c = this.get(this.root), P = c?.Pages || [...this.o.values()].find(e => e.v?.Type === '/Catalog')?.v.Pages; if (P) walk(P, {});
    if (!out.length) for (const e of this.o.values()) if (e.v?.Type === '/Page') out.push({ d: e.v, res: e.v.Resources, rot: e.v.Rotate, box: e.v.MediaBox }); return out;
  }
}

// ── 글꼴: 바이트 → 글자와 너비
const num = b => { let v = 0; for (const x of b) v = v * 256 + x; return v; }, u16 = b => { let s = ''; for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode(b[i] << 8 | b[i + 1]); return s; };
/** ToUnicode 같은 CMap. m[길이] 는 코드 → 글자 */
function cmap(d) {
  const m = { 1: new Map(), 2: new Map(), 3: new Map(), 4: new Map() }, x = new Lex(d); let L = [], any = false; const len = new Set();
  for (let v; (v = x.val()) !== undefined;) { if (!v?.op) { L.push(v); if (L.length > 4000) L = L.slice(-2000); continue; }
    if (/^begin(bf|codespace)/.test(v.op)) { L = []; continue; }
    if (v.op === 'endcodespacerange') for (const s of L) if (s?.length) len.add(s.length);
    if (v.op === 'endbfchar') { for (let i = 0; i + 1 < L.length; i += 2) if (m[L[i]?.length] && L[i + 1] instanceof Uint8Array) { m[L[i].length].set(num(L[i]), u16(L[i + 1])); any = true; } }
    if (v.op === 'endbfrange') for (let i = 0; i + 2 < L.length; i += 3) { const a = L[i], z = L[i + 1], t = L[i + 2]; if (!m[a?.length]) continue; const p = num(a), q = Math.min(num(z), p + 65535); any = true; for (let c = p; c <= q; c++) { if (Array.isArray(t)) { if (t[c - p]) m[a.length].set(c, u16(t[c - p])); } else if (t instanceof Uint8Array) { const s = u16(t); m[a.length].set(c, s.slice(0, -1) + String.fromCharCode(s.charCodeAt(s.length - 1) + c - p)); } } }
    L = []; }
  return any ? { m, len: len.size ? Math.min(...len) === 1 && len.size > 1 ? 0 : [...len][0] : 0 } : null;
}
// 글꼴 파일 속의 cmap 표를 거꾸로 읽어 글자 번호를 찾는다. ToUnicode 가 없는 글꼴에 쓴다
function gidMap(d) {
  const m = new Map(); if (d.length < 12) return m; const v = new DataView(d.buffer, d.byteOffset, d.byteLength), n = v.getUint16(4); let at = 0; for (let i = 0; i < n && 28 + i * 16 <= d.length; i++) if (v.getUint32(12 + i * 16) === 0x636d6170) at = v.getUint32(20 + i * 16); if (!at || at + 4 > d.length) return m;
  try { const T = Array.from({ length: v.getUint16(at + 2) }, (_, i) => [v.getUint16(at + 4 + i * 8), v.getUint16(at + 6 + i * 8), at + v.getUint32(at + 8 + i * 8)]).filter(t => t[0] === 3 && (t[1] === 1 || t[1] === 10) || t[0] === 0), put = (g, u) => { if (g && !m.has(g)) m.set(g, String.fromCodePoint(u)); };
    for (const [, , p] of T) { const f = v.getUint16(p); if (f === 4) { const s = v.getUint16(p + 6) / 2; for (let i = 0; i < s; i++) { const e = v.getUint16(p + 14 + i * 2), a = v.getUint16(p + 16 + s * 2 + i * 2), dl = v.getInt16(p + 16 + s * 4 + i * 2), ro = p + 16 + s * 6 + i * 2, r = v.getUint16(ro); for (let c = a; c <= e && c < 0xffff; c++) { const g = r ? v.getUint16(ro + r + (c - a) * 2) : c; if (g) put(g + dl & 0xffff, c); } } } else if (f === 12) { const k = v.getUint32(p + 12); for (let i = 0; i < k; i++) { const a = v.getUint32(p + 16 + i * 12), z = v.getUint32(p + 20 + i * 12), g = v.getUint32(p + 24 + i * 12); for (let c = a; c <= z && c - a < 70000; c++) put(g + c - a, c); } } }
  } catch { /* 잘린 글꼴 */ } return m;
}
const GL = { space: ' ', exclam: '!', quotedbl: '"', numbersign: '#', dollar: '$', percent: '%', ampersand: '&', quotesingle: "'", parenleft: '(', parenright: ')', asterisk: '*', plus: '+', comma: ',', hyphen: '-', minus: '-', period: '.', slash: '/', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', colon: ':', semicolon: ';', less: '<', equal: '=', greater: '>', question: '?', at: '@', bracketleft: '[', bracketright: ']', underscore: '_', asciitilde: '~', bullet: '•', endash: '–', emdash: '—', quoteleft: '‘', quoteright: '’', quotedblleft: '“', quotedblright: '”', degree: '°', lessequal: '≤', greaterequal: '≥', periodcentered: '·', middot: '·', fi: 'fi', fl: 'fl', ff: 'ff', ffi: 'ffi', ffl: 'ffl', mu: 'µ', registered: '®', trademark: '™', nbspace: ' ' };
const name = n => GL[n] ?? (/^uni[0-9A-F]{4}/i.test(n) ? String.fromCharCode(parseInt(n.slice(3, 7), 16)) : /^u[0-9A-F]{4,6}$/i.test(n) ? String.fromCodePoint(parseInt(n.slice(1), 16)) : n.length === 1 ? n : '');
let KR = null; const krs = () => KR ||= new TextDecoder('euc-kr');
function fontOf(pdf, ref) {
  const f = pdf.get(ref); if (!f) return null; if (f.$f) return f.$f; const T0 = f.Subtype === '/Type0', tu = pdf.ent(f.ToUnicode), cm = tu?.s ? cmap(pdf.data(tu)) : null; let read;
  if (T0) {
    const d = pdf.get(pdf.get(f.DescendantFonts)?.[0]) || {}, dw = pdf.get(d.DW) ?? 1000, W = new Map(), a = pdf.get(d.W) || []; for (let i = 0; i < a.length;) { const c = pdf.get(a[i]), n = pdf.get(a[i + 1]); if (Array.isArray(n)) { n.forEach((w, j) => W.set(c + j, pdf.get(w))); i += 2; } else { const w = pdf.get(a[i + 2]); for (let j = c; j <= n && j - c < 70000; j++) W.set(j, w); i += 3; } }
    const e = pdf.get(f.Encoding), en = typeof e === 'string' ? e : '', uc = /UCS2|UTF16/.test(en), kr = /KSC(ms|pc)?-/.test(en); let g = null; if (!cm && !uc && !kr) { const fd = pdf.get(d.FontDescriptor), ff = pdf.ent(fd?.FontFile2); if (ff?.s) g = gidMap(pdf.data(ff)); const cg = pdf.ent(d.CIDToGIDMap); if (g && cg?.s) { const t = pdf.data(cg), o = new Map(); for (let i = 0; i + 1 < t.length; i += 2) { const u = g.get(t[i] << 8 | t[i + 1]); if (u) o.set(i / 2, u); } g = o; } }
    read = b => { const o = []; for (let i = 0; i < b.length;) { let n = 2, c, u; if (kr) { n = b[i] < 0x81 ? 1 : 2; u = krs().decode(b.subarray(i, i + n)); c = num(b.subarray(i, i + n)); } else { if (cm && !cm.len && cm.m[1].has(b[i]) && !cm.m[2].has(b[i] << 8 | b[i + 1])) n = 1; else if (cm?.len === 1) n = 1; c = num(b.subarray(i, i + n)); u = cm?.m[n]?.get(c) ?? (uc ? String.fromCharCode(c) : g?.get(c)); } o.push({ u, w: kr ? (n === 1 ? 500 : 1000) : W.get(c) ?? dw, sp: n === 1 && c === 32 }); i += n; } return o; };
  } else {
    const fc = pdf.get(f.FirstChar) || 0, W = pdf.get(f.Widths) || [], fd = pdf.get(f.FontDescriptor), mw = pdf.get(fd?.MissingWidth) || 0, e = pdf.get(f.Encoding), base = typeof e === 'string' ? e : pdf.get(e?.BaseEncoding), all = new Uint8Array(256).map((_, i) => i), t = [...new TextDecoder(base === '/MacRomanEncoding' ? 'macintosh' : 'windows-1252').decode(all)], D = pdf.get(e?.Differences); if (Array.isArray(D)) { let c = 0; for (const x of D) if (typeof x === 'number') c = x; else if (typeof x === 'string') t[c++] = name(x.slice(1)); }
    const sc = f.Subtype === '/Type3' ? Math.abs((pdf.get(f.FontMatrix) || [.001])[0]) * 1000 : 1, blind = f.Subtype === '/Type3' && !cm && !D;
    read = b => [...b].map(c => ({ u: cm?.m[1].get(c) ?? cm?.m[2].get(c) ?? (blind ? undefined : t[c]), w: (pdf.get(W[c - fc]) ?? (mw || 500)) * sc, sp: c === 32 }));
  }
  return f.$f = read;
}

// ── 쪽의 그리기 명령을 따라가며 글자의 자리를 모은다
const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
function run(pdf, d, res, ctm, out, depth = 0) {
  const x = new Lex(d), Q = [], R = pdf.get(res) || {}, F = pdf.get(R.Font) || {}, O = pdf.get(R.XObject) || {}; let A = [], g = { m: ctm, f: null, s: 1, c: 0, w: 0, z: 1, l: 0, r: 0 }, tm = [1, 0, 0, 1, 0, 0], tl = tm;
  const show = b => { if (!g.f || !(b instanceof Uint8Array)) return; const G = g.f(b), t0 = mul([g.s * g.z, 0, 0, g.s, 0, g.r], mul(tm, g.m)); let s = '', dx = 0; for (const c of G) { if (c.u === undefined) { out.miss++; s += '\ufffd'; } else s += c.u; dx += (c.w / 1000 * g.s + g.c + (c.sp ? g.w : 0)) * g.z; } const h = Math.hypot(t0[2], t0[3]), lie = Math.abs(t0[1]) > Math.abs(t0[0]) * .2; tm = mul([1, 0, 0, 1, dx, 0], tm); if (!s || !h || lie) return; const e = mul(tm, g.m); out.L.push({ x: t0[4], y: t0[5], e: e[4], h, s }); out.n += s.length; }, nl = () => { tl = mul([1, 0, 0, 1, 0, -g.l], tl); tm = tl; };
  for (let v; (v = x.val()) !== undefined;) {
    if (!v?.op) { A.push(v); if (A.length > 200) A.shift(); continue; } const a = A; A = [];
    switch (v.op) {
      case 'q': Q.push({ ...g }); break; case 'Q': if (Q.length) g = Q.pop(); break; case 'cm': if (a.length >= 6) g.m = mul(a.slice(-6), g.m); break;
      case 'BT': tm = tl = [1, 0, 0, 1, 0, 0]; break; case 'Tf': g.f = fontOf(pdf, F[String(a[0]).slice(1)]); g.s = a[1] || 0; break;
      case 'Tm': if (a.length >= 6) tm = tl = a.slice(-6); break; case 'Td': tl = mul([1, 0, 0, 1, a[0] || 0, a[1] || 0], tl); tm = tl; break; case 'TD': g.l = -a[1]; tl = mul([1, 0, 0, 1, a[0] || 0, a[1] || 0], tl); tm = tl; break; case 'T*': nl(); break;
      case 'Tc': g.c = a[0] || 0; break; case 'Tw': g.w = a[0] || 0; break; case 'Tz': g.z = (a[0] || 100) / 100; break; case 'TL': g.l = a[0] || 0; break; case 'Ts': g.r = a[0] || 0; break;
      case 'Tj': show(a[0]); break; case "'": nl(); show(a[0]); break; case '"': g.w = a[0] || 0; g.c = a[1] || 0; nl(); show(a[2]); break;
      case 'TJ': for (const e of Array.isArray(a[0]) ? a[0] : []) if (typeof e === 'number') tm = mul([1, 0, 0, 1, -e / 1000 * g.s * g.z, 0], tm); else show(e); break;
      case 'BI': { const s = x.b; let p = x.p; for (; p < s.length - 2; p++) if (s[p] === 69 && s[p + 1] === 73 && WS[s[p - 1]] && (WS[s[p + 2]] || p + 2 >= s.length)) break; x.p = p + 2; break; }
      case 'Do': { const e = pdf.ent(O[String(a[0]).slice(1)]); if (e?.s && e.v.Subtype === '/Form' && depth < 8) run(pdf, pdf.data(e), e.v.Resources ?? res, mul((pdf.get(e.v.Matrix) || [1, 0, 0, 1, 0, 0]).map(n => pdf.get(n)), g.m), out, depth + 1); break; }
    }
  }
}
/** 같은 높이의 조각을 한 줄로 잇는다. 넓은 틈(다른 칸)은 빈칸 세 개로 둔다 */
function lines(L) {
  const R = []; for (const c of [...L].sort((a, b) => b.y - a.y || a.x - b.x)) { const r = R.findLast(r => Math.abs(r.y - c.y) < .38 * Math.min(r.h, c.h)); if (r) { r.c.push(c); if (c.h > r.h) r.h = c.h; } else R.push({ y: c.y, h: c.h, c: [c] }); if (R.length > 6000) break; }
  return R.sort((a, b) => b.y - a.y).map(r => { const C = r.c.sort((a, b) => a.x - b.x), K = []; for (const c of C) { if (K.slice(-6).some(k => k.s === c.s && Math.abs(k.x - c.x) < .16 * c.h)) continue; K.push(c); } let s = '', e = null; for (const c of K) { if (e !== null) { const gap = c.x - e; if (gap > 1.6 * c.h) s = s.trimEnd() + '   '; else if (gap > .2 * c.h && !/\s$/.test(s) && !/^\s/.test(c.s)) s += ' '; } s += c.s; e = e === null ? c.e : Math.max(e, c.e); } return s.replace(/[\u00a0\u2000-\u200a]/g, ' ').replace(/[\u200b\ufeff\u00ad]/g, '').trimEnd(); }).filter(s => s.trim());
}
// 글꼴 탓에 '한'을 '핚', '할'을 '핛'으로 적어 둔 PDF가 많다. 상용 2,350자에 없고 받침이 ㄲ, ㄳ, ㅄ인 글자를 ㄴ, ㄹ, ㅅ으로 되돌린다
let COMMON; function hangul(t) {
  if (!COMMON) { COMMON = new Set(); const d = new TextDecoder('euc-kr'); for (let a = 0xB0; a <= 0xC8; a++) for (let b = 0xA1; b <= 0xFE; b++) COMMON.add(d.decode(new Uint8Array([a, b]))); }
  return t.replace(/[가-힣]/g, c => { if (COMMON.has(c)) return c; const k = c.charCodeAt(0), j = (k - 0xAC00) % 28, n = { 2: 2, 3: 5, 18: 1 }[j]; return n ? String.fromCharCode(k + n) : c; });
}
function pdfText(buf, max = 80) {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); if (!bin(b.subarray(0, 1024)).includes('%PDF-')) return { text: '', n: 0, err: 'bad' };
  let pdf; try { pdf = new Pdf(b); } catch { return { text: '', n: 0, err: 'bad' }; } if (pdf.enc) return { text: '', n: 0, err: 'enc' };
  const P = pdf.pages(), T = []; let n = 0, miss = 0; if (!P.length) return { text: '', n: 0, err: 'bad' };
  for (const p of P.slice(0, max)) {
    const out = { L: [], n: 0, miss: 0 }, box = (pdf.get(p.box) || [0, 0, 595, 842]).map(v => pdf.get(v)), r = ((pdf.get(p.rot) || 0) % 360 + 360) % 360, m = r === 90 ? [0, -1, 1, 0, 0, box[2]] : r === 180 ? [-1, 0, 0, -1, box[2], box[3]] : r === 270 ? [0, 1, -1, 0, box[3], 0] : [1, 0, 0, 1, 0, 0];
    const C = pdf.get(p.d.Contents), S = (Array.isArray(C) ? C : [p.d.Contents]).map(c => pdf.data(pdf.ent(c))), d = new Uint8Array(S.reduce((a, s) => a + s.length + 1, 0)); let k = 0; for (const s of S) { d.set(s, k); k += s.length; d[k++] = 10; }
    try { run(pdf, d, p.res, m, out); } catch { /* 깨진 쪽은 거기까지만 쓴다 */ } n += out.n; miss += out.miss; T.push(lines(out.L).join('\n'));
  }
  const pages = T.map(t => hangul(t.replace(/\ufffd+/g, '\ufffd'))); return { text: pages.join('\n\n'), pages, n: P.length, err: n < 40 ? 'scan' : miss > n * .4 ? 'font' : '' };
}

return { hangul, inflate, pdfText, unlock };
})();
const $state = (() => {
const { D, nextEnv, nextExam } = $day;
const { KIND, V, on } = $judge;
const { catOf, tidy, okCas } = $ghs;
const { SHEETS } = $label;
const { PPENAME } = $ppe;
const { ASK } = $msds;
const { nm } = $docs;
const { spOf, asks } = $docs2;
// 저장하는 내용과 그 내용으로 셈하는 것들. 화면과 상관없는 함수만 둔다








const ST = ['액체', '고체', '가스'], MS = [['y', '있음'], ['ask', '아직 없음'], ['out', '제외 제품']], WORK = [['reg', '늘 하는 작업'], ['temp', '임시 작업'], ['short', '단시간 작업']];
const newPr = (id, t = '') => ({ id, t, place: '', n: '', floor: '', high: '', gph: '', kind: 'reg', under: false, last: '', exam: '' });
const newIt = (id, x = {}) => ({ id, t: '', maker: '', addr: '', tel: '', use: '', st: '액체', kind: '', amt: '', box: '', pr: [], h: [], p: [], mix: [], msds: 'y', no: '', nh: false, rev: '', at: '', ppe: [], care: '', aid: '', spill: '', fire: '', note: '', q: [], sig: '', ...x });
const newEdu = x => ({ d: '', time: '', place: '', by: '', kind: '', pr: [], it: [], six: [0, 0, 0, 0, 0, 0], who: '', mat: '', ...x });
const newLog = x => ({ d: '', who: '', t: '', amt: '', job: '', ppe: '', acc: '', ...x });
const newState = today => ({ v: 1, app: 'chem', day: today, co: { name: '', ceo: '', addr: '', who: '', tel: '', hosp: '', hosptel: '', wash: '' }, pr: [], it: [], log: { edu: [], sp: [] }, lab: { sheet: 'a6', vol: '', start: 0, dx: 0, dy: 0, code: false, n: {}, x: {} }, did: { rule: {}, notice: {}, post: 0 }, ex: 0 });
/** 안 쓴 번호를 붙인 이름표. i1, i2, p1 */
const nextId = (L, a) => a + (L.reduce((n, x) => Math.max(n, Number(String(x.id).slice(1)) || 0), 0) + 1);

const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, arr = x => Array.isArray(x) ? x : [], str = (x, n = 200) => typeof x === 'string' ? x.slice(0, n) : typeof x === 'number' ? String(x) : '', day = x => D.ok(x) ? x : '', num = (x, a, z) => { const n = Number(x); return Number.isFinite(n) ? Math.min(z, Math.max(a, n)) : 0; };
/** 저장 파일이나 브라우저에서 읽은 것을 바른 모양으로 맞춘다. 모르는 값은 버린다 */
function sane(o, today, X) {
  if (!o || typeof o !== 'object' || o.v !== 1 || o.app !== 'chem' || !o.co || typeof o.co !== 'object') return null; const b = newState(today), pick = (x, L, d) => L.includes(x) ? x : d, uid = (seen, a) => x => { const id = str(x?.id, 12); return new RegExp(`^${a}\\d{1,6}$`).test(id) && !seen.has(id) ? (seen.add(id), id) : ''; };
  b.day = day(o.day) || today; for (const k of Object.keys(b.co)) b.co[k] = str(o.co[k]); const ps = uid(new Set(), 'p'), is = uid(new Set(), 'i');
  for (const x of arr(o.pr).slice(0, 200)) { const id = ps(x); if (!id) continue; const p = newPr(id); for (const k of ['t', 'place', 'n', 'floor', 'high', 'gph']) p[k] = str(x[k], 80); p.kind = pick(x.kind, WORK.map(w => w[0]), 'reg'); p.under = !!x.under; p.last = day(x.last); p.exam = day(x.exam); b.pr.push(p); }
  const P = new Set(b.pr.map(p => p.id)), E = new Set(X.el.map(e => e.id));
  for (const x of arr(o.it).slice(0, 2000)) {
    const id = is(x); if (!id) continue; const i = newIt(id); for (const k of ['t', 'maker', 'addr', 'tel', 'use', 'amt', 'box', 'at']) i[k] = str(x[k]); for (const k of ['care', 'aid', 'spill', 'fire', 'note']) i[k] = str(x[k], 4000);
    i.st = pick(x.st, ST, '액체'); i.kind = pick(x.kind, KIND.map(k => k[0]), ''); i.msds = pick(x.msds, MS.map(m => m[0]), 'y'); i.no = str(x.no, 80); i.rev = day(x.rev); i.sig = pick(x.sig, ['위험', '경고'], ''); i.pr = [...new Set(arr(x.pr).filter(p => P.has(p)))]; i.h = tidy(arr(x.h).filter(k => typeof k === 'string' && catOf(k))); i.nh = !!x.nh && !i.h.length;
    i.p = arr(x.p).filter(c => typeof c === 'string' && /^P\d{3}(\+P\d{3})*(\[\+P378\])?$/.test(c)).slice(0, 80); i.q = [...new Set(arr(x.q).filter(q => Object.hasOwn(ASK, q)))]; i.ppe = arr(x.ppe).filter(p => p && Object.hasOwn(PPENAME, p.id)).slice(0, 12).map(p => ({ id: p.id, t: str(p.t, 60) || PPENAME[p.id] }));
    i.mix = arr(x.mix).filter(c => c && typeof c === 'object').slice(0, 80).map(c => ({ cas: str(c.cas, 20), nm: str(c.nm, 160), pct: str(c.pct, 40), el: E.has(c.el) ? c.el : '' })); b.it.push(i);
  }
  const I = new Set(b.it.map(i => i.id)), w = obj(o.log);
  b.log.edu = arr(w.edu).filter(e => e && typeof e === 'object').slice(0, 1000).map(e => newEdu({ d: day(e.d), time: str(e.time), place: str(e.place), by: str(e.by), kind: pick(e.kind, ['put', 'new', 'chg'], ''), pr: arr(e.pr).filter(p => P.has(p)), it: arr(e.it).filter(i => I.has(i)), six: [0, 1, 2, 3, 4, 5].map(i => arr(e.six)[i] ? 1 : 0), who: str(e.who, 6000), mat: str(e.mat, 600) }));
  b.log.sp = arr(w.sp).filter(e => e && typeof e === 'object').slice(0, 5000).map(e => newLog({ d: day(e.d), ...Object.fromEntries(['who', 't', 'amt', 'job', 'ppe', 'acc'].map(k => [k, str(e[k], 600)])) }));
  const l = obj(o.lab); b.lab.sheet = pick(l.sheet, SHEETS.map(s => s[0]), 'a6'); b.lab.vol = pick(l.vol, ['0.1', '1', '5', '50', '200', '500'], ''); b.lab.start = Math.round(num(l.start, 0, 23)); b.lab.dx = num(l.dx, -20, 20); b.lab.dy = num(l.dy, -20, 20); b.lab.code = !!l.code; for (const [k, v] of Object.entries(obj(l.n))) if (I.has(k)) b.lab.n[k] = Math.round(num(v, 0, 240)); for (const [k, v] of Object.entries(obj(l.x))) if (I.has(k) && str(v)) b.lab.x[k] = str(v, 80);
  const d = obj(o.did); for (const [k, v] of Object.entries(obj(d.rule))) if (I.has(k) && str(v)) b.did.rule[k] = str(v, 12); for (const [k, v] of Object.entries(obj(d.notice))) if (v) b.did.notice[k.slice(0, 160)] = 1; b.did.post = d.post ? 1 : 0; b.ex = o.ex ? 1 : 0; return b;
}
function unpack(o, today, X) { if (!o || o.app !== 'chem-book' || !Array.isArray(o.list)) return null; const L = o.list.map(x => sane(x, today, X)).filter(Boolean); return L.length ? { cur: Math.min(L.length - 1, Math.max(0, Number(o.cur) || 0)), list: L } : null; }

// ---------- 읽은 MSDS를 넣는다
const plain = s => String(s || '').normalize('NFKC').toLowerCase().replace(/주식회사|유한회사|\(주\)|\(유\)|co\.|ltd\.?/g, '').replace(/[^0-9a-z가-힣%]/g, '');
/** 이미 적어 둔 같은 제품. 이름과 공급자가 같거나, 이름만 적어 두고 MSDS를 기다리던 제품 */
function same(S, r) {
  const t = plain(r.t), m = plain(r.maker); if (t.length < 2) return null;
  return S.it.find(i => plain(i.t) === t && (!m || !plain(i.maker) || plain(i.maker) === m || i.msds === 'ask')) || S.it.find(i => { const a = plain(i.t); return i.msds === 'ask' && a.length > 2 && (t.includes(a) || a.includes(t)) && (!m || !plain(i.maker) || plain(i.maker) === m); }) || null;
}
const READ = ['t', 'maker', 'addr', 'tel', 'st', 'h', 'p', 'mix', 'msds', 'rev', 'no', 'nh', 'q', 'sig'];
/** r: readSheet 의 결과. to: 바꿀 제품의 이름표. 돌려주는 how 는 new(새로 넣음), upd(내용을 바꿈), old(적어 둔 것이 더 새 자료) */
function take(S, r, to = '') {
  const it = to ? S.it.find(i => i.id === to) : same(S, r); if (!it) { const n = newIt(nextId(S.it, 'i'), { ...Object.fromEntries(READ.map(k => [k, r[k]])), use: r.use, kind: r.kind }); S.it.push(n); return { it: n, how: 'new' }; }
  if (!to && it.msds === 'y' && D.ok(it.rev) && D.ok(r.rev) && r.rev < it.rev) return { it, how: 'old' };
  // 글에서 찾지 못한 값은 적어 둔 값을 남긴다. 공정, 사용량, 두는 곳, 고쳐 쓴 글은 건드리지 않는다
  for (const k of READ) if (['h', 'mix', 'p', 'q', 'nh', 'msds', 'no', 'sig'].includes(k) || r[k]) it[k] = r[k]; if (!it.use) it.use = r.use; if (!it.kind) it.kind = r.kind; const lack = { maker: it.maker, tel: it.tel, rev: it.rev }; it.q = it.q.filter(q => !lack[q]); return { it, how: 'upd' };
}
/** 붙여 넣은 이름들. 한 줄에 제품 하나, 엑셀에서 옮기면 칸은 탭으로 나뉜다: 제품명, 공급자, 용도 */
function names(text) { const L = [], seen = new Set(); for (const line of String(text || '').split(/\r?\n/)) { const [t = '', maker = '', use = ''] = line.split('\t').map(s => s.replace(/^\s*(?:\d+[.)]|[-·•])\s+/, '').replace(/\s+/g, ' ').trim().slice(0, 120)); if (!t || /^(?:제품명|품명|제품|물질명|화학물질명|화학제품명|이름|번호|no\.?)$/i.test(t) || seen.has(plain(t) + plain(maker))) continue; seen.add(plain(t) + plain(maker)); L.push({ t, maker, use }); } return L; }

// ---------- 성분 줄
const CAS = s => { const m = String(s || '').normalize('NFKC').replace(/[‐‑‒–—−]/g, '-').match(/(\d{2,7})\s*-\s*(\d{2})\s*-\s*(\d)(?!\d)/); return m ? `${m[1]}-${m[2]}-${m[3]}` : ''; };
/** 적은 번호가 맞는 모양인지. ok 자료에 있음, none 자료에 없음, bad 끝자리가 틀림, '' 비어 있거나 번호가 아님 */
const casOf = (s, X) => { const c = CAS(s); return !c ? String(s || '').trim() ? 'bad' : '' : !okCas(c) ? 'bad' : X.subs[c] ? 'ok' : 'none'; };
let NAMES = null; function byName(s, X) { if (!NAMES) { NAMES = new Map(); for (const x of Object.values(X.subs)) for (const t of [x.ko, ...(x.al || []), x.en]) { const k = plain(t); if (k && !NAMES.has(k)) NAMES.set(k, x.cas); } } return NAMES.get(plain(s)) || ''; }

// ---------- 할 일
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h.toString(36); };
/** 벽에 붙인 관리 요령이 지금 내용과 같은지 견주는 값 */
const face = it => hash(JSON.stringify([it.t, it.st, it.kind, it.h, it.care, it.aid, it.spill, it.fire, it.ppe]));
const hz = j => j.it.msds !== 'out' && j.it.h.length > 0;
const range = (a, b) => (Date.UTC(...b.split('-').map((v, i) => i === 1 ? v - 1 : +v)) - Date.UTC(...a.split('-').map((v, i) => i === 1 ? v - 1 : +v))) / 864e5;
const LV = { now: '지금 할 일', chk: '확인할 것', plan: '날짜가 정해진 일' };
/** 제품마다 물을 것. 목록의 표시와 거르기에 쓴다 */
function flags(j, S) { const it = j.it, o = []; if (it.msds === 'ask') o.push('ask'); if (it.q.length) o.push('q'); if (it.msds === 'y' && !it.h.length && !it.nh) o.push('h'); if (it.msds === 'y' && it.no === '-' && it.h.length) o.push('no'); if (j.comps.some(c => c.L.some(l => l.v === 'u' || l.v === 'e'))) o.push('pct'); if (!S.pr.some(p => it.pr.includes(p.id))) o.push('pr'); return o; }
/** 측정과 검진의 다음 날짜. st: none 날짜 없음, late 지남, now 지금 할 때, plan 아직 */
function envOf(p, today) { if (!p.must.length) return null; const sure = p.must.some(e => e.v === 'y'), n = nextEnv(p.pr.last); return { sure, ...(n || { from: '', to: '' }), st: !n ? 'none' : n.to < today ? 'late' : n.from <= today && range(today, n.to) <= 60 ? 'now' : 'plan' }; }
function examOf(p, today) { const L = p.exam.filter(e => e.when); if (!L.length) return null; const Y = L.filter(e => e.v === 'y'), W = (Y.length ? Y : L).map(e => e.when), first = Math.min(...W.map(w => w[0])), cyc = Math.min(...W.map(w => w[1])), to = nextExam(p.pr.exam, cyc); return { sure: Y.length > 0, first, cyc, to, st: !to ? 'none' : to < today ? 'late' : range(today, to) <= 45 ? 'now' : 'plan' }; }
function todo(S, R, today) {
  const L = [], add = (lv, k, t, s, x = {}) => L.push({ lv, k, t, s, ...x }), P = J => J.map(j => ({ id: j.it.id, t: nm(j.it) })), F = R.J.map(j => [j, flags(j, S)]), has = f => F.filter(x => x[1].includes(f)).map(x => x[0]), n = J => `${J.length}개`;
  for (const k of ['ban', 'permit']) { const m = new Map(); for (const j of R.J) for (const l of j.of(k)) if (on(l.v)) { if (!m.has(l.t)) m.set(l.t, []); m.get(l.t).push([j, l]); }
    for (const [t, H] of m) { const y = H.some(x => x[1].v === 'y'), q = H.map(x => x[1].q).find(Boolean), why = k === 'ban' ? '산업안전보건법 제117조는 이 물질을 제조, 수입, 양도, 제공하거나 사용하지 못하게 합니다.' : '제조하거나 사용하려면 고용노동부장관의 허가를 받아야 합니다(산업안전보건법 제118조제1항).';
      add(y ? 'now' : 'chk', k, y ? `${k === 'ban' ? '금지된 물질' : '허가를 받아야 하는 물질'}이 들어 있습니다: ${t}` : `${k === 'ban' ? '금지물질' : '허가대상 물질'}인지 확인: ${t}`, `${why} ${y ? k === 'ban' ? '쓰는 것을 멈추고 공급자와 관할 노동청에 확인하세요.' : '허가를 받은 일인지 확인하세요.' : q ? `${q} 해당합니다.` : '함유량이 기준을 넘는지 공급자에게 확인하세요.'}`, { L: P(H.map(x => x[0])) }); } }
  for (const [p, e] of R.P.map(p => [p, envOf(p, today)])) if (e && !(e.st === 'plan' && !e.sure)) { const T = p.must.filter(x => !e.sure || x.v === 'y').map(x => x.t), w = `유해인자: ${T.slice(0, 5).join(', ')}${T.length > 5 ? ` 외 ${T.length - 5}가지` : ''}`, ask = e.sure ? '' : `${p.must.map(x => x.v === 'c' ? x.q : V[x.v]).find(Boolean)} 대상입니다. `;
    add(!e.sure ? 'chk' : e.st === 'plan' ? 'plan' : 'now', 'env', `작업환경측정: ${p.pr.t || '이름 없는 공정'}`, e.st === 'none' ? `${ask}대상이 된 날부터 30일 안에 측정하고, 그 뒤 반기에 한 번 이상 합니다. 이미 했으면 지난 측정일을 적으세요. ${w}` : e.st === 'late' ? `${ask}${D.ko(e.to)}까지 해야 했던 측정입니다. ${w}` : `${ask}${D.ko(e.from)}부터 ${D.ko(e.to)} 사이에 측정합니다. ${w}`, { go: ['co', p.pr.id], doc: 'env', d: e.to, late: e.st === 'late' }); }
  for (const [p, e] of R.P.map(p => [p, examOf(p, today)])) if (e && !(e.st === 'plan' && !e.sure)) { const T = p.exam.filter(x => !e.sure || x.v === 'y').map(x => x.t), w = `유해인자: ${T.slice(0, 5).join(', ')}${T.length > 5 ? ` 외 ${T.length - 5}가지` : ''}`, ask = e.sure ? '' : `${p.exam.map(x => x.v === 'c' ? x.q : V[x.v]).find(Boolean)} 대상입니다. `;
    add(!e.sure ? 'chk' : e.st === 'plan' ? 'plan' : 'now', 'exam', `특수건강진단: ${p.pr.t || '이름 없는 공정'}`, e.st === 'none' ? `${ask}배치하기 전에 배치전건강진단을 받고, 배치한 뒤 ${e.first}개월 안에 첫 검진을 받습니다. 이미 받았으면 지난 검진일을 적으세요. ${w}` : e.st === 'late' ? `${ask}${D.ko(e.to)}까지 받아야 했던 검진입니다. ${w}` : `${ask}${D.ko(e.to)}까지 받습니다. 주기 ${e.cyc}개월. ${w}`, { go: ['co', p.pr.id], doc: 'exam', d: e.to, late: e.st === 'late' }); }
  const A = has('ask'); if (A.length) add('now', 'ask', `MSDS를 받아야 하는 제품 ${n(A)}`, '공급자마다 요청서가 한 장씩 만들어집니다. 받은 PDF를 제품 화면에 끌어다 놓으면 이 제품에 채워집니다.', { L: P(A), doc: 'ask' });
  const use = R.J.filter(j => hz(j) && S.pr.some(p => j.it.pr.includes(p.id))), U = use.filter(j => S.did.rule[j.it.id] !== face(j.it)), again = U.filter(j => S.did.rule[j.it.id]).length; if (U.length) add('now', 'rule', `관리 요령을 붙일 제품 ${n(U)}`, `작업공정마다 게시합니다(산업안전보건법 제114조제2항).${again ? ` 붙인 뒤에 내용이 바뀐 제품이 ${again}개 있습니다.` : ''}`, { L: P(U), doc: 'rule', ok: 'rule' });
  const E = S.log.edu.filter(e => D.ok(e.d) && e.d <= today), last = id => E.filter(e => e.it.includes(id)).map(e => e.d).sort().at(-1) || '', N = use.filter(j => !last(j.it.id)); if (N.length) add('now', 'edu', `MSDS 교육 기록이 없는 제품 ${n(N)}`, '취급하는 작업에 배치하거나 새 물질을 들여오면 교육하고, 시간과 내용을 기록해 보존합니다(시행규칙 제169조).', { L: P(N), doc: 'edu' });
  const C = use.filter(j => last(j.it.id) && D.ok(j.it.rev) && j.it.rev > last(j.it.id)); if (C.length) add('chk', 'eduv', `교육한 뒤에 MSDS가 개정된 제품 ${n(C)}`, '유해성·위험성 정보가 바뀌었으면 다시 교육합니다(시행규칙 제169조제1항제3호).', { L: P(C), doc: 'edu' });
  const sp = spOf(R), wall = sp.filter(x => !S.did.notice[x.t]); if (wall.length) add('now', 'notice', `특별관리물질 고지문 붙이기: ${wall.map(x => x.t).join(', ')}`, `특별관리물질이라는 사실과 발암성, 생식세포 변이원성, 생식독성 가운데 무엇인지 알립니다(안전보건규칙 제440조).${wall.every(x => x.L.every(q => q.l.v !== 'y')) ? ' 함유량이나 조건을 확인해 해당하는지 먼저 보세요.' : ''}`, { L: P([...new Set(wall.flatMap(x => x.L.map(q => q.j)))]), doc: 'notice', ok: 'notice' });
  if (sp.length && !S.log.sp.some(e => D.ok(e.d) && range(e.d, today) <= 31 && e.d <= today)) add('chk', 'log', '특별관리물질 취급일지 적기', `취급한 근로자의 이름, 물질, 취급량, 작업내용, 보호구, 사고와 조치를 적습니다(안전보건규칙 제439조). 최근 한 달 안에 적은 줄이 없습니다.`, { doc: 'log' });
  if (!S.did.post && R.J.some(j => on(j.v('ctl')))) add('now', 'post', '출입금지, 금연, 저장장소 문구 붙이기', '관리대상 유해물질을 쓰거나 저장하는 곳에 게시합니다(안전보건규칙 제443조, 제446조, 제447조).', { doc: 'post', ok: 'post' });
  const Q = has('q'); if (Q.length) add('chk', 'q', `읽은 내용을 확인할 제품 ${n(Q)}`, 'MSDS에서 읽은 값 가운데 확실하지 않은 것이 있습니다. 제품을 열어 노란 칸을 보세요.', { L: P(Q) });
  const H = has('h'); if (H.length) add('chk', 'h', `유해성·위험성 분류가 없는 제품 ${n(H)}`, 'MSDS 2항을 보고 분류를 고르세요. 2항에 분류가 없다고 적혀 있으면 제품 화면에서 그렇게 표시합니다.', { L: P(H) });
  const M = has('no'); if (M.length) add('chk', 'no', `MSDS 번호가 없는 자료 ${n(M)}`, '2026년 1월 16일부터 유통되는 MSDS에는 제출번호가 있어야 합니다. 번호가 적힌 자료를 공급자에게 요청하세요.', { L: P(M), doc: 'ask' });
  const G = has('pct'); if (G.length) add('chk', 'pct', `함유량을 물어볼 제품 ${n(G)}`, '성분의 함유량을 모르거나 적힌 범위가 기준에 걸쳐서, 측정과 검진 대상인지 정해지지 않습니다.', { L: P(G), doc: 'ask' });
  const O = has('pr'); if (O.length) add('chk', 'pr', `쓰는 공정을 고르지 않은 제품 ${n(O)}`, '공정을 고르면 측정과 검진 대상, 관리 요령에 들어갑니다.', { L: P(O) });
  const W = R.J.filter(j => j.it.msds === 'y' && !j.it.at.trim()); if (W.length) add('chk', 'at', `MSDS를 둔 곳이 비어 있는 제품 ${n(W)}`, '취급하는 근로자가 쉽게 볼 수 있는 곳에 게시하거나 갖추어 둡니다(산업안전보건법 제114조제1항).', { L: P(W), fill: 1 });
  const rank = { now: 0, chk: 1, plan: 2 }; return L.sort((a, b) => rank[a.lv] - rank[b.lv] || (b.late ? 1 : 0) - (a.late ? 1 : 0) || (a.lv === 'plan' ? a.d < b.d ? -1 : 1 : 0));
}
/** 할 일을 마쳤다고 적는다 */
function done(S, R, k) { if (k === 'rule') for (const j of R.J) { if (hz(j) && S.pr.some(p => j.it.pr.includes(p.id))) S.did.rule[j.it.id] = face(j.it); } if (k === 'notice') for (const x of spOf(R)) S.did.notice[x.t] = 1; if (k === 'post') S.did.post = 1; }
const undo = (S, k) => { S.did[k] = k === 'post' ? 0 : {}; };

return { CAS, LV, MS, ST, WORK, asks, byName, casOf, done, envOf, examOf, face, flags, hz, names, newEdu, newIt, newLog, newPr, newState, nextId, plain, same, sane, take, todo, undo, unpack };
})();
const $docx = (() => { const docx = () => null, docxAll = () => null; return { docx, docxAll }; })();
const $xlsx = (() => { const xlsx = () => null, zip = () => null, colName = () => ""; return { xlsx, zip, colName }; })();
const $book = (() => { const sheets = () => []; return { sheets }; })();
const $sample = (() => {
const { D } = $day;
const { face } = $state;
// 예시 회사. 회사 이름, 공급자, 전화번호는 모두 지어낸 것이다


function sample() {
  const P = (id, t, place, n, x = {}) => ({ id, t, place, n: String(n), floor: '', high: '', gph: '', kind: 'reg', under: false, last: '', exam: '', ...x });
  const I = (id, t, x) => ({ id, t, maker: '', addr: '', tel: '', use: '', st: '액체', kind: '', amt: '', box: '', pr: [], h: [], p: [], mix: [], msds: 'y', no: '', rev: '', at: '', ppe: [], care: '', aid: '', spill: '', fire: '', note: '', ...x });
  const C = (cas, nm, pct) => ({ cas, nm, pct, el: '' }), A = { maker: '가나화학(예시)', addr: '경기도 ○○시 ○○로 1', tel: '02-000-0001' }, B = { maker: '다라케미칼(예시)', addr: '인천광역시 ○○구 ○○대로 2', tel: '02-000-0002' }, G = { maker: '마바가스(예시)', addr: '경기도 ○○시 ○○길 3', tel: '02-000-0003' };
  return {
    v: 1, app: 'chem', day: '2027-01-11', co: { name: '예시정밀', ceo: '', addr: '', who: '생산팀 담당자', tel: '02-000-0000', hosp: '가까운 응급실', hosptel: '', wash: '세척실 문 오른쪽' },
    pr: [P('p1', '도장', '1층 도장실', 3, { floor: '40', high: '3.5', gph: '900', last: '2026-09-15', exam: '2026-04-20' }), P('p2', '탈지 세척', '1층 세척실', 2, { last: '2026-09-15', exam: '2026-04-20' }), P('p3', '용접', '2층 용접장', 4, { last: '2026-09-15', exam: '2026-04-20' }), P('p4', '기계 가공', '1층 가공장', 6, { last: '2026-09-15', exam: '2026-04-20' })],
    it: [
      I('i1', '에나멜 신나', { ...A, use: '도료를 묽게 할 때', amt: '40ℓ', pr: ['p1'], h: ['fliq:1', 'skin:1', 'eye:1', 'repr:2', 'once:3', 'many:1', 'aspi:0'], mix: [C('108-88-3', '톨루엔', '30~40'), C('1330-20-7', '크실렌', '20~30'), C('123-86-4', '초산부틸', '10~20'), C('67-64-1', '아세톤', '10~20')], rev: '2026-03-02', no: 'AA00000-0000000001', at: '도장실 입구 게시판' }),
      I('i2', '우레탄 경화제', { ...A, use: '도료에 섞어 굳힐 때', amt: '8ℓ', pr: ['p1'], h: ['fliq:2', 'inha:3', 'resp:0', 'sens:0', 'once:2'], mix: [C('28182-81-2', 'HDI 폴리머', '60~70'), C('1330-20-7', '크실렌', '15~25'), C('100-41-4', '에틸벤젠', '3~7'), C('822-06-0', 'HDI', '<0.5')], rev: '2025-11-20', no: 'AA00000-0000000002', at: '도장실 입구 게시판' }),
      I('i3', '탈지제 TC', { ...B, use: '기름때를 뺄 때', amt: '18ℓ', pr: ['p2'], h: ['skin:1', 'eye:1', 'sens:0', 'muta:2', 'carc:0', 'once:3', 'aqua:3'], mix: [C('79-01-6', '트리클로로에틸렌', '99 이상')], rev: '2026-01-15', no: 'AA00000-0000000003', at: '세척실 벽' }),
      I('i4', '가성소다 25%', { ...B, use: '세척조에 넣을 때', amt: '20ℓ', pr: ['p2'], h: ['metal:0', 'skin:0'], mix: [C('1310-73-2', '수산화나트륨', '25'), C('7732-18-5', '물', '75')], rev: '2026-05-08', no: 'AA00000-0000000004', at: '세척실 벽' }),
      I('i5', '용접 와이어', { ...B, use: 'CO₂ 용접', st: '고체', kind: 'weld', amt: '60㎏', pr: ['p3'], h: ['many:0'], mix: [C('7439-89-6', '철', '90~95'), C('7439-96-5', '망간', '1~2')], rev: '2025-08-30', no: 'AA00000-0000000005', at: '용접장 기둥' }),
      I('i6', '산소', { ...G, use: '절단', st: '가스', amt: '6병', pr: ['p3'], h: ['ogas:0', 'pgas:0'], mix: [C('7782-44-7', '산소', '99.5 이상')], rev: '2026-02-10', no: 'AA00000-0000000006', at: '용접장 기둥' }),
      I('i7', 'LPG', { ...G, use: '절단과 예열', st: '가스', amt: '2병', pr: ['p3'], h: ['fgas:0', 'pgas:1'], mix: [C('74-98-6', '프로판', '90 이상'), C('106-97-8', '부탄', '10 이하')], rev: '2026-02-10', no: 'AA00000-0000000007', at: '용접장 기둥' }),
      I('i8', '수용성 절삭유', { ...A, use: '선반과 밀링', kind: 'mwf', amt: '18ℓ', pr: ['p4'], h: ['skin:1', 'eye:1'], mix: [C('102-71-6', '트리에탄올아민', '5~10'), C('141-43-5', '에탄올아민', '0.5~2')], rev: '2025-12-01', no: 'AA00000-0000000008', at: '가공장 게시판' }),
      I('i9', '방청유', { ...A, use: '다듬은 부품 보관', amt: '4ℓ', pr: ['p4'], msds: 'ask', h: ['aspi:0'], mix: [C('8008-20-6', '등유', '')], at: '' }),
    ],
    log: { edu: [], sp: [] }, lab: { sheet: 'a6', start: 0, dx: 0, dy: 0, code: false },
  };
}

/** 화면에서 보는 예시. 날짜를 오늘에 맞추고, 할 일이 고루 나오게 한다. small 은 체험판 */
function example(today, small) {
  const S = sample(), ago = n => D.addD(today, -n), it = id => S.it.find(i => i.id === id), pr = id => S.pr.find(p => p.id === id); S.day = today; Object.assign(pr('p1'), { last: D.addM(today, -4), exam: D.addM(today, -13) }); Object.assign(pr('p2'), { last: '', exam: D.addM(today, -8) }); Object.assign(pr('p3'), { last: D.addM(today, -5), exam: D.addD(D.addM(today, -12), 24) }); Object.assign(pr('p4'), { last: D.addM(today, -4), exam: D.addM(today, -6) });
  it('i2').rev = ago(20); it('i8').no = '-'; if (small) { S.it = S.it.filter(i => ['i1', 'i3', 'i5'].includes(i.id)); S.pr = S.pr.filter(p => p.id !== 'p4'); }
  const has = L => L.filter(id => it(id)); S.log.edu = [{ d: ago(40), time: '14:00~15:00 (1시간)', place: '1층 회의실', by: '생산팀 담당자', kind: 'put', pr: ['p1'], it: has(['i1', 'i2']), six: [1, 1, 1, 1, 1, 1], who: '근로자 1, 근로자 2, 근로자 3', mat: '물질안전보건자료, MSDS 교육 자료' }]; S.log.sp = [{ d: ago(3), who: '근로자 4', t: '트리클로로에틸렌', amt: '2ℓ', job: '세척조 보충', ppe: '유기화합물용 방독마스크, 보호장갑', acc: '' }];
  S.did = { rule: Object.fromEntries(has(['i1', 'i2', 'i4']).map(id => [id, face(it(id))])), notice: {}, post: 0 }; return S;
}
/** 지어낸 MSDS. PDF가 옆에 없을 때 읽기를 해 보는 데 쓴다 */
const PRACTICE = [`물질안전보건자료(MSDS)                              MSDS 번호 : AA00000-0000000101
제품명 : 연습용 신너 100

1. 화학제품과 회사에 관한 정보
가. 제품명                 연습용 신너 100
나. 제품의 권고 용도와 사용상의 제한
제품의 권고 용도           도료 희석
다. 공급자 정보
회사명                     가나다도료(예시)
주소                       경기도 ○○시 ○○로 10
긴급전화번호               02-000-0100

2. 유해성·위험성
가. 유해성·위험성 분류
인화성 액체 : 구분2
피부 부식성/피부 자극성 : 구분2
심한 눈 손상성/눈 자극성 : 구분2
생식독성 : 구분2
특정표적장기 독성(1회 노출) : 구분3(마취작용)
특정표적장기 독성(반복 노출) : 구분2
흡인 유해성 : 구분1
나. 예방조치 문구를 포함한 경고표지 항목
신호어 : 위험
유해·위험 문구
H225 고인화성 액체 및 증기
H304 삼켜서 기도로 유입되면 치명적일 수 있음
H315 피부에 자극을 일으킴
H319 눈에 심한 자극을 일으킴
H336 졸음 또는 현기증을 일으킬 수 있음
H361 태아 또는 생식능력에 손상을 일으킬 것으로 의심됨
H373 장기간 또는 반복노출 되면 장기에 손상을 일으킬 수 있음
예방조치 문구
P201 P210 P233 P260 P280 P301+P310 P303+P361+P353 P304+P340 P305+P351+P338 P308+P313 P331 P370+P378 P403+P235 P405 P501

3. 구성성분의 명칭 및 함유량
화학물질명                  관용명 및 이명          CAS 번호          함유량(%)
톨루엔                      메틸벤젠                108-88-3          40~50
자일렌                      크실렌                  1330-20-7         0.5~5
아세트산 에틸               초산에틸                141-78-6          20~30
2-프로판올                  이소프로필알코올        67-63-0           10~20
`, `4. 응급조치 요령
가. 눈에 들어갔을 때        흐르는 물로 씻고 의사의 진료를 받으시오.
5. 폭발·화재 시 대처방법
6. 누출 사고 시 대처방법
7. 취급 및 저장방법
8. 노출방지 및 개인보호구
9. 물리화학적 특성
가. 외관                    액체, 무색
나. 냄새                    용제 냄새
10. 안정성 및 반응성
11. 독성에 관한 정보
12. 환경에 미치는 영향
13. 폐기시 주의사항
14. 운송에 필요한 정보
15. 법적 규제현황
16. 그 밖의 참고사항
가. 최초 작성일자           2024-05-10
나. 개정 횟수 및 최종 개정일자    2회, 2026-02-01
`];

return { PRACTICE, example, sample };
})();
const $app = (() => {
const { D } = $day;
const { KIND, LIST, V, on, worst, judgeAll, judgeItem } = $judge;
const { CLASS, catName, fromH, tidy } = $ghs;
const { esc, SHEETS, sheetOf, partsOf, labelHtml, labelPages, fit, VOL, sheetFor, sizeOf } = $label;
const { FRAME, SYMBOL, PICNAME } = $pict;
const { PPENAME } = $ppe;
const { nm, textsOf, fitOne, verdict } = $docs;
const { ALL, SIX, WHEN, spOf } = $docs2;
const { ASK, split, readSheet } = $msds;
const { pdfText } = $pdf;
const { ST, MS, WORK, LV, newPr, newIt, newEdu, newLog, newState, nextId, sane, unpack, take, names, CAS, casOf, byName, hz, flags, envOf, examOf, todo, done, undo } = $state;
const { docx, docxAll } = $docx;
const { xlsx } = $xlsx;
const { sheets } = $book;
const { example, PRACTICE } = $sample;
// 화면. 글자 입력은 바로 저장하고, 단추를 누르거나 칸을 떠날 때만 다시 그린다















const X = DATA, DEMO = !!X.demo, MAX = DEMO ? 3 : 2000, KEY = 'chem2027' + (DEMO ? '-demo' : ''), $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], today = () => D.today();
const STEPS = [['it', '제품과 MSDS'], ['co', '회사와 공정'], ['res', '판단 결과'], ['lab', '경고표지'], ['docs', '서류 뽑기']], DOCS = Object.entries(ALL).map(([id, d]) => ({ id, ...d }));
let B = load() || { cur: 0, list: [newState(today())] }, S = B.list[B.cur], R = null, view = 'it', sel = '', doc = 'list', one = {}, er = -1, logBlank = false, find = '', filt = '', saveOk = true, timer = 0, busy = false;
const calc = () => { R = judgeAll(S, X); }, item = id => S.it.find(i => i.id === id), J = id => R.J.find(j => j.it.id === id), blankCo = () => !S.it.length && !S.pr.length && !Object.values(S.co).some(v => v.trim());

// ---------- 저장
function load() { try { return unpack(JSON.parse(localStorage.getItem(KEY)), today(), X); } catch { return null; } }
const pack = () => JSON.stringify({ v: 1, app: 'chem-book', ...B });
function save() { try { localStorage.setItem(KEY, pack()); saveOk = true; } catch { saveOk = false; } const e = $('#saved'); if (e) { e.textContent = saveOk ? '이 컴퓨터에 저장됨' : '자동 저장이 막혀 있습니다. 파일로 저장하세요'; e.classList.toggle('bad', !saveOk); } }
function dirty() { clearTimeout(timer); timer = setTimeout(save, 250); calc(); rail(); }
const auto = it => textsOf(judgeItem({ ...it, care: '', aid: '', spill: '', fire: '', ppe: [] }, X)), gears = it => it.ppe.length ? it.ppe : auto(it).ppe.map(p => ({ id: p.id, t: p.t }));
function at(path, make) {
  const p = path.split('/'), k = p.at(-1), it = ['it', 'mix', 'ppe'].includes(p[0]) ? item(p[1]) : null; if (make && p[0] === 'ppe' && it && !it.ppe.length) it.ppe = gears(it);
  return [{ co: () => S.co, S: () => S, lab: () => S.lab, pr: () => S.pr.find(x => x.id === p[1]), it: () => it, mix: () => it?.mix[p[2]], ppe: () => it && gears(it)[p[2]], ln: () => S.lab.n, lx: () => S.lab.x, edu: () => S.log.edu[p[1]], sp: () => S.log.sp[p[1]] }[p[0]]?.(), k];
}
const NUM = { dx: [-20, 20], dy: [-20, 20], start: [0, 23] }, lim = (v, a, z) => Math.min(z, Math.max(a, Number(String(v).replace(',', '.')) || 0));
const put = (path, v) => { const [o, k] = at(path, true); if (!o) return; o[k] = path.startsWith('ln/') ? Math.round(lim(v, 0, 240)) : path.startsWith('lab/') && NUM[k] ? lim(v, ...NUM[k]) : v; }, got = path => { const [o, k] = at(path), v = o?.[k]; return k === 'no' && v === '-' ? '' : v; };
const down = (name, data, type) => { const u = URL.createObjectURL(new Blob([data], { type })), l = document.createElement('a'); l.href = u; l.download = name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
const fname = (t, x) => `${t.replace(/ /g, '_')}_${(S.co.name || '회사').replace(/[\\/:*?"<>|]/g, '')}_${S.day.replace(/-/g, '')}.${x}`;
let tt = 0; const toast = (m, stay) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); if (!stay) tt = setTimeout(() => t.classList.remove('on'), 4200 + Math.min(4000, m.length * 40)); };

// ---------- 조각
const inp = (p, o = {}) => `<input data-b="${esc(p)}" type="${o.type || 'text'}" value="${esc(got(p) ?? '')}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.num ? ' inputmode="decimal"' : ''}${o.re ? ' data-re' : ''}${o.list ? ` list="${o.list}"` : ''}${o.al ? ` aria-label="${esc(o.al)}"` : ''}${o.type === 'number' ? ` min="${o.min ?? 0}" max="${o.max ?? 240}" step="${o.step || 1}"` : ''}>`;
const field = (l, p, o = {}) => `<label class="f ${o.w || ''}"><span>${l}</span>${inp(p, o)}${o.h ? `<small>${o.h}</small>` : ''}</label>`;
const area = (l, p, o = {}) => `<label class="f wide"><span>${l}</span><textarea data-b="${esc(p)}" rows="${o.rows || 3}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>${esc(got(p) ?? '')}</textarea>${o.h ? `<small>${o.h}</small>` : ''}</label>`;
const opts = (L, v) => L.map(([k, t]) => `<option value="${esc(k)}"${String(v ?? '') === String(k) ? ' selected' : ''}>${esc(t)}</option>`).join('');
const pick = (l, p, L, o = {}) => `<label class="f ${o.w || ''}"><span>${l}</span><select data-b="${esc(p)}" data-re>${opts(L, got(p))}</select>${o.h ? `<small>${o.h}</small>` : ''}</label>`;
const seg = (p, L, al) => `<div class="seg" role="group"${al ? ` aria-label="${esc(al)}"` : ''}>${L.map(([k, t]) => `<button type="button" data-set="${esc(p)}|${esc(k)}" aria-pressed="${got(p) === k}">${t}</button>`).join('')}</div>`;
const btn = (t, d, x = '', c = '') => `<button type="button" class="b ${c}" data-do="${d}"${x !== '' ? ` data-x="${esc(x)}"` : ''}>${t}</button>`;
const next = (v, t) => `<div class="next">${btn(t, 'go', v, 'p')}</div>`, tick = (p, t) => `<label class="ck"><input type="checkbox" data-ck="${esc(p)}"${got(p) ? ' checked' : ''}> <span>${t}</span></label>`;
const chips = (L, cls = '') => `<div class="tgl ${cls}">${L.map(([t, d, x, v]) => `<button type="button" data-do="${d}" data-x="${esc(x)}" aria-pressed="${!!v}">${esc(t)}</button>`).join('')}</div>`;
const gi = id => `<svg class="gi" viewBox="0 0 200 200" role="img" aria-label="${PICNAME[id]}"><use href="#s-${id}"/></svg>`, pics = it => it.h.length ? partsOf(it, X).four.map(gi).join('') : '';
const FLAG = { ask: '요청 중', q: '확인', h: '분류 없음', no: '번호 없음', pct: '함유량 확인', pr: '공정 없음' }, FULL = { ask: 'MSDS를 기다리는 제품', q: '읽은 내용을 확인할 제품', h: '분류가 없는 제품', no: 'MSDS 번호가 없는 제품', pct: '함유량을 물어볼 제품', pr: '공정을 고르지 않은 제품' };
const NAME = { env: '작업환경측정', exam: '특수건강진단', ctl: '관리대상', sp: '특별관리', permit: '허가대상', ban: '금지물질', limit: '허용기준' };
// 받침에 맞는 조사를 붙인다. 괄호나 숫자로 끝나면 마지막 한글을 본다
const jo = (s, a, b) => { const c = (String(s).match(/[가-힣](?=[^가-힣]*$)/) || ['가'])[0].charCodeAt(0) - 0xac00; return s + (c % 28 ? a : b); };
const some = (L, n = 3) => L.slice(0, n).join(', ') + (L.length > n ? ` 외 ${L.length - n}개` : '');

// ---------- 왼쪽 줄
function rail() {
  const T = todo(S, R, today()), n = k => T.filter(t => t.lv === k).length, st = { it: S.it.length ? `제품 ${S.it.length}개` : 'MSDS PDF를 넣으세요', co: S.pr.length ? `공정 ${S.pr.length}개` : S.co.name ? esc(S.co.name) : '회사 이름과 공정', res: S.it.length ? `지금 할 일 ${n('now')}개` : '제품을 넣은 뒤', lab: `라벨지 ${SHEETS.length}가지`, docs: `서류 ${DOCS.length}종` };
  $('#rail').innerHTML = `<div class="who"><label class="sr" for="cur">회사 고르기</label><select id="cur">${B.list.map((x, i) => `<option value="${i}"${i === B.cur ? ' selected' : ''}>${esc(x.co.name || '이름 없는 회사')}</option>`).join('')}</select><button type="button" class="tx" data-do="files">회사 관리</button></div>
<ol class="steps">${STEPS.map(([k, t], i) => `<li><button type="button" data-do="go" data-x="${k}"${view === k ? ' aria-current="step"' : ''}><i>${i + 1}</i><span>${t}<small>${st[k]}</small></span></button></li>`).join('')}</ol>
${S.it.length ? `<section class="hbox"><h2>${esc(S.co.name || '이 회사')}</h2><ul>${Object.entries(LV).map(([k, t]) => `<li><button type="button" data-do="lv" data-x="${k}"><i class="sq ${k}"></i><span>${t}</span><b>${n(k)}</b></button></li>`).join('')}</ul></section>` : ''}`;
}

// ---------- 1 제품과 MSDS
const ONLY = '글자가 들어 있는 PDF만 읽습니다. 스캔한 그림이거나 복사를 막아 둔 PDF는 글을 붙여 넣거나 직접 적습니다.';
const start = () => `<h1>MSDS를 넣으면 서류가 채워집니다</h1><section class="drop" data-do="pick"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 4h26l12 12v44H14z" fill="#fff" stroke="#15191B" stroke-width="2.5"/><path d="M40 4v12h12" fill="none" stroke="#15191B" stroke-width="2.5"/><path d="M33 24v22M23.500 37L33 46.500 42.500 37" fill="none" stroke="#005BAC" stroke-width="4.500"/></svg><h2>MSDS PDF를 여기에 끌어다 놓으세요</h2><p>여러 개를 한꺼번에 놓아도 됩니다. 제품명, 공급자, 유해성·위험성 분류, 성분과 함유량, MSDS 번호, 개정일을 읽어 채웁니다.</p><div class="row">${btn('PDF 고르기', 'pick', '', 'p')}${btn('폴더째 고르기', 'pickdir')}</div></section>
<p class="ld">${ONLY} 파일은 이 컴퓨터 밖으로 나가지 않고, 이 프로그램에 원본이 저장되지도 않습니다.${DEMO ? ` 체험판에는 제품을 ${MAX}개까지 넣을 수 있습니다.` : ''}</p>
<div class="two"><section class="card"><h2>PDF가 없는 제품</h2><div class="row">${btn('MSDS 글 붙여 넣기', 'paste')}${btn('직접 적기', 'add')}${btn('이름만 여러 개 넣기', 'names')}</div><p class="ld">이름만 넣은 제품에는 공급자에게 보낼 MSDS 요청서가 만들어집니다.</p></section>
<section class="card"><h2>먼저 구경하기</h2><div class="row">${btn('채워진 예시 보기', 'sample')}${btn('연습용 MSDS 읽어 보기', 'practice')}</div><p class="ld">예시의 회사, 제품, 공급자는 모두 지어낸 것입니다.</p></section></div>`;
const FL = new Map(), flag = j => FL.get(j.it.id) || FL.set(j.it.id, flags(j, S)).get(j.it.id);
const row = j => { const F = flag(j); return `<li id="r-${j.it.id}"><button type="button" data-do="sel" data-x="${j.it.id}"${j.it.id === sel ? ' aria-current="true"' : ''}><span class="nmx"><b>${esc(nm(j.it))}</b>${j.it.maker ? `<small>${esc(j.it.maker)}</small>` : ''}${F.length ? `<em>${F.slice(0, 3).map(f => `<i class="tg ${f === 'pr' ? '' : 'q'}">${FLAG[f]}</i>`).join('')}</em>` : ''}</span><span class="gis">${pics(j.it)}</span></button></li>`; };
const flat = s => String(s || '').toLowerCase().replace(/\s+/g, ''), fit1 = j => { const q = flat(find); return (!q || [j.it.t, j.it.maker, j.it.use, ...j.it.mix.flatMap(m => [m.nm, m.cas])].some(t => flat(t).includes(q))) && (!filt || (filt === 'any' ? flag(j).length > 0 : filt.startsWith('p') && filt !== 'pct' && filt !== 'pr' ? j.it.pr.includes(filt) : flag(j).includes(filt))); };
const rows = () => R.J.filter(fit1).map(row).join('') || '<li class="empty">찾는 제품이 없습니다.</li>';
function viewIt() {
  if (!S.it.length) return start(); FL.clear(); if (!item(sel)) sel = S.it[0].id; const n = S.it.length, c = k => R.J.filter(j => k === 'any' ? flag(j).length : flag(j).includes(k)).length, K = Object.keys(FLAG).filter(k => c(k));
  return `<div class="hd0"><h1>제품 ${n}개</h1><div class="row">${btn('MSDS PDF 넣기', 'pick', '', 'p')}${btn('폴더째 넣기', 'pickdir')}${btn('글 붙여 넣기', 'paste')}${btn('직접 적기', 'add')}${btn('이름만 여러 개', 'names')}${btn('빈칸 한꺼번에 채우기', 'fill')}</div></div><p class="hint">PDF 여러 개를 이 창 어디에나 끌어다 놓아도 됩니다. 읽은 값은 MSDS와 한 번 맞추어 보세요.</p>
<div class="rate"><div class="lst">${n > 5 || filt || find ? `<div class="fnd"><label class="sr" for="q">제품 찾기</label><input id="q" type="search" placeholder="제품, 공급자, 성분, CAS 번호" value="${esc(find)}" autocomplete="off"><label class="sr" for="filt">골라 보기</label><select id="filt">${opts([['', `모두 ${n}개`], ...(c('any') ? [['any', `확인할 것이 있는 제품 ${c('any')}개`]] : []), ...K.map(k => [k, `${FULL[k]} ${c(k)}개`]), ...S.pr.map(p => [p.id, `공정: ${p.t || '이름 없음'}`])], filt)}</select></div>` : ''}<ol class="list">${rows()}</ol></div><div id="ed" aria-label="고른 제품">${editor()}</div></div>${next('co', '회사와 공정 적으러 가기')}`;
}
/** 성분 한 줄의 판단. 해당은 파란 표, 조건이나 함유량을 봐야 하는 것은 노란 표 */
function mv(j, c) {
  const x = j.comps.find(q => q.c === c), st = casOf(c.cas, X); if (st === 'bad') return '<p class="say bad">CAS 번호가 맞지 않습니다. 끝자리가 셈과 다르니 MSDS 3항과 맞추어 보세요.</p>'; if (!x) return '';
  if (!x.sub) { const i = j.it.mix.indexOf(c); return st === 'none' ? `<p class="say">자료에 없는 번호입니다. MSDS 15항(법적 규제현황)에 작업환경측정, 특수건강진단, 관리대상 유해물질이 적혀 있는지 보세요. 금속 화합물이면 무리를 고르면 판단합니다.</p><label class="sr" for="el${i}">금속 화합물 무리</label><select id="el${i}" data-b="mix/${j.it.id}/${i}/el" data-re>${opts([['', '금속 화합물 무리 고르기'], ...X.el.map(e => [e.id, e.ko])], c.el)}</select>` : '<p class="say">CAS 번호가 없어 법정 목록을 볼 수 없습니다. 대체자료(영업비밀)로 적힌 성분이면 그대로 두세요.</p>'; }
  const G = LIST.map(([k]) => [k, x.L.filter(l => l.k === k)]).filter(g => g[1].length && on(worst(g[1].map(l => l)))); if (!G.length) return `<p class="say">${x.L.length ? '함유량이 기준보다 적어 해당하는 법정 목록이 없습니다.' : '해당하는 법정 목록이 없습니다.'}</p>`;
  const more = [...new Set(G.flatMap(([k, L]) => L.filter(l => on(l.v) && l.v !== 'y').map(l => `${NAME[k]}: ${verdict(l)}`)))]; return `<p class="tgs">${G.map(([k, L]) => { const v = worst(L); return `<span class="tg ${k === 'ban' || k === 'permit' ? 'x' : v === 'y' ? 'y' : 'q'}">${NAME[k]}</span>`; }).join('')}</p>${more.length ? `<p class="say">${more.map(esc).join('. ')}</p>` : ''}`;
}
const kindSay = it => { const K = KIND.find(k => k[0] && k[0] === it.kind); return K ? `<p class="say">${esc(K[1])}라서 ${esc(K[2])}(측정)과 ${esc(K[3])}(검진)을 함께 봅니다. ${esc(K[5])} 해당합니다.</p>` : ''; };
const MSH = { ask: '공급자에게 보낼 MSDS 요청서에 이 제품이 들어갑니다.', out: '산업안전보건법 시행령 제86조에 적힌 제외 제품일 때만 고르세요. 경고표지와 관리 요령에서 빠집니다.' };
function editor() {
  const j = J(sel); if (!j) return '<p class="empty">왼쪽에서 제품을 고르세요.</p>'; const it = j.it, p = 'it/' + it.id, part = [...new Set(CLASS.map(c => c.part))], ref = j.comps.filter(c => c.sub?.ref?.k?.length && (j.comps.length === 1 || c.p.known && c.p.lo >= 50)), T = auto(it), G = gears(it);
  return `${it.q.length ? `<section class="card yel"><h2>MSDS와 맞추어 볼 것</h2><ul class="dot">${it.q.map(q => `<li>${ASK[q]}</li>`).join('')}</ul>${btn('모두 확인했음', 'okq', it.id)}</section>` : ''}${it.msds === 'ask' ? `<section class="card yel"><h2>MSDS를 기다리는 제품입니다</h2><p>PDF를 받으면 이 창에 끌어다 놓으세요. 제품명이 같으면 이 제품에 채워집니다.</p><div class="row">${btn('받은 PDF 넣기', 'swap', it.id)}${btn('MSDS 요청서 보기', 'doc', 'ask')}</div></section>` : ''}
<section class="card"><div class="e1"><div>${field('제품명', p + '/t', { w: 'wide' })}<div class="grid">${field('용도', p + '/use')}${pick('종류', p + '/kind', KIND.map(k => [k[0], k[1]]))}</div><div class="f"><span>상태</span>${seg(p + '/st', ST.map(s => [s, s]), '상태')}</div>
<div class="f"><span>유해성·위험성 분류</span>${it.h.length ? `<ul class="chips">${it.h.map(k => `<li>${esc(catName(k))}<button type="button" data-do="rmh" data-x="${k}" aria-label="${esc(catName(k))} 빼기">×</button></li>`).join('')}</ul>` : it.nh ? '<p class="say">MSDS에 분류가 없다고 적힌 제품입니다.</p>' : '<p class="say">MSDS 2항의 분류를 고르세요.</p>'}<div class="addh"><label class="sr" for="addh">분류 더하기</label><select id="addh"><option value="">분류 더하기</option>${part.map(g => `<optgroup label="${g}">${CLASS.filter(c => c.part === g).flatMap(c => c.cats.map((k, i) => `<option value="${c.id}:${i}">${esc(catName(`${c.id}:${i}`))}</option>`)).join('')}</optgroup>`).join('')}</select><label class="sr" for="hc">H 코드로 더하기</label><input id="hc" placeholder="H225, H319처럼 적고 Enter" autocomplete="off"></div>${it.h.length ? '' : tick(p + '/nh', 'MSDS 2항에 분류가 없다고 적혀 있음')}${!it.h.length && ref.length ? `<p class="row">${ref.slice(0, 3).map(c => btn(`${esc(c.sub.ko)}의 분류 넣기`, 'ref', c.sub.cas, 't')).join('')}</p><small>순수한 물질의 참고 분류입니다. 묽거나 섞인 제품은 MSDS 2항과 다를 수 있습니다.</small>` : ''}</div></div>
<div class="pv1"><div id="lbx"></div><p class="cap">6칸 라벨지에 찍히는 모습</p>${btn('라벨지에 찍기', 'tolab', it.id, 't')}</div></div></section>
<section class="card"><h2>성분과 함유량</h2><div class="mx">${it.mix.map((c, i) => `<div class="mr"><label><span>성분 이름</span>${inp(`mix/${it.id}/${i}/nm`, { list: 'subs', re: 1 })}</label><label><span>CAS 번호</span>${inp(`mix/${it.id}/${i}/cas`, { re: 1 })}</label><label><span>함유량 (%)</span>${inp(`mix/${it.id}/${i}/pct`, { ph: '예: 10~20' })}</label><button type="button" class="tx" data-do="mixdel" data-x="${i}" aria-label="${i + 1}번째 성분 빼기">빼기</button><div class="mv" data-i="${i}">${mv(j, c)}</div></div>`).join('')}</div><div class="row">${btn('성분 더하기', 'mixadd')}${it.mix.length ? btn('판단 근거 표 보기', 'doc', 'why', 't') : ''}</div>${kindSay(it)}</section>
<section class="card"><h2>쓰는 곳</h2><div class="f"><span>쓰는 공정</span>${chips([...S.pr.map(q => [q.t || '이름 없는 공정', 'tog', `${q.id}|${it.id}`, it.pr.includes(q.id)]), ['공정 더하기', 'pradd', it.id, false]])}</div><div class="grid">${field('월 사용량', p + '/amt', { ph: '예: 40ℓ' })}${field('보관하는 곳', p + '/box')}${field('MSDS를 게시하거나 둔 곳', p + '/at')}</div></section>
<section class="card"><h2>MSDS와 공급자</h2><div class="f"><span>MSDS</span>${seg(p + '/msds', MS, 'MSDS')}${MSH[it.msds] ? `<small>${MSH[it.msds]}</small>` : ''}</div>${it.msds === 'y' ? `<div class="grid">${field('MSDS 번호(제출번호)', p + '/no', { w: 'two', ph: '예: AA00000-0000000000', re: 1, h: it.no === '-' ? '받은 자료에 번호가 없습니다. MSDS 요청서에 이 제품이 들어갑니다.' : '' })}${field('개정일', p + '/rev', { type: 'date', re: 1 })}</div>${it.no ? '' : `<p class="row">${btn('자료에 번호가 없음', 'nono', it.id, 't')}</p>`}` : ''}<div class="grid">${field('공급자', p + '/maker')}${field('긴급전화번호', p + '/tel')}${field('주소', p + '/addr', { w: 'two' })}</div>${it.msds === 'y' ? `<div class="row">${btn('새 MSDS PDF로 바꾸기', 'swap', it.id)}</div>` : ''}</section>
<details class="card"${edOpen ? ' open' : ''}><summary>관리 요령에 들어갈 글과 보호구 고치기</summary><p class="ld">비워 두면 흐린 글씨로 보이는 글이 서류에 들어갑니다. 한 줄이 한 항목입니다.</p>${[['care', '취급 주의사항', T.do], ['aid', '응급조치 요령', T.aid], ['spill', '새었을 때', T.spill], ['fire', '불이 났을 때', T.fire]].map(([k, t, L]) => `${area(t, `${p}/${k}`, { rows: Math.min(8, L.length + 1), ph: L.join('\n') })}${it[k] ? '' : btn('가져와서 고치기', 'own', k, 't')}`).join('')}
<div class="f"><span>보호구</span><div class="mx">${G.map((g, i) => `<div class="pp0"><select data-b="ppe/${it.id}/${i}/id" data-re aria-label="${i + 1}번째 보호구 그림">${opts(Object.entries(PPENAME), g.id)}</select><input data-b="ppe/${it.id}/${i}/t" value="${esc(g.t)}" aria-label="${i + 1}번째 보호구 이름"><button type="button" class="tx" data-do="ppedel" data-x="${i}">빼기</button></div>`).join('')}</div><div class="row">${btn('보호구 더하기', 'ppeadd')}${it.ppe.length ? btn('처음 것으로 되돌리기', 'ppe0', '', 't') : ''}</div></div></details>
<div class="row foot">${hz(j) ? btn('관리 요령 보기', 'docof', `rule|${it.id}`) : ''}<span class="grow"></span>${btn('이 제품 지우기', 'itdel', it.id, 't')}</div>`;
}
let edOpen = false;
/** 제품 화면의 표지 미리 보기 */
function face0() { const b = $('#lbx'), it = item(sel); if (!b || !it) return; b.innerHTML = labelHtml(it, X, { w: 95.1, h: 89.1, extra: S.lab.x[it.id] }); const e = b.firstElementChild; fit(e); const k = b.clientWidth / e.offsetWidth; e.style.transform = `scale(${k})`; b.style.height = e.offsetHeight * k + 'px'; }
/** 글자를 적는 동안 바뀌는 곳만 고친다 */
function live() { if (view === 'it') { const j = J(sel); if (!j) return; FL.delete(sel); face0(); for (const e of $$('.mv')) { const c = j.it.mix[e.dataset.i]; if (c && !e.contains(document.activeElement)) e.innerHTML = mv(j, c); } const r = $('#r-' + sel); if (r) r.outerHTML = row(j); } if (view === 'docs') paint(); if (view === 'lab') labs(); if (view === 'co') for (const e of $$('[data-res]')) e.innerHTML = prSay(e.dataset.res); }

// ---------- MSDS 읽어 넣기
const BAD = { enc: '복사를 막아 둔 PDF입니다. 만든 회사가 글을 꺼내지 못하게 해 두어 읽지 않습니다. 공급자에게 막지 않은 파일을 요청하거나 보면서 적어 주세요.', scan: '글자가 없는 그림 PDF입니다. 스캔한 문서일 때 이렇습니다.', font: '글자를 알아볼 정보가 빠진 PDF입니다. PDF 프로그램에서 글을 복사해 붙여 넣어 보세요.', bad: 'PDF가 아니거나 깨진 파일입니다.', type: 'PDF와 텍스트 파일만 읽습니다. 한글이나 워드 파일은 PDF로 저장해서 넣어 주세요.', none: 'MSDS의 1항, 2항, 3항을 찾지 못했습니다. MSDS가 맞는지 보세요.', big: '30MB보다 큰 파일입니다.' };
const base = n => n.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/_+/g, ' ').trim().slice(0, 80), chars = b => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('euc-kr').decode(b); } };
// 예시를 보는 중에 자료를 넣으면 예시는 두고 새 회사에서 시작한다
function own0() { if (!S.ex) return; B.list.push(newState(today())); use(B.list.length - 1); view = 'it'; }
const full = n => S.it.length + n > MAX, MUCH = '<p>제품은 한 회사에 2,000개까지 넣을 수 있습니다. 더 있으면 회사 관리에서 회사를 하나 더 만들어 나누어 넣으세요.</p>';
/** 읽은 글을 제품으로 넣는다. pages 쪽마다의 글, name 파일 이름, to 바꿀 제품. 돌려주는 값은 [{ it, how }] 또는 까닭 */
function put1(pages, name, to = '') {
  const P = split(pages), out = []; for (const g of to ? P.slice(0, 1) : P) { const r = readSheet({ pages: g }, X, P.length > 1 ? '' : name); if (r.q.includes('none') && !r.h.length && !r.mix.length) return out.length ? out : 'none'; if (P.length > 1) r.q.push('many'); const n = S.it.length, t = take(S, r, to); if (S.it.length > n && S.it.length > MAX) { S.it.pop(); out.full = true; break; } out.push(t); } return out;
}
async function addFiles(files, to = '') {
  const L = [...files]; if (!L.length) return; if (busy) return toast('앞에 넣은 파일을 읽는 중입니다'); if (L.length === 1 && /\.json$/i.test(L[0].name)) return readFile(L[0]); if (!to) own0(); busy = true; const s = S, got1 = { new: [], upd: [], old: [] }, bad = []; let stop = false;
  try {
    for (const [i, f] of L.entries()) {
      if (stop) break; toast(L.length > 1 ? `MSDS 읽는 중 ${i + 1} / ${L.length}` : 'MSDS 읽는 중', true); await new Promise(r => setTimeout(r, 10)); if (S !== s) break; let r = 'bad';
      try { const ext = f.name.split('.').pop().toLowerCase(); if (f.size > 3e7) r = 'big'; else if (ext === 'txt') r = put1([chars(new Uint8Array(await f.arrayBuffer()))], f.name, to); else if (ext === 'pdf' || f.type === 'application/pdf') { const t = pdfText(new Uint8Array(await f.arrayBuffer()), 300); r = t.err || put1(t.pages, f.name, to); } else r = 'type'; } catch { r = 'bad'; }
      if (typeof r === 'string') bad.push([f.name, r]); else { for (const x of r) got1[x.how].push(x.it); if (r.full) stop = true; }
    }
  } finally { busy = false; } finish(got1, bad, stop);
}
function finish(g, bad, stop) {
  const L = [...g.new, ...g.upd]; if (L.length) { sel = L[0].id; find = filt = ''; } dirty(); if (L.length) go('it'); else draw(); const q = L.filter(i => i.q.length).length, say = [g.new.length ? `제품 ${g.new.length}개를 넣었습니다` : '', g.upd.length ? `${g.upd.length}개는 새 자료로 바꾸었습니다` : ''].filter(Boolean).join('. ');
  if (!bad.length && !g.old.length && !stop) return toast(L.length ? `${say}.${q ? ` 확인할 것이 있는 제품 ${q}개` : ' MSDS와 한 번 맞추어 보세요'}` : '읽은 것이 없습니다'); $('#toast').classList.remove('on');
  dialog(`${say ? `<p>${say}.${q ? ` 확인할 것이 있는 제품은 ${q}개입니다.` : ''}</p>` : ''}${g.old.length ? `<h3>넣지 않은 자료 ${g.old.length}개</h3><p class="ld">같은 제품의 더 새로운 자료가 이미 있습니다: ${esc(some(g.old.map(nm), 5))}</p>` : ''}${bad.length ? `<h3>읽지 못한 파일 ${bad.length}개</h3><ul class="miss">${bad.map(([n, r]) => `<li><span>${esc(n)}<small>${BAD[r]}</small></span>${btn('이 이름으로 제품 만들기', 'byname', base(n), 't')}</li>`).join('')}</ul><div class="row">${btn('글 붙여 넣기', 'paste')}</div>` : ''}${stop ? DEMO ? `<h3>체험판은 제품 ${MAX}개까지입니다</h3><p class="ld">정식판에는 2,000개까지 넣을 수 있습니다. 다른 PDF로 해 보려면 넣은 제품을 지우고 다시 놓으세요.</p>${shop()}` : `<h3>남은 파일은 넣지 않았습니다</h3>${MUCH}` : ''}`, bad.length || stop ? '넣지 못한 것이 있습니다' : 'MSDS를 읽었습니다');
}
/** 끌어다 놓은 것에서 파일을 꺼낸다. 폴더면 안의 PDF를 모은다 */
async function dropped(dt) {
  const E = [...(dt.items || [])].map(i => i.webkitGetAsEntry?.()), dir = E.filter(e => e?.isDirectory), F = [...dt.files].filter((_, i) => !E[i]?.isDirectory), out = [...F], walk = async e => { if (out.length > 2000) return; if (e.isFile) { if (/\.(pdf|txt)$/i.test(e.name)) out.push(await new Promise((y, n) => e.file(y, n))); return; } const r = e.createReader(); for (;;) { const L = await new Promise((y, n) => r.readEntries(y, n)); if (!L.length) break; for (const x of L) await walk(x); } };
  try { for (const d of dir) await walk(d); } catch { toast('끌어다 놓은 폴더는 열지 못합니다. 폴더째 넣는 단추로 고르거나, 폴더를 열고 PDF를 모두 골라 놓아 주세요'); return F; } if (dir.length && !out.length) toast('폴더 안에 PDF가 없습니다'); return out;
}

// ---------- 2 회사와 공정
const span = (L, n = 6) => some(L.map(esc), n);
/** 공정 하나의 판단을 두 줄로 */
function prSay(id) {
  const p = R.P.find(q => q.pr.id === id); if (!p) return ''; const t = today(), e = envOf(p, t), x = examOf(p, t), out = p.env.filter(q => q.out), v = L => span(L.filter(q => q.v === 'y').concat(L.filter(q => q.v !== 'y')).map(q => q.v === 'y' ? q.t : `${q.t}(확인)`));
  const a = e ? `<b>작업환경측정</b> ${v(p.must)}. ${e.st === 'none' ? '지난 측정일을 적으면 다음 기간이 나옵니다.' : `다음 측정 ${D.ko(e.from)}부터 ${D.ko(e.to)} 사이${e.st === 'late' ? ' <b class="bad">지남</b>' : ''}`}` : out.length ? `<b>작업환경측정</b> ${esc(out[0].out)}이라 측정 대상에서 뺐습니다: ${v(out)}` : p.items.length ? '<b>작업환경측정</b> 대상 유해인자가 없습니다.' : '';
  const b = x ? `<b>특수건강진단</b> ${v(p.exam)}. 주기 ${x.cyc}개월. ${x.st === 'none' ? '지난 검진일을 적으면 다음 날짜가 나옵니다.' : `다음 검진 ${D.ko(x.to)}까지${x.st === 'late' ? ' <b class="bad">지남</b>' : ''}`}` : p.items.length ? '<b>특수건강진단</b> 대상 유해인자가 없습니다.' : ''; const lim1 = p.allow ? `<b>허용소비량</b> 한 시간에 ${p.allow.g}g (공기 부피 ${p.allow.use}㎥ ÷ 15). ${p.g === null ? '' : p.pr.under ? '지하실이거나 환기가 불충분하면 이 셈으로 빼지 않습니다.' : p.light ? `지금 쓰는 ${p.g}g은 이보다 적습니다. 특별관리물질과 허가대상은 그래도 대상입니다.` : `지금 쓰는 ${p.g}g은 이보다 많습니다.`}` : '';
  return [a, b, lim1].filter(Boolean).map(s => `<p>${s}</p>`).join('');
}
function viewCo() {
  return `<h1>회사와 공정을 적습니다</h1><section class="card"><h2>회사</h2><div class="grid">${field('회사 이름', 'co/name')}${field('대표자', 'co/ceo')}${field('화학물질 담당자', 'co/who')}${field('담당자 전화', 'co/tel')}${field('주소', 'co/addr', { w: 'two' })}${field('서류에 적을 작성일', 'S/day', { type: 'date', re: 1 })}</div><h3>비상 연락</h3><div class="grid">${field('가까운 병원', 'co/hosp')}${field('병원 전화', 'co/hosptel')}${field('눈과 몸을 씻는 곳', 'co/wash', { ph: '예: 세척실 문 오른쪽' })}</div></section>
<h2 class="sec">화학물질을 쓰는 공정</h2><p class="hint">작업환경측정과 특수건강진단은 공정마다 정해집니다. 공정마다 쓰는 제품을 고르세요.</p>${S.pr.map(p => { const k = 'pr/' + p.id; return `<section class="card" id="c-${p.id}"><div class="grid">${field('공정 이름', k + '/t', { ph: '예: 도장' })}${field('장소', k + '/place')}${field('일하는 사람 (명)', k + '/n', { num: 1 })}</div><div class="f"><span>쓰는 제품</span>${S.it.length ? chips(S.it.map(i => [nm(i), 'tog', `${p.id}|${i.id}`, i.pr.includes(p.id)])) : '<p class="say">제품을 먼저 넣으면 여기서 고를 수 있습니다.</p>'}</div><div class="grid">${field('지난 작업환경측정일', k + '/last', { type: 'date', re: 1 })}${field('지난 특수건강진단일', k + '/exam', { type: 'date', re: 1 })}</div><div class="prs" data-res="${p.id}">${prSay(p.id)}</div>
<details${prOpen.has(p.id) || p.kind !== 'reg' || p.floor ? ' open' : ''} data-pr="${p.id}"><summary>짧게 하거나 조금만 쓰는 작업</summary><div class="f"><span>작업 종류</span>${seg(k + '/kind', WORK, '작업 종류')}<small>임시 작업은 일시적으로 하는 작업 가운데 월 24시간 미만인 것이고, 월 10시간 이상을 매월 하면 임시 작업으로 보지 않습니다. 단시간 작업은 다루는 시간이 하루 1시간 미만인 것이고, 매일 하면 단시간 작업으로 보지 않습니다(안전보건규칙 제420조제8호, 제9호).</small></div><div class="grid">${field('작업장 바닥 넓이 (㎡)', k + '/floor', { num: 1 })}${field('천장 높이 (m)', k + '/high', { num: 1 })}${field('한 시간에 쓰는 양 (g)', k + '/gph', { num: 1 })}</div>${tick(k + '/under', '지하실이거나 환기가 불충분한 곳')}<small class="sm0">공기 부피를 15로 나눈 값이 시간당 허용소비량입니다. 바닥에서 4m가 넘는 곳은 빼고 150㎥까지만 셉니다(안전보건규칙 제421조).</small></details><div class="row foot"><span class="grow"></span>${btn('이 공정 지우기', 'prdel', p.id, 't')}</div></section>`; }).join('')}<div class="row">${btn('공정 더하기', 'pradd', '')}</div>${next('res', '판단 결과 보러 가기')}`;
}
const prOpen = new Set(); let labX = false;

// ---------- 3 판단 결과
const DOB = { env: '측정 대상 목록 보기', exam: '검진 대상 목록 보기', ask: 'MSDS 요청서 보기', rule: '관리 요령 보기', notice: '고지문 보기', log: '취급일지 쓰기', post: '게시 문구 보기' };
function task(t) {
  const L = t.L || [], a = []; if (t.go) a.push(btn('날짜 적으러 가기', 'gopr', t.go[1])); if (t.doc === 'edu') a.push(btn('교육일지 쓰기', 'eduadd', L.map(x => x.id).join(','))); else if (t.doc) a.push(btn(DOB[t.doc], 'doc', t.doc)); if (t.fill) a.push(btn('빈칸 한꺼번에 채우기', 'fill')); if (t.ok) a.push(btn('붙였음', 'done', t.ok, 'p'));
  return `<li class="tk ${t.lv}${t.late || t.k === 'ban' ? ' red' : ''}"><i class="sq ${t.lv}"></i><div><h3>${esc(t.t)}</h3><p>${esc(t.s)}</p>${L.length ? `<p class="its">${L.slice(0, 14).map(x => btn(esc(x.t), 'sel', x.id, 't')).join('')}${L.length > 14 ? `<small>외 ${L.length - 14}개</small>` : ''}</p>` : ''}<div class="row">${a.join('')}</div></div></li>`;
}
const kd = s => D.ko(s).replace(/ /g, '\u00a0'); // 표의 좁은 칸에서 날짜가 두 줄로 갈라지지 않게
const cell = L => L.length ? L.map(q => `<span class="fc">${esc(q.t)}${q.out ? `<small>${esc(q.out)}이라 뺌</small>` : q.v === 'y' ? '' : `<small>확인: ${esc(q.v === 'c' ? q.q : V[q.v])}</small>`}</span>`).join('') : '-';
function viewRes() {
  if (!S.it.length) return `<h1>판단 결과</h1><p class="empty">제품을 넣으면 측정, 검진, 게시, 교육처럼 해야 할 일이 여기에 나옵니다.</p>${next('it', '제품 넣으러 가기')}`; const T = todo(S, R, today()), G = Object.entries(LV).map(([k, t]) => [k, t, T.filter(x => x.lv === k)]).filter(g => g[2].length);
  const past = [[Object.keys(S.did.rule).length && !T.some(t => t.k === 'rule'), 'rule', '관리 요령을 공정에 붙임'], [Object.keys(S.did.notice).length && !T.some(t => t.k === 'notice'), 'notice', '특별관리물질 고지문을 붙임'], [S.did.post, 'post', '출입금지, 금연, 저장장소 문구를 붙임']].filter(x => x[0]), C = LIST.filter(l => R.J.some(j => on(j.v(l[0])))), t = today();
  return `<h1>${T.some(x => x.lv === 'now') ? `지금 할 일이 ${T.filter(x => x.lv === 'now').length}개 있습니다` : '지금 할 일이 없습니다'}</h1>${G.map(([k, n, L]) => `<section class="tks" id="lv-${k}">${k === 'now' ? '' : `<h2 class="sec">${n} ${L.length}개</h2>`}<ol>${L.map(task).join('')}</ol></section>`).join('')}${past.length ? `<section class="card"><h2>마친 일</h2><ul class="miss">${past.map(([, k, n]) => `<li><span>${n}</span>${btn('되돌리기', 'undo', k, 't')}</li>`).join('')}</ul></section>` : ''}
${S.pr.length ? `<h2 class="sec">공정마다 본 측정과 검진</h2><div class="card tbx"><table class="team"><thead><tr><th>공정</th><th>작업환경측정 대상</th><th>특수건강진단 대상</th><th>다음 날짜</th></tr></thead><tbody>${R.P.map(p => { const e = envOf(p, t), x = examOf(p, t); return `<tr><th scope="row"><button type="button" class="tx" data-do="gopr" data-x="${p.pr.id}">${esc(p.pr.t || '이름 없는 공정')}</button></th><td data-l="측정">${cell(p.env)}</td><td data-l="검진">${cell(p.exam)}</td><td data-l="다음 날짜">${[e && (e.to ? `측정 ${kd(e.from)}~${kd(e.to)}${e.st === 'late' ? ' <b class="bad">지남</b>' : ''}` : '측정 날짜 없음'), x && (x.to ? `검진 ${kd(x.to)}까지${x.st === 'late' ? ' <b class="bad">지남</b>' : ''}` : '검진 날짜 없음')].filter(Boolean).join('<br>') || '-'}</td></tr>`; }).join('')}</tbody></table></div>` : ''}
${C.length ? `<h2 class="sec">제품마다 본 법정 목록</h2><div class="card tbx"><table class="team mat"><thead><tr><th>제품</th>${C.map(l => `<th>${NAME[l[0]]}</th>`).join('')}</tr></thead><tbody>${R.J.map(j => `<tr><th scope="row"><button type="button" class="tx" data-do="sel" data-x="${j.it.id}">${esc(nm(j.it))}</button></th>${C.map(l => { const v = j.v(l[0]); return `<td data-l="${NAME[l[0]]}">${on(v) ? `<span class="tg ${v === 'y' ? l[0] === 'ban' || l[0] === 'permit' ? 'x' : 'y' : 'q'}">${V[v]}</span>` : '-'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
<p class="ld">${esc(X.basis)}에 적힌 목록과 제품의 성분, 함유량, 공정을 맞추어 본 결과입니다. 작업 방법과 노출 상태에 따라 달라질 수 있으니 확실하지 않으면 작업환경측정기관이나 관할 노동청에 확인하세요.</p>${next('lab', '경고표지 만들러 가기')}`;
}

// ---------- 4 경고표지
const cnt = j => S.lab.n[j.it.id] ?? (hz(j) ? 1 : 0), labJ = () => R.J.filter(j => j.it.msds !== 'out'), labL = () => labJ().filter(j => cnt(j) > 0).map(j => ({ it: j.it, n: cnt(j), extra: S.lab.x[j.it.id] })), LC = new Map();
const pagesOf = L => labelPages(L, X, { ...S.lab, short: S.lab.vol === '0.1', line: 1 });
/** 라벨지 쪽들을 재서 글자 크기를 맞춘 HTML 로 바꾼다. 같은 표지는 한 번만 잰다 */
function bakeLab(P) { const b = $('#bench'); b.innerHTML = `<div class="labw">${P.join('')}</div>`; const over = new Set(); for (const e of $$('[data-fit]', b)) { const k = e.outerHTML; if (LC.has(k)) { const h = LC.get(k); if (h.over) over.add(h.over); e.outerHTML = h.html; continue; } fit(e); e.removeAttribute('data-fit'); const h = { html: e.outerHTML, over: e.classList.contains('over') ? $('.lb-n b', e).textContent : '' }; if (h.over) over.add(h.over); if (LC.size > 800) LC.clear(); LC.set(k, h); } const html = $$('.lbs', b).map(e => e.outerHTML); b.innerHTML = ''; return { html, over: [...over] }; }
function labs() {
  const v = $('#labv'); if (!v) return; const L = labL(), n = L.reduce((a, x) => a + x.n, 0), P = n ? pagesOf(L) : [], s = sheetOf(S.lab.sheet), need = S.lab.vol ? sizeOf(+S.lab.vol).area : null, M = [], T = bakeLab(P.slice(0, 4)); v.innerHTML = T.html.map(h => `<div class="lbw">${h}</div>`).join('') || '<p class="empty">표지 수를 적은 제품이 없습니다.</p>';
  if (T.over.length) M.push([`글이 칸에 다 들어가지 않는 표지가 있습니다: ${some(T.over)}. 더 큰 라벨지를 고르세요.`, 1]); if (need && s.cm2 < need) M.push([`이 용량에는 ${need}㎠보다 큰 표지를 붙입니다. 고른 칸은 ${Math.round(s.cm2)}㎠입니다.`, 1]); if (S.lab.vol === '1') M.push([`5ℓ 미만 용기의 표지는 위아래를 뺀 겉면 넓이의 5% 이상이어야 합니다. 이 칸은 겉면이 ${Math.floor(s.cm2 / .05 / 10) * 10}㎠인 통까지 맞습니다.`]); if (S.lab.vol === '0.1') M.push(['100㎖나 100g 이하의 용기는 제품명, 그림문자, 신호어, 공급자 정보만 적어도 됩니다(MSDS 고시 제6조).']);
  const lack = L.filter(x => !x.it.maker || !x.it.tel).map(x => nm(x.it)); if (lack.length) M.push([`공급자 이름이나 전화번호가 빈 제품: ${some(lack)}. 표지에 손으로 적을 줄이 나옵니다.`]); const none = L.filter(x => !x.it.h.length).map(x => nm(x.it)); if (none.length) M.push([`분류가 없어 그림문자와 문구가 나오지 않는 제품: ${some(none)}`]);
  $('#labm').innerHTML = M.map(([t, b]) => `<li${b ? ' class="bad"' : ''}>${esc(t)}</li>`).join(''); $('#labc').textContent = n ? `표지 ${n}장, A4 ${P.length}쪽${P.length > 4 ? '. 처음 4쪽만 보입니다' : ''}` : ''; const w = $('.lbw'); if (w) v.style.setProperty('--z', Math.min(1, (v.clientWidth - 36) / (210 * 96 / 25.4)).toFixed(4));
  for (const b of $$('#mini button')) { const i = +b.dataset.x; b.classList.toggle('on', i >= S.lab.start && i < S.lab.start + n); b.setAttribute('aria-pressed', String(i === S.lab.start)); }
}
function viewLab() {
  if (!S.it.length) return `<h1>경고표지</h1><p class="empty">제품을 넣으면 표지가 만들어집니다.</p>${next('it', '제품 넣으러 가기')}`; const s = sheetOf(S.lab.sheet), tx = labX || Object.values(S.lab.x).some(Boolean); if (S.lab.start >= s.n) S.lab.start = 0;
  return `<h1>경고표지를 찍습니다</h1><p class="hint">옮겨 담은 통, 분무기, 세척조에도 표지를 붙여야 합니다(산업안전보건법 제115조제2항).</p><div class="labg"><div><section class="card"><h2>통과 라벨지</h2><div class="grid g1">${pick('통의 용량', 'lab/vol', [['', '고르지 않음'], ...VOL], { h: '고르면 맞는 라벨지를 골라 줍니다' })}${pick('A4 라벨지', 'lab/sheet', SHEETS.map(([id, n, , , w, h, no]) => [id, `${n}칸 ${w}×${h}㎜ (폼텍 ${no} 크기)`]))}</div><div class="mn"><div id="mini" class="mini" style="grid-template-columns:repeat(${s.cols},1fr);grid-template-rows:repeat(${s.rows},1fr)" role="group" aria-label="첫 표지를 찍을 칸">${Array.from({ length: s.n }, (_, i) => `<button type="button" data-do="cell0" data-x="${i}" aria-label="${i + 1}번째 칸부터">${i + 1}</button>`).join('')}</div><div><p class="ld">쓰다 남은 라벨지는 빈 칸부터 누르세요.</p>${tick('lab/code', '문구 앞에 H, P 코드 적기')}<details><summary>인쇄 위치 맞추기</summary><div class="grid g2">${field('오른쪽으로 (㎜)', 'lab/dx', { type: 'number', min: -20, max: 20, step: .5 })}${field('아래로 (㎜)', 'lab/dy', { type: 'number', min: -20, max: 20, step: .5 })}</div><p class="ld">보통 종이에 먼저 찍어 라벨지와 겹쳐 보세요. 왼쪽과 위쪽은 빼기(-)를 붙입니다.</p></details></div></div></section>
<section class="card"><h2>표지 수</h2><div class="row">${btn('모두 1장', 'nall', 1)}${btn('모두 0장', 'nall', 0)}${tx ? '' : btn('제품명 밑에 글 넣기', 'labx', '', 't')}</div><ul class="ln0s">${labJ().map(j => `<li><b>${esc(nm(j.it))}</b><input type="number" min="0" max="240" data-b="ln/${j.it.id}" value="${cnt(j)}" aria-label="${esc(nm(j.it))} 표지 수">${btn('한 판', 'nfull', j.it.id, 't')}${tx ? `<input data-b="lx/${j.it.id}" value="${esc(S.lab.x[j.it.id] || '')}" placeholder="제품명 밑에 적을 글. 예: 10배로 묽힌 것" aria-label="${esc(nm(j.it))} 제품명 밑에 적을 글">` : ''}</li>`).join('')}</ul></section></div>
<div class="pv"><div class="row"><b id="labc"></b>${btn('인쇄하기', 'printlab', '', 'p')}</div><ul class="msg" id="labm"></ul><p class="ld">인쇄 창에서 배율은 100%(실제 크기), 여백은 없음으로 둡니다.</p><div class="scroll" id="labv"></div></div></div>${next('docs', '서류 뽑으러 가기')}`;
}

// ---------- 5 서류
const DM = '<p class="demo">체험판으로 만든 문서</p>', BRK = '<section class="brk">';
const stamp = h => !DEMO ? h : h.split(/(?=<section class="brk">)/).map(p => { const m = /<div class="(?:zz|post)">/.exec(p), i = m ? m.index + m[0].length : p.startsWith(BRK) ? BRK.length : 0; return p.slice(0, i) + DM + p.slice(i); }).join('');
// 제품을 고르지 않은 교육 기록은 모든 제품으로 채우지 않는다
const forDoc = () => ({ ...S, log: { ...S.log, edu: S.log.edu.map(e => e.it.length ? e : { ...e, it: ['-'] }) } });
const eduAt = () => S.log.edu[er] ? er : -1, opt = id => id === 'edu' ? eduAt() >= 0 ? { edu: forDoc().log.edu[er] } : {} : id === 'log' ? { blank: logBlank } : one[id] ? { id: one[id] } : {}, land = id => !!ALL[id].land;
const page = (id, o = opt(id)) => stamp(ALL[id].f(forDoc(), R, X, o)), off = id => ALL[id].off?.(R) || '', allIds = () => DOCS.map(d => d.id).filter(k => !off(k));
const last = () => { const L = S.log.edu.map((e, i) => [e.d, i]).sort((a, b) => a[0] < b[0] ? 1 : -1); return L[0] ? { edu: forDoc().log.edu[L[0][1]] } : {}; }, optAll = id => id === 'edu' ? last() : {};
const BC = new Map();
/** 종이 너비의 재는 칸에서 글자 크기를 맞춘 뒤의 HTML 과, 한 장짜리 서류의 확대 값 */
const FC = new Map(); // 한 장짜리 서류의 확대 값. 바뀌지 않은 장은 다시 재지 않고, 잴 때는 한 장씩 꺼내 잰다
function bake(id, h) { const k = id + h; if (BC.has(k)) return BC.get(k); const b = $('#bench'), p = document.createElement('div'), P = [[]]; b.innerHTML = `<div class="paper ${land(id) ? 'land' : 'port'} d-${id}"></div>`; p.innerHTML = h;
  const zs = $$('[data-one]', p).map(e => { const t = e.innerHTML; let z = FC.get(t); if (!z) { const c = e.cloneNode(true); b.firstElementChild.replaceChildren(c); z = fitOne(c); if (FC.size > 2500) FC.clear(); FC.set(t, z); } e.firstElementChild.style.zoom = z; return z; }); // 여러 장을 함께 두고 재면 한 장을 고칠 때마다 모두 다시 그려져 느리다
  for (const n of [...p.childNodes]) { if (n.classList?.contains('brk')) P.push([...n.childNodes]); else P.at(-1).push(n); } const html = p.innerHTML, d = document.createElement('div'), pages = P.filter(q => q.length).map(q => { d.replaceChildren(...q); return d.innerHTML; }); b.innerHTML = ''; if (BC.size > 80) BC.clear(); const o = { html, zs, pages }; BC.set(k, o); return o; }
const sheetsOf = id => bake(id, page(id)).pages.map(h => `<article class="paper ${land(id) ? 'land' : 'port'} d-${id}">${h}</article>`).join('');
const WHOF = ['who', 'tel'], COF = { name: '회사 이름', who: '담당자', tel: '담당자 전화', hosp: '가까운 병원', hosptel: '병원 전화', wash: '눈과 몸을 씻는 곳', ceo: '대표자' }, cof = L => `<div class="grid">${L.map(k => field(COF[k], 'co/' + k)).join('')}</div>`;
const pickOne = (id, t, L) => `<label class="f"><span>${t}</span><select data-one="${id}">${opts([['', '모두'], ...L], one[id])}</select></label>`, prodL = () => R.J.filter(hz).map(j => [j.it.id, nm(j.it)]);
const FORM = {
  list: () => `<div class="grid">${field('작성일', 'S/day', { type: 'date', re: 1 })}${field('담당자', 'co/who')}</div>`,
  rule: () => `${pickOne('rule', '뽑을 제품', prodL())}${cof(['who', 'tel', 'hosp', 'hosptel', 'wash'])}`, group: () => pickOne('group', '뽑을 공정', S.pr.map(p => [p.id, p.t || '이름 없는 공정'])),
  label: () => `<p class="ld">워드로 고쳐 쓰는 표 모양의 표지입니다. 라벨지에 맞추어 찍는 것은 4단계에 있습니다.</p>${pickOne('label', '뽑을 제품', prodL())}<div class="row">${btn('라벨지에 찍으러 가기', 'go', 'lab')}</div>`,
  log: () => `<label class="ck"><input type="checkbox" id="lb"${logBlank ? ' checked' : ''}> <span>빈 표로 뽑기</span></label><div class="rows">${S.log.sp.map((_, i) => `<div class="rw">${[['d', '날짜', 'date', 1.1], ['who', '이름', '', .9], ['t', '물질', '', 1.4], ['amt', '취급량', '', .8], ['job', '작업내용', '', 1.6], ['ppe', '보호구', '', 1.5], ['acc', '사고와 조치', '', 1.4]].map(([k, t, ty, w]) => `<label style="--w:${w}"><span>${t}</span>${inp(`sp/${i}/${k}`, { type: ty, list: k === 't' ? 'sps' : '' })}</label>`).join('')}<button type="button" class="tx" data-do="spdel" data-x="${i}" aria-label="${i + 1}번째 줄 빼기">빼기</button></div>`).join('')}${btn('줄 더하기', 'spadd')}</div><datalist id="sps">${spOf(R).map(x => `<option value="${esc(x.t)}">`).join('')}</datalist>`,
  edu: () => { const i = eduAt(), e = S.log.edu[i], k = 'edu/' + i; return `<div class="row"><label class="sr" for="er">교육 기록 고르기</label><select id="er"><option value="-1">빈 서식</option>${S.log.edu.map((x, n) => `<option value="${n}"${n === i ? ' selected' : ''}>${x.d ? D.ko(x.d) : '날짜 없음'} ${esc(WHEN.find(w => w[0] === x.kind)?.[1] || '')}</option>`).join('')}</select>${btn('새 교육 기록', 'eduadd')}${e ? btn('이 기록 지우기', 'edudel', i, 't') : ''}</div>${e ? `<div class="grid">${field('교육한 날', k + '/d', { type: 'date', re: 1 })}${field('시간', k + '/time', { ph: '예: 14:00~15:00 (1시간)' })}${field('장소', k + '/place')}${field('강사', k + '/by')}</div><div class="f"><span>교육 시기</span>${seg(k + '/kind', WHEN, '교육 시기')}</div>${S.pr.length ? `<div class="f"><span>대상 공정</span>${chips(S.pr.map(p => [p.t || '이름 없는 공정', 'epr', p.id, e.pr.includes(p.id)]))}</div>` : ''}<div class="f"><span>교육한 제품</span>${chips(prodL().map(([id, t]) => [t, 'eit', id, e.it.includes(id)]))}</div><div class="f"><span>교육한 내용</span>${SIX.map((t, n) => `<label class="ck"><input type="checkbox" data-six="${n}"${e.six[n] ? ' checked' : ''}> <span>${t}</span></label>`).join('')}${btn('모두 고르기', 'six')}</div>${area('참석한 사람', k + '/who', { rows: 2, ph: '쉼표나 줄바꿈으로 나누어 적습니다' })}${field('쓴 자료', k + '/mat', { w: 'wide' })}` : '<p class="ld">교육 기록을 만들면 날짜, 제품, 참석한 사람이 채워지고, 교육하지 않은 제품을 할 일에서 알려 줍니다.</p>'}`; },
  env: () => `<p class="ld">지난 측정일과 작업 조건은 2단계에서 공정마다 적습니다.</p><div class="row">${btn('적으러 가기', 'go', 'co')}</div>`, exam: () => `<p class="ld">지난 검진일은 2단계에서 공정마다 적습니다.</p><div class="row">${btn('적으러 가기', 'go', 'co')}</div>`,
  ask: () => cof(['name', 'who', 'tel']), post: () => cof(WHOF), emer: () => cof(['who', 'tel', 'hosp', 'hosptel', 'ceo']),
};
let formOpen = true;
function viewDocs() {
  const d = DOCS.find(x => x.id === doc), form = FORM[doc]?.(), no = off(doc), x9 = DEMO ? ' (정식판)' : ''; return `<h1>서류를 뽑습니다</h1>${S.it.length ? '' : `<p class="hint">제품을 넣으면 우리 회사 내용으로 채워집니다. 지금은 빈 서식이 나옵니다. ${btn('제품 넣으러 가기', 'go', 'it', 't')}</p>`}<div class="docs"><div class="dl"><div class="row">${btn('필요한 서류 모두 인쇄', 'printall', '', 'p')}${btn('워드로 모두 저장' + x9, 'docxall')}${btn('엑셀로 저장' + x9, 'xlsx')}</div><p class="ld">인쇄 창에서 대상을 PDF로 저장으로 바꾸면 PDF 파일이 됩니다.</p><ul>${DOCS.map(x => `<li><button type="button" data-do="doc" data-x="${x.id}"${x.id === doc ? ' aria-current="true"' : ''}><b>${esc(x.t)}${off(x.id) ? ' <em class="skip">해당 없음</em>' : ''}</b><small>${esc(x.d)}</small></button></li>`).join('')}</ul></div>
<div class="pv"><div class="row"><b>${esc(d.t)}</b>${btn('워드로 저장' + x9, 'docx', doc)}${btn('이 서류 인쇄', 'print', doc, 'p')}</div>${d.law ? `<p class="ld">근거: ${esc(d.law)}</p>` : ''}${no ? `<p class="hint">${esc(no)}</p>` : ''}${form ? `<details class="form"${formOpen ? ' open' : ''}><summary>이 서류에 들어갈 내용 적기</summary>${form}</details>` : ''}<div class="scroll" id="docv">${sheetsOf(doc)}</div></div></div>`;
}
let pt = 0; const paint = () => { clearTimeout(pt); pt = setTimeout(() => { const v = $('#docv'); if (v && view === 'docs') { v.innerHTML = sheetsOf(doc); fitv(); } }, 200); };
/** 인쇄할 것을 넣고 인쇄 창을 연다 */
function out(html, title) { const b = $('#print'), t = document.title; b.innerHTML = html; document.title = title; const end = () => { b.innerHTML = ''; document.title = t; removeEventListener('afterprint', end); }; addEventListener('afterprint', end); window.print(); }
const paperOf = (id, o) => `<div class="pg0 ${land(id) ? 'land' : 'port'}"><div class="paper ${land(id) ? 'land' : 'port'} d-${id}">${bake(id, page(id, o)).html}</div></div>`;
const word1 = (id, o) => { const h = page(id, o); return { name: ALL[id].t, land: land(id), html: h, hs: ALL[id].hs, zs: bake(id, h).zs }; };

// ---------- 작은 창
function dialog(html, label) { const d = $('#dlg'); d.innerHTML = `<div class="dh"><h2>${label}</h2><button type="button" class="tx" data-do="close">닫기</button></div>${html}`; if (!d.open) d.showModal(); d.scrollTop = 0; }
const shop = () => X.web?.shop ? `<div class="row"><a class="b p" href="${esc(X.web.shop)}">정식판 ${esc(X.web.price)}원부터 보기</a></div>` : '';
function fullBox(t) { if (!DEMO) return dialog(MUCH, '제품을 더 넣을 수 없습니다'); dialog(`<p>${t ? `${jo(t, '은', '는')} 정식판에서 됩니다. ` : ''}체험판에서는 제품 ${MAX}개까지 MSDS를 읽고, 판단 결과를 보고, 표지와 서류를 인쇄할 수 있습니다. 서류에는 체험판 표시가 찍힙니다.</p><h3>정식판에서 되는 것</h3><ul class="dot"><li>제품을 2,000개까지 넣음</li><li>서류 ${DOCS.length}종을 워드 파일로 저장해 회사 서식에 맞게 고침</li><li>MSDS 목록, 성분 판단, 측정과 검진 날짜, 취급일지, 교육 기록을 엑셀 파일로 저장</li><li>체험판 표시 없이 인쇄</li></ul>${shop()}`, t ? '정식판에 있는 기능입니다' : '정식판에서 되는 것'); }
function fileBox() { dialog(`<h3>회사 목록</h3><ul class="miss">${B.list.map((s, i) => `<li><span>${esc(s.co.name || '이름 없는 회사')}<small>제품 ${s.it.length}개, 공정 ${s.pr.length}개${s.ex ? '. 예시' : ''}</small></span>${i === B.cur ? '<b>보는 중</b>' : btn('열기', 'open', i, 't')}${btn('지우기', 'del', i, 't')}</li>`).join('')}</ul><div class="row">${btn('새 회사 만들기', 'new')}</div><p class="ld">사업장이 여러 곳이면 한 곳마다 하나씩 만듭니다.</p><h3>파일로 저장</h3><p class="ld">다른 컴퓨터로 옮기거나 백업할 때 씁니다. 적은 내용은 이 컴퓨터 밖으로 나가지 않습니다. MSDS 원본은 들어 있지 않으니 따로 보관하세요.</p><div class="row">${btn('파일로 저장', 'export')}${btn('파일 불러오기', 'import')}</div>`, '회사 관리'); }
const pasteBox = () => dialog(`<p class="ld">PDF에서 글을 모두 골라(Ctrl+A) 복사한 뒤 붙여 넣으세요. 1항, 2항, 3항이 들어 있으면 읽습니다.</p><label class="f wide"><span>MSDS의 글</span><textarea id="ptx" rows="11"></textarea></label><p class="say bad" id="pts" role="status"></p><div class="row">${btn('읽어서 넣기', 'paste1', '', 'p')}</div>`, 'MSDS 글 붙여 넣기');
const nameBox = () => dialog(`<p class="ld">한 줄에 제품 하나씩 적습니다. 엑셀에서 제품명, 공급자, 용도 세 칸을 골라 그대로 붙여 넣어도 됩니다.</p><label class="f wide"><span>제품 이름</span><textarea id="ntx" rows="10" placeholder="에나멜 신나\n방청유\n세척제 A"></textarea></label><div class="row">${btn('넣기', 'names1', '', 'p')}</div><p class="ld">MSDS를 아직 받지 않은 제품으로 들어가고, 공급자마다 요청서가 만들어집니다. PDF를 나중에 넣으면 이름이 같은 제품에 채워집니다.</p>`, '이름만 여러 개 넣기');
function fillBox() { const a = S.it.filter(i => i.msds !== 'out' && !i.at.trim()).length, b = S.it.filter(i => !i.box.trim()).length, c = S.it.filter(i => !i.pr.length).length; dialog(`<p class="ld">비어 있는 칸만 채웁니다. 이미 적은 것은 바뀌지 않습니다.</p><div class="grid g1"><label class="f"><span>MSDS를 게시하거나 둔 곳 (빈 제품 ${a}개)</span><input id="f-at" placeholder="예: 도장실 입구 게시판"></label><label class="f"><span>보관하는 곳 (빈 제품 ${b}개)</span><input id="f-box" placeholder="예: 위험물 저장소"></label>${S.pr.length ? `<label class="f"><span>쓰는 공정 (고르지 않은 제품 ${c}개)</span><select id="f-pr">${opts([['', '채우지 않음'], ...S.pr.map(p => [p.id, p.t || '이름 없는 공정'])], '')}</select></label>` : ''}</div><div class="row">${btn('빈칸 채우기', 'fill1', '', 'p')}</div>`, '빈칸 한꺼번에 채우기'); }

// ---------- 그리기
const VIEW = { it: viewIt, co: viewCo, res: viewRes, lab: viewLab, docs: viewDocs }, sig = e => e.id || [e.dataset.do, e.dataset.x, e.dataset.set, e.dataset.b, e.dataset.ck, e.dataset.six].join('~');
function fitv() { const b = $('#docv'), w = b && $('.paper', b); if (w) b.style.setProperty('--z', Math.min(1.15, (b.clientWidth - 36) / ((w.classList.contains('land') ? 297 : 210) * 96 / 25.4)).toFixed(4)); }
function draw(keep = true) {
  const m = $('#main'), y = scrollY, l = $('.list')?.scrollTop, g = $('.dl')?.scrollTop, f = document.activeElement, k = f && m.contains(f) ? sig(f) : null; FL.clear(); m.innerHTML = (S.ex ? `<p class="exb"><b>예시로 채운 회사입니다.</b> 고쳐 보아도 됩니다. ${btn('내 제품으로 시작하기', 'mine', '', 't')}</p>` : '') + VIEW[view](); rail(); face0(); labs(); fitv();
  if (keep) { scrollTo(0, y); if (l && $('.list')) $('.list').scrollTop = l; if (g && $('.dl')) $('.dl').scrollTop = g; if (k) $$('button,input,select,textarea', m).find(x => sig(x) === k)?.focus({ preventScroll: true }); } else scrollTo(0, 0);
}
const go = v => { view = v; if ($('#dlg').open) $('#dlg').close(); draw(false); $('#main').focus({ preventScroll: true }); }, use = i => { B.cur = i; S = B.list[i]; sel = ''; one = {}; er = -1; find = filt = ''; calc(); };
const jump = id => { const e = $('#' + id); if (e) { e.scrollIntoView({ block: 'start' }); scrollBy(0, -12); } };
function show(id) { sel = id; edOpen = false; if (view !== 'it') { find = filt = ''; go('it'); } else draw(); const l = $('#r-' + id), b = $('.list'); if (l && b) { const t = l.offsetTop - b.offsetTop; if (t < b.scrollTop || t > b.scrollTop + b.clientHeight - 60) b.scrollTop = t - 60; } if (innerWidth < 900) jump('ed'); else if ($('#ed') && $('#ed').getBoundingClientRect().top < 0) jump('ed'); }
const setH = (it, L) => { it.h = tidy(L); it.p = []; it.nh = false; it.q = it.q.filter(q => q !== 'haz' && q !== 'sig'); };

const DO = {
  go, close: () => $('#dlg').close(), files: fileBox, full: () => fullBox(''), sel: show, lv: k => { go('res'); jump('lv-' + k); },
  pick: () => { if (full(1)) return fullBox(`제품을 ${MAX}개보다 많이 넣는 것`); swapTo = ''; $('#pdf').click(); }, pickdir: () => { if (full(1)) return fullBox(`제품을 ${MAX}개보다 많이 넣는 것`); $('#dir').click(); }, swap: id => { swapTo = id; $('#pdf').click(); }, paste: pasteBox, names: nameBox, fill: fillBox,
  paste1: () => { const t = $('#ptx').value; if (t.trim().length < 40) return void ($('#pts').textContent = '글을 붙여 넣은 뒤에 눌러 주세요.'); own0(); const r = put1([t], ''); if (typeof r === 'string') return void ($('#pts').textContent = BAD.none); $('#dlg').close(); const g = { new: [], upd: [], old: [] }; for (const x of r) g[x.how].push(x.it); finish(g, [], !!r.full); },
  names1: () => { const L = names($('#ntx').value); if (!L.length) return; own0(); let n = 0, dup = 0; for (const x of L) { if (full(1)) break; if (S.it.some(i => flat(i.t) === flat(x.t) && flat(i.maker) === flat(x.maker))) { dup++; continue; } const it = newIt(nextId(S.it, 'i'), { ...x, msds: 'ask' }); S.it.push(it); if (!n++) sel = it.id; } dirty(); go('it'); toast(n ? `제품 ${n}개를 넣었습니다. MSDS 요청서가 만들어졌습니다${dup ? `. 이미 있는 이름 ${dup}개는 넘어갔습니다` : ''}` : '이미 있는 제품입니다'); if (n + dup < L.length) fullBox(`제품을 ${MAX}개보다 많이 넣는 것`); },
  byname: n => { if (full(1)) return fullBox(`제품을 ${MAX}개보다 많이 넣는 것`); const it = newIt(nextId(S.it, 'i'), { t: n }); S.it.push(it); sel = it.id; dirty(); go('it'); toast('제품을 만들었습니다. MSDS를 보면서 분류와 성분을 적어 주세요'); },
  fill1: () => { const a = $('#f-at').value.trim(), b = $('#f-box').value.trim(), c = $('#f-pr')?.value || ''; let n = 0; for (const i of S.it) { let h = 0; if (a && i.msds !== 'out' && !i.at.trim()) h = i.at = a; if (b && !i.box.trim()) h = i.box = b; if (c && !i.pr.length) { i.pr = [c]; h = 1; } if (h) n++; } $('#dlg').close(); dirty(); draw(); toast(n ? `제품 ${n}개의 빈칸을 채웠습니다` : '채운 것이 없습니다'); },
  add: () => { if (full(1)) return fullBox(`제품을 ${MAX}개보다 많이 넣는 것`); own0(); const it = newIt(nextId(S.it, 'i'), { mix: [{ cas: '', nm: '', pct: '', el: '' }] }); S.it.push(it); sel = it.id; find = filt = ''; dirty(); go('it'); $(`[data-b="it/${it.id}/t"]`)?.focus(); },
  practice: () => { if (full(1)) return fullBox(`제품을 ${MAX}개보다 많이 넣는 것`); own0(); const r = put1(PRACTICE, ''), g = { new: [], upd: [], old: [] }; for (const x of r) g[x.how].push(x.it); finish(g, [], false); toast('지어낸 MSDS 두 쪽을 읽었습니다. 분류 7가지, 성분 4가지, MSDS 번호와 개정일이 채워졌습니다'); },
  itdel: id => { const it = item(id); if (!confirm(`${nm(it)}의 내용을 지울까요? 되돌릴 수 없습니다.`)) return; const i = S.it.indexOf(it); S.it.splice(i, 1); for (const o of [S.lab.n, S.lab.x, S.did.rule]) delete o[id]; for (const e of S.log.edu) e.it = e.it.filter(x => x !== id); if (one.rule === id) delete one.rule; if (one.label === id) delete one.label; sel = S.it[Math.min(i, S.it.length - 1)]?.id || ''; dirty(); draw(false); },
  okq: id => { item(id).q = []; dirty(); draw(); }, nono: id => { item(id).no = '-'; dirty(); draw(); }, rmh: k => { const it = item(sel); setH(it, it.h.filter(x => x !== k)); dirty(); draw(); }, ref: cas => { const s = X.subs[cas], it = item(sel); setH(it, s.ref.k); if (ST.includes(s.st)) it.st = s.st; dirty(); draw(); toast(`${s.ko}의 분류 ${it.h.length}가지를 넣었습니다`); },
  mixadd: () => { const it = item(sel); it.mix.push({ cas: '', nm: '', pct: '', el: '' }); dirty(); draw(); $(`[data-b="mix/${sel}/${it.mix.length - 1}/nm"]`)?.focus(); }, mixdel: i => { item(sel).mix.splice(Number(i), 1); dirty(); draw(); },
  own: k => { const it = item(sel); it[k] = auto(it)[k === 'care' ? 'do' : k].join('\n'); dirty(); draw(); $(`[data-b="it/${sel}/${k}"]`)?.focus(); }, ppeadd: () => { const it = item(sel), L = gears(it); if (L.length < 12) L.push({ id: 'glove', t: PPENAME.glove }); it.ppe = L; dirty(); draw(); }, ppedel: i => { const it = item(sel), L = gears(it); L.splice(Number(i), 1); it.ppe = L; dirty(); draw(); }, ppe0: () => { item(sel).ppe = []; dirty(); draw(); },
  tog: x => { const [p, i] = x.split('|'), it = item(i); it.pr = it.pr.includes(p) ? it.pr.filter(q => q !== p) : [...it.pr, p]; dirty(); draw(); },
  pradd: id => { const p = newPr(nextId(S.pr, 'p')); S.pr.push(p); if (id) item(id).pr.push(p.id); dirty(); if (id) go('co'); else draw(); jump('c-' + p.id); $(`[data-b="pr/${p.id}/t"]`)?.focus({ preventScroll: true }); }, prdel: id => { const p = S.pr.find(q => q.id === id); if ((p.t || p.last || S.it.some(i => i.pr.includes(id))) && !confirm(`${p.t || '이름 없는'} 공정을 지울까요? 되돌릴 수 없습니다.`)) return; S.pr.splice(S.pr.indexOf(p), 1); for (const i of S.it) i.pr = i.pr.filter(q => q !== id); for (const e of S.log.edu) e.pr = e.pr.filter(q => q !== id); if (one.group === id) delete one.group; if (filt === id) filt = ''; dirty(); draw(); }, gopr: id => { go('co'); jump('c-' + id); },
  done: k => { done(S, R, k); dirty(); draw(); toast(k === 'rule' ? '붙인 것으로 적었습니다. 제품 내용이 바뀌면 다시 알려 줍니다' : '붙인 것으로 적었습니다'); }, undo: k => { undo(S, k); dirty(); draw(); },
  tolab: id => { for (const j of R.J) S.lab.n[j.it.id] = j.it.id === id ? 1 : 0; dirty(); go('lab'); }, cell0: i => { S.lab.start = Number(i); dirty(); labs(); }, nall: n => { for (const j of R.J) S.lab.n[j.it.id] = Number(n) && hz(j) ? 1 : 0; dirty(); draw(); }, labx: () => { labX = true; draw(); $('.ln0s input + .b + input')?.focus(); }, nfull: id => { S.lab.n[id] = sheetOf(S.lab.sheet).n; dirty(); draw(); },
  printlab: () => { const L = labL(); if (!L.length) return toast('표지 수를 먼저 적어 주세요'); const T = bakeLab(pagesOf(L)); if (T.over.length && !confirm(`글이 칸에 다 들어가지 않는 표지가 있습니다: ${some(T.over)}. 그대로 인쇄할까요?`)) return; out(`<div class="pg0 lab">${T.html.join('')}</div>`, fname('경고표지', 'pdf').replace(/\.pdf$/, '')); },
  doc: x => { doc = x; formOpen = true; if (view !== 'docs') go('docs'); else { draw(); if (innerWidth < 1180) $('.pv').scrollIntoView(); else if (scrollY > 200) scrollTo(0, 0); } }, docof: x => { const [d, id] = x.split('|'); one[d] = id; DO.doc(d); },
  print: x => out(paperOf(x), fname(ALL[x].t, 'pdf').replace(/\.pdf$/, '')), printall: () => { const L = allIds().filter(k => k !== 'label'); out(L.map(k => paperOf(k, optAll(k))).join(''), fname('화학물질 서류', 'pdf').replace(/\.pdf$/, '')); },
  docx: x => { if (DEMO) return fullBox('워드 저장'); const w = word1(x); down(fname(w.name, 'docx'), docx(w.html, { title: w.name, land: w.land, by: S.co.name, hs: w.hs, zs: w.zs, pics: X.pics }), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); toast('워드 파일을 저장했습니다'); },
  docxall: () => { if (DEMO) return fullBox('워드 저장'); const L = allIds(); down(fname('화학물질 서류 워드', 'zip'), docxAll(L.map(k => word1(k, optAll(k))), S.co.name, X.pics), 'application/zip'); toast(`워드 파일 ${L.length}개를 묶어 저장했습니다`); },
  xlsx: () => { if (DEMO) return fullBox('엑셀 저장'); down(fname('화학물질 관리대장', 'xlsx'), xlsx(sheets(forDoc(), R, X), { title: '화학물질 관리대장', by: S.co.name }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); toast('엑셀 파일을 저장했습니다'); },
  eduadd: x => { const L = x ? x.split(',') : R.J.filter(j => hz(j) && j.it.pr.length).map(j => j.it.id), P = S.pr.filter(p => L.some(i => item(i)?.pr.includes(p.id))).map(p => p.id); S.log.edu.push(newEdu({ d: today(), by: S.co.who, it: L, pr: P, mat: '물질안전보건자료, MSDS 교육 자료' })); er = S.log.edu.length - 1; dirty(); DO.doc('edu'); toast('오늘 날짜로 새 기록을 만들었습니다. 교육한 내용과 참석한 사람을 적어 주세요'); },
  edudel: i => { if (!confirm('이 교육 기록을 지울까요? 되돌릴 수 없습니다.')) return; S.log.edu.splice(Number(i), 1); er = -1; dirty(); draw(); }, epr: id => { const e = S.log.edu[er]; e.pr = e.pr.includes(id) ? e.pr.filter(x => x !== id) : [...e.pr, id]; dirty(); draw(); }, eit: id => { const e = S.log.edu[er]; e.it = e.it.includes(id) ? e.it.filter(x => x !== id) : [...e.it, id]; dirty(); draw(); }, six: () => { S.log.edu[er].six = [1, 1, 1, 1, 1, 1]; dirty(); draw(); },
  spadd: () => { const t = spOf(R)[0]; S.log.sp.push(newLog({ d: today(), t: t?.t || '', ppe: t ? textsOf(t.L[0].j).ppe.map(p => p.t).slice(0, 2).join(', ') : '' })); logBlank = false; dirty(); draw(); $(`[data-b="sp/${S.log.sp.length - 1}/who"]`)?.focus(); }, spdel: i => { const x = S.log.sp[i]; if ((x.who || x.job || x.amt || x.acc) && !confirm('적은 내용이 지워집니다. 이 줄을 뺄까요?')) return; S.log.sp.splice(Number(i), 1); dirty(); draw(); },
  export: () => { down(fname('화학물질 서류 저장파일', 'json'), pack(), 'application/json'); toast('저장 파일을 내려받았습니다'); }, import: () => $('#file').click(),
  new: () => { B.list.push(newState(today())); use(B.list.length - 1); dirty(); go('it'); }, open: x => { use(Number(x)); dirty(); go('it'); }, mine: () => { const i = B.list.findIndex(s => !s.ex); if (i >= 0) use(i); else { B.list.push(newState(today())); use(B.list.length - 1); } dirty(); go('it'); },
  del: x => { const i = Number(x), s = B.list[i]; if (!s.ex && !confirm(`${s.co.name || '이름 없는 회사'}의 내용을 지울까요? 되돌릴 수 없습니다.`)) return; B.list.splice(i, 1); if (!B.list.length) B.list.push(newState(today())); use(Math.min(B.cur > i ? B.cur - 1 : B.cur, B.list.length - 1)); dirty(); draw(); fileBox(); },
  sample: () => { const i = B.list.findIndex(s => s.ex); if (i >= 0) use(i); else { const s = sane({ ...example(today(), DEMO), ex: 1 }, today(), X); if (blankCo()) { B.list[B.cur] = s; use(B.cur); } else { B.list.push(s); use(B.list.length - 1); } } dirty(); go('res'); toast('지어낸 회사의 예시입니다. 단계를 하나씩 눌러 보세요'); },
};
let swapTo = '', lt = 0;
document.addEventListener('click', e => { const b = e.target.closest('[data-do],[data-set]'); if (!b) return; const d = b.dataset; if (d.do) return DO[d.do](d.x ?? ''); const i = d.set.lastIndexOf('|'), p = d.set.slice(0, i), v = d.set.slice(i + 1); put(p, got(p) === v && p.startsWith('edu/') ? '' : v); dirty(); draw(); });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'q') { find = t.value; $('.list').innerHTML = rows(); return; } if (!t.dataset.b || t.tagName === 'SELECT' || t.type === 'date') return; put(t.dataset.b, t.value); clearTimeout(lt); lt = setTimeout(() => { dirty(); live(); }, 140); });
document.addEventListener('keydown', e => { if (e.target.id === 'hc' && e.key === 'Enter') { e.preventDefault(); const it = item(sel), H = [...new Set(e.target.value.toUpperCase().match(/H\d{3}[A-Z]{0,2}/g) || [])].map(h => h.replace(/^(H\d{3}).*/, '$1')), L = fromH(H, it.st); if (!L.length) return toast('H 코드를 H225처럼 적어 주세요'); setH(it, [...it.h, ...L]); dirty(); draw(); $('#hc').focus(); } if (e.key === 'Enter' && e.target.classList?.contains('drop')) DO.pick(); });
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset; if (t.id === 'cur') { use(Number(t.value)); dirty(); return draw(false); } if (t.id === 'file') { const f = t.files[0]; t.value = ''; return f && readFile(f); } if (t.id === 'pdf') { const L = [...t.files]; t.value = ''; const id = swapTo; swapTo = ''; return addFiles(L, id); } if (t.id === 'dir') { const L = [...t.files].filter(f => /\.(pdf|txt)$/i.test(f.name)).slice(0, 2000); t.value = ''; return L.length ? addFiles(L) : toast('폴더 안에 PDF가 없습니다'); } if (t.id === 'filt') { filt = t.value; const L = R.J.filter(fit1); if (L.length && !L.some(j => j.it.id === sel)) sel = L[0].it.id; return draw(); } if (t.id === 'addh') { const it = item(sel); if (t.value) setH(it, [...it.h, t.value]); dirty(); draw(); return $('#addh').focus(); }
  if (t.id === 'er') { er = Number(t.value); return draw(); } if (t.id === 'lb') { logBlank = t.checked; return draw(); } if (d.one !== undefined && t.tagName === 'SELECT') { one[d.one] = t.value; return draw(); } if (d.six !== undefined) { S.log.edu[er].six[d.six] = t.checked ? 1 : 0; dirty(); return draw(); } if (d.ck) { put(d.ck, t.checked); if (d.ck.endsWith('/nh')) item(sel).q = item(sel).q.filter(q => q !== 'haz'); dirty(); return draw(); }
  if (!d.b) return; clearTimeout(lt); put(d.b, t.value); const [a, id, i, k] = d.b.split('/');
  if (a === 'mix') { const c = item(id).mix[i], n = CAS(c.cas); if (k === 'cas') { if (n) c.cas = n; if (X.subs[n] && !c.nm.trim()) c.nm = X.subs[n].ko; if (n) c.el = ''; } if (k === 'nm' && !c.cas.trim()) c.cas = byName(c.nm, X); const q = item(id); if (q.mix.some(m => m.cas)) q.q = q.q.filter(x => x !== 'mix'); }
  if (a === 'ppe' && i !== undefined && k === 'id') { const g = item(id).ppe[i]; g.t = PPENAME[g.id]; } if (a === 'it' && ['maker', 'tel', 'rev', 'no'].includes(i) && t.value.trim()) item(id).q = item(id).q.filter(q => q !== i); if (d.b === 'lab/vol' && t.value) S.lab.sheet = sheetFor(t.value) || S.lab.sheet; if (d.b === 'lab/vol' || d.b === 'lab/sheet') S.lab.start = Math.min(S.lab.start, sheetOf(S.lab.sheet).n - 1);
  dirty(); if (d.re !== undefined) draw(); else live();
});
document.addEventListener('toggle', e => { const t = e.target; if (t.matches?.('.form')) formOpen = t.open; if (t.matches?.('#ed details')) edOpen = t.open; if (t.dataset?.pr) prOpen[t.open ? 'add' : 'delete'](t.dataset.pr); }, true);
async function readFile(f) {
  let o = null; try { const j = JSON.parse(await f.text()); o = unpack(j, today(), X) || (s => s && { cur: 0, list: [s] })(sane(j, today(), X)); } catch { /* 아래에서 알린다 */ } if (!o) return toast('이 프로그램에서 저장한 파일이 아닙니다'); if (DEMO) for (const s of o.list) s.it = s.it.slice(0, MAX);
  if (blankCo() && B.list.length === 1) B = o; else { const n = B.list.length; if (!confirm(`불러온 회사 ${o.list.length}곳을 지금 목록에 더할까요?`)) return; B.list.push(...o.list); B.cur = n; } use(B.cur); dirty(); go('it'); toast('불러왔습니다');
}
// 창 어디에나 끌어다 놓을 수 있다. 브라우저가 파일을 여는 것을 막는다
let over = 0; const files0 = e => [...(e.dataTransfer?.types || [])].includes('Files'), veil = v => { over = v; $('#over').hidden = !v; };
addEventListener('dragenter', e => { if (files0(e)) { e.preventDefault(); veil(over + 1); } }); addEventListener('dragover', e => { if (files0(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } }); addEventListener('dragleave', e => { if (files0(e)) veil(Math.max(0, over - 1)); }); addEventListener('drop', async e => { if (!files0(e)) return; e.preventDefault(); veil(0); if ($('#dlg').open) $('#dlg').close(); const L = await dropped(e.dataTransfer); addFiles(L); });
let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { face0(); fitv(); if (view === 'lab') labs(); }, 80); }); addEventListener('beforeunload', () => { clearTimeout(timer); save(); });

$('#sprite').innerHTML = `<svg width="0" height="0" aria-hidden="true"><defs>${Object.keys(PICNAME).map(id => `<symbol id="s-${id}" viewBox="0 0 200 200">${FRAME}<g fill="#111">${SYMBOL[id]}</g></symbol>`).join('')}</defs></svg><datalist id="subs">${Object.values(X.subs).map(s => `<option value="${esc(s.ko)}">${s.cas}</option>`).join('')}</datalist>`;
calc(); draw(false); save(); document.fonts?.ready.then(() => { LC.clear(); BC.clear(); face0(); if (view === 'lab') labs(); });
window.__app = { S: () => S, B: () => B, R: () => R, X, go, DO, page, bake, todo: () => todo(S, R, today()), allIds, optAll, paperOf, bakeLab, pagesOf, labL, addFiles, word: (id, o) => { const w = word1(id, o); return docx(w.html, { title: w.name, land: w.land, by: S.co.name, hs: w.hs, zs: w.zs, pics: X.pics }); }, book: () => xlsx(sheets(forDoc(), R, X), { title: '화학물질 관리대장', by: S.co.name }), set: s => { B = { cur: 0, list: [sane(s, today(), X)] }; use(0); draw(false); }, view: () => view, sel: () => sel };

return {  };
})();