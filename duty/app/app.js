const $engine = (() => {

// 회사 정보로 해당하는 의무를 가려내는 계산. 화면과 상관없는 함수만 둔다
const num = v => { const s = String(v ?? '').replace(/,/g, '').trim(); return s === '' || isNaN(Number(s)) ? null : Number(s); };
const row = s => { const m = String(s ?? '').match(/^(\d+)(?:의\d+)?$/); return m ? Number(m[1]) : null; };
const won = n => n >= 10000 ? `${(n / 10000).toLocaleString('ko-KR')}조원` : `${n.toLocaleString('ko-KR')}억원`;
const n0 = n => Number(n).toLocaleString('ko-KR');

// ---------- 별표의 기준. 줄 번호로 정한다
// boss 시행령 별표 2, safe 별표 3, health 별표 5, com 별표 9, rule 시행규칙 별표 2
const TBLNAME = { boss: '안전보건관리책임자', safe: '안전관리자', safe2: '안전관리자 2명 이상', safeonly: '전담 안전관리자', health: '보건관리자', health2: '보건관리자 2명 이상', healthonly: '전담 보건관리자', mgr: '안전보건관리담당자', com: '산업안전보건위원회', rule: '안전보건관리규정', chief: '안전보건총괄책임자' };
const TBLREF = { boss: '시행령 별표 2', safe: '시행령 별표 3', safe2: '시행령 별표 3', safeonly: '시행령 제16조제2항', health: '시행령 별표 5', health2: '시행령 별표 5', healthonly: '시행령 제20조제2항', mgr: '시행령 제24조제1항', com: '시행령 별표 9', rule: '시행규칙 별표 2', chief: '시행령 제52조' };
const CUT = {
  boss: (r, x) => r <= 22 ? { emp: 50 } : r <= 32 ? { emp: 300 } : r === 33 ? { amt: 20 } : { emp: 100 },
  // 제37호 부동산업은 100명이지만 부동산 관리업은 50명
  safe: (r, x, b) => r === 49 ? { amt: x.undersub ? 100 : 50 } : { emp: (r === 37 && !b.f.includes('estate')) || r === 40 ? 100 : 50 },
  safe2: (r, x) => r === 49 ? { amt: 800 } : { emp: r <= 27 ? 500 : 1000 },
  safeonly: (r, x) => r === 49 ? { amt: x.civil ? 150 : 120 } : { emp: 300 },
  health: (r, x) => r === 44 ? { amt: x.civil ? 1000 : 800, emp: 600 } : { emp: r === 35 ? 100 : 50 },
  health2: (r, x) => r === 44 ? { amt: x.civil ? 2400 : 2200, emp: 1200 } : { emp: r <= 22 ? 500 : r === 23 ? 1000 : 5000 },
  healthonly: () => ({ emp: 300 }),
  com: (r, x) => r <= 9 ? { emp: 50 } : r <= 19 ? { emp: 300 } : r === 20 ? { amt: x.civil ? 150 : 120 } : { emp: 100 },
  rule: r => r <= 10 ? { emp: 300 } : { emp: 100 },
};
const ROWOF = { safe2: 'safe', safeonly: 'safe', health2: 'health', healthonly: 'health' };
// 안전보건총괄책임자를 두는 사업이면 우리 사업장에서 일하는 관계수급인의 근로자도 더해 센다 (시행령 제16조제3항, 제20조제3항)
const SUM = ['safe', 'safe2', 'safeonly', 'health', 'health2', 'healthonly'];
// 회사 정보를 계산에 쓸 모양으로 바꾼다
function read(co, BIZBY) {
  const b = BIZBY[co.biz] || null, emp = num(co.emp), all = num(co.all) ?? emp, x = co.x || {}, sub = x.sub ? num(co.subn) ?? 0 : 0;
  return { b, emp, all: all === null ? null : Math.max(all, emp ?? 0), tot: emp === null ? null : emp + sub, sub, amt: b?.f.includes('con') ? num(co.amt) : 0, x, con: !!b?.f.includes('con') };
}
// 규모가 모자라 판단하지 못하는 칸
const lack = c => [!c.b && 'biz', c.emp === null && 'emp', c.con && c.amt === null && 'amt'].filter(Boolean);

// ---------- 조건 하나를 보고 참인지와 까닭을 돌려준다
const FLAG = { mfg: ['제조업임', '제조업이 아님'], con: ['건설업임', '건설업이 아님'], mgr: ['안전보건관리담당자를 두는 업종임', '안전보건관리담당자를 두는 업종이 아님'], plan: ['유해위험방지계획서를 내는 업종임', '유해위험방지계획서를 내는 업종이 아님'], tour2: ['순회점검을 2일에 1회 하는 업종임', '순회점검을 1주일에 1회 하는 업종임'], half: ['교육시간을 절반으로 하는 업종임', '교육시간을 절반으로 하는 업종이 아님'], ship: ['선박 및 보트 건조업임', '선박 및 보트 건조업이 아님'], gen50: ['총괄책임자 기준이 50명인 업종임', '총괄책임자 기준이 100명인 업종임'], estate: ['부동산업임', '부동산업이 아님'] };
const NUM = { emp: ['이 사업장 상시근로자', '명'], all: ['회사 전체 상시근로자', '명'], tot: ['협력업체를 더한 상시근로자', '명'], amt: ['공사금액', '억원'] };
function table(k, c) {
  const b = c.b; if (!b) return { v: null, t: '' };
  if (k === 'mgr') {
    if (!b.f.includes('mgr')) return { v: false, t: '안전보건관리담당자를 두는 업종이 아님' }; if (c.emp === null) return { v: null, t: '' };
    const v = c.emp >= 20 && c.emp < 50; if (v && (table('safe', c).v || table('health', c).v)) return { v: false, t: '안전관리자나 보건관리자를 두는 사업장임' }; // 법 제19조제1항 단서
    return { v, t: `이 사업장 상시근로자 ${n0(c.emp)}명 (기준 20명 이상 50명 미만)` };
  }
  if (k === 'chief') { if (!c.x.sub) return { v: false, t: '우리 사업장 안에서 일하는 협력업체가 없음' }; if (c.con) return c.amt === null ? { v: null, t: '' } : { v: c.amt >= 20, t: `협력업체 몫을 더한 공사금액 ${won(c.amt)} (기준 20억원 이상)` }; const n = b.f.includes('gen50') ? 50 : 100; return c.tot === null ? { v: null, t: '' } : { v: c.tot >= n, t: `협력업체를 더한 상시근로자 ${n0(c.tot)}명 (기준 ${n}명 이상)` }; }
  const r = row(b[ROWOF[k] || k]); if (r === null) return { v: false, t: `${TBLNAME[k].replace(/ 2명 이상|전담 /g, '')}를 두는 업종이 아님` };
  const q = CUT[k](r, c.x, b), P = [], sum = SUM.includes(k) && c.sub > 0 && table('chief', c).v === true, n = sum ? c.tot : c.emp;
  if (q.amt !== undefined) P.push([c.amt === null ? null : c.amt >= q.amt, c.amt === null ? '' : `공사금액 ${won(c.amt)} (기준 ${won(q.amt)} 이상)`]);
  if (q.emp !== undefined) P.push([n === null ? null : n >= q.emp, n === null ? '' : `${sum ? '협력업체를 더한' : '이 사업장'} 상시근로자 ${n0(n)}명 (기준 ${n0(q.emp)}명 이상)`]);
  const on = P.find(p => p[0]); if (on) return { v: true, t: on[1] }; if (P.some(p => p[0] === null)) return { v: null, t: '' }; return { v: false, t: P.map(p => p[1]).join(', ') };
}
function atom(s, c, FACTBY) {
  if (s[0] === '!') { const r = atom(s.slice(1), c, FACTBY); return { ...r, v: r.v === null ? null : !r.v, not: 1 }; }
  let m = s.match(/^(emp|all|tot|amt)(>=|<)(\d+)$/); if (m) { const v = c[m[1]], [a, u] = NUM[m[1]], n = Number(m[3]); return v === null ? { v: null, t: '' } : { v: m[2] === '<' ? v < n : v >= n, t: `${a} ${m[1] === 'amt' ? won(v) : n0(v) + u} (기준 ${m[1] === 'amt' ? won(n) : n0(n) + u} ${m[2] === '<' ? '미만' : '이상'})` }; }
  m = s.match(/^tbl\.(\w+)$/); if (m) { if (!TBLNAME[m[1]]) throw new Error('모르는 조건 ' + s); return table(m[1], c); }
  m = s.match(/^b\.(\w+)$/); if (m) { if (!FLAG[m[1]]) throw new Error('모르는 조건 ' + s); if (!c.b) return { v: null, t: '' }; const v = c.b.f.includes(m[1]); return { v, t: FLAG[m[1]][v ? 0 : 1] }; }
  const f = FACTBY[s]; if (!f) throw new Error('모르는 조건 ' + s); return { v: !!c.x[s], t: c.x[s] ? f.y : '', f: f.t };
}
// 한 줄: | 또는, & 그리고
function line(s, c, FACTBY) {
  if (!s) return { v: true, why: [], f: [] }; const alt = s.split('|').map(a => a.split('&').map(x => atom(x, c, FACTBY)));
  const ok = alt.filter(a => a.every(x => x.v)); if (ok.length) { const y = [...new Set(ok.flat().filter(x => !x.not && x.t).map(x => x.t))]; return { v: true, why: y.length ? y : [...new Set(ok.flat().filter(x => x.not && x.t).map(x => x.t))], f: [] }; }
  if (alt.some(a => a.every(x => x.v !== false))) return { v: null, why: [], f: [] };
  const no = alt.map(a => a.filter(x => x.v === false)); return { v: false, why: [...new Set(no.flat().filter(x => x.t).map(x => x.t))], f: [...new Set(no.flat().filter(x => !x.t && x.f).map(x => x.f))] };
}
function test(when, c, FACTBY) {
  const R = when.map(s => line(s, c, FACTBY)), no = R.find(r => r.v === false);
  if (no) return { v: false, why: [...no.why, ...(no.f.length ? [`고르지 않은 항목: ${no.f.slice(0, 4).join(', ')}${no.f.length > 4 ? ` 외 ${no.f.length - 4}개` : ''}`] : [])] };
  if (R.some(r => r.v === null)) return { v: null, why: [] }; return { v: true, why: [...new Set(R.flatMap(r => r.why))] };
}
// ---------- 시행령 별표 1: 법의 일부를 적용하지 않는 사업장. d.sec 는 첫 근거 조문의 자리(check.mjs의 section)
function skip(d, c) {
  const s = d.sec; if (!s) return ''; const ex = c.b?.ex || [], head = ex.find(e => e[0] === '2') || (ex.find(e => e[0] === '3') && c.emp !== null && c.emp < 50 ? ex.find(e => e[0] === '3') : '');
  if (head && s.edu && !s.add) return `시행령 별표 1 제${head[0]}호: ${c.b.t}${head[0] === '3' ? '이면서 상시근로자 50명 미만인 사업장' : ''}에는 법 제29조와 제30조의 교육을 적용하지 않음`;
  const five = ex.find(e => e[0] === '5'); if ((five || c.x.deskonly) && (s.org || s.ed || s.con)) return `시행령 별표 1 제5호: ${c.x.deskonly ? '사무직 근로자만 일하는 사업장' : c.b.t}에는 적용하지 않음`;
  if (c.emp !== null && c.emp < 5 && (s.org || (s.ed && !s.add) || s.order)) return '시행령 별표 1 제6호: 상시근로자 5명 미만 사업장에는 적용하지 않음';
  return '';
}
function judge(d, c, FACTBY) {
  const r = test(d.when, c, FACTBY); if (r.v === null) return { v: null, why: [], by: [], cyc: d.cyc }; if (!r.v) return { v: false, why: r.why, by: [], cyc: d.cyc };
  const no = skip(d, c); if (no) return { v: false, ex: 1, why: [no], by: [], cyc: d.cyc };
  return { v: true, why: r.why.length ? r.why : ['모든 사업장'], by: (d.by || []).filter(([w]) => line(w, c, FACTBY).v).map(x => x[1]), cyc: d.cycBy ? (d.cycBy.find(([w]) => line(w, c, FACTBY).v) || [0, d.cyc])[1] : d.cyc };
}

// ---------- 날짜와 주기
const D = {
  ok: s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(new Date(s + 'T00:00:00')) && D.str(new Date(s + 'T00:00:00')) === s,
  str: d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
  day: (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return D.str(d); },
  // 같은 날이 없으면 그 달의 마지막 날 (민법 제160조)
  mon: (s, n) => { const [y, m, d] = s.split('-').map(Number), t = new Date(y, m - 1 + n, 1), last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); return D.str(new Date(t.getFullYear(), t.getMonth(), Math.min(d, last))); },
  end: (y, m) => D.str(new Date(y, m, 0)), // m월의 마지막 날. 12를 넘으면 다음 해로 넘어간다
  ko: s => D.ok(s) ? s.split('-').map(Number).join('. ') + '.' : '',
  wd: s => '일월화수목금토'[new Date(s + 'T00:00:00').getDay()],
  gap: (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5),
};
const PER = { once: '한 번', hire: '채용할 때', event: '일이 생겼을 때', always: '늘', before: '작업 전마다', day: '날마다', '2day': '2일마다', week: '주마다', month: '달마다', '2month': '두 달마다', quarter: '분기마다', half: '반기마다', year: '해마다', '2year': '2년마다', '3year': '3년마다', project: '공사마다' };
// 일정에 넣는 주기. 달, 분기, 반기, 해는 다음 기간의 마지막 날까지, 나머지는 같은 날짜로 센다
const PLAN = ['month', '2month', 'quarter', 'half', 'year', '2year', '3year'];
function next(per, last) {
  if (!D.ok(last) || !PLAN.includes(per)) return ''; const [y, m] = last.split('-').map(Number);
  return per === 'month' ? D.end(y, m + 1) : per === '2month' ? D.mon(last, 2) : per === 'quarter' ? D.end(y, (Math.ceil(m / 3) + 1) * 3) : per === 'half' ? D.end(y, m <= 6 ? 12 : 18) : per === 'year' ? D.end(y + 1, 12) : D.mon(last, per === '2year' ? 24 : 36);
}
// 아직 한 적이 없을 때: 지금 기간의 마지막 날
function first(per, today) { const [y, m] = today.split('-').map(Number); return per === 'month' ? D.end(y, m) : per === '2month' ? D.end(y, m + 1) : per === 'quarter' ? D.end(y, Math.ceil(m / 3) * 3) : per === 'half' ? D.end(y, m <= 6 ? 6 : 12) : PLAN.includes(per) ? D.end(y, 12) : ''; }
const half = s => { const [y, m] = s.split('-').map(Number); return `${y}-${m <= 6 ? 1 : 2}`; };
const halfName = h => { const [y, k] = h.split('-'); return `${y}년 ${k === '1' ? '상반기' : '하반기'}`; };
const halfRange = h => { const [y, k] = h.split('-'); return k === '1' ? [`${y}-01-01`, `${y}-06-30`] : [`${y}-07-01`, `${y}-12-31`]; };

// ---------- 과태료 (시행령 별표 35)
// 규모에 따라 줄어드는 비율. 건설공사는 공사금액으로 본다 (별표 35 제3호)
const RATE = [[1, '상시근로자 100명 이상', '공사금액 40억원 이상'], [0.9, '상시근로자 50명 이상 100명 미만', '공사금액 10억원 이상 40억원 미만'], [0.8, '상시근로자 10명 이상 50명 미만', '공사금액 3억원 이상 10억원 미만'], [0.7, '상시근로자 10명 미만', '공사금액 3억원 미만']];
const rate = c => { const n = c.con ? c.amt : c.emp, [a, b, d] = c.con ? [40, 10, 3] : [100, 50, 10]; return n === null || n >= a ? 1 : n >= b ? 0.9 : n >= d ? 0.8 : 0.7; };
// 만원 단위. 100만원이 안 되는 금액은 줄이지 않고, 줄여서 100만원 아래가 되면 100만원으로 한다 (별표 35 제1호마목)
const cut = (w, r) => w < 100 || r === 1 ? w : Math.max(100, Math.round(w * r));
// 위험성평가 과태료는 50명(건설 50억원) 이상이 2027. 1. 1., 그 밖은 2028. 1. 1.부터 (별표 35의 시행일)
const fineFrom = (code, c) => /^머의[2-6]$/.test(code) ? ((c.con ? c.amt : c.emp) >= 50 ? '2027-01-01' : '2028-01-01') : '';
function fines(d, c, FINE) { const r = rate(c); return (d.fine || []).map(([k, n]) => { const f = FINE[k][n || 0]; return { k, n: n || 0, t: f.t, s: f.s, x: f.x, base: f.w, now: f.w.map(w => w === null ? null : cut(w, r)), from: fineFrom(k, c), r }; }); }

return { num, n0, TBLNAME, TBLREF, CUT, read, lack, table, atom, line, test, skip, judge, D, PER, PLAN, next, first, half, halfName, halfRange, RATE, rate, cut, fineFrom, fines };
})();
const $state = (() => {
const { D, PLAN, next, first, half, halfRange, judge, read, num } = $engine;
// 저장하는 내용과 그 내용으로 셈하는 것들. 화면과 상관없는 함수만 둔다

// 중대재해처벌법에서 반기에 1회 이상 점검하는 일곱 가지
const SEVEN = ['sapa-risk', 'sapa-power', 'sapa-voice', 'sapa-manual', 'sapa-contract', 'sapa-law', 'sapa-edu'];
const ST = { ok: '지킴', fixed: '고쳐서 지킴', part: '일부 모자람', no: '지키지 못함', todo: '아직 확인 안 함', na: '해당 없음' };
const BAND = { ok: 'low', fixed: 'low', part: 'mid', no: 'high', todo: '', na: '' };
const ROLES = [['boss', '안전보건관리책임자'], ['chief', '안전보건총괄책임자'], ['safe', '안전관리자'], ['health', '보건관리자'], ['mgr', '안전보건관리담당자'], ['lead', '관리감독자'], ['rep', '근로자대표']];
const BUD = ['안전보건 인력', '안전시설과 방호장치', '보호구', '위험성평가 개선대책', '안전보건교육', '건강진단과 작업환경측정', '비상대응 훈련과 구급용품'];
const TEL = [['119 (화재, 구조, 구급)', '119'], ['관할 지방고용노동관서', ''], ['가까운 병원', ''], ['전기 고장', ''], ['가스 회사', ''], ['대표자', ''], ['안전보건 담당', '']];
// 표로 적는 기록. 칸 이름과 너비
const LOG = {
  bud: [['t', '항목', 3], ['plan', '편성 (만원)', 1], ['used', '쓴 금액 (만원)', 1]],
  tel: [['t', '연락할 곳', 2], ['v', '전화번호', 2]],
  sub: [['t', '업체 이름', 2], ['work', '맡긴 일', 3], ['who', '업체 책임자', 1]],
  voice: [['d', '받은 날', 1, 'date'], ['who', '낸 사람이나 부서', 1], ['t', '의견', 3], ['fix', '처리한 내용', 3], ['done', '마친 날', 1, 'date']],
  order: [['d', '받은 날', 1, 'date'], ['who', '명령한 기관', 1], ['t', '명령 내용', 3], ['due', '이행 기한', 1, 'date'], ['done', '이행한 날', 1, 'date']],
  acc: [['d', '난 날', 1, 'date'], ['who', '다친 사람', 1], ['t', '사고 내용과 원인', 3], ['fix', '재발방지 대책', 3], ['done', '마친 날', 1, 'date']],
};
const newHalf = () => ({ by: '', from: '', to: '', ceo: '', how: 'self', org: '', say: '', r: {} });
const newRec = () => ({ a: [], d: '', fix: '', need: '', due: '', done: '', na: '', note: '' });
function newState(today) {
  const h = half(today); return { v: 1, app: 'duty', co: { name: '', ceo: '', addr: '', biz: '', emp: '', all: '', amt: '', subn: '', x: {} }, who: Object.fromEntries(ROLES.map(([k]) => [k, ''])), cur: h, half: { [h]: newHalf() }, own: {}, where: {}, last: {},
    pol: { text: '', goals: ['', '', '', '', ''], day: '' }, log: { bud: BUD.map(t => ({ t, plan: '', used: '' })), tel: TEL.map(([t, v]) => ({ t, v })), sub: [], voice: [], order: [], acc: [] } };
}
// 저장 파일이나 브라우저에서 읽은 것을 바른 모양으로 맞춘다. 모르는 값은 버린다
function sane(o, today, ids) {
  if (!o || typeof o !== 'object' || o.v !== 1 || o.app !== 'duty' || !o.co || typeof o.co !== 'object') return null;
  const str = (x, n = 4000) => typeof x === 'string' ? x.slice(0, n) : typeof x === 'number' ? String(x) : '', obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, arr = x => Array.isArray(x) ? x : [], b = newState(today), day = x => D.ok(x) ? x : '';
  for (const k of ['name', 'ceo', 'addr', 'biz', 'emp', 'all', 'amt', 'subn']) b.co[k] = str(o.co[k], 200); for (const [k, v] of Object.entries(obj(o.co.x))) if (v && /^[a-z0-9]+$/.test(k)) b.co.x[k] = 1;
  for (const k of Object.keys(b.who)) b.who[k] = str(obj(o.who)[k], 100);
  const okid = k => /^[a-z][a-z0-9-]*$/.test(k) && (!ids || ids.has(k));
  for (const m of ['own', 'where']) for (const [k, v] of Object.entries(obj(o[m]))) if (okid(k) && str(v)) b[m][k] = str(v, 200); for (const [k, v] of Object.entries(obj(o.last))) if (okid(k) && day(v)) b.last[k] = v;
  b.half = {}; for (const [k, v] of Object.entries(obj(o.half))) { if (!/^20\d\d-[12]$/.test(k)) continue; const h = newHalf(), w = obj(v); for (const q of ['by', 'org', 'say']) h[q] = str(w[q]); for (const q of ['from', 'to', 'ceo']) h[q] = day(w[q]); h.how = w.how === 'org' ? 'org' : 'self';
    for (const [id, r] of Object.entries(obj(w.r))) { if (!okid(id)) continue; const n = newRec(), z = obj(r); n.a = arr(z.a).slice(0, 4).map(x => x === 'y' || x === 'n' ? x : ''); for (const q of ['fix', 'need', 'na', 'note']) n[q] = str(z[q]); for (const q of ['d', 'due', 'done']) n[q] = day(z[q]); h.r[id] = n; } b.half[k] = h; }
  b.cur = b.half[o.cur] ? o.cur : Object.keys(b.half).sort().at(-1) || half(today); b.half[b.cur] ||= newHalf();
  const p = obj(o.pol); b.pol.text = str(p.text); b.pol.goals = b.pol.goals.map((_, i) => str(arr(p.goals)[i], 300)); b.pol.day = day(p.day);
  for (const [k, C] of Object.entries(LOG)) if (Array.isArray(obj(o.log)[k])) b.log[k] = o.log[k].filter(x => x && typeof x === 'object').slice(0, 200).map(x => Object.fromEntries(C.map(([c, , , ty]) => [c, ty === 'date' ? day(x[c]) : str(x[c], 1000)])));
  return b;
}

// ---------- 해당 여부
function scan(S, X, FACTBY, BIZBY) { const c = read(S.co, BIZBY); return { c, L: X.duties.map(d => ({ d, j: judge(d, c, FACTBY) })) }; }
const on = R => R.L.filter(x => x.j.v);
const off = R => R.L.filter(x => x.j.v === false);
const rec = (S, id, h = S.cur) => S.half[h]?.r[id];
function stat(d, r) {
  if (!r) return 'todo'; if (r.na.trim()) return 'na'; const a = d.chk.map((_, i) => r.a[i] || ''); if (a.some(x => !x)) return 'todo'; if (a.every(x => x === 'y')) return 'ok';
  return D.ok(r.done) ? 'fixed' : a.some(x => x === 'y') ? 'part' : 'no';
}
const miss = (d, r) => d.chk.filter((_, i) => r?.a[i] === 'n');
const open = s => s === 'part' || s === 'no';
function count(S, R, h = S.cur, only) { const o = { all: 0, ok: 0, fixed: 0, part: 0, no: 0, todo: 0, na: 0 }; for (const { d } of on(R)) { if (only && !only(d)) continue; o[stat(d, rec(S, d.id, h))]++; o.all++; } o.done = o.all - o.todo; o.good = o.ok + o.fixed; o.bad = o.part + o.no; return o; }
const sevens = R => SEVEN.map(id => R.L.find(x => x.d.id === id)).filter(x => x?.j.v);
// 답한 의무가 하나라도 있는 앞 반기. 새 반기를 열 때 못 고친 일을 이어받는 데 쓴다
const prevHalf = h => { const [y, k] = h.split('-').map(Number); return k === 2 ? `${y}-1` : `${y - 1}-2`; };
const nextHalf = h => { const [y, k] = h.split('-').map(Number); return k === 1 ? `${y}-2` : `${y + 1}-1`; };
function openHalf(S, h) {
  if (S.half[h]) { S.cur = h; return 0; } const p = S.half[S.cur], n = newHalf(); n.by = p.by; n.how = p.how; n.org = p.org; let k = 0;
  // 못 고친 일과 해당 없음으로 바꾼 까닭은 이어지고, 답은 새로 한다
  for (const [id, r] of Object.entries(p.r)) if (r.na.trim()) n.r[id] = { ...newRec(), na: r.na }; else if (r.a.includes('n') && !D.ok(r.done)) { n.r[id] = { ...newRec(), fix: r.fix, need: r.need, due: r.due }; k++; }
  S.half[h] = n; S.cur = h; return k;
}

// ---------- 일정
// 정해진 주기로 돌아오는 의무의 다음 날짜. 한 적이 없으면 지금 기간의 마지막 날
function dues(S, R, today) {
  return on(R).filter(x => PLAN.includes(x.j.cyc[0]) && stat(x.d, rec(S, x.d.id)) !== 'na').map(x => { const l = S.last[x.d.id] || '', n = next(x.j.cyc[0], l) || first(x.j.cyc[0], today); return { ...x, last: l, due: n, late: n < today }; }).sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0);
}
// 한 해의 달마다 할 일이 있는지. 일정표에 쓴다
function months(per, last, year) {
  if (per === 'month') return Array(12).fill(1); const m = D.ok(last) ? Number(last.slice(5, 7)) : 0, y = D.ok(last) ? Number(last.slice(0, 4)) : 0, o = Array(12).fill(0);
  if (per === 'quarter') [2, 5, 8, 11].forEach(i => o[i] = 1); else if (per === 'half') [5, 11].forEach(i => o[i] = 1); else if (per === '2month') { const s = m ? (m - 1) % 2 : 1; for (let i = s; i < 12; i += 2) o[i] = 1; }
  else if (per === 'year') o[m ? m - 1 : 11] = 1; else if (per === '2year' || per === '3year') { const k = per === '2year' ? 2 : 3; if (!m) o[11] = 1; else if (year > y && (year - y) % k === 0) o[m - 1] = 1; } return o;
}
// 이번 반기가 끝날 때까지 남은 날
const left = (h, today) => D.gap(today, halfRange(h)[1]);
const sum = L => L.reduce((n, x) => n + (num(x) || 0), 0);

return { SEVEN, ST, BAND, ROLES, BUD, TEL, LOG, newHalf, newRec, newState, sane, scan, on, off, rec, stat, miss, open, count, sevens, prevHalf, nextHalf, openHalf, dues, months, left, sum };
})();
const $xlsx = (() => {

// 엑셀 파일(.xlsx)을 외부 도구 없이 만든다. sheet = { name, cols:[너비], rows:[[칸…]], merges:['A1:C1'], freeze:행수, land:true, head:제목행번호, dv:[{ref,list}] }
// 칸 = 값 또는 { v:값, s:'모양 이름', f:'수식' }. 수식에 v를 함께 주면 계산하지 않는 뷰어(휴대폰 미리보기)에서도 그 값이 보인다. 모양은 STYLE 순서와 같다. filter:'A4:I90' 거르기 단추, cf:[{ref,f,to:'high|warn|low'}] 수식이 참이면 색
const xe = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const STYLE = ['base', 'title', 'note', 'head', 'cell', 'mid', 'bold', 'high', 'warn', 'low', 'date', 'key', 'time'];
const FONT = '<font><sz val="10"/><name val="맑은 고딕"/><family val="2"/><charset val="129"/></font>', font = (b, sz, c) => `<font>${b ? '<b/>' : ''}<sz val="${sz}"/>${c ? `<color rgb="FF${c}"/>` : ''}<name val="맑은 고딕"/><family val="2"/><charset val="129"/></font>`;
const fill = c => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`;
const side = n => `<${n} style="thin"><color rgb="FF8A959A"/></${n}>`;
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/></numFmts><fonts count="6">${FONT}${font(1, 16)}${font(0, 9, '5B656A')}${font(1, 10)}${font(1, 10, 'FFFFFF')}${font(1, 10, '00714A')}</fonts><fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill('E3E9EC')}${fill('C8102E')}${fill('F5CF00')}${fill('DDEEE6')}${fill('F4F6F7')}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${side('left')}${side('right')}${side('top')}${side('bottom')}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${STYLE.length}">${[
  [0, 0, 0, 0, 'vertical="center"'], [0, 1, 0, 0, 'vertical="center"'], [0, 2, 0, 0, 'vertical="center" wrapText="1"'], [0, 3, 2, 1, 'horizontal="center" vertical="center" wrapText="1"'], [0, 0, 0, 1, 'vertical="center" wrapText="1"'], [0, 0, 0, 1, 'horizontal="center" vertical="center" wrapText="1"'], [0, 3, 0, 1, 'vertical="center" wrapText="1"'], [0, 4, 3, 1, 'horizontal="center" vertical="center"'], [0, 3, 4, 1, 'horizontal="center" vertical="center"'], [0, 3, 5, 1, 'horizontal="center" vertical="center"'], [164, 0, 0, 1, 'horizontal="center" vertical="center"'], [0, 3, 6, 1, 'vertical="center" wrapText="1"'], [20, 0, 0, 1, 'horizontal="center" vertical="center"'],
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
    const big = (row || []).some(c => c && c.s === 'title'), ht = S.h?.[r] || (big ? 30 : Math.min(400, Math.max(18, h * 15 + 4))); return `<row r="${r}" ht="${ht}" customHeight="1">${cells}</row>`;
  }).join('');
  const last = colName(Math.max(...S.rows.map(r => (r || []).length), 1) - 1) + S.rows.length;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0">${S.freeze ? `<pane ySplit="${S.freeze}" topLeftCell="A${S.freeze + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/>` : ''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${S.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData>${S.filter ? `<autoFilter ref="${S.filter}"/>` : ''}${S.merges?.length ? `<mergeCells count="${S.merges.length}">${S.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}${(S.cf || []).map((c, i) => `<conditionalFormatting sqref="${c.ref}"><cfRule type="expression" dxfId="${DXF[c.to]}" priority="${i + 1}"><formula>${xe(c.f)}</formula></cfRule></conditionalFormatting>`).join('')}${S.dv?.length ? `<dataValidations count="${S.dv.length}">${S.dv.map(d => `<dataValidation type="list" allowBlank="1" showErrorMessage="0" sqref="${d.ref}"><formula1>"${xe(d.list.join(','))}"</formula1></dataValidation>`).join('')}</dataValidations>` : ''}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="${S.land ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;C&amp;P / &amp;N</oddFooter></headerFooter></worksheet>`;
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
    ['docProps/core.xml', `${head}<cp:coreProperties xmlns:cp="${ns}package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe(meta.title || '안전보건 의무 점검')}</dc:title><dc:creator>${xe(meta.by || '')}</dc:creator></cp:coreProperties>`],
    ['xl/workbook.xml', `${head}<workbook xmlns="${ns}spreadsheetml/2006/main" xmlns:r="${ns}officeDocument/2006/relationships"><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="24000" windowHeight="12000"/></bookViews><sheets>${names.map((n, i) => `<sheet name="${xe(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${titles ? `<definedNames>${titles}</definedNames>` : ''}${calc ? '<calcPr calcId="191029" fullCalcOnLoad="1"/>' : ''}</workbook>`],
    ['xl/_rels/workbook.xml.rels', `${head}<Relationships xmlns="${ns}package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="${ns}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${ns}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES], ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ]);
}

return { STYLE, colName, serial, lines, zip, sheetName, xlsx };
})();
const $docs = (() => {
const { D, PER, PLAN, n0, num, halfName, halfRange, fines, line, TBLNAME } = $engine;
const { SEVEN, ST, BAND, ROLES, on, off, rec, stat, miss, open, count, sevens, dues, months, sum } = $state;
// 인쇄할 서류를 HTML로 만든다. 모두 (S 저장 내용, R 해당 여부, X 자료, o 선택) → 글자열
// docx.js가 같은 HTML을 워드 파일로 바꾸므로 쓰는 태그는 h1~h3, p, ul, ol, li, table, thead, tbody, tr, th, td, b, small, br, span, div, section뿐이다


const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const nl = s => esc(s).replace(/\n/g, '<br>'), blank = (w = 90) => `<span class="ln" style="min-width:${w}px"></span>`, or = (v, w) => (String(v ?? '').trim() ? esc(v) : blank(w)), day = (s, w = 110) => D.ok(s) ? D.ko(s) : blank(w), box = v => v ? '■' : '□';
// 안전보건표지의 모양을 빌렸다: 금지는 동그라미에 빗금, 경고는 세모, 안내는 네모
const SHAPE = { high: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.4" fill="#fff" stroke="#C8102E" stroke-width="2.600"/><path d="M3.700 3.700l8.600 8.600" stroke="#C8102E" stroke-width="2.600"/></svg>', mid: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.800L15 14H1z" fill="#F5CF00" stroke="#15191B" stroke-width="1.500" stroke-linejoin="round"/></svg>', low: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.800 1.800h12.400v12.400H1.800z" fill="#00714A"/><path d="M4.500 8.200l2.500 2.500 4.600-5.200" fill="none" stroke="#fff" stroke-width="1.800"/></svg>', '': '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.500" y="2.500" width="11" height="11" fill="#fff" stroke="#8A979F" stroke-width="1.400" stroke-dasharray="2.200 1.800"/></svg>' };
const chip = s => `<span class="lv ${BAND[s] || 'none'}">${SHAPE[BAND[s]]}<b>${ST[s]}</b></span>`;
const title = t => `<h1>${esc(t)}</h1>`, src = t => `<p class="src">${t}</p>`;
const sign3 = (last = '대표자') => `<table class="appr"><tr><th rowspan="2">결재</th><th>담당</th><th>검토</th><th>${last}</th></tr><tr><td></td><td></td><td></td></tr></table>`;
const head = (t, appr = '대표자') => appr ? `<div class="top">${title(t)}${sign3(appr)}</div>` : title(t);
const by = (L, f) => { const m = new Map(); for (const x of L) { const k = f(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return [...m]; };
const pad = (L, n, f) => [...L, ...Array(Math.max(0, n - L.length)).fill(null)].map(f).join('');
// 근거: 같은 법은 이름을 한 번만 적는다
const group = d => { const m = new Map(), add = (a, b) => m.set(a, [...(m.get(a) || []), b]); for (const [, , t] of d.law) { const i = t.lastIndexOf(' 제'); add(t.slice(0, i), t.slice(i + 1)); } for (const [n] of d.tab || []) { const i = Math.max(n.indexOf(' 별표'), n.indexOf(' 부칙')); add(n.slice(0, i), n.slice(i + 1)); } return [...m].map(([a, L]) => [a, [...new Set(L)]]); };
const lawText = d => group(d).map(([a, L]) => `${a} ${L.join(', ')}`);
const cite = d => group(d).map(([a, L]) => `<div>${esc(a)} ${L.map(x => `<span class="nb">${esc(x)}</span>`).join(', ')}</div>`).join('');
// 바뀌는 법이 우리 회사에 닿는 일. 조건이 참인 첫 문장
const mine = (x, c, X) => (x.me.find(([w]) => line(w, c, X.FACT).v) || ['', ''])[1];
const won = n => `${n0(n)}만원`;
// 아직 시행 전이거나 올해 시행하는 의무는 시행일을 붙인다
const since = d => d.from ? `${D.ko(d.from)}부터` : '';
// 과태료와 벌칙 한 줄. 여러 항목이면 1차 금액 가운데 가장 큰 것
function penal(d, c, X) {
  const F = fines(d, c, X.fine), A = F.map(f => f.now[0]).filter(x => x !== null), o = []; if (A.length) { const from = F.find(f => f.from)?.from; o.push(`과태료 1차 ${won(Math.max(...A))}${A.length > 1 && new Set(A).size > 1 ? '까지' : ''}${from ? ` (${D.ko(from)}부터)` : ''}`); }
  else if (F.some(f => f.x)) o.push(`과태료 1차 ${F.find(f => f.x).x[0]}`);
  for (const [, , t] of d.pen || []) o.push(t); return [...new Set(o)];
}
const who = (S, d) => S.own[d.id] || d.own, info = (S, h = S.cur) => `<table class="meta"><tr><th>회사</th><td>${or(S.co.name, 150)}</td><th>대표자</th><td>${or(S.co.ceo, 90)}</td><th>점검 시기</th><td>${halfName(h)}</td></tr></table>`;
const L5 = c => c.all !== null && c.all < 5;
// 할 일과 우리 회사에 맞춘 내용. 긴 줄(lg)은 쪽을 넘어 이어진다
const doing = (d, j) => esc(d.do) + j.by.map(t => `<br>· ${esc(t)}`).join(''), isLong = (d, j) => [d.do, ...j.by].reduce((n, t) => n + Math.ceil(t.length / 28), 0) > 14;

// ---------- 맡는 일. 법령에 적힌 업무를 짧게 옮겼다
const ROLE = {
  boss: { t: '안전보건관리책임자', law: '산업안전보건법 제15조제1항, 시행령 제14조', do: ['산업재해 예방계획을 세우는 일', '안전보건관리규정을 만들고 바꾸는 일', '안전보건교육', '작업환경측정 등 작업환경의 점검과 개선', '근로자의 건강진단 등 건강관리', '산업재해의 원인 조사와 재발 방지대책 수립', '산업재해 통계의 기록과 유지', '안전장치와 보호구를 살 때 적격품인지 확인하는 일', '위험성평가의 실시, 근로자의 위험이나 건강장해 방지에 관한 일', '안전관리자와 보건관리자의 지휘와 감독'], pow: 1 },
  chief: { t: '안전보건총괄책임자', law: '산업안전보건법 제62조, 시행령 제53조', do: ['위험성평가의 실시에 관한 일', '급박한 위험이 있거나 중대재해가 났을 때 작업을 멈추게 하는 일', '도급할 때의 산업재해 예방조치(협의체, 순회점검, 합동점검 등)', '산업안전보건관리비의 관계수급인 사이 사용에 관한 협의와 조정, 집행 감독', '안전인증대상과 자율안전확인대상 기계 등의 사용 여부 확인'], pow: 1 },
  lead: { t: '관리감독자', law: '산업안전보건법 제16조제1항, 시행령 제15조', do: ['맡은 작업의 기계, 기구, 설비를 점검하고 이상이 있는지 확인하는 일', '소속 근로자의 작업복, 보호구, 방호장치를 점검하고 바르게 쓰도록 교육하고 지도하는 일', '맡은 작업에서 난 산업재해의 보고와 응급조치', '작업장 정리정돈과 통로 확보의 확인과 감독', '안전관리자, 보건관리자, 안전보건관리담당자, 산업보건의의 지도와 조언에 협조하는 일', '위험성평가에서 유해·위험요인 파악과 개선조치 시행에 참여하는 일'], pow: 1 },
  safe: { t: '안전관리자', law: '산업안전보건법 제17조, 시행령 제16조와 제18조', do: ['산업안전보건위원회에서 심의·의결한 업무와 안전보건관리규정, 취업규칙에서 정한 업무', '위험성평가에 관한 보좌와 지도·조언', '안전인증대상과 자율안전확인대상 기계 등을 살 때 적격품을 고르는 일의 보좌와 지도·조언', '안전교육계획을 세우고 안전교육을 하는 일의 보좌와 지도·조언', '사업장 순회점검, 지도, 조치 건의', '산업재해 원인 조사·분석과 재발 방지를 위한 기술적 보좌와 지도·조언', '산업재해 통계의 유지·관리·분석을 위한 보좌와 지도·조언', '법령에서 정한 안전에 관한 사항의 이행에 관한 보좌와 지도·조언', '업무 수행 내용의 기록과 유지'], rep: '이 문서와 별도로, 선임하거나 맡긴 날부터 14일 안에 안전관리자 선임 등 보고서를 관할 지방고용노동관서에 냅니다.' },
  health: { t: '보건관리자', law: '산업안전보건법 제18조, 시행령 제20조와 제22조', do: ['산업안전보건위원회에서 심의·의결한 업무와 안전보건관리규정, 취업규칙에서 정한 업무', '보건과 관련된 보호구를 살 때 적격품을 고르는 일의 보좌와 지도·조언', '위험성평가에 관한 보좌와 지도·조언', '물질안전보건자료의 게시나 비치에 관한 보좌와 지도·조언', '보건교육계획을 세우고 보건교육을 하는 일의 보좌와 지도·조언', '환기장치와 국소배기장치의 점검, 작업방법의 공학적 개선에 관한 보좌와 지도·조언', '사업장 순회점검, 지도, 조치 건의', '산업재해 원인 조사·분석과 재발 방지, 통계의 유지·관리·분석을 위한 보좌와 지도·조언', '업무 수행 내용의 기록과 유지'], rep: '이 문서와 별도로, 선임하거나 맡긴 날부터 14일 안에 보건관리자 선임 등 보고서를 관할 지방고용노동관서에 냅니다. 의사나 간호사인 보건관리자는 응급처치 등의 의료행위도 맡습니다.' },
  mgr: { t: '안전보건관리담당자', law: '산업안전보건법 제19조, 시행령 제24조와 제25조', do: ['안전보건교육 실시에 관한 보좌와 지도·조언', '위험성평가에 관한 보좌와 지도·조언', '작업환경측정과 개선에 관한 보좌와 지도·조언', '각종 건강진단에 관한 보좌와 지도·조언', '산업재해 원인 조사, 통계의 기록과 유지를 위한 보좌와 지도·조언', '안전장치와 보호구를 살 때 적격품을 고르는 일의 보좌와 지도·조언'] },
};
const roles = R => { const has = k => on(R).some(x => x.d.id === { boss: 'chief', safe: 'safety-mgr', health: 'health-mgr', mgr: 'coordinator', lead: 'supervisor' }[k]) || (k === 'chief' && R.c.x.sub && on(R).some(x => /총괄책임자/.test(x.d.t))); return ['boss', 'chief', 'lead', 'safe', 'health', 'mgr'].filter(has); };
const names = (S, k) => (S.who[k] || '').split(/[,，\n]/).map(s => s.trim()).filter(Boolean);

// 사고가 났을 때 먼저 볼 것. 회사가 고른 사실에 따라 나온다
const FIRST = [
  ['밀폐된 곳에서 쓰러졌을 때', ['confined'], '바로 들어가지 않습니다. 구하러 들어가는 사람도 공기호흡기나 송기마스크를 씁니다. 바깥에서 환기하고 119에 밀폐된 곳이라고 알립니다.'],
  ['지게차나 장비에 부딪히거나 깔렸을 때', ['forklift', 'excavator', 'lorry', 'mobile', 'crane', 'aerial'], '시동을 끄고 열쇠를 뺍니다. 장비나 짐을 움직이기 전에 밑에 사람이 있는지 먼저 봅니다.'],
  ['기계에 끼였을 때', ['press', 'conveyor', 'roller', 'robot', 'mixer', 'crusher', 'inject', 'packer', 'saw', 'lathe'], '비상정지 단추를 누르고 전원을 내립니다. 기계를 다시 움직여 빼내려 하지 말고 설비를 아는 사람과 구조대를 부릅니다.'],
  ['높은 곳에서 떨어졌을 때', ['high', 'ladder', 'scaffold', 'aerial', 'steel', 'gondola'], '목과 허리를 다쳤을 수 있습니다. 더 위험한 곳이 아니면 옮기지 않고 구급대를 기다립니다.'],
  ['전기에 감전되었을 때', ['elecwork', 'elec75'], '전원을 먼저 끊습니다. 끊기 전에는 다친 사람을 맨손으로 만지지 않습니다.'],
  ['불이 났을 때', ['hot', 'dryer', 'danger', 'fire', 'solvent'], '소화기로 끌 수 있는 크기가 아니면 바로 대피합니다. 연기가 있으면 몸을 낮추고, 승강기를 타지 않습니다.'],
  ['화학물질이 새거나 몸에 닿았을 때', ['msds', 'solvent', 'cmr', 'toxic', 'psm', 'makechem'], '바람을 등지고 물러납니다. 물질안전보건자료의 응급조치와 누출 대응 칸을 보고, 119에 물질 이름을 알립니다.'],
  ['가스가 샐 때', ['gas', 'psm'], '밸브를 잠그고 문과 창을 엽니다. 불꽃이 날 수 있는 전기 스위치를 만지지 않고 대피합니다.'],
  ['땅이나 벽이 무너졌을 때', ['dig', 'demol', 'form', 'tower'], '더 무너질 수 있는지 먼저 봅니다. 구조대가 오기 전에는 무너진 곳 가까이 가지 않습니다.'],
  ['더위로 쓰러졌을 때', ['heat'], '시원한 곳으로 옮기고 119에 신고합니다. 옷을 느슨하게 하고 몸을 식힙니다. 의식이 없으면 물을 먹이지 않습니다.'],
];
const STEPS = [
  ['작업을 멈추고 대피합니다', '본 사람이 바로 큰 소리로 알리고 작업을 멈춥니다. 기계를 끄고 정해 둔 곳으로 대피한 뒤 인원을 셉니다.', '산업안전보건법 제51조, 제54조제1항'],
  ['119에 신고합니다', '주소, 다친 사람의 수와 상태, 가까이에 있는 위험을 알립니다. 구급차가 들어올 길에 안내할 사람을 보냅니다.', '중대재해처벌법 시행령 제4조제8호나목'],
  ['다친 사람을 구호합니다', '의식과 호흡을 확인합니다. 숨을 쉬지 않으면 가슴압박을 하고 자동심장충격기를 가져옵니다. 구하는 사람도 보호구를 갖춥니다.', '중대재해처벌법 시행령 제4조제8호나목'],
  ['위험요인을 없앱니다', '전원, 가스, 밸브를 잠급니다. 새거나 떨어지거나 무너질 것을 치우거나 막습니다.', '중대재해처벌법 시행령 제4조제8호가목'],
  ['추가 피해를 막습니다', '출입을 막는 줄을 치고 관계없는 사람을 내보냅니다. 같은 기계와 같은 작업을 모두 멈추고, 안전을 확인하기 전에는 다시 시작하지 않습니다.', '중대재해처벌법 시행령 제4조제8호다목'],
  ['노동청에 보고합니다', '중대재해가 난 것을 알게 되면 지체 없이 관할 지방고용노동관서에 전화나 팩스 등으로 보고합니다. 발생 개요와 피해 상황, 조치와 전망, 그 밖의 중요한 사항을 알립니다.', '산업안전보건법 제54조제2항, 시행규칙 제67조'],
  ['현장을 보존합니다', '구조에 필요한 일이 아니면 현장을 바꾸지 않습니다. 사진과 시각을 남깁니다.', '산업안전보건법 제56조제5항'],
  ['원인을 조사하고 기록합니다', '원인과 재발방지 대책을 기록합니다. 사망하거나 3일 이상 쉬어야 하는 재해는 난 날부터 1개월 안에 산업재해조사표를 냅니다.', '산업안전보건법 제57조, 시행규칙 제72조와 제73조'],
];

const DOC = {
  reg: { t: '안전보건 법규등록부', d: '우리 회사에 해당하는 의무와 근거, 주기, 담당, 증빙', land: true, for: ['*'], f(S, R, X) {
    let n = 0; const six = t => t.includes('중대재해처벌법 제6조'); return `${head('안전보건 법규등록부')}${info(S)}<table class="sheet reg"><thead><tr><th style="width:4%">번호</th><th style="width:14%">의무</th><th style="width:30%">할 일</th><th style="width:15%">근거</th><th style="width:11%">주기</th><th style="width:8%">맡은 사람</th><th style="width:11%">증빙서류</th><th style="width:7%">이행</th></tr></thead><tbody>${by(on(R), x => x.d.part).map(([p, L]) => `<tr class="u"><th colspan="8">${esc(p)} <small>${L.length}개${L.some(x => penal(x.d, R.c, X).some(six)) ? '. 대표자가 제4조나 제5조의 의무를 지키지 않아 사망사고가 나면 1년 이상의 징역 또는 10억원 이하의 벌금, 그 밖의 중대산업재해가 나면 7년 이하의 징역 또는 1억원 이하의 벌금 (제6조)' : ''}</small></th></tr>${L.map(({ d, j }) => { const s = stat(d, rec(S, d.id)), P = penal(d, R.c, X).filter(t => !six(t)); return `<tr${isLong(d, j) ? ' class="lg"' : ''}><td class="c">${++n}</td><td><b>${esc(d.t)}</b>${d.from ? `<br><small>${since(d)}</small>` : ''}</td><td>${doing(d, j)}${P.length ? `<br><small>${P.map(esc).join(', ')}</small>` : ''}</td><td class="sm">${cite(d)}</td><td class="c sm">${esc(j.cyc[1])}</td><td class="c">${esc(who(S, d))}</td><td class="sm">${d.ev.map(esc).join('<br>')}${d.keep ? `<br><small>${d.keep}년 보존</small>` : ''}</td><td class="c">${s === 'todo' ? '' : `<b>${ST[s]}</b>`}</td></tr>`; }).join('')}`).join('')}</tbody></table>${src(`${esc(X.basis)} 과태료는 시행령 별표 35의 1차 위반 금액에 규모에 따른 비율을 적용한 것입니다. 실제 부과 여부와 금액은 노동청이 판단합니다.`)}`; } },
  board: { t: '의무 현황판', d: '의무마다 지켰는지 한 장으로 보는 표', land: false, for: ['*'], f(S, R) {
    const c = count(S, R); return `${title('안전보건 의무 현황판')}${info(S)}<p class="sum">${['ok', 'part', 'no', 'todo'].map(k => `${chip(k)} ${k === 'ok' ? c.good : c[k]}개`).join(' &nbsp; ')}</p>${by(on(R), x => x.d.part).map(([p, L]) => `<section class="avoid"><h3>${esc(p)}</h3><table class="grid3">${Array.from({ length: Math.ceil(L.length / 3) }, (_, i) => `<tr>${[0, 1, 2].map(k => { const x = L[i * 3 + k]; return x ? `<td style="width:33.3%"><span class="lv">${SHAPE[BAND[stat(x.d, rec(S, x.d.id))]]}<span>${esc(x.d.t)}</span></span></td>` : '<td style="width:33.3%" class="no0"></td>'; }).join('')}</tr>`).join('')}</table></section>`).join('')}${src('네모는 지킴, 세모는 일부 모자람, 빗금 동그라미는 지키지 못함, 점선 네모는 아직 확인하지 않은 의무입니다.')}`; } },
  skip: { t: '적용하지 않는 의무와 까닭', d: '해당하지 않는다고 본 의무와 판단한 까닭의 기록', land: false, for: ['*'], f(S, R) {
    const N = on(R).filter(x => stat(x.d, rec(S, x.d.id)) === 'na'), row = (d, t, i) => `<tr><td class="c">${i + 1}</td><td><b>${esc(d.t)}</b></td><td class="sm">${cite(d)}</td><td>${t}</td></tr>`, T = b => `<table class="sheet"><thead><tr><th style="width:6%">번호</th><th style="width:26%">의무</th><th style="width:26%">근거</th><th>해당하지 않는 까닭</th></tr></thead><tbody>${b}</tbody></table>`;
    return `${head('적용하지 않는 의무와 까닭')}${info(S)}<p>업종, 인원, 하는 일과 설비를 기준으로 해당하지 않는다고 본 의무입니다. 회사 사정이 바뀌면 다시 확인합니다.</p>${N.length ? `<h3>회사가 확인하고 해당 없음으로 정한 의무</h3>${T(N.map((x, i) => row(x.d, nl(rec(S, x.d.id).na), i)).join(''))}` : ''}${T(off(R).map((x, i) => row(x.d, x.j.why.map(esc).join('<br>'), i)).join(''))}${src('인원과 금액의 기준은 산업안전보건법 시행령 별표 1, 2, 3, 5, 9와 시행규칙 별표 2에서 정한 것입니다.')}`; } },
  report: { t: '반기 점검 결과 보고서', d: '법령 의무를 지켰는지 점검해 대표자에게 보고하는 문서', land: false, for: ['sapa-law', 'sapa-edu'], f(S, R) {
    const h = S.half[S.cur], c = count(S, R), B = on(R).filter(x => open(stat(x.d, rec(S, x.d.id))) || stat(x.d, rec(S, x.d.id)) === 'fixed'), [a, z] = halfRange(S.cur), E = on(R).filter(x => x.d.edu || x.d.part === '교육');
    return `${head('안전보건 의무 이행 반기 점검 결과 보고서')}<table class="big"><tr><th>회사</th><td>${or(S.co.name, 180)}</td><th>점검 시기</th><td>${halfName(S.cur)}</td></tr><tr><th>점검한 날</th><td>${day(h.from)} ~ ${day(h.to)}</td><th>점검한 사람</th><td>${or(h.by, 110)}</td></tr><tr><th>점검 방법</th><td>${box(h.how !== 'org')} 회사가 직접 &nbsp; ${box(h.how === 'org')} 지정기관에 맡김 ${h.how === 'org' ? esc(h.org) : ''}</td><th>대표자 보고일</th><td>${day(h.ceo)}</td></tr></table>
<h2>1. 점검 결과</h2><table class="sheet"><thead><tr><th>분야</th><th style="width:11%">해당 의무</th><th style="width:11%">지킴</th><th style="width:11%">고쳐서 지킴</th><th style="width:11%">일부 모자람</th><th style="width:11%">지키지 못함</th><th style="width:11%">확인 안 함</th></tr></thead><tbody>${by(on(R), x => x.d.part).map(([p]) => { const q = count(S, R, S.cur, d => d.part === p); return `<tr><td><b>${esc(p)}</b></td>${['all', 'ok', 'fixed', 'part', 'no', 'todo'].map(k => `<td class="c">${(k === 'all' ? q.all - q.na : q[k]) || ''}</td>`).join('')}</tr>`; }).join('')}<tr class="tot"><td><b>모두</b></td>${['all', 'ok', 'fixed', 'part', 'no', 'todo'].map(k => `<td class="c"><b>${(k === 'all' ? c.all - c.na : c[k]) || 0}</b></td>`).join('')}</tr></tbody></table>
<h2>2. 지키지 못한 의무와 조치</h2>${B.length ? `<table class="sheet"><thead><tr><th style="width:21%">의무</th><th style="width:26%">모자란 점</th><th>고칠 일</th><th style="width:11%">맡은 사람</th><th style="width:13%">기한</th><th style="width:13%">마친 날</th></tr></thead><tbody>${B.map(({ d }) => { const r = rec(S, d.id); return `<tr><td><b>${esc(d.t)}</b></td><td>${miss(d, r).map(t => `${esc(t)}: 아니요`).join('<br>')}</td><td>${nl(r.fix)}</td><td class="c">${esc(who(S, d))}</td><td class="c">${D.ko(r.due)}</td><td class="c">${D.ko(r.done)}</td></tr>`; }).join('')}</tbody></table>` : `<p>${c.todo ? '아직 확인하지 않은 의무가 있습니다.' : '확인한 의무 가운데 모자란 것이 없습니다.'}</p>`}
<h2>3. 유해하거나 위험한 작업에 관한 교육</h2>${E.length ? `<table class="sheet"><thead><tr><th>교육</th><th style="width:30%">주기</th><th style="width:18%">이번 반기 확인</th></tr></thead><tbody>${E.map(({ d, j }) => { const s = stat(d, rec(S, d.id)); return `<tr><td><b>${esc(d.t)}</b></td><td class="sm">${esc(j.cyc[1])}</td><td class="c">${s === 'todo' ? '' : ST[s]}</td></tr>`; }).join('')}</tbody></table>` : '<p>해당하는 교육 의무가 없습니다.</p>'}
<section class="avoid"><h2>4. 대표자 지시</h2><table class="big"><tr><th style="width:22%">필요한 조치</th><td>□ 인력 배치 &nbsp; □ 예산 추가 편성과 집행 &nbsp; □ 교육 실시 지시 &nbsp; □ 그 밖의 조치</td></tr><tr><th>지시 내용</th><td class="h3">${nl(h.say)}</td></tr><tr><th>대표자</th><td>${or(S.co.ceo, 100)} &nbsp; (서명) ${blank(130)}</td></tr></table></section>${src('근거: 중대재해처벌법 시행령 제5조제2항. 의무 이행과 교육 실시를 반기에 1회 이상 점검하고, 직접 점검하지 않았으면 끝난 뒤 지체 없이 결과를 보고받습니다. 지키지 못한 의무가 있으면 인력 배치나 예산 추가 등 필요한 조치를 합니다.')}`; } },
  seven: { t: '중대재해처벌법 반기 점검표', d: '반기에 1회 이상 점검하는 일곱 가지', land: false, for: SEVEN, f(S, R) {
    const h = S.half[S.cur], L = sevens(R); return `${head('중대재해처벌법 반기 점검표')}${info(S)}${L.map(({ d }, i) => { const r = rec(S, d.id), s = stat(d, r); return `<section class="avoid"><h3>${i + 1}. ${esc(d.t)} ${s === 'todo' ? '' : `<small>${ST[s]}</small>`}</h3><table class="sheet"><thead><tr><th>확인할 것</th><th style="width:16%">답</th></tr></thead><tbody>${d.chk.map((q, k) => `<tr><td>${esc(q)}</td><td class="c">${box(r?.a[k] === 'y')} 예 &nbsp; ${box(r?.a[k] === 'n')} 아니요</td></tr>`).join('')}<tr><td colspan="2"><b>고칠 일</b> ${r?.fix ? nl(r.fix) : ''}${D.ok(r?.due) ? ` (${D.ko(r.due)}까지)` : ''}<br><b>점검한 날</b> ${day(r?.d || h.to)} &nbsp; <b>증빙</b> ${d.ev.map(esc).join(', ')}</td></tr></tbody></table></section>`; }).join('')}${src('근거: 중대재해처벌법 시행령 제4조제3호, 제5호, 제7호, 제8호, 제9호, 제5조제2항. 점검과 조치의 기록은 이행한 날부터 5년 동안 보관합니다(같은 영 제13조. 소상공인은 제외).')}`; } },
  fix: { t: '개선계획서', d: '모자란 의무마다 고칠 일, 사람, 예산, 기한', land: true, for: ['*'], f(S, R) {
    const B = on(R).filter(x => open(stat(x.d, rec(S, x.d.id)))); return `${head('안전보건 의무 개선계획서')}${info(S)}<table class="sheet"><thead><tr><th style="width:4%">번호</th><th style="width:16%">의무</th><th style="width:22%">모자란 점</th><th>고칠 일</th><th style="width:15%">필요한 사람과 예산</th><th style="width:9%">맡은 사람</th><th style="width:9%">기한</th><th style="width:9%">마친 날</th></tr></thead><tbody>${pad(B, 10, (x, i) => { if (!x) return `<tr class="s3"><td class="c">${i + 1}</td>${'<td></td>'.repeat(7)}</tr>`; const { d } = x, r = rec(S, d.id); return `<tr class="s3"><td class="c">${i + 1}</td><td><b>${esc(d.t)}</b></td><td>${miss(d, r).map(t => `${esc(t)}: 아니요`).join('<br>')}</td><td>${nl(r.fix)}</td><td>${nl(r.need)}</td><td class="c">${esc(who(S, d))}</td><td class="c">${D.ko(r.due)}</td><td class="c">${D.ko(r.done)}</td></tr>`; })}</tbody></table>${src('근거: 중대재해처벌법 시행령 제5조제2항제2호')}`; } },
  year: { t: '연간 안전보건 일정표', d: '달마다 해마다 돌아오는 의무를 열두 달에 펼친 표', land: true, for: ['*'], f(S, R, X, o) {
    const y = Number(S.cur.slice(0, 4)), L = dues(S, R, o.today).sort((a, b) => PLAN.indexOf(a.j.cyc[0]) - PLAN.indexOf(b.j.cyc[0])); return `${head(`${y}년 안전보건 일정표`)}${info(S)}<p class="src">지난 실시일이 없는 의무는 기간의 마지막 달에 표시했습니다. 채용할 때, 사고가 났을 때처럼 날짜가 정해지지 않은 의무는 법규등록부에서 봅니다.</p><table class="sheet cal"><thead><tr><th style="width:21%">할 일</th><th style="width:13%">주기</th>${Array.from({ length: 12 }, (_, i) => `<th>${i + 1}월</th>`).join('')}<th style="width:9%">지난 실시일</th><th style="width:9%">맡은 사람</th></tr></thead><tbody>${L.map(({ d, j, last }) => `<tr><td><b>${esc(d.t)}</b></td><td class="sm">${esc(j.cyc[1])}</td>${months(j.cyc[0], last, y).map(v => `<td class="c">${v ? '●' : ''}</td>`).join('')}<td class="c sm">${D.ko(last)}</td><td class="c sm">${esc(who(S, d))}</td></tr>`).join('')}</tbody></table>`; } },
  policy: { t: '안전보건 경영방침과 목표', d: '대표자가 서명해 게시하는 방침과 올해 목표', land: false, for: ['sapa-policy'], f(S) {
    const G = S.pol.goals.filter(x => x.trim()); return `${title('안전보건 경영방침')}<p class="who">${or(S.co.name, 200)}</p><div class="pol">${S.pol.text.trim() ? nl(S.pol.text) : '<br><br><br><br><br><br><br>'}</div><h2>${S.cur.slice(0, 4)}년 안전보건 목표</h2><table class="sheet big2"><thead><tr><th style="width:8%">번호</th><th>목표</th><th style="width:22%">맡은 부서나 사람</th><th style="width:16%">확인할 때</th></tr></thead><tbody>${pad(G, 5, (g, i) => `<tr class="s3"><td class="c">${i + 1}</td><td>${g ? esc(g) : ''}</td><td></td><td></td></tr>`)}</tbody></table><p class="end sg">${day(S.pol.day, 140)}<br><br>대표자 ${or(S.co.ceo, 120)} &nbsp; (서명)</p>${src('근거: 중대재해처벌법 시행령 제4조제1호')}`; } },
  appoint: { t: '책임자 선임과 권한 위임서', d: '두어야 하는 책임자마다 맡는 일, 권한, 예산을 적은 문서', land: false, for: ['chief', 'contract-chief', 'supervisor', 'safety-mgr', 'health-mgr', 'coordinator', 'sapa-power'], f(S, R) {
    return roles(R).flatMap(k => (names(S, k).length ? names(S, k) : ['']).map(n => [k, n])).map(([k, n], i) => { const r = ROLE[k]; return `<section class="${i ? 'brk' : ''}">${title(`${r.t} 선임서`)}<table class="big"><tr><th>회사</th><td colspan="3">${or(S.co.name, 200)}</td></tr><tr><th>이름</th><td>${or(n, 130)}</td><th>소속·직위</th><td>${blank(130)}</td></tr><tr><th>맡는 범위</th><td>${blank(150)}</td><th>선임한 날</th><td>${blank(130)}</td></tr></table><h2>맡는 일</h2><ol>${r.do.map(t => `<li>${esc(t)}</li>`).join('')}</ol>${r.pow ? `<h2>권한과 예산</h2><table class="big"><tr><th>작업 중지</th><td>급박한 위험이 있으면 바로 작업을 멈추게 할 수 있습니다.</td></tr><tr><th>예산</th><td>한 번에 ${blank(80)}만원까지 먼저 쓰고 보고할 수 있습니다. 1년 예산 ${blank(90)}만원</td></tr><tr><th>개선 요구</th><td>안전보건에 필요한 시설, 장비, 사람을 대표자에게 요구할 수 있습니다.</td></tr></table>` : `<p>위 업무를 하는 데 필요한 권한, 시설, 장비, 예산을 지원합니다.</p>`}<p>위 사람을 ${esc(r.t)}로 정하고 위 업무를 맡깁니다.</p><table class="big sig"><tr><th>대표자</th><td>${or(S.co.ceo, 110)} &nbsp; (서명)</td><th>맡은 사람</th><td>${or(n, 110)} &nbsp; (서명)</td></tr></table>${src(`근거: ${r.law}${r.pow ? ', 중대재해처벌법 시행령 제4조제5호가목' : ''}. ${r.rep || ''}`)}</section>`; }).join('') || `${title('책임자 선임과 권한 위임서')}<p>업종과 인원을 적으면 두어야 하는 책임자가 나옵니다.</p>`; } },
  eval: { t: '책임자 반기 평가표', d: '책임자가 맡은 일을 충실히 하는지 반기마다 평가', land: false, for: ['sapa-power'], f(S, R) {
    return roles(R).filter(k => ROLE[k].pow).flatMap(k => (names(S, k).length ? names(S, k) : ['']).map(n => [k, n])).map(([k, n], i) => { const r = ROLE[k]; return `<section class="${i ? 'brk' : ''}">${head(`${r.t} 반기 평가표`)}<table class="meta"><tr><th>회사</th><td>${or(S.co.name, 150)}</td><th>이름</th><td>${or(n, 100)}</td><th>평가 시기</th><td>${halfName(S.cur)}</td></tr></table><table class="sheet"><thead><tr><th style="width:6%">번호</th><th>맡은 일</th><th style="width:27%">평가</th><th style="width:24%">확인한 기록</th></tr></thead><tbody>${r.do.map((t, q) => `<tr class="s3"><td class="c">${q + 1}</td><td>${esc(t)}</td><td class="c">□ 했음 &nbsp; □ 일부 &nbsp; □ 못 함</td><td></td></tr>`).join('')}<tr class="s3"><td class="c">${r.do.length + 1}</td><td>업무에 필요한 권한과 예산을 받았고 실제로 썼는지</td><td class="c">□ 충분 &nbsp; □ 일부 &nbsp; □ 부족</td><td></td></tr></tbody></table><h2>평가 결과와 조치</h2><table class="big"><tr><th style="width:22%">종합</th><td>□ 충실히 함 &nbsp; □ 보완 필요 &nbsp; □ 다시 정함</td></tr><tr><th>모자란 점</th><td class="h3"></td></tr><tr><th>지원하거나 고칠 일</th><td class="h3"></td></tr><tr><th>평가한 사람과 날짜</th><td>${blank(130)} (서명) &nbsp; ${blank(130)}</td></tr></table>${src('평가 기준: 했음은 기록으로 확인되는 경우, 일부는 하였으나 빠진 때나 기록이 있는 경우, 못 함은 기록이 없는 경우입니다. 근거: 중대재해처벌법 시행령 제4조제5호나목')}</section>`; }).join('') || `${title('책임자 반기 평가표')}<p>업종과 인원을 적으면 평가할 책임자가 나옵니다.</p>`; } },
  voice: { t: '종사자 의견 듣기 절차와 대장', d: '의견을 받는 방법과 받은 의견, 처리 결과', land: true, for: ['sapa-voice'], f(S, R) {
    const L = S.log.voice; return `${head('종사자 의견 듣기 절차와 대장')}${info(S)}<h2>의견을 듣는 절차</h2><ol><li>의견을 내는 방법: □ 작업 전 안전점검회의 &nbsp; □ 의견함 &nbsp; □ 전화나 문자 &nbsp; □ 전자우편이나 단체 대화방 &nbsp; □ 산업안전보건위원회나 협의체 &nbsp; □ ${blank(120)}</li><li>받은 의견은 아래 대장에 적고 ${blank(50)}일 안에 검토합니다.</li><li>재해를 막는 데 필요하면 고칠 일, 맡을 사람, 기한을 정하고 의견을 낸 사람에게 결과를 알립니다.</li><li>고치기로 한 일을 했는지 반기에 1회 이상 점검합니다.</li>${R.c.x.sub || R.c.x.outsource ? '<li>협력업체 근로자와 위탁받아 일하는 사람의 의견도 같은 방법으로 듣습니다.</li>' : ''}<li>의견을 냈다는 까닭으로 불리하게 대하지 않습니다.</li></ol><h2>의견 접수와 처리 대장</h2><table class="sheet"><thead><tr><th style="width:4%">번호</th><th style="width:9%">받은 날</th><th style="width:13%">낸 사람이나 부서</th><th>의견</th><th style="width:28%">처리한 내용</th><th style="width:9%">마친 날</th><th style="width:8%">확인</th></tr></thead><tbody>${pad(L, 8, (x, i) => `<tr class="s3"><td class="c">${i + 1}</td><td class="c">${x ? D.ko(x.d) : ''}</td><td class="c">${esc(x?.who)}</td><td>${esc(x?.t)}</td><td>${esc(x?.fix)}</td><td class="c">${x ? D.ko(x.done) : ''}</td><td></td></tr>`)}</tbody></table>${src('근거: 중대재해처벌법 시행령 제4조제7호. 산업안전보건위원회나 도급 협의체에서 안전보건에 관해 논의했으면 의견을 들은 것으로 봅니다.')}`; } },
  manual: { t: '중대산업재해 대응 매뉴얼', d: '작업 중지, 구호, 추가 피해 방지, 보고의 순서와 연락망', land: false, for: ['sapa-manual'], f(S, R) {
    const F = FIRST.filter(([, k]) => k.some(x => R.c.x[x])), P = [['지휘', S.co.ceo || names(S, 'boss')[0] || ''], ['대피 유도와 인원 확인', names(S, 'lead')[0] || ''], ['119 신고와 구호', ''], ['위험요인 제거', ''], ['노동청 보고와 연락', ''], ['현장 보존과 기록', '']];
    return `${head('중대산업재해 대응 매뉴얼')}<p class="who">${or(S.co.name, 180)}</p><h2>1. 언제 씁니까</h2><table class="big"><tr><th style="width:24%">급박한 위험이 있을 때</th><td>무너지거나 떨어질 것 같을 때, 기계가 평소와 다르게 움직일 때, 가스 냄새가 나거나 새는 것이 보일 때처럼 곧 사고가 날 수 있는 때</td></tr><tr><th>중대산업재해</th><td>숨진 사람이 1명 이상, 같은 사고로 6개월 이상 치료가 필요한 사람이 2명 이상, 같은 유해요인으로 법령에서 정한 직업성 질병에 걸린 사람이 1년 안에 3명 이상</td></tr><tr><th>노동청에 바로 보고하는 중대재해</th><td>숨진 사람이 1명 이상, 3개월 이상 요양이 필요한 사람이 동시에 2명 이상, 다치거나 직업성 질병에 걸린 사람이 동시에 10명 이상</td></tr></table>
<h2>2. 맡은 사람</h2><table class="sheet"><thead><tr><th style="width:30%">맡은 일</th><th>이름</th><th style="width:24%">전화</th><th style="width:22%">없을 때 대신할 사람</th></tr></thead><tbody>${P.map(([t, n]) => `<tr class="s2"><td><b>${t}</b></td><td class="c">${esc(n)}</td><td></td><td></td></tr>`).join('')}</tbody></table>
<h2>3. 순서</h2><table class="sheet"><thead><tr><th style="width:6%">순서</th><th style="width:22%">할 일</th><th>방법</th><th style="width:25%">근거</th></tr></thead><tbody>${STEPS.map(([t, d, l], i) => `<tr><td class="c"><b>${i + 1}</b></td><td><b>${t}</b></td><td>${d}</td><td class="sm">${l}</td></tr>`).join('')}</tbody></table>
${F.length ? `<section><h2>4. 우리 회사에서 먼저 볼 것</h2><table class="sheet"><thead><tr><th style="width:28%">상황</th><th>먼저 할 일</th></tr></thead><tbody>${F.map(([t, , d]) => `<tr><td><b>${t}</b></td><td>${d}</td></tr>`).join('')}</tbody></table></section>` : ''}
<section class="avoid"><h2>${F.length ? 5 : 4}. 위험하면 누구나 멈출 수 있습니다</h2><p>급박한 위험이 있으면 일하는 사람은 작업을 멈추고 대피할 수 있고, 그 뒤 바로 관리감독자에게 알립니다. 관리감독자는 필요한 조치를 합니다. 위험하다고 믿을 만한 까닭이 있어 멈춘 사람을 회사가 불리하게 대하지 않습니다. (산업안전보건법 제52조)</p></section>
<section class="avoid"><h2>${F.length ? 6 : 5}. 비상연락망</h2><table class="sheet"><thead><tr><th>연락할 곳</th><th style="width:30%">전화번호</th></tr></thead><tbody>${pad(S.log.tel, 7, x => `<tr class="s2"><td>${esc(x?.t)}</td><td class="c">${esc(x?.v)}</td></tr>`)}</tbody></table></section>${src('근거: 중대재해처벌법 시행령 제4조제8호. 이 매뉴얼대로 움직이는지 반기에 1회 이상 점검합니다. 응급처치는 119의 안내에 따릅니다.')}`; } },
  drill: { t: '비상대응 훈련과 점검 기록', d: '매뉴얼대로 움직이는지 반기마다 확인한 기록', land: false, for: ['sapa-manual'], f(S, R) {
    return `${head('비상대응 훈련과 점검 기록')}<table class="big"><tr><th>회사</th><td>${or(S.co.name, 160)}</td><th>한 날</th><td>${blank(130)}</td></tr><tr><th>장소</th><td>${blank(160)}</td><th>참가한 사람</th><td>${blank(60)}명</td></tr><tr><th>가정한 상황</th><td colspan="3">${FIRST.filter(([, k]) => k.some(x => R.c.x[x])).map(([t]) => `□ ${t}`).join(' &nbsp; ') || blank(300)}</td></tr></table><table class="sheet"><thead><tr><th style="width:6%">순서</th><th style="width:28%">매뉴얼의 할 일</th><th style="width:22%">결과</th><th style="width:12%">걸린 시간</th><th>모자란 점</th></tr></thead><tbody>${STEPS.map(([t], i) => `<tr class="s3"><td class="c">${i + 1}</td><td>${t}</td><td class="c">□ 했음 &nbsp; □ 못 함</td><td></td><td></td></tr>`).join('')}</tbody></table><section class="avoid"><h2>고칠 일</h2><table class="sheet"><thead><tr><th>고칠 일</th><th style="width:20%">맡은 사람</th><th style="width:18%">기한</th><th style="width:18%">마친 날</th></tr></thead><tbody>${'<tr class="s3"><td></td><td></td><td></td><td></td></tr>'.repeat(3)}</tbody></table></section><section class="avoid"><h2>참가한 사람</h2><table class="sheet"><tbody>${Array.from({ length: 4 }, () => `<tr class="s3">${'<td style="width:20%"></td>'.repeat(5)}</tr>`).join('')}</tbody></table></section>${src(`근거: 중대재해처벌법 시행령 제4조제8호${R.c.x.confined ? '. 밀폐공간에서 일하는 근로자의 긴급 구조훈련은 6개월에 1회 이상 하고 기록을 보존합니다(안전보건규칙 제640조)' : ''}`)}`; } },
  subeval: { t: '도급업체 안전보건 평가표', d: '일을 맡기기 전에 재해 예방 능력을 보는 표', land: false, for: ['sapa-contract', 'contract-able'], f(S, R) {
    const con = R.c.con || R.c.b?.f.includes('ship'), P = [['가. 산업재해를 막을 능력과 기술', [['안전보건을 맡은 사람과 연락처를 냈다', 10], ['맡길 작업의 위험성평가 결과를 냈다', 20], ['작업하는 사람의 안전보건교육 기록을 냈다', con ? 10 : 15], ['필요한 자격, 면허, 장비 검사 증명을 냈다', 15], ['맡길 작업에 맞는 보호구와 안전장비를 갖추었다', 15], ['비상연락 방법과 사고가 났을 때 할 일을 정했다', 10], ['최근 산업재해 현황과 재발방지 대책을 냈다', 5]]], ['나. 안전보건 관리비용', [['견적서나 계약서에 안전보건에 쓰는 비용이 따로 적혀 있다', 10]]], ...(con ? [[R.c.con ? '다. 안전보건을 위한 공사기간' : '다. 안전보건을 위한 건조기간', [['일정에 안전조치를 할 기간이 들어 있고 무리하게 줄이지 않았다', 5]]]] : [])];
    return (S.log.sub.length ? S.log.sub : [{}]).map((s, i) => `<section class="${i ? 'brk' : ''}">${head('도급업체 안전보건 평가표')}<table class="big"><tr><th>맡기는 회사</th><td>${or(S.co.name, 150)}</td><th>업체</th><td>${or(s.t, 130)}</td></tr><tr><th>맡길 일</th><td>${or(s.work, 150)}</td><th>업체 책임자</th><td>${or(s.who, 130)}</td></tr></table><table class="sheet"><thead><tr><th>평가할 것</th><th style="width:11%">배점</th><th style="width:11%">점수</th><th style="width:30%">본 자료</th></tr></thead><tbody>${P.map(([t, L]) => `<tr class="u"><th colspan="4">${t}</th></tr>${L.map(([q, n]) => `<tr class="s3"><td>${q}</td><td class="c">${n}</td><td></td><td></td></tr>`).join('')}`).join('')}<tr class="tot"><td class="c"><b>모두</b></td><td class="c"><b>${P.flatMap(x => x[1]).reduce((a, b) => a + b[1], 0)}</b></td><td></td><td>합격 기준 ${blank(60)}점 이상</td></tr></tbody></table><table class="big"><tr><th style="width:22%">결과</th><td>□ 맡김 &nbsp; □ 보완한 뒤 맡김 &nbsp; □ 맡기지 않음</td></tr><tr><th>보완할 것</th><td class="h3"></td></tr><tr><th>평가한 사람과 날짜</th><td>${blank(130)} (서명) &nbsp; ${blank(130)}</td></tr><tr><th>반기 점검</th><td>이 기준대로 맡겼는지 확인한 날 ${blank(120)} 확인한 사람 ${blank(100)}</td></tr></table>${src('배점과 합격 기준은 보기입니다. 회사에 맞게 고쳐 씁니다. 근거: 중대재해처벌법 시행령 제4조제9호, 산업안전보건법 제61조')}</section>`).join(''); } },
  council: { t: '안전보건 협의체 회의록', d: '협력업체와 매월 1회 이상 여는 회의의 기록', land: false, need: c => c.x.sub, f(S) {
    return `${head('안전보건 협의체 회의록')}<table class="big"><tr><th>회사</th><td>${or(S.co.name, 160)}</td><th>연 날</th><td>${blank(130)}</td></tr><tr><th>장소</th><td>${blank(160)}</td><th>다음 회의</th><td>${blank(130)}</td></tr></table><table class="sheet"><thead><tr><th style="width:6%">번호</th><th style="width:36%">협의할 것</th><th>협의한 내용과 정한 일</th></tr></thead><tbody>${['작업의 시작 시간', '작업이나 작업장 사이의 연락방법', '재해가 날 위험이 있을 때 대피방법', '작업장의 위험성평가 실시', '사업주와 수급인, 수급인 서로의 연락방법과 작업공정 조정'].map((t, i) => `<tr class="s5"><td class="c">${i + 1}</td><td>${t}</td><td></td></tr>`).join('')}<tr class="s5"><td class="c">6</td><td>그 밖의 안전보건 의견</td><td></td></tr></tbody></table><h2>참석한 사람</h2><table class="sheet"><thead><tr><th style="width:34%">회사</th><th style="width:24%">직위</th><th style="width:20%">이름</th><th>서명</th></tr></thead><tbody>${pad([{ t: S.co.name, who: S.who.chief }, ...S.log.sub], 6, x => `<tr class="s3"><td>${esc(x?.t)}</td><td></td><td class="c">${esc(x?.who)}</td><td></td></tr>`)}</tbody></table>${src('근거: 산업안전보건법 제64조제1항제1호, 시행규칙 제79조. 도급인과 그의 수급인 전원으로 구성하고, 매월 1회 이상 회의를 열어 결과를 기록·보존합니다.')}`; } },
  tour: { t: '도급 사업장 순회점검표', d: '협력업체가 일하는 곳을 돌아본 기록', land: false, need: c => c.x.sub, f(S, R) {
    const two = R.c.b?.f.includes('tour2'); return `${head('도급 사업장 순회점검표')}<table class="meta"><tr><th>회사</th><td>${or(S.co.name, 150)}</td><th>기간</th><td>${blank(170)}</td><th>횟수</th><td>${two ? '2일에 1회 이상' : '1주일에 1회 이상'}</td></tr></table><table class="sheet"><thead><tr><th style="width:12%">날짜</th><th style="width:18%">본 곳과 업체</th><th>위험한 상태</th><th style="width:22%">시정 요구</th><th style="width:12%">고친 날</th><th style="width:12%">점검한 사람</th></tr></thead><tbody>${(two ? '<tr class="s3"><td></td><td></td><td></td><td></td><td></td><td></td></tr>'.repeat(16) : '<tr class="s5"><td></td><td></td><td></td><td></td><td></td><td></td></tr>'.repeat(10))}</tbody></table>${src(`근거: 산업안전보건법 제64조제1항제2호, 시행규칙 제80조제1항. ${two ? '건설업, 제조업, 토사석 광업, 서적·잡지 및 기타 인쇄물 출판업, 음악 및 기타 오디오물 출판업, 금속 및 비금속 원료 재생업은 2일에 1회 이상입니다.' : '이 업종은 1주일에 1회 이상입니다.'}`)}`; } },
  joint: { t: '합동 안전보건점검표', d: '협력업체와 함께 하는 정기 점검의 기록', land: false, need: c => c.x.sub, f(S, R) {
    const m2 = R.c.con || R.c.b?.f.includes('ship'), Q = ['통로, 바닥, 계단이 정리되어 있고 밝은가', '떨어질 곳에 난간, 덮개, 안전대 걸이가 있는가', '기계의 덮개와 비상정지장치가 제대로 있는가', '전기 배선과 분전반, 누전차단기에 이상이 없는가', '불꽃이 나는 작업 둘레에 탈 것이 없고 소화기가 있는가', '화학물질 용기에 이름과 경고표시가 있는가', '차와 사람이 다니는 길이 나뉘어 있는가', '작업에 맞는 보호구를 쓰고 있는가', '여러 업체의 작업이 겹쳐 생기는 위험이 없는가', '비상구와 대피로가 막혀 있지 않은가'];
    return `${head('합동 안전보건점검표')}<table class="meta"><tr><th>회사</th><td>${or(S.co.name, 150)}</td><th>점검한 날</th><td>${blank(130)}</td><th>횟수</th><td>${m2 ? '2개월에 1회 이상' : '분기에 1회 이상'}</td></tr></table><h2>점검반</h2><table class="sheet"><thead><tr><th style="width:34%">구분</th><th style="width:26%">회사</th><th style="width:20%">이름</th><th>서명</th></tr></thead><tbody>${['도급인', '관계수급인', '도급인의 근로자 1명', '관계수급인의 근로자 1명 (해당 공정)'].map(t => `<tr class="s3"><td>${t}</td><td></td><td></td><td></td></tr>`).join('')}</tbody></table><h2>점검한 것</h2><table class="sheet"><thead><tr><th style="width:44%">볼 것</th><th style="width:18%">결과</th><th>고칠 일과 기한</th></tr></thead><tbody>${Q.map(t => `<tr class="s3"><td>${t}</td><td class="c">□ 좋음 &nbsp; □ 고침</td><td></td></tr>`).join('')}<tr class="s3"><td></td><td class="c">□ 좋음 &nbsp; □ 고침</td><td></td></tr></tbody></table>${src('근거: 산업안전보건법 제64조제2항, 시행규칙 제82조. 볼 것은 보기입니다. 사업장에 맞게 고쳐 씁니다.')}`; } },
  budget: { t: '안전보건 예산 편성과 집행표', d: '항목마다 정한 돈과 쓴 돈', land: false, for: ['sapa-budget'], f(S) {
    const B = S.log.bud, a = sum(B.map(b => b.plan)), b = sum(B.map(x => x.used)); return `${head(`${S.cur.slice(0, 4)}년 안전보건 예산 편성과 집행표`)}${info(S)}<table class="sheet"><thead><tr><th style="width:7%">번호</th><th>항목</th><th style="width:16%">편성 (만원)</th><th style="width:16%">쓴 금액 (만원)</th><th style="width:12%">집행률</th><th style="width:22%">증빙</th></tr></thead><tbody>${pad(B, 10, (x, i) => { const p = num(x?.plan), u = num(x?.used); return `<tr class="s3"><td class="c">${i + 1}</td><td>${esc(x?.t)}</td><td class="r">${p === null ? '' : n0(p)}</td><td class="r">${u === null ? '' : n0(u)}</td><td class="c">${p && u !== null ? Math.round(u / p * 100) + '%' : ''}</td><td></td></tr>`; })}<tr class="tot"><td colspan="2" class="c"><b>모두</b></td><td class="r"><b>${a ? n0(a) : ''}</b></td><td class="r"><b>${b ? n0(b) : ''}</b></td><td class="c"><b>${a && b ? Math.round(b / a * 100) + '%' : ''}</b></td><td></td></tr></tbody></table><h2>반기 확인</h2><table class="big"><tr><th style="width:26%">정한 용도에 맞게 썼는지</th><td>□ 맞음 &nbsp; □ 다르게 쓴 것이 있음 ${blank(180)}</td></tr><tr><th>더 필요한 예산</th><td>${blank(260)}</td></tr></table>${src('근거: 중대재해처벌법 시행령 제4조제4호. 안전보건 인력·시설·장비를 갖추는 데, 유해·위험요인을 고치는 데 필요한 예산을 정하고 그 용도에 맞게 씁니다.')}`; } },
  edu: { t: '안전보건교육 실시 점검표', d: '해야 하는 교육과 이번 반기에 마친 사람 수', land: true, for: ['sapa-edu', 'edu-regular', 'edu-supervisor', 'edu-new', 'edu-special'], f(S, R) {
    const E = on(R).filter(x => x.d.edu || x.d.part === '교육'); return `${head('안전보건교육 실시 점검표')}${info(S)}<table class="sheet reg"><thead><tr><th style="width:17%">교육</th><th style="width:33%">해야 하는 것</th><th style="width:13%">주기</th><th style="width:9%">받을 사람</th><th style="width:9%">마친 사람</th><th>빠진 사람과 할 조치</th></tr></thead><tbody>${E.map(({ d, j }) => `<tr class="s3${isLong(d, j) ? ' lg' : ''}"><td><b>${esc(d.t)}</b></td><td>${doing(d, j)}</td><td class="c sm">${esc(j.cyc[1])}</td><td class="c">명</td><td class="c">명</td><td>${nl(rec(S, d.id)?.fix || '')}</td></tr>`).join('')}</tbody></table>${src('근거: 산업안전보건법 제29조부터 제32조까지, 시행규칙 별표 4와 별표 5, 중대재해처벌법 시행령 제5조제2항제3호와 제4호. 실시하지 않은 교육은 지체 없이 하도록 지시하고 예산을 마련합니다.')}`; } },
  riskrep: { t: '위험성평가 결과 보고서', d: '위험성평가를 마치고 대표자에게 보고하는 한 장', land: false, for: ['risk', 'sapa-risk'], f(S) {
    return `${head('위험성평가 결과 보고서')}<table class="big"><tr><th>회사</th><td>${or(S.co.name, 160)}</td><th>평가 종류</th><td>□ 최초 &nbsp; □ 정기 &nbsp; □ 수시</td></tr><tr><th>평가한 때</th><td>${blank(160)}</td><th>평가 담당자</th><td>${blank(130)}</td></tr><tr><th>참여한 근로자</th><td>${blank(70)}명</td><th>평가한 작업</th><td>${blank(70)}가지</td></tr></table><h2>결과</h2><table class="sheet"><thead><tr><th>찾은 유해·위험요인</th><th>허용할 수 없는 것</th><th>개선을 마친 것</th><th>아직 남은 것</th></tr></thead><tbody><tr class="s5">${`<td class="c">${blank(60)}개</td>`.repeat(4)}</tr></tbody></table><h2>아직 남은 개선대책</h2><table class="sheet"><thead><tr><th style="width:36%">위험요인</th><th>고칠 일</th><th style="width:15%">맡은 사람</th><th style="width:15%">기한</th></tr></thead><tbody>${'<tr class="s3"><td></td><td></td><td></td><td></td></tr>'.repeat(8)}</tbody></table><section class="avoid"><h2>대표자 확인</h2><table class="big"><tr><th style="width:22%">보고받은 날</th><td>${blank(150)}</td></tr><tr><th>지시</th><td class="h3"></td></tr><tr><th>대표자</th><td>${or(S.co.ceo, 100)} &nbsp; (서명) ${blank(130)}</td></tr></table></section>${src('근거: 산업안전보건법 제36조, 중대재해처벌법 시행령 제4조제3호 단서. 위험성평가 절차를 만들어 실시하고 결과를 보고받으면 유해·위험요인 확인과 개선에 대한 반기 점검을 한 것으로 봅니다.')}`; } },
  acc: { t: '재해 원인 조사와 재발방지 대책서', d: '재해가 났을 때 원인, 대책, 이행 확인을 적는 문서', land: false, for: ['accident', 'sapa-prevent'], f(S) {
    return (S.log.acc.length ? S.log.acc : [{}]).map((x, i) => `<section class="${i ? 'brk' : ''}">${head('재해 원인 조사와 재발방지 대책서')}<table class="big"><tr><th>회사</th><td>${or(S.co.name, 160)}</td><th>업종·인원</th><td>${blank(130)}</td></tr><tr><th>난 때</th><td>${day(x.d, 150)}</td><th>난 곳</th><td>${blank(130)}</td></tr><tr><th>다친 사람</th><td>${or(x.who, 150)}</td><th>하던 일·경력</th><td>${blank(130)}</td></tr><tr><th>다친 곳과 정도</th><td>${blank(150)}</td><th>쉬는 날</th><td>${blank(50)}일</td></tr></table><h2>원인과 과정</h2><table class="big"><tr><th style="width:22%">사고 내용과 과정</th><td class="h5">${nl(x.t)}</td></tr><tr><th>기계나 시설의 원인</th><td class="h3"></td></tr><tr><th>작업 방법의 원인</th><td class="h3"></td></tr><tr><th>관리의 원인</th><td class="h3"></td></tr></table><h2>재발방지 대책</h2><table class="sheet"><thead><tr><th>할 일</th><th style="width:16%">맡은 사람</th><th style="width:16%">기한</th><th style="width:16%">마친 날</th></tr></thead><tbody><tr class="s3"><td>${nl(x.fix)}</td><td></td><td></td><td class="c">${D.ko(x.done)}</td></tr>${'<tr class="s3"><td></td><td></td><td></td><td></td></tr>'.repeat(4)}</tbody></table><section class="avoid"><table class="big"><tr><th style="width:22%">함께 할 일</th><td>□ 산업재해조사표 제출(사망 또는 3일 이상 휴업, 1개월 안) &nbsp; □ 수시 위험성평가 &nbsp; □ 같은 작업을 하는 사람에게 알림</td></tr><tr><th>이행 확인</th><td>${blank(130)} (서명) &nbsp; ${blank(130)}</td></tr></table></section>${src('근거: 산업안전보건법 제57조, 시행규칙 제72조와 제73조, 중대재해처벌법 제4조제1항제2호')}</section>`).join(''); } },
  order: { t: '개선·시정 명령 이행 대장', d: '관청에서 받은 명령과 이행 결과', land: true, for: ['sapa-order', 'order'], f(S) {
    return `${head('개선·시정 명령 이행 대장')}${info(S)}<table class="sheet"><thead><tr><th style="width:4%">번호</th><th style="width:9%">받은 날</th><th style="width:15%">명령한 기관</th><th>명령 내용</th><th style="width:10%">이행 기한</th><th style="width:10%">이행한 날</th><th style="width:16%">증빙</th><th style="width:9%">대표자 확인</th></tr></thead><tbody>${pad(S.log.order, 12, (x, i) => `<tr class="s3"><td class="c">${i + 1}</td><td class="c">${x ? D.ko(x.d) : ''}</td><td class="c">${esc(x?.who)}</td><td>${esc(x?.t)}</td><td class="c">${x ? D.ko(x.due) : ''}</td><td class="c">${x ? D.ko(x.done) : ''}</td><td></td><td></td></tr>`)}</tbody></table>${src('근거: 중대재해처벌법 제4조제1항제3호. 중앙행정기관과 지방자치단체가 관계 법령에 따라 개선, 시정 등을 명한 사항을 이행합니다.')}`; } },
  keep: { t: '증빙서류 보관 대장', d: '의무마다 갖출 서류, 보관 기간, 보관하는 곳', land: false, for: ['papers', 'sapa-record'], f(S, R) {
    return `${head('증빙서류 보관 대장')}${info(S)}<table class="sheet"><thead><tr><th style="width:24%">의무</th><th>서류</th><th style="width:11%">법정 보존</th><th style="width:22%">보관하는 곳</th><th style="width:12%">맡은 사람</th></tr></thead><tbody>${by(on(R).filter(x => stat(x.d, rec(S, x.d.id)) !== 'na'), x => x.d.part).map(([p, L]) => `<tr class="u"><th colspan="5">${esc(p)}</th></tr>${L.map(({ d }) => `<tr><td><b>${esc(d.t)}</b></td><td>${d.ev.map(t => `□ ${esc(t)}`).join('<br>')}</td><td class="c">${d.keep ? d.keep + '년' : ''}</td><td>${esc(S.where[d.id] || '')}</td><td class="c">${esc(who(S, d))}</td></tr>`).join('')}`).join('')}</tbody></table>${src('보존 기간이 빈 줄은 이 표를 만든 자료에서 기간을 정하지 않은 서류입니다. 중대재해처벌법에 따른 점검과 조치의 기록은 5년 동안 보관합니다(시행령 제13조. 소상공인은 제외).')}`; } },
  gist: { t: '산업안전보건법령 요지', d: '근로자가 볼 수 있게 게시하는 법령의 요지', land: false, for: ['notice'], f(S, R) {
    const skip = ['중대재해처벌법', '다른 법']; return `${title('산업안전보건법령 요지')}<p class="who">${or(S.co.name, 180)}</p><h2>회사가 하는 일</h2><table class="sheet"><tbody>${by(on(R).filter(x => !skip.includes(x.d.part) && stat(x.d, rec(S, x.d.id)) !== 'na'), x => x.d.part).map(([p, L]) => `<tr><th style="width:21%">${esc(p)}</th><td>${L.map(x => esc(x.d.t)).join(', ')}</td></tr>`).join('')}</tbody></table>
<h2>일하는 사람이 지킬 일</h2><ol><li>산업재해를 막기 위해 법령에서 정한 기준을 지키고, 회사와 노동감독관, 안전보건공단이 하는 재해 예방 조치에 따릅니다. (법 제6조)</li><li>회사가 한 안전조치와 보건조치를 지킵니다. 받은 보호구를 씁니다. (법 제40조, 안전보건규칙 제32조제2항)</li></ol>
<h2>일하는 사람의 권리</h2><ol><li>산업재해가 날 급박한 위험이 있으면 작업을 멈추고 대피할 수 있습니다. 그 뒤 바로 관리감독자에게 알립니다. 회사는 이를 이유로 불리하게 대하지 않습니다. (법 제52조)</li><li>위험성평가에 참여하고 그 결과를 알 수 있습니다. (법 제36조)</li><li>법령을 어긴 사실이 있으면 고용노동부나 노동감독관에게 신고할 수 있습니다. 회사는 신고를 이유로 불리하게 대하지 않습니다. (법 제157조)</li></ol>
<section class="avoid"><h2>주요 벌칙</h2><table class="sheet"><tbody><tr><td>안전조치나 보건조치를 하지 않아 근로자를 숨지게 한 때</td><td style="width:44%">7년 이하의 징역 또는 1억원 이하의 벌금 (법 제167조)</td></tr><tr><td>안전조치나 보건조치를 하지 않은 때</td><td>5년 이하의 징역 또는 5천만원 이하의 벌금 (법 제168조)</td></tr><tr><td>산업재해가 난 사실을 숨긴 때</td><td>1년 이하의 징역 또는 1천만원 이하의 벌금 (법 제170조)</td></tr><tr><td>근로자가 정해진 안전조치와 보건조치를 지키지 않은 때</td><td>300만원 이하의 과태료 (법 제175조)</td></tr></tbody></table></section>${src(`근거: 산업안전보건법 제34조. 법과 명령의 요지${on(R).some(x => x.d.id === 'rules') ? ', 안전보건관리규정' : ''}을 근로자가 쉽게 볼 수 있는 곳에 게시하거나 갖추어 둡니다.`)}`; } },
  change: { t: '2027년 바뀌는 안전보건 법령', d: '시행일과 우리 회사에 닿는 일', land: false, for: ['*'], f(S, R, X) {
    return `${title('2027년 바뀌는 안전보건 법령')}${info(S)}<table class="sheet"><thead><tr><th style="width:12.5%">시행일</th><th style="width:16.5%">바뀌는 것</th><th>내용</th><th style="width:20%">근거</th></tr></thead><tbody>${X.change.map(c => `<tr><td class="c nb"><b>${D.ko(c.on)}</b></td><td><b>${esc(c.t)}</b></td><td>${esc(c.d)}<br><b>${esc(mine(c, R.c, X))}</b></td><td class="sm">${cite(c)}<div>${esc(c.bu)}</div></td></tr>`).join('')}</tbody></table>${src(esc(X.changeNote))}`; } },
};
const DOCS = Object.entries(DOC).map(([id, d]) => ({ id, t: d.t, d: d.d, land: !!d.land }));
// need 우리 회사에 해당하는 서류인지
function needOf(id, R) { const d = DOC[id]; if (d.need) return !!d.need(R.c); if (d.for.includes('*')) return true; return on(R).some(x => d.for.includes(x.d.id)); }
const render = (id, S, R, X, o) => DOC[id].f(S, R, X, o);

return { esc, SHAPE, chip, lawText, cite, mine, won, since, penal, DOCS, needOf, render, ROLE, roles, names, STEPS, FIRST, L5, TBLNAME, PER };
})();
const $book = (() => {
const { D, PER, halfName } = $engine;
const { ST, BAND, on, off, rec, stat, miss, open, dues } = $state;
const { colName, lines } = $xlsx;
const { penal, lawText, mine, since } = $docs;
// 회사 하나를 엑셀 시트 일곱 장으로 바꾼다. 법규등록부 한 칸에 다 안 들어가는 의무가 있으면 '할 일 자세히'를 더해 여덟 장




const c = (v, s = 'cell') => ({ v, s }); const dt = s => D.ok(s) ? c(s, 'date') : c('', 'mid'), LV = { low: 'low', mid: 'warn', high: 'high', '': 'mid' };
const LIST = [ST.ok, ST.fixed, ST.part, ST.no, ST.todo, ST.na];
const hue = (col, a, b) => [[ST.no, 'high'], [ST.part, 'warn'], [ST.ok, 'low'], [ST.fixed, 'low']].map(([t, to]) => ({ ref: `${col}${a}:${col}${b}`, f: `$${col}${a}="${t}"`, to }));
// 제목 두 줄과 빈 줄, 표 머리를 얹는다. 표는 5번째 줄부터 시작한다
function sheet(name, title, note, H, rows, o = {}) {
  const last = colName(H.length - 1), all = [[c(title, 'title')], [c(note, 'note')], [], H.map(h => c(h[0], 'head')), ...rows]; return { name, cols: H.map(h => h[1]), rows: all, merges: [`A1:${last}1`, `A2:${last}2`], freeze: 4, head: 4, land: true, filter: rows.length ? `A4:${last}${all.length}` : '', ...o };
}
// 엑셀은 한 줄을 409포인트(글 26줄)까지만 보여 준다. 넘치는 의무는 등록부에 앞부분만 두고 모든 줄을 따로 적는다
const WIDE = 64, TALL = 26, MORE = '할 일 자세히';
function sheets(S, R, X, today) {
  const L = on(R), n = L.length, r = d => rec(S, d.id), who = d => S.own[d.id] || d.own, top = `${S.co.name || ''}   |   ${R.c.b?.t || ''}   |   상시근로자 ${S.co.emp || ''}명   |   ${halfName(S.cur)}`;
  const long = [], todo = (d, j, i) => { const all = [d.do, ...j.by.map(t => '· ' + t)], tall = k => lines(all.slice(0, k).join('\n'), WIDE); let k = all.length; if (tall(k) <= TALL) return all.join('\n'); long.push(...[d.do, ...j.by].map(t => [c(i + 1, 'mid'), c(d.part, 'mid'), c(d.t, 'bold'), c(t)])); while (tall(k) >= TALL) k--; return [...all.slice(0, k), `이어지는 ${all.length - k}가지는 '${MORE}' 시트에 있습니다.`].join('\n'); };
  const reg = sheet('법규등록부', '안전보건 법규등록부', `${top}   |   ${X.basis}`, [['번호', 6], ['분야', 15], ['의무', 24], ['할 일', WIDE], ['근거', 36], ['주기', 20], ['맡은 사람', 12], ['증빙서류', 28], ['보존(년)', 8], ['과태료와 벌칙', 34], ['이행', 13], ['보관하는 곳', 20]],
    L.map(({ d, j }, i) => { const s = stat(d, r(d)); return [c(i + 1, 'mid'), c(d.part, 'mid'), c(d.from ? `${d.t}\n(${since(d)})` : d.t, 'bold'), c(todo(d, j, i)), c(lawText(d).join('\n')), c(j.cyc[1], 'mid'), c(who(d), 'mid'), c(d.ev.join('\n')), c(d.keep || '', 'mid'), c(penal(d, R.c, X).join('\n')), c(ST[s], LV[BAND[s]]), c(S.where[d.id] || '')]; }), { dv: n ? [{ ref: `K5:K${4 + n}`, list: LIST }] : [], cf: n ? hue('K', 5, 4 + n) : [] });
  const Q = L.flatMap(({ d }) => d.chk.map((q, i) => [d, q, i])), ck = sheet('반기 점검', `${halfName(S.cur)} 점검표`, '답 칸에서 예나 아니요를 고릅니다. 아니요는 빨간색으로 보입니다.', [['번호', 6], ['분야', 15], ['의무', 26], ['확인할 것', 52], ['답', 10], ['점검한 날', 12], ['메모', 34]],
    Q.map(([d, q, i], x) => { const a = r(d)?.a[i]; return [c(x + 1, 'mid'), c(d.part, 'mid'), c(d.t, 'bold'), c(q), c(a === 'y' ? '예' : a === 'n' ? '아니요' : '', 'mid'), dt(r(d)?.d), c(i ? '' : r(d)?.note || '')]; }), { dv: Q.length ? [{ ref: `E5:E${4 + Q.length}`, list: ['예', '아니요', '해당 없음'] }] : [], cf: Q.length ? [{ ref: `E5:E${4 + Q.length}`, f: '$E5="아니요"', to: 'high' }, { ref: `E5:E${4 + Q.length}`, f: '$E5="예"', to: 'low' }] : [] });
  const B = L.filter(x => r(x.d)?.a.includes('n')), blank = Array.from({ length: 10 }, (_, i) => { const y = 5 + B.length + i, z = Array.from({ length: 10 }, () => c('')); z[6] = c('', 'date'); z[7] = c('', 'date'); z[8] = { v: '', s: 'mid', f: `IF(AND(B${y}="",D${y}=""),"",IF(H${y}<>"","끝남",IF(AND(G${y}<>"",G${y}<TODAY()),"늦음","진행 중")))` }; return z; }), fix = sheet('개선계획', '안전보건 의무 개선계획', `모자란 의무 ${B.filter(x => open(stat(x.d, r(x.d)))).length}개. 마친 날을 적으면 상태가 끝남으로 바뀝니다.`, [['번호', 6], ['의무', 26], ['모자란 점', 40], ['고칠 일', 42], ['필요한 사람과 예산', 24], ['맡은 사람', 12], ['기한', 12], ['마친 날', 12], ['상태', 11], ['메모', 20]],
    [...B.map(({ d }, i) => { const q = r(d), y = 5 + i; return [c(i + 1, 'mid'), c(d.t, 'bold'), c(miss(d, q).map(t => t + ': 아니요').join('\n')), c(q.fix), c(q.need), c(who(d), 'mid'), dt(q.due), dt(q.done), { v: D.ok(q.done) ? '끝남' : D.ok(q.due) && q.due < today ? '늦음' : '진행 중', s: 'mid', f: `IF(H${y}<>"","끝남",IF(AND(G${y}<>"",G${y}<TODAY()),"늦음","진행 중"))` }, c('')]; }), ...blank], { cf: [{ ref: `I5:I${14 + B.length}`, f: '$I5="늦음"', to: 'high' }, { ref: `I5:I${14 + B.length}`, f: '$I5="끝남"', to: 'low' }] });
  // 다음 날짜는 지난번에 한 날에서 계산한다. engine.js의 next와 같은 규칙
  const NX = { month: y => `EOMONTH(E${y},1)`, '2month': y => `EDATE(E${y},2)`, quarter: y => `EOMONTH(DATE(YEAR(E${y}),ROUNDUP(MONTH(E${y})/3,0)*3,1),3)`, half: y => `IF(MONTH(E${y})<=6,DATE(YEAR(E${y}),12,31),DATE(YEAR(E${y})+1,6,30))`, year: y => `DATE(YEAR(E${y})+1,12,31)`, '2year': y => `EDATE(E${y},24)`, '3year': y => `EDATE(E${y},36)` }, P = dues(S, R, today);
  const plan = sheet('연간 일정', '돌아오는 의무의 일정', '지난번에 한 날을 적으면 다음 날짜가 계산됩니다. 한 적이 없으면 지금 기간의 마지막 날입니다.', [['번호', 6], ['의무', 28], ['주기', 12], ['언제', 34], ['지난번에 한 날', 14], ['다음에 할 날', 14], ['맡은 사람', 12], ['증빙서류', 36]],
    P.map(({ d, j, due, last }, i) => { const y = 5 + i; return [c(i + 1, 'mid'), c(d.t, 'bold'), c(PER[j.cyc[0]], 'mid'), c(j.cyc[1]), dt(last), { v: due, s: 'date', f: `IF(E${y}="",DATE(${due.split('-').map(Number).join(',')}),${NX[j.cyc[0]](y)})` }, c(who(d), 'mid'), c(d.ev.join('\n'))]; }), { cf: P.length ? [{ ref: `F5:F${4 + P.length}`, f: '$F5<TODAY()', to: 'high' }, { ref: `F5:F${4 + P.length}`, f: '$F5<=TODAY()+30', to: 'warn' }] : [] });
  const E = L.filter(x => stat(x.d, r(x.d)) !== 'na').flatMap(({ d }) => d.ev.map(t => [d, t])), ev = sheet('증빙 대장', '증빙서류 보관 대장', '갖춘 서류에 있음을 고릅니다. 보존 기간이 빈 줄은 이 표를 만든 자료에서 기간을 정하지 않은 서류입니다.', [['번호', 6], ['분야', 15], ['의무', 28], ['서류', 36], ['법정 보존(년)', 12], ['있는지', 10], ['보관하는 곳', 26], ['맡은 사람', 12]],
    E.map(([d, t], i) => [c(i + 1, 'mid'), c(d.part, 'mid'), c(d.t, 'bold'), c(t), c(d.keep || '', 'mid'), c('', 'mid'), c(S.where[d.id] || ''), c(who(d), 'mid')]), { dv: E.length ? [{ ref: `F5:F${4 + E.length}`, list: ['있음', '없음'] }] : [], cf: E.length ? [{ ref: `F5:F${4 + E.length}`, f: '$F5="없음"', to: 'high' }, { ref: `F5:F${4 + E.length}`, f: '$F5="있음"', to: 'low' }] : [] });
  const O = off(R), no = sheet('적용 제외', '적용하지 않는 의무와 까닭', '업종, 인원, 하는 일과 설비를 기준으로 해당하지 않는다고 본 의무입니다. 회사 사정이 바뀌면 다시 확인합니다.', [['번호', 6], ['분야', 15], ['의무', 30], ['근거', 40], ['해당하지 않는 까닭', 70]],
    [...L.filter(x => stat(x.d, r(x.d)) === 'na').map(x => [x.d, '회사가 정함: ' + r(x.d).na]), ...O.map(x => [x.d, x.j.why.join('\n')])].map(([d, t], i) => [c(i + 1, 'mid'), c(d.part, 'mid'), c(d.t, 'bold'), c(lawText(d).join('\n')), c(t)]));
  const ch = sheet('바뀌는 법', '2027년 바뀌는 안전보건 법령', X.changeNote, [['시행일', 13], ['바뀌는 것', 28], ['내용', 70], ['우리 회사', 44], ['근거', 40]], X.change.map(x => [c(x.on, 'date'), c(x.t, 'bold'), c(x.d), c(mine(x, R.c, X)), c([...lawText(x), x.bu].join('\n'))]));
  const det = long.length ? [sheet(MORE, MORE, '법규등록부 한 칸에 다 들어가지 않는 의무의 할 일을 한 줄씩 적었습니다. 번호는 법규등록부의 번호입니다.', [['번호', 6], ['분야', 15], ['의무', 30], ['할 일', 110]], long)] : [];
  return [reg, ...det, ck, fix, plan, ev, no, ch];
}

return { c, LIST, hue, sheet, sheets };
})();
const $ics = (() => {
const { D, PER, first } = $engine;
// 달력 파일(.ics). 의무마다 되풀이되는 하루짜리 일정 하나와 7일 전 아침 9시 알림을 넣는다

const E = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'), dt = s => s.replace(/-/g, '');
// 한 줄은 75바이트를 넘지 않게 접는다
const enc = new TextEncoder(), fold = l => { let o = '', n = 0; for (const c of l) { const b = enc.encode(c).length; if (n + b > 73) { o += '\r\n '; n = 1; } o += c; n += b; } return o; };
const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
const isEnd = s => D.end(...s.split('-').slice(0, 2).map(Number)) === s;
// 되풀이 규칙과 첫 날. 29일부터 31일은 없는 달이 있으므로 달의 마지막 날이 아니면 28일로 당긴다
function rule(per, due) {
  const N = { month: 1, '2month': 2, quarter: 3, half: 6 }[per]; if (N) { if (isEnd(due)) return [due, `FREQ=MONTHLY;INTERVAL=${N};BYMONTHDAY=-1`]; const s = Number(due.slice(8)) > 28 ? due.slice(0, 8) + '28' : due; return [s, `FREQ=MONTHLY;INTERVAL=${N}`]; }
  const s = due.endsWith('-02-29') ? due.slice(0, 8) + '28' : due; return [s, `FREQ=YEARLY;INTERVAL=${{ year: 1, '2year': 2, '3year': 3 }[per]}`];
}
function ics(L, name, today) {
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), who = hash(name || ''), seq = Math.max(0, D.gap('2026-01-01', today)), ev = (uid, day, t, note, rr) => ['BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${now}`, `SEQUENCE:${seq}`, `DTSTART;VALUE=DATE:${dt(day)}`, `DTEND;VALUE=DATE:${dt(D.day(day, 1))}`, ...(rr ? [`RRULE:${rr}`] : []), `SUMMARY:${E(t)}`, `DESCRIPTION:${E(note)}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${E(t)}`, 'TRIGGER:-P6DT15H', 'END:VALARM', 'END:VEVENT'];
  const o = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//duty2027//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${E(`${name ? name + ' ' : ''}안전보건 일정`)}`];
  for (const { d, j, due, late, last } of L) { const note = `${d.do}\n주기: ${j.cyc[1]}\n증빙: ${d.ev.join(', ')}${last ? `\n지난번: ${D.ko(last)}` : ''}`, [s, rr] = rule(j.cyc[0], late ? first(j.cyc[0], today) : due); if (late) o.push(...ev(`${d.id}-late-${who}@duty2027`, today, `날짜가 지난 일: ${d.t}`, `${D.ko(due)}까지였습니다.\n${note}`)); o.push(...ev(`${d.id}-${who}@duty2027`, s, `${d.t} (${PER[j.cyc[0]]})`, note, rr)); }
  return [...o, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

return { rule, ics };
})();
const $docx = (() => {
const { zip } = $xlsx;
const { SHAPE } = $docs;
// docs.js가 만든 HTML을 워드 파일(.docx)로 바꾼다. 외부 도구를 쓰지 않는다


const NS = 'http://schemas.openxmlformats.org/', HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', W = `xmlns:w="${NS}wordprocessingml/2006/main" xmlns:r="${NS}officeDocument/2006/relationships"`;
const xe = s => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), mm = n => Math.round(n * 56.693);
// 표지 모양은 글자로 바꾼다: 네모 지킴, 세모 모자람, 동그라미 못 지킴, 빈 네모 아직
const MARK = { low: ['■', '00714A'], mid: ['▲', 'B38600'], high: ['●', 'C8102E'], '': ['□', '6E7A82'] };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: '\u00a0', emsp: '\u2003', ensp: '\u2002' };

// ---------- HTML을 나무로
function parse(h) {
  for (const [k, s] of Object.entries(SHAPE)) h = h.split(s).join(`<i k="${k}"></i>`); const root = { t: 'root', c: [], a: {} }, st = [root];
  for (const m of h.matchAll(/<(\/?)([a-z0-9]+)([^>]*)>|([^<]+)/gi)) { const top = st.at(-1);
    if (m[4] !== undefined) { const s = m[4].replace(/\s*\n\s*/g, ' ').replace(/&([a-z]+|#\d+);/g, (x, k) => { if (ENT[k] === undefined) throw new Error('모르는 기호 ' + x); return ENT[k]; }); if (s) top.c.push(s); continue; }
    if (m[1]) { if (top.t !== m[2]) throw new Error(`짝이 맞지 않는 태그 ${top.t} ${m[2]}`); st.pop(); continue; }
    const a = Object.fromEntries([...m[3].matchAll(/([a-z-]+)="([^"]*)"/g)].map(x => [x[1], x[2]])), n = { t: m[2], a, k: new Set((a.class || '').split(/\s+/).filter(Boolean)), c: [] }; top.c.push(n); if (m[2] !== 'br') st.push(n); }
  if (st.length > 1) throw new Error('닫지 않은 태그 ' + st.at(-1).t); return root;
}
const BLOCK = new Set(['h1', 'h2', 'h3', 'p', 'div', 'section', 'ul', 'ol', 'li', 'table']);

// ---------- 문단과 글자
const run = (s, f) => `<w:r><w:rPr>${f.b ? '<w:b/>' : ''}${f.color ? `<w:color w:val="${f.color}"/>` : ''}${f.sz ? `<w:sz w:val="${f.sz}"/><w:szCs w:val="${f.sz}"/>` : ''}${f.u ? '<w:u w:val="single"/>' : ''}</w:rPr>${s}</w:r>`, text = s => `<w:t xml:space="preserve">${xe(s)}</w:t>`;
const para = (runs, p) => `<w:p><w:pPr>${p.style ? `<w:pStyle w:val="${p.style}"/>` : ''}${p.keep ? '<w:keepNext/>' : ''}${p.brk ? '<w:pageBreakBefore/>' : ''}${p.num ? `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${p.num}"/></w:numPr>` : ''}<w:spacing w:before="${p.before || 0}" w:after="${p.after ?? 60}"${p.ex ? ` w:line="${p.ex}" w:lineRule="exact"` : p.line ? ` w:line="${p.line}" w:lineRule="auto"` : ''}/>${p.al ? `<w:jc w:val="${p.al}"/>` : ''}</w:pPr>${runs}</w:p>`;
// 글자 안쪽을 훑어 문단 여러 개로 나눈다. ctx = { f:글자 모양, p:문단 모양, N:번호 매기기 }
function flow(nodes, ctx) {
  const out = []; let cur = ''; const flush = () => { if (cur.replace(/<w:r><w:rPr>.*?<\/w:rPr><w:t xml:space="preserve"> *<\/w:t><\/w:r>/g, '')) out.push(para(cur, ctx.p)); cur = ''; if (ctx.p.brk) ctx.p = { ...ctx.p, brk: 0 }; };
  const inl = (n, f) => { if (typeof n === 'string') { cur += run(text(n), f); return; } if (n.t === 'br') { cur += run('<w:br/>', f); return; } if (n.t === 'i') { const [s, c] = MARK[n.a.k]; cur += run(text(s + ' '), { ...f, color: c }); return; }
    if (n.k.has('ln')) { const px = Number((n.a.style || '').match(/min-width:(\d+)/)?.[1] || 90); cur += run(text('\u00a0'.repeat(Math.max(4, Math.round(px * .75 / 3.3)))), { ...f, u: 1 }); return; }
    if (BLOCK.has(n.t)) { flush(); out.push(...block(n, { ...ctx, f })); return; } const g = { ...f }; if (n.t === 'b') g.b = 1; if (n.t === 'small') { g.sz = Math.min(g.sz, 16); if (!g.white) g.color = '444444'; } for (const x of n.c) inl(x, g); };
  for (const n of nodes) inl(n, ctx.f); flush(); return out;
}
const NEWPAGE = '<w:p><w:pPr><w:pageBreakBefore/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>';
const HX = { h1: ['Heading1', 38], h2: ['Heading2', 23], h3: ['Heading3', 21] };
function block(n, ctx) {
  const { f, p } = ctx, k = n.k; if (HX[n.t]) { const [style, sz] = HX[n.t]; return flow(n.c, { ...ctx, f: { ...f, b: 1, sz }, p: { ...p, style, keep: 1, before: n.t === 'h1' ? 0 : 150, after: n.t === 'h1' ? 120 : 50 } }); }
  if (n.t === 'section') { const o = []; let first = 1; for (const x of n.c) { if (typeof x === 'string' && !x.trim()) continue; const q = { ...ctx, p: { ...p, brk: first && (k.has('brk') || p.brk) ? 1 : 0, keep: k.has('avoid') ? 1 : p.keep } }; o.push(...(typeof x === 'string' ? flow([x], q) : block(x, q))); first = 0; } return o; }
  if (p.brk && (n.t === 'table' || (n.t === 'div' && k.has('top')))) return [NEWPAGE, ...block(n, { ...ctx, p: { ...p, brk: 0 } })];
  if (n.t === 'table') return [table(n, ctx), '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="90" w:lineRule="exact"/></w:pPr></w:p>'];
  if (n.t === 'ul' || n.t === 'ol') { const num = n.t === 'ol' ? ctx.N.ol() : 2; return n.c.filter(x => x.t === 'li').flatMap(x => flow(x.c, { ...ctx, p: { ...p, num, after: 30 } })); }
  if (n.t === 'div') { if (k.has('top')) return top(n, ctx); if (k.has('pol')) return [box(flow(n.c, { ...ctx, f: { ...f, sz: 22 }, p: { ...p, line: 400 } }), ctx), '<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>']; return flow(n.c, { ...ctx, p: { ...p, after: 0 } }); }
  const q = { ...p }, g = { ...f }; if (k.has('src')) { g.sz = 16; g.color = '444444'; q.before = 100; } if (k.has('who')) { g.b = 1; g.sz = 24; } if (k.has('end')) { q.al = 'center'; q.before = 240; } if (k.has('demo')) g.b = 1; return flow(n.c, { ...ctx, f: g, p: q });
}

// ---------- 표
const B = n => `<w:${n} w:val="single" w:sz="4" w:space="0" w:color="7C8890"/>`, NO = n => `<w:${n} w:val="nil"/>`, SIDE = ['top', 'left', 'bottom', 'right'];
const tblPr = (w, bd = 1) => `<w:tblPr><w:tblW w:w="${w}" w:type="dxa"/>${bd ? `<w:tblBorders>${[...SIDE, 'insideH', 'insideV'].map(B).join('')}</w:tblBorders>` : ''}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="36" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="36" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr>`;
const cell = (w, body, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.span > 1 ? `<w:gridSpan w:val="${o.span}"/>` : ''}${o.vm ? `<w:vMerge${o.vm === 1 ? ' w:val="restart"' : ''}/>` : ''}${o.bare ? `<w:tcBorders>${SIDE.map(NO).join('')}</w:tcBorders>` : ''}${o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>` : ''}<w:vAlign w:val="${o.va || 'center'}"/></w:tcPr>${body || `<w:p><w:pPr><w:spacing w:before="0" w:after="0"${o.ex ? ' w:line="250" w:lineRule="exact"' : ''}/></w:pPr></w:p>`}</w:tc>`;
// 칸의 글이 몇 줄이 될지 어림한다. w는 칸 너비, em은 글자 크기. 쪽보다 긴 줄을 못 나누게 하면 워드가 종이 밖으로 글을 내보낸다
const linesIn = (n, w, em) => { let L = 1, x = 0; const go = q => { if (typeof q !== 'string') { if (q.t === 'br' || BLOCK.has(q.t)) { L++; x = 0; } return q.c.forEach(go); } for (const ch of q) { x += ch.charCodeAt(0) > 255 ? em : em * .55; if (x > w) { L++; x = em; } } }; n.c.forEach(go); return L; };
const row = (cells, o = {}) => `<w:tr><w:trPr>${o.split ? '' : '<w:cantSplit/>'}${o.h ? `<w:trHeight w:val="${o.h}" w:hRule="atLeast"/>` : ''}${o.head ? '<w:tblHeader/>' : ''}</w:trPr>${cells}</w:tr>`;
const HT = { s2: 8, s3: 9.4, s5: 14 }, CH = { h3: 18, h5: 30 };
function table(n, ctx) {
  const W0 = ctx.w, k = n.k, rows = []; const walk = (x, head) => { for (const c of x.c) if (typeof c !== 'string') c.t === 'tr' ? rows.push([c, head]) : walk(c, c.t === 'thead'); }; walk(n, false);
  // 자리 잡기: 가로 세로로 합친 칸을 센다
  const G = [], at = []; rows.forEach(([tr], r) => { let c = 0; at[r] = []; for (const td of tr.c) { if (typeof td === 'string') continue; G[r] ||= []; while (G[r][c]) c++; const cs = Number(td.a.colspan || 1), rs = Number(td.a.rowspan || 1); for (let i = 0; i < rs; i++) for (let j = 0; j < cs; j++) { (G[r + i] ||= [])[c + j] = { td, first: i === 0, lead: j === 0, cs, rs }; } at[r].push(c); c += cs; } });
  const cols = Math.max(...G.map(g => g.length)), wd = Array(cols).fill(0), pct = td => { const m = (td.a.style || '').match(/width:([\d.]+)%/); return m ? Number(m[1]) / 100 * W0 : k.has('meta') && td.t === 'th' ? W0 * .09 : k.has('big') && td.t === 'th' ? mm(32) : 0; };
  for (const g of G) g.forEach((x, c) => { if (x.cs === 1 && x.first && !wd[c]) wd[c] = pct(x.td); }); const free = wd.filter(x => !x).length, left = W0 - wd.reduce((a, b) => a + b, 0); if (free) wd.forEach((x, i) => { if (!x) wd[i] = Math.max(300, left / free); }); const sum = wd.reduce((a, b) => a + b, 0), ws = wd.map(x => Math.round(x / sum * W0)); ws[cols - 1] += W0 - ws.reduce((a, b) => a + b, 0);
  const small = k.has('sheet') || k.has('grid3') ? 18 : 19, body = rows.map(([tr, head], r) => { const u = tr.k.has('u'), tot = tr.k.has('tot'); let c = 0, h = 0, o = ''; const split = !head && !u && G[r].some((x, c) => x.first && x.lead && linesIn(x.td, ws.slice(c, c + x.cs).reduce((a, b) => a + b, 0) - 180, small * 10) > 17); for (const s of Object.keys(HT)) if (tr.k.has(s)) h = mm(HT[s] * (ctx.hs || 1)); if (k.has('sig')) h = mm(14 * (ctx.hs || 1)); { const m = (tr.a.style || '').match(/height:([\d.]+)mm/); if (m) h = mm(Number(m[1])); }
    while (c < cols) { const x = G[r][c]; if (!x) { o += cell(ws[c], ''); c++; continue; } const td = x.td, th = td.t === 'th', w = ws.slice(c, c + x.cs).reduce((a, b) => a + b, 0); for (const s of Object.keys(CH)) if (td.k.has(s)) h = Math.max(h, mm(CH[s]));
      const f = { ...ctx.f, sz: td.k.has('sm') ? 16 : th && k.has('sheet') ? 17 : small, b: th ? 1 : 0, ...(u ? { color: 'FFFFFF', white: 1, sz: 20 } : {}) }, p = { after: 0, keep: head || u || (ctx.p.keep && r < rows.length - 1) ? 1 : 0, al: td.k.has('c') || (th && !u) ? 'center' : td.k.has('r') ? 'right' : '', ...(k.has('tight') ? { ex: 250 } : {}) };
      o += cell(w, x.first ? flow(td.c, { ...ctx, f, p, w: w - 180 }).join('').replace(/<\/w:tbl>$/, '</w:tbl><w:p/>') : '', { ex: k.has('tight'), span: x.cs, vm: x.rs > 1 ? x.first ? 1 : 2 : 0, fill: u ? '00714A' : th ? 'E3E9EC' : tot ? 'F1F4F5' : '', bare: td.k.has('no0'), va: td.k.has('h3') || td.k.has('h5') || split || (k.has('reg') && !th) ? 'top' : 'center' }); c += x.cs; }
    return row(o, { h, head, split }); }).join('');
  return `<w:tbl>${tblPr(W0)}<w:tblGrid>${ws.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${body}</w:tbl>`;
}
// 제목과 결재칸을 한 줄에 놓는다. 제목 칸에는 테두리가 없다
function top(n, ctx) {
  const h = n.c.find(x => x.t === 'h1'), t = n.c.find(x => x.t === 'table'), names = []; const walk = x => { for (const c of x.c || []) if (c.t === 'th') names.push(c.c.join('')); else walk(c); }; walk(t);
  const a = mm(8), b = mm(22), w = ctx.w - a - 3 * b, P = s => para(run(text(s), { b: 1, sz: 17 }), { after: 0, al: 'center' }), T = flow(h.c, { ...ctx, f: { ...ctx.f, b: 1, sz: 38 }, p: { ...ctx.p, style: 'Heading1', after: 0 } }).join('');
  return [`<w:tbl>${tblPr(ctx.w)}<w:tblGrid><w:gridCol w:w="${w}"/><w:gridCol w:w="${a}"/>${`<w:gridCol w:w="${b}"/>`.repeat(3)}</w:tblGrid>${row(cell(w, T, { vm: 1, bare: 1, va: 'top' }) + cell(a, P(names[0]), { vm: 1, fill: 'E3E9EC' }) + names.slice(1).map(s => cell(b, P(s), { fill: 'E3E9EC' })).join(''))}${row(cell(w, '', { vm: 2, bare: 1 }) + cell(a, '', { vm: 2, fill: 'E3E9EC' }) + cell(b, '').repeat(3), { h: mm(13) })}</w:tbl>`, '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="160" w:lineRule="exact"/></w:pPr></w:p>'];
}
const box = (L, ctx) => `<w:tbl>${tblPr(ctx.w)}<w:tblGrid><w:gridCol w:w="${ctx.w}"/></w:tblGrid>${row(cell(ctx.w, L.join(''), { va: 'top' }), { h: mm(60), split: 1 })}</w:tbl>`;

// ---------- 파일로 묶기
const FONT = '<w:rFonts w:ascii="맑은 고딕" w:hAnsi="맑은 고딕" w:eastAsia="맑은 고딕" w:cs="맑은 고딕"/>';
const STYLES = `${HEAD}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr>${FONT}<w:sz w:val="19"/><w:szCs w:val="19"/><w:lang w:val="ko-KR" w:eastAsia="ko-KR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="50" w:line="250" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${[1, 2, 3].map(i => `<w:style w:type="paragraph" w:styleId="Heading${i}"><w:name w:val="heading ${i}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:outlineLvl w:val="${i - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${[38, 23, 21][i - 1]}"/></w:rPr></w:style>`).join('')}<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`;
const lvl = (fmt, t) => `<w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${t}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="380" w:hanging="380"/></w:pPr></w:lvl>`;
function docx(html, { title = '', land = false, by = '', hs = 1 } = {}) {
  const pw = land ? 297 : 210, ph = land ? 210 : 297, mx = land ? 10 : 11, my = land ? 10 : 12, w = mm(pw - mx * 2); let nums = 2; const N = { ol: () => ++nums }, body = flow(parse(html).c, { f: { sz: 19 }, p: { after: 50 }, w, N, hs }).join('');
  const page = `<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="${mm(pw)}" w:h="${mm(ph)}"${land ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${mm(my)}" w:right="${mm(mx)}" w:bottom="${mm(my + 2)}" w:left="${mm(mx)}" w:header="400" w:footer="300" w:gutter="0"/></w:sectPr>`, fld = s => `<w:fldSimple w:instr=" ${s} "><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>`;
  return zip([
    ['[Content_Types].xml', `${HEAD}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ['_rels/.rels', `${HEAD}<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${NS}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="${NS}package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
    ['docProps/core.xml', `${HEAD}<cp:coreProperties xmlns:cp="${NS}package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe(title)}</dc:title><dc:creator>${xe(by)}</dc:creator></cp:coreProperties>`],
    ['word/document.xml', `${HEAD}<w:document ${W}><w:body>${body}${page}</w:body></w:document>`],
    ['word/_rels/document.xml.rels', `${HEAD}<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${NS}officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${NS}officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="${NS}officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>`],
    ['word/styles.xml', STYLES],
    ['word/numbering.xml', `${HEAD}<w:numbering ${W}><w:abstractNum w:abstractNumId="1">${lvl('decimal', '%1.')}</w:abstractNum><w:abstractNum w:abstractNumId="2">${lvl('bullet', '·')}</w:abstractNum><w:num w:numId="2"><w:abstractNumId w:val="2"/></w:num>${Array.from({ length: nums - 2 }, (_, i) => `<w:num w:numId="${i + 3}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('')}</w:numbering>`],
    ['word/footer1.xml', `${HEAD}<w:ftr ${W}><w:p><w:pPr><w:spacing w:after="0"/><w:jc w:val="center"/></w:pPr>${fld('PAGE')}<w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:t xml:space="preserve"> / </w:t></w:r>${fld('NUMPAGES')}</w:p></w:ftr>`],
  ]);
}
// 여러 서류를 번호를 붙여 한 묶음으로. list = [{ name, land, html }]
const docxAll = (list, by) => zip(list.map((d, i) => [`${String(i + 1).padStart(2, '0')}_${d.name.replace(/[\\/:*?"<>|]/g, '').replace(/ /g, '_')}.docx`, docx(d.html, { title: d.name, land: d.land, by })]));

return { docx, docxAll };
})();
const $sample = (() => {
const { D, PLAN, halfRange } = $engine;
const { SEVEN, newState, newRec, scan, on } = $state;
// 처음 여는 사람이 완성된 모습을 볼 수 있게 채운 예시. 회사와 사람 이름은 꾸며 낸 것이다


const POLICY = '우리는 납기와 비용보다 일하는 사람이 다치지 않는 것을 먼저 둡니다.\n\n하나, 위험은 그 일을 하는 사람과 함께 찾고, 찾은 위험은 맡을 사람과 날짜를 정해 고칩니다.\n둘, 안전보건에 필요한 사람과 예산을 해마다 정하고, 정한 곳에 씁니다.\n셋, 안전보건 법령에서 정한 의무를 반기마다 점검하고, 모자란 것은 바로 채웁니다.\n넷, 위험하면 누구나 작업을 멈출 수 있고, 멈춘 사람을 불리하게 대하지 않습니다.\n다섯, 협력업체와 함께 일하는 사람에게도 같은 기준을 지킵니다.';
const GOALS = ['정기 위험성평가를 상반기 안에 마치고 나온 개선대책을 기한 안에 모두 이행', '근로자 정기 안전보건교육 시간을 반기마다 모두 채움', '비상대응 훈련을 반기마다 1회 실시', '작업 전 안전점검회의를 일하는 날마다 실시', ''];

// 못 지킨 예시로 쓸 의무: [번호, 고칠 일, 사람과 예산, 며칠 뒤, 고쳤는지]
const BAD = {
  'edu-regular': [3, '빠진 3명은 다음 주 오전에 따로 교육하고 서명을 받음', '강사 김철수, 비용 없음', 9, 0],
  'risk': [2, '개선대책 5건에 담당자와 기한을 적어 넣음', '김철수', 6, 1],
  'sign': [1, '세척실과 출하장의 바랜 표지 4장을 새것으로 바꿈', '표지 구입 6만원', 12, 0],
  'sapa-risk': [2, '위험성평가 결과를 대표자에게 보고하고 서명을 받음', '', 3, 1],
  'sapa-power': [2, '관리감독자 두 사람의 반기 평가표를 씀', '홍길동', 14, 0],
  'sapa-manual': [2, '프레스 끼임을 가정해 훈련을 하고 기록을 남김', '참가 30명, 작업 1시간 중단', 20, 0],
  'sapa-contract': [0, '청소 용역 재계약 전에 평가표로 업체를 확인함', '', 25, 0],
  'contract-council': [1, '이번 달 협의체 회의를 열고 회의록을 남김', '', 5, 0],
  'fork-plan': [0, '출하장 지게차의 작업계획서를 다시 쓰고 운전자에게 알림', '박민수', 8, 0],
};

function sample(X, today) {
  const S = newState(today), day = n => D.day(today, n), h = S.half[S.cur], F = ['corp', 'desk', 'field', 'foreign', 'union', 'driver', 'sub', 'outsource', 'forklift', 'press', 'hoist', 'cutter', 'lathe', 'grinder', 'comp', 'vessel', 'lev', 'hot', 'ladder', 'heavy', 'repeat', 'msds', 'solvent', 'noise', 'lorry', 'ownbldg', 'fire', 'elev', 'elec75', 'kw300'];
  Object.assign(S.co, { name: '예시정밀', ceo: '홍길동', addr: '', biz: 'metal', emp: '62', all: '', amt: '', subn: '6' }); for (const k of F) if (X.FACT[k]) S.co.x[k] = 1;
  Object.assign(S.who, { boss: '홍길동', chief: '', safe: '', health: '', mgr: '', lead: '김철수, 박민수', rep: '이영희' });
  const R = scan(S, X, X.FACT, X.BIZ), L = on(R), OWN = { 관리감독자: '김철수', '안전보건 담당': '김철수', '보건 담당': '이영희', '시설 담당': '박민수', '인사·총무': '이영희', 사업주: '홍길동' };
  let n = 0; for (const { d, j } of L) {
    if (OWN[d.own]) S.own[d.id] = OWN[d.own]; S.where[d.id] = d.part === '교육' ? '사무실 교육 서류함' : d.part === '중대재해처벌법' ? '대표자실 안전 서류철' : '사무실 안전 서류함'; const per = j.cyc[0], i = n++;
    if (PLAN.includes(per) && i % 4 !== 3) S.last[d.id] = per === 'month' ? day(-24) : per === 'quarter' ? D.mon(today, -2) : D.mon(today, -5);
    const key = BAD[d.id] ? d.id : /지게차/.test(d.t) && /작업계획/.test(d.t) ? 'fork-plan' : '', seven = SEVEN.includes(d.id); if (!key && !seven && i % 5 === 4) continue; // 아직 확인하지 않은 의무도 남겨 둔다
    const r = newRec(); r.a = d.chk.map(() => 'y'); r.d = day(-1 - i % 6); if (key) { const [q, fix, need, due, done] = BAD[key]; r.a[Math.min(q, d.chk.length - 1)] = 'n'; Object.assign(r, { fix, need, due: day(due), done: done ? today : '' }); } h.r[d.id] = r;
  }
  const [a] = halfRange(S.cur); h.from = day(-6) < a ? a : day(-6); h.to = today; h.by = '김철수'; h.how = 'self'; h.say = '훈련과 책임자 평가를 이번 달 안에 마칠 것. 표지와 교육에 필요한 돈은 바로 쓸 것.';
  S.pol = { text: POLICY, goals: [...GOALS], day: `${today.slice(0, 4)}-01-02` <= today ? `${today.slice(0, 4)}-01-02` : today };
  S.log.bud.forEach((b, i) => { b.plan = ['1200', '800', '240', '500', '60', '180', '40'][i] || ''; b.used = ['600', '430', '95', '210', '30', '180', ''][i] || ''; });
  S.log.sub = [{ t: '예시환경', work: '공장 청소와 폐기물 분리', who: '박영수' }, { t: '예시설비', work: '프레스와 호이스트 정비', who: '최정호' }];
  S.log.voice = [{ d: day(-40), who: '생산팀', t: '프레스 3호기 발판이 흔들림', fix: '발판 고정 볼트를 바꾸고 미끄럼 방지판을 붙임', done: day(-36) }, { d: day(-12), who: '이영희', t: '세척실 환기가 약해 냄새가 남', fix: '국소배기장치 덕트 청소를 예약함', done: '' }];
  S.log.acc = []; S.log.order = []; return S;
}

return { POLICY, GOALS, sample };
})();
const $app = (() => {
const { D, PER, PLAN, halfName, halfRange, fines, rate, lack, judge, TBLREF } = $engine;
const { SEVEN, ST, BAND, ROLES, LOG, newState, newRec, sane, scan, on, off, rec, stat, count, sevens, nextHalf, openHalf, dues, left } = $state;
const { esc, SHAPE, chip, DOCS, render, needOf, won, roles, ROLE } = $docs;
const { xlsx } = $xlsx;
const { sheets } = $book;
const { ics } = $ics;
const { docx, docxAll } = $docx;
const { sample, POLICY, GOALS } = $sample;
// 화면. 글자 입력은 바로 저장하고, 단추를 누를 때만 다시 그린다.








const X = DATA, DEMO = !!X.demo, KEY = 'duty2027' + (DEMO ? '-demo' : ''), $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], today = () => D.str(new Date());
X.DUTY = Object.fromEntries(X.duties.map(d => [d.id, d])); X.FACT = Object.fromEntries(X.facts.map(f => [f.id, f])); X.BIZ = Object.fromEntries(X.biz.map(b => [b.id, b]));
const IDS = new Set(X.duties.map(d => d.id)), STEPS = [['co', '우리 회사'], ['work', '하는 일과 설비'], ['duty', '해당하는 의무'], ['seven', '반기 점검 7가지'], ['plan', '일정'], ['docs', '서류 뽑기']];
let B = load() || { cur: 0, list: [newState(today())] }, S = B.list[B.cur], R = null, view = 'co', sel = '', doc = 'report', find = '', bfind = '', pick = false, filt = 'all', saveOk = true, timer = 0;
// 체험판에서는 나머지 의무가 해당하는지와 이름만 안다
const more = () => (X.more || []).filter(d => judge(d, R.c, X.FACT).v), hits = () => [...on(R).map(q => q.d), ...more()];
const calc = () => { R = scan(S, X, X.FACT, X.BIZ); }, H = () => S.half[S.cur], fresh = () => !S.co.name && !S.co.biz && !Object.keys(S.co.x).length && !Object.keys(H().r).length;

// ---------- 저장
function book(o) { if (!o || o.app !== 'duty-book' || !Array.isArray(o.list)) return null; const L = o.list.map(x => sane(x, today(), IDS)).filter(Boolean); return L.length ? { cur: Math.min(L.length - 1, Math.max(0, Number(o.cur) || 0)), list: L } : null; }
function load() { try { return book(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } }
const pack = () => JSON.stringify({ v: 1, app: 'duty-book', ...B });
function save() { try { localStorage.setItem(KEY, pack()); saveOk = true; } catch { saveOk = false; } const e = $('#saved'); if (e) { e.textContent = saveOk ? '이 컴퓨터에 저장됨' : '자동 저장이 막혀 있습니다. 파일로 저장하세요'; e.classList.toggle('bad', !saveOk); } }
function dirty(re) { clearTimeout(timer); timer = setTimeout(save, 250); if (re) calc(); rail(); }
function at(path, make) {
  const p = path.split('/'), k = p.pop(); let o; if (p[0] === 'r') { const r = H().r; o = r[p[1]] || (make ? r[p[1]] = newRec() : null); return [o, k]; }
  o = { co: S.co, who: S.who, h: H(), own: S.own, where: S.where, last: S.last, pol: S.pol, log: S.log }[p[0]]; for (const q of p.slice(1)) o = o?.[q]; return [o, k];
}
const put = (path, v) => { const [o, k] = at(path, true); if (o) o[k] = v; }, got = path => { const [o, k] = at(path); return o?.[k]; };
const down = (name, data, type) => { const u = URL.createObjectURL(new Blob([data], { type })), l = document.createElement('a'); l.href = u; l.download = name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
const fname = (t, x) => `${t}_${(S.co.name || '회사').replace(/[\\/:*?"<>|]/g, '')}_${halfName(S.cur).replace(/ /g, '')}.${x}`;
let tt = 0; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4200); };

// ---------- 조각
const inp = (p, o = {}) => `<input data-b="${esc(p)}" type="${o.type || 'text'}" value="${esc(got(p) ?? '')}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.num ? ' inputmode="decimal"' : ''}${o.re ? ' data-re' : ''}${o.al ? ` aria-label="${esc(o.al)}"` : ''}>`;
const field = (l, p, o = {}) => `<label class="f ${o.w || ''}"><span>${l}</span>${inp(p, o)}${o.h ? `<small>${o.h}</small>` : ''}</label>`;
const area = (l, p, o = {}) => `<label class="f wide"><span>${l}</span><textarea data-b="${esc(p)}" rows="${o.rows || 2}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>${esc(got(p) ?? '')}</textarea>${o.h ? `<small>${o.h}</small>` : ''}</label>`;
const seg = (p, opts, v = got(p)) => `<div class="seg" role="group">${opts.map(([k, t]) => `<button type="button" data-set="${esc(p)}|${esc(k)}" aria-pressed="${v === k}">${t}</button>`).join('')}</div>`;
const btn = (t, d, x = '', c = '') => `<button type="button" class="b ${c}" data-do="${d}"${x !== '' ? ` data-x="${esc(x)}"` : ''}>${t}</button>`;
const next = (v, t) => `<div class="next">${btn(t, 'go', v, 'p')}</div>`;
const fact = f => `<button type="button" class="fact" data-do="fact" data-x="${f.id}" aria-pressed="${!!S.co.x[f.id]}"><b>${esc(f.t)}</b>${f.h ? `<small>${esc(f.h)}</small>` : ''}</button>`;
// 받침에 맞는 조사를 붙인다. 괄호나 숫자로 끝나면 마지막 한글을 본다
const jo = (s, a, b) => { const c = (String(s).match(/[가-힣](?=[^가-힣]*$)/) || ['가'])[0].charCodeAt(0) - 0xac00; return s + (c % 28 ? a : b); };
const LACK = { biz: '업종', emp: '이 사업장의 상시근로자 수', amt: '공사금액' }, need = () => lack(R.c).map(k => LACK[k]);
const missing = () => `<p class="empty">${jo(need().join(', '), '을', '를')} 적으면 해당하는 의무가 나옵니다.</p>${next('co', '우리 회사 적으러 가기')}`;
// 줄을 더해 가며 적는 표
const rows = k => `<div class="rows">${S.log[k].map((_, i) => `<div class="rw">${LOG[k].map(([c, t, w, ty]) => `<label style="--w:${w}"><span>${t}</span>${inp(`log/${k}/${i}/${c}`, { type: ty })}</label>`).join('')}<button type="button" class="tx" data-do="delrow" data-x="${k}|${i}" aria-label="${i + 1}번째 줄 빼기">빼기</button></div>`).join('')}${btn('줄 더하기', 'addrow', k)}</div>`;

// ---------- 왼쪽 줄
function rail() {
  const c = count(S, R), no = lack(R.c).length, n = hits().length, Q = sevens(R), q = count(S, R, S.cur, d => SEVEN.includes(d.id)), P = no ? [] : dues(S, R, today()), late = P.filter(x => x.late).length, l = left(S.cur, today()), nx = nextHalf(S.cur);
  const st = { co: S.co.name ? esc(S.co.name) : '회사 이름부터', work: `${Object.keys(S.co.x).length}개 고름`, duty: no ? '업종과 인원을 적은 뒤' : `${n}개 해당`, seven: no ? '업종과 인원을 적은 뒤' : Q.length ? `${q.done} / ${Q.length} 점검함` : '5명 미만은 적용 제외', plan: no ? '업종과 인원을 적은 뒤' : late ? `날짜가 지난 일 ${late}개` : P.length ? `다음 할 일 ${D.ko(P[0].due)}` : '돌아오는 일 없음', docs: `서류 ${DOCS.length}종` };
  $('#rail').innerHTML = `<div class="who"><label class="sr" for="cur">회사 고르기</label><select id="cur">${B.list.map((x, i) => `<option value="${i}"${i === B.cur ? ' selected' : ''}>${esc(x.co.name || '이름 없는 회사')}</option>`).join('')}</select><button type="button" class="tx" data-do="files">회사 관리</button></div>
<ol class="steps">${STEPS.map(([k, t], i) => `<li><button type="button" data-do="go" data-x="${k}"${view === k ? ' aria-current="step"' : ''}><i>${i + 1}</i><span>${t}<small>${st[k]}</small></span></button></li>`).join('')}</ol>
<section class="hbox"><h2><label class="sr" for="half">반기 고르기</label><select id="half">${Object.keys(S.half).sort().map(h => `<option value="${h}"${h === S.cur ? ' selected' : ''}>${halfName(h)}</option>`).join('')}</select></h2>${no ? '<p>의무가 나오면 이번 반기에 지킨 것과 모자란 것을 여기서 셉니다.</p>' : `<ul>${[['good', 'low', ST.ok], ['part', 'mid', ST.part], ['no', 'high', ST.no], ['todo', '', ST.todo]].map(([k, b, t]) => `<li><button type="button" data-do="show" data-x="${k}">${SHAPE[b]}<span>${t}</span><b>${c[k]}</b></button></li>`).join('')}</ul>`}<p class="when">${l >= 0 ? `${Number(halfRange(S.cur)[1].slice(5, 7))}월 ${Number(halfRange(S.cur)[1].slice(8))}일까지 ${l}일 남음` : '끝난 반기입니다'}</p>${!S.half[nx] && l <= 45 ? `<button type="button" class="tx" data-do="nexthalf">${halfName(nx)} 열기</button>` : ''}</section>`;
}

// ---------- 1 우리 회사
// 찾는 말이 이름이나 낱말에 들어 있거나, 두 글자 이상의 낱말이 찾는 말에 들어 있으면 보인다. 띄어쓰기와 대소문자는 보지 않는다
const nz = s => s.toLowerCase().replace(/\s+/g, ''), hit = (q, L, kw) => { const z = nz(q); return !z || [...L, ...kw].some(x => nz(x).includes(z)) || kw.some(k => k.length > 1 && z.includes(nz(k))); };
const bhit = b => hit(bfind, [b.t, b.g, b.k], b.kw);
const blist = () => { const L = X.biz.filter(bhit), G = [...new Set(L.map(b => b.g))]; return G.map(g => `<h3>${esc(g)}</h3>${L.filter(b => b.g === g).map(b => `<button type="button" data-do="biz" data-x="${b.id}" aria-pressed="${S.co.biz === b.id}">${esc(b.t)}</button>`).join('')}`).join('') || '<p class="empty">찾는 업종이 없습니다. 하는 일을 다른 말로 찾아 보세요.</p>'; };
const TEAM = [['chief', 'boss'], ['contract-chief', 'chief'], ['safety-mgr', 'safe'], ['health-mgr', 'health'], ['coordinator', 'mgr'], ['supervisor', 'lead'], ['committee', 'com'], ['rules', 'rule']];
function team() {
  const L = TEAM.map(([id, k]) => [k, R.L.find(x => x.d.id === id)]).filter(x => x[1]); return `<table class="team"><thead><tr><th>두어야 하는 사람과 조직</th><th>우리 회사</th><th>까닭</th><th>맡은 사람</th></tr></thead><tbody>${L.map(([k, { d, j }]) => `<tr class="${j.v ? '' : 'off'}"><th scope="row">${esc(ROLE[k]?.t || d.t.replace(/ (운영|작성)$/, ''))}</th><td>${j.v ? '<b>해당</b>' : '아님'}</td><td>${j.why.map(esc).join('<br>')}${TBLREF[k] ? `<small>${esc(TBLREF[k])}</small>` : ''}</td><td>${j.v && ROLES.some(r => r[0] === k) ? inp('who/' + k, { ph: k === 'lead' ? '여러 명이면 쉼표로' : '이름', al: (ROLE[k]?.t || '') + ' 이름' }) : ''}</td></tr>`).join('')}</tbody></table>`;
}
function viewCo() {
  const co = S.co, b = X.BIZ[co.biz], con = b?.f.includes('con'), no = need();
  return `<h1>우리 회사를 적습니다</h1>${fresh() && B.list.length === 1 ? `<p class="hint">처음이라면 ${btn('채워진 예시 보기', 'sample', '', 't')}로 완성된 모습을 먼저 볼 수 있습니다.</p>` : ''}
<section class="card"><div class="grid">${field('회사 이름', 'co/name')}${field('대표자', 'co/ceo')}${field('사업장 주소', 'co/addr', { w: 'two' })}</div></section>
<section class="card"><h2>업종</h2>${b && !pick ? `<div class="bz"><p><b>${esc(b.t)}</b><small>${esc(b.g)}. 시행령의 표에서는 ${esc(b.k)}입니다.</small></p>${btn('바꾸기', 'pickbiz')}</div>` : `<label class="sr" for="bq">업종 찾기</label><input id="bq" type="search" placeholder="금속, 음식점, 창고, 병원처럼 찾기" value="${esc(bfind)}" autocomplete="off"><div id="blist" class="bl">${blist()}</div>`}<p class="note">이 사업장에서 하는 주된 일로 고릅니다. 업종에 따라 안전관리자 같은 사람을 두어야 하는 기준이 달라지므로, 두 업종 사이에서 헷갈리면 관할 노동청에 확인하세요. ${esc(X.nobiz.join(', '))}은 이 프로그램에 없습니다.</p></section>
<section class="card"><h2>일하는 사람 수</h2><div class="grid">${field('이 사업장의 상시근로자 (명)', 'co/emp', { num: 1, re: 1 })}${field('회사 전체의 상시근로자 (명)', 'co/all', { num: 1, re: 1, h: '사업장이 한 곳이면 비워 두세요' })}${con ? field('이 현장의 공사금액 (억원)', 'co/amt', { num: 1, re: 1 }) : ''}${co.x.sub ? field('협력업체 근로자 (명)', 'co/subn', { num: 1, re: 1, h: '우리 사업장 안에서 일하는 사람' }) : ''}</div><details><summary>상시근로자를 세는 방법</summary><p class="lead">한 달 동안 일한 사람을 날마다 더한 수를 가동한 날 수로 나눕니다. 예를 들어 20일 동안 날마다 12명이 일하고 그 가운데 10일은 4명이 더 나왔다면, 280명을 20일로 나눈 14명입니다. 정규직, 기간제, 시간제를 모두 셉니다(근로기준법 시행령 제7조의2). 파견받은 근로자가 있거나 기준에 가까우면 관할 노동청에 확인하세요.</p></details></section>
<section class="card"><h2>회사 형태</h2><div class="facts">${X.facts.filter(f => f.g === X.groups[0]).map(fact).join('')}</div></section>
${no.length ? `<p class="empty">${no.join(', ')}을 적으면 두어야 하는 사람이 여기에 나옵니다.</p>` : `<section class="card">${team()}</section>`}${next('work', '하는 일과 설비 고르러 가기')}`;
}

// ---------- 2 하는 일과 설비
const fhit = f => hit(find, [f.t, f.h, f.y], f.kw);
const flist = () => X.groups.slice(1).map(g => [g, X.facts.filter(f => f.g === g && fhit(f))]).filter(x => x[1].length).map(([g, L]) => `<section class="grp"><h2>${esc(g)}</h2><div class="facts">${L.map(fact).join('')}</div></section>`).join('') || '<p class="empty">찾는 항목이 없습니다. 없는 일이나 설비에는 따로 정해진 의무가 없거나, 이 프로그램이 다루지 않습니다.</p>';
function viewWork() {
  const n = hits().length, no = need(); return `<h1>하는 일과 설비를 고릅니다</h1><p class="hint">있는 것만 고릅니다. 고를 때마다 그 일에 딸린 의무가 더해집니다.</p>
<div class="srch"><label class="sr" for="q">찾기</label><input id="q" type="search" placeholder="지게차, 용접, 세척제처럼 찾기" value="${esc(find)}" autocomplete="off"><p id="tally">${no.length ? `${jo(no.join(', '), '을', '를')} 적으면 셉니다` : `해당하는 의무 <b>${n}</b>개`}</p></div><div id="flist">${flist()}</div>${next('duty', '해당하는 의무 보러 가기')}`;
}

// ---------- 3 해당하는 의무
const FILT = { all: ['모두', () => true], todo: ['아직 확인 안 함', s => s === 'todo'], part: [ST.part, s => s === 'part'], no: [ST.no, s => s === 'no'], good: [ST.ok, s => s === 'ok' || s === 'fixed'], na: ['해당 없음으로 바꿈', s => s === 'na'] };
const byPart = L => { const m = new Map(); for (const x of L) { if (!m.has(x.d.part)) m.set(x.d.part, []); m.get(x.d.part).push(x); } return [...m]; };
const st = d => stat(d, rec(S, d.id));
function viewDuty() {
  if (need().length) return `<h1>해당하는 의무</h1>${missing()}`; const A = on(R), L = A.filter(x => FILT[filt][1](st(x.d))), O = off(R), M = more(), N = k => A.filter(x => FILT[k][1](st(x.d))).length; if (!L.some(x => x.d.id === sel)) sel = (L.find(x => st(x.d) === 'todo') || L[0])?.d.id || '';
  return `<h1>우리 회사에 해당하는 의무 ${A.length + M.length}개</h1>${M.length ? `<p class="hint">체험판에서는 ${A.length}개의 내용을 모두 볼 수 있습니다. 나머지 ${M.length}개는 이름만 아래에 있습니다.</p>` : ''}
<div class="map" aria-label="의무판">${byPart(A).map(([p, Q]) => `<div><span>${esc(p)}</span><p>${Q.map(({ d }) => { const s = st(d); return `<button type="button" data-do="sel" data-x="${d.id}" title="${esc(d.t)}: ${ST[s]}" aria-label="${esc(d.t)}: ${ST[s]}"${d.id === sel ? ' aria-current="true"' : ''}>${SHAPE[BAND[s]]}</button>`; }).join('')}</p></div>`).join('')}</div>
<div class="tabs" role="group" aria-label="거르기">${Object.entries(FILT).filter(([k]) => k === 'all' || k === filt || N(k)).map(([k, [t]]) => `<button type="button" data-do="filt" data-x="${k}" aria-pressed="${filt === k}">${t} <small>${N(k)}</small></button>`).join('')}</div>
<div class="rate"><ol class="list">${byPart(L).map(([p, Q]) => `<li class="ph">${esc(p)}</li>${Q.map(({ d }) => { const s = st(d); return `<li><button type="button" data-do="sel" data-x="${d.id}"${d.id === sel ? ' aria-current="true"' : ''}><i>${SHAPE[BAND[s]]}</i><span><b>${esc(d.t)}</b><small>${ST[s]}</small></span></button></li>`; }).join('')}`).join('') || '<li class="empty">여기에 드는 의무가 없습니다.</li>'}</ol><section id="ed" class="card ed" aria-label="고른 의무">${editor()}</section></div>
<details class="offs"><summary>해당하지 않는다고 본 의무 ${O.length}개와 까닭</summary><table class="team"><thead><tr><th>의무</th><th>까닭</th></tr></thead><tbody>${O.map(({ d, j }) => `<tr><th scope="row">${esc(d.t)}</th><td>${j.why.map(esc).join('<br>')}</td></tr>`).join('')}</tbody></table></details>${M.length ? `<section class="more"><h2>정식판에서 내용까지 보는 의무 ${M.length}개</h2><dl>${byPart(M.map(d => ({ d }))).map(([p, Q]) => `<dt>${esc(p)}</dt><dd>${Q.map(x => esc(x.d.t)).join(', ')}</dd>`).join('')}</dl>${btn('정식판에서 되는 것 보기', 'full')}</section>` : ''}${next('seven', '반기 점검 7가지 보러 가기')}`;
}
// 질문과 고칠 일. 의무 화면과 반기 점검 화면에서 함께 쓴다
function ask(d) {
  const r = rec(S, d.id), s = stat(d, r), p = 'r/' + d.id; return `<div class="qs">${d.chk.map((q, i) => `<div class="q"><span>${esc(q)}</span><div class="seg yn" role="group" aria-label="${esc(q)}">${[['y', '예'], ['n', '아니요']].map(([k, t]) => `<button type="button" data-do="ans" data-x="${d.id}|${i}|${k}" aria-pressed="${r?.a[i] === k}">${t}</button>`).join('')}</div></div>`).join('')}</div>
${r?.a.includes('n') ? `<div class="fixb">${area('고칠 일', p + '/fix', { ph: '무엇을 어떻게 고칠지' })}${field('필요한 사람과 예산', p + '/need', { w: 'wide' })}<div class="grid">${field('언제까지', p + '/due', { type: 'date', re: 1 })}${field('고친 날', p + '/done', { type: 'date', re: 1, h: '적으면 고쳐서 지킨 것으로 셉니다' })}</div></div>` : ''}<p class="res">${chip(s)}${r?.d ? `<span>${D.ko(r.d)} 점검</span>` : ''}</p>`;
}
const lawbtn = l => `<button type="button" class="lw" data-do="law" data-x="${esc(l[0])}|${esc(l[1])}"><b>${esc(l[2])}</b> <span>${esc(l[1])}</span></button>`;
function editor() {
  const x = R.L.find(q => q.d.id === sel); if (!x?.j.v) return '<p class="empty">왼쪽에서 의무를 고르세요.</p>'; const { d, j } = x, r = rec(S, d.id), F = fines(d, R.c, X.fine), per = j.cyc[0], plan = PLAN.includes(per), due = plan ? dues(S, R, today()).find(q => q.d.id === d.id) : null, rt = rate(R.c), na = stat(d, r) === 'na';
  return `<p class="why">${j.why.map(esc).join('<br>')}</p><h2 class="s">${esc(d.t)}</h2><p class="do">${esc(d.do)}</p>${j.by.length ? `<ul class="dot">${j.by.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${d.chg ? `<p class="soon"><b>${D.ko(d.chg[0])}부터</b> ${esc(d.chg[1])}</p>` : ''}${d.from ? `<p class="soon"><b>${D.ko(d.from)}</b> 시행</p>` : ''}
${na ? '' : `<h3>지키고 있는지 확인하세요</h3>${ask(d)}`}
<h3>맡은 사람과 증빙</h3><div class="grid">${field('맡은 사람', 'own/' + d.id, { ph: d.own })}${field('증빙을 두는 곳', 'where/' + d.id, { ph: '예: 사무실 안전 서류함' })}${plan ? field('지난번에 한 날', 'last/' + d.id, { type: 'date', re: 1 }) : ''}</div><p class="ev">${d.ev.map(t => `<span>${esc(t)}</span>`).join('')}</p>${docbtn(d.id)}${d.keep ? `<p class="lead">법에서 정한 보존 기간은 ${d.keep}년입니다.</p>` : ''}<p class="cyc"><b>주기</b> ${esc(j.cyc[1])}${due ? `. ${due.last ? '다음은' : '이번에는'} ${D.ko(due.due)}까지${due.late ? ' <b class="bad">지남</b>' : ''}` : ''}</p>
<h3>근거</h3><div class="laws">${d.law.map(lawbtn).join('')}</div>${d.tab ? `<p class="lead">${d.tab.map(t => `${esc(t[0])}: ${esc(t[1])}`).join('<br>')}</p>` : ''}
${F.length || d.pen ? `<h3>지키지 않았을 때</h3>${F.length ? `<table class="fn"><thead><tr><th>과태료 항목</th><th>1차</th><th>2차</th><th>3차 이상</th></tr></thead><tbody>${F.map(f => `<tr><td>${esc(f.s || f.t)}${f.from ? `<small>${D.ko(f.from)}부터</small>` : ''}</td>${f.now.map((w, i) => w === null ? `<td class="tx9">${esc(f.x[i])}</td>` : `<td>${won(w)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}${d.pen ? `<ul class="dot">${[...new Set(d.pen.map(p => p[2]))].map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}<p class="lead">${F.length ? `시행령 별표 35의 금액${rt < 1 ? `에 우리 규모의 비율 ${Math.round(rt * 100)}%를 적용했습니다` : '입니다'}. ` : ''}실제 부과 여부와 금액은 노동청이, 벌칙은 법원이 판단합니다.</p>` : ''}
<details${na ? ' open' : ''}><summary>우리 회사에는 해당하지 않을 때</summary>${area('까닭', `r/${d.id}/na`, { ph: '예: 그 설비를 올해 3월에 모두 없앰', h: '적으면 이번 반기의 셈에서 빼고, 적용하지 않는 의무 서류에 까닭을 남깁니다' })}</details><div class="nav"><span></span>${btn('다음 의무', 'nextduty', '', 'p')}</div>`;
}

const docbtns = id => (DOCFOR[id] || []).map(k => btn(`${esc(DOCS.find(q => q.id === k).t)} 뽑기`, 'doc', k, 't')).join(''), docbtn = id => DOCFOR[id] ? `<p class="row">${docbtns(id)}</p>` : '';

// ---------- 4 반기 점검
function viewSeven() {
  if (need().length) return `<h1>반기 점검 7가지</h1>${missing()}`; const Q = sevens(R), h = H(), c = count(S, R), [a, z] = halfRange(S.cur);
  if (!Q.length) return `<h1>반기 점검 7가지</h1><p>회사 전체의 상시근로자가 5명 미만이면 중대재해처벌법의 중대산업재해 규정이 적용되지 않습니다(같은 법 제3조). 산업안전보건법의 의무는 3단계에서 확인합니다.</p>${next('duty', '해당하는 의무 보러 가기')}`;
  return `<h1>${halfName(S.cur)} 점검</h1><p class="hint">중대재해처벌법 시행령에서 반기에 1회 이상 점검하도록 정한 것들입니다. ${D.ko(a)}부터 ${D.ko(z)}까지 한 번 이상 점검하고 기록을 5년 동안 보관합니다.</p>
<section class="card"><h2>점검한 사람과 날짜</h2><div class="grid">${field('시작한 날', 'h/from', { type: 'date' })}${field('끝난 날', 'h/to', { type: 'date' })}${field('점검한 사람', 'h/by')}</div><div class="f"><span>점검 방법</span>${seg('h/how', [['self', '회사가 직접'], ['org', '지정기관에 맡김']])}${h.how === 'org' ? '<small>직접 점검하지 않았으면 점검이 끝난 뒤 지체 없이 결과를 보고받아야 합니다.</small>' : ''}</div>${h.how === 'org' ? field('맡긴 기관', 'h/org') : ''}</section>
${Q.map(({ d }, i) => `<section class="card sv"><h2><i>${i + 1}</i>${esc(d.t)}</h2><p class="lead">${esc(d.do)}</p>${d.id === 'sapa-law' ? `<p class="lawn">해당하는 의무 ${c.all - c.na}개 가운데 ${c.good}개 지킴, ${c.bad}개 모자람, ${c.todo}개 확인 안 함 ${btn('의무 확인하러 가기', 'show', c.todo ? 'todo' : c.no ? 'no' : c.part ? 'part' : 'all', 't')}</p>` : ''}${ask(d)}<p class="row">${docbtns(d.id)}<button type="button" class="b t" data-do="sel" data-x="${d.id}">근거와 증빙 보기</button></p></section>`).join('')}
<section class="card"><h2>대표자에게 보고하기</h2><p class="lead">지키지 못한 의무가 있으면 사람을 더 두거나 예산을 더 쓰는 것처럼 필요한 조치를 해야 합니다.</p><div class="grid">${field('대표자가 보고받은 날', 'h/ceo', { type: 'date' })}</div>${area('대표자의 지시', 'h/say', { ph: '예: 7월까지 국소배기장치를 고치고, 예산 300만원을 더 쓴다' })}<div class="row">${btn('결과 보고서 뽑기', 'doc', 'report', 'p')}${btn('개선계획서 뽑기', 'doc', 'fix')}</div></section>${next('plan', '일정 보러 가기')}`;
}
const DOCFOR = { 'sapa-risk': ['riskrep'], 'sapa-power': ['appoint', 'eval'], 'sapa-voice': ['voice'], 'sapa-manual': ['manual', 'drill'], 'sapa-contract': ['subeval'], 'sapa-law': ['reg', 'fix'], 'sapa-edu': ['edu'], 'sapa-policy': ['policy'], 'sapa-budget': ['budget'], 'sapa-prevent': ['acc'], 'sapa-order': ['order'], 'sapa-record': ['keep'], chief: ['appoint'], supervisor: ['appoint'], 'safety-mgr': ['appoint'], 'health-mgr': ['appoint'], coordinator: ['appoint'], 'contract-chief': ['appoint'], 'contract-able': ['subeval'], 'contract-council': ['council'], 'contract-patrol': ['tour'], 'contract-joint': ['joint'], notice: ['gist'], risk: ['riskrep'], accident: ['acc'], order: ['order'], papers: ['keep'], 'edu-regular': ['edu'], 'edu-new': ['edu'], 'edu-special': ['edu'], 'edu-supervisor': ['edu'] };

// ---------- 5 일정
function viewPlan() {
  if (need().length) return `<h1>일정</h1>${missing()}`; const t = today(), P = dues(S, R, t), late = P.filter(x => x.late), end = D.mon(t, 12), M = new Map(); for (const x of P) if (!x.late) { const k = x.due <= end ? x.due.slice(0, 7) : 'far'; if (!M.has(k)) M.set(k, []); M.get(k).push(x); }
  const row = x => `<li><span class="dd">${x.due.slice(5).split('-').map(Number).join('/')}<small>${D.wd(x.due)}</small></span><div><button type="button" class="tx" data-do="sel" data-x="${x.d.id}">${esc(x.d.t)}</button><small>${esc(x.j.cyc[1])}${x.last ? `. 지난번 ${D.ko(x.last)}` : ''}</small></div><label class="sr" for="l-${x.d.id}">${esc(x.d.t)} 한 날</label><input id="l-${x.d.id}" type="date" data-b="last/${x.d.id}" data-re value="${esc(x.last)}">${btn('오늘 했음', 'did', x.d.id)}</li>`;
  const E = on(R).filter(x => !PLAN.includes(x.j.cyc[0]) && !['once', 'always'].includes(x.j.cyc[0]) && st(x.d) !== 'na'), EG = ['hire', 'before', 'day', '2day', 'week', 'project', 'event'].map(k => [k, E.filter(x => x.j.cyc[0] === k)]).filter(x => x[1].length);
  return `<h1>앞으로 열두 달 동안 할 일</h1><p class="hint">한 적이 없는 일은 지금 기간의 마지막 날로 잡았습니다. 했으면 날짜를 적으세요. 다음 날짜가 바로 셈해집니다.</p><div class="row">${btn(DEMO ? '달력 파일로 저장 (정식판)' : '달력 파일로 저장', 'ics', '', 'p')}${btn('연간 일정표 뽑기', 'doc', 'year')}</div>
${late.length ? `<section class="mon late"><h2>날짜가 지난 일 ${late.length}개</h2><ul>${late.map(row).join('')}</ul></section>` : ''}${[...M].map(([k, L]) => `<section class="mon"><h2>${k === 'far' ? '한 해 뒤' : `${Number(k.slice(0, 4))}년 ${Number(k.slice(5))}월`}</h2><ul>${L.map(row).join('')}</ul></section>`).join('') || '<p class="empty">정해진 주기로 돌아오는 의무가 없습니다.</p>'}
${EG.length ? `<section class="card evs"><h2>날짜가 정해지지 않은 의무</h2><p class="lead">아래 일이 생기거나 그 작업을 할 때마다 챙깁니다.</p>${EG.map(([k, L]) => `<h3>${PER[k]}</h3><p>${L.map(x => `<button type="button" class="tx" data-do="sel" data-x="${x.d.id}">${esc(x.d.t)}</button>`).join('')}</p>`).join('')}</section>` : ''}${next('docs', '서류 뽑으러 가기')}`;
}

// ---------- 6 서류
// 서류마다 화면에서 바로 채울 수 있는 칸
const FORM = {
  report: () => `<div class="grid">${field('점검을 시작한 날', 'h/from', { type: 'date', re: 1 })}${field('끝난 날', 'h/to', { type: 'date', re: 1 })}${field('점검한 사람', 'h/by', { re: 1 })}${field('대표자가 보고받은 날', 'h/ceo', { type: 'date', re: 1 })}</div>${area('대표자의 지시', 'h/say')}`,
  policy: () => `${area('경영방침', 'pol/text', { rows: 6, ph: '일하는 사람의 안전을 어떻게 지킬지 대표자의 말로 적습니다' })}${S.pol.text.trim() ? '' : `<div class="row">${btn('보기 글 넣고 고치기', 'policy')}</div>`}<div class="f wide"><span>올해 목표</span>${S.pol.goals.map((_, i) => inp('pol/goals/' + i, { al: `목표 ${i + 1}` })).join('')}</div>${field('서명한 날', 'pol/day', { type: 'date', re: 1 })}`,
  appoint: () => people(), eval: () => people(true), voice: () => rows('voice'), manual: () => `<p class="lead">비상연락망에 들어갈 번호입니다.</p>${rows('tel')}`, subeval: () => `<p class="lead">업체마다 한 장씩 나옵니다.</p>${rows('sub')}`, council: () => `<p class="lead">참석하는 업체입니다.</p>${rows('sub')}`, budget: () => rows('bud'), acc: () => `<p class="lead">재해마다 한 장씩 나옵니다.</p>${rows('acc')}`, order: () => rows('order'),
};
const people = pow => { const L = roles(R).filter(k => !pow || ROLE[k].pow); return L.length ? `<p class="lead">사람마다 한 장씩 나옵니다. 여러 명이면 쉼표로 나누어 적습니다.</p><div class="grid">${L.map(k => field(ROLE[k].t, 'who/' + k, { re: 1 })).join('')}</div>` : ''; };
let formOpen = true;
function viewDocs() {
  const d = DOCS.find(x => x.id === doc), n = need().length, form = FORM[doc]?.(); return `<h1>서류를 뽑습니다</h1>${n ? `<p class="hint">${jo(need().join(', '), '을', '를')} 적으면 우리 회사에 해당하는 내용으로 채워집니다. ${btn('적으러 가기', 'go', 'co', 't')}</p>` : ''}<div class="docs"><div class="dl"><div class="row">${btn('필요한 서류 모두 인쇄', 'printall', '', 'p')}${btn(DEMO ? '워드 묶음 (정식판)' : '워드로 모두 저장', 'docxall')}${btn(DEMO ? '엑셀 (정식판)' : '엑셀로 저장', 'xlsx')}</div><p class="lead">인쇄 창에서 대상을 PDF로 저장으로 바꾸면 PDF 파일이 됩니다.</p><ul>${DOCS.map(x => `<li><button type="button" data-do="doc" data-x="${x.id}"${x.id === doc ? ' aria-current="true"' : ''}><b>${esc(x.t)}${n || needOf(x.id, R) ? '' : ' <em class="skip">해당 없음</em>'}</b><small>${esc(x.d)}</small></button></li>`).join('')}</ul></div>
<div class="pv"><div class="row"><b>${esc(d.t)}</b>${btn(DEMO ? '워드 (정식판)' : '워드로 저장', 'docx', doc)}${btn('이 서류 인쇄', 'print', doc, 'p')}</div>${form ? `<details class="form"${formOpen ? ' open' : ''}><summary>이 서류에 들어갈 내용 적기</summary>${form}</details>` : ''}<div class="scroll"><article class="paper ${d.land ? 'land' : 'port'} d-${doc}">${page(doc)}</article></div></div></div>`;
}
const page = id => (DEMO ? '<p class="demo">체험판으로 만든 문서</p>' : '') + render(id, S, R, X, { today: today() }), all = () => DOCS.map(d => d.id).filter(k => needOf(k, R));
function print(ids) {
  const box = $('#print'), t = document.title; box.innerHTML = ids.map(id => { const d = DOCS.find(x => x.id === id); return `<section class="pg ${d.land ? 'land' : 'port'}"><div class="paper ${d.land ? 'land' : 'port'} d-${id}">${page(id)}</div></section>`; }).join('');
  document.title = fname(ids.length > 1 ? '안전보건_서류' : DOCS.find(d => d.id === ids[0]).t.replace(/ /g, '_'), 'pdf').replace(/\.pdf$/, ''); const done = () => { box.innerHTML = ''; document.title = t; removeEventListener('afterprint', done); }; addEventListener('afterprint', done); window.print();
}

// ---------- 작은 창
function dialog(html, label) { const d = $('#dlg'); d.innerHTML = `<div class="dh"><h2>${label}</h2><button type="button" class="tx" data-do="close">닫기</button></div>${html}`; if (!d.open) d.showModal(); d.scrollTop = 0; }
function lawBox(ref, q) {
  const k = ref.match(/^[^①-⑳ ]+/)[0], w = X.law[k]; if (!w) return; const n = s => s.replace(/\s+/g, ''), mark = t => { const i = n(t).indexOf(n(q)); if (i < 0) return esc(t); let a = -1, b = -1, c = 0; for (let j = 0; j < t.length; j++) { if (/\s/.test(t[j])) continue; if (c === i) a = j; c++; if (c === i + n(q).length) { b = j + 1; break; } } return a < 0 || b < 0 ? esc(t) : esc(t.slice(0, a)) + '<mark>' + esc(t.slice(a, b)) + '</mark>' + esc(t.slice(b)); };
  dialog(`<div class="lawt">${w.n.map(([lv, m, t]) => `<p class="l${lv}">${m ? esc(m) + ' ' : ''}${mark(t)}</p>`).join('')}</div><p class="lead">${esc(w.b)}</p>`, `${esc(w.l)} ${esc(w.t)}`);
}
function fullBox(t) { dialog(`<p>${t ? `${jo(t, '은', '는')} 정식판에서 됩니다. ` : ''}체험판에서는 의무 ${X.duties.length}개의 내용을 보고, 점검하고, 서류를 화면에서 보고 인쇄할 수 있습니다. 인쇄한 종이에는 체험판 표시가 들어갑니다.</p><h3>정식판에서 되는 것</h3><ul class="dot"><li>의무 ${X.all}개의 할 일, 확인할 것, 근거 조문, 증빙서류, 과태료를 모두 봄</li><li>서류 ${DOCS.length}종을 워드 파일로 저장해 회사 서식에 맞게 고침</li><li>법규등록부와 점검표를 엑셀로 저장</li><li>돌아오는 일정을 달력 파일로 저장</li><li>체험판 표시 없이 인쇄</li></ul>${X.web?.shop ? `<div class="row"><a class="b p" href="${esc(X.web.shop)}">정식판 ${esc(X.web.price)}원부터 보기</a></div>` : ''}`, t ? '정식판에 있는 기능입니다' : '정식판에서 되는 것'); }
function fileBox() { dialog(`<h3>회사 목록</h3><ul class="miss">${B.list.map((s, i) => `<li><span>${esc(s.co.name || '이름 없는 회사')}<small>${esc(X.BIZ[s.co.biz]?.t || '업종을 아직 고르지 않음')}</small></span>${i === B.cur ? '<b>보는 중</b>' : btn('열기', 'open', i, 't')}${btn('지우기', 'del', i, 't')}</li>`).join('')}</ul><div class="row">${btn('새 회사 만들기', 'new')}</div><p class="lead">사업장이 여러 곳이면 한 곳마다 하나씩 만듭니다.</p><h3>파일로 저장</h3><p class="lead">다른 컴퓨터로 옮기거나 백업할 때 씁니다. 적은 내용은 이 컴퓨터 밖으로 나가지 않습니다.</p><div class="row">${btn('파일로 저장', 'export')}${btn('파일 불러오기', 'import')}</div>`, '회사 관리'); }

// ---------- 그리기
const VIEW = { co: viewCo, work: viewWork, duty: viewDuty, seven: viewSeven, plan: viewPlan, docs: viewDocs };
const sig = e => e.id || [e.dataset.do, e.dataset.x, e.dataset.set, e.dataset.b].join('~');
function draw(keep = true) {
  const m = $('#main'), y = scrollY, l = $('.list')?.scrollTop, bl = $('.bl')?.scrollTop, f = document.activeElement, k = f && m.contains(f) ? sig(f) : null, e = $('#ed')?.scrollTop; m.innerHTML = VIEW[view](); rail(); fit();
  if (keep) { scrollTo(0, y); if ($('.list') && l) $('.list').scrollTop = l; if ($('.bl') && bl) $('.bl').scrollTop = bl; if ($('#ed') && e) $('#ed').scrollTop = e; if (k) $$('button,input,select,textarea', m).find(x => sig(x) === k)?.focus({ preventScroll: true }); } else scrollTo(0, 0);
}
// 서류 미리보기를 칸 너비에 맞춘다
function fit() { const b = $('.scroll'), w = $('.scroll .paper'); if (!b || !w) return; const mm = w.classList.contains('land') ? 297 : 210; b.style.setProperty('--z', Math.min(1.15, (b.clientWidth - 36) / (mm * 96 / 25.4)).toFixed(4)); }
addEventListener('resize', fit);
const go = v => { view = v; if ($('#dlg').open) $('#dlg').close(); draw(false); $('#main').focus({ preventScroll: true }); };
function show(id) { sel = id; const x = R.L.find(q => q.d.id === id); if (!FILT[filt][1](st(x.d))) filt = 'all'; if (view !== 'duty') go('duty'); else draw(); const l = $('.list [aria-current]'); if (l) { const b = $('.list'), t = l.offsetTop - b.offsetTop; if (t < b.scrollTop || t > b.scrollTop + b.clientHeight - 60) b.scrollTop = t - 60; } if (innerWidth < 900) $('#ed').scrollIntoView(); }
function use(i) { B.cur = i; S = B.list[i]; sel = ''; filt = 'all'; find = bfind = ''; pick = false; calc(); }
const list = L => L.slice(0, 3).join(', ') + (L.length > 3 ? ` 외 ${L.length - 3}개` : '');

const DO = {
  go, full: () => fullBox(''), close: () => $('#dlg').close(), law: x => { const i = x.indexOf('|'); lawBox(x.slice(0, i), x.slice(i + 1)); }, files: fileBox,
  pickbiz: () => { pick = true; draw(); $('#bq').focus(); }, biz: x => { S.co.biz = x; pick = false; bfind = ''; dirty(true); draw(); },
  fact: x => { const was = hits(), o = S.co.x; if (o[x]) delete o[x]; else o[x] = 1; dirty(true); draw(); if (need().length) return; const now = hits(), add = now.filter(d => !was.some(q => q.id === d.id)).map(d => d.t), del = was.filter(d => !now.some(q => q.id === d.id)).map(d => d.t); toast(add.length ? `의무 ${add.length}개가 더해졌습니다: ${list(add)}` : del.length ? `의무 ${del.length}개가 빠졌습니다: ${list(del)}` : '이 항목만으로 달라지는 의무는 없습니다'); },
  sel: show, filt: x => { filt = x; sel = ''; draw(); }, show: x => { filt = x; sel = ''; go('duty'); },
  ans: x => { const [id, i, v] = x.split('|'), d = X.DUTY[id], r = H().r[id] ||= newRec(); r.a = d.chk.map((_, k) => r.a[k] || ''); r.a[i] = r.a[i] === v ? '' : v; r.d = r.a.every(Boolean) ? r.d || today() : ''; if (!r.a.includes('n')) r.done = ''; dirty(); draw(); },
  nextduty: () => { const A = on(R).filter(x => FILT[filt][1](st(x.d)) || x.d.id === sel), i = A.findIndex(x => x.d.id === sel), n = [...A.slice(i + 1), ...A.slice(0, i)].find(x => st(x.d) === 'todo') || A[i + 1]; if (!n) { toast('마지막 의무까지 보았습니다'); return; } show(n.d.id); $('#ed').scrollIntoView({ block: 'nearest' }); },
  nexthalf: () => { const n = nextHalf(S.cur), k = openHalf(S, n); dirty(true); toast(k ? `${halfName(n)}를 열었습니다. 고치지 못한 의무 ${k}개의 계획을 옮겼습니다` : `${halfName(n)}를 열었습니다`); go('seven'); },
  did: x => { S.last[x] = today(); dirty(); draw(); toast(`${jo(X.DUTY[x].t, '을', '를')} 오늘 한 것으로 적었습니다`); },
  addrow: k => { S.log[k].push(Object.fromEntries(LOG[k].map(c => [c[0], '']))); dirty(); draw(); $(`[data-b="log/${k}/${S.log[k].length - 1}/${LOG[k][0][0]}"]`)?.focus(); }, delrow: x => { const [k, i] = x.split('|'), r = S.log[k][i]; if (Object.values(r).some(v => String(v).trim()) && !confirm('적은 내용이 지워집니다. 이 줄을 뺄까요?')) return; S.log[k].splice(i, 1); dirty(); draw(); },
  policy: () => { S.pol.text = POLICY; S.pol.goals = S.pol.goals.map((g, i) => g.trim() ? g : GOALS[i] || ''); dirty(); draw(); $('[data-b="pol/text"]').focus(); },
  doc: x => { doc = x; formOpen = true; if (view !== 'docs') go('docs'); else { draw(); $('.scroll').scrollTop = 0; if (innerWidth < 1180) $('.pv').scrollIntoView(); } }, print: x => print([x]), printall: () => print(all()),
  docx: x => { if (DEMO) return fullBox('워드 저장'); const d = DOCS.find(q => q.id === x); down(fname(d.t.replace(/ /g, '_'), 'docx'), docx(page(x), { title: d.t, land: d.land }), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); toast('워드 파일을 저장했습니다'); },
  docxall: () => { if (DEMO) return fullBox('워드 저장'); down(fname('안전보건_서류_워드', 'zip'), docxAll(all().map(id => { const d = DOCS.find(q => q.id === id); return { name: d.t, land: d.land, html: page(id) }; })), 'application/zip'); toast(`워드 파일 ${all().length}개를 묶어 저장했습니다`); },
  xlsx: () => { if (DEMO) return fullBox('엑셀 저장'); if (need().length) return toast('업종과 인원을 먼저 적어 주세요'); down(fname('안전보건_의무_점검', 'xlsx'), xlsx(sheets(S, R, X, today()), { title: '안전보건 의무 점검', by: S.co.name }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); toast('엑셀 파일을 저장했습니다'); },
  ics: () => { if (DEMO) return fullBox('달력 저장'); down(fname('안전보건_일정', 'ics'), ics(dues(S, R, today()), S.co.name, today()), 'text/calendar;charset=utf-8'); toast('달력 파일을 저장했습니다. 쓰는 달력에서 가져오기를 누르세요'); },
  export: () => { down(fname('안전보건_의무_저장파일', 'json'), pack(), 'application/json'); toast('저장 파일을 내려받았습니다'); }, import: () => $('#file').click(),
  new: () => { B.list.push(newState(today())); use(B.list.length - 1); dirty(); go('co'); }, open: x => { use(Number(x)); dirty(); go('co'); },
  del: x => { const i = Number(x), s = B.list[i]; if (!confirm(`${s.co.name || '이름 없는 회사'}의 내용을 지울까요? 되돌릴 수 없습니다.`)) return; B.list.splice(i, 1); if (!B.list.length) B.list.push(newState(today())); use(Math.min(B.cur > i ? B.cur - 1 : B.cur, B.list.length - 1)); dirty(); draw(); fileBox(); },
  sample: () => { if (!fresh()) return toast('이미 적은 내용이 있어 예시를 열지 않았습니다'); B.list[B.cur] = sample(X, today()); use(B.cur); dirty(); toast('예시입니다. 회사 관리에서 지울 수 있습니다'); go('duty'); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do],[data-set]'); if (!b) return; const d = b.dataset; if (d.do) return DO[d.do](d.x ?? ''); const i = d.set.lastIndexOf('|'); put(d.set.slice(0, i), d.set.slice(i + 1)); dirty(); draw(); });
const paint = () => { if (view !== 'docs') return; const a = $('.scroll .paper'); if (a) a.innerHTML = page(doc); };
let pt = 0;
document.addEventListener('input', e => { const t = e.target; if (t.id === 'q') { find = t.value; $('#flist').innerHTML = flist(); return; } if (t.id === 'bq') { bfind = t.value; $('#blist').innerHTML = blist(); return; } if (!t.dataset.b || (t.dataset.re !== undefined && t.type === 'date')) return; put(t.dataset.b, t.value); dirty(t.dataset.b.startsWith('co/')); clearTimeout(pt); pt = setTimeout(paint, 300); });
document.addEventListener('change', e => { const t = e.target; if (t.id === 'cur') { use(Number(t.value)); dirty(); return draw(false); } if (t.id === 'half') { S.cur = t.value; dirty(); return draw(); } if (t.id === 'file') return readFile(t); if (!t.dataset.b) return; put(t.dataset.b, t.value); dirty(t.dataset.b.startsWith('co/')); if (t.dataset.re !== undefined || t.dataset.b.endsWith('/na')) draw(); });
document.addEventListener('toggle', e => { if (e.target.matches?.('.form')) formOpen = e.target.open; }, true);
async function readFile(t) {
  const f = t.files[0]; t.value = ''; if (!f) return; let o = null; try { const j = JSON.parse(await f.text()); o = book(j) || (s => s && { cur: 0, list: [s] })(sane(j, today(), IDS)); } catch { /* 아래에서 알린다 */ } if (!o) return toast('이 프로그램에서 저장한 파일이 아닙니다');
  if (fresh() && B.list.length === 1) B = o; else { const n = B.list.length; if (!confirm(`불러온 회사 ${o.list.length}곳을 지금 목록에 더할까요?`)) return; B.list.push(...o.list); B.cur = n; } use(B.cur); dirty(); go('co'); toast('불러왔습니다');
}
addEventListener('beforeunload', () => { clearTimeout(timer); save(); });
calc(); draw(false); save();
window.__app = { hits, S: () => S, B: () => B, R: () => R, X, go, DO, page, all, sheets: () => sheets(S, R, X, today()), book: () => xlsx(sheets(S, R, X, today())), docx: id => docx(page(id), { title: DOCS.find(d => d.id === id).t, land: DOCS.find(d => d.id === id).land }), ics: () => ics(dues(S, R, today()), S.co.name, today()), set: s => { B = { cur: 0, list: [sane(s, today(), IDS)] }; use(0); draw(false); }, sample: () => sample(X, today()), DOCS };

return {  };
})();