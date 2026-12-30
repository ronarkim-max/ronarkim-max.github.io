// 차용증 묶음의 계산과 종이. 적은 내용은 이 화면 안에서만 쓰고 저장하거나 보내지 않는다.
const Iou = (() => {
  const CAP = 20, FAIR = 4.6, DAY = 864e5;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), n0 = n => Number(n).toLocaleString('en-US'), won = n => n0(n) + '원';
  const MAX = 1e13, strip = s => String(s ?? '').replace(/[,\s원%]|개월|달/g, ''), ok = s => { const n = Number(strip(s)); return Number.isFinite(n) && n >= 0 && n <= MAX; };
  const num = s => ok(s) ? Number(strip(s)) : 0, int = s => Math.floor(num(s)), bad = s => strip(s) !== '' && !ok(s);
  const r2 = x => Math.round((x + 1e-9) * 100) / 100, fl = x => Math.floor(x + 1e-6);

  // ---------- 날짜. 하루를 수 하나로 센다
  const day = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); if (!m) return null; const t = Date.UTC(+m[1], m[2] - 1, +m[3]), d = new Date(t); return d.getUTCMonth() === m[2] - 1 && +m[1] >= 1900 ? t / DAY : null; };
  const parts = n => { const d = new Date(n * DAY); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; }, ymd = (y, m, d) => Date.UTC(y, m - 1, d) / DAY, last = (y, m) => ymd(y, m + 1, 0);
  const kd = n => { if (n === null || n === undefined) return ''; const [y, m, d] = parts(n); return `${y}년 ${m}월 ${d}일`; }, sd = n => parts(n).join('. ') + '.', wd = n => '일월화수목금토'[(n + 4) % 7];
  /** 다달이 돌아오는 날. 31일처럼 없는 날은 그 달의 마지막 날 */
  const addM = (n, k) => { const [y, m, d] = parts(n); return Math.min(ymd(y, m + k, d), last(y, m + k)); };
  /** 민법 제157조와 제160조: 첫날은 빼고, 끝나는 달의 같은 날 앞날에 끝난다. 같은 날이 없으면 그 달 마지막 날 */
  const termEnd = (from, months) => { const s = from + 1, [y, m, d] = parts(s), e = last(y, m + months); return d > parts(e)[2] ? e : ymd(y, m + months, d) - 1; };

  // ---------- 금액을 한글로
  const han = n => { n = int(n); if (!n) return ''; const D = '영일이삼사오육칠팔구', U = ['', '십', '백', '천'], G = ['', '만', '억', '조', '경'], L = []; for (let g = 0; n > 0; g++, n = Math.floor(n / 1e4)) { const k = n % 1e4; if (k) L.unshift([...String(k)].reverse().map((c, i) => c === '0' ? '' : D[c] + U[i]).reverse().join('') + G[g]); } return L.join(' '); };

  // ---------- 이자와 상환표
  /** kind: equal 원금과 이자를 더해 같은 금액, prin 원금을 똑같이, once 이자는 달마다 원금은 끝에, end 이자까지 끝에 한꺼번에 */
  function plan({ p, rate, n, kind, first }) {
    p = int(p); n = int(n); const i = num(rate) / 1200, rows = []; if (!p || !n || n > 600) return { rows, pay: 0, int: 0, sum: 0 };
    const m = kind === 'equal' ? Math.round(i ? p * i / (1 - (1 + i) ** -n) : p / n) : 0, a = Math.floor(p / n); let left = p, tot = 0;
    for (let k = 1; k <= n; k++) { const end = k === n; let it = kind === 'end' ? (end ? Math.round(p * i * n) : 0) : Math.round(left * i), pr = end ? left : kind === 'equal' ? Math.min(left, Math.max(0, m - it)) : kind === 'prin' ? a : 0; left -= pr; tot += it; if (kind === 'end' && !end) continue; rows.push({ k, d: first === null || first === undefined ? null : addM(first, k - 1), pr, it, pay: pr + it, left }); }
    return { rows, pay: rows[0].pay, int: tot, sum: p + tot };
  }
  /** 이자제한법 제2조부터 제4조. p 적힌 원금, pre 미리 뗀 이자와 수수료, later 나중에 줄 이자, days 빌리는 날수 */
  function limit({ p, pre, later, days }) {
    p = int(p); pre = int(pre); later = int(later); const got = p - pre; if (got <= 0 || !(days > 0)) return null;
    const cap = fl(got * CAP / 100 * days / 365), all = pre + later, over = Math.max(0, all - cap);
    return { got, cap, all, over, rate: r2(all / got * 365 / days * 100), sum: p + later, max: p + later - over };
  }
  /** 민법 제479조: 이자, 원금 차례로 채운다 */
  const fill = (amt, owed, before) => { amt = int(amt); owed = int(owed); before = int(before); const it = Math.min(amt, owed), pr = Math.min(amt - it, before); return { it, pr, left: before - pr, owe: owed - it, over: amt - it - pr }; };
  /** 공증인 수수료 규칙 제2조와 제20조 */
  const fee = v => { v = int(v); if (!v) return { deed: 0, cert: 0 }; const deed = v <= 2e6 ? 11000 : v <= 5e6 ? 22000 : v <= 1e7 ? 33000 : v <= 1.5e7 ? 44000 : Math.min(3e6, 44000 + fl((v - 1.5e7) * 3 / 2000)); return { deed, cert: Math.min(5e5, fl(deed / 2)) }; };
  const late = (p, rate, from, to) => from === null || to === null || to <= from ? { d: 0, w: 0 } : { d: to - from, w: fl(int(p) * num(rate) / 100 * (to - from) / 365) };
  function lapse(v) {
    const Y = { c: 10, s: 5, i: 3 }[v.kind] || 10, from = day(v.none ? v.lent : v.due); if (from === null) return null; const end0 = termEnd(from, Y * 12); let end = end0, base = from, y = Y, why = '', bad = '';
    const e = day(v.ev), use = v.act === 'ok' ? '빚을 인정한 날' : v.act === 'judge' ? '판결 등이 확정된 날' : '';
    if (use && e !== null) { if (e < from) bad = 'before'; else if (e > end0 && v.act === 'ok') bad = 'after'; else { base = e; y = v.act === 'judge' ? 10 : Y; end = termEnd(e, y * 12); why = use; } }
    const s = day(v.sent), six = s === null ? null : s > end ? 'late' : termEnd(s, 6); return { Y, y, from, base, end0, end, why, bad, six, sent: s };
  }

  // ---------- 종이에 쓰는 부품
  const ln = w => `<i class="iou-ln iou-ln${w}"></i>`, kit = v => {
    const B = v.blank, has = x => !B && String(x ?? '').trim() !== '', g = (x, w = 2) => has(x) ? `<b>${esc(String(x).trim())}</b>` : ln(w), dt = x => !B && day(x) !== null ? `<b>${kd(day(x))}</b>` : `${ln(1)}년 ${ln(1)}월 ${ln(1)}일`, mo = x => !B && int(x) ? `<b>${won(int(x))}</b>` : `${ln(2)}원`;
    return { B, has, g, dt, mo, ck: (on, t) => `<span class="iou-ck">${!B && on ? '■' : '□'} ${t}</span>` };
  };
  const row = (t, h) => `<tr><th scope="row">${t}</th><td>${h}</td></tr>`, doc = L => `<table class="iou-doc"><tbody>${L.filter(Boolean).map(([t, h]) => row(t, h)).join('')}</tbody></table>`, ttl = (t, s) => `<h2 class="iou-ttl">${t}${s ? `<small>${s}</small>` : ''}</h2>`;
  const who = (k, L) => `<table class="iou-who"><thead><tr><th scope="col"></th>${L.map(x => `<th scope="col">${x[0]}</th>`).join('')}</tr></thead><tbody>${['이름', '생년월일', '주소', '전화'].map((t, i) => `<tr><th scope="row">${t}</th>${L.map(x => `<td>${x[i + 1] === undefined ? '' : k.g(x[i + 1], 0)}</td>`).join('')}</tr>`).join('')}<tr class="iou-sg"><th scope="row">서명 또는 도장</th>${L.map(() => '<td></td>').join('')}</tr></tbody></table>`;
  const cash = (k, x) => k.has(x) && int(x) ? `<b>금 ${han(x)} 원정 (${won(int(x))})</b>` : `금 ${ln(3)}원정 (${ln(2)}원)`;
  const HOW = { equal: '원금과 이자를 더해 매달 같은 금액', prin: '원금을 똑같이 나누고 그달 이자를 더한 금액', once: '이자는 매달 주고 원금은 마지막 날 한 번에', end: '원금과 이자를 마지막 날 한꺼번에' };
  const table = (P, extra) => `<table class="iou-sch${extra ? ' iou-rec' : ''}"><thead><tr><th scope="col">회</th><th scope="col">갚는 날</th>${extra ? '<th scope="col">약속한 금액</th><th scope="col">보낸 날</th><th scope="col">보낸 금액</th><th scope="col">받은 사람 확인</th>' : '<th scope="col">원금</th><th scope="col">이자</th><th scope="col">내는 돈</th><th scope="col">남은 원금</th>'}</tr></thead><tbody>${P.rows.map(r => `<tr><td>${r.k}</td><td>${r.d === null ? '' : sd(r.d)}</td>${extra ? `<td>${n0(r.pay)}</td><td></td><td></td><td></td>` : [r.pr, r.it, r.pay, r.left].map(x => `<td>${n0(x)}</td>`).join('')}</tr>`).join('')}</tbody>${extra ? '' : `<tfoot><tr><th scope="row" colspan="2">모두</th><td>${n0(P.sum - P.int)}</td><td>${n0(P.int)}</td><td>${n0(P.sum)}</td><td></td></tr></tfoot>`}</table>`;

  // ---------- 쪽마다 하나씩: 넣는 칸, 처음 값, 종이, 알림
  const NAME = [['lender', '빌려준 사람 이름', 'text'], ['borrower', '빌린 사람 이름', 'text']], T = {};
  T.make = {
    groups: [
      ['빌리는 돈', [['p', '빌리는 돈', 'won'], ['lent', '돈을 주는 날', 'date'], ['by', '주는 방법', 'sel', [['계좌', '계좌로 보냄'], ['현금', '현금으로 줌']]], ['rate', '이자(1년에 몇 %)', 'pct', '', '이자를 받지 않으면 0. 한도는 연 20%']]],
      ['갚는 방법', [['kind', '갚는 방법', 'sel', [['end', '정한 날에 이자까지 한꺼번에'], ['once', '정한 날에 원금을, 이자는 매달'], ['equal', '매달 같은 금액으로 나누어'], ['prin', '원금을 똑같이 나누어, 이자는 따로'], ['open', '갚는 날을 정하지 않음']], '', 1], ['due', '원금을 한 번에 갚는 날', 'date', '', '', 1], ['first', '매달 내면 첫 번째 날', 'date'], ['n', '나누어 갚으면 몇 달', 'cnt', '달'], ['bank', '돈을 받을 계좌', 'text', '', '은행, 계좌번호, 예금주', 1]]],
      ['늦었을 때', [['over', '늦은 이자(1년에 %)', 'pct', '', '비워 두면 위 이자와 같고, 5%보다 낮으면 5%'], ['skip', '한꺼번에 갚는 조건', 'sel', [['0', '정하지 않음'], ['2', '2번 밀리면'], ['3', '3번 밀리면']]], ['etc', '더 정할 내용', 'area', '', '', 1]]],
      ['사람', [...NAME, ['lborn', '빌려준 사람 생년월일', 'text'], ['bborn', '빌린 사람 생년월일', 'text'], ['laddr', '빌려준 사람 주소', 'text'], ['baddr', '빌린 사람 주소', 'text'], ['ltel', '빌려준 사람 전화', 'tel'], ['btel', '빌린 사람 전화', 'tel'], ['sign', '차용증 쓰는 날', 'date'], ['att', '갚을 날짜 표', 'chk', '뒤에 붙이기']]],
      ['연대보증', [['guar', '연대보증인 칸', 'chk', '넣기'], ['gmax', '보증 최고액', 'won', '', '원금, 이자, 늦은 이자를 합한 한도. 비우면 손으로 적습니다', 1], ['gend', '보증 기간이 끝나는 날', 'date', '', '비워 두면 손으로 적습니다. 정하지 않으면 3년', 1]]],
    ],
    first: { by: '계좌', kind: 'end', skip: '0', n: '12', rate: '' },
    paper(v) {
      const k = kit(v), { B } = k, r = num(v.rate), zero = k.has(v.rate) && r === 0, f = day(v.first), n = int(v.n), P = plan({ p: v.p, rate: v.rate, n, kind: v.kind, first: f }), d = f === null ? '' : parts(f)[2], split = v.kind === 'equal' || v.kind === 'prin', end = f === null || !n ? null : addM(f, n - 1);
      const dd = d ? `<b>${d}일</b>${d > 28 ? '(그 날이 없는 달은 말일)' : ''}` : `${ln(1)}일`, nn = !B && n ? `<b>${n}번</b>` : `${ln(1)}번`, ends = !B && end !== null ? `<b>${kd(end)}</b>` : `${ln(1)}년 ${ln(1)}월 ${ln(1)}일`;
      const way = B ? `□ ${ends}에 한 번에 갚음<br>□ ${k.dt('')}부터 매달 ${ln(1)}일에 ${ln(1)}번 나누어 갚음(한 번에 ${ln(2)}원)` : v.kind === 'open' ? '갚는 날을 정하지 않음. 채권자가 기간을 두고 돌려 달라고 알리면 그 기간 안에 갚는다' : split ? `${k.dt(v.first)}부터 매달 ${dd}에 ${nn} 나누어 갚음. 마지막은 ${ends}<br>${v.kind === 'equal' ? `한 번에 ${P.rows.length ? `<b>${won(P.pay)}</b>${P.rows.at(-1).pay !== P.pay ? `(마지막은 ${won(P.rows.at(-1).pay)})` : ''}` : `${ln(2)}원`}` : `원금 ${P.rows.length ? `<b>${won(P.rows[0].pr)}</b>씩${P.rows.at(-1).pr !== P.rows[0].pr ? `(마지막은 ${won(P.rows.at(-1).pr)})` : ''}` : `${ln(2)}원씩`}${zero ? '' : '에 그달의 이자를 더한 금액'}`}` : `${k.dt(v.due)}에 원금을 한 번에 갚음`;
      const it = zero ? '이자를 받지 않음' : B ? `□ 이자 없음<br>□ 1년에 ${ln(1)}%, ${ln(2)}에 줌` : `1년에 ${k.has(v.rate) ? `<b>${esc(r)}%</b>` : `${ln(1)}%`}. ${v.kind === 'once' ? `${k.dt(v.first)}부터 매달 ${dd}에 줌` : v.kind === 'end' ? '원금을 갚는 날 한꺼번에 줌' : v.kind === 'open' ? '원금을 갚을 때 함께 줌' : '나누어 갚는 돈에 들어 있거나 함께 줌'}`;
      const ov = k.has(v.over) ? `<b>${esc(num(v.over))}%</b>` : B || !k.has(v.rate) ? `${ln(1)}%` : `<b>${esc(Math.max(r, 5))}%</b>`;
      const att = !B && v.att && P.rows.length && split, G = v.guar;
      return `${ttl('차용증')}<p class="iou-sum">${cash(k, v.p)}</p>
<p>채무자는 채권자에게서 위 금액을 ${k.dt(v.lent)}에 빌렸으며, 아래 내용대로 갚기로 한다.</p>
${doc([['돈을 준 방법', `${k.ck(v.by === '계좌', '계좌로 보냄')} ${k.ck(v.by === '현금', '현금으로 줌')}`], ['이자', it], ['갚는 날', way], ['받을 계좌', k.g(v.bank, 3)], ['늦었을 때', `갚기로 한 날의 다음 날부터 늦은 금액에 1년 ${ov}의 이자를 더해 준다`], B || (+v.skip && (split || v.kind === 'once')) ? ['한꺼번에 갚는 때', `나누어 내는 돈이나 이자를 ${B ? `${ln(1)}번` : `<b>${esc(v.skip)}번</b>`} 이상 밀리면 채권자는 남은 돈을 한꺼번에 갚으라고 할 수 있다`] : 0, ['먼저 갚을 때', '채무자는 약속한 날보다 먼저 갚을 수 있고, 이자는 갚은 날까지만 셈한다'], ['영수증과 이 문서', '채권자는 돈을 받을 때마다 영수증을 주고, 모두 받으면 이 차용증을 채무자에게 돌려준다'], B || k.has(v.etc) ? ['더 정한 내용', B ? '<br><br>' : `<b>${esc(v.etc).replace(/\n/g, '<br>')}</b>`] : 0, G ? ['연대보증', `연대보증인은 원금 ${B ? `${ln(2)}원` : k.mo(v.p)}과 그 이자, 늦은 이자를 채무자와 함께 갚을 책임을 진다. 보증채무의 최고액은 ${!B && int(v.gmax) ? `<b>${won(int(v.gmax))}</b>` : `금 ${ln(2)}원`}이고, 보증 기간은 ${k.dt(v.gend)}까지이다`] : 0])}
<p class="iou-date">${k.dt(v.sign)}</p>
${who(k, [['채권자(빌려준 사람)', v.lender, v.lborn, v.laddr, v.ltel], ['채무자(빌린 사람)', v.borrower, v.bborn, v.baddr, v.btel], ...(G ? [['연대보증인']] : [])])}
<p class="iou-foot">두 부를 만들어 채권자와 채무자가 한 부씩 가진다.</p>${att ? `<div class="iou-brk">${ttl('갚을 날짜 표', `${HOW[v.kind]}, 1년 ${r}%`)}${table(P)}</div>` : ''}`;
    },
    say(v) {
      const L = [], r = num(v.rate), p = int(v.p), a = day(v.lent), f = day(v.first), P = plan({ p, rate: r, n: v.n, kind: v.kind, first: f }), u = day(v.due), split = v.kind === 'equal' || v.kind === 'prin', lump = v.kind === 'end' || v.kind === 'once';
      if (r > CAP) L.push([1, `이자가 연 ${r}%입니다. 이자제한법 한도인 연 20%를 넘는 부분은 무효이고, 넘겨 받으면 처벌될 수 있습니다.`]);
      if (num(v.over) > CAP) L.push([1, `늦은 이자가 연 ${num(v.over)}%입니다. 정한 금액이 지나치면 법원이 줄일 수 있습니다(이자제한법 제6조). 20% 이하로 낮추는 편이 안전합니다.`]);
      if (p && !String(v.rate).trim()) L.push([1, '이자 칸이 비어 있습니다. 받지 않으면 0을 넣어 이자가 없다고 적어 두세요.']);
      if (a !== null && f !== null && f <= a && v.kind !== 'end' && v.kind !== 'open') L.push([1, '매달 내는 첫 번째 날은 돈을 주는 날보다 뒤여야 합니다.']);
      if (lump && a !== null && u !== null && u <= a) L.push([1, '원금을 갚는 날은 돈을 주는 날보다 뒤여야 합니다.']);
      if (a !== null && f !== null && f > a && split && f !== addM(a, 1)) L.push([0, '돈을 준 날부터 첫 번째 갚는 날까지가 꼭 한 달이 아닙니다. 첫 이자도 한 달 치로 셈했습니다.']);
      if (split && int(v.n) > 600) L.push([1, '기간은 600달까지 넣을 수 있습니다.']);
      if (v.kind === 'open') L.push([0, '갚는 날을 정하지 않으면 채권자가 기간을 두고 돌려 달라고 알려야 합니다(민법 제603조). 되도록 날짜를 정하세요.']);
      else if (v.kind === 'end' && p && a !== null && u !== null && u > a) { const c = late(p, r, a, u); L.push([0, `${n0(c.d)}일 치 이자는 ${won(c.w)}, 그날 갚는 돈은 모두 ${won(p + c.w)}입니다.`]); }
      else if (v.kind === 'once' && p && r) L.push([0, `매달 주는 이자는 ${won(Math.round(p * r / 1200))}입니다.`]);
      else if (split && P.rows.length) L.push([0, `${HOW[v.kind]}으로 갚으면 이자는 모두 ${won(P.int)}, 갚는 돈은 모두 ${won(P.sum)}입니다.`]);
      if (v.kind === 'once' && f !== null && u !== null && f > u) L.push([1, '매달 이자를 주는 첫 번째 날이 원금을 갚는 날보다 뒤입니다.']);
      if (v.guar && !int(v.gmax)) L.push([1, '보증 최고액이 비어 있습니다. 개인이 서는 보증은 최고액을 종이에 적어야 합니다(보증인 보호를 위한 특별법 제4조). 인쇄한 뒤 손으로라도 적으세요.']);
      if (v.guar && int(v.gmax) && int(v.gmax) < p) L.push([0, '보증 최고액이 빌리는 돈보다 적습니다. 보증인은 적은 금액까지만 책임집니다.']);
      if (v.guar && day(v.gend) === null) L.push([0, '보증 기간을 정하지 않으면 3년으로 봅니다(보증인 보호를 위한 특별법 제7조). 갚는 날이 3년 뒤라면 날짜를 적으세요.']);
      if (v.guar) L.push([0, '보증은 보증인이 종이에 직접 서명하거나 도장을 찍어야 효력이 생깁니다. 문자나 전자문서로 한 보증은 효력이 없습니다(민법 제428조의2).']);
      return L;
    },
  };
  T.schedule = {
    groups: [['빌린 돈과 기간', [['p', '빌린 돈', 'won'], ['rate', '이자(1년에 몇 %)', 'pct'], ['n', '몇 달 동안', 'cnt', '달'], ['kind', '갚는 방법', 'sel', [['equal', '매달 같은 금액(원리금균등)'], ['prin', '원금을 똑같이(원금균등)'], ['once', '이자는 매달, 원금은 끝에'], ['end', '끝에 이자까지 한꺼번에']], '', 1], ['first', '첫 번째 갚는 날', 'date', '', '비워 두면 날짜 없이 나옵니다'], ...NAME.map(x => [x[0], x[1], x[2]])]]],
    first: { p: '10,000,000', rate: '4.6', n: '12', kind: 'equal' }, noblank: 1,
    paper(v) { const P = plan({ ...v, first: day(v.first) }), k = kit(v); if (!P.rows.length) return `${ttl('상환표')}<p>빌린 돈과 기간(1달부터 600달)을 넣으면 표가 나옵니다.</p>`; const A = ['equal', 'prin', 'once', 'end'].map(x => [x, plan({ ...v, kind: x })]);
      return `${ttl('상환표', HOW[v.kind])}${doc([['빌린 돈', `<b>${won(int(v.p))}</b>`], ['이자', `1년에 <b>${num(v.rate)}%</b>, 한 달 치는 12로 나누어 셈함`], ['기간', `<b>${int(v.n)}달</b>`], k.has(v.lender) || k.has(v.borrower) ? ['사람', `빌려준 사람 ${k.g(v.lender)}, 빌린 사람 ${k.g(v.borrower)}`] : 0])}${table(P)}<h3 class="iou-h">갚는 방법을 바꾸면</h3><table class="iou-sch iou-cmp"><thead><tr><th scope="col">방법</th><th scope="col">첫 달</th><th scope="col">마지막</th><th scope="col">이자 모두</th></tr></thead><tbody>${A.map(([x, q]) => `<tr${x === v.kind ? ' class="iou-on"' : ''}><td>${HOW[x]}</td><td>${x === 'end' && int(v.n) > 1 ? '0' : n0(q.rows[0].pay)}</td><td>${n0(q.rows.at(-1).pay)}</td><td>${n0(q.int)}</td></tr>`).join('')}</tbody></table>`; },
    big(v) { const P = plan(v); return !P.rows.length ? '' : v.kind === 'end' ? `마지막 날 ${won(P.pay)}` : v.kind === 'equal' ? `매달 ${won(P.pay)}` : v.kind === 'prin' ? `첫 달 ${won(P.pay)}, 마지막 달 ${won(P.rows.at(-1).pay)}` : `매달 이자 ${won(P.rows[0].it)}`; },
    say(v) { const P = plan(v), L = []; if (!P.rows.length) return [[1, '빌린 돈과 기간을 넣으세요. 기간은 600달까지입니다.']]; L.push([0, `이자는 모두 ${won(P.int)}, 갚는 돈은 모두 ${won(P.sum)}입니다.`]); if (num(v.rate) > CAP) L.push([1, `연 ${num(v.rate)}%는 이자제한법 한도인 연 20%를 넘습니다. 넘는 부분의 이자 약속은 무효입니다.`]); if (P.rows.length > 1 && P.rows.at(-1).pay !== P.pay && v.kind === 'equal') L.push([0, `원 아래를 반올림한 차이는 마지막 달(${won(P.rows.at(-1).pay)})에 맞췄습니다.`]); return L; },
  };
  T.limit = {
    groups: [['약속한 내용', [['p', '차용증에 적힌 원금', 'won'], ['pre', '미리 뗀 이자와 수수료', 'won', '', '선이자, 사례금, 공제금을 모두 더한 돈'], ['later', '나중에 주는 이자 모두', 'won', '', '갚는 날까지 주기로 한 이자의 합'], ['lent', '돈을 받은 날', 'date'], ['due', '갚는 날', 'date']]]],
    first: { p: '10,000,000', pre: '2,000,000', later: '0', lent: '2027-01-04', due: '2028-01-04' }, noblank: 1,
    calc: v => { const a = day(v.lent), b = day(v.due); return a === null || b === null ? null : limit({ ...v, days: b - a }); }, old: v => day(v.lent) !== null && day(v.lent) < ymd(2021, 7, 7), small: v => int(v.p) > 0 && int(v.p) < 1e5,
    paper(v) { const c = T.limit.calc(v); if (!c || T.limit.old(v) || T.limit.small(v)) return `${ttl('이자 한도 계산서')}<p>${T.limit.say(v)[0][1]}</p>`; const d = day(v.due) - day(v.lent);
      return `${ttl('이자 한도 계산서', `${kd(day(v.lent))}부터 ${kd(day(v.due))}까지 ${n0(d)}일`)}${doc([['적힌 원금', won(int(v.p))], ['미리 뗀 돈', won(int(v.pre))], ['실제로 받은 돈', `${n0(int(v.p))} - ${n0(int(v.pre))} = <b>${won(c.got)}</b>`], ['이자 한도', `${n0(c.got)} × 20% × ${n0(d)}일 ÷ 365일 = <b>${won(c.cap)}</b>`], ['약속한 이자', `미리 뗀 ${n0(int(v.pre))} + 나중 이자 ${n0(int(v.later))} = <b>${won(c.all)}</b>(1년으로 바꾸면 ${c.rate}%)`], ['한도를 넘는 돈', `<b>${won(c.over)}</b>`], ['약속대로 갚으면', won(c.sum)], ['한도까지만 갚으면', `<b>${won(c.max)}</b>${c.over ? ` (${n0(c.sum)} - ${n0(c.over)})` : ''}`]])}<p class="iou-foot">이자제한법 제2조부터 제4조까지와 연 20%를 정한 대통령령을 따라 셈했다. 이자를 중간에 준 경우에는 넘는 돈이 그때마다 원금에서 빠져 결과가 달라진다.</p>`; },
    big(v) { const c = T.limit.calc(v); return !c || T.limit.old(v) || T.limit.small(v) ? '' : c.over ? `한도를 ${won(c.over)} 넘습니다` : `한도 안입니다(연 ${c.rate}%)`; }, hot: v => !!T.limit.calc(v)?.over,
    say(v) { const c = T.limit.calc(v), L = []; if (T.limit.small(v)) return [[1, '빌린 원금이 10만원 미만이면 이자제한법의 최고이자율을 적용하지 않습니다(제2조 제5항).']]; if (T.limit.old(v)) return [[1, '2021년 7월 7일 전에 맺은 계약은 그때의 최고이자율이 달라 이 계산기로 셈하지 않습니다. 그 뒤에 새로 고치거나 늘린 계약은 고친 날을 넣어 보세요.']]; if (!c) return [[1, int(v.pre) >= int(v.p) ? '미리 뗀 돈은 적힌 원금보다 적어야 합니다.' : '돈을 받은 날과 그보다 뒤인 갚는 날을 넣으세요.']];
      L.push(c.over ? [1, `한도까지만 셈하면 모두 ${won(c.max)}을 갚는 셈입니다. 약속대로면 ${won(c.sum)}입니다.`] : [0, `한도는 ${won(c.cap)}이고 약속한 이자는 ${won(c.all)}입니다.`]); L.push([0, '등록한 대부업자나 금융회사, 불법사금융업자에게 빌린 돈에는 이 법 대신 대부업법이 적용됩니다.']); return L; },
  };
  const famRate = v => ({ p: int(v.p), fair: fl(int(v.p) * FAIR / 100), own: fl(int(v.p) * num(v.rate) / 100) });
  T.family = {
    groups: [['빌린 돈', [['p', '빌린 돈', 'won'], ['rate', '이자(1년에 몇 %)', 'pct'], ['kind', '갚는 방법', 'sel', [['equal', '매달 같은 금액으로'], ['prin', '원금을 똑같이 나누어'], ['once', '이자는 매달, 원금은 끝에']], '', 1], ['n', '몇 달 동안', 'cnt', '달'], ['first', '첫 번째 보내는 날', 'date'], ['lent', '돈을 빌린 날', 'date'], ['lender', '빌려준 가족 이름', 'text'], ['borrower', '빌린 가족 이름', 'text'], ['rel', '빌려준 사람은 빌린 사람의', 'text', '', '보기: 아버지']]]],
    first: { p: '100,000,000', rate: '2', kind: 'once', n: '24', first: '2027-02-10', lent: '2027-01-10' },
    paper(v) { const k = kit(v), P = k.B ? { rows: Array.from({ length: 24 }, (_, i) => ({ k: i + 1, d: null, pay: 0 })) } : plan({ ...v, first: day(v.first) }), t = table(P, 1);
      return `${ttl('이자와 원금을 보낸 기록', '가족 사이에 빌린 돈')}${doc([['빌려준 사람', `${k.g(v.lender)}${k.B || k.has(v.rel) ? ` (빌린 사람의 ${k.g(v.rel, 1)})` : ''}`], ['빌린 사람', k.g(v.borrower)], ['빌린 날과 금액', `${k.dt(v.lent)}, ${k.mo(v.p)}`], ['이자와 갚는 방법', k.B ? `1년에 ${ln(1)}%, 매달 ${ln(1)}일` : `1년에 <b>${num(v.rate)}%</b>, ${HOW[v.kind]}`]])}${k.B ? t.replace(/<td>0<\/td>/g, '<td></td>') : P.rows.length ? t : '<p>빌린 돈과 기간을 넣으면 표가 나옵니다.</p>'}<p class="iou-foot">보낼 때마다 적고, 계좌 이체 내역을 함께 모아 둔다. 통장에 찍히는 글에는 "이자", "원금 갚음"처럼 쓴다.</p>`; },
    big(v) { const c = famRate(v); return c.p ? `1년 이자 차이 ${won(Math.max(0, c.fair - c.own))}` : ''; },
    say(v) { const c = famRate(v), gap = Math.max(0, c.fair - c.own); if (!c.p) return [[1, '빌린 돈을 넣으세요.']]; const L = [[0, `세법의 적정 이자율 연 4.6%로 셈한 1년 이자는 ${won(c.fair)}, 약속한 이자는 ${won(c.own)}입니다. 원금을 1년 동안 그대로 둔 경우입니다.`]]; L.push(gap >= 1e7 ? [1, '차이가 1,000만원 이상입니다. 이 금액이 증여재산가액이 될 수 있으니 국세청 상담(국번 없이 126)에서 확인하세요.'] : [0, '차이가 1,000만원보다 적습니다. 원금을 빌린 돈으로 인정하는지는 이 숫자와 따로 살핍니다.']); if (num(v.rate) > CAP) L.push([1, '가족 사이에도 이자 한도는 연 20%입니다.']); if (num(v.rate) > 0) L.push([0, '이자를 주는 사람에게는 소득세와 지방소득세(모두 27.5%)를 떼어 신고할 의무가 있습니다. 아래 "이자를 줄 때"를 보세요.']); return L; },
  };
  T.receipt = {
    groups: [['받은 돈', [['kind', '문서', 'sel', [['part', '영수증(일부를 받음)'], ['full', '완제 확인서(모두 받음)']], '', 1], ['got', '받은 돈', 'won'], ['day', '받은 날', 'date'], ['before', '받기 전에 남은 원금', 'won'], ['owed', '밀리거나 이번에 줄 이자', 'won', '', '받은 돈은 이자부터 채웁니다'], ['by', '받은 방법', 'sel', [['계좌', '계좌로 받음'], ['현금', '현금으로 받음']]], ['back', '차용증 원본', 'sel', [['y', '돌려줌'], ['n', '잃어버려 돌려주지 못함']], '', 1]]], ['처음 빌린 돈', [...NAME, ['p', '처음 빌린 돈', 'won'], ['lent', '빌린 날', 'date'], ['sign', '문서 쓰는 날', 'date'], ['laddr', '빌려준 사람 주소', 'text']]]],
    first: { kind: 'part', by: '계좌', back: 'y' },
    paper(v) { const k = kit(v), f = fill(v.got, v.owed, v.before), full = v.kind === 'full', ok = !k.B && int(v.got) && k.has(v.before), m = x => ok ? `<b>${won(x)}</b>` : `${ln(2)}원`;
      return `${ttl(full ? '완제 확인서' : '영수증')}<p class="iou-sum">${cash(k, v.got)}</p><p>${full ? `채권자는 채무자에게서 위 금액을 ${k.dt(v.day)}에 받았다. 이로써 아래 빌린 돈의 원금과 이자를 모두 받았고, 남은 빚이 없음을 확인한다.` : `채권자는 채무자에게서 위 금액을 ${k.dt(v.day)}에 받았다.`}</p>
${doc([['처음 빌린 돈', `${k.dt(v.lent)}에 빌린 ${k.mo(v.p)}`], ['받은 방법', `${k.ck(v.by === '계좌', '계좌로 받음')} ${k.ck(v.by === '현금', '현금으로 받음')}`], ['이자로 받은 돈', m(f.it)], ['원금으로 받은 돈', m(f.pr)], full ? ['차용증 원본', k.B ? '□ 채무자에게 돌려줌<br>□ 잃어버려 돌려주지 못함. 나중에 찾아도 쓰지 않으며, 이 확인서로 대신한다' : v.back === 'y' ? '채무자에게 돌려줌' : '잃어버려 돌려주지 못함. 나중에 찾아도 쓰지 않으며, 이 확인서로 대신한다'] : ['남은 원금', m(f.left)], !full && (k.B || f.owe) ? ['남은 이자', m(f.owe)] : 0])}
<p class="iou-date">${k.dt(v.sign)}</p><table class="iou-who iou-one"><tbody><tr><th scope="row">채권자(받은 사람)</th><td>${k.g(v.lender, 0)}</td></tr><tr><th scope="row">주소</th><td>${k.g(v.laddr, 0)}</td></tr><tr class="iou-sg"><th scope="row">서명 또는 도장</th><td></td></tr></tbody></table><p class="iou-to">${k.g(v.borrower)} 님에게</p>`; },
    say(v) { const f = fill(v.got, v.owed, v.before), L = [], has = String(v.before ?? '').trim() !== ''; if (int(v.got) && has) L.push([0, `받은 ${won(int(v.got))} 가운데 이자가 ${won(f.it)}, 원금이 ${won(f.pr)}이고 남은 원금은 ${won(f.left)}입니다.`]); if (v.kind === 'full' && has && (f.left || f.owe)) L.push([1, `아직 ${won(f.left + f.owe)}이 남아 있습니다. 모두 받은 것이 맞는지 확인하세요. 나머지를 받지 않기로 했다면 그 약속을 따로 적어야 합니다.`]); if (v.kind === 'part' && has && int(v.got) && !f.left && !f.owe) L.push([0, '원금과 이자를 모두 받은 금액입니다. 문서를 "완제 확인서"로 바꾸세요.']); if (f.over && has) L.push([1, `남은 돈보다 ${won(f.over)}을 더 받았습니다. 돌려주거나 금액을 다시 확인하세요.`]); return L; },
  };
  const PREP = { me: ['본인 신분증', '도장'], ag: ['위임장(공증 서식 별지 제10호 계열)', '맡긴 사람의 인감증명서 원본(3개월 안에 받은 것) 또는 본인서명사실확인서', '대리인 신분증', '대리인 도장'], co: ['법인인감증명서 또는 법인 등기부등본 원본(3개월 안에 받은 것)', '대표자 신분증', '법인인감도장'], ca: ['법인인감증명서 원본(3개월 안에 받은 것)', '위임장', '대리인 신분증', '대리인 도장'] };
  // 법무부 전자공증시스템의 지참서류 안내. 사서증서 인증은 본인 도장과 대리인 도장이 반드시 필요하지는 않다
  const CERT = { me: ['본인 신분증'], ag: ['위임장(맡긴 사람의 개인인감도장을 찍은 것)', '맡긴 사람의 개인인감증명서 원본(3개월 안에 받은 것)', '대리인 신분증'], ca: PREP.ca.slice(0, -1) };
  T.notary = {
    groups: [['공증받을 내용', [['type', '공증 종류', 'sel', [['deed', '공정증서(공증인이 새로 씀)'], ['cert', '사서증서 인증(써 둔 차용증을 확인)']], '', 1], ['p', '빌린 돈', 'won'], ['rate', '이자(1년에 몇 %)', 'pct'], ['due', '갚는 날', 'date'], ['a', '빌려준 쪽에서 가는 사람', 'sel', [['me', '본인'], ['ag', '대리인'], ['co', '법인 대표자'], ['ca', '법인의 대리인']]], ['b', '빌린 쪽에서 가는 사람', 'sel', [['me', '본인'], ['ag', '대리인'], ['co', '법인 대표자'], ['ca', '법인의 대리인']]], ['when', '찾아가는 날', 'date'], ['office', '공증사무소', 'text']]]],
    first: { type: 'deed', p: '30,000,000', rate: '', a: 'me', b: 'me' }, noblank: 1,
    paper(v) { const k = kit(v), f = fee(v.p), deed = v.type === 'deed', li = x => ((deed ? PREP : CERT)[x] || PREP[x] || PREP.me).map(t => `□ ${t}`).join('<br>');
      return `${ttl('공증 준비표', deed ? '금전소비대차 공정증서' : '차용증 사서증서 인증')}${doc([['찾아가는 날', `${k.dt(v.when)}, ${k.g(v.office)}`], ['빌린 돈', k.mo(v.p)], ['이자와 갚는 날', `1년에 ${k.has(v.rate) ? `<b>${num(v.rate)}%</b>` : `${ln(1)}%`}, ${k.dt(v.due)}`], ['빌려준 쪽 준비물', li(v.a)], ['빌린 쪽 준비물', li(v.b)], ['가져갈 문서', deed ? '□ 차용증(있으면)이나 정한 내용을 적은 종이<br>□ 돈을 보낸 계좌 이체 내역' : '□ 서명한 차용증 원본'], ['가서 확인할 것', deed ? '□ 금액, 이자, 갚는 날이 맞는지<br>□ 갚지 않으면 강제집행을 받아도 좋다는 말이 들어 있는지<br>□ 채권자가 정본, 채무자가 등본을 받았는지' : '□ 두 사람의 서명이 본인의 것이라고 확인했는지<br>□ 인증문이 차용증에 붙었는지'], ['수수료 어림', int(v.p) ? `<b>${won(deed ? f.deed : f.cert)}</b> (빌린 돈을 가액으로 보고 셈함. 정본과 등본, 송달 비용은 별도)` : `${ln(2)}원`]])}`; },
    big(v) { const f = fee(v.p); return f.deed ? `수수료 ${won(v.type === 'deed' ? f.deed : f.cert)}` : ''; },
    say(v) { const f = fee(v.p), L = []; if (!f.deed) return [[1, '빌린 돈을 넣으면 수수료를 셈합니다.']]; L.push([0, `공정증서는 ${won(f.deed)}, 사서증서 인증은 ${won(f.cert)}입니다. 정확한 금액은 공증사무소에 물어보세요.`]); if (v.type === 'cert') L.push([0, '사서증서 인증은 문서가 본인 뜻으로 쓰였다는 확인입니다. 이것만으로 바로 강제집행을 할 수는 없습니다.']); if (num(v.rate) > CAP) L.push([1, '이자는 연 20%를 넘길 수 없습니다.']); return L; },
  };
  const demand = v => { const p = int(v.p), paid = int(v.paid), left = Math.max(0, p - paid), rate = String(v.rate ?? '').trim() ? num(v.rate) : 5, due = day(v.kind === 'open' ? '' : v.due), to = day(v.sign), l = late(left, rate, due, to), owed = int(v.owed); return { p, paid, left, rate, due, to, ...l, owed, sum: left + owed + l.w }; };
  T.demand = {
    groups: [['보내는 사람과 받는 사람', [['lender', '보내는 사람 이름', 'text'], ['borrower', '받는 사람 이름', 'text'], ['laddr', '보내는 사람 주소', 'text', '', '봉투에 쓰는 주소와 같게', 1], ['baddr', '받는 사람 주소', 'text', '', '봉투에 쓰는 주소와 같게', 1]]], ['돌려받을 돈', [['kind', '갚기로 한 날', 'sel', [['due', '정한 날이 지났음'], ['open', '날을 정하지 않았음']]], ['lent', '빌려준 날', 'date'], ['p', '빌려준 돈', 'won'], ['due', '갚기로 한 날', 'date'], ['paid', '지금까지 받은 원금', 'won'], ['owed', '갚는 날까지 밀린 이자', 'won'], ['rate', '늦은 날부터 붙는 이자(1년에 몇 %)', 'pct', '', '정한 이자가 없거나 연 5%보다 낮으면 비워 두세요(법정이율 5%)'], ['until', '언제까지 갚으라고 할지', 'date'], ['bank', '돈을 받을 계좌', 'text', '', '', 1], ['etc', '더 쓸 내용', 'area', '', '있었던 일만 짧게', 1], ['sign', '문서 쓰는 날', 'date']]]],
    first: { kind: 'due', paid: '', owed: '', rate: '' },
    paper(v) { const k = kit(v), c = demand(v), open = v.kind === 'open', B = k.B, on = !B && c.p > 0;
      return `<div class="iou-mail">${ttl('빌려준 돈을 갚아 주십시오')}<table class="iou-doc"><tbody>${row('받는 사람', `이름 ${k.g(v.borrower)}<br>주소 ${k.g(v.baddr, 3)}`)}${row('보내는 사람', `이름 ${k.g(v.lender)}<br>주소 ${k.g(v.laddr, 3)}`)}</tbody></table>
<ol class="iou-ol"><li>보내는 사람은 받는 사람에게 ${k.dt(v.lent)}에 ${k.mo(v.p)}을 빌려주었습니다.</li><li>${open ? '두 사람은 갚는 날을 따로 정하지 않았습니다.' : `갚기로 한 날은 ${k.dt(v.due)}이었으나 ${B || !c.paid ? '아직 갚지 않았습니다.' : `지금까지 원금 ${k.mo(v.paid)}만 갚았습니다.`}`}${open && on && c.paid ? ` 지금까지 받은 원금은 ${k.mo(v.paid)}입니다.` : ''}</li><li>${k.dt(v.sign)}까지 셈한 금액은 아래와 같습니다.</li></ol>
<table class="iou-doc"><tbody>${row('남은 원금', on ? `<b>${won(c.left)}</b>` : `${ln(2)}원`)}${B || c.owed ? row('밀린 이자', B ? `${ln(2)}원` : `<b>${won(c.owed)}</b>`) : ''}${open && !B ? '' : row('늦은 이자', on && c.d ? `<b>${won(c.w)}</b> (${n0(c.left)} × ${c.rate}% × ${n0(c.d)}일 ÷ 365일)` : `${ln(2)}원 (${ln(3)})`)}${row('모두', on ? `<b>${won(c.sum)}</b>` : `${ln(2)}원`)}</tbody></table>
<ol class="iou-ol" start="4"><li>위 금액을 ${k.dt(v.until)}까지 아래 계좌로 보내 주십시오.${open && !B ? '' : ' 그날까지 더 붙는 이자도 함께 갚아야 합니다.'}<br>받을 계좌: ${k.g(v.bank, 3)}</li><li>그날까지 갚지 않으면 지급명령 신청이나 소송 등 법에 정한 절차를 밟겠습니다.</li>${k.has(v.etc) ? `<li>${esc(v.etc).replace(/\n/g, '<br>')}</li>` : ''}</ol>
<p class="iou-date">${k.dt(v.sign)}</p><p class="iou-to">보내는 사람 ${k.g(v.lender)} (서명 또는 도장)</p></div>`; },
    big(v) { const c = demand(v); return c.p ? `청구하는 돈 ${won(c.sum)}` : ''; },
    say(v) { const c = demand(v), L = [], u = day(v.until); if (c.paid > c.p && c.p) L.push([1, '받은 원금이 빌려준 돈보다 많습니다.']); if (c.due !== null && c.to !== null && c.to <= c.due) L.push([1, '문서 쓰는 날이 갚기로 한 날보다 앞서거나 같습니다. 아직 늦은 이자가 붙지 않습니다.']); if (u !== null && c.to !== null && u <= c.to) L.push([1, '언제까지 갚으라고 할지는 문서 쓰는 날보다 뒤여야 합니다.']); if (c.rate > CAP) L.push([1, '연 20%를 넘는 이자는 청구 금액에서 빼세요.']); if (v.kind !== 'open' && c.rate < 5) L.push([1, '약속한 이자가 연 5%보다 낮아도 늦은 날부터는 연 5%로 청구할 수 있습니다. 늦은 이자를 따로 정한 것이 아니면 칸을 비우세요.']); if (v.kind !== 'open' && c.p && c.due !== null && c.to === null) L.push([0, '"문서 쓰는 날"을 넣으면 늦은 이자를 셈합니다.']); if (c.paid && c.d) L.push([0, '늦은 이자는 남은 원금으로만 셈했습니다. 갚는 날이 지난 뒤에 나누어 받았다면 받기 전 기간의 늦은 이자는 빠져 있습니다.']); if (v.kind === 'open' && u !== null && c.to !== null && u > c.to && u - c.to < 7) L.push([0, '갚는 날을 정하지 않은 돈은 상당한 기간을 두고 알려야 합니다(민법 제603조). 며칠 안으로 너무 짧게 잡지 마세요.']); if (c.p) L.push([0, `같은 문서를 세 부 준비하세요. 원본은 받는 사람에게 가고, 등본은 우체국과 보내는 사람이 하나씩 가집니다.`]); return L; },
  };
  T.limitation = {
    groups: [['돈의 종류와 날짜', [['kind', '어떤 돈인가', 'sel', [['c', '개인끼리 빌려준 돈(10년)'], ['s', '장사로 생긴 돈(5년)'], ['i', '달마다 받기로 한 이자(3년)']], '', 1], ['due', '갚기로 한 날', 'date'], ['none', '갚는 날', 'chk', '정하지 않음'], ['lent', '빌려준 날', 'date'], ['act', '그 뒤에 있었던 일', 'sel', [['', '없음'], ['ok', '빌린 사람이 빚을 인정하거나 일부를 갚음'], ['judge', '판결이나 지급명령이 확정됨']], '', 1], ['ev', '그 일이 있었던 날', 'date', '', '여러 번이면 가장 나중 날'], ['sent', '내용증명이 도착한 날', 'date', '', '보냈을 때만']]]],
    first: { kind: 'c', due: '2020-03-10', act: '' }, noblank: 1,
    paper(v) { const c = lapse(v); if (!c) return `${ttl('소멸시효 계산서')}<p>${T.limitation.say(v)[0][1]}</p>`; const nm = { c: '개인끼리 빌려준 돈', s: '장사로 생긴 돈', i: '1년 안의 기간마다 주기로 한 이자' }[v.kind], lw = { c: '민법 제162조', s: '상법 제64조', i: '민법 제163조' }[v.kind];
      return `${ttl('소멸시효 계산서')}${doc([['돈의 종류', `${nm}, ${c.Y}년(${lw})`], [v.none ? '빌려준 날' : '갚기로 한 날', `<b>${kd(c.from)}</b>`], ['세기 시작한 날', `${kd(c.from + 1)}(첫날은 빼고 셈, 민법 제157조)`], ['처음 셈한 마지막 날', `<b>${kd(c.end0)}</b> (${wd(c.end0)}요일)`], c.why ? [c.why, `<b>${kd(c.base)}</b>. 앞의 기간은 버리고 다음 날부터 ${c.y}년을 다시 셈`] : 0, c.why ? ['다시 셈한 마지막 날', `<b>${kd(c.end)}</b> (${wd(c.end)}요일)`] : 0, c.six === null ? 0 : ['내용증명이 도착한 날', c.six === 'late' ? `${kd(c.sent)}. 이미 마지막 날이 지난 뒤임` : `${kd(c.sent)}. <b>${kd(c.six)}</b>까지 소송, 지급명령, 압류나 가압류 같은 절차를 밟아야 함(민법 제174조)`]])}<p class="iou-foot">날짜만 셈한 것이다. 시효가 멈추거나 새로 시작했는지는 증거와 사정에 따라 달라진다. 마지막 날보다 넉넉히 앞서 움직인다.</p>`; },
    big(v) { const c = lapse(v); return c ? `${kd(c.end)}까지` : ''; }, hot: v => { const c = lapse(v); return !!c && v.today !== undefined && c.end < v.today; },
    say(v) { const c = lapse(v), L = []; if (!c) return [[1, v.none ? '빌려준 날을 넣으세요.' : '갚기로 한 날을 넣으세요. 정하지 않았으면 "정하지 않음"에 표시하세요.']]; if (v.today !== undefined) { const d = c.end - v.today; L.push(d < 0 ? [1, `마지막 날이 ${n0(-d)}일 지났습니다. 중간에 빚을 인정한 일이 있었는지 확인하고 법률 전문가와 상의하세요.`] : [d < 180 ? 1 : 0, `마지막 날까지 ${n0(d)}일 남았습니다.${d < 180 ? ' 바로 법률 전문가나 법원 민원실에 절차를 물어보세요.' : ''}`]); }
      if (c.bad === 'after') L.push([1, `빚을 인정한 날이 마지막 날(${kd(c.end0)})보다 뒤입니다. 이때는 기간이 저절로 다시 시작한다고 볼 수 없어 셈하지 않았습니다.`]); if (c.bad === 'before') L.push([1, `${v.act === 'judge' ? '판결 등이 확정된 날' : '빚을 인정한 날'}이 ${v.none ? '빌려준 날' : '갚기로 한 날'}보다 앞서 있어 셈에 넣지 않았습니다.`]);
      if (c.six !== null && c.six !== 'late' && v.today !== undefined && c.six < v.today) L.push([1, `내용증명이 도착하고 6개월이 되는 ${kd(c.six)}이 지났습니다. 그날까지 소송, 지급명령, 압류 같은 절차를 밟지 않았다면 내용증명은 시효를 멈추지 못합니다.`]);
      if (v.kind === 'c') L.push([0, '빌린 사람이 장사에 쓰려고 빌렸다면 5년일 수 있습니다. 그때는 "장사로 생긴 돈"을 고르세요(상법 제47조, 제64조).']); if (v.act && day(v.ev) === null) L.push([1, '그 일이 있었던 날을 넣으면 다시 셈합니다.']);
      if (v.none) L.push([0, '갚는 날을 정하지 않은 돈은 이르게 잡아 빌려준 날부터 셈했습니다.']); if ([0, 6].includes((c.end + 4) % 7)) L.push([0, `${kd(c.end)}은 ${wd(c.end)}요일입니다. 기간의 마지막 날이 토요일이나 공휴일이면 다음 날 끝난다는 규정(민법 제161조)이 있지만 여기서는 미루지 않았습니다.`]); return L; },
  };
  const start = t => { const o = {}; for (const [, F] of T[t].groups) for (const f of F) o[f[0]] = f[2] === 'chk' ? false : f[2] === 'sel' ? f[3][0][0] : ''; return { ...o, ...T[t].first }; };
  const fields = t => T[t].groups.flatMap(g => g[1]), isNum = f => ['won', 'pct', 'cnt'].includes(f[2]);
  const clean = (t, v) => { const o = { ...v }; for (const f of fields(t)) if (isNum(f) && bad(o[f[0]])) o[f[0]] = ''; return o; };
  const sayHtml = (t, raw) => { const v = clean(t, raw), L = [...fields(t).filter(f => isNum(f) && bad(raw[f[0]])).map(f => [1, `"${f[1]}" 칸을 읽지 못해 비워 두었습니다. 숫자만 넣으세요. 10조원을 넘는 값은 셈하지 않습니다.`]), ...T[t].say(v)], b = T[t].big?.(v); return `${b ? `<p class="iou-big${T[t].hot?.(v) ? ' iou-bad' : ''}">${esc(b)}</p>` : ''}${L.length ? `<ul>${L.map(([h, s]) => `<li${h ? ' class="iou-hot"' : ''}>${esc(s)}</li>`).join('')}</ul>` : ''}`; };
  return { T, start, sayHtml, paper: (t, v) => T[t].paper(clean(t, v)), plan, limit, fill, fee, late, lapse, famRate, demand, han, day, kd, sd, termEnd, addM, esc, num, int, n0 };
})();

