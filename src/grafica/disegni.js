// I disegni del gioco: corpi, palloni e campo su canvas, teste dalle immagini in facce/.
const INK = '#2b1a1d';

export function tela(w, h, k, f) {
  const c = document.createElement('canvas'); c.width = w * k; c.height = h * k;
  const g = c.getContext('2d'); g.scale(k, k); g.lineJoin = g.lineCap = 'round'; f(g, w, h); return c;
}
const forma = (g, fill, path, lw = 3.4) => { g.beginPath(); path(g); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } };
const linea = (g, col, lw, path) => { g.beginPath(); path(g); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); };
const ov = (x, y, a, b, r = 0) => g => g.ellipse(x, y, a, b, r, 0, 7);
const poli = pts => g => { pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };

// maglia/calzoni/scarpa e tratti presi dagli sprite di WatchOut Bro Fighters
const LOOK = {
  bro:       { pelle: '#e4b596', maglia: '#1f3a7a', righe: '#c0392b', calzoni: '#f2f2ee', scarpa: '#2b2b2b' },
  doc:       { pelle: '#e3b08e', maglia: '#f1f3f4', sotto: '#4f9d8c', calzoni: '#4f9d8c', scarpa: '#f1f3f4' },
  doclady:   { pelle: '#e8b896', maglia: '#b3122e', meta: '#1d2f6f', calzoni: '#3a5a8c', scarpa: '#ececec' },
  argus:     { pelle: '#ebbd9f', maglia: '#5b6b3a', calzoni: '#6d7a48', scarpa: '#1e1a16' },
  spritzu:   { pelle: '#eab89a', maglia: '#2f3a44', calzoni: '#1f2328', scarpa: '#3a3a3a' },
  broddoris: { pelle: '#efc4a2', maglia: '#1e1e24', calzoni: '#2a2a32', scarpa: '#444' },
  brodij:    { pelle: '#d39d77', maglia: '#d39d77', calzoni: '#1b1b1f', scarpa: '#3a7bd5' },
  pavone:    { pelle: '#ecc6a6', maglia: '#f2f2ee', sotto: '#2f8f8a', calzoni: '#3b4250', scarpa: '#2a2a2a' },
  mc:        { pelle: '#e2b192', maglia: '#e0b53a', calzoni: '#1b1b1b', scarpa: '#e0b53a' },
  ste:       { pelle: '#dcaa86', maglia: '#1d4fa0', calzoni: '#1d4fa0', scarpa: '#ececec' },
};

// Aura dorata dello speciale: fiamme a punta attorno al personaggio, origine ai piedi. n sceglie il fotogramma.
export function aura(g, n) {
  const fiamma = (rx, ry, lung, col, bordo) => {
    const N = 17, da = 2.5, passo = (2 * Math.PI - .9) / N, giro = (n % 4) / 4 - .5; // aperta in basso, sotto i piedi
    const orlo = (k, r) => { const a = 2.02 + k * passo; return [Math.cos(a) * rx * r, -72 + Math.sin(a) * ry * r]; };
    g.beginPath(); g.moveTo(...orlo(0, .8));
    for (let i = 0; i < N; i++) {
      const [bx, by] = orlo(i + .5 + giro * .5, 1), su = Math.max(0, (-by - 10) / 150), l = lung * (.45 + su) * (.75 + .25 * Math.sin(i * da + n * 1.7));
      const tx = bx * (1 + .22 * (1 - su)), ty = by - l, [ax, ay] = orlo(i + .15, 1.02), [cx, cy] = orlo(i + 1, .9), [ex, ey] = orlo(i + .85, 1.02);
      g.quadraticCurveTo(ax, ay, tx, ty); g.quadraticCurveTo(ex, ey, cx, cy);
    }
    g.quadraticCurveTo(0, 14, ...orlo(0, .8)); g.closePath(); g.fillStyle = col; g.fill();
    if (bordo) { g.lineWidth = 4; g.strokeStyle = bordo; g.stroke(); }
  };
  const alone = g.createRadialGradient(0, -78, 40, 0, -78, 130); alone.addColorStop(0, 'rgba(255,214,70,.75)'); alone.addColorStop(1, 'rgba(255,190,30,0)');
  g.fillStyle = alone; g.fillRect(-135, -215, 270, 300);
  fiamma(80, 84, 62, '#ffb013', '#d97a00'); fiamma(70, 76, 46, '#ffd93b'); fiamma(60, 66, 30, '#fff6c2');
}

