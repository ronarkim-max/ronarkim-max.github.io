// 음식점 도구. 위쪽은 계산과 문구(시험은 test.mjs), 아래쪽은 화면. 밖으로 보내는 것은 없다
(() => {
  'use strict';
  const F = globalThis.FOOD = {};

  // ---------- 날짜. 글(YYYY-MM-DD)로 주고받고 계산은 세계시로 해서 시간대에 흔들리지 않게 한다
  const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const S = t => t.toISOString().slice(0, 10), WD = '일월화수목금토';
  F.add = (s, n) => { const t = D(s); t.setUTCDate(t.getUTCDate() + n); return S(t); };
  F.gap = (a, b) => Math.round((D(b) - D(a)) / 864e5);
  F.wd = s => WD[D(s).getUTCDay()];
  F.say = s => { const [y, m, d] = s.split('-').map(Number); return `${y}. ${m}. ${d}.(${F.wd(s)})`; };
  F.ok = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && s >= '2000-01-01' && s < '2100-01-01' && S(D(s)) === s;
  F.monday = s => F.add(s, -((D(s).getUTCDay() + 6) % 7));
  F.days = ym => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };

  // 건강진단: 만료일 전후 30일 안에 받고, 새 유효기간은 만료일 다음 날부터 1년
  F.health = (end, today) => {
    const t = D(F.add(end, 1)); t.setUTCFullYear(t.getUTCFullYear() + 1);
    const from = F.add(end, -30), to = F.add(end, 30);
    return { from, to, next: F.add(S(t), -1), state: today < from ? 'wait' : today <= end ? 'now' : today <= to ? 'late' : 'over', left: F.gap(today, end) };
  };
  // 보존식: 넣은 때부터 144시간
  F.keep = (date, time) => ({ date: F.add(date, 6), time });

  // 건강진단을 받지 않은 종업원을 일하게 한 영업자의 과태료(만원). 시행령 별표 2
  F.fine = (all, miss, nth) => { if (!(Number.isInteger(all) && Number.isInteger(miss) && miss >= 1 && miss <= all)) return 0; const T = all >= 5 ? [[50, 100, 150], [30, 60, 90]] : [[30, 60, 90], [20, 40, 60]]; return T[miss / all >= .5 ? 0 : 1][Math.min(nth, 3) - 1]; };

  // ---------- 원산지 문구. 시행규칙 별표 4의 예시와 같은 꼴
  const NATION = ['미국', '호주', '뉴질랜드', '캐나다', '멕시코', '중국', '일본', '덴마크', '독일', '스페인', '네덜란드', '프랑스', '오스트리아', '벨기에', '폴란드', '칠레', '브라질', '태국', '베트남', '러시아', '노르웨이', '페루', '인도네시아', '필리핀', '우루과이', '아일랜드', '헝가리', '핀란드', '스웨덴', '포르투갈', '이탈리아', '영국', '인도', '우크라이나', '튀르키예', '파키스탄', '에콰도르', '아르헨티나', '세네갈', '모리타니', '대만', '스위스', '체코', '루마니아', '불가리아', '리투아니아', '말레이시아', '파라과이', '콜롬비아', '몽골', '아이슬란드', '미얀마', '모로코', '남아프리카공화국'];
  F.nation = NATION;
  F.origin = o => { o = o.trim().replace(/\s+/g, ' '); if (NATION.includes(o)) return o + '산'; if (/^(한우|육우|젖소)$/.test(o)) return '국내산 ' + o; if (o === '국내') return '국내산'; if (o === '원양' || o === '연근해' || o === '외국') return o + '산'; return o; };
  const last = s => { const m = s.replace(/\([^()]*\)/g, '').match(/[가-힣](?=[^가-힣]*$)/); return m ? (m[0].charCodeAt(0) - 44032) % 28 > 0 : false; };
  F.josa = (s, y, n) => s + (last(s) ? y : n);
  F.mix = list => { const L = list.map(F.origin).filter(Boolean); if (L.length < 2) return L[0] || ''; const all = [...L.slice(0, -2), F.josa(L.at(-2), '과', '와') + ' ' + L.at(-1)].join(', '); return F.josa(all, '을', '를') + ' 섞음'; };
  F.part = g => { const o = F.mix(g.o), k = g.k.trim(); return !o ? '' : k ? `${k}: ${o}` : o; };
  F.parts = r => r.g.map(F.part).filter(Boolean);
  F.text = r => { const p = F.parts(r); return p.length ? `${r.n.trim()}(${p.join(', ')})` : ''; };
  F.warn = r => {
    const W = [], ks = r.g.map(g => g.k.trim());
    for (const g of r.g) {
      const k = g.k.trim(), O = g.o.map(F.origin).filter(Boolean);
      if (k && !O.length) W.push(`${k}의 원산지가 비어 있습니다.`);
      for (const o of O) {
        if (/^(쇠고기|소고기)$/.test(k) && /^(국내산|국산)/.test(o) && !/(한우|육우|젖소)/.test(o)) W.push('국내산 쇠고기는 한우, 육우, 젖소 가운데 하나를 함께 적습니다. 예: 국내산 한우');
        if (/^(수입산|수입|외국산)$/.test(o)) W.push(`"${o}" 대신 나라 이름을 적습니다. 국내에서 만든 가공품의 포장에 "외국산"이라고 적혀 있을 때만 그대로 옮길 수 있습니다.`);
      }
      if (new Set(O).size < O.length) W.push('같은 원산지를 두 번 적었습니다.');
    }
    if (ks.includes('배추') && !ks.includes('고춧가루')) W.push('배추김치에 고춧가루가 들어가면 고춧가루의 원산지도 적습니다.');
    if (!r.n.trim() && F.parts(r).length) W.push('음식 이름이 비어 있습니다.');
    return [...new Set(W)];
  };

  // ---------- 알레르기 유발물질. 시행규칙 별표 2(뒤의 네 가지는 2028. 1. 1.부터)
  F.alg = ['알류', '우유', '메밀', '땅콩', '대두', '밀', '고등어', '게', '새우', '돼지고기', '복숭아', '토마토', '아황산류', '호두', '닭고기', '쇠고기', '오징어', '조개류', '잣'];
  F.alg28 = ['참깨', '들깨', '아몬드', '캐슈너트'];
  F.shell = ['굴', '전복', '홍합'];
  F.has = (set, a) => a === '조개류' ? set.includes(a) || F.shell.some(s => set.includes(s)) : set.includes(a);
  F.algText = set => { const L = [...F.alg, ...F.alg28].filter(a => F.has(set, a)).map(a => { const s = F.shell.filter(x => set.includes(x)); return a === '조개류' && s.length ? `조개류(${s.join(', ')})` : a; }); return L.length ? L.join(', ') + ' 함유' : ''; };

  // ---------- 점검표에 들어가는 줄
  F.items = {
    shop: [['사람', '위생모와 마스크를 쓰고 깨끗한 위생복을 입었다'], ['사람', '설사, 발열, 손의 곪은 상처가 있는 사람은 조리에서 뺐다'], ['사람', '일 시작 전과 화장실에 다녀온 뒤 손을 씻었다'], ['사람', '모두 건강진단 유효기간 안에 있다'],
      ['재료', '소비기한이 지난 것이 없다. 버릴 것은 "폐기용"이라고 적어 따로 두었다'], ['재료', '냉장고와 냉동고가 정한 온도 안에 있다'], ['재료', '상하기 쉬운 재료를 바로 냉장고나 냉동고에 넣었다'], ['재료', '세제와 소독제를 식재료와 떨어뜨려 두었다'], ['재료', '원산지 표시와 실제로 쓰는 재료가 같다'],
      ['조리', '칼과 도마를 어류, 육류, 채소류로 나누어 썼다'], ['조리', '고기와 생선은 속까지 익혔고, 녹인 재료를 다시 얼리지 않았다'], ['조리', '손님이 남긴 음식과 진열했던 음식을 다시 쓰지 않았다'], ['조리', '식기, 수저, 행주, 도마, 칼을 소독한 것으로 썼다'],
      ['시설', '조리실 바닥, 벽, 후드에 때와 물이 고인 곳이 없다'], ['시설', '배수구 덮개와 뚜껑 있는 쓰레기통이 제자리에 있다'], ['시설', '쥐, 바퀴벌레와 그 흔적이 없다'], ['시설', '손 씻는 곳에 물, 비누, 말릴 것이 있다'], ['게시', '가격표와 원산지 표시가 손님에게 잘 보인다']],
    meal: [['개인위생', '위생복, 위생모, 마스크, 앞치마를 착용하고 장신구를 뺐다'], ['개인위생', '식품을 다루는 사람(조리종사자 포함)의 건강상태가 괜찮다'],
      ['식재료', '식재료 검수일지를 쓰고 보관했다'], ['식재료', '식재료의 소비기한이 지나지 않았다'], ['식재료', '식품과 비식품(세척제, 소독제 등)을 나누어 보관했다'], ['식재료', '냉장고와 냉동고가 적정온도이다'],
      ['조리', '생으로 내는 채소와 과일을 소독할 때 허용된 살균제를 쓰고 충분히 헹궜다'], ['조리', '육류, 어류 등 동물성 원료를 중심부까지 충분히 익혔다'], ['조리', '해동을 위생적으로 했고, 해동한 식품을 다시 얼리지 않았다'], ['조리', '칼과 도마를 어류, 육류, 채소류로 나누어 썼다'],
      ['배식', '배식용 용기를 세척, 소독, 건조했고 조리된 음식에 뚜껑을 덮었다'], ['배식', '배식하고 남은 음식을 다시 쓰거나 보관하지 않았다'], ['보존식', '보존식을 영하 18도 이하에서 144시간 이상 보관하고 있다'],
      ['시설', '자외선 또는 전기살균소독기, 열탕세척 소독시설, 환기시설이 작동한다'], ['시설', '배수구가 깨끗하다(조리장 바닥에 배수구가 있는 경우)']],
  };

  if (typeof document === 'undefined') return;
  // ==================== 여기부터 화면
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const h = (tag, at = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(at)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); } e.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false)); return e; };
  const c = s => 'food-' + s, now = new Date(), two = n => String(n).padStart(2, '0'), TODAY = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem('food-' + k)); return Array.isArray(v) ? v : d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('food-' + k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저 */ } }, wipe = k => { try { localStorage.removeItem('food-' + k); } catch { /* 위와 같음 */ } };
  const btn = (t, on, cls = 'w', at = {}) => h('button', { type: 'button', className: `${c('btn')} ${c(cls)}`, onclick: on, ...at }, t);
  const field = (label, inp) => h('label', { className: c('fd') }, h('span', {}, label), inp);
  const paper = (size, ...kids) => h('div', { className: `${c('paper')} ${c(size)}` }, h('div', { className: c('in') }, kids));
  const table = (cls, head, rows, cols) => h('table', { className: cls }, cols ? h('colgroup', {}, cols.map(w => { const e = h('col'); if (w) e.style.width = w + '%'; return e; })) : null, h('thead', {}, head), h('tbody', {}, rows));
  const tr = (...k) => h('tr', {}, k), th = (t, at) => h('th', at || {}, t), td = (t, at) => h('td', at || {}, t);
  const fill = (e, ...k) => e.replaceChildren(...k.flat(9).filter(Boolean));
  const chunk = (a, n) => a.length ? Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n)) : [];
  const head = (title, L) => h('div', { className: c('ph') }, h('b', {}, title), h('p', {}, L.map(([k, v, w]) => { const s = h('span', { className: c('blank') }, v || ''); s.style.minWidth = (w || 9) + 'em'; return h('span', { className: c('kv') }, k + ' ', s); })));
  for (const b of $$('[data-food-print]')) b.addEventListener('click', () => print());
  const copy = async (text, b) => {
    let ok = true; try { await navigator.clipboard.writeText(text); } catch { const t = h('textarea', { value: text, className: c('off') }); document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } t.remove(); }
    const was = b.textContent; b.textContent = ok ? '복사했습니다' : '글을 길게 눌러 복사해 주세요'; setTimeout(() => { b.textContent = was; }, 1800);
  };
  const box = document.getElementById('food-app'), out = document.getElementById('food-out'); if (!box) return;
  const init = {};

  // ---------- 원산지 표시판
  init.origin = () => {
    const INGR = ['쇠고기', '돼지고기', '닭고기', '오리고기', '양고기', '염소고기', '쌀', '배추', '고춧가루', '콩', '넙치', '조피볼락', '참돔', '미꾸라지', '뱀장어', '낙지', '명태', '고등어', '갈치', '오징어', '꽃게', '참조기', '다랑어', '아귀', '주꾸미', '가리비', '우렁쉥이', '전복', '방어', '부세'];
    const LAND = ['국내산', ...['미국', '호주', '뉴질랜드', '캐나다', '중국', '일본', '덴마크', '독일', '스페인', '네덜란드', '오스트리아', '칠레', '브라질', '태국', '베트남', '러시아', '노르웨이'].map(x => x + '산')], SEA = INGR.slice(10);
    const START = [{ n: '삼겹살', g: [{ k: '돼지고기', o: ['국내산'] }] }, { n: '소불고기', g: [{ k: '쇠고기', o: ['국내산 한우', '호주산'] }] }, { n: '배추김치', g: [{ k: '배추', o: ['국내산'] }, { k: '고춧가루', o: ['국내산', '중국산'] }] }, { n: '밥', g: [{ k: '쌀', o: ['국내산'] }] }];
    let R = load('origin', START), size = 'a3';
    document.body.append(h('datalist', { id: c('dl-k') }, INGR.map(v => h('option', { value: v }))), h('datalist', { id: c('dl-o') }, LAND.map(v => h('option', { value: v }))), h('datalist', { id: c('dl-b') }, ['국내산 한우', '국내산 육우', '국내산 젖소', '미국산', '호주산', '뉴질랜드산', '캐나다산', '국내산 육우(출생국: 호주)'].map(v => h('option', { value: v }))), h('datalist', { id: c('dl-s') }, ['연근해산', '원양산', ...LAND].map(v => h('option', { value: v }))));
    const list = h('div', { className: c('rows') }), msg = h('div', { className: c('msg'), role: 'status' }), txt = h('pre', { className: c('txt') });
    const inp = (v, label, set, at = {}) => h('input', { type: 'text', value: v, 'aria-label': label, autocomplete: 'off', oninput: e => { set(e.target.value); draw(); }, ...at });
    const listOf = k => c(k === '쇠고기' || k === '소고기' ? 'dl-b' : SEA.includes(k) ? 'dl-s' : 'dl-o');
    const ingr = (r, g, j) => {
      const O = g.o.map((o, m) => inp(o, m ? `섞은 원산지 ${m + 1}` : '원산지', v => { g.o[m] = v; }, { list: listOf(g.k.trim()), placeholder: m ? '섞은 원산지' : '원산지' }));
      return h('div', { className: c('ig') }, inp(g.k, '원료', v => { g.k = v; for (const e of O) e.setAttribute('list', listOf(v.trim())); }, { list: c('dl-k'), placeholder: '원료' }),
        h('div', { className: c('os') }, O, h('span', { className: c('mini') }, btn('섞은 원산지 추가', () => { g.o.push(''); rows(); draw(); }, 'x'), g.o.length > 1 ? btn('섞은 원산지 빼기', () => { g.o.pop(); rows(); draw(); }, 'x') : r.g.length > 1 ? btn('이 원료 빼기', () => { r.g.splice(j, 1); rows(); draw(); }, 'x') : null)));
    };
    const rows = focus => {
      fill(list, R.map((r, i) => h('fieldset', { className: c('row') }, h('legend', { className: c('off') }, `음식 ${i + 1}`),
        h('div', { className: c('rh') }, inp(r.n, '음식 이름', v => { r.n = v; }, { placeholder: '음식 이름', className: c('nm') }), btn('빼기', () => { R.splice(i, 1); rows(); draw(); }, 'x', { 'aria-label': `${r.n || '이 음식'} 빼기` })),
        r.g.map((g, j) => ingr(r, g, j)),
        btn('이 음식에 원료 추가', () => { r.g.push({ k: '', o: [''] }); rows(); draw(); }, 'x'))));
      if (focus) $$('.' + c('nm'), list).at(-1)?.focus();
    };
    // 한 판은 A4 가로 두 칸(위, 아래)이다. 글자를 되도록 키우고, 1배(60포인트)로도 안 들어가면 판을 늘린다
    const lay = (items, k) => {
      const P = []; let body;
      const open = () => { body = h('div', { className: c('bb') }); const p = h('div', { className: c('half') }, h('div', { className: c('bin') }, P.length % 2 ? null : h('div', { className: c('bt') }, '원산지 표시판'), body)); p.style.setProperty('--k', k); P.push(p); stage.append(p); };
      fill(stage); open();
      for (const r of items) { const it = h('div', { className: c('it') }, h('p', { className: c('in-n') }, r.n.trim()), F.parts(r).map(t => h('p', { className: c('in-o') }, t.replace(/(국내산|국산) (?=한우|육우|젖소)/g, '$1\u00a0')))); body.append(it); if (body.scrollHeight > body.clientHeight + 1 && body.children.length > 1) { it.remove(); open(); body.append(it); } }
      return { P, bad: P.some(p => { const b = $('.' + c('bb'), p); return b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1; }) };
    };
    const stage = h('div', { className: c('stage') });
    const draw = () => {
      save('origin', R); const items = R.filter(r => F.parts(r).length); fill(out, stage); let L;
      for (let k = 1.8; ; k = Math.round((k - .1) * 10) / 10) { L = lay(items, k); if ((L.P.length <= 2 && !L.bad) || k <= 1) break; }
      const n = Math.ceil(L.P.length / 2); while (L.P.length < n * 2) L.P.push(h('div', { className: c('half') }));
      fill(out, chunk(L.P, 2).map(two => h('div', { className: `${c('board')} ${c(size === 'a3' ? 'a3' : 'a42')}` }, two)));
      const W = [...new Set(R.flatMap(r => F.warn(r).map(w => (r.n.trim() ? r.n.trim() + ': ' : '') + w)))]; if (L.bad) W.push('한 음식에 적은 원료가 많아 칸을 넘칩니다. 음식을 둘로 나누어 적어 주세요.');
      fill(msg, W.length ? h('ul', {}, W.map(w => h('li', {}, w))) : null, items.length ? h('p', {}, size === 'a3' ? `A3 ${n}장으로 인쇄됩니다.` : `A4 ${n * 2}장으로 인쇄됩니다. 두 장을 위아래로 붙이면 한 판입니다.`) : h('p', {}, '음식과 원산지를 적으면 표시판이 그려집니다.'));
      txt.textContent = items.map(F.text).join('\n');
    };
    const pick = (v, t) => h('label', { className: c('rad') }, h('input', { type: 'radio', name: c('size'), value: v, checked: v === size, onchange: () => { size = v; draw(); } }), h('span', {}, t));
    fill(box, list, h('p', { className: c('acts') }, btn('음식 추가', () => { R.push({ n: '', g: [{ k: '', o: [''] }] }); rows(true); draw(); }), btn('모두 지우기', () => { R = [{ n: '', g: [{ k: '', o: [''] }] }]; wipe('origin'); rows(); draw(); })),
      h('div', { className: c('opt'), role: 'radiogroup', 'aria-label': '인쇄할 종이' }, pick('a3', 'A3 한 장'), pick('a42', 'A4 두 장을 이어 붙이기')), msg, h('p', { className: c('acts') }, btn('표시판 인쇄', () => print(), 'b')),
      h('h2', { className: c('h') }, '메뉴판에 적을 문구'), txt, h('p', { className: c('acts') }, h('button', { type: 'button', className: `${c('btn')} ${c('w')}`, onclick: e => copy(txt.textContent, e.currentTarget) }, '문구 복사')));
    rows(); draw();
  };

  // ---------- 위생 점검표
  init.check = () => {
    let kind = 'shop', wk = F.monday(TODAY), shop = '', off = new Set(); const items = h('div', { className: c('cks') });
    const list = () => fill(items, F.items[kind].map(([g, t], i) => h('label', { className: c('ck') }, h('input', { type: 'checkbox', checked: !off.has(i), onchange: e => { e.target.checked ? off.delete(i) : off.add(i); draw(); } }), h('span', {}, t))));
    const draw = () => {
      const L = F.items[kind].filter((_, i) => !off.has(i)), D7 = Array.from({ length: 7 }, (_, i) => F.add(wk, i)), n = {}; for (const [g] of L) n[g] = (n[g] || 0) + 1; let was = '';
      fill(out, paper('a4', head(kind === 'shop' ? '주방 위생 점검표' : '집단급식소 위생관리 점검표', [[kind === 'shop' ? '가게' : '급식소', shop, 12], ['기간', `${F.say(wk)} ~ ${F.say(D7[6])}`], ['점검한 사람', '', 8]]),
        table(c('ct'), tr(th('구분'), th('점검한 내용'), D7.map(d => th([F.wd(d), h('small', {}, d.slice(5).replace('-', '/'))]))), [...L.map(([g, t]) => { const first = g !== was; was = g; return tr(first ? th(g, { rowSpan: n[g] }) : null, td(t, { className: c('q') }), D7.map(() => td(''))); }), tr(th('확인 서명', { colSpan: 2 }), D7.map(() => td('')))], [11, 47, 6, 6, 6, 6, 6, 6, 6]),
        h('p', { className: c('pn') }, kind === 'shop' ? '맞으면 ○, 고칠 것이 있으면 ×를 적고 아래에 고친 내용을 씁니다. 해당하지 않으면 -를 적습니다.' : '적합 ○, 미흡 △, 부적합 ×, 해당 없음 -. 부적합이면 조치 사항을 적습니다. 매일 점검하고 3개월 동안 보관합니다(식약처고시 제2023-32호).'),
        h('div', { className: c('memo') }, h('b', {}, '고친 내용과 날짜'))));
    };
    const radio = (v, t) => h('label', { className: c('rad') }, h('input', { type: 'radio', name: c('kind'), checked: v === kind, onchange: () => { kind = v; off = new Set(); list(); draw(); } }), h('span', {}, t));
    fill(box, h('div', { className: c('opt'), role: 'radiogroup', 'aria-label': '쓰는 곳' }, radio('shop', '음식점과 카페'), radio('meal', '집단급식소')),
      h('div', { className: c('fs') }, field('가게 이름(비워도 됩니다)', h('input', { type: 'text', oninput: e => { shop = e.target.value; draw(); } })), field('시작하는 주', h('input', { type: 'date', value: wk, onchange: e => { if (F.ok(e.target.value)) { wk = F.monday(e.target.value); e.target.value = wk; draw(); } } }))),
      h('p', { className: c('acts') }, btn('점검표 인쇄', () => print(), 'b')), h('h2', { className: c('h') }, '넣을 항목'), items);
    list(); draw();
  };

  // ---------- 냉장고 온도 기록표
  init.temp = () => {
    let V = load('temp', [{ n: '냉장고 1', t: 10 }, { n: '냉동고 1', t: -18 }]), ym = TODAY.slice(0, 7), times = 2, shop = ''; const list = h('div', { className: c('rows') });
    const rows = () => fill(list, V.map((v, i) => h('div', { className: c('dev') }, field('이름', h('input', { type: 'text', value: v.n, oninput: e => { v.n = e.target.value; draw(); } })), field('기준(℃ 이하)', h('input', { type: 'number', step: '1', value: v.t, oninput: e => { v.t = e.target.value; draw(); } })), V.length > 1 ? btn('빼기', () => { V.splice(i, 1); rows(); draw(); }, 'x', { 'aria-label': v.n + ' 빼기' }) : null)), V.length < 5 ? h('p', { className: c('acts') }, btn('냉장고 추가', () => { V.push({ n: `냉장고 ${V.length + 1}`, t: 10 }); rows(); draw(); })) : null);
    const draw = () => {
      save('temp', V); const [y, m] = ym.split('-').map(Number), T = times === 1 ? [''] : ['오전', '오후'], n = V.length * T.length;
      fill(out, paper('a4', head('냉장고·냉동고 온도 기록표', [['가게', shop, 14], ['기간', `${y}년 ${m}월`]]),
        table(`${c('ct')} ${c('tt')}`, [tr(th('날짜', { rowSpan: T.length > 1 ? 2 : 1 }), V.map(v => th([v.n || '이름', h('small', {}, v.t === '' ? '기준 ____℃ 이하' : `${v.t}℃ 이하`)], { colSpan: T.length })), th('벗어났을 때 한 일', { rowSpan: T.length > 1 ? 2 : 1 }), th('확인', { rowSpan: T.length > 1 ? 2 : 1 })), T.length > 1 ? tr(V.map(() => T.map(t => th(t)))) : null].filter(Boolean),
          Array.from({ length: F.days(ym) }, (_, i) => { const d = `${ym}-${two(i + 1)}`; return tr(th([`${i + 1} `, h('small', {}, F.wd(d))], { className: F.wd(d) === '일' ? c('sun') : '' }), Array.from({ length: n }, () => td('')), td(''), td('')); }), [9, ...Array(n).fill(Math.min(13, 56 / n)), 0, 9]),
        h('p', { className: c('pn') }, '온도계에 보이는 값을 그대로 적습니다. 문을 연 직후라면 닫고 잠시 뒤에 다시 잽니다. 기준을 벗어나면 옮긴 재료와 버린 재료, 수리한 날을 적습니다.')));
    };
    const pick = (v, t) => h('label', { className: c('rad') }, h('input', { type: 'radio', name: c('times'), checked: v === times, onchange: () => { times = v; draw(); } }), h('span', {}, t));
    fill(box, list, h('div', { className: c('fs') }, field('기록할 달', h('input', { type: 'month', value: ym, onchange: e => { if (/^20\d\d-(0[1-9]|1[0-2])$/.test(e.target.value)) { ym = e.target.value; draw(); } } })), field('가게 이름(비워도 됩니다)', h('input', { type: 'text', oninput: e => { shop = e.target.value; draw(); } }))),
      h('div', { className: c('opt'), role: 'radiogroup', 'aria-label': '하루에 재는 횟수' }, pick(1, '하루 한 번'), pick(2, '하루 두 번')), h('p', { className: c('acts') }, btn('기록표 인쇄', () => print(), 'b')));
    rows(); draw();
  };

  // ---------- 보존식
  init.sample = () => {
    let d = TODAY, t = '12:00', start = F.monday(TODAY), days = 5, M = [['아침', '07:30', false], ['점심', '12:00', true], ['저녁', '18:00', false]]; const ans = h('output', { className: c('ans') });
    const calc = () => { const k = F.keep(d, t); fill(ans, h('b', {}, `${F.say(k.date)} ${k.time}까지 보관`), h('span', {}, `${F.say(d)} ${t}에 냉동고에 넣은 보존식입니다. 위 시각이 지나면 버릴 수 있습니다.`)); };
    const draw = () => {
      const L = Array.from({ length: days }, (_, i) => F.add(start, i)).flatMap(x => M.filter(m => m[2]).map(m => [x, ...m]));
      fill(out, chunk(L, 9).map(P => paper('a4l', head('보존식 기록지', [['급식소', '', 14], ['보관 온도', '영하 18도 이하'], ['보관 시간', '144시간 이상']]),
        table(`${c('ct')} ${c('sp')}`, tr(['넣은 때', '식단(음식 이름)', '온도(℃)', '넣은 사람', '이때부터 폐기', '폐기한 때', '폐기한 사람'].map(x => th(x))), [...P, ...Array(Math.max(0, 5 - P.length)).fill(null)].map(r => { if (!r) return tr(Array.from({ length: 7 }, () => td(''))); const [x, n, tm] = r, k = F.keep(x, tm); return tr(th([F.say(x), h('small', {}, `${n} ${tm}`)]), td(''), td(''), td(''), th([F.say(k.date), h('small', {}, k.time)]), td(''), td('')); }), [15, 34, 8, 9, 15, 10, 9]),
        h('p', { className: c('pn') }, '음식 종류마다 1인분을 담습니다. 넣은 시각이 다르면 고쳐 적고 폐기 시각도 그만큼 늦춥니다. 식중독이 의심되면 역학조사가 끝날 때까지 버리지 않습니다.'))));
      if (!L.length) fill(out, h('p', { className: c('msg') }, '끼니를 하나 이상 골라 주세요.'));
    };
    fill(box, h('div', { className: c('fs') }, field('냉동고에 넣은 날', h('input', { type: 'date', value: d, onchange: e => { if (F.ok(e.target.value)) { d = e.target.value; calc(); } } })), field('넣은 시각', h('input', { type: 'time', value: t, onchange: e => { if (e.target.value) { t = e.target.value; calc(); } } }))), ans,
      h('h2', { className: c('h') }, '기록지 만들기'), h('div', { className: c('fs') }, field('시작하는 날', h('input', { type: 'date', value: start, onchange: e => { if (F.ok(e.target.value)) { start = e.target.value; draw(); } } })), field('며칠 치', h('select', { onchange: e => { days = +e.target.value; draw(); } }, [5, 6, 7, 14].map(n => h('option', { value: n, selected: n === days }, `${n}일`))))),
      h('div', { className: c('meals') }, M.map(m => h('div', {}, h('label', { className: c('ck') }, h('input', { type: 'checkbox', checked: m[2], onchange: e => { m[2] = e.target.checked; draw(); } }), h('span', {}, m[0])), h('input', { type: 'time', value: m[1], 'aria-label': m[0] + ' 보존식 넣는 시각', onchange: e => { if (e.target.value) { m[1] = e.target.value; draw(); } } })))),
      h('p', { className: c('acts') }, btn('기록지 인쇄', () => print(), 'b')));
    calc(); draw();
  };

  // ---------- 건강진단 만료 계산
  init.health = () => {
    const SAY = { wait: '아직 여유가 있습니다', now: '지금 받을 때입니다', late: '만료일이 지났습니다. 남은 기간 안에 바로 받으세요', over: '받을 기간이 지났습니다. 바로 받으세요' };
    let R = load('health', [{ n: '', e: F.add(TODAY, 20) }]); const list = h('div', { className: c('rows') });
    const res = r => { if (!F.ok(r.e)) return [h('p', {}, '만료일을 넣어 주세요.')]; const x = F.health(r.e, TODAY); return [h('b', { className: c('s-' + x.state) }, SAY[x.state]), h('p', {}, '받을 수 있는 기간 ', h('strong', {}, `${F.say(x.from)} ~ ${F.say(x.to)}`)), h('p', {}, x.state === 'over' ? '새 만료일은 새 결과서에 적힌 날짜를 따릅니다.' : `그 기간에 받으면 새 만료일 ${F.say(x.next)}`)]; };
    const rows = () => fill(list, R.map((r, i) => { const o = h('output', { className: c('ans') }, res(r)); return h('div', { className: c('row') }, h('div', { className: c('dev') }, field('이름(비워도 됩니다)', h('input', { type: 'text', value: r.n, maxLength: 24, autocomplete: 'off', oninput: e => { r.n = e.target.value; draw(); } })), field('결과서에 적힌 만료일', h('input', { type: 'date', value: r.e, onchange: e => { r.e = e.target.value; fill(o, res(r)); draw(); } })), R.length > 1 ? btn('빼기', () => { R.splice(i, 1); rows(); draw(); }, 'x', { 'aria-label': `${r.n || i + 1 + '번째 사람'} 빼기` }) : null), o); }));
    const draw = () => {
      save('health', R); const L = R.filter(r => F.ok(r.e)).sort((a, b) => a.e < b.e ? -1 : 1);
      fill(out, chunk([...L, ...Array((20 - L.length % 20) % 20 || (L.length ? 0 : 20)).fill(null)], 20).map(P => paper('a4', head('건강진단 관리표', [['가게', '', 14], ['뽑은 날', F.say(TODAY)]]),
        table(`${c('ct')} ${c('ht')}`, tr(['이름', '만료일', '받을 수 있는 기간', '새 만료일', '받은 날'].map(x => th(x))), P.map(r => { if (!r) return tr(Array.from({ length: 5 }, () => td(''))); const x = F.health(r.e, TODAY); return tr(th(r.n), td(F.say(r.e)), td(`${F.say(x.from)} ~ ${F.say(x.to)}`), td(x.state === 'over' ? '새 결과서 확인' : F.say(x.next)), td('')); }), [18, 17, 35, 18, 12]),
        h('p', { className: c('pn') }, '유효기간은 1년이고 만료일 앞뒤 30일 안에 받습니다(식품위생 분야 종사자의 건강진단 규칙 제2조). 새 결과서의 날짜가 표와 다르면 결과서를 따릅니다.'))));
    };
    fill(box, list, h('p', { className: c('acts') }, btn('사람 추가', () => { R.push({ n: '', e: '' }); rows(); draw(); }), btn('모두 지우기', () => { R = [{ n: '', e: '' }]; rows(); draw(); wipe('health'); })), h('p', { className: c('small') }, '적은 내용은 이 브라우저에만 남습니다. 함께 쓰는 컴퓨터라면 인쇄한 뒤 모두 지우기를 눌러 주세요.'), h('p', { className: c('acts') }, btn('관리표 인쇄', () => print(), 'b')));
    rows(); draw();
  };

  // ---------- 알레르기 표시
  init.allergy = () => {
    let R = load('allergy', [{ n: '돈가스', a: ['돼지고기', '밀', '알류', '대두'] }, { n: '크림파스타', a: ['우유', '밀', '새우'] }]), v28 = false, open = R.length - 1; const list = h('div', { className: c('rows') }), txt = h('pre', { className: c('txt') });
    const names = () => [...F.alg.filter(a => a !== '조개류'), ...F.shell, '조개류', ...(v28 ? F.alg28 : [])], label = a => a === '조개류' ? '그 밖의 조개류' : a;
    const sum = r => [h('b', {}, r.n || '이름 없는 메뉴'), ' ' + (F.algText(v28 ? r.a : r.a.filter(a => !F.alg28.includes(a))) || '표시 대상 없음')];
    const rows = () => fill(list, R.map((r, i) => { const s = h('summary', {}, sum(r)), re = () => { fill(s, h('b', {}, r.n || '이름 없는 메뉴'), document.createTextNode(sum(r)[1])); draw(); };
      return h('details', { className: c('menu'), open: i === open }, s, field('메뉴 이름', h('input', { type: 'text', value: r.n, oninput: e => { r.n = e.target.value; re(); } })), h('div', { className: c('chips') }, names().map(a => h('label', {}, h('input', { type: 'checkbox', checked: r.a.includes(a), onchange: e => { r.a = e.target.checked ? [...r.a, a] : r.a.filter(x => x !== a); re(); } }), h('span', {}, label(a))))), btn('이 메뉴 빼기', () => { R.splice(i, 1); open = -1; rows(); draw(); }, 'x')); }));
    const draw = () => {
      save('allergy', R); const A = [...F.alg, ...(v28 ? F.alg28 : [])], L = R.filter(r => r.n.trim());
      fill(out, chunk(L.length ? L : [{ n: '', a: [] }], 18).map(P => paper('a4l', h('div', { className: c('ph') }, h('b', {}, '알레르기 유발물질 안내'), h('p', {}, '●는 양과 관계없이 원재료로 들어간다는 표시입니다.')),
        table(`${c('ct')} ${c('al')}`, tr(th('메뉴'), A.map(a => th(h('span', {}, a)))), [...P, ...Array(18 - P.length).fill(null)].map(r => tr(th(r ? r.n : ''), A.map(a => td(r && F.has(r.a, a) ? '●' : '')))), [18]),
        h('p', { className: c('pn') }, '조개류에는 굴, 전복, 홍합이 들어갑니다. 아황산류는 최종 제품에 이산화황이 1킬로그램당 10밀리그램 이상 남은 경우에 적습니다.'))));
      txt.textContent = L.map(r => `${r.n.trim()}: ${F.algText(v28 ? r.a : r.a.filter(a => !F.alg28.includes(a))) || '표시 대상 없음'}`).join('\n');
    };
    fill(box, list, h('p', { className: c('acts') }, btn('메뉴 추가', () => { R.push({ n: '', a: [] }); open = R.length - 1; rows(); draw(); $('details:last-of-type input', list).focus(); }), btn('모두 지우기', () => { R = [{ n: '', a: [] }]; open = 0; rows(); draw(); wipe('allergy'); })),
      h('label', { className: c('ck') }, h('input', { type: 'checkbox', onchange: e => { v28 = e.target.checked; rows(); draw(); } }), h('span', {}, '2028년부터 더해지는 참깨, 들깨, 아몬드, 캐슈너트도 넣기')), h('p', { className: c('acts') }, btn('표 인쇄', () => print(), 'b')),
      h('h2', { className: c('h') }, '메뉴 옆에 적을 문구'), txt, h('p', { className: c('acts') }, h('button', { type: 'button', className: `${c('btn')} ${c('w')}`, onclick: e => copy(txt.textContent, e.currentTarget) }, '문구 복사')));
    rows(); draw();
  };

  // ---------- 과태료 찾기와 계산
  init.fine = () => {
    const q = h('input', { type: 'search', placeholder: '예: 소비기한, 원산지, 위생모', oninput: () => find() }), hit = h('p', { className: c('small'), role: 'status' });
    const all = h('input', { type: 'number', min: 1, max: 999, value: 6, oninput: () => calc() }), miss = h('input', { type: 'number', min: 1, max: 999, value: 2, oninput: () => calc() }), nth = h('select', { onchange: () => calc() }, ['1차', '2차', '3차 이상'].map((t, i) => h('option', { value: i + 1 }, t))), ans = h('output', { className: c('ans') });
    const T = $$('table[data-food-find]');
    const find = () => { const w = q.value.trim().split(/\s+/).filter(Boolean); let n = 0; for (const t of T) { let m = 0; const title = $('h2', t.closest('section')).textContent, head = title.includes('영업정지') ? title : '과태료 ' + title; for (const r of $$('tbody tr', t)) { const s = (head + ' ' + r.textContent + ' ' + (r.dataset.w || '')).replace(/\s+/g, ' '), ok = w.every(x => s.includes(x)); r.hidden = !ok; if (ok) m++; } t.closest('section').hidden = !m; n += m; } hit.textContent = !w.length ? '' : n ? `${n}줄을 찾았습니다.` : '맞는 줄이 없습니다. 다른 낱말로 찾아 주세요.'; };
    const calc = () => { const a = +all.value, m = +miss.value, n = +nth.value, v = F.fine(a, m, n); fill(ans, v ? h('b', {}, `영업자 ${v}만원`) : h('b', {}, '사람 수를 다시 적어 주세요'), v ? h('span', {}, `건강진단을 받지 않은 종업원 본인에게는 따로 ${[10, 20, 30][n - 1]}만원씩입니다. 전체 ${a}명 가운데 ${m}명(${Math.round(m / a * 100)}%)이고 모두 건강진단 대상이라고 보고 계산했습니다.`) : null); };
    fill(box, field('표에서 찾기', q), hit, h('h2', { className: c('h') }, '건강진단을 안 받은 종업원이 있을 때'), h('div', { className: c('fs') }, field('종업원 수', all), field('안 받은 사람', miss), field('최근 2년 위반 횟수', nth)), ans); calc();
  };

  init[box.dataset.food]?.();
})();
