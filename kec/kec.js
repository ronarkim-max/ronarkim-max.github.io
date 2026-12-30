/* 전기설비 기준 찾기와 계산. 셈은 KecCalc에 모으고, 쪽에서는 form[data-kec]와 output을 이어 준다. node 시험도 이 파일을 그대로 쓴다 */
(function (G) {
  'use strict';
  var N = function (v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) && n > 0 ? n : 0; };
  var f = function (n, d) { d = d == null ? 2 : d; return Number(n.toFixed(d)).toLocaleString('en-US', { maximumFractionDigits: d }); };
  var out = function (big, rows, notes) { return { big: big, rows: (rows || []).filter(Boolean), notes: (notes || []).filter(Boolean) }; };
  var bad = function (m) { return { big: m, rows: [], notes: [], bad: true }; };
  var step = function (kv, base) { return kv > base ? Math.ceil((kv - base) / 10 - 1e-9) : 0; }; // 10kV 또는 그 단수
  var kvt = function (kv) { return kv < 1 ? f(kv * 1000, 1) + 'V' : f(kv, 3) + 'kV'; };
  var SQ = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400, 500, 630];
  var nextSq = function (s) { for (var i = 0; i < SQ.length; i++) if (SQ[i] >= s - 1e-9) return SQ[i]; return 0; };

  /* ---------- 접지 */
  function ground(v) {
    var u = v.use, lps = v.lps === 'y', R = [], cu = 6, fe = 50, why = '';
    if (u === 'mlv') return out('0.75㎟ 이상', [['연결', '다심 코드나 다심 캡타이어케이블의 1개 도체', '그 밖의 유연성이 있는 연동연선은 1.5㎟ 이상']], ['이동하여 사용하는 저압 전기기계기구의 외함 접지에 쓰는 값입니다.']);
    if (u === 'mhv') return out('10㎟ 이상', [['연결', '클로로프렌 또는 클로로설포네이트폴리에틸렌 캡타이어케이블(3종, 4종)의 1개 도체, 다심 캡타이어케이블의 차폐나 금속체']], ['이동하여 사용하는 특고압·고압 기기와 중성점 접지에 쓰는 값입니다.']);
    if (u === 'lv') { why = '저압, 구리 도체'; }
    if (u === 'hv') { cu = 16; why = '고압 이상, 구리 도체의 최소 단면적'; }
    if (u === 'nt') { cu = 16; fe = 0; why = '중성점 접지용 연동선'; }
    if (u === 'nt7') { cu = 6; fe = 0; why = '7kV 이하 전로의 중성점 접지용 연동선'; }
    if (u === 'nt25') { cu = 6; fe = 0; why = '25kV 이하, 중성선 다중접지, 지락 때 2초 이내 자동 차단'; }
    if (lps && cu < 16) { cu = 16; why += ', 피뢰시스템 접속'; fe = 50; }
    R.push(['구리(연동선)', cu + '㎟ 이상', why]); if (fe) R.push(['철', fe + '㎟ 이상']); R.push(['알루미늄', '접지도체로 쓸 수 없음']);
    return out('구리 ' + cu + '㎟ 이상', R, [u === 'hv' ? 'KEC 142.3.1의 4는 특고압·고압 전기설비용 접지도체를 6㎟ 이상의 연동선으로도 적고 있습니다. 두 항이 함께 있으니 최소 단면적을 정한 1의 가를 먼저 봅니다.' : '', '큰 고장전류가 흐를 수 있으면 142.3.2의 식 S = √(I²t) / k로 다시 셈합니다.']);
  }
  function pe(v) {
    var S = N(v.s); if (!S) return bad('선도체 단면적을 넣어 주세요');
    var t = S <= 16 ? S : S <= 35 ? 16 : S / 2, m = v.mat === 'al' ? 'al' : 'cu', min = v.how === 'cable' ? 0 : m === 'al' ? 16 : v.how === 'prot' ? 2.5 : 4, r = Math.max(t, min), cap = v.sys === 'tt' ? (m === 'al' ? 35 : 25) : 0, capped = cap && r > cap; if (capped) r = cap; var q = nextSq(r);
    return out(f(r) + '㎟ 이상', [['표 142.3-1', S <= 16 ? 'S가 16㎟ 이하이므로 선도체와 같은 ' + f(t) + '㎟' : S <= 35 ? 'S가 16㎟를 넘고 35㎟ 이하이므로 16㎟' : 'S가 35㎟를 넘으므로 절반인 ' + f(t) + '㎟'], min ? ['따로 배선할 때 최소', min + '㎟', v.how === 'prot' ? '기계적 손상에 대해 보호됨' : '기계적 손상에 대해 보호되지 않음'] : null, capped ? ['TT 계통 상한', cap + '㎟', '전력공급계통 접지극과 노출도전부 접지극이 전기적으로 독립한 경우'] : null, q && Math.abs(q - r) > 1e-9 ? ['많이 쓰는 규격', q + '㎟', '값보다 크거나 같은 첫 규격'] : null],
      ['선도체와 보호도체의 재질이 같을 때의 값입니다. 다르면 표의 값에 k₁/k₂를 곱합니다.', '차단시간이 5초 이하이면 식 S = √(I²t) / k로 셈한 값을 써도 됩니다.']);
  }
  function peCalc(v) {
    var I = N(v.i), t = N(v.t), k = N(v.k); if (!I || !t || !k) return bad('전류, 시간, k를 모두 넣어 주세요');
    if (t > 5) return out('이 식을 쓸 수 없음', [['차단시간', f(t, 3) + '초']], ['식은 차단시간이 5초 이하인 경우에만 씁니다. 표 142.3-1로 정합니다.']);
    var s = Math.sqrt(I * I * t) / k, q = nextSq(s); return out(f(s) + '㎟ 이상', [['식', '√(' + f(I) + '² × ' + f(t, 3) + ') ÷ ' + f(k)], q ? ['많이 쓰는 규격', q + '㎟'] : null], ['k는 보호도체의 재질과 절연, 처음과 마지막 온도로 정해집니다. KS C IEC 60364-5-54 부속서 A의 값을 넣습니다.']);
  }
  function neutral(v) {
    var I = N(v.i); if (!I) return bad('1선 지락전류를 넣어 주세요');
    var n = v.mix !== 'y' ? 150 : v.t === '1' ? 600 : v.t === '2' ? 300 : 150, r = n / I;
    return out(f(r) + 'Ω 이하', [['식', n + ' ÷ ' + f(I) + 'A'], ['쓴 값', n + '', n === 150 ? '일반' : n === 300 ? '1초를 넘고 2초 이내에 자동 차단' : '1초 이내에 자동 차단']], ['300과 600은 고압·특고압 전로나 35kV 이하 특고압전로가 저압측과 혼촉하고, 저압전로의 대지전압이 150V를 초과할 때만 씁니다.', '지락전류는 실측값을 씁니다. 재기 어려우면 선로정수로 셈한 값을 씁니다.']);
  }
  function tt(v) {
    var mA = N(v.i); if (!mA) return bad('정격감도전류를 넣어 주세요');
    var r = 50000 / mA, m = Math.min(r, 100); return out(f(m, 1) + 'Ω 이하', [['식', '50V ÷ ' + f(mA / 1000, 4) + 'A = ' + f(r, 1) + 'Ω'], ['접지극 상한', '100Ω', r > 100 ? '식의 값이 100Ω을 넘어 상한을 씁니다' : '식의 값이 더 작습니다']], ['식의 저항은 노출도전부에 접속된 보호도체와 접지극 저항의 합입니다. 접지극 저항은 따로 100Ω 이하여야 합니다.']);
  }

  /* ---------- 절연 */
  function insul(v) {
    if (v.k === 'selv') return out('0.5MΩ 이상', [['DC 시험전압', '250V'], ['전로', 'SELV 및 PELV']], ['교류 50V, 직류 120V 이하의 특별저압입니다.']);
    if (v.k === 'felv') return out('1.0MΩ 이상', [['DC 시험전압', '500V'], ['전로', 'FELV']]);
    var u = N(v.u); if (!u) return bad('사용전압을 넣어 주세요'); if (u > 1500) return out('절연저항 표의 대상이 아님', [['넣은 전압', f(u) + 'V']], ['제52조는 저압 전로에 적용합니다. 고압과 특고압은 절연내력 시험전압으로 확인합니다.']);
    return out('1.0MΩ 이상', [['DC 시험전압', u > 500 ? '1,000V' : '500V'], ['전로', u > 500 ? '500V 초과' : '500V 이하'], ['넣은 전압', f(u) + 'V']], [u > 1000 ? '교류는 1kV 이하까지 저압입니다. 교류 1kV를 넘으면 절연내력 시험을 봅니다.' : '', '정전이 어려워 절연저항을 재기 곤란하면 저항성분 누설전류가 1mA 이하인지 봅니다.']);
  }
  function wsMul(o, s, u) { // [배수, 최저 시험전압 kV, 란]
    if (o === 'rot') return u <= 7 ? [1.5, 0.5, '표 133-1'] : [1.25, 10.5, '표 133-1'];
    if (o === 'pv') return [1.5, 0.5, 'KEC 134'];
    var t = o === 'tr' ? '표 135-1' : o === 'eq' ? '표 136-1' : '표 132-1', L = o === 'line' ? 0 : 0.5;
    if (u <= 7) return o === 'tr' && s === 'multi' ? [0.92, 0.5, t + '의 1'] : [1.5, L, t + '의 1'];
    if (u <= 25 && s === 'multi') return [0.92, 0, t + '의 2'];
    if (u <= 60) return [1.25, 10.5, t + '의 3'];
    if (s === 'iso') return [1.25, 0, t + '의 4'];
    if (s === 'dirs' && u > 170) return [0.64, 0, t + '의 7'];
    if ((s === 'dir' || s === 'dirs') && (o !== 'eq' || u > 170)) return [0.72, 0, t + '의 6'];
    return [1.1, 75, t + '의 5'];
  }
  function withstand(v) {
    var u = N(v.u); if (!u) return bad('최대사용전압을 넣어 주세요'); if (v.un === 'V') u /= 1000;
    var o = v.o, m = wsMul(o, v.s, u), e = u * m[0], r = Math.max(e, m[1]), low = m[1] && e < m[1], R = [['식', kvt(u) + ' × ' + m[0] + ' = ' + kvt(e)], low ? ['최저 시험전압', kvt(m[1]), '셈한 값이 이보다 낮아 최저값을 씁니다'] : null, ['근거', m[2]], ['시간', '연속 10분']], K = [];
    if (o === 'pv') { var ac = Math.max(u, 0.5); return out('직류 ' + kvt(r) + ' 또는 교류 ' + kvt(ac), [['직류', kvt(u) + ' × 1.5 = ' + kvt(e)], ['교류', kvt(u) + ' × 1'], low || u < 0.5 ? ['최저 시험전압', '500V'] : null, ['가하는 곳', '충전부분과 대지 사이'], ['시간', '연속 10분']]); }
    if (o === 'rot') { R.push(['직류로 시험할 때', kvt(r * 1.6), '교류 회전기(회전변류기 제외), 시험전압의 1.6배']); K.push('회전변류기와 정류기는 표 133-1의 다른 줄을 봅니다.'); }
    if (o === 'line') { R.push(['케이블을 직류로 시험할 때', kvt(r * 2), '교류 전로에 케이블을 쓴 경우, 시험전압의 2배']); if (u <= 1) K.push('저압 전로는 기술기준 제52조의 절연저항으로 확인합니다.'); }
    if (v.s === 'multi' && u > 25) K.push('중성선 다중접지의 0.92배는 25kV 이하에만 씁니다. 그보다 높은 전압은 표 132-1의 다른 줄 배수로 셈했습니다.');
    if (o === 'eq' && (v.s === 'dir' || v.s === 'dirs') && u > 60 && u <= 170) K.push('기구 등의 전로는 170kV를 초과할 때부터 직접접지식 배수를 적용합니다. 이 전압은 중성점 접지식으로 셈했습니다.');
    if (o === 'tr' && u > 60) K.push('변압기의 60kV 초과 권선은 결선과 피뢰기 조건이 더 있습니다. 표 135-1의 해당 줄을 함께 봅니다.');
    if (u > 60) K.push('정류기에 접속하는 전로는 따로 정합니다.'); K.push('최대사용전압은 공칭전압과 다릅니다. 공칭전압만 안다면 설비 명판이나 설계도서의 최대사용전압을 확인해 넣습니다.');
    return out(kvt(r), R, K);
  }
  function leak(v) {
    var P = N(v.p), U = N(v.u); if (!P || !U) return bad('용량과 전압을 넣어 주세요'); var ph = v.ph === '1' ? 1 : Math.sqrt(3), I = P * 1000 / (ph * U), g = I / 2000;
    return out(f(g * 1000, 1) + 'mA 이하', [['최대 공급전류', f(I) + 'A', v.ph === '1' ? '용량 ÷ 전압' : '용량 ÷ (√3 × 전압)'], ['누설전류 한도', f(I) + ' ÷ 2,000 = ' + f(g, 4) + 'A']], ['저압전선로의 전선과 대지 사이, 심선 상호 간에 적용하는 값입니다.']);
  }

  /* ---------- 보호 */
  function volt(v) { var u = N(v.u); if (!u) return bad('전압을 넣어 주세요'); if (v.un === 'kV') u *= 1000; var l = v.c === 'dc' ? 1500 : 1000, k = u <= l ? '저압' : u <= 7000 ? '고압' : '특고압'; return out(k, [['넣은 전압', (v.c === 'dc' ? '직류 ' : '교류 ') + kvt(u / 1000)], ['저압', (v.c === 'dc' ? '직류 1.5kV' : '교류 1kV') + ' 이하'], ['고압', (v.c === 'dc' ? '1.5kV' : '1kV') + ' 초과 7kV 이하'], ['특고압', '7kV 초과']], [u <= (v.c === 'dc' ? 120 : 50) ? '교류 50V, 직류 120V 이하는 특별저압(ELV)의 범위에도 듭니다.' : '']); }
  var CUT = { tn: [[0.8, 0], [0.4, 5], [0.2, 0.4], [0.1, 0.1]], tt: [[0.3, 0], [0.2, 0.4], [0.07, 0.2], [0.04, 0.1]] };
  function cut(v) { var u = N(v.u), s = v.s === 'tt' ? 'tt' : 'tn'; if (!u) return bad('공칭대지전압을 넣어 주세요');
    if (v.b === 'main') return out((s === 'tt' ? 1 : 5) + '초 이하', [['계통', s.toUpperCase()], ['회로', '배전회로(간선)이거나 32A를 넘는 분기회로']], ['32A 이하 분기회로에는 표 211.2-1의 더 짧은 시간을 적용합니다.']);
    if (u <= 50) return out('표의 범위 밖', [['넣은 전압', f(u) + 'V']], ['표 211.2-1은 대지전압 50V를 초과하는 전로부터 시간을 정합니다.']);
    var i = u <= 120 ? 0 : u <= 230 ? 1 : u <= 400 ? 2 : 3, t = CUT[s][i][v.c === 'dc' ? 1 : 0]; if (!t) return out('감전보호 외의 이유로만 차단', [['계통', s.toUpperCase() + ', 직류'], ['대지전압', '50V 초과 120V 이하']], ['표에는 시간 대신 비고가 적혀 있습니다. 직류 120V 이하는 감전보호를 위한 차단시간을 정하지 않습니다.']);
    return out(t + '초 이하', [['계통', s.toUpperCase()], ['대지전압', ['50V 초과 120V 이하', '120V 초과 230V 이하', '230V 초과 400V 이하', '400V 초과'][i]], ['회로', '32A 이하 분기회로']], [s === 'tt' ? 'TT 계통이라도 과전류보호장치로 차단하고 보호등전위본딩에 계통외도전부가 모두 접속되면 TN의 시간을 쓸 수 있습니다.' : '']); }
  function trip(k, n) { if (k === 'home') return [1.13, 1.45, n <= 63 ? 60 : 120]; if (k === 'ind') return [1.05, 1.3, n <= 63 ? 60 : 120]; return n <= 4 ? [1.5, 2.1, 60] : n < 16 ? [1.5, 1.9, 60] : [1.25, 1.6, n <= 63 ? 60 : n <= 160 ? 120 : n <= 400 ? 180 : 240]; }
  var KN = { home: '주택용 배선차단기', ind: '산업용 배선차단기', fuse: '퓨즈(gG)' };
  function breaker(v) { var n = N(v.n), k = v.k; if (!n) return bad('정격전류를 넣어 주세요'); var t = trip(k, n), fu = k === 'fuse', R = [[fu ? '불용단전류' : '부동작 전류', f(n * t[0]) + 'A', '정격의 ' + t[0] + '배'], [fu ? '용단전류' : '동작 전류', f(n * t[1]) + 'A', '정격의 ' + t[1] + '배'], ['시간', t[2] + '분']];
    if (k === 'home') { var T = { B: [3, 5], C: [5, 10], D: [10, 20] }[v.c || 'C']; R.push([(v.c || 'C') + '형 순시트립', f(n * T[0]) + 'A 초과 ' + f(n * T[1]) + 'A 이하', '정격의 ' + T[0] + '배 초과 ' + T[1] + '배 이하']); }
    return out(f(n * t[1]) + 'A에서 ' + t[2] + '분 안에 ' + (fu ? '용단' : '동작'), R, [f(n * t[0]) + 'A에서는 ' + t[2] + '분 동안 ' + (fu ? '용단되지' : '동작하지') + ' 않아야 합니다.']); }
  function overload(v) { var b = N(v.b), n = N(v.n), z = N(v.z); if (!b || !n || !z) return bad('세 전류를 모두 넣어 주세요'); var t = trip(v.k, n), i2 = n * t[1], a = b <= n, c = n <= z, d = i2 <= 1.45 * z + 1e-9, ok = a && c && d;
    return out(ok ? '세 조건을 모두 만족' : '맞지 않는 조건이 있음', [['IB ≤ In', f(b) + ' ≤ ' + f(n) + (a ? ' 맞음' : ' 어긋남'), a ? '' : '차단기 정격을 키웁니다'], ['In ≤ IZ', f(n) + ' ≤ ' + f(z) + (c ? ' 맞음' : ' 어긋남'), c ? '' : '더 굵은 전선을 씁니다'], ['I2 ≤ 1.45 × IZ', f(i2) + ' ≤ ' + f(1.45 * z) + (d ? ' 맞음' : ' 어긋남'), 'I2 = 정격 × ' + t[1] + ', ' + KN[v.k]]], ['IZ는 전선 굵기만으로 정해지지 않습니다. 공사방법, 주위온도, 회로 수로 보정한 허용전류를 넣습니다.']); }
  var KV = { pvc: ['PVC 70℃', [115, 76], [103, 68]], pvc90: ['PVC 90℃', [100, 66], [86, 57]], xlpe: ['XLPE·EPR', [143, 94], [143, 94]], rub: ['고무 60℃', [141, 93], [141, 93]] };
  function short(v) { var I = N(v.i) * 1000, t = N(v.t), S = N(v.s), K = KV[v.ins] || KV.xlpe, m = v.mat === 'al' ? 1 : 0; if (!I || !S || !t) return bad('단락전류, 차단시간, 단면적을 넣어 주세요');
    if (t > 5) return out('이 식을 쓸 수 없음', [['지속시간', f(t, 3) + '초']], ['식 212.5-1은 단락지속시간이 5초 이하인 경우에 씁니다.']); var k = K[S > 300 ? 2 : 1][m], lim = Math.pow(k * S / I, 2), need = I * Math.sqrt(t) / k, big = need > 300 && K[2][m] !== K[1][m] ? I * Math.sqrt(t) / K[2][m] : need, ok = lim >= t - 1e-9, q = nextSq(big);
    return out(ok ? f(S) + '㎟로 견딤' : f(S) + '㎟로는 모자람', [['견디는 시간', f(lim, 3) + '초', '(' + k + ' × ' + f(S) + ' ÷ ' + f(I, 0) + ')²'], ['넣은 차단시간', f(t, 3) + '초'], ['필요한 단면적', f(big) + '㎟ 이상', q ? '많이 쓰는 규격으로 ' + q + '㎟' : ''], ['k 값', String(k), K[0] + ', ' + (m ? '알루미늄' : '구리') + (S > 300 && K[2][m] !== K[1][m] ? ', 300㎟ 초과' : '')]], [lim > 5 ? '식은 5초까지 쓰므로 5초를 넘는 시간은 참고만 합니다.' : '', t < 0.1 ? '지속시간이 아주 짧으면 비대칭 전류의 영향이 커서 차단기의 통과에너지(I²t)로도 확인합니다.' : '']); }
  function vdrop(v) { var L = N(v.l), I = N(v.i), A = N(v.a), U = N(v.u); if (!L || !I || !A || !U) return bad('길이, 전류, 굵기, 전압을 넣어 주세요');
    var K = { '1': 35.6, '3': 30.8, '4': 17.8 }[v.w] || 30.8, e = K * L * I / (1000 * A), p = e / U * 100, lim = (v.r === 'hv' ? 6 : 3) + (v.g === 'etc' ? 2 : 0), ex = L > 100 ? Math.min(0.5, (L - 100) * 0.005) : 0, tot = lim + ex, need = K * L * I / (1000 * U * tot / 100), q = nextSq(need);
    return out(f(p) + '%, ' + (p <= tot + 1e-9 ? '기준 안' : '기준을 넘음'), [['전압강하', f(e) + 'V', K + ' × ' + f(L) + 'm × ' + f(I) + 'A ÷ (1,000 × ' + f(A) + '㎟)'], ['허용값', f(tot, 3) + '%', (v.r === 'hv' ? '고압 이상 수전' : '저압 수전') + ', ' + (v.g === 'etc' ? '기타' : '조명') + (ex ? ', 100m를 넘는 부분 ' + f(ex, 3) + '% 더함' : '')], ['허용값에 맞는 굵기', f(need) + '㎟ 이상', q ? '많이 쓰는 규격으로 ' + q + '㎟' : '']], ['35.6, 30.8, 17.8은 구리선(도전율 97%)의 저항만 본 간이식 계수로 KEC에 있는 값은 아닙니다. 리액턴스와 역률은 넣지 않았습니다.', '기동 중인 전동기와 돌입전류가 큰 기기는 표보다 큰 전압강하를 허용합니다.']); }

  /* ---------- 가공전선로 */
  function height(v) { var k = v.k, w = v.w, ins = v.i, h, why, R = [], K = [];
    if (k === 'drop') { var D = { road: [5, 3, '노면상'], rail: [6.5, 0, '레일면상'], foot: [3, 0, '노면상'], etc: [4, 2.5, '지표상'] }[w]; return out(D[2] + ' ' + D[0] + 'm 이상', [['전선로', '저압 가공인입선'], D[1] ? ['부득이한 경우', D[1] + 'm 이상', '기술상 부득이하고 교통에 지장이 없을 때'] : null, ['근거', 'KEC 221.1.1의 1의 마']]); }
    if (k === 'lv' || k === 'hv') { if (w === 'mtn') w = 'etc'; h = { road: 6, rail: 6.5, foot: 3.5, etc: 5 }[w]; why = k === 'lv' ? 'KEC 222.7의 1' : 'KEC 332.5의 1'; if (k === 'lv' && w === 'foot' && ins !== 'bare') { h = 3; K.push('저압 절연전선, 다심형 전선, 케이블이면 3m까지 됩니다. 나전선은 3.5m입니다.'); } if (k === 'lv' && w === 'etc') K.push('도로가 아닌 곳에 시설하거나, 절연전선이나 케이블로 옥외 조명에 공급하며 교통에 지장이 없으면 4m까지 낮출 수 있습니다.'); R.push(['전선로', k === 'lv' ? '저압 가공전선' : '고압 가공전선']); R.push(['근거', why]); return out(PL[w] + ' ' + h + 'm 이상', R, K); }
    var u = N(v.u); if (!u) return bad('사용전압을 넣어 주세요'); if (u <= 7) return bad('특고압은 7kV를 초과하는 전압입니다');
    if (k === 'city') { if (u > 170) return out('시가지 표의 범위 밖', [['넣은 전압', f(u) + 'kV']], ['표 333.1-3은 170kV 이하 가공전선로에 씁니다.']); var s = step(u, 35); h = u <= 35 ? (ins === 'ins' ? 8 : 10) : 10 + 0.12 * s; return out('지표상 ' + f(h) + 'm 이상', [['식', u <= 35 ? (ins === 'ins' ? '35kV 이하, 특고압 절연전선' : '35kV 이하') : '10 + 0.12 × ' + s, s ? '(' + f(u) + ' - 35) ÷ 10을 올림' : ''], ['근거', '표 333.1-3']], ['시가지 그 밖에 인가가 밀집한 지역에 시설하는 170kV 이하 가공전선로의 값입니다.', u <= 25 ? '25kV 이하 중성선 다중접지(2초 이내 차단) 선로는 333.32에 따라 333.1을 적용하지 않을 수 있습니다. 이때 높이는 표 333.7-1의 값(도로 6m, 평지 5m)을 씁니다.' : '']); }
    var n = step(u, 160); if (w === 'mtn' && u <= 35) return out('지표상 5m 이상', [['근거', '표 333.7-1'], ['구분', '35kV 이하']], ['35kV 이하는 산지에 따로 정한 값이 없어 일반 값과 같습니다.']);
    if (u <= 35) h = { road: 6, rail: 6.5, foot: ins === 'bare' ? 5 : 4, etc: 5 }[w]; else h = { road: 6, rail: 6.5, foot: ins === 'cable' && u <= 160 ? 5 : 6, etc: 6, mtn: 5 }[w] + 0.12 * n;
    if (w === 'foot' && u <= 35 && ins === 'bare') K.push('횡단보도교 위의 4m는 특고압 절연전선이나 케이블일 때의 값입니다.');
    return out((w === 'mtn' ? '지표상' : PL[w]) + ' ' + f(h) + 'm 이상', [['식', n ? f(h - 0.12 * n) + ' + 0.12 × ' + n : f(h) + 'm', n ? '(' + f(u) + ' - 160) ÷ 10을 올림' : ''], ['구분', u <= 35 ? '35kV 이하' : u <= 160 ? '35kV 초과 160kV 이하' : '160kV 초과'], ['근거', '표 333.7-1']], K.concat(['시가지에서는 더 높은 값을 적용합니다. 전선로에서 시가지를 골라 보세요.'])); }
  var PL = { road: '지표상', rail: '레일면상', foot: '노면상', etc: '지표상' };
  function bld(v) { var k = v.k, p = v.p, w = v.w, h, e = '', u = N(v.u), x = '', t; // w: bare 나전선·일반, low 저압 절연전선, ins 고압·특고압 절연전선, cab 케이블
    if (k === 'lv') { t = '표 332.11-1'; h = p === 'up' ? (w === 'ins' || w === 'cab' ? 1 : 2) : (w === 'ins' || w === 'cab' ? 0.4 : 1.2); if (h === 1.2) e = '0.8m'; }
    else if (k === 'hv') { t = '표 332.11-2'; h = p === 'up' ? (w === 'cab' ? 1 : 2) : (w === 'cab' ? 0.4 : 1.2); if (h === 1.2) e = '0.8m'; }
    else if (k === 'm25') { t = '표 333.32-3'; h = p === 'up' ? { ins: 2.5, cab: 1.2 }[w] || 3 : { ins: 1, cab: 0.5 }[w] || 1.5; }
    else { if (!u) return bad('사용전압을 넣어 주세요'); if (u <= 7) return bad('특고압은 7kV를 초과하는 전압입니다'); if (u >= 400) return out('28m 이상의 수직거리', [['대상', '400kV 이상 교류 특고압 가공전선이 건조물과 제2차 접근상태일 때']], ['단독주택, 공동주택, 학교, 병원 등은 대상에서 빠집니다. KEC 333.23의 4에 다른 조건이 더 있습니다.']); t = '표 333.23-1'; h = w === 'ins' ? (p === 'up' ? 2.5 : 1.5) : w === 'cab' ? (p === 'up' ? 1.2 : 0.5) : 3; var n = step(u, 35); if (n) { x = f(h) + ' + 0.15 × ' + n; h += 0.15 * n; } if (w === 'ins' && p !== 'up') e = f(1 + 0.15 * n) + 'm'; }
    return out(f(h) + 'm 이상', [['위치', p === 'up' ? '상부 조영재의 위쪽' : '상부 조영재의 옆쪽이나 아래쪽, 기타 조영재'], x ? ['식', x, '35kV를 초과하는 10kV 또는 그 단수마다 0.15m'] : null, e ? ['사람이 쉽게 닿지 않게 하면', e + ' 이상'] : null, ['근거', t]], ['상부 조영재는 지붕, 챙, 옷 말리는 곳처럼 사람이 올라갈 우려가 있는 부분입니다.', k === 'm25' ? '15kV 초과 25kV 이하, 중성선 다중접지식이고 지락 때 2초 이내에 자동 차단하는 전선로의 값입니다.' : '']); }
  function pole(v) { var L = N(v.l), P = N(v.p) || 6.8, soft = v.g === 'y', B = L <= 15 ? L / 6 : 2.5, b = L <= 15 ? f(L) + ' ÷ 6 = ' + f(L / 6) + 'm' : '15m 초과이므로 2.5m', d, why; if (!L) return bad('전주 길이를 넣어 주세요');
    var no = function (m) { return out('이 조문의 깊이로 정할 수 없음', [['전체 길이', f(L) + 'm'], ['설계하중', f(P) + 'kN']], [m, '기초의 안전율이 2 이상이 되도록 따로 계산합니다.']); };
    if (L > 20 || P > 14.72) return no('조문은 전체 길이 20m 이하, 설계하중 14.72kN 이하까지 깊이를 정합니다.');
    if (P <= 6.8) { if (L <= 16) { d = B; why = b; } else { if (soft) return no('16m를 넘는 전주는 지반이 연약한 곳에 이 값을 쓸 수 없습니다.'); d = 2.8; why = '16m 초과 20m 이하'; } }
    else { if (L < 14) return no('설계하중 6.8kN 초과는 14m 이상 20m 이하인 철근 콘크리트주에만 깊이를 정합니다.'); if (soft) return no('설계하중 6.8kN 초과는 지반이 연약한 곳에 이 값을 쓸 수 없습니다.'); if (P <= 9.8) { d = B + 0.3; why = b + ', 여기에 0.3m를 더함'; } else if (L <= 15) { d = B + 0.5; why = b + ', 여기에 0.5m를 더함'; } else if (L <= 18) { d = 3; why = '15m 초과 18m 이하'; } else { d = 3.2; why = '18m 초과'; } }
    d = Math.ceil(d * 100 - 1e-6) / 100; return out(f(d) + 'm 이상 묻음', [['셈', why], ['설계하중', P <= 6.8 ? '6.8kN 이하' : P <= 9.8 ? '6.8kN 초과 9.8kN 이하' : '9.81kN 초과 14.72kN 이하'], ['땅 위에 남는 길이', f(L - d) + 'm 이하']], [soft ? '논처럼 지반이 연약한 곳이므로 견고한 전주 버팀대를 함께 시설합니다.' : '', '소수 셋째 자리에서 올렸습니다.']); }
  function fence(v) { var u = N(v.u), h = N(v.h); if (!u) return bad('사용전압을 넣어 주세요'); if (u <= 1) return bad('고압이나 특고압 전압을 넣어 주세요'); var n = step(u, 160), t = u <= 35 ? 5 : 6 + 0.12 * n; if (h && h < 2) return out('울타리 높이가 모자람', [['넣은 높이', f(h) + 'm'], ['필요한 높이', '2m 이상']], ['울타리·담 등의 높이는 2m 이상, 땅과 하단 사이는 0.15m 이하입니다.']); h = h || 2;
    return out('합계 ' + f(t) + 'm 이상', [['식', u <= 35 ? '35kV 이하' : n ? '6 + 0.12 × ' + n : '35kV 초과 160kV 이하', n ? '(' + f(u) + ' - 160) ÷ 10을 올림' : ''], ['울타리에서 충전부분까지', f(Math.max(0, t - h)) + 'm 이상', '합계에서 울타리 높이 ' + f(h) + 'm를 뺌'], ['기계기구를 높이 달 때', '충전부분 지표상 ' + f(t) + 'm 이상', u > 7 ? '표 341.4-1' : '고압은 341.8에서 4.5m(시가지 외 4m)로 정합니다']].slice(0, u > 7 ? 3 : 2), ['울타리 높이는 2m 이상, 땅과 하단 사이는 0.15m 이하입니다.']); }

  var SUP = { pvc: ['합성수지관', '1.5m', '관의 끝, 박스와의 접속점, 관끼리의 접속점 가까이에도 지지', '232.11.3'], cable: ['케이블(조영재의 아랫면·옆면)', '2m', '사람이 닿을 우려가 없는 곳에서 수직으로 붙이면 6m', '232.51.1'], cab: ['캡타이어케이블', '1m', '', '232.51.1'], duct: ['금속덕트', '3m', '취급자만 출입하는 곳에서 수직으로 붙이면 6m', '232.31.3'], bus: ['버스덕트', '3m', '취급자만 출입하는 곳에서 수직으로 붙이면 6m', '232.61.1'], light: ['라이팅덕트', '2m', '', '232.71.1'], insu: ['애자공사(조영재의 윗면·옆면)', '2m', '400V 초과로 조영재에 따라 붙이지 않으면 6m', '232.56.1'], trench: ['케이블트렌치 받침대', '2m', '배선 회로별로 구분', '232.24'], neon: ['네온방전등 관등회로 전선', '1m', '유리관 지지점은 0.5m', '234.12.3'], pole: ['전주외등 배선의 새들·밴드', '1.5m', '전주에 닿아 내려오는 부분', '234.10.3'], hv: ['고압 옥내 애자공사', '6m', '조영재의 면을 따라 붙이면 2m', '342.1'] };
  function support(v) { var s = SUP[v.m]; return out(s[1] + ' 이하', [['공사', s[0]], s[2] ? ['예외와 조건', s[2]] : null, ['근거', 'KEC ' + s[3]]]); }

  function house(v) { var a = N(v.a), n = Math.round(N(v.n)); if (!a || !n) return bad('전용면적과 세대수를 넣어 주세요'); var o = Math.max(0, a - 60) / 10, q = 3 + 0.5 * o, c = 3 + 0.5 * Math.ceil(o - 1e-9), s = n <= 500 ? 45 : n <= 1000 ? 42 : 40, same = Math.abs(q - c) < 1e-9;
    return out('세대당 ' + f(q) + 'kW' + (same ? '' : ', 10㎡ 단위로 올리면 ' + f(c) + 'kW'), [['최소 수용률', s + '%', n <= 500 ? '500세대 이하' : n <= 1000 ? '500세대 초과 1,000세대 이하' : '1,000세대 초과'], ['세대 부하 합계', f(c * n) + 'kW', '올린 값 ' + f(c) + 'kW × ' + f(n) + '세대'], ['최소 수용률을 곱한 값', f(c * n * s / 100) + 'kW']], ['공용 부하와 역률, 여유율은 넣지 않았습니다.']); }

  var TOOLS = { house: house, support: support, ground: ground, pe: pe, peCalc: peCalc, neutral: neutral, tt: tt, insul: insul, withstand: withstand, leak: leak, volt: volt, cut: cut, breaker: breaker, overload: overload, short: short, vdrop: vdrop, height: height, bld: bld, pole: pole, fence: fence };
  var E = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  function html(r) { var h = '<p class="kec-big' + (r.bad ? ' kec-ask' : '') + '">' + E(r.big) + '</p>';
    if (r.rows.length) h += '<dl class="kec-res">' + r.rows.map(function (x) { return '<div><dt>' + E(x[0]) + '</dt><dd>' + E(x[1]) + (x[2] ? '<small>' + E(x[2]) + '</small>' : '') + '</dd></div>'; }).join('') + '</dl>';
    if (r.notes.length) h += '<ul class="kec-notes">' + r.notes.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul>'; return h; }
  G.KecCalc = { TOOLS: TOOLS, html: html, wsMul: wsMul, trip: trip, SUP: SUP, CUT: CUT, KV: KV, step: step };

  if (typeof document === 'undefined') return;
  document.querySelectorAll('form[data-kec]').forEach(function (form) {
    var o = form.querySelector('output'), run = function () { var v = {}; Array.prototype.forEach.call(form.elements, function (e) { if (e.name) v[e.name] = e.value; });
      form.querySelectorAll('[data-when]').forEach(function (x) { x.hidden = !x.getAttribute('data-when').split(';').every(function (w) { var a = w.split('='); return a[1].split('|').indexOf(v[a[0]]) >= 0; }); }); o.innerHTML = html(TOOLS[form.getAttribute('data-kec')](v)); };
    form.addEventListener('input', run); form.addEventListener('change', run); form.addEventListener('submit', function (e) { e.preventDefault(); run(); o.scrollIntoView({ block: 'nearest' }); }); run();
  });
  var law = function () { var d = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); } }; law(); window.addEventListener('hashchange', law);
  document.querySelectorAll('a[href^="#k"]').forEach(function (a) { a.addEventListener('click', function () { setTimeout(law, 0); }); });
  document.querySelectorAll('.kec-tw').forEach(function (w) { if (w.scrollWidth > w.clientWidth + 1) { var n = document.createElement('p'); n.className = 'kec-nt'; n.textContent = '표를 옆으로 밀면 나머지 칸이 보입니다.'; w.parentNode.insertBefore(n, w); } });
  var q = document.querySelector('[data-kec-find]');
  if (q) q.addEventListener('input', function () { var w = q.value.toLowerCase().split(/\s+/).filter(Boolean), n = 0; document.querySelectorAll('.kec-list li').forEach(function (x) { var t = (x.textContent + ' ' + x.getAttribute('data-k')).toLowerCase(), s = t.replace(/\s/g, ''); x.hidden = !w.every(function (y) { return s.indexOf(y) >= 0; }); if (!x.hidden) n++; });
    document.querySelectorAll('.kec-list').forEach(function (s) { var g = s.querySelector('li:not([hidden])'); s.hidden = !g; var p = s.previousElementSibling; if (p && p.tagName === 'H3') p.hidden = !g; }); document.querySelector('.kec-zero').hidden = n > 0; });
})(typeof globalThis !== 'undefined' ? globalThis : window);
