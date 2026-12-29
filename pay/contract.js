// 근로계약서 만들기. 적은 내용은 이 화면 안에서만 쓰고 저장하거나 보내지 않는다.
const PayDoc = (() => {
  const MIN = 10700, DAYN = ['월', '화', '수', '목', '금', '토', '일'];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), n0 = n => Number(n).toLocaleString('en-US');
  const mins = t => { const m = /^(\d\d):(\d\d)$/.exec(t || ''); return m ? m[1] * 60 + +m[2] : null; }, num = s => { const n = Number(String(s ?? '').replace(/[,\s원]/g, '')); return Number.isFinite(n) ? n : 0; };
  const hm = m => `${Math.floor(m / 60) ? Math.floor(m / 60) + '시간' : ''}${m % 60 ? (m >= 60 ? ' ' : '') + m % 60 + '분' : ''}` || '0분', r2 = x => Math.round((x + 1e-9) * 100) / 100;
  const date = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? `${m[1]}년 ${+m[2]}월 ${+m[3]}일` : ''; };
  const sum = v => DAYN.map((d, i) => { if (v.blank || !v['d' + i]) return null; const a = mins(v['s' + i]), b = mins(v['e' + i]), r = Math.max(0, num(v['r' + i])); if (a === null || b === null || a === b) return { d, bad: true }; const all = (b > a ? b - a : b + 1440 - a); return { d, i, a: v['s' + i], b: v['e' + i], r, w: all - r, all, next: b <= a }; }).filter(Boolean);
  /** 법 기준에 어긋나 보이는 곳. [무거움, 글] */
  function check(v) {
    const L = sum(v), out = [], ok = L.filter(x => !x.bad), week = ok.reduce((a, x) => a + x.w, 0) / 60, base = Math.min(40, week), five = v.five !== 'n';
    if (!L.length && !v.blank) out.push([1, '일하는 요일을 고르세요.']);
    if (L.some(x => x.bad)) out.push([1, '일하는 요일의 시작과 끝 시각을 넣으세요. 두 시각은 서로 달라야 합니다.']);
    for (const x of ok) { if (x.w <= 0) { out.push([1, `${x.d}요일: 쉬는 시간이 일하는 시간보다 깁니다.`]); continue; } const need = x.w >= 480 ? 60 : x.w >= 240 ? 30 : 0; if (x.r < need) out.push([1, `${x.d}요일: ${hm(x.w)} 일하면 쉬는 시간을 ${need}분 이상 주어야 합니다(근로기준법 제54조).${x.w === 240 ? ' 4시간인 날은 근로자가 쉬지 않겠다고 분명히 요청하면 두지 않을 수 있습니다.' : ''}`]); if (five && x.w > 480) out.push([1, `${x.d}요일: 소정근로시간은 하루 8시간을 넘길 수 없습니다. 넘는 부분은 연장근로로 따로 합의하세요.`]); }
    if (five && week > 40) out.push([1, `한 주 ${r2(week)}시간입니다. 소정근로시간은 한 주 40시간을 넘길 수 없습니다.`]);
    if (week >= 15 && ok.length === 7) out.push([1, '한 주에 하루는 유급휴일이 있어야 합니다(근로기준법 제55조). 일하는 요일을 6일 이하로 줄이세요.']);
    if (week >= 15 && ok.length < 7 && ok.some(x => x.d === v.rest)) out.push([1, `주휴일로 고른 ${v.rest}요일이 일하는 날로 되어 있습니다.`]);
    if (ok.length && week < 15) out.push([0, `한 주 ${r2(week)}시간이라 주휴일과 연차 유급휴가가 적용되지 않습니다(근로기준법 제18조 제3항).`]);
    // 5명 미만은 40시간 한도가 없어 넘는 시간도 최저임금 계산에 넣는다
    const term = String(v.type || '').startsWith('기간제'), from = Date.parse(v.from), to = Date.parse(v.to), year = from ? new Date(from) : null;
    if (year) year.setUTCFullYear(year.getUTCFullYear() + 1);
    const short = term && from && to && to >= from && to < +year - 864e5;
    const p = num(v.pay), hrs = five ? base : week, hol = base < 15 ? 0 : base / 40 * 8, M = hrs === 40 ? 209 : r2((hrs + hol) * 365 / 84), h = v.unit === '월급' ? (M ? (p + num(v.allow)) / M : 0) : p, lim = v.trial === 'y' && !short ? MIN * .9 : MIN;
    if (!p && !v.blank) out.push([1, '임금 금액을 넣으세요.']);
    if (p && ok.length && h + 1e-9 < lim) out.push([1, `임금이 시간급 ${n0(r2(h))}원으로 2027년 최저임금 ${n0(lim)}원보다 적습니다.${v.unit === '월급' ? ` 이 시간이면 월 ${n0(Math.ceil(+(lim * M).toFixed(4)))}원 이상이어야 합니다.` : ''}`]);
    if (v.trial === 'y' && short) out.push([1, '1년 미만 계약에는 수습이라도 최저임금을 줄여 줄 수 없습니다(최저임금법 제5조 제2항).']);
    if (term && !v.to && !v.blank) out.push([1, '계약이 끝나는 날을 넣으세요.']); if (term && v.from && v.to && v.to < v.from) out.push([1, '계약이 끝나는 날이 시작하는 날보다 앞섭니다.']);
    return { out, week: r2(week), n: ok.length, days: ok };
  }
  function paper(v) {
    const B = v.blank, g = (x, w = 10) => !B && String(x ?? '').trim() ? `<b>${esc(x)}</b>` : `<i class="pay-ln pay-ln${w > 14 ? 3 : w > 7 ? 2 : 1}"></i>`, c = check(v), part = v.type === '단시간' || v.type === '기간제이면서 단시간';
    const term = v.type.startsWith('기간제'), won = x => !B && num(x) ? `<b>${n0(num(x))}원</b>` : g('', 10) + '원', same = c.days.length && c.days.every(x => x.a === c.days[0].a && x.b === c.days[0].b && x.r === c.days[0].r), x0 = c.days[0], next = x => x.next ? '다음 날 ' : '';
    const time = B || !c.n ? (part || B ? tbl(DAYN.map(d => ({ d }))) : `${g('')}부터 ${g('')}까지, 쉬는 시간 ${g('', 5)}분`) : same && !part ? `<b>${x0.a}</b>부터 ${next(x0)}<b>${x0.b}</b>까지(쉬는 시간 ${x0.r}분 빼고 하루 ${hm(x0.w)})` : tbl(c.days);
    function tbl(L) { return `<table class="pay-days"><thead><tr><th scope="col">요일</th><th scope="col">시작</th><th scope="col">끝</th><th scope="col">쉬는 시간</th><th scope="col">일하는 시간</th></tr></thead><tbody>${L.map(x => `<tr><th scope="row">${x.d}</th><td>${x.a || ''}</td><td>${x.b ? next(x) + x.b : ''}</td><td>${x.b ? x.r + '분' : ''}</td><td>${x.b ? hm(x.w) : ''}</td></tr>`).join('')}</tbody></table>`; }
    const low = c.n && c.week < 15, ck = (on, t) => `<span class="pay-ck">${!B && on ? '■' : '□'} ${t}</span>`, row = (t, h) => `<tr><th scope="row">${t}</th><td>${h}</td></tr>`;
    return `<h2 class="pay-ttl">근로계약서${term || part ? `<small>${esc(v.type)}</small>` : ''}</h2>
<p>${g(v.boss, 14)}(아래에서 "사업주")와 ${g(v.name)}(아래에서 "근로자")는 다음과 같이 근로계약을 맺는다.</p>
<table class="pay-doc"><tbody>
${row('계약 기간', term ? `${g(date(v.from), 14)}부터 ${g(date(v.to), 14)}까지` : `${g(date(v.from), 14)}부터 기간을 정하지 않음`)}
${row('일하는 곳', g(v.place, 20))}
${row('하는 일', g(v.job, 20))}
${row('일하는 날', B || !c.n ? `매주 ${g('', 5)}일 (${g('', 14)})` : `매주 <b>${c.n}일</b> (${c.days.map(x => x.d).join(', ')})`)}
${row('일하는 시간', time + (c.n && !B ? `<br>한 주 소정근로시간 <b>${c.week}시간</b>` : `<br>한 주 소정근로시간 ${g('', 5)}시간`))}
${row('휴일', low && !B ? '한 주 소정근로시간이 15시간 미만이어서 주휴일을 적용하지 않음' : `주휴일 매주 ${B ? g('', 5) : `<b>${esc(v.rest)}요일</b>`} (정한 근로일을 모두 출근하면 유급)${!B && v.five === 'n' ? '' : '<br>관공서의 공휴일과 대체공휴일은 유급휴일로 한다'}<br>노동절(5월 1일)은 유급휴일로 한다`)}
${row('연차 유급휴가', low && !B ? '한 주 소정근로시간이 15시간 미만이어서 적용하지 않음' : !B && v.five === 'n' ? '상시 근로자 5명 미만 사업장으로, 따로 정하면 그에 따른다' : '근로기준법 제60조에 따라 준다')}
${row('임금', `${B ? '시급 · 일급 · 월급' : esc(v.unit)} ${won(v.pay)}<br>매달 주는 수당 ${!B && !num(v.allow) ? '없음' : `${g(v.allown)} ${won(v.allow)}`}<br>상여금 ${!B && !String(v.bonus || '').trim() ? '없음' : g(v.bonus, 14)}<br>연장·야간·휴일근로 ${!B && v.five === 'n' ? '일한 시간만큼의 임금을 준다' : '근로기준법 제56조에 따라 통상임금의 50% 이상을 더해 준다'}`)}
${row('계산과 지급', `매월 ${g(v.payday, 5)}일(쉬는 날이면 전날)에 ${ck(v.how === '계좌', '근로자 이름의 예금통장')} ${ck(v.how === '현금', '현금')}으로 준다`)}
${v.trial === 'y' && !B ? row('수습', '시작한 날부터 3개월은 수습 기간으로 하고 임금은 위 금액으로 한다') : ''}
${row('사회보험', [['i0', '고용보험'], ['i1', '산재보험'], ['i2', '국민연금'], ['i3', '건강보험']].map(([k, t]) => ck(v[k], t)).join(' '))}
${row('계약서 교부', '사업주는 계약을 맺으면서 이 계약서를 한 부 더 만들어 근로자에게 준다(근로기준법 제17조)')}
${row('그 밖의 것', `${!B && String(v.etc || '').trim() ? `<b>${esc(v.etc)}</b><br>` : ''}이 계약에 없는 것은 근로기준법과 취업규칙에 따른다`)}
</tbody></table>
<p class="pay-date">${B || !v.sign ? `${g('', 5)}년 ${g('', 5)}월 ${g('', 5)}일` : g(date(v.sign), 14)}</p>
<div class="pay-sign"><div><p><span>사업주</span></p><p><span>사업체 이름</span>${g(v.boss, 14)}</p><p><span>주소</span>${g('', 20)}</p><p><span>대표자</span>${g(v.rep)} (서명)</p></div><div><p><span>근로자</span></p><p><span>이름</span>${g(v.name)} (서명)</p><p><span>주소</span>${g('', 20)}</p><p><span>연락처</span>${g('', 14)}</p></div></div>`;
  }
  const first = { type: '기간의 정함 없음', boss: '', rep: '', name: '', from: '', to: '', place: '', job: '', rest: '일', five: 'y', unit: '월급', pay: '2,236,300', allow: '', allown: '', bonus: '', payday: '10', how: '계좌', trial: 'n', i0: true, i1: true, i2: true, i3: true, etc: '', sign: '' };
  for (let i = 0; i < 7; i++) { first['d' + i] = i < 5; first['s' + i] = '09:00'; first['e' + i] = '18:00'; first['r' + i] = '60'; }
  return { check, paper, first, DAYN, MIN, esc };
})();

