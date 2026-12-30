// 모음 쪽에서 낱말로 거른다. 띄어쓰기는 보지 않는다. 세는 말과 없을 때의 말은 #tn 의 data-n, data-no 에 있다
(() => {
  const q = document.getElementById('tq'), n = document.getElementById('tn'); if (!q) return;
  const sets = [...document.querySelectorAll('.tool-set')].map(e => ({ e, li: [...e.querySelectorAll('li')], name: e.querySelector('h2').textContent.replace(/\s+/g, ''), d: e.querySelector('details') }));
  const run = () => {
    const w = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean), one = w.join(''); let all = 0;
    for (const s of sets) {
      let c = 0, deep = 0; const whole = one && s.name.includes(one);
      for (const l of s.li) { const k = l.dataset.k, ok = !one || whole || k.includes(one) || w.every(x => k.includes(x)); l.hidden = !ok; if (ok) { c++; if (s.d && s.d.contains(l)) deep++; } }
      s.e.hidden = !c; if (s.d) { s.d.hidden = !deep; s.d.open = !!one && !!deep && !whole; } all += c;
    }
    n.textContent = one ? (all ? `${n.dataset.n} ${all}개` : n.dataset.no) : '';
  };
  q.addEventListener('input', run); if (q.value) run();
})();
