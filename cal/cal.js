// 달력 자료와 계산, 화면 동작. 브라우저와 node(쪽 만들기, 시험)가 같은 파일을 쓴다. 밖으로 보내는 것은 없다
(() => {
  'use strict';
  const DAY = 864e5, WD = ['일', '월', '화', '수', '목', '금', '토'];
  // 날짜는 1970-01-01부터 센 날수(정수)로 다룬다
  const num = (y, m, d) => { const t = new Date(0); t.setUTCFullYear(y, m - 1, d); return Math.round(t.getTime() / DAY); };
  const ymd = n => { const t = new Date(n * DAY); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
  const iso = n => { const [y, m, d] = ymd(n); return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
  const parse = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null; const n = num(+m[1], +m[2], +m[3]); return iso(n) === s ? n : null; };
  const wd = n => (((n + 4) % 7) + 7) % 7;
  const last = (y, m) => ymd(num(y, m + 1, 1) - 1)[2];
  const ko = (n, year = true) => { const [y, m, d] = ymd(n); return `${year ? y + '년 ' : ''}${m}월 ${d}일(${WD[wd(n)]})`; };

  // 공휴일. 2027년은 월력요항(2026. 6. 29. 발표), 2026년은 한국천문연구원 달력자료에 2026년 5월에 공휴일이 된 노동절과 제헌절을 더했다
  const HOL = {
    2026: '1-1 새해 첫날|2-16 설 연휴|2-17 설날|2-18 설 연휴|3-1 3·1절|3-2 대체공휴일:3·1절|5-1 노동절|5-5 어린이날|5-24 부처님오신날|5-25 대체공휴일:부처님오신날|6-3 전국동시지방선거|6-6 현충일|7-17 제헌절|8-15 광복절|8-17 대체공휴일:광복절|9-24 추석 연휴|9-25 추석|9-26 추석 연휴|10-3 개천절|10-5 대체공휴일:개천절|10-9 한글날|12-25 성탄절',
    2027: '1-1 새해 첫날|2-6 설 연휴|2-7 설날|2-8 설 연휴|2-9 대체공휴일:설날|3-1 3·1절|5-1 노동절|5-3 대체공휴일:노동절|5-5 어린이날|5-13 부처님오신날|6-6 현충일|7-17 제헌절|7-19 대체공휴일:제헌절|8-15 광복절|8-16 대체공휴일:광복절|9-14 추석 연휴|9-15 추석|9-16 추석 연휴|10-3 개천절|10-4 대체공휴일:개천절|10-9 한글날|10-11 대체공휴일:한글날|12-25 성탄절|12-27 대체공휴일:성탄절',
    2028: '1-1 새해 첫날',
  };
  const SHORT = { '새해 첫날': '신정', '설 연휴': '연휴', 대체공휴일: '대체', 부처님오신날: '부처님', 어린이날: '어린이', '추석 연휴': '연휴', 전국동시지방선거: '선거' };
  const hol = new Map();
  for (const y in HOL) for (const s of HOL[y].split('|')) { const [, m, d, name, of] = /^(\d+)-(\d+) ([^:]+)(?::(.+))?$/.exec(s); hol.set(num(+y, +m, +d), { name, of: of || '' }); }
  const YEARS = [2026, 2027], known = n => YEARS.includes(ymd(n)[0]);
  const off = (n, sat = true) => wd(n) === 0 || (sat && wd(n) === 6) || hol.has(n);

  // 음력 달: [음력 해, 달, 윤달, 초하루(양력), 날수]. 한국천문연구원 달력자료 2026~2028년
  const LM = [];
  for (const [y, s, end] of [[2025, '12 2026-01-19', '2026-02-17'], [2026, '1 2026-02-17|2 2026-03-19|3 2026-04-17|4 2026-05-17|5 2026-06-15|6 2026-07-14|7 2026-08-13|8 2026-09-11|9 2026-10-11|10 2026-11-09|11 2026-12-09|12 2027-01-08', '2027-02-07'], [2027, '1 2027-02-07|2 2027-03-08|3 2027-04-07|4 2027-05-06|5 2027-06-05|6 2027-07-04|7 2027-08-02|8 2027-09-01|9 2027-09-30|10 2027-10-29|11 2027-11-28|12 2027-12-28', '2028-01-27'], [2028, '1 2028-01-27|2 2028-02-25|3 2028-03-26|4 2028-04-25|5 2028-05-24|5+ 2028-06-23|6 2028-07-22|7 2028-08-20|8 2028-09-19|9 2028-10-18|10 2028-11-16|11 2028-12-16', '2029-01-15']]) {
    const L = s.split('|').map(x => x.split(' ')); L.forEach(([m, d], i) => { const a = parse(d); LM.push([y, parseInt(m, 10), m.endsWith('+'), a, parse(L[i + 1] ? L[i + 1][1] : end) - a]); });
  }
  const LFROM = LM[0][3], LTO = LM[LM.length - 1][3] + LM[LM.length - 1][4] - 1;
  const lunar = n => { const r = LM.find(r => n >= r[3] && n < r[3] + r[4]); return r ? { y: r[0], m: r[1], leap: r[2], d: n - r[3] + 1, len: r[4] } : null; };
  const solar = (y, m, d, leap = false) => { const r = LM.find(r => r[0] === y && r[1] === m && r[2] === leap); return r && d >= 1 && d <= r[4] ? r[3] + d - 1 : null; };
  const free = n => { const l = lunar(n); return !!l && l.d % 10 % 9 === 0; }; // 손 없는 날: 음력 날짜의 끝자리가 9나 0

  // 24절기 절입 시각(한국 표준시)과 잡절
  const TERMS = '소한 01-05 23:10|대한 01-20 16:30|입춘 02-04 10:46|우수 02-19 06:33|경칩 03-06 04:40|춘분 03-21 05:25|청명 04-05 09:17|곡우 04-20 16:18|입하 05-06 02:25|소만 05-21 15:18|망종 06-06 06:26|하지 06-21 23:11|소서 07-07 16:37|대서 07-23 10:05|입추 08-08 02:27|처서 08-23 17:14|백로 09-08 05:28|추분 09-23 15:02|한로 10-08 21:17|상강 10-24 00:33|입동 11-08 00:39|소설 11-22 22:16|대설 12-07 17:38|동지 12-22 11:42'.split('|').map(s => { const [name, d, t] = s.split(' '); return { name, n: parse('2027-' + d), t }; });
  const FOLK = '정월대보름 02-21|한식 04-06|단오 06-09|초복 07-20|중복 07-30|칠석 08-08|말복 08-09'.split('|').map(s => { const [name, d] = s.split(' '); return { name, n: parse('2027-' + d) }; });

  // ---------- 계산
  /** 처음 날과 마지막 날을 모두 넣어 센다. extra 는 따로 쉬는 날(Set) */
  function work(a, b, { sat = false, extra } = {}) {
    if (b < a) [a, b] = [b, a]; const r = { days: b - a + 1, work: 0, sun: 0, sat: 0, hol: 0, extra: 0, names: [] };
    for (let n = a; n <= b; n++) { const w = wd(n), h = hol.get(n); if (w === 0) r.sun++; else if (w === 6 && !sat) r.sat++; else if (h) { r.hol++; r.names.push([n, h]); } else if (extra && extra.has(n)) r.extra++; else r.work++; }
    return r;
  }
  /** a 다음 날부터 세어 k번째 근무일 */
  function nthWork(a, k, sat = false) { let n = a, left = Math.abs(k); const s = k < 0 ? -1 : 1; while (left > 0) { n += s; if (!known(n)) return null; if (!off(n, !sat)) left--; } return n; }
  /** 달을 더한다. 그 달에 같은 날이 없으면 말일 */
  function addMonths(n, k) { const [y, m, d] = ymd(n), i = y * 12 + m - 1 + k, y2 = Math.floor(i / 12), m2 = i - y2 * 12 + 1; return num(y2, m2, Math.min(d, last(y2, m2))); }
  /** 두 날 사이를 해, 달, 날로 */
  function span(a, b) { let k = (ymd(b)[0] - ymd(a)[0]) * 12 + ymd(b)[1] - ymd(a)[1]; if (addMonths(a, k) > b) k--; return { y: Math.floor(k / 12), m: k % 12, d: b - addMonths(a, k) }; }
  /** 그 해의 생일. 2월 29일생은 평년에 3월 1일(2월 말일이 지나야 한 살이 찬다: 민법 제158조와 제160조제3항) */
  const bday = (birth, y) => { const [, m, d] = ymd(birth); return num(y, m, d); };
  function age(birth, ref) {
    if (ref < birth) return null; const y0 = ymd(birth)[0], y = ymd(ref)[0], full = y - y0 - (ref < bday(birth, y) ? 1 : 0), next = bday(birth, y) > ref ? bday(birth, y) : bday(birth, y + 1);
    let mon = (y - y0) * 12 + ymd(ref)[1] - ymd(birth)[1]; { const [by, bm, bd] = ymd(birth), at = k => { const i = by * 12 + bm - 1 + k, yy = Math.floor(i / 12), mm = i % 12 + 1; return bd > last(yy, mm) ? num(yy, mm + 1, 1) : num(yy, mm, bd); }; if (at(mon) > ref) mon--; }
    return { full, year: y - y0, count: y - y0 + 1, months: mon, next, left: next - ref, days: ref - birth + 1 };
  }
  /** 연차 k일을 써서 이어 쉬는 구간. 긴 것부터, 길이가 같으면 원래 쉬는 날에서 시작하고 끝나는 것부터. 연차 날짜가 겹치는 구간은 앞선 것 하나만 남긴다 */
  function breaks(k, { from = num(2027, 1, 1), to = num(2028, 1, 2), sat = true } = {}) {
    const all = [], out = [], taken = new Set(), O = n => off(n, sat), ends = x => (O(x.a) ? 0 : 1) + (O(x.b) ? 0 : 1);
    for (let a = from; a <= to; a++) { if (a > from && O(a - 1)) continue; const use = []; let b = a; while (b <= to) { if (!O(b)) { if (use.length === k) break; use.push(b); } b++; } b--; if (use.length === k) all.push({ a, b, len: b - a + 1, use }); }
    for (const x of all.sort((x, y) => y.len - x.len || ends(x) - ends(y) || x.a - y.a)) if (!x.use.some(n => taken.has(n))) { x.use.forEach(n => taken.add(n)); out.push(x); }
    return out;
  }

  // ---------- 달력 그리기
  const two = (lo, sh) => sh && sh !== lo ? `<span class="cal-lo">${lo}</span><span class="cal-sh">${sh}</span>` : lo;
  function marks(n) { const y = ymd(n)[0]; return { h: hol.get(n), t: y === 2027 ? TERMS.find(x => x.n === n) : null, f: y === 2027 ? FOLK.find(x => x.n === n) : null, l: lunar(n), free: free(n) }; }
  function monthTable(y, m, start = 0) {
    const a = num(y, m, 1), N = last(y, m), lead = (wd(a) - start + 7) % 7, rows = Math.ceil((lead + N) / 7), col = w => w === 0 ? 'cal-sun' : w === 6 ? 'cal-sat' : '';
    let h = `<table class="cal-m cal-r${rows}"><caption class="cal-hid">${y}년 ${m}월 달력</caption><thead><tr>${WD.map((_, i) => (i + start) % 7).map(w => `<th scope="col" class="${col(w)}">${WD[w]}</th>`).join('')}</tr></thead><tbody>`;
    for (let r = 0; r < rows; r++) { h += '<tr>'; for (let c = 0; c < 7; c++) { const d = r * 7 + c - lead + 1; if (d < 1 || d > N) { h += '<td class="cal-x"></td>'; continue; } const n = a + d - 1, k = marks(n), w = wd(n);
      h += `<td data-d="${iso(n)}" class="${k.h || w === 0 ? 'cal-sun' : col(w)}"><b>${d}</b>${k.l ? `<span class="cal-lu">${k.l.leap ? '윤' : ''}${k.l.m}.${k.l.d}</span>` : ''}${k.h ? `<span class="cal-ho">${two(k.h.name, SHORT[k.h.name])}</span>` : ''}${k.t ? `<span class="cal-te">${k.t.name}</span>` : ''}${k.f ? `<span class="cal-te">${two(k.f.name, k.f.name === '정월대보름' ? '대보름' : '')}</span>` : ''}${k.free ? `<span class="cal-fr">${two('손 없는 날', '손')}</span>` : ''}</td>`; } h += '</tr>'; }
    return h + '</tbody></table>';
  }
  function miniTable(y, m, start = 0) {
    const a = num(y, m, 1), N = last(y, m), lead = (wd(a) - start + 7) % 7;
    let h = `<table class="cal-mini"><caption class="cal-hid">${y}년 ${m}월</caption><thead><tr>${WD.map((_, i) => (i + start) % 7).map(w => `<th scope="col" class="${w === 0 ? 'cal-sun' : w === 6 ? 'cal-sat' : ''}">${WD[w]}</th>`).join('')}</tr></thead><tbody>`;
    for (let r = 0; r < 6; r++) { h += '<tr>'; for (let c = 0; c < 7; c++) { const d = r * 7 + c - lead + 1; if (d < 1 || d > N) { h += '<td></td>'; continue; } const n = a + d - 1, k = hol.get(n), w = wd(n); h += `<td class="${k ? 'cal-sun cal-hd' : w === 0 ? 'cal-sun' : w === 6 ? 'cal-sat' : ''}">${d}</td>`; } h += '</tr>'; }
    return h + '</tbody></table>';
  }
  const monthSheet = (y, m, start) => `<div class="cal-hdr"><p class="cal-big"><span>${y}년</span> <b>${m}</b><span>월</span></p></div>${monthTable(y, m, start)}`;

  const CAL = { WD, num, ymd, iso, parse, wd, last, ko, hol, off, known, LM, LFROM, LTO, lunar, solar, free, TERMS, FOLK, work, nthWork, addMonths, span, bday, age, breaks, monthTable, miniTable, monthSheet };
  globalThis.CAL = CAL;
  if (typeof document === 'undefined') return;

  // ---------- 화면
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], c = x => Number(x).toLocaleString('en-US');
  const now = new Date(), today = num(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const big = t => `<p class="cal-ans">${t}</p>`, dl = L => `<dl class="cal-out">${L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`, note = t => `<p class="cal-note">${t}</p>`;
  const lun = l => `음력 ${l.y}년 ${l.leap ? '윤' : ''}${l.m}월 ${l.d}일`;
  const dayName = n => { const h = hol.get(n); return h ? ` ${h.name}${h.of ? `(${h.of})` : ''}` : ''; };

  // 오늘 표시
  for (const td of $$(`td[data-d="${iso(today)}"]`)) td.classList.add('cal-now');

  // 인쇄 달력
  for (const box of $$('[data-cal="sheet"]')) {
    const sheet = $('.cal-sheet'), y = +box.dataset.y, m = +box.dataset.m;
    const draw = () => { const on = k => { const e = $(`[data-tg="${k}"]`, box); return !e || e.checked; }, start = $('[data-start]', box).value === '1' ? 1 : 0;
      if (m) sheet.innerHTML = monthSheet(y, m, start); else $$('.cal-mini', sheet).forEach((t, i) => { t.outerHTML = miniTable(y, i + 1, start); });
      for (const k of ['lu', 'te', 'fr']) sheet.classList.toggle('cal-no-' + k, !on(k)); for (const td of $$(`td[data-d="${iso(today)}"]`, sheet)) td.classList.add('cal-now'); return start; };
    box.addEventListener('change', draw); $('[data-go]', box).addEventListener('click', () => { if (!m) reset(); print(); });
    const all = $('[data-all]', box), reset = () => { $$('.cal-twelve').forEach(e => e.remove()); sheet.hidden = false; }; if (all) all.addEventListener('click', () => { reset(); const start = $('[data-start]', box).value === '1' ? 1 : 0, w = document.createElement('div'); w.className = 'cal-twelve'; w.innerHTML = Array.from({ length: 12 }, (_, i) => `<div class="cal-sheet">${monthSheet(y, i + 1, start)}</div>`).join(''); sheet.hidden = true; sheet.after(w); addEventListener('afterprint', reset, { once: true }); print(); });
    draw();
  }

  // 다음 공휴일
  for (const e of $$('[data-cal="next"]')) { const n = [...hol.keys()].sort((a, b) => a - b).find(x => x >= today); if (n !== undefined) e.innerHTML = n === today ? `오늘은 <b>${dayName(n).trim()}</b>입니다.` : `다음 공휴일은 <b>${ko(n)}${dayName(n)}</b>이고 ${n - today}일 남았습니다.`; }

  // 계산기 틀: 칸이 바뀔 때마다 다시 계산한다
  const tool = (name, fn) => { for (const box of $$(`[data-cal="${name}"]`)) { const v = id => { const e = $('#' + id, box); return e.type === 'checkbox' ? e.checked : e.value; }, out = $('output', box), run = () => { out.innerHTML = fn(v, box); }; for (const e of $$('[data-today]', box)) if (!e.value) e.value = iso(today); box.addEventListener('input', run); box.addEventListener('change', run); run(); } };
  const int = s => /^[+-]?\d{1,6}$/.test(String(s).trim()) ? +s : null, BAD = note('날짜를 끝까지 적어 주세요.'), inYear = n => n !== null && n >= num(1900, 1, 1) && n <= num(2200, 12, 31);

  tool('gap', v => {
    const a = parse(v('g1')), b = parse(v('g2')); if (!inYear(a) || !inYear(b)) return BAD; const g = b - a, lo = Math.min(a, b), hi = Math.max(a, b), s = span(lo, hi), part = [s.y && s.y + '년', s.m && s.m + '개월', (s.d || g === 0) && s.d + '일'].filter(Boolean).join(' ');
    return big(g === 0 ? 'D-Day, 같은 날입니다' : `${g > 0 ? 'D-' : 'D+'}${c(Math.abs(g))}`) + dl([['두 날 사이', `${c(Math.abs(g))}일`], ['처음 날도 넣으면', `${c(Math.abs(g) + 1)}일째`], ['해와 달로', part], ['주로', `${c(Math.floor(Math.abs(g) / 7))}주 ${Math.abs(g) % 7}일`]]);
  });
  tool('add', v => {
    const a = parse(v('a1')), k = int(v('a2')), u = v('a3'); if (!inYear(a)) return BAD; if (k === null) return note('더할 수를 숫자로 적어 주세요. 빼려면 -30처럼 적습니다.');
    const n = u === 'd' ? a + k : u === 'w' ? a + k * 7 : addMonths(a, u === 'm' ? k : k * 12); if (!inYear(n)) return note('1900년부터 2200년까지만 계산합니다.');
    let e = n; while (known(e) && off(e)) e++; const L = [['오늘부터', n === today ? '오늘' : n > today ? `${c(n - today)}일 남음` : `${c(today - n)}일 지남`]];
    if (known(n)) L.push(['쉬는 날인지', off(n) ? `${dayName(n).trim() || (wd(n) ? '토요일' : '일요일')}, 쉬는 날` : '평일'], ...(off(n) && known(e) ? [['바로 다음 평일', ko(e)]] : []));
    return big(ko(n)) + dl(L);
  });
  tool('nth', v => { const a = parse(v('n1')); if (!inYear(a)) return BAD; const row = (t, n) => `<tr><th scope="row">${t}</th><td>${ko(n)}</td><td class="cal-nw">${n < today ? '지남' : n === today ? '오늘' : 'D-' + c(n - today)}</td></tr>`, k = int(v('n2'));
    return `${k && k > 0 ? big(`${c(k)}일째: ${ko(a + k - 1)}`) : ''}<table class="cal-tb"><thead><tr><th scope="col">기념일</th><th scope="col">날짜</th><th scope="col">남은 날</th></tr></thead><tbody>${[50, 100, 200, 300, 500, 1000].map(x => row(`${c(x)}일`, a + x - 1)).join('')}${[1, 2, 3, 5, 10].map(x => row(`${x}주년`, addMonths(a, x * 12))).join('')}</tbody></table>`; });

  tool('age', v => {
    const b = parse(v('b1')), r = parse(v('b2')); if (!inYear(b) || !inYear(r)) return BAD; const x = age(b, r); if (!x) return note('기준일이 태어난 날보다 앞섭니다.');
    return big(x.full ? `만 ${x.full}세` : `만 0세 (${x.months}개월)`) + dl([['연 나이', `${x.year}세`], ['세는나이', `${x.count}세`], ['다음 생일', `${ko(x.next)}, ${x.left}일 남음`], ['태어난 날부터', `${c(x.days)}일째, ${c(x.months)}개월`]]) + (ymd(b)[1] === 2 && ymd(b)[2] === 29 ? note('2월 29일생은 평년에 3월 1일 0시부터 한 살을 더해 계산했습니다.') : '');
  });

  tool('work', v => {
    const a = parse(v('w1')), b = parse(v('w2')), sat = v('w3') === '6'; if (a === null || b === null) return BAD; if (!known(a) || !known(b)) return note('2026년과 2027년 날짜만 계산합니다. 2028년 공휴일은 2028년 월력요항이 나온 뒤에 넣습니다.'); if (b < a) return note('마지막 날이 처음 날보다 앞섭니다.');
    const words = v('w4').split(/[\s,]+/).filter(Boolean), extra = new Set(), bad = []; for (const w of words) { const m = /^(?:(\d{4})[-./])?(\d{1,2})[-./](\d{1,2})\.?$/.exec(w); let hit = 0; if (m) for (const y of m[1] ? [+m[1]] : YEARS) { const n = num(y, +m[2], +m[3]), z = ymd(n); if (z[1] === +m[2] && z[2] === +m[3]) { hit = 1; if (n >= a && n <= b) extra.add(n); } } if (!hit) bad.push(w); }
    const r = work(a, b, { sat, extra });
    return big(`근무일 ${c(r.work)}일`) + dl([['전체 날수', `${c(r.days)}일`], [sat ? '일요일' : '토요일과 일요일', `${sat ? r.sun : r.sat + r.sun}일`], [`${sat ? '월~토' : '평일'}에 걸린 공휴일`, `${r.hol}일${r.names.length ? `<small>${r.names.map(([n, h]) => `${ymd(n)[1]}/${ymd(n)[2]} ${h.of ? h.of + ' 대체' : h.name}`).join(', ')}</small>` : ''}`], ...(words.length ? [['따로 뺀 날', `${r.extra}일`]] : [])]) + (bad.length ? note('읽지 못한 날짜가 있습니다. 5/4처럼 적어 주세요.') : '');
  });
  tool('nwork', v => { const a = parse(v('x1')), k = int(v('x2')), sat = v('x3') === '6'; if (a === null) return BAD; if (!k) return note('근무일 수를 숫자로 적어 주세요. 앞으로 거슬러 세려면 -10처럼 적습니다.'); const n = known(a) ? nthWork(a, k, sat) : null; return n === null ? note('2026년과 2027년 안에서만 계산합니다.') : big(ko(n)) + dl([['달력 날수로', `${c(Math.abs(n - a))}일 ${k > 0 ? '뒤' : '앞'}`]]); });

  tool('s2l', v => { const n = parse(v('s1')); if (n === null) return BAD; const l = lunar(n); return l ? big(lun(l)) + dl([['양력', ko(n)], ['그 달의 길이', l.len === 30 ? '30일까지 있는 큰달' : '29일까지 있는 작은달'], ['손 없는 날인지', free(n) ? '손 없는 날' : '아님']]) : note('2026년 1월 19일부터 2029년 1월 14일까지만 바꿉니다.'); });
  tool('l2s', v => { const m = +v('l2'), d = +v('l3'), L = []; for (const y of [2025, 2026, 2027, 2028]) for (const leap of [false, true]) { const r = LM.find(r => r[0] === y && r[1] === m && r[2] === leap); if (!r) continue; const n = solar(y, m, d, leap); L.push([`음력 ${y}년${leap ? ' 윤달' : ''}`, n === null ? `이 해의 ${m}월은 29일까지라 30일이 없음. 29일은 ${ko(r[3] + 28)}` : `${ko(n)}${dayName(n)}`]); } const x = solar(2027, m, d); return (x === null ? '' : `<p class="cal-note">음력 2027년 ${m}월 ${d}일은 양력으로</p>`) + big(x === null ? `2027년 음력 ${m}월에는 30일이 없습니다` : `${ko(x)}`) + (L.length ? dl(L) : note('이 달의 자료는 없습니다.')); });

  tool('leave', v => { const k = +v('k1'), sat = v('k2') !== '6', L = breaks(k, { sat }).slice(0, 6); return `<table class="cal-tb"><thead><tr><th scope="col">쉬는 기간</th><th scope="col">며칠</th><th scope="col">연차 쓰는 날</th></tr></thead><tbody>${L.map(x => `<tr><th scope="row">${ko(x.a, false)} ~ ${ko(x.b, ymd(x.b)[0] > 2027)}</th><td><b>${x.len}일</b></td><td>${x.use.map(n => ko(n, false)).join(', ')}</td></tr>`).join('')}</tbody></table>`; });
})();
