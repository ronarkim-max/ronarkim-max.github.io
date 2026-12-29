// 급여 계산기 묶음의 계산과 화면. 쪽을 만들 때(pages.mjs)와 시험(test.mjs)도 이 파일을 그대로 부른다.
// 입력한 값은 이 화면 안에서만 쓰고 저장하거나 보내지 않는다.
const Pay = (() => {
  // ---------- 2027년 값. 바뀌면 여기만 고친다
  const Y = {
    min: { 2026: 10320, 2027: 10700 },            // 고용노동부고시 제2026-60호
    np: .05, npLow: 410000, npHigh: 6590000,      // 상·하한은 2027년 6월분까지
    hi: .0719, ltc: .009994,                      // 건강보험 7.19%, 장기요양 0.9994%(소득 대비)
    hiLow: 10080, hiHigh: 4715790,                // 근로자 몫 하한과 상한(고시 제2026-280호)
    ei: .01,                                      // 실업급여 보험료율 근로자 몫. 2026-12-29 국무회의 의결
    base26: 113500, capPct: 1.03                  // 구직급여 상한: 2026년은 기초일액 금액, 2027년은 하루 8시간 하한액의 103%(2026-12-29 고용노동부 발표)
  };
  const f = Math.floor, won = n => Number(n).toLocaleString('en-US') + '원', n0 = n => Number(n).toLocaleString('en-US');
  const R = x => Math.round(+x.toFixed(4)), F10 = x => f((x + 1e-6) / 10) * 10, r2 = x => Math.round((x + 1e-9) * 100) / 100;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- 날짜(모두 UTC 자정)
  const day = 864e5, D = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); if (!m) return null; const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3])); return d.getUTCMonth() === m[2] - 1 ? d : null; };
  const dt = d => `${d.getUTCFullYear()}. ${d.getUTCMonth() + 1}. ${d.getUTCDate()}.`, diff = (a, b) => Math.round((b - a) / day), plus = (d, n) => new Date(+d + n * day);
  /** n달이 끝난 다음 날. 해당하는 날이 없는 달이면 그 달 말일에 끝나므로 다음 달 1일이다(민법 제160조) */
  const addM = (d, n) => { const y = d.getUTCFullYear(), m = d.getUTCMonth() + n, last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return d.getUTCDate() > last ? new Date(Date.UTC(y, m + 1, 1)) : new Date(Date.UTC(y, m, d.getUTCDate())); };
  /** n달 전 같은 날. 없으면 그 달 말일 */
  const backM = (d, n) => { const y = d.getUTCFullYear(), m = d.getUTCMonth() - n, last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last))); };

  // ---------- 시간
  const holi = h => h < 15 ? 0 : Math.min(40, h) / 40 * 8;                         // 주휴 시간
  const month = h => h === 40 ? 209 : r2((h + holi(h)) * 365 / 7 / 12);            // 주휴를 더한 한 달 시간

  // ---------- 근로소득 간이세액표(소득세법 시행령 별표 2, 2026. 2. 27. 개정). 표의 모든 칸과 같다
  function tableTax(m, n) {
    if (m > 1e7) { const b = tableTax(1e7, n), o = m - 1e7;
      return F10(b + (m <= 14e6 ? o * .98 * .35 + 25000 : m <= 28e6 ? 1397000 + (m - 14e6) * .98 * .38 : m <= 3e7 ? 6610600 + (m - 28e6) * .98 * .4 : m <= 45e6 ? 7394600 + (m - 3e7) * .4 : m <= 87e6 ? 13394600 + (m - 45e6) * .42 : 31034600 + (m - 87e6) * .45)); }
    if (n > 11) return Math.max(0, tableTax(m, 11) - (tableTax(m, 10) - tableTax(m, 11)) * (n - 11));
    if (m < 770000) return 0;
    const st = m < 15e5 ? 5000 : m < 3e6 ? 10000 : 20000, G = (m === 1e7 ? 1e7 : f(m / st) * st + st / 2) * 12;
    const work = G <= 5e6 ? G * .7 : G <= 15e6 ? 35e5 + (G - 5e6) * .4 : G <= 45e6 ? 75e5 + (G - 15e6) * .15 : G <= 1e8 ? 12e6 + (G - 45e6) * .05 : 1475e4 + (G - 1e8) * .02;
    const pen = F10(Math.min(449e4, Math.max(29e4, f(G / 12 / 1000) * 1000)) * .045) * 12, over = Math.max(0, Math.min(G, 45e6) - 3e7) * .05;
    const sp = n === 1 ? 31e5 + (G <= 45e6 ? G * .04 - over : G <= 7e7 ? G * .015 : G * .005) : n === 2 ? 36e5 + (G <= 45e6 ? G * .04 - over : G <= 7e7 ? G * .02 : G * .01) : 5e6 + (G <= 45e6 ? G * .07 - over : G <= 7e7 ? G * .05 : G * .03) + Math.max(0, G - 4e7) * .04;
    const B = Math.max(0, G - work - 15e5 * n - pen - sp);
    const T = B <= 14e6 ? B * .06 : B <= 5e7 ? 84e4 + (B - 14e6) * .15 : B <= 88e6 ? 624e4 + (B - 5e7) * .24 : 1536e4 + (B - 88e6) * .35;
    const cut = Math.min(T <= 5e5 ? T * .55 : 275e3 + (T - 5e5) * .3, G <= 55e6 ? 66e4 : G <= 7e7 ? 63e4 : Math.max(5e5, 63e4 - (G - 7e7) * .5));
    const t = f(Math.max(0, T - cut) / 12 / 10) * 10; return t < 1000 ? 0 : t;
  }
  const kidCut = k => k <= 0 ? 0 : k === 1 ? 20830 : 45830 + (k - 2) * 33330;
  function incomeTax(m, n, kids = 0, rate = 100) { const t = F10(Math.max(0, tableTax(m, n) - kidCut(kids)) * rate / 100); return t < 1000 ? 0 : t; }

  // ---------- 4대보험
  function insure(m) {
    const base = Math.min(Y.npHigh, Math.max(Y.npLow, f(m / 1000) * 1000)), hi = Math.min(Y.hiHigh, Math.max(Y.hiLow, F10(m * Y.hi / 2)));
    const o = { base, np: F10(base * Y.np), hi, ltc: F10(hi * Y.ltc / Y.hi), ei: F10(m * Y.ei) }; o.sum = o.np + o.hi + o.ltc + o.ei; return o;
  }

  // ---------- 연차
  const years = y => Math.min(25, 15 + f((y - 1) / 2));
  function leaveHire(hire, base) {
    const L = [], end = plus(addM(hire, 12), -1);
    for (let n = 1; n <= 11; n++) { const d = addM(hire, n); if (d <= base) L.push({ d, n: 1, why: `${n}개월 개근`, end }); }
    for (let y = 1; y <= 60; y++) { const d = addM(hire, 12 * y); if (d > base) break; L.push({ d, n: years(y), why: y < 3 ? `${y}년 근속` : `${y}년 근속(가산 ${years(y) - 15}일)`, end: plus(addM(hire, 12 * y + 12), -1) }); }
    return L;
  }
  function leaveYear(hire, base) {
    const y0 = hire.getUTCFullYear(); if (hire.getUTCMonth() === 0 && hire.getUTCDate() === 1) return leaveHire(hire, base);
    const L = leaveHire(hire, base).filter(x => /개근/.test(x.why));
    for (let y = y0 + 1; y <= y0 + 60; y++) {
      const d = new Date(Date.UTC(y, 0, 1)), end = new Date(Date.UTC(y, 11, 31)); if (d > base) break;
      if (y === y0 + 1) { const w = diff(hire, d), all = diff(new Date(Date.UTC(y0, 0, 1)), d); L.push({ d, n: r2(15 * w / all), why: `첫해 비례 15일 × ${w}/${all}`, end }); }
      else { const full = y - y0 - 1; L.push({ d, n: years(full), why: full < 3 ? '새 회계연도' : `새 회계연도(가산 ${years(full) - 15}일)`, end }); }
    }
    return L;
  }
  const total = L => r2(L.reduce((a, x) => a + x.n, 0));

  // ---------- 퇴직금, 실업급여, 육아휴직
  function severance({ hire, out, wage, bonus = 0, leave = 0, ord = 0 }) {
    const from = backM(out, 3), days = diff(from, out), work = diff(hire, out), sum = wage + (bonus + leave) * 3 / 12, avg = sum / days, use = Math.max(avg, ord);
    return { from, days, work, sum, avg, use, ord, ok: addM(hire, 12) <= out, pay: R(use * 30 * work / 365) };
  }
  const DAYS = [[120, 150, 180, 210, 240], [120, 180, 210, 240, 270]];
  function jobless({ out, wage, hours, old, term, ord = 0 }) {
    const y = out.getUTCFullYear(), end = plus(out, 1), from = backM(end, 3), days = diff(from, end), avg = Math.max(wage / days, ord), min = Y.min[y];
    const cap = y === 2026 ? f(+(Y.base26 * .6).toFixed(4)) : f(+(min * 8 * .8 * Y.capPct).toFixed(4)), low = f(+(min * hours * .8).toFixed(4)), raw = f(+Math.min(avg * .6, cap).toFixed(4));
    const one = Math.max(raw, low), n = DAYS[old ? 1 : 0][term]; return { y, days, avg, cap, low, raw, one, n, all: one * n, min };
  }
  function parental(w, n, kind, other = 0) {
    const L = [], both = kind === 'both' ? Math.min(6, n, other) : 0;
    for (let i = 1; i <= n; i++) { const cap = i <= both ? [250, 250, 300, 350, 400, 450][i - 1] : i <= 3 ? (kind === 'one' ? 300 : 250) : i <= 6 ? 200 : 160, rate = i <= 6 ? 1 : .8; L.push({ i, rate, cap: cap * 1e4, pay: Math.max(7e5, Math.min(cap * 1e4, R(w * rate))) }); }
    return L;
  }

  // ---------- 도구. in: [이름, 표시, 종류, 처음 값, 더할 것], run: 값 → { big, rows, sum, notes, warn, table }
  const WEEK = ['week', '주 소정근로시간', 'num', 40, { u: '시간', min: 1, max: 40, h: '계약한 시간, 쉬는 시간 빼고' }];
  const FIVE = ['five', '상시 근로자 수', 'sel', 'y', { o: [['y', '5명 이상'], ['n', '5명 미만']] }];
  const low = (w, y = 2027) => w < Y.min[y] ? [`시급 ${won(w)}은 2027년 최저임금 ${won(Y.min[2027])}보다 적습니다. 최저임금에 못 미치는 약정은 무효이고 최저임금으로 봅니다(최저임금법 제6조 제3항).`] : [];
  const T = {
    weekly: { in: [['wage', '시급', 'won', 10700, { req: 1 }], WEEK], run: v => {
      const h = r2(holi(v.week)), p = R(v.wage * holi(v.week)), w = R(v.wage * v.week);
      if (!h) return { big: '주휴수당 0원', rows: [['일한 시간 임금', `${won(v.wage)} × ${v.week}시간`, w], ['주휴수당', '주 15시간 미만', 0]], sum: [['한 주 임금', w]], notes: ['4주를 평균해 한 주 소정근로시간이 15시간 미만이면 주휴일이 적용되지 않습니다(근로기준법 제18조 제3항).'], warn: low(v.wage) };
      return { big: `한 주 주휴수당 ${won(p)}`, rows: [['주휴 시간', `${v.week} ÷ 40 × 8`, h + '시간'], ['주휴수당', `${won(v.wage)} × ${h}시간`, p], ['일한 시간 임금', `${won(v.wage)} × ${v.week}시간`, w]], sum: [['한 주 임금(주휴 포함)', w + p], [`한 달로 바꾸면(${month(v.week)}시간)`, R(v.wage * month(v.week))]], notes: ['그 주에 일하기로 한 날을 모두 출근했을 때의 금액입니다. 결근한 날이 있으면 그 주의 주휴수당은 0원입니다.'], warn: low(v.wage) }; } },
    overtime: { in: [['kind', '넣을 임금', 'sel', 'm', { o: [['m', '월 통상임금'], ['h', '통상시급']] }], ['wage', '금액', 'won', 3000000, { req: 1 }], WEEK, FIVE, ['ot', '연장근로', 'num', 10, { u: '시간', min: 0, max: 300 }], ['night', '야간근로(밤 10시~아침 6시)', 'num', 4, { u: '시간', min: 0, max: 300, h: '연장이나 휴일과 겹쳐도 그대로' }], ['hol', '휴일근로 8시간까지', 'num', 8, { u: '시간', min: 0, max: 300 }], ['holx', '휴일근로 8시간 넘은 부분', 'num', 0, { u: '시간', min: 0, max: 200 }]], run: v => {
      const M = month(v.week), h = v.kind === 'm' ? v.wage / M : v.wage, five = v.five === 'y', H = r2(h), k = five ? [1.5, .5, 1.5, 2] : [1, 0, 1, 1], L = [['연장근로', v.ot, k[0]], ['야간 가산', v.night, k[1]], ['휴일 8시간까지', v.hol, k[2]], ['휴일 8시간 넘은 부분', v.holx, k[3]]].filter(x => x[1] > 0), rows = L.map(([t, n, x]) => [t, `${n0(H)} × ${n}시간 × ${x}`, R(h * n * x)]), s = rows.reduce((a, r) => a + r[2], 0);
      return { big: `더 받을 수당 ${won(s)}`, rows: [['통상시급', v.kind === 'm' ? `${won(v.wage)} ÷ ${M}시간` : '넣은 값', n0(H) + '원'], ...rows], sum: [['수당 합계(세금 떼기 전)', s]], notes: [five ? '야간에 한 연장근로 1시간은 연장 1.5배에 야간 가산 0.5배를 더해 2배가 됩니다. 연장 칸과 야간 칸에 모두 넣으세요.' : '상시 근로자가 5명 미만이면 근로기준법 제56조의 가산이 적용되지 않아 일한 시간만큼의 임금(1배)으로 계산했습니다. 계약이나 취업규칙에 가산하기로 정했다면 그에 따릅니다.'], warn: low(h) }; } },
    minimum: { in: [['base', '기본급(월)', 'won', 2136300, { req: 1 }], ['fix', '매달 고정으로 받는 수당', 'won', 0, { h: '직무수당, 직책수당 따위' }], ['meal', '매달 현금으로 받는 식대·교통비', 'won', 100000], ['bonus', '매달 나누어 받는 상여금', 'won', 0], WEEK, ['pro', '수습 감액', 'sel', 'n', { o: [['n', '해당 없음'], ['y', '1년 이상 계약, 수습 3개월 안']] }]], run: v => {
      const M = month(v.week), s = v.base + v.fix + v.meal + v.bonus, h = s / M, lim = v.pro === 'y' ? R(Y.min[2027] * .9) : Y.min[2027], need = Math.ceil(+(lim * M).toFixed(4)), ok = h + 1e-9 >= lim;
      return { bad: !ok, big: ok ? `최저임금 이상입니다(시간급 ${n0(r2(h))}원)` : `최저임금에 한 달 ${won(need - s)} 모자랍니다`, rows: [['최저임금에 넣는 임금', '기본급 + 고정수당 + 식대 + 상여금', s], ['한 달 시간', v.week === 40 ? '(40 + 주휴 8) × 365 ÷ 7 ÷ 12' : `(${v.week} + 주휴 ${r2(holi(v.week))}) × 365 ÷ 7 ÷ 12`, M + '시간'], ['내 시간급', `${won(s)} ÷ ${M}시간`, n0(r2(h)) + '원'], ['2027년 기준', v.pro === 'y' ? '10,700원에서 10% 감액' : '고용노동부고시 제2026-60호', won(lim)]], sum: [['이 시간에 받아야 할 최저 월급', need]], notes: ['연장·야간·휴일수당, 연차수당, 두 달 이상 간격으로 주는 상여금, 물건으로 주는 식사와 숙소는 빼고 넣으세요.', ...(v.pro === 'y' ? ['수습 감액은 고용노동부장관이 고시한 단순노무업무에는 적용할 수 없습니다(최저임금법 제5조 제2항).'] : [])] }; } },
    net: { in: [['unit', '넣을 금액', 'sel', 'm', { o: [['m', '월급'], ['y', '연봉']] }], ['pay', '세금 떼기 전 금액', 'won', 3000000], ['free', '그중 비과세(한 달)', 'won', 0, { h: '식대는 월 20만원까지' }], ['fam', '공제대상가족', 'int', 1, { u: '명', min: 1, max: 20, h: '본인 포함' }], ['kid', '그중 8세 이상 20세 이하 자녀', 'int', 0, { u: '명', min: 0, max: 15, zero: 1 }], ['rate', '소득세 떼는 비율', 'sel', '100', { o: [['80', '80%'], ['100', '100%'], ['120', '120%']] }]], run: v => {
      const m = v.unit === 'y' ? f(v.pay / 12) : v.pay, t = m - v.free; if (t < 0) return { err: '비과세가 월급보다 큽니다. 비과세는 한 달 금액으로 넣으세요.' }; if (v.kid > v.fam - 1) return { err: '공제대상가족에는 본인과 자녀를 모두 세어 넣으세요. 자녀 수가 가족 수보다 많습니다.' };
      if (t < 1) return { err: '세금 떼기 전 금액을 넣으세요.' };
      if (t < 100000) return { err: '한 달 과세 금액이 10만원보다 적습니다. 원 단위로 넣으세요. 300만원이면 3,000,000입니다.' };
      const i = insure(t), tx = incomeTax(t, v.fam, v.kid, +v.rate), lt = F10(tx / 10), cut = i.sum + tx + lt;
      return { big: `한 달 실수령액 ${won(m - cut)}`, rows: [['국민연금', `${won(i.base)} × 5%`, i.np], ['건강보험', `${won(t)} × 3.595%`, i.hi], ['장기요양보험', '건강보험료 × 0.9994 ÷ 7.19', i.ltc], ['고용보험', `${won(t)} × 1.0%`, i.ei], ['소득세', `간이세액표 ${v.fam}명${v.kid ? `, 자녀 ${v.kid}명 공제` : ''}${v.rate !== '100' ? `, ${v.rate}%` : ''}`, tx], ['지방소득세', '소득세 × 10%', lt]], sum: [['공제 합계', cut], ['실수령액', m - cut]], notes: [...(v.unit === 'y' ? [`연봉을 12로 나눈 월급 ${won(m)}으로 계산했습니다. 퇴직금이나 상여금이 연봉에 들어 있으면 그만큼 빼고 넣으세요.`] : []), '회사가 신고한 보수월액과 정산에 따라 실제 명세서와 조금 다를 수 있습니다.'] }; } },
    insure: { in: [['pay', '월 보수(비과세 뺀 금액)', 'won', 3000000, { req: 1 }], ['size', '회사 규모', 'sel', '.0025', { o: [['.0025', '150명 미만'], ['.0045', '150명 이상 우선지원대상기업'], ['.0065', '150명 이상 1,000명 미만'], ['.0085', '1,000명 이상']], wide: 1 }], ['acc', '산재보험료율', 'num', 0, { u: '%', min: 0, max: 30, h: '업종마다 다름, 모르면 0', zero: 1 }]], run: v => {
      if (v.pay < 100000) return { err: '월 보수가 10만원보다 적습니다. 원 단위로 넣으세요. 300만원이면 3,000,000입니다.' };
      const i = insure(v.pay), up = F10(v.pay * v.size), ac = F10(v.pay * v.acc / 100), co = i.sum + up + ac;
      return { big: `근로자 ${won(i.sum)}, 회사 ${won(co)}`, table: { head: ['보험', '근로자', '회사'], rows: [['국민연금', i.np, i.np], ['건강보험', i.hi, i.hi], ['장기요양보험', i.ltc, i.ltc], ['고용보험(실업급여)', i.ei, i.ei], ['고용안정·직업능력개발', 0, up], ['산재보험', 0, ac], ['합계', i.sum, co]] }, notes: [`국민연금은 천원 미만을 버린 기준소득월액 ${won(i.base)}으로 계산했습니다.`, '각 보험료는 10원 미만을 버렸습니다.', ...(v.acc ? [] : ['산재보험료율이 0으로 되어 있어 회사 몫에 산재보험이 빠져 있습니다.'])] }; } },
    leave: { in: [['hire', '입사일', 'date', '2024-03-04'], ['base', '기준일', 'date', '2027-12-31', { h: '퇴직이면 마지막으로 재직한 날' }]], run: v => {
      if (v.base < v.hire) return { err: '기준일이 입사일보다 앞섭니다.' }; if (diff(v.hire, v.base) > 366 * 55) return { err: '입사일의 연도를 확인하세요.' };
      const A = leaveHire(v.hire, v.base), B = leaveYear(v.hire, v.base), a = total(A), b = total(B), now = L => r2(L.filter(x => x.end >= v.base).reduce((s, x) => s + x.n, 0)), sq = L => { const m = L.filter(x => /개근/.test(x.why)), r = L.filter(x => !/개근/.test(x.why)); return [...(m.length ? [[dt(m[0].d) + (m.length > 1 ? ' ~ ' + dt(m.at(-1).d) : ''), '1년 미만, 한 달 개근마다 1일', m.length + '일', dt(m[0].end)]] : []), ...r.map(x => [dt(x.d), x.why, x.n + '일', dt(x.end)])]; };
      return { big: `기준일에 쓸 수 있는 연차 ${now(A)}일(입사일 기준)`, rows: [['입사일 기준', '입사 때부터 생긴 연차 모두', a + '일'], ['회계연도 기준', '1월 1일에 주는 회사', b + '일'], ['차이', a > b ? '입사일 기준이 많음' : a < b ? '회계연도 기준이 많음' : '같음', r2(Math.abs(a - b)) + '일']], sum: [['회계연도 기준으로 지금 쓸 수 있는 연차', now(B) + '일']], lists: [['입사일 기준으로 생긴 연차', sq(A)], ['회계연도 기준으로 생긴 연차', sq(B)]], notes: ['이미 쓴 날은 빼지 않았습니다. 해마다 80% 이상 출근했고 첫해에 매달 개근했다고 보고 계산했습니다.', ...(a > b ? [`퇴직할 때 회계연도 기준이 ${r2(a - b)}일 적으면 그만큼을 수당으로 정산합니다.`] : a < b ? ['회계연도 기준이 더 많으면, 퇴직 때 입사일 기준으로 다시 계산한다는 규정이 없는 한 많은 쪽을 따릅니다.'] : [])] }; } },
    leavepay: { in: [['kind', '넣을 임금', 'sel', 'm', { o: [['m', '월 통상임금'], ['h', '통상시급']] }], ['wage', '금액', 'won', 3000000, { req: 1 }], WEEK, ['hours', '하루 소정근로시간', 'num', 8, { u: '시간', min: .5, max: 8 }], ['left', '쓰지 못한 연차', 'num', 5, { u: '일', min: 0, max: 100 }]], run: v => {
      const M = month(v.week), h = v.kind === 'm' ? v.wage / M : v.wage, d = h * v.hours; return { big: `연차수당 ${won(R(d * v.left))}`, rows: [['통상시급', v.kind === 'm' ? `${won(v.wage)} ÷ ${M}시간` : '넣은 값', n0(r2(h)) + '원'], ['하루 통상임금', `${n0(r2(h))} × ${v.hours}시간`, R(d)], ['쓰지 못한 연차', '', v.left + '일']], sum: [['연차수당(세금 떼기 전)', R(d * v.left)]], notes: ['취업규칙이 평균임금으로 주기로 정했다면 그 기준을 따릅니다.', '원 미만은 마지막에 한 번만 반올림했습니다.'], warn: low(h) }; } },
    severance: { in: [['hire', '입사일', 'date', '2024-01-02'], ['out', '퇴직일', 'date', '2027-01-04', { h: '마지막으로 일한 날의 다음 날' }], ['wage', '퇴직 전 3개월 임금 합계', 'won', 9000000, { h: '세금 떼기 전', req: 1 }], ['bonus', '퇴직 전 1년 상여금', 'won', 0], ['lp', '퇴직 전 1년 안에 받은 연차수당', 'won', 0, { h: '전전년도분을 전년도에 못 써서 받은 돈' }], ['ordm', '월 통상임금', 'won', 3000000, { h: '모르면 0' }], WEEK, ['hours', '하루 소정근로시간', 'num', 8, { u: '시간', min: .5, max: 8 }]], run: v => {
      if (v.out <= v.hire) return { err: '퇴직일이 입사일보다 늦어야 합니다.' };
      const od = v.ordm ? v.ordm / month(v.week) * v.hours : 0, s = severance({ hire: v.hire, out: v.out, wage: v.wage, bonus: v.bonus, leave: v.lp, ord: od }), rows = [['재직일수', `${dt(v.hire)} ~ ${dt(plus(v.out, -1))}`, n0(s.work) + '일'], ['평균임금 기간', `${dt(s.from)} ~ ${dt(plus(v.out, -1))}`, s.days + '일'], ['3개월 임금', v.bonus || v.lp ? `임금 + (상여금 + 연차수당) × 3/12` : '넣은 값', R(s.sum)], ['하루 평균임금', `${won(R(s.sum))} ÷ ${s.days}일`, n0(r2(s.avg)) + '원'], ...(od ? [['하루 통상임금', `${won(v.ordm)} ÷ ${month(v.week)} × ${v.hours}`, n0(r2(od)) + '원']] : [])];
      if (!s.ok || v.week < 15) return { bad: true, big: '법으로 정한 퇴직금 대상이 아닙니다', rows, notes: [!s.ok ? '계속 일한 기간이 1년 미만이면 퇴직급여제도를 두지 않아도 됩니다(근로자퇴직급여 보장법 제4조 제1항).' : '4주를 평균해 한 주 소정근로시간이 15시간 미만이면 퇴직급여제도를 두지 않아도 됩니다(근로자퇴직급여 보장법 제4조 제1항).', '회사 규정이나 계약에 따로 정한 것이 있으면 그에 따릅니다.'] };
      return { big: `퇴직금 ${won(s.pay)}`, rows, sum: [[`${s.use > s.avg ? '하루 통상임금' : '하루 평균임금'} ${n0(r2(s.use))}원 × 30 × ${n0(s.work)} ÷ 365`, s.pay]], notes: [s.use > s.avg ? '평균임금이 통상임금보다 적어 통상임금으로 계산했습니다(근로기준법 제2조 제2항).' : '평균임금이 통상임금보다 적지 않아 평균임금으로 계산했습니다.', '퇴직소득세를 떼기 전 금액입니다. 확정기여형(DC) 퇴직연금은 계산 방법이 달라 이 금액과 다릅니다.'] }; } },
    jobless: { in: [['out', '마지막으로 일한 날', 'date', '2027-01-29'], ['wage', '그 전 3개월 임금 합계', 'won', 9000000, { h: '세금 떼기 전', req: 1 }], ['hours', '하루 소정근로시간', 'sel', '8', { o: [8, 7, 6, 5, 4, 3, 2, 1].map(x => [String(x), x + '시간']) }], ['old', '나이와 장애', 'sel', 'n', { o: [['n', '50세 미만'], ['y', '50세 이상이거나 장애인']] }], ['term', '고용보험 가입기간', 'sel', '2', { o: [['0', '1년 미만'], ['1', '1년 이상 3년 미만'], ['2', '3년 이상 5년 미만'], ['3', '5년 이상 10년 미만'], ['4', '10년 이상']] }]], run: v => {
      const y = v.out.getUTCFullYear(); if (y !== 2026 && y !== 2027) return { err: '2026년과 2027년에 그만둔 경우만 계산합니다.' };
      const j = jobless({ out: v.out, wage: v.wage, hours: +v.hours, old: v.old === 'y', term: +v.term }), pre = y === 2027 && j.one === j.cap && j.cap > j.low;
      return { big: `하루 ${won(j.one)}, ${j.n}일 동안 모두 ${won(j.all)}`, rows: [['하루 평균임금', `${won(v.wage)} ÷ ${j.days}일`, n0(r2(j.avg)) + '원'], ['60%', '상한을 넘으면 상한', j.raw], ['하한액', `${won(j.min)} × ${v.hours}시간 × 80%`, j.low], [y === 2027 ? '상한액(예정)' : '상한액', y === 2027 ? '68,480원(8시간 하한액) × 103%' : '113,500원 × 60%', j.cap], ['구직급여일액', j.one === j.low && j.low >= j.raw ? '하한액 적용' : j.raw === j.cap ? '상한액 적용' : '평균임금의 60%', j.one], ['받는 날수', '고용보험법 별표 1', j.n + '일']], sum: [['28일분(보통 한 번에 받는 금액)', j.one * 28], ['모두 받을 때', j.all]], notes: [...(pre ? ['상한액이 적용된 금액입니다. 2027년 상한액은 2026. 12. 29. 국무회의에서 의결된 비율(하한액의 103%)로 계산했습니다. 원 단위는 공포된 조문과 다를 수 있습니다.'] : []), '이직 전 18개월 동안 보수를 받은 날이 180일 이상이고 그만둔 이유가 제한 사유가 아닐 때 받습니다. 받을 수 있는지는 고용센터가 정합니다.'] }; } },
    parental: { in: [['wage', '월 통상임금', 'won', 3000000, { h: '휴직을 시작하는 날 기준', req: 1 }], ['n', '육아휴직 기간', 'int', 12, { u: '개월', min: 1, max: 18 }], ['kind', '적용할 기준', 'sel', 'base', { o: [['base', '일반'], ['both', '부모 함께 육아휴직(생후 18개월 안)'], ['one', '한부모']], wide: 1 }], ['other', '배우자가 쓰는 기간', 'int', 6, { u: '개월', min: 0, max: 18, h: '부모 함께일 때만', zero: 1 }]], run: v => {
      const L = parental(v.wage, v.n, v.kind, v.other), rows = []; for (const x of L) { const p = rows.at(-1); if (p && p.pay === x.pay && p.cap === x.cap && p.rate === x.rate) p.to = x.i; else rows.push({ ...x, to: x.i }); } const s = L.reduce((a, x) => a + x.pay, 0);
      return { big: `${v.n}개월 동안 모두 ${won(s)}`, rows: rows.map(x => [x.i === x.to ? `${x.i}개월째` : `${x.i}~${x.to}개월째`, `통상임금 ${x.rate * 100}%, 상한 ${n0(x.cap / 1e4)}만원${x.pay === 7e5 ? ', 하한 70만원' : ''}`, won(x.pay) + (x.to > x.i ? ` × ${x.to - x.i + 1}` : '')]), sum: [['합계', s]], notes: [...(v.n > 12 ? ['12개월을 넘겨 쓰려면 부모가 같은 자녀로 각각 3개월 이상 썼거나, 한부모이거나, 장애아동의 부모여야 합니다. 이때 6개월을 더 쓸 수 있습니다(남녀고용평등법 제19조 제2항).'] : []), ...(v.kind === 'both' ? [v.other ? `높은 상한은 부모가 함께 쓴 개월 수(${Math.min(6, v.n, v.other)}개월)까지만 적용했습니다.` : '배우자가 쓰는 기간이 0개월이라 일반 상한으로 계산했습니다.'] : []), '한 달을 채우지 못한 기간은 그 달에 쉰 날수에 비례해 줄어듭니다.'] }; } },
    convert: { in: [['unit', '아는 금액', 'sel', 'h', { o: [['h', '시급'], ['d', '일급'], ['w', '주급(주휴 포함)'], ['m', '월급'], ['y', '연봉']] }], ['pay', '금액', 'won', 10700, { req: 1 }], WEEK, ['days', '한 주에 일하는 날', 'num', 5, { u: '일', min: 1, max: 7 }]], run: v => {
      const M = month(v.week), hd = v.week / v.days, wk = v.week + holi(v.week), h = { h: v.pay, d: v.pay / hd, w: v.pay / wk, m: v.pay / M, y: v.pay / 12 / M }[v.unit];
      return { big: v.unit === 'h' ? `월급 ${won(R(h * M))}` : `시급 ${n0(r2(h))}원`, rows: [['시급', '', n0(r2(h)) + '원'], ['일급', `시급 × ${r2(hd)}시간`, R(h * hd)], ['주급(주휴 포함)', `시급 × ${r2(wk)}시간`, R(h * wk)], ['월급', `시급 × ${M}시간`, R(h * M)]], sum: [['연봉(월급 × 12)', R(h * M * 12)]], notes: [holi(v.week) ? '월급 시간에는 주휴 시간이 들어 있습니다. 여기에 주휴수당을 또 더하면 두 번 세는 셈입니다.' : '주 15시간 미만이라 주휴 시간을 넣지 않았습니다.', '연장·야간·휴일수당은 넣지 않은 금액입니다.', ...(hd > 8 ? ['하루 8시간을 넘는 부분은 연장근로라서 따로 가산해야 합니다.'] : [])], warn: low(h) }; } }
  };

  // ---------- 넣은 값 읽기와 결과 그리기
  function read(tool, raw) {
    const v = {}, E = []; for (const [id, label, type, , o = {}] of T[tool].in) {
      const s = String(raw[id] ?? '').trim(); if (type === 'sel') { v[id] = s; continue; } if (type === 'date') { v[id] = D(s); if (!v[id]) E.push(`${label}을 넣으세요.`); continue; }
      if (o.req && (s === '' || Number(s.replace(/[,\s원]/g, '')) === 0)) { E.push(`${label === '금액' ? '' : label + ': '}금액을 넣으세요.`); continue; }
      const n = s === '' ? (type === 'won' || o.zero ? 0 : NaN) : Number(s.replace(/[,\s원]/g, '')), min = o.min ?? 0, max = o.max ?? 1e9;
      if (!Number.isFinite(n) || (type === 'int' && !Number.isInteger(n))) E.push(`${label}: ${type === 'int' ? '정수로' : '숫자로'} 넣으세요.`); else if (n < min || n > max) E.push(`${label}: ${n0(min)}에서 ${n0(max)}${o.u || '원'} 사이로 넣으세요.`); v[id] = n;
    }
    if (tool === 'insure') v.size = +v.size; return E.length ? { err: E.join(' ') } : v;
  }
  const amt = a => typeof a === 'number' ? won(a) : esc(a);
  function draw(r) {
    if (r.err) return `<p class="pay-big pay-bad" role="status">${esc(r.err)}</p>`;
    return `<p class="pay-big${r.bad ? ' pay-bad' : ''}" role="status">${esc(r.big)}</p>${(r.warn || []).map(x => `<p class="pay-warn">${esc(x)}</p>`).join('')}`
      + (r.rows ? `<table class="pay-lines"><thead><tr><th scope="col">항목</th><th scope="col">계산</th><th scope="col">금액</th></tr></thead><tbody>${r.rows.map(([a, b, c]) => `<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td><td>${amt(c)}</td></tr>`).join('')}</tbody>${r.sum ? `<tfoot>${r.sum.map(([a, c]) => `<tr><th scope="row" colspan="2">${esc(a)}</th><td>${amt(c)}</td></tr>`).join('')}</tfoot>` : ''}</table>` : '')
      + (r.table ? `<table class="pay-lines pay-two"><thead><tr>${r.table.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${r.table.rows.map(([a, b, c]) => `<tr><th scope="row">${esc(a)}</th><td>${amt(b)}</td><td>${amt(c)}</td></tr>`).join('')}</tbody></table>` : '')
      + (r.lists || []).map(([t, L]) => `<h3 class="pay-lt">${esc(t)}</h3>${L.length ? `<table class="pay-lines pay-dates"><thead><tr><th scope="col">생기는 날</th><th scope="col">까닭</th><th scope="col">일수</th><th scope="col">쓸 수 있는 마지막 날</th></tr></thead><tbody>${L.map(x => `<tr>${x.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="pay-none">아직 생긴 연차가 없습니다.</p>'}`).join('')
      + (r.notes?.length ? `<ul class="pay-notes">${r.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
  }
  const calc = (tool, raw) => { const v = read(tool, raw); return v.err ? v : T[tool].run(v); };
  const start = tool => Object.fromEntries(T[tool].in.map(x => [x[0], x[3]]));
  const fields = tool => T[tool].in;
  return { Y, holi, month, tableTax, incomeTax, insure, leaveHire, leaveYear, total, severance, jobless, parental, addM, backM, D, dt, diff, calc, draw, start, fields, tools: Object.keys(T), esc, won, n0 };
})();

if (typeof module !== 'undefined') module.exports = Pay;
if (typeof document !== 'undefined') for (const box of document.querySelectorAll('[data-pay]')) {
  const out = box.querySelector('[data-pay-out]'), el = [...box.querySelectorAll('input, select')];
  const go = () => { out.innerHTML = Pay.draw(Pay.calc(box.dataset.pay, Object.fromEntries(el.map(e => [e.name, e.value])))); };
  for (const e of el) { e.addEventListener('input', go); e.addEventListener('change', go); if (e.dataset.won !== undefined) e.addEventListener('blur', () => { const n = Number(e.value.replace(/[,\s원]/g, '')); if (e.value.trim() && Number.isFinite(n)) e.value = Pay.n0(n); }); }
  go(); // 뒤로 가기로 돌아왔을 때 남은 값에 맞춘다
}