export function piuma(g, l, k = 1) {
  linea(g, '#0b6b60', 5 * k, g => { g.moveTo(0, 0); g.lineTo(l * .8, 0); });
  forma(g, '#12a08f', ov(l * .82, 0, 22 * k, 15 * k), 3 * k + 1); forma(g, '#ffc93c', ov(l * .85, 0, 14 * k, 10 * k), 0);
  forma(g, '#1763b8', ov(l * .87, 0, 9.5 * k, 7 * k), 0); forma(g, '#0c1c44', ov(l * .9, 0, 5 * k, 4 * k), 0);
}
// Facce: facce/<id>-ok.webp, <id>-calcio.webp, <id>-stun.webp (rivolte a destra, sfondo trasparente).
// Le tre immagini di un personaggio hanno lo stesso ritaglio, così la testa non salta quando cambia espressione.
const FILE = import.meta.glob('./facce/*.webp', { eager: true, query: '?url', import: 'default' }), FACCE = {};
export const caricaFacce = () => Promise.all(Object.entries(FILE).map(async ([k, url]) => { const im = new Image(); im.src = url; await im.decode(); FACCE[k.match(/([^/]+)\.webp$/)[1]] = im; }));
const UMORE = { ok: 'ok', gioia: 'ok', calcio: 'calcio', stun: 'stun', sonno: 'stun' };
const ALTEZZA = { bro: 122, doc: 125, doclady: 128, argus: 122, spritzu: 124, broddoris: 122, brodij: 124, pavone: 119, mc: 141, ste: 124 }; // in unità di campo, cappelli e corone compresi
export function testa(g, id, u = 'ok') { // origine: centro della testa, mento a +52
  const f = FACCE[`${id}-${UMORE[u]}`], h = ALTEZZA[id], w = h * f.naturalWidth / f.naturalHeight;
  g.imageSmoothingQuality = 'high'; g.drawImage(f, -w / 2, 52 - h, w, h);
}

