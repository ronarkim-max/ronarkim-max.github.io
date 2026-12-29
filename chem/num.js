(() => {
const $pdf = (() => {

// PDF 에서 글자를 꺼낸다. 바깥 도구를 쓰지 않고, 파일은 이 컴퓨터 밖으로 나가지 않는다
// pdfText(Uint8Array) → { text, n(쪽수), err }  err: 'bad' 읽지 못함, 'enc' 보호된 파일, 'scan' 글자가 없음, 'font' 글자를 알아볼 수 없음

// ── 압축 풀기(deflate). 깨진 데서 멈추고 거기까지를 돌려준다
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], CO = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
function tree(L) { const cnt = new Uint16Array(16), off = new Uint16Array(16), sym = new Uint16Array(L.length); for (const l of L) cnt[l]++; cnt[0] = 0; for (let i = 1; i < 16; i++) off[i] = off[i - 1] + cnt[i - 1]; L.forEach((l, s) => { if (l) sym[off[l]++] = s; }); return { cnt, sym }; }
let FIX = null;
function inflate(b, raw = false) {
  let p = 0, bit = 0, n = 0, o = new Uint8Array(Math.max(1024, b.length * 4)), k = 0;
  if (!raw && b.length > 2 && (b[0] & 15) === 8 && ((b[0] << 8) + b[1]) % 31 === 0) p = 2;
  const need = m => { if (k + m > o.length) { const q = new Uint8Array(Math.max(o.length * 2, k + m)); q.set(o); o = q; } }, bits = c => { while (n < c) { if (p >= b.length) throw 0; bit |= b[p++] << n; n += 8; } const v = bit & (1 << c) - 1; bit >>>= c; n -= c; return v; };
  const code = t => { let c = 0, first = 0, i = 0; for (let l = 1; l < 16; l++) { c |= bits(1); const m = t.cnt[l]; if (c - m < first) return t.sym[i + (c - first)]; i += m; first = first + m << 1; c <<= 1; } throw 0; };
  try {
    for (let last = 0; !last;) {
      last = bits(1); const type = bits(2);
      if (type === 0) { bit = 0; n = 0; const len = b[p] | b[p + 1] << 8; p += 4; need(len); o.set(b.subarray(p, p + len), k); k += Math.min(len, b.length - p); p += len; if (p > b.length) throw 0; continue; }
      if (type === 3) throw 0; let lt, dt;
      if (type === 1) { if (!FIX) { const a = new Uint8Array(288); a.fill(8, 0, 144); a.fill(9, 144, 256); a.fill(7, 256, 280); a.fill(8, 280); FIX = [tree(a), tree(new Uint8Array(30).fill(5))]; } [lt, dt] = FIX; }
      else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, c = new Uint8Array(19); for (let i = 0; i < hc; i++) c[CO[i]] = bits(3); const ct = tree(c), L = new Uint8Array(hl + hd); for (let i = 0; i < hl + hd;) { const s = code(ct); if (s < 16) L[i++] = s; else { const [v, r] = s === 16 ? [L[i - 1], 3 + bits(2)] : s === 17 ? [0, 3 + bits(3)] : [0, 11 + bits(7)]; for (let j = 0; j < r; j++) L[i++] = v; } } lt = tree(L.subarray(0, hl)); dt = tree(L.subarray(hl)); }
      for (;;) { const s = code(lt); if (s === 256) break; if (s < 256) { need(1); o[k++] = s; continue; } const len = LB[s - 257] + bits(LX[s - 257]), d = code(dt), dist = DB[d] + bits(DX[d]); if (dist > k) throw 0; need(len); for (let i = 0; i < len; i++, k++) o[k] = o[k - dist]; }
    }
  } catch (e) { if (e !== 0 && !(e instanceof RangeError)) throw e; }
  return o.subarray(0, k);
}
function lzw(b, early = 1) { let p = 0, bit = 0, n = 0, w = 9, D = [], prev = null; const o = [], next = () => { while (n < w) { if (p >= b.length) return 257; bit = (bit << 8 | b[p++]) & 0xffffff; n += 8; } n -= w; return bit >>> n & (1 << w) - 1; }, base = () => { D = Array.from({ length: 258 }, (_, i) => i < 256 ? [i] : []); w = 9; prev = null; }; base(); for (;;) { const c = next(); if (c === 257) break; if (c === 256) { base(); continue; } const e = D[c] || (prev && [...prev, prev[0]]); if (!e) break; for (const x of e) o.push(x); if (prev) D.push([...prev, e[0]]); prev = e; const s = D.length + early; w = s >= 2048 ? 12 : s >= 1024 ? 11 : s >= 512 ? 10 : 9; } return Uint8Array.from(o); }
function a85(b) { const o = []; let t = [], z = 0; for (const c of b) { if (c === 126) break; if (c <= 32) continue; if (c === 122 && !t.length) { o.push(0, 0, 0, 0); continue; } if (c < 33 || c > 117) continue; t.push(c - 33); if (t.length === 5) { z = t.reduce((a, x) => a * 85 + x, 0); o.push(z / 16777216 & 255, z >>> 16 & 255, z >>> 8 & 255, z & 255); t = []; } } if (t.length > 1) { const k = t.length; while (t.length < 5) t.push(84); z = t.reduce((a, x) => a * 85 + x, 0); o.push(...[z / 16777216 & 255, z >>> 16 & 255, z >>> 8 & 255].slice(0, k - 1)); } return Uint8Array.from(o); }
const hexv = c => c >= 48 && c <= 57 ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1;
function hex(b) { const o = []; let h = -1; for (const c of b) { if (c === 62) break; const v = hexv(c); if (v < 0) continue; if (h < 0) h = v; else { o.push(h << 4 | v); h = -1; } } if (h >= 0) o.push(h << 4); return Uint8Array.from(o); }
function png(b, col) { const row = col + 1, n = Math.floor(b.length / row), o = new Uint8Array(n * col); for (let y = 0; y < n; y++) { const t = b[y * row]; for (let x = 0; x < col; x++) { const v = b[y * row + 1 + x], a = x ? o[y * col + x - 1] : 0, u = y ? o[(y - 1) * col + x] : 0; o[y * col + x] = t === 0 ? v : t === 1 ? v + a : t === 2 ? v + u : t === 3 ? v + (a + u >> 1) : v + u; } } return o; } // xref 스트림은 구성 요소가 1바이트라 이걸로 된다

// ── 보호된 파일. 여는 암호가 없고 글 복사가 허용된 것만 푼다(표준 보호 방식 R2~R4)
const cat = (...L) => { const o = new Uint8Array(L.reduce((n, x) => n + x.length, 0)); let k = 0; for (const x of L) { o.set(x, k); k += x.length; } return o; };
function md5(m) {
  const R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21], n = (m.length + 8 >> 6) + 1, b = new Uint8Array(n * 64), v = new DataView(b.buffer), h = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476]; b.set(m); b[m.length] = 128; v.setUint32(n * 64 - 8, m.length * 8, true);
  for (let o = 0; o < n * 64; o += 64) { let [A, B, C, D] = h; for (let i = 0; i < 64; i++) { const q = i >> 4, f = q === 0 ? B & C | ~B & D : q === 1 ? D & B | ~D & C : q === 2 ? B ^ C ^ D : C ^ (B | ~D), g = q === 0 ? i : q === 1 ? (5 * i + 1) % 16 : q === 2 ? (3 * i + 5) % 16 : 7 * i % 16, x = A + f + (Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0) + v.getInt32(o + g * 4, true) | 0, r = R[q * 4 + i % 4]; A = D; D = C; C = B; B = B + (x << r | x >>> 32 - r) | 0; } h[0] = h[0] + A | 0; h[1] = h[1] + B | 0; h[2] = h[2] + C | 0; h[3] = h[3] + D | 0; }
  const o = new Uint8Array(16), w = new DataView(o.buffer); h.forEach((x, i) => w.setInt32(i * 4, x, true)); return o;
}
function rc4(k, b) { const S = new Uint8Array(256).map((_, i) => i), o = new Uint8Array(b.length); for (let i = 0, j = 0; i < 256; i++) { j = j + S[i] + k[i % k.length] & 255; [S[i], S[j]] = [S[j], S[i]]; } for (let n = 0, i = 0, j = 0; n < b.length; n++) { i = i + 1 & 255; j = j + S[i] & 255; [S[i], S[j]] = [S[j], S[i]]; o[n] = b[n] ^ S[S[i] + S[j] & 255]; } return o; }
let AES = null; const x2 = a => a << 1 ^ (a & 128 ? 0x11b : 0), gm = (a, n) => { let r = 0; for (; n; n >>= 1, a = x2(a)) if (n & 1) r ^= a; return r & 255; };
function aes(k, b) { // CBC. 앞 16바이트가 첫 값이고 끝의 채움을 뗀다
  if (!AES) { const S = new Uint8Array(256), I = new Uint8Array(256); let p = 1, q = 1; do { p = (p ^ x2(p)) & 255; q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 128) q ^= 9; const r = n => (q << n | q >> 8 - n) & 255; S[p] = q ^ r(1) ^ r(2) ^ r(3) ^ r(4) ^ 99; } while (p !== 1); S[0] = 99; S.forEach((v, i) => I[v] = i); AES = { S, I, M: [14, 11, 13, 9].map(n => new Uint8Array(256).map((_, i) => gm(i, n))) }; }
  const { S, I, M } = AES, nk = k.length >> 2, nr = nk + 6, W = new Uint8Array(16 * (nr + 1)); W.set(k); for (let i = nk, c = 1; i < 4 * (nr + 1); i++) { let t = [...W.subarray(i * 4 - 4, i * 4)]; if (i % nk === 0) { t = [S[t[1]] ^ c, S[t[2]], S[t[3]], S[t[0]]]; c = x2(c) & 255; } else if (nk > 6 && i % nk === 4) t = t.map(x => S[x]); for (let j = 0; j < 4; j++) W[i * 4 + j] = W[(i - nk) * 4 + j] ^ t[j]; }
  const n = Math.max(0, (b.length >> 4) - 1), o = new Uint8Array(n * 16), s = new Uint8Array(16), t = new Uint8Array(16);
  for (let q = 0; q < n; q++) { const at = 16 + q * 16; for (let i = 0; i < 16; i++) s[i] = b[at + i] ^ W[nr * 16 + i]; for (let r = nr - 1; r >= 0; r--) { for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) t[(c + i) % 4 * 4 + i] = I[s[c * 4 + i]]; for (let i = 0; i < 16; i++) t[i] ^= W[r * 16 + i]; if (r) for (let c = 0; c < 16; c += 4) for (let i = 0; i < 4; i++) s[c + i] = M[0][t[c + i]] ^ M[1][t[c + (i + 1) % 4]] ^ M[2][t[c + (i + 2) % 4]] ^ M[3][t[c + (i + 3) % 4]]; else s.set(t); } for (let i = 0; i < 16; i++) o[q * 16 + i] = s[i] ^ b[at - 16 + i]; }
  const z = o[o.length - 1]; return z > 0 && z <= 16 ? o.subarray(0, o.length - z) : o;
}
const PAD = hex([...'28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A'].map(c => c.charCodeAt(0)));
/** 여는 암호 없이 열리고 복사가 허용되었으면 (번호, 세대, 바이트) → 푼 바이트, 아니면 null */
function unlock(E, id) {
  const R = E?.R, V = E?.V, P = E?.P | 0; if (E?.Filter !== '/Standard' || !(V === 1 || V === 2 || V === 4) || !(P & 16) || !(E.O instanceof Uint8Array)) return null; const cf = V === 4 ? E.CF?.[String(E.StmF || '').slice(1)]?.CFM : '/V2', n = V === 1 ? 5 : V === 4 ? 16 : (E.Length || 40) / 8; if (V === 4 && E.StmF !== '/Identity' && !cf) return null;
  let k = md5(cat(PAD, E.O.subarray(0, 32), Uint8Array.of(P, P >> 8, P >> 16, P >> 24), id, R >= 4 && E.EncryptMetadata === false ? Uint8Array.of(255, 255, 255, 255) : [])).subarray(0, n); if (R >= 3) for (let i = 0; i < 50; i++) k = md5(k).subarray(0, n);
  let u; if (R === 2) u = rc4(k, PAD); else { u = rc4(k, md5(cat(PAD, id))); for (let i = 1; i < 20; i++) u = rc4(k.map(x => x ^ i), u); } if (u.some((x, i) => x !== E.U[i])) return null; if (V === 4 && E.StmF === '/Identity') return (_, __, b) => b;
  const A = cf === '/AESV2'; return (num, gen, b) => { const q = md5(cat(k, Uint8Array.of(num, num >> 8, num >> 16, gen, gen >> 8), A ? Uint8Array.of(115, 65, 108, 84) : [])).subarray(0, Math.min(16, n + 5)); return A ? aes(q, b) : rc4(q, b); };
}

