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
const $xlsx = (() => {

// 엑셀 파일(.xlsx)을 외부 도구 없이 만든다. sheet = { name, cols:[너비], rows:[[칸…]], merges:['A1:C1'], freeze:행수, land:true, head:제목행번호, dv:[{ref,list}] } 목록은 list 대신 from:'다른 시트의 범위나 수식'으로도 준다
// 칸 = 값 또는 { v:값, s:'모양 이름', f:'수식' }. 수식에 v를 함께 주면 계산하지 않는 뷰어(휴대폰 미리보기)에서도 그 값이 보인다. 모양은 STYLE 순서와 같다. filter:'A4:I90' 거르기 단추, cf:[{ref,f,to:'high|warn|low'}] 수식이 참이면 색
const xe = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const STYLE = ['base', 'title', 'note', 'head', 'cell', 'mid', 'bold', 'high', 'warn', 'low', 'date', 'key', 'time', 'text'];
const FONT = '<font><sz val="10"/><name val="맑은 고딕"/><family val="2"/><charset val="129"/></font>', font = (b, sz, c) => `<font>${b ? '<b/>' : ''}<sz val="${sz}"/>${c ? `<color rgb="FF${c}"/>` : ''}<name val="맑은 고딕"/><family val="2"/><charset val="129"/></font>`;
const fill = c => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`;
const side = n => `<${n} style="thin"><color rgb="FF8A959A"/></${n}>`;
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/></numFmts><fonts count="6">${FONT}${font(1, 16)}${font(0, 9, '5B656A')}${font(1, 10)}${font(1, 10, 'FFFFFF')}${font(1, 10, '1763A6')}</fonts><fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill('E3E9EC')}${fill('C8102E')}${fill('F5CF00')}${fill('DDEEE6')}${fill('F4F6F7')}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${side('left')}${side('right')}${side('top')}${side('bottom')}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${STYLE.length}">${[
  [0, 0, 0, 0, 'vertical="center"'], [0, 1, 0, 0, 'vertical="center"'], [0, 2, 0, 0, 'vertical="center" wrapText="1"'], [0, 3, 2, 1, 'horizontal="center" vertical="center" wrapText="1"'], [0, 0, 0, 1, 'vertical="center" wrapText="1"'], [0, 0, 0, 1, 'horizontal="center" vertical="center" wrapText="1"'], [0, 3, 0, 1, 'vertical="center" wrapText="1"'], [0, 4, 3, 1, 'horizontal="center" vertical="center"'], [0, 3, 4, 1, 'horizontal="center" vertical="center"'], [0, 3, 5, 1, 'horizontal="center" vertical="center"'], [164, 0, 0, 1, 'horizontal="center" vertical="center"'], [0, 3, 6, 1, 'vertical="center" wrapText="1"'], [20, 0, 0, 1, 'horizontal="center" vertical="center"'], [49, 0, 0, 1, 'horizontal="center" vertical="center"'], // text: 75-05-8 같은 번호가 날짜로 바뀌지 않게 글자로 둔다
].map(([n, f, l, b, al]) => `<xf numFmtId="${n}" fontId="${f}" fillId="${l}" borderId="${b}" xfId="0"${n ? ' applyNumberFormat="1"' : ''} applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment ${al}/></xf>`).join('')}</cellXfs><cellStyles count="1"><cellStyle name="표준" xfId="0" builtinId="0"/></cellStyles><dxfs count="3">${[['FFFFFF', 'C8102E'], ['000000', 'F5CF00'], ['000000', 'BFE0CF']].map(([t, b]) => `<dxf><font><b/><color rgb="FF${t}"/></font><fill><patternFill patternType="solid"><fgColor rgb="FF${b}"/><bgColor rgb="FF${b}"/></patternFill></fill></dxf>`).join('')}</dxfs></styleSheet>`;
const DXF = { high: 0, warn: 1, low: 2 };
const colName = i => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
const serial = s => Math.round((Date.UTC(...s.split('-').map((v, i) => i === 1 ? v - 1 : Number(v))) - Date.UTC(1899, 11, 30)) / 864e5);
// 글자 수로 줄 높이를 어림한다 (한글 한 자 = 폭 약 2)
const wide = s => [...s].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 1.9 : 1.05), 0);
const lines = (v, w) => String(v ?? '').split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(wide(l) / Math.max(4, w - 1.5))), 0);