if (typeof module !== 'undefined') module.exports = PayDoc;
if (typeof document !== 'undefined') { const box = document.querySelector('[data-paydoc]'); if (box) {
  const sheet = document.querySelector('[data-paydoc-out]'), say = document.querySelector('[data-paydoc-say]'), el = [...box.querySelectorAll('input, select')];
  const read = () => Object.fromEntries(el.map(e => [e.name, e.type === 'checkbox' ? e.checked : e.value]));
  const go = () => { const v = read(), c = PayDoc.check(v); sheet.innerHTML = PayDoc.paper(v); say.innerHTML = c.out.length ? `<ul>${c.out.map(([h, t]) => `<li${h ? ' class="pay-hot"' : ''}>${PayDoc.esc(t)}</li>`).join('')}</ul>` : '<p>근로시간, 쉬는 시간, 최저임금에서 어긋난 곳을 찾지 못했습니다.</p>'; for (let i = 0; i < 7; i++) for (const k of ['s', 'e', 'r']) box.querySelector(`[name="${k}${i}"]`).disabled = !v['d' + i]; box.querySelector('[name="to"]').disabled = !v.type.startsWith('기간제'); };
  for (const e of el) { e.addEventListener('input', go); e.addEventListener('change', go); }
  document.querySelector('[data-paydoc-print]').addEventListener('click', () => { go(); print(); });
  document.querySelector('[data-paydoc-blank]').addEventListener('click', () => { sheet.innerHTML = PayDoc.paper({ ...read(), blank: true }); addEventListener('afterprint', go, { once: true }); print(); });
  go();
} }