// ── 값 읽기. 이름은 '/Name', 글자열은 Uint8Array, 가리킴은 { r }, 연산자는 { op }
const WS = new Uint8Array(256), DL = new Uint8Array(256); for (const c of [0, 9, 10, 12, 13, 32]) WS[c] = 1; for (const c of '()<>[]{}/%') DL[c.charCodeAt(0)] = 1;
class Lex {
  constructor(b, p = 0) { this.b = b; this.p = p; }
  ws() { const b = this.b; for (;;) { while (WS[b[this.p]] && this.p < b.length) this.p++; if (b[this.p] !== 37) return; while (this.p < b.length && b[this.p] !== 10 && b[this.p] !== 13) this.p++; } }
  word() { const b = this.b, a = this.p; while (this.p < b.length && !WS[b[this.p]] && !DL[b[this.p]]) this.p++; let s = ''; for (let i = a; i < this.p; i++) s += String.fromCharCode(b[i]); return s; }
  str() { const b = this.b, o = []; let d = 1; this.p++; for (; this.p < b.length;) { let c = b[this.p++]; if (c === 92) { c = b[this.p++]; const i = 'nrtbf'.indexOf(String.fromCharCode(c)); if (i >= 0) o.push([10, 13, 9, 8, 12][i]); else if (c >= 48 && c <= 55) { let v = c - 48; for (let j = 0; j < 2 && b[this.p] >= 48 && b[this.p] <= 55; j++) v = v * 8 + b[this.p++] - 48; o.push(v & 255); } else if (c === 13) { if (b[this.p] === 10) this.p++; } else if (c !== 10) o.push(c); } else if (c === 40) { d++; o.push(c); } else if (c === 41) { if (!--d) break; o.push(c); } else o.push(c); } return Uint8Array.from(o); }
  val() {
    this.ws(); const b = this.b, c = b[this.p]; if (this.p >= b.length) return undefined;
    if (c === 47) { this.p++; return '/' + this.word().replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))); }
    if (c === 40) return this.str();
    if (c === 60) { if (b[this.p + 1] === 60) { this.p += 2; const o = Object.create(null); for (;;) { this.ws(); if (this.p >= b.length) return o; if (b[this.p] === 62) { this.p += 2; return o; } const k = this.val(); if (typeof k !== 'string') { if (k === undefined || k?.op) return o; continue; } o[k.slice(1)] = this.val(); } } const e = b.indexOf(62, this.p), z = e < 0 ? b.length : e, s = hex(b.subarray(this.p + 1, z)); this.p = z + 1; return s; }
    if (c === 91) { this.p++; const o = []; for (;;) { this.ws(); if (this.p >= b.length) return o; if (b[this.p] === 93) { this.p++; return o; } const v = this.val(); if (v === undefined) return o; o.push(v); } }
    if (DL[c]) { this.p++; return { op: String.fromCharCode(c) }; }
    const w = this.word(); if (/^[+-]?(\d+\.?\d*|\.\d+)(-\d*)?$/.test(w)) { const n = parseFloat(w); if (/^\d+$/.test(w)) { const q = this.p; this.ws(); if (b[this.p] >= 48 && b[this.p] <= 57) { const g = this.word(); this.ws(); if (/^\d+$/.test(g) && b[this.p] === 82 && (WS[b[this.p + 1]] || DL[b[this.p + 1]] || this.p + 1 >= b.length)) { this.p++; return { r: n }; } } this.p = q; } return n; }
    return w === 'true' ? true : w === 'false' ? false : w === 'null' ? null : { op: w };
  }
}
const bin = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return s; };

class Pdf {
  constructor(b) {
    this.b = b; this.o = new Map(); this.enc = false; this.root = null; this.open = null; let E = null, id = null; const s = bin(b), re = /(\d+)\s+(\d+)\s+obj/g, packs = [];
    for (let m; m = re.exec(s);) {
      const x = new Lex(b, re.lastIndex), v = x.val(), e = { v, at: m.index, id: [+m[1], +m[2]] }; x.ws();
      if (v && typeof v === 'object' && !v.op && s.startsWith('stream', x.p)) { let a = x.p + 6; if (b[a] === 13) a++; if (b[a] === 10) a++; let z = typeof v.Length === 'number' ? a + v.Length : -1; if (z < 0 || !/^\s{0,2}endstream/.test(s.slice(z, z + 12))) { z = s.indexOf('endstream', a); if (z < 0) z = b.length; else if (b[z - 1] === 10) z -= b[z - 2] === 13 ? 2 : 1; } e.s = [a, z]; re.lastIndex = Math.max(z, x.p); } else re.lastIndex = Math.max(x.p - 1, re.lastIndex);
      this.o.set(+m[1], e); if (v?.Type === '/ObjStm') packs.push(e); if (v?.Type === '/XRef') { if (v.Encrypt) E = v.Encrypt; if (v.ID) id = v.ID; if (v.Root) this.root = v.Root; }
    }
    for (const m of s.matchAll(/trailer/g)) { const v = new Lex(b, m.index + 7).val(); if (v?.Encrypt) E = v.Encrypt; if (v?.ID) id = v.ID; if (v?.Root) this.root = v.Root; }
    if (E) { this.open = unlock(this.get(E), this.get(id)?.[0] || new Uint8Array()); if (!this.open) { this.enc = true; return; } }
    for (const e of packs) { const d = this.data(e), x = new Lex(d), n = this.get(e.v.N), f = this.get(e.v.First), H = []; for (let i = 0; i < n; i++) H.push([x.val(), x.val()]); for (const [num, off] of H) { const old = this.o.get(num); if (typeof num === 'number' && (!old || old.at < e.at)) this.o.set(num, { v: new Lex(d, f + off).val(), at: e.at }); } }
  }
  ent(x) { for (let i = 0; i < 12 && x?.r !== undefined; i++) { const e = this.o.get(x.r); if (!e || e.s) return e || null; x = e.v; } return x && typeof x === 'object' ? { v: x } : null; }
  get(x) { for (let i = 0; i < 12 && x?.r !== undefined; i++) x = this.o.get(x.r)?.v; return x ?? null; }
  data(e) { if (!e?.s) return new Uint8Array(); if (e.d) return e.d; let d = this.b.subarray(...e.s); if (this.open && e.v.Type !== '/XRef') d = this.open(...e.id, d); const F = [this.get(e.v.Filter)].flat().map(f => this.get(f)).filter(Boolean), P = [this.get(e.v.DecodeParms)].flat().map(p => this.get(p)); F.forEach((f, i) => { const p = P[i]; if (f === '/FlateDecode' || f === '/Fl') d = inflate(d); else if (f === '/LZWDecode' || f === '/LZW') d = lzw(d, this.get(p?.EarlyChange) ?? 1); else if (f === '/ASCII85Decode' || f === '/A85') d = a85(d); else if (f === '/ASCIIHexDecode' || f === '/AHx') d = hex(d); else d = new Uint8Array(); if (this.get(p?.Predictor) >= 10) d = png(d, this.get(p.Columns) || 1); }); return e.d = d; }
  pages() {
    const out = [], seen = new Set(), walk = (ref, inh) => { const d = this.get(ref); if (!d || seen.has(d) || out.length > 400) return; seen.add(d); const h = { res: d.Resources ?? inh.res, rot: d.Rotate ?? inh.rot, box: d.MediaBox ?? inh.box }, K = this.get(d.Kids); if (Array.isArray(K)) K.forEach(k => walk(k, h)); else out.push({ d, ...h }); }, c = this.get(this.root), P = c?.Pages || [...this.o.values()].find(e => e.v?.Type === '/Catalog')?.v.Pages; if (P) walk(P, {});
    if (!out.length) for (const e of this.o.values()) if (e.v?.Type === '/Page') out.push({ d: e.v, res: e.v.Resources, rot: e.v.Rotate, box: e.v.MediaBox }); return out;
  }
}

