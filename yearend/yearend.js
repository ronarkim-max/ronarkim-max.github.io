// 연말정산 묶음의 계산과 화면. 쪽을 만들 때(pages.mjs)와 시험(test.mjs)도 이 파일을 그대로 부른다.
// 입력한 값은 이 화면 안에서만 쓰고 저장하거나 보내지 않는다. 2026년 귀속(2027년 1~2월 정산) 기준이다.
const Ye = (() => {
  const f = x => Math.floor(+x.toFixed(4)), M = 1e4, n0 = n => Number(n).toLocaleString('en-US'), won = n => n0(n) + '원', man = n => n % M ? won(n) : n0(n / M) + '만원';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const min = Math.min, max = Math.max;

  // ---------- 세법 계산. 금액은 원, 항목마다 원 미만을 버린다
  /** 근로소득공제(소득세법 제47조) */
  const wageDed = G => min(G, 2e7, f(G <= 5e6 ? G * .7 : G <= 15e6 ? 35e5 + (G - 5e6) * .4 : G <= 45e6 ? 75e5 + (G - 15e6) * .15 : G <= 1e8 ? 12e6 + (G - 45e6) * .05 : 1475e4 + (G - 1e8) * .02));
  /** 산출세액(제55조). [구간 끝, 세율, 앞 구간까지의 세금, 앞 구간 끝] */
  const BR = [[14e6, .06, 0, 0], [5e7, .15, 84e4, 14e6], [88e6, .24, 624e4, 5e7], [15e7, .35, 1536e4, 88e6], [3e8, .38, 3706e4, 15e7], [5e8, .4, 9406e4, 3e8], [1e9, .42, 17406e4, 5e8], [Infinity, .45, 38406e4, 1e9]];
  const band = B => BR.find(b => B <= b[0]), tax = B => { const b = band(max(0, B)); return f(b[2] + (max(0, B) - b[3]) * b[1]); };
  /** 근로소득세액공제(제59조). E는 중소기업 감면세액 */
  const workCredit = (T, G, E = 0) => { const lim = G <= 33e6 ? 74e4 : G <= 7e7 ? max(66e4, 74e4 - (G - 33e6) * .008) : G <= 12e7 ? max(5e5, 66e4 - (G - 7e7) / 2) : max(2e5, 5e5 - (G - 12e7) / 2); const w = min(f(T <= 13e5 ? T * .55 : 715e3 + (T - 13e5) * .3), f(lim)); return E && T ? f(w * (1 - E / T)) : w; };
  /** 신용카드 등(조특법 제126조의2). c 신용, d 체크와 현금영수증, m 문화체육, t 전통시장, p 대중교통, kids 기본공제 자녀 수 */
  function card({ G, c = 0, d = 0, m = 0, t = 0, p = 0, kids = 0 }) {
    const low = G <= 7e7, q = G * .25; if (!low) { c += m; m = 0; }
    const gross = c * .15 + (d + m) * .3 + (t + p) * .4, all = c + d + m + t + p;
    const cut = q <= c ? q * .15 : q <= c + d + m ? c * .15 + (q - c) * .3 : c * .15 + (d + m) * .3 + (q - c - d - m) * .4;
    const A = all <= q ? 0 : max(0, f(gross - cut)), lim = (low ? [300, 350, 400] : [250, 275, 300])[min(2, kids)] * M, more = f((t + p) * .4 + m * .3), lim2 = low ? 3e6 : 2e6, base = min(A, lim), extra = min(max(0, A - lim), more, lim2);
    return { q, all, gross: f(gross), cut: f(cut), A, lim, lim2, base, extra, ded: base + extra, c, d, m, t, p, low };
  }
  /** 의료비(제59조의4 제2항). g 일반, s 본인 등 한도 없음, q 미숙아와 선천성이상아, r 난임 */
  function medical({ G, g = 0, s = 0, q = 0, r = 0 }) {
    const U = G * .03; let left = max(0, U - g), G2 = min(max(0, g - U), 7e6); const take = x => { const k = min(x, left); left -= k; return x - k; }; const S = take(s), Q = take(q), R = take(r);
    return { U: f(U), g: f(G2), s: f(S), q: f(Q), r: f(R), over: max(0, g - U) > 7e6, credit: f(G2 * .15 + S * .15 + Q * .2 + R * .3) };
  }
  const kidCredit = k => k <= 0 ? 0 : k === 1 ? 25e4 : 55e4 + (k - 2) * 4e5;
  const pension = ({ G, ps = 0, irp = 0, isa = 0 }) => { const a = min(ps, 6e6), b = min(a + irp, 9e6), i = min(f(isa * .1), 3e6), rate = G <= 55e6 ? .15 : .12; return { a, b, i, rate, credit: f((b + i) * rate) }; };
  const rent = ({ G, pay }) => { const base = min(pay, 1e7), rate = G > 8e7 ? 0 : G <= 55e6 ? .17 : .15; return { base, rate, credit: f(base * rate) }; };
  const politic = x => f(min(x, 1e5) * 100 / 110 + max(0, min(x, 3e7) - 1e5) * .15 + max(0, x - 3e7) * .25);
  const home = (x, dis = 0) => { x = min(x, 2e7); const over = max(0, x - 2e5), e = min(dis, over); return f(min(x, 1e5) * 100 / 110 + max(0, min(x, 2e5) - 1e5) * .4 + (over - e) * .15 + e * .3); };
  /** 특례기부금과 일반기부금. I 근로소득금액, used 정치자금과 고향사랑으로 먼저 뺀 금액 */
  function donate({ I, used = 0, leg = 0, gen = 0, rel = 0 }) { const J = max(0, I - used), a = min(leg, J), K = J - a, b = rel ? min(gen + rel, f(K * .1 + min(K * .2, gen))) : min(gen, f(K * .3)); return { a, b, limit: rel ? f(K * .1 + min(K * .2, gen)) : f(K * .3), over: leg + gen + rel - a - b, credit: f(min(a + b, 1e7) * .15 + max(0, a + b - 1e7) * .3) }; }
  /** 2026년 근로자 몫 요율로 어림한 한 해 보험료. 국민연금은 기준소득월액 상한 6,370,000원(6월까지), 6,590,000원(7월부터) */
  const guess = G => { const m = G / 12; return { np: f((min(m, 637e4) + min(m, 659e4)) * 6 * .0475), hi: f(G * (.03595 + .004724)), ei: f(G * .009) }; };
  /** 한 사람의 연말정산 전체. A 항목별로 공제, B 표준세액공제 13만원. 결정세액이 적은 쪽을 고른다 */
  function settle(v) {
    const G = v.G, wd = wageDed(G), I = G - wd, one = v.persons || 1, person = one * 15e5 + (v.old || 0) * 1e6 + (v.dis || 0) * 2e6 + (v.extra || 0);
    const C = card({ G, ...(v.card || {}) }), sub = G <= 7e7 ? f(min(v.sub || 0, 3e6) * .4) : 0;
    const run = std => {
      const ins = std ? 0 : (v.hi || 0) + (v.ei || 0), jeon = std ? 0 : min(f((v.jeon || 0) * .4), 4e6 - sub), mort = std ? 0 : min(v.mort || 0, max(0, (v.mortCap || 0) - jeon - sub)), capped = sub + jeon + mort + C.ded, over = max(0, capped - 25e6);
      const base = max(0, I - person - (v.np || 0) - ins - capped + over), T = tax(base), E = v.sme ? min(2e6, f(T * min(1, (v.smeG ?? G) / G) * v.sme)) : 0, L = []; let left = T - E; const add = (k, x) => { const u = min(left, max(0, x)); left -= u; if (x > 0) L.push([k, u, x]); return u; };
      add('근로소득세액공제', workCredit(T, G, E)); if (v.marry) add('혼인세액공제', 5e5); add('자녀세액공제', v.kid || 0);
      if (!std) { const med = medical({ G, ...(v.med || {}) }); add('보험료 세액공제', f(min(v.ins || 0, 1e6) * .12) + f(min(v.insD || 0, 1e6) * .15)); add('의료비 세액공제', med.credit); add('교육비 세액공제', f((v.edu || 0) * .15)); }
      add('정치자금기부금', politic(v.pol || 0)); add('고향사랑기부금', home(v.home || 0, v.homeDis || 0));
      if (std) add('표준세액공제', 13e4); else { add('월세 세액공제', rent({ G, pay: v.rent || 0 }).credit); add('기부금 세액공제', donate({ I, used: min(v.pol || 0, I) + min(v.home || 0, 2e7), leg: v.leg, gen: v.gen, rel: v.rel }).credit); }
      add('연금계좌 세액공제', pension({ G, ps: v.ps, irp: v.irp, isa: v.isa }).credit);
      return { std, ins, jeon, mort, sub, over, base, T, E, L, due: left, rate: band(base)[1] };
    };
    const A = run(false), B = run(true), P = A.due <= B.due ? A : B; return { G, wd, I, person, card: C, A, B, P, due: P.due };
  }
  /** 차감징수: 10원 미만을 버리고, 1,000원이 안 되는 추가 납부는 걷지 않는다. 지방소득세는 10% */
  const final = (due, paid) => { let d = Math.trunc((due - paid) / 10) * 10; if (d > 0 && d < 1000) d = 0; const l = Math.trunc(d / 100) * 10; return { d, l, sum: d + l }; };
  const pensionDed = x => min(9e6, x <= 35e5 ? x : x <= 7e6 ? 35e5 + (x - 35e5) * .4 : x <= 14e6 ? 49e5 + (x - 7e6) * .2 : 63e5 + (x - 14e6) * .1);

  // ---------- 도구. in: [이름, 라벨, 종류, 처음 값, 옵션]
  const G0 = v => ['G', '총급여', 'won', v, { h: '연봉에서 비과세(식대 등)를 뺀 금액', req: 1 }], N = (id, t, d = 0, o = {}) => [id, t, 'int', d, { u: '명', max: 20, zero: 1, ...o }], W = (id, t, d = 0, h, o = {}) => [id, t, 'won', d, { h, ...o }], C = (id, t, d = '', h) => [id, t, 'chk', d, { h }], grp = (t, open) => ['#', t, 'grp', open];
  const BIRTH = [['0', '없음'], ['30', '첫째'], ['50', '둘째'], ['70', '셋째 이상'], ['80', '첫째와 둘째 쌍둥이'], ['120', '둘째와 셋째 쌍둥이'], ['140', '셋째 이상 쌍둥이']];
  const pct = r => +(r * 100).toFixed(1) + '%';
  /** 소득공제액이 세금으로 얼마인지. 지방소득세를 더한 값 */
  const saving = x => ({ head: ['내 과세표준', '세율(지방소득세 포함)', '줄어드는 세금'], rows: [['1,400만원 이하', '6.6%', f(x * .066)], ['1,400만원 초과 5,000만원 이하', '16.5%', f(x * .165)], ['5,000만원 초과 8,800만원 이하', '26.4%', f(x * .264)]] });
  const REL = { spouse: '배우자', parent: '부모, 조부모(배우자의 부모 포함)', child: '자녀, 손자녀, 입양자', sib: '형제자매(배우자의 형제자매 포함)', foster: '위탁아동', basic: '기초생활수급자', other: '며느리, 사위, 형제의 배우자, 조카, 삼촌, 사실혼 배우자' };
  const T = {
    refund: { in: [
      grp('급여', 1), G0(4e7), ['paid', '이미 뗀 소득세', 'won', 1262520, { h: '1년 합계. 지방소득세는 빼고', blank: 1 }], ['np', '국민연금', 'won', '', { h: '비우면 2026년 요율로 어림', blank: 1 }], ['hi', '건강보험과 장기요양', 'won', '', { h: '비우면 어림', blank: 1 }], ['ei', '고용보험', 'won', '', { h: '비우면 어림', blank: 1 }],
      grp('가족', 1), C('sp', '배우자 기본공제를 받는다', '', '배우자 소득금액 100만원 이하, 급여만 있으면 총급여 500만원 이하'), N('k9', '2006~2016년에 태어난 자녀', 0, { h: '20세가 넘은 장애인 자녀도 여기에' }), N('k0', '2017년 이후에 태어난 자녀'), N('par', '1966년 이전에 태어난 부모'), N('old', '그 가운데 1956년 이전 출생'), N('etc', '그 밖의 기본공제 가족', 0, { h: '형제자매, 위탁아동, 수급자' }), N('dis', '장애인', 0, { h: '본인과 위 가족 가운데' }), ['ex', '부녀자, 한부모', 'sel', '0', { o: [['0', '해당 없음'], ['50', '부녀자 50만원'], ['100', '한부모 100만원']] }], ['bt', '2026년에 태어나거나 입양한 자녀', 'sel', '0', { o: BIRTH }], C('marry', '2026년에 혼인신고를 했다', '', '평생 한 번 50만원. 부부가 각각 받음'),
      grp('카드와 현금영수증', 1), W('c', '신용카드', 12e6), W('d', '체크카드, 현금영수증', 4e6), W('t', '전통시장'), W('p', '대중교통', 6e5), W('m', '도서, 공연, 헬스장 이용료', 0, '총급여 7,000만원 이하만 따로 계산'),
      grp('보험, 의료, 교육, 기부'), W('ins', '보장성 보험료', 6e5, '자동차, 실손, 암보험 등'), W('ms', '의료비: 본인, 65세 이상, 6세 이하, 장애인', 0, '실손보험금을 뺀 금액'), W('mg', '의료비: 그 밖의 가족', 0, '실손보험금을 뺀 금액'), W('mr', '의료비: 난임시술'), W('es', '교육비: 본인'), W('ek', '교육비: 취학 전, 초중고', 0, '1명에 300만원까지만 더한 값'), W('eu', '교육비: 대학생', 0, '1명에 900만원까지만 더한 값'), W('gen', '일반기부금(종교 말고)'), W('rel', '종교단체 기부금'), W('leg', '특례기부금', 0, '국가, 국립대, 재난 구호금 등'), W('hm', '고향사랑기부금'),
      grp('집과 연금'), W('rent', '월세로 낸 돈', 0, '총급여 8,000만원 이하, 무주택 세대'), W('sub', '주택청약종합저축 납입액', 0, '총급여 7,000만원 이하, 무주택 세대주나 그 배우자'), W('jeon', '전세자금 대출 원리금 상환액', 0, '무주택 세대'), W('mort', '주택담보대출 이자', 0, '요건을 갖춘 장기주택저당차입금'), ['mc', '담보대출의 공제 한도', 'sel', '800', { o: [['800', '800만원'], ['600', '600만원'], ['1800', '1,800만원'], ['2000', '2,000만원']], h: '은행 증명서의 상환 방식에 따라' }], W('ps', '연금저축'), W('irp', 'IRP, DC 본인 납입'),
      grp('중소기업 취업자 감면'), ['sme', '감면', 'sel', '0', { o: [['0', '받지 않음'], ['.9', '청년 90%'], ['.7', '60세 이상, 장애인, 경력단절 70%']], h: '한 해 급여가 모두 감면 대상일 때로 계산' }]
    ], run: v => {
      const g = guess(v.G), au = ['np', 'hi', 'ei'].filter(k => v[k] === null); const x = k => v[k] === null ? g[k] : v[k]; if (v.old > v.par) return { err: '1956년 이전 출생은 부모 수보다 많을 수 없습니다.' };
      const pn = 1 + (v.sp ? 1 : 0) + v.k9 + v.k0 + v.par + v.etc; if (v.dis > pn) return { err: `장애인은 본인을 넣은 공제 대상 ${pn}명보다 많을 수 없습니다.` };
      const bn = v.bt >= 80 ? 2 : v.bt > 0 ? 1 : 0; if (v.k0 < bn) return { err: `2026년에 태어나거나 입양한 자녀를 골랐다면 2017년 이후에 태어난 자녀를 ${bn}명 이상 넣으세요.` };
      if (v.ex === '100' && v.sp) return { err: '한부모 공제는 배우자가 없는 사람만 받습니다.' };
      if (v.ex === '100' && !(v.k9 + v.k0 + v.etc)) return { err: '한부모 공제는 기본공제를 받는 자녀가 있어야 합니다.' };
      if (v.ex === '50' && v.G - wageDed(v.G) > 3e7) return { err: '부녀자 공제는 근로소득금액 3,000만원 이하(급여만 있으면 총급여 41,470,588원 이하)만 받습니다. 해당 없음으로 바꾸세요.' };
      if (v.ex === '50' && !v.sp && pn === 1) return { err: '배우자가 없으면 부양가족이 있는 세대주만 부녀자 공제를 받습니다.' };
      const s = settle({ G: v.G, np: x('np'), hi: x('hi'), ei: x('ei'), persons: pn, old: v.old, dis: v.dis, extra: v.ex * M, card: { c: v.c, d: v.d, m: v.m, t: v.t, p: v.p, kids: v.k9 + v.k0 }, kid: kidCredit(v.k9) + v.bt * M, marry: v.marry, ins: v.ins, med: { g: v.mg, s: v.ms, r: v.mr }, edu: v.es + v.ek + v.eu, gen: v.gen, rel: v.rel, leg: v.leg, home: v.hm, rent: v.rent, sub: v.sub, jeon: v.jeon, mort: v.mort, mortCap: v.mc * M, ps: v.ps, irp: v.irp, sme: +v.sme }), P = s.P, has = v.paid !== null, z = final(P.due, v.paid || 0);
      const row = (a, b, c) => c ? [[a, b, '-' + won(c)]] : [];
      const rows = [['총급여', '', won(v.G)], ['근로소득공제', '급여에 따라 정해진 금액', '-' + won(s.wd)], ['인적공제', `기본공제 ${pn}명${v.old || v.dis || +v.ex ? '과 추가공제' : ''}`, '-' + won(s.person)], ...row('국민연금', au.includes('np') ? '어림' : '', x('np')), ...row('건강, 고용보험료', au.includes('hi') || au.includes('ei') ? '어림' : '', P.ins), ...row('주택자금과 청약', '', P.sub + P.jeon + P.mort), ...row('신용카드 등', `총급여의 25%는 ${won(f(s.card.q))}`, s.card.ded), ...(P.over ? [['한도를 넘은 소득공제', '한 해 2,500만원까지', won(P.over)]] : []), ['과세표준', '', won(P.base)], ['산출세액', `세율 ${pct(P.rate)} 구간`, won(P.T)], ...row('중소기업 취업자 감면', '한 해 200만원까지', P.E), ...P.L.filter(l => l[1]).map(l => [l[0], l[1] < l[2] ? '남은 세금까지만' : '', '-' + won(l[1])])];
      const tips = []; if (s.card.A === 0) tips.push(`카드와 현금영수증을 모두 더해도 총급여의 25%(${won(f(s.card.q))})를 넘지 않아 공제가 없습니다.`); if (v.rent && v.G > 8e7) tips.push('총급여가 8,000만원을 넘어 월세 공제를 넣지 않았습니다.'); if (v.sub && v.G > 7e7) tips.push('총급여가 7,000만원을 넘어 주택청약 공제를 넣지 않았습니다.');
      return { big: !has ? `결정세액 ${won(P.due)}` : z.sum < 0 ? `환급 ${won(-z.sum)}` : z.sum > 0 ? `더 낼 돈 ${won(z.sum)}` : '더 내거나 돌려받을 돈 0원', bad: has && z.sum > 0, rows, sum: [['결정세액(1년 치 소득세)', P.due], ...(has ? [['이미 뗀 소득세', '-' + won(v.paid)], [z.d < 0 ? '돌려받을 소득세' : '더 낼 소득세', Math.abs(z.d)], ['지방소득세 10%', Math.abs(z.l)]] : [])],
        notes: [...(P.std ? [`보험료, 의료비 같은 항목을 하나씩 공제하면 결정세액이 ${won(s.A.due)}이라, 더 적은 표준세액공제 13만원으로 계산했습니다.`] : [`표준세액공제 13만원을 고르면 결정세액이 ${won(s.B.due)}입니다. 항목별 공제가 ${s.B.due === P.due ? '같거나 낫습니다' : '더 낫습니다'}.`]), ...tips, ...(P.due === 0 ? ['결정세액이 0원입니다. 공제 자료를 더 내도 돌려받을 돈은 늘지 않습니다.'] : []), ...(au.length ? ['비워 둔 보험료는 2026년 근로자 요율로 어림한 값이라 실제와 다릅니다.'] : []), ...(has ? [] : ['이미 뗀 소득세를 넣으면 환급액이 나옵니다. 12월 급여명세서의 누계나 회사가 준 자료에서 찾습니다.'])] }; } },

    card: { in: [G0(4e7), W('c', '신용카드', 15e6), W('d', '체크카드, 현금영수증', 5e6), W('m', '도서, 공연, 헬스장 이용료', 0, '총급여가 7,000만원을 넘으면 신용카드 칸으로 계산'), W('t', '전통시장', 5e5), W('p', '대중교통', 6e5), N('kids', '기본공제 자녀', 0, { h: '20세 이하(2006년 이후 출생)이거나 장애인' })], run: v => {
      const r = card(v), L = (k, t, x, p) => x ? [[t, `${won(x)} × ${p}%`, f(x * p / 100)]] : [];
      if (!r.A) return { big: '공제 0원', rows: [['넘어야 하는 금액', '총급여 × 25%', f(r.q)], ['쓴 금액', '', r.all]], sum: [['모자란 금액', max(0, f(r.q) - r.all)]], notes: ['총급여의 25%를 넘게 써야 넘은 금액부터 공제됩니다.'] };
      return { big: `소득공제 ${won(r.ded)}`, rows: [['넘어야 하는 금액', '총급여 × 25%', won(f(r.q))], ...L('c', '신용카드', r.c, 15), ...L('d', '체크카드, 현금영수증', r.d, 30), ...L('m', '도서, 공연, 헬스장', r.m, 30), ...L('t', '전통시장', r.t, 40), ...L('p', '대중교통', r.p, 40), ['25%까지 쓴 몫', '공제율이 낮은 것부터 뺌', '-' + won(r.cut)], ['공제할 수 있는 금액', '', r.A], [`기본 한도 ${man(r.lim)}`, v.kids ? `자녀 ${min(2, v.kids)}명${v.kids > 1 ? ' 이상' : ''}` : '자녀 없음', r.base], [`추가 한도 ${man(r.lim2)}`, r.low ? '전통시장, 대중교통, 문화체육' : '전통시장, 대중교통', r.extra]], sum: [['소득공제액', r.ded]], table: saving(r.ded), notes: [...(r.A > r.ded ? [`한도에 걸려 ${won(r.A - r.ded)}은 공제되지 않습니다.`] : []), ...(!r.low && v.m ? ['총급여가 7,000만원을 넘어 도서, 공연, 헬스장은 신용카드(15%)로 보았습니다. 체크카드로 냈다면 체크카드 칸에 넣으세요.'] : [])] }; } },

    medical: { in: [G0(4e7), W('s', '본인, 65세 이상, 6세 이하, 장애인, 산정특례', 1e6, '한도 없음'), W('g', '그 밖의 가족', 8e5, '한도 700만원'), W('gl', '시력교정용 안경, 렌즈', 0, '1명에 50만원까지만 더한 값'), W('po', '산후조리원'), N('bn', '2026년 출산 횟수', 0, { u: '회', max: 2 }), W('q', '미숙아, 선천성이상아'), W('r', '난임시술', 0, '공제율 30%'), W('ins', '받은 실손보험금', 0, '위 금액에서 아직 빼지 않았다면')], run: v => {
      const po = min(v.po, 2e6 * v.bn), g0 = v.g + v.gl + po; let k = v.ins; const cut = x => { const u = min(x, k); k -= u; return x - u; }; const g = cut(g0), s = cut(v.s), q = cut(v.q), r = cut(v.r), m = medical({ G: v.G, g, s, q, r }), all = g + s + q + r;
      return { big: m.credit ? `세액공제 ${won(m.credit)}` : '공제 0원', rows: [['공제 대상 의료비', v.ins ? '실손보험금을 뺀 금액' : '', all], ['넘어야 하는 금액', '총급여 × 3%', '-' + won(m.U)], ...(m.g ? [['그 밖의 가족', `${won(m.g)} × 15%`, f(m.g * .15)]] : []), ...(m.s ? [['본인, 65세 이상 등', `${won(m.s)} × 15%`, f(m.s * .15)]] : []), ...(m.q ? [['미숙아, 선천성이상아', `${won(m.q)} × 20%`, f(m.q * .2)]] : []), ...(m.r ? [['난임시술', `${won(m.r)} × 30%`, f(m.r * .3)]] : [])], sum: [['세액공제', m.credit]], notes: [...(m.credit ? [] : [`${won(max(0, m.U - all))}을 더 써야 공제가 시작됩니다.`]), ...(v.po > po ? [v.bn ? `산후조리원은 출산 1회에 200만원까지라 ${won(po)}만 넣었습니다.` : '출산 횟수가 0회라 산후조리원 비용을 넣지 않았습니다.'] : []), ...(m.over ? ['그 밖의 가족 의료비는 700만원까지만 공제됩니다.'] : []), ...(v.ins ? ['보험금은 그 밖의 가족, 본인 등의 순서로 뺐습니다. 난임이나 미숙아 의료비로 받은 보험금이면 그 칸에서 직접 빼고 넣으세요.'] : []), '내야 할 소득세가 이 금액보다 적으면 남은 세금까지만 줄어듭니다.'] }; } },

    education: { in: [W('me', '본인', 0, '대학원, 학자금대출 상환액 포함'), W('k1', '취학 전, 초중고 첫째', 12e5, '1명에 300만원까지'), W('k2', '취학 전, 초중고 둘째'), W('k3', '취학 전, 초중고 셋째'), W('u1', '대학생 1', 0, '1명에 900만원까지'), W('u2', '대학생 2'), W('dis', '장애인 특수교육비', 0, '한도 없음')], run: v => {
      const rows = [], add = (t, x, lim) => { if (x) rows.push([t, x > lim ? `${won(x)} 가운데 ${man(lim)}까지` : '', min(x, lim)]); }; add('본인', v.me, 1e12); [1, 2, 3].forEach(i => add(`취학 전, 초중고 ${i}`, v['k' + i], 3e6)); [1, 2].forEach(i => add(`대학생 ${i}`, v['u' + i], 9e6)); add('장애인 특수교육비', v.dis, 1e12); const b = rows.reduce((a, r) => a + r[2], 0), c = f(b * .15);
      return { big: `세액공제 ${won(c)}`, rows: rows.length ? rows : [['공제 대상 교육비', '', 0]], sum: [['공제 대상 합계', b], ['세액공제(15%)', c]], notes: ['교복은 중고등학생 1명에 50만원, 체험학습비는 초중고 학생 1명에 30만원까지만 위 금액에 넣으세요.', '2026년부터 가족의 소득은 따지지 않습니다. 소득이 있는 대학생 자녀의 등록금도 부모가 낸 금액이면 됩니다.'] }; } },

    rent: { in: [G0(45e6), W('m', '한 달 월세', 6e5, '관리비와 보증금은 빼고', { req: 1 }), ['n', '2026년에 낸 달 수', 'num', 12, { u: '개월', min: 0, max: 12 }], C('a', '2026년 12월 31일에 무주택 세대다', '1'), C('b', '85㎡ 이하이거나 기준시가 4억원 이하인 집이다', '1', '자녀가 3명 이상이면 100㎡ 이하. 오피스텔과 고시원도 됩니다.'), C('c', '계약서 주소와 등본 주소가 같다', '1'), C('d', '본인이나 기본공제 가족 이름으로 계약했다', '1')], run: v => {
      const pay = f(v.m * v.n), r = rent({ G: v.G, pay }), no = []; if (v.G > 8e7) no.push('총급여가 8,000만원을 넘습니다.'); if (!v.a) no.push('집이 있는 세대는 받을 수 없습니다.'); if (!v.b) no.push('집의 크기나 기준시가가 요건을 넘습니다.'); if (!v.c) no.push('전입신고를 하지 않은 집의 월세는 받을 수 없습니다.'); if (!v.d) no.push('계약자가 본인이나 기본공제 대상 가족이어야 합니다.');
      if (no.length) return { big: '월세 세액공제를 받을 수 없습니다', bad: 1, warn: no, notes: ['낸 월세는 현금영수증으로 신고해 신용카드 등 소득공제에 넣을 수 있습니다. 집주인 동의는 필요 없고, 월세를 낸 날부터 3년 안에 홈택스에 신고합니다.'] };
      return { big: `세액공제 ${won(r.credit)}`, rows: [['낸 월세', `${won(v.m)} × ${v.n}개월`, pay], ['공제 대상', '한 해 1,000만원까지', r.base], ['공제율', v.G <= 55e6 ? '총급여 5,500만원 이하' : '총급여 5,500만원 초과 8,000만원 이하', pct(r.rate)]], sum: [['세액공제', r.credit]], notes: [`결정세액이 줄면 지방소득세도 10% 줄어 모두 ${won(r.credit + f(r.credit * .1))}까지 덜 냅니다.`, '내야 할 소득세가 이 금액보다 적으면 남은 세금까지만 줄어듭니다.', '근로소득 말고 다른 소득이 있어 종합소득금액이 4,500만원을 넘으면 15%, 7,000만원을 넘으면 받을 수 없습니다.'] }; } },

    child: { in: [N('k', '2016년 이전에 태어난 자녀', 2, { h: '2006~2016년에 태어난 자녀와 20세가 넘은 장애인 자녀' }), N('y', '2017년 이후에 태어난 자녀', 0, { h: '2026년에 태어난 자녀도 넣기' }), ['b', '2026년에 태어나거나 입양한 자녀', 'sel', '0', { o: BIRTH }]], run: v => {
      const bn = v.b >= 80 ? 2 : v.b > 0 ? 1 : 0; if (v.y < bn) return { err: `2026년에 태어나거나 입양한 자녀는 2017년 이후에 태어난 자녀 칸에도 넣으세요(${bn}명 이상).` };
      const c = kidCredit(v.k), b = v.b * M; return { big: `세액공제 ${won(c + b)}`, rows: [['9세 이상 자녀', v.k > 2 ? `2명 55만원 + ${v.k - 2}명 × 40만원` : `${v.k}명`, c], ['출생, 입양', BIRTH.find(x => x[0] === v.b)[1], b]], sum: [['자녀세액공제', c + b], ['기본공제(소득에서 뺌)', (v.k + v.y) * 15e5]], notes: [...(v.y ? ['2017년 이후에 태어난 자녀는 이 세액공제에 들어가지 않지만, 1명에 150만원인 기본공제는 받습니다.'] : []), '맞벌이면 자녀의 기본공제를 받는 사람이 자녀세액공제도 받습니다.', '내야 할 소득세가 이 금액보다 적으면 남은 세금까지만 줄어듭니다.'] }; } },

    family: { in: [['rel', '나와의 관계', 'sel', 'parent', { o: Object.entries(REL), wide: 1 }], ['y', '태어난 해', 'int', 1960, { u: '년', min: 1900, max: 2026 }], C('dis', '장애인이다', '', '암 등 중증환자 증명서를 받은 경우 포함'), ['live', '함께 사나', 'sel', 'yes', { o: [['yes', '주민등록이 같다'], ['why', '학업, 요양, 직장 때문에 잠시 따로'], ['no', '따로 산다']] }], W('wage', '1년 급여(비과세 빼고)', 0, '일용직으로 번 돈은 넣지 않음'), W('biz', '사업소득금액', 0, '수입에서 경비를 뺀 금액. 3.3% 떼는 일, 임대 포함'), W('pen', '국민연금 등 공적연금', 0, '1년 수령액. 기초연금, 유족연금, 장애연금은 빼고'), W('fin', '이자와 배당', 0, '2,000만원까지는 따지지 않음'), W('oth', '기타소득금액', 0, '강연료, 원고료에서 경비를 뺀 금액'), W('cap', '퇴직금, 양도소득금액', 0, '집이나 땅을 판 이익, 퇴직급여')], run: v => {
      const no = [], ok = [], nt = [], r = v.rel, age = 2026 - v.y, w = v.wage - wageDed(v.wage), p = f(v.pen - pensionDed(v.pen)), fin = v.fin > 2e7 ? v.fin : 0, oth = v.oth > 3e6 ? v.oth : 0, else_ = v.biz + p + fin + oth + v.cap, sum = w + else_, inc = !else_ && v.wage <= 5e6 || sum <= 1e6;
      if (r === 'other') no.push('기본공제를 받을 수 있는 가족에 들지 않습니다.');
      if (r === 'parent' && !v.dis && age < 60) no.push(`60세가 되지 않았습니다. 2026년에는 1966년 이전에 태어난 부모가 대상입니다.`); if (r === 'child' && !v.dis && age > 20) no.push('20세를 넘었습니다. 2026년에는 2006년 이후에 태어난 자녀가 대상입니다.'); if (r === 'sib' && !v.dis && age > 20 && age < 60) no.push('형제자매는 20세 이하(2006년 이후 출생)이거나 60세 이상(1966년 이전 출생)이어야 합니다.'); if (r === 'foster' && age > 20) no.push('위탁아동은 18세 미만이고, 보호기간이 늘어난 때에도 20세 이하여야 합니다.');
      if ((r === 'sib' || r === 'basic') && v.live === 'no') no.push(`${r === 'sib' ? '형제자매' : '수급자'}는 주민등록이 같아야 합니다. 학업, 요양, 직장, 사업 때문에 잠시 떨어져 사는 때는 됩니다.`); if (!inc) no.push(else_ ? `소득금액이 ${won(sum)}으로 100만원을 넘습니다.` : `급여가 ${won(v.wage)}으로 500만원을 넘습니다.`);
      if (r === 'parent' && v.live !== 'yes') nt.push('따로 살아도 실제로 부양하면 됩니다. 다른 형제자매가 같은 부모를 올리면 안 됩니다.'); if (r === 'foster') nt.push('2026년에 6개월 이상 맡아 길러야 합니다.'); if (v.oth && v.oth <= 3e6) nt.push('기타소득금액 300만원 이하는 원천징수로 끝내는 쪽을 고른 것으로 보고 뺐습니다. 5월에 종합소득세로 신고하면 더해야 합니다.'); if (v.biz) nt.push('사업소득은 5월에 신고해야 금액이 정해집니다. 100만원에 가깝다면 신고 뒤에 경정청구로 받는 편이 안전합니다.'); if (v.cap) nt.push('집을 판 이익은 기본공제 250만원을 빼기 전의 금액으로 봅니다.');
      let add = 15e5; const rows = [['기본공제', REL[r].split('(')[0].split(',')[0], 15e5]]; if (age >= 70) { rows.push(['경로우대', '1956년 이전 출생', 1e6]); add += 1e6; } if (v.dis) { rows.push(['장애인', '나이는 따지지 않음', 2e6]); add += 2e6; } const care = r !== 'other' && r !== 'basic' ? (r === 'spouse' ? '의료비와 교육비' : r === 'parent' ? '의료비' : '의료비와 교육비') : '';
      if (no.length) return { big: '기본공제를 받을 수 없습니다', bad: 1, warn: no, rows: [['소득금액 합계', '급여, 사업, 연금 등', sum]], notes: [...(care && !(r === 'sib' && v.live === 'no') ? [`${care}는 나이와 소득 때문에 빠진 가족의 것도 내가 냈다면 공제할 수 있습니다. 다른 사람이 그 가족의 기본공제를 받지 않아야 합니다.`] : []), ...nt] };
      return { big: '기본공제를 받을 수 있습니다', rows, sum: [['소득에서 빼는 금액', add]], notes: [`넣은 값으로 계산한 소득금액은 ${won(sum)}입니다.${!else_ && sum > 1e6 ? ' 급여만 있으면 총급여 500만원까지 됩니다.' : ''}`, ...(r === 'spouse' ? ['혼인신고를 한 배우자여야 합니다.'] : []), ...nt] }; } },

    woman: { in: [['sex', '성별', 'sel', 'f', { o: [['f', '여성'], ['m', '남성']] }], G0(38e6), C('sp', '배우자가 있다(혼인신고 기준)', '1'), C('head', '세대주다', ''), N('dep', '기본공제를 받는 부양가족', 0, { h: '본인은 빼고' }), C('kid', '그 가운데 자녀, 손자녀, 입양자가 있다', '')], run: v => {
      const I = v.G - wageDed(v.G), low = I <= 3e7, one = !v.sp && v.kid && v.dep > 0, w = v.sex === 'f' && low && (v.sp || v.head && v.dep > 0);
      if (v.kid && !v.dep) return { err: '자녀가 있다면 부양가족 수에도 넣으세요.' };
      if (one) return { big: '한부모 공제 100만원', rows: [['배우자', '없음', '충족'], ['기본공제 자녀', '있음', '충족'], ['소득 기준', '없음', '충족']], sum: [['소득에서 빼는 금액', 1e6]], notes: ['남성과 여성 모두 받고 세대주가 아니어도 됩니다.', ...(w ? ['부녀자 공제 요건도 갖췄지만 둘을 함께 받을 수 없어 금액이 큰 한부모 공제를 적용합니다.'] : [])] };
      const why = []; if (v.sex === 'm') why.push('부녀자 공제는 여성만 받고, 한부모 공제는 배우자가 없고 기본공제 자녀가 있어야 합니다.'); else { if (!low) why.push(`근로소득금액이 ${won(I)}으로 3,000만원을 넘습니다. 급여만 있다면 총급여 41,470,588원까지입니다.`); if (!v.sp && !v.dep) why.push('배우자가 없으면 기본공제를 받는 부양가족이 있어야 합니다.'); if (!v.sp && v.dep && !v.head) why.push('배우자가 없으면 세대주여야 합니다.'); }
      return w ? { big: '부녀자 공제 50만원', rows: [['근로소득금액', '3,000만원 이하', I], ['배우자 또는 부양가족', v.sp ? '배우자 있음' : '세대주, 부양가족 있음', '충족']], sum: [['소득에서 빼는 금액', 5e5]], notes: v.sp ? ['남편에게 소득이 있어도 되고, 세대주가 아니어도 됩니다.'] : ['부모님과 따로 살아도 기본공제를 받고 있으면 됩니다.'] } : { big: '두 공제 모두 해당하지 않습니다', bad: 1, warn: why }; } },

    standard: { in: [G0(3e7), N('fam', '기본공제 인원', 1, { h: '본인 포함', min: 1, zero: 0 }), W('ins', '보장성 보험료', 5e5), W('med', '의료비', 0, '실손보험금을 뺀 금액'), W('edu', '교육비', 0, '한도 안의 금액'), W('gen', '일반기부금'), W('rent', '월세로 낸 돈'), W('jeon', '전세자금 대출 원리금')], run: v => {
      const g = guess(v.G), s = settle({ G: v.G, ...g, persons: v.fam, ins: v.ins, med: { g: v.med }, edu: v.edu, gen: v.gen, rent: v.rent, jeon: v.jeon }), { A, B } = s, d = B.due - A.due, get = (P, k) => P.L.find(x => x[0] === k)?.[1] || 0, sp = P => P.L.filter(x => x[0] !== '근로소득세액공제').reduce((a, x) => a + x[1], 0);
      return { big: d > 0 ? `항목별 공제가 ${won(d)} 유리` : d < 0 ? `표준세액공제가 ${won(-d)} 유리` : `두 방법의 세금이 같습니다`, table: { head: ['', '항목별 공제', '표준세액공제'], rows: [['건강, 고용보험료 등 소득공제', '-' + won(A.ins + A.jeon), '0원'], ['과세표준', won(A.base), won(B.base)], ['산출세액', won(A.T), won(B.T)], ['근로소득세액공제', '-' + won(get(A, '근로소득세액공제')), '-' + won(get(B, '근로소득세액공제'))], ['보험, 의료, 교육 등 / 13만원', '-' + won(sp(A)), '-' + won(sp(B))], ['결정세액', won(A.due), won(B.due)]] }, notes: [...(A.due === 0 && B.due === 0 ? ['두 방법 모두 결정세액이 0원이라 뗀 세금을 전부 돌려받습니다.'] : []), '국민연금, 건강보험, 고용보험은 2026년 요율로 어림해 넣었습니다.', '신용카드, 주택청약, 자녀, 연금저축, 정치자금과 고향사랑 기부금은 어느 쪽을 골라도 그대로 받으므로 비교에서 뺐습니다.'] }; } },

    sme: { in: [G0(32e6), ['kind', '감면 종류', 'sel', '.9', { o: [['.9', '청년 90%(5년)'], ['.7', '60세 이상, 장애인, 경력단절 70%(3년)']] }], W('sub', '감면받는 기간의 급여', 32e6, '한 해 내내 대상이면 총급여와 같은 금액', { req: 1 }), N('fam', '기본공제 인원', 1, { h: '본인 포함', min: 1, zero: 0 })], run: v => {
      if (v.sub > v.G) return { err: '감면받는 기간의 급여는 총급여보다 많을 수 없습니다.' }; const g = guess(v.G), a = settle({ G: v.G, ...g, persons: v.fam }), b = settle({ G: v.G, ...g, persons: v.fam, sme: +v.kind, smeG: v.sub }), P = b.P, raw = f(P.T * v.sub / v.G * v.kind), d = a.due - b.due;
      return { big: `한 해 세금 ${won(d)} 감소`, rows: [['산출세액', '본인과 가족, 보험료만 넣은 값', P.T], ['감면세액', `${won(P.T)} × ${pct(v.sub / v.G)} × ${pct(+v.kind)}${raw > 2e6 ? ', 200만원까지' : ''}`, '-' + won(P.E)], ...P.L.filter(x => x[1]).map(x => [x[0], x[0] === '근로소득세액공제' ? '감면 비율만큼 줄어듦' : '', '-' + won(x[1])])], sum: [['감면받을 때 결정세액', b.due], ['감면이 없을 때 결정세액', a.due]], notes: ['근로소득세액공제가 함께 줄어 실제로 덜 내는 돈은 감면세액보다 적습니다.', '지방소득세도 10%만큼 함께 줄어듭니다.', '국민연금, 건강보험, 고용보험은 2026년 요율로 어림했습니다.'] }; } },

    pension: { in: [G0(5e7), W('ps', '연금저축 납입액', 6e6, '600만원까지'), W('irp', 'IRP, DC형 본인 납입액', 0, '연금저축과 합쳐 900만원까지. 회사가 넣은 돈은 빼고'), W('isa', 'ISA 만기 자금을 옮긴 금액', 0, '옮긴 금액의 10%, 300만원까지 더')], run: v => {
      const r = pension(v), left = 9e6 - r.b; return { big: `세액공제 ${won(r.credit)}`, rows: [['연금저축', v.ps > 6e6 ? '600만원까지' : '', r.a], ['IRP, DC형', r.b < r.a + v.irp ? '연금저축과 합쳐 900만원까지' : '', r.b - r.a], ...(v.isa ? [['ISA에서 옮긴 금액', '10%, 300만원까지', r.i]] : []), ['공제율', v.G <= 55e6 ? '총급여 5,500만원 이하' : '총급여 5,500만원 초과', pct(r.rate)]], sum: [['세액공제', r.credit], ['지방소득세까지 더하면', r.credit + f(r.credit * .1)]], notes: [left ? `올해 한도가 ${won(left)} 남았습니다.${v.ps >= 6e6 ? ' 남은 몫은 IRP에 넣어야 공제됩니다.' : ''}` : '한도 900만원을 다 채웠습니다.', '내야 할 소득세가 이 금액보다 적으면 남은 세금까지만 줄어듭니다.', '세액공제를 받은 돈을 중간에 찾으면 16.5%를 세금으로 냅니다.'] }; } },

    housing: { in: [G0(45e6), W('m', '한 달 납입액', 25e4, null, { req: 1 }), ['n', '2026년에 넣은 달 수', 'int', 12, { u: '개월', min: 0, max: 12 }], C('a', '2026년 내내 무주택 세대였다', '1'), C('b', '세대주이거나 세대주의 배우자다', '1'), C('c', '은행에 무주택확인서를 냈다', '', '2027년 2월 말까지 내면 됩니다.')], run: v => {
      const no = []; if (v.G > 7e7) no.push('총급여가 7,000만원을 넘습니다.'); if (!v.a) no.push('2026년 중 하루라도 집이 있었다면 받을 수 없습니다.'); if (!v.b) no.push('세대주와 그 배우자만 받습니다.'); if (no.length) return { big: '청약저축 공제를 받을 수 없습니다', bad: 1, warn: no };
      const y = v.m * v.n, b = min(y, 3e6), d = f(b * .4); return { big: `소득공제 ${won(d)}`, rows: [['2026년 납입액', `${won(v.m)} × ${v.n}개월`, y], ['공제 대상', '한 해 300만원까지', b]], sum: [['소득공제(40%)', d]], table: saving(d), notes: [...(v.c ? [] : ['무주택확인서를 2027년 2월 말까지 가입한 은행에 내야 합니다.']), '전세자금 대출 원리금 공제와 합쳐 400만원까지입니다.'] }; } },

    jeonse: { in: [G0(5e7), ['who', '빌린 곳', 'sel', 'bank', { o: [['bank', '은행 등 금융기관'], ['man', '가족, 지인 등 개인']] }], W('pay', '2026년에 갚은 원금과 이자', 48e5, '이자만 냈으면 이자만', { req: 1 }), W('sub', '주택청약종합저축 납입액', 0), C('a', '2026년 12월 31일에 무주택 세대다', '1'), C('b', '85㎡ 이하 집이나 오피스텔이다', '1', '수도권과 도시지역이 아닌 읍면은 100㎡ 이하'), C('c', '빌린 때와 입금 방법이 아래 조건에 맞는다', '1', '금융기관: 입주일과 전입일 가운데 빠른 날의 앞뒤 3개월 안에 빌려 집주인 계좌로 바로 입금. 개인: 앞뒤 1개월 안')], run: v => {
      const no = []; if (!v.a) no.push('집이 있는 세대는 받을 수 없습니다.'); if (!v.b) no.push('국민주택규모보다 큰 집입니다.'); if (!v.c && v.who === 'bank') no.push('빌린 때와 입금 방법이 요건에 맞지 않습니다.'); if (!v.c && v.who === 'man') no.push('개인에게 빌린 돈은 입주일이나 전입일 앞뒤 1개월 안에 빌려야 합니다.'); if (v.who === 'man' && v.G > 5e7) no.push('개인에게 빌린 돈은 총급여 5,000만원 이하만 됩니다.'); if (no.length) return { big: '전세자금 공제를 받을 수 없습니다', bad: 1, warn: no };
      const sub = v.G <= 7e7 ? f(min(v.sub, 3e6) * .4) : 0, raw = f(v.pay * .4), d = min(raw, 4e6 - sub); return { big: `소득공제 ${won(d + sub)}`, rows: [['전세자금 원리금', `${won(v.pay)} × 40%`, raw], ...(sub ? [['주택청약', `${won(min(v.sub, 3e6))} × 40%`, sub]] : []), ['합친 한도', '두 가지를 더해 400만원까지', 4e6]], sum: [['소득공제액', d + sub]], table: saving(d + sub), notes: [...(raw > d ? [`한도에 걸려 ${won(raw - d)}은 공제되지 않습니다.`] : []), ...(v.sub && v.G > 7e7 ? ['총급여가 7,000만원을 넘어 청약 공제는 넣지 않았습니다.'] : []), ...(v.who === 'man' ? ['이자율이 연 3.1% 이상이어야 합니다. 빌려준 사람이 대부업을 하면 안 됩니다.'] : [])] }; } },

    couple: { in: [grp('급여와 카드', 1), ['a', '남편 총급여', 'won', 9e7, { req: 1 }], ['b', '아내 총급여', 'won', 4e7, { req: 1 }], W('ca', '남편 신용카드', 15e6), W('cb', '아내 신용카드', 12e6), grp('함께 부양하는 가족', 1), N('k9', '2006~2016년에 태어난 자녀', 1, { h: '20세가 넘은 장애인 자녀도 여기에' }), N('k0', '2017년 이후에 태어난 자녀', 1), N('par', '1966년 이전에 태어난 부모'), N('old', '그 가운데 1956년 이전 출생'), W('med', '자녀 의료비', 0, '실손보험금을 뺀 금액. 6세 이하 말고'), W('medp', '부모 의료비', 0, '65세 이상'), W('edu', '자녀 교육비', 0, '1명에 300만원까지만 더한 값')], run: v => {
      if (v.old > v.par) return { err: '1956년 이전 출생은 부모 수보다 많을 수 없습니다.' }; const kids = v.k9 + v.k0;
      const who = (G, c, k, p) => settle({ G, ...guess(G), persons: 1 + (k ? kids : 0) + (p ? v.par : 0), old: p ? v.old : 0, card: { c, kids: k ? kids : 0 }, kid: k ? kidCredit(v.k9) : 0, med: { g: k ? v.med : 0, s: p ? v.medp : 0 }, edu: k ? v.edu : 0 }).due, loc = x => x + f(x * .1);
      const L = []; for (const k of kids ? [1, 0] : [1]) for (const p of v.par ? [1, 0] : [1]) { const a = who(v.a, v.ca, k, p), b = who(v.b, v.cb, !k, !p); L.push([[kids ? `자녀는 ${k ? '남편' : '아내'}` : '', v.par ? `부모는 ${p ? '남편' : '아내'}` : ''].filter(Boolean).join(', ') || '나눌 가족 없음', loc(a), loc(b), loc(a) + loc(b)]); }
      const S = [...L].sort((x, y) => x[3] - y[3]), best = S[0], gap = S.at(-1)[3] - best[3];
      return { big: !kids && !v.par ? '나눌 부양가족이 없습니다' : gap ? `${best[0]} 쪽이 ${won(gap)} 적음` : '어떻게 나눠도 세금이 같습니다', table: { head: ['나누는 방법', '남편', '아내', '둘의 합계'], rows: L.map(r => [r === best && gap ? r[0] + ' (가장 적음)' : r[0], r[1], r[2], r[3]]), plain: 1 }, notes: ['지방소득세를 더한 한 해 세금입니다. 보험료는 2026년 요율로 어림했습니다.', '자녀를 올린 사람이 그 자녀의 자녀세액공제, 의료비, 교육비를 모두 받는 것으로 계산했습니다.', '자녀가 둘 이상이면 한 명씩 나눠 올릴 수도 있습니다. 9세 이상 자녀가 둘이면 자녀세액공제는 한 사람에게 모을 때 55만원, 나눌 때 25만원씩입니다.'] }; } },

    gym: { in: [G0(45e6), W('fee', '헬스장, 수영장 이용료', 6e5, '강습이 없는 회원권, 입장료', {}), W('mix', '강습이 섞인 요금', 0, '이용료와 강습비를 나누지 않은 금액. 절반만 인정'), W('c', '그 밖의 신용카드', 12e6), W('d', '그 밖의 체크카드, 현금영수증', 4e6), N('kids', '기본공제 자녀')], run: v => {
      const m = v.fee + f(v.mix / 2), rest = v.mix - f(v.mix / 2), a = card({ G: v.G, c: v.c + rest, d: v.d, m, kids: v.kids }), b = card({ G: v.G, c: v.c + rest + m, d: v.d, kids: v.kids });
      if (v.G > 7e7) return { big: '헬스장 이용료 30% 공제 대상이 아닙니다', bad: 1, warn: ['총급여가 7,000만원을 넘습니다. 낸 방법에 따라 신용카드 15%, 체크카드 30%로 다른 카드 사용액과 함께 계산합니다.'], rows: [['카드 전체 소득공제', '', b.ded]] };
      return { big: `소득공제 ${won(a.ded)}`, rows: [['인정되는 이용료', v.mix ? '섞인 요금은 50%' : '', m], ['총급여의 25%', '이만큼은 넘게 써야 함', f(a.q)], ['헬스장을 따로 넣은 공제', '30%로 계산', a.ded], ['일반 신용카드로만 본 공제', '15%로 계산', b.ded]], sum: [['늘어난 소득공제', a.ded - b.ded]], notes: [...(a.A ? [] : [`카드를 모두 더해 ${won(max(0, f(a.q) - a.all))}을 더 써야 공제가 시작됩니다.`]), '세율 15% 구간이면 늘어난 소득공제의 16.5%만큼 세금이 줄어듭니다.', '등록된 시설에서 낸 돈만 됩니다. 간소화 자료의 문화체육 칸에 나오는지 확인하세요.'] }; } },

    quit: { in: [W('g1', '그만둔 회사에서 받은 급여', 18e6, '2026년 1월부터 퇴사까지, 비과세 빼고', { req: 1 }), W('t1', '그 회사의 결정세액', 1e5, '퇴사할 때 받은 원천징수영수증의 결정세액 칸'), W('g2', '새 회사에서 받은 급여', 0, '2026년에 이직하지 않았으면 0원'), W('t2', '새 회사에서 뗀 소득세', 0, '지방소득세 빼고'), N('fam', '기본공제 인원', 1, { h: '본인 포함', min: 1, zero: 0 })], run: v => {
      if (!v.g2 && v.t2) return { err: '새 회사에서 뗀 소득세를 넣었다면 새 회사 급여도 넣으세요.' };
      if (!v.g2) return { big: v.t1 ? `5월에 더 돌려받을 수 있는 소득세 최대 ${won(v.t1)}` : '이미 다 돌려받았습니다', rows: [['퇴사한 회사 급여', '', v.g1], ['퇴사 때 결정세액', '원천징수영수증에 적힌 값', v.t1]], notes: v.t1 ? ['퇴사 때는 보통 본인 공제와 표준세액공제만 넣습니다. 의료비나 카드 공제는 2027년 5월 종합소득세 신고 때 더하고, 그만큼 결정세액이 줄면 차액을 돌려받습니다.', '지방소득세는 소득세의 10%만큼 따로 돌려받습니다.'] : ['결정세액이 0원이면 뗀 세금을 퇴사할 때 모두 돌려받은 것이라 5월에 신고할 필요가 없습니다.'] };
      const G = v.g1 + v.g2, s = settle({ G, ...guess(G), persons: v.fam }), z = final(s.due, v.t1 + v.t2), P = s.P;
      return { big: z.sum < 0 ? `돌려받을 돈 ${won(-z.sum)}` : z.sum > 0 ? `더 낼 돈 ${won(z.sum)}` : '더 내거나 돌려받을 돈 0원', bad: z.sum > 0, rows: [['한 해 급여 합계', '', G], ['산출세액', '본인과 가족, 보험료만 넣은 값', P.T], ...P.L.filter(x => x[1]).map(x => [x[0], '', '-' + won(x[1])])], sum: [['합친 결정세액', s.due], ['이미 낸 소득세', v.t1 + v.t2]], notes: ['두 회사를 합쳐 한 번에 정산한 금액입니다. 각각 정산하고 끝내면 5월에 합쳐 신고해야 합니다.', '보험료는 2026년 요율로 어림했습니다. 카드, 의료비, 월세를 넣으려면 환급액 계산기를 쓰세요.'] }; } },

    total: { in: [W('y', '1년 연봉과 상여', 45e6, '세금을 떼기 전 금액', { req: 1 }), W('meal', '한 달 식대', 2e5, '밥을 따로 주지 않을 때 월 20만원까지 비과세'), N('kid', '6세 이하 자녀', 0), W('care', '한 달 보육수당', 0, '6세 이하 자녀 1명에 월 20만원까지 비과세'), W('etc', '그 밖의 비과세(1년)', 0, '자기차량운전보조금, 생산직 연장수당 등')], run: v => {
      const a = min(v.meal, 2e5) * 12, b = min(v.care, 2e5 * v.kid) * 12; if (a + b + v.etc > v.y) return { err: '비과세를 더한 금액이 1년 연봉보다 많습니다. 금액을 확인하세요.' };
      const G = v.y - a - b - v.etc, d = wageDed(G), I = G - d;
      return { big: `총급여 ${won(G)}`, rows: [['연봉과 상여', '', won(v.y)], ...(a ? [['식대 비과세', '월 20만원까지', '-' + won(a)]] : []), ...(b ? [['보육수당 비과세', `자녀 ${v.kid}명`, '-' + won(b)]] : []), ...(v.etc ? [['그 밖의 비과세', '', '-' + won(v.etc)]] : []), ['근로소득공제', '총급여에 따라 정해짐', '-' + won(d)]], sum: [['근로소득금액', I]], table: { head: ['이 총급여로 갈리는 것', '기준', '내 경우'], rows: [['신용카드 공제가 시작되는 금액', '총급여의 25%', won(f(G * .25))], ['의료비 공제가 시작되는 금액', '총급여의 3%', won(f(G * .03))], ['부녀자 공제(여성)', '41,470,588원 이하', I <= 3e7 ? '소득 기준 충족' : '소득 기준 넘음'], ['월세 세액공제', '8,000만원 이하', G > 8e7 ? '불가' : G <= 55e6 ? '17%' : '15%'], ['연금계좌 공제율', '5,500만원 기준', G <= 55e6 ? '15%' : '12%'], ['주택청약 공제', '7,000만원 이하', G <= 7e7 ? '가능' : '불가'], ['도서, 헬스장 30%', '7,000만원 이하', G <= 7e7 ? '가능' : '불가']], plain: 1 }, notes: ['연봉에 식대가 들어 있지 않으면 한 달 식대를 0원으로 바꾸세요.'] }; } },

    donation: { in: [G0(4e7), W('home', '고향사랑기부금', 1e5, '한 해 2,000만원까지'), W('dis', '그 가운데 특별재난지역', 0, '20만원을 넘는 몫의 공제율이 30%'), W('gen', '일반기부금(종교 말고)', 3e5, '사회복지단체, 노동조합 회비 등'), W('rel', '종교단체 기부금'), W('leg', '특례기부금', 0, '국가, 지자체, 국립대, 재난 구호금 등'), W('pol', '정치자금기부금', 0, '본인이 낸 것만')], run: v => {
      if (v.dis > v.home) return { err: '특별재난지역에 낸 돈은 고향사랑기부금보다 많을 수 없습니다.' }; const I = v.G - wageDed(v.G), h = home(v.home, v.dis), p = politic(min(v.pol, I)), d = donate({ I, used: min(v.pol, I) + min(v.home, 2e7), ...v }), sum = h + p + d.credit;
      return { big: `세액공제 ${won(sum)}`, rows: [...(v.home ? [['고향사랑', '10만원까지 100/110, 20만원까지 40%, 초과 15%', h]] : []), ...(v.pol ? [['정치자금', '10만원까지 100/110, 초과 15%', p]] : []), ...(v.leg + v.gen + v.rel ? [['특례, 일반기부금', `${won(d.a + d.b)} × 15%${d.a + d.b > 1e7 ? '(1,000만원 초과분 30%)' : ''}`, d.credit]] : [])], sum: [['세액공제', sum]], notes: [...(d.over ? [`한도를 넘은 ${won(d.over)}은 다음 해부터 10년 동안 나눠 공제할 수 있습니다.`] : []), ...(v.home ? ['고향사랑기부금 10만원을 내면 소득세 90,909원과 지방소득세 9,090원이 줄어 거의 전부 돌아옵니다.'] : []), '내야 할 소득세가 이 금액보다 적으면 남은 세금까지만 줄어듭니다.'] }; } },

    docs: { in: [C('gl', '안경이나 렌즈를 맞췄다', '1'), C('po', '산후조리원을 이용했다'), C('hear', '보청기, 휠체어, 의료기기를 샀다'), C('baby', '올해 아이가 태어나 병원비를 냈다'), C('ivf', '난임시술을 받았다'), C('dis', '가족이 장애인이거나 암 등 중증환자다'), C('aca', '취학 전 아이가 학원, 체육시설에 다녔다', '1'), C('low', '초등 1~2학년이 예체능 학원에 다녔다'), C('uni', '중고등학생 교복을 샀다'), C('abr', '자녀가 외국 학교에 다닌다'), C('rent', '월세를 냈다', '1'), C('sub', '청약저축 공제를 처음 신청한다'), C('pri', '개인에게 전세금을 빌렸다'), C('don', '종교단체나 작은 단체에 기부했다'), C('mov', '올해 회사를 옮겼다'), C('par', '부모님을 새로 올린다'), C('adult', '자녀가 2007년생이다')], run: v => {
      const D = { gl: ['시력교정용 안경, 렌즈', '안경점에서 사용자 이름과 시력교정용이 적힌 영수증', '카드로 샀으면 의료비 화면의 안경구매정보에서 등록'], po: ['산후조리원', '이용자 이름이 적힌 영수증', '조리원이 자료를 냈을 때만 조회'], hear: ['보청기, 보장구, 의료기기', '판매점 영수증. 의료기기는 처방전도', '조회되지 않는 일이 많음'], baby: ['신생아 의료비', '병원 영수증', '주민등록번호가 없을 때 낸 돈은 조회 안 됨'], ivf: ['난임시술비', '병원에서 난임시술비임을 적은 서류', '조회는 되지만 일반 의료비와 섞여 있음'], dis: ['장애인증명서', '병원의 장애인증명서나 복지카드', '암, 치매 등은 병원에 직접 요청'], aca: ['취학 전 학원비', '학원의 교육비 납입증명서', '학원이 자료를 냈을 때만 조회'], low: ['초등 1~2학년 예체능 학원비', '학원의 교육비 납입증명서', '올해 새로 생긴 공제라 빠졌는지 확인'], uni: ['교복', '교복점 영수증', '학교 공동구매와 교복 전문점 카드 결제만 조회'], abr: ['국외 교육비', '재학증명서와 납입 영수증', '조회 안 됨'], rent: ['월세', '계약서 사본, 이체 내역, 주민등록등본', '집주인에게 낸 월세는 직접 제출'], sub: ['주택청약', '가입한 은행에 무주택확인서', '1월 20일 뒤에 내면 납입증명서를 따로 제출'], pri: ['개인에게 빌린 전세금', '차용증 사본, 상환 이체 내역, 임대차계약서 사본, 등본', '조회 안 됨'], don: ['기부금', '단체의 기부금 영수증', '단체가 자료를 냈을 때만 조회'], mov: ['전 직장 급여', '전 직장의 원천징수영수증과 원천징수부', '전 직장이 신고했으면 홈택스에서도 확인'], par: ['부모님 자료', '홈택스 자료제공 동의, 가족관계증명서', '등본이 다르면 관계를 보여 주는 서류 필요'], adult: ['19세가 된 자녀 자료', '자녀가 홈택스에서 직접 자료제공 동의', '동의하지 않으면 올해부터 조회 안 됨'] };
      const L = Object.keys(D).filter(k => v[k]).map(k => D[k]); return L.length ? { big: `따로 챙길 것 ${L.length}가지`, table: { head: ['항목', '챙길 서류', '간소화 자료에서는'], rows: L, text: 1 } } : { big: '고른 항목이 없습니다', notes: ['해당하는 것을 누르면 챙길 서류가 나옵니다.'] }; } }
  };

  // ---------- 넣은 값 읽기와 결과 그리기
  const num = s => Number(String(s).replace(/[,\s원]/g, ''));
  function read(tool, raw) {
    const v = {}, E = []; for (const [id, label, type, , o = {}] of T[tool].in) { if (type === 'grp') continue;
      const s = String(raw[id] ?? '').trim(); if (type === 'sel') { v[id] = s; continue; } if (type === 'chk') { v[id] = s === '1'; continue; }
      if (o.blank && s === '') { v[id] = null; continue; } if (o.req && (s === '' || num(s) === 0)) { E.push(`${label}: 금액을 넣으세요.`); continue; }
      const n = s === '' ? (type === 'won' || o.zero ? 0 : NaN) : num(s), lo = o.min ?? 0, hi = o.max ?? 1e11, ys = o.u === '년';
      if (!Number.isFinite(n) || (type !== 'num' && !Number.isInteger(n))) E.push(`${label}: ${type === 'num' || !Number.isFinite(n) ? '숫자로' : '정수로'} 넣으세요.`); else if (n < lo || n > hi) E.push(`${label}: ${ys ? lo : n0(lo)}에서 ${ys ? hi : n0(hi)}${o.u || '원'} 사이로 넣으세요.`); v[id] = n;
    } return E.length ? { err: E.join(' ') } : v;
  }
  const amt = a => typeof a === 'number' ? won(a) : esc(a === '-0원' ? '0원' : a);
  function draw(r) {
    if (r.err) return `<p class="yearend-big yearend-bad" role="status">${esc(r.err)}</p>`; const t = r.table;
    return `<p class="yearend-big${r.bad ? ' yearend-bad' : ''}" role="status">${esc(r.big)}</p>${(r.warn || []).map(x => `<p class="yearend-warn">${esc(x)}</p>`).join('')}`
      + (r.rows ? `<table class="yearend-lines"><thead><tr><th scope="col">항목</th><th scope="col">계산</th><th scope="col">금액</th></tr></thead><tbody>${r.rows.map(([a, b, c]) => `<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td><td>${amt(c)}</td></tr>`).join('')}</tbody>${r.sum ? `<tfoot>${r.sum.map(([a, c]) => `<tr><th scope="row" colspan="2">${esc(a)}</th><td>${amt(c)}</td></tr>`).join('')}</tfoot>` : ''}</table>` : '')
      + (t ? `<table class="yearend-two${t.text ? ' yearend-text' : ''}${t.rows[0].length === 4 ? ' yearend-four' : ''}"><thead><tr>${t.head.map(h => h ? `<th scope="col">${esc(h)}</th>` : '<td></td>').join('')}</tr></thead><tbody>${t.rows.map(L => `<tr>${L.map((c, i) => i ? `<td${L.length === 4 ? ` data-h="${esc(t.head[i])}"` : ''}>${amt(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>` : '')
      + (r.notes?.length ? `<ul class="yearend-notes">${r.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
  }
  const calc = (tool, raw) => { const v = read(tool, raw); return v.err ? v : T[tool].run(v); };
  const start = tool => Object.fromEntries(T[tool].in.filter(x => x[2] !== 'grp').map(x => [x[0], x[3]]));
  return { wageDed, tax, workCredit, card, medical, kidCredit, pension, rent, politic, home, donate, guess, settle, final, pensionDed, calc, draw, start, fields: t => T[t].in, tools: Object.keys(T), esc, won, n0, man };
})();

if (typeof module !== 'undefined') module.exports = Ye;
if (typeof document !== 'undefined') for (const box of document.querySelectorAll('[data-yearend]')) {
  const out = box.querySelector('[data-yearend-out]'), bar = box.querySelector('[data-yearend-bar]'), el = [...box.querySelectorAll('input, select')];
  const go = () => { const r = Ye.calc(box.dataset.yearend, Object.fromEntries(el.map(e => [e.name, e.type === 'checkbox' ? (e.checked ? '1' : '') : e.value]))); out.innerHTML = Ye.draw(r); if (bar) bar.textContent = r.err || r.big; };
  for (const e of el) { e.addEventListener('input', go); e.addEventListener('change', go); if (e.dataset.won !== undefined) e.addEventListener('blur', () => { const n = Number(e.value.replace(/[,\s원]/g, '')); if (e.value.trim() && Number.isFinite(n)) e.value = Ye.n0(n); }); }
  go(); // 뒤로 가기로 돌아왔을 때 남은 값에 맞춘다
}
for (const b of typeof document !== 'undefined' ? document.querySelectorAll('[data-yearend-print]') : []) b.addEventListener('click', () => window.print());
