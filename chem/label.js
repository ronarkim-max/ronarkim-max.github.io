(() => {
const $ghs = (() => {

// 분류에서 경고표지 요소를 뽑는다. 표는 고용노동부고시 「화학물질의 분류·표시 및 물질안전보건자료에 관한 기준」 별표 2 제1장, 규칙은 제6조의2
// 한 줄: 구분 | 신호어 | 유해·위험 문구 | 그림문자 | 예방 | 대응 | 저장 | 폐기
const T = `
폭발성 물질#물리#expl
불안정한 폭발성 물질|위험|H200|GHS01|P201 P250 P280|P370+P372+P380+P373|P401|P501
등급 1.1|위험|H201|GHS01|P210 P230 P234 P240 P250 P280|P370+P372+P380+P373|P401|P501
등급 1.2|위험|H202|GHS01|P210 P230 P234 P240 P250 P280|P370+P372+P380+P373|P401|P501
등급 1.3|위험|H203|GHS01|P210 P230 P234 P240 P250 P280|P370+P372+P380+P373|P401|P501
등급 1.4|경고|H204|GHS01|P210 P234 P240 P250 P280|P370+P380+P375 P370+P372+P380+P373|P401|P501
등급 1.5|위험|H205||P210 P230 P234 P240 P250 P280|P370+P372+P380+P373|P401|P501
인화성 가스#물리#fgas
구분 1|위험|H220|GHS02|P210|P377 P381|P403|
구분 2|경고|H221||P210|P377 P381|P403|
자연발화성 가스|위험|H232|GHS02|P222 P280|||
에어로졸#물리#aero
구분 1|위험|H222 H229|GHS02|P210 P211 P251||P410+P412|
구분 2|경고|H223 H229|GHS02|P210 P211 P251||P410+P412|
구분 3|경고|H229||P210 P251||P410+P412|
산화성 가스#물리#ogas
구분 1|위험|H270|GHS03|P220 P244|P370+P376|P403|
고압가스#물리#pgas
압축가스|경고|H280|GHS04|||P410+P403|
액화가스|경고|H280|GHS04|||P410+P403|
냉동액화가스|경고|H281|GHS04|P282|P336+P315|P403|
용해가스|경고|H280|GHS04|||P410+P403|
인화성 액체#물리#fliq
구분 1|위험|H224|GHS02|P210 P233 P240 P241 P242 P243 P280|P303+P361+P353 P370+P378|P403+P235|P501
구분 2|위험|H225|GHS02|P210 P233 P240 P241 P242 P243 P280|P303+P361+P353 P370+P378|P403+P235|P501
구분 3|경고|H226|GHS02|P210 P233 P240 P241 P242 P243 P280|P303+P361+P353 P370+P378|P403+P235|P501
구분 4|경고|H227||P210 P280|P370+P378|P403|P501
인화성 고체#물리#fsol
구분 1|위험|H228|GHS02|P210 P240 P241 P280|P370+P378||
구분 2|경고|H228|GHS02|P210 P240 P241 P280|P370+P378||
자기반응성 물질 및 혼합물#물리#self
형식 A|위험|H240|GHS01|P210 P234 P235 P240 P280|P370+P372+P380+P373|P403 P411 P420|P501
형식 B|위험|H241|GHS01 GHS02|P210 P234 P235 P240 P280|P370+P380+P375[+P378]|P403 P411 P420|P501
형식 C 및 D|위험|H242|GHS02|P210 P234 P235 P240 P280|P370+P378|P403 P411 P420|P501
형식 E 및 F|경고|H242|GHS02|P210 P234 P235 P240 P280|P370+P378|P403 P411 P420|P501
자연발화성 액체#물리#pyl
구분 1|위험|H250|GHS02|P210 P222 P231+P232 P233 P280|P302+P334 P370+P378||
자연발화성 고체#물리#pys
구분 1|위험|H250|GHS02|P210 P222 P231+P232 P233 P280|P302+P335+P334 P370+P378||
자기발열성 물질 및 혼합물#물리#heat
구분 1|위험|H251|GHS02|P235 P280||P407 P410 P413 P420|
구분 2|경고|H252|GHS02|P235 P280||P407 P410 P413 P420|
물반응성 물질 및 혼합물#물리#water
구분 1|위험|H260|GHS02|P223 P231+P232 P280|P302+P335+P334 P370+P378|P402+P404|P501
구분 2|위험|H261|GHS02|P223 P231+P232 P280|P302+P335+P334 P370+P378|P402+P404|P501
구분 3|경고|H261|GHS02|P231+P232 P280|P370+P378|P402+P404|P501
산화성 액체#물리#oliq
구분 1|위험|H271|GHS03|P210 P220 P280 P283|P306+P360 P371+P380+P375 P370+P378|P420|P501
구분 2|위험|H272|GHS03|P210 P220 P280|P370+P378||P501
구분 3|경고|H272|GHS03|P210 P220 P280|P370+P378||P501
산화성 고체#물리#osol
구분 1|위험|H271|GHS03|P210 P220 P280 P283|P306+P360 P371+P380+P375 P370+P378|P420|P501
구분 2|위험|H272|GHS03|P210 P220 P280|P370+P378||P501
구분 3|경고|H272|GHS03|P210 P220 P280|P370+P378||P501
유기과산화물#물리#orgp
형식 A|위험|H240|GHS01|P210 P234 P235 P240 P280|P370+P372+P380+P373|P403 P410 P411 P420|P501
형식 B|위험|H241|GHS01 GHS02|P210 P234 P235 P240 P280|P370+P380+P375[+P378]|P403 P410 P411 P420|P501
형식 C 및 D|위험|H242|GHS02|P210 P234 P235 P240 P280|P370+P378|P403 P410 P411 P420|P501
형식 E 및 F|경고|H242|GHS02|P210 P234 P235 P240 P280|P370+P378|P403 P410 P411 P420|P501
금속 부식성 물질#물리#metal
구분 1|경고|H290|GHS05|P234|P390|P406|
급성 독성(경구)#건강#oral
구분 1|위험|H300|GHS06|P264 P270|P301+P310 P321 P330|P405|P501
구분 2|위험|H300|GHS06|P264 P270|P301+P310 P321 P330|P405|P501
구분 3|위험|H301|GHS06|P264 P270|P301+P310 P321 P330|P405|P501
구분 4|경고|H302|GHS07|P264 P270|P301+P312 P330||P501
급성 독성(경피)#건강#derm
구분 1|위험|H310|GHS06|P262 P264 P270 P280|P302+P352 P310 P321 P361+P364|P405|P501
구분 2|위험|H310|GHS06|P262 P264 P270 P280|P302+P352 P310 P321 P361+P364|P405|P501
구분 3|위험|H311|GHS06|P280|P302+P352 P312 P321 P361+P364|P405|P501
구분 4|경고|H312|GHS07|P280|P302+P352 P312 P321 P362+P364||P501
급성 독성(흡입)#건강#inha
구분 1|위험|H330|GHS06|P260 P271 P284|P304+P340 P310 P320|P403+P233 P405|P501
구분 2|위험|H330|GHS06|P260 P271 P284|P304+P340 P310 P320|P403+P233 P405|P501
구분 3|위험|H331|GHS06|P261 P271|P304+P340 P311 P321|P403+P233 P405|P501
구분 4|경고|H332|GHS07|P261 P271|P304+P340 P312||
피부 부식성/피부 자극성#건강#skin
구분 1|위험|H314|GHS05|P260 P264 P280|P301+P330+P331 P303+P361+P353 P363 P304+P340 P310 P321 P305+P351+P338|P405|P501
구분 2|경고|H315|GHS07|P264 P280|P302+P352 P321 P332+P313 P362+P364||
심한 눈 손상성/눈 자극성#건강#eye
구분 1|위험|H318|GHS05|P280|P305+P351+P338 P310||
구분 2A|경고|H319|GHS07|P264 P280|P305+P351+P338 P337+P313||
구분 2B|경고|H320||P264|P305+P351+P338 P337+P313||
호흡기 과민성#건강#resp
구분 1|위험|H334|GHS08|P261 P284|P304+P340 P342+P311||P501
피부 과민성#건강#sens
구분 1|경고|H317|GHS07|P261 P272 P280|P302+P352 P333+P313 P321 P362+P364||P501
생식세포 변이원성#건강#muta
구분 1A|위험|H340|GHS08|P201 P202 P280|P308+P313|P405|P501
구분 1B|위험|H340|GHS08|P201 P202 P280|P308+P313|P405|P501
구분 2|경고|H341|GHS08|P201 P202 P280|P308+P313|P405|P501
발암성#건강#carc
구분 1A|위험|H350|GHS08|P201 P202 P280|P308+P313|P405|P501
구분 1B|위험|H350|GHS08|P201 P202 P280|P308+P313|P405|P501
구분 2|경고|H351|GHS08|P201 P202 P280|P308+P313|P405|P501
생식독성#건강#repr
구분 1A|위험|H360|GHS08|P201 P202 P280|P308+P313|P405|P501
구분 1B|위험|H360|GHS08|P201 P202 P280|P308+P313|P405|P501
구분 2|경고|H361|GHS08|P201 P202 P280|P308+P313|P405|P501
수유독성||H362||P201 P260 P263 P264 P270|P308+P313||
특정표적장기 독성(1회 노출)#건강#once
구분 1|위험|H370|GHS08|P260 P264 P270|P308+P311 P321|P405|P501
구분 2|경고|H371|GHS08|P260 P264 P270|P308+P311|P405|P501
구분 3(호흡기 자극)|경고|H335|GHS07|P261 P271|P304+P340 P312|P403+P233 P405|P501
구분 3(마취 영향)|경고|H336|GHS07|P261 P271|P304+P340 P312|P403+P233 P405|P501
특정표적장기 독성(반복 노출)#건강#many
구분 1|위험|H372|GHS08|P260 P264 P270|P314||P501
구분 2|경고|H373|GHS08|P260|P314||P501
흡인 유해성#건강#aspi
구분 1|위험|H304|GHS08||P301+P310 P331|P405|P501
구분 2|경고|H305|GHS08||P301+P310 P331|P405|P501
수생환경 유해성#환경#aqua
급성 1|경고|H400|GHS09|P273|P391||P501
만성 1|경고|H410|GHS09|P273|P391||P501
만성 2||H411|GHS09|P273|P391||P501
만성 3||H412||P273|||P501
만성 4||H413||P273|||P501
오존층 유해성#환경#ozon
구분 1|경고|H420|GHS07||||P502
`;
const w = s => (s || '').trim().split(/\s+/).filter(Boolean);
const CLASS = (() => { const out = []; for (const l of T.trim().split('\n')) { if (l.includes('#')) { const [ko, part, id] = l.split('#'); out.push({ id, ko, part, cats: [] }); continue; } const [cat, sig, h, pic, a, b, c, d] = l.split('|'); out.at(-1).cats.push({ cat, sig, h: w(h), pic: w(pic), p: [w(a), w(b), w(c), w(d)] }); } return out; })();
const PTYPE = ['예방', '대응', '저장', '폐기'];
const at = (id, i) => { const c = CLASS.find(c => c.id === id); return { c, k: c.cats[i], id: `${id}:${i}` }; };
/** 분류 이름표 "fliq:1" 을 푼다 */
const catOf = key => { const [id, i] = String(key).split(':'), c = CLASS.find(c => c.id === id), k = c?.cats[+i]; return k ? { c, k, id: key } : null; };
const catName = key => { const x = catOf(key); return x ? `${x.c.ko} ${x.k.cat}` : ''; };
// H 코드 하나가 여러 구분에 쓰일 때 먼저 고르는 자리. 나머지는 화면에서 바꾼다
const FIRST = { H280: 'pgas:0', H300: 'oral:1', H310: 'derm:1', H330: 'inha:1', H340: 'muta:1', H350: 'carc:1', H360: 'repr:1', H228: 'fsol:0', H240: 'self:0', H241: 'self:1', H242: 'orgp:2', H250: 'pyl:0', H261: 'water:1', H271: 'oliq:0', H272: 'oliq:1', H229: 'aero:2' };
const byH = h => { if (FIRST[h]) return FIRST[h]; for (const c of CLASS) { const i = c.cats.findIndex(k => k.h[0] === h); if (i >= 0) return `${c.id}:${i}`; } return ''; };
/** 상태에 맞춰 H 코드를 분류로 바꾼다. state: 액체 고체 가스 */
function fromH(hs, state = '') {
  const L = [...new Set(hs)], out = []; for (const h of L) { let k = byH(h); if (!k) continue; if (state === '고체') k = { 'pyl:0': 'pys:0', 'oliq:0': 'osol:0', 'oliq:1': 'osol:1' }[k] || k; if (h === 'H229' && (L.includes('H222') || L.includes('H223'))) continue; out.push(k); }
  return tidy(out);
}
// 같은 종류에서는 더 센 구분만 남기고, 부식성이 있으면 피부·눈 자극과 눈 손상을 뺀다(제6조의2제4항 단서: 중복되는 문구 생략)
const ONE = new Set(['fgas', 'aero', 'fliq', 'fsol', 'oral', 'derm', 'inha', 'skin', 'eye', 'muta', 'carc', 'many', 'aspi']);
function tidy(keys) {
  const best = new Map(), out = []; for (const k of [...new Set(keys)]) { const [id, i] = k.split(':'); if (!catOf(k)) continue; if (ONE.has(id)) { if (!best.has(id) || +i < best.get(id)) best.set(id, +i); } else out.push(k); }
  for (const [id, i] of best) out.push(`${id}:${i}`);
  const rep = out.filter(k => /^repr:[012]$/.test(k)).sort(); let L = out.filter(k => !/^repr:[012]$/.test(k) || k === rep[0]); if (L.includes('skin:0')) L = L.filter(k => !k.startsWith('eye:'));
  if (L.includes('once:0')) L = L.filter(k => k !== 'once:1'); const chr = L.filter(k => /^aqua:[1234]$/.test(k)).sort(); L = L.filter(k => !/^aqua:[1234]$/.test(k) || k === chr[0]);
  const ord = k => { const [id, i] = k.split(':'); return CLASS.findIndex(c => c.id === id) * 10 + +i; }; return L.sort((a, b) => ord(a) - ord(b));
}
// ── 예방조치 문구의 빈 자리를 채운다
const FORM = { 액체: '미스트/증기/스프레이', 고체: '분진/흄', 가스: '가스' };
function fill(code, text, { state = '', ext = '' } = {}) {
  const f = FORM[state]; let s = text;
  if (/P26[01]/.test(code) && f) s = s.replace('분진/흄/가스/미스트/증기/스프레이', f);
  s = s.replace('안면보호구를(을)', '안면보호구를').replace(/(가스|스프레이|흄)를\(을\)/, '$1를').replace('흄를', '흄을').replace('다량의 물/…(으)로', '다량의 물로').replace('의료기관/의사/…의', '의료기관/의사의').replace('취급 후에는 …을(를)', '취급 후에는 손을').replace('방폭형 [전기/환기/조명/…]설비', '방폭형 전기/환기/조명 설비').replace('연마/충격/마찰/…을(를) 가하지', '연마/충격/마찰을 가하지').replace('불활성 기체/… 하에서', '불활성 기체 하에서')
    .replace('불을 끄기 위해 …을(를) 사용하시오', ext ? `불을 끄기 위해 ${ext} 사용하시오` : '물질안전보건자료에 적힌 소화제로 불을 끄시오').replace('긴급히 …처치를 하시오', '물질안전보건자료의 응급조치 요령에 따라 긴급히 처치하시오').replace('…처치를 하시오', '물질안전보건자료의 응급조치 요령에 따라 처치하시오')
    .replace('…(으)로 젖은 상태를', '물질안전보건자료에 적힌 물질로 젖은 상태를').replace('…℃를 넘지', '물질안전보건자료에 적힌 온도를 넘지').replace('…㎏ 이상으로 보관 시 ', '').replace('[환기가 잘 되지 않는 경우] ', '환기가 잘 되지 않으면 ').replace('시오[또는 젖은 붕대로 감싸시오]', '거나 젖은 붕대로 감싸시오').replace('담그거나', '담그거나').replace('씻으시오[또는 샤워하시오]', '씻거나 샤워하시오').replace(/ ?\[(불을 끄기.*?|물질안전보건자료에 적힌 소화제로.*?)\]/, ' $1');
  s = s.replace('담그거나 젖은', '담그거나 젖은').replace('물에 담그시오', '물에 담그시오'); return /[.\]]$/.test(s) ? s : s + '.';
}
const fillH = t => t.replace(/\(주\d\)/g, '');
// ── 예방조치 문구에서 겹치는 것을 줄인다. 왼쪽이 있으면 오른쪽을 뺀다(제6조의2제5항제1호)
const OVER = [['P260', 'P261'], ['P301+P310', 'P310 P301+P312 P311 P312'], ['P310', 'P311 P312 P314 P313'], ['P311', 'P312 P314'], ['P301+P330+P331', 'P330 P331'], ['P303+P361+P353', 'P302+P352 P361+P364 P362+P364'], ['P361+P364', 'P362+P364 P363'], ['P362+P364', 'P363'], ['P308+P311', 'P308+P313'], ['P403+P235', 'P403'], ['P403+P233', 'P403 P233'], ['P410+P403', 'P403'], ['P320', 'P321'], ['P370+P380+P375[+P378]', 'P370+P378'], ['P201', 'P202']];
// 여섯 개만 적을 때 먼저 남기는 차례. 앞이 먼저다
const PRI = 'P280 P210 P260 P201 P261 P220 P223 P222 P231+P232 P244 P271 P284 P262 P273 P211 P250 P282 P234 P240 P243 P242 P241 P233 P235 P251 P230 P283 P202 P264 P270 P272 P263 | P301+P330+P331 P305+P351+P338 P304+P340 P301+P310 P303+P361+P353 P302+P352 P308+P313 P308+P311 P342+P311 P310 P331 P302+P335+P334 P302+P334 P336+P315 P370+P372+P380+P373 P370+P380+P375[+P378] P371+P380+P375 P370+P376 P377 P370+P378 P381 P391 P390 P314 P311 P312 P301+P312 P333+P313 P337+P313 P332+P313 P330 P306+P360 P370+P380+P375 P361+P364 P362+P364 P363 P320 P321 | P403+P235 P403+P233 P410+P403 P405 P410+P412 P403 P402+P404 P406 P420 P411 P410 P407 P413 P401 | P501 P502'.split(' | ').map(w);
/** P 코드 목록을 예방, 대응, 저장, 폐기로 나눈다. 고시에 없는 조합은 하나씩 풀고, 그래도 없으면 버린다 */
function group(codes, PH) { const o = [[], [], [], []], seen = new Set(); for (const c of codes) for (const k of PH[c] ? [c] : c.split('+')) { const i = +k[1] - 2; if (k !== c && /^P(30[1-8]|33[237]|342|37[01])$/.test(k)) continue; if (!PH[k] || i < 0 || i > 3 || seen.has(k)) continue; seen.add(k); o[i].push(k); } return o.map((S, i) => S.sort((a, b) => (PRI[i].indexOf(a) + 1 || 99) - (PRI[i].indexOf(b) + 1 || 99))); }
/** 분류 목록 → 표지에 적을 것. pics 는 그림문자 우선순위를 적용한 뒤, four 는 5개 이상일 때 고른 네 개 */
function label(keys, PH, opt = {}) {
  const L = tidy(keys).map(catOf), has = id => L.some(x => x.c.id === id), on = f => L.some(f), raw = new Set(L.flatMap(x => x.k.pic)), why = [];
  let pics = [...raw].sort();
  // 제6조의2제2항 1~3호. 감탄부호가 다른 까닭으로도 붙으면(마취 영향, 호흡기 자극, 오존층, 급성 독성 구분 4) 2호와 3호로는 빼지 않는다
  const ex = L.filter(x => x.k.pic.includes('GHS07')).map(x => x.id), irr = ex.filter(k => /^(skin:1|eye:1)$/.test(k)), sen = ex.filter(k => /^(skin:1|eye:1|sens:0)$/.test(k));
  if (raw.has('GHS06') && raw.has('GHS07')) { pics = pics.filter(p => p !== 'GHS07'); why.push('해골 그림문자가 있어 감탄부호를 뺐습니다(제6조의2제2항제1호)'); }
  else if (raw.has('GHS07') && on(x => x.id === 'skin:0' || x.id === 'eye:0') && irr.length === ex.length) { pics = pics.filter(p => p !== 'GHS07'); why.push('부식성 그림문자가 있어 피부·눈 자극성의 감탄부호를 뺐습니다(제2호)'); }
  else if (raw.has('GHS07') && has('resp') && sen.length === ex.length) { pics = pics.filter(p => p !== 'GHS07'); why.push('호흡기 과민성 그림문자가 있어 감탄부호를 뺐습니다(제3호)'); }
  const PO = ['GHS06', 'GHS05', 'GHS08', 'GHS02', 'GHS01', 'GHS03', 'GHS07', 'GHS09', 'GHS04'], four = pics.length > 4 ? PO.filter(p => pics.includes(p)).slice(0, 4).sort() : pics;
  const sig = on(x => x.k.sig === '위험') ? '위험' : on(x => x.k.sig === '경고') ? '경고' : '';
  const h = [...new Set(L.flatMap(x => x.k.h))].sort(), p = [0, 1, 2, 3].map(i => { let S = [...new Set(L.flatMap(x => x.k.p[i]))]; return S; }), all = new Set(p.flat());
  for (const [a, b] of OVER) if (all.has(a)) for (const x of w(b)) all.delete(x); let pp = p.map((S, i) => S.filter(x => all.has(x)).sort((a, b) => PRI[i].indexOf(a) - PRI[i].indexOf(b)));
  if (opt.codes?.length) pp = group(opt.codes, PH); // MSDS 2번 항목에 적힌 예방조치 문구가 있으면 그것을 쓴다
  // 여섯 개 고르기: 종류마다 하나씩 넣고 남는 자리는 대응, 예방 차례로 채운다
  const total = pp.reduce((n, S) => n + S.length, 0), take = [0, 0, 0, 0]; if (total > 6) { let left = 6; pp.forEach((S, i) => { if (S.length) { take[i] = 1; left--; } }); for (const i of [0, 1, 0, 1, 1, 0, 2, 0, 1, 2]) { if (!left) break; if (take[i] < pp[i].length) { take[i]++; left--; } } } else pp.forEach((S, i) => take[i] = S.length);
  // 한 칸 안에서 되풀이되는 문장은 한 번만 적는다(제6조의2제5항제1호). "환기가 잘 되는 곳에 보관하시오"처럼
  const say = S => { const seen = new Set(); return S.map(c => [c, fill(c, PH[c] || '', opt).split('. ').map((x, i, a) => i < a.length - 1 ? x + '.' : x).filter(x => x.includes(':') || !seen.has(x) && seen.add(x)).join(' ')]).filter(x => x[1]); };
  return { keys: L.map(x => x.id), sig, pics, four, why, h: h.map(c => [c, fillH(PH[c] || '')]), p: pp.map(say), six: pp.map((S, i) => say(S.slice(0, take[i]))), cut: total > 6, total };
}
// ── 유해·위험 문구를 비슷한 것끼리 묶는다(제6조의2제4항 단서). 급성 독성만 묶는다
function joinH(h, PH) { const S = h.map(x => x[0]), out = []; let L = [...h]; for (const g of [['H300', 'H310', 'H330'], ['H301', 'H311', 'H331'], ['H302', 'H312', 'H332']]) { const on = g.filter(c => S.includes(c)); if (on.length > 1) { const k = on.join('+'); out.push([k, PH[k]]); L = L.filter(x => !on.includes(x[0])); } } return [...L, ...out].sort((a, b) => a[0] < b[0] ? -1 : 1); }
// 해가 큰 것부터 늘어놓는다. 요약과 교육 자료에서 몇 가지만 적을 때 쓴다
const SEV = w('H330 H310 H300 H350 H340 H360 H200 H201 H202 H203 H205 H240 H241 H250 H260 H271 H220 H232 H224 H222 H314 H318 H334 H370 H372 H331 H311 H301 H304 H225 H270 H272 H261 H242 H251 H228 H204 H351 H341 H361 H362 H371 H373 H317 H221 H223 H226 H252 H280 H281 H302 H312 H332 H315 H319 H335 H336 H305 H320 H227 H229 H290 H400 H410 H411 H412 H413 H420');
const sever = H => { const r = k => Math.min(...k.split('+').map(c => SEV.indexOf(c) + 1 || 99)); return [...H].sort((a, b) => r(a[0]) - r(b[0])); };
// ── 표지 규격(별표 3)
const SIZE = [[500, 450, '500ℓ 이상'], [200, 300, '200ℓ 이상 500ℓ 미만'], [50, 180, '50ℓ 이상 200ℓ 미만'], [5, 90, '5ℓ 이상 50ℓ 미만']];
/** 용량(ℓ)과 5ℓ 미만 용기의 옆면적(㎠) → 표지에 필요한 넓이(㎠)와 그림문자 하나의 넓이(㎠) */
function sizeOf(liter, side = 0) { const r = SIZE.find(x => liter >= x[0]), a = r ? r[1] : side > 0 ? side * .05 : null; return { area: a, pic: a === null ? .5 : Math.max(.5, a / 40), small: liter <= .1, t: r ? r[2] : '5ℓ 미만' }; }
// ── MSDS 글을 붙여 넣으면 코드와 CAS 번호를 찾는다
const CASRE = /(?<!\d)(\d{2,7})\s*[-‐‑‒–—−]\s*(\d{2})\s*[-‐‑‒–—−]\s*(\d)(?!\d)/g;
const okCas = c => { const d = c.replace(/-/g, ''), k = +d.at(-1); let s = 0; for (let i = 0; i < d.length - 1; i++) s += +d[d.length - 2 - i] * (i + 1); return s % 10 === k; };
function readMsds(text) {
  const t = String(text || '').normalize('NFKC'), h = [...new Set([...t.matchAll(/H\s?([2-4]\d{2})(?!\d)/g)].map(m => 'H' + m[1]))], cas = [], seen = new Set();
  for (const line of t.split(/\r?\n/)) { const ms = [...line.matchAll(CASRE)]; ms.forEach((m, i) => { const c = `${m[1]}-${m[2]}-${m[3]}`; if (!okCas(c) || seen.has(c)) return; seen.add(c); const rest = line.slice(m.index + m[0].length, ms[i + 1]?.index), q = rest.match(/([<>≤≥=~]?\s*\d+(?:\.\d+)?\s*(?:%|퍼센트)?\s*(?:[-~∼–]|이상|초과)?\s*(?:[<≤]?\s*\d+(?:\.\d+)?)?\s*(?:%|퍼센트|미만|이하)?)/); cas.push({ cas: c, pct: (q?.[1] || '').replace(/퍼센트/g, '%').replace(/\s+/g, ' ').trim(), before: line.slice(ms[i - 1] ? ms[i - 1].index + ms[i - 1][0].length : 0, m.index).replace(/\s+/g, ' ').trim() }); }); }
  const p = [...new Set([...t.matchAll(/P\s?([2-5]\d{2})(?:\s*\+\s*P\s?([2-5]\d{2}))?(?:\s*\+\s*P\s?([2-5]\d{2}))?(?:\s*\+\s*P\s?([2-5]\d{2}))?(?!\d)/g)].map(m => m.slice(1).filter(Boolean).map(x => 'P' + x).join('+')))];
  const sig = /신\s*호\s*어[^가-힣A-Za-z]{0,6}(위험|경고)/.exec(t)?.[1] || '', cat = []; // 코드가 없는 글에서는 분류 이름과 구분을 읽는다
  if (!h.length) for (const c of CLASS) { const nm = c.ko.replace(/[()/\s]/g, ''), flat = t.replace(/[()/\s:,··-]/g, ''); const i = flat.indexOf(nm); if (i < 0) continue; const m = flat.slice(i + nm.length, i + nm.length + 14).match(/^구분?(1A|1B|1C|2A|2B|[1-5])/); if (m) { const want = m[1], ex = c.cats.findIndex(k => k.cat.replace(/[^0-9AB]/g, '') === want), j = ex >= 0 ? ex : c.cats.findIndex(k => k.cat.replace(/[^0-9]/g, '') === want.replace(/[^0-9]/g, '')); if (j >= 0) cat.push(`${c.id}:${j}`); } }
  const g = !h.length && /고압\s*가스[^가-힣]{0,6}(?:구분)?[^가-힣]{0,6}(압축|냉동\s*액화|액화|용해)\s*가스/.exec(t); if (g) cat.push('pgas:' + ['압축', '액화', '냉동액화', '용해'].indexOf(g[1].replace(/\s/g, ''))); // 고압가스는 구분 번호 대신 상태로 적는다
  return { h, p, cas, sig, cat, ...headOf(t) };
}
// 1항과 16항에서 제품명, 회사, 전화, 고친 날을 읽는다. 값이 같은 줄이나 다음 줄에 있다
const HEADS = [['t', /(?:^|\n)[\s가-하.\d)○•·-]*(?:제\s*품\s*명|제품\s*식별자|제품의\s*명칭)\s*[:：]?[ \t]*/], ['maker', /(?:회\s*사\s*명|제조사|공급자\s*명|공급업체|제조자\s*명)\s*[:：]?[ \t]*/], ['addr', /(?:주\s*소)\s*[:：]?[ \t]*/], ['tel', /(?:긴급\s*(?:연락)?\s*전화\s*(?:번호)?|긴급\s*연락처)\s*[:：]?[ \t]*/]];
function headOf(t) {
  const o = {}, cut = s => s.replace(/^[\s:：|]+/, '').replace(/\s{3,}.*$/, '').replace(/\s+/g, ' ').trim().slice(0, 80); for (const [k, re] of HEADS) { const m = re.exec(t); if (!m) continue; const rest = t.slice(m.index + m[0].length).split('\n'); const v = cut(rest[0]) || cut(rest.find(x => x.trim()) || ''); if (v && !/^[가-하]\.|^\d+\.|^(제품의|권고|사용상|공급자|제조자|주소|회사명)/.test(v)) o[k] = v; }
  const r = /(?:최종\s*)?개정\s*(?:일자|일|날짜)[^\d]{0,14}(20\d{2})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})/.exec(t) || /최초\s*작성\s*일자?[^\d]{0,8}(20\d{2})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})/.exec(t); if (r) o.rev = `${r[1]}-${r[2].padStart(2, '0')}-${r[3].padStart(2, '0')}`; return o;
}