function sheetXml(S) {
  const merged = {}; for (const m of S.merges || []) { const [a, b] = m.split(':'), p = x => { const k = x.match(/([A-Z]+)(\d+)/); return [[...k[1]].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1, Number(k[2])]; }, [c1, r1] = p(a), [c2, r2] = p(b); merged[c1 + ',' + r1] = { w: S.cols.slice(c1, c2 + 1).reduce((x, y) => x + y, 0), one: r1 === r2 }; }
  const rows = S.rows.map((row, i) => {
    const r = i + 1; let h = 1; const cells = (row || []).map((c, j) => { if (c === null || c === undefined) return ''; const o = typeof c === 'object' ? c : { v: c, s: 'cell' }, at = colName(j) + r, st = STYLE.indexOf(o.s || 'cell'), mg = merged[j + ',' + r]; if (st < 0) throw new Error('모르는 모양 ' + o.s);
      if (o.s !== 'title' && (!mg || mg.one)) h = Math.max(h, lines(o.v, mg ? mg.w : S.cols[j] || 10));
      if (o.s === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(o.v || '')) return `<c r="${at}" s="${st}">${o.f ? `<f>${xe(o.f)}</f>` : ''}<v>${serial(o.v)}</v></c>`; if (o.f) return `<c r="${at}" s="${st}"${typeof o.v === 'string' ? ' t="str"' : ''}><f>${xe(o.f)}</f>${o.v === undefined ? '' : `<v>${xe(o.v)}</v>`}</c>`;
      if (typeof o.v === 'number') return `<c r="${at}" s="${st}"><v>${o.v}</v></c>`; if (o.v === '' || o.v === undefined || o.v === null) return `<c r="${at}" s="${st}"/>`;
      return `<c r="${at}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${xe(o.v)}</t></is></c>`; }).join('');
    const big = (row || []).some(c => c && c.s === 'title'), ht = S.h?.[r] || (big ? 30 : Math.min(400, Math.max(18, h * 15 + 4))); return `<row r="${r}" ht="${ht}"${S.auto && r > (S.freeze || 0) ? '' : ' customHeight="1"'}>${cells}</row>`; // auto: 글을 고치면 엑셀이 줄 높이를 다시 맞춘다
  }).join('');
  const last = colName(Math.max(...S.rows.map(r => (r || []).length), 1) - 1) + S.rows.length;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0">${S.freeze ? `<pane ySplit="${S.freeze}" topLeftCell="A${S.freeze + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/>` : ''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${S.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData>${S.filter ? `<autoFilter ref="${S.filter}"/>` : ''}${S.merges?.length ? `<mergeCells count="${S.merges.length}">${S.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}${(S.cf || []).map((c, i) => `<conditionalFormatting sqref="${c.ref}"><cfRule type="expression" dxfId="${DXF[c.to]}" priority="${i + 1}"><formula>${xe(c.f)}</formula></cfRule></conditionalFormatting>`).join('')}${S.dv?.length ? `<dataValidations count="${S.dv.length}">${S.dv.map(d => `<dataValidation type="list" allowBlank="1" showErrorMessage="0" sqref="${d.ref}"><formula1>${d.from ? xe(d.from) : `"${xe(d.list.join(','))}"`}</formula1></dataValidation>`).join('')}</dataValidations>` : ''}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="${S.land ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;C&amp;P / &amp;N</oddFooter></headerFooter></worksheet>`;
}

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ c >>> 1 : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8; return (c ^ 0xFFFFFFFF) >>> 0; };
// 압축하지 않는 ZIP
function zip(files, when = new Date()) {
  const enc = new TextEncoder(), time = when.getHours() << 11 | when.getMinutes() << 5 | when.getSeconds() >> 1, date = when.getFullYear() - 1980 << 9 | when.getMonth() + 1 << 5 | when.getDate(), parts = [], dir = []; let at = 0;
  for (const [name, data] of files) { const n = enc.encode(name), b = typeof data === 'string' ? enc.encode(data) : data, c = crc(b), head = new DataView(new ArrayBuffer(30)), cd = new DataView(new ArrayBuffer(46));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, time, 2], [12, date, 2], [14, c, 4], [18, b.length, 4], [22, b.length, 4], [26, n.length, 2], [28, 0, 2]].forEach(([o, v, s]) => s === 4 ? head.setUint32(o, v, true) : head.setUint16(o, v, true));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, time, 2], [14, date, 2], [16, c, 4], [20, b.length, 4], [24, b.length, 4], [28, n.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, at, 4]].forEach(([o, v, s]) => s === 4 ? cd.setUint32(o, v, true) : cd.setUint16(o, v, true));
    parts.push(new Uint8Array(head.buffer), n, b); dir.push(new Uint8Array(cd.buffer), n); at += 30 + n.length + b.length; }
  const size = dir.reduce((s, x) => s + x.length, 0), end = new DataView(new ArrayBuffer(22)); [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, size, 4], [16, at, 4]].forEach(([o, v, s]) => s === 4 ? end.setUint32(o, v, true) : end.setUint16(o, v, true));
  const all = [...parts, ...dir, new Uint8Array(end.buffer)], out = new Uint8Array(all.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of all) { out.set(x, p); p += x.length; } return out;
}
const sheetName = s => s.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31);
function xlsx(sheets, meta = {}) {
  const ns = 'http://schemas.openxmlformats.org/', head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', names = sheets.map(s => sheetName(s.name)); if (new Set(names).size !== names.length) throw new Error('시트 이름이 겹침');
  const own = i => `'${xe(names[i]).replace(/'/g, "''")}'`, abs = r => r.replace(/([A-Z]+)(\d+)/g, (_, c, n) => '$' + c + '$' + n), calc = sheets.some(s => s.rows.some(r => (r || []).some(c => c?.f)));
  const titles = sheets.map((s, i) => (s.filter ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${own(i)}!${abs(s.filter)}</definedName>` : '') + (s.head ? `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">${own(i)}!$${s.head}:$${s.head}</definedName>` : '')).join('');
  return zip([
    ['[Content_Types].xml', `${head}<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${head}<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${ns}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="${ns}package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
    ['docProps/core.xml', `${head}<cp:coreProperties xmlns:cp="${ns}package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe(meta.title || '위험성평가')}</dc:title><dc:creator>${xe(meta.by || '')}</dc:creator></cp:coreProperties>`],
    ['xl/workbook.xml', `${head}<workbook xmlns="${ns}spreadsheetml/2006/main" xmlns:r="${ns}officeDocument/2006/relationships"><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="24000" windowHeight="12000"/></bookViews><sheets>${names.map((n, i) => `<sheet name="${xe(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${titles ? `<definedNames>${titles}</definedNames>` : ''}${calc ? '<calcPr calcId="191029" fullCalcOnLoad="1"/>' : ''}</workbook>`],
    ['xl/_rels/workbook.xml.rels', `${head}<Relationships xmlns="${ns}package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="${ns}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${ns}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES], ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ], meta.when);
}

return { STYLE, colName, serial, lines, zip, sheetName, xlsx };
})();
const $docs = (() => {
const { KIND, SPOT, METHOD, CRIT, STEPNAME, D, isMatrix, level, fixes, status, used, keepUntil, needRule, fineFrom, tbm, count, nobody } = $engine;
const { INFO, CERT, certOf, certRows, spending } = $cert;
// 인쇄할 서류를 HTML로 만든다. 모두 (S 전체 상태, a 이번 평가, X 자료) → 글자열


const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const nl = s => esc(s).replace(/\n/g, '<br>'), blank = (w = 90) => `<span class="ln" style="min-width:${w}px"></span>`, or = (v, w) => (String(v ?? '').trim() ? esc(v) : blank(w)), day = (s, w = 110) => D.ok(s) ? D.ko(s) : blank(w);
// 안전보건표지의 모양을 빌렸다: 금지 = 동그라미에 빗금, 경고 = 세모, 안내 = 네모
const SHAPE = { high: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.4" fill="#fff" stroke="#C8102E" stroke-width="2.600"/><path d="M3.700 3.700l8.600 8.600" stroke="#C8102E" stroke-width="2.600"/></svg>', mid: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.800L15 14H1z" fill="#F5CF00" stroke="#15191B" stroke-width="1.500" stroke-linejoin="round"/></svg>', low: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.800 1.800h12.400v12.400H1.800z" fill="#00714A"/><path d="M4.500 8.200l2.500 2.500 4.600-5.200" fill="none" stroke="#fff" stroke-width="1.800"/></svg>' };
const chip = L => L ? `<span class="lv ${L.band}">${SHAPE[L.band]}<b>${esc(L.t)}</b></span>` : '';
const title = t => `<h1>${esc(t)}</h1>`;
const ST4 = '<td class="st4">□ 찾기 □ 정하기<br>□ 대책 □ 확인</td>'; // 근로자가 참여하는 네 단계(고시 제6조제1항)
const sign3 = `<table class="appr"><tr><th rowspan="2">결재</th><th>담당</th><th>검토</th><th>승인</th></tr><tr><td></td><td></td><td></td></tr></table>`;
const groups = a => { const m = new Map(); for (const r of used(a)) { if (!m.has(r.unit)) m.set(r.unit, []); m.get(r.unit).push(r); } return [...m]; };
const term = a => D.ok(a.start) ? D.ko(a.start) + (D.ok(a.end) && a.end !== a.start ? ' ~ ' + D.ko(a.end) : '') : '';
const people = (a, role) => a.people.filter(p => (p.name || '').trim() && (!role || p.role === role));
const reflabel = r => { const m = r.match(/^(법|영|칙|기|취)(\d+)(?:의(\d+))?([①-⑳])?(?: ?(\S+호))?$/); if (!m) return r; const law = { 법: '법', 영: '시행령', 칙: '시행규칙', 기: '안전보건규칙', 취: '취업제한규칙' }[m[1]]; return `${law} 제${m[2]}조${m[3] ? '의' + m[3] : ''}${m[4] ? '제' + (m[4].charCodeAt(0) - 9311) + '항' : ''}${m[5] ? '제' + m[5] : ''}`; };

// 같은 법은 이름을 한 번만 적는다
const lawcell = r => { const m = new Map(); for (const [k] of r.law || []) { const t = reflabel(k), i = t.indexOf(' '), n = t.slice(0, i); m.set(n, [...(m.get(n) || []), t.slice(i + 1)]); } return [...m].map(([n, L]) => `<div>${esc(n)} ${L.map(x => `<span class="nb">${esc(x)}</span>`).join(', ')}</div>`).join(''); };
const meta = (S, a) => `<table class="meta"><tr><th>사업장</th><td>${or(S.co.name, 160)}</td><th>평가 종류</th><td>${KIND[a.kind].t}</td><th>실시일</th><td>${term(a) || blank(120)}</td></tr><tr><th>장소</th><td>${or(a.place, 160)}</td><th>평가 방법</th><td>${METHOD[a.method].t}</td><th>담당자</th><td>${or(a.mgr, 120)}</td></tr>${(a.joint || '').trim() ? `<tr><th>공동 평가</th><td colspan="5">${esc(a.joint)}</td></tr>` : ''}</table>`;
const src = t => `<p class="src">${t}</p>`;

function critTable(a) {
  const c = a.crit[a.method]; if (!isMatrix(a.method)) return `<table class="crit"><tr><th style="width:18%">판단</th><th>기준</th><th style="width:20%">처리</th></tr>${c.lv.map((x, i) => `<tr><td class="c"><b>${esc(x[0])}</b></td><td>${esc(x[1])}</td><td class="c">${(a.method === 'three' ? i === 2 : i === 0) ? '허용 가능' : '개선 필요'}</td></tr>`).join('')}</table>`;
  const cell = (f, g) => { const L = level(a, { f, g }); return `<td class="c m ${L.band}">${f * g}</td>`; };
  return `<table class="crit"><tr><th colspan="2">가능성</th><th colspan="2">중대성</th></tr>${Array.from({ length: Math.max(c.f.length, c.g.length) }, (_, i) => `<tr>${[c.f[i], c.g[i]].map(x => x ? `<td class="c" style="width:6%"><b>${x[0]}</b></td><td style="width:44%">${esc(x[1])}</td>` : '<td></td><td></td>').join('')}</tr>`).join('')}</table>
<table class="crit mx"><tr><th>가능성 \\ 중대성</th>${c.g.map(g => `<th>${g[0]}</th>`).join('')}</tr>${c.f.map(f => `<tr><th>${f[0]}</th>${c.g.map(g => cell(f[0], g[0])).join('')}</tr>`).join('')}</table><p>위험성 = 가능성 × 중대성. <b>${c.ok} 이하</b>를 허용 가능한 수준으로 정한다. 법령에서 정한 조치를 지키지 않은 요인은 점수와 관계없이 허용하지 않는다.</p>`;
}

// 고용노동부 지침(2024. 4. 15.)의 증빙 예시에 나오는 칸: 장소, 시간, 강사, 참석 인원과 총원
const TBMLINE = `<div class="tw"><span>장소 ${blank(104)}</span><span>시각 ${blank(42)} ~ ${blank(42)}</span><span>진행(강사) ${blank(76)}</span><span>참석 ${blank(26)}명 / 총원 ${blank(26)}명</span></div>`;
const tbmMonth = (S, L) => `<section class="tm${L.length < 24 ? ' avoid' : ''}"><h2>한 달 기록 <small>정기교육 시간 증빙</small></h2><table class="meta"><tr><th>사업장</th><td>${or(S.co.name, 160)}</td><th>부서나 공정</th><td style="width:36%"></td></tr></table><table class="sheet"><thead><tr><th style="width:16%">날짜</th><th style="width:17%">장소</th><th style="width:8%">시작</th><th style="width:8%">끝</th><th style="width:7%">분</th><th style="width:13%">진행(강사)</th><th style="width:11%">참석 / 총원</th><th>말한 위험</th></tr></thead><tbody>${L.map(([d, t]) => `<tr class="s4"><td class="c">${esc(d)}</td><td></td><td></td><td></td><td></td><td></td><td class="c">/</td><td class="sm">${esc(t)}</td></tr>`).join('')}<tr class="s4"><td colspan="4" class="c"><b>모두 더한 시간(분)</b></td><td></td><td colspan="2" class="c"><b>결원을 빼고 넣을 시간(분)</b></td><td></td></tr></tbody></table>${src('작업 전 안전점검회의는 현장교육에 들어가므로 정기교육 시간에 넣을 수 있습니다. 관리감독자처럼 강사 자격이 있는 사람이 진행하고 이 기록을 남기세요. 근거: 안전보건교육규정(고용노동부고시 제2025-77호) 제2조, 제3조의2, 제4조, 별표 1')}</section>`;
const DOC = {
  rule: { t: '위험성평가 실시규정', d: '평가의 목적, 역할, 시기, 참여, 공유, 보존을 정한 규정', law: '고시 제19조', land: false, f(S, a) {
    const co = or(S.co.name, 140), sh = (a.share.ways?.length ? a.share.ways : ['사업장 게시', '작업 전 안전점검회의 등 정기적인 회의']).map(esc).join(', ');
    const jo = (n, t, b) => `<section class="jo"><h2>제${n}조(${t})</h2>${b}</section>`, li = l => `<ol>${l.map(x => `<li>${x}</li>`).join('')}</ol>`;
    return `${title('위험성평가 실시규정')}<p class="who">${co}</p>
${jo(1, '목적', `<p>이 규정은 「산업안전보건법」 제36조에 따라 ${co}의 유해·위험 요인을 찾아내고 그 위험성을 허용 가능한 수준으로 줄이기 위하여, 위험성평가의 방법과 절차를 정하는 것을 목적으로 한다.</p>`)}
${jo(2, '방법', li(['위험성평가는 유해·위험 요인 파악, 위험성 결정, 개선대책 수립과 이행의 순서로 한다.', '평가하기 전에 작업표준, 물질안전보건자료, 재해사례 등 안전보건정보를 조사하여 활용한다.', `평가 방법: ${METHOD[a.method].t}. 판단 기준과 허용 가능한 수준은 별지와 같다.`, '법령에서 정한 조치를 지키지 않은 요인은 허용 가능한 수준으로 보지 않는다.', '개선대책은 위험을 없애거나 바꾸는 방법, 설비로 막는 방법, 작업 방법을 정하는 방법, 보호구를 쓰는 방법의 순서로 검토한다.', '개선한 뒤에는 허용 가능한 수준이 되었는지 확인하고, 되지 않았으면 추가 대책을 세워 이행한다.', '사고로 이어질 뻔한 일(아차사고)이 있으면 그 원인이 된 요인을 평가에 넣는다.']))}
${jo(3, '담당자와 책임자의 역할', `<table class="crit"><tr><th style="width:24%">맡은 사람</th><th>하는 일</th></tr><tr><td>총괄관리자<br>${or(a.lead, 90)}</td><td>위험성평가 전체를 총괄하고, 필요한 인력과 예산을 지원하며, 결과를 확인한다.</td></tr><tr><td>평가 담당자<br>${or(a.mgr, 90)}</td><td>일정을 세워 알리고, 안전보건정보를 조사하며, 평가 결과를 기록하고 보존한다.</td></tr><tr><td>관리감독자</td><td>맡은 작업의 유해·위험 요인을 파악하고 개선대책 이행에 참여한다.</td></tr><tr><td>안전관리자, 보건관리자 또는 안전보건관리담당자<br><small>(선임한 경우)</small></td><td>기술적인 사항에 관하여 총괄관리자를 보좌하고 관리감독자에게 지도·조언한다.</td></tr><tr><td>기계·설비를 잘 아는 사람</td><td>그 기계·설비와 관련된 평가에 참여한다.</td></tr><tr><td>근로자</td><td>자기 작업의 위험을 알리고, 위험성 결정, 개선대책 수립, 이행 뒤 확인에 참여한다.</td></tr></table>`)}
${jo(4, '평가 시기', li([`최초평가: ${KIND.first.d} 한다.`, '정기평가: 최초평가를 한 연도의 다음 연도부터 매년 1회 이상 한다. 기계·설비의 성능 저하, 지식과 경험의 변화, 지금 대책의 유효성을 고려한다.', `수시평가: 다음 사유가 있으면 관련 작업을 시작하기 전까지 한다.${SPOT.map((x, i) => `<div class="ga">${'가나다라마바'[i]}. ${esc(x)}</div>`).join('')}`, '사업장에서 중대재해가 발생하면 그 원인에 대하여 수시평가를 하고, 사업장 전체의 평가 결과가 유효한지 근로자와 함께 다시 확인한다.', '매월 1회 이상의 평가, 매주의 논의와 점검, 매 작업일의 공유를 모두 하는 상시평가를 하면 정기평가를 한 것으로 본다.']))}
${jo(5, '근로자와 근로자대표의 참여 방법', li(['해당 작업을 실제로 하는 근로자가 유해·위험 요인 파악, 위험성 결정, 개선대책 수립, 이행 뒤 확인에 참여한다.', '참여는 사업장 순회 점검의 방법으로 하고, 설문조사와 면담 등을 함께 할 수 있다. 순회 점검에 참여시킬 수 없는 특별한 사정이 있으면 설문조사, 면담 등의 방법으로 참여시킨다.', '최초평가를 할 때 근로자가 아직 없으면 관리감독자가 참여하고, 근로자가 작업을 시작하기 전에 결과를 알리고 의견을 듣는다.', '근로자대표가 요구하면 참여시키고, 일정·범위·방법을 근로자대표와 협의한다.', '위험성평가에 참여한 시간은 유급으로 한다.']))}
${jo(6, '근로자에 대한 공유 방법', li(['평가하기 전에는 실시 일정을, 평가한 뒤에는 파악한 유해·위험 요인, 위험성 수준 결정 결과, 개선대책 수립 내용과 이행 결과를 알린다.', `다음 방법 가운데 하나 이상으로 알린다: ${sh}.`, '새로 채용되거나 작업이 바뀌어 결과를 모르는 근로자에게는 작업을 시작하기 전에 알린다.', '중대재해로 이어질 수 있는 요인은 작업 전 안전점검회의 등에서 늘 알린다.']))}
${jo(7, '결과의 기록과 보존', li(['실시 시기와 담당자, 참여한 근로자와 근로자대표, 유해·위험 요인, 위험성 수준 결정 결과, 개선대책 수립 내용과 이행 결과를 기록한다.', '기록은 개선대책 수립을 마친 다음 날부터 3년간 보존한다. 전자문서로 보존할 수 있다.', `보관하는 곳: ${or(a.where, 160)}`]))}
${jo(8, '교육', '<p>위험성평가를 맡은 사람에게 평가 방법과 이 규정의 내용을 교육한다.</p>')}
<p class="end">부칙. 이 규정은 ${D.ok(a.start) ? D.ko(a.start) : blank(120)}부터 시행한다.</p>
<section class="jo avoid"><h2>별지. 위험성 판단 기준과 허용 가능한 수준</h2><p>평가 방법: ${METHOD[a.method].t}</p>${critTable(a)}</section>${src('근거: 고용노동부 고시 제2026-73호(2026. 11. 4. 시행) 제19조. 상시근로자 5명 미만 사업장(건설공사는 1억원 미만)은 작성을 생략할 수 있습니다.')}`; } },
  edu: { t: '위험성평가 교육 일지', d: '평가를 맡은 사람과 근로자를 교육한 기록', law: '고시 제18조', land: false, f(S, a) {
    const P = people(a), U = [...new Set(a.rows.filter(r => r.use !== false).map(r => r.unit))], n = Math.max(10, P.length), L = [
      ['위험성평가를 하는 까닭과 순서', '유해·위험 요인 파악, 위험성 결정, 개선대책 수립과 이행, 이행한 뒤 확인'], ['우리 사업장의 실시규정', '맡은 사람과 하는 일, 평가 시기, 결과를 알리고 보존하는 방법'], ['위험성을 정하는 방법', `${METHOD[a.method].t}의 판단 기준과 허용 가능한 수준`],
      ['이번에 평가하는 작업', U.length ? U.map(esc).join(', ') : blank(260)], ['근로자가 참여하는 방법', '순회 점검, 아차사고와 의견을 알리는 방법, 근로자대표의 참여'], ['평가 결과와 지킬 일', '정해진 위험성, 개선대책, 고치기 전까지 할 잠정 조치']];
    return `<div class="top">${title('위험성평가 교육 일지')}${sign3}</div><table class="big"><tr><th>사업장</th><td>${or(S.co.name, 200)}</td></tr><tr><th>교육한 날</th><td>${day(S.cert?.eduAll, 150)} &nbsp; ${blank(60)} 부터 ${blank(60)} 까지</td></tr><tr><th>장소</th><td></td></tr><tr><th>교육한 사람</th><td></td></tr><tr><th>교육받은 사람</th><td>□ 평가를 맡은 사람 &nbsp; □ 관리감독자 &nbsp; □ 근로자</td></tr></table>
<h3>교육한 내용</h3><table class="sheet"><thead><tr><th style="width:8%">확인</th><th style="width:28%">주제</th><th>내용</th></tr></thead><tbody>${L.map(([t, d]) => `<tr class="s2"><td class="c">□</td><td><b>${t}</b></td><td>${d}</td></tr>`).join('')}</tbody></table>
<h3>참석한 사람</h3><table class="sheet"><thead><tr><th style="width:6%">번호</th><th style="width:20%">구분</th><th style="width:20%">이름</th><th style="width:26%">소속·직책</th><th>서명</th></tr></thead><tbody>${Array.from({ length: n }, (_, i) => { const p = P[i]; return `<tr class="s3"><td class="c">${i + 1}</td><td class="c">${p ? esc(p.role) : ''}</td><td class="c">${p ? esc(p.name) : ''}</td><td class="c">${p ? esc(p.dept) : ''}</td><td></td></tr>`; }).join('')}</tbody></table>${src('근거: 고용노동부 고시 제2026-73호 제18조. 산업안전보건법 제29조제1항의 안전보건교육 시간으로 인정받으려면 시행규칙 제26조제2항(교육 방법)과 제3항(교육할 수 있는 사람)을 지켜야 합니다.')}`; } },
  info: { t: '안전보건정보 조사표', d: '평가하기 전에 챙겨 본 자료의 목록', law: '고시 제20조', land: false, f(S, a) {
    const on = new Set(a.info || []);
    return `<div class="top">${title('안전보건정보 조사표')}${sign3}</div>${meta(S, a)}<p>평가하기 전에 아래 자료가 있는지 찾아보고, 위험 요인을 파악하고 위험성을 정할 때 씁니다.</p><table class="sheet"><thead><tr><th style="width:6%">번호</th><th style="width:48%">조사할 정보</th><th style="width:12%">찾은 결과</th><th>자료 이름과 보관하는 곳</th></tr></thead><tbody>${INFO.map(([k, t], i) => `<tr class="t"><td class="c">${i + 1}</td><td>${esc(t)}</td><td class="c ox">${on.has(k) ? '<b>■ 있음</b><br>□ 없음' : '□ 있음<br>□ 없음'}</td><td></td></tr>`).join('')}</tbody></table>
<table class="big sm2"><tr><th>살펴본 자료</th><td>${(a.infoNote || '').trim() ? nl(a.infoNote) : '<br><br>'}</td></tr><tr><th>조사한 사람</th><td>${or(a.mgr, 160)}</td></tr></table>${src('근거: 고용노동부 고시 제2026-73호 제10조제2항(안전보건정보의 활용), 제20조(사전조사)')}`; } },
  notice: { t: '위험성평가 실시 일정 알림', d: '평가하기 전에 근로자에게 알리는 게시문', law: '시행규칙 제37조의3제1호', land: false, f(S, a) {
    const U = [...new Set(a.rows.filter(r => r.use !== false).map(r => r.unit))];
    return `${title('위험성평가를 합니다')}<p class="lead">일하다 다칠 수 있는 곳을 함께 찾아 고치려고 합니다. 작업을 가장 잘 아는 여러분의 의견이 필요합니다.</p>
<table class="big"><tr><th>실시 기간</th><td>${term(a) || blank(200)}</td></tr><tr><th>현장 순회 점검</th><td>${D.ok(a.tour?.date) ? D.ko(a.tour.date) : blank(200)}</td></tr><tr><th>살펴볼 작업</th><td>${U.length ? U.map(esc).join(', ') : blank(260)}</td></tr><tr><th>함께하는 방법</th><td>해당 작업을 하는 근로자는 순회 점검에 함께 참여합니다. 위험하다고 느낀 점, 사고가 날 뻔한 일은 언제든 담당자에게 알려 주세요.</td></tr><tr><th>담당자</th><td>${or(a.mgr, 160)}</td></tr><tr><th>평가 종류</th><td>${KIND[a.kind].t}${a.kind === 'spot' && a.why.length ? ` (${a.why.map(esc).join(', ')})` : ''}</td></tr></table>
<p class="end">${D.ok(a.notice?.date) ? D.ko(a.notice.date) : blank(120)}</p><p class="end nm">${or(S.co.name, 180)}</p>${a.notice?.ways?.length ? `<p class="src">알린 방법: ${a.notice.ways.map(esc).join(', ')}</p>` : ''}${src('근거: 산업안전보건법 제36조제4항, 같은 법 시행규칙 제37조의3제1호')}`; } },
  tour: { t: '현장 순회 점검지', d: '근로자와 현장을 돌며 적는 종이. 다 적은 뒤 프로그램에 옮깁니다', law: '시행규칙 제37조의2', land: true, f(S, a) {
    const m = new Map(); for (const r of a.rows) if (r.use !== false) { if (!m.has(r.unit)) m.set(r.unit, []); m.get(r.unit).push(r); }
    return `${title('현장 순회 점검지')}${meta(S, a)}<table class="meta sig"><tr><th>점검한 날</th><td>${D.ok(a.tour?.date) ? D.ko(a.tour.date) : ''}</td><th>함께 점검한 사람</th><td style="width:60%"></td></tr></table>${[...m].map(([u, R]) => `<table class="sheet tour"><thead><tr class="u"><th colspan="6">${esc(u)}</th></tr><tr><th style="width:4%">번호</th><th style="width:34%">유해·위험 요인</th><th style="width:12%">있음 / 없음</th><th style="width:21%">지금 하는 조치</th><th style="width:20%">작업하는 사람의 의견</th><th style="width:9%">위험성</th></tr></thead><tbody>${R.map((r, i) => `<tr><td class="c">${i + 1}</td><td>${esc(r.s)}</td><td class="c ox">□ 있음 &nbsp;□ 없음</td><td></td><td></td><td></td></tr>`).join('')}${[1, 2].map(() => '<tr class="e"><td></td><td><small>목록에 없는 위험</small></td><td></td><td></td><td></td><td></td></tr>').join('')}</tbody></table>`).join('') || '<p>작업을 고르면 점검지가 채워집니다.</p>'}
${src('근거: 산업안전보건법 시행규칙 제37조의2(사업장 순회 점검의 방법으로 근로자 참여)')}`; } },
  sheet: { t: '위험성평가표', d: '유해·위험 요인, 위험성, 개선대책을 한눈에 보는 본표', law: '법 제36조, 시행규칙 제37조', land: true, f(S, a) {
    const mx = isMatrix(a.method), lv = (L, on) => !on ? '' : mx ? `<td class="c">${L?.f ?? ''}</td><td class="c">${L?.g ?? ''}</td><td class="c">${chip(L)}</td>` : `<td class="c">${chip(L)}</td>`;
    const head = `<tr><th rowspan="2" style="width:3.800%">번호</th><th rowspan="2" style="width:21%">유해·위험 요인</th><th rowspan="2" style="width:12%">근거 법령</th><th rowspan="2" style="width:15%">현재 안전보건조치</th>${mx ? '<th colspan="3" style="width:11%">위험성 결정</th>' : '<th style="width:7%">위험성</th>'}<th rowspan="2">개선대책</th><th rowspan="2" style="width:6%">담당자</th><th rowspan="2" style="width:7%">예정일<br>완료일</th>${mx ? '<th colspan="3" style="width:11%">개선 뒤</th>' : '<th style="width:7%">개선 뒤<br>위험성</th>'}</tr>${mx ? `<tr>${['가능성', '중대성', '위험성'].map(x => `<th class="n">${x}</th>`).join('').repeat(2)}</tr>` : ''}`.replace(/ rowspan="2"/g, mx ? ' rowspan="2"' : '');
    if (a.method === 'ops') return ops(S, a);
    let n = 0; return `<div class="top">${title('위험성평가표')}${sign3}</div>${meta(S, a)}${groups(a).map(([u, R]) => `<table class="sheet"><thead><tr class="u"><th colspan="${mx ? 13 : 9}">${esc(u)}</th></tr>${head}</thead><tbody>${R.map(r => { const L = level(a, r), X = fixes(r), A = X.length && X.every(x => D.ok(x.done)) ? level(a, r, true) : null; n++;
      return `<tr><td class="c">${n}</td><td><b class="ty">${esc(r.type)}</b> ${r.step ? `<small>[${esc(r.step)}]</small> ` : ''}${esc(r.s)}</td><td class="sm">${lawcell(r)}${r.legal === 'n' ? '<div class="no">법 조치 미흡</div>' : ''}</td><td>${r.now.map(x => `<div class="li">· ${esc(x)}</div>`).join('') || '<span class="g">없음</span>'}</td>${lv(L, true)}<td>${X.map(x => `<div class="li">· ${x.k ? `<small>[${esc(x.k)}]</small> ` : ''}${esc(x.t)}</div>`).join('') || (L?.ok ? '<span class="g">지금 상태 유지</span>' : '')}${r.temp ? `<div class="tmp">잠정 조치: ${esc(r.temp)}</div>` : ''}</td><td class="c">${[...new Set(X.map(x => x.who).filter(Boolean))].map(esc).join('<br>')}</td><td class="c sm">${X.map(x => `<div>${D.ok(x.due) ? x.due.slice(2).replace(/-/g, '.') : ''}${D.ok(x.done) ? `<br><b>${x.done.slice(2).replace(/-/g, '.')}</b>` : ''}</div>`).join('')}</td>${A ? lv(A, true) : mx ? '<td></td><td></td><td></td>' : '<td></td>'}</tr>`; }).join('')}</tbody></table>`).join('') || '<p>해당하는 위험요인을 정하면 표가 채워집니다.</p>'}
<div class="avoid"><h3>위험성 판단 기준</h3>${critTable(a)}</div>${src('근거: 산업안전보건법 제36조, 시행규칙 제37조, 고용노동부 고시 제2026-73호. 법 = 산업안전보건법, 안전보건규칙 = 산업안전보건기준에 관한 규칙')}`; } },
  sign: { t: '참여자 서명부', d: '참여한 근로자와 근로자대표의 기록', law: '시행규칙 제37조의4제1항제2호', land: false, f(S, a) {
    const P = people(a), name = u => a.rows.find(r => r.u === u)?.unit || '', pad = Math.max(0, 10 - P.length);
    return `<div class="top">${title('위험성평가 참여자 서명부')}${sign3}</div>${meta(S, a)}<table class="sheet"><thead><tr><th style="width:5%">번호</th><th style="width:12%">구분</th><th style="width:12%">이름</th><th style="width:14%">소속·직책</th><th>맡은 작업</th><th style="width:18%">참여한 단계</th><th style="width:15%">서명</th></tr></thead><tbody>${P.map((p, i) => `<tr class="s"><td class="c">${i + 1}</td><td class="c">${esc(p.role)}</td><td class="c">${esc(p.name)}</td><td class="c">${esc(p.dept)}</td><td>${(p.works || []).map(name).filter(Boolean).map(esc).join(', ') || (p.role === '근로자' ? '전체 작업' : '')}</td>${ST4}<td></td></tr>`).join('')}${Array.from({ length: pad }, (_, i) => `<tr class="s"><td class="c">${P.length + i + 1}</td><td></td><td></td><td></td><td></td>${ST4}<td></td></tr>`).join('')}</tbody></table>
<table class="big sm2"><tr><th>순회 점검</th><td>${nobody(a) ? '최초평가 때 근로자가 없어 관리감독자가 참여함. 근로자가 작업을 시작하기 전에 결과를 알리고 의견을 들음' : D.ok(a.tour?.date) ? D.ko(a.tour.date) + ' 해당 작업을 하는 근로자와 함께 점검함' : (a.tour?.skip || '').trim() ? `특별한 사정: ${nl(a.tour.skip)}<br>대신 쓴 방법: ${(a.tour.ways || []).map(esc).join(', ')}` : blank(260)}</td></tr><tr><th>근로자대표</th><td>${a.rep === 'yes' ? `참여를 요구함. 협의한 일정·범위·방법: ${or(a.repNote, 240)}` : a.rep === 'no' ? '참여를 요구하지 않음' : blank(260)}</td></tr><tr><th>아차사고</th><td>${(a.near || '').trim() ? nl(a.near) : '없음 / 있음(내용): ' + blank(220)}</td></tr></table>${src('참여한 단계는 위험 찾기, 위험성 정하기, 개선대책 세우기, 고친 뒤 확인하기입니다. 참여한 곳에 표시합니다. 근거: 산업안전보건법 제36조제2항·제3항, 시행규칙 제37조의2·제37조의4, 고시 제6조')}`; } },
  fix: { t: '개선대책 이행 확인서', d: '누가 언제 고쳤고 위험이 얼마나 줄었는지 확인', law: '고시 제12조제3항', land: true, f(S, a) {
    const R = used(a).filter(r => fixes(r).length); let n = 0;
    return `<div class="top">${title('개선대책 이행 확인서')}${sign3}</div>${meta(S, a)}<table class="sheet"><thead><tr><th style="width:4%">번호</th><th style="width:25%">유해·위험 요인</th><th style="width:8%">개선 전</th><th>개선대책</th><th style="width:8%">담당자</th><th style="width:9%">예정일</th><th style="width:9%">완료일</th><th style="width:8%">개선 뒤</th><th style="width:10%">근로자 확인</th></tr></thead><tbody>${R.map(r => fixes(r).map((x, i, X) => { n++; return `<tr>${i ? '' : `<td class="c" rowspan="${X.length}">${esc(String(used(a).indexOf(r) + 1))}</td><td rowspan="${X.length}"><small>${esc(r.unit)}</small><br>${esc(r.s)}</td><td class="c" rowspan="${X.length}">${chip(level(a, r))}</td>`}<td>${x.k ? `<small>[${esc(x.k)}]</small> ` : ''}${esc(x.t)}</td><td class="c">${esc(x.who)}</td><td class="c">${esc(x.due)}</td><td class="c">${esc(x.done)}</td>${i ? '' : `<td class="c" rowspan="${X.length}">${chip(X.every(y => D.ok(y.done)) ? level(a, r, true) : null)}</td><td rowspan="${X.length}"></td>`}</tr>`; }).join('')).join('') || '<tr><td colspan="9" class="c">개선대책이 없습니다</td></tr>'}</tbody></table>${src('근거: 고용노동부 고시 제2026-73호 제12조제3항. 개선 뒤에도 허용 가능한 수준이 아니면 될 때까지 추가 대책을 세웁니다.')}`; } },
  photo: { t: '개선 전후 사진', d: '고친 곳의 전과 뒤 사진을 붙이는 종이', law: '', land: false, f(S, a) {
    const R = used(a).filter(r => fixes(r).length);
    return `${title('개선 전후 사진')}${meta(S, a)}${(R.length ? R : [null]).map(r => `<table class="photo avoid"><tr><td colspan="2">${r ? `<small>${esc(r.unit)}</small> ${esc(r.s)}<br><b>${fixes(r).map(x => esc(x.t)).join(', ')}</b>` : '유해·위험 요인: '}</td></tr><tr><th>개선 전</th><th>개선 뒤</th></tr><tr class="ph"><td></td><td></td></tr><tr><td>찍은 날: </td><td>찍은 날: ${r && fixes(r).every(x => D.ok(x.done)) ? D.ko(fixes(r).at(-1).done) : ''}</td></tr></table>`).join('')}`; } },
  share: { t: '위험성평가 결과 알림', d: '파악한 요인, 결정 결과, 개선대책과 이행 결과를 알리는 게시문', law: '시행규칙 제37조의3제2호', land: false, f(S, a) {
    const hi = used(a).filter(r => level(a, r)?.band === 'high');
    return `${title('위험성평가 결과를 알립니다')}${meta(S, a)}${hi.length ? `<div class="hot"><b>특히 조심할 위험</b><ul>${hi.slice(0, 8).map(r => `<li>${esc(r.s)}${r.temp ? ` <b>(고치기 전까지: ${esc(r.temp)})</b>` : ''}</li>`).join('')}</ul></div>` : ''}${groups(a).map(([u, R]) => `<table class="sheet"><thead><tr class="u"><th colspan="4">${esc(u)}</th></tr><tr><th style="width:38%">유해·위험 요인</th><th style="width:12%">위험성</th><th>지키거나 고칠 일</th><th style="width:17%">이행 결과</th></tr></thead><tbody>${R.map(r => { const X = fixes(r), st = status(a, r); return `<tr><td>${esc(r.s)}</td><td class="c">${chip(level(a, r))}</td><td>${(X.length ? X.map(x => x.t) : r.now).map(x => `<div class="li">· ${esc(x)}</div>`).join('')}</td><td class="c">${!X.length ? '지금 상태 유지' : st === 'done' ? `개선 끝 ${chip(level(a, r, true))}` : X.map(x => D.ok(x.done) ? `<div>${D.ko(x.done)} 끝</div>` : D.ok(x.due) ? `<div>${D.ko(x.due)}까지</div>` : '').join('')}</td></tr>`; }).join('')}</tbody></table>`).join('') || '<p>평가를 마치면 결과가 채워집니다.</p>'}
<p>다른 위험을 보았거나 의견이 있으면 담당자(${or(a.mgr, 100)})에게 알려 주세요.</p><p class="end">${D.ok(a.share?.date) ? D.ko(a.share.date) : blank(120)}</p><p class="end nm">${or(S.co.name, 180)}</p>${a.share?.ways?.length ? `<p class="src">알린 방법: ${a.share.ways.map(esc).join(', ')}</p>` : ''}${src('근거: 산업안전보건법 제36조제4항, 시행규칙 제37조의3제2호. 새로 들어오거나 작업이 바뀐 사람에게는 작업을 시작하기 전에 알려야 합니다(고시 제17조제2항).')}`; } },
  tbm: { t: '작업 전 안전점검회의 일지', d: '평가에서 나온 위험을 날마다 세 가지씩 나누는 한 달 일지와 정기교육 시간 기록', law: '고시 제16조제1항제3호, 안전보건교육규정 제4조', land: false, f(S, a, X, o = {}) {
    const L = tbm(a, D.ok(o.from) ? o.from : a.start, o.days || 22, 3, o.sat);
    return L.length ? L.map(d => `<section class="tbm avoid"><div class="tb"><b>${D.ko(d.date)} (${D.wd(d.date)})</b><span>${esc(S.co.name)} 작업 전 안전점검회의</span></div>${TBMLINE}<table class="sheet"><tr><th style="width:45%">오늘 조심할 위험</th><th>지킬 일</th></tr>${d.rows.map(r => `<tr><td>${esc(r.s)}</td><td>${[...r.now.slice(0, 2), ...fixes(r).filter(x => D.ok(x.done)).map(x => x.t).slice(0, 1), ...(r.temp ? [r.temp] : [])].map(x => `<div class="li">· ${esc(x)}</div>`).join('')}</td></tr>`).join('')}<tr class="op"><td colspan="2">근로자 제안과 의견: </td></tr></table><div class="names">참석: ${Array.from({ length: 10 }, () => blank(58)).join(' ')}</div></section>`).join('') + tbmMonth(S, L.map(d => [`${D.ko(d.date)} (${D.wd(d.date)})`, [...new Set(d.rows.map(r => r.type))].join(', ')])) : `${title('작업 전 안전점검회의 일지')}<p>위험성을 정한 요인이 있으면 날짜마다 세 가지씩 채워집니다.</p>`; } },
  always: { t: '상시평가 월·주 기록', d: '매월 평가하고 매주 점검하는 방식을 쓸 때 적는 기록', law: '고시 제16조', land: false, f(S, a, X, o = {}) {
    const m = (D.ok(o.from) ? o.from : D.ok(a.start) ? a.start : '').slice(0, 7), [y, mo] = m.split('-').map(Number);
    return `<div class="top">${title('상시평가 기록' + (m ? ` (${y}년 ${mo}월)` : ''))}${sign3}</div><h3>이달의 평가 (매월 1회 이상, 해당 작업을 하는 근로자 참여)</h3><table class="sheet"><thead><tr><th style="width:12%">날짜</th><th style="width:28%">새로 찾은 유해·위험 요인</th><th style="width:10%">위험성</th><th>개선대책</th><th style="width:11%">담당·기한</th><th style="width:16%">참여 근로자</th></tr></thead><tbody>${'<tr class="t"><td></td><td></td><td></td><td></td><td></td><td></td></tr>'.repeat(5)}</tbody></table><h3>주마다 논의와 이행 점검 (안전보건관리책임자, 관리감독자 등)</h3><table class="sheet"><thead><tr><th style="width:10%">주</th><th style="width:14%">날짜</th><th>논의한 내용과 이행 상황</th><th style="width:26%">참석자</th></tr></thead><tbody>${[1, 2, 3, 4, 5].map(i => `<tr class="t"><td class="c">${i}주</td><td></td><td></td><td></td></tr>`).join('')}</tbody></table><h3>날마다 공유 (작업 전 안전점검회의 등)</h3><table class="sheet days"><tr>${Array.from({ length: 16 }, (_, i) => `<td>${i + 1}</td>`).join('')}</tr><tr>${Array.from({ length: 16 }, () => '<td class="bx"></td>').join('')}</tr><tr>${Array.from({ length: 16 }, (_, i) => `<td>${i + 17 <= 31 ? i + 17 : ''}</td>`).join('')}</tr><tr>${Array.from({ length: 16 }, () => '<td class="bx"></td>').join('')}</tr></table>${src('근거: 고용노동부 고시 제2026-73호 제16조. 최초평가를 한 뒤 매월·매주·매 작업일의 일을 모두 하면 제1호(매월 평가)를 정기평가로 봅니다. 새로운 위험이 생기면 수시평가를 따로 합니다.')}`; } },
  along: { t: '작업별로 함께 챙길 일', d: '작업 시작 전 점검, 특별교육, 자격, 작업계획서를 법령 별표에서 뽑은 표', law: '안전보건규칙 별표 2·3·4, 시행규칙 별표 5, 취업제한규칙 별표 1', land: false, f(S, a, X) {
    const ids = [...new Set(a.rows.filter(r => r.use !== false).map(r => r.u))].filter(u => X.link[u]), name = { pre: '작업 시작 전 점검', edu: '특별교육', lic: '자격·면허·경험', plan: '작업계획서에 넣을 내용', boss: '관리감독자가 할 일' }, from = { pre: '안전보건규칙 별표 3', edu: '시행규칙 별표 5 제1호라목', lic: '취업제한규칙 별표 1', plan: '안전보건규칙 별표 4', boss: '안전보건규칙 별표 2' };
    return `${title('작업별로 함께 챙길 일')}${ids.map(u => { const K = X.link[u], T = Object.keys(name).filter(k => K[k]?.length); return `<section class="al"><h2>${esc(X.units.find(x => x.id === u).name)}</h2>${T.map(k => `<h3>${name[k]} <small>${from[k]}</small></h3>${K[k].map(n => { const row = X.tab[k][n]; return `<div class="rowx avoid"><p class="wh">${esc(row[0])}</p>${row.slice(1).filter(Boolean).map(c => c.split(' / ').map(x => `<p class="it">${k === 'pre' ? '□ ' : ''}${esc(x.replace(/^○\s*/, ''))}</p>`).join('')).join('')}</div>`; }).join('')}`).join('') || '<p>별표에 따로 정한 내용이 없습니다.</p>'}</section>`; }).join('') || '<p>작업을 고르면 채워집니다.</p>'}${src('별표의 대상 조건(예: 5대 이상 보유, 높이 2미터 이상)에 우리 사업장이 해당하는지 확인하고 쓰세요.')}`; } },
  reward: { t: '신고포상금 대상 점검표', d: '신고하면 포상금이 나오는 위반 42가지를 고른 작업부터 확인하는 표', law: '안전일터 포상금 고시안(2027. 1. 28. 시행 예정)', land: false, f(S, a, X) {
    const W = new Set(a.rows.filter(r => r.use !== false).map(r => r.u)), all = X.reward.rows.map((r, i) => ({ ...r, n: i + 1 })), mine = all.filter(r => r.w.some(u => W.has(u))), rest = all.filter(r => !mine.includes(r));
    const tb = (t, R) => R.length ? `<table class="sheet rw"><thead><tr class="u"><th colspan="8">${t} <small>${R.length}가지</small></th></tr><tr><th style="width:5.500%">번호</th><th style="width:41%">지키고 있는지 확인할 것</th><th style="width:16%">지켜야 할 조문</th><th style="width:7%">포상금<br>(만원)</th><th class="n" style="width:5%">지킴</th><th class="n" style="width:5.500%">고칠 것</th><th class="n" style="width:5%">해당<br>없음</th><th>고칠 일과 날짜</th></tr></thead><tbody>${R.map(r => `<tr><td class="c">${r.n}</td><td><b class="ty">${esc(r.g)}</b> ${r.me ? `<small>[근로자가 지킬 것${r.late ? ', ' + r.late + '부터' : ''}]</small> ` : ''}${esc(r.q)}</td><td class="sm">${lawcell(r)}</td><td class="c">${r.a}</td>${'<td class="c ox">□</td>'.repeat(3)}<td></td></tr>`).join('')}</tbody></table>` : '';
    return `${title('신고포상금 대상 점검표')}<table class="meta"><tr><th>사업장</th><td>${or(S.co.name, 160)}</td><th>점검한 날</th><td style="width:20%"></td><th>점검한 사람</th><td style="width:20%"></td></tr></table><p>${esc(X.reward.from)} 이후의 위반을 신고한 사람은 심사를 거쳐 정부에서 포상금을 받습니다. 지키지 않은 곳을 찾으면 그날 고치고, 바로 고칠 수 없으면 그 작업을 멈추거나 사람이 들어가지 못하게 막습니다. 찾은 것은 위험성평가표에 옮기고 고치기 전과 뒤의 사진을 남깁니다.</p>${mine.length ? tb('고른 작업과 관련된 신고 대상', mine) + tb('그 밖의 신고 대상', rest) : tb('신고 대상', all)}${src(`근거: 고용노동부 「${esc(X.reward.t)}」(${esc(X.reward.on)}). 의견을 ${esc(X.reward.until)}까지 받고 있어 확정되면서 바뀔 수 있습니다. 근로자가 신고했다는 이유로 해고하거나 불리하게 대우해서는 안 됩니다(법 제157조제3항).`)}`; } },
  law: { t: '근거 조문 모음', d: '평가표에 나온 법 조문의 원문', law: '', land: false, f(S, a, X) {
    const seen = [...new Set(used(a).flatMap(r => (r.law || []).map(l => l[0].match(/^[^①-⑳ ]+/)[0])))], ord = { 법: 0, 영: 1, 칙: 2, 기: 3, 취: 4 }, num = s => { const m = s.match(/(\d+)(?:의(\d+))?/); return m[1] * 100 + Number(m[2] || 0); };
    return `${title('근거 조문 모음')}${src(esc(X.basis))}${seen.filter(k => X.law[k]).sort((x, y) => ord[x[0]] - ord[y[0]] || num(x) - num(y)).map(k => `<section class="lawx"><h3>${esc(reflabel(k))} (${esc(X.law[k].t)})</h3>${X.law[k].n.map(([lv, mk, t]) => `<p class="l${lv}">${mk ? esc(mk) + ' ' : ''}${esc(t)}</p>`).join('')}</section>`).join('') || '<p>평가표를 채우면 조문이 모입니다.</p>'}`; } },
  plan: { t: '안전보건 방침과 연간 계획', d: '방침, 목표, 맡은 사람, 교육, 예산을 한데 적은 계획', law: '고시 별표(인정심사 기준)', land: false, f(S, a) {
    const c = S.cert, y = (a.start || '').slice(0, 4), G = (c.goals || []).filter(g => g.trim()), B = spending(c), who = r => people(a, r).map(p => esc(p.name)).join(', ') || blank(140), won = n => n ? n.toLocaleString('ko-KR') : '', sum = k => won(B.reduce((n, b) => n + b[k], 0)), h = t => `<h2>${t}</h2>`;
    return `<div class="top">${title(`${y ? y + '년 ' : ''}안전보건 방침과 계획`)}${sign3}</div>${h('1. 방침')}<div class="pol">${c.policy.trim() ? nl(c.policy) : '<br><br><br><br>'}</div>${h('2. 올해 목표')}<table class="sheet"><tbody>${Array.from({ length: Math.max(3, G.length) }, (_, i) => `<tr class="s"><td class="c" style="width:6%">${i + 1}</td><td>${esc(G[i] || '')}</td></tr>`).join('')}</tbody></table>
${h('3. 맡은 사람과 하는 일')}<table class="sheet"><thead><tr><th style="width:20%">구분</th><th style="width:28%">이름</th><th>하는 일</th></tr></thead><tbody><tr class="s"><td class="c">총괄관리자</td><td class="c">${or(a.lead, 140)}</td><td>위험성평가를 총괄하고 사람과 예산을 지원하며 결과를 확인한다.</td></tr><tr class="s"><td class="c">평가 담당자</td><td class="c">${or(a.mgr, 140)}</td><td>일정을 알리고 안전보건정보를 조사하며 결과를 기록하고 보존한다.</td></tr><tr class="s"><td class="c">관리감독자</td><td class="c">${who('관리감독자')}</td><td>맡은 작업의 유해·위험 요인을 파악하고 개선대책 이행에 참여한다.</td></tr><tr class="s"><td class="c">근로자</td><td class="c">${who('근로자')}</td><td>위험 요인 파악부터 이행한 뒤의 확인까지 모든 단계에 참여한다.</td></tr></tbody></table>
<div class="avoid">${h('4. 교육')}<table class="sheet"><thead><tr><th>교육</th><th style="width:24%">계획한 날</th><th style="width:24%">마친 날</th></tr></thead><tbody>${[['사업주 교육', c.eduOwner], ['평가 담당자 교육', c.eduMgr], ['위험성평가를 포함한 근로자 안전보건교육', c.eduAll]].map(([t, d]) => `<tr class="s"><td>${t}</td><td></td><td class="c">${D.ok(d) ? D.ko(d) : ''}</td></tr>`).join('')}</tbody></table></div>
<div class="avoid">${h('5. 예산')}<table class="sheet"><thead><tr><th>항목</th><th style="width:20%">편성한 금액(만원)</th><th style="width:20%">쓴 금액(만원)</th><th style="width:24%">비고</th></tr></thead><tbody>${Array.from({ length: Math.max(5, B.length) }, (_, i) => `<tr class="s"><td>${esc(B[i]?.t || '')}</td><td class="c">${won(B[i]?.plan)}</td><td class="c">${won(B[i]?.used)}</td><td></td></tr>`).join('')}<tr class="s"><td class="c"><b>합계</b></td><td class="c"><b>${sum('plan')}</b></td><td class="c"><b>${sum('used')}</b></td><td></td></tr></tbody></table></div>
<div class="avoid"><p class="end">${blank(56)}년 ${blank(34)}월 ${blank(34)}일</p><p class="end nm">${or(S.co.name, 180)}</p><p class="end sg">대표 ${or(S.co.ceo, 90)} &nbsp; (서명)</p></div>${src('고용노동부 고시 제2026-73호 별표의 심사 기준 가운데 방침과 목표 수립, 조직 구성, 교육, 예산 편성과 집행에 맞춰 만든 서식입니다.')}`; } },
  cert: { t: '인정심사 준비표', d: '인정심사 기준마다 적은 것과 채울 것을 보는 표', law: '고시 별표', land: false, f(S, a, X, o = {}) {
    const R = certRows(S, a, o.today || (D.ok(a.end) ? a.end : a.start)), ext = { teach: '공단이 발급한 교육 확인서', budget: '영수증, 거래명세서', acc: '재해가 있었다면 수시평가 기록' };
    return `<div class="top">${title('위험성평가 인정심사 준비표')}${sign3}</div>${meta(S, a)}<p>심사 기준 ${R.length}개 가운데 <b>${R.filter(r => r.ok).length}개</b>의 기록이 있습니다.</p><table class="sheet cert"><thead><tr><th style="width:43%">심사 기준</th><th style="width:6%">배점</th><th>기록</th><th style="width:23%">보여 줄 서류</th></tr></thead><tbody>${CERT.map(g => `<tr class="u"><th colspan="4">${esc(g.t)} <small>100점, 종합점수에 ${g.w}% 반영</small></th></tr>${R.filter(r => r.area === g.t).map(r => `<tr><td>${esc(r.t)}</td><td class="c">${r.pt}</td><td>${r.ok ? `<span class="lv low">${SHAPE.low}<b>${r.k === 'acc' && S.cert.acc === 'n' ? '산업재해 없음' : '있음'}</b></span>` : r.miss.map(m => `<div class="li">□ ${esc(m.m)}</div>`).join('')}</td><td class="sm">${[...r.docs.map(k => DOC[k].t), ext[r.k]].filter(Boolean).map(t => `<div>${esc(t)}</div>`).join('')}</td></tr>`).join('')}`).join('')}</tbody></table>
<p>인정 기준: 네 영역이 저마다 70점 이상이고 종합점수가 90점 이상. 산업재해가 났는데 수시평가를 하지 않았거나 알맞은 개선대책을 이행하지 않았으면 5점을 깎습니다.</p>${src('근거: 고용노동부 고시 제2026-73호 제25조, 별표(2027. 1. 1.부터 신청하는 경우에 적용). 이 표는 기록이 있는지만 봅니다. 점수와 인정 여부는 안전보건공단이 현장심사를 거쳐 정합니다.')}`; } },
  cover: { t: '표지와 보존 기한', d: '서류철 맨 앞에 두는 표지', law: '시행규칙 제37조의4제2항', land: false, f(S, a, X, o = {}) {
    const c = count(a), till = keepUntil(a.planned), y = (a.start || '').slice(0, 4);
    return `<div class="cover"><p class="y">${y ? y + '년' : ''} ${KIND[a.kind].t}</p><h1>위험성평가</h1><table class="big"><tr><th>사업장</th><td>${or(S.co.name, 200)}</td></tr><tr><th>실시 시기</th><td>${term(a) || blank(200)}</td></tr><tr><th>총괄관리자</th><td>${or(a.lead, 160)}</td></tr><tr><th>담당자</th><td>${or(a.mgr, 160)}</td></tr><tr><th>참여 근로자</th><td>${people(a, '근로자').map(p => esc(p.name)).join(', ') || (nobody(a) ? '아직 없음 (관리감독자 ' + (people(a, '관리감독자').map(p => esc(p.name)).join(', ') || blank(90)) + ' 참여)' : blank(200))}</td></tr><tr><th>근로자대표</th><td>${people(a, '근로자대표').map(p => esc(p.name)).join(', ') || (a.rep === 'no' ? '참여를 요구하지 않음' : blank(160))}</td></tr><tr><th>결과</th><td>유해·위험 요인 ${c.use}개, 개선대책 ${c.fix}건(끝난 것 ${c.fixdone}건)</td></tr><tr><th>개선대책 수립을 마친 날</th><td>${day(a.planned, 160)}</td></tr><tr class="keep"><th>보존 기한</th><td>${till ? `<b>${D.ko(till)}까지</b>` : blank(160)}</td></tr><tr><th>보관하는 곳</th><td>${or(a.where, 200)}</td></tr></table><h3>들어 있는 서류</h3><ul class="toc">${(o.list || Object.keys(DOC).filter(k => k !== 'cover')).map(k => `<li>${esc(DOC[k].t)}</li>`).join('')}</ul>${src('근거: 산업안전보건법 시행규칙 제37조의4(3년간 보존), 고용노동부 고시 제2026-73호 제21조(개선대책 수립을 완료한 다음 날부터 기산)')}</div>`; } },
};
function ops(S, a) {
  return groups(a).map(([u, R], i) => `<section class="ops${i ? ' brk' : ''}"><div class="top">${title('핵심 요인 기술표')}${sign3}</div>${meta(S, a)}<p class="uname">${esc(u)}</p><table class="sheet"><thead><tr><th style="width:21%">어떤 위험이 있고 누가 어떻게 다치나</th><th style="width:12%">근거 법령</th><th style="width:18%">지금 하는 조치</th><th style="width:9%">충분한가</th><th>더 해야 할 조치</th><th style="width:7%">누가</th><th style="width:7.500%">언제까지</th><th style="width:7.500%">끝낸 날</th></tr></thead><tbody>${R.map(r => { const X = fixes(r); return `<tr><td><b class="ty">${esc(r.type)}</b> ${esc(r.s)}</td><td class="sm">${lawcell(r)}${r.legal === 'n' ? '<div class="no">법 조치 미흡</div>' : ''}</td><td>${r.now.map(x => `<div class="li">· ${esc(x)}</div>`).join('') || '<span class="g">없음</span>'}</td><td class="c">${chip(level(a, r))}</td><td>${X.map(x => `<div class="li">· ${esc(x.t)}</div>`).join('') || '<span class="g">지금 상태 유지</span>'}${r.temp ? `<div class="tmp">잠정 조치: ${esc(r.temp)}</div>` : ''}</td><td class="c">${[...new Set(X.map(x => x.who).filter(Boolean))].map(esc).join('<br>')}</td><td class="c sm">${X.map(x => esc(x.due)).join('<br>')}</td><td class="c sm">${X.map(x => esc(x.done)).join('<br>')}</td></tr>`; }).join('')}</tbody></table></section>`).join('') + src('근거: 고용노동부 고시 제2026-73호 제9조제4호(핵심 요인 기술법)') || title('핵심 요인 기술표');
}
const DOCS = Object.entries(DOC).map(([id, d]) => ({ id, t: d.t, d: d.d, law: d.law, land: d.land }));
// 가운뎃점이 줄 맨 앞에 오지 않게 앞 글자에 붙인다
const render = (id, S, a, X, o) => DOC[id].f(S, a, X, o).replace(/([가-힣A-Za-z0-9)])([··])(?=[가-힣A-Za-z0-9(])/g, '$1\u2060$2');
// 이 사업장에 필요한 서류인지: need 꼭 필요 · good 있으면 좋음 · skip 생략 가능
function needOf(id, S, a) { if (id === 'rule') return needRule(S.co) === false ? 'skip' : 'need'; if (['notice', 'sheet', 'sign', 'share'].includes(id)) return 'need'; if (id === 'fix') return used(a).some(r => fixes(r).length) ? 'need' : 'skip'; if (id === 'plan' || id === 'cert') return certOf(S.co).can === 'n' ? 'skip' : 'good'; return 'good'; }
const fineNote = co => { const d = fineFrom(co); return d ? `${D.ko(d)}부터 ${co.kind === 'con' ? (d < '2028' ? '공사금액 50억원 이상' : '공사금액 50억원 미만') : (d < '2028' ? '상시 50명 이상' : '상시 50명 미만')} 사업장에 과태료 규정이 적용됩니다` : ''; };

return { esc, SHAPE, chip, groups, critTable, DOCS, render, needOf, fineNote, reflabel };
})();
const $book = (() => {
const { KIND, METHOD, D, isMatrix, level, fixes, used, keepUntil } = $engine;
const { colName, lines } = $xlsx;
const { reflabel, DOCS } = $docs;
const { certOf, certRows } = $cert;
// 평가 한 건을 엑셀 시트 여덟 장으로 바꾼다 (인정을 신청할 수 없는 규모이면 인정심사 시트는 뺀다)




const c = (v, s = 'cell') => ({ v, s }), lvs = L => L ? c(isMatrix(L.m) ? L.v : L.t, { high: 'high', mid: 'warn', low: 'low' }[L.band]) : c('', 'mid'), dt = s => D.ok(s) ? c(s, 'date') : c('', 'mid');
// 엑셀은 한 줄의 높이가 409.5포인트를 넘지 못한다. 긴 조문은 항 사이에서 끊어 다음 줄로 넘긴다
const cut = (L, w, top = 25) => { const o = []; let n = top + 1; for (const t of L) { const k = lines(t, w); if (n + k > top) { o.push([]); n = 0; } o.at(-1).push(t); n += k; } return o.map(x => x.join('\n')); };
function sheets(S, a, X, today = '') {
  const mx = isMatrix(a.method), U = used(a), lv = (r, after) => { const L = level(a, r, after); return L ? { ...L, m: a.method } : null; };
  const info = n => [[c(`위험성평가표`, 'title')], [c(`사업장: ${S.co.name || ''}   |   ${KIND[a.kind].t}   |   실시일: ${a.start || ''}${a.end && a.end !== a.start ? ' ~ ' + a.end : ''}   |   담당자: ${a.mgr || ''}   |   평가 방법: ${METHOD[a.method].t}`, 'note')], []].slice(0, n);
  const H = ['번호', '작업', '재해 유형', '유해·위험 요인', '근거 법령', '현재 안전보건조치', ...(mx ? ['가능성', '중대성'] : []), '위험성', '허용 여부', '개선대책', '담당자', '예정일', '완료일', ...(mx ? ['개선 뒤 가능성', '개선 뒤 중대성'] : []), '개선 뒤 위험성'];
  const W = [6, 16, 11, 38, 24, 30, ...(mx ? [8, 8] : []), 10, 10, 40, 11, 12, 12, ...(mx ? [9, 9] : []), 10], rows = info(3); rows.push(H.map(h => c(h, 'head')));
  const at = h => H.indexOf(h);
  U.forEach((r, i) => { const L = lv(r), F = fixes(r), end = F.length && F.every(x => D.ok(x.done)), A = end ? lv(r, true) : null, n = rows.length + 1, max = k => F.map(x => x[k]).filter(D.ok).sort().at(-1) || '';
    const mul = (x, y, L) => L ? { ...lvs(L), v: L.v } : c('', 'mid');
    rows.push([c(i + 1, 'mid'), c(r.unit, 'bold'), c(r.type, 'mid'), c((r.step ? `[${r.step}] ` : '') + r.s), c([...(r.law || []).map(l => reflabel(l[0])), ...(r.legal === 'n' ? ['※ 법 조치 미흡'] : [])].join('\n')), c(r.now.map(x => '· ' + x).join('\n')), ...(mx ? [c(L?.f ?? '', 'mid'), c(L?.g ?? '', 'mid')] : []), mx ? mul(at('가능성'), at('중대성'), L) : lvs(L), c(L ? (L.ok ? '허용' : '개선 필요') : '', 'mid'), c([...F.map(x => `· ${x.k ? `[${x.k}] ` : ''}${x.t}`), ...(r.temp ? [`(잠정 조치) ${r.temp}`] : [])].join('\n')), c([...new Set(F.map(x => x.who).filter(Boolean))].join('\n'), 'mid'), dt(max('due')), end ? dt(max('done')) : c('', 'mid'), ...(mx ? [c(A?.f ?? '', 'mid'), c(A?.g ?? '', 'mid')] : []), lvs(A)]); void n; });
  if (!U.length) rows.push([c('해당하는 위험요인을 정한 뒤 다시 저장하세요', 'note')]);
  const main = { name: '위험성평가표', cols: W, rows, merges: [`A1:${colName(W.length - 1)}1`, `A2:${colName(W.length - 1)}2`], freeze: 4, head: 4, land: true, filter: U.length ? `A4:${colName(W.length - 1)}${4 + U.length}` : '', dv: U.length ? [{ ref: `${colName(at('허용 여부'))}5:${colName(at('허용 여부'))}${4 + U.length}`, list: ['허용', '개선 필요'] }] : [] };

  const fr = [[c('개선대책 관리대장', 'title')], [c('완료일과 상태를 적어 가며 관리하세요. 개선한 뒤에는 위험성이 허용 가능한 수준이 되었는지 근로자와 함께 확인합니다.', 'note')], [], ['번호', '작업', '유해·위험 요인', '위험성', '구분', '개선대책', '담당자', '예정일', '완료일', '상태', '비고'].map(h => c(h, 'head'))];
  U.forEach((r, i) => fixes(r).forEach(x => fr.push([c(i + 1, 'mid'), c(r.unit, 'bold'), c(r.s), lvs(lv(r)), c(x.k || '', 'mid'), c(x.t), c(x.who, 'mid'), dt(x.due), dt(x.done), c(D.ok(x.done) ? '끝남' : '예정', 'mid'), c('')]))); const fn = fr.length; for (let i = 0; i < 8; i++) fr.push(Array.from({ length: 11 }, () => c('')));
  const fix = { name: '개선대책 관리', cols: [6, 16, 38, 9, 9, 40, 11, 12, 12, 10, 18], rows: fr, merges: ['A1:K1', 'A2:K2'], freeze: 4, head: 4, land: true, filter: `A4:K${fr.length}`, dv: [{ ref: `J5:J${fr.length}`, list: ['예정', '진행 중', '끝남'] }, { ref: `E5:E${fr.length}`, list: ['제거', '공학', '관리', '보호구'] }] }; void fn;

  const P = a.people.filter(p => (p.name || '').trim()), nm = u => a.rows.find(r => r.u === u)?.unit, pr = [[c('참여자', 'title')], [c(`순회 점검: ${a.tour?.date || a.tour?.skip || ''}   |   일정 알린 날: ${a.notice?.date || ''}   |   결과 알린 날: ${a.share?.date || ''}   |   보존 기한: ${keepUntil(a.planned)}`, 'note')], [], ['번호', '구분', '이름', '소속·직책', '맡은 작업', '위험\n찾기', '위험성\n정하기', '대책\n세우기', '고친 뒤\n확인', '서명'].map(h => c(h, 'head'))];
  for (let i = 0; i < Math.max(12, P.length); i++) { const p = P[i]; pr.push([c(i + 1, 'mid'), c(p?.role || '', 'mid'), c(p?.name || '', 'mid'), c(p?.dept || '', 'mid'), c(p ? (p.works || []).map(nm).filter(Boolean).join(', ') || (p.role === '근로자' ? '전체 작업' : '') : ''), ...Array.from({ length: 4 }, () => c('', 'mid')), c('')]); }
  const people = { name: '참여자', cols: [6, 14, 14, 18, 34, 8, 8, 8, 8, 20], rows: pr, merges: ['A1:J1', 'A2:J2'], land: true, h: Object.fromEntries([[4, 32], ...Array.from({ length: Math.max(12, P.length) }, (_, i) => [i + 5, 28])]), dv: [{ ref: `B5:B${pr.length}`, list: ['근로자', '근로자대표', '관리감독자', '안전관리자', '보건관리자', '수급인', '사업주'] }, { ref: `F5:I${pr.length}`, list: ['○'] }] };

  const cr = a.crit[a.method], kr = [[c('판단 기준과 허용 가능한 수준', 'title')], [c(`평가 방법: ${METHOD[a.method].t}. 법령에서 정한 조치를 지키지 않은 요인은 점수와 관계없이 허용하지 않습니다.`, 'note')], []];
  if (mx) { kr.push([c('가능성', 'head'), c('기준', 'head')], ...cr.f.map(x => [c(x[0], 'mid'), c(x[1])]), [], [c('중대성', 'head'), c('기준', 'head')], ...cr.g.map(x => [c(x[0], 'mid'), c(x[1])]), [], [c('허용', 'head'), c(`가능성 × 중대성이 ${cr.ok} 이하`)]); } else kr.push([c('판단', 'head'), c('기준', 'head')], ...cr.lv.map(x => [c(x[0], 'mid'), c(x[1])]));
  const crit = { name: '판단 기준', cols: [14, 70], rows: kr, merges: ['A1:B1', 'A2:B2'] };

  const ids = [...new Set(U.map(r => r.u))], ck = [[c('작업 시작 전 점검', 'title')], [c('안전보건규칙 별표 3에서 고른 작업에 해당하는 줄입니다. 이상이 있으면 바로 고친 뒤 작업합니다.', 'note')], [], ['작업', '점검 내용', '월', '화', '수', '목', '금', '토'].map(h => c(h, 'head'))];
  for (const u of ids) for (const k of X.link[u]?.pre || []) for (const t of X.tab.pre[k].slice(1).join(' / ').split(' / ')) if (t.trim()) ck.push([c(X.units.find(x => x.id === u).name, 'bold'), c(t), ...Array.from({ length: 6 }, () => c('', 'mid'))]);
  const pre = ck.length > 4 ? { name: '작업 시작 전 점검', cols: [22, 60, 6, 6, 6, 6, 6, 6], rows: ck, merges: ['A1:H1', 'A2:H2'], freeze: 4, head: 4, dv: [{ ref: `C5:H${ck.length}`, list: ['O', 'X', '해당 없음'] }] } : null;

  const seen = [...new Set(U.flatMap(r => (r.law || []).map(l => l[0].match(/^[^①-⑳ ]+/)[0])))].filter(k => X.law[k]), lw = [[c('근거 조문', 'title')], [c(X.basis, 'note')], [], ['조문', '제목', '원문'].map(h => c(h, 'head')), ...seen.flatMap(k => cut(X.law[k].n.map(([l, m, t]) => ' '.repeat(l * 2) + (m ? m + ' ' : '') + t), 110).map((v, i) => [c(reflabel(k) + (i ? ' (이어서)' : ''), 'bold'), c(X.law[k].t), c(v)]))];
  const law = { name: '근거 조문', cols: [22, 26, 110], rows: lw, merges: ['A1:C1', 'A2:C2'], freeze: 4, head: 4, land: true };
  const R = !S.cert || certOf(S.co).can === 'n' ? [] : certRows(S, a, today || a.end || a.start), dn = Object.fromEntries(DOCS.map(d => [d.id, d.t])), ce = [[c('인정심사 준비', 'title')], [c('고용노동부 고시 제2026-73호 별표(2027. 1. 1.부터 신청하는 경우에 적용)의 심사 기준과 배점입니다. 기록이 있는지만 봅니다. 점수와 인정 여부는 안전보건공단이 정합니다.', 'note')], [], ['영역', '심사 기준', '배점', '기록', '채울 것', '보여 줄 서류', '메모'].map(h => c(h, 'head')), ...R.map(r => [c(r.area, 'bold'), c(r.t), c(r.pt, 'mid'), c(r.ok ? '있음' : '채울 것', 'mid'), c(r.miss.map(m => '· ' + m.m).join('\n')), c(r.docs.map(k => dn[k]).join('\n')), c('')])];
  const cert = R.length ? { name: '인정심사 준비', cols: [26, 46, 8, 11, 48, 30, 24], rows: ce, merges: ['A1:G1', 'A2:G2'], freeze: 4, head: 4, land: true, filter: `A4:G${ce.length}`, dv: [{ ref: `D5:D${ce.length}`, list: ['있음', '채울 것'] }] } : null;
  const own = new Set(a.rows.filter(r => r.use !== false).map(r => r.u)), rr = X.reward.rows.map((r, i) => ({ ...r, n: i + 1, on: r.w.some(u => own.has(u)) })).sort((x, y) => y.on - x.on || x.n - y.n), rw = [[c('신고포상금 대상 점검표', 'title')], [c(`고용노동부 고시안(${X.reward.on})의 신고 대상 ${rr.length}가지입니다. ${X.reward.from} 이후의 위반부터 해당하고, 확정되면서 바뀔 수 있습니다. 포상금은 신고한 사람이 정부에서 받는 돈입니다.`, 'note')], [], ['번호', '고른 작업', '재해 종류', '지키고 있는지 확인할 것', '지켜야 할 조문', '포상금(만원)', '결과', '고칠 일, 맡은 사람, 날짜'].map(h => c(h, 'head')), ...rr.map(r => [c(r.n, 'mid'), c(r.on ? '관련' : '', 'mid'), c(r.g, 'mid'), c((r.me ? `(근로자가 지킬 것${r.late ? ', ' + r.late + '부터' : ''}) ` : '') + r.q), c(r.law.map(l => reflabel(l[0])).join('\n')), c(r.a, 'mid'), c('', 'mid'), c('')])];
  const reward = { name: '신고포상금 점검표', cols: [6, 10, 12, 60, 32, 12, 12, 34], rows: rw, merges: ['A1:H1', 'A2:H2'], freeze: 4, head: 4, land: true, filter: `A4:H${rw.length}`, dv: [{ ref: `G5:G${rw.length}`, list: ['지킴', '고칠 것', '해당 없음'] }], cf: [{ ref: `G5:G${rw.length}`, f: 'G5="고칠 것"', to: 'high' }, { ref: `G5:G${rw.length}`, f: 'G5="지킴"', to: 'low' }] };
  return [main, fix, people, crit, pre, reward, law, cert].filter(Boolean);
}

return { sheets };
})();
const $sample = (() => {
const { D, newAssess, newState, pickUnit, uid, fixText, fixKind, count } = $engine;
const { INFO } = $cert;
// 처음 여는 사람이 완성된 모습을 볼 수 있게 채운 예시. 사업장과 사람 이름은 꾸며 낸 것이다.


function sample(X, today) {
  const S = newState(), day = n => D.day(today, n), G = X.units.filter(u => !u.lock), one = G.length === 1, P = ['forklift', 'press', 'grinder', 'ladder', 'kitchen'].map(k => G.find(u => u.id === k)).filter(Boolean).slice(0, 3), U = P.length ? P : G.slice(0, 3);
  S.co = { name: one ? '예시사업장' : '예시정밀', ceo: '홍길동', kind: 'etc', biz: one ? '' : '금속 가공', addr: '', emp: '62', amt: '' };
  const a = newAssess({ kind: 'regular', place: '1공장', start: day(-1), end: today, lead: '홍길동', mgr: '김철수', method: 'three', rep: 'no', notice: { date: day(-6), ways: ['사업장 게시', '작업 전 안전점검회의 등 정기적인 회의'] }, tour: { date: day(-1), skip: '', ways: [] }, near: one ? '' : '지난달 출하장에서 후진하던 지게차가 보행 통로를 넘은 일이 있음', where: '사무실 안전 서류함', info: [1, 4, 5, 6].map(i => INFO[i][0]), infoNote: one ? '' : '지게차 작업계획서, 세척제 물질안전보건자료(MSDS), 작년 작업환경측정 결과표' });
  S.cert = { ...S.cert, sector: 'make', policy: '우리는 납기보다 다치지 않고 일하는 것을 먼저 둔다.\n1. 위험은 그 작업을 하는 사람과 함께 찾는다.\n2. 찾은 위험은 맡을 사람과 날짜를 정해 고친다.\n3. 산업안전보건법에서 정한 조치를 지킨다.', goals: ['', '일하는 날마다 작업 전 안전점검회의 하기', ''], budget: [{ t: '방호장치·안전시설', plan: '600', used: '240' }, { t: '보호구', plan: '180', used: '95' }, { t: '안전보건교육', plan: '60', used: '' }], eduMgr: day(-40), eduAll: day(-6), tbm: 'y', acc: 'n' };
  U.forEach(u => pickUnit(a, u, true)); a.people = [{ id: uid('p'), name: '이영희', role: '근로자', dept: '생산팀', works: U.slice(1).map(u => u.id) }, { id: uid('p'), name: '박민수', role: '근로자', dept: '물류팀', works: [U[0].id] }, { id: uid('p'), name: '김철수', role: '관리감독자', dept: '생산팀장', works: [] }];
  const LV = ['상', '중', '중', '하', '중', '하', '하', '중', '하'], who = ['김철수', '박민수', '이영희'];
  a.rows.forEach((r, i) => { const src = X.units.find(u => u.id === r.u).items[r.i], k = r.i; if (k === 6 && r.u !== 'forklift') { r.use = false; return; } r.use = true; r.legal = k === 2 ? 'n' : 'y'; r.now = src.now.slice(0, k % 3 === 0 ? 2 : 1); r.lv = LV[k % LV.length];
    if (r.lv !== '하' || r.legal === 'n') { const F = src.fix.filter(f => fixKind(f) !== '보호구').slice(0, r.lv === '상' ? 2 : 1); r.fix = F.map((f, j) => ({ k: fixKind(f), t: fixText(f), who: who[(i + j) % 3], due: day(14 + 7 * (i % 4)), done: '' })); if (r.lv === '상') r.temp = '고칠 때까지 유도자를 두고 관계없는 사람의 출입을 막음'; if (k === 1) { r.fix.forEach(f => { f.done = today; }); r.alv = '하'; } } });
  S.cert.goals[0] = `개선대책 ${count(a).fix}건을 예정일까지 모두 이행`;
  a.planned = today; S.list = [a]; S.cur = a.id; return S;
}

return { sample };
})();
const $app = (() => {
const { KIND, SPOT, SHARE, JOIN, ROLE, STEP, STEPNAME, METHOD, CRIT, D, isMatrix, level, fixes, status, STAT, OPEN, used, count, late, FINE, audit, fineFrom, fineRate, fineWon, needRule, nextRegular, keepUntil, uid, newAssess, newState, nobody, rowOf, pickUnit, touched, cloneNext, fixText, fixKind } = $engine;
const { INFO, SECTOR, BUDGET, CERT, CERTN, certOf, cutPlan, certRows } = $cert;
const { esc, SHAPE, chip, reflabel, DOCS, render, needOf, fineNote } = $docs;
const { xlsx } = $xlsx;
const { sheets } = $book;
const { sample } = $sample;
// 화면. 글자 입력은 바로 저장하고, 단추를 누를 때만 다시 그린다.






// WEB 누리집에 올린 체험판의 주소들, ONE 작업 하나만 여는 체험판의 작업
const X = DATA, DEMO = !!X.demo, WEB = X.web || null, ONE = WEB?.one || '', KEY = 'riskbook2027' + (DEMO ? '-demo' : '') + (ONE ? '-' + ONE : ''), UNIT = Object.fromEntries(X.units.map(u => [u.id, u]));
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], today = () => D.str(new Date());
const STEPS = [['co', '사업장과 평가 정하기'], ['pick', '작업 고르기'], ['join', '알리고 둘러보기'], ['rate', '위험성 정하기'], ['follow', '고치고 알리기'], ['docs', '서류 뽑기']];
let S = load() || newState(), view = ONE ? 'rate' : 'co', sel = null, tab = null, doc = 'sheet', find = '', openCrit = false, more = false, saveOk = true, timer = 0;
const opt = { tbm: { from: '', days: 22, sat: false }, always: { from: '' } };
const A = () => S.list.find(a => a.id === S.cur) || S.list[0], R = id => A().rows.find(r => r.id === id), fresh = () => S.list.length === 1 && !S.co.name && !A().rows.some(r => touched(A(), r.u));

// ---------- 저장
function sane(o) {
  if (!o || o.v !== 1 || !Array.isArray(o.list) || !o.list.length) return null; const arr = x => Array.isArray(x) ? x : [], b = newState();
  b.co = { ...b.co, ...(o.co && typeof o.co === 'object' ? o.co : {}) };
  const c0 = b.cert, c1 = o.cert && typeof o.cert === 'object' ? o.cert : {}, str = x => typeof x === 'string' ? x : ''; for (const k of Object.keys(c0)) if (typeof c0[k] === 'string') c0[k] = str(c1[k]); c0.goals = c0.goals.map((_, i) => str(arr(c1.goals)[i])); c0.budget = arr(c1.budget).filter(x => x && typeof x === 'object').slice(0, 40).map(x => ({ t: str(x.t), plan: str(x.plan), used: str(x.used) }));
  b.list = o.list.filter(x => x && typeof x === 'object').map(x => { const n = newAssess(), a = { ...n, ...x }; for (const k of ['notice', 'share', 'tour']) a[k] = { ...n[k], ...(x[k] || {}) };
    // 판단 기준은 글과 허용 수준만 받는다
    a.crit = n.crit; for (const [m, c] of Object.entries(a.crit)) { for (const k of ['lv', 'f', 'g']) c[k]?.forEach((y, i) => { const t = x.crit?.[m]?.[k]?.[i]?.[1]; if (typeof t === 'string') y[1] = t; }); if ('ok' in c) c.ok = Math.min(10, Math.max(1, Number(x.crit?.[m]?.ok) || c.ok)); } for (const k of ['notice', 'share', 'tour']) a[k].ways = arr(a[k].ways); if (!METHOD[a.method]) a.method = 'three'; if (!KIND[a.kind]) a.kind = 'first'; a.why = arr(a.why); a.info = arr(a.info).filter(t => typeof t === 'string'); for (const k of ['joint', 'nobody', 'infoNote']) a[k] = str(a[k]);
    a.people = arr(x.people).filter(Boolean).map(p => ({ id: uid('p'), name: '', role: '근로자', dept: '', ...p, works: arr(p.works) })); a.rows = arr(x.rows).filter(r => r && r.s !== undefined).map(r => ({ ...rowOf({ id: 'x', name: '기타' }, { s: '', type: '', cls: '', law: [] }, null), ...r, law: arr(r.law).filter(l => Array.isArray(l) && typeof l[0] === 'string'), now: arr(r.now), fix: arr(r.fix) })); return a; });
  if (!b.list.length) return null; b.cur = b.list.some(a => a.id === o.cur) ? o.cur : b.list[0].id; return b;
}
function load() { try { return sane(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); saveOk = true; } catch { saveOk = false; } const e = $('#saved'); if (e) { e.textContent = saveOk ? '이 컴퓨터에 저장됨' : '자동 저장이 막혀 있습니다. 파일로 저장하세요'; e.classList.toggle('bad', !saveOk); } }
function dirty() { clearTimeout(timer); timer = setTimeout(save, 250); rail(); }
function at(path) { const p = path.split('/'), k = p.pop(); let o = p[0] === 'co' ? S.co : p[0] === 'cert' ? S.cert : p[0] === 'a' ? A() : p[0] === 'row' ? R(p[1]) : p[0] === 'p' ? A().people.find(x => x.id === p[1]) : p[0] === 'opt' ? opt[p[1]] : null; for (const q of p.slice(['co', 'a', 'cert'].includes(p[0]) ? 1 : 2)) o = o?.[q]; return [o, k]; }
const put = (path, v) => { const [o, k] = at(path); if (o) o[k] = v; }, got = path => { const [o, k] = at(path); return o?.[k]; };
const down = (name, data, type) => { const u = URL.createObjectURL(new Blob([data], { type })), l = document.createElement('a'); l.href = u; l.download = name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
const fname = (t, x) => `${t}_${(S.co.name || '사업장').replace(/[\\/:*?"<>|]/g, '')}_${A().start || today()}.${x}`;
let tt = 0; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); };

// ---------- 조각
const field = (l, p, o = {}) => `<label class="f ${o.w || ''}"><span>${l}</span><input data-b="${esc(p)}" type="${o.type || 'text'}" value="${esc(got(p) ?? '')}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.num ? ' inputmode="decimal"' : ''}${o.re ? ' data-re' : ''}>${o.h ? `<small>${o.h}</small>` : ''}</label>`;
const area = (l, p, o = {}) => `<label class="f wide"><span>${l}</span><textarea data-b="${esc(p)}" rows="${o.rows || 2}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>${esc(got(p) ?? '')}</textarea>${o.h ? `<small>${o.h}</small>` : ''}</label>`;
const seg = (p, opts, v = got(p)) => `<div class="seg" role="group">${opts.map(([k, t]) => `<button type="button" data-set="${esc(p)}|${esc(k)}" aria-pressed="${v === k}">${t}</button>`).join('')}</div>`;
const tags = (p, opts) => `<div class="tags">${opts.map(t => `<button type="button" class="tag" data-tg="${esc(p)}|${esc(t)}" aria-pressed="${(got(p) || []).includes(t)}">${esc(t)}</button>`).join('')}</div>`;
const btn = (t, d, x = '', c = '') => `<button type="button" class="b ${c}" data-do="${d}"${x !== '' ? ` data-x="${esc(x)}"` : ''}>${t}</button>`;
const choose = (l, p, opts, o = {}) => `<label class="f"><span>${l}</span><select data-b="${esc(p)}" data-re>${[['', '고르세요'], ...opts].map(([k, t]) => `<option value="${esc(k)}"${got(p) === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>${o.h ? `<small>${o.h}</small>` : ''}</label>`;
const next = (v, t) => `<div class="next">${btn(t, 'go', v, 'p')}</div>`;
const lawbtn = l => `<button type="button" class="lw" data-do="law" data-x="${esc(l[0])}|${esc(l[1])}"><b>${esc(reflabel(l[0]))}</b> <span>${esc(l[1])}</span></button>`;

// ---------- 왼쪽 줄
function rail() {
  const a = A(), c = count(a), Q = audit(S, a, today()), bad = Q.filter(x => !x.ok), P = a.people.filter(p => p.name.trim()).length, from = fineFrom(S.co);
  const st = { co: S.co.name ? esc(S.co.name) : '사업장 이름부터', pick: c.all ? `작업 ${new Set(a.rows.map(r => r.u)).size}종` : '아직 없음', join: P ? `참여자 ${P}명` : '참여자 없음', rate: c.all ? (c.open ? `${c.all - c.open} / ${c.all} 정함` : '모두 정함') : '작업을 고른 뒤', follow: c.fix ? `개선 ${c.fix}건 중 ${c.fixdone}건 끝` : '개선할 일 없음', docs: `서류 ${DOCS.length}종` };
  $('#rail').innerHTML = `<div class="who"><label class="sr" for="cur">평가 고르기</label><select id="cur">${S.list.map(x => `<option value="${esc(x.id)}"${x.id === S.cur ? ' selected' : ''}>${esc((x.start ? x.start.slice(0, 4) + '년 ' : '') + KIND[x.kind].t + (x.place ? ' ' + x.place : ''))}</option>`).join('')}</select><button type="button" class="tx" data-do="files">평가 관리</button></div>
<ol class="steps">${STEPS.map(([k, t], i) => `<li><button type="button" data-do="go" data-x="${k}"${view === k ? ' aria-current="step"' : ''}><i>${i + 1}</i><span>${t}<small>${st[k]}</small></span></button></li>`).join('')}</ol>
<button type="button" class="cbtn" data-do="go" data-x="cert"${view === 'cert' ? ' aria-current="step"' : ''}><b>인정심사 준비</b><small>${certLine()}</small></button>
<section class="fine"><h2>과태료 다섯 항목</h2><p>${bad.length ? `지금 기록으로는 ${bad.length}개가 비어 있습니다` : '다섯 항목이 모두 채워졌습니다'}</p><ul>${Q.map(x => `<li><button type="button" data-do="fine" data-x="${x.k}">${SHAPE[x.ok ? 'low' : 'mid']}<span>${x.t}</span></button></li>`).join('')}</ul>${from ? `<p class="when">${esc(fineNote(S.co))}.</p>` : '<p class="when">사업장 규모를 적으면 적용 날짜를 알려 드립니다.</p>'}</section>`;
}

function certLine() { const q = certOf(S.co, S.cert.sector), n = certRows(S, A(), today()).filter(r => r.ok).length; return q.can === 'n' ? (S.co.kind === 'con' ? '120억원 미만 공사만 신청' : '상시 100명 미만만 신청') : q.cut === 'y' ? '산재보험료율 최대 20% 인하 대상' : q.can === null ? '작은 제조업은 산재보험료율 인하' : `기준 ${CERTN}개 가운데 ${n}개 있음`; }

// ---------- 1 사업장
function viewCo() {
  const a = A(), co = S.co, rule = needRule(co), m = a.method, c = a.crit[m];
  return `<h1>사업장과 이번 평가를 정합니다</h1>${!S.co.name && !a.rows.length ? `<p class="hint">처음이라면 ${btn('채워진 예시 먼저 보기', 'sample', '', 't')} 로 완성된 모습을 볼 수 있습니다.</p>` : ''}
<section class="card"><h2>사업장</h2><div class="grid">${field('사업장 이름', 'co/name')}${field('대표자', 'co/ceo')}${field('업종', 'co/biz', { ph: '예: 금속 가공' })}<div class="f"><span>건설업인가요</span>${seg('co/kind', [['etc', '아니요'], ['con', '예']])}</div>${co.kind === 'con' ? field('공사금액 (억원)', 'co/amt', { num: 1, re: 1 }) : field('상시근로자 수 (명)', 'co/emp', { num: 1, re: 1 })}</div>${fineFrom(co) ? `<p class="note">${esc(fineNote(co))}. 위험성평가를 할 의무는 규모와 관계없이 지금도 있습니다. ${rule ? '실시규정도 만들어야 합니다.' : '실시규정은 생략할 수 있습니다.'}</p>` : ''}</section>
<section class="card"><h2>이번 평가</h2><div class="f"><span>평가 종류</span>${seg('a/kind', Object.entries(KIND).map(([k, v]) => [k, v.t]))}<small>${KIND[a.kind].d} 합니다.${a.kind === 'first' ? ' 이미 일하고 있지만 위험성평가를 한 번도 하지 않았다면 이번이 최초평가이고, 다음 해부터 정기평가를 합니다.' : ''}</small></div>${a.kind === 'spot' ? `<div class="f"><span>수시평가를 하는 까닭</span>${tags('a/why', SPOT)}${a.why.includes(SPOT[4]) ? '<small>중대재해가 났다면 그 원인을 평가하는 것에 더해, 사업장 전체의 지난 평가 결과가 아직 맞는지 근로자와 함께 다시 확인해야 합니다(고시 제15조제3항).</small>' : ''}</div>` : ''}<div class="grid">${field('시작하는 날', 'a/start', { type: 'date', re: 1 })}${field('끝나는 날', 'a/end', { type: 'date' })}${field('평가할 곳', 'a/place', { ph: '예: 1공장' })}${field('총괄관리자', 'a/lead', { ph: '대표 또는 책임자' })}${field('평가 담당자', 'a/mgr')}${field('함께 평가하는 업체', 'a/joint', { ph: '도급을 준 작업이 있을 때', h: '도급인과 수급인은 함께 평가할 수 있습니다. 기록은 저마다 남깁니다' })}</div></section>
<section class="card"><h2>위험성을 정하는 방법</h2><div class="opts">${Object.entries(METHOD).map(([k, v]) => `<button type="button" class="opt" data-do="method" data-x="${k}" aria-pressed="${m === k}"><b>${v.t}</b><span>${v.d}</span></button>`).join('')}</div>
<button type="button" class="tx" data-do="crit" aria-expanded="${openCrit}">${openCrit ? '판단 기준 접기' : '판단 기준 보고 고치기'}</button>${openCrit ? `<div class="crits">${isMatrix(m) ? `${['f', 'g'].map(k => `<div><h3>${k === 'f' ? '가능성' : '중대성'}</h3>${c[k].map((x, i) => `<label class="cl"><b>${x[0]}</b><input data-b="a/crit/${m}/${k}/${i}/1" value="${esc(x[1])}"></label>`).join('')}</div>`).join('')}<div><h3>허용 가능한 수준</h3><label class="cl"><input type="number" min="1" max="${m === 'm33' ? 4 : 10}" data-b="a/crit/${m}/ok" data-n value="${esc(c.ok)}"> 이하면 허용</label></div>` : `<div>${c.lv.map((x, i) => `<label class="cl"><b>${x[0]}</b><input data-b="a/crit/${m}/lv/${i}/1" value="${esc(x[1])}"></label>`).join('')}</div>`}</div>` : ''}<p class="note">어떤 방법이든, 법에서 정한 조치를 지키지 않은 위험은 허용하지 않는 것으로 계산합니다.</p></section>${next('pick', '작업 고르러 가기')}`;
}

// ---------- 2 작업
function viewPick() {
  const a = A(), on = u => a.rows.some(r => r.u === u), q = find.trim(), hit = u => !q || [u.name, u.group, u.who, ...u.kw].some(x => x.includes(q)), G = [...new Set(X.units.map(u => u.group))], n = X.units.filter(u => on(u.id)).length;
  const list = X.units.filter(hit);
  return `<h1>우리 사업장에서 하는 작업을 고릅니다</h1>
<section class="card"><h2>업종으로 한 번에 고르기</h2><div class="tags">${X.preset.map(([t, L], i) => { const F = L.filter(k => UNIT[k] && !UNIT[k].lock); return `<button type="button" class="tag" data-do="preset" data-x="${i}" aria-pressed="${F.length === L.length && F.every(on)}">${esc(t)}</button>`; }).join('')}</div></section>
<div class="srch"><label class="sr" for="q">작업 찾기</label><input id="q" type="search" placeholder="지게차, 사다리, 용접처럼 찾기" value="${esc(find)}" autocomplete="off"><span>${n ? `${n}종 고름` : ''}</span></div>
<div id="plist">${pickList(list, on, G)}</div>
<section class="card"><h2>목록에 없는 작업</h2><div class="row"><input id="own" placeholder="작업 이름" aria-label="작업 이름">${btn('더하기', 'own')}</div>${a.rows.filter(r => r.i === null).length ? `<div class="tags">${[...new Map(a.rows.filter(r => r.i === null && !UNIT[r.u]).map(r => [r.u, r.unit]))].map(([u, t]) => `<button type="button" class="tag" data-do="drop" data-x="${esc(u)}" aria-pressed="true">${esc(t)} 빼기</button>`).join('')}</div>` : ''}</section>${next('join', '알리고 둘러보러 가기')}`;
}
const pickList = (list, on, G) => G.filter(g => list.some(u => u.group === g)).map(g => `<section class="grp"><h2>${esc(g)}</h2><div class="units">${list.filter(u => u.group === g).map(u => `<button type="button" class="unit${u.lock ? ' lock' : ''}" data-do="unit" data-x="${u.id}" aria-pressed="${on(u.id)}"><b>${esc(u.name)}</b><small>${u.lock ? '정식판에 있습니다' : `위험요인 ${u.items.length}개`}</small></button>`).join('')}</div></section>`).join('') || '<p class="empty">찾는 작업이 없습니다. 아래에서 직접 더할 수 있습니다.</p>';

// ---------- 3 알리고 둘러보기
function viewJoin() {
  const a = A(), W = [...new Map(a.rows.filter(r => r.use !== false).map(r => [r.u, r.unit]))];
  return `<h1>일정을 알리고, 일하는 사람과 함께 둘러봅니다</h1>
<section class="card"><h2>일정 알리기</h2><p class="lead">평가하기 전에 언제 하는지 근로자에게 알려야 합니다.</p><div class="grid">${field('알린 날', 'a/notice/date', { type: 'date' })}</div><div class="f"><span>알린 방법</span>${tags('a/notice/ways', SHARE)}</div>${btn('일정 알림문 뽑기', 'doc', 'notice')}</section>
<section class="card"><h2>함께하는 사람</h2><p class="lead">그 작업을 실제로 하는 근로자가 들어가야 합니다. 맡은 작업을 고르지 않으면 전체 작업으로 봅니다. 기계나 설비를 평가할 때는 그 설비를 잘 아는 사람도 넣습니다. 참여한 시간은 유급으로 합니다.</p>${a.kind === 'first' ? `<div class="f ask"><span>지금 일하는 근로자가 있나요</span>${seg('a/nobody', [['', '있음'], ['y', '아직 없음']])}${nobody(a) ? '<small>관리감독자가 대신 참여합니다. 근로자가 작업을 시작하기 전에 결과를 알리고 의견을 들으세요.</small>' : ''}</div>` : ''}
${a.people.map(p => `<div class="person"><input data-b="p/${esc(p.id)}/name" value="${esc(p.name)}" placeholder="이름" aria-label="이름"><select data-b="p/${esc(p.id)}/role" data-re aria-label="구분">${ROLE.map(r => `<option${r === p.role ? ' selected' : ''}>${r}</option>`).join('')}</select><input data-b="p/${esc(p.id)}/dept" value="${esc(p.dept)}" placeholder="소속·직책" aria-label="소속과 직책"><button type="button" class="tx" data-do="delp" data-x="${esc(p.id)}" aria-label="${esc(p.name || '이 줄')} 빼기">빼기</button>${p.role === '근로자' && W.length > 1 ? `<div class="tags sm">${W.map(([u, t]) => `<button type="button" class="tag" data-tg="p/${esc(p.id)}/works|${esc(u)}" aria-pressed="${p.works.includes(u)}">${esc(t)}</button>`).join('')}</div>` : ''}</div>`).join('') || '<p class="empty">아직 없습니다.</p>'}
<div class="row">${btn('근로자 더하기', 'addp', '근로자')}${btn('관리감독자 더하기', 'addp', '관리감독자')}${btn('근로자대표 더하기', 'addp', '근로자대표')}${btn('사업주 더하기', 'addp', '사업주')}</div></section>
<section class="card"><h2>둘러보기 전에 챙겨 볼 자료</h2><p class="lead">화학물질, 소음, 분진처럼 눈에 잘 보이지 않는 위험은 이미 가지고 있는 자료에서 찾습니다. 살펴본 것만 고르세요.</p>${tags('a/info', INFO.map(x => x[0]))}${area('살펴본 자료 이름', 'a/infoNote', { ph: '예: 세척제 MSDS, 작년 작업환경측정 결과표' })}<div class="row">${btn('안전보건정보 조사표 뽑기', 'doc', 'info')}</div></section>
<section class="card"><h2>현장 순회 점검</h2><p class="lead">점검지를 뽑아 현장에서 함께 적고, 돌아와 다음 단계에 옮기세요.</p><div class="row">${btn('현장 점검지 뽑기', 'doc', 'tour')}</div><div class="grid">${field('함께 둘러본 날', 'a/tour/date', { type: 'date', re: 1 })}</div>${!D.ok(a.tour.date) ? `<details${a.tour.skip ? ' open' : ''}><summary>함께 둘러볼 수 없는 특별한 사정이 있을 때</summary>${area('사정', 'a/tour/skip', { ph: '예: 근로자마다 일하는 곳이 달라 모일 수 없음' })}<div class="f"><span>대신 쓴 방법</span>${tags('a/tour/ways', JOIN.slice(1))}</div></details>` : ''}${area('사고가 날 뻔했던 일', 'a/near', { ph: '언제, 어디서, 어떤 일이 있었는지. 그 원인도 평가에 넣어야 합니다.' })}</section>
<section class="card"><h2>근로자대표</h2><div class="f"><span>근로자대표가 참여를 요구했나요</span>${seg('a/rep', [['no', '요구하지 않음'], ['yes', '요구함']])}</div>${a.rep === 'yes' ? area('협의한 일정, 범위, 방법', 'a/repNote') : ''}</section>${next('rate', '위험성 정하러 가기')}`;
}

// ---------- 4 위험성
function viewRate() {
  const a = A(); if (!a.rows.length) return `<h1>위험성을 정합니다</h1><p class="empty">먼저 작업을 고르세요.</p>${next('pick', '작업 고르러 가기')}`;
  const T = [...new Map(a.rows.map(r => [r.u, r.unit]))]; if (!T.some(t => t[0] === tab)) tab = R(sel)?.u || T[0][0]; const L = a.rows.filter(r => r.u === tab); if (!L.some(r => r.id === sel)) sel = (L.find(r => OPEN.includes(status(a, r))) || L[0])?.id;
  return `<h1>위험을 하나씩 보고 크기를 정합니다</h1>${ONE && fresh() ? `<p class="hint">${esc(UNIT[ONE].name)}에서 살펴볼 위험 ${UNIT[ONE].items.length}개를 불러왔습니다. 그 작업을 하는 사람과 함께 하나씩 정하세요. 사업장 이름과 참여한 사람은 1단계와 3단계에서 적습니다. ${btn('채워진 예시 보기', 'sample', '', 't')}</p>` : ''}<div class="tabs" role="tablist">${T.map(([u, t]) => { const M = a.rows.filter(r => r.u === u), d = M.filter(r => !OPEN.includes(status(a, r))).length; return `<button type="button" role="tab" data-do="tab" data-x="${esc(u)}" aria-selected="${u === tab}">${esc(t)} <small>${d}/${M.length}</small></button>`; }).join('')}</div>
<div class="rate"><ol class="list">${L.map((r, i) => { const s = status(a, r), v = level(a, r); return `<li><button type="button" data-do="sel" data-x="${esc(r.id)}"${r.id === sel ? ' aria-current="true"' : ''} class="${r.use === false ? 'off' : ''}"><i>${r.use === true && v ? SHAPE[v.band] : r.use === false ? '' : '<em></em>'}</i><span><b>${esc(r.type || '직접 쓴 위험')}</b>${esc(r.s || '내용을 적어 주세요')}<small>${STAT[s]}</small></span></button></li>`; }).join('')}<li>${btn('이 작업에 위험 더하기', 'addrow', tab, 'w')}</li></ol><section id="ed" class="card ed" aria-label="고른 위험">${editor()}</section></div>`;
}
function editor() {
  const a = A(), r = R(sel); if (!r) return '<p class="empty">왼쪽에서 위험을 고르세요.</p>'; const src = UNIT[r.u]?.items?.[r.i], L = level(a, r), F = r.fix, p = 'row/' + r.id, m = a.method, X1 = src ? src.fix : [], bad = L && !L.ok, own = !src;
  const now = [...new Set([...(src ? src.now : []), ...r.now])];
  return `${own ? area('유해·위험 요인', p + '/s', { ph: '무엇 때문에 누가 어떻게 다칠 수 있는지' }) : `<p class="s">${esc(r.s)}</p>`}
${seg('row/' + r.id + '/use', [['1', '우리 작업장에 있음'], ['0', '없음']], r.use === true ? '1' : r.use === false ? '0' : '')}
${r.use !== true ? '' : `
<h3>세부 작업이나 장소</h3><input class="full" data-b="${p}/step" value="${esc(r.step)}" placeholder="예: 2번 출하장 상차" aria-label="세부 작업이나 장소">
${r.law.length ? `<h3>법에서 정한 조치</h3><div class="laws">${r.law.map(lawbtn).join('')}</div><div class="f"><span>위 조문에서 정한 조치를 지키고 있나요</span>${seg(p + '/legal', [['y', '지키고 있음'], ['n', '모자람']])}</div>` : ''}
<h3>지금 하는 조치</h3><p class="lead">실제로 하고 있는 것만 고르세요.</p><div class="tags col">${now.map(t => `<button type="button" class="tag" data-tg="${p}/now|${esc(t)}" aria-pressed="${r.now.includes(t)}">${esc(t)}</button>`).join('')}</div><div class="row"><input data-add="now" placeholder="직접 쓰기" aria-label="지금 하는 조치 직접 쓰기">${btn('더하기', 'addnow')}</div>
<h3>위험성</h3>${r.prev ? `<p class="lead">지난 평가(${esc(r.prev.y)}년)에서는 ${esc(r.prev.t)}이었습니다.</p>` : ''}${rater(a, r, false)}
${L?.law ? '<p class="warn">점수는 낮지만 법에서 정한 조치가 모자라 개선이 필요합니다.</p>' : ''}
${!L ? '' : bad || F.length || more ? `<h3>개선대책</h3><p class="lead">위에서부터 먼저 생각합니다. 위험을 없애는 방법이 보호구보다 앞섭니다.</p>${STEP.map(k => { const O = X1.filter(x => fixKind(x) === k).map(fixText); return O.length ? `<div class="stepx"><span>${STEPNAME[k]}</span><div class="tags col">${O.map(t => `<button type="button" class="tag" data-do="fix" data-x="${esc(k)}|${esc(t)}" aria-pressed="${F.some(f => f.t === t)}">${esc(t)}</button>`).join('')}</div></div>` : ''; }).join('')}<div class="row"><select id="fk" aria-label="대책 구분">${STEP.map(k => `<option value="${k}">${STEPNAME[k]}</option>`).join('')}</select><input data-add="fix" placeholder="직접 쓰기" aria-label="개선대책 직접 쓰기">${btn('더하기', 'addfix')}</div>
${F.length ? `<div class="fx">${F.map((x, i) => `<div><p>${esc(x.t)} <button type="button" class="tx" data-do="delfix" data-x="${i}" aria-label="${esc(x.t)} 빼기">빼기</button></p><label>담당자<input data-b="${p}/fix/${i}/who" value="${esc(x.who || '')}" list="names" data-lazy></label><label>예정일<input type="date" data-b="${p}/fix/${i}/due" value="${esc(x.due || '')}" data-lazy></label></div>`).join('')}</div>` : ''}${L.band === 'high' ? area('고치기 전까지 할 잠정 조치', p + '/temp', { ph: '바로 고칠 수 없다면 그동안 어떻게 막을지', h: '작업을 다시 시작하기 전에, 그 조치로 위험이 허용할 만큼 낮아졌는지 작업하는 사람과 함께 확인하세요.' }) : ''}` : `<p class="good">허용 가능한 수준입니다. 지금 상태를 유지합니다. ${btn('그래도 더 고치기', 'more', '', 't')}</p>`}`}
<div class="nav">${own ? btn('이 위험 지우기', 'delrow', r.id, 'd') : ''}<span></span>${btn('다음 위험', 'nextrow', '', 'p')}</div>`;
}
function rater(a, r, after) {
  const m = a.method, c = a.crit[m], p = 'row/' + r.id; if (!isMatrix(m)) return `<div class="lvs">${c.lv.map(x => { const L = level(a, after ? { alv: x[0] } : { lv: x[0] }, after); return `<button type="button" class="lvb" data-set="${p}/${after ? 'alv' : 'lv'}|${esc(x[0])}" aria-pressed="${(after ? r.alv : r.lv) === x[0]}">${SHAPE[L.band]}<b>${esc(x[0])}</b><span>${esc(x[1])}</span></button>`; }).join('')}</div>`;
  const F = Number(after ? r.af : r.f), G = Number(after ? r.ag : r.g);
  return `<table class="mat"><caption class="sr">가능성과 중대성</caption><tr><td></td>${c.g.map(g => `<th scope="col">중대성 ${g[0]}</th>`).join('')}</tr>${c.f.map(f => `<tr><th scope="row">가능성 ${f[0]}</th>${c.g.map(g => { const L = level(a, { f: f[0], g: g[0] }), on = F === f[0] && G === g[0]; return `<td><button type="button" class="${L.band}" data-do="mat" data-x="${esc(r.id)}|${after ? 1 : 0}|${f[0]}|${g[0]}" aria-pressed="${on}" aria-label="가능성 ${f[0]}, 중대성 ${g[0]}, 위험성 ${f[0] * g[0]}">${f[0] * g[0]}</button></td>`; }).join('')}</tr>`).join('')}</table>${F && G ? `<p class="lead">가능성 ${F}: ${esc(c.f.find(x => x[0] === F)?.[1])}<br>중대성 ${G}: ${esc(c.g.find(x => x[0] === G)?.[1])}</p>` : `<p class="lead">${esc(`${c.ok} 이하면 허용 가능한 수준입니다.`)}</p>`}`;
}

// ---------- 5 고치고 알리기
function viewFollow() {
  const a = A(), U = used(a).filter(r => fixes(r).length), t = today(), till = keepUntil(a.planned), y = nextRegular(a), open = count(a).open;
  return `<h1>고치고, 결과를 알리고, 보관합니다</h1>
<section class="card"><h2>개선대책 이행</h2>${U.length ? U.map(r => { const s = status(a, r), all = fixes(r).every(x => D.ok(x.done)); return `<div class="fw"><p class="s">${chip(level(a, r))} ${esc(r.s)} <small>${esc(r.unit)}</small></p>${r.fix.map((x, i) => !x.t.trim() ? '' : `<div class="fl"><span>${esc(x.t)}<small>${esc(x.who || '담당자 없음')}, ${D.ok(x.due) ? D.ko(x.due) + '까지' : '예정일 없음'}${D.ok(x.due) && !D.ok(x.done) && x.due < t ? ' <b class="bad">지남</b>' : ''}</small></span><label>끝낸 날<input type="date" data-b="row/${esc(r.id)}/fix/${i}/done" value="${esc(x.done || '')}" data-re></label></div>`).join('')}${all ? `<div class="aft"><p>고친 뒤의 위험성을 근로자와 함께 다시 정합니다.</p>${rater(a, r, true)}${s === 'again' ? `<p class="warn">아직 허용 수준을 넘습니다. 추가 대책을 세워야 합니다. ${btn('대책 더하러 가기', 'jump', r.id, 't')}</p>` : ''}</div>` : ''}</div>`; }).join('') : `<p class="empty">${open ? '위험성을 다 정하면 고칠 일이 여기에 모입니다.' : '고칠 일이 없습니다.'}</p>`}</section>
<section class="card"><h2>결과 알리기</h2><p class="lead">찾은 위험, 정한 위험성, 개선대책과 이행 결과를 알려야 합니다.</p><div class="grid">${field('알린 날', 'a/share/date', { type: 'date' })}</div><div class="f"><span>알린 방법</span>${tags('a/share/ways', SHARE)}</div><div class="row">${btn('결과 알림문 뽑기', 'doc', 'share')}${btn('안전점검회의 일지 뽑기', 'doc', 'tbm')}</div></section>
<section class="card"><h2>3년 보관</h2><div class="grid">${field('개선대책 수립을 마친 날', 'a/planned', { type: 'date', re: 1, h: '이날의 다음 날부터 3년을 셉니다' })}${field('보관할 곳', 'a/where', { ph: '예: 사무실 안전 서류함, 공유 폴더' })}</div>${till ? `<p class="till">보존 기한 <b>${D.ko(till)}</b></p>` : ''}</section>
<section class="card"><h2>다음 평가</h2><p>${y ? `다음 정기평가는 ${y}년 안에 합니다.` : '시작하는 날을 적으면 다음 정기평가 해를 알려 드립니다.'} 아래 일이 생기면 그 작업을 시작하기 전에 수시평가를 합니다.</p><ul class="dot">${SPOT.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="row">${btn('이 평가를 이어서 다음 정기평가 만들기', 'clone')}${btn('수시평가 새로 만들기', 'spot')}</div></section>${certOf(S.co).can === 'n' ? '' : `
<section class="card"><h2>위험성평가 인정</h2><p class="lead">상시 100명 미만 사업장과 120억원 미만 건설공사는 지금까지 한 평가로 안전보건공단의 인정을 신청할 수 있습니다. 상시 50명 미만 제조업 등은 인정을 받으면 산재보험료율이 최대 20% 내려갑니다.</p>${btn('인정심사 준비 보기', 'go', 'cert')}</section>`}${next('docs', '서류 뽑으러 가기')}`;
}

// ---------- 인정심사 준비
const pct = r => (r * 100).toFixed(1).replace(/\.0$/, '') + '%', man = n => Math.round(n).toLocaleString('ko-KR') + '만원';
const POLICY = '우리는 일을 빨리 끝내는 것보다 다치지 않고 일하는 것을 먼저 둔다.\n1. 위험은 그 작업을 하는 사람과 함께 찾는다.\n2. 찾은 위험은 맡을 사람과 날짜를 정해 고친다.\n3. 산업안전보건법에서 정한 조치를 지킨다.\n4. 위험하면 작업을 멈춘다. 멈춘 사람에게 불이익을 주지 않는다.';
const goalsOf = a => { const c = count(a); return [c.fix && `개선대책 ${c.fix}건을 예정일까지 모두 이행`, '일하는 날마다 작업 전 안전점검회의 하기', '근로자가 낸 안전 의견에 모두 답하기', '산업재해 0건'].filter(Boolean); };
function viewCert() {
  const a = A(), co = S.co, c = S.cert, q = certOf(co, c.sector), R = certRows(S, a, today()), P = q.cut === 'y' ? cutPlan(c.fee, c.day) : null, size1 = co.kind === 'con' ? `공사금액 ${esc(co.amt)}억원` : `상시근로자 ${esc(co.emp)}명`, D17 = Object.fromEntries(DOCS.map(d => [d.id, d.t]));
  const can = { y: `${size1}이라 신청할 수 있습니다.`, civil: `${size1}이면 토목공사일 때만 신청할 수 있습니다.`, n: `${size1}이라 신청할 수 없습니다. 아래 심사 기준은 스스로 점검하는 데 쓸 수 있습니다.` }[q.can];
  const cut = { y: '인정을 받으면 산재보험료율이 최대 20% 내려갑니다.', big: '산재보험료율 인하는 상시 50명 미만일 때만 됩니다.', con: '건설업은 산재보험료율 인하 대상에 들어 있지 않습니다.', no: '이 업종은 산재보험료율 인하 대상에 들어 있지 않습니다. 인정은 신청할 수 있습니다.' }[q.cut] || '업종을 고르면 산재보험료율이 내려가는지 알려 드립니다.';
  return `<h1>위험성평가 인정을 준비합니다</h1><p class="hint">평가를 잘 운영하는 작은 사업장을 안전보건공단이 심사해 인정하는 제도입니다. 아래 심사 기준과 배점은 2027년 1월 1일 신청분부터 쓰는 새 표의 글 그대로입니다.</p>
<section class="card"><h2>우리 사업장이 대상인지</h2>${q.can === null ? `<p>사업장 규모를 적으면 신청할 수 있는지 알려 드립니다. ${btn('규모 적으러 가기', 'go', 'co', 't')}</p>` : `<div class="grid">${co.kind === 'con' ? '' : choose('산재보험의 업종', 'cert/sector', SECTOR, { h: '산재보험료율이 정해진 사업 종류입니다' })}<div class="f"><span>인정을 받아 본 적이 있나요</span>${seg('cert/again', [['', '처음'], ['y', '재인정']])}</div></div><p class="ans">${can} ${q.can === 'n' ? '' : cut}</p>`}<p class="note">신청 대상은 상시근로자 100명 미만 사업장과 120억원(토목공사는 150억원) 미만 건설공사입니다. 인정이 취소된 지 1년이 지나지 않았거나 최근 1년 안에 중대재해 같은 취소 사유가 있었다면 신청할 수 없습니다(고시 제22조).</p></section>
${q.cut === 'y' ? `<section class="card"><h2>산재보험료가 얼마나 줄어드는지</h2><div class="grid">${field('1년 산재보험료 (만원)', 'cert/fee', { num: 1, re: 1, ph: '예: 1000' })}${field('인정받을 날', 'cert/day', { type: 'date', re: 1, h: '어림잡아 적으세요' })}</div>${P ? `<table class="tblx"><thead><tr><th>보험연도</th><th>앞 해의 인정 일수</th><th>인하율</th><th>줄어드는 보험료</th></tr></thead><tbody>${P.rows.map(r => `<tr><td>${r.year}년</td><td>${r.days}일</td><td>${pct(r.rate)}</td><td>${r.won === null ? '' : man(r.won)}</td></tr>`).join('')}</tbody>${P.total === null ? '' : `<tfoot><tr><th colspan="3">모두</th><td><b>${man(P.total)}</b></td></tr></tfoot>`}</table>` : '<p class="empty">두 칸을 적으면 해마다 줄어드는 금액이 나옵니다.</p>'}<p class="note">해마다 보험료가 같다고 보고 셈한 어림값입니다. 출퇴근재해 몫의 요율은 내려가지 않아 실제 금액은 이보다 조금 적습니다. 인정기간에 중대재해가 나면 인정이 취소되고, 줄여 받은 보험료를 다시 냅니다. 근거: 고용산재보험료징수법 제15조, 같은 법 시행령 제18조의2부터 제18조의4까지.</p></section>` : ''}
<section class="card"><h2>심사 기준 ${CERTN}개 가운데 ${R.filter(r => r.ok).length}개의 기록이 있습니다</h2><p class="lead">기록이 있는지만 봅니다. 점수는 공단이 현장에서 매깁니다. 네 영역이 저마다 70점 이상이고 종합점수가 90점 이상이어야 인정을 받습니다.</p>${CERT.map(g => `<h3>${esc(g.t.replace(/^\S+ /, ''))} <small>종합점수의 ${g.w}%</small></h3><ul class="ck">${R.filter(r => r.area === g.t).map(r => `<li><i>${SHAPE[r.ok ? 'low' : 'mid']}</i><div><b>${esc(r.t)}</b>${r.ok ? `<small>${r.say}</small>` : r.miss.map(m => `<small>${esc(m.m)} <button type="button" class="tx" data-do="miss" data-x="${esc([m.go, m.row, m.at].join('|'))}">채우기</button></small>`).join('')}</div><span>${r.pt}점</span><div class="dcs">${r.docs.map(k => `<button type="button" class="tx" data-do="doc" data-x="${k}">${esc(D17[k])}</button>`).join('')}</div></li>`).join('')}</ul>`).join('')}<div class="row end">${btn('인정심사 준비표 뽑기', 'doc', 'cert', 'p')}${btn('방침과 연간 계획 뽑기', 'doc', 'plan')}</div></section>
<section class="card"><h2>방침과 올해 목표</h2><p class="lead">사업주가 정합니다. 적은 글은 방침과 연간 계획 서류에 그대로 들어갑니다.</p>${area('방침', 'cert/policy', { rows: 5, ph: '일하는 사람의 안전을 어떻게 지킬지 사업주의 말로 적습니다' })}${c.policy.trim() ? '' : `<div class="row">${btn('보기 글 넣고 고치기', 'policy')}</div>`}<div class="f wide"><span>올해 목표</span>${c.goals.map((_, i) => `<input data-b="cert/goals/${i}" value="${esc(c.goals[i])}" aria-label="목표 ${i + 1}">`).join('')}</div>${c.goals.some(g => !g.trim()) ? `<div class="tags sm">${goalsOf(a).filter(t => !c.goals.includes(t)).map(t => `<button type="button" class="tag" data-do="goal" data-x="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}</section>
<section class="card"><h2>교육</h2><p class="lead">안전보건공단이 여는 사업주 교육과 평가담당자 교육을 마치면 교육 확인서를 받습니다. 이 두 교육의 배점이 30점입니다.</p><div class="grid">${field('사업주가 마친 날', 'cert/eduOwner', { type: 'date', re: 1 })}${field('평가 담당자가 마친 날', 'cert/eduMgr', { type: 'date', re: 1 })}${field('근로자에게 교육한 날', 'cert/eduAll', { type: 'date', re: 1, h: '위험성평가를 넣은 안전보건교육' })}</div><div class="row">${btn('교육 일지 뽑기', 'doc', 'edu')}</div></section>
<section class="card"><h2>안전보건 예산</h2>${c.budget.length ? `<div class="bud"><p><span>항목</span><span>편성 (만원)</span><span>쓴 금액 (만원)</span></p>${c.budget.map((b, i) => `<div><input data-b="cert/budget/${i}/t" value="${esc(b.t)}" aria-label="예산 항목"><input data-b="cert/budget/${i}/plan" value="${esc(b.plan)}" inputmode="decimal" aria-label="편성한 금액"><input data-b="cert/budget/${i}/used" value="${esc(b.used)}" inputmode="decimal" aria-label="쓴 금액"><button type="button" class="tx" data-do="delbud" data-x="${i}" aria-label="${esc(b.t || '이 줄')} 빼기">빼기</button></div>`).join('')}</div>` : '<p class="lead">심사는 예산을 세운 것과 실제로 쓴 것을 함께 봅니다. 영수증도 모아 두세요.</p>'}<div class="tags sm">${BUDGET.filter(t => !c.budget.some(b => b.t === t)).map(t => `<button type="button" class="tag" data-do="addbud" data-x="${esc(t)}">${esc(t)} 더하기</button>`).join('')}<button type="button" class="tag" data-do="addbud" data-x="">직접 쓰기</button></div></section>
<section class="card"><h2>안전점검과 산업재해</h2><div class="f"><span>작업 전 안전점검을 하고 있나요</span>${seg('cert/tbm', [['y', '하고 기록을 남김'], ['n', '아직 안 함']])}</div><div class="f"><span>최근 1년 동안 산업재해가 있었나요</span>${seg('cert/acc', [['n', '없었음'], ['y', '있었음']])}${c.acc === 'y' ? '<small>산업재해가 난 뒤에 수시평가를 하지 않았거나 알맞은 개선대책을 이행하지 않았으면 종합점수에서 5점을 깎습니다.</small>' : ''}</div><div class="row">${btn('안전점검회의 일지 뽑기', 'doc', 'tbm')}</div></section>
<section class="card"><h2>신청하고 심사받는 순서</h2><ol class="how"><li>위험성평가를 개선대책 이행과 결과 알리기까지 마칩니다.</li><li>산업안전포털의 사업신청·조회에서 위험성평가 인정을 신청하거나, 관할 안전보건공단에 인정신청서를 냅니다.</li><li>공단 직원이 사업장에 와서 현장심사를 합니다. 심사 전날부터 거꾸로 ${c.again === 'y' ? '3년' : '1년'} 안에 한 평가를 봅니다.</li><li>현장심사를 마친 날부터 1개월 안에 인정 여부가 정해집니다.</li><li>상시 50명 미만 제조업 등은 재해예방활동 인정 신청서와 상시근로자 수를 증명하는 서류를 공단에 따로 내야 산재보험료율이 내려갑니다.</li><li>인정은 3년 동안 유효합니다. 이어서 받으려면 끝나기 3개월 전부터 다시 신청합니다.</li></ol><p class="note">상시 50명 미만 사업장과 120억원(토목공사는 150억원) 미만 건설공사는 공단에 위험성평가 컨설팅 지원을 신청할 수 있습니다(고시 제31조). 인정을 받으면 정부가 따로 정한 안전보건감독이 유예될 수 있고, 정부 포상이나 표창에 먼저 추천될 수 있습니다(고시 제33조).</p></section>`;
}

// ---------- 6 서류
function viewDocs() {
  const a = A(), d = DOCS.find(x => x.id === doc), badge = { need: '필요', good: '', skip: '생략 가능' };
  return `<h1>서류를 뽑습니다</h1><div class="docs"><div class="dl"><div class="row">${btn('필요한 서류 모두 인쇄', 'printall', '', 'p')}${btn(DEMO ? '엑셀 저장 (정식판)' : '엑셀로 저장', 'xlsx')}</div><p class="lead">인쇄 창에서 대상을 PDF로 저장으로 바꾸면 파일이 됩니다.</p><ul>${DOCS.map(x => { const n = needOf(x.id, S, a); return `<li><button type="button" data-do="doc" data-x="${x.id}"${x.id === doc ? ' aria-current="true"' : ''}><b>${esc(x.t)}${badge[n] ? ` <em class="${n}">${badge[n]}</em>` : ''}</b><small>${esc(x.d)}</small></button></li>`; }).join('')}</ul></div>
<div class="pv"><div class="row"><b>${esc(d.t)}</b>${doc === 'tbm' ? `<label>시작일<input type="date" data-b="opt/tbm/from" data-re value="${esc(opt.tbm.from || a.start || today())}"></label><label>날수<input type="number" min="1" max="60" data-b="opt/tbm/days" data-n data-re value="${opt.tbm.days}"></label><label class="ck"><input type="checkbox" data-b="opt/tbm/sat" data-re${opt.tbm.sat ? ' checked' : ''}>토요일 포함</label>` : ''}${doc === 'always' ? `<label>달<input type="month" data-b="opt/always/from" data-re value="${esc((opt.always.from || a.start || today()).slice(0, 7))}"></label>` : ''}${btn('이 서류 인쇄', 'print', doc)}</div><div class="scroll"><article class="paper ${d.land ? 'land' : 'port'} d-${doc}">${page(doc)}</article></div></div></div>`;
}
const optOf = id => id === 'tbm' ? { ...opt.tbm, from: opt.tbm.from || A().start || today(), days: Math.min(60, Math.max(1, Number(opt.tbm.days) || 22)) } : id === 'always' ? { from: ((opt.always.from || A().start || today()).slice(0, 7)) + '-01' } : id === 'cert' ? { today: today() } : id === 'cover' ? { list: DOCS.map(d => d.id).filter(k => k !== 'cover' && needOf(k, S, A()) === 'need') } : {};
const page = id => (DEMO ? '<p class="demo">체험판으로 만든 문서</p>' : '') + render(id, S, A(), X, optOf(id));
function print(ids) {
  const box = $('#print'), t = document.title; box.innerHTML = ids.map(id => { const d = DOCS.find(x => x.id === id); return `<section class="pg ${d.land ? 'land' : 'port'}"><div class="paper ${d.land ? 'land' : 'port'} d-${id}">${page(id)}</div></section>`; }).join('');
  document.title = fname(ids.length > 1 ? '위험성평가_서류' : DOCS.find(d => d.id === ids[0]).t.replace(/ /g, '_'), 'pdf').replace(/\.pdf$/, ''); const done = () => { box.innerHTML = ''; document.title = t; removeEventListener('afterprint', done); }; addEventListener('afterprint', done); window.print();
}

// ---------- 작은 창
function dialog(html, label) { const d = $('#dlg'); d.innerHTML = `<div class="dh"><h2>${label}</h2><button type="button" class="tx" data-do="close">닫기</button></div>${html}`; if (!d.open) d.showModal(); d.scrollTop = 0; }
function lawBox(ref, q) { const k = ref.match(/^[^①-⑳ ]+/)[0], w = X.law[k]; if (!w) return; const n = s => s.replace(/\s+/g, ''), mark = t => { const i = n(t).indexOf(n(q)); if (i < 0) return esc(t); let a = -1, b = -1, c = 0; for (let j = 0; j < t.length; j++) { if (/\s/.test(t[j])) continue; if (c === i) a = j; c++; if (c === i + n(q).length) { b = j + 1; break; } } return a < 0 || b < 0 ? esc(t) : esc(t.slice(0, a)) + '<mark>' + esc(t.slice(a, b)) + '</mark>' + esc(t.slice(b)); };
  dialog(`<div class="lawt">${w.n.map(([lv, m, t]) => `<p class="l${lv}">${m ? esc(m) + ' ' : ''}${mark(t)}</p>`).join('')}</div><p class="lead">${esc(X.basis)}</p>`, `${esc(reflabel(k))} ${esc(w.t)}`); }
function fineBox(k) { const x = audit(S, A(), today()).find(q => q.k === k), won = n => n.toLocaleString('ko-KR') + '만원', from = fineFrom(S.co), rate = fineRate(S.co), line = (t, L) => `<tr><th>${t}</th>${L.map(w => `<td class="c">${won(w)}</td>`).join('')}</tr>`;
  dialog(`<p>${esc(x.what)}</p><table class="crit"><tr><th></th><th>1차 위반</th><th>2차 위반</th><th>3차 이상</th></tr>${line('별표 35의 금액', x.won)}${rate < 1 ? line(`우리 규모에서는 ${Math.round(rate * 100)}%`, x.won.map(w => fineWon(w, rate))) : ''}</table>${x.half ? `<p>일정이나 결과 가운데 하나만 알리지 않으면 ${x.half.map(w => won(fineWon(w, rate))).join(', ')}입니다.</p>` : ''}<h3>${x.ok ? '채워졌습니다' : '채울 것'}</h3>${x.ok ? '<p>기록에 필요한 내용이 모두 있습니다.</p>' : `<ul class="miss">${x.miss.map(m => `<li><span>${esc(m.m)}</span>${btn('채우러 가기', 'miss', `${m.go}|${m.row || ''}`, 't')}</li>`).join('')}</ul>`}<p class="lead">근거: 산업안전보건법 ${esc(reflabel(x.law).replace('법 ', ''))}, 시행령 별표 35 제4호 ${esc(x.by)}${rate < 1 ? ', 규모에 따른 비율은 같은 별표 제3호' : ''}. ${from ? esc(fineNote(S.co)) + '.' : '상시 50명 이상(건설업은 공사금액 50억원 이상)은 2027년 1월 1일부터, 그 밖은 2028년 1월 1일부터 적용됩니다.'} 실제 부과 여부와 금액은 노동청이 판단합니다.</p>`, x.t); }
function fullBox(u) { const O = X.units.filter(x => !x.lock).map(x => esc(x.name)); dialog(`<p>${u ? `${esc(u.name)}의 위험요인과 조문은 정식판에 들어 있습니다.` : '엑셀 저장은 정식판에서 됩니다.'} 이 체험판에는 ${O.join(', ')}만 들어 있습니다.</p><h3>정식판에서 되는 것</h3><ul class="dot"><li>작업 ${X.units.length}종을 한 평가에 함께 담기</li><li>위험성평가표와 기록을 엑셀로 저장</li><li>체험판 표시 없이 인쇄</li><li>빈 서식과 작업별 현장 점검지 PDF, 위험요인 자료집 엑셀</li></ul>${WEB && (u || WEB.shop) ? `<div class="row">${WEB.shop ? `<a class="b p" href="${esc(WEB.shop)}">정식판 ${esc(WEB.price)}원 보기</a>` : ''}${u ? `<a class="b" href="${esc(WEB.dir + u.id)}/">이 작업의 체험판 열기</a>` : ''}</div>` : ''}`, u ? '정식판에 있는 작업입니다' : '정식판에 있는 기능입니다'); }
function fileBox() { dialog(`<h3>평가 목록</h3><ul class="miss">${S.list.map(a => `<li><span>${esc((a.start || '날짜 없음') + ' ' + KIND[a.kind].t + (a.place ? ', ' + a.place : ''))}<small>작업 ${new Set(a.rows.map(r => r.u)).size}종, 위험요인 ${a.rows.length}개</small></span>${a.id === S.cur ? '<b>보는 중</b>' : btn('열기', 'open', a.id, 't')}${btn('지우기', 'del', a.id, 't')}</li>`).join('')}</ul><div class="row">${btn('새 평가 만들기', 'new')}</div><h3>파일로 저장</h3><p class="lead">다른 컴퓨터로 옮기거나 백업할 때 씁니다. 적은 내용은 이 컴퓨터 밖으로 나가지 않습니다.</p><div class="row">${btn('파일로 저장', 'export')}${btn('파일 불러오기', 'import')}</div>`, '평가 관리'); }

// ---------- 그리기
const VIEW = { co: viewCo, pick: viewPick, join: viewJoin, rate: viewRate, follow: viewFollow, docs: viewDocs, cert: viewCert };
function draw(keep = true) { const m = $('#main'), y = scrollY, l = $('.list')?.scrollTop, f = document.activeElement, k = f && m.contains(f) ? sig(f) : null, e = $('#ed')?.scrollTop; m.innerHTML = VIEW[view](); rail(); fit(); if (keep) { scrollTo(0, y); if ($('.list') && l) $('.list').scrollTop = l; if ($('#ed') && e) $('#ed').scrollTop = e; if (k) $$('button,input,select,textarea', m).find(x => sig(x) === k)?.focus({ preventScroll: true }); } else scrollTo(0, 0); names(); }
// 이름 자동 완성 목록은 바뀌었을 때만 다시 만든다. 목록에 이어진 칸이 많으면 새로 만드는 데 시간이 걸린다
let named = ''; function names() { const h = [...new Set(A().people.map(p => p.name).concat(A().mgr, A().lead).filter(Boolean))].map(n => `<option value="${esc(n)}">`).join(''); if (h !== named) $('#names').innerHTML = named = h; }
// 서류 미리보기를 칸 너비에 맞춘다
function fit() { const b = $('.scroll'), w = $('.scroll .paper'); if (!b || !w) return; const mm = w.classList.contains('land') ? 297 : 210; b.style.setProperty('--z', Math.min(1.15, (b.clientWidth - 36) / (mm * 96 / 25.4)).toFixed(4)); }
addEventListener('resize', fit);
const sig = e => e.id || [e.dataset.do, e.dataset.x, e.dataset.set, e.dataset.tg, e.dataset.b, e.dataset.add].join('~');
const go = (v, id) => { view = v; more = false; if (id) { sel = id; tab = R(id)?.u; } if ($('#dlg').open) $('#dlg').close(); draw(false); $('#main').focus({ preventScroll: true }); };
const step = () => { more = false; const a = A(), L = a.rows, i = L.findIndex(r => r.id === sel), N = [...L.slice(i + 1), ...L.slice(0, i)].find(r => OPEN.includes(status(a, r))); if (N) { sel = N.id; tab = N.u; draw(); $('#ed').scrollTop = 0; if (innerWidth < 900) $('#ed').scrollIntoView(); } else { toast('모든 위험을 정했습니다'); if (!A().planned) { A().planned = today(); dirty(); } go('follow'); } };

const DO = {
  go: x => go(x), close: () => $('#dlg').close(), law: x => { const i = x.indexOf('|'); lawBox(x.slice(0, i), x.slice(i + 1)); }, fine: fineBox, files: fileBox, miss: x => { const [v, r, p] = x.split('|'); go(v, r || undefined); if (p) ($(`[data-b="${p}"]`) || $(`[data-set^="${p}|"]`) || (p.startsWith('cert/budget') && $('[data-do="addbud"]')))?.focus(); },
  policy: () => { S.cert.policy = POLICY; dirty(); draw(); $('[data-b="cert/policy"]').focus(); }, goal: x => { const i = S.cert.goals.findIndex(g => !g.trim()); if (i < 0) return; S.cert.goals[i] = x; dirty(); draw(); },
  addbud: x => { S.cert.budget.push({ t: x, plan: '', used: '' }); dirty(); draw(); $(`[data-b="cert/budget/${S.cert.budget.length - 1}/${x ? 'plan' : 't'}"]`).focus(); }, delbud: x => { S.cert.budget.splice(+x, 1); dirty(); draw(); }, jump: x => { more = true; view = 'rate'; sel = x; tab = R(x).u; draw(false); },
  method: x => { const a = A(); if (a.method !== x && a.rows.some(r => level(a, r)) && !confirm('평가 방법을 바꾸면 위험성을 다시 정해야 합니다. 바꿀까요?')) return; a.method = x; dirty(); draw(); }, crit: () => { openCrit = !openCrit; draw(); },
  unit: x => { const u = UNIT[x], a = A(), on = a.rows.some(r => r.u === x); if (u.lock) return fullBox(u); if (on && touched(a, x) && !confirm(`${u.name}에 적은 내용이 지워집니다. 뺄까요?`)) return; pickUnit(a, u, !on); dirty(); draw(); },
  preset: x => { const a = A(), L = X.preset[x][1].filter(k => UNIT[k] && !UNIT[k].lock), all = L.length && L.every(k => a.rows.some(r => r.u === k)); if (!L.length) return toast('이 묶음의 작업은 정식판에 있습니다'); const T = X.preset[x][1].length; if (L.length < T && !all) toast(`${X.preset[x][0]} 묶음 ${T}종 가운데 체험판에 있는 ${L.length}종을 골랐습니다`); if (all) { if (L.some(k => touched(a, k))) return toast('적은 내용이 있는 작업은 하나씩 빼 주세요'); L.forEach(k => pickUnit(a, UNIT[k], false)); } else L.forEach(k => pickUnit(a, UNIT[k], true)); dirty(); draw(); },
  own: () => { const t = $('#own').value.trim(); if (!t) return $('#own').focus(); const a = A(), u = uid('u'); a.rows.push({ ...rowOf({ id: u, name: t }, { s: '', type: '', cls: '', law: [] }, null), use: true }); tab = u; sel = a.rows.at(-1).id; dirty(); go('rate', sel); }, drop: x => { const a = A(); if (!confirm('이 작업과 적은 내용을 지울까요?')) return; a.rows = a.rows.filter(r => r.u !== x); dirty(); draw(); },
  tab: x => { tab = x; sel = null; more = false; draw(); }, sel: x => { sel = x; more = false; draw(); $('#ed').scrollTop = 0; if (innerWidth < 900) $('#ed').scrollIntoView({ behavior: 'smooth' }); }, nextrow: step, more: () => { more = true; draw(); },
  addrow: x => { const a = A(), i = a.rows.map(r => r.u).lastIndexOf(x), n = { ...rowOf({ id: x, name: a.rows[i].unit }, { s: '', type: '', cls: '', law: [] }, null), use: true }; a.rows.splice(i + 1, 0, n); sel = n.id; dirty(); draw(); $('#ed textarea')?.focus(); }, delrow: x => { const a = A(); a.rows = a.rows.filter(r => r.id !== x); sel = null; dirty(); draw(); },
  mat: x => { const [id, af, f, g] = x.split('|'), r = R(id); if (af === '1') { r.af = +f; r.ag = +g; } else { r.f = +f; r.g = +g; } dirty(); draw(); },
  addnow: () => { const e = $('[data-add=now]'), t = e.value.trim(); if (!t) return e.focus(); const r = R(sel); if (!r.now.includes(t)) r.now.push(t); dirty(); draw(); $('[data-add=now]').focus(); },
  fix: x => { const i = x.indexOf('|'), k = x.slice(0, i), t = x.slice(i + 1), r = R(sel), j = r.fix.findIndex(f => f.t === t); if (j < 0) r.fix.push({ k, t, who: r.fix.at(-1)?.who || '', due: r.fix.at(-1)?.due || '', done: '' }); else r.fix.splice(j, 1); more = true; dirty(); draw(); },
  addfix: () => { const e = $('[data-add=fix]'), t = e.value.trim(); if (!t) return e.focus(); const r = R(sel); r.fix.push({ k: $('#fk').value, t, who: r.fix.at(-1)?.who || '', due: r.fix.at(-1)?.due || '', done: '' }); more = true; dirty(); draw(); }, delfix: x => { R(sel).fix.splice(+x, 1); more = true; dirty(); draw(); },
  addp: x => { const p = { id: uid('p'), name: '', role: x, dept: '', works: [] }; A().people.push(p); dirty(); draw(); $(`[data-b="p/${p.id}/name"]`).focus(); }, delp: x => { const a = A(), p = a.people.find(q => q.id === x); if (p.name && !confirm(`${p.name} 님을 뺄까요?`)) return; a.people = a.people.filter(q => q.id !== x); dirty(); draw(); },
  doc: x => { doc = x; if (view !== 'docs') go('docs'); else { draw(); $('.scroll').scrollTop = 0; if (innerWidth < 900) $('.pv').scrollIntoView(); } }, print: x => print([x]), printall: () => print(['cover', ...DOCS.map(d => d.id).filter(k => k !== 'cover' && needOf(k, S, A()) === 'need')]),
  xlsx: () => { if (DEMO) return fullBox(); down(fname('위험성평가표', 'xlsx'), xlsx(sheets(S, A(), X, today()), { title: '위험성평가표', by: S.co.name }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); toast('엑셀 파일을 저장했습니다'); },
  export: () => { down(fname('위험성평가_저장파일', 'json'), JSON.stringify(S), 'application/json'); toast('저장 파일을 내려받았습니다'); }, import: () => $('#file').click(),
  new: () => { const o = A(), a = newAssess({ lead: o.lead, mgr: o.mgr, method: o.method }); S.list.push(a); S.cur = a.id; dirty(); go('co'); }, open: x => { S.cur = x; sel = tab = null; dirty(); go('co'); },
  del: x => { const a = S.list.find(q => q.id === x); if (!confirm(`${a.start || '날짜 없는'} ${KIND[a.kind].t}를 지울까요? 되돌릴 수 없습니다.`)) return; S.list = S.list.filter(q => q.id !== x); if (!S.list.length) S.list.push(newAssess()); if (S.cur === x) S.cur = S.list[0].id; sel = tab = null; dirty(); draw(); fileBox(); },
  clone: () => { const o = A(), n = cloneNext(S, o, D.ok(o.start) ? D.year(o.start, 1) : ''); S.list.push(n); S.cur = n.id; sel = tab = null; dirty(); toast('끝난 개선대책을 지금 하는 조치로 옮겼습니다'); go('co'); }, spot: () => { const o = A(), a = newAssess({ kind: 'spot', lead: o.lead, mgr: o.mgr, method: o.method, place: o.place }); S.list.push(a); S.cur = a.id; sel = tab = null; dirty(); go('co'); },
  sample: () => { const s = sample(X, today()); if (fresh()) S = s; else { toast('이미 적은 내용이 있어 예시를 열지 않았습니다'); return; } sel = tab = null; dirty(); toast('예시입니다. 평가 관리에서 지울 수 있습니다'); go('rate'); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do],[data-set],[data-tg]'); if (!b) return; const d = b.dataset;
  if (d.do) return DO[d.do](d.x ?? '');
  if (d.set) { const i = d.set.lastIndexOf('|'), p = d.set.slice(0, i), v = d.set.slice(i + 1); if (p.endsWith('/use')) { put(p, v === '1'); if (v === '0') { dirty(); return step(); } } else put(p, v); dirty(); return draw(); }
  const i = d.tg.indexOf('|'), L = got(d.tg.slice(0, i)), v = d.tg.slice(i + 1), j = L.indexOf(v); if (j < 0) L.push(v); else L.splice(j, 1); dirty(); draw();
});
document.addEventListener('input', e => { const t = e.target; if (t.id === 'q') { find = t.value; const a = A(), on = u => a.rows.some(r => r.u === u), q = find.trim(); $('#plist').innerHTML = pickList(X.units.filter(u => !q || [u.name, u.group, u.who, ...u.kw].some(x => x.includes(q))), on, [...new Set(X.units.map(u => u.group))]); return; } if (!t.dataset.b || t.dataset.re !== undefined && t.type !== 'text') return; put(t.dataset.b, t.dataset.n !== undefined ? Number(t.value) || 1 : t.value); dirty(); });
document.addEventListener('change', e => { const t = e.target; if (t.id === 'cur') { S.cur = t.value; sel = tab = null; dirty(); return draw(false); } if (t.id === 'file') return readFile(t); if (!t.dataset.b) return; put(t.dataset.b, t.type === 'checkbox' ? t.checked : t.dataset.n !== undefined ? Number(t.value) || 1 : t.value); dirty(); if (t.dataset.re !== undefined) draw(); else if (t.dataset.lazy !== undefined) { const s = $('.list button[aria-current] small'); if (s && R(sel)) s.textContent = STAT[status(A(), R(sel))]; } });
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; const t = e.target; if (t.dataset?.add) { e.preventDefault(); DO['add' + t.dataset.add](); } if (t.id === 'own') { e.preventDefault(); DO.own(); } });
async function readFile(t) { const f = t.files[0]; t.value = ''; if (!f) return; let o = null; try { o = sane(JSON.parse(await f.text())); } catch { /* 아래에서 알린다 */ } if (!o) return toast('이 프로그램에서 저장한 파일이 아닙니다'); if ((S.co.name || A().rows.length) && !confirm('지금 화면의 내용을 불러온 파일로 바꿀까요?')) return; S = o; sel = tab = null; dirty(); go('co'); toast('불러왔습니다'); }
addEventListener('beforeunload', () => { clearTimeout(timer); save(); });
if (ONE && !S.co.name && !A().rows.length) pickUnit(A(), UNIT[ONE], true);
draw(false); save();
window.__app = { S: () => S, A, X, go, DO, audit: () => audit(S, A(), today()), page, cert: () => certRows(S, A(), today()), sheets: () => sheets(S, A(), X, today()), book: () => xlsx(sheets(S, A(), X, today())), set: s => { S = sane(s); sel = tab = null; draw(false); }, sample: () => sample(X, today()) };

return {  };
})();