// ── 글꼴: 바이트 → 글자와 너비
const num = b => { let v = 0; for (const x of b) v = v * 256 + x; return v; }, u16 = b => { let s = ''; for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode(b[i] << 8 | b[i + 1]); return s; };
/** ToUnicode 같은 CMap. m[길이] 는 코드 → 글자 */
function cmap(d) {
  const m = { 1: new Map(), 2: new Map(), 3: new Map(), 4: new Map() }, x = new Lex(d); let L = [], any = false; const len = new Set();
  for (let v; (v = x.val()) !== undefined;) { if (!v?.op) { L.push(v); if (L.length > 4000) L = L.slice(-2000); continue; }
    if (/^begin(bf|codespace)/.test(v.op)) { L = []; continue; }
    if (v.op === 'endcodespacerange') for (const s of L) if (s?.length) len.add(s.length);
    if (v.op === 'endbfchar') { for (let i = 0; i + 1 < L.length; i += 2) if (m[L[i]?.length] && L[i + 1] instanceof Uint8Array) { m[L[i].length].set(num(L[i]), u16(L[i + 1])); any = true; } }
    if (v.op === 'endbfrange') for (let i = 0; i + 2 < L.length; i += 3) { const a = L[i], z = L[i + 1], t = L[i + 2]; if (!m[a?.length]) continue; const p = num(a), q = Math.min(num(z), p + 65535); any = true; for (let c = p; c <= q; c++) { if (Array.isArray(t)) { if (t[c - p]) m[a.length].set(c, u16(t[c - p])); } else if (t instanceof Uint8Array) { const s = u16(t); m[a.length].set(c, s.slice(0, -1) + String.fromCharCode(s.charCodeAt(s.length - 1) + c - p)); } } }
    L = []; }
  return any ? { m, len: len.size ? Math.min(...len) === 1 && len.size > 1 ? 0 : [...len][0] : 0 } : null;
}
// 글꼴 파일 속의 cmap 표를 거꾸로 읽어 글자 번호를 찾는다. ToUnicode 가 없는 글꼴에 쓴다
function gidMap(d) {
  const m = new Map(); if (d.length < 12) return m; const v = new DataView(d.buffer, d.byteOffset, d.byteLength), n = v.getUint16(4); let at = 0; for (let i = 0; i < n && 28 + i * 16 <= d.length; i++) if (v.getUint32(12 + i * 16) === 0x636d6170) at = v.getUint32(20 + i * 16); if (!at || at + 4 > d.length) return m;
  try { const T = Array.from({ length: v.getUint16(at + 2) }, (_, i) => [v.getUint16(at + 4 + i * 8), v.getUint16(at + 6 + i * 8), at + v.getUint32(at + 8 + i * 8)]).filter(t => t[0] === 3 && (t[1] === 1 || t[1] === 10) || t[0] === 0), put = (g, u) => { if (g && !m.has(g)) m.set(g, String.fromCodePoint(u)); };
    for (const [, , p] of T) { const f = v.getUint16(p); if (f === 4) { const s = v.getUint16(p + 6) / 2; for (let i = 0; i < s; i++) { const e = v.getUint16(p + 14 + i * 2), a = v.getUint16(p + 16 + s * 2 + i * 2), dl = v.getInt16(p + 16 + s * 4 + i * 2), ro = p + 16 + s * 6 + i * 2, r = v.getUint16(ro); for (let c = a; c <= e && c < 0xffff; c++) { const g = r ? v.getUint16(ro + r + (c - a) * 2) : c; if (g) put(g + dl & 0xffff, c); } } } else if (f === 12) { const k = v.getUint32(p + 12); for (let i = 0; i < k; i++) { const a = v.getUint32(p + 16 + i * 12), z = v.getUint32(p + 20 + i * 12), g = v.getUint32(p + 24 + i * 12); for (let c = a; c <= z && c - a < 70000; c++) put(g + c - a, c); } } }
  } catch { /* 잘린 글꼴 */ } return m;
}
const GL = { space: ' ', exclam: '!', quotedbl: '"', numbersign: '#', dollar: '$', percent: '%', ampersand: '&', quotesingle: "'", parenleft: '(', parenright: ')', asterisk: '*', plus: '+', comma: ',', hyphen: '-', minus: '-', period: '.', slash: '/', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', colon: ':', semicolon: ';', less: '<', equal: '=', greater: '>', question: '?', at: '@', bracketleft: '[', bracketright: ']', underscore: '_', asciitilde: '~', bullet: '•', endash: '–', emdash: '—', quoteleft: '‘', quoteright: '’', quotedblleft: '“', quotedblright: '”', degree: '°', lessequal: '≤', greaterequal: '≥', periodcentered: '·', middot: '·', fi: 'fi', fl: 'fl', ff: 'ff', ffi: 'ffi', ffl: 'ffl', mu: 'µ', registered: '®', trademark: '™', nbspace: ' ' };
const name = n => GL[n] ?? (/^uni[0-9A-F]{4}/i.test(n) ? String.fromCharCode(parseInt(n.slice(3, 7), 16)) : /^u[0-9A-F]{4,6}$/i.test(n) ? String.fromCodePoint(parseInt(n.slice(1), 16)) : n.length === 1 ? n : '');
let KR = null; const krs = () => KR ||= new TextDecoder('euc-kr');
function fontOf(pdf, ref) {
  const f = pdf.get(ref); if (!f) return null; if (f.$f) return f.$f; const T0 = f.Subtype === '/Type0', tu = pdf.ent(f.ToUnicode), cm = tu?.s ? cmap(pdf.data(tu)) : null; let read;
  if (T0) {
    const d = pdf.get(pdf.get(f.DescendantFonts)?.[0]) || {}, dw = pdf.get(d.DW) ?? 1000, W = new Map(), a = pdf.get(d.W) || []; for (let i = 0; i < a.length;) { const c = pdf.get(a[i]), n = pdf.get(a[i + 1]); if (Array.isArray(n)) { n.forEach((w, j) => W.set(c + j, pdf.get(w))); i += 2; } else { const w = pdf.get(a[i + 2]); for (let j = c; j <= n && j - c < 70000; j++) W.set(j, w); i += 3; } }
    const e = pdf.get(f.Encoding), en = typeof e === 'string' ? e : '', uc = /UCS2|UTF16/.test(en), kr = /KSC(ms|pc)?-/.test(en); let g = null; if (!cm && !uc && !kr) { const fd = pdf.get(d.FontDescriptor), ff = pdf.ent(fd?.FontFile2); if (ff?.s) g = gidMap(pdf.data(ff)); const cg = pdf.ent(d.CIDToGIDMap); if (g && cg?.s) { const t = pdf.data(cg), o = new Map(); for (let i = 0; i + 1 < t.length; i += 2) { const u = g.get(t[i] << 8 | t[i + 1]); if (u) o.set(i / 2, u); } g = o; } }
    read = b => { const o = []; for (let i = 0; i < b.length;) { let n = 2, c, u; if (kr) { n = b[i] < 0x81 ? 1 : 2; u = krs().decode(b.subarray(i, i + n)); c = num(b.subarray(i, i + n)); } else { if (cm && !cm.len && cm.m[1].has(b[i]) && !cm.m[2].has(b[i] << 8 | b[i + 1])) n = 1; else if (cm?.len === 1) n = 1; c = num(b.subarray(i, i + n)); u = cm?.m[n]?.get(c) ?? (uc ? String.fromCharCode(c) : g?.get(c)); } o.push({ u, w: kr ? (n === 1 ? 500 : 1000) : W.get(c) ?? dw, sp: n === 1 && c === 32 }); i += n; } return o; };
  } else {
    const fc = pdf.get(f.FirstChar) || 0, W = pdf.get(f.Widths) || [], fd = pdf.get(f.FontDescriptor), mw = pdf.get(fd?.MissingWidth) || 0, e = pdf.get(f.Encoding), base = typeof e === 'string' ? e : pdf.get(e?.BaseEncoding), all = new Uint8Array(256).map((_, i) => i), t = [...new TextDecoder(base === '/MacRomanEncoding' ? 'macintosh' : 'windows-1252').decode(all)], D = pdf.get(e?.Differences); if (Array.isArray(D)) { let c = 0; for (const x of D) if (typeof x === 'number') c = x; else if (typeof x === 'string') t[c++] = name(x.slice(1)); }
    const sc = f.Subtype === '/Type3' ? Math.abs((pdf.get(f.FontMatrix) || [.001])[0]) * 1000 : 1, blind = f.Subtype === '/Type3' && !cm && !D;
    read = b => [...b].map(c => ({ u: cm?.m[1].get(c) ?? cm?.m[2].get(c) ?? (blind ? undefined : t[c]), w: (pdf.get(W[c - fc]) ?? (mw || 500)) * sc, sp: c === 32 }));
  }
  return f.$f = read;
}

// ── 쪽의 그리기 명령을 따라가며 글자의 자리를 모은다
const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
function run(pdf, d, res, ctm, out, depth = 0) {
  const x = new Lex(d), Q = [], R = pdf.get(res) || {}, F = pdf.get(R.Font) || {}, O = pdf.get(R.XObject) || {}; let A = [], g = { m: ctm, f: null, s: 1, c: 0, w: 0, z: 1, l: 0, r: 0 }, tm = [1, 0, 0, 1, 0, 0], tl = tm;
  const show = b => { if (!g.f || !(b instanceof Uint8Array)) return; const G = g.f(b), t0 = mul([g.s * g.z, 0, 0, g.s, 0, g.r], mul(tm, g.m)); let s = '', dx = 0; for (const c of G) { if (c.u === undefined) { out.miss++; s += '\ufffd'; } else s += c.u; dx += (c.w / 1000 * g.s + g.c + (c.sp ? g.w : 0)) * g.z; } const h = Math.hypot(t0[2], t0[3]), lie = Math.abs(t0[1]) > Math.abs(t0[0]) * .2; tm = mul([1, 0, 0, 1, dx, 0], tm); if (!s || !h || lie) return; const e = mul(tm, g.m); out.L.push({ x: t0[4], y: t0[5], e: e[4], h, s }); out.n += s.length; }, nl = () => { tl = mul([1, 0, 0, 1, 0, -g.l], tl); tm = tl; };
  for (let v; (v = x.val()) !== undefined;) {
    if (!v?.op) { A.push(v); if (A.length > 200) A.shift(); continue; } const a = A; A = [];
    switch (v.op) {
      case 'q': Q.push({ ...g }); break; case 'Q': if (Q.length) g = Q.pop(); break; case 'cm': if (a.length >= 6) g.m = mul(a.slice(-6), g.m); break;
      case 'BT': tm = tl = [1, 0, 0, 1, 0, 0]; break; case 'Tf': g.f = fontOf(pdf, F[String(a[0]).slice(1)]); g.s = a[1] || 0; break;
      case 'Tm': if (a.length >= 6) tm = tl = a.slice(-6); break; case 'Td': tl = mul([1, 0, 0, 1, a[0] || 0, a[1] || 0], tl); tm = tl; break; case 'TD': g.l = -a[1]; tl = mul([1, 0, 0, 1, a[0] || 0, a[1] || 0], tl); tm = tl; break; case 'T*': nl(); break;
      case 'Tc': g.c = a[0] || 0; break; case 'Tw': g.w = a[0] || 0; break; case 'Tz': g.z = (a[0] || 100) / 100; break; case 'TL': g.l = a[0] || 0; break; case 'Ts': g.r = a[0] || 0; break;
      case 'Tj': show(a[0]); break; case "'": nl(); show(a[0]); break; case '"': g.w = a[0] || 0; g.c = a[1] || 0; nl(); show(a[2]); break;
      case 'TJ': for (const e of Array.isArray(a[0]) ? a[0] : []) if (typeof e === 'number') tm = mul([1, 0, 0, 1, -e / 1000 * g.s * g.z, 0], tm); else show(e); break;
      case 'BI': { const s = x.b; let p = x.p; for (; p < s.length - 2; p++) if (s[p] === 69 && s[p + 1] === 73 && WS[s[p - 1]] && (WS[s[p + 2]] || p + 2 >= s.length)) break; x.p = p + 2; break; }
      case 'Do': { const e = pdf.ent(O[String(a[0]).slice(1)]); if (e?.s && e.v.Subtype === '/Form' && depth < 8) run(pdf, pdf.data(e), e.v.Resources ?? res, mul((pdf.get(e.v.Matrix) || [1, 0, 0, 1, 0, 0]).map(n => pdf.get(n)), g.m), out, depth + 1); break; }
    }
  }
}
/** 같은 높이의 조각을 한 줄로 잇는다. 넓은 틈(다른 칸)은 빈칸 세 개로 둔다 */
function lines(L) {
  const R = []; for (const c of [...L].sort((a, b) => b.y - a.y || a.x - b.x)) { const r = R.findLast(r => Math.abs(r.y - c.y) < .38 * Math.min(r.h, c.h)); if (r) { r.c.push(c); if (c.h > r.h) r.h = c.h; } else R.push({ y: c.y, h: c.h, c: [c] }); if (R.length > 6000) break; }
  return R.sort((a, b) => b.y - a.y).map(r => { const C = r.c.sort((a, b) => a.x - b.x), K = []; for (const c of C) { if (K.slice(-6).some(k => k.s === c.s && Math.abs(k.x - c.x) < .16 * c.h)) continue; K.push(c); } let s = '', e = null; for (const c of K) { if (e !== null) { const gap = c.x - e; if (gap > 1.6 * c.h) s = s.trimEnd() + '   '; else if (gap > .2 * c.h && !/\s$/.test(s) && !/^\s/.test(c.s)) s += ' '; } s += c.s; e = e === null ? c.e : Math.max(e, c.e); } return s.replace(/[\u00a0\u2000-\u200a]/g, ' ').replace(/[\u200b\ufeff\u00ad]/g, '').trimEnd(); }).filter(s => s.trim());
}
// 글꼴 탓에 '한'을 '핚', '할'을 '핛'으로 적어 둔 PDF가 많다. 상용 2,350자에 없고 받침이 ㄲ, ㄳ, ㅄ인 글자를 ㄴ, ㄹ, ㅅ으로 되돌린다
let COMMON; function hangul(t) {
  if (!COMMON) { COMMON = new Set(); const d = new TextDecoder('euc-kr'); for (let a = 0xB0; a <= 0xC8; a++) for (let b = 0xA1; b <= 0xFE; b++) COMMON.add(d.decode(new Uint8Array([a, b]))); }
  return t.replace(/[가-힣]/g, c => { if (COMMON.has(c)) return c; const k = c.charCodeAt(0), j = (k - 0xAC00) % 28, n = { 2: 2, 3: 5, 18: 1 }[j]; return n ? String.fromCharCode(k + n) : c; });
}
function pdfText(buf, max = 80) {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); if (!bin(b.subarray(0, 1024)).includes('%PDF-')) return { text: '', n: 0, err: 'bad' };
  let pdf; try { pdf = new Pdf(b); } catch { return { text: '', n: 0, err: 'bad' }; } if (pdf.enc) return { text: '', n: 0, err: 'enc' };
  const P = pdf.pages(), T = []; let n = 0, miss = 0; if (!P.length) return { text: '', n: 0, err: 'bad' };
  for (const p of P.slice(0, max)) {
    const out = { L: [], n: 0, miss: 0 }, box = (pdf.get(p.box) || [0, 0, 595, 842]).map(v => pdf.get(v)), r = ((pdf.get(p.rot) || 0) % 360 + 360) % 360, m = r === 90 ? [0, -1, 1, 0, 0, box[2]] : r === 180 ? [-1, 0, 0, -1, box[2], box[3]] : r === 270 ? [0, 1, -1, 0, box[3], 0] : [1, 0, 0, 1, 0, 0];
    const C = pdf.get(p.d.Contents), S = (Array.isArray(C) ? C : [p.d.Contents]).map(c => pdf.data(pdf.ent(c))), d = new Uint8Array(S.reduce((a, s) => a + s.length + 1, 0)); let k = 0; for (const s of S) { d.set(s, k); k += s.length; d[k++] = 10; }
    try { run(pdf, d, p.res, m, out); } catch { /* 깨진 쪽은 거기까지만 쓴다 */ } n += out.n; miss += out.miss; T.push(lines(out.L).join('\n'));
  }
  const pages = T.map(t => hangul(t.replace(/\ufffd+/g, '\ufffd'))); return { text: pages.join('\n\n'), pages, n: P.length, err: n < 40 ? 'scan' : miss > n * .4 ? 'font' : '' };
}

