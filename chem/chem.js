// /chem/ 쪽들의 동작: 표에서 찾기, 물질 찾기, 계산기. 밖으로 보내는 것은 없다
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const flat = s => String(s).normalize('NFKC').toLowerCase().replace(/[\s\-‐-―·ㆍ.()[\]/,'"]/g, '');
  const h = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const el = (t, x = '', c = '') => { const e = document.createElement(t); if (c) e.className = c; if (x !== '') e.textContent = x; return e; };
  const words = v => v.split(/[\s,]+/).map(flat).filter(Boolean), CHEM = window.CHEM;

  // ---------- 목록 표: 열두 줄만 보이다가 단추나 찾기로 펼친다. 인쇄하면 모두 나온다
  const q = $('#lq'), tb = q && document.getElementById(q.dataset.for); if (tb) {
    const rows = $$('tbody tr:not(.gr)', tb).map(r => ({ r, k: flat(r.textContent + ' ' + (r.dataset.k || '')) })), bodies = $$('tbody', tb), msg = $('#ln'), unit = q.dataset.unit, more = el('button', `${rows.length}${unit} 모두 보기`, 'btn w'), box = el('p', '', 'mo'); let open = rows.length < 25;
    more.type = 'button'; box.append(more); tb.after(box); 
    const draw = () => {
      const W = words(q.value); let n = 0; rows.forEach((x, i) => { const ok = W.length ? W.every(w => x.k.includes(w)) : open || i < 12; x.r.classList.toggle('x', !ok); if (ok) n++; });
      for (const b of bodies) b.classList.toggle('x', !$$('tr:not(.gr)', b).some(r => !r.classList.contains('x'))); box.hidden = open || W.length > 0; tb.classList.toggle('none', !n); tb.classList.toggle('cut', !W.length && !open);
      if (!W.length) msg.textContent = ''; else if (n) msg.textContent = `${n}${unit}을 찾았습니다.`; else { const a = el('a', '화학물질 찾기'); a.href = '../#q=' + encodeURIComponent(q.value.trim()); msg.replaceChildren('이 표에 없는 이름입니다. 화합물은 납, 망간 같은 금속 이름으로 적혀 있습니다. 번호는 ', a, '에서도 볼 수 있습니다.'); }
    };
    q.addEventListener('input', draw); more.addEventListener('click', () => { open = true; draw(); rows[12]?.r.querySelector('a')?.focus({ preventScroll: true }); }); draw();
  }

  // ---------- 물질과 제품 종류 찾기
  const S = CHEM ? CHEM.S.map(([cas, ko, en, al, e, x, c, o, mw, slug, lab]) => ({ cas, ko, en, e, x, c, o, mw, slug, lab, d: cas.replace(/-/g, ''), f: flat(ko), N: [ko, en, ...al.split('|')].map(flat).filter(Boolean) })) : [];
  /** 이름이나 번호로 찾는다. 똑같은 이름, 그 말로 시작하는 이름, 그 말이 든 이름 차례 */
  const find = v => {
    const f = flat(v); if (!f) return []; const num = /^\d{3,}$/.test(f), W = words(v), sc = x => num ? (x.d === f ? 0 : x.d.startsWith(f) ? 1 : 9) : x.f === f ? 0 : x.N.includes(f) ? 1 : f.length < 2 ? 9 : x.f.startsWith(f) ? 2 : x.N.some(n => n.startsWith(f)) ? 3 : x.N.some(n => n.includes(f)) ? 4 : W.length > 1 && W.every(w => x.N.some(n => n.includes(w))) ? 5 : 9;
    return S.map(x => ({ x, s: sc(x) })).filter(r => r.s < 9).sort((a, b) => a.s - b.s || !!b.x.slug - !!a.x.slug || a.x.ko.length - b.x.ko.length || (a.x.ko < b.x.ko ? -1 : 1)).map(r => r.x);
  };
  const cq = $('#cq'), cr = $('#cr'), cn = $('#cn'); if (cq && CHEM) {
    const T = CHEM.T, K = CHEM.K.map(([slug, n, kw]) => ({ slug, n, k: [n, ...kw.split('|')].map(flat) })), MAX = 20;
    const row = x => `<tr><th scope="row">${x.slug ? `<a href="${x.slug}/">${h(x.ko)}</a>` : h(x.ko)}${x.en ? `<small>${h(x.en)}</small>` : ''}${x.lab ? `<small><a href="label/#c=${x.cas}">경고표지 만들기</a></small>` : ''}</th><td><span>${x.cas}</span></td><td>${T[x.e]}</td><td>${T[x.x]}</td><td>${T[x.c]}</td><td>${T[x.o]}</td></tr>`;
    const draw = () => {
      const v = cq.value.trim(), f = flat(v), L = find(v), P = f.length > 1 || /[가-힣]/.test(f) ? K.filter(k => k.k.some(n => n.includes(f) || f.length > 2 && f.includes(n) && n.length > 1)).slice(0, 6) : [];
      cr.hidden = !L.length && !P.length; if (!f) { cn.textContent = ''; cr.hidden = true; return; }
      cn.textContent = L.length || P.length ? [P.length && `제품 종류 ${P.length}가지`, L.length && `물질 ${L.length}종`].filter(Boolean).join(', ') + (L.length > MAX ? `. 먼저 ${MAX}종만 보입니다.` : '') : `맞는 이름이 없습니다. 이 자료에 든 물질은 ${S.length}종입니다. MSDS 3번의 CAS 번호로도 찾아보세요.`;
      cr.innerHTML = (P.length ? `<p class="kr"><b>제품 종류</b>${P.map(k => `<a href="${k.slug}/">${h(k.n)}</a>`).join('')}</p>` : '') + (L.length ? `<table class="lt res"><thead><tr><th scope="col">물질</th><th scope="col">CAS 번호</th><th scope="col">작업환경측정</th><th scope="col">특수건강진단</th><th scope="col">관리대상</th><th scope="col">노출기준</th></tr></thead><tbody>${L.slice(0, MAX).map(row).join('')}</tbody></table>` : '');
    };
    const hash = () => { const m = /^#q=(.+)/.exec(location.hash); if (m) { try { cq.value = decodeURIComponent(m[1]); } catch { return; } draw(); cq.focus(); } };
    cq.addEventListener('input', draw); addEventListener('hashchange', hash); hash(); if (cq.value) draw();
  }

  // ---------- 계산기
  const num = v => { const s = String(v).replace(/[,\s]/g, ''); return s === '' ? null : Number(s); }, sig = (n, d = 3) => { if (!n) return '0'; const p = Math.max(0, d - 1 - Math.floor(Math.log10(Math.abs(n)))); return Number(n.toFixed(Math.min(p, 6))).toLocaleString('en-US', { maximumFractionDigits: 6 }); }, r1 = n => sig(n, 4);
  const table = (head, R) => { const t = el('table', '', 'tb'), a = t.createTHead().insertRow(), b = t.createTBody(), w = el('div', '', 'tw'); for (const x of head) { const c = el('th', x); c.scope = 'col'; a.append(c); } for (const r of R) { const tr = b.insertRow(); r.forEach((x, i) => { const c = el(i ? 'td' : 'th', x); if (!i) c.scope = 'row'; tr.append(c); }); } w.append(t); return w; };
  const note = s => el('p', s, 'note'), big = s => el('p', s, 'big');
  const wire = (kind, f) => { const box = $(`[data-cc="${kind}"]`); if (!box) return; const out = $('output', box), first = [...out.childNodes], run = e => out.replaceChildren(...(f(box, e?.target) || first)); for (const i of $$('input, select', box)) i.addEventListener('input', run); run(); };
  const V = (box, id) => num($('#' + id, box).value), bad = [note('0보다 큰 숫자로 적어 주세요.')];
  /** 허용소비량: 4m 위와 150㎥ 넘는 부피는 빼고 15로 나눈다(안전보건규칙 제421조) */
  const cons = (a, height) => { const vol = a * Math.min(height, 4), use = Math.min(vol, 150); return { vol, use, g: use / 15 }; };
  wire('cons', box => {
    const a = V(box, 'ca'), t = V(box, 'ch'), u = V(box, 'cu'); if (a === null || t === null) return; if (!(a > 0 && t > 0) || u !== null && !(u >= 0)) return bad; const r = cons(a, t), R = [['바닥 넓이 × 높이', `${r1(a)}㎡ × ${r1(Math.min(t, 4))}m = ${r1(r.vol)}㎥${t > 4 ? ' (4m가 넘는 높이는 뺌)' : ''}`], ['셈에 쓰는 부피', `${r1(r.use)}㎥${r.vol > 150 ? ' (150㎥까지만 봄)' : ''}`], ['허용소비량', `${r1(r.use)} ÷ 15 = 한 시간에 ${r1(r.g)}g`]];
    const over = u !== null && u > r.g; return [big(u === null ? `허용소비량은 한 시간에 ${r1(r.g)}g입니다.` : `한 시간에 ${r1(u)}g은 허용소비량 ${r1(r.g)}g${over ? '을 넘습니다.' : ' 이하입니다.'}`), table(['항목', '값'], R), note(u === null ? '한 시간에 쓰는 양도 적으면 넘는지 견주어 줍니다.' : over ? '빠지지 않습니다. 관리대상 유해물질의 설비, 게시 규정과 작업환경측정을 그대로 지킵니다.' : '특별관리물질이 아니고, 지하실이나 탱크 안처럼 환기가 나쁜 곳이 아니면 빠질 수 있습니다. 한 시간에 쓰는 양과 넓이를 적은 근거를 남겨 두세요.')];
  });
  const toMg = (ppm, mw) => ppm * mw / 24.45, toPpm = (mg, mw) => mg * 24.45 / mw; let last = 'pp';
  const pn = $('#pn'); if (pn && CHEM) { pn.addEventListener('focus', () => { if ($('#pl')) return; const d = el('datalist'); d.id = 'pl'; for (const x of S) if (x.mw) { const o = el('option'); o.value = x.ko; o.label = x.cas; d.append(o); } pn.after(d); }, { once: true }); }
  wire('ppm', (box, t) => {
    const [name, W, P, M] = ['pn', 'pw', 'pp', 'pm'].map(i => $('#' + i, box)); let hit = null; if (t === P || t === M) last = t.id;
    if (name.value.trim()) { hit = find(name.value)[0]; if (hit && !(hit.f === flat(name.value) || hit.N.includes(flat(name.value)) || hit.d === flat(name.value))) hit = null; if (hit?.mw && t !== W) W.value = hit.mw; }
    const w = num(W.value), src = last === 'pm' ? M : P, dst = last === 'pm' ? P : M, v = num(src.value); if (w === null || v === null) { if (t === src || t === W) dst.value = ''; return hit && !hit.mw ? [note(`${hit.ko}: 분자량을 하나로 정할 수 없는 물질입니다. MSDS 9번에 적힌 값을 넣어 보세요.`)] : hit ? [el('div')].map(d => { d.innerHTML = `<p class="note">${h(hit.ko)}(${hit.cas})의 노출기준</p><p class="oc">${CHEM.T[hit.o]}</p>`; return d; }) : undefined; }
    if (!(w > 0 && v >= 0)) return bad; const x = last === 'pm' ? toPpm(v, w) : toMg(v, w); dst.value = Number(sig(x, 4).replace(/,/g, ''));
    const out = [big(last === 'pm' ? `${r1(v)} ㎎/㎥ = ${sig(x)} ppm` : `${r1(v)} ppm = ${sig(x)} ㎎/㎥`), note(last === 'pm' ? `${r1(v)} × 24.45 ÷ ${w}` : `${r1(v)} × ${w} ÷ 24.45`)]; if (hit) { const d = el('div'); d.innerHTML = `<p class="note">${h(hit.ko)}(${hit.cas})의 노출기준</p><p class="oc">${CHEM.T[hit.o]}</p>`; out.push(d); } return out;
  });
  const mix = L => L.reduce((s, [c, t]) => s + c / t, 0);
  wire('mix', box => {
    const L = [1, 2, 3].map(i => [V(box, 'm' + i), V(box, 't' + i)]).filter(([c, t]) => c !== null && t !== null); if (!L.length) return; if (L.some(([c, t]) => !(c >= 0 && t > 0))) return bad; const s = mix(L), k = L.map(([c, t]) => `${r1(c)}/${r1(t)}`).join(' + ');
    return [big(`${k} = ${sig(s)}`), note(s > 1 ? '1을 넘어 노출기준을 넘은 것으로 봅니다. 설비와 작업 방법을 고치고 다시 측정합니다.' : `1을 넘지 않습니다.${L.length < 2 ? ' 다른 물질도 함께 쓰면 이어서 적으세요.' : ''}`)];
  });
  window.__chem = { flat, find, cons, toMg, toPpm, mix };
})();