export function corpo(g, id) { // origine: centro del busto
  const L = LOOK[id];
  forma(g, L.calzoni, g => g.roundRect(-18, 4, 36, 16, 6));
  forma(g, L.maglia, g => { g.moveTo(-19, -16); g.lineTo(19, -16); g.quadraticCurveTo(24, 2, 19, 11); g.lineTo(-19, 11); g.quadraticCurveTo(-24, 2, -19, -16); });
  g.fillStyle = 'rgba(40,10,20,.17)'; g.fillRect(-19, -15, 9, 25);
  const strisce = (c, w) => linea(g, c, w, g => { g.moveTo(-19, -7); g.lineTo(19, -7); g.moveTo(-20, 3); g.lineTo(20, 3); });
  if (L.meta) { g.fillStyle = L.meta; g.beginPath(); g.moveTo(0, -14.5); g.lineTo(18, -14.5); g.quadraticCurveTo(22, 2, 18, 9.5); g.lineTo(0, 9.5); g.fill(); forma(g, '#f2f2ee', poli([[-7, -17], [7, -17], [0, -9]]), 2.2); }
  if (L.righe) strisce(L.righe, 5);
  if (L.sotto) { forma(g, L.sotto, poli([[-6, -16], [9, -16], [6, 10], [-2, 10]]), 0); linea(g, INK, 2, g => { g.moveTo(-6, -16); g.lineTo(-2, 10); g.moveTo(9, -16); g.lineTo(6, 10); }); }
  if (id === 'doc') linea(g, '#59636b', 3, g => { g.moveTo(-8, -15); g.quadraticCurveTo(-6, 4, 6, 3); g.moveTo(12, -15); g.quadraticCurveTo(13, -4, 6, 3); });
  if (id === 'pavone') { g.fillStyle = '#e04a4a'; g.fillRect(12, -9, 2.6, 8); g.fillStyle = '#5aa0e0'; g.fillRect(15.5, -8, 2.6, 7); }
  if (id === 'broddoris') { forma(g, '#7a4a24', g => g.roundRect(-21, 1, 42, 10, 3), 2.6); forma(g, '#d5d5dc', g => g.rect(3, 3, 8, 6), 1.6); }
  if (id === 'brodij') { linea(g, '#3a4352', 3, g => { g.moveTo(-17, -10); g.lineTo(-11, -4); g.lineTo(-17, 1); g.lineTo(-11, 7); }); linea(g, 'rgba(90,40,20,.6)', 2, g => { g.moveTo(3, -13); g.lineTo(3, 8); g.moveTo(-6, -5); g.quadraticCurveTo(3, 0, 13, -5); }); }
  if (id === 'mc') { g.fillStyle = INK; g.font = '400 17px "Lilita One",sans-serif'; g.textAlign = 'center'; g.fillText('10', 2, 5); }
  if (id === 'argus') { g.fillStyle = '#3a4524'; for (const [x, y, r] of [[-8, -8, 5], [9, -2, 6], [-4, 6, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } linea(g, '#d8dce0', 2.6, g => { g.moveTo(-7, -15); g.lineTo(3, -3); g.lineTo(12, -15); }); }
  if (id === 'spritzu') { linea(g, '#3fe0c8', 3, g => { g.moveTo(-14, -14); g.lineTo(-10, 10); g.moveTo(15, -14); g.lineTo(12, 10); }); }
  if (id === 'ste') linea(g, '#d8d8d8', 2.6, g => { g.moveTo(3, -15); g.lineTo(3, 10); });
}
export function scarpa(g, id) { // origine: caviglia
  const L = LOOK[id];
  forma(g, L.pelle, g => g.roundRect(-6, -10, 12, 13, 4), 3);
  forma(g, L.scarpa, g => { g.moveTo(-11, -2); g.lineTo(7, -2); g.quadraticCurveTo(25, 0, 24, 11); g.lineTo(-12, 11); g.closePath(); });
  linea(g, INK, 4, g => { g.moveTo(-11, 11); g.lineTo(23, 11); });
}
export function pallone(g, r = 24) {
  forma(g, '#fff', ov(0, 0, r - 1.7, r - 1.7), 0);
  g.save(); g.beginPath(); g.arc(0, 0, r - 1.7, 0, 7); g.clip(); g.fillStyle = INK;
  const pent = (x, y, s, a) => { g.beginPath(); for (let i = 0; i < 5; i++) g.lineTo(x + Math.cos(a + i * 1.2566) * s, y + Math.sin(a + i * 1.2566) * s); g.fill(); };
  pent(0, 0, r * .36, -1.57); g.strokeStyle = INK; g.lineWidth = 2.2;
  for (let i = 0; i < 5; i++) { const a = -1.57 + i * 1.2566; g.beginPath(); g.moveTo(Math.cos(a) * r * .36, Math.sin(a) * r * .36); g.lineTo(Math.cos(a) * r * .72, Math.sin(a) * r * .72); g.stroke(); pent(Math.cos(a) * r * .95, Math.sin(a) * r * .95, r * .33, a + 3.14); }
  g.restore(); linea(g, INK, 3.4, g => g.arc(0, 0, r - 1.7, 0, 7));
}
export function ovale(g) { // pallone da rugby
  forma(g, '#a4522c', ov(0, 0, 50, 34), 4); g.save(); g.beginPath(); g.ellipse(0, 0, 48, 32, 0, 0, 7); g.clip(); g.fillStyle = '#fff'; g.fillRect(-34, -40, 8, 80); g.fillRect(26, -40, 8, 80); g.fillStyle = 'rgba(60,10,10,.22)'; g.fillRect(-60, 12, 120, 30); g.restore();
  linea(g, '#fff', 4, g => { g.moveTo(-14, -8); g.lineTo(14, -8); for (const x of [-9, 0, 9]) { g.moveTo(x, -14); g.lineTo(x, -2); } });
}

// ---------- campetto sul mare ----------
export function fondale(g, W, H) {
  const grad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
  g.fillStyle = grad(0, 330, '#1fa5d8', '#74d0e8', '#ffe9bf'); g.fillRect(0, 0, W, 340);
  g.fillStyle = 'rgba(255,246,205,.5)'; g.beginPath(); g.arc(905, 120, 92, 0, 7); g.fill(); g.fillStyle = '#fff6cf'; g.beginPath(); g.arc(905, 120, 62, 0, 7); g.fill();
  const nube = (x, y, s) => { g.fillStyle = '#fff'; g.beginPath(); for (const [a, b, r] of [[0, 0, 34], [38, -16, 42], [84, -4, 34], [120, 8, 22], [-32, 10, 20]]) { g.moveTo(x + a * s + r * s, y + b * s); g.arc(x + a * s, y + b * s, r * s, 0, 7); } g.fill(); g.fillStyle = 'rgba(120,190,215,.35)'; g.beginPath(); g.ellipse(x + 44 * s, y + 24 * s, 90 * s, 13 * s, 0, 0, 7); g.fill(); };
  nube(170, 110, 1); nube(610, 74, .72); nube(1040, 205, .6); nube(395, 190, .42);
  g.fillStyle = grad(300, 400, '#1488b0', '#22b7bf'); g.fillRect(0, 302, W, 100);
  g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 46; i++) { const x = (i * 211) % W, y = 310 + (i * 37) % 70; g.fillRect(x, y, 16 + (i * 13) % 34, 2.4); }
  // promontorio con faro
  g.fillStyle = '#5f9b76'; g.beginPath(); g.moveTo(0, 230); g.bezierCurveTo(70, 215, 120, 250, 190, 262); g.bezierCurveTo(250, 275, 270, 300, 330, 312); g.lineTo(0, 330); g.fill();
  g.fillStyle = '#d9a777'; g.beginPath(); g.moveTo(0, 284); g.bezierCurveTo(90, 272, 180, 290, 330, 312); g.lineTo(330, 318); g.lineTo(0, 336); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(92, 238); g.lineTo(98, 160); g.lineTo(122, 160); g.lineTo(128, 238); g.fill();
  g.fillStyle = '#ff5a3c'; g.fillRect(96, 180, 28, 16); g.fillRect(94, 212, 33, 16); g.fillRect(96, 134, 28, 8); g.fillStyle = '#ffd23f'; g.fillRect(101, 142, 18, 18); g.fillStyle = '#ff5a3c'; g.beginPath(); g.moveTo(94, 136); g.lineTo(110, 118); g.lineTo(126, 136); g.fill();
  // vela
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(742, 318); g.lineTo(742, 252); g.quadraticCurveTo(790, 290, 784, 318); g.fill(); g.fillStyle = '#ff5a3c'; g.beginPath(); g.moveTo(734, 318); g.lineTo(734, 266); g.quadraticCurveTo(712, 296, 708, 318); g.fill(); g.fillStyle = '#7a3a2a'; g.beginPath(); g.moveTo(700, 322); g.lineTo(794, 322); g.lineTo(780, 336); g.lineTo(716, 336); g.fill();
  // campo
  g.fillStyle = grad(440, H, '#5cbf4a', '#3a9a3f'); g.fillRect(0, 440, W, H - 440);
  g.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 8; i += 2) { const a = i * 150, k = x => 600 + (x - 600) * 1.32; g.beginPath(); g.moveTo(a, 440); g.lineTo(a + 150, 440); g.lineTo(k(a + 150), H); g.lineTo(k(a), H); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 456); g.lineTo(W, 456); g.moveTo(600, 456); g.lineTo(600, H); g.stroke(); g.beginPath(); g.ellipse(600, 540, 150, 34, 0, 0, 7); g.stroke();
}
export function muretto(g, W, [su, giu, bordo]) { // origine y=0 -> 400 nel mondo
  g.fillStyle = su; g.fillRect(0, 0, W, 48); g.fillStyle = giu; g.fillRect(0, 40, W, 8); g.fillStyle = bordo; g.fillRect(0, 0, W, 9);
  const C = ['#1f8fe0', '#ffd23f', '#2fb7a6', '#ff5a3c'];
  for (let i = 0; i < 12; i++) { g.fillStyle = C[i % 4]; g.beginPath(); g.moveTo(i * 100 + 22, 32); g.lineTo(i * 100 + 42, 17); g.lineTo(i * 100 + 62, 32); g.lineTo(i * 100 + 82, 17); g.lineTo(i * 100 + 82, 25); g.lineTo(i * 100 + 62, 40); g.lineTo(i * 100 + 42, 25); g.lineTo(i * 100 + 22, 40); g.fill(); }
}
export function tifosi(g, W, riga) { // file di spettatori
  const pelli = ['#f2bd93', '#d99d70', '#b97a50', '#f7cfae'], cap = ['#3b2a22', '#6b2f1f', '#c9863b', '#26262c', '#8d8d8d'], ves = ['#ff5a3c', '#1f8fe0', '#ffd23f', '#e84a8a', '#2fb7a6', '#fff', '#7a5bd0'];
  for (let i = 0; i < 27; i++) {
    const n = i * 7 + riga * 5, x = i * 46 + riga * 23, y = 34 + (n * 13) % 12;
    g.fillStyle = ves[n % 7]; g.beginPath(); g.roundRect(x - 17, y + 12, 34, 60, 12); g.fill();
    if (n % 3 === 0) { g.strokeStyle = pelli[n % 4]; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 14, y + 22); g.lineTo(x - 21, y - 14); g.moveTo(x + 14, y + 22); g.lineTo(x + 21, y - 14); g.stroke(); }
    g.fillStyle = pelli[n % 4]; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill();
    g.fillStyle = cap[n % 5]; g.beginPath(); g.arc(x, y - 2, 14.5, 3.3, 6.1); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(x - 5, y + 1, 1.8, 0, 7); g.arc(x + 5, y + 1, 1.8, 0, 7); g.fill(); g.fillStyle = '#7d1f28'; g.beginPath(); g.arc(x, y + 6, 3.4, 0, 3.14); g.fill();
  }
}
// porta sinistra; 110x230, la linea di terra è a y=222, la traversa a y=22
export function porta(g, davanti) {
  if (!davanti) {
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2;
    for (let i = 0; i <= 7; i++) { g.beginPath(); g.moveTo(i * 13, 24); g.lineTo(i * 13 - 8, 222); g.stroke(); }
    for (let i = 0; i <= 13; i++) { g.beginPath(); g.moveTo(-4, 26 + i * 15); g.quadraticCurveTo(45, 32 + i * 15, 88, 26 + i * 15); g.stroke(); }
    forma(g, '#d6dde0', g => g.roundRect(74, 8, 9, 200, 4), 3);
  } else {
    forma(g, '#fff', g => g.roundRect(-8, 14, 102, 16, 7), 3.6);
    forma(g, '#fff', g => g.roundRect(82, 18, 13, 218, 6), 3.6);
    g.fillStyle = '#ff5a3c'; for (const y of [60, 116, 172]) g.fillRect(83.8, y, 9.4, 26);
  }
}
