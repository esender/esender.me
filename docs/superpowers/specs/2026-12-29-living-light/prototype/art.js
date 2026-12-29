// Procedural pixel art: ramps, dithering, trees, mountains, skies.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const rgbOf = {}; const rgb = (h) => rgbOf[h] || (rgbOf[h] = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16)));
const rng = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const img = (w, h, f) => { const c = mk(w, h), g = c.getContext("2d"), d = g.createImageData(c.width, c.height); for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) { const k = f(x, y); if (k) { const p = rgb(k); d.data[i] = p[0]; d.data[i + 1] = p[1]; d.data[i + 2] = p[2]; d.data[i + 3] = 255; } } g.putImageData(d, 0, 0); return c; };
const pick = (R, v, x, y) => R[Math.max(0, Math.min(R.length - 1, Math.floor(v * (R.length - 1) + BAYER[(x & 3) + (y & 3) * 4])))];
const h2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
const vn = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h2(a, b) * (1 - u) + h2(a + 1, b) * u) * (1 - v) + (h2(a, b + 1) * (1 - u) + h2(a + 1, b + 1) * u) * v; };
const fbm = (x, y) => vn(x, y) * 0.55 + vn(x * 2.1, y * 2.1) * 0.3 + vn(x * 4.3, y * 4.3) * 0.15;
const PAL = {
  winter: { sky: ["#40589c", "#6484c4", "#94aede", "#ccd0e8", "#f7dcd0"], leaf: null, grass: ["#8fa6cc", "#bccde6", "#dfe9f6", "#ffffff"], rock: ["#3b4a78", "#56689a", "#7d90bb", "#aebcd9"], hill: ["#6f87b3", "#93a9cd", "#bccbe3", "#e4ecf7"], sea: ["#3f68a0", "#5683b8", "#79a4cf", "#b9d3ea"], snow: 60 },
  spring: { sky: ["#4f9bd9", "#7fbfe8", "#b0dcf0", "#dcefee", "#fbeedd"], leaf: ["#8a4a78", "#b8648f", "#dd8db0", "#f3b7cd", "#fde3ea"], grass: ["#2f6a44", "#4b8f4a", "#74b354", "#a9d46c"], rock: ["#4b5784", "#6a78a3", "#929fc2", "#c0c9de"], hill: ["#3f7a63", "#5c9a6c", "#86b97a", "#b4d592"], sea: ["#2f74a8", "#4592c0", "#6fb4d6", "#b5e0ec"], snow: 22 },
  summer: { sky: ["#2f7fd0", "#55a5e6", "#8bcbf2", "#c2e7f5", "#eef7ea"], leaf: ["#1d4a38", "#2c6a41", "#46893f", "#71a847", "#a9cc5c"], grass: ["#2a5f3c", "#3f8244", "#62a24a", "#94c45a"], rock: ["#48558a", "#6474a8", "#8b9ac6", "#b8c4df"], hill: ["#2b6455", "#3f805a", "#5f9d5d", "#8cb968"], sea: ["#1f6aa8", "#2f8ac4", "#55b0da", "#a9e0ee"], snow: 9 },
  autumn: { sky: ["#5a5a9e", "#9a739f", "#d98f86", "#f3b878", "#fbdf9d"], leaf: ["#6b2a26", "#a13f22", "#cf6324", "#e99532", "#f7cb5a"], grass: ["#6a4a2a", "#8f6a30", "#b58f3c", "#d6b75a"], rock: ["#4a4478", "#695f94", "#8f82ae", "#bba9c6"], hill: ["#6a4550", "#8f5f4c", "#b8814b", "#d9a95c"], sea: ["#3a5488", "#51709e", "#7f93b5", "#d9b8a8"], snow: 14 },
};
const PINE = ["#16333c", "#1f4a49", "#2f6551", "#4c8159", "#76a066"], WOOD = ["#3a2430", "#5b3a36", "#7d5440", "#a5764f"], SOIL = ["#33222e", "#4b3138", "#66463d", "#83604a"];
const memo = {}; const once = (k, f) => memo[k] || (memo[k] = f());
function leafTree(w, h, R, seed) {
  const q = rng(seed * 97 + 5), B = []; const cy = h * 0.38;
  for (let i = 0; i < 11; i++) { const a = q() * 6.28, d = Math.sqrt(q()); B.push([w / 2 + Math.cos(a) * d * w * 0.27, cy + Math.sin(a) * d * h * 0.2, w * (0.14 + q() * 0.1)]); }
  return img(w, h, (x, y) => {
    let z = -1, n = null; for (const [a, b, r] of B) { const e = r + (h2(x, y) - 0.5) * 2.4, dx = x - a, dy = y - b, s = e * e - dx * dx - dy * dy; if (s > 0) { const zz = Math.sqrt(s) - (b - cy) * 0.3; if (zz > z) { z = zz; n = [dx / r, dy / r, Math.sqrt(s) / r]; } } }
    if (n) return pick(R, 0.36 - n[0] * 0.3 - n[1] * 0.42 + n[2] * 0.12 - (y - cy) / h * 0.7 + (vn(x / 2.2, y / 2.2 + seed) - 0.5) * 0.55, x, y);
    const t = Math.max(1, w * 0.045), k = Math.abs(x - w / 2 - Math.sin(y / 9 + seed) * 1.2); if (y > h * 0.5 && k < t + (y > h - 3 ? 1.5 : 0)) return WOOD[x < w / 2 ? 2 : 1];
    return null;
  });
}
function bareTree(w, h, seed) {
  const c = mk(w, h), g = c.getContext("2d"), q = rng(seed * 53 + 9);
  const go = (x, y, a, l, t) => { for (let i = 0; i < l; i++) { x += Math.cos(a); y += Math.sin(a); const s = Math.max(1, Math.round(t)); g.fillStyle = WOOD[1]; g.fillRect(Math.round(x), Math.round(y), s, s); if (s > 1) { g.fillStyle = WOOD[2]; g.fillRect(Math.round(x), Math.round(y), 1, s); } if (Math.abs(Math.cos(a)) > 0.35) { g.fillStyle = "#f4f8fd"; g.fillRect(Math.round(x), Math.round(y) - 1, 1, 1); } } if (l > 4) { const n = l > 9 ? 3 : 2; for (let k = 0; k < n; k++) go(x, y, a + (k - (n - 1) / 2) * (0.75 + q() * 0.3) + (q() - 0.5) * 0.3, l * (0.62 + q() * 0.14), t * 0.6); } };
  go(w / 2, h, -Math.PI / 2, h * 0.36, Math.max(2, w * 0.08)); return c;
}
function pineTree(h, snow, seed) {
  const w = Math.round(h * 0.52) | 1, m = w >> 1, T = Math.max(4, Math.round(h / 9));
  return img(w, h, (x, y) => { const d = Math.abs(x - m), yy = y / (h - 4), k = y % T; if (y >= h - 4) return d < Math.max(1, h / 28) ? WOOD[x < m ? 2 : 1] : null; const e = yy * m * 0.78 + (k / T) * m * 0.3 + (h2(x, y + seed * 7) - 0.4) * 1.6; if (d > e) return null; if (snow && k < T * 0.42 && h2(x + seed, y) > 0.22) return x < m + 1 ? "#ffffff" : "#c3d3ea"; return pick(PINE, 0.62 - (x - m) / m * 0.36 - (k / T) * 0.3 + (h2(x >> 1, y + seed) - 0.5) * 0.4, x, y); });
}
const treeFor = (S, size, seed) => once(`t${S}${size}${seed}`, () => S === "winter" ? bareTree(size, Math.round(size * 1.15), seed) : leafTree(size, Math.round(size * 1.15), seed % 4 === 3 && S !== "summer" ? PAL.summer.leaf : PAL[S].leaf, seed));
const pineFor = (S, h, seed) => once(`p${S === "winter"}${h}${seed}`, () => pineTree(h, S === "winter", seed));
const skyImg = (w, h, R) => img(w, h, (x, y) => pick(R, y / h, x, y));
const ridgeAt = (x, seed) => { const a = 1 - Math.abs(vn(x / 88, seed) * 2 - 1), b = 1 - Math.abs(vn(x / 34, seed + 9) * 2 - 1); return a * 0.68 + b * 0.24 + vn(x / 7, seed + 3) * 0.08; };
const mountains = (w, h, amp, S, seed) => { const P = PAL[S], H = []; for (let x = 0; x < w; x++) H.push(h - 20 - ridgeAt(x, seed) * amp); return img(w, h, (x, y) => { const t = y - H[x]; if (t < 0) return null; const u = x + (vn(x / 13, y / 21) - 0.5) * 26, e = fbm(u / 21, y / 34 + seed), f = fbm((u + 5) / 21, (y - 2) / 34 + seed), v = 0.46 + (f - e) * 3.1; const sn = t < (P.snow * (1 + (vn(x / 6, 4) - 0.5) * 1.1)) * Math.max(0, Math.min(1.4, (h - 20 - amp * 0.36 - H[x]) / (amp * 0.32))) + (v - 0.4) * 9; return sn ? pick(["#9db0d4", "#c9d6ea", "#ffffff"], v + 0.18, x, y) : pick(P.rock, v - t / h * 0.18, x, y); }); };
function photo(S, seed, kind) {
  const w = 240, h = 150, c = mk(w, h), g = c.getContext("2d"), P = PAL[S], q = rng(seed * 31 + 7);
  if (kind === "fog") { const F = ["#dfe5e4", "#c3cfd0", "#a3b4b6", "#7f9598", "#5a7276", "#38515a"]; g.drawImage(skyImg(w, h, [F[1], F[0], F[1]]), 0, 0); for (let l = 1; l < 6; l++) for (let i = 0; i < 9; i++) { const H = 40 + l * 11 + q() * 24; g.drawImage(tint(pineFor("summer", Math.round(H / 6) * 6, i % 4), F[l]), Math.round(i * 30 + q() * 24 - 24), Math.round(70 + l * 17 - H)); } return c; }
  g.drawImage(skyImg(w, 110, P.sky), 0, 0);
  if (kind === "city") { for (let i = 0; i < 16; i++) { const bw = 14 + q() * 18, bh = 24 + q() * 44, x = i * 16 - 8; g.fillStyle = ["#2a2c5a", "#343668", "#1f2148"][i % 3]; g.fillRect(x, 150 - bh, bw, bh); for (let a = 3; a < bw - 3; a += 5) for (let b = 4; b < bh - 4; b += 7) if (q() > 0.45) { g.fillStyle = q() > 0.3 ? "#ffd27a" : "#ffb15c"; g.fillRect(x + a, 150 - bh + b, 2, 3); } } return c; }
  g.drawImage(mountains(w, 110, 78, S, seed), 0, 0);
  if (kind === "lake") { const k = mk(w, 110); k.getContext("2d").drawImage(c, 0, 0, w, 110, 0, 0, w, 110); for (let j = 0; j < 52; j++) g.drawImage(k, 0, 96 - j * 1.4, w, 1, Math.round(Math.sin(j / 2.3) * (1 + j / 16)), 98 + j, w, 1); g.fillStyle = P.sea[1] + "66"; g.fillRect(0, 98, w, 52); for (let i = 0; i < 40; i++) { g.fillStyle = P.sea[3]; g.fillRect(q() * w, 100 + q() * 48, 3 + q() * 7, 1); } g.drawImage(pineFor(S, 90, 1), 4, 62); g.drawImage(pineFor(S, 72, 2), 38, 80); return c; }
  g.drawImage(img(w, 62, (x, y) => y < 9 + Math.sin(x / 31 + seed) * 6 ? null : pick(P.grass, 0.75 - y / 90 + (vn(x / 5, y / 3) - 0.5) * 0.7, x, y)), 0, 88);
  for (let i = 0; i < 9; i++) { const s = 36 + Math.floor(q() * 4) * 8, x = q() * w - 20, y = 104 + i * 4; g.drawImage(i % 3 ? pineFor(S, s, i % 4) : treeFor(S, s, i % 5), Math.round(x), Math.round(y - s)); } return c;
}
function tint(c, k) { const o = mk(c.width, c.height), g = o.getContext("2d"); g.drawImage(c, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = k; g.fillRect(0, 0, o.width, o.height); return o; }
