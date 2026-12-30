// 컴활 함수 연습: 수식 계산기와 채점. src/ 에서 node build.mjs 로 만든다
(() => {
'use strict';
const { book, parse, shift, colName, colNum, XErr, text } = (() => {
class XErr { constructor(e) { this.e = e; } toString() { return this.e; } }
const err = e => { throw new XErr(e); };
const colNum = s => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0), colName = n => { let s = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
const D0 = Date.UTC(1899, 11, 30); const ser = (y, m, d) => { const n = Math.round((Date.UTC(y, m - 1, d) - D0) / 864e5); return n < 61 ? n - 1 : n; }, ymd = n => { n = Math.floor(n); if (n === 0) return [1900, 1, 0]; if (n === 60) return [1900, 2, 29]; /* 엑셀은 1900년 2월 29일이 있다고 본다 */ const t = new Date(D0 + (n < 60 ? n + 1 : n) * 864e5); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
const LAST = 2958465; // 9999-12-31
const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(), iso = n => ymd(n).map((v, i) => String(v).padStart(i ? 2 : 4, '0')).join('-');
const REF = /"(?:[^"]|"")*"|(^|[^A-Za-z0-9_.가-힣$])(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\w(.가-힣])/g;
const shift = (f, dr, dc, all) => f.replace(REF, (t, p, a, c, b, r) => { if (c === undefined) return t; const C = a && !all ? colNum(c) : colNum(c) + dc, R = b && !all ? +r : +r + dr; return C < 1 || R < 1 ? p + '#REF!' : p + a + colName(C) + b + R; });

function parse(src) {
  const rx = /\s*(?:("(?:[^"]|"")*")|(\d+(?:\.\d+)?(?:E[+-]?\d+)?)|(#[A-Z\/0]+[!?]?)|((?:'(?:[^']|'')+'|[A-Za-z가-힣_0-9]+)!)?(\$?[A-Z]{1,3}\$?\d+)(?![A-Za-z0-9(가-힣])|((?:'(?:[^']|'')+'|[A-Za-z가-힣_0-9]+)!)?(\$?[A-Z]{1,3}:\$?[A-Z]{1,3})(?![A-Za-z0-9(])|((?:_xlfn\.)?[A-Za-z][A-Za-z0-9.가-힣]*)(?=\()|(TRUE|FALSE)|(<=|>=|<>|[-+*/^&=<>(),:%{};]))/gy;
  const T = []; let m, end = 0; while ((m = rx.exec(src))) { T.push(m); end = rx.lastIndex; } if (src.slice(end).trim()) throw new Error('읽지 못한 수식 ' + src + ' @' + end);
  let i = 0; const op = () => T[i]?.[10], eat = o => { if (op() !== o) throw new Error(`${o} 가 있어야 함: ${src}`); i++; }, bin = (sub, ops) => () => { let a = sub(); while (ops.includes(op())) { const o = op(); i++; a = { o, a, b: sub() }; } return a; };
  const sn = s => s ? s.slice(0, -1).replace(/^'|'$/g, '').replace(/''/g, "'") : '', cell = s => { const k = /\$?([A-Z]+)\$?(\d+)/.exec(s); return [+k[2], colNum(k[1])]; };
  const atom = () => {
    const t = T[i++]; if (!t) throw new Error('수식이 끊김 ' + src); if (t[1]) return { v: t[1].slice(1, -1).replace(/""/g, '"') }; if (t[2]) return { v: +t[2] }; if (t[3]) return { x: t[3] }; if (t[9]) return { v: t[9] === 'TRUE' };
    if (t[5]) { const [r, c] = cell(t[5]); let r2 = r, c2 = c; if (op() === ':') { i++; [r2, c2] = cell(T[i++][5]); } return { ref: [sn(t[4]), Math.min(r, r2), Math.min(c, c2), Math.max(r, r2), Math.max(c, c2)] }; }
    if (t[7]) { const [a, b] = t[7].replace(/\$/g, '').split(':'); return { ref: [sn(t[6]), 1, colNum(a), 0, colNum(b)] }; }
    if (t[8]) { eat('('); const A = []; if (op() !== ')') for (;;) { A.push(op() === ',' || op() === ')' ? { v: null, omit: 1 } : expr()); if (op() !== ',') break; i++; } eat(')'); return { f: t[8].replace('_xlfn.', ''), A }; }
    const o = t[10]; if (o === '(') { const e = [expr()]; while (op() === ',') { i++; e.push(expr()); } eat(')'); return e.length > 1 ? { u: e } : e[0]; }
    if (o === '{') { const R = [[]]; for (;;) { const neg = op() === '-'; if (neg) i++; const k = T[i++], v = k[1] ? k[1].slice(1, -1) : k[2] ? +k[2] : k[9] === 'TRUE'; R.at(-1).push(neg ? -v : v); const s = T[i++][10]; if (s === '}') break; if (s === ';') R.push([]); } return { arr: R }; }
    if (o === '-') return { o: 'neg', a: post() }; if (o === '+') return post(); throw new Error(`${t[0]} 를 모름: ${src}`);
  };
  const post = () => { let a = atom(); while (op() === '%') { i++; a = { o: '%', a }; } return a; }, pow = bin(post, ['^']), mul = bin(pow, ['*', '/']), add = bin(mul, ['+', '-']), cat = bin(add, ['&']), expr = bin(cat, ['=', '<>', '<', '>', '<=', '>=']);
  const e = expr(); if (i < T.length) throw new Error('남은 글 ' + src); return e;
}
class Ref { constructor(s, r1, c1, r2, c2) { Object.assign(this, { s, r1, c1, r2, c2 }); } get one() { return this.r1 === this.r2 && this.c1 === this.c2; } }
const isA = Array.isArray;
const toNum = s => { const t = s.trim(); if (/^-?(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/.test(t)) return +t.replace(/,/g, ''); if (/^-?\d+(\.\d+)?%$/.test(t)) return +t.slice(0, -1) / 100; let m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(t); if (m) return ser(+m[1], +m[2], +m[3]); m = /^(\d{1,2}):(\d\d)(?::(\d\d))?$/.exec(t); if (m) return (+m[1] * 3600 + +m[2] * 60 + +(m[3] || 0)) / 86400; return NaN; };
const num = v => { if (v === null || v === undefined) return 0; if (typeof v === 'number') return v; if (typeof v === 'boolean') return +v; if (v instanceof XErr) throw v; const n = toNum(String(v)); if (Number.isNaN(n)) err('#VALUE!'); return n; };
const show = n => { if (!Number.isFinite(n)) err('#NUM!'); const s = String(+n.toPrecision(15)); return s; };
const str = v => { if (v === null || v === undefined) return ''; if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'; if (v instanceof XErr) throw v; return typeof v === 'number' ? show(v) : v; };
const truth = v => { if (v instanceof XErr) throw v; if (typeof v === 'string') { if (/^true$/i.test(v)) return true; if (/^false$/i.test(v)) return false; err('#VALUE!'); } return !!v; };
const dec = (x, n, how) => { if (n > 300) return x; const s = Math.abs(+x.toPrecision(15)), [m, e = 0] = String(s).split('e'); let v = Number(m + 'e' + (+e + n)); v = +v.toPrecision(15); v = how === 'r' ? Math.round(v) : how === 'u' ? Math.ceil(v) : Math.floor(v); const [m2, e2 = 0] = String(v).split('e'); return (Math.sign(x) * Number(m2 + 'e' + (+e2 - n))) || 0; };
const rank = v => typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2, zero = t => typeof t === 'number' ? 0 : typeof t === 'boolean' ? false : '';
const cmp = (x, y) => { if (x instanceof XErr) throw x; if (y instanceof XErr) throw y; if (x === null) x = zero(y); if (y === null) y = zero(x); if (typeof x === 'string') x = x.toLowerCase(); if (typeof y === 'string') y = y.toLowerCase(); return rank(x) - rank(y) || (x < y ? -1 : x > y ? 1 : 0); };
const wild = (p, all = true) => { let s = ''; for (let i = 0; i < p.length; i++) { const c = p[i]; if (c === '~' && i + 1 < p.length) { s += '\\' + p[++i]; } else s += c === '*' ? '[\\s\\S]*' : c === '?' ? '[\\s\\S]' : c.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'); } return new RegExp(all ? `^${s}$` : s, 'i'); };
const crit = (c, db) => {
  if (c instanceof XErr) return v => v instanceof XErr && v.e === c.e; if (typeof c === 'boolean') return v => v === c; if (c === null) c = 0; const m = /^(<=|>=|<>|<|>|=)?([\s\S]*)$/.exec(String(c)), o = m[1] || '', w = m[2], n = w === '' ? NaN : toNum(w);
  if (o === '' || o === '=' || o === '<>') { let f; if (!Number.isNaN(n)) f = v => (typeof v === 'number' && v === n) || (!db && typeof v === 'string' && toNum(v) === n); else if (w === '') f = v => v === null || (o === '' && v === ''); else { const R = wild(db && !o ? w + '*' : w); f = v => typeof v === 'string' && R.test(v); } return o === '<>' ? v => !f(v) : f; }
  if (Number.isNaN(n)) return v => typeof v === 'string' && { '<': cmp(v, w) < 0, '>': cmp(v, w) > 0, '<=': cmp(v, w) <= 0, '>=': cmp(v, w) >= 0 }[o]; return v => typeof v === 'number' && { '<': v < n, '>': v > n, '<=': v <= n, '>=': v >= n }[o];
};
const comma = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
function text(v, fmt) {
  if (typeof v === 'string') { const n = toNum(v); if (Number.isNaN(n)) return v; v = n; } v = num(v); const strip = fmt.replace(/"[^"]*"|\\./g, '');
  if (/[ymdhsa]/i.test(strip.replace(/General/i, ''))) {
    if (v < 0) err('#VALUE!');
    const [y, m, d] = ymd(v), sec = Math.round((v - Math.floor(v)) * 86400), H = Math.floor(sec / 3600), M = Math.floor(sec / 60) % 60, S = sec % 60, w = ((Math.floor(v) - 1) % 7 + 7) % 7, KO = '일월화수목금토'[w], p2 = n => String(n).padStart(2, '0'); let last = '';
    return fmt.replace(/"([^"]*)"|\\(.)|\[h\]|y+|m+|d+|a+|h+|s+/gi, (t, q, e) => { if (q !== undefined) return q; if (e) return e; const k = t[0].toLowerCase(), n = t.length; if (t === '[h]') { last = 'h'; return String(Math.round(v * 86400) / 3600 | 0); } const was = last; last = k;
      if (k === 'y') return n > 2 ? String(y) : p2(y % 100); if (k === 'd') return n === 1 ? String(d) : n === 2 ? p2(d) : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][w].slice(0, n === 3 ? 3 : 99); if (k === 'a') return n === 3 ? KO : KO + '요일'; if (k === 'h') return n > 1 ? p2(H) : String(H); if (k === 's') return n > 1 ? p2(S) : String(S); if (was === 'h') return n > 1 ? p2(M) : String(M); return n > 1 ? p2(m) : String(m); });
  }
  const secs = fmt.split(';'); let f = secs[0], x = v; if (secs.length > 1 && v < 0) { f = secs[1]; x = -v; } else if (secs.length > 2 && v === 0) f = secs[2];
  let hit = false; return (x < 0 && /[#0]/.test(f) ? '-' : '') + f.replace(/"([^"]*)"|\\(.)|[#0][#0,.]*%?/g, (t, q, e) => { if (q !== undefined) return q; if (e) return e; if (hit) return t; hit = true; const pc = t.endsWith('%'), b = pc ? t.slice(0, -1) : t, [ip, fp = ''] = b.split('.'), n = dec(Math.abs(x) * (pc ? 100 : 1), fp.length, 'r').toFixed(fp.length); let [a, c = ''] = n.split('.'); const min = ip.replace(/,/g, '').replace(/#/g, '').length; if (a === '0' && !min) a = ''; a = a.padStart(min, '0'); if (ip.includes(',')) a = comma(a); while (c && c.endsWith('0') && fp[c.length - 1] === '#') c = c.slice(0, -1); return a + (c ? '.' + c : fp && !c && !fp.includes('#') ? '' : '') + (pc ? '%' : ''); });
}
const det = M => { M = M.map(r => [...r]); let d = 1; const n = M.length; for (let i = 0; i < n; i++) { let p = i; for (let r = i; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; if (Math.abs(M[p][i]) < 1e-14) return 0; if (p !== i) { [M[p], M[i]] = [M[i], M[p]]; d = -d; } d *= M[i][i]; for (let r = i + 1; r < n; r++) { const k = M[r][i] / M[i][i]; for (let c = i; c < n; c++) M[r][c] -= k * M[i][c]; } } return d; };
const inv = M => { const n = M.length, A = M.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]); for (let i = 0; i < n; i++) { let p = i; for (let r = i; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; if (Math.abs(A[p][i]) < 1e-14) err('#NUM!'); [A[p], A[i]] = [A[i], A[p]]; const k = A[i][i]; A[i] = A[i].map(v => v / k); for (let r = 0; r < n; r++) if (r !== i) { const q = A[r][i]; A[r] = A[r].map((v, c) => v - q * A[i][c]); } } return A.map(r => r.slice(n)); };
const power = (a, b) => { if (a === 0 && b <= 0) err(b ? '#DIV/0!' : '#NUM!'); const k = 1 / b; return a < 0 && !Number.isInteger(b) && Math.abs(k - Math.round(k)) < 1e-9 && Math.round(k) % 2 ? -((-a) ** b) : a ** b; };
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : err('#DIV/0!'), vars = a => { if (a.length < 2) err('#DIV/0!'); const m = avg(a); return a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1); };

/** 시트 묶음: S = { 시트: { 칸: { v, f, arr:'A1:A3' } } }  opt = { today, now, udf:{ 이름:함수 } } */
function book(S, opt = {}) {
  const memo = new Map(), trees = new Map(), now = opt.now ?? (Date.now() + 9 * 36e5 - D0) / 864e5, st = { arr: 0, native: 0 };
  // 여러 칸 배열 수식은 첫 칸에 수식을 두고 나머지 칸은 anchor로 가리킨다
  const arrOf = {}; for (const s in S) for (const a in S[s]) { const c = S[s][a]; if (c.arr && c.arr.includes(':')) { const [x, y] = c.arr.split(':').map(k => /([A-Z]+)(\d+)/.exec(k)); for (let r = +x[2]; r <= +y[2]; r++) for (let k = colNum(x[1]); k <= colNum(y[1]); k++) arrOf[s + '!' + colName(k) + r] = { a, dr: r - x[2], dc: k - colNum(x[1]), R: +y[2] - x[2] + 1, C: colNum(y[1]) - colNum(x[1]) + 1 }; } }
  const tree = f => { if (!trees.has(f)) trees.set(f, parse(f)); return trees.get(f); };
  const get = (s, a) => {
    const k = s + '!' + a, sh = S[s]; if (!sh) throw new Error('없는 시트 ' + s); if (memo.has(k)) return memo.get(k); const m = arrOf[k], c = sh[a]; if (m && m.a !== a) { const w = whole(s, m.a); return pick(w, m); } if (!c) return null; if (!c.f) return c.v === '' || c.v === undefined ? null : c.v;
    memo.set(k, new XErr('#돌고돎')); let v; if (m) v = pick(whole(s, a), m); else { v = top(c.f, s, a); if (isA(v)) v = v[0][0]; } if (v === null || v === undefined) v = 0; memo.set(k, v); return v;
  };
  const wmemo = new Map(), whole = (s, a) => { const k = s + '!' + a; if (!wmemo.has(k)) wmemo.set(k, top(S[s][a].f, s, a)); return wmemo.get(k); };
  const pick = (w, m) => { if (!isA(w)) return w; const r = w.length === 1 ? 0 : m.dr, c = w[0].length === 1 ? 0 : m.dc; const v = w[r]?.[c]; return v === undefined ? new XErr('#N/A') : v === null ? 0 : v; };
  const top = (f, s, a) => { const k = /([A-Z]+)(\d+)/.exec(a), at = { s, r: +k[2], c: colNum(k[1]) }; try { let v = ev(tree(f), at); if (v instanceof Ref) v = v.one ? get(v.s, colName(v.c1) + v.r1) ?? 0 : grid(v); if (typeof v === 'number' && !Number.isFinite(v)) return new XErr('#NUM!'); if (v?.union) return new XErr('#VALUE!'); return v; } catch (e) { if (e instanceof XErr) return e; e.message += ` [${s}!${a} ${f}]`; throw e; } };
  const lastRow = {}, bottom = s => lastRow[s] ??= Math.max(1, ...Object.keys(S[s]).map(a => +/\d+/.exec(a)[0]));
  /* 화면이 멈추지 않게 10만 칸이 넘는 범위는 셈하지 않는다 */ const grid = R => { const end = R.r2 || bottom(R.s), o = []; if ((end - R.r1 + 1) * (R.c2 - R.c1 + 1) > 1e5) throw Object.assign(new Error('큰 범위'), { big: 1 }); for (let r = R.r1; r <= end; r++) { const L = []; for (let c = R.c1; c <= R.c2; c++) L.push(get(R.s, colName(c) + r)); o.push(L); } return o; };
  const de = v => v instanceof Ref ? v.one ? get(v.s, colName(v.c1) + v.r1) : grid(v) : v, G = v => { v = de(v); return isA(v) ? v : [[v]]; };
  // 배열이 섞이면 칸마다 셈한다. 그때 배열 수식이 필요하다는 표시를 남긴다
  const lift = (fn, args, force) => { args = args.map(de); if (!args.some(isA)) { for (const a of args) if (a instanceof XErr && !force) throw a; return fn(...args); } if (!st.native) st.arr++; const A = args.filter(isA), R = Math.max(...A.map(a => a.length)), C = Math.max(...A.map(a => a[0].length)), o = []; for (let r = 0; r < R; r++) { const L = []; for (let c = 0; c < C; c++) { const p = args.map(a => !isA(a) ? a : (a.length === 1 || r < a.length) && (a[0].length === 1 || c < a[0].length) ? a[a.length === 1 ? 0 : r][a[0].length === 1 ? 0 : c] : new XErr('#N/A')); const bad = !force && p.find(x => x instanceof XErr); try { L.push(bad || fn(...p)); } catch (e) { if (!(e instanceof XErr)) throw e; L.push(e); } } o.push(L); } return o; };
  const OPS = { '+': (a, b) => num(a) + num(b), '-': (a, b) => num(a) - num(b), '*': (a, b) => num(a) * num(b), '/': (a, b) => num(b) === 0 ? err('#DIV/0!') : num(a) / num(b), '^': (a, b) => power(num(a), num(b)), '&': (a, b) => str(a) + str(b), '=': (a, b) => cmp(a, b) === 0, '<>': (a, b) => cmp(a, b) !== 0, '<': (a, b) => cmp(a, b) < 0, '>': (a, b) => cmp(a, b) > 0, '<=': (a, b) => cmp(a, b) <= 0, '>=': (a, b) => cmp(a, b) >= 0 };
  function ev(e, at) {
    if ('v' in e) return e.v; if (e.x) err(e.x); if (e.ref) return new Ref(e.ref[0] || at.s, ...e.ref.slice(1)); if (e.arr) return e.arr; if (e.u) return { union: e.u.map(x => ev(x, at)) }; if (e.f) return fn(e.f, e.A, at);
    if (e.o === 'neg') return lift(a => -num(a), [ev(e.a, at)]); if (e.o === '%') return lift(a => num(a) / 100, [ev(e.a, at)]); return lift(OPS[e.o], [ev(e.a, at), ev(e.b, at)]);
  }
  function fn(f, A, at) {
    const g = i => A[i] === undefined ? undefined : ev(A[i], at), has = i => A[i] !== undefined && !A[i].omit, q = i => { try { return de(g(i)); } catch (e) { if (e instanceof XErr) return e; throw e; } }, sc = i => { let v = de(g(i)); if (isA(v)) v = v[0][0]; if (v instanceof XErr) throw v; return v; }, n = (i, d) => has(i) ? num(sc(i)) : d, L = (k, m = A.length) => lift(k, Array.from({ length: m }, (_, i) => g(i)));
    // 수만 모은다: 참조와 배열 안의 글자·참거짓은 건너뛰고 직접 적은 값은 수로 바꾼다
    const nums = (idx = A.map((_, i) => i)) => idx.flatMap(i => { const v = ev(A[i], at); if (v instanceof Ref || isA(v)) return G(v).flat().map(x => x === null && !(v instanceof Ref) ? 0 : x /* 배열 안의 빈 칸은 0이 된다 */).filter(x => { if (x instanceof XErr) throw x; return typeof x === 'number'; }); return v?.union ? v.union.flatMap(u => G(u).flat().filter(x => typeof x === 'number')) : [num(v)]; });
    const numsA = () => A.flatMap((a, i) => { const v = ev(a, at); return v instanceof Ref || isA(v) ? G(v).flat().filter(x => x !== null).map(x => typeof x === 'string' ? 0 : num(x)) : [num(v)]; });
    const ifs = (o, W) => { const P = []; for (let i = o; i < A.length; i += 2) P.push([G(g(i)).flat(), de(g(i + 1))]); if (P.some(p => p[0].length !== (W || P[0][0]).length)) err('#VALUE!'); const run = cs => { const T = cs.map(c => crit(c)), out = []; for (let i = 0; i < P[0][0].length; i++) if (P.every(([R], k) => T[k](R[i]))) out.push(W ? W[i] : 1); return out; }; return k => lift((...cs) => k(run(cs)), P.map(p => p[1]), true); };
    const DB = () => {
      const D = g(0), R = grid(D), heads = R[0].map(h => str(h).toLowerCase()), cr = g(2), C = grid(cr), fv = has(1) ? sc(1) : null, fi = fv === null ? -1 : typeof fv === 'number' ? fv - 1 : heads.indexOf(str(fv).toLowerCase()); if (fv !== null && (fi < 0 || fi >= heads.length)) err('#VALUE!');
      if (C.length < 2) err('#VALUE!'); const test = C.slice(1).map((row, ri) => row.map((v, ci) => { if (v === null || v === '') return null; const h = C[0][ci] === null ? -1 : heads.indexOf(str(C[0][ci]).toLowerCase()); if (h >= 0) { const t = crit(v, true); return r => t(R[r][h]); } const cell = S[cr.s][colName(cr.c1 + ci) + (cr.r1 + 1 + ri)]; if (!cell?.f) return () => typeof v === 'number' ? v !== 0 : v === true; /* 표에 없는 제목이면 조건 칸의 값을 참거짓으로 본다 */ return r => { const w = ev(tree(shift(cell.f, r - 1, 0)), { s: cr.s, r: cr.r1 + 1 + ri, c: cr.c1 + ci }); return truth(isA(de(w)) ? de(w)[0][0] : de(w)); }; }).filter(Boolean));
      const out = []; for (let r = 1; r < R.length; r++) if (test.some(row => row.every(t => t(r)))) out.push(fi < 0 ? 1 : R[r][fi]); return out;
    }, dn = () => DB().filter(x => typeof x === 'number');
    const find = (v, a, mode) => { if (mode === 0) { const W = typeof v === 'string' && /[*?~]/.test(v) ? wild(v) : null; return a.findIndex(x => !(x instanceof XErr) && x !== null && (W ? typeof x === 'string' && W.test(x) : typeof x === typeof v && cmp(x, v) === 0)); } if (mode === 1) { const ok = i => a[i] !== null && !(a[i] instanceof XErr) && typeof a[i] === typeof v; let lo = 0, hi = a.length - 1, best = -1; while (lo <= hi) { const m = lo + hi >> 1; let i = m; while (i <= hi && !ok(i)) i++; if (i > hi) { hi = m - 1; continue; } const c = cmp(a[i], v); if (c === 0) { while (i + 1 < a.length && ok(i + 1) && cmp(a[i + 1], v) === 0) i++; return i; } if (c < 0) { best = i; lo = i + 1; } else hi = m - 1; } return best; } /* 엑셀처럼 반씩 나누어 찾는다 */ let k = -1; for (let i = 0; i < a.length; i++) { const x = a[i]; if (x === null || x instanceof XErr || typeof x !== typeof v) continue; if (mode === 1 ? cmp(x, v) <= 0 : cmp(x, v) >= 0) k = i; else break; } return k; };
    const xfind = (v, a, mm, sm) => { if (![1, -1, 2, -2].includes(sm)) err('#VALUE!'); const ix = a.map((_, i) => i); if (sm === -1) ix.reverse(); const ok = i => a[i] !== null && !(a[i] instanceof XErr) && typeof a[i] === typeof v; if (mm === 2) { const W = wild(str(v)); return ix.find(i => typeof a[i] === 'string' && W.test(a[i])) ?? -1; } const ex = ix.find(i => ok(i) && cmp(a[i], v) === 0); if (ex !== undefined) return ex; if (mm === 0) return -1; let best = -1; for (const i of ix) if (ok(i) && (mm < 0 ? cmp(a[i], v) < 0 : cmp(a[i], v) > 0) && (best < 0 || (mm < 0 ? cmp(a[i], a[best]) > 0 : cmp(a[i], a[best]) < 0))) best = i; return best; };
    const mat = i => { const m = G(g(i)); for (const r of m) for (const x of r) if (typeof x !== 'number') err(x instanceof XErr ? x.e : '#VALUE!'); return m; }, sq = m => m.length === m[0].length ? m : err('#VALUE!'); /* 행렬 함수는 빈 칸과 글자를 받지 않는다 */
    const day = a => { const v = num(a); return v >= 0 && v <= LAST ? v : err('#NUM!'); }; /* 1900-01-00부터 9999-12-31까지 */
    const hol = i => has(i) ? new Set(G(g(i)).flat().filter(x => x !== null).map(num)) : new Set(), wd = d => ((Math.floor(d) - 1) % 7 + 7) % 7, work = (d, H) => wd(d) > 0 && wd(d) < 6 && !H.has(d);
    const is = k => lift(k, [q(0)], true);
    switch (f) {
      // 논리
      case 'IF': { const c = q(0); if (isA(c)) { st.arr++; return lift((x, a, b) => { if (x instanceof XErr) return x; return truth(x) ? a : b; }, [c, q(1), A[2] ? q(2) : false], true); } return truth(c) ? g(1) : A[2] ? g(2) : false; }
      case 'IFS': for (let i = 0; i < A.length; i += 2) if (truth(sc(i))) return g(i + 1); return err('#N/A');
      case 'SWITCH': { const v = sc(0); let i = 1; for (; i + 1 < A.length; i += 2) if (cmp(v, sc(i)) === 0) return g(i + 1); return i < A.length ? g(i) : err('#N/A'); }
      case 'IFERROR': { const v = q(0); if (isA(v)) return lift((x, y) => x instanceof XErr ? y : x, [v, q(1)], true); return v instanceof XErr ? g(1) : v; }
      case 'AND': case 'OR': { const v = A.flatMap(a => { const x = ev(a, at), y = G(x).flat(); return x instanceof Ref ? y.filter(z => z !== null && typeof z !== 'string') : y; }).map(truth); return f === 'AND' ? v.every(Boolean) : v.some(Boolean); }
      case 'NOT': return L(a => !truth(a)); case 'TRUE': return true; case 'FALSE': return false;
      // 수학
      case 'SUM': return nums().reduce((a, b) => a + b, 0); case 'PRODUCT': { const v = nums(); return v.length ? v.reduce((a, b) => a * b, 1) : 0; } case 'ABS': return L(a => Math.abs(num(a))); case 'SIGN': return L(a => Math.sign(num(a))); case 'SQRT': return L(a => num(a) < 0 ? err('#NUM!') : Math.sqrt(num(a))); case 'POWER': return L((a, b) => power(num(a), num(b))); case 'EXP': return L(a => Math.exp(num(a))); case 'PI': return Math.PI;
      case 'FACT': return L(a => { const k = Math.floor(num(a)); if (k < 0 || k > 170) err('#NUM!'); let r = 1; for (let i = 2; i <= k; i++) r *= i; return r; }); case 'INT': return L(a => Math.floor(+num(a).toPrecision(15))); case 'MOD': return L((a, b) => { a = num(a); b = num(b); return b === 0 ? err('#DIV/0!') : a - b * Math.floor(a / b); }); case 'QUOTIENT': return L((a, b) => num(b) === 0 ? err('#DIV/0!') : Math.trunc(num(a) / num(b)));
      case 'ROUND': return L((a, b) => dec(num(a), num(b), 'r')); case 'ROUNDUP': return L((a, b) => dec(num(a), num(b), 'u')); case 'ROUNDDOWN': return L((a, b) => dec(num(a), num(b), 'd')); case 'TRUNC': return L((a, b) => dec(num(a), num(b ?? 0), 'd'));
      case 'RAND': return Math.random(); case 'RANDBETWEEN': { const a = Math.ceil(n(0)), b = Math.floor(n(1)); if (a > b) err('#NUM!'); return a + Math.floor(Math.random() * (b - a + 1)); }
      case 'SUMPRODUCT': { st.native++; const M = A.map((_, i) => G(g(i))); st.native--; let t = 0; for (let r = 0; r < M[0].length; r++) for (let c = 0; c < M[0][0].length; c++) t += M.reduce((p, m) => { if (m.length !== M[0].length || m[0].length !== M[0][0].length) err('#VALUE!'); const x = m[r][c]; if (x instanceof XErr) throw x; return p * (typeof x === 'number' ? x : 0); }, 1); return t; }
      case 'MDETERM': return det(sq(mat(0))); case 'MINVERSE': return inv(sq(mat(0))); case 'MMULT': { const a = mat(0), b = mat(1); if (a[0].length !== b.length) err('#VALUE!'); return a.map(r => b[0].map((_, c) => r.reduce((t, x, k) => t + num(x) * num(b[k][c]), 0))); }
      case 'SUMIF': case 'AVERAGEIF': { const R = G(g(0)).flat(), W = A[2] ? G(g(2)).flat() : R; return lift(c => { const t = crit(c), v = R.map((x, i) => t(x) && typeof W[i] === 'number' ? W[i] : null).filter(x => x !== null); return f === 'SUMIF' ? v.reduce((a, b) => a + b, 0) : avg(v); }, [g(1)]); }
      case 'SUMIFS': return ifs(1, G(g(0)).flat())(v => v.filter(x => typeof x === 'number').reduce((a, b) => a + b, 0)); case 'AVERAGEIFS': return ifs(1, G(g(0)).flat())(v => avg(v.filter(x => typeof x === 'number'))); case 'COUNTIFS': return ifs(0)(v => v.length); case 'COUNTIF': return ifs(0)(v => v.length);
      // 통계
      case 'AVERAGE': return avg(nums()); case 'AVERAGEA': return avg(numsA()); case 'MAX': return nums().reduce((a, b) => Math.max(a, b), -Infinity) === -Infinity ? 0 : Math.max(...nums()); case 'MIN': return nums().length ? Math.min(...nums()) : 0; case 'MAXA': return numsA().length ? Math.max(...numsA()) : 0; case 'MINA': return numsA().length ? Math.min(...numsA()) : 0; case 'MEDIAN': { const v = nums().sort((a, b) => a - b), k = v.length; return k ? k % 2 ? v[(k - 1) / 2] : (v[k / 2 - 1] + v[k / 2]) / 2 : err('#NUM!'); }
      case 'MODE.SNGL': { const v = nums(); let b = null, m = 1; for (const x of v) { const k = v.filter(y => y === x).length; if (k > m) { m = k; b = x; } } return b === null ? err('#N/A') : b; }
      case 'COUNT': return A.flatMap(a => { let v; try { v = ev(a, at); } catch (e) { if (e instanceof XErr) return []; throw e; } if (v instanceof Ref || isA(v)) return G(v).flat(); try { return [num(v)]; } catch { return []; } }).filter(x => typeof x === 'number').length; case 'COUNTA': return A.flatMap(a => G(ev(a, at)).flat()).filter(x => x !== null).length; case 'COUNTBLANK': return G(g(0)).flat().filter(x => x === null || x === '').length;
      case 'LARGE': case 'SMALL': { const v = nums([0]).sort((a, b) => f === 'LARGE' ? b - a : a - b), k = de(g(1)), one = x => v[Math.ceil(num(x)) - 1] ?? err('#NUM!'); return isA(k) && A[1].arr ? k.map(r => r.map(one)) : lift(one, [k]); }
      case 'RANK.EQ': { const R = nums([1]), o = n(2, 0); return lift(x => R.includes(num(x)) ? 1 + R.filter(y => o ? y < num(x) : y > num(x)).length : err('#N/A'), [g(0)]); }
      case 'STDEV.S': return Math.sqrt(vars(nums())); case 'VAR.S': return vars(nums()); case 'GEOMEAN': { const v = nums(); return v.some(x => x <= 0) ? err('#NUM!') : Math.exp(avg(v.map(Math.log))); } case 'HARMEAN': { const v = nums(); return v.length / v.reduce((a, b) => a + 1 / b, 0); }
      case 'PERCENTILE.INC': { const v = nums([0]).sort((a, b) => a - b); if (!v.length || n(1) < 0 || n(1) > 1) err('#NUM!'); const p = n(1) * (v.length - 1), k = Math.floor(p); return k + 1 < v.length ? v[k] + (p - k) * (v[k + 1] - v[k]) : v[k]; }
      case 'FREQUENCY': { const v = nums([0]), b = nums([1]), s = [...new Set(b)].sort((x, y) => x - y), cnt = {}; let over = 0; for (const x of v) { const k = s.find(y => x <= y); if (k === undefined) over++; else cnt[k] = (cnt[k] || 0) + 1; } const seen = new Set(); return [...b.map(y => { if (seen.has(y)) return [0]; seen.add(y); return [cnt[y] || 0]; }), [over]]; }
      // 날짜
      case 'TODAY': return Math.floor(now); case 'NOW': return now; case 'YEAR': return L(a => ymd(day(a))[0]); case 'MONTH': return L(a => ymd(day(a))[1]); case 'DAY': return L(a => ymd(day(a))[2]); case 'DATE': return L((y, m, d) => { const v = ser(num(y) < 1900 ? num(y) + 1900 : num(y), num(m), num(d)); return num(y) < 0 || !(v >= 0 && v <= LAST) ? err('#NUM!') : v; });
      case 'TIME': return L((h, m, s) => { const t = (num(h) * 3600 + num(m) * 60 + num(s)) / 86400; return t - Math.floor(t); }); case 'HOUR': case 'MINUTE': case 'SECOND': return L(a => { const t = Math.round((num(a) - Math.floor(num(a))) * 86400) % 86400; return f === 'HOUR' ? Math.floor(t / 3600) : f === 'MINUTE' ? Math.floor(t / 60) % 60 : t % 60; });
      case 'DAYS': return L((a, b) => Math.floor(num(a)) - Math.floor(num(b))); case 'WEEKDAY': return L((a, t) => { const w = wd(num(a)); t = num(t ?? 1); return t === 1 ? w + 1 : t === 2 ? (w + 6) % 7 + 1 : t === 3 ? (w + 6) % 7 : t >= 11 && t <= 17 ? (w - (t - 10) % 7 + 7) % 7 + 1 : err('#NUM!'); });
      case 'EDATE': case 'EOMONTH': return L((a, b) => { if (typeof a === 'boolean' || typeof b === 'boolean') err('#VALUE!'); const [y, m, d] = ymd(num(a)), k = y * 12 + m - 1 + Math.trunc(num(b)), Y = Math.floor(k / 12), M = k % 12 + 1; return ser(Y, M, f === 'EOMONTH' ? lastDay(Y, M) : Math.min(d, lastDay(Y, M))); });
      case 'WORKDAY': { const H = hol(2); return lift((a, k) => { let d = Math.floor(day(a)); k = Math.trunc(num(k)); if (Math.abs(k) > LAST) err('#NUM!'); const s = Math.sign(k); while (k) { d += s; if (work(d, H)) k -= s; } return d; }, [g(0), g(1)]); } case 'NETWORKDAYS': { const H = hol(2); return lift((a, b) => { a = day(a); b = day(b); const s = a <= b ? 1 : -1; let k = 0; for (let d = a; s > 0 ? d <= b : d >= b; d += s) if (work(d, H)) k++; return k * s; }, [g(0), g(1)]); }
      case 'WEEKNUM': return L((a, t) => { t = num(t ?? 1); const d = Math.floor(day(a)); if (t === 21) { const th = d - (wd(d) + 6) % 7 + 3; /* ISO: 그 주의 목요일이 있는 해를 따른다 */ return Math.floor((th - ser(ymd(th)[0], 1, 1)) / 7) + 1; } const first = t === 1 ? 0 : t === 2 ? 1 : t >= 11 && t <= 17 ? (t - 10) % 7 : err('#NUM!'), j = ser(ymd(d)[0], 1, 1); return Math.floor((d - j + (wd(j) - first + 7) % 7) / 7) + 1; }); case 'DATEVALUE': return L(a => typeof a === 'string' && /\d[-\/.]\d/.test(a) ? num(a) : err('#VALUE!'));
      // 글자
      case 'LEFT': return L((a, k) => k !== undefined && num(k) < 0 ? err('#VALUE!') : str(a).slice(0, k === undefined ? 1 : num(k))); case 'RIGHT': return L((a, k) => { const m = k === undefined ? 1 : Math.trunc(num(k)); if (m < 0) err('#VALUE!'); return m ? str(a).slice(-m) : ''; }); case 'MID': return L((a, s, k) => num(s) < 1 || num(k) < 0 ? err('#VALUE!') : str(a).slice(num(s) - 1, num(s) - 1 + num(k))); case 'LEN': return L(a => str(a).length); case 'UPPER': return L(a => str(a).toUpperCase()); case 'LOWER': return L(a => str(a).toLowerCase()); case 'PROPER': return L(a => str(a).toLowerCase().replace(/(^|[^a-z가-힣])([a-z])/g, (_, x, y) => x + y.toUpperCase())); case 'TRIM': return L(a => str(a).replace(/ +/g, ' ').replace(/^ | $/g, ''));
      case 'FIND': case 'SEARCH': return L((a, b, k) => { a = str(a); b = str(b); k = num(k ?? 1) - 1; const i = f === 'FIND' ? b.indexOf(a, k) : (() => { const m = wild(a, false).exec(b.slice(k)); return m ? m.index + k : -1; })(); return i < 0 ? err('#VALUE!') : i + 1; });
      case 'CONCAT': return A.map((_, i) => G(g(i)).flat().map(str).join('')).join(''); case 'EXACT': return L((a, b) => str(a) === str(b)); case 'FIXED': return L((a, d, c) => { const k = num(d ?? 2), v = dec(num(a), k, 'r'); let [i, p] = Math.abs(v).toFixed(Math.max(0, k)).split('.'); if (!(c && truth(c))) i = comma(i); return (v < 0 ? '-' : '') + i + (p ? '.' + p : ''); });
      case 'REPLACE': return L((a, s, k, b) => num(s) < 1 || num(k) < 0 ? err('#VALUE!') : str(a).slice(0, num(s) - 1) + str(b) + str(a).slice(num(s) - 1 + num(k))); case 'SUBSTITUTE': return L((a, x, y, k) => { a = str(a); x = str(x); if (!x) return a; if (k === undefined) return a.split(x).join(str(y)); let c = 0; return a.replaceAll(x, t => ++c === num(k) ? str(y) : t); }); case 'REPT': return L((a, k) => num(k) < 0 || str(a).length * Math.trunc(num(k)) > 32767 ? err('#VALUE!') : str(a) && str(a).repeat(Math.trunc(num(k)))); case 'TEXT': return L((a, b) => text(a, str(b))); case 'VALUE': return L(a => num(a)); case 'CHAR': return L(a => num(a) >= 1 && num(a) < 256 ? String.fromCharCode(num(a)) : err('#VALUE!'));
      // 찾기와 참조
      case 'CHOOSE': { const i = de(g(0)); if (isA(i)) err('#VALUE!'); const k = Math.trunc(num(i)); return k < 1 || k >= A.length ? err('#VALUE!') : g(k); } case 'ROW': case 'COLUMN': { if (!A.length) return f === 'ROW' ? at.r : at.c; const R = g(0); if (R.one) return f === 'ROW' ? R.r1 : R.c1; if ((f === 'ROW' ? R.r2 - R.r1 : R.c2 - R.c1) >= 1e5) throw Object.assign(new Error('큰 범위'), { big: 1 }); return f === 'ROW' ? Array.from({ length: R.r2 - R.r1 + 1 }, (_, i) => [R.r1 + i]) : [Array.from({ length: R.c2 - R.c1 + 1 }, (_, i) => R.c1 + i)]; } case 'ROWS': return G(g(0)).length; case 'COLUMNS': return G(g(0))[0].length;
      case 'VLOOKUP': case 'HLOOKUP': { let M = G(g(1)); if (f === 'HLOOKUP') M = M[0].map((_, c) => M.map(r => r[c])); const k = n(2), ap = has(3) ? truth(sc(3)) : A[3] ? false : true; if (k < 1) err('#VALUE!'); if (k > M[0].length) err('#REF!'); return lift(v => { const i = find(v ?? 0, M.map(r => r[0]), ap ? 1 : 0); return i < 0 ? err('#N/A') : M[i][k - 1]; }, [g(0)]); }
      case 'INDEX': { const R = g(0), isR = R instanceof Ref, M = isR ? null : G(R), h = isR ? (R.r2 - R.r1 + 1) : M.length, w = isR ? (R.c2 - R.c1 + 1) : M[0].length, rv = has(1) ? de(g(1)) : 0; if (isA(rv)) return lift((a, b) => { const x = isR ? grid(R) : M; return h === 1 ? x[0][num(a) - 1] : x[num(a) - 1]?.[num(b ?? 1) - 1] ?? err('#REF!'); }, [rv, has(2) ? g(2) : 1]); if (rv instanceof XErr) throw rv; let r = Math.trunc(num(rv)), c = has(2) ? Math.trunc(n(2)) : 0; if (!has(2)) { if (h === 1) { c = r; r = 1; } else if (w === 1) c = 1; } if (r > h || c > w || r < 0 || c < 0) err('#REF!'); if (isR) return new Ref(R.s, r ? R.r1 + r - 1 : R.r1, c ? R.c1 + c - 1 : R.c1, r ? R.r1 + r - 1 : R.r2, c ? R.c1 + c - 1 : R.c2); if (r && c) { const v = M[r - 1][c - 1]; if (v instanceof XErr) throw v; return v; } return r ? [M[r - 1]] : c ? M.map(x => [x[c - 1]]) : M; }
      case 'MATCH': { const M0 = G(g(1)), M = M0.length > 1 && M0[0].length > 1 ? [] : M0.flat(), m = A[2] ? n(2, 0) : 1; return lift(v => { const i = find(v ?? 0, M, m); return i < 0 ? err('#N/A') : i + 1; }, [g(0)]); } case 'XMATCH': { const M = G(g(1)).flat(); return lift(v => { const i = xfind(v ?? 0, M, n(2, 0), n(3, 1)); return i < 0 ? err('#N/A') : i + 1; }, [g(0)]); }
      case 'XLOOKUP': { const K = G(g(1)), ver = K[0].length === 1, R0 = G(g(2)); if (ver ? R0.length !== K.length : R0[0].length !== K[0].length) err('#VALUE!'); const k = K.flat(), i = xfind(sc(0) ?? 0, k, n(4, 0), n(5, 1)); if (i < 0) return has(3) ? g(3) : err('#N/A'); const R = G(g(2)), o = ver ? [R[i]] : R.map(r => [r[i]]); return o.length === 1 && o[0].length === 1 ? (o[0][0] instanceof XErr ? err(o[0][0].e) : o[0][0]) : o; }
      case 'LOOKUP': { st.native++; const M = G(g(1)), R = A[2] ? G(g(2)).flat() : null; st.native--; const wide = !R && M[0].length > M.length, k = R ? M.flat() : wide ? M[0] : M.map(r => r[0]), o = R || (wide ? M.at(-1) : M.map(r => r.at(-1))), v = sc(0); let i = -1; k.forEach((x, j) => { if (x !== null && !(x instanceof XErr) && typeof x === typeof v && cmp(x, v) <= 0) i = j; }); return i < 0 ? err('#N/A') : o[i]; }
      case 'OFFSET': { const R = g(0), r = R.r1 + n(1, 0), c = R.c1 + n(2, 0), h = n(3, R.r2 - R.r1 + 1), w = n(4, R.c2 - R.c1 + 1); if (r < 1 || c < 1) err('#REF!'); return new Ref(R.s, h > 0 ? r : r + h + 1, w > 0 ? c : c + w + 1, h > 0 ? r + h - 1 : r, w > 0 ? c + w - 1 : c); }
      case 'INDIRECT': { const s = str(sc(0)); let t; try { t = tree(s); } catch { err('#REF!'); } return t.ref ? ev(t, at) : err('#REF!'); } case 'ADDRESS': { const r = n(0), c = n(1), k = n(2, 1); if (r < 1 || c < 1 || r > 1048576 || c > 16384) err('#VALUE!'); return (k === 1 || k === 3 ? '$' : '') + colName(c) + (k === 1 || k === 2 ? '$' : '') + r; } case 'AREAS': { const v = g(0); return v.union ? v.union.length : 1; } case 'TRANSPOSE': { const M = G(g(0)); return M[0].map((_, c) => M.map(r => r[c])); }
      case 'HYPERLINK': return A[1] ? g(1) : g(0); case 'FORMULATEXT': { const R = g(0), k = colName(R.c1) + R.r1, m = arrOf[R.s + '!' + k], c = S[R.s][m ? m.a : k]; if (!c?.f || c.v0 === 'spill' && m && m.a !== k) err('#N/A'); const t = '=' + c.f.replace(/_xlfn\./g, ''); return c.arr && !c.dyn ? `{${t}}` : m && c.dyn && m.a !== k ? err('#N/A') : t; }
      // 정보
      case 'ISBLANK': return is(a => a === null); case 'ISERROR': return is(a => a instanceof XErr); case 'ISERR': return is(a => a instanceof XErr && a.e !== '#N/A'); case 'ISNUMBER': return is(a => typeof a === 'number'); case 'ISTEXT': return is(a => typeof a === 'string'); case 'ISNONTEXT': return is(a => typeof a !== 'string'); case 'ISLOGICAL': return is(a => typeof a === 'boolean'); case 'ISEVEN': return L(a => Math.trunc(Math.abs(num(a))) % 2 === 0); case 'ISODD': return L(a => Math.trunc(Math.abs(num(a))) % 2 === 1);
      case 'TYPE': { const v = q(0); return isA(v) ? 64 : v instanceof XErr ? 16 : typeof v === 'boolean' ? 4 : typeof v === 'string' ? 2 : 1; } case 'CELL': { const k = str(sc(0)).toLowerCase(), R = g(1), v = get(R.s, colName(R.c1) + R.r1); return k === 'row' ? R.r1 : k === 'col' ? R.c1 : k === 'address' ? `$${colName(R.c1)}$${R.r1}` : k === 'contents' ? v ?? 0 : k === 'type' ? v === null ? 'b' : typeof v === 'string' ? 'l' : 'v' : err('#VALUE!'); }
      // 재무
      case 'PMT': case 'FV': case 'PV': { const r = n(0), k = n(1), a = n(2), b = n(3, 0), t = n(4, 0) ? 1 : 0, z = (1 + r) ** k; if (f === 'PMT' && !k) err('#NUM!'); if (f === 'PMT') return r ? -(a * z + b) * r / ((1 + r * t) * (z - 1)) : -(a + b) / k; if (f === 'FV') return r ? -(b * z + a * (1 + r * t) * (z - 1) / r) : -(b + a * k); return r ? -(b + a * (1 + r * t) * (z - 1) / r) / z : -(b + a * k); }
      case 'NPV': return nums(A.map((_, i) => i).slice(1)).reduce((s, v, i) => s + v / (1 + n(0)) ** (i + 1), 0); case 'SLN': return n(2) ? (n(0) - n(1)) / n(2) : err('#DIV/0!'); case 'SYD': if (!n(2) || n(3) < 1 || n(3) > n(2)) err('#NUM!'); return (n(0) - n(1)) * (n(2) - n(3) + 1) * 2 / (n(2) * (n(2) + 1));
      // 데이터베이스
      case 'DSUM': return dn().reduce((a, b) => a + b, 0); case 'DAVERAGE': return avg(dn()); case 'DCOUNT': return dn().length; case 'DCOUNTA': return DB().filter(x => x !== null).length; case 'DMAX': return dn().length ? Math.max(...dn()) : 0; case 'DMIN': return dn().length ? Math.min(...dn()) : 0; case 'DPRODUCT': return dn().length ? dn().reduce((a, b) => a * b, 1) : 0; case 'DSTDEV': return Math.sqrt(vars(dn())); case 'DVAR': return vars(dn()); case 'DGET': { const v = DB(); return v.length === 1 ? v[0] ?? 0 : err(v.length ? '#NUM!' : '#VALUE!'); }
    }
    const u = opt.udf?.[f.toLowerCase()]; if (u) return u(...A.map((_, i) => sc(i))); if (/[가-힣]/.test(f)) err('#NAME?'); throw new Error('NAME ' + f);
  }
  return { S, get, st, now, clear: () => { memo.clear(); wmemo.clear(); }, calc: (s, a, f) => { st.arr = 0; const v = top(f.replace(/^=/, ''), s, a); return v; } };
}

return { book, parse, shift, colName, colNum, XErr, text };
})();
const N = {}; for (const [k, L] of Object.entries({
  '0,0': 'TODAY NOW RAND PI TRUE FALSE', '0,1': 'ROW COLUMN', '1,1': 'DAY MONTH YEAR HOUR MINUTE SECOND NOT LEN LOWER UPPER PROPER TRIM ABS INT ROWS COLUMNS COUNTBLANK DATEVALUE VALUE EXP FACT MDETERM MINVERSE SIGN SQRT TRANSPOSE AREAS ISBLANK ISERR ISERROR ISEVEN ISODD ISLOGICAL ISNONTEXT ISNUMBER ISTEXT TYPE CHAR',
  '1,2': 'WEEKDAY WEEKNUM LEFT RIGHT TRUNC CELL', '2,2': 'DAYS EDATE EOMONTH IFERROR MOD POWER RANDBETWEEN ROUND ROUNDDOWN ROUNDUP LARGE SMALL EXACT REPT TEXT QUOTIENT MMULT FREQUENCY PERCENTILE.INC', '3,3': 'DATE TIME MID DAVERAGE DCOUNT DCOUNTA DMAX DMIN DSUM DGET DPRODUCT DSTDEV DVAR SLN',
  '2,3': 'WORKDAY NETWORKDAYS IF FIND SEARCH SUMIF AVERAGEIF MATCH RANK.EQ LOOKUP', '3,4': 'VLOOKUP HLOOKUP SUBSTITUTE', '2,4': 'INDEX XMATCH', '3,6': 'XLOOKUP', '3,5': 'OFFSET PMT FV PV', '4,4': 'REPLACE SYD', '1,3': 'FIXED', '2,5': 'ADDRESS',
  '2,9': 'IFS COUNTIFS CHOOSE NPV COUNTIF', '3,9': 'SWITCH SUMIFS AVERAGEIFS', '1,9': 'AND OR SUM PRODUCT SUMPRODUCT CONCAT AVERAGE AVERAGEA COUNT COUNTA MAX MAXA MIN MINA MEDIAN MODE.SNGL STDEV.S VAR.S GEOMEAN HARMEAN',
})) for (const f of L.split(' ')) N[f] = k.split(',').map(Number);
N.COUNTIF = [2, 2]; N.INDIRECT = [1, 2]; N.INDEX = [2, 4];
const KNOWN = N;
const ODD = i => i % 2 === 1, EVEN = i => i % 2 === 0, R0 = i => i === 0, D = i => i === 0 || i === 2;
const RANGE = { COUNTIF: R0, COUNTIFS: EVEN, SUMIF: D, AVERAGEIF: D, SUMIFS: i => i === 0 || ODD(i), AVERAGEIFS: i => i === 0 || ODD(i), COUNTBLANK: R0, 'RANK.EQ': i => i === 1, OFFSET: R0, ROW: R0, COLUMN: R0, AREAS: R0, CELL: i => i === 1 }; for (const f of 'DAVERAGE DCOUNT DCOUNTA DMAX DMIN DSUM DGET DPRODUCT DSTDEV DVAR'.split(' ')) RANGE[f] = D;
const REFFN = ['INDEX', 'OFFSET', 'INDIRECT', 'IF', 'IFS', 'CHOOSE', 'SWITCH', 'XLOOKUP', 'IFERROR'];

const norm = s => { let t = String(s).replace(/[“”″]/g, '"').replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/[，]/g, ',').replace(/＝/g, '=').replace(/[≥]/g, '>=').replace(/[≤]/g, '<=').replace(/≠/g, '<>').replace(/\s+/g, ' ').trim(); const br = /^\{\s*=[\s\S]*\}$/.test(t); if (br) t = t.slice(1, -1).trim(); const eq = t[0] === '='; if (eq) t = t.slice(1).trim(); t = t.split(/("(?:[^"]|"")*")/).map((p, i) => i % 2 ? p : p.toUpperCase().replace(/@/g, '')).join(''); return { f: t, eq, br }; };
class Say extends Error { } const no = (m, k) => { const e = new Say(m); e.kind = k; throw e; };
const fnName = /([A-Za-z가-힣][A-Za-z0-9.가-힣_]*)\s*\(/g, bare = f => f.replace(/"(?:[^"]|"")*"/g, '""');
const fnsIn = f => { const o = new Set(); let m; const b = bare(f); fnName.lastIndex = 0; while ((m = fnName.exec(b))) o.add(m[1]); if (/(^|[^A-Z0-9.])TRUE(?![A-Z0-9.])/.test(b)) o.add('TRUE'); if (/(^|[^A-Z0-9.])FALSE(?![A-Z0-9.])/.test(b)) o.add('FALSE'); return o; };
function read(input) {
  const { f, eq, br } = norm(input); if (br) no('중괄호는 손으로 쓰지 않습니다. 빼고 = 부터 적으세요. 엑셀에서는 Ctrl+Shift+Enter를 누르면 붙습니다.', 'brace'); if (!f) no('수식을 적어 주세요.', 'empty'); if (f.length > 1000) no('수식이 너무 깁니다. 1,000자 안으로 적으세요.', 'long'); if (!eq) no('수식은 = 로 시작합니다. 맨 앞에 = 를 붙이세요.', 'eq');
  if ((f.match(/"/g) || []).length % 2) no('큰따옴표의 짝이 맞지 않습니다.', 'quote'); const b = bare(f), o = (b.match(/\(/g) || []).length, c = (b.match(/\)/g) || []).length; if (o > c) no(`닫는 괄호가 ${o - c}개 모자랍니다.`, 'paren'); if (c > o) no(`닫는 괄호가 ${c - o}개 많습니다.`, 'paren');
  for (const n of fnsIn(f)) if (!N[n]) no(`${n} 함수는 이 계산기가 모르는 이름입니다. 철자를 확인하세요. 출제기준의 함수 137개만 셈합니다.`, 'name');
  if (/'/.test(b)) no('글자는 큰따옴표로 감쌉니다. 작은따옴표는 쓰지 않습니다.', 'quote'); const w = /(?:^|[^A-Z0-9."$#가-힣])([가-힣]+)/.exec(b); if (w) no(`글자 ${w[1]}을(를) 큰따옴표로 감싸세요. 그대로 두면 #NAME? 오류가 납니다.`, 'quote');
  let t; try { t = parse(f); } catch (e) { no('수식을 읽지 못했습니다. 쉼표, 연산 기호, 칸 주소를 확인하세요.', 'parse'); }
  const walk = e => { if (!e || typeof e !== 'object') return; if (e.f) { const [a, z] = N[e.f] || [0, 9], n = e.A.length; if (n < a) no(`${e.f} 함수의 괄호 안이 모자랍니다. 쉼표로 나눈 자리가 ${a}개 이상 있어야 합니다.`, 'args'); if (z < 9 && n > z) no(z ? `${e.f} 함수의 괄호 안이 많습니다. 자리는 ${z}개까지입니다.` : `${e.f} 함수의 괄호 안은 비워 둡니다.`, 'args'); if ((/^COUNTIFS$|^IFS$/.test(e.f) && n % 2) || (/^(SUM|AVERAGE)IFS$/.test(e.f) && n % 2 === 0)) no(`${e.f} 함수의 범위와 조건은 둘씩 짝이 맞아야 합니다.`, 'args'); const R = RANGE[e.f]; if (R) e.A.forEach((x, i) => { if (R(i) && !x.ref && !x.u && !(x.f && REFFN.includes(x.f)) && !x.omit) no(`${e.f} 함수의 ${i + 1}번째 자리에는 칸이나 범위를 적습니다.`, 'range'); }); e.A.forEach(walk); } else { walk(e.a); walk(e.b); if (e.u) e.u.forEach(walk); } }; walk(t);
  return f;
}
const un = v => v && typeof v === 'object' && 'e' in v ? new XErr(v.e) : v, sheet = C => Object.fromEntries(Object.entries(C).map(([a, v]) => [a, { v: un(v) }]));
const at = a => { const m = /([A-Z]+)(\d+)/.exec(a); return [+m[2], colNum(m[1])]; };
const covers = (e, [r, c]) => { if (!e || typeof e !== 'object') return false; if (e.ref) { const [s, r1, c1, r2, c2] = e.ref; return !s && r >= r1 && c >= c1 && c <= c2 && (!r2 || r <= r2); } if (e.f) return !/^(ROWS?|COLUMNS?)$/.test(e.f) && e.A.some(x => covers(x, [r, c])); return [e.a, e.b, ...e.u || []].some(x => covers(x, [r, c])); };
const same = (a, b) => a instanceof XErr || b instanceof XErr ? a instanceof XErr && b instanceof XErr && a.e === b.e : typeof a === typeof b && (typeof a === 'number' ? Math.abs(a - b) <= Math.max(1e-6, Math.abs(b) * 1e-9) : a === b);
function run(S, cells, f, arr, now) {
  const [r0, c0] = at(cells[0]), B = book({ T: S }, now === undefined ? {} : { now }), V = {}; let wide = false;
  const one = (a, g) => { let v = B.calc('T', a, g); if (v === null || v === undefined) v = 0; return v; };
  const first = one(cells[0], f), big = Array.isArray(first) && (first.length > 1 || first[0].length > 1);
  if (arr) { for (const a of cells) { const [r, c] = at(a); let v = Array.isArray(first) ? (first.length === 1 && r > r0 && first[0].length === 1 ? first[0][0] : first[r - r0]?.[c - c0]) : first; V[a] = v === undefined ? new XErr('#N/A') : v === null ? 0 : v; } return { V, wide: big }; }
  for (const a of cells) { const [r, c] = at(a), v = one(a, shift(f, r - r0, c - c0)); if (Array.isArray(v)) { if (v.length > 1 || v[0].length > 1) wide = true; V[a] = v[0][0] ?? 0; } else V[a] = v; }
  return { V, wide, first: big ? first : null };
}
function grade(q, input, now) {
  const out = { ok: false, V: {}, right: [], msg: '', state: '' }; let f; try { f = read(input); } catch (e) { if (!(e instanceof Say)) throw e; return { ...out, state: 'stop', kind: e.kind, msg: e.message }; }
  const S = sheet(q.S), me = f.replace(/\$/g, ''); if (covers(parse(f), at(q.A[0])) || q.A.some(a => new RegExp(`(^|[^A-Z])${a}(?!\\d)`).test(bare(me)) && !/ROWS?\(|COLUMNS?\(/.test(me))) return { ...out, state: 'stop', kind: 'self', msg: '답 칸을 수식 안에서 다시 가리키고 있습니다. 칸 주소를 확인하세요.' };
  let R; try { R = run(S, q.A, f, q.arr, now); } catch (e) { return { ...out, state: 'stop', kind: 'calc', msg: e.big ? '범위가 너무 큽니다. 표에 있는 칸만 범위로 적으세요.' : '이 수식은 셈하지 못했습니다. 칸 주소와 자리를 확인하세요.' }; }
  let W; if (!q.rnd) { W = run(S, q.A, q.f.slice(1), q.arr, now).V; } const good = a => { const v = R.V[a]; if (!q.rnd) return same(v, W[a]); const [lo, hi, st] = q.rnd; return typeof v === 'number' && v >= lo && v <= hi && Math.abs(v / st - Math.round(v / st)) < 1e-9; };
  // 수식 하나가 여러 칸을 한꺼번에 채우는 쓰임(엑셀 2021)도 맞게 본다
  if (R.first && !q.arr) { const T = run(S, q.A, f, true, now).V; if (q.A.every(a => same(T[a], W?.[a]))) R.V = T; }
  out.V = R.V; out.right = q.A.filter(good); const n = q.A.length, k = out.right.length, used = fnsIn(f), miss = (q.need || []).filter(x => !used.has(x));
  if (q.rnd && k === n && !used.has('RAND') && !used.has('RANDBETWEEN')) return { ...out, state: 'need', msg: '값은 범위 안이지만 무작위로 뽑는 함수를 쓰지 않았습니다.' };
  if (k === n) { if (miss.length) return { ...out, state: 'need', msg: `값은 모두 맞습니다. 다만 ${miss.join(', ')} 함수를 쓰지 않았습니다. 시험에서는 정해 준 함수를 써야 합니다.` }; return { ...out, ok: true, state: 'ok', msg: n > 1 ? `맞았습니다. ${n}칸이 모두 맞습니다.` : '맞았습니다.' }; }
  const errs = q.A.map(a => R.V[a]).filter(v => v instanceof XErr), first = out.right.includes(q.A[0]), loose = /(?:^|[^$A-Z])[A-Z]{1,3}\d+:[A-Z]{1,3}\d+/.test(bare(f)); let tip = '';
  if (n > 1 && first && !q.arr && loose) tip = '첫 칸은 맞지만 아래로 복사하면서 범위가 밀렸습니다. 움직이면 안 되는 범위에 $를 붙이세요.';
  else if (errs.length) tip = { '#N/A': '#N/A는 찾는 값이 없다는 뜻입니다. 찾을 범위와 일치 방식을 확인하세요.', '#VALUE!': '#VALUE!는 글자를 계산했거나 범위의 크기가 맞지 않는다는 뜻입니다.', '#REF!': '#REF!는 범위 밖을 가리켰다는 뜻입니다. 행이나 열 번호를 확인하세요.', '#DIV/0!': '#DIV/0!는 0이나 빈칸으로 나누었다는 뜻입니다.', '#NUM!': '#NUM!은 함수가 받을 수 없는 숫자라는 뜻입니다.', '#NAME?': '#NAME?은 함수 이름이나 따옴표가 틀렸다는 뜻입니다.' }[errs[0].e] || '';
  else if (W && !k && q.A.every(a => typeof W[a] === 'number' && typeof R.V[a] === 'string' && Number(R.V[a]) === W[a])) tip = '값은 같지만 글자로 나왔습니다. 큰따옴표를 빼거나 숫자로 바꾸세요.';
  else if (W && q.A.every(a => typeof W[a] === 'number' && typeof R.V[a] === 'number' && same(-R.V[a], W[a]))) tip = '부호가 반대입니다.';
  else if (W && q.A.every(a => typeof W[a] === 'string' && typeof R.V[a] === 'string' && W[a].replace(/\s/g, '') === R.V[a].replace(/\s/g, ''))) tip = '글자는 같지만 빈칸의 자리가 다릅니다.';
  return { ...out, state: 'bad', msg: `${n > 1 ? `${n}칸 가운데 ${k}칸이 맞습니다.` : '아직 맞지 않습니다.'}${tip ? ' ' + tip : ''}` };
}
const show = (v, fm) => { v = un(v); if (v instanceof XErr) return v.e; if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'; if (v === null || v === undefined) return ''; if (typeof v !== 'number') return v; if (fm === 'date') return text(v, 'yyyy-mm-dd'); if (fm === 'time') return text(v, 'h:mm'); if (fm === '0%') return text(v, 'General') === '' ? '' : `${+(v * 100).toPrecision(12) % 1 ? (v * 100).toFixed(1) : Math.round(v * 100)}%`; if (fm === 'num2') return v.toFixed(2); if (fm === 'r6') return String(+v.toFixed(6) || 0); if (fm === '#,##0' && Number.isInteger(+v.toFixed(6))) return Math.round(v).toLocaleString('en-US'); return String(+v.toPrecision(10)); };

const START = () => {
  const q = (e, s) => e.querySelector(s), all = (e, s) => [...e.querySelectorAll(s)];
  for (const box of all(document, '.comhwal-try')) {
    const D = JSON.parse(box.dataset.q), form = q(box, '.comhwal-bar'), inp = q(box, 'textarea'), out = q(box, '.comhwal-out'), cells = Object.fromEntries(all(box, '[data-c]').map(t => [t.dataset.c, t]));
    const T = Object.fromEntries(D.A.map(a => [a, cells[a]])); form.hidden = false; all(box, '.comhwal-js').forEach(e => { e.hidden = false; });
    const wipe = () => { for (const a of D.A) { T[a].textContent = ''; T[a].classList.remove('comhwal-ok', 'comhwal-no'); } }, size = () => { inp.style.height = 'auto'; inp.style.height = inp.scrollHeight + 2 + 'px'; };
    const say = (t, k) => { out.textContent = t; out.className = 'comhwal-out' + (k ? ' comhwal-' + k : ''); };
    const check = () => {
      const now = (Date.now() - new Date().getTimezoneOffset() * 6e4 - Date.UTC(1899, 11, 30)) / 864e5, r = grade(D, inp.value, now); wipe();
      for (const a in r.V) { const ok = r.right.includes(a), v = show(r.V[a], D.fm); T[a].textContent = v === '' ? '(빈칸)' : v; T[a].classList.add(ok ? 'comhwal-ok' : 'comhwal-no'); const m = document.createElement('i'); m.textContent = ok ? '맞음' : '틀림'; T[a].append(' ', m); }
      say(r.msg, r.ok ? 'good' : r.state === 'need' ? 'half' : 'miss');
    };
    form.addEventListener('submit', e => { e.preventDefault(); check(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); check(); } });
    inp.addEventListener('input', () => { size(); if (out.textContent) { say('', ''); wipe(); } });
    const put = t => { const a = inp.selectionStart, b = inp.selectionEnd; inp.setRangeText(t, a, b, 'end'); inp.dispatchEvent(new Event('input')); };
    // 표의 칸을 누르면 그 주소를 넣는다. 바로 앞이 주소나 글자이면 넣지 않는다
    q(box, '.comhwal-sheet').addEventListener('click', e => { const t = e.target.closest('[data-c]'); if (!t || D.A.includes(t.dataset.c)) return; const before = inp.value.slice(0, inp.selectionStart); if (!inp.value) put('='); else if (/[A-Za-z0-9가-힣)]$/.test(before) || (before.match(/"/g) || []).length % 2) return; put(t.dataset.c); inp.focus({ preventScroll: true }); });
    for (const b of all(box, '[data-k]')) b.addEventListener('mousedown', e => e.preventDefault());
    for (const b of all(box, '[data-k]')) b.addEventListener('click', () => {
      if (b.dataset.k !== 'fix') { put(b.dataset.k); inp.focus({ preventScroll: true }); return; }
      const p = inp.selectionStart, m = /(\$?[A-Za-z]{1,3}\$?\d+)(:\$?[A-Za-z]{1,3}\$?\d+)?$/.exec(inp.value.slice(0, p) + (/^\d*/.exec(inp.value.slice(p))[0])); if (!m) { say('고정할 칸 주소 바로 뒤에 커서를 두고 누르세요.', 'half'); inp.focus({ preventScroll: true }); return; }
      const s = m.index, was = m[0], on = /\$/.test(was), now = on ? was.replace(/\$/g, '') : was.replace(/([A-Za-z]{1,3})(\d+)/g, '$$$1$$$2'); inp.setRangeText(now, s, s + was.length, 'end'); inp.dispatchEvent(new Event('input')); inp.focus({ preventScroll: true });
    });
    q(box, '[data-reset]').addEventListener('click', () => { inp.value = ''; size(); wipe(); say('', ''); inp.focus({ preventScroll: true }); }); size();
  }
  // 목차에서 함수 이름과 하는 일로 거른다
  const f = document.getElementById('comhwal-q'); if (f) {
    const li = all(document, '.comhwal-list li'), G = all(document, '.comhwal-set'), n = document.getElementById('comhwal-n'), go = () => { const w = f.value.toLowerCase().trim().split(/\s+/).filter(Boolean); let k = 0; for (const e of li) { const ok = w.every(x => e.dataset.k.includes(x)); e.hidden = !ok; if (ok) k++; } for (const g of G) g.hidden = !all(g, 'li').some(e => !e.hidden); n.textContent = w.length ? (k ? `${k}쪽을 찾았습니다.` : '맞는 함수가 없습니다. 다른 낱말로 찾아보세요.') : ''; };
    f.addEventListener('input', go); if (f.value) go();
  }
};
if (typeof document !== 'undefined') START();

globalThis.COMHWAL = { grade, show };
})();