if (typeof module !== 'undefined') module.exports = Iou;
if (typeof document !== 'undefined') for (const box of document.querySelectorAll('[data-iou]')) {
  const t = box.dataset.iou, $ = s => box.querySelector(s), out = $('[data-iou-paper]'), say = $('[data-iou-say]'), el = [...box.querySelectorAll('input, select, textarea')], now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5;
  const read = () => ({ ...Object.fromEntries(el.map(e => [e.name, e.type === 'checkbox' ? e.checked : e.value])), today });
  const off = (n, x) => { const e = $(`[name="${n}"]`); if (e) e.disabled = x; };
  const go = () => { const v = read(); if (t === 'make') { const split = v.kind === 'equal' || v.kind === 'prin'; off('n', !split); off('att', !split); off('first', !split && v.kind !== 'once'); off('due', split || v.kind === 'open'); off('skip', !split && v.kind !== 'once'); off('gmax', !v.guar); off('gend', !v.guar); } if (t === 'receipt') off('back', v.kind !== 'full'); if (t === 'demand') { off('due', v.kind === 'open'); off('rate', v.kind === 'open'); } if (t === 'limitation') { off('due', v.none); off('lent', !v.none); off('ev', !v.act); } out.innerHTML = Iou.paper(t, v); say.innerHTML = Iou.sayHtml(t, v); };
  for (const e of el) { e.addEventListener('input', go); e.addEventListener('change', go); if (e.dataset.won !== undefined) e.addEventListener('blur', () => { const s = e.value.trim(); if (s && Iou.num(s)) e.value = Iou.n0(Iou.int(s)); }); }
  $('[data-iou-print]').addEventListener('click', () => { go(); print(); });
  $('[data-iou-blank]')?.addEventListener('click', () => { out.innerHTML = Iou.paper(t, { ...read(), blank: true }); addEventListener('afterprint', go, { once: true }); print(); });
  $('[data-iou-clear]').addEventListener('click', () => { const s = Iou.start(t); for (const e of el) if (e.type === 'checkbox') e.checked = false; else e.value = e.tagName === 'SELECT' ? s[e.name] : ''; go(); el[0].focus(); });
  go();
}
