// 조문 사전의 동작: 숫자 가리기, 글 복사, 찾기. 밖으로 보내는 것은 없다
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], main = $('#main');

  // 숫자 가리기: 원문과 숫자판의 숫자를 노란 칸으로 덮고, 누른 것만 보여 준다
  const hide = $('[data-hide]'), text = $('#ot'); if (hide && text) {
    const nums = [...$$('.jn', text), ...$$('.jo-n ul:not(.pn) b')]; hide.hidden = false;
    const set = (n, on) => { n.classList.toggle('jo-on', on); if (!main.classList.contains('hid')) { n.removeAttribute('role'); n.removeAttribute('tabindex'); n.removeAttribute('aria-label'); return; } n.setAttribute('role', 'button'); n.tabIndex = 0; if (on) n.removeAttribute('aria-label'); else n.setAttribute('aria-label', '가린 숫자, 누르면 보입니다'); };
    hide.addEventListener('click', () => { const on = !main.classList.contains('hid'); main.classList.toggle('hid', on); hide.setAttribute('aria-pressed', String(on)); hide.textContent = on ? '숫자 모두 보기' : '숫자 가리기'; for (const n of nums) set(n, false); });
    const flip = e => { const n = main.classList.contains('hid') && e.target.closest('.jn, .jo-n ul:not(.pn) b'); if (!n) return; e.preventDefault(); set(n, !n.classList.contains('jo-on')); };
    main.addEventListener('click', flip); main.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.jn, .jo-n b')) flip(e); });
  }

  // 글 복사: 화면의 조문을 번호와 함께 옮긴다
  const cp = $('[data-text]'); if (cp && text) {
    cp.hidden = false; const say = $('.cs', cp.parentNode);
    const val = c => { const n = c.cloneNode(true); for (const x of $$('.jo-gp, li:not(:last-child), ul:not(:last-child)', n)) x.append(x.tagName === 'SPAN' && !x.nextElementSibling?.matches('.jo-gp') ? ' ' : ' / '); return n.textContent.replace(/\s+/g, ' ').trim(); }, rows = [text.dataset.name]; for (const e of text.children) { if (e.tagName === 'P') { const c = $('span', e).cloneNode(true); for (const s of $$('small', c)) s.remove(); rows.push('  '.repeat(e.className.match(/d(\d)/)[1] - 1) + [$('i', e)?.textContent, c.textContent.trim()].filter(Boolean).join(' ')); } else if (e.tagName === 'TABLE') for (const r of $$('tr', e)) rows.push([...(r.classList.contains('jo-co') ? [''] : []), ...[...r.children].map(c => (c.classList.contains('jo-rp') ? '' : val(c)))].join('\t')); }
    cp.addEventListener('click', async () => { const t = rows.join('\n'); let ok = true; try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); cp.focus(); } say.textContent = ok ? '복사했습니다' : '복사하지 못했습니다. 글을 끌어서 골라 주세요'; clearTimeout(cp.t); cp.t = setTimeout(() => { say.textContent = ''; }, 4000); });
  }

  // 찾기. 조 번호로 보이면 번호로, 아니면 낱말로 찾는다. 「90cm」, 「16시간」의 숫자는 번호로 보지 않는다
  const flat = s => s.toLowerCase().replace(/[\s·ㆍ,()「」]/g, ''), NO = /제?\s*(\d+)\s*(?:조\s*(?:의\s*(\d+))?|의\s*(\d+)|-(\d+))?(?=\s|$|제|[①-⑳])/;
  const UNIT = /(\d)\s+(?=(?:mm|cm|km|m|kg|g|t|톤|도|%|퍼센트|럭스|시간|분|초|일|개월|년|명|회|배|볼트|v|kw|kv|db|미터|센티|밀리|킬로|만원|원|억|ppm)(?![a-z]))/gi;
  const parse = v => { let b = ''; const s = v.trim().replace(UNIT, '$1').replace(/별표\s*제?\s*(\d+)\s*(?:의\s*(\d+))?\s*호?/, (_, x, y) => { b = `별표${x}${y ? '의' + y : ''}.`; return ' '; }), m = b ? null : s.match(NO), x = m && (m[2] || m[3] || m[4]); return { b, no: m ? m[1] + (x ? '-' + x : '') : '', law: /시행\s*규칙/.test(s) ? 'reg' : /시행령|영\s*제?\s*\d/.test(s) ? 'decree' : /규칙|기준에/.test(s) ? 'rule' : /산안법|안전보건법|(^|\s)법/.test(s) ? 'act' : '', w: [...(m ? s.replace(m[0], ' ') : s).split(/[\s,]+/).map(flat), b].filter(Boolean) }; };
  const q = $('#jq'), res = $('#jr'), msg = $('#jm');
  if (q && res && window.JOMUN) {
    const D = window.JOMUN.map(([s, no, t, k, w]) => ({ s, no, t, k, u: !k, a: flat(t), b: flat(t + (k || '') + (w || '')) })), TB = (window.PYO || []).map(([u, s, no, h, k, w]) => ({ u, s, no, h, k, a: flat(h), b: flat(h + k + w) })), FILE = { rule: '산업안전보건기준에관한규칙', act: '산업안전보건법', reg: '산업안전보건법시행규칙', decree: '산업안전보건법시행령' }, LAW = { rule: '안전보건규칙', act: '산업안전보건법', reg: '시행규칙', decree: '시행령', license: '취업제한규칙' }, skip = new Set(['산업안전보건법', '산안법', '법', '안전보건규칙', '규칙', '시행규칙', '시행령', '산업안전보건기준에관한규칙', '산업안전보건기준에', '기준에', '관한', '산업안전보건법시행규칙', '산업안전보건법시행령', '안전보건기준']); let cur = -1;
    const row = (u, x, y) => { const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'); a.href = u; b.textContent = x; s.textContent = y; a.append(b, s); li.append(a); return li; };
    const draw = () => {
      const P = parse(q.value), W = P.w.filter(x => !skip.has(x)), mine = d => !P.law || d.s === P.law, of = (d, w) => (d.a.startsWith(w) ? 3 : d.a.includes(w) ? 2 : d.b.includes(w) ? 1 : 0), best = A => A.map(d => [d, W.reduce((n, w) => n + of(d, w) + (of(d, w) ? 6 : 0), 0) + (d.u ? 0 : 2)]).sort((x, y) => y[1] - x[1]).map(x => x[0]); let L = [], some = false, list = ''; cur = -1;
      if (P.no) { const N = D.filter(d => d.no === P.no || d.no.startsWith(P.no + '-')); L = N.filter(mine); if (!L.length || P.law === 'act') L = [...L, ...N.filter(d => !mine(d))]; } else if (!W.length && P.law) { list = P.law; L = D.filter(d => mine(d) && !d.u); }
      // 낱말은 모두 맞는 것, 법령을 가리지 않고 모두 맞는 것, 일부만 맞는 것 차례로 찾는다
      if (W.length) { const all = d => W.every(w => of(d, w)), F = L.length ? [L.filter(all)] : [D.filter(d => mine(d) && all(d)), D.filter(all), D.filter(d => W.some(w => of(d, w)))], k = F.findIndex(x => x.length); if (k >= 0) { L = best(F[k]); some = k === 2; } }
      // 벌칙을 찾는 말이면 벌칙을 모은 두 쪽을 맨 위에 둔다
      const PN = /과태료|벌금|벌칙|징역|처벌/.test(q.value) || P.b === '별표35.' ? [[`${res.dataset.root}penalty/`, '산업안전보건법 벌칙 정리', '징역, 벌금, 과태료를 조문별로'], [`${res.dataset.root}../duty/fine/`, '과태료 금액표', '시행령 별표 35의 1차, 2차, 3차 금액']] : [];
      // 별표: 번호를 적었으면 그 번호의 별표를, 낱말이면 모두 맞는 별표를 조문보다 앞에 둔다
      const TW = W.filter(w => w !== P.b), num = TB.filter(d => `별표${d.no}.` === P.b), fit = d => TW.every(w => d.b.includes(w)), hit = d => TW.filter(w => d.a.includes(w)).length, BT = (P.b ? (A => (A.length ? A : num.filter(fit)))(num.filter(d => (!P.law || d.s === P.law) && fit(d))) : TW.length && !P.no ? TB.filter(d => (!P.law || d.s === P.law) && fit(d)).sort((x, y) => hit(y) - hit(x)).slice(0, 4) : []);
      const none = !q.value.trim(); res.hidden = none || !(L.length || PN.length || BT.length); msg.textContent = none || ((PN.length || BT.length) && !L.length) ? (BT.length && !none ? `별표 ${BT.length}개` : '') : L.length ? `${BT.length ? `별표 ${BT.length}개, ` : ''}${some ? '모두 맞는 조문은 없습니다. 일부만 맞는 ' : list ? '풀이가 있는 ' : P.b ? `${P.b.slice(0, 2)} ${P.b.slice(2, -1)}${/[013678]$/.test(P.b.slice(0, -1)) ? '을' : '를'} 가리키는 ` : ''}조문 ${L.length}개${L.length > 30 ? ' 가운데 30개' : ''}` : '맞는 조문이 없습니다. 조 번호나 낱말 하나로 찾아보세요.';
      res.replaceChildren(...PN.map(x => row(...x)), ...BT.map(d => row(res.dataset.root + d.u, `${LAW[d.s]} 별표 ${d.no}`, d.k ? `${d.h}, ${d.k}` : d.h)), ...(list ? [[`${res.dataset.root}${list}/`, `${LAW[list]} 조문 목록`, '장과 절로 나누어 전체 보기']] : []).concat(L.slice(0, 30)).map(d => { if (Array.isArray(d)) return row(...d); const jo = `제${d.no.split('-')[0]}조${d.no.includes('-') ? '의' + d.no.split('-')[1] : ''}`; return row(d.u ? `https://www.law.go.kr/법령/${FILE[d.s]}/${jo}` : `${res.dataset.root}${d.s}/${d.no}/`, `${LAW[d.s]} ${jo}`, d.u ? `${d.t} (법제처 원문)` : `${d.t}, ${d.k}`); }));
    };
    q.addEventListener('input', draw); q.addEventListener('keydown', e => { const L = [...res.children]; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!L.length) return; e.preventDefault(); cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + L.length) % L.length; L.forEach((x, i) => x.classList.toggle('cur', i === cur)); L[cur].scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter' && L.length) { e.preventDefault(); $('a', L[Math.max(0, cur)]).click(); } }); if (q.value) draw();
  }

  // 목록 쪽과 숫자표에서 줄 거르기
  const f = $('#jf'), box = $('#jl'); if (f && box) {
    const rows = $$('[data-k]', box).map(e => ({ e, k: flat(e.dataset.k + ' ' + e.textContent), n: e.dataset.n || '' })), sec = $$('[data-g]', box), n = $('#jc');
    const run = () => { const P = parse(f.value), W = P.w; let c = 0; for (const r of rows) { const ok = !f.value.trim() || ((!P.no || r.n === P.no || r.n.startsWith(P.no + '-')) && W.every(w => r.k.includes(w))); r.e.hidden = !ok; if (ok) c++; } for (const s of [...sec].reverse()) s.hidden = !$$('[data-k]', s).some(e => !e.hidden); n.textContent = !f.value.trim() ? '' : c ? `${c}${f.dataset.unit}` : '맞는 것이 없습니다. 낱말을 줄여 보세요.'; };
    f.addEventListener('input', run); if (f.value) run();
  }
})();
