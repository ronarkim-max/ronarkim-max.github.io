'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  /* 빨간 시트. inside 면 상자 안에서만 움직인다 */
  function sheet(box, inside) {
    const g = $('.grip', box); let y = inside ? parseFloat(box.dataset.y || 118) : innerHeight * .5; if (inside && box.dataset.y === 'line') { const r = document.createRange(); r.selectNodeContents(document.createTreeWalker($('.law', box), 4).nextNode()); y = Math.round(r.getClientRects()[0].bottom - box.getBoundingClientRect().top) + 5; } // 첫 줄만 보이게
    const max = () => (inside ? box.clientHeight : innerHeight) - 14, min = () => (inside ? 14 : ($('.tools', box)?.getBoundingClientRect().bottom || 60) + 10);
    const put = v => { y = Math.min(max(), Math.max(min(), v)); box.style.setProperty('--y', y + 'px'); g.setAttribute('aria-valuenow', Math.round(100 - y / max() * 100)); };
    put(y); g.onpointerdown = e => { g.setPointerCapture(e.pointerId); const s = e.clientY - y; g.onpointermove = m => put(m.clientY - s); g.onpointerup = g.onpointercancel = () => { g.onpointermove = null; }; e.preventDefault(); };
    g.onkeydown = e => { const d = { ArrowDown: 24, ArrowUp: -24, PageDown: 120, PageUp: -120 }[e.key]; if (d) { put(y + d); e.preventDefault(); } };
  }
  $$('.stage').forEach(b => sheet(b, true));
  /* 조문 읽는 방법 */
  const sec = $('.laws'); if (sec) {
    const A = $$('em.a, td.a', sec), bt = $$('.tools button', sec);
    const mode = m => { sec.dataset.m = m; bt.forEach(b => b.setAttribute('aria-checked', b.dataset.m === m)); A.forEach(a => { a.classList.remove('on'); if (m === 'blank') { a.tabIndex = 0; a.setAttribute('role', 'button'); a.setAttribute('aria-label', '빈칸. 누르면 답이 보입니다'); } else { a.removeAttribute('tabindex'); a.removeAttribute('role'); a.removeAttribute('aria-label'); } }); if (m === 'sheet') sheet(sec, false); };
    bt.forEach(b => { b.onclick = () => mode(b.dataset.m); });
    const flip = a => { a.classList.toggle('on'); a.setAttribute('aria-label', a.classList.contains('on') ? a.textContent : '빈칸. 누르면 답이 보입니다'); };
    sec.addEventListener('click', e => { const a = e.target.closest('em.a, td.a'); if (a && sec.dataset.m === 'blank') flip(a); });
    sec.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && sec.dataset.m === 'blank' && e.target.matches('em.a, td.a')) { flip(e.target); e.preventDefault(); } });
  }
  /* 문제 */
  const Q = $$('.q'), pick = Q.filter(q => +q.dataset.a >= 0), out = $('#score'); let done = 0, ok = 0;
  pick.forEach(q => { const an = +q.dataset.a, B = $$('.ops button', q); B.forEach((b, i) => { b.onclick = () => { B.forEach((z, j) => { z.disabled = true; z.classList.add(j === an ? 'right' : z === b ? 'miss' : 'off'); }); done++; if (i === an) ok++; $('details', q).open = true; $('.an', q).textContent = i === an ? '맞았습니다' : $('.an', q).textContent.replace(/^/, '틀렸습니다. '); if (out) out.textContent = done === pick.length ? `고르는 문제 ${pick.length}개 중 ${ok}개를 맞혔습니다` : `${done}개 풀고 ${ok}개 맞음`; }; }); });
})();