return { CLASS, PTYPE, catOf, catName, byH, fromH, tidy, fill, fillH, group, label, joinH, sever, SIZE, sizeOf, okCas, readMsds, headOf };
})();
const $pict = (() => {

// GHS 그림문자 아홉 가지. 고시 제8조: 바탕은 흰색, 그림은 검은색, 테두리는 빨간색
// 200x200 칸에 한가운데가 (100,100)인 마름모로 그린다. u() 는 격자에서 읽은 자리를 이 칸으로 옮긴다
const r1 = v => Math.round(v * 10) / 10, X = x => r1(100 + (x - 95.6) * 1.0146), Y = y => r1(100 + (y - 104) * 1.0146);
const pts = s => s.trim().split(/\s+/).map(p => p.split(',').map(Number));
const u = s => 'M' + pts(s).map(([x, y]) => X(x) + ' ' + Y(y)).join('L') + 'Z';              // 격자 자리
const q = s => 'M' + pts(s).map(([x, y]) => r1(x) + ' ' + r1(y)).join('L') + 'Z';            // 칸 자리
const p = d => `<path d="${d}"/>`;

const FLAME = u(`95.6,47 97.2,55.3 102.4,65 105.9,74.7 106.5,79.2 105.6,84.2 108.2,83.2 110.7,80.8 112.4,74.9 113.2,66.5 116.7,73.2 117.5,80.3 117.4,87.6 115.3,93
 120.9,90.6 125.4,82.6 128,88.4 126.3,96 123.6,103.1 128.9,102.4 130.7,97.4 130.6,110 127.6,122.6 118.7,131.4 104.1,133.7
 112.9,125.6 115.6,117.4 113.4,111 113.2,104 111.5,107.7 107.4,110.8 104,114.2 104,103.6 102.3,97 99.1,92 95.6,88.6 95.6,95.4 92.3,105 92.6,114 87.6,110 85.6,107.6 84.1,104 83.6,109.4 80.6,115.6 80.8,121.6 85.6,128.4 95.4,133.8
 85.2,132.9 74.2,128.4 66.2,120.4 63.1,109.5 60.9,101.6 60.2,96.7 63.1,99.6 65.3,102.5 68.6,105 74.3,105.9 72,100.7 70.2,96 69.6,91 69.5,85.8 68.8,78.3 72.3,81.9 76.4,87.8 79.3,89.6 78,85.4 78.1,80 78.7,74 79.6,69.9 78.7,65.6 82.1,66.4 84.2,68.6 85.6,72.5 86.4,77.2 88.9,82.2 91.1,77.2 92.2,72.6 93,65.5 93,56 93.9,52.2`);

const CROWN = u(`95.6,33.8 97.6,41.9 100.5,49.5 102.5,55.6 102.5,64.4 106.3,62.4 108.3,58.7 109.2,54 109.2,51.6 114.2,62.5 114.2,68 113.3,73.2 117,71.5 119,69.4 120.1,66.3 122.1,73.5 120.1,80 119.2,84.9 122.9,83.2 125.7,78
 128.5,89.9 128.5,100.1 125.7,109.4 120.4,117 118,112 120.4,104.3 120.9,98 120.9,91.2 115,95.8 113.4,98.4 111.6,95.3 109.2,79.5 102.4,91.4 99.5,81.5 98.5,75.3 93.8,69.8 93.6,75.3 89.9,82.8 89.9,90 87.4,90.6 84.8,84 82.9,75.6 81.8,82.3 80,88.8 81.6,94.4 76.8,92.8 74.8,91.7 71.3,88.2
 72,92 73.2,97.5 73.2,106 73.8,113 71.2,117.4 66,106 64.2,97.5 64.2,86 63.3,77.2 67.4,80.2 72,83 71.1,78 71.1,68.3 70.1,62.4 73.7,66.7 75.9,70.2 79.9,72.2 78.9,63.6 79.7,57.7 81.8,53.7 80.9,50 85.1,55.2 85.8,57.7 87,60 89.7,63.3 91.8,58 93.5,49.5 93.5,43.2`);

// 폭탄: 격자 1.448배 자리에서 읽었다
const b = s => 'M' + pts(s).map(([x, y]) => X(95.6 + (x - 66) * 1.448) + ' ' + Y(8.4 + (y - 36.6) * 1.448)).join('L') + 'Z';
const RAY = ['71.9,67.2 73.7,68 64.2,95.4 62.1,94.4', '66.9,76 67.9,76.6 62.6,94', '71.5,80.2 72.5,81 64.3,95.8', '84.6,75.7 85.5,76.6 62.6,101', '85.5,84.9 85.5,86.8 65,99.9', '101.2,91.2 101.7,92.3 64.4,101.3', '106.3,95.2 106.3,96.6 66,102.4', '78.6,93.8 78.9,95 65,100.2', '100.8,104.6 101.4,105.3 66.7,103.9', '82,107 81.6,109.2 66.9,105.2', '76.2,111.4 76.5,112.6 66.6,106.4', '77,114.6 76.4,115.5 66.3,107', '73.8,113.7 73.4,114.7 65.8,107.4',
  '33.4,102.1 33.6,102.9 53.8,103.6', '44.3,100.5 44,101.3 55.3,102.6', '47.7,98.4 47.9,99.2 54.5,102.2', '49.3,97.1 49.5,98 55.5,102', '30,107.1 30,107.9 52.6,105', '33.4,109.4 33,110.3 52.6,105.5', '46.4,107.4 46.2,108.1 53,105.6', '42.7,111.6 42.4,112.5 53.2,106.1', '41.6,117.1 42.8,118.4 54.5,107.5'];
const BIT = ['62.2,78.5 63.7,78.6 64.3,77.4 65.1,77.4 65.8,79.7 63.7,82.4 63.3,80.7 62.2,80.5', '71.7,83.9 72.6,84.3 73,83.8 73.3,85.3 72.2,87.2 71.2,86.1', '90.3,86.3 92.8,85.7 94,82.9 95.7,85.3 95.7,88.8 93.4,87.5 90.5,88.5', '82.1,92.2 83.4,90.9 85.9,93.4 82.3,93', '67,94.8 69,92.8 71.6,92.7 73.5,90.9 71.8,94.2 69.6,95.7 68.6,94.6', '77.1,102.1 77.8,101.6 79.8,100.6 84.6,102.6 83,104.5 79.8,104 77.9,104.2', '70.5,107.5 72,107 75.4,107.7 76.8,108.4 76.6,109.9 72.8,109.2 70.5,108.5',
  '43,103.6 44,102.4 45.3,102.7 47.2,103.2 47.1,104 45.5,105.3 43.4,104.8', '36.1,104.6 37.5,104.2 39.8,106.1 36.1,105.9', '41.7,108.7 44.1,108.5 44.1,109.7 42.9,109.8', '49.9,111.5 51.4,110.6 53,111.6 52.3,112.8 50.6,112.9', '36.6,112.3 37.5,112 39.9,112.6 38.4,114 37.8,115.5 36.5,113.9'];
const BOMB = p(`M80.1 97.1A12.6 12.6 0 0 1 101.2 91.5L96.6 91.6L95.9 93.7L92.5 93.4L93.5 96.2L90.9 99.4L86.2 97L81.5 97.3Z`) + p(`M79.5 101L84.8 102.4L88.3 99.4L93.4 103.7L97 101V98.8L99.4 101L102 102.4A12.6 12.6 0 0 1 79.5 101Z`);

// 부식: 왼쪽 반을 그리고 시험관만 뒤집어 쓴다
const TUBE = `<path d="${'M' + X(58.4) + ' ' + Y(67.4) + 'L' + X(61.8) + ' ' + Y(70.1) + 'L' + X(88.6) + ' ' + Y(66.1) + 'A4.9 4.9 0 0 1 ' + X(90.2) + ' ' + Y(75.5) + 'L' + X(64) + ' ' + Y(79.9) + 'Q' + X(62.2) + ' ' + Y(80.3) + ' ' + X(62.6) + ' ' + Y(82) + 'Q' + X(64.6) + ' ' + Y(87.6) + ' ' + X(60.8) + ' ' + Y(88.2) + 'Q' + X(57) + ' ' + Y(87.6) + ' ' + X(59.4) + ' ' + Y(82) + 'Q' + X(60.2) + ' ' + Y(80) + ' ' + X(60) + ' ' + Y(78) + 'Z'}"/><path fill="#fff" d="${'M' + X(61.2) + ' ' + Y(72.4) + 'L' + X(88.6) + ' ' + Y(68.3) + 'A2.7 2.7 0 0 1 ' + X(89.4) + ' ' + Y(73.6) + 'L' + X(61.8) + ' ' + Y(76) + 'Z'}"/><path d="${'M' + X(60.3) + ' ' + Y(87.6) + 'Q' + X(60.8) + ' ' + Y(92) + ' ' + X(62.2) + ' ' + Y(95) + 'A2.5 2.9 0 1 1 ' + X(57.9) + ' ' + Y(95) + 'Q' + X(59.6) + ' ' + Y(92) + ' ' + X(60.3) + ' ' + Y(87.6) + 'Z'}"/>`;
const wave = (x, y, s, k = 1) => `<path d="M${r1(x)} ${r1(y)}q${r1(2.4 * s * k)} ${r1(2.2 * k)} ${r1(1.9 * s * k)} ${r1(4.4 * k)}q${r1(-.6 * s * k)} ${r1(2.6 * k)} ${r1(1.8 * s * k)} ${r1(4 * k)}q${r1(1.6 * s * k)} ${r1(1.6 * k)} ${r1(1.4 * s * k)} ${r1(3.6 * k)}q${r1(0)} ${r1(1.6 * k)} ${r1(1.8 * s * k)} ${r1(2.6 * k)}"/>`;
const ACID = TUBE + `<g transform="translate(200.4 -1.2) scale(-1 1)">${TUBE}</g>` +
  p(`M36.2 100.4L${X(54)} ${Y(104.7)}Q${X(55.4)} ${Y(107.6)} ${X(60.3)} ${Y(107.7)}Q${X(65)} ${Y(107.6)} ${X(66.4)} ${Y(104.9)}L90.1 101.2L90 110.9L36.1 110.1Z`) +
  `<g fill="none" stroke="#111" stroke-width="2.3">${wave(52, 85.6, 1)}${wave(57.4, 89.4, 1, .78)}${wave(75.6, 85.2, -1)}${wave(70.4, 88.2, -1, .8)}${wave(122.6, 78.6, 1, .8)}${wave(127.6, 76.6, 1, .84)}${wave(149.6, 75.6, -1, .84)}${wave(144.6, 78.4, -1, .8)}</g>` +
  `<g fill="none" stroke="#111" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M151 95.6L143 92.6Q138 90.8 133.6 92.8Q129.4 94.6 124.2 93.4Q120.4 92.8 120.6 95.2Q121 97.6 126.6 98.4"/><path d="M126.6 98.4L116.4 97.8Q113.4 97.9 113.4 99.9Q113.4 101.8 116.4 101.9L126 102.2"/><path d="M116.4 101.9L112.4 101.8Q109.6 102 109.6 104.1Q109.6 106.2 112.4 106.3L126 106.6"/><path d="M113.6 106.3Q111.8 106.8 112 108.6Q112.3 110.4 115 110.5L126.4 110.7"/><path d="M116.4 110.6Q115 111.6 115.8 113.2Q116.6 114.6 119.4 114.6L130.6 115.4Q138 116.8 143.4 114.6L151 111.8"/><path d="M132.8 92.9Q130.6 97 134.4 99.6Q137.2 101.4 140.4 101.8"/></g>`;

// 해골: 검은 덩어리 위에 흰 속을 덮어 테두리를 만든다
const SK = 'M100.6 47.6C92 47.6 86.6 51 82.8 55L75.6 61.8C71.6 65.6 71.8 69.6 73.4 73.8C74.6 77 76.8 79.4 78.2 81.2C77.4 85 77 88.6 79 91.4C80.8 94 84.6 95 87.4 97L87.2 104.2C87.6 111.4 95.2 116 100.6 116C106 116 113.6 111.4 114 104.2L113.8 97C116.6 95 120.4 94 122.2 91.4C124.2 88.6 123.8 85 123 81.2C124.4 79.4 126.6 77 127.8 73.8C129.4 69.6 129.6 65.6 125.6 61.8L118.4 55C114.6 51 109.2 47.6 100.6 47.6Z';
const ENDS = [[57.4, 82], [54.2, 91.2], [143.8, 82], [147, 91.2], [57.6, 126.2], [54, 117], [143.6, 126.2], [147.2, 117]];
const BONES = (w, r, c) => `<g stroke="${c}" stroke-width="${w}" fill="${c}"><path d="M58 88L143 120.4M143.2 88L58.2 120.4"/></g><g fill="${c}">${ENDS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
const KNOB = [[58.6, 87.4], [142.6, 87.4], [58.8, 121], [142.4, 121]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="#fff"/>`).join('');
const SKULL = BONES(11.6, 6.6, '#111') + BONES(5.8, 3.7, '#fff') + KNOB + `<path d="${SK}" stroke="#111" stroke-width="5.8" stroke-linejoin="round"/><path fill="#fff" d="${SK}"/>` +
  p('M83 78.4H94.4C97.8 78.4 98 81.2 97 83C95 86.4 92.2 89 89 89C84.8 89 81.6 86 80.8 81.8C80.4 79.6 81 78.4 83 78.4Z') + p('M118.2 78.4H106.8C103.4 78.4 103.2 81.2 104.2 83C106.2 86.4 109 89 112.2 89C116.4 89 119.6 86 120.4 81.8C120.8 79.6 120.2 78.4 118.2 78.4Z') +
  p('M100.6 89.6C98.6 89.6 97.4 91.4 96.8 93.8C96.2 96 95 97 94.6 98.8C94.2 101 96.2 101.8 98 101.2C99.4 100.7 101.8 100.7 103.2 101.2C105 101.8 107 101 106.6 98.8C106.2 97 105 96 104.4 93.8C103.8 91.4 102.6 89.6 100.6 89.6Z') +
  `<path fill="none" stroke="#111" stroke-width="2.7" stroke-linecap="round" d="M82 66.6C79 69.4 78.6 73 79.4 77M119.2 66.6C122.2 69.4 122.6 73 121.8 77M88.6 98.4C91.8 100 92.6 101.4 92.6 104.6C94.4 107.4 97.6 108.2 100.6 108.2C103.6 108.2 106.8 107.4 108.6 104.6C108.6 101.4 109.4 100 112.6 98.4"/>`;

// 건강 유해성: 가슴에 여섯 갈래로 갈라진 별
const ARM = [[101, 78, 0], [71, 100.4, 1], [131.4, 100.4, 2], [68.6, 137.4, 3], [133.6, 137.4, 4], [101, 168, 5]];
const star = (() => { const c = [101, 121], out = []; const A = ARM.map(([x, y]) => [Math.atan2(y - c[1], x - c[0]), Math.hypot(x - c[0], y - c[1])]).sort((a, b) => a[0] - b[0]);
  A.forEach(([t, l], i) => { const n = A[(i + 1) % A.length][0] + (i === A.length - 1 ? Math.PI * 2 : 0), m = (t + n) / 2; out.push([c[0] + Math.cos(t) * l, c[1] + Math.sin(t) * l], [c[0] + Math.cos(m) * 9.6, c[1] + Math.sin(m) * 9.6]); }); return 'M' + out.map(([x, y]) => r1(x) + ' ' + r1(y)).join('L') + 'Z'; })();
const DUST = [[92, 112, 1.9], [95.6, 107.4, 1.3], [106.4, 107.6, 1.5], [109.6, 113.2, 2], [90.6, 118.6, 1.3], [111.8, 119.4, 1.4], [92.6, 128.8, 1.9], [97.4, 133.2, 1.3], [108.6, 129.4, 1.8], [104.6, 134.4, 1.2], [84.6, 112.6, 1.3], [117.4, 112.4, 1.3], [85.4, 126.6, 1.3], [116.8, 127, 1.3], [98.8, 98.4, 1.2], [103.4, 94, 1.1], [99, 144, 1.1], [103, 150, 1.1]];
const BODY = p('M100.6 38C87.6 38 79.4 48.4 79.6 60.6C79.8 71.4 84 81.6 88.8 87.4L88.2 94.4L72 100.2C62.4 103.6 55 105.6 55 113.6V123.2L100.8 167.6L148.4 123.2V113.6C148.4 105.6 140.8 103.6 131 100.2L112.8 94.4V87.4C117.6 81.6 121.6 71.4 121.8 60.6C122 48.4 113.6 38 100.6 38Z') + `<path fill="#fff" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" d="${star}"/>` + `<g>${DUST.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;

// 환경: 마른 나무와 물고기
const TREE = u(`78.7,122 79,97.5 69.5,92.5 68,92.3 66.1,93 64.7,90.3 69,87.3 72,85.9 73.2,86.2 77.4,88.3 76.3,86 66.7,78.2 66.7,73.3 76.3,79.1 75.5,74.9 73.3,71 70.9,66.4 73.9,64.1 77.8,70 78.6,67.4 82.8,66.4 81.7,72 81.7,76.5 83,81 85.1,88.2 87.6,84.6 87.6,81 87,70 86.9,67.8 90.7,67.8 91.7,75.5 99.9,66.1 99.9,71.8 94.5,79 92.8,82.6 93.1,85 92.7,87.8 94,87.4 98,87 100,85.5 104.8,80.5 107.3,82.3 100.5,93 98,93.3 96.5,93.9 90.7,100.6 90.7,122`);
const FISH = 'M101.6 117.4C105.4 107.4 112.4 98.4 121.6 95.6C126.4 94.2 131.4 94 135.4 95.2C135.4 101.6 132.6 108 126 112.6C120 116.6 111.4 117.2 104.6 119.6Z';
const ENVI = p(TREE) + p(`M67.8 98H${X(110.8)}V101.8H67.8Z`) + p(q('67.6,126 74.4,123.4 81.4,121.6 84.6,118.6 79.6,114.2 84,112.6 88,115.6 95.4,114 96.6,118.4 104.4,119 116.4,112.8 125.4,114.4 133.6,111.6 130.4,117.4 136.4,120.8 136.8,130.2 67.6,129.6')) +
  `<path fill="#fff" stroke="#111" stroke-width="2.5" stroke-linejoin="round" d="${FISH}"/>` + p('M97.6 114.6L107.4 111.8L103.4 121.6Z') + `<circle cx="129" cy="99.4" r="1.5"/>` + `<path fill="none" stroke="#111" stroke-width="1.5" stroke-linecap="round" d="M122.8 98.4Q125.4 102.4 124 107.4M114.4 104.4L120 101.4M112.6 109.4L119 105.8"/>`;

const SYM = {
  GHS01: BOMB + RAY.map(s => p(b(s))).join('') + BIT.map(s => p(b(s))).join(''),
  GHS02: p(FLAME) + '<path d="M72.4 136.4H130.8V142.6H72.4Z"/>',
  GHS03: p(CROWN) + '<path fill-rule="evenodd" d="M100.4 82.6A25.4 25.4 0 1 1 100.3 82.6ZM100.4 89.9A18.1 18.1 0 1 0 100.5 89.9Z"/><path d="M75.4 133.4H128V141H75.4Z"/>',
  GHS04: '<g transform="rotate(-15.4 100 100)"><path d="M61.4 87.6H121.6Q126.6 87.6 129 92Q130.6 94.6 133.6 94.6H146.4Q150.4 94.6 150.4 98.4T146.4 102.2H133.6Q130.6 102.2 129 104.8Q126.6 109.4 121.6 109.4H61.4Q52.6 109.4 52.6 98.5T61.4 87.6Z"/></g>',
  GHS05: ACID, GHS06: SKULL,
  GHS07: '<path d="M100 49.6C108.6 49.6 114.6 52.8 114.2 58.8L107.4 106Q106.4 112.2 100 112.2T92.6 106L85.8 58.8C85.4 52.8 91.4 49.6 100 49.6Z"/><circle cx="100" cy="129.8" r="11"/>',
  GHS08: BODY, GHS09: ENVI,
};
const PICNAME = { GHS01: '폭발하는 폭탄', GHS02: '불꽃', GHS03: '원 위의 불꽃', GHS04: '가스실린더', GHS05: '부식성', GHS06: '해골과 X자형 뼈', GHS07: '감탄부호', GHS08: '건강 유해성', GHS09: '환경' };
// 그림문자마다 이름과 뜻. 어떤 분류에 붙는지는 고시 별표 2 를 따랐다
const PICMEAN = { GHS01: ['폭발하는 폭탄', '폭발할 수 있습니다. 충격, 마찰, 열을 피합니다.'], GHS02: ['불꽃', '불이 잘 붙습니다. 불꽃과 뜨거운 것을 가까이하지 않습니다.'], GHS03: ['원 위의 불꽃', '산소를 내어 다른 것이 세게 타게 합니다. 기름과 걸레에서 떨어뜨립니다.'], GHS04: ['가스실린더', '눌러 담은 가스입니다. 뜨거워지면 용기가 터질 수 있습니다.'], GHS05: ['부식성', '피부와 눈에 화상을 입히거나 금속을 녹입니다.'], GHS06: ['해골과 X자형 뼈', '적은 양으로도 목숨이 위험합니다. 급성 독성이 센 물질에 붙습니다.'], GHS07: ['감탄부호', '피부와 눈을 자극하거나 알레르기, 졸음, 어지럼을 일으킵니다.'], GHS08: ['건강 유해성', '암, 유전자 변화, 태아의 이상, 천식, 장기 손상을 일으킬 수 있습니다. 바로 아프지 않아도 해가 쌓입니다.'], GHS09: ['환경', '물속 생물에 해롭습니다. 하수구에 버리지 않습니다.'] };
const FRAME = '<path fill="#fff" d="M100 3L197 100L100 197L3 100Z"/><path fill="#d5171e" fill-rule="evenodd" d="M100 2L198 100L100 198L2 100ZM100 18.4L18.4 100L100 181.6L181.6 100Z"/>';
const SYMBOL = SYM;
/** 그림문자 하나. size 를 주면 너비와 높이를 적는다 */
const pic = (id, { size = '', cls = '', alt = PICNAME[id] } = {}) => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 200 200"${size ? ` width="${size}" height="${size}"` : ''} role="img" aria-label="${alt}">${FRAME}<g fill="#111">${SYM[id]}</g></svg>`;

return { PICNAME, PICMEAN, FRAME, SYMBOL, pic };
})();
const $label = (() => {
const { label, joinH, sizeOf, PTYPE } = $ghs;
const { pic, PICNAME } = $pict;
// 경고표지. 넣을 것은 시행규칙 제170조와 고시 제6조의2, 크기는 고시 별표 3 을 따른다


const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
// A4 라벨지. [이름표, 칸 수, 열, 줄, 너비, 높이(mm), 폼텍 제품 번호]. 크기는 한국폼텍 카탈로그에 적힌 값이고, 여백은 종이 한가운데에 놓이게 셈한다
const SHEETS = [['a1', 1, 1, 1, 190, 277, '3130'], ['a2', 2, 1, 2, 200, 140, '3120'], ['a3', 3, 1, 3, 200, 93, '3203'], ['a4', 4, 2, 2, 99.1, 140, '3118'], ['a6', 6, 2, 3, 99.1, 93.1, '3116'], ['a8', 8, 2, 4, 99.1, 67.7, '3114'], ['a12', 12, 3, 4, 63.5, 70, '3112'], ['a14', 14, 2, 7, 99.1, 38.1, '3108'], ['a16', 16, 2, 8, 99.1, 33.9, '3107'], ['a21', 21, 3, 7, 63.5, 38.1, '3105'], ['a24', 24, 3, 8, 64, 34, '3106']];
const sheetOf = id => { const [k, n, cols, rows, w, h, no] = SHEETS.find(s => s[0] === id) || SHEETS[4], gap = cols > 1 ? 2.5 : 0; return { id: k, n, cols, rows, w, h, no, gap, left: (210 - cols * w - (cols - 1) * gap) / 2, top: (297 - rows * h) / 2, cm2: Math.round(w * h) / 100 }; };
/** 그림문자 하나의 너비(mm). 마름모 넓이가 표지의 40분의 1 이상, 0.5㎠ 이상 */
const picMm = (w, h) => Math.max(10, Math.sqrt(2 * w * h / 40));
const partsOf = (it, X) => { const L = label(it.h || [], X.ph, { state: it.st, codes: it.p }); return { ...L, H: joinH(L.h, X.ph) }; };
const nb = t => `<span class="nb">${t}</span>`, who1 = it => [esc((it.maker || '').trim()), esc((it.addr || '').trim()), (it.tel || '').trim() ? nb(esc(it.tel.trim())) : ''].filter(Boolean).join(', ');
const say = (L, code) => L.map(([c, t]) => `<span>${code ? `<i>${esc(c)}</i> ` : ''}${esc(t)}</span>`).join(' ');
/** 표지 한 장. o: w h(mm) code(문구 앞에 코드) short(100㎖ 이하) extra(더 적을 줄) max(글자 크기) line(공급자 자리를 손으로 적을 줄로) */
function labelHtml(it, X, o = {}) {
  const w = o.w || 99.1, h = o.h || 93.1, L = partsOf(it, X), tight = h < 40 && w > 80 && !o.short, wide = tight || w / h >= 1.4 && w > 80, pw = picMm(w, h), who = who1(it), max = o.max || (h > 200 ? 17 : w > 150 ? 14 : 10.5);
  // 그림문자를 한 줄에 놓고 신호어까지 옆에 둘 자리가 없으면 신호어를 이름 줄로 올린다(up). 한 줄에도 못 놓거나 낮은 칸이면 마름모를 엇갈려 놓아 높이를 줄인다(zig)
  const n = L.four.length, room = w - 4.9, row = n * pw + (n - 1) * .4, zig = tight || !wide && n > 2 && row > room, up = !tight && !wide && !zig && !!L.sig && n > 0 && row + 1.6 + 1.45 * max > room;
  const pos = [[0, 0], [1, 0], [.5, .5], [1.5, .5]], st = pw + .5, pics = L.four.map((p, i) => zig ? `<span style="left:${(pos[i][0] * st).toFixed(2)}mm;top:${(pos[i][1] * st).toFixed(2)}mm">${pic(p)}</span>` : pic(p)).join(''), top = `<div class="lb-p${zig ? ' zig' : ''}"${zig ? ` style="width:${((n > 3 ? 2.5 : Math.min(n, 2)) * st - .5).toFixed(2)}mm;height:${(n > 2 ? 1.5 * st : pw).toFixed(2)}mm"` : ''}>${pics}</div>`, sig = L.sig ? `<b class="lb-s">${L.sig}</b>` : '', P = (S, cls, hide) => `<div class="lb-c ${cls}"${hide ? ' hidden' : ''}>${S.map((x, i) => x.length ? `<p><b>${PTYPE[i]}</b> ${say(x, o.code)}</p>` : '').join(' ')}${cls === 'six' ? ' <p>그 밖의 예방조치 문구는 물질안전보건자료를 보세요.</p>' : ''}</div>`;
  const body = o.short || !L.h.length ? '' : `<div class="lb-h">${L.H.map(([c, t]) => `<p>${o.code ? `<i>${esc(c)}</i> ` : ''}${esc(t)}${tight ? '.' : ''}</p>`).join(' ')}</div>${P(L.p, 'all')}${L.cut ? P(L.six, 'six', 1) : ''}`;
  return `<div class="lb${wide ? ' wide' : ''}${tight ? ' tight' : ''}${up ? ' up' : ''}${o.short ? ' short' : ''}${w > 90 ? ' ka' : ''}" data-fit data-max="${max}" style="width:${w}mm;height:${h}mm;--pw:${Math.round(pw * 100) / 100}mm"><div class="lb-n"><b>${esc(it.t) || '제품명'}</b>${tight || up ? sig : ''}${o.extra ? `<small>${esc(o.extra)}</small>` : ''}</div><div class="lb-g">${top}${tight || up ? '' : sig}</div><div class="lb-b">${body}</div><p class="lb-f${!who && o.line ? ' ln0' : ''}">${who ? `공급자: ${who}` : o.line ? `공급자<i></i>${h > 60 ? '주소<i></i>' : ''}긴급전화<i></i>` : '공급자: 이름, 주소, 긴급전화번호를 적습니다'}</p></div>`;
}
// ── 라벨지에 찍는 경고표지. L: [{ it, n }], o: { sheet, start(비울 칸), code, dx, dy(mm) }
function labelPages(L, X, o = {}) {
  const s = sheetOf(o.sheet), cells = [...Array(Math.max(0, o.start || 0)).fill(null), ...L.flatMap(({ it, n = 1, extra }) => Array(n).fill({ it, extra }))], P = []; for (let i = 0; i < cells.length; i += s.n) P.push(cells.slice(i, i + s.n));
  const small = s.w < 80 && s.h < 50; return P.map(C => `<div class="lbs">${C.map((c, i) => { if (!c) return ''; const col = i % s.cols, row = Math.floor(i / s.cols), x = s.left + col * (s.w + s.gap) + (Number(o.dx) || 0), y = s.top + row * s.h + (Number(o.dy) || 0); return `<div class="lbc" style="left:${x.toFixed(2)}mm;top:${y.toFixed(2)}mm;width:${s.w}mm;height:${s.h}mm">${labelHtml(c.it, X, { w: s.w - 4, h: s.h - 4, code: o.code, extra: c.extra, short: o.short ?? small, line: o.line })}</div>`; }).join('')}</div>`);
}
/** 글자를 칸에 맞춘다. 다 들어가면 2, 예방조치 문구를 여섯 개로 줄여 들어가면 1, 그래도 넘치면 0 */
function fit(el, min = 5) {
  const max = Number(el.dataset.max) || 10.5, set = v => el.style.setProperty('--fs', v + 'pt'), ok = () => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1, all = el.querySelector('.lb-c.all'), six = el.querySelector('.lb-c.six');
  const go = () => { set(max); if (ok()) return max; set(min); if (!ok()) return 0; let a = min, b = max; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; set(m); if (ok()) a = m; else b = m; } set(a); return a; };
  if (all) all.hidden = false; if (six) six.hidden = true; let r = go(), how = 2; if ((!r || r < 5.6) && six) { all.hidden = true; six.hidden = false; r = go(); how = 1; } if (!r) how = 0; el.classList.toggle('over', !how); el.dataset.how = how; el.dataset.fs = r.toFixed ? r.toFixed(1) : r; return how;
}
/** 용기 크기에 맞는 라벨지를 고른다. liter 용량(ℓ) */
function pickSheet(liter) { const need = sizeOf(liter).area; if (need === null) return 'a14'; const L = SHEETS.map(s => sheetOf(s[0])).filter(s => s.cm2 >= need).sort((a, b) => a.cm2 - b.cm2); return L[0]?.id || ''; }
/** 용기 용량 고르기와 그에 맞는 라벨지. 100㎖ 이하는 문구를 빼도 되므로 작은 칸을 쓴다(고시 제6조) */
const VOL = [['0.1', '100㎖(100g) 이하'], ['1', '5ℓ 미만'], ['5', '5ℓ 이상 50ℓ 미만'], ['50', '50ℓ 이상 200ℓ 미만'], ['200', '200ℓ 이상 500ℓ 미만'], ['500', '500ℓ 이상']], sheetFor = v => v === '0.1' ? 'a21' : pickSheet(+v);

return { esc, SHEETS, sheetOf, picMm, partsOf, labelHtml, labelPages, fit, pickSheet, VOL, sizeOf, PICNAME };
})();
const $labtool = (() => {
const { CLASS, catName, catOf, fromH, tidy, readMsds, sizeOf, label } = $ghs;
const { SHEETS, sheetOf, labelHtml, labelPages, pickSheet, fit, esc } = $label;
// 경고표지 도구(/chem/label/). 분류를 고르거나 MSDS 2번을 붙여 넣으면 라벨지에 맞춘 표지가 나온다. 밖으로 보내는 것은 없다


const VOL = [['0.1', '100㎖(100g) 이하'], ['1', '5ℓ 미만'], ['5', '5ℓ 이상 50ℓ 미만'], ['50', '50ℓ 이상 200ℓ 미만'], ['200', '200ℓ 이상 500ℓ 미만'], ['500', '500ℓ 이상']], STATE = ['액체', '고체', '가스'];
/** 용기 용량에 맞는 라벨지. 100㎖ 이하는 문구를 빼므로 작은 칸을 쓴다 */
const sheetFor = v => v === '0.1' ? 'a21' : pickSheet(+v);
/** 붙여 넣은 글에서 표지에 쓸 것을 뽑는다. now 는 지금 고른 상태 */
function fromText(text, now = '액체') {
  const r = readMsds(text), rough = fromH(r.h, ''), st = r.h.length || r.cat.length ? (rough.some(k => k.startsWith('pgas:')) || r.cat.some(k => k.startsWith('pgas:')) ? '가스' : rough.concat(r.cat).some(k => k.startsWith('fliq:')) ? '액체' : rough.concat(r.cat).some(k => k.startsWith('fsol:')) ? '고체' : now) : now;
  return { ...r, st, keys: r.h.length ? fromH(r.h, st) : tidy(r.cat) };
}
const root = typeof document === 'undefined' ? null : document.getElementById('lab');
if (root && window.CHEM && window.CHEMHZ && window.__chem) (() => {
  const Z = window.CHEMHZ, X = { ph: Z.ph }, { find } = window.__chem, $ = (s, e = root) => e.querySelector(s), $$ = (s, e = root) => [...e.querySelectorAll(s)], KEY = 'chem-label';
  // 이 쪽은 글 속의 style 속성을 막아 두었다. 속성을 떼어 두었다가 하나씩 입힌다
  const put = (el, html) => { el.innerHTML = html.replaceAll(' style="', ' data-st="'); for (const x of el.querySelectorAll('[data-st]')) { x.style.cssText = x.dataset.st; x.removeAttribute('data-st'); } };
  const kept = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })(), num = (v, a, z, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(z, Math.max(a, n)) : d; };
  const S = { mode: 'pick', src: 'ex', t: '', x: '', st: '액체', h: [], p: [], note: '', maker: '', addr: '', tel: '', vol: VOL.some(v => v[0] === kept.vol) ? kept.vol : '1', sheet: SHEETS.some(s => s[0] === kept.sheet) ? kept.sheet : 'a14', start: 0, n: 0, code: !!kept.code, ol: false, dx: num(kept.dx, -20, 20, 0), dy: num(kept.dy, -20, 20, 0) };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ vol: S.vol, sheet: S.sheet, code: S.code, dx: S.dx, dy: S.dy })); } catch { /* 저장이 막힌 브라우저 */ } };
  const parts = [...new Set(CLASS.map(c => c.part))], fd = (id, t, attr = '', cls = '') => `<div class="fd ${cls}"><label for="${id}">${t}</label><input id="${id}" type="text" autocomplete="off" ${attr}></div>`;
  put(root, `<fieldset class="s1"><legend>1. 제품</legend>
<div class="seg two" role="group" aria-label="표지에 넣을 분류를 가져오는 방법"><button type="button" data-mode="pick">물질 고르기</button><button type="button" data-mode="paste">MSDS 붙여 넣기</button></div>
<div data-pane="pick"><div class="fd"><label for="l-q">물질 이름이나 CAS 번호</label><input id="l-q" type="search" autocomplete="off" placeholder="예: 톨루엔, 108-88-3" aria-controls="l-ls"></div><ul id="l-ls" class="ls" hidden></ul></div>
<div data-pane="paste" hidden><div class="fd"><label for="l-m">MSDS 1번과 2번의 글</label><textarea id="l-m" rows="7" placeholder="MSDS 파일에서 1번 제품명부터 2번 유해성·위험성까지 골라 복사한 뒤 여기에 붙여 넣으세요."></textarea></div></div>
<p id="l-say" class="say" role="status"></p>
${fd('l-t', '제품명')}${fd('l-x', '제품명 밑에 적을 말', 'placeholder="예: CAS 67-64-1, 담은 날 1월 5일"')}
<div class="fd"><span class="lbl" id="l-stl">상태</span><div class="seg" role="group" aria-labelledby="l-stl">${STATE.map(s => `<button type="button" data-st0="${s}">${s}</button>`).join('')}</div></div>
<div class="fd"><label for="l-add">유해성·위험성 분류</label><ul class="chips" id="l-chips"></ul><select id="l-add"><option value="">분류 더하기</option>${parts.map(p => `<optgroup label="${esc(p)}">${CLASS.filter(c => c.part === p).flatMap(c => c.cats.map((k, i) => `<option value="${c.id}:${i}">${esc(catName(`${c.id}:${i}`))}</option>`)).join('')}</optgroup>`).join('')}</select></div></fieldset>
<div class="pv0"><div class="vw" id="l-vw"><div id="l-v"></div></div><p class="cap" id="l-cap"></p><ul class="msg" id="l-msg"></ul><p class="pr"><button type="button" class="btn b" data-pr>인쇄하기</button><small id="l-cnt"></small></p><p class="how">인쇄 창에서 배율은 100%(실제 크기), 여백은 없음으로 둡니다. 파일로 남기려면 프린터에서 ‘PDF로 저장’을 고릅니다.</p></div>
<fieldset class="s2"><legend>2. 공급자</legend><p class="note">MSDS 1번에 적힌 회사 이름과 전화번호입니다. 비워 두면 손으로 적을 줄이 나옵니다.</p>${fd('l-maker', '회사 이름')}${fd('l-addr', '주소')}${fd('l-tel', '긴급전화번호', 'inputmode="tel"')}</fieldset>
<fieldset class="s3"><legend>3. 용기와 라벨지</legend>
<div class="two2"><div class="fd"><label for="l-vol">용기 용량</label><select id="l-vol">${VOL.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div>
<div class="fd"><label for="l-sh">A4 라벨지(폼텍 번호)</label><select id="l-sh">${SHEETS.map(([id, n, , , w, h, no]) => `<option value="${id}">${n}칸, ${w}×${h}㎜ (${no})</option>`).join('')}</select></div></div>
<div class="grid0"><div><span class="lbl" id="l-gl">첫 표지를 찍을 칸</span><div id="l-g" class="mini" role="group" aria-labelledby="l-gl"></div></div><div><div class="fd"><label for="l-n">표지 수</label><input id="l-n" type="number" min="1" max="240" step="1" inputmode="numeric"></div><p class="note">쓰다 남은 라벨지는 빈 칸부터 누르면 됩니다.</p></div></div>
<p class="ck"><label><input type="checkbox" id="l-code"> 문구 앞에 H, P 코드 적기</label></p>
<details class="adj"><summary>인쇄 위치 맞추기</summary><p class="note">보통 종이에 먼저 찍어 라벨지와 겹쳐 봅니다. 어긋난 만큼 ㎜로 적으세요. 왼쪽과 위쪽은 빼기(-)를 붙입니다.</p><div class="two2"><div class="fd"><label for="l-dx">오른쪽으로(㎜)</label><input id="l-dx" type="number" min="-20" max="20" step="0.5"></div><div class="fd"><label for="l-dy">아래로(㎜)</label><input id="l-dy" type="number" min="-20" max="20" step="0.5"></div></div><p class="ck"><label><input type="checkbox" id="l-ol"> 칸의 테두리도 찍기(위치를 볼 때만)</label></p></details>
<p class="pr end"><button type="button" class="btn b" data-pr>인쇄하기</button></p></fieldset>`);
  const box = document.createElement('div'); box.id = 'lab-print'; document.body.append(box); document.body.classList.add('lab-on');
  const item = () => ({ t: S.t, maker: S.maker, addr: S.addr, tel: S.tel, st: S.st, h: S.h, p: S.p }), short = () => S.vol === '0.1', left = () => sheetOf(S.sheet).n - S.start, count = () => S.n || left();
  // ---------- 화면
  const vw = $('#l-vw'), v = $('#l-v'), say = $('#l-say'), MM = 96 / 25.4; let how = 2;
  const scale = () => { const s = sheetOf(S.sheet), w = (s.w - 4) * MM, hh = (s.h - 4) * MM, k = Math.min(vw.clientWidth / w, 560 / hh, 2.4); v.style.transform = `scale(${k})`; vw.style.height = Math.ceil(hh * k) + 'px'; v.style.marginLeft = Math.max(0, (vw.clientWidth - w * k) / 2) + 'px'; };
  const drawLabel = () => {
    const s = sheetOf(S.sheet); put(v, labelHtml(item(), X, { w: s.w - 4, h: s.h - 4, code: S.code, extra: S.x, short: short(), line: 1 })); const el = v.firstElementChild; how = fit(el); const fs = Number(el.dataset.fs) || 0; scale();
    const L = label(S.h, X.ph, { state: S.st, codes: S.p }), M = [], need = sizeOf(+S.vol).area, bad = t => M.push([t, 1]), ok = t => M.push([t, 0]);
    if (!S.t.trim()) bad('제품명을 적으세요.'); if (!S.h.length) bad('분류를 넣어야 그림문자와 문구가 나옵니다.');
    if (S.h.length && how === 0) bad('글이 칸에 다 들어가지 않습니다. 더 큰 라벨지를 고르세요.');
    if (need && s.cm2 < need) bad(`이 용량에는 ${need}㎠보다 큰 표지를 붙입니다. 고른 칸은 ${Math.round(s.cm2)}㎠입니다.`);
    if (S.src === 'ref' || S.src === 'ex') ok(`${S.src === 'ex' ? '아세톤을 예로 채워 두었습니다. ' : ''}분류는 순수한 물질의 것입니다. 묽거나 섞인 제품은 MSDS 2번을 붙여 넣어 그 제품의 분류로 바꾸세요.`); if (S.note) ok(S.note);
    if (S.h.length && !short()) { if (how === 1) ok('예방조치 문구가 많아 여섯 개만 적고, 나머지는 MSDS를 보라고 적었습니다(MSDS 고시 제6조의2).'); if (how && fs < 6) ok(`글자 크기가 ${fs}포인트입니다. 읽기 어려우면 더 큰 라벨지를 고르세요.`); }
    if (short()) ok('100㎖나 100g 이하의 용기는 제품명, 그림문자, 신호어, 공급자 정보만 적어도 됩니다(MSDS 고시 제6조).'); else if (S.vol === '1') ok(`5ℓ 미만 용기의 표지는 위아래를 뺀 겉면 넓이의 5% 이상이어야 합니다. 이 칸은 겉면이 ${Math.floor(s.cm2 / .05 / 10) * 10}㎠인 통까지 맞습니다.`);
    for (const t of L.why) ok(t + '.');
    put($('#l-msg'), M.map(([t, b]) => `<li${b ? ' class="bad"' : ''}>${esc(t)}</li>`).join('')); $('#l-cap').textContent = `${s.n}칸 라벨지의 한 칸, ${s.w}×${s.h}㎜`;
  };
  const drawSheet = () => {
    const s = sheetOf(S.sheet), n = count(), pages = Math.ceil((S.start + n) / s.n); $('#l-cnt').textContent = `표지 ${n}장, A4 ${pages}쪽`; $('#l-n').value = n; const g = $('#l-g');
    if (g.dataset.s !== S.sheet) { g.dataset.s = S.sheet; g.style.gridTemplateColumns = `repeat(${s.cols}, 1fr)`; g.style.gridTemplateRows = `repeat(${s.rows}, 1fr)`; g.replaceChildren(...Array.from({ length: s.n }, (_, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.textContent = i + 1; b.setAttribute('aria-label', `${i + 1}번째 칸부터`); return b; })); }
    $$('button', g).forEach((b, i) => { b.classList.toggle('on', i >= S.start && i < S.start + n); b.setAttribute('aria-pressed', String(i === S.start)); });
  };
  const drawChips = () => put($('#l-chips'), S.h.map(k => `<li>${esc(catName(k))}<button type="button" data-rm="${k}" aria-label="${esc(catName(k))} 빼기">×</button></li>`).join(''));
  const FIELDS = [['l-t', 't'], ['l-x', 'x'], ['l-maker', 'maker'], ['l-addr', 'addr'], ['l-tel', 'tel'], ['l-dx', 'dx'], ['l-dy', 'dy'], ['l-vol', 'vol'], ['l-sh', 'sheet']];
  const draw = () => {
    for (const [id, k] of FIELDS) { const e = $('#' + id); if (e !== document.activeElement) e.value = S[k]; } $('#l-code').checked = S.code; $('#l-ol').checked = S.ol;
    for (const b of $$('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === S.mode)); for (const p of $$('[data-pane]')) p.hidden = p.dataset.pane !== S.mode; for (const b of $$('[data-st0]')) b.setAttribute('aria-pressed', String(b.dataset.st0 === S.st));
    drawChips(); drawSheet(); drawLabel();
  };
  // ---------- 물질 고르기
  const POW = '가루일 때의 분류입니다. 판이나 봉처럼 굳은 물건에는 맞지 않습니다.', ls = $('#l-ls'), lq = $('#l-q'); let hits = [];
  const pick = (cas, src = 'ref') => {
    const s = find(cas).find(x => x.cas === cas); if (!s) return false; const z = Z.S[cas]; Object.assign(S, { t: s.ko, x: 'CAS ' + cas, p: [], src: z ? src : 'none', h: z ? tidy(z[0].split(' ')) : [], st: z ? STATE[z[1]] : S.st, note: z ? [z[2], z[3] ? POW : ''].filter(Boolean).join(' ') : '' });
    say.textContent = src === 'ex' ? '' : z ? `${s.ko}의 분류 ${S.h.length}가지를 넣었습니다.` : `${s.ko}: 참고할 분류가 없는 물질입니다. 제품의 MSDS 2번을 붙여 넣거나 분류를 직접 더하세요.`; hits = []; ls.hidden = true; lq.value = src === 'ex' ? '' : s.ko; draw(); return true;
  };
  lq.addEventListener('input', () => { hits = find(lq.value).slice(0, 8); ls.hidden = !lq.value.trim(); put(ls, hits.length ? hits.map(x => `<li><button type="button" data-c="${x.cas}"><b>${esc(x.ko)}</b><small>${esc(x.en ? x.en + ', ' : '')}${x.cas}${x.lab ? '' : '. 분류 자료 없음'}</small></button></li>`).join('') : '<li class="no">맞는 물질이 없습니다. MSDS를 붙여 넣으면 어떤 제품이든 만들 수 있습니다.</li>'); });
  lq.addEventListener('keydown', e => { if (e.key === 'Enter' && hits[0]) { e.preventDefault(); pick(hits[0].cas); } if (e.key === 'ArrowDown' && hits[0]) { e.preventDefault(); $('button', ls).focus(); } if (e.key === 'Escape') ls.hidden = true; });
  ls.addEventListener('keydown', e => { const B = $$('button', ls), i = B.indexOf(document.activeElement), to = e.key === 'ArrowDown' ? B[i + 1] : e.key === 'ArrowUp' ? B[i - 1] || lq : null; if (to) { e.preventDefault(); to.focus(); } });
  // ---------- MSDS 붙여 넣기
  const paste = text => {
    if (!text.trim()) { say.textContent = ''; return; } const r = fromText(text, S.st);
    if (!r.keys.length) { say.textContent = 'H 코드나 분류 이름을 찾지 못했습니다. MSDS 2번의 ‘유해성·위험성 분류’와 ‘예방조치 문구를 포함한 경고표지 항목’이 함께 들어가게 복사해 주세요.'; return; }
    Object.assign(S, { src: 'msds', h: r.keys, p: r.p, st: r.st, note: '', t: r.t || (S.src === 'msds' ? S.t : ''), x: r.cas.length === 1 ? 'CAS ' + r.cas[0].cas : '', ...(r.maker ? { maker: r.maker } : {}), ...(r.addr ? { addr: r.addr } : {}), ...(r.tel ? { tel: r.tel } : {}) });
    say.textContent = [r.h.length ? `H 코드 ${r.h.length}개로 분류 ${r.keys.length}가지를 넣었습니다.` : `분류 이름 ${r.keys.length}가지를 읽었습니다.`, r.p.length ? `예방조치 문구는 글에 있는 P 코드 ${r.p.length}개를 씁니다.` : '예방조치 문구는 분류에 맞추어 골랐습니다.', r.t ? '' : '제품명은 찾지 못했으니 직접 적어 주세요.', '상태가 맞는지 확인하세요.'].filter(Boolean).join(' '); draw();
  };
  $('#l-m').addEventListener('input', e => paste(e.target.value));
  // ---------- 누르고 적기
  const own = () => { if (S.src !== 'msds') S.src = 'own'; S.p = []; S.note = ''; };
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.mode) { S.mode = d.mode; say.textContent = ''; draw(); $(d.mode === 'pick' ? '#l-q' : '#l-m').focus(); } else if (d.c) { pick(d.c); lq.focus(); ls.hidden = true; } else if (d.st0) { S.st = d.st0; draw(); }
    else if (d.rm) { S.h = S.h.filter(k => k !== d.rm); own(); draw(); $('#l-add').focus(); } else if (d.i) { S.start = +d.i; S.n = 0; drawSheet(); } else if ('pr' in d) print();
  });
  $('#l-add').addEventListener('change', e => { const k = e.target.value; e.target.value = ''; if (!catOf(k)) return; const was = S.h.length; S.h = tidy([...S.h, k]); say.textContent = S.h.includes(k) ? `${catName(k)}: 넣었습니다.` : `${catName(k)}: 더 센 분류가 이미 있어 넣지 않았습니다.`; if (S.h.length !== was || S.h.includes(k)) own(); draw(); });
  for (const [id, k] of FIELDS) $('#' + id).addEventListener('input', e => {
    const val = e.target.value; if (k === 'dx' || k === 'dy') S[k] = num(val, -20, 20, 0); else S[k] = val; if (k === 'vol') S.sheet = sheetFor(val); if (k === 'vol' || k === 'sheet') { S.start = 0; S.n = 0; draw(); } else if (k !== 'dx' && k !== 'dy') drawLabel(); keep();
  });
  $('#l-n').addEventListener('change', e => { const n = Math.round(num(e.target.value, 1, 240, 0)); S.n = n; drawSheet(); }); $('#l-code').addEventListener('change', e => { S.code = e.target.checked; keep(); drawLabel(); }); $('#l-ol').addEventListener('change', e => { S.ol = e.target.checked; });
  // ---------- 인쇄. 표지가 모두 같으니 첫 장에서 잰 글자 크기를 나머지에 옮긴다
  const fill = () => {
    put(box, labelPages([{ it: item(), n: count(), extra: S.x }], X, { sheet: S.sheet, start: S.start, code: S.code, dx: S.dx, dy: S.dy, short: short(), line: 1 }).join('')); box.classList.toggle('ol', S.ol); const L = [...box.querySelectorAll('.lb')], a = L[0]; if (!a) return; fit(a);
    for (const b of L.slice(1)) { b.style.setProperty('--fs', a.style.getPropertyValue('--fs')); b.classList.toggle('over', a.classList.contains('over')); for (const c of ['.lb-c.all', '.lb-c.six']) { const x = a.querySelector(c), y = b.querySelector(c); if (x && y) y.hidden = x.hidden; } }
  };
  addEventListener('beforeprint', fill); addEventListener('afterprint', () => box.replaceChildren()); addEventListener('resize', scale); document.fonts?.ready.then(() => drawLabel());
  const hash = () => { const m = /^#c=(\d{2,7}-\d{2}-\d)$/.exec(location.hash); return m ? pick(m[1]) : false; }; addEventListener('hashchange', hash); if (!hash()) pick('67-64-1', 'ex'); window.__lab = { S, draw, pick, paste, fill, box, how: () => how };
})();

return { sheetFor, fromText };
})();
})();
