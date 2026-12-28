(() => {
'use strict';
const $engine = (() => {

// 위험성평가 계산과 점검. 화면과 상관없는 함수만 둔다.

const KIND = {
  first: { t: '최초평가', d: '사업장에서 처음 작업을 시작하기 전까지' },
  regular: { t: '정기평가', d: '최초평가를 한 다음 연도부터 해마다 1회 이상' },
  spot: { t: '수시평가', d: '새로운 위험이 생기거나 산업재해가 난 뒤 관련 작업을 시작하기 전까지' },
};
// 고시 제15조제2항, 규칙 제37조제2항제3호
const SPOT = ['사업장 건설물의 설치·이전·변경 또는 해체', '기계·기구, 설비, 원재료 등의 신규 도입 또는 변경', '건설물, 기계·기구, 설비 등의 정비 또는 보수(주기적·반복적 작업으로 이미 평가한 경우는 제외)', '작업방법 또는 작업절차의 신규 도입 또는 변경', '산업재해 또는 중대산업사고 발생', '그 밖에 사업주가 필요하다고 판단한 경우'];
// 고시 제17조제1항
const SHARE = ['안전보건교육', '설명회 개최', '사업장 게시', '문서 전달', '작업 전 안전점검회의 등 정기적인 회의', '전자적인 방법을 통한 전달', '그 밖에 입증 가능한 방법'];
const JOIN = ['사업장 순회 점검', '설문조사', '면담', '회의'];
const ROLE = ['근로자', '근로자대표', '관리감독자', '안전관리자', '보건관리자', '안전보건관리담당자', '기계·설비 담당자', '수급인', '사업주'];
const STEP = ['제거', '공학', '관리', '보호구'];
const STEPNAME = { 제거: '없애거나 바꾸기', 공학: '설비로 막기', 관리: '작업 방법 정하기', 보호구: '보호구 쓰기' };

const METHOD = {
  three: { t: '3단계 판단법', d: '상, 중, 하 가운데 하나를 고릅니다. 처음이거나 사람이 적은 곳에 알맞습니다.' },
  m33: { t: '빈도·강도법 (3×3)', d: '가능성 3단계와 중대성 3단계를 곱합니다.' },
  m54: { t: '빈도·강도법 (5×4)', d: '가능성 5단계와 중대성 4단계를 곱합니다. 요인이 많을 때 우선순위를 나누기 좋습니다.' },
  check: { t: '체크리스트법', d: '요인마다 적정한지 보완이 필요한지 표시합니다.' },
  ops: { t: '핵심 요인 기술법 (OPS)', d: '작업마다 한 장으로 위험, 지금 조치, 더 할 일을 적습니다.' },
};
const CRIT = {
  three: { lv: [['상', '사망하거나 장애가 남을 수 있음. 바로 개선'], ['중', '병원 치료나 휴업이 필요할 수 있거나 아차사고가 있었음. 계획을 세워 개선'], ['하', '응급처치로 끝날 정도이고 법에서 정한 조치를 지키고 있음. 지금 상태 유지']] },
  m33: { f: [[3, '자주 일어날 수 있음 (작업할 때마다 위험에 놓임)'], [2, '가끔 일어날 수 있음 (한 달에 한 번쯤 위험에 놓임)'], [1, '거의 일어나지 않음 (한 해에 몇 번 이하)']], g: [[3, '사망하거나 장애가 남음'], [2, '병원 치료나 휴업이 필요함'], [1, '응급처치로 끝남']], ok: 2 },
  m54: { f: [[5, '매우 높음 (날마다 일어날 수 있음)'], [4, '높음 (한 주에 한 번쯤)'], [3, '보통 (한 달에 한 번쯤)'], [2, '낮음 (한 해에 몇 번)'], [1, '매우 낮음 (거의 없음)']], g: [[4, '사망하거나 장애가 남음'], [3, '휴업이 필요함'], [2, '병원 치료가 필요함'], [1, '응급처치로 끝남']], ok: 6 },
  check: { lv: [['적정', '법에서 정한 조치를 지키고 있고 더 할 일이 없음'], ['보완', '지금 조치로는 모자라 개선대책이 필요함']] },
  ops: { lv: [['충분', '지금 조치로 충분함'], ['추가 필요', '더 해야 할 조치가 있음']] },
};
const HIGH = { m33: 6, m54: 12 };
const isMatrix = m => m === 'm33' || m === 'm54';

// ---------- 날짜
const D = {
  ok: s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(new Date(s + 'T00:00:00')) && D.str(new Date(s + 'T00:00:00')) === s,
  str: d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
  day: (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return D.str(d); },
  // 민법 제160조: 마지막 해에 같은 날이 없으면 그 달의 마지막 날
  year: (s, n) => { const [y, m, d] = s.split('-').map(Number), last = new Date(y + n, m, 0).getDate(); return `${y + n}-${String(m).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`; },
  ko: s => D.ok(s) ? s.split('-').map(Number).join('. ') + '.' : '',
  wd: s => '일월화수목금토'[new Date(s + 'T00:00:00').getDay()],
};
// 3년 보존: 개선대책 수립을 마친 다음 날부터 센다 (고시 제21조제1항)
const keepUntil = planned => { if (!D.ok(planned)) return ''; const from = D.day(planned, 1), [, m, d] = from.split('-').map(Number), to = D.year(from, 3); return Number(to.split('-')[2]) === d ? D.day(to, -1) : to; };

// ---------- 사업장 규모에 따른 것
const size = co => { const n = Number(co.kind === 'con' ? co.amt : co.emp); return co.kind === 'con' ? (String(co.amt ?? '').trim() === '' || isNaN(n) ? null : n) : (String(co.emp ?? '').trim() === '' || isNaN(n) ? null : n); };
const fineFrom = co => { const n = size(co); return n === null ? null : n >= 50 ? '2027-01-01' : '2028-01-01'; };
// 규모에 따라 줄어드는 비율 (시행령 별표 35 제3호). 건설공사는 공사금액으로 본다
const RATE = [[1, '상시근로자 100명 이상', '공사금액 40억원 이상'], [0.9, '상시근로자 50명 이상 100명 미만', '공사금액 10억원 이상 40억원 미만'], [0.8, '상시근로자 10명 이상 50명 미만', '공사금액 3억원 이상 10억원 미만'], [0.7, '상시근로자 10명 미만', '공사금액 3억원 미만']];
const fineRate = co => { const n = size(co), [a, b, c] = co.kind === 'con' ? [40, 10, 3] : [100, 50, 10]; return n === null || n >= a ? 1 : n >= b ? 0.9 : n >= c ? 0.8 : 0.7; };
// 만원 단위. 100만원이 안 되는 금액은 줄이지 않고, 줄여서 100만원 아래로 내려가면 100만원으로 한다 (별표 35 제1호마목)
const fineWon = (w, rate) => w < 100 || rate === 1 ? w : Math.max(100, Math.round(w * rate));
const needRule = co => { const n = size(co); return n === null ? null : n >= (co.kind === 'con' ? 1 : 5); };

// ---------- 위험성 결정
function level(a, r, after = false) {
  const m = a.method; let L = null;
  if (isMatrix(m)) {
    const f = Number(after ? r.af : r.f), g = Number(after ? r.ag : r.g); if (!f || !g) return null;
    const v = f * g, ok = v <= Number(a.crit[m].ok); L = { t: String(v), f, g, v, ok, band: ok ? 'low' : v >= HIGH[m] ? 'high' : 'mid' };
  } else {
    const v = after ? r.alv : r.lv, k = a.crit[m].lv.findIndex(x => x[0] === v); if (k < 0) return null;
    const ok = m === 'three' ? k === 2 : m === 'check' ? k === 0 : k === 0; L = { t: v, ok, band: ok ? 'low' : m === 'three' && k === 0 ? 'high' : 'mid' };
  }
  // 허용 가능한 수준은 법령에서 정한 기준 이상이어야 한다 (고시 제11조제1항)
  if (!after && r.legal === 'n' && L.ok) L = { ...L, ok: false, band: 'mid', law: true };
  return L;
}
const fixes = r => (r.fix || []).filter(x => (x.t || '').trim());

// 한 줄의 상태: new 안 봄 · skip 해당 없음 · legal 법 조치 확인 전 · level 위험성 안 정함 · fix 대책 없음 · who 담당자나 날짜 없음 · keep 지금 상태 유지 · plan 개선 예정 · after 개선 뒤 확인 필요 · again 추가 대책 필요 · done 개선 끝
function status(a, r) {
  if (r.use === undefined || r.use === null) return 'new'; if (r.use === false) return 'skip';
  if ((r.law || []).length && !r.legal) return 'legal';
  const L = level(a, r); if (!L) return 'level'; const X = fixes(r);
  if (!X.length) return L.ok ? 'keep' : 'fix';
  if (X.some(x => !(x.who || '').trim() || !D.ok(x.due))) return 'who';
  if (X.some(x => !D.ok(x.done))) return 'plan';
  const A = level(a, r, true); return !A ? 'after' : A.ok ? 'done' : 'again';
}
const STAT = { new: '아직 안 봄', skip: '해당 없음', legal: '법 조치 확인 전', level: '위험성 정하기', fix: '개선대책 필요', who: '담당자·날짜 필요', keep: '지금 상태 유지', plan: '개선 예정', after: '개선 뒤 확인', again: '추가 대책 필요', done: '개선 끝' };
const OPEN = ['new', 'legal', 'level', 'fix', 'who'];
const settled = (a, r) => !OPEN.includes(status(a, r));
const used = a => a.rows.filter(r => r.use === true);
function count(a) { const c = { all: a.rows.length, open: 0, use: 0, skip: 0, fix: 0, fixdone: 0, high: 0, mid: 0, low: 0, late: 0 }; for (const r of a.rows) { const s = status(a, r); if (OPEN.includes(s)) c.open++; if (s === 'skip') c.skip++; if (r.use === true) { c.use++; const L = level(a, r); if (L) c[L.band]++; for (const x of fixes(r)) { c.fix++; if (D.ok(x.done)) c.fixdone++; } } } return c; }
const late = (a, today) => used(a).flatMap(r => fixes(r).filter(x => D.ok(x.due) && !D.ok(x.done) && x.due < today).map(x => ({ r, x })));

// ---------- 과태료 다섯 항목 점검 (시행령 별표 35 제4호 머의2~머의6)
const FINE = [
  { k: 'do', t: '위험성평가 실시', law: '법36①', by: '머의2', won: [500, 700, 1000], what: '위험성평가를 실시하지 않은 경우' },
  { k: 'join', t: '근로자 참여', law: '법36②', by: '머의3', won: [150, 300, 500], what: '위험성평가에 근로자를 참여시키지 않은 경우' },
  { k: 'rep', t: '근로자대표 참여', law: '법36③', by: '머의4', won: [150, 300, 500], what: '근로자대표가 요구했는데도 참여시키지 않은 경우' },
  { k: 'tell', t: '일정과 결과 알리기', law: '법36④', by: '머의5', won: [150, 300, 500], what: '실시 일정과 결과를 모두 알리지 않은 경우', half: [100, 200, 300] },
  { k: 'keep', t: '기록과 3년 보존', law: '법36⑤', by: '머의6', won: [50, 150, 300], what: '결과를 기록·보존하지 않은 경우' },
];
function audit(S, a, today) {
  const co = S.co, U = used(a), P = a.people.filter(p => (p.name || '').trim()), W = P.filter(p => p.role === '근로자'), out = {};
  const need = (k, list) => { out[k] = list.filter(Boolean).map(([m, go, row]) => ({ m, go, row })); };
  const n = f => a.rows.filter(f).length, first = f => a.rows.find(f)?.id, st = s => r => status(a, r) === s;
  const nNew = n(st('new')), nLaw = n(st('legal')), nLv = n(st('level')), nFix = n(st('fix')), nWho = n(st('who')), nAgain = n(st('again'));
  need('do', [
    !D.ok(a.start) && ['실시일을 적지 않았습니다', 'co'], !(a.mgr || '').trim() && ['평가 담당자를 적지 않았습니다', 'co'],
    !a.rows.length && ['평가할 작업을 고르지 않았습니다', 'pick'], a.rows.length && !U.length && !nNew && ['해당하는 위험요인이 하나도 없습니다. 다시 살펴보세요', 'rate'],
    nNew && [`위험요인 ${nNew}개를 아직 살펴보지 않았습니다`, 'rate', first(st('new'))], nLaw && [`위험요인 ${nLaw}개에 법에서 정한 조치를 지키는지 표시하지 않았습니다`, 'rate', first(st('legal'))],
    nLv && [`위험요인 ${nLv}개의 위험성을 정하지 않았습니다`, 'rate', first(st('level'))], nFix && [`허용할 수 없는 위험 ${nFix}개에 개선대책이 없습니다`, 'rate', first(st('fix'))],
    nWho && [`개선대책이 있는 위험 ${nWho}개에 담당자나 예정일이 빠졌습니다`, 'rate', first(st('who'))], nAgain && [`개선한 뒤에도 허용 수준을 넘는 위험이 ${nAgain}개 있습니다`, 'follow', first(st('again'))],
    late(a, today).length && [`예정일이 지난 개선대책이 ${late(a, today).length}건 있습니다`, 'follow'],
    a.kind === 'spot' && !(a.why || []).length && ['수시평가를 하는 까닭을 고르지 않았습니다', 'co'],
  ]);
  // 작업마다 그 작업을 실제로 하는 근로자가 있어야 한다 (고시 제6조제1항)
  const units = [...new Map(U.map(r => [r.u, r.unit])).entries()], gap = units.filter(([u]) => !W.some(p => !(p.works || []).length || p.works.includes(u)));
  const none = nobody(a);
  need('join', none ? [!P.some(p => p.role === '관리감독자') && ['관리감독자가 참여자에 없습니다. 아직 근로자가 없으면 관리감독자가 참여합니다', 'join']] : [
    !W.length ? ['참여한 근로자가 없습니다', 'join'] : gap.length && [`${gap.slice(0, 8).map(g => g[1]).join(', ')}${gap.length > 8 ? ` 외 ${gap.length - 8}개` : ''} 작업을 실제로 하는 근로자가 참여자에 없습니다`, 'join'],
    !D.ok(a.tour?.date) && !(a.tour?.skip || '').trim() && ['근로자와 함께 사업장을 순회 점검한 날짜가 없습니다', 'join'],
    !D.ok(a.tour?.date) && (a.tour?.skip || '').trim() && !(a.tour?.ways || []).length && ['순회 점검 대신 쓴 방법(설문조사, 면담 등)을 고르지 않았습니다', 'join'],
  ]);
  need('rep', [a.rep !== 'yes' && a.rep !== 'no' && ['근로자대표가 참여를 요구했는지 표시하지 않았습니다', 'join'], a.rep === 'yes' && !P.some(p => p.role === '근로자대표') && ['근로자대표가 참여자에 없습니다', 'join'], a.rep === 'yes' && !(a.repNote || '').trim() && ['근로자대표와 협의한 일정, 범위, 방법을 적지 않았습니다', 'join']]);
  const nt = a.notice || {}, sh = a.share || {};
  need('tell', [
    !none && (!D.ok(nt.date) || !(nt.ways || []).length) && ['실시 일정을 알린 날짜나 방법이 없습니다', 'join'], D.ok(nt.date) && D.ok(a.start) && nt.date > a.start && ['일정을 실시일보다 늦게 알렸습니다. 일정은 평가하기 전에 알려야 합니다', 'join'],
    (!D.ok(sh.date) || !(sh.ways || []).length) && [none ? '근로자가 작업을 시작하기 전에 결과를 알린 날짜나 방법이 없습니다' : '결과를 알린 날짜나 방법이 없습니다', 'follow'],
  ]);
  need('keep', [!D.ok(a.planned) && ['개선대책 수립을 마친 날을 적지 않아 보존 기한을 셀 수 없습니다', 'follow'], !(a.where || '').trim() && ['기록을 보관할 곳을 적지 않았습니다', 'follow'], !P.length && ['참여자 기록이 없습니다', 'join']]);
  const half = out.tell.length && ((D.ok(nt.date) && (nt.ways || []).length) || (D.ok(sh.date) && (sh.ways || []).length));
  return FINE.map(f => ({ ...f, miss: out[f.k], ok: !out[f.k].length, amt: out[f.k].length ? (f.k === 'tell' && half ? f.half : f.won)[0] : 0 }));
}
const nobody = a => a.kind === 'first' && a.nobody === 'y';
const nextRegular = a => D.ok(a.start) ? Number(a.start.slice(0, 4)) + 1 : null;

// ---------- 새로 만들기
let seq = 0;
const uid = p => p + (Date.now() % 1e9).toString(36) + (seq++).toString(36);
const newAssess = (o = {}) => ({ id: uid('a'), kind: 'first', title: '', place: '', start: '', end: '', lead: '', mgr: '', method: 'three', crit: JSON.parse(JSON.stringify(CRIT)), why: [], rep: '', repNote: '', notice: { date: '', ways: [] }, share: { date: '', ways: [], late: '' }, tour: { date: '', skip: '', ways: [] }, people: [], rows: [], planned: '', where: '', near: '', joint: '', nobody: '', info: [], infoNote: '', ...o });
const newCert = () => ({ sector: '', again: '', fee: '', day: '', policy: '', goals: ['', '', ''], budget: [], eduOwner: '', eduMgr: '', eduAll: '', tbm: '', acc: '' });
const newState = () => { const a = newAssess(); return { v: 1, co: { name: '', ceo: '', kind: 'etc', biz: '', addr: '', emp: '', amt: '' }, cert: newCert(), list: [a], cur: a.id }; };
const rowOf = (unit, x, i) => ({ id: uid('r'), u: unit.id, i, unit: unit.name, s: x.s, type: x.type, cls: x.cls, law: x.law, step: '', use: undefined, legal: '', now: [], fix: [], temp: '' });
function pickUnit(a, unit, on) { const has = a.rows.some(r => r.u === unit.id); if (on && !has) a.rows.push(...unit.items.map((x, i) => rowOf(unit, x, i))); if (!on && has) a.rows = a.rows.filter(r => r.u !== unit.id); return a; }
const touched = (a, u) => a.rows.some(r => r.u === u && (r.use !== undefined || r.now.length || fixes(r).length));

// 다음 해 정기평가: 끝난 개선대책은 현재 조치로 옮기고 위험성은 다시 정하게 비운다
function cloneNext(S, a, start) {
  const n = newAssess({ kind: 'regular', place: a.place, lead: a.lead, mgr: a.mgr, method: a.method, crit: JSON.parse(JSON.stringify(a.crit)), where: a.where, joint: a.joint, start, people: a.people.map(p => ({ ...p, id: uid('p') })) });
  n.rows = a.rows.map(r => { const X = fixes(r), end = X.filter(x => D.ok(x.done)), L = level(a, r, end.length === X.length && X.length > 0) || level(a, r); return { ...r, id: uid('r'), use: r.use === false ? false : undefined, legal: '', now: [...new Set([...r.now, ...end.map(x => x.t)])], fix: X.filter(x => !D.ok(x.done)).map(x => ({ ...x })), f: undefined, g: undefined, lv: undefined, af: undefined, ag: undefined, alv: undefined, temp: '', prev: L ? { t: L.t, band: L.band, y: (a.start || '').slice(0, 4) } : undefined }; });
  return n;
}

// ---------- 작업 전 안전점검회의(TBM): 위험이 큰 것부터 차례로 하루에 n개씩
function tbm(a, from, days, per = 3, sat = false) {
  const rank = { high: 0, mid: 1, low: 2 }, R = used(a).map(r => ({ r, L: level(a, r) })).filter(x => x.L).sort((x, y) => rank[x.L.band] - rank[y.L.band]).map(x => x.r), out = []; if (!R.length || !D.ok(from)) return out;
  let d = from, k = 0; for (let i = 0; out.length < days && i < days * 3 + 10; i++, d = D.day(d, 1)) { const w = D.wd(d); if (w === '일' || (w === '토' && !sat)) continue; const pick = []; for (let j = 0; j < Math.min(per, R.length); j++) pick.push(R[(k + j) % R.length]); k = (k + pick.length) % R.length; out.push({ date: d, rows: pick }); }
  return out;
}
const fixText = x => x.replace(/^(제거|공학|관리|보호구)\|/, '');
const fixKind = x => x.split('|')[0];

return { KIND, SPOT, SHARE, JOIN, ROLE, STEP, STEPNAME, METHOD, CRIT, isMatrix, D, keepUntil, size, fineFrom, RATE, fineRate, fineWon, needRule, level, fixes, status, STAT, OPEN, settled, used, count, late, FINE, audit, nobody, nextRegular, uid, newAssess, newCert, newState, rowOf, pickUnit, touched, cloneNext, tbm, fixText, fixKind };
})();
const $cert = (() => {
const { D, SPOT, size, needRule, used, status, audit } = $engine;
// 위험성평가 인정 준비와 산재보험료율 인하 계산. 화면과 상관없는 함수만 둔다.
// 근거: 고용노동부 고시 제2026-73호 제20조, 제22조~제28조, 별표
//       고용산재보험료징수법 제15조, 같은 법 시행령 제15조, 제18조의2~제18조의4, 시행규칙 제13조의2

// 고시 제20조: 평가하기 전에 챙겨 볼 안전보건정보 [단추 글, 고시의 글]
const INFO = [
  ['작업표준, 작업절차', '작업표준, 작업절차 등에 관한 정보'],
  ['기계·설비 사양서, 물질안전보건자료(MSDS)', '기계·기구, 설비 등의 사양서, 물질안전보건자료(MSDS) 등의 유해·위험 요인에 관한 정보'],
  ['공정 흐름, 작업 주변 환경', '기계·기구, 설비 등의 공정 흐름과 작업 주변의 환경에 관한 정보'],
  ['도급을 준 작업의 위험과 상황', '법 제63조에 따른 작업을 하는 경우로서 같은 장소에서 사업의 일부 또는 전부를 도급을 주어 행하는 작업이 있는 경우 혼재 작업의 위험성 및 작업 상황 등에 관한 정보'],
  ['사전조사 결과, 작업계획서', '안전보건규칙 제38조에 따라 작성한 사전조사 결과 및 작업계획서 등에 관한 정보'],
  ['재해사례, 재해통계', '재해사례, 재해통계 등에 관한 정보'],
  ['측정·진단·건강진단 결과', '공정안전보고서, 안전보건진단 결과, 근골격계부담 유해요인조사 결과, 작업환경측정결과, 근로자 건강진단결과 등에 관한 정보'],
  ['그 밖의 참고 자료', '그 밖에 위험성평가에 참고가 되는 자료 등'],
];

// 보험료징수법 시행령 제15조제4항
const SECTOR = [['make', '제조업'], ['forest', '임업'], ['clean', '위생 및 유사서비스업'], ['sewer', '하수도업'], ['other', '그 밖의 업종']];
const BUDGET = ['방호장치·안전시설', '보호구', '안전보건교육', '작업환경측정·건강진단', '개선대책 이행'];

// 신청할 수 있는지(고시 제22조제1항)와 산재보험료율이 내려가는지(시행령 제15조제4항)
// can: null 규모 모름 · y · civil 토목공사만 · n    cut: null 업종 모름 · y · big 50명 이상 · con 건설업 · no 다른 업종
function certOf(co, sector = '') {
  const n = size(co); if (n === null) return { can: null, cut: null };
  if (co.kind === 'con') return { can: n < 120 ? 'y' : n < 150 ? 'civil' : 'n', cut: 'con' };
  return { can: n < 100 ? 'y' : 'n', cut: n >= 50 ? 'big' : !SECTOR.some(s => s[0] === sector) ? null : sector === 'other' ? 'no' : 'y' };
}

// 해마다 내려가는 요율: 20 × 전년도 인정일수 / (100 × 365), 소수점 넷째 자리에서 반올림 (시행령 제18조의2제2항제1호)
// 인정받은 해의 다음 보험연도부터 인정이 끝난 해의 다음 보험연도까지 (제18조의4), 인정기간 3년 (제18조의3)
function cutPlan(fee, day) {
  if (!D.ok(day)) return null; const end = D.day(D.year(day, 3), -1), y0 = Number(day.slice(0, 4)), y1 = Number(end.slice(0, 4)), num = Number(String(fee ?? '').replace(/,/g, '')), has = num > 0, rows = [];
  for (let y = y0; y <= y1; y++) {
    const from = y === y0 ? day : `${y}-01-01`, to = y === y1 ? end : `${y}-12-31`, days = Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1, rate = Math.min(0.2, Math.round(20 * days / 36500 * 1000) / 1000);
    rows.push({ year: y + 1, base: y, days, rate, won: has ? num * rate : null });
  }
  return { end, rows, total: has ? rows.reduce((s, r) => s + r.won, 0) : null };
}

// 고시 별표의 심사 기준과 배점. 뒤의 목록은 이 프로그램에서 뽑아 보여 줄 수 있는 서류
const CERT = [
  { t: 'Ⅰ. 사업주의 관심도', w: 10, rows: [
    ['policy', '위험성평가 등 안전보건경영에 대한 방침 및 목표 수립', 10, ['plan']],
    ['org', '위험성평가 담당자 지정 및 역할 분담 등 조직 구성', 10, ['plan', 'rule']],
    ['teach', '위험성평가 관련 사업주 / 담당자 교육 이수', 30, []],
    ['train', '위험성평가를 포함한 안전보건 교육 실시', 20, ['edu']],
    ['budget', '연간 안전보건 관련 예산 편성 및 집행', 10, ['plan']],
    ['effort', '작업 전 안전점검 등 재해예방을 위한 사업주의 노력', 20, ['tbm']]] },
  { t: 'Ⅱ. 위험성평가 실행 수준', w: 60, rows: [
    ['base', '위험성평가 실시규정의 적정성 및 안전보건정보 수집·활용', 5, ['rule', 'info']],
    ['find', '사업장 유해·위험요인 파악', 20, ['tour', 'sheet']],
    ['level', '유해·위험요인별 위험성 수준 결정', 5, ['sheet']],
    ['plan', '개선대책 수립', 15, ['sheet']],
    ['act', '수립한 개선대책의 이행', 25, ['fix', 'photo']],
    ['when', '위험성평가의 정기·수시평가(또는 상시평가) 실시', 10, ['sheet', 'always']],
    ['share', '위험성평가 결과의 현장 근로자 공유', 20, ['share', 'tbm']]] },
  { t: 'Ⅲ. 구성원의 참여 및 이해 수준', w: 25, rows: [
    ['boss', '위험성평가 활동에 대한 사업주의 참여와 지원', 40, ['sign']],
    ['leader', '위험성평가 실행에 대한 관리자의 책임과 역할', 30, ['sign', 'fix']],
    ['worker', '위험성평가 실행에 대한 근로자·근로자대표의 참여 및 이해 수준', 30, ['sign', 'tour']]] },
  { t: 'Ⅳ. 재해발생', w: 5, rows: [
    ['acc', '동일 업종·규모별 재해율 대비 사업장 재해율', 100, []]] },
];
const CERTN = CERT.reduce((n, g) => n + g.rows.length, 0);
const spending = c => (c.budget || []).filter(b => (b.t || '').trim()).map(b => ({ t: b.t, plan: Number(String(b.plan ?? '').replace(/,/g, '')) || 0, used: Number(String(b.used ?? '').replace(/,/g, '')) || 0 }));

// 심사 기준마다 기록에서 비어 있는 것을 찾는다. 점수는 공단이 매기므로 셈하지 않는다
// 비어 있는 것은 [알릴 글, 갈 화면, 줄 id, 칸]으로 적는다
function certRows(S, a, today = '') {
  const c = S.cert, has = v => String(v ?? '').trim() !== '', U = used(a), P = a.people.filter(p => has(p.name)), role = r => P.some(p => p.role === r), Q = Object.fromEntries(audit(S, a, today).map(x => [x.k, x.miss.map(m => [m.m, m.go, m.row])]));
  const st = a.rows.map(r => status(a, r)), n = L => st.filter(s => L.includes(s)).length, first = L => a.rows[st.findIndex(s => L.includes(s))]?.id, B = spending(c), day = D.ok(c.day) ? c.day : D.ok(today) ? today : '', eve = day && D.day(day, -1), from = eve && D.year(eve, c.again === 'y' ? -3 : -1);
  const empty = ['해당하는 위험요인을 먼저 정해야 합니다', a.rows.length ? 'rate' : 'pick'], left = n(['new', 'legal', 'level', 'fix', 'who']), undone = n(['plan', 'after', 'again']);
  const need = r => !role(r) && [a.people.some(p => p.role === r) ? `${r}의 이름이 비어 있습니다` : `${r}가 참여자에 없습니다`, 'join'];
  const M = {
    policy: [!has(c.policy) && ['방침을 적지 않았습니다', 'cert', '', 'cert/policy'], !(c.goals || []).some(has) && ['올해 목표를 적지 않았습니다', 'cert', '', 'cert/goals/0']],
    org: [!has(a.lead) && ['총괄관리자를 적지 않았습니다', 'co', '', 'a/lead'], !has(a.mgr) && ['평가 담당자를 적지 않았습니다', 'co', '', 'a/mgr'], need('관리감독자')],
    teach: [!D.ok(c.eduOwner) && ['사업주가 교육을 마친 날이 없습니다', 'cert', '', 'cert/eduOwner'], !D.ok(c.eduMgr) && ['평가 담당자가 교육을 마친 날이 없습니다', 'cert', '', 'cert/eduMgr']],
    train: [!D.ok(c.eduAll) && ['근로자에게 교육한 날이 없습니다', 'cert', '', 'cert/eduAll']],
    budget: [!B.some(b => b.plan > 0) && ['편성한 예산이 없습니다', 'cert', '', 'cert/budget/0/plan'], B.some(b => b.plan > 0) && !B.some(b => b.used > 0) && ['예산을 쓴 기록이 없습니다', 'cert', '', 'cert/budget/0/used']],
    effort: [c.tbm !== 'y' && ['작업 전 안전점검을 하고 있는지 고르지 않았습니다', 'cert', '', 'cert/tbm']],
    base: [needRule(S.co) !== false && (!has(a.lead) || !has(a.mgr)) && ['실시규정에 들어갈 담당자가 비어 있습니다', 'co', '', has(a.lead) ? 'a/mgr' : 'a/lead'], needRule(S.co) !== false && !has(a.where) && ['실시규정에 들어갈 보관 장소가 비어 있습니다', 'follow', '', 'a/where'], !(a.info || []).length && ['챙겨 본 안전보건정보를 고르지 않았습니다', 'join', '', 'a/infoNote']],
    find: [!a.rows.length && ['평가할 작업을 고르지 않았습니다', 'pick'], n(['new']) && [`위험요인 ${n(['new'])}개를 아직 살펴보지 않았습니다`, 'rate', first(['new'])], a.rows.length && !U.length && !n(['new']) && empty],
    level: [!U.length && empty, n(['legal', 'level']) && [`위험요인 ${n(['legal', 'level'])}개의 위험성을 정하지 않았습니다`, 'rate', first(['legal', 'level'])]],
    plan: [!U.length && empty, n(['fix', 'who']) && [`위험요인 ${n(['fix', 'who'])}개에 개선대책, 담당자, 예정일 가운데 빠진 것이 있습니다`, 'rate', first(['fix', 'who'])]],
    act: [!U.length && empty, undone && [`개선이 끝나지 않은 위험이 ${undone}개 있습니다`, 'follow'], U.length && !undone && left && ['위험성과 개선대책을 모두 정해야 이행한 것을 셀 수 있습니다', 'rate', first(['new', 'legal', 'level', 'fix', 'who'])]],
    when: [!D.ok(a.start) && ['평가를 시작한 날이 없습니다', 'co', '', 'a/start'], D.ok(a.start) && eve && a.start > eve && ['평가를 시작한 날이 심사받을 날보다 늦습니다', 'cert', '', 'cert/day'], D.ok(a.start) && from && a.start < from && [`현장심사는 심사 전날부터 ${c.again === 'y' ? 3 : 1}년 안에 한 평가를 봅니다. 이 평가는 그보다 앞섭니다`, 'follow']],
    share: [(!D.ok(a.share?.date) || !(a.share?.ways || []).length) && ['결과를 알린 날이나 방법이 없습니다', 'follow', '', 'a/share/date']],
    boss: [need('사업주')],
    leader: [need('관리감독자')],
    worker: [...Q.join, ...Q.rep],
    acc: [!c.acc && ['최근 1년 동안 산업재해가 있었는지 고르지 않았습니다', 'cert', '', 'cert/acc'], c.acc === 'y' && !S.list.some(x => x.kind === 'spot' && (x.why || []).includes(SPOT[4]) && D.ok(x.start)) && ['산업재해가 난 뒤에 한 수시평가가 없습니다. 하지 않았으면 5점을 깎습니다', 'follow']],
  };
  return CERT.flatMap(g => g.rows.map(([k, t, pt, docs]) => { const miss = M[k].filter(Boolean).map(([m, go, row, at]) => ({ m, go, row: row || '', at: at || '' })); return { k, area: g.t, w: g.w, t, pt, docs, miss, ok: !miss.length, say: k === 'acc' && c.acc === 'n' ? '최근 1년 산업재해 없음' : '기록 있음' }; }));
}

return { INFO, SECTOR, BUDGET, certOf, cutPlan, CERT, CERTN, spending, certRows };
})();
const $hours = (() => {

// TBM으로 채우는 반기 정기교육 시간. 채울 시간은 산업안전보건법 시행규칙 별표 4 (모두 분으로 센다)
const WORKER = [['etc', '현장에서 일하는 근로자'], ['desk', '사무직'], ['sale', '판매업무에 직접 종사']];
const NEED = { etc: 720, desk: 360, sale: 360 };
// who 근로자 구분, half 2분의 1 적용, min 한 번에 몇 분, per 한 주에 몇 번, weeks 몇 주, gap 결원으로 뺄 비율(%)
function tbmHours({ who, half, min, per, weeks, gap }) {
  const need = NEED[who] / (half ? 2 : 1), times = per * weeks, sum = min * times, put = Math.floor(sum * (100 - gap) / 100 + 1e-9), keep = times * (100 - gap) / 100;
  return { need, times, sum, put, short: Math.max(0, need - put), each: keep > 0 ? Math.ceil(need / keep - 1e-9) : 0 };
}
const hm = m => { const h = Math.floor(m / 60), r = Math.round(m % 60); return h && r ? `${h}시간 ${r}분` : h ? `${h}시간` : `${r}분`; };

return { WORKER, NEED, tbmHours, hm };
})();
// 계산기 화면. 위에 묶인 계산 함수를 부르기만 한다
const { D, keepUntil, size, fineFrom, fineRate, fineWon, FINE } = $engine, { cutPlan } = $cert, { tbmHours, hm } = $hours;
const ymd = s => D.ko(s).replace(/ /g, '\u00a0'); // 날짜가 줄 끝에서 갈라지지 않게
const $ = (s, e = document) => e.querySelector(s), won = n => Math.round(n).toLocaleString('en-US');
const el = (t, x = '', c = '') => { const e = document.createElement(t); if (c) e.className = c; if (x !== '') e.textContent = x; return e; };
const table = (head, rows, foot) => { const w = el('div', '', 'tw'), t = el('table', '', 'tb'), h = t.createTHead().insertRow(), b = t.createTBody(); head.forEach((x, i) => { const c = el('th', x, i ? 'r' : ''); c.scope = 'col'; h.append(c); }); for (const r of rows) { const tr = b.insertRow(); r.forEach((x, i) => { const c = el(i ? 'td' : 'th', x, i ? 'r' : ''); if (!i) c.scope = 'row'; tr.append(c); }); } w.append(t); if (foot) w.append(el('p', foot, 'src')); return w; };
const wire = (kind, f) => { const box = $(`[data-calc="${kind}"]`); if (!box) return; const out = $('output', box), first = [...out.childNodes], run = () => out.replaceChildren(...(f(box) || first)); for (const i of box.querySelectorAll('input, select')) i.addEventListener('input', run); run(); };

wire('fine', box => {
  const kind = $('select', box).value, v = $('input', box).value.trim(); $('[data-lab]', box).textContent = kind === 'con' ? '공사금액(억원)' : '상시근로자 수(명)'; $('input', box).placeholder = kind === 'con' ? '예: 60' : '예: 60';
  if (!v) return; const n = Number(v); if (!(n > 0) || (kind === 'etc' && !Number.isInteger(n))) return [el('p', kind === 'con' ? '공사금액을 0보다 큰 숫자로 적어 주세요.' : '사람 수를 1 이상의 숫자로 적어 주세요.', 'note')];
  const co = { kind, emp: n, amt: n }, rate = fineRate(co), from = fineFrom(co), rows = [];
  for (const x of FINE) { rows.push([x.k === 'tell' ? '일정과 결과를 모두 알리지 않은 경우' : x.what, ...x.won.map(w => won(fineWon(w, rate)))]); if (x.half) rows.push(['일정과 결과 가운데 하나를 알리지 않은 경우', ...x.half.map(w => won(fineWon(w, rate)))]); }
  return [el('p', `${ymd(from)}부터 적용됩니다. ${rate === 1 ? '규모에 따라 줄어드는 금액은 없습니다.' : `별표 금액의 ${Math.round(rate * 100)}%로 계산합니다.`}`, 'big'), table(['위반', '1차', '2차', '3차 이상'], rows, '단위는 만원입니다. 100만원보다 적은 금액은 줄이지 않고, 줄여서 100만원 아래로 내려가면 100만원으로 합니다. 실제 부과 여부와 금액은 노동청이 판단합니다.')];
});
wire('keep', box => { const v = $('input', box).value; if (!D.ok(v)) return; return [el('p', `${ymd(keepUntil(v))}까지 보존합니다.`, 'big'), el('p', `${ymd(D.day(v, 1))}부터 세기 시작해 3년입니다.`, 'note')]; });
wire('cut', box => {
  const f = Number($('#cf', box).value.replace(/[,\s원]/g, '')), d = $('#cd', box).value; if (!D.ok(d) || !$('#cf', box).value.trim()) return; if (!(f > 0)) return [el('p', '보험료를 숫자로 적어 주세요.', 'note')];
  const p = cutPlan(f, d); return [el('p', `모두 ${won(p.total)}원 줄어듭니다.`, 'big'), table(['보험연도', '전년도 인정일수', '인하율', '줄어드는 보험료'], p.rows.map(r => [`${r.year}년`, `${r.days}일`, `${(r.rate * 100).toFixed(1)}%`, `${won(r.won)}원`]), `인정은 ${ymd(p.end)}까지이고, 해마다 같은 보험료를 낸다고 보고 계산했습니다. 출퇴근재해 몫의 보험료는 줄지 않으니 빼고 적으세요.`)];
});
wire('tbm', box => {
  const v = id => $('#' + id, box).value.trim(), n = id => Number(v(id)), o = { who: v('tw'), half: !!v('th'), min: n('tm'), per: n('tp'), weeks: n('tk'), gap: n('tg') };
  if (!['tm', 'tp', 'tk', 'tg'].every(v)) return; if (!(o.min > 0 && o.min <= 480 && o.per > 0 && o.per <= 21 && o.weeks > 0 && o.weeks <= 27 && o.gap >= 0 && o.gap <= 90)) return [el('p', '분, 횟수, 주 수와 비율을 다시 확인해 주세요.', 'note')];
  const r = tbmHours(o);
  return [el('p', r.short ? `${hm(r.put)}을 넣을 수 있고 ${hm(r.short)}이 모자랍니다.` : `${hm(r.put)}을 넣을 수 있어 반기에 채울 시간이 됩니다.`, 'big'),
    table(['항목', '시간'], [['모인 시간을 모두 더하면', `${hm(r.sum)} (${won(r.times)}번)`], ['빠진 사람을 빼고 넣을 시간', hm(r.put)], ['반기에 채울 시간', `${hm(r.need)} 이상`], ['따로 교육할 시간', r.short ? hm(r.short) : '없음'], ['TBM으로만 채우려면 한 번에', `${r.each}분 이상`]], '빼는 비율은 정해진 것이 없습니다. 20%는 고용노동부 지침이 든 예(12시간 30분 가운데 10시간만 기록)와 같은 값입니다.')];
});

})();
