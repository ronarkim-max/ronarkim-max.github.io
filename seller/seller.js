// 온라인 판매자 도구(/seller/)의 계산과 화면. 계산 함수는 globalThis.SELLER 로 내보내 test.mjs 와 pages.mjs 가 함께 쓴다.
// 적은 값은 이 쪽 안에서만 쓰고 어디에도 보내지 않는다.
(() => {
  'use strict';
  // ---------- 수수료 (확인한 날 2026. 12. 29.)
  // 스마트스토어: 부가세를 뺀 요율(%). Npay 수수료는 2025. 10. 1. 결제분부터, 판매수수료는 2025. 6. 2.부터
  const NPAY = { micro: ['영세, 연 매출 3억원 이하', 1.77], s1: ['중소1, 3억~5억원', 2.33], s2: ['중소2, 5억~10억원', 2.48], s3: ['중소3, 10억~30억원', 2.73], gen: ['일반, 30억원 초과 또는 등급 없음', 3.3] };
  const ROUTE = { store: ['네이버 안에서 찾아온 주문', 2.73], link: ['내 마케팅 링크로 들어온 주문', 0.91] };
  // 쿠팡 판매자배송: 부가세를 뺀 요율(%). [대분류, 기본, [[예외, 요율]…]]
  const COUPANG = [
    ['가전, 디지털', 7.8, [['컴퓨터, 태블릿PC', 5], ['모니터', 4.5], ['TV, 영상가전, 빔프로젝터, 냉장고, 세탁기, 에어컨', 5.8], ['프린터, 복합기, 스캐너', 5.8], ['디지털카메라, 렌즈', 5.8], ['캠코더, 초소형 카메라', 6], ['게임', 6.8], ['마우스, 키보드, 공유기', 6.5], ['태블릿, 노트북 액세서리', 6.4]]],
    ['가구, 홈인테리어', 10.8, []], ['도서, 음반', 10.8, []],
    ['문구, 사무용품', 10.8, [['포토전용지', 7.8], ['광학용품', 8.8]]],
    ['출산, 유아', 10, [['기저귀, 분유', 6.4], ['영유아 식품', 7.8], ['영유아 물티슈', 8.2], ['기저귀 크림, 파우더', 9.8]]],
    ['스포츠, 레저', 10.8, [['스포츠 의류와 신발', 10.5], ['골프클럽, 자전거', 7.6]]],
    ['뷰티', 9.6, []],
    ['생활용품', 7.8, [['공구, 철물, 건전지, 조명, 안전용품, 수납, 청소, 욕실용품, 흡연용품', 10.8], ['살충, 방충, 환자보조용품', 10], ['성인용품', 9.6]]],
    ['식품', 10.6, [['면, 라면', 10.9], ['유아 건강식품', 7.6], ['감자, 고구마', 7.6], ['쌀, 잡곡', 5.8]]],
    ['완구, 취미', 10.8, [['RC드론', 7.8]]],
    ['자동차용품', 10, [['타이어, 휠 용품', 9.6], ['차량용 전자기기, 방향제, 탈취제, 세정제', 7.8], ['오토바이용품', 7.6], ['블랙박스, 내비게이션', 6.8]]],
    ['주방용품', 10.8, [['제면기', 7.8]]],
    ['패션 의류와 잡화', 10.5, [['순금, 골드바, 돌반지', 4]]],
    ['반려동물용품', 10.8, []],
  ];
  const SHIP = 3, USE = { fee: 55000, from: 1000000, fromTech: 5000000 };
  const VALUE = [['소매업, 음식점업, 재생용 재료수집 및 판매업', 15], ['제조업, 농업·임업 및 어업, 소화물 전문 운송업', 20], ['숙박업', 25], ['건설업, 운수 및 창고업, 정보통신업', 30], ['금융·보험 관련, 전문·과학·기술, 사업지원·임대, 부동산 관련 서비스업', 40], ['그 밖의 서비스업', 30]];
  const FREE = 48000000, SIMPLE = 104000000;

  // ---------- 셈
  /** 금액의 몇 퍼센트. 소수 셋째 자리까지의 요율을 정수로 바꿔 셈해 0.5원 근처에서 틀리지 않게 한다 */
  const pct = (won, p) => Math.round(won * Math.round(p * 10000) / 1000000);
  const plus = p => Math.round(p * 1100) / 1000; // 부가세를 더한 요율
  /** 한 개 팔 때의 부가세. rev 받은 돈, fee 수수료, buy 증빙이 있는 나머지 비용(모두 부가세를 넣은 금액) */
  const vatOne = (tax, rev, fee, buy) => tax === 'gen' ? Math.round((rev - fee - buy) / 11) : tax === 'simple' ? Math.max(0, pct(rev, 1.5) - pct(fee + buy, 0.5)) : 0;
  function settle(o, fees) {
    const rev = o.price + o.shipIn, fee = fees.reduce((a, f) => a + f[1], 0), cost = o.cost + o.shipOut + o.etc, vat = vatOne(o.tax, rev, fee, o.proof ? cost : 0), left = rev - fee - cost - vat;
    return { rev, fees, fee, paid: rev - fee, cost, vat, left, rate: o.price ? left / o.price : 0 };
  }
  const smart = o => settle(o, [['Npay 수수료', pct(o.price + o.shipIn, plus(o.npay))], ['판매수수료', pct(o.price, plus(o.sale))]]);
  function coupang(o) {
    const month = o.price * (o.count || 0), use = month >= (o.tech ? USE.fromTech : USE.from) ? Math.round(USE.fee / o.count) : 0;
    const f = [['판매 수수료', pct(o.price, plus(o.rate))]]; if (o.shipIn) f.push(['배송비 수수료', pct(o.shipIn, plus(SHIP))]); if (use) f.push(['서비스 이용료 몫', use]);
    return { ...settle(o, f), month, use };
  }
  /** 조건을 채우는 가장 낮은 판매가(10원 단위). fn(판매가) 는 settle 의 결과, want 는 남길 비율(0이면 본전).
   *  cut 은 월 이용료가 생기기 시작하는 판매가. 거기서 남는 돈이 뚝 떨어지므로 아래 구간부터 따로 찾는다 */
  function priceFor(fn, want, cut = 0, max = 100000000) {
    const ok = p => { const r = fn(p); return want ? r.left >= p * want : r.left >= 0; };
    const find = (lo, hi) => { while (lo < hi) { const m = (lo + hi) >> 1; if (ok(m * 10)) hi = m; else lo = m + 1; } return lo * 10; };
    const c = Math.ceil(cut / 10);
    if (c > 0 && c * 10 <= max && ok(c * 10 - 10)) return find(0, c - 1);
    return ok(max) ? find(c * 10 <= max ? c : 0, max / 10) : null;
  }
  const feeFrom = o => o.count ? Math.ceil((o.tech ? USE.fromTech : USE.from) / o.count) : 0;
  /** 들여온 상품의 한 개 원가. bad 는 팔 수 없는 비율(%) */
  function landed(o) { const good = Math.floor(o.qty * (100 - o.bad) / 100 + 1e-9), sum = o.buy + o.ship + o.duty; return good > 0 ? { sum, good, one: Math.round(sum / good) + o.pack, plain: Math.round(o.buy / o.qty) } : null; }
  /** 만든 상품의 한 개 원가. rows [산 값, 산 양, 한 개에 쓰는 양] */
  const made = (rows, work = 0, bad = 0) => { const L = rows.map(([a, b, c]) => a / b * c), m = L.reduce((x, y) => x + y, 0); return { each: L.map(Math.round), mat: Math.round(m), one: Math.round((m + work) / (1 - bad / 100)) }; };

  // ---------- 부가가치세 한 해 치
  // 2027. 12. 31.까지의 우대 비율과 한도(법 제46조, 2026. 12. 22. 개정 법률 제22149호). 그 뒤는 1%, 500만원
  const CARD = [1.3, 10000000];
  function vatYear({ sale, buy = 0, card = 0, value = 15, months = 12 }) {
    const [cp, cap] = CARD, bonus = Math.min(cap, pct(Math.min(card, sale), cp)), full = Math.round(sale / months * 12);
    const s1 = pct(sale * value / 100, 10), s2 = pct(buy, 0.5), s3 = Math.max(0, Math.min(bonus, s1 - s2)), free = full < FREE;
    const g1 = Math.round(sale / 11), g2 = Math.round(buy / 11), gd = g1 - g2, g3 = Math.max(0, Math.min(bonus, gd));
    return { full, free, over: full >= SIMPLE, simple: { out: s1, inn: Math.min(s2, s1), card: s3, calc: Math.max(0, s1 - s2 - s3), pay: free ? 0 : Math.max(0, s1 - s2 - s3) }, gen: { out: g1, inn: g2, card: g3, pay: gd - g3 } };
  }
  const monthsFrom = m => 13 - m; // 문을 연 달부터 12월까지. 한 달이 안 되는 끝수도 한 달로 친다

  // ---------- 날짜. 날수로 바꾸어 셈한다
  const DAY = 86400000, num = s => { const m = /^(\d{4})-(\d\d?)-(\d\d?)$/.exec(s || ''); if (!m) return null; const t = Date.UTC(+m[1], m[2] - 1, +m[3]), d = new Date(t); return d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3] ? t / DAY : null; };
  const at = n => { const d = new Date(n * DAY); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCDay()]; }, mk = (y, m, d) => Date.UTC(y, m - 1, d) / DAY;
  const ko = n => { const [y, m, d, w] = at(n); return `${y}.\u00a0${m}.\u00a0${d}.(${'일월화수목금토'[w]})`; };
  // 공휴일. 2027년은 월력요항(2026. 6. 29. 발표), 2026년은 천문연 달력자료에 노동절을 더한 것
  const HOL = { 2026: '1-1 2-16 2-17 2-18 3-1 3-2 5-1 5-5 5-24 5-25 6-3 6-6 7-17 8-15 8-17 9-24 9-25 9-26 10-3 10-5 10-9 12-25', 2027: '1-1 2-6 2-7 2-8 2-9 3-1 5-1 5-3 5-5 5-13 6-6 7-17 7-19 8-15 8-16 9-14 9-15 9-16 10-3 10-4 10-9 10-11 12-25 12-27' };
  const holi = new Set(Object.entries(HOL).flatMap(([y, s]) => s.split(' ').map(x => mk(+y, ...x.split('-').map(Number))))); for (const y of [2028, 2029]) holi.add(mk(y, 1, 1));
  const off = n => [0, 6].includes(at(n)[3]) || holi.has(n), roll = n => { while (off(n)) n++; return n; }, known = n => n >= mk(2026, 1, 1) && n <= mk(2027, 12, 31);
  const work = (n, k) => { while (k) { n++; if (!off(n)) k--; } return n; }; // 다음 날부터 k번째 영업일
  /** 문 연 날부터 셈하는 등록 기한과 첫 신고 */
  function register(open) {
    const [y, m] = at(open), last = open + 20, half = m <= 6;
    return { last, due: roll(last), gen: roll(half ? mk(y, 7, 25) : mk(y + 1, 1, 25)), simple: roll(mk(y + 1, 1, 25)), buyGen: roll(half ? mk(y, 7, 20) : mk(y + 1, 1, 20)), buySimple: roll(mk(y + 1, 1, 20)), startGen: mk(y, half ? 1 : 7, 1), start: mk(y, 1, 1) };
  }
  const closeDue = n => { const [y, m] = at(n); return mk(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 25); };
  /** 등록을 늦게 냈을 때의 가산세. 공급가액은 부가세를 뺀 금액 */
  const late = (supply, kind, within = false) => { const a = kind === 'gen' ? pct(supply, 1) : kind === 'free' ? Math.max(50000, pct(supply, 0.5)) : pct(supply, 0.5); return within ? Math.round(a / 2) : a; };
  const refund = (got, back, days = 7) => ({ last: got + days, until: roll(got + days), pay: back === null ? null : work(back, 3) });
  const lateFee = (won, days) => Math.floor(won * 15 * days / 36500);

  // ---------- 통신판매업
  const LICENSE = { big: ['서울, 광역시, 인구 50만 이상 시', 40500], city: ['그 밖의 시', 22500], gun: ['군', 12000] };

  // ---------- 반품 안내 글
  function policy(o) {
    const w = n => Number(n).toLocaleString('en-US') + '원', name = o.name || '[상호]', L = [], days = Math.max(7, o.days || 7), has = k => o.kinds.includes(k);
    const add = (h, ...p) => L.push(`■ ${h}`, ...p.filter(Boolean).map(x => `- ${x}`), '');
    L.push(`${name} 교환, 반품, 환불 안내`, '');
    add('신청할 수 있는 기간', `상품을 받은 날부터 ${days}일 안에 교환이나 반품을 신청할 수 있습니다.`, `계약 내용을 적은 서면을 상품보다 늦게 받았다면 서면을 받은 날부터 ${days}일입니다.`, '상품이 표시·광고나 계약 내용과 다르면 받은 날부터 3개월 안에, 그 사실을 안 날 또는 알 수 있었던 날부터 30일 안에 신청할 수 있습니다.');
    add('신청하는 방법', `구매한 쇼핑몰의 주문 내역에서 신청하거나 ${o.tel || '[전화번호]'}로 알려 주세요.`, `보내실 곳: ${o.addr || '[반품 받을 주소]'}`, o.courier ? `${o.courier}로 회수합니다. 다른 택배로 보내실 때는 먼저 알려 주세요.` : '');
    add('배송비', o.back ? `마음이 바뀌어 반품하실 때는 반품 배송비 ${w(o.back)}을 고객님이 부담합니다.` : '마음이 바뀌어 반품하실 때도 반품 배송비를 받지 않습니다.', o.first ? `무료로 보낸 상품을 모두 반품하실 때는 처음 보낸 배송비 ${w(o.first)}을 더해 ${w(o.back + o.first)}을 부담합니다.` : '', o.swap ? `마음이 바뀌어 교환하실 때는 왕복 배송비 ${w(o.swap)}을 고객님이 부담합니다.` : '마음이 바뀌어 교환하실 때도 배송비를 받지 않습니다.', '상품이 불량이거나 주문과 다르거나 설명과 다르면 배송비는 모두 판매자가 부담합니다.');
    add('환불', '반품한 상품을 받은 날의 다음 날부터 3영업일 안에 결제하신 방법으로 환불합니다.', '신용카드 결제는 카드사에 청구를 멈추거나 취소하도록 바로 요청합니다.', '환불이 늦어지면 늦은 기간만큼 연 15%의 지연배상금을 더해 드립니다.');
    add('교환과 반품이 어려운 경우', '고객님의 책임으로 상품이 없어지거나 훼손된 경우. 내용을 확인하려고 포장을 연 것은 괜찮습니다.', '상품을 쓰거나 일부 소비해 가치가 뚜렷하게 떨어진 경우', has('food') ? '시간이 지나 다시 팔기 어려울 만큼 가치가 떨어진 경우. 냉장식품, 냉동식품, 신선식품이 해당합니다.' : '시간이 지나 다시 팔기 어려울 만큼 가치가 뚜렷하게 떨어진 경우', has('copy') ? '복제할 수 있는 상품(음반, 소프트웨어 등)의 포장을 뜯은 경우' : '');
    if (has('wear')) add('의류와 신발', '집에서 한 번 입어 보거나 신어 보신 것만으로 반품을 거절하지 않습니다.', '밖에서 입은 흔적, 세탁, 수선, 향수나 화장품이 묻어 가치가 뚜렷하게 떨어진 상품은 반품이 어렵습니다.');
    if (has('order')) add('주문 제작 상품', '주문에 맞춰 하나씩 만들어 되팔기 어려운 상품은 제작을 시작하면 취소하거나 반품할 수 없습니다. 주문하실 때 이 사실을 따로 알리고 동의를 받습니다.', '상품이 불량이거나 주문하신 내용과 다르면 교환하거나 환불합니다.');
    if (has('digital')) add('디지털 파일', '내려받기나 이용을 시작한 디지털 파일은 단순 변심으로 환불할 수 없습니다. 구매하기 전에 맛보기를 먼저 확인해 주세요.', '파일이 열리지 않거나 설명과 다르면 환불합니다.', '디지털 파일의 환불은 환불을 신청하신 날의 다음 날부터 3영업일 안에 합니다.');
    add('해결되지 않을 때', '소비자상담센터(국번 없이 1372)에서 상담을 받으실 수 있습니다.');
    return L.join('\n').trim();
  }

  const S = globalThis.SELLER = { NPAY, ROUTE, COUPANG, SHIP, USE, VALUE, FREE, SIMPLE, CARD, LICENSE, pct, plus, smart, coupang, priceFor, feeFrom, landed, made, vatYear, monthsFrom, num, mk, ko, roll, work, known, register, closeDue, late, refund, lateFee, policy };
  if (typeof document === 'undefined') return;

  // ---------- 화면
  const $ = (s, e = document) => e.querySelector(s), won = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('en-US') + '원', rate = x => (x < 0 ? '−' : '') + (Math.round(Math.abs(x) * 1000) / 10) + '%';
  const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k); return e; };
  const big = t => el('p', 'seller-big', t), note = t => el('p', 'seller-note', t);
  /** 정산서처럼 줄을 늘어놓는다. [이름, 값, 모양] 모양: sum 합계, sub 덧붙인 줄 */
  const bill = (rows, cap) => { const t = el('table', 'seller-bill'); if (cap) t.append(el('caption', '', cap)); const b = t.createTBody(); for (const [a, v, k] of rows) { const r = b.insertRow(); if (k) r.className = 'seller-' + k; const h = el('th', '', a); h.scope = 'row'; r.append(h, el('td', '', v)); } return t; };
  const grid = (head, rows) => { const t = el('table', 'seller-grid'), h = t.createTHead().insertRow(), b = t.createTBody(); for (const x of head) { const c = el('th', '', x); c.scope = 'col'; h.append(c); } for (const r of rows) { const tr = b.insertRow(); r.forEach((x, i) => { const c = el(i ? 'td' : 'th', '', x); if (!i) c.scope = 'row'; tr.append(c); }); } return t; };
  const BAD = {};
  function wire(kind, f) {
    const box = $(`[data-seller="${kind}"]`); if (!box) return; const out = $('output', box), first = [...out.childNodes];
    const v = id => $('#' + id, box).value.trim();
    /** 빈 칸은 0으로 본다. 글자가 섞이거나 0보다 작거나 너무 크면 멈춘다 */
    const n = (id, max = 1e10) => { const s = v(id).replace(/[,\s원%개]/g, ''); if (!s) return 0; const x = Number(s); if (!(x >= 0) || x > max) { $('#' + id, box).setAttribute('aria-invalid', 'true'); throw BAD; } return x; };
    const run = () => { for (const i of box.querySelectorAll('[aria-invalid]')) i.removeAttribute('aria-invalid'); let r; try { r = f({ box, v, n, on: id => $('#' + id, box).checked }); } catch (e) { if (e !== BAD) throw e; r = [note('붉은 칸을 0 이상의 숫자로 고쳐 주세요. 너무 큰 숫자도 셈하지 않습니다.')]; } out.replaceChildren(...(r || first)); };
    box.addEventListener('input', run); box.addEventListener('change', run); run();
  }
  const common = ({ v, n, on }) => ({ price: Math.round(n('p')), shipIn: Math.round(n('si')), cost: Math.round(n('c')), shipOut: Math.round(n('so')), etc: Math.round(n('e')), tax: v('t'), proof: on('pf') });
  function show(o, r, fn, extra = [], cut = 0) {
    const base = priceFor(p => fn({ ...o, price: p }), 0, cut), up = priceFor(p => fn({ ...o, price: p }), 0.3, cut);
    return [big(r.left < 0 ? `한 개 팔면 ${won(-r.left)} 손해입니다` : `한 개 팔면 ${won(r.left)} 남습니다`),
      bill([['상품값', won(o.price)], ...(o.shipIn ? [['고객이 낸 배송비', won(o.shipIn)]] : []), ...r.fees.map(([a, b]) => [a, won(-b)]), ['정산받는 돈', won(r.paid), 'sum'], ['상품 원가', won(-o.cost)], ['택배비', won(-o.shipOut)], ['포장비, 광고비 등', won(-o.etc)], ...(o.tax === 'none' ? [] : [[r.vat < 0 ? '돌려받는 부가세' : '낼 부가세', won(-r.vat)]]), ['남는 돈', won(r.left), 'sum'], ...(r.rate < -1 ? [] : [['상품값에서 남는 비율', rate(r.rate), 'sub']])]),
      bill([['본전이 되는 상품값', base === null ? '없음' : won(base)], ['30%가 남는 상품값', up === null ? '이 조건으로는 없음' : won(up)]], '다른 값은 그대로 두고 상품값만 바꾸면'), ...extra];
  }
  wire('smart', k => { const o = { ...common(k), npay: NPAY[k.v('g')][1], sale: ROUTE[k.v('r')][1] }; return o.price ? show(o, smart(o), smart) : null; });
  const cat = $('#cat'), sub = $('#sub');
  if (cat) { const fill = () => { const [, b, L] = COUPANG[cat.value]; sub.replaceChildren(...[['해당 없음', b], ...L].map(([t, r]) => { const x = el('option', '', `${t} ${r}%`); x.value = r; return x; })); }; cat.addEventListener('input', fill); fill(); }
  wire('coupang', k => {
    const o = { ...common(k), rate: Number(k.v('sub')), count: Math.floor(k.n('m')), tech: k.v('cat') === '0' }; if (!o.price) return null; const r = coupang(o), from = o.tech ? USE.fromTech : USE.from;
    return show(o, r, coupang, o.count ? [note(r.use ? `한 달 매출이 ${won(r.month)}이라 서비스 이용료 ${won(USE.fee)}을 ${o.count.toLocaleString('en-US')}개로 나누어 넣었습니다.` : `한 달 매출이 ${won(r.month)}으로 ${won(from)}보다 적어 서비스 이용료를 넣지 않았습니다.`)] : [], feeFrom(o));
  });
  function prices(cost, shipOut, want) {
    const o = { shipIn: 0, cost, shipOut, etc: 0, tax: 'none', proof: false }, a = priceFor(p => smart({ ...o, price: p, npay: 1.77, sale: 2.73 }), want / 100), b = priceFor(p => smart({ ...o, price: p, npay: 3.3, sale: 2.73 }), want / 100), c = priceFor(p => coupang({ ...o, price: p, rate: 10.8 }), want / 100), f = x => x === null ? '없음' : won(x);
    return grid(['파는 곳', `${want}% 남는 값`], [['스마트스토어, 영세', f(a)], ['스마트스토어, 등급 없음', f(b)], ['쿠팡, 수수료 10.8%', f(c)]]);
  }
  wire('landed', k => {
    const o = { buy: k.n('lb'), qty: Math.floor(k.n('lq')), ship: k.n('ls'), duty: k.n('ld'), bad: k.n('lx', 99), pack: k.n('lp') }; if (!o.buy || !o.qty) return null; const r = landed(o); if (!r) return [note('팔 수 있는 개수가 0개입니다. 수량과 불량률을 확인해 주세요.')];
    return [big(`한 개 원가는 ${won(r.one)}입니다`), bill([['들어간 돈 모두', won(r.sum)], ['팔 수 있는 개수', r.good.toLocaleString('en-US') + '개'], ['포장재', won(o.pack)], ['물건값만 나눈 값', won(r.plain)], ['실제 원가와의 차이', won(r.one - r.plain), 'sum']]), prices(r.one, k.n('lo'), k.n('lw', 80))];
  });
  wire('made', k => {
    const rows = [], names = [], half = []; for (let i = 1; i <= 5; i++) { const a = k.n('a' + i), b = k.n('b' + i), c = k.n('u' + i); if (a && b && c) { rows.push([a, b, c]); names.push(k.v('n' + i) || `재료 ${i}`); } else if (k.v('a' + i) || k.v('b' + i) || k.v('u' + i)) half.push(i); } const skip = half.length ? [note(`재료 ${half.join(', ')}은 산 값, 산 양, 쓰는 양이 모두 0보다 커야 넣습니다. 지금은 빼고 셈했습니다.`)] : []; if (!rows.length) return half.length ? skip : null;
    const work = k.n('mw') / 60 * k.n('mh'), r = made(rows, work, k.n('mx', 99)); return [big(`한 개 원가는 ${won(r.one)}입니다`), bill([...names.map((x, i) => [x, won(r.each[i])]), ['재료비', won(r.mat), 'sum'], ['내 품삯', won(work)], ['불량까지 넣은 한 개 원가', won(r.one), 'sum']]), ...skip];
  });
  wire('vat', k => {
    const m = Number(k.v('vm')), o = { sale: k.n('vs', 1e11), buy: k.n('vb', 1e11), card: k.n('vc', 1e11), value: VALUE[k.v('vv')][1], months: monthsFrom(m) }; if (!o.sale) return null; const r = vatYear(o), d = r.gen.pay - r.simple.pay;
    const t = grid(['', '간이과세자', '일반과세자'], [['매출에 붙는 세금', won(r.simple.out), won(r.gen.out)], ['매입으로 빼는 세금', won(-r.simple.inn), won(-r.gen.inn)], ['카드 매출 공제', won(-r.simple.card), won(-r.gen.card)], ['내야 할 부가세', won(r.simple.pay), r.gen.pay < 0 ? `${won(-r.gen.pay)} 환급` : won(r.gen.pay)]]); t.classList.add('seller-last');
    const L = [big(d > 0 ? `간이과세자가 ${won(d)} 덜 냅니다` : d < 0 ? `일반과세자가 ${won(-d)} 유리합니다` : '두 유형의 세금이 같습니다'), t];
    if (m > 1) L.push(note(`${m}월에 시작했으니 ${o.months}달 매출을 12달로 바꾸어 ${won(r.full)}으로 기준을 봅니다.`));
    if (r.free) L.push(note(`한 해로 친 매출이 4,800만원보다 적어 간이과세자는 낼 세금이 없습니다. 면제가 없다면 ${won(r.simple.calc)}입니다. 신고는 그래도 합니다.`)); if (r.over) L.push(note('한 해로 친 매출이 1억400만원 이상입니다. 다음 해 7월 1일부터 일반과세자로 바뀝니다.')); if (r.gen.pay < 0) L.push(note('간이과세자는 매입이 많아도 부가세를 돌려받지 못합니다.')); return L;
  });
  wire('open', k => {
    const d = num(k.v('od')); if (d === null) return null; if (!known(d)) return [note('2026년과 2027년 날짜만 셈합니다.')]; const r = register(d), t = k.v('ot'), g = t === 'gen', due = g ? r.gen : r.simple, bs = g ? r.startGen : r.start, bu = g ? r.buyGen : r.buySimple;
    return [big(`${ko(r.due)}까지 신청합니다`), bill([['문 연 날', ko(d)], ['다음 날부터 20일째', ko(r.last)], ...(r.due !== r.last ? [['쉬는 날이라 밀린 기한', ko(r.due)]] : []), ['첫 부가세 신고 기한', ko(due)], ['등록 전 매입 공제를 받는 신청 기한', ko(bu), 'sum']]), note(`${ko(bu)}까지 신청하면 ${at(bs)[0]}.\u00a0${at(bs)[1]}.\u00a01.부터 산 물건의 ${g ? '부가세도 뺄 수 있습니다' : '매입도 공제받을 수 있습니다(산 값의 0.5%)'}.`), note('국세청이 임시공휴일이나 신고 기간 연장을 알리면 날짜가 달라집니다.')];
  });
  wire('late', k => { const s = k.n('ls1', 1e11); if (!s) return null; const t = k.v('lk'), sup = t === 'gen' ? s / 1.1 : s, m = k.on('lm'); return [big(`가산세는 ${won(late(sup, t, m))}입니다`), ...(m ? [note(`기한이 지난 뒤 1개월 안에 신청해 ${won(late(sup, t))}의 절반을 깎은 금액입니다.`)] : []), note(t === 'gen' ? `부가세를 뺀 공급가액 ${won(sup)}의 1%입니다.` : t === 'free' ? '매출의 0.5%와 5만원 가운데 큰 금액입니다.' : '매출의 0.5%입니다.')]; });
  wire('close', k => { const d = num(k.v('cd')); if (d === null) return null; if (!known(d)) return [note('2026년과 2027년 날짜만 셈합니다.')]; const n = closeDue(d), r = roll(n); return [big(`${ko(r)}까지 부가세를 신고합니다`), ...(r !== n ? [note(`25일이 쉬는 날이라 다음 평일로 밀렸습니다.`)] : [])]; });
  wire('report', k => {
    const t = k.v('rt'), few = k.v('rc') === 'few', [, w] = LICENSE[k.v('rl')], ex = t === 'simple' || few;
    return [big(ex ? '신고 면제에 들 수 있습니다' : '통신판매업 신고를 합니다'), bill([['면제에 드는 까닭', t === 'simple' ? '간이과세자' : few ? '지난해 거래 50회 미만' : '없음'], [ex ? '신고한다면 내는 등록면허세' : '신고할 때 내는 등록면허세', won(w)], ['그 뒤 해마다 1월', won(w)]]), note(ex ? '시군구청에 면제인지 먼저 확인하세요. 면제여도 신고할 수 있고, 파는 곳에서 신고번호를 요구하면 신고가 필요합니다. 등록면허세는 신고할 때만 냅니다.' : '신고증을 받기 전에 등록면허세를 냅니다. 12월에 신고하면 다음 달에 새해 몫이 또 나올 수 있습니다.')];
  });
  wire('refund', k => {
    const g = num(k.v('fg')), b = num(k.v('fb')); if (g === null) return null; if (!known(g) || (b !== null && !known(b))) return [note('2026년과 2027년 날짜만 셈합니다.')]; if (b !== null && b < g) return [note('반품이 도착한 날이 상품을 받은 날보다 앞섭니다.')]; const r = refund(g, b);
    return [big(r.pay === null ? `${ko(r.until)}까지 반품을 신청할 수 있습니다` : `${ko(r.pay)}까지 환불합니다`), bill([['고객이 받은 날', ko(g)], ['단순 변심으로 신청하는 마지막 날', ko(r.until)], ...(r.pay === null ? [] : [['반품이 도착한 날', ko(b)], ['환불 기한, 3영업일', ko(r.pay), 'sum']])])];
  });
  wire('policy', k => {
    const kinds = [...k.box.querySelectorAll('[data-kind]')].filter(x => x.checked).map(x => x.dataset.kind), text = policy({ name: k.v('pn'), tel: k.v('pt'), addr: k.v('pa'), courier: k.v('pc'), days: Math.floor(k.n('pd', 365)), back: k.n('pb'), swap: k.n('ps'), first: k.on('pw') ? k.n('pf1') : 0, kinds });
    const pre = el('pre', 'seller-text', text), say = el('span', 'seller-say'), b = el('button', 'seller-btn', '글 복사'); b.type = 'button'; say.setAttribute('role', 'status');
    b.addEventListener('click', async () => { let ok = true; try { await navigator.clipboard.writeText(text); } catch { const s = getSelection(), r = document.createRange(); r.selectNodeContents(pre); s.removeAllRanges(); s.addRange(r); try { ok = document.execCommand('copy'); } catch { ok = false; } } say.textContent = ok ? '복사했습니다' : '글을 골라 두었습니다. Ctrl+C를 누르세요'; });
    return [el('p', 'seller-act', b, say), ...(k.n('pd', 365) < 7 ? [note('반품 기간은 7일보다 짧게 정할 수 없어 7일로 넣었습니다.')] : []), pre];
  });
})();