return { inflate, unlock, hangul, pdfText };
})();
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
const $msds = (() => {
const { byH, catOf, fromH, okCas, tidy } = $ghs;
// MSDS 글(PDF에서 읽었거나 붙여 넣은 글)에서 제품 하나를 읽는다. 짐작한 것과 못 찾은 것은 q 에 적어 사람이 확인하게 한다

const norm = s => String(s || '').replace(/[\u318d・･‧∙•⋅]/g, '·').replace(/[\u2460-\u2473\u2776-\u277f]/g, '|').normalize('NFKC').replace(/[∼〜～]/g, '~').replace(/[‐‑‒–—−]/g, '-').replace(/\r/g, '').replace(/[\t\u00a0\ue000-\uf8ff]/g, ' '); // 끝의 범위는 Wingdings 글머리표
const NONE = /^[\s\-·:()/]*(?:자료\s*없음|해당\s*없음|해당\s*사항\s*없음|없음|적용\s*(?:안\s*됨|되지\s*않음)|자료\s*없슴|N\/?A|not\s*applicable|no\s*data(?:\s*available)?|[-–])?[\s\-·:.()/]*$/i;

// ── 쪽마다 되풀이되는 머리글과 바닥글을 뺀다. 표 가운데에 끼어 이름을 끊는다
function body(pages) {
  if (pages.length < 2) return pages.join('\n'); const key = l => l.replace(/\d+/g, '#').replace(/\s+/g, ' ').trim(), P = pages.map(p => p.split('\n')), n = new Map();
  for (const L of P) for (const k of new Set([...L.slice(0, 9), ...L.slice(-4)].map(key))) n.set(k, (n.get(k) || 0) + 1);
  const need = Math.max(2, Math.ceil(P.length / 2)); return P.map((L, p) => L.filter((l, i) => !(i < 9 && p || i >= L.length - 4 && (p || i > 12)) || NONE.test(l) || n.get(key(l)) < need).join('\n')).join('\n');
}

// ── 16개 항목으로 나눈다. 번호는 맞아야 하고, 번호가 없으면 제목만 있는 줄이어야 한다
const HEAD = ['', '(?:화학)?(?:제품|물질)(?:과|및)?(?:제조|공급|제조자|공급자)?(?:회사|업체|정보)|identification|chemicalproduct|product', '유해성?위험성|위험성?유해성|hazard', '구성성분|구성물질|성분및|조성|성분의명칭|혼합물의성분|composition', '응급조치|응급처치|구급조치|firstaid', '(?:폭발|화재)(?:시|및|의)?(?:화재|폭발)?|소화|소방|fire', '누출|유출|accidental', '(?:안전한)?취급(?:및|과)?저장|저장및취급|취급방법|handling', '노출방지|누출방지및개인|폭로방지|개인보호|exposure', '물리화학|이화학|물리적|물리및화학|physical', '안정성|안전성및반응성|반응성|stability', '독성에|독성정보|독성|toxicolog', '환경에|환경영향|생태|ecolog', '폐기|disposal', '운송|수송|transport', '법적|법규|규제|regulat', '그밖|기타|other'].map(s => s && new RegExp(`^(?:${s})`));
const flat = l => l.toLowerCase().replace(/[\s.,:;·|()[\]<>{}"'*#\-_○◌●■□▶▷◎◆▪※/]/g, ''), ROMAN = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi'];
const BARE = [0, /^화학제품과회사에관한정보$/, /^유해성?위험성$/, /^구성성분의명칭및함유량$/, /^응급조치요령$/, /^폭발화재시대처방법$/, /^누출사고시대처방법$/, /^취급및저장방법$/, /^노출방지및개인보호구$/, /^물리화학적특성$/, /^안정성및반응성$/, /^독성에관한정보$/, /^환경에미치는영향$/, /^폐기시주의사항$/, /^운송에필요한정보$/, /^법적규제현황$/, /^그밖의참고사항$/];
function sections(text) {
  const L = text.split('\n'), F = L.map(flat), at = []; let from = 0; const a = F.findIndex(f => /^2(?:구성성분|성분|조성)/.test(f)), b = F.findIndex((f, i) => i > a && /^3(?:유해성?위험성|위험성?유해성)/.test(f)); if (a > 0 && b > a) { const e = F.findIndex((f, i) => i > b && /^4(?:응급)/.test(f)), one = F.findIndex(f => /^1(?:화학)?제품/.test(f)), S = (i, j) => L.slice(i, j < 0 ? undefined : j).join('\n'), T = sections(L.slice(Math.max(0, e)).join('\n')), O = { 1: S(Math.max(0, one), a), 2: S(b, e), 3: S(a, b) }; return { of: n => O[n] ?? T.of(n), at: [0, 0, a, b], has: n => n in O || T.has(n), old: true }; }
  for (let n = 1; n <= 16; n++) for (let i = from; i < L.length; i++) { const f = F[i]; if (!f) continue; const m = /^(?:제|section)?(\d{1,2}|[ivx]+(?![a-z]))(?:항|장|절)?(.*)$/.exec(f), no = m && (/\d/.test(m[1]) ? +m[1] : ROMAN.indexOf(m[1])); if (m && no === n && HEAD[n].test(m[2]) || BARE[n].test(f)) { at[n] = i; from = i + 1; break; } }
  const of = n => { if (at[n] === undefined) return ''; const e = at.slice(n + 1).find(x => x !== undefined); return L.slice(at[n], e).join('\n'); }; return { of, at, has: n => at[n] !== undefined };
}

// ── 2항. 분류 이름과 구분. 코드(H225)만으로는 구분 1A와 1B를 가릴 수 없어 이름을 함께 읽는다
const squash = s => s.replace(/(?<=구분\s*3\s*[,:(]?\s*)H\s?336/g, '마취').replace(/(?<=구분\s*3\s*[,:(]?\s*)H\s?335/g, '호흡기자극').replace(/H\s?\d{3}[A-Za-z]{0,2}/g, '|').replace(/\n\s*(?:\(?\d{1,2}\s*[.)]|[가나다라마바사아자차카타파하]\s*[.)]|[-·*○◌●■□▶▷◎◆▪|])\s*/g, '|').replace(/[A-Za-z]{2,}/g, '').replace(/물질|구분|카테고리|및\s*혼합물|[\s.,:;·()[\]\-_/=<>]/g, '');
const NAME = { expl: '폭발성', fgas: '인화성가스', aero: '(?:인화성)?에어[로러]졸', ogas: '산화성가스', fliq: '인화성액체', fsol: '인화성고체', self: '자기반응성', pyl: '자연발화성액체', pys: '자연발화성고체', heat: '자기발열성', water: '물반응성|금수성', oliq: '산화성액체', osol: '산화성고체', orgp: '유기과산화물', metal: '금속부식성', skin: '피부부식성?(?:또는|및)?(?:피부)?(?:자극성)?|피부자극성', eye: '심한눈손상성?(?:또는|및)?(?:심한)?눈?(?:자극성)?|눈자극성', resp: '호흡기과민성', sens: '피부과민성', muta: '생식세포변이원성', carc: '발암성', repr: '생식독성', once: '특정표적장기(?:전신)?독성(?:1회|단회|일회)노출?', many: '특정표적장기(?:전신)?독성반복노출?', aspi: '흡인유해성', ozon: '오존층유해성?' };
function classes(s) {
  const t = squash(norm(s)), out = [], put = (id, i) => { if (i >= 0 && catOf(`${id}:${i}`)) out.push(`${id}:${i}`); }, no = c => +c[0];
  for (const [id, re] of Object.entries(NAME)) for (const m of t.matchAll(new RegExp(`(?:${re})(1[ABC]?|2[AB]?|[3-5]|등급1[1-5]|불안정|형식[A-G]|수유)([가-힣]{0,14})`, 'g'))) {
    const c = m[1], x = m[2]; if (/^등급/.test(c)) { if (id === 'expl') put(id, +c[3]); continue; } if (c === '불안정') { if (id === 'expl') put(id, 0); continue; } if (/^형식/.test(c)) { if (id === 'self' || id === 'orgp') put(id, { A: 0, B: 1, C: 2, D: 2, E: 3, F: 3 }[c[2]] ?? -1); continue; } if (c === '수유') { if (id === 'repr') put(id, 3); continue; }
    if (id === 'expl' || id === 'self' || id === 'orgp') continue; if (id === 'eye') put(id, no(c) === 1 ? 0 : c === '2B' ? 2 : no(c) === 2 ? 1 : -1); else if (/^(muta|carc|repr)$/.test(id)) put(id, c === '1A' ? 0 : no(c) === 1 ? 1 : no(c) === 2 ? 2 : -1);
    else if (id === 'once') { if (no(c) < 3) put(id, no(c) - 1); else if (no(c) === 3) { const a = /마취|졸음|현기증/.test(x), b = /호흡|자극/.test(x); if (a) put(id, 3); if (b || !a) put(id, 2); } } else put(id, no(c) - 1);
  }
  const ROUTE = { 경구: 'oral', 경피: 'derm', 흡입: 'inha' }; for (const m of t.matchAll(/급성독성((?:(?:경구|경피|흡입(?:증기|가스|분진및미스트|분진미스트|분진|미스트)?)[1-5][가-힣]{0,4}?)+)/g)) for (const r of m[1].matchAll(/(경구|경피|흡입)[^\d]*([1-5])/g)) put(ROUTE[r[1]], +r[2] - 1);
  for (const m of t.matchAll(/급성(경구|경피|흡입)독성(?:증기|가스|분진및미스트|분진미스트|분진|미스트)?([1-4])/g)) put(ROUTE[m[1]], +m[2] - 1); for (const m of t.matchAll(/급성독성([1-4])(경구|경피|흡입)/g)) put(ROUTE[m[2]], +m[1] - 1);
  for (const m of t.matchAll(/(급성|만성|단기|장기)?수생환경유해성?((?:(?:단기|장기)?(?:급성|만성)?[1-4])+)/g)) for (const r of m[2].matchAll(/(급성|만성)?([1-4])/g)) { const k = r[1] || (/급성|단기/.test(m[1] || '') ? '급성' : '만성'); if (k === '만성') put('aqua', +r[2]); else if (r[2] === '1') put('aqua', 0); }
  for (const m of t.replace(/(?<!고압가스[^|]{0,8})압축가스(?=(?:냉동액화|액화|용해)가스)/g, '고압가스').matchAll(/(냉동액화|압축|액화|용해)가스/g)) if (/고압가스/.test(m.input.slice(Math.max(0, m.index - 12), m.index))) put('pgas', ['압축', '액화', '냉동액화', '용해'].indexOf(m[1]));
  return tidy(out);
}
const codesOf = s => [...new Set([...s.matchAll(/H\s?([2-4]\d{2})(?!\d)/g)].map(m => 'H' + m[1]))].filter(byH);
const warnsOf = s => [...new Set([...s.matchAll(/P\s?([2-5]\d{2})(?:\s*\+\s*P\s?([2-5]\d{2}))?(?:\s*\+\s*P\s?([2-5]\d{2}))?(?:\s*\+\s*P\s?([2-5]\d{2}))?(?!\d)/g)].map(m => m.slice(1).filter(Boolean).map(x => 'P' + x).join('+')))];
/** 코드가 하나도 없는 옛 서식은 문구로 찾는다. 긴 문구부터 지워 가며 견준다 */
function byText(s, PH) { let t = s.replace(/[\s·.,/]/g, ''); const out = []; for (const [k, v] of Object.entries(PH || {}).filter(x => /^H\d{3}$/.test(x[0])).map(([k, v]) => [k, v.replace(/\(.*?\)/g, '').replace(/[\s·.,/]/g, '')]).filter(x => x[1].length > 6).sort((a, b) => b[1].length - a[1].length)) if (t.includes(v)) { out.push(k); t = t.split(v).join('|'); } return out; }

// ── 3항. 성분 표. 칸은 빈칸 세 개로 떨어져 있다
const CASRE = /(?<![\d-])(\d{2,7})\s*-\s*(\d{2})\s*-\s*0?(\d)(?![\d-])/g, cells = s => s.split(/\s{3,}/).map(x => x.trim()).filter(Boolean);
const NUM = '\\d{1,3}(?:[.,]\\d+)?', PCT = new RegExp(`^(?:약|ca\\.?|approx\\.?|평균|최대|최소|max\\.?|min\\.?|up\\s*to)?\\s*[<>≤≥≦≧=~]*\\s*${NUM}\\s*(?:[%<>≤≥≦≧=~\\-\\s]|이상|이하|초과|미만|to|및|wt|vol|중량|부피|무게|\\(?w\\/w\\)?|\\(?v\\/v\\)?|\\(?w\\/v\\)?|\\(|\\)|${NUM})*$`, 'i'), WORD = /^(?:잔\s*량|잔여량?|나머지|잔부|balance|bal\.?|remainder|rem\.?|rest)\s*(?:\([^)]{0,12}\))?$/i;
const isPct = c => WORD.test(c) || PCT.test(c) && !/^\d{1,3}$/.test(c) || /^(?:100|[1-9]?\d)$/.test(c), ids = s => s.replace(/\b(?:KE|EC|EU|ENCS|TSCA)\s*-?\s?\d[\d-]*/gi, '   ').replace(/(?<![\d.])\d{1,6}-\d{1,10}-\d{1,6}(?:-[\dX]+)?(?![\d.])/gi, '   ').replace(/제\s*\d{2}-\d{3,4}-?\d*\s*호?/g, '   ');
const tight = s => s.replace(/([<>≤≥≦≧=~])\s+(?=[\d<>≤≥=])/g, '$1 ').replace(/(\d)\s+(?=%|~|-\s*[<>≤≥\d])/g, '$1 ').replace(/-\s+(?=[<>≤≥\d])/g, '- ');
const SECRET = /영업\s*(?:상\s*)?비밀|비공개|대외비|기밀|대체\s*자료|trade\s*secret|proprietary|confidential/i, HEADROW = /CAS|함유량|함량|물질명|관용명|이명|성분명|식별번호/i, tidyPct = s => WORD.test(s.trim()) ? (/\d/.test(s) ? s.replace(/^[^\d<>≤≥=]+|\)\s*$/g, '') : '나머지') : s.replace(/^\s*(?:최대|max\.?|up\s*to)\s*(?=\d)/i, '≤').replace(/^\s*(?:최소|min\.?)\s*(?=\d)/i, '≥').replace(/퍼센트/g, '%').replace(/\s*(?:\(?(?:w\/w|v\/v|w\/v)\)?|wt|vol|중량|부피|무게)\s*/gi, ' ').replace(/\(\s*\)?|\)/g, ' ').replace(/\s+/g, ' ').trim();
/** 8항부터 "- [물질명] : 값"으로 성분을 차례대로 되풀이해 적는 서식이 많다. 표에서 끊긴 이름을 여기서 얻는다 */
function listed(text) { const out = []; for (const m of text.matchAll(/^[ \t]*[-○·*]\s*\[(.{2,240}?)\s*\]\s*:/gms)) { const n = m[1].replace(/\s+/g, ' ').trim(); if (out.at(-1) === n) continue; if (out.includes(n)) break; out.push(n); } return out; }
/** 함유량 칸이 여러 개인 표. 한 자료에 여러 제품을 적은 것이라 첫 칸이 맞는지 사람이 보아야 한다 */
const manyCols = s => s.split('\n').filter(l => { const m = [...l.matchAll(CASRE)]; return m.length === 1 && cells(tight(ids(l.slice(m[0].index + m[0][0].length)))).filter(isPct).length > 1; }).length > 1;
function mixOf(sec, X, later = '') {
  const L = sec.split('\n'), used = new Set(), rows = [], H = L.find(l => /CAS/i.test(l) && /함유|함량|농도|%|content|conc/i.test(l) && !(l.match(CASRE) || []).length) || '', first = H && H.search(/함유|함량|농도|content|conc/i) < H.search(/CAS/i);
  const name = s => { const c = cells(s.replace(/CAS\s*-?\s*(?:No\.?|번호|number|#)?\s*[:.]?/gi, '   ').replace(/(?:화학\s*)?(?:물질|성분)\s*명\s*:/g, '   ')).map(x => x.replace(/^[·|\-○◌*]\s*|^\d{1,2}[.)]\s+/, '').trim()).filter(x => x && !NONE.test(x) && !/^\d{1,2}$/.test(x)); return c[0] || ''; };
  L.forEach((l, i) => {
    const ms = [...l.matchAll(CASRE)].filter(m => okCas(`${m[1]}-${m[2]}-${m[3]}`)); if (!ms.length) return; used.add(i);
    ms.forEach((m, j) => {
      const cas = `${m[1]}-${m[2]}-${m[3]}`, before = l.slice(j ? ms[j - 1].index + ms[j - 1][0].length : 0, m.index), after = tight(ids(l.slice(m.index + m[0].length, ms[j + 1]?.index))).replace(/^\s*[/,)]\s*/, '   '), A = cells(after), B = cells(ids(before));
      let pct = '', nm = name(before); if (first) { const b = B.filter((c, k) => k && isPct(c)).at(-1); if (b) { pct = b; if (nm === b) nm = ''; } } if (!pct) pct = A.find(isPct) || ''; if (!nm) { const c = A[0] || ''; if (c && !isPct(c) && !NONE.test(c) && !/^(?:EC|EINECS|REACH|KE|등록|식별)/i.test(c) && c.length > 1) nm = c; } // CAS 번호가 먼저 나오는 표
      if (!pct && !first && i > 1 && !used.has(i - 1)) { const u = cells(tight(L[i - 1])), q = u.length > 1 && isPct(u.at(-1)) ? u : []; if (q.length) { pct = q.at(-1); if (!nm) nm = q[0]; used.add(i - 1); } }
      if (!pct) pct = (after.match(new RegExp(`[<>≤≥≦≧=~]*\\s*${NUM}\\s*%?\\s*(?:이상|초과)?\\s*[-~]\\s*[<>≤≥≦≧=]*\\s*${NUM}\\s*%?\\s*(?:이하|미만)?|[<>≤≥≦≧=]*\\s*${NUM}\\s*%`)) || [''])[0];
      if (/(?:[~-]|이상|초과|>=?|≥)\s*$/.test(pct) || pct && /(?:[~-])\s*$/.test(after.trim())) { const q = cells(ids(L[i + 1] || '')).filter(isPct).at(-1); if (q) { pct += ' ' + q; used.add(i + 1); } } // 함유량이 다음 줄로 넘어간 표
      if (!pct && !first) for (let k = i + 1; k <= i + 3 && k < L.length && !L[k].match(CASRE); k++) { const c = cells(L[k]), v = /함유|함량|농도/.test(L[k]) ? L[k].replace(/^.*?(?:함\s*유\s*량|함\s*량|농\s*도)\s*(?:\([^)]*\))?\s*:?/, '').trim() : c.length === 1 ? c[0] : ''; if (v && isPct(v)) { pct = v; used.add(k); break; } }
      rows.push({ i, cas, nm, pct: tidyPct(pct) });
    });
  });
  // 이름이 여러 줄이면 이어 붙인다. 우리 자료에 있는 물질은 자료의 이름을 쓴다. 가운데 맞춤 표는 이름이 CAS 번호 줄의 위아래로 갈린다
  const HC = H || L.find(l => /CAS/i.test(l) && /물질\s*명|성분\s*명|관용\s*명|이명/.test(l) && !(l.match(CASRE) || []).length) || '', cols = Math.max(1, cells(HC.slice(0, Math.max(0, HC.search(/CAS/i)))).length), one = (i, n = 1) => { if (i < 1 || i >= L.length || used.has(i) || HEADROW.test(L[i]) || L[i].search(CASRE) >= 0) return ''; const c = cells(L[i]); return c.length > 0 && c.length <= n && !c.some(isPct) && !isPct(c[0]) && c[0].length <= 70 && !/^[※*]|상기|본\s*제품|입니다|없음|^\(?주\)|^page|쪽$|^[가나다라마바]\.|항\s*참조|^(?:EINECS|EC|INDEX|REACH|KE)\b|^(?:분류|등록|식별)|[HRP]\s?\d{2,3}\b/i.test(c[0]) ? c[0] : ''; }, num = s => /^\d{1,2}\s*[.)]\s*(?=[가-힣A-Za-z])/.test(s), cut = s => s.replace(/^\d{1,2}\s*[.)]\s*(?=[가-힣A-Za-z])/, '');
  const mid = rows.some(r => !r.nm && one(r.i - 1, cols)) || !!rows[0] && !!one(rows[0].i - 1) && !HEADROW.test(L[rows[0].i - 1]);
  const names = listed(later), semi = s => /\s;\s|;\s*$|^\s*;/.test(s), above = r => { const p = rows[rows.indexOf(r) - 1]?.i ?? 0; for (let k = r.i - 1; k > p && k >= r.i - 7 && !used.has(k); k--) { const c = cells(L[k]); if (c.length > 1 && c.length <= cols && !semi(c[0]) && !c.some(isPct) && !HEADROW.test(L[k])) return k; } return -1; }; // 관용명이 여러 줄이라 이름이 몇 줄 위에 있는 표
  for (const r of rows) { const sub = X?.subs?.[r.cas]; if (sub) { r.nm = sub.ko; r.done = 1; continue; } if (cols > 1 && semi(r.nm || L[r.i - 1] || '')) { const k = above(r); if (k >= 0) { r.nm = cut(cells(L[k])[0]); r.done = 1; used.add(k); continue; } } const B = cells(ids(L[r.i].slice(0, L[r.i].search(CASRE)))).filter(x => !/^\d{1,2}$/.test(x)), wide = r.nm ? 1 : cols, up = one(r.i - 1, wide), dn = one(r.i + 1, wide);
    if (!r.nm && up) { r.nm = cut(up); used.add(r.i - 1); if (dn && !num(dn)) { r.nm += ' ' + dn; used.add(r.i + 1); } r.done = 1; } else if (mid && !first && B.length < cols && up && dn && !num(dn)) { r.nm = `${cut(up)} ${dn}`; used.add(r.i - 1).add(r.i + 1); r.done = 1; } }
  rows.forEach((r, k) => { if (r.done) return; const end = Math.min(rows[k + 1]?.i ?? L.length, r.i + 4); for (let i = r.i + 1; i < end; i++) { const c = one(i); if (!c || num(c)) break; r.nm += ' ' + c; used.add(i); } });
  for (const r of rows) r.nm = cut(r.nm.replace(/([-(]) /g, '$1').trim());
  // CAS 번호를 숨긴 줄
  L.forEach((l, i) => { if (!i || used.has(i) || HEADROW.test(l) || /^\s*[※*]/.test(l)) return; const c = cells(ids(l)), p = c.slice(1).filter(isPct).at(-1); if (!p || c.length < 2 || !(SECRET.test(l) || c.length > 2)) return; const nm = c.find(x => !SECRET.test(x) && !isPct(x) && !NONE.test(x)) || ''; rows.push({ i, cas: '', nm: nm || '영업비밀', pct: tidyPct(p) }); });
  const seen = new Set(), R = rows.sort((a, b) => a.i - b.i).filter(r => !r.cas || !seen.has(r.cas) && seen.add(r.cas)); if (names.length === R.length) R.forEach((r, i) => { if (!X?.subs?.[r.cas] && r.cas) r.nm = names[i]; });
  return R.map(({ cas, nm, pct }) => ({ cas, nm: nm.replace(/[;,]\s*$/, '').slice(0, 90), pct: pct.slice(0, 24), el: '' })).slice(0, 40);
}

// ── 1항. 이름표 뒤의 값을 읽는다. 값이 같은 줄에 없으면 다음 줄을 본다
const BUL = '(?:[\\s·|\\-○◌●■□▶▷◎◆▪*※]|[Oo\u3147\u110b](?=\\s))*', LEAD = `^${BUL}(?:\\(?\\d{1,2}\\s*[.)]\\s*|[가나다라마바사아자차카타파하]\\s*[.)]\\s*)*${BUL}`, LABEL = /^(?:제품의|제품\s*(?:코드|형태|번호|분류)|상품|CAS|화학식|분자식|동의어|기타\s*(?:식별|정보)|권고|권장|웹\s*사이트|사용상|공급자|제조자|유통|수입|주\s*소|회\s*사|담당|긴급|용도|전\s*화|작성|화학제품|정보|팩스|fax|e-?mail|홈페이지|제품\s*정보)/i;
const val = s => s.replace(/^\s*(?:\/|및|,)\s*(?:긴급\s*)?(?:전화|연락|주소)[가-힣\s]{0,8}?(?=\s{3}|:|$)/, '').replace(/^[\s:|·\-=]+/, '').replace(/\s{3,}.*$/, '').replace(/\s+/g, ' ').trim();
let AT = -1; // field 가 값을 찾은 줄
function field(L, re, ok = () => true) {
  AT = -1; const R = new RegExp(`${LEAD}(?:${re})(?:\\s*\\([^)]*\\))?`, 'i'); for (let i = 0; i < L.length; i++) { const m = R.exec(L[i]); if (!m) continue; const rest = L[i].slice(m[0].length); if (/^[가-힣A-Za-z]/.test(rest) && !/\s$/.test(m[0]) && !/^(?:\(주\)|주식회사)/.test(rest)) { const v = val(rest); if (/^[^\s:]{0,8}\s*:/.test(rest) || !/^[가-힣]+\s*(?:주식회사|\(주\))/.test(rest)) continue; if (v && ok(v)) { AT = i; return v; } }
    let v = val(rest); if (v && !LABEL.test(v) && ok(v)) { AT = i; return v; } if (v) continue; for (let k = i + 1; k <= i + 2 && k < L.length; k++) { const again = R.exec(L[k]); v = val(again ? L[k].slice(again[0].length) : L[k].replace(new RegExp(LEAD), '')); if (!v) continue; if (LABEL.test(v) || !ok(v)) break; AT = k; return v; } } return '';
}
/** 다음 줄로 이어진 제품명. 괄호가 열려 있거나, 이름만 있고 모델 번호가 다음 줄에 있을 때만 잇는다 */
function more(L, v) {
  if (AT < 0 || !v) return v; const open = s => (s.match(/\(/g) || []).length > (s.match(/\)/g) || []).length;
  for (let j = AT + 1; j <= AT + 3 && j < L.length; j++) { const n = L[j].replace(/\s+/g, ' ').trim(); if (!n || LABEL.test(n.replace(new RegExp(LEAD), '')) || /^(?:\(?\d{1,2}|[가나다라마바사아자차카타파하])\s*[.)]\s/.test(n) || /MSDS|CAS|번호|\bUN\b|\bRev|\bVer|www|https?:|@|\bTEL|\bFAX|개정|전화/i.test(n)) break; if (open(v) || !/\d/.test(v) && /[A-Za-z]{2,}[^가-힣]*\d/.test(n) && n.length < 70) v += ' ' + n; else break; }
  if (v.length > 80) { const a = v.indexOf('('), b = v.lastIndexOf(')'); if (a > 8 && b - a > 40) v = `${v.slice(0, a).trim()} ${v.slice(b + 1).trim()}`.trim(); } if (v.length > 80 && v.lastIndexOf(',', 80) > 30) v = v.slice(0, v.lastIndexOf(',', 80)); return v;
}
function phone(s) {
  const t = norm(s).replace(/(?:fax|팩스|전\s*송|F\s*\.)\s*(?:번호)?\s*[.:]?\s*[\d\-\s()+.~]+/gi, ' ').replace(/(82\s*[)\-.]?\s*)\(\s*0\s*\)\s*/g, '$1'), m = /(?<!\d)(?:\(?\+?\s*82\s*\)?[\s\-.]*)?\(?(0?\d{1,3})\)?[\s\-.)]*(\d{3,4})\s*[-.\s]\s*(\d{4})(?!\d)/.exec(t), n = /(?<!\d)(1[5-8]\d{2})\s*-\s*(\d{4})(?!\d)/.exec(t);
  if (n && (!m || n.index <= m.index)) return `${n[1]}-${n[2]}`; if (!m) return ''; const kr = /^\(?\+?\s*82/.test(m[0]); if (!m[1].startsWith('0') && !kr) return m[1].length === 3 ? `${m[1]}-${m[2]}-${m[3]}` : ''; const a = m[1].startsWith('0') ? m[1] : '0' + m[1]; return a.length > 4 || /^0[01]?$/.test(a) ? '' : `${a}-${m[2]}-${m[3]}`;
}
const FIRM = /\(주\)|\(유\)|주식회사|유한회사|유한책임회사|\bCo\s*[.,]|\bLtd|\bInc\b|\bCorp|GmbH|\bLLC\b|\bPLC\b/i, CITY = '(?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|충북|충남|전라|전북|전남|경상|경북|경남|제주)', ADDR = new RegExp(`${CITY}\\S*\\s.*?(?:로|길|동|읍|면|리|가)\\s*\\d|[가-힣]+(?:구|군|시)\\s+[가-힣0-9]+(?:로|길)\\s*\\d`);
// 왼쪽 칸이 '다. 공급자 정보'이고 오른쪽 칸이 '회사명: …'인 표는 두 칸이 한 줄로 나온다. 왼쪽 칸 뒤에서 줄을 나눈다
const SIDE = /^(.{0,60}?(?:정\s*보|제\s*한)(?:\s*\([^)\n]{0,40}\))?)\s+(?=(?:(?:제품의\s*)?권고\s*용도|사용상의\s*제한|회\s*사\s*명|업\s*체\s*명|상\s*호|(?:제\s*조|공\s*급|수\s*입)\s*(?:자|사|원|업체|회사)(?:\s*명)?|주\s*소|긴급\s*(?:연락)?\s*(?:전화|연락)\s*(?:번호|처)?|전\s*화\s*(?:번호)?|연\s*락\s*처)(?:\s*:|\s{3,}))/gm;
function firm(sec) {
  const L = sec.replace(SIDE, '$1\n').split('\n').slice(1), o = {}, no = v => !/@|https?:|www\./i.test(v);
  o.t = field(L, '(?:제\\s*|상\\s*)?품\\s*명(?:\\s*칭)?|제품\\s*식별자|제품의\\s*명칭|product\\s*(?:name|identifier)|trade\\s*name'); o.t = more(L, o.t || field(L, '(?:화학\\s*)?물질\\s*명(?:\\s*칭)?')).replace(/[\s/,]+$/, '');
  o.maker = field(L, '(?:(?:제\\s*조|생\\s*산|공\\s*급|수\\s*입|판\\s*매)(?:\\s*(?:및|/|·|,)\\s*(?:제\\s*조|생\\s*산|공\\s*급|수\\s*입|판\\s*매|유\\s*통))*\\s*)?회\\s*사\\s*명|업\\s*체\\s*명|상\\s*호|(?:제\\s*조|공\\s*급|수\\s*입|판\\s*매)\\s*(?:자|사|원|업체|회사|업자)(?!\\s*정보|\\s*[/,·]|\\s*및)|manufacturer|supplier|company(?:\\s*name)?', v => no(v) && !/^[\d/]|^and\b|정보$/i.test(v) && !(ADDR.test(v) && !FIRM.test(v))).replace(new RegExp(`(?<=\\S)\\s*(?:본사\\s*:\\s*)?${CITY}(?:특별시|광역시|시|도|특별자치도|특별자치시)?\\s.*$`), '').replace(/[\s,/]+$/, '');
  if (!o.maker) o.maker = field(L, '(?:제조|공급|수입|유통)(?:자|사|업자|업체|회사)(?:\\s*[/,·]\\s*(?:제조|공급|수입|유통|판매)(?:자|사|업자|업체|회사))*\\s*정\\s*보', v => no(v) && v.length < 46 && !/^\d|정보$/.test(v) && (!ADDR.test(v) || FIRM.test(v)));
  if (!o.maker) for (const l of L) { const c = cells(l).find(x => FIRM.test(x) && no(x)); if (c) { const v = c.replace(new RegExp(LEAD), '').replace(/^(?:\s|공급자|제조자|수입자|유통자|유통업자|공급회사|제조회사|제조사|공급사|회사|정보|명|및|\/|,|:)+/, '').trim(); if (v && v.length < 46 && !/[.다]$/.test(v.replace(/(?:Ltd|Inc|Corp|Co)\.$/i, ''))) { o.maker = v; break; } } }
  o.addr = (field(L, '(?:사업장\\s*|본\\s*사\\s*)?주\\s*소|소\\s*재\\s*지|address', no) || (cells(L.find(l => ADDR.test(l)) || '').find(x => ADDR.test(x)) || '').replace(new RegExp(`^.*?(?=${CITY}(?:특별시|광역시|특별자치시|특별자치도|시|도)?\\s+[가-힣]+(?:시|군|구)\\b|${CITY}(?:특별시|광역시|특별자치시|특별자치도|시|도)?\\s+[가-힣]+(?:시|군|구)\\s)`), '')).replace(/^\S{1,5}\)\s*(?=\S)/, '').replace(/^[([]?\s*(?:우\s*)?\d{3}-?\d{2,3}\s*[)\]]?\s*(?=[가-힣])/, '').replace(new RegExp(LEAD), '').replace(/^[[(]?(?:본\s*사|공\s*장|사업장|사무소)\s*[:)\]]\s*/, '').replace(/^\(?우\)?\s*:?\s*\d{3}-?\d{2,3}\s*/, '').replace(/[\s,]*(?:\(본사\)\s*)?(?:\bTEL\b|전\s*화|\bFAX\b|팩\s*스|☎|홈페이지|E-?mail).*$/i, '').replace(/[\s,]*(?:\b\d{5}\b)?[\s,]*$/, '');
  const tel = re => { for (let i = 0; i < L.length; i++) { const m = new RegExp(re, 'i').exec(L[i]); if (!m) continue; const p = phone(L[i].slice(m.index + m[0].length)) || (cells(L[i].slice(m.index + m[0].length)).length ? '' : phone(L[i + 1] || '')) || phone(L[i + 1] || ''); if (p) return p; } return ''; };
  o.tel = tel('긴급\\s*(?:연락)?\\s*(?:전화|연락)\\s*(?:번호|처)?|긴급\\s*연락') || tel('전\\s*화|연\\s*락\\s*처|\\bTEL\\b|phone') || L.map(phone).find(Boolean) || L.map(l => /fax|팩스/i.test(l) ? '' : (/(?<![\d+])\+(?!82)\d{1,3}(?:[\s().-]{0,2}\d){6,14}(?!\d)/.exec(l) || [''])[0].replace(/\s*\(0\)\s*/, ' ')).find(Boolean) || ''; // 국내 번호가 없으면 해외 공급자의 번호
  o.use = field(L, '제품의\\s*권고\\s*용도(?!와|\\s*와|\\s*및)|권고\\s*(?:되는\\s*)?용도(?!와|\\s*와|\\s*및|\\s*외)|확인된\\s*용도|식별된\\s*용도|일반적\\s*(?:인\\s*)?용도|권장\\s*(?:되는\\s*)?(?:사용\\s*)?용도|권장\\s*사용(?!\\s*상|\\s*기)|순물질\\s*/\\s*혼합물의\\s*용도|용\\s*도(?!\\s*분류|\\s*목록|\\s*외|\\s*와|\\s*체계)|recommended\\s*use|identified\\s*uses?', v => !/^(?:분류|체계|외|이외|와|및)/.test(v)).replace(/\s*[;.]\s*[^;.]*시오\s*\.?$/, '').replace(/(?<![\d.])\d{1,2}(?:\.\d+)?\s*[.)]?\s+(?=[가-힣])/g, '').replace(/\s*(?:사용상의|일반소비자용).*$/, '').trim();
  if (!o.use) o.use = field(L, '제품의\\s*권고\\s*용도\\s*(?:와|및)\\s*사용상의\\s*제한').replace(/\s*(?:이?외|외의?)\s*(?:의\s*용도(?:로)?\s*)?사용\s*금지.*$/, '');
  if (o.use.length > 40) o.use = o.use.slice(0, Math.max(o.use.slice(0, 41).lastIndexOf(','), o.use.slice(0, 41).lastIndexOf(';'), 0) || 60); if (o.use.lastIndexOf('(') > o.use.lastIndexOf(')')) o.use = o.use.slice(0, o.use.lastIndexOf('(')); o.use = o.use.replace(/[\s,;.]+$/, '');
  return o;
}

