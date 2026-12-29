/* 소방 계산기. 계산은 FireCalc에 모으고, 쪽에서는 form[data-fire]와 output을 이어 준다. node 시험도 이 파일을 그대로 쓴다 */
(function (G) {
  'use strict';
  const N = v => { const n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) && n > 0 ? n : 0; };
  const f = (n, d = 2) => Number(n.toFixed(d)).toLocaleString('en-US', { maximumFractionDigits: d });
  const up = x => Math.ceil(x - 1e-9), down2 = x => Math.floor(x * 100 + 1e-9) / 100;
  const out = (big, rows, notes) => ({ big, rows: rows.filter(Boolean), notes: (notes || []).filter(Boolean) });
  const bad = m => ({ big: m, rows: [], notes: [], bad: true });

  /* ---------- 감지기 (NFTC 203) */
  const SPOT = { cs1: ['차동식 스포트형 1종', 0], cs2: ['차동식 스포트형 2종', 1], bo1: ['보상식 스포트형 1종', 2], bo2: ['보상식 스포트형 2종', 3], js0: ['정온식 스포트형 특종', 4], js1: ['정온식 스포트형 1종', 5], js2: ['정온식 스포트형 2종', 6] };
  const SPOTM2 = { low: { y: [90, 70, 90, 70, 70, 60, 20], n: [50, 40, 50, 40, 40, 30, 15] }, high: { y: [45, 35, 45, 35, 35, 30, 0], n: [30, 25, 30, 25, 25, 15, 0] } };
  const SEMI = { low: { y: [65, 36], n: [40, 23] }, high: { y: [50, 36], n: [30, 23] } };
  const SMOKE = { sm1: ['연기감지기 1종', 150, 75, 20], sm2: ['연기감지기 2종', 150, 75, 15], sm3: ['연기감지기 3종', 50, 0, 4] };
  function detUnit(kind, h, fr) { // 감지기 하나가 맡는 바닥면적. 달 수 없으면 0
    const k = fr ? 'y' : 'n';
    if (SPOT[kind]) return h >= 8 ? 0 : SPOTM2[h < 4 ? 'low' : 'high'][k][SPOT[kind][1]];
    if (SMOKE[kind]) { const s = SMOKE[kind]; return h >= s[3] ? 0 : h < 4 ? s[1] : s[2]; }
    if (kind === 'se1' || kind === 'se2') return h >= 15 ? 0 : SEMI[h < 8 ? 'low' : 'high'][k][kind === 'se1' ? 0 : 1];
    if (kind === 'tc') return h >= 15 ? 0 : fr ? 22 : 18;
    return 0;
  }
  function detCount(kind, h, fr, a) {
    const u = detUnit(kind, h, fr); if (!u) return 0;
    if (kind === 'tc') return Math.max(4, up(a / u));
    if (kind === 'se1' || kind === 'se2') return Math.max(h < 8 && a <= u ? 1 : 2, up(a / u));
    return up(a / u);
  }
  const DETNAME = k => (SPOT[k] || SMOKE[k] || { se1: ['열반도체식 1종'], se2: ['열반도체식 2종'], tc: ['열전대식'] }[k])[0];
  function detector(v) {
    const h = N(v.h), fr = v.fr !== 'n', rooms = String(v.rooms || '').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').split(/[\s,;/]+/).map(N).filter(Boolean); // 1,200은 한 방이다
    if (!h || !rooms.length) return bad('부착 높이와 방 면적을 넣어 주세요');
    const u = detUnit(v.kind, h, fr), name = DETNAME(v.kind);
    if (!u) return out('이 높이에는 달 수 없음', [['고른 감지기', name + ', 부착 높이 ' + f(h) + 'm'], ['다른 감지기', h >= 20 ? '불꽃감지기, 광전식(분리형, 공기흡입형) 가운데 아날로그방식' : h >= 15 ? '연기감지기 1종, 연기복합형, 불꽃감지기' : h >= 8 ? '차동식 분포형, 연기감지기 1종과 2종, 연기복합형, 불꽃감지기' : '차동식·보상식 스포트형, 정온식 특종과 1종, 연기감지기 1종과 2종', 'NFTC 203 표 2.4.1']]);
    const c = rooms.map(a => detCount(v.kind, h, fr, a)), sum = c.reduce((a, b) => a + b, 0), seg = v.kind === 'tc' ? '열전대부' : /^se/.test(v.kind) ? '감지부' : '감지기', ref = SPOT[v.kind] ? '표 2.4.3.5' : SMOKE[v.kind] ? '표 2.4.3.10.1' : v.kind === 'tc' ? '2.4.3.8.1' : '표 2.4.3.9.1';
    return out(seg + ' ' + sum + '개 이상', [['1개가 맡는 넓이', f(u) + '㎡', 'NFTC 203 ' + ref], ['방마다', rooms.map((a, i) => f(a) + '㎡ → ' + c[i] + '개').join(', ')], rooms.length > 1 && ['합쳐서 나누면', up(rooms.reduce((a, b) => a + b, 0) / u) + '개로 나오지만, 감지구역은 벽과 보로 나뉘므로 방마다 올림합니다']],
      [v.kind === 'tc' && '열전대부는 감지구역이 작아도 4개 이상 답니다.', /^se/.test(v.kind) && '표 면적의 2배 이하인 곳은 2개 이상이고, 높이 8m 미만이면서 표 면적 이하인 곳만 1개로 됩니다.', '벽에서 튀어나온 보, 환기구, 복도와 계단은 이 셈에 들어 있지 않습니다.']);
  }
  function corridor(v) {
    const d = N(v.len), s = N(v.ver), k3 = v.kind === 'sm3'; if (!d && !s) return bad('복도 길이나 계단 높이를 넣어 주세요');
    const a = k3 ? 20 : 30, b = k3 ? 10 : 15, x = d ? up(d / a) : 0, y = s ? up(s / b) : 0;
    return out('연기감지기 ' + (x + y) + '개 이상', [d && ['복도·통로', '보행거리 ' + f(d) + 'm ÷ ' + a + 'm → ' + x + '개', 'NFTC 203 2.4.3.10.2'], s && ['계단·경사로', '수직거리 ' + f(s) + 'm ÷ ' + b + 'm → ' + y + '개', 'NFTC 203 2.4.3.10.2']], [d > 0 && d < 30 && '30m 미만 복도는 연기감지기를 꼭 달아야 하는 곳(2.4.2.2)에서 빠집니다.']);
  }

  /* ---------- 소화기 (NFTC 101, 608) [이름, 기준면적, 감소가 되는 곳인가] */
  const EXT = { amuse: ['위락시설', 30, 0], hall: ['공연장, 집회장, 관람장', 50, 0], heri: ['문화재', 50, 1], med: ['의료시설', 50, 0], fun: ['장례식장', 50, 1], near: ['근린생활시설', 100, 0], sale: ['판매시설', 100, 0], trans: ['운수시설', 100, 0], lodge: ['숙박시설', 100, 0], old: ['노유자시설', 100, 0], show: ['전시장', 100, 0], apt: ['공동주택', 100, 0], office: ['업무시설', 100, 0], bcast: ['방송통신시설', 100, 0], fac: ['공장', 100, 1], ware: ['창고시설', 100, 1], car: ['항공기 및 자동차 관련 시설', 100, 0], tour: ['관광휴게시설', 100, 0], edu: ['교육연구시설', 200, 0], sport: ['운동시설', 200, 0], etc: ['그 밖의 것', 200, 1] };
  function extinguisher(v) {
    const e = EXT[v.use] || EXT.near, a = N(v.area), per = N(v.per) || 1, apt = v.use === 'apt', dbl = v.fire === 'y' && !apt, rooms = Math.floor(N(v.rooms)), kit = N(v.kit);
    if (!a) return bad('층 바닥면적을 넣어 주세요');
    const base = e[1] * (dbl ? 2 : 1); let u = up(a / base), cut = 0; const can = e[2] && v.hi !== 'y';
    if (can && v.cut === 'sys') cut = 2 / 3; if (can && v.cut === 'big') cut = 1 / 2;
    const need = up(u * (1 - cut)), n = up(need / per), k = kit ? up(kit / 25) : 0, kn = kit ? up(k / per) : 0;
    return out('소화기 ' + n + '개 이상' + (rooms ? ' + 방 ' + rooms + '개' : '') + (kn ? ' + 주방·보일러실 ' + kn + '개' : ''), [['기준면적', f(base) + '㎡마다 1단위' + (dbl ? ' (내화구조이고 불연·준불연·난연 마감이라 2배)' : ''), apt ? 'NFTC 608 2.1.1.1' : 'NFTC 101 표 2.1.1.2'], ['필요한 능력단위', f(a) + ' ÷ ' + f(base) + ' → ' + u + '단위' + (cut ? ', 줄여서 ' + need + '단위' : ''), cut && 'NFTC 101 2.2.1'], ['개수', need + '단위 ÷ ' + f(per) + '단위 → ' + n + '개'], kn && ['주방·보일러실 추가', f(kit) + '㎡ ÷ 25㎡ → ' + k + '단위, ' + kn + '개', 'NFTC 101 표 2.1.1.3'], rooms && ['33㎡ 이상인 방', '층에 두는 것과 따로 ' + rooms + '곳에 1개씩 더', 'NFTC 101 2.1.1.4.1'], ['거리 확인', '어느 자리에서나 보행거리 20m 안(대형은 30m)', 'NFTC 101 2.1.1.4.2']],
      [v.cut !== 'no' && !can && (apt ? '아파트등에는 소화기 감소 규정을 쓰지 않습니다(NFTC 608 2.1.1.4).' : '이 용도나 11층 이상인 부분은 다른 소화설비가 있어도 소화기를 줄일 수 없습니다(2.2.1 단서).'), apt && '아파트는 세대마다, 승강장과 복도 같은 공용부마다 답니다(NFTC 608 2.1.1.2). 위 개수가 세대 수보다 적으면 세대 수를 따릅니다.', kn && '음식점 같은 곳의 주방에는 그 가운데 1개 이상을 주방용(K급)으로 둡니다.', '한 층 기준입니다. 층마다 따로 셈합니다.']);
  }

  /* ---------- 스프링클러헤드 (NFTC 103, 608, 609, 103A, 503) */
  const HEAD = { stage: ['무대부, 특수가연물을 두는 곳', 1.7, 'NFTC 103 2.7.3.1'], etc: ['그 밖의 건축물', 2.1, 'NFTC 103 2.7.3'], fire: ['내화구조 건축물', 2.3, 'NFTC 103 2.7.3.2'], apt: ['아파트 세대 안', 2.6, 'NFTC 608 2.3.1.4'], w17: ['창고, 특수가연물', 1.7, 'NFTC 609 2.3.5.1'], w21: ['창고, 그 밖', 2.1, 'NFTC 609 2.3.5.1'], w23: ['창고, 내화구조', 2.3, 'NFTC 609 2.3.5.1'], simple: ['간이헤드', 2.3, 'NFTC 103A 2.6.1.3'], con: ['연결살수설비 전용헤드', 3.7, 'NFTC 503 2.3.2.2'] };
  function grid(r, w, l, a) { // 벽까지는 간격의 절반. a를 주면 그 간격으로 놓고 다른 쪽을 구한다
    const S = 2 * r * Math.SQRT1_2, sq = { nx: up(w / S), ny: up(l / S) }; sq.n = sq.nx * sq.ny;
    let best = sq; const max = up(w / (2 * r)) + 40;
    for (let nx = 1; nx <= max; nx++) { const x = w / nx; if (x >= 2 * r) continue; const y = Math.sqrt(4 * r * r - x * x), ny = up(l / y); if (nx * ny < best.n) best = { nx, ny, n: nx * ny }; if (nx > sq.nx + 6) break; }
    return { S, sq, best };
  }
  function sprinkler(v) {
    const h = HEAD[v.place] || HEAD.etc, w = N(v.w), l = N(v.l); if (!w || !l) return bad('가로와 세로를 넣어 주세요'); if (w * l > 1e6) return bad('방 하나의 크기를 넣어 주세요');
    const g = grid(h[1], w, l), b = g.best;
    return out('정방형으로 ' + g.sq.n + '개', [['수평거리 r', f(h[1], 1) + 'm 이하', h[2]], ['헤드 간격 S', '2 × ' + h[1] + ' × cos45° = ' + down2(g.S) + 'm 이하'], ['배치', '가로 ' + g.sq.nx + '개 × 세로 ' + g.sq.ny + '개, 간격 ' + down2(w / g.sq.nx) + 'm × ' + down2(l / g.sq.ny) + 'm, 벽까지 그 절반'], b.n < g.sq.n && ['장방형으로 줄이면', '가로 ' + b.nx + '개 × 세로 ' + b.ny + '개 = ' + b.n + '개, 간격 ' + down2(w / b.nx) + 'm × ' + down2(l / b.ny) + 'm (대각선 ' + (Math.ceil(Math.hypot(w / b.nx, l / b.ny) * 100 - 1e-6) / 100) + 'm ≤ ' + f(2 * h[1], 1) + 'm)']],
      ['가로세로가 반듯하고 장애물이 없는 방을 기준으로 한 개수입니다. 보, 덕트, 조명, 칸막이가 있으면 헤드가 늘어납니다.']);
  }
  function heads(v) { // 설치장소별 기준개수
    const M = { fac30: 30, fac20: 20, sale30: 30, near20: 20, hi20: 20, lo10: 10, up11: 30, apt: 10 };
    return M[v] || 0;
  }

  /* ---------- 수원 */
  function water(v) {
    const T = v.type, hy = Math.floor(N(v.hy)), ho = Math.floor(N(v.ho)), std = heads(v.sp), inst = Math.floor(N(v.inst)), wsp = Math.floor(N(v.wsp)), rows = []; let sum = 0, roof = 0, q = 0; const one = T === 'h30' ? 40 : T === 'h50' ? 60 : 20;
    if (hy) { const cap = T === 'h30' || T === 'h50' ? 5 : 2, k = T === 'h30' || T === 'ware' ? 5.2 : T === 'h50' ? 7.8 : 2.6, n = Math.min(hy, cap); sum += n * k; roof += n * k; q += n * 130; rows.push(['옥내소화전', n + '개 × ' + k + '㎥ = ' + f(n * k) + '㎥', T === 'ware' ? 'NFTC 609 2.2.1' : T === 'low' ? 'NFTC 102 2.1.1' : 'NFTC 604 2.1.1']); }
    if (T === 'ware') { if (wsp) { const k = v.rack === 'y' ? 9.6 : 3.2, n = Math.min(wsp, 30); sum += n * k; roof += n * k; q += n * 160; rows.push(['라지드롭형 스프링클러', n + '개 × ' + k + '㎥ = ' + f(n * k) + '㎥', 'NFTC 609 2.3.2.1']); } }
    else if (std) { const k = T === 'h30' ? 3.2 : T === 'h50' ? 4.8 : 1.6, s = T === 'low' ? std : v.sp === 'apt' ? 10 : 30, n = inst ? Math.min(s, inst) : s; sum += n * k; roof += n * k; q += n * 80; rows.push(['스프링클러', '기준개수 ' + n + '개 × ' + k + '㎥ = ' + f(n * k) + '㎥', T === 'low' ? 'NFTC 103 2.1.1.1' : 'NFTC 604 2.2.1']); }
    if (ho) { const n = Math.min(ho, 2); sum += n * 7; q += n * 350; rows.push(['옥외소화전', n + '개 × 7㎥ = ' + f(n * 7) + '㎥', 'NFTC 109 2.1.1']); }
    if (!rows.length) return bad('있는 설비의 개수를 넣어 주세요');
    rows.push(['펌프 토출량 합', f(q) + 'L/min', '옥내소화전 130, 스프링클러 80(창고 160), 옥외소화전 350L/min씩']);
    if (roof) rows.push(['옥상수조', f(roof) + '㎥ ÷ 3 = ' + f(Math.ceil(roof / 3 * 100 - 1e-6) / 100) + '㎥ 이상을 옥상에 따로', 'NFTC 102 2.1.2, 103 2.1.2']);
    return out('수원 ' + f(sum) + '㎥ 이상', rows, [one > 20 && '고층건축물이라 ' + one + '분 기준입니다.', '여러 설비가 수조를 같이 쓸 때 더하는 셈입니다. 고정식 설비가 방화벽과 방화문으로 나뉜 곳은 가장 큰 것만 볼 수 있습니다(NFTC 102 2.9.1).', roof && '옥상수조를 두지 않아도 되는 경우가 따로 있습니다. 지하층만 있는 건축물, 높이 10m 이하 등은 NFTC 102 2.1.2의 단서를 보세요.']);
  }
  function tank(v) { // 소화수조 (NFTC 402, 609)
    const a = N(v.area), g = N(v.low), w = v.ware === 'y'; if (!a) return bad('연면적을 넣어 주세요');
    const b = w ? 5000 : g >= 15000 ? 7500 : 12500, n = up(a / b), m = n * 20, c = m < 40 ? 1 : m < 100 ? 2 : 3;
    return out('저수량 ' + m + '㎥ 이상', [['기준면적', f(b) + '㎡', w ? 'NFTC 609 2.7.1' : 'NFTC 402 표 2.1.2'], ['계산', f(a) + ' ÷ ' + f(b) + ' → ' + n + ', ' + n + ' × 20㎥ = ' + m + '㎥', 'NFTC 402 2.1.2'], ['채수구', c + '개', 'NFTC 402 표 2.1.3.2.1'], ['흡수관투입구', (m < 80 ? 1 : 2) + '개 이상', 'NFTC 402 2.1.3.1'], ['가압송수장치를 둘 때', '1분에 ' + f(c * 1100) + 'L 이상', 'NFTC 402 표 2.2.1']]);
  }

  /* ---------- 부속실 제연 (NFTC 501A) */
  function smoke(v) {
    const w = N(v.w), h = N(v.h), n = Math.floor(N(v.n)) || 1, L = N(v.len), ZONE = { both: [0.5, '계단실과 부속실을 함께, 또는 계단실만'], room: [0.7, '부속실만, 거실에 면함'], hall: [0.5, '부속실만, 방화구조 복도에 면함'] }[v.zone] || [0.7, ''];
    if (!w || !h) return bad('출입문의 폭과 높이를 넣어 주세요');
    const A = w * h, Q = A * ZONE[0], fl = n > 20 ? 2 : 1, k = L > 100 ? 1.2 : 1;
    return out('방연풍속 ' + ZONE[0] + '㎧ 이상', [['제연구역', ZONE[1], 'NFTC 501A 표 2.7.1'], ['문 1개의 풍량 QN', f(A, 3) + '㎡ × ' + ZONE[0] + '㎧ = ' + f(Q, 3) + '㎥/s'], ['방연풍량', '부속실 ' + n + '개 → ' + fl + '개 층 이상, 층마다 문이 1개면 ' + f(Q * fl, 3) + '㎥/s (' + f(Q * fl * 3600, 0) + '㎥/h)', 'NFTC 501A 2.6.1'], ['차압', (v.sp === 'y' ? '12.5' : '40') + '㎩ 이상, 문을 여는 힘 110N 이하', 'NFTC 501A 2.3.1, 2.3.2'], ['배출 수직풍도(자연배출)', 'QN ÷ 2' + (k > 1 ? ' × 1.2' : '') + ' = ' + f(Q / 2 * k, 3) + '㎡ 이상', 'NFTC 501A 2.11.1.4.1'], ['배출 수직풍도(기계배출)', '풍속 15㎧ 이하 → ' + f(Q / 15, 3) + '㎡ 이상', 'NFTC 501A 2.11.1.4.2'], ['배출구 개폐기', 'QN ÷ 2.5 = ' + f(Q / 2.5, 3) + '㎡ 이상', 'NFTC 501A 2.12.1.2']],
      ['급기량은 여기에 누설량을 더해 정합니다. 누설 틈새는 아래 계산기로 구합니다.']);
  }
  const GAP = { in: ['외여닫이문, 제연구역 안쪽으로 열림', 5.6, 0.01], out: ['외여닫이문, 제연구역 바깥쪽으로 열림', 5.6, 0.02], two: ['쌍여닫이문', 9.2, 0.03], lift: ['승강기 출입문', 8, 0.06] };
  function gapOf(kind, L) { const g = GAP[kind]; return Math.max(L, g[1]) / g[1] * g[2]; }
  function gap(v) {
    const g = GAP[v.kind] || GAP.in, L = N(v.L), n = Math.floor(N(v.n)) || 1; if (!L) return bad('틈새 길이를 넣어 주세요');
    const a = gapOf(v.kind in GAP ? v.kind : 'in', L);
    return out('틈새 ' + f(a * n, 4) + '㎡', [['식', 'A = (L / ℓ) × Ad', 'NFTC 501A 2.9.1.1'], ['넣은 값', 'L ' + f(Math.max(L, g[1])) + 'm, ℓ ' + g[1] + ', Ad ' + g[2]], ['문 1개', f(a, 4) + '㎡'], n > 1 && ['문 ' + n + '개', f(a * n, 4) + '㎡']], [L < g[1] && '틈새 길이가 ' + g[1] + 'm보다 짧으면 ' + g[1] + 'm로 셈합니다.']);
  }

  /* ---------- 수용인원 (소방시설법 시행령 별표 7) */
  function people(v) {
    const s = Math.floor(N(v.staff)), one = Math.floor(N(v.one)), two = Math.floor(N(v.two)), a = N(v.area), seat = Math.floor(N(v.seat)), b = N(v.bench), k = v.kind; let n = 0, t = '', r = [];
    const R = x => Math.round(x + 1e-9);
    if (k === 'bed') { n = s + one + two * 2; t = '종사자 ' + s + ' + 1인용 침대 ' + one + ' + 2인용 침대 ' + two + ' × 2'; if (!one && !two) return bad('침대 수를 넣어 주세요'); }
    else if (k === 'floor') { if (!a) return bad('바닥면적을 넣어 주세요'); n = s + a / 3; t = '종사자 ' + s + ' + ' + f(a) + '㎡ ÷ 3㎡'; }
    else if (k === 'class') { if (!a) return bad('바닥면적을 넣어 주세요'); n = a / 1.9; t = f(a) + '㎡ ÷ 1.9㎡'; }
    else if (k === 'hall') { if (!a && !seat && !b) return bad('바닥면적이나 의자 수를 넣어 주세요'); n = a / 4.6 + seat + b / 0.45; t = [a && f(a) + '㎡ ÷ 4.6㎡', seat && '고정식 의자 ' + seat, b && '긴 의자 ' + f(b) + 'm ÷ 0.45m'].filter(Boolean).join(' + '); }
    else { if (!a) return bad('바닥면적을 넣어 주세요'); n = a / 3; t = f(a) + '㎡ ÷ 3㎡'; }
    const p = R(n); r = [['계산', t + ' = ' + f(n)], ['반올림', p + '명', '소방시설법 시행령 별표 7 비고 2']];
    return out('수용인원 ' + f(p, 0) + '명', r, ['바닥면적에서 복도, 계단, 화장실은 뺍니다. 복도는 준불연재료 이상으로 바닥에서 천장까지 벽으로 나뉜 곳만 뺄 수 있습니다.', p >= 100 && '100명 이상이면 문화 및 집회시설, 종교시설, 운동시설은 스프링클러 설치 대상에 들어갈 수 있습니다.']);
  }

  /* ---------- 소방안전관리자 등급과 인원 (화재예방법 시행령 별표 4, 5) */
  function grade(v) {
    const upF = Math.floor(N(v.up)), dn = Math.floor(N(v.down)), h = N(v.h), a = N(v.area), apt = v.type === 'apt', villa = v.type === 'villa', sp = v.type === 'special' || v.type === 'duct', gas = N(v.gas);
    if (!sp) {
      if (apt) { if (upF >= 50 || h >= 200) return ['특급', upF >= 50 ? '지상 50층 이상인 아파트' : '높이 200m 이상인 아파트', '별표 4 제1호가목1)']; }
      else { if (upF + dn >= 30 || h >= 120) return ['특급', upF + dn >= 30 ? '지하층을 포함해 30층 이상' : '높이 120m 이상', '별표 4 제1호가목2)']; if (a >= 100000) return ['특급', '연면적 10만㎡ 이상', '별표 4 제1호가목3)']; }
      if (apt) { if (upF >= 30 || h >= 120) return ['1급', upF >= 30 ? '지상 30층 이상인 아파트' : '높이 120m 이상인 아파트', '별표 4 제2호가목1)']; }
      else { if (a >= 15000 && !villa) return ['1급', '연면적 1만5천㎡ 이상', '별표 4 제2호가목2)', 'area']; if (upF >= 11) return ['1급', '지상층이 11층 이상', '별표 4 제2호가목3)', 'floor']; }
      if (gas >= 1000) return ['1급', '가연성 가스 1천톤 이상', '별표 4 제2호가목4)'];
    }
    if (v.type === 'duct') return ['2급', '지하구', '별표 4 제3호가목3)'];
    if (v.type === 'wood') return ['2급', '보물 또는 국보로 지정된 목조건축물', '별표 4 제3호가목5)'];
    if (v.sys === 'water') return ['2급', '옥내소화전, 스프링클러 또는 물분무등소화설비 설치 대상', '별표 4 제3호가목1)'];
    if (gas >= 100) return ['2급', '가연성 가스 100톤 이상', '별표 4 제3호가목2)'];
    if (v.sys === 'alarm') return ['3급', '자동화재탐지설비 또는 간이스프링클러설비 설치 대상', '별표 4 제4호가목'];
    return null;
  }
  function assist(v) { // 보조자
    const a = N(v.area), house = Math.floor(N(v.house)), T = v.type;
    if (T === 'apt' && house >= 300) { const n = 1 + Math.floor((house - 300) / 300); return [n, f(house) + '세대: 1명 + 초과 300세대마다 1명', '별표 5 제3호가목']; }
    if (T !== 'apt' && T !== 'villa' && a >= 15000) { const u = v.team === 'y' ? 30000 : 15000, n = 1 + Math.floor((a - 15000) / u); return [n, f(a) + '㎡: 1명 + 초과 ' + f(u) + '㎡마다 1명', '별표 5 제3호나목']; }
    if (v.use && v.use !== 'no') { if (v.use === 'lodge' && v.small === 'y') return [0, '바닥면적 합계 1,500㎡ 미만이고 관계인이 24시간 상시 근무하는 숙박시설은 제외', '별표 5 제1호다목5)']; return [1, '기숙사, 의료, 노유자, 수련, 숙박시설', '별표 5 제3호다목']; }
    return [0, T === 'apt' ? '300세대 미만' : '보조자 선임 대상이 아님', '별표 5 제1호'];
  }
  const QUAL = { 특급: '소방기술사, 소방시설관리사, 소방설비기사 취득 뒤 1급 대상에서 5년(산업기사는 7년) 근무, 소방공무원 20년, 특급 시험 합격 가운데 하나를 갖추고 특급 자격증을 받은 사람', '1급': '소방설비기사, 소방설비산업기사, 소방공무원 7년, 1급 시험 합격 가운데 하나를 갖추고 1급 자격증을 받은 사람. 특급 자격증도 됨', '2급': '위험물기능장·산업기사·기능사, 소방공무원 3년, 2급 시험 합격, 기업활동 규제완화 특별조치법에 따른 선임(그 기간에만) 가운데 하나를 갖추고 2급 자격증을 받은 사람. 특급과 1급 자격증도 됨', '3급': '소방공무원 1년, 3급 시험 합격, 기업활동 규제완화 특별조치법에 따른 선임(그 기간에만) 가운데 하나를 갖추고 3급 자격증을 받은 사람. 특급, 1급, 2급 자격증도 됨' };
  function manager(v) {
    const g = grade(v); if (!N(v.up) && v.type !== 'duct') return bad('지상층 수를 넣어 주세요');
    if (!g) return out('선임 대상이 아닌 것으로 나옴', [['까닭', '특급부터 3급까지의 범위에 들지 않음', '화재예방법 시행령 별표 4']], ['소방시설 설치 대상인지 잘못 고르면 결과가 달라집니다. 특정소방대상물별 소방시설 찾기에서 먼저 확인해 주세요.', '선임 대상이 아니어도 관계인은 피난시설과 소방시설을 관리해야 합니다(화재예방법 제24조제5항).']);
    const s = assist(v), full = g[0] === '특급' || g[0] === '1급', dae = g[0] === '2급' || g[0] === '3급' || (g[3] === 'floor' && v.type !== 'apt' && N(v.area) < 15000);
    return out(g[0] + ' 1명' + (s[0] ? ', 보조자 ' + s[0] + '명' : ''), [['등급', g[0] + ': ' + g[1], '화재예방법 시행령 ' + g[2]], ['소방안전관리자', '1명 이상'], ['보조자', s[0] ? s[0] + '명 이상. ' + s[1] : '없음. ' + s[1], '화재예방법 시행령 ' + s[2]], ['될 수 있는 사람', QUAL[g[0]], '화재예방법 시행령 별표 4'], ['업무 대행', dae ? '관리업자에게 맡길 수 있음(피난·방화시설과 소방시설 관리)' : '맡길 수 없음', '화재예방법 시행령 제28조'], ['겸직', full ? '다른 안전관리자와 겸할 수 없음' : '전담 대상이 아님', '화재예방법 시행령 제26조'], ['기한', '사용승인이나 해임한 날부터 30일 안에 선임, 선임한 날부터 14일 안에 신고', '화재예방법 시행규칙 제14조, 법 제26조']],
      [s[0] === 1 && v.use && v.use !== 'no' && '밤이나 휴일에 쓰지 않는 곳이라고 관할 소방서장이 확인하면 보조자를 두지 않을 수 있습니다.']);
  }

  /* ---------- 자체점검 (소방시설법 시행규칙 제23조, 별표 3) */
  const mon = (m, k) => (m - 1 + k) % 12 + 1;
  const D = s => { const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || '')); if (!m) return null; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCMonth() === +m[2] - 1 ? d : null; };
  const day = d => d.getUTCFullYear() + '. ' + (d.getUTCMonth() + 1) + '. ' + d.getUTCDate() + '.(' + '일월화수목금토'[d.getUTCDay()] + ')';
  const plus = (d, n) => new Date(d.getTime() + n * 864e5);
  function work(d, n) { let x = d; while (n) { x = plus(x, 1); const w = x.getUTCDay(); if (w && w !== 6) n--; } return x; } // 토요일과 일요일만 뺀다
  function check(v) {
    const d = D(v.day); if (!d) return bad('사용승인일을 넣어 주세요'); const m = d.getUTCMonth() + 1, sp = v.grade === 'sp', full = v.full === 'y', rows = [];
    if (v.grade === 'no') return out('작동점검 대상에서 빠짐', [['까닭', '소방안전관리자를 선임하지 않는 특정소방대상물', '별표 3 제2호가목1)'], full && ['종합점검', '스프링클러설비 같은 종합점검 대상 조건에 들면 소방안전관리자 선임 대상인지 다시 확인', '별표 3 제3호가목']]);
    if (full) { rows.push(['종합점검', sp ? '반기에 1회 이상. 기준이 되는 달은 ' + m + '월' : '해마다 ' + m + '월', '별표 3 제3호다목, 라목']); rows.push(['작동점검', sp ? '특급은 작동점검 대상에서 제외' : '종합점검을 받은 달부터 6개월이 되는 달. ' + m + '월에 받았으면 ' + mon(m, 6) + '월', sp ? '별표 3 제2호가목3)' : '별표 3 제2호라목1)']); }
    else rows.push(['작동점검', sp ? '특급은 작동점검 대상에서 제외' : '해마다 ' + m + '월 말일까지', sp ? '별표 3 제2호가목3)' : '별표 3 제2호라목2)'], ['종합점검', '종합점검 대상 조건에 들지 않으면 하지 않음', '별표 3 제3호가목']);
    rows.push(['처음 지은 건축물', '사용할 수 있게 된 날부터 60일 안에 최초점검. ' + day(d) + '부터 세면 ' + day(plus(d, 60)) + '까지', '별표 3 제1호나목1)']);
    return out(sp ? '종합점검 반기 1회' : full ? '종합 ' + m + '월, 작동 ' + mon(m, 6) + '월' : '작동점검 ' + m + '월 말일까지', rows, ['사용승인일은 건축물관리대장에 적힌 날을 씁니다.', '최초점검을 뺀 작동점검과 종합점검은 사용승인한 해의 다음 해부터 합니다(별표 3 비고 2).', full && '다중이용업 때문에 나중에 종합점검 대상이 된 곳은 그다음 해부터 합니다.']);
  }
  function report(v) {
    const d = D(v.end); if (!d) return bad('점검이 끝난 날을 넣어 주세요'); const a = work(d, 10), b = work(d, 15), own = v.who === 'own', late = d >= Date.UTC(2027, 2, 5);
    return out('소방서 보고 ' + day(b) + '까지', [!own && ['관리업자가 관계인에게', day(a) + '까지 결과 보고서 제출(10일)', '시행규칙 제23조제1항'], ['관계인이 소방서에', day(b) + '까지 보고(15일)', '시행규칙 제23조제2항'], ['붙일 서류', own ? '이행계획서' : '점검인력 배치확인서, 이행계획서' + (late ? ', 자체점검 계약서' : ''), '시행규칙 제23조제2항'], ['기록표 게시', '보고한 날부터 10일 안에', '시행규칙 제25조'], ['보관', day(new Date(Date.UTC(d.getUTCFullYear() + 2, d.getUTCMonth(), d.getUTCDate()))) + '까지 2년', '시행규칙 제23조제4항']],
      ['토요일과 일요일만 빼고 센 날입니다. 사이에 다른 공휴일이 있으면 그 수만큼 뒤로 밀리므로, 이 날짜까지 내면 늦지 않습니다.', !own && !late && b >= Date.UTC(2027, 2, 5) && '보고 기한이 2027. 3. 5. 뒤로 걸칩니다. 계약서도 붙여야 하는지 관할 소방서에 확인해 주세요.']);
  }

  /* ---------- 특정소방대상물별 소방시설 (소방시설법 시행령 별표 4)
     s: y 대상, e 대상이지만 면제될 수 있음, c 더 확인, n 입력한 값으로는 대상 아님 */
  const USES = { apt: '아파트', villa: '연립주택, 다세대주택', dorm: '기숙사', near: '근린생활시설(아래에 없는 것)', clinic: '의원, 치과의원, 한의원(입원실이나 인공신장실 있음)', birth: '조산원, 산후조리원', bath: '목욕장', cult: '문화 및 집회시설', cinema: '영화상영관', relig: '종교시설', sale: '판매시설', big: '대규모점포(백화점, 대형마트)', market: '전통시장', trans: '운수시설', med: '병원(종합병원, 병원, 치과·한방병원)', nurse: '요양병원', psy: '정신의료기관, 의료재활시설', edu: '교육연구시설(학교, 학원, 연구소)', live: '노유자 생활시설', old: '그 밖의 노유자시설(어린이집, 유치원, 경로당 등)', camp: '수련시설, 숙박시설 있음', train: '수련시설, 숙박시설 없음', sport: '운동시설', office: '업무시설', offi: '오피스텔', lodge: '숙박시설', amuse: '위락시설', fac: '공장', ware: '창고시설', logi: '물류터미널', car: '항공기 및 자동차 관련 시설(주차장 포함)', animal: '동물 및 식물 관련 시설', waste: '자원순환 관련 시설', prison: '교정 및 군사시설', bcast: '방송통신시설', power: '발전시설', ess: '전기저장시설', grave: '묘지 관련 시설', tour: '관광휴게시설', fun: '장례시설', mall: '지하상가', mix: '복합건축물' };
  function facilities(v) {
    const u = USES[v.use] ? v.use : 'near', is = (...x) => x.includes(u), a = N(v.area), F = Math.floor(N(v.up)), B = Math.floor(N(v.down)), T = F + B, ua = N(v.ua) || a, fl = N(v.fl), f4 = F >= 4 ? N(v.f4) : 0, bw = N(v.bw), b = N(v.b), f12 = N(v.f12), p = N(v.ppl), pk = N(v.park), pb = N(v.parkb), gas = v.gas === 'y';
    const nearG = is('near', 'clinic', 'birth', 'bath'), saleG = is('sale', 'big', 'market'), medG = is('med', 'nurse', 'psy'), oldG = is('live', 'old'), store = is('ware', 'logi'), R = [];
    const add = (group, name, no, code, list) => { const hit = list.find(x => x && x[0]); R.push({ group, name, no, code, s: hit ? hit[1] : 'n', why: hit ? hit[2] : '' }); return hit ? hit[1] : 'n'; };
    /* 소화설비 */
    add('소화설비', '소화기구', '1가', '101', [[a >= 33, 'y', '연면적 33㎡ 이상'], [is('ess'), 'y', '전기저장시설']]);
    add('소화설비', '주방자동소화장치', '1나', '101', [[is('apt', 'offi'), 'y', '아파트등과 오피스텔의 모든 층(후드와 덕트가 있는 주방)'], [is('big'), 'c', '대규모점포 안 일반음식점의 주방, 집단급식소가 있으면 상업용 설치'], [!is('villa', 'grave', 'animal'), 'c', '식품위생법에 따른 집단급식소의 주방(후드와 덕트 있음)이 있으면 상업용 설치']]);
    const hyList = nearG || saleG || medG || oldG || store || is('trans', 'office', 'offi', 'lodge', 'amuse', 'fac', 'car', 'bcast', 'power', 'ess', 'fun', 'mix');
    add('소화설비', '옥내소화전설비', '1다', '102', [[a >= 3000, 'y', '연면적 3천㎡ 이상, 모든 층'], [bw >= 600 && !is('animal'), 'y', '지하층·무창층에 바닥면적 600㎡ 이상인 층이 있음, 모든 층'], [f4 >= 600, 'y', '4층 이상에 바닥면적 600㎡ 이상인 층이 있음, 모든 층'], [hyList && a >= 1500, 'y', '연면적 1천5백㎡ 이상, 모든 층'], [hyList && bw >= 300, 'y', '지하층·무창층에 바닥면적 300㎡ 이상인 층이 있음, 모든 층'], [hyList && f4 >= 300, 'y', '4층 이상에 바닥면적 300㎡ 이상인 층이 있음, 모든 층'], [is('prison') && (a >= 1500 || bw >= 300 || f4 >= 300), 'c', '국방·군사시설이면 대상'], [is('animal') && bw >= 600, 'c', '지하층·무창층에 바닥면적 600㎡ 이상인 층이 있음. 축사가 아니면 대상'], [pk >= 200 || is('car', 'sale', 'big'), 'c', '건축물 옥상의 차고·주차장이 200㎡ 이상이면 해당 부분'], [is('fac') || store, 'c', '특수가연물을 정해진 수량의 750배 이상 저장·취급하면 대상']]);
    const showG = is('cult', 'cinema', 'relig', 'sport');
    const sp = add('소화설비', '스프링클러설비', '1라', '103', [[F >= 6, 'y', '6층 이상, 모든 층'], [is('ess'), 'y', '전기저장시설'], [is('mall') && a >= 1000, 'y', '지하상가로서 연면적 1천㎡ 이상'], [is('mix') && a >= 5000, 'y', '복합건축물로서 연면적 5천㎡ 이상, 모든 층'], [is('dorm') && a >= 5000, 'c', '학교나 수련시설 안의 학생 기숙사로서 연면적 5천㎡ 이상이면 대상'], [showG && p >= 100, 'y', '수용인원 100명 이상, 모든 층' + (is('relig') ? '(주요구조부가 목조인 것 제외)' : is('sport') ? '(물놀이형 시설 등 제외)' : is('cult') ? '(동·식물원 제외)' : '')], [(saleG || is('trans', 'logi')) && (ua >= 5000 || p >= 500), 'y', ua >= 5000 ? '바닥면적 합계 5천㎡ 이상, 모든 층' : '수용인원 500명 이상, 모든 층'], [(is('birth', 'lodge', 'camp') || medG || oldG) && ua >= 600, 'y', '이 용도의 바닥면적 합계 600㎡ 이상, 모든 층'], [is('ware') && ua >= 5000, 'y', '창고로서 바닥면적 합계 5천㎡ 이상, 모든 층'], [bw >= 1000 && !is('animal'), 'y', '지하층·무창층 가운데 바닥면적 1천㎡ 이상인 층, 해당 층'], [f4 >= 1000, 'y', '4층 이상 가운데 바닥면적 1천㎡ 이상인 층, 해당 층'], [is('fac') || store, 'c', '랙 높이와 면적, 특수가연물 수량(1천 배 또는 500배), 지붕·외벽이 불연재료나 내화구조가 아닌 경우의 완화된 면적(2천5백㎡, 500㎡, 750㎡)을 따로 확인'], [showG, 'c', '무대부 면적(지하·무창·4층 이상 300㎡, 그 밖 500㎡)과 영화상영관 층 면적, 수용인원 100명을 확인'], [is('animal') && bw >= 1000, 'c', '지하층·무창층 가운데 바닥면적 1천㎡ 이상인 층이 있음. 축사가 아니면 해당 층'], [is('prison'), 'c', '수용거실, 외국인 보호시설, 유치장이면 해당 장소']]);
    const ex = sp === 'y' ? 'e' : 'y', exT = sp === 'y' ? '. 스프링클러설비를 기준에 맞게 설치하면 면제(별표 5 제4호)' : '';
    add('소화설비', '간이스프링클러설비', '1마', '103A', [[is('villa'), ex, '연립주택과 다세대주택은 주택전용 간이스프링클러설비' + exT], [is('live'), ex, '노유자 생활시설' + exT], [is('clinic'), ex, '입원실 또는 인공신장실이 있는 의원' + exT], [nearG && ua >= 1000, ex, '근린생활시설로 쓰는 바닥면적 합계 1천㎡ 이상, 모든 층' + exT], [is('birth') && a < 600, ex, '조산원·산후조리원으로 연면적 600㎡ 미만' + exT], [is('med', 'nurse') && ua < 600, ex, '병원으로 쓰는 바닥면적 합계 600㎡ 미만' + exT], [is('psy', 'old', 'lodge') && ua >= 300 && ua < 600, ex, '이 용도의 바닥면적 합계 300㎡ 이상 600㎡ 미만' + exT], [is('psy', 'old') && ua < 300, 'c', '300㎡ 미만이라도 창살이 설치되어 있으면 대상'], [is('edu'), 'c', '연면적 100㎡ 이상인 합숙소가 있으면 대상'], [is('prison'), 'c', '건물을 빌려 출입국 보호시설로 쓰는 부분이면 해당 부분'], [is('mix') && a >= 1000, 'c', '별표 2 제30호나목의 복합건축물(근린생활·판매·업무·숙박·위락시설과 주택이 함께 있는 것)이면 연면적 1천㎡부터 모든 층' + exT]]);
    add('소화설비', '물분무등소화설비', '1바', '104', [[pk >= 200 && !is('villa'), ex, '건축물 안 차고·주차장 면적 200㎡ 이상, 해당 부분' + (sp === 'y' ? '. 스프링클러설비를 기준에 맞게 설치하면 그 유효범위에서 면제(별표 5 제5호). 300㎡ 이상인 전기실 같은 방은 따로 확인' : '')], [pk >= 200, 'c', '건축물 안 차고·주차장 200㎡ 이상. 50세대 미만 연립·다세대주택은 제외'], [is('car') && a >= 800, 'c', '차고, 주차용 건축물, 철골 조립식 주차시설로서 연면적 800㎡ 이상이면 대상. 항공기 격납고는 면적과 관계없이 대상'], [true, 'c', '바닥면적 300㎡ 이상인 전기실·발전실·변전실·축전지실·통신기기실·전산실이 있거나 기계식 주차장에 20대 이상이면 대상']]);
    add('소화설비', '옥외소화전설비', '1사', '109', [[f12 >= 9000 && !is('apt'), 'y', '지상 1층과 2층의 바닥면적 합계 9천㎡ 이상'], [is('fac') || store, 'c', '특수가연물을 정해진 수량의 750배 이상 저장·취급하면 대상']]);
    /* 경보설비 */
    const al1 = (nearG && !is('bath')) || is('med', 'amuse', 'fun', 'mix'), al2 = is('bath', 'cult', 'cinema', 'relig', 'trans', 'sport', 'office', 'offi', 'fac', 'car', 'bcast', 'power', 'tour', 'mall') || saleG || store, al3 = is('edu', 'train', 'animal', 'waste', 'grave', 'prison');
    const det = [[is('apt', 'dorm', 'lodge'), 'y', '아파트등, 기숙사, 숙박시설은 모든 층'], [F >= 6, 'y', '6층 이상, 모든 층'], [is('live'), 'y', '노유자 생활시설, 모든 층'], [is('birth'), 'y', '조산원, 산후조리원'], [is('market'), 'y', '전통시장'], [is('nurse'), 'y', '요양병원'], [is('ess'), 'y', '전기저장시설'], [al1 && a >= 600, 'y', '연면적 600㎡ 이상, 모든 층'], [al2 && a >= 1000, 'y', '연면적 1천㎡ 이상, 모든 층'], [al3 && a >= 2000, 'y', '연면적 2천㎡ 이상, 모든 층'], [is('prison') && a >= 1000, 'c', '국방·군사시설이면 연면적 1천㎡부터 대상'], [is('old') && a >= 400, 'y', '노유자시설로서 연면적 400㎡ 이상, 모든 층'], [is('camp') && p >= 100, 'y', '숙박시설이 있는 수련시설로서 수용인원 100명 이상, 모든 층'], [is('psy') && ua >= 300, 'y', '이 용도의 바닥면적 합계 300㎡ 이상'], [pb >= 200, 'y', '지하 차고·주차장 200㎡ 이상, 건축물의 모든 층'], [is('psy'), 'c', '300㎡ 미만이라도 창살이 설치되어 있으면 대상'], [is('fac') || store, 'c', '특수가연물을 정해진 수량의 500배 이상 저장·취급하면 대상']], ad = (det.find(x => x[0]) || [0, 'n'])[1];
    const aeT = ad === 'y' ? '. 자동화재탐지설비를 기준에 맞게 설치하면 면제(별표 5 제8호)' : '', ae = ad === 'y' ? 'e' : 'y';
    add('경보설비', '단독경보형 감지기', '2가', '201', [[is('villa'), ae, '연립주택과 다세대주택, 연동형으로 설치' + aeT], [is('camp') && p < 100, ae, '숙박시설이 있는 수련시설로서 수용인원 100명 미만' + aeT], [pb > 0 && pb < 200, ae, '지하 차고·주차장이 200㎡ 미만, 해당 부분' + aeT], [is('old') && a < 400, 'c', '연면적 400㎡ 미만인 유치원이면 대상' + aeT], [is('edu') && !(a >= 2000), 'c', '병설유치원처럼 연면적 400㎡ 미만인 유치원이 있으면 대상'], [is('edu', 'train', 'camp'), 'c', '안에 있는 기숙사나 합숙소가 연면적 2천㎡ 미만이면 대상']]);
    add('경보설비', '비상경보설비', '2나', '201', [[a >= 400, ae, '연면적 400㎡ 이상, 모든 층' + (is('animal') ? '(사람이 살지 않거나 벽이 없는 축사 제외)' : '') + aeT], [bw >= 150, ae, '지하층·무창층 바닥면적 150㎡ 이상, 모든 층' + aeT], [is('cult') && bw >= 100, 'c', '공연장이면 지하층·무창층 바닥면적 100㎡부터 대상' + aeT], [pb > 0 && pb < 200, ae, '지하 차고·주차장이 200㎡ 미만, 건축물의 모든 층' + aeT], [is('fac'), 'c', '50명 이상이 작업하는 옥내 작업장이면 대상']]);
    add('경보설비', '자동화재탐지설비', '2다', '203', det);
    const vis = nearG || saleG || medG || oldG || is('cult', 'cinema', 'relig', 'trans', 'sport', 'office', 'offi', 'lodge', 'amuse', 'logi', 'power', 'ess', 'fun', 'mall');
    add('경보설비', '시각경보기', '2라', '203', [[vis && ad === 'y', 'y', '자동화재탐지설비 설치 대상이면서 이 용도에 해당'], [vis && ad === 'c', 'c', '자동화재탐지설비 대상이 되면 함께 설치'], [ad !== 'n' && is('edu'), 'c', '도서관이면 대상'], [ad !== 'n' && is('bcast'), 'c', '방송국이면 대상'], [ad !== 'n' && is('fac'), 'c', '리튬1차 전지공장이면 대상']]);
    add('경보설비', '화재알림설비', '2마', '207', [[is('market'), ad === 'y' ? 'e' : 'y', '판매시설 중 전통시장. 자동화재탐지설비를 기준에 맞게 설치하면 면제(별표 5 제10호)']]);
    add('경보설비', '비상방송설비', '2바', '202', [[a >= 3500, 'y', '연면적 3천5백㎡ 이상, 모든 층'], [F >= 11, 'y', '11층 이상, 모든 층'], [B >= 3, 'y', '지하층이 3층 이상, 모든 층']]);
    add('경보설비', '자동화재속보설비', '2사', '204', [[is('live'), 'y', '노유자 생활시설'], [is('old', 'camp') && fl >= 500, 'y', '바닥면적 500㎡ 이상인 층이 있음'], [is('clinic'), 'c', '입원실이 있으면 대상(인공신장실만 있으면 아님)'], [is('birth'), 'y', '조산원, 산후조리원'], [is('med', 'nurse'), 'y', '병원, 요양병원'], [is('psy') && fl >= 500, 'y', '바닥면적 500㎡ 이상인 층이 있음'], [is('market'), 'y', '전통시장']]);
    add('경보설비', '누전경보기', '2자', '205', [[true, 'c', '계약전류용량이 100A를 넘고, 불연재료·준불연재료가 아닌 재료에 철망을 넣어 만든 벽·바닥·반자가 있는 비내화구조 건축물이면 대상']]);
    add('경보설비', '가스누설경보기', '2차', '206', [[gas && (saleG || medG || oldG || is('cult', 'cinema', 'relig', 'trans', 'camp', 'train', 'sport', 'lodge', 'fac', 'logi', 'fun')), 'y', '가스시설이 설치된 이 용도의 건축물']]);
    /* 피난구조설비 */
    add('피난구조설비', '피난기구', '3가', '301', [[oldG && F >= 2, 'y', '노유자시설은 피난층이 아닌 1층과 2층도 포함해 10층까지'], [F >= 3, 'y', '3층부터 10층까지. 피난층과 11층 이상은 제외'], [B > 0, 'c', '지하층을 뺀다는 문구는 별표 4에 없고, NFTC 301의 적응성 표에는 지하층 칸이 없음. 관할 소방서에 확인']]);
    add('피난구조설비', '인명구조기구', '3나', '302', [[is('med', 'nurse', 'psy') && T >= 5, 'y', '지하층을 포함해 5층 이상인 건축물의 병원 층: 방열복 또는 방화복, 공기호흡기'], [is('cinema') && p >= 100, 'y', '수용인원 100명 이상인 영화상영관: 공기호흡기'], [is('big'), 'y', '대규모점포: 공기호흡기'], [is('mall'), 'y', '지하상가: 공기호흡기'], [is('lodge') && T >= 7, 'c', '지하층을 포함해 7층 이상이고 관광호텔이면 대상'], [is('trans'), 'c', '지하역사이면 공기호흡기'], [true, 'c', '이산화탄소소화설비(호스릴 제외) 설치 대상이면 공기호흡기']]);
    add('피난구조설비', '유도등, 유도표지', '3다1', '303', [[true, 'y', '모든 특정소방대상물' + (is('animal') ? '(가축을 가두어 기르는 부분 제외)' : '') ]]);
    add('피난구조설비', '객석유도등', '3다2', '303', [[showG, 'y', '문화 및 집회시설, 종교시설, 운동시설'], [is('amuse'), 'c', '춤을 출 수 있는 무대가 있는 유흥주점이면 대상']]);
    add('피난구조설비', '비상조명등', '3라', '304', [[!is('ware') && T >= 5 && a >= 3000, 'y', '지하층을 포함해 5층 이상이고 연면적 3천㎡ 이상, 모든 층. 유도등의 유효범위에서는 면제(별표 5 제15호)'], [!is('ware') && bw >= 450, 'y', '지하층·무창층 바닥면적 450㎡ 이상, 해당 층. 유도등의 유효범위에서는 면제(별표 5 제15호)'], [is('ware') && (bw >= 450 || T >= 5 && a >= 3000), 'c', '창고와 하역장은 제외. 그 밖의 부분이면 확인']]);
    add('피난구조설비', '휴대용비상조명등', '3마', '304', [[is('lodge'), 'y', '숙박시설'], [is('cinema') && p >= 100, 'y', '수용인원 100명 이상인 영화상영관'], [is('big'), 'y', '대규모점포'], [is('mall'), 'y', '지하상가'], [is('trans'), 'c', '철도·도시철도의 지하역사이면 대상']]);
    /* 소화용수설비, 소화활동설비 */
    add('소화용수설비', '상수도소화용수설비', '4', '401', [[a >= 5000, 'y', '연면적 5천㎡ 이상. 대지 경계선 180m 안에 지름 75㎜ 이상 배수관이 없으면 소화수조나 저수조. 각 부분에서 수평거리 140m 안에 공공 소화전이 있으면 면제(별표 5 제16호)'], [is('waste'), 'c', '폐기물재활용시설, 폐기물처분시설이면 면적과 관계없이 대상']]);
    add('소화활동설비', '제연설비', '5가', '501', [[is('cinema') && p >= 100, 'y', '수용인원 100명 이상인 영화상영관'], [(nearG || saleG || medG || oldG || is('trans', 'lodge', 'amuse', 'logi')) && Math.max(b, bw) >= 1000, 'y', '지하층·무창층에서 이 용도로 쓰는 바닥면적 합계 1천㎡ 이상, 해당 부분'], [is('mall') && a >= 1000, 'y', '지하상가로서 연면적 1천㎡ 이상'], [is('cult', 'cinema', 'relig', 'sport'), 'c', '무대부 바닥면적이 200㎡ 이상이면 해당 무대부'], [F >= 6 || B >= 2, 'c', '특별피난계단, 비상용 또는 피난용 승강기의 승강장이 있으면 그 부분(갓복도형 아파트 제외)']]);
    add('소화활동설비', '연결송수관설비', '5나', '502', [[F >= 5 && a >= 6000, 'y', '5층 이상이고 연면적 6천㎡ 이상, 모든 층'], [T >= 7, 'y', '지하층을 포함해 7층 이상, 모든 층'], [B >= 3 && b >= 1000, 'y', '지하 3층 이상이고 지하층 바닥면적 합계 1천㎡ 이상, 모든 층']]);
    const sch = is('apt', 'edu');
    add('소화활동설비', '연결살수설비', '5다', '503', [[(saleG || is('trans', 'logi')) && ua >= 1000, 'y', '이 용도의 바닥면적 합계 1천㎡ 이상'], [b >= (sch ? 700 : 150), sp === 'y' ? 'e' : 'y', '지하층 바닥면적 합계 ' + (sch ? 700 : 150) + '㎡ 이상, 지하층의 모든 층(피난층으로 주된 출입구가 도로에 접하면 제외)' + (sp === 'y' ? '. 송수구를 부설한 스프링클러설비를 설치하면 면제(별표 5 제19호)' : '')], [sch && b >= 150, 'c', '국민주택규모 이하 아파트의 대피용 지하층과 학교 지하층은 700㎡부터, 그 밖은 150㎡부터'], [pb > 0 && pb < 200, 'y', '지하 차고·주차장 200㎡ 미만, 해당 부분'], [is('car'), 'c', '지붕과 외벽이 있는 20대 미만 기계식 주차시설이면 해당 부분']]);
    add('소화활동설비', '비상콘센트설비', '5라', '504', [[F >= 11, 'y', '11층 이상의 층'], [B >= 3 && b >= 1000, 'y', '지하 3층 이상이고 지하층 바닥면적 합계 1천㎡ 이상, 지하층의 모든 층']]);
    add('소화활동설비', '무선통신보조설비', '5마', '505', [[is('mall') && a >= 1000, 'y', '지하상가로서 연면적 1천㎡ 이상'], [b >= 3000, 'y', '지하층 바닥면적 합계 3천㎡ 이상, 지하층의 모든 층'], [B >= 3 && b >= 1000, 'y', '지하 3층 이상이고 지하층 바닥면적 합계 1천㎡ 이상, 지하층의 모든 층'], [F >= 30, 'y', '30층 이상, 16층 이상 부분의 모든 층']]);
    const q = R.find(x => x.name === '자동화재속보설비'); if (q.s !== 'n') q.why += '. 수신기가 있는 곳에 24시간 화재를 감시하는 사람이 근무하면 설치하지 않을 수 있음';
    return R;
  }
  const NO = s => { const m = /^(\d)([가-힣])?(\d)?$/.exec(s); return '별표 4 제' + m[1] + '호' + (m[2] ? m[2] + '목' : '') + (m[3] ? m[3] + ')' : ''); };
  function which(v) {
    if (!N(v.area) || !N(v.up)) return bad('연면적과 지상층 수를 넣어 주세요');
    const R = facilities(v), g = s => R.filter(x => x.s === s), row = x => [x.name, x.why, NO(x.no), x.code];
    const w = [N(v.down) && !N(v.b) ? '지하층 바닥면적 합계' : '', N(v.down) && !N(v.bw) ? '지하층·무창층 가운데 가장 넓은 층' : '', N(v.up) >= 4 && !N(v.f4) ? '4층 이상 가운데 가장 넓은 층' : '', ['cult', 'cinema', 'relig', 'sport', 'sale', 'big', 'market', 'trans', 'logi', 'camp'].includes(v.use) && !N(v.ppl) ? '수용인원' : ''].filter(Boolean);
    return { big: '설치 대상 ' + g('y').length + '가지', rows: [], groups: [['설치 대상', 'y', g('y').map(row)], ['대상이지만 면제될 수 있음', 'e', g('e').map(row)], ['조건을 더 확인할 것', 'c', g('c').map(row)]], none: g('n').map(x => x.name), notes: [w.length && '빈칸을 0으로 보고 셈했습니다. 결과가 달라질 수 있는 칸: ' + w.join(', '), '새로 짓거나 용도를 바꿀 때의 현행 기준입니다. 이미 있는 건축물은 지을 때의 기준이 적용되는 경우가 많습니다.', '면제 기준(별표 5)은 일부만 표시합니다. 다른 설비로 갈음하거나 소방서장이 인정하는 면제는 별표 5를 확인해 주세요.'].filter(Boolean) };
  }

  const TOOLS = { detector, corridor, extinguisher, sprinkler, water, tank, smoke, gap, people, manager, check, report, which };
  const E = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const LOW = c => c.toLowerCase();
  function html(r, base) {
    let h = '<p class="fire-big' + (r.bad ? ' fire-ask' : '') + '">' + E(r.big) + '</p>';
    if (r.rows.length) h += '<dl class="fire-res">' + r.rows.map(x => '<div><dt>' + E(x[0]) + '</dt><dd>' + E(x[1]) + (x[2] ? '<small>' + E(x[2]) + '</small>' : '') + '</dd></div>').join('') + '</dl>';
    if (r.groups) h += r.groups.filter(g => g[2].length).map(g => '<h4 class="fire-gh fire-' + g[1] + '">' + g[0] + ' ' + g[2].length + '</h4><dl class="fire-res fire-fac">' + g[2].map(x => '<div><dt><a href="' + (base || '../') + 'nftc/' + LOW(x[3]) + '/">' + E(x[0]) + '</a></dt><dd>' + E(x[1]) + '<small>' + E(x[2]) + '</small></dd></div>').join('') + '</dl>').join('');
    if (r.none && r.none.length) h += '<p class="fire-none"><b>넣은 값으로는 대상이 아닌 것</b> ' + E(r.none.join(', ')) + '</p>';
    if (r.notes.length) h += '<ul class="fire-notes">' + r.notes.map(x => '<li>' + E(x) + '</li>').join('') + '</ul>';
    return h;
  }
  G.FireCalc = { TOOLS, html, detUnit, detCount, grid, gapOf, grade, assist, facilities, work, heads, EXT, HEAD, USES, SPOT, SMOKE, GAP };

  if (typeof document === 'undefined') return;
  const val = form => { const o = {}; for (const e of form.elements) if (e.name) { if (e.type === 'checkbox') o[e.name] = e.checked ? 'y' : 'n'; else if (e.type !== 'radio' || e.checked) o[e.name] = e.value; } return o; };
  for (const form of document.querySelectorAll('form[data-fire]')) {
    const o = form.querySelector('output'), run = () => {
      const v = val(form); for (const x of form.querySelectorAll('[data-when]')) { const [k, l] = x.dataset.when.split('='); x.hidden = !l.split('|').includes(v[k]); }
      o.innerHTML = html(TOOLS[form.dataset.fire](v));
    };
    form.addEventListener('input', run); form.addEventListener('change', run); form.addEventListener('submit', e => { e.preventDefault(); run(); o.scrollIntoView({ block: 'nearest' }); }); run();
  }
  const law = () => { const d = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); } }; law(); window.addEventListener('hashchange', law);
  const q = document.querySelector('[data-fire-find]');
  if (q) q.addEventListener('input', () => { const w = q.value.replace(/\s/g, '').toLowerCase(); let n = 0; for (const x of document.querySelectorAll('.fire-list li')) { x.hidden = w && !x.textContent.replace(/\s/g, '').toLowerCase().includes(w); if (!x.hidden) n++; } for (const s of document.querySelectorAll('.fire-list')) { const g = s.querySelector('li:not([hidden])'); s.hidden = !g; if (s.previousElementSibling && s.previousElementSibling.tagName === 'H3') s.previousElementSibling.hidden = !g; } document.querySelector('.fire-zero').hidden = n > 0; });
})(typeof globalThis !== 'undefined' ? globalThis : window);
