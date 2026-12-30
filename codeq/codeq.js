// 정처기 코드 읽기 쪽의 계산과 화면. 계산과 그리기는 쪽을 만들 때(node)도 같은 것을 쓴다
(function (root) {
  'use strict';
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var f2 = function (v) { return (Math.round(v * 100 + 1e-7) / 100).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1'); };

  // ---------- 서브넷
  var ipS = function (n) { return [16777216, 65536, 256, 1].map(function (d) { return Math.floor(n / d) % 256; }).join('.'); };
  var ipN = function (s) { var m = String(s).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/); if (!m) return null; var n = 0; for (var i = 1; i < 5; i++) { if (+m[i] > 255) return null; n = n * 256 + +m[i]; } return n; };
  var maskS = function (p) { return ipS(4294967296 - Math.pow(2, 32 - p)); };
  // /26, 26, 255.255.255.192 를 모두 받는다
  var preOf = function (s) { s = String(s).trim().replace(/^\//, ''); if (/^\d{1,2}$/.test(s)) return +s <= 32 ? +s : null; for (var p = 0; p <= 32; p++) if (maskS(p) === s) return p; return null; };
  function subnet(ip, p) { var n = typeof ip === 'number' ? ip : ipN(ip), sz = Math.pow(2, 32 - p), net = Math.floor(n / sz) * sz, bc = net + sz - 1; return { ip: n, p: p, size: sz, net: net, bc: bc, mask: maskS(p), first: p >= 31 ? net : net + 1, last: p >= 31 ? bc : bc - 1, usable: p === 32 ? 1 : p === 31 ? 2 : sz - 2 }; }
  var bits = function (n) { var s = ''; for (var i = 31; i >= 0; i--) s += Math.floor(n / Math.pow(2, i)) % 2; return s; };
  var vBits = function (n, p) { var b = bits(n), o = ''; for (var i = 0; i < 4; i++) { var a = b.slice(i * 8, i * 8 + 8), c = Math.max(0, Math.min(8, p - i * 8)); o += (i ? '<i>.</i>' : '') + (c ? '<b>' + a.slice(0, c) + '</b>' : '') + a.slice(c); } return o; };
  function vSubnet(r) { return '<div class="codeq-scroll"><table class="codeq-tb codeq-bin codeq-sub"><caption>2진수에서 굵은 곳이 네트워크 비트</caption><thead><tr><th></th><th>10진수</th><th>2진수</th></tr></thead><tbody>' + [['IP 주소', r.ip], ['마스크', 4294967296 - r.size], ['네트워크 주소', r.net], ['브로드캐스트', r.bc]].slice(0, r.p >= 31 ? 3 : 4).map(function (x) { return '<tr><th>' + x[0] + '</th><td>' + ipS(x[1]) + '</td><td class="codeq-bits">' + vBits(x[1], r.p) + '</td></tr>'; }).join('') + '</tbody></table></div>'; }

  // ---------- 스케줄링. 프로세스 {n, a 도착, b 실행}
  function sched(kind, ps, q) {
    var t = 0, seg = [], log = [], left = ps.map(function (p, i) { return { n: p.n, a: p.a, b: p.b, i: i, r: p.b }; }), run = function (n, d) { var l = seg[seg.length - 1]; if (l && l.n === n && l.e === t && kind !== 'RR') l.e += d; else seg.push({ n: n, s: t, e: t + d }); t += d; };
    if (kind === 'RR') {
      var wait = left.slice().sort(function (x, y) { return x.a - y.a || x.i - y.i; }), Q = [], come = function () { while (wait.length && wait[0].a <= t) Q.push(wait.shift()); };
      come(); while (Q.length || wait.length) { if (!Q.length) { t = wait[0].a; come(); } var p = Q.shift(), d = Math.min(q, p.r), l = { t: t, n: p.n, d: d, q: Q.map(function (x) { return x.n; }) }; run(p.n, d); p.r -= d; l.r = p.r; come(); if (p.r) Q.push(p); log.push(l); }
    } else {
      var cur = null; while (left.length) {
        var ok = left.filter(function (p) { return p.a <= t; }); if (!ok.length) { t = Math.min.apply(null, left.map(function (p) { return p.a; })); continue; }
        var key = function (p) { return kind === 'FCFS' ? p.a : kind === 'SJF' ? p.b : kind === 'SRT' ? p.r : -(t - p.a + p.b) / p.b; };
        ok.sort(function (x, y) { var d = key(x) - key(y); return Math.abs(d) > 1e-9 ? d : kind === 'SRT' && (x === cur || y === cur) ? (x === cur ? -1 : 1) : x.a - y.a || x.i - y.i; });
        var c = ok[0], w = c.r; if (kind === 'SRT') { var nx = left.filter(function (p) { return p.a > t; }).map(function (p) { return p.a - t; }); if (nx.length) w = Math.min(w, Math.min.apply(null, nx)); }
        log.push({ t: t, n: c.n, k: ok.map(function (p) { return [p.n, kind === 'HRN' ? -key(p) : key(p), t - p.a, p.b]; }) }); run(c.n, w); c.r -= w; cur = c; if (!c.r) left.splice(left.indexOf(c), 1);
      }
    }
    var end = {}; seg.forEach(function (s) { end[s.n] = s.e; }); var rows = ps.map(function (p) { return { n: p.n, a: p.a, b: p.b, e: end[p.n], t: end[p.n] - p.a, w: end[p.n] - p.a - p.b }; }), av = function (k) { return rows.reduce(function (x, y) { return x + y[k]; }, 0) / rows.length; };
    return { kind: kind, seg: seg, log: log, rows: rows, w: av('w'), t: av('t'), order: rows.slice().sort(function (x, y) { return x.e - y.e; }).map(function (x) { return x.n; }) };
  }
  var tb = function (cap, H, R, cls) { return '<div class="codeq-scroll"><table class="codeq-tb ' + (cls || '') + '">' + (cap ? '<caption>' + cap + '</caption>' : '') + '<thead><tr>' + H.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + R.map(function (r) { return '<tr' + (r.c ? ' class="' + r.c + '"' : '') + '>' + (r.v || r).map(function (x, i) { return i ? '<td>' + x + '</td>' : '<th>' + x + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; };
  // 칸은 시간에 비례해 그리되 글자가 겹치지 않게 38보다 좁히지 않는다. 길어지면 옆으로 밀어 본다
  function vGantt(seg) { var t = seg[0].s, o = [], at = 0, W; seg.forEach(function (s) { if (s.s > t) o.push({ s: t, e: s.s }); o.push(s); t = s.e; }); var t0 = o[0].s, unit = 600 / (t - t0);
    var box = o.map(function (s) { var w = Math.max(38, (s.e - s.s) * unit), b = { s: s, x: at, w: w }; at += w; return b; }); W = Math.round(at); var long = W > 720;
    return '<div class="codeq-scroll codeq-full"' + (long ? ' tabindex="0" role="group" aria-label="간트 차트"' : '') + '><svg class="codeq-gantt' + (long ? ' codeq-long" width="' + (W + 30) + '" height="92' : '') + '" viewBox="-14 0 ' + (W + 30) + ' 92" role="img" aria-label="' + esc('간트 차트: ' + o.map(function (s) { return (s.n || '쉼') + ' ' + s.s + '~' + s.e; }).join(', ')) + '">' + box.map(function (b) { var s = b.s; return '<rect x="' + b.x.toFixed(1) + '" y="4" width="' + b.w.toFixed(1) + '" height="50"' + (s.n ? '' : ' class="idle"') + '/>' + (s.n ? '<text x="' + (b.x + b.w / 2).toFixed(1) + '" y="38">' + esc(s.n) + '</text>' : '') + '<text class="t" x="' + (b.x + b.w).toFixed(1) + '" y="82">' + s.e + '</text>'; }).join('') + '<text class="t" x="0" y="82">' + t0 + '</text></svg></div>'; }
  function vSched(r) {
    var N = r.rows.map(function (x) { return x.n; }), of = function (l, n) { return l.k.filter(function (x) { return x[0] === n; })[0]; }, o = vGantt(r.seg);
    if (r.kind === 'HRN') o += tb('고를 때마다 계산한 우선순위 (대기 + 실행) ÷ 실행', ['시각'].concat(N, '고른 것'), r.log.map(function (l) { return [l.t].concat(N.map(function (n) { var x = of(l, n); return x ? f2(x[1]) : ''; }), '<b>' + l.n + '</b>'); }));
    if (r.kind === 'SRT') o += tb('새로 도착하거나 끝날 때마다 견준 남은 시간', ['시각'].concat(N, '고른 것'), r.log.map(function (l) { return [l.t].concat(N.map(function (n) { var x = of(l, n); return x ? x[1] : ''; }), '<b>' + l.n + '</b>'); }));
    if (r.kind === 'RR') o += tb('차례마다 남은 시간과 줄', ['시각', '실행', '쓴 시간', '남은 시간', '시작할 때 기다리던 줄'], r.log.map(function (l) { return [l.t, '<b>' + l.n + '</b>', l.d, l.r, l.q.join(', ') || '없음']; }));
    return o + tb('프로세스마다 계산한 시간', ['', '도착', '실행', '완료', '반환', '대기'], r.rows.map(function (x) { return [x.n, x.a, x.b, x.e, x.t, x.w]; }).concat([['평균', '', '', '', f2(r.t), f2(r.w)]]));
  }

  // ---------- 페이지 교체
  function paging(kind, ref, n) {
    var fr = [], rows = [], miss = 0, i; for (i = 0; i < n; i++) fr.push(null); var inAt = {}, useAt = {}, cnt = {};
    ref.forEach(function (p, t) {
      var at = fr.indexOf(p), out = null, hit = at >= 0; if (!hit) { miss++; at = fr.indexOf(null); if (at < 0) { var best = null; fr.forEach(function (x, j) { var nx = ref.indexOf(x, t + 1), k = kind === 'FIFO' ? [inAt[x], 0] : kind === 'LRU' ? [useAt[x], 0] : kind === 'LFU' ? [cnt[x], inAt[x]] : [nx < 0 ? -1e9 : -nx, inAt[x]]; if (!best || k[0] < best[0] || (k[0] === best[0] && k[1] < best[1])) best = [k[0], k[1], j]; }); at = best[2]; out = fr[at]; } fr[at] = p; inAt[p] = t; cnt[p] = 0; }
      useAt[p] = t; cnt[p]++; rows.push({ p: p, fr: fr.slice(), hit: hit, out: out, at: at, cnt: fr.map(function (x) { return x === null ? null : cnt[x]; }) });
    }); return { kind: kind, n: n, rows: rows, miss: miss, hit: ref.length - miss, left: fr.filter(function (x) { return x !== null; }) };
  }
  function vPage(r) { var H = ['참조'].concat(r.rows.map(function (x) { return x.p; })), R = []; for (var i = 0; i < r.n; i++) R.push(['프레임 ' + (i + 1)].concat(r.rows.map(function (x) { return x.fr[i] === null ? '' : (x.at === i && !x.hit ? '<b>' + x.fr[i] + '</b>' : x.fr[i]) + (r.kind === 'LFU' ? '<sup>' + x.cnt[i] + '</sup>' : ''); }))); R.push({ c: 'codeq-pf', v: ['부재'].concat(r.rows.map(function (x) { return x.hit ? '' : '●'; })) }); R.push(['내보냄'].concat(r.rows.map(function (x) { return x.out === null ? '' : x.out; }))); return tb('', H, R, 'codeq-pg'); }

  // ---------- 비트
  var bin = function (n, w) { var u = n >>> 0, s = u.toString(2); while (s.length < 32) s = '0' + s; return s.slice(32 - w); };
  function bitop(a, b, k) { var L = [['a', a], ['b', b], ['a &amp; b', a & b], ['a | b', a | b], ['a ^ b', a ^ b], ['~a', ~a], ['a &lt;&lt; ' + k, a << k], ['a &gt;&gt; ' + k, a >> k]].slice(0, a < 0 ? 6 : 8), w = L.some(function (x) { return x[1] > 65535 || x[1] < -32768; }) ? 32 : L.some(function (x) { return x[1] > 255 || x[1] < -128; }) ? 16 : 8; return { w: w, cut: a < 0, rows: L.map(function (x) { return { n: x[0], v: x[1], b: bin(x[1], w), x: (x[1] >>> 0).toString(16) }; }) }; }
  function vBit(r) { return tb('', ['식', '10진수', '2진수 ' + r.w + '자리', '%x로 찍으면'], r.rows.map(function (x) { return [x.n, x.v, '<span class="codeq-bits">' + x.b.replace(/(.{4})(?=.)/g, '$1 ') + '</span>', x.x]; }), 'codeq-bin') + (r.cut ? '<p class="codeq-leg">a가 음수라 &lt;&lt;와 &gt;&gt; 줄은 뺐습니다. C에서는 음수를 왼쪽으로 밀면 결과가 정해져 있지 않고, 오른쪽으로 민 값은 컴파일러가 정합니다.</p>' : ''); }

  // ---------- 채점. 맞음 ok, 빈칸만 다름 space, 다름 no
  function grade(kind, ans, s, any) {
    var line = function (x) { return String(x).replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n+$/, ''); }, sq = function (x) { return String(x).replace(/\s+/g, ''); };
    if (kind === 'num') { var m = String(s).replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m && Math.abs(+m[0] - +ans) < 0.0051 ? 'ok' : 'no'; }
    if (kind === 'ip') return sq(s).replace(/\/\d+$/, '') === ans ? 'ok' : 'no';
    if (kind === 'word') return sq(s).toUpperCase().replace(/^\//, '') === sq(ans).toUpperCase().replace(/^\//, '') ? 'ok' : 'no';
    if (kind === 'list' || kind === 'set') { var l = function (x) { var y = String(x).toUpperCase().replace(/(\d)번/g, '$1 ').split(/[\s,>→{}\[\]()-]+/).filter(Boolean); return (kind === 'set' ? y.sort() : y).join(' '); }; return l(s) === l(ans) ? 'ok' : 'no'; }
    if (kind === 'sql') { var g = function (x) { var y = String(x).trim().split('\n').map(function (r) { return r.trim().split(/[\s,|]+/).filter(Boolean).map(function (v) { return /^-?\d+(\.\d+)?$/.test(v) ? String(+v) : v.toUpperCase(); }).join(' '); }).filter(Boolean); if (any) y.sort(); return y.join('\n'); }; return g(s) === g(ans) ? 'ok' : 'no'; }
    return line(s) === line(ans) ? 'ok' : sq(s) === sq(ans) && sq(s) ? 'space' : 'no';
  }

  var api = { esc: esc, f2: f2, ipS: ipS, ipN: ipN, maskS: maskS, preOf: preOf, subnet: subnet, vSubnet: vSubnet, sched: sched, vSched: vSched, vGantt: vGantt, paging: paging, vPage: vPage, bitop: bitop, vBit: vBit, grade: grade };
  // 도구: 칸의 글자를 받아 결과 HTML이나 오류 문장을 돌려준다
  var nums = function (s) { return String(s).trim().split(/[\s,]+/).filter(Boolean).map(Number); }, bad = function (t) { return { err: t }; }, whole = function (l) { return l.every(function (x) { return x === Math.floor(x) && x >= 0; }); };
  api.tools = {
    subnet: function (v) {
      var ip = String(v.ip).trim(), sl = ip.match(/^(.*?)\/(\d{1,2})$/), pre = v.p; if (sl) { ip = sl[1]; pre = sl[2]; } var n = ipN(ip), p = preOf(pre);
      if (n === null) return bad('IP 주소는 192.168.10.77처럼 0부터 255까지의 수 네 개로 적어 주세요.'); if (p === null || p < 1) return bad('프리픽스는 1부터 32까지의 수나 255.255.255.192 같은 마스크로 적어 주세요.');
      var r = subnet(n, p), L = [['네트워크 주소', ipS(r.net)], ['브로드캐스트 주소', p >= 31 ? '없음' : ipS(r.bc)], ['장비에 줄 수 있는 주소', ipS(r.first) + ' ~ ' + ipS(r.last)], ['쓸 수 있는 개수', r.usable.toLocaleString('en-US') + '개'], ['서브넷 마스크', r.mask + ' (/' + p + ')']];
      return { html: '<dl class="codeq-res">' + L.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>' + vSubnet(r) };
    },
    sched: function (v) {
      var a = nums(v.a), b = nums(v.b), q = +v.q; if (!a.length || a.length !== b.length) return bad('도착시간과 실행시간의 개수를 맞춰 주세요. 지금은 ' + a.length + '개와 ' + b.length + '개입니다.'); if (a.length > 8) return bad('프로세스는 8개까지 넣을 수 있습니다.');
      if (!whole(a) || !whole(b) || b.some(function (x) { return x < 1 || x > 100; }) || a.some(function (x) { return x > 500; })) return bad('도착시간은 0부터 500까지, 실행시간은 1부터 100까지의 정수로 적어 주세요.'); if (v.k === 'RR' && !(q >= 1 && q === Math.floor(q) && q <= 100)) return bad('할당 시간은 1부터 100까지의 정수로 적어 주세요.');
      var ps = a.map(function (x, i) { return { n: 'P' + (i + 1), a: x, b: b[i] }; }), K = ['FCFS', 'SJF', 'HRN', 'SRT', 'RR'], qq = q >= 1 && q === Math.floor(q) ? q : 2, r = sched(v.k, ps, qq); if (r.seg.length > 60) return bad('바뀌는 횟수가 너무 많습니다. 할당 시간을 늘려 주세요.');
      return { html: '<p class="codeq-big">평균 대기시간 <b>' + f2(r.w) + '</b>, 평균 반환시간 <b>' + f2(r.t) + '</b></p>' + vSched(r) + tb('같은 프로세스를 다섯 방식으로 처리하면', ['방식', '평균 대기', '평균 반환'], K.map(function (k) { var x = sched(k, ps, qq); return { c: k === v.k ? 'codeq-on' : '', v: [k + (k === 'RR' ? ' (할당 ' + qq + ')' : ''), f2(x.w), f2(x.t)] }; })) };
    },
    paging: function (v) {
      var ref = nums(v.ref), n = +v.n; if (!ref.length || !whole(ref) || ref.some(function (x) { return x > 999; })) return bad('참조할 페이지 번호를 0부터 999까지의 정수로 띄어 적어 주세요.'); if (ref.length > 30) return bad('참조는 30번까지 넣을 수 있습니다.'); if (!(n >= 1 && n <= 7 && n === Math.floor(n))) return bad('프레임 수는 1부터 7까지의 정수로 적어 주세요.');
      var r = paging(v.k, ref, n); return { html: '<p class="codeq-big">페이지 부재 <b>' + r.miss + '번</b>, 적중 ' + r.hit + '번</p>' + vPage(r) + tb('같은 참조열을 네 방식으로 처리하면', ['방식', '페이지 부재', '적중률'], ['FIFO', 'LRU', 'LFU', 'OPT'].map(function (k) { var x = paging(k, ref, n); return { c: k === v.k ? 'codeq-on' : '', v: [k, x.miss + '번', f2(x.hit / ref.length * 100) + '%'] }; })) };
    },
    bit: function (v) { var a = +v.x, b = +v.y, k = +v.s, ok = function (x) { return x === Math.floor(x) && Math.abs(x) <= 1e6; }; if (String(v.x).trim() === '' || String(v.y).trim() === '' || !ok(a) || !ok(b)) return bad('a와 b는 -1,000,000부터 1,000,000까지의 정수로 적어 주세요.'); if (!(k >= 0 && k <= 10 && k === Math.floor(k))) return bad('옮길 칸은 0부터 10까지의 정수로 적어 주세요.'); return { html: vBit(bitop(a, b, k)) }; }
  };
  root.CODEQ = api; if (!root.document) return;

  // ---------- 화면
  var D = root.document, all = function (q, e) { return Array.prototype.slice.call((e || D).querySelectorAll(q)); }, el = function (t, c, x) { var e = D.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  all('.codeq-tool').forEach(function (T) {
    var out = T.querySelector('.codeq-out'), err = T.querySelector('.codeq-err'), f = api.tools[T.getAttribute('data-tool')], go = function () { var v = {}; all('[name]', T).forEach(function (i) { v[i.name] = i.value; }); var r = f(v); err.textContent = r.err || ''; err.hidden = !r.err; if (r.err) out.innerHTML = ''; else out.innerHTML = r.html; }, sync = function () { var k = T.querySelector('select[name=k]'), q = T.querySelector('.codeq-rr'); if (k && q) q.hidden = k.value !== 'RR'; };
    all('input,select', T).forEach(function (i) { i.addEventListener('input', function () { sync(); go(); }); }); T.addEventListener('submit', function (e) { e.preventDefault(); go(); }); sync();
  });
  all('.codeq-q').forEach(function (Q) {
    var box = Q.querySelector('.codeq-in'), inp = box.querySelector('textarea,input'), say = box.querySelector('.codeq-say'), ans = Q.querySelector('.codeq-ans'), det = Q.querySelector('details'), btn = box.querySelector('button'); box.hidden = false;
    var go = function () { if (!inp.value.trim()) { say.className = 'codeq-say'; say.textContent = '먼저 답을 적어 주세요.'; inp.focus(); return; } var r = grade(Q.getAttribute('data-k'), ans.getAttribute('data-a') || ans.textContent, inp.value, Q.hasAttribute('data-any')); say.className = 'codeq-say codeq-' + r; say.textContent = r === 'ok' ? '맞았습니다. 풀이에서 과정도 확인해 보세요.' : r === 'space' ? '값은 맞고 빈칸이나 줄바꿈이 다릅니다.' : '다릅니다. 풀이를 열어 어느 줄에서 갈렸는지 찾아보세요.'; };
    btn.addEventListener('click', go); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || inp.tagName === 'INPUT')) { e.preventDefault(); go(); } }); inp.addEventListener('input', function () { say.textContent = ''; say.className = 'codeq-say'; });
    if (det) det.addEventListener('toggle', function () { if (!det.open) reset(Q); });
  });
  var reset = function (S) { var b = S.querySelector('.codeq-step'); if (b && b.off) b.off(); };
  // 한 줄씩 보기: 뒤의 줄을 가리고, 코드에서 지금 줄을 칠한다
  all('.codeq-tr').forEach(function (T) {
    var S = T.closest('.codeq-q,.codeq-ex'), rows = all('tbody tr', T), code = all('.codeq-code [data-l]', S), k = -1, bar = el('div', 'codeq-step'), go = el('button', 'codeq-b', '한 줄씩 보기'), prev = el('button', 'codeq-b', '이전'), next = el('button', 'codeq-b codeq-n', '다음'), end = el('button', 'codeq-b', '모두 보기'), now = el('p', 'codeq-now'); [go, prev, next, end].forEach(function (b) { b.type = 'button'; }); now.setAttribute('role', 'status');
    var draw = function () { var on = k >= 0; go.hidden = on; prev.hidden = next.hidden = end.hidden = now.hidden = !on; prev.disabled = k <= 0; next.disabled = k >= rows.length - 1; rows.forEach(function (r, i) { r.classList.toggle('codeq-hid', on && i > k); r.classList.toggle('codeq-cur', on && i === k); }); var l = on ? rows[k].getAttribute('data-l') : null, tx = ''; code.forEach(function (c) { var h = c.getAttribute('data-l') === l; c.classList.toggle('codeq-cur', h); if (h) tx = c.textContent.trim(); }); if (on) now.textContent = (k + 1) + '/' + rows.length + '  ' + l + '줄: ' + tx; if (on) show(rows[k]); };
    // 바뀐 칸(여럿이면 마지막)이나 이번에 찍은 출력이 표 밖에 있으면 옆으로 민다
    var sc = T.querySelector('.codeq-scroll'), show = function (row) { var c = all('.codeq-chg', row).pop(), o = row.querySelector('.codeq-o'); if (o && o.textContent) c = o; if (!c) return; var a = c.offsetLeft, b = a + c.offsetWidth, head = row.firstChild.offsetWidth; if (b > sc.scrollLeft + sc.clientWidth) sc.scrollLeft = Math.min(a - head, b - sc.clientWidth); else if (a < sc.scrollLeft + head) sc.scrollLeft = Math.max(0, a - head); };
    go.addEventListener('click', function () { k = 0; draw(); next.focus(); }); prev.addEventListener('click', function () { if (k > 0) k--; draw(); }); next.addEventListener('click', function () { if (k < rows.length - 1) k++; draw(); if (next.disabled) end.focus(); }); bar.off = function () { k = -1; draw(); }; end.addEventListener('click', function () { bar.off(); go.focus(); });
    [go, prev, next, end, now].forEach(function (b) { bar.appendChild(b); }); T.insertBefore(bar, T.firstChild); draw();
  });
})(typeof window === 'undefined' ? globalThis : window);
