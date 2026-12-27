// Effetti sonori sintetizzati: nessun file da caricare.
let ctx, out, muto = false, tinta = 1; // tinta: piccola variazione, così i suoni ripetuti non stancano
export const setMuto = v => { muto = v; if (out) out.gain.value = v ? 0 : .5; aggiornaMusica(); };
export function accendi() { // va chiamata da un tocco o un tasto
  if (!ctx) { try { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muto ? 0 : .5; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .15; out.connect(lim).connect(ctx.destination); } catch { return; } }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  sblocca();
}
function tono(f0, f1, d, v = .3, tipo = 'sine', q = 0) {
  const t = ctx.currentTime + q, o = ctx.createOscillator(), a = ctx.createGain(); o.type = tipo;
  o.frequency.setValueAtTime(f0 * tinta, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * tinta), t + d);
  a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a).connect(out); o.start(t); o.stop(t + d + .02);
}
let rum;
function rumore(d, v, f0, f1, q = 0, att = .005) {
  if (!rum) { rum = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const b = rum.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + q, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain(); s.buffer = rum; s.loop = true;
  f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(f0 * tinta, t); f.frequency.exponentialRampToValueAtTime(f1 * tinta, t + d);
  a.gain.setValueAtTime(.001, t); a.gain.linearRampToValueAtTime(v, t + att); a.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(a).connect(out); s.start(t); s.stop(t + d + .02);
}
const S = {
  calcio: () => rumore(.08, .12, 900, 400), tiro: () => { tono(190, 60, .13, .6); rumore(.06, .4, 1800, 700); }, testa: () => tono(260, 130, .09, .3),
  rimbalzo: e => { const v = Math.min(.28, e.f / 3200); tono(150, 70, .09, v); }, palo: () => { tono(880, 830, .4, .25, 'triangle'); tono(1420, 1390, .25, .12); }, salto: () => tono(220, 420, .1, .1),
  dash: () => rumore(.17, .4, 700, 2600), spinta: () => rumore(.1, .3, 500, 200), botta: () => { tono(120, 40, .3, .7, 'square'); rumore(.2, .5, 700, 150); }, parata: () => { tono(520, 1040, .16, .3, 'triangle'); tono(180, 60, .16, .6); },
  arma: () => { rumore(.7, .45, 300, 2400, 0, .12); tono(110, 440, .5, .3, 'sawtooth'); tono(495, 990, .3, .22, 'triangle', .12); }, svanita: () => { tono(520, 130, .35, .2, 'triangle'); rumore(.3, .2, 1600, 300); }, speciale: () => { rumore(.9, .5, 250, 3200, 0, .7); tono(90, 260, .85, .3, 'sawtooth'); }, lancio: () => { rumore(.4, .7, 2600, 300); tono(260, 50, .35, .7); },
  cannone: () => { tono(110, 34, .35, .8); rumore(.2, .5, 900, 120); }, onda: () => tono(70, 55, .25, .7, 'square'), beat: () => tono(130, 45, .14, .7), puf: () => rumore(.18, .3, 1500, 500), flash: () => { tono(2600, 1900, .5, .16, 'triangle'); rumore(.15, .5, 3000, 900); }, scatto: () => { tono(140, 520, .16, .5, 'square'); rumore(.2, .5, 600, 2600); }, undo: () => { tono(900, 220, .4, .25, 'square'); },
  ultimi: () => [784, 784, 1046].forEach((f, i) => tono(f, f, .1, .22, 'square', i * .14)),
  fischio: () => { for (const q of [0, .05, .1, .15]) tono(2350, 2200, .06, .14, 'square', q); }, golden: () => [523, 659, 784, 1046].forEach((f, i) => tono(f, f, .22, .25, 'triangle', i * .1)),
  tic: () => tono(1500, 1150, .035, .07, 'triangle'), scegli: () => [660, 880, 1320].forEach((f, i) => tono(f, f, .12, .16, 'triangle', i * .055)),
  contrattacco: () => { tono(1200, 300, .18, .4, 'square'); tono(95, 34, .5, .8); rumore(.5, .6, 500, 3600, .05, .2); [523, 784, 1046].forEach((f, i) => tono(f, f, .28, .22, 'sawtooth', .12 + i * .08)); },
  vs: () => { rumore(.35, .35, 400, 2600); tono(120, 38, .45, .8, 'square', .32); rumore(.35, .6, 1400, 160, .32); [392, 523, 659].forEach((f, i) => tono(f, f, .3, .14, 'triangle', .45 + i * .07)); },
  gol: () => { rumore(1.9, .7, 700, 1000, 0, .15); [523, 659, 784].forEach((f, i) => tono(f, f, .3, .22, 'triangle', i * .09)); }, fine: () => { for (const q of [0, .3, .6]) tono(2350, 2150, q === .6 ? .6 : .2, .16, 'square', q); rumore(2.2, .5, 600, 900, .4, .2); },
};
const VARIA = new Set(['calcio', 'tiro', 'testa', 'rimbalzo', 'salto', 'dash', 'spinta', 'botta', 'palo', 'tic']);
export function suona(e) { if (e.e === 'gol') abbassa(2.4); if (!ctx || muto || !S[e.e]) return; tinta = VARIA.has(e.e) ? .92 + Math.random() * .16 : 1; S[e.e](e); }

// ---------- musica ----------
// I brani stanno in public/musica/ (mp3, fatti per ripartire in loop). Se un file manca, il gioco va avanti in silenzio.
// Percorso: brano -> volume del brano (dissolvenze) -> canale musica (abbassato su pausa e gol) -> altoparlanti.
// Gli effetti hanno il loro canale (out): spegnere la musica non spegne gli effetti, "Audio spento" spegne tutto.
const BRANI = { menu: 'musica/menu.mp3', partita: 'musica/partita.mp3' };
const VOL = { menu: .5, partita: .4 }, DISSOLVI = .8; // volume di ogni brano e durata della dissolvenza, in secondi
const brani = {}; let bus, musOn = true, voluto = null, piano = 1, sotto = 1, sottoT = 0, sbloccata = false;
function brano(n) {
  if (n in brani) return brani[n];
  const a = new Audio(BRANI[n]); a.loop = true; a.preload = 'auto';
  if (!bus) { bus = ctx.createGain(); bus.connect(ctx.destination); }
  const g = ctx.createGain(); g.gain.value = 0;
  try { ctx.createMediaElementSource(a).connect(g).connect(bus); } catch { return brani[n] = null; }
  a.addEventListener('error', () => { brani[n] = null; }, { once: true }); // file mancante: niente musica, niente errori
  return brani[n] = { a, g, ferma: 0 };
}
function aggiornaMusica(rampa = DISSOLVI) {
  if (!ctx) return;
  const t = ctx.currentTime, va = !muto && musOn && !document.hidden;
  for (const n in BRANI) {
    const on = va && n === voluto, b = on ? brano(n) : brani[n]; if (!b) continue;
    const v = on ? VOL[n] * piano * sotto : 0;
    b.g.gain.cancelScheduledValues(t); b.g.gain.setValueAtTime(b.g.gain.value, t); b.g.gain.linearRampToValueAtTime(v, t + (document.hidden ? .05 : rampa));
    clearTimeout(b.ferma);
    if (on) { if (b.a.paused) b.a.play().catch(() => {}); }
    else if (!b.a.paused) b.ferma = setTimeout(() => b.a.pause(), DISSOLVI * 1000 + 100);
  }
}
// iPhone fa partire un brano solo dentro un tocco: al primo tocco li avviamo tutti in silenzio, così dopo partono quando servono
function sblocca() {
  if (sbloccata) return; sbloccata = true;
  for (const n in BRANI) { const b = brano(n); if (b && n !== voluto) b.a.play().then(() => { if (n !== voluto) b.a.pause(); }).catch(() => {}); }
  aggiornaMusica();
}
/** Brano da suonare ('menu', 'partita' o null), a che volume (1 = pieno) e se ripartire dall'inizio. */
export function musica(n, { vol = 1, daCapo = false } = {}) {
  const b = n && brani[n]; if (daCapo && b) b.a.currentTime = 0;
  voluto = n; piano = vol; aggiornaMusica();
}
export function setMusica(v) { musOn = v; aggiornaMusica(); }
// la musica si fa da parte per qualche secondo (gol)
function abbassa(s) { sotto = .3; aggiornaMusica(.15); clearTimeout(sottoT); sottoT = setTimeout(() => { sotto = 1; aggiornaMusica(1.2); }, s * 1000); }
document.addEventListener('visibilitychange', () => aggiornaMusica());