// ── 9항의 상태, 고친 날짜, 제품 종류
function stateOf(sec, keys = []) {
  const t = sec.split('\n').slice(0, 16).join('\n').replace(/인화성\s*\([^)]*\)/g, ' '), m = /(페이스트|그리스|반고체|겔|크림)|(액체|액상|유체|용액|오일상)|(고체|고형|분말|가루|결정|과립|펠렛|펠릿|와이어|판상|괴상|분체|플레이크|블록|\bsolid\b|\bpowder\b)|(기체|가스상|압축\s*가스|액화\s*가스|\bgas\b)|(\bliquid\b)/i.exec(t);
  if (m) return m[1] ? { st: '액체', q: 1 } : { st: m[2] || m[5] ? '액체' : m[3] ? '고체' : '가스' }; const k = keys.map(x => x.split(':')[0]); return k.some(x => /^(fliq|oliq|pyl)$/.test(x)) ? { st: '액체' } : k.some(x => /^(fgas|pgas|ogas|aero)$/.test(x)) ? { st: '가스' } : k.some(x => /^(fsol|osol|pys)$/.test(x)) ? { st: '고체' } : { st: '액체', q: 1 };
}
const p2 = n => String(n).padStart(2, '0'), YMD = '(20\\d{2})\\s*[-./년]\\s*(\\d{1,2})\\s*[-./월]\\s*(\\d{1,2})', okD = (y, m, d) => +m >= 1 && +m <= 12 && +d >= 1 && +d <= 31;
function dateOf(text) {
  const pick = re => { const L = []; for (const m of text.matchAll(new RegExp(`(?:${re})[^\\n]{0,28}?(?:\\n[^\\n]{0,24}?)?${YMD}`, 'gi'))) if (okD(m[1], m[2], m[3])) L.push(`${m[1]}-${p2(m[2])}-${p2(m[3])}`); return L.sort().at(-1) || ''; };
  const a = pick('(?:개\\s*정|수\\s*정)\\s*(?:일\\s*자|일|날\\s*짜|년\\s*월\\s*일|(?=\\s*:))|revision\\s*date|revised|date\\s*of\\s*revision'); if (a) return a;
  const L = [...text.matchAll(/(?:(?:개\s*정|수\s*정)\s*(?:일\s*자|일|(?=\s*:))|revision\s*date|revised)[^\n]{0,20}?(\d{1,2})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(20\d{2})/gi)].map(m => +m[1] > 12 && okD(m[3], m[2], m[1]) ? `${m[3]}-${p2(m[2])}-${p2(m[1])}` : +m[2] > 12 && okD(m[3], m[1], m[2]) ? `${m[3]}-${p2(m[1])}-${p2(m[2])}` : '').filter(Boolean); if (L.length) return L.sort().at(-1); // 08-7-2025 처럼 날과 달을 가릴 수 없으면 비운다
  if (/(?:(?:개\s*정|수\s*정)\s*(?:일\s*자|일|(?=\s*:))|revision\s*date|revised)[^\n]{0,20}?\d{1,2}\s*[-./]\s*\d{1,2}\s*[-./]\s*20\d{2}/i.test(text)) return ''; const k = text.search(/개\s*정\s*(?:일\s*자|이\s*력|내\s*용)/), T = k < 0 ? [] : [...text.slice(k, k + 1600).matchAll(new RegExp(YMD, 'g'))].filter(m => okD(m[1], m[2], m[3])).map(m => `${m[1]}-${p2(m[2])}-${p2(m[3])}`).sort(); if (T.length) return T.at(-1); return pick('(?:최초\\s*)?작\\s*성\\s*(?:일\\s*자|일)|발행\\s*일|\\bdate\\b|제\\s*정\\s*(?:일\\s*자|일)');
}
/** MSDS 번호(제출번호). 공단 시스템에 제출하면 붙고, 자료에 적어 제공하게 되어 있다(시행규칙 제160조제1항). 없으면 '-' */
const numberOf = text => [...new Set([...text.matchAll(/(?<![A-Za-z])([A-Z]{2}\d{5})\s*-\s*(\d{10}|\d{4}-\d{2}-\d{4})(?!\d)/g)].map(m => `${m[1]}-${m[2]}`))].slice(0, 2).join(', ') || '-';
const kindOf = (t, use = '', st = '') => { const s = `${t} ${use}`; if (st === '고체' && /용접/.test(use) && !/방지|세척|세정|보호/.test(use)) return 'weld'; return /절삭유|연삭유|절연삭|금속\s*가공유|습동면?\s*겸용\s*절삭|cutting\s*(?:fluid|oil)|grinding\s*(?:fluid|oil)|coolant/i.test(s) && !/냉각수|부동액|antifreeze/i.test(s) ? 'mwf' : /용접\s*(?:봉|와이어|재료|선재)|피복\s*아크|플럭스\s*코어드|솔리드\s*와이어|서브머지드|welding\s*(?:wire|electrode|rod|consumable)/i.test(s) ? 'weld' : /시멘트|모르[타탈]르?|몰탈|레미콘|규사|그라우트|\bcement\b/i.test(t) && st !== '가스' ? 'stone' : /유리\s*(?:섬유|솜|면)|글라스\s*울|glass\s*(?:wool|fib)/i.test(t) ? 'glass' : /톱밥|목분/.test(t) ? 'wood' : ''; };

