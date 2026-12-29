// 모든 쪽이 함께 쓰는 작은 동작. 밖으로 보내는 것은 없다
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];

  // 조문 번호를 누르면 원문을 펼친다
  const openLaw = () => { const id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id); if (el && el.tagName === 'DETAILS') { el.open = true; el.scrollIntoView({ block: 'start' }); } };
  addEventListener('hashchange', openLaw); openLaw();
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && a.getAttribute('href') === location.hash) openLaw(); });

  // 작업 쪽: 표지를 누르면 그 종류의 줄만 또렷하게
  const picks = $$('[data-pick]'), rows = $$('.risk tbody tr');
  for (const b of picks) { b.setAttribute('role', 'button'); b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', e => { e.preventDefault(); const on = b.getAttribute('aria-pressed') !== 'true', t = b.dataset.pick; for (const x of picks) x.setAttribute('aria-pressed', String(on && x === b)); for (const r of rows) r.classList.toggle('off', on && r.dataset.t !== t); if (on) { const f = rows.find(r => r.dataset.t === t), y = f.getBoundingClientRect(); if (y.top < 0 || y.top > innerHeight - 160) f.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }); b.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); b.click(); } }); }
  for (const b of $$('[data-print]')) b.addEventListener('click', () => print());

  // 예시 글 복사. 클립보드를 쓸 수 없으면 글을 골라 두어 직접 복사하게 한다
  for (const b of $$('[data-copy]')) b.addEventListener('click', async () => {
    const el = document.getElementById(b.dataset.copy), hid = !!el.content, text = (el.content || el).textContent, say = $('.cs', b.parentNode); let ok = true;
    try { await navigator.clipboard.writeText(text); } catch { if (hid) { const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); b.focus(); } else { const r = document.createRange(), s = getSelection(); r.selectNodeContents(el); s.removeAllRanges(); s.addRange(r); try { ok = document.execCommand('copy'); } catch { ok = false; } } }
    say.textContent = ok ? '복사했습니다' : hid ? '복사하지 못했습니다. PDF 4쪽에 같은 글이 있습니다' : '글을 골라 두었습니다. Ctrl+C를 누르세요'; clearTimeout(b.t); b.t = setTimeout(() => { say.textContent = ''; }, 4000);
  });

  // 첫 화면: 이름으로 찾기와 위험 종류로 고르기
  const q = $('#q'), box = $('#works'); if (q && box) {
    const items = $$('li[data-k]', box).map(li => ({ li, k: li.dataset.k, t: Object.fromEntries(li.dataset.t.split('|').map(x => x.split(':'))), small: $('small', li), was: $('small', li).textContent })), groups = $$('.grp', box), kinds = $$('[data-kind]'), msg = $('#qn'); let kind = '';
    const flat = s => s.toLowerCase().replace(/[\s·ㆍ()/,]/g, '');
    const draw = () => {
      const words = q.value.split(/[\s,]+/).map(flat).filter(Boolean); let n = 0;
      for (const x of items) { const ok = words.every(w => x.k.includes(w)) && (!kind || x.t[kind]); x.li.hidden = !ok; if (ok) n++; x.small.textContent = kind && ok ? `${kind} 위험 ${x.t[kind]}개` : x.was; }
      for (const g of groups) g.hidden = !$$('li', g).some(li => !li.hidden);
      msg.textContent = !words.length && !kind ? '' : n ? `${q.dataset.unit || '작업'} ${n}${q.dataset.cnt || '종'}${kind ? `, ${kind} 위험이 있는 작업만` : ''}` : q.dataset.unit ? `맞는 ${q.dataset.unit}가 없습니다. 낱말을 줄여 보세요.` : '맞는 작업이 없습니다. 낱말을 줄이거나 위험 종류를 풀어 보세요.';
    };
    q.addEventListener('input', draw); for (const b of kinds) b.addEventListener('click', () => { kind = kind === b.dataset.kind ? '' : b.dataset.kind; for (const x of kinds) x.setAttribute('aria-pressed', String(x.dataset.kind === kind)); draw(); }); if (q.value) draw();
  }
})();
