// I campi: solo scenografia, le regole sono uguali ovunque. Ogni campo disegna su canvas lo sfondo e il muretto.
import { fondale as mare, muretto } from './disegni.js';

const grad = (g, y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
const pieno = (g, col, ...p) => { g.fillStyle = col; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
const tondo = (g, col, x, y, r) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const riq = (g, col, x, y, w, h, r = 0) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

function terreno(g, W, H, su, giu, fascia, linea) {
  g.fillStyle = grad(g, 440, H, su, giu); g.fillRect(0, 440, W, H - 440);
  const k = x => 600 + (x - 600) * 1.32;
  if (fascia) for (let i = 0; i < 8; i += 2) pieno(g, fascia, [i * 150, 440], [i * 150 + 150, 440], [k(i * 150 + 150), H], [k(i * 150), H]);
  g.strokeStyle = linea; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 456); g.lineTo(W, 456); g.moveTo(600, 456); g.lineTo(600, H); g.stroke(); g.beginPath(); g.ellipse(600, 540, 150, 34, 0, 0, 7); g.stroke();
}

function stadio(g, W, H) {
  g.fillStyle = grad(g, 0, 330, '#10163f', '#2a2f78', '#5a4aa0'); g.fillRect(0, 0, W, 440);
  for (let i = 0; i < 60; i++) tondo(g, `rgba(255,255,255,${.35 + (i % 4) * .15})`, (i * 197) % W, (i * 71) % 190, 1 + (i % 3) * .6);
  tondo(g, '#fff3c4', 720, 78, 34); tondo(g, '#1b2154', 736, 68, 30);
  // tribune
  pieno(g, '#1a1d4d', [0, 214], [230, 236], [970, 236], [W, 214], [W, 440], [0, 440]);
  pieno(g, '#ffd23f', [0, 208], [230, 230], [970, 230], [W, 208], [W, 215], [970, 237], [230, 237], [0, 215]);
  const P = ['#ff5a3c', '#1f8fe0', '#ffd23f', '#e84a8a', '#2fb7a6', '#fff', '#7a5bd0'];
  for (let r = 0; r < 5; r++) for (let i = 0; i < 62; i++) { const x = i * 20 + (r % 2) * 10, curva = Math.max(0, Math.abs(x - 600) - 370) / 230 * 22; g.globalAlpha = .5; tondo(g, P[(i * 5 + r * 3) % 7], x, 256 - curva + r * 21, 7); } g.globalAlpha = 1;
  // riflettori
  for (const [x, v] of [[128, 1], [W - 128, -1]]) {
    const q = g.createLinearGradient(x, 60, x + v * 420, 470); q.addColorStop(0, 'rgba(255,250,210,.5)'); q.addColorStop(1, 'rgba(255,250,210,0)'); pieno(g, q, [x - 40, 62], [x + 40, 62], [x + v * 640, 470], [x + v * 130, 470]);
    riq(g, '#0b0f2c', x - 5, 90, 10, 240); riq(g, '#0b0f2c', x - 58, 34, 116, 62, 8);
    for (let i = 0; i < 8; i++) tondo(g, '#fffbe0', x - 40 + (i % 4) * 27, 52 + (i >> 2) * 26, 9);
  }
  terreno(g, W, H, '#3f9f58', '#1f6f45', 'rgba(255,255,255,.1)', 'rgba(255,255,255,.9)');
}

function palestra(g, W, H) {
  g.fillStyle = grad(g, 0, 340, '#d9623d', '#f08a4b'); g.fillRect(0, 0, W, 440);
  g.fillStyle = 'rgba(110,30,20,.16)'; for (let r = 0; r < 15; r++) for (let i = -1; i < 16; i++) if ((i * 7 + r * 3) % 4 === 0) g.fillRect(i * 80 + (r % 2) * 40, r * 24, 74, 19);
  // finestroni
  for (const x of [250, 470, 690]) { riq(g, '#5a2320', x - 8, 30, 176, 116, 8); g.fillStyle = grad(g, 38, 138, '#8fdcf2', '#e6f7e4'); g.fillRect(x, 38, 160, 100); g.fillStyle = '#5a2320'; g.fillRect(x + 77, 38, 6, 100); g.fillRect(x, 86, 160, 5); pieno(g, 'rgba(255,255,255,.4)', [x + 14, 138], [x + 54, 38], [x + 72, 38], [x + 32, 138]); }
  // lampade
  for (const x of [140, 600, 1060]) { g.fillStyle = '#5a2320'; g.fillRect(x - 2, 0, 4, 20); pieno(g, '#2b1a1d', [x - 34, 34], [x - 14, 16], [x + 14, 16], [x + 34, 34]); riq(g, '#fff3b0', x - 26, 34, 52, 7, 3); pieno(g, 'rgba(255,240,170,.13)', [x - 26, 40], [x + 26, 40], [x + 120, 330], [x - 120, 330]); }
  // sacco da boxe
  g.fillStyle = '#2b1a1d'; g.fillRect(96, 0, 5, 120); riq(g, '#7d1f28', 70, 118, 58, 158, 18); riq(g, '#a8303a', 70, 118, 22, 158, 14); riq(g, '#f2f2ee', 70, 176, 58, 15);
  // rastrelliera con dischi e manubri
  const C = ['#1f8fe0', '#ffd23f', '#2fb7a6', '#b3122e'];
  riq(g, '#3b2a30', 930, 74, 230, 12, 4); riq(g, '#3b2a30', 930, 166, 230, 12, 4); riq(g, '#3b2a30', 936, 74, 12, 250); riq(g, '#3b2a30', 1142, 74, 12, 250);
  for (let i = 0; i < 4; i++) { tondo(g, '#2b1a1d', 976 + i * 46, 128, 26); tondo(g, C[i], 976 + i * 46, 128, 21); tondo(g, '#2b1a1d', 976 + i * 46, 128, 6); }
  for (let i = 0; i < 3; i++) { const x = 968 + i * 62; g.fillStyle = '#c9ced4'; g.fillRect(x, 206, 44, 7); for (const a of [-3, 35]) riq(g, '#2b1a1d', x + a, 192, 13, 35, 4); }
  // bilanciere con le tre luci bianche della gara
  g.fillStyle = '#c9ced4'; g.fillRect(300, 252, 520, 8); for (const [x, h, c] of [[318, 88, C[3]], [344, 74, C[0]], [368, 52, C[1]], [738, 52, C[1]], [760, 74, C[0]], [784, 88, C[3]]]) { riq(g, '#2b1a1d', x - 3, 256 - h / 2 - 3, 24, h + 6, 6); riq(g, c, x, 256 - h / 2, 18, h, 5); }
  riq(g, '#2b1a1d', 500, 160, 120, 44, 12); for (let i = 0; i < 3; i++) tondo(g, '#fff', 528 + i * 32, 182, 12);
  g.fillStyle = '#b8452f'; g.fillRect(0, 326, W, 120);
  terreno(g, W, H, '#e8b06a', '#c98442', null, 'rgba(255,255,255,.95)');
  g.strokeStyle = 'rgba(120,60,20,.28)'; g.lineWidth = 2; for (let i = -6; i < 31; i++) { g.beginPath(); g.moveTo(i * 50, 440); g.lineTo(600 + (i * 50 - 600) * 1.32, H); g.stroke(); }
}

function neve(g, W, H) {
  g.fillStyle = grad(g, 0, 330, '#4f9fd6', '#a9dcf2', '#f7ecdf'); g.fillRect(0, 0, W, 440);
  tondo(g, 'rgba(255,255,255,.4)', 300, 104, 74); tondo(g, '#fffdf0', 300, 104, 48);
  const monte = (x, y, l, roc, om) => { pieno(g, roc, [x - l, 350], [x, y], [x + l, 350]); pieno(g, om, [x, y], [x + l, 350], [x + l * .2, 350]); const n = (350 - y) * .38, k = l / (350 - y); pieno(g, '#fff', [x, y], [x + n * k, y + n], [x + n * k * .5, y + n * .8], [x + n * k * .15, y + n * 1.15], [x - n * k * .3, y + n * .78], [x - n * k, y + n]); };
  monte(150, 150, 260, '#7a93b8', '#637da6'); monte(980, 120, 300, '#7a93b8', '#637da6'); monte(560, 64, 330, '#8ea6c8', '#7690b6'); monte(780, 176, 220, '#6d87ae', '#5a739b');
  g.fillStyle = '#e8f3fa'; g.beginPath(); g.moveTo(0, 290); g.bezierCurveTo(260, 236, 420, 320, 660, 288); g.bezierCurveTo(860, 262, 1000, 312, W, 262); g.lineTo(W, 440); g.lineTo(0, 440); g.fill();
  const pino = (x, y, s) => { riq(g, '#6b3f2a', x - 5 * s, y - 14 * s, 10 * s, 16 * s); for (const [h, l] of [[0, 40], [28, 32], [54, 22]]) { pieno(g, '#1f6b57', [x - l * s, y - (12 + h) * s], [x, y - (62 + h) * s], [x + l * s, y - (12 + h) * s]); pieno(g, '#fff', [x - l * .42 * s, y - (41 + h) * s], [x, y - (63 + h) * s], [x + l * .42 * s, y - (41 + h) * s], [x + l * .1 * s, y - (35 + h) * s]); } };
  for (const [x, y, s] of [[60, 318, 1.1], [150, 326, .8], [1130, 312, 1.2], [1040, 322, .85], [410, 326, .7], [480, 330, .9]]) pino(x, y, s);
  // baita
  riq(g, '#8a4f2f', 806, 246, 150, 84); g.fillStyle = 'rgba(50,20,10,.28)'; for (let i = 1; i < 6; i++) g.fillRect(806, 246 + i * 14, 150, 3); riq(g, '#ffd86b', 826, 268, 34, 30, 3); riq(g, '#5a2f1c', 900, 264, 34, 66, 3); g.fillStyle = '#8a4f2f'; g.fillRect(841, 268, 4, 30);
  pieno(g, '#5a2f1c', [788, 252], [881, 186], [974, 252]); pieno(g, '#fff', [782, 246], [881, 172], [980, 246], [964, 250], [881, 196], [798, 250]); riq(g, '#7b6a66', 918, 176, 18, 40);
  terreno(g, W, H, '#f4fafd', '#c9e2f0', 'rgba(120,180,220,.2)', '#2f7fc4');
}

export const CAMPI = [
  { id: 'mare', nome: 'Mare', sfondo: mare, muro: ['#fff4e2', '#e9cfae', '#ff5a3c'], tifo: 0xffffff, polvere: [0xd8f0c0, 0xffffff] },
  { id: 'palestra', nome: 'Palestra', sfondo: palestra, muro: ['#2f3a44', '#1d252c', '#ffd23f'], tifo: 0xffffff, polvere: [0xffffff, 0xf3ddba] },
  { id: 'neve', nome: 'Neve', sfondo: neve, muro: ['#ffffff', '#bcd9ea', '#2f7fc4'], tifo: 0xffffff, polvere: [0xffffff, 0xd6ecf7], fiocchi: true },
  { id: 'stadio', nome: 'Stadio', sfondo: stadio, muro: ['#20265e', '#151a45', '#ffd23f'], tifo: 0xb9b6e6, polvere: [0xbfe6c2, 0xffffff] },
];
export const campo = id => CAMPI.find(c => c.id === id) || CAMPI[0];
export const risolvi = id => id === 'caso' ? CAMPI[Math.random() * CAMPI.length | 0].id : campo(id).id;
export const CAMPO_TURNO = ['palestra', 'neve', 'mare', 'stadio']; // torneo: la finale è allo stadio
export { muretto };