/** 확인이 필요한 까닭 */
const ASK = {
  old: 'GHS 분류가 없는 옛 서식으로 보입니다. 공급자에게 지금 기준의 물질안전보건자료를 요청해 주세요.',
  none: 'MSDS의 항목 제목을 찾지 못했습니다. 물질안전보건자료가 맞는지 보고 내용을 직접 적어 주세요.', t: '제품명을 찾지 못해 파일 이름을 넣었습니다.', maker: '공급자 이름을 찾지 못했습니다. 경고표지에 꼭 들어가는 내용입니다.', tel: '공급자 전화번호를 찾지 못했습니다. 경고표지에 꼭 들어가는 내용입니다.', st: '상태(액체, 고체, 가스)를 확실히 읽지 못했습니다. 9항을 보고 맞는지 확인해 주세요.',
  haz: '유해성·위험성 분류를 찾지 못했습니다. 2항을 보고, 분류가 있으면 골라 주세요.', sig: '표지에 나오는 신호어가 MSDS의 신호어와 다릅니다. 2항의 분류를 견주어 주세요.', mix: '성분과 CAS 번호를 찾지 못했습니다. 3항을 보고 적어 주세요.', pct: '함유량을 읽지 못한 성분이 있습니다.', cols: '함유량 칸이 여러 개인 자료입니다. 여러 제품을 함께 적은 것이면 3항에서 쓰는 제품의 칸을 보고 함유량을 고쳐 주세요. 지금은 첫 번째 칸이 들어 있습니다.', hid: 'CAS 번호가 없는 성분이 있습니다. 대체자료(영업비밀)로 적힌 것인지 3항을 확인해 주세요.', no: 'MSDS 번호(제출번호)가 없는 자료입니다. 2026년 1월 16일부터 유통되는 자료에는 번호가 있어야 합니다. 공급자에게 번호가 적힌 자료를 요청하세요.',
  many: '한 파일에 여러 제품의 자료가 들어 있어 나누어 읽었습니다. 제품마다 내용이 맞는지 확인해 주세요.', rev: '개정일을 찾지 못했습니다. 16항이나 첫 쪽을 보고 적어 주세요.',
};
/** 여러 제품의 자료를 한 파일로 묶은 것을 쪽에서 나눈다. 앞 제품의 8항 뒤에 1항이 다시 나오면 새 제품이다 */
function split(pages) {
  const out = [[]]; let seen = 0; for (const p of pages) { const F = norm(p).split('\n').map(flat), no = F.map(f => { const m = /^(?:제|section)?(\d{1,2})(?:항|장|절)?(.*)$/.exec(f); return m && +m[1] >= 1 && +m[1] <= 16 && HEAD[+m[1]].test(m[2]) ? +m[1] : f ? BARE.findIndex((b, i) => i && b.test(f)) : 0; }).filter(n => n > 0); if (no[0] === 1 && seen >= 8) { out.push([]); seen = 0; } out.at(-1).push(p); seen = Math.max(seen, ...no); }
  return out.reduce((L, g) => { const S = sections(g.map(norm).join('\n')); if (L.length && !(S.has(2) && S.has(3))) L.at(-1).push(...g); else L.push(g); return L; }, []); // 16항의 고친 내역에 1항 제목이 나오는 자료를 가르지 않는다
}
/** r: pdfText 의 결과 또는 { text }. name: 파일 이름. X: 자료 */
function readSheet(r, X, name = '') {
  const pages = (r.pages || [r.text || '']).map(norm), all = pages.join('\n'), text = body(pages), S = sections(text), q = [], found = [1, 2, 3].filter(S.has).length, whole = found ? '' : text;
  const s2 = S.has(2) ? S.of(2) : S.has(3) ? '' : whole, s3 = S.of(3) || whole, f = firm(S.of(1) || '\n' + (found ? text.split('\n').slice(0, S.at[2] ?? S.at[3]).join('\n') : text)), C = classes(s2); let H = codesOf(s2); if (!H.length && !C.length) H = byText(s2, X?.ph);
  if (C.includes('once:2') && !C.includes('once:3') && H.includes('H336') && !H.includes('H335')) C.splice(C.indexOf('once:2'), 1, 'once:3'); // 구분 3의 까닭을 적지 않고 문구만 적은 자료
  if (C.some(k => /^aero:/.test(k))) H = H.filter(x => !/^H22[0-8]$/.test(x) || x === 'H222' || x === 'H223'); // 에어로졸은 인화성 가스·액체로 다시 분류하지 않는다
  const st0 = stateOf(S.of(9), C), st = st0.st, h = tidy([...C, ...H.filter(x => !C.some(k => catOf(k).k.h.includes(x))).flatMap(x => fromH([x], st))]), mix = mixOf(s3, X, S.of(8)), sg = /신\s*호\s*어(?:\s*\([^)\n]{0,24}\))?[^가-힣A-Za-z]{0,160}(위험|경고|danger|warning)(?![가-힣])/i.exec(s2)?.[1] || /신\s*호\s*어(?:[^\n]*\n){1,6}?\s*(위험|경고|danger|warning)\s*[.!]?\s*(?:\n|$)/i.exec(s2)?.[1] || '', sig = /위험|danger/i.test(sg) ? '위험' : sg ? '경고' : '';
  const nil = /(?:분류|신\s*호\s*어|그림\s*문자)[^\n]{0,20}(?:\n[^\n]{0,12})?(?:해당\s*(?:사항\s*)?없음|분류되지\s*않|유해성?.{0,6}없|없음)/.test(s2) || /유해하지\s*않은|분류\s*기준에\s*해당(?:되지|하지)\s*않/.test(s2), nomix = !mix.length && S.has(3) && /해당\s*(?:사항\s*)?없음|유해\s*(?:성분|물질)[^\n]{0,14}(?:없|않)/.test(s3), base = String(name).replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').trim(), it = { t: f.t.slice(0, 80) || base.slice(0, 80), maker: f.maker.slice(0, 60), addr: f.addr.slice(0, 90), tel: f.tel, use: f.use.slice(0, 60), st, kind: kindOf(f.t, f.use, st), h, p: warnsOf(s2), mix, msds: 'y', rev: dateOf(all), no: numberOf(all), nh: !h.length && nil };
  const want = h.map(catOf).some(x => x.k.sig === '위험') ? '위험' : h.map(catOf).some(x => x.k.sig === '경고') ? '경고' : ''; const old = !h.length && !nil && (S.old || /\bR\s?\d{2}(?:\/\d{2})*\b/.test(s2)); if (old) q.push('old'); if (!S.at.length) q.push('none'); if (!f.t) q.push('t'); if (!it.maker) q.push('maker'); if (!it.tel) q.push('tel'); if (st0.q) q.push('st'); if (!h.length && !nil && !old) q.push('haz'); if (sig && want !== sig) q.push('sig'); if (!mix.length && !nomix) q.push('mix'); if (mix.some(m => m.cas && !m.pct)) q.push('pct'); if (mix.length > 1 && manyCols(s3)) q.push('cols'); if (mix.some(m => !m.cas)) q.push('hid'); if (!it.rev) q.push('rev'); if (it.no === '-' && h.length) q.push('no');
  return { ...it, q: q.includes('none') ? ['none'] : q, sig };
}

return { norm, body, sections, classes, listed, manyCols, mixOf, phone, firm, stateOf, dateOf, numberOf, kindOf, ASK, split, readSheet };
})();
const $numread = (() => {
const { norm, sections, body, split, readSheet } = $msds;
// MSDS 글에서 제출번호를 찾아 판정한다(/chem/number/). 화면은 numtool.js

const NO = /(?<![A-Za-z])[A-Z]{2}\d{5}\s*-\s*(?:\d{10}|\d{4}-\d{2}-\d{4})(?!\d)/, LAB = /(?<![A-Za-z])M?SDS\s*(?:관리|등록|제출|고유)?\s*(?:번호|No\b\.?|Number)\s*[:：]?\s*([^\n]*)/i;
const START = '2021-01-16', FORM = '2026-07-01', SECRET = /영업\s*비밀(?!\s*인정)|대체\s*자료|비공개|trade\s*secret|proprietary|confidential/i, squash = s => String(s || '').replace(/\s+/g, ' ').trim();
// 번호 칸에 적힌 글이 빈칸과 같은 뜻인지, 회사가 매긴 다른 번호인지
const EMPTY = /^(?:자료\s*없음|해당\s*(?:사항\s*)?없음|없음|미정|미부여|미발급|발급\s*예정|신청\s*중|N\/?A|[-–:.]+)$/i, CODE = /^(?=.*\d)[A-Z0-9][A-Z0-9\-_./]{2,24}$/i;
/** 판정의 이름과 늘어놓는 순서 */
const V = { no: ['번호 없음', 0], lab: ['번호 칸이 비었음', 1], odd: ['번호 모양이 다름', 2], see: ['직접 확인', 3], err: ['읽지 못함', 4], free: ['대상이 아닐 수 있음', 5], ok: ['번호 있음', 6] };
const BAD = {
  scan: '글자가 없는 그림 PDF입니다. 종이를 스캔한 문서일 때 이렇습니다. 첫 쪽 위쪽을 눈으로 보세요.', enc: '글 복사를 막아 둔 PDF라 읽지 않습니다. 첫 쪽 위쪽을 눈으로 보세요.', font: '글자를 알아볼 정보가 빠진 PDF입니다. 첫 쪽 위쪽을 눈으로 보세요.', bad: 'PDF가 아니거나 깨진 파일입니다.',
  type: 'PDF와 텍스트 파일만 읽습니다. 한글이나 워드 파일은 PDF로 저장해서 넣어 주세요.', big: '30MB보다 큰 파일입니다.', none: 'MSDS의 1번, 2번, 3번 항목을 찾지 못했습니다. MSDS가 맞는지 보세요.',
};
/** 대체자료 승인번호와 유효기간. d 는 유효기간이 끝나는 날 */
function secretOf(all) {
  const at = all.search(/승인\s*번호/); if (at < 0) return { no: '', d: '' };
  const no = /(?<![A-Za-z0-9])[A-Z]{1,2}\s?-?\s?20\d{2}\s?-\s?\d{4,6}(?!\d)/.exec(all.slice(at))?.[0].replace(/\s/g, '') || '', w = all.search(/유효\s*기간/), D = w < 0 ? [] : [...all.slice(w, w + 160).matchAll(/(20\d{2})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/g)].map(m => `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`).sort();
  return { no, d: D.at(-1) || '' };
}
/** 제품 하나의 글을 판정한다. pages 쪽마다의 글, name 파일 이름, X { ph }, day 오늘 */
function inspect(pages, name, X, day) {
  const r = readSheet({ pages }, X, name), P = pages.map(norm), text = body(P), S = sections(text), none = r.q.includes('none') && !r.h.length && !r.mix.length, at = P.findIndex(t => NO.test(t)), say = [], o = { t: r.t || name.replace(/\.[a-z0-9]{2,4}$/i, ''), maker: r.maker, rev: r.rev, no: r.no === '-' ? '' : r.no, page: at + 1, v: '', say, cls: r.h.length };
  if (o.no) { o.v = 'ok'; if (at > 0) say.push(`번호가 ${at + 1}쪽에 있습니다. 첫 쪽 위쪽에 적게 되어 있습니다.`); if (o.no.includes(',')) say.push('번호가 두 개 적혀 있습니다. 제품명과 함께 하나씩 조회해 보세요.'); }
  else if (none) { o.v = 'err'; o.why = 'none'; say.push(BAD.none); return o; }
  else {
    const m = LAB.exec((P[0] || '').split('\n').filter(l => l.trim()).slice(0, 15).join('\n')), w0 = m ? squash(m[1]).slice(0, 30) : '', w = EMPTY.test(w0) || CODE.test(w0) ? w0 : '', old = r.rev && r.rev < START;
    if (r.nh) { o.v = 'free'; say.push('2번에 유해성·위험성 분류가 없다고 적힌 자료입니다. 분류되지 않는 제품은 번호를 받지 않습니다. 2번을 한 번 보세요.'); }
    else if (m && r.h.length && CODE.test(w)) { o.v = 'odd'; say.push(`번호 자리의 ‘${w}’는 공단이 주는 번호와 모양이 다릅니다. 회사가 매긴 문서 번호일 수 있으니 공급자에게 물어보세요.`); }
    else if (m && r.h.length) { o.v = 'lab'; say.push(w ? `번호 자리의 글은 ‘${w}’입니다. 공급자에게 번호를 물어보세요.` : '번호를 적는 칸은 있는데 비어 있습니다. 공급자에게 번호를 물어보세요.'); }
    else if (!r.h.length) { o.v = 'see'; say.push('번호가 없고, 2번의 분류도 찾지 못했습니다. 2번에 분류가 있으면 번호도 있어야 합니다.'); }
    else { o.v = 'no'; say.push(old ? '번호 제도가 시작된 2021년 1월 16일보다 먼저 고친 자료입니다. 공급자에게 새 자료를 요청하세요.' : '공급자에게 번호가 적힌 자료를 요청하세요.'); }
    if (old && o.v !== 'no' && o.v !== 'free') say.push('번호 제도가 시작된 2021년 1월 16일보다 먼저 고친 자료입니다.');
  }
  const s3 = S.of(3) || ''; if (SECRET.test(s3.replace(/\[영업비밀\]\s*[:：]\s*해당\s*없음/g, ''))) { const c = secretOf(P.join('\n')); o.sec = c; if (!c.no) say.push('영업비밀로 가린 성분이 있는데 승인번호를 찾지 못했습니다. 분류기준에 드는 성분을 가렸으면 승인번호와 유효기간이 있어야 합니다.'); else if (c.d && c.d < day) say.push(`가린 성분의 승인 유효기간이 ${c.d}에 끝났습니다. 공급자에게 새 자료를 요청하세요.`); }
  if (r.rev >= FORM && S.has(15) && !/등록\s*및\s*평가|등록\s*평가|화평법|K-?REACH/i.test(S.of(15))) say.push('2026년 7월부터 작성하는 자료는 15번에 화학물질등록평가법 항목이 따로 있어야 합니다. 이 자료에서는 찾지 못했습니다.');
  return o;
}
/** 파일 하나. r 은 pdfText 의 결과 또는 { pages }. 한 파일에 여러 제품이 들어 있으면 나누어 본다 */
function look(r, name, X, day) {
  if (r.err) return [{ t: name.replace(/\.[a-z0-9]{2,4}$/i, ''), maker: '', rev: '', no: '', page: 0, v: 'err', why: r.err, say: [BAD[r.err] || BAD.bad], cls: 0 }];
  const G = split(r.pages); return G.map(g => inspect(g, G.length > 1 ? '' : name, X, day));
}
const order = L => [...L].sort((a, b) => V[a.v][1] - V[b.v][1]);
/** 공급자에게 보낼 요청 글. L 은 번호가 없는 제품들 */
function letter(L) {
  return `안녕하세요. (우리 회사 이름)입니다.\n\n저희가 사용하는 귀사의 아래 제품은 물질안전보건자료(MSDS)에 MSDS 번호(제출번호)가 적혀 있지 않습니다. 번호가 적힌 최신 자료를 보내 주시기 바랍니다.\n\n${L.map(o => `- ${o.t}${o.rev ? ` (받은 자료의 개정일 ${o.rev})` : ''}`).join('\n')}\n\n산업안전보건법 시행규칙 제160조제1항은 물질안전보건자료시스템에 제출하고 받은 번호를 자료에 반영하여 제품과 함께 제공하도록 정하고 있습니다. 번호를 받는 대상이 아닌 제품이면 그 까닭을 알려 주십시오.\n\n받을 곳: (전자우편 주소)\n담당: (이름, 전화번호)`;
}
// 엑셀이 셈식으로 알아듣지 않게 한다
const cell = s => { const t = squash(s); return /^[=+\-@]/.test(t) ? `'${t}` : t; };
const table = L => [['제품명', '공급자', 'MSDS 번호', '개정일', '확인 결과', '볼 것', '파일'], ...L.map(o => [o.t, o.maker, o.no, o.rev, V[o.v][0], o.say.join(' '), o.file || ''])].map(r => r.map(cell).join('\t')).join('\n');

return { V, BAD, secretOf, inspect, look, order, letter, table };
})();
const $numsample = (() => {

// 번호 확인 도구의 예시. 제품, 회사, 번호는 모두 지어낸 것이다. 진짜 MSDS와 같은 코드로 읽는다
const doc = (top, one, cls, mix, reg, last) => `${top}\n1. 화학제품과 회사에 관한 정보\n가. 제품명 : ${one[0]}\n나. 제품의 권고 용도 : ${one[1]}\n다. 공급자 정보\n회사명 : ${one[2]}\n긴급전화번호 : ${one[3]}\n2. 유해성·위험성\n가. 유해성·위험성 분류\n${cls}\n3. 구성성분의 명칭 및 함유량\n화학물질명 CAS 번호 함유량(%)\n${mix}\n15. 법적 규제현황\n${reg}\n16. 그 밖의 참고사항\n최종 개정일자 : ${last}\n`;
const OLD = '가. 산업안전보건법에 의한 규제\n나. 화학물질관리법에 의한 규제\n다. 위험물안전관리법에 의한 규제', NEW = `${OLD}\n라. 화학물질의 등록 및 평가 등에 관한 법률에 의한 규제`;
const SAMPLE = [
  { name: '예시 신너.pdf', text: doc('물질안전보건자료\nMSDS 번호 : AA00000-0000000101', ['예시 신너 100', '도료 희석', '가나다도료(예시)', '02-000-0100'], '인화성 액체 : 구분 2\n피부 부식성/피부 자극성 : 구분 2\n신호어 : 위험\n유해·위험문구\nH225 고인화성 액체 및 증기\nH315 피부에 자극을 일으킴', '톨루엔 108-88-3 40~50\n아세트산 에틸 141-78-6 20~30', NEW, '2026-02-01') },
  { name: '예시 용접 와이어.pdf', text: doc('물질안전보건자료(MSDS)\nMSDS 등록번호 : AA00000-0000000103', ['예시 용접 와이어 300', '탄소강 용접', '사아자용접(예시)', '02-000-0300'], '발암성 : 구분 2\n신호어 : 경고\n유해·위험문구\nH351 암을 일으킬 것으로 의심됨', '철 7439-89-6 85~95\n망간 7439-96-5 1~2', OLD, '2025-12-15') },
  { name: '예시 세척제.pdf', text: doc('물질안전보건자료', ['예시 세척제 200', '금속 부품의 탈지 세척', '라마바케미칼(예시)', '02-000-0200'], '피부 부식성/피부 자극성 : 구분 2\n발암성 : 구분 1A\n신호어 : 위험\n유해·위험문구\nH315 피부에 자극을 일으킴\nH350 암을 일으킬 수 있음', '트리클로로에틸렌 79-01-6 99', OLD, '2019-06-10') },
  { name: '예시 방수재.pdf', text: doc('물질안전보건자료\nMSDS 번호 : 자료없음', ['예시 방수재 400', '옥상 방수', '차카타산업(예시)', '02-000-0400'], '피부 과민성 : 구분 1\n신호어 : 경고\n유해·위험문구\nH317 알레르기성 피부 반응을 일으킬 수 있음', '탄산칼슘 1317-65-3 40~50\n우레탄 수지(영업비밀) - 20~30', OLD, '2023-05-02') },
  { name: '예시 그리스.pdf', text: doc('물질안전보건자료', ['예시 그리스 500', '기계 윤활', '가나다도료(예시)', '02-000-0100'], '유해성·위험성 분류 : 분류되지 않음\n신호어 : 해당 없음', '정제 광유 64742-54-7 80~90', OLD, '2022-08-20') },
  { name: '스캔한 자료.pdf', err: 'scan' },
];

return { SAMPLE };
})();
const $numtool = (() => {
const { pdfText } = $pdf;
const { V, look, order, letter, table } = $numread;
const { SAMPLE } = $numsample;
// MSDS 번호 확인 도구(/chem/number/). PDF를 이 컴퓨터 안에서 읽어 번호가 있는지 표로 보여 준다. 밖으로 보내는 것은 없다



const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ASK = ['no', 'lab', 'odd'], KOSHA = 'https://msds.kosha.or.kr/msds/BF00100M01.do';
/** 번호가 없는 제품을 공급자별로 묶는다. [공급자, 제품들] */
function byMaker(L) { const M = new Map; for (const o of L) if (ASK.includes(o.v)) { const k = o.maker || ''; if (!M.has(k)) M.set(k, []); M.get(k).push(o); } return [...M].sort((a, b) => !a[0] - !b[0] || b[1].length - a[1].length); }
/** 체험판에 넘길 파일. 분류를 읽은 것부터 세 개까지 */
const forApp = (L, n = 3) => { const S = [...L].filter(o => o.src).sort((a, b) => !a.cls - !b.cls || ASK.includes(b.v) - ASK.includes(a.v)); return [...new Set(S.map(o => o.src))].slice(0, n); };
/** 판정마다 제품이 몇 개인지 */
const count = L => Object.keys(V).map(k => [k, L.filter(o => o.v === k).length]).filter(x => x[1]);
const root = typeof document === 'undefined' ? null : document.getElementById('nt');
if (root && window.CHEMHZ) (() => {
  const X = { ph: window.CHEMHZ.ph }, $ = (s, e = root) => e.querySelector(s), p2 = n => String(n).padStart(2, '0'), now = new Date, day = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`, wait = ms => new Promise(r => setTimeout(r, ms));
  const APP = root.dataset.app, MAX = 1000; let L = [], busy = false, ex = false, over = 0;
  const btn = (t, a, c = 'w', x = '') => `<button type="button" class="btn ${c}" data-a="${a}"${x}>${t}</button>`;
  root.innerHTML = `<div class="nq-z"><svg viewBox="0 0 116 150" aria-hidden="true"><path d="M8 4h76l24 24v118H8z" fill="#fff" stroke="#15191B" stroke-width="3" stroke-linejoin="round"/><path d="M84 4v24h24" fill="none" stroke="#15191B" stroke-width="3" stroke-linejoin="round"/><path d="M18 18h52v13H18z" fill="#F5CF00"/><path d="M23 24.500h42" stroke="#15191B" stroke-width="3"/><path d="M18 47h34M18 60h78M18 73h78M18 86h62M18 104h34M18 117h78M18 130h50" stroke="#A9B4BB" stroke-width="3"/></svg><div>
<p class="nq-h"><b class="nq-m">MSDS PDF를 여기에 놓으세요</b><b class="nq-k">MSDS PDF를 고르세요</b></p><p class="nq-d"><span class="nq-m">여러 개를 한꺼번에 놓거나 폴더째 놓아도 됩니다.</span> 첫 쪽부터 읽어 번호가 있는지 표로 보여 줍니다.</p>
<p class="nq-b">${btn('PDF 고르기', 'pdf', 'b')}${btn('폴더째 고르기', 'dir', 'w nq-m')}${btn('예시로 보기', 'ex')}</p>
<p class="nq-s">파일은 이 컴퓨터 안에서만 읽고 어디에도 보내지 않습니다.</p></div></div>
<input type="file" id="nq-f" accept=".pdf,.txt,application/pdf,text/plain" multiple hidden aria-label="MSDS PDF 고르기"><input type="file" id="nq-g" webkitdirectory multiple hidden aria-label="MSDS가 든 폴더 고르기"><p class="nq-p" role="status"></p><div class="nq-r" hidden></div>`;
  const say = t => { $('.nq-p').textContent = t; };
  // ---------- 표
  const row = (o, i) => `<tr class="v-${o.v}"><th scope="row">${esc(o.t || o.file)}${o.maker ? `<small>${esc(o.maker)}</small>` : ''}${o.file && o.file !== o.t ? `<small class="fl">${esc(o.file)}</small>` : ''}</th><td data-l="MSDS 번호">${o.no ? `<span class="nq-n">${o.no.split(', ').map(esc).join('<br>')}</span><button type="button" class="nq-c" data-a="no" data-i="${i}" aria-label="${esc(o.t)}의 번호 복사">복사</button>` : `<b class="nq-v">${V[o.v][0]}</b>`}</td><td data-l="개정일">${o.rev ? esc(o.rev) : o.v === 'err' ? '모름' : '찾지 못함'}</td><td data-l="볼 것">${o.say.length ? o.say.map(s => `<p>${esc(s)}</p>`).join('') : `<p>${o.page > 1 ? o.page + '쪽' : '첫 쪽'}에 적혀 있습니다.</p>`}</td></tr>`;
  function draw() {
    const box = $('.nq-r'), A = byMaker(L), n = L.length; box.hidden = !n; if (!n) return void box.replaceChildren(); const F = forApp(L), C = count(L), ok = L.some(o => o.v === 'ok');
    box.innerHTML = `<h2>${ex ? '예시로 본 결과' : '확인 결과'}<small>제품 ${n}개</small></h2>${ex ? '<p class="note">지어낸 제품 여섯 개입니다. 우리 MSDS를 놓으면 예시는 사라집니다.</p>' : ''}<ul class="nq-u">${C.map(([k, c]) => `<li class="v-${k}">${V[k][0]} <b>${c}개</b></li>`).join('')}</ul>
<table class="tb stk nq-t"><thead><tr><th scope="col">제품</th><th scope="col">MSDS 번호</th><th scope="col">개정일</th><th scope="col">볼 것</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table>
<p class="nq-b">${btn('결과 복사', 'tab')}${btn('PDF 더 넣기', 'pdf')}${btn('지우기', 'clear')}<small>복사한 결과는 엑셀에 붙이면 칸이 나뉘어 들어갑니다.</small></p>
<ul class="nq-i">${ok ? `<li>번호가 공단에 낸 것과 같은지는 공단의 <a href="${KOSHA}" target="_blank" rel="noopener">MSDS 제출여부</a> 화면에 제품명과 번호를 함께 넣어 봅니다.</li>` : ''}${A.length ? '<li>시험이나 연구, 제품 개발에만 쓰는 시약은 공단에 내지 않아도 되어 번호가 없을 수 있습니다.</li>' : ''}<li>글자를 읽어 가린 결과입니다. 번호가 없다고 나온 제품은 요청하기 전에 첫 쪽을 한 번 보세요.</li></ul>
${A.length ? `<h3>공급자에게 보낼 요청 글</h3><p class="note">공급자마다 하나씩 복사해 전자우편이나 문자로 보냅니다. 괄호 안은 우리 회사에 맞게 고쳐 적으세요.</p><ul class="nq-a">${A.map(([m, P], i) => `<li><span><b>${m ? esc(m) : '공급자를 읽지 못한 제품'}</b><small>${esc(P.slice(0, 4).map(o => o.t).join(', '))}${P.length > 4 ? ` 등 ${P.length}개` : ''}</small></span>${btn('글 복사', 'ask', 'w', ` data-i="${i}" aria-label="${m ? esc(m) : '공급자를 읽지 못한 제품'} 요청 글 복사"`)}</li>`).join('')}</ul>` : ''}
<div class="nq-go"><p><b>같은 PDF로 경고표지와 서류까지</b><small>${F.length ? `무료 체험판이 PDF ${F.length}개를 이어받아 제품 목록, 경고표지, 작업공정별 관리 요령을 채웁니다. 파일은 이 컴퓨터 안에서만 옮겨집니다.` : '무료 체험판에 MSDS PDF를 놓으면 제품 목록, 경고표지, 작업공정별 관리 요령이 채워집니다. 가입과 설치 없이 열립니다.'}</small></p><a class="btn y" href="${esc(APP)}" target="_blank" rel="noopener" data-a="go">체험판에서 열기</a></div>`;
  }
  // ---------- 읽기
  const chars = b => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('euc-kr').decode(b); } };
  async function read(f) {
    const ext = f.name.split('.').pop().toLowerCase(); if (f.size > 3e7) return { err: 'big' }; const b = async () => new Uint8Array(await f.arrayBuffer());
    try { return ext === 'txt' ? { pages: [chars(await b())] } : ext === 'pdf' || f.type === 'application/pdf' ? pdfText(await b(), 300) : { err: 'type' }; } catch { return { err: 'bad' }; }
  }
  async function add(files) {
    const Q = [...files].slice(0, MAX); if (!Q.length) return say('PDF를 찾지 못했습니다.'); if (busy) return say('앞에 넣은 파일을 읽는 중입니다.'); busy = true; if (ex) { L = []; ex = false; } const had = new Set(L.map(o => o.file + '|' + o.size));
    try {
      for (const [i, f] of Q.entries()) { if (had.has(f.name + '|' + f.size)) continue; say(`읽는 중 ${i + 1} / ${Q.length}`); if (i % 3 === 0) await wait(0); let R; const r = await read(f); try { R = look(r, f.name, X, day); } catch { R = look({ err: 'bad' }, f.name, X, day); } for (const o of R) { o.file = f.name; o.size = f.size; o.src = r.err === 'type' ? null : f; L.push(o); } }
    } finally { busy = false; }
    L = order(L); draw(); done();
  }
  function done() { const m = L.filter(o => ASK.includes(o.v)).length; say(m ? `${L.length}개 가운데 번호가 없는 것이 ${m}개입니다.` : `${L.length}개를 확인했습니다.`); $('.nq-r').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  function sample() { if (busy) return; L = order(SAMPLE.flatMap(s => look(s.err ? { err: s.err } : { pages: [s.text] }, s.name, X, day).map(o => ({ ...o, file: s.name })))); ex = true; draw(); done(); }
  /** 끌어다 놓은 것에서 파일을 꺼낸다. 폴더면 안의 PDF를 모은다 */
  async function dropped(dt) {
    const E = [...(dt.items || [])].map(i => i.webkitGetAsEntry?.()), dir = E.filter(e => e?.isDirectory), out = [...dt.files].filter((_, i) => !E[i]?.isDirectory), walk = async e => { if (out.length >= MAX) return; if (e.isFile) { if (/\.(pdf|txt)$/i.test(e.name)) out.push(await new Promise((y, n) => e.file(y, n))); return; } const r = e.createReader(); for (;;) { const G = await new Promise((y, n) => r.readEntries(y, n)); if (!G.length) break; for (const x of G) await walk(x); } };
    try { for (const d of dir) await walk(d); } catch { say('폴더를 열지 못했습니다. ‘폴더째 고르기’로 골라 주세요.'); } return out;
  }
  // ---------- 복사와 넘기기
  async function copy(text, b, t) {
    let ok = true; try { await navigator.clipboard.writeText(text); } catch { const a = document.createElement('textarea'); a.value = text; a.className = 'nq-x'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); b.focus(); }
    say(ok ? t : '이 브라우저에서는 복사할 수 없습니다.'); if (!ok) return; const was = b.dataset.t ||= b.textContent; b.textContent = '복사했습니다'; clearTimeout(b.tm); b.tm = setTimeout(() => { b.textContent = was; }, 1800);
  }
  /** 고른 PDF를 이 브라우저의 저장 공간에 잠깐 두면 체험판이 꺼내 가고 지운다 */
  function hand(id, files) { const o = indexedDB.open('chem-in', 1); o.onupgradeneeded = () => o.result.createObjectStore('f'); o.onsuccess = () => { const db = o.result, t = db.transaction('f', 'readwrite'); t.objectStore('f').put(files, id); t.oncomplete = t.onabort = () => db.close(); }; }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'pdf') $('#nq-f').click(); else if (a === 'dir') $('#nq-g').click(); else if (a === 'ex') sample(); else if (a === 'clear') { L = []; ex = false; draw(); say('결과를 지웠습니다.'); $('[data-a="pdf"]').focus(); }
    else if (a === 'no') copy(L[b.dataset.i].no, b, `${L[b.dataset.i].no} 복사했습니다.`); else if (a === 'tab') copy(table(L), b, '결과를 복사했습니다. 엑셀에 붙여 넣으세요.'); else if (a === 'ask') copy(letter(byMaker(L)[b.dataset.i][1]), b, '요청 글을 복사했습니다.');
    else if (a === 'go') { const F = forApp(L); b.href = APP; if (F.length) try { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); hand(id, F); b.href = `${APP}#in=${id}`; } catch { /* 저장 공간이 막힌 브라우저에서는 체험판만 연다 */ } }
  });
  for (const id of ['nq-f', 'nq-g']) $('#' + id).addEventListener('change', e => { const F = [...e.target.files].filter(f => id === 'nq-f' || /\.(pdf|txt)$/i.test(f.name)); e.target.value = ''; add(F); });
  const has = e => [...(e.dataTransfer?.types || [])].includes('Files'), mark = n => { over = Math.max(0, n); root.classList.toggle('nq-on', over > 0); };
  addEventListener('dragenter', e => { if (has(e)) { e.preventDefault(); mark(over + 1); } }); addEventListener('dragover', e => { if (has(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } }); addEventListener('dragleave', e => { if (has(e)) mark(over - 1); });
  addEventListener('drop', async e => { if (!has(e)) return; e.preventDefault(); mark(0); add(await dropped(e.dataTransfer)); });
  try { indexedDB.deleteDatabase('chem-in'); } catch { /* 저장 공간이 막힌 브라우저 */ } window.__num = { L: () => L, add, sample, draw, letter: i => letter(byMaker(L)[i][1]), table: () => table(L), forApp: () => forApp(L), hand };
})();

return { ASK, byMaker, forApp, count };
})();
})();
