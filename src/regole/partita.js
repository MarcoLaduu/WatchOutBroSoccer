// Motore della partita: solo regole e fisica, nessuna grafica.
// Lo stato S è un oggetto semplice (serializzabile) e il passo è fisso a 1/60 s:
// serve a poter aggiungere l'online più avanti senza riscrivere nulla.

export const CAMPO = { W: 1200, H: 600, T: 520, PL: 92, PH: 240 }; // PL profondità e PH altezza delle porte
export const STEP = 1 / 60;
export const RB = 24;
// Le manopole del ritmo, da ritoccare con `node test/simula.mjs` sotto mano.
export const REG = {
  tiro: 790,        // velocità del calcio
  via: .17,         // distanza dalla porta alla ripresa (1 = tutto il campo)
  stacco: 170,      // velocità minima con cui la palla si stacca da chi la tocca di lato (sennò gli resta incollata davanti)
  respinta: .25,    // quanta velocità resta alla palla fermata col corpo (rimbalza sempre in avanti)
  dietro: .4,      // freno alla palla che scavalca chi difende
  carambola: 120,   // speciale preso in faccia: velocità con cui la palla prosegue
  carica: 22,       // secondi per riempire la barra senza toccare palla
  aura: 3,          // secondi di aura dorata: toccando la palla parte lo speciale, se scade la barra torna a zero
  contro: .12,      // parata perfetta: secondi al massimo fra il calcio e l'arrivo dello speciale per rispedirlo indietro
  bruciapelo: .15,  // secondi di volo sotto cui un calcio para soltanto, senza contrattacco
  raffica: .7,      // chi ha calciato da meno di così può solo parare: il contrattacco non si trova martellando il tasto
  golden: 20,       // secondi di golden gol, poi perde chi ha la palla nella propria metà
};

// Statistiche, look e frasi vengono da WatchOut Bro Fighters.
export const AMICI = [
  { id: "bro", nome: "Bro", tiro: "Meta!", desc: "Carica lenta che travolge tutto: servono due parate per fermarla.", vel: 1.04, salto: 0.96, pot: 1.06, col: "#1f3a7a", frase: "Oh Bro, terzo tempo?" },
  { id: "doc", nome: "Il Doc", tiro: "Siringa", desc: "Chi la prende in pieno si addormenta per 2 secondi.", vel: 1.0, salto: 1.04, pot: 1.06, col: "#3f9d8a", frase: "Oggi è Venerdoc." },
  { id: "doclady", nome: "Doc Lady", tiro: "Ctrl+Z", desc: "Se la parano, la palla torna indietro e riparte più veloce.", vel: 1.0, salto: 1.0, pot: 1.0, col: "#b3122e", frase: "Hai provato a spegnere e riaccendere?" },
  { id: "argus", nome: "Sergente Argus", tiro: "Ordine del Sergente", desc: "Le sue urla spingono indietro chi difende.", vel: 1.08, salto: 0.96, pot: 1.12, col: "#5b6b3a", frase: "Me l'avevi fatta. Te l'ho ritornata." },
  { id: "spritzu", nome: "Socio Spritzu", tiro: "Flash", desc: "Abbaglia tutti: la palla sparisce e riappare vicino alla porta.", vel: 1.0, salto: 1.0, pot: 1.06, col: "#2f4a54", frase: "Bella soc, alla prossima." },
  { id: "broddoris", nome: "Broddoris", tiro: "Tre luci bianche", desc: "Solleva la palla come un bilanciere e la schianta in porta.", vel: 0.95, salto: 0.96, pot: 1.06, col: "#6a3a1e", frase: "Tre luci bianche. Nuovo record." },
  { id: "brodij", nome: "Brodi J", tiro: "Ancora una!", desc: "La palla avanza a ripetizioni, come in palestra.", vel: 0.95, salto: 0.96, pot: 1.12, col: "#3a7bd5", frase: "Brodi brodi. Domani gambe." },
  { id: "pavone", nome: "Il Pavone", tiro: "Ruota", desc: "Una coda enorme copre la visuale davanti alla porta.", vel: 1.05, salto: 1.04, pot: 1.09, col: "#2f8f8a", frase: "Grande davi!" },
  { id: "mc", nome: "Mc", tiro: "Il re del calcetto", desc: "Tre tiri uno dopo l'altro: quello buono è l'ultimo, d'oro.", vel: 1.04, salto: 1.04, pot: 1.0, col: "#d9a51f", frase: "Mc, il re del calcetto." },
  { id: "ste", nome: "Ste", tiro: "Sì fratello... NO.", desc: "La palla arriva piano piano, poi scatta di colpo.", vel: 1.12, salto: 1.04, pot: 1.16, col: "#1d4fa0", frase: "Sì fratello, sì." },
];
export const amico = id => AMICI.find(a => a.id === id);

function caso(S) { // casuale con seme, uguale su ogni dispositivo
  S.seme = (S.seme + 0x6D2B79F5) | 0;
  let t = Math.imul(S.seme ^ (S.seme >>> 15), 1 | S.seme);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// Solo operazioni esatte (niente sin o hypot): online i due dispositivi devono ottenere gli stessi numeri.
const dist = (x, y) => Math.sqrt(x * x + y * y);
const lim = (v, a, b) => v < a ? a : v > b ? b : v;

export function nuovaPartita(a, b, durata = 60, seme = 1) {
  const S = { t: 0, tempo: durata, golden: false, tg: REG.golden, giro: seme & 1, fase: 'via', ft: 1.6, gol: [0, 0], seme, p: [], b: null,
              proj: [], piume: null, cut: null, contro: null, vince: -1, fermo: 0, ev: [] };
  [a, b].forEach((id, i) => S.p.push({ id, i, d: i ? -1 : 1, en: 0 }));
  rimetti(S, 0);
  return S;
}

// Chi aveva l'aura accesa la ritrova piena alla ripresa dopo il gol.
function rimetti(S, verso) {
  const { W, T } = CAMPO;
  S.p.forEach((p, i) => Object.assign(p, { x: W * (i ? 1 - REG.via : REG.via), y: T, vx: 0, vy: 0, kb: 0, k: 0, kcd: 0, raf: 0, netto: true, colpito: false, spinto: false, stun: 0, sonno: 0, arma: p.arma > 0 ? REG.aura : 0, en: p.arma > 0 ? 1 : p.en, tocco: 0, scatto: 0, sriposo: 0, sdir: 0, terra: true }));
  S.b = { x: W / 2, y: 190, vx: verso * 90, vy: 0, r: RB, rot: 0, sp: null, inv: false, ultimo: -1 };
  S.proj = []; S.piume = null; S.fermo = 0;
}

export const bloccato = p => p.stun > 0 || p.sonno > 0;
const piede = p => ({ x: p.x + p.d * 36, y: p.y - 26 });
const ricarica = (p, q) => { if (!p.arma) p.en = Math.min(1, p.en + q); };

// Avanza di un passo. inp[i] = { l, r, j, k, s, d }  (d: scatto, -1 sinistra, 1 destra)
export function passo(S, inp) {
  const { W, T, PL, PH } = CAMPO;
  S.ev = []; S.t += STEP;
  if (S.fase === 'fine') return;
  if (S.fase === 'cut') {
    S.ft -= STEP;
    if (S.ft <= 0) { S.fase = 'gioco'; if (S.contro) rilancia(S, S.cut); else lancia(S, S.cut); S.cut = S.contro = null; }
    return;
  }
  if (S.fase === 'via') {
    S.ft -= STEP;
    if (S.ft <= 0) { S.fase = 'gioco'; S.ev.push({ e: 'fischio' }); }
    return;
  }
  if (S.fase === 'gol') {
    S.ft -= STEP;
    if (S.ft <= 0) {
      if (S.golden || S.tempo <= 0) return chiudi(S);
      const v = S.ultimoGol === 0 ? 1 : -1;
      rimetti(S, v); S.fase = 'via'; S.ft = .8; return;
    }
  }
  const attivo = S.fase === 'gioco';
  if (attivo && !S.golden) {
    S.tempo -= STEP;
    if (S.tempo <= 0) {
      S.tempo = 0;
      if (S.gol[0] !== S.gol[1]) return chiudi(S);
      S.golden = true; S.ev.push({ e: 'golden' });
    }
  } else if (attivo && S.golden && !S.b.sp) {
    const prima = S.tg; S.tg = Math.max(0, S.tg - STEP);
    if (prima > 8 && S.tg <= 8) S.ev.push({ e: 'ultimi' });
    if (!S.tg) { // nessuno ha segnato: punto a chi tiene la palla nella metà avversaria
      const m = S.b.x - W / 2, chi = m > 0 || (m === 0 && caso(S) < .5) ? 0 : 1;
      S.gol[chi]++; S.aipunti = true; return chiudi(S);
    }
  }

  S.giro = 1 - (S.giro | 0); // si alternano, così nessuno dei due lati arriva sempre primo
  for (const i of [S.giro, 1 - S.giro]) muovi(S, S.p[i], inp[i] || {}, attivo);
  // i due giocatori non si attraversano
  const [a, b] = S.p, dx = b.x - a.x;
  if (Math.abs(dx) < 74 && Math.abs(a.y - b.y) < 88) {
    const s = (74 - Math.abs(dx)) / 2 * (dx < 0 ? -1 : 1);
    a.x -= s; b.x += s;
  }
  S.p.forEach(p => { p.x = lim(p.x, 48, W - 48); });

  muoviExtra(S);
  if (S.fase === 'cut') return;
  if (S.b.sp) passoSpeciale(S);
  else for (let n = 0; n < 3; n++) { muoviPalla(S, STEP / 3); if (S.fase === 'cut') return; }

  const B = S.b;
  if (S.fase === 'gioco' && B.y > T - PH && (B.x < PL - 16 || B.x > W - PL + 16)) {
    const chi = B.x < W / 2 ? 1 : 0;
    S.gol[chi]++; S.ultimoGol = chi; S.fase = 'gol'; S.ft = 2.1;
    S.ev.push({ e: 'gol', chi, x: B.x, y: B.y, sp: !!B.sp });
    if (B.sp) { B.sp = null; B.vx *= .3; }
    B.r = RB; B.inv = false; S.piume = null;
    if (S.golden) S.ft = 1.6;
  }
}

function chiudi(S) {
  S.fase = 'fine'; S.vince = S.gol[0] > S.gol[1] ? 0 : 1; S.ev.push({ e: 'fine' });
}

function muovi(S, p, c, attivo) {
  const { T } = CAMPO, A = amico(p.id);
  for (const k of ['stun', 'sonno', 'k', 'kcd', 'raf', 'tocco', 'scatto', 'sriposo']) p[k] = Math.max(0, p[k] - STEP);
  if (attivo && p.arma > 0) { // aura accesa: la barra si svuota con lei
    p.arma = Math.max(0, p.arma - STEP); p.en = p.arma / REG.aura;
    if (!p.arma) S.ev.push({ e: 'svanita', i: p.i, x: p.x, y: p.y });
  } else if (attivo) ricarica(p, STEP / REG.carica);
  const ok = !bloccato(p);
  const vai = ok ? (c.r ? 1 : 0) - (c.l ? 1 : 0) : 0;
  p.vx += (vai * 345 * A.vel - p.vx) * (p.terra ? .25 : .14);
  // scatto: breve e con un secondo di pausa, vale anche in aria
  if (ok && c.d && !p.sriposo) { p.scatto = .15; p.sriposo = 1; p.sdir = c.d; S.ev.push({ e: 'dash', i: p.i, x: p.x, y: p.y, d: c.d }); }
  if (p.scatto > 0) { if (ok) p.vx = p.sdir * 1020 * A.vel; else p.scatto = 0; }
  p.dir = vai;
  if (ok && c.j && p.terra) { p.vy = -800 * A.salto; p.terra = false; S.ev.push({ e: 'salto', x: p.x, y: p.y }); }
  if (ok && c.s && p.en >= 1 && !p.arma && attivo && !S.b.sp) { p.arma = REG.aura; S.ev.push({ e: 'arma', i: p.i, x: p.x, y: p.y }); }
  if (ok && c.k && p.kcd <= 0) { p.k = .24; p.kcd = .34; p.netto = !p.raf; p.raf = REG.raffica; p.colpito = p.spinto = false; S.ev.push({ e: 'calcio', i: p.i, x: p.x }); }
  p.vy += 2150 * STEP;
  p.kb *= .9;
  p.x += (p.vx + p.kb) * STEP; p.y += p.vy * STEP;
  if (p.y >= T) { p.y = T; p.vy = 0; p.terra = true; }
  // calcio all'avversario: lo sposta
  const o = S.p[1 - p.i], dd = (o.x - p.x) * p.d;
  if (p.k > .06 && !p.spinto && dd > 0 && dd < 92 && Math.abs(o.y - p.y) < 70) {
    p.spinto = true; o.kb = p.d * 480; S.ev.push({ e: 'spinta', x: o.x, y: o.y - 50 });
  }
}

// Aura accesa: lo speciale parte al primo contatto con la palla, di piede, di testa o di corpo.
function innesca(S, p) {
  p.arma = 0; p.en = 0; p.tocco = .25; S.b.ultimo = p.i;
  S.fase = 'cut'; S.ft = .95; S.cut = p.i;
  S.ev.push({ e: 'speciale', i: p.i });
}

function muoviPalla(S, dt) {
  const { W, T, PL, PH } = CAMPO, B = S.b;
  B.vy += 1250 * dt;
  B.x += B.vx * dt; B.y += B.vy * dt; B.rot += B.vx * dt / B.r;
  if (B.y > T - B.r) {
    B.y = T - B.r;
    if (B.vy > 120) S.ev.push({ e: 'rimbalzo', f: B.vy });
    B.vy = B.vy > 70 ? -B.vy * .74 : 0; B.vx *= .994;
  }
  if (B.y < B.r) { B.y = B.r; B.vy = Math.abs(B.vy) * .7; }
  if (B.x < B.r) { B.x = B.r; B.vx = Math.abs(B.vx) * .75; }
  if (B.x > W - B.r) { B.x = W - B.r; B.vx = -Math.abs(B.vx) * .75; }
  // traverse
  for (const [x0, x1, v] of [[0, PL, 1], [W - PL, W, -1]]) {
    const cx = lim(B.x, x0, x1), cy = T - PH, ex = B.x - cx, ey = B.y - cy, d = dist(ex, ey) || .01, m = B.r + 8;
    if (d < m) {
      const nx = ex / d, ny = ey / d, vn = B.vx * nx + B.vy * ny;
      B.x = cx + nx * m; B.y = cy + ny * m;
      if (vn < 0) { B.vx -= 1.7 * vn * nx; B.vy -= 1.7 * vn * ny; if (vn < -120) S.ev.push({ e: 'palo', x: B.x, y: B.y }); }
      if (ey < 0) B.vx += v * 45;
    }
  }
  if (S.fase !== 'gioco') { B.vx *= .985; return; }

  for (const p of [S.p[S.giro | 0], S.p[1 - (S.giro | 0)]]) {
    const A = amico(p.id), f = piede(p);
    if (p.k > .06 && !p.colpito && dist(B.x - f.x, B.y - f.y) < 62) {
      p.colpito = true;
      if (p.arma > 0) return innesca(S, p);
      p.tocco = .25; B.ultimo = p.i;
      const av = p.dir * p.d; // avanti = tiro teso, indietro = pallonetto
      B.vx = p.d * (REG.tiro * A.pot - (av < 0 ? 260 : 0)) + p.vx * .35;
      B.vy = (av > 0 ? -250 : av < 0 ? -720 : -430) - (B.y < p.y - 60 ? -160 : 0) + p.vy * .2;
      ricarica(p, .04);
      S.ev.push({ e: 'tiro', x: B.x, y: B.y, f: A.pot });
      continue;
    }
    for (const [cy, r] of [[-66, 46], [-22, 26]]) {
      const ex = B.x - p.x, ey = B.y - (p.y + cy), d = dist(ex, ey) || .01, m = r + B.r;
      if (d >= m) continue;
      if (p.arma > 0 && !bloccato(p)) return innesca(S, p);
      let nx = ex / d, ny = ey / d;
      // palla a terra sotto il bordo della testa: la spinta verso il basso la schiaccerebbe sul prato e resterebbe
      // più lenta di chi corre, incollata davanti a lui. La spingiamo solo in orizzontale, come fa il corpo.
      if (ny > 0 && B.y >= T - B.r - 1) { nx = ex < 0 ? -1 : 1; ny = 0; B.x = p.x + nx * Math.sqrt(m * m - ey * ey); }
      else { B.x = p.x + nx * m; B.y = p.y + cy + ny * m; }
      const vx = p.vx + p.kb, vn = (B.vx - vx) * nx + (B.vy - p.vy) * ny;
      if (vn < 0) { const via = Math.abs(nx) > .7 ? Math.max(-.62 * vn, REG.stacco) : -.62 * vn; B.vx += (via - vn) * nx; B.vy += (via - vn) * ny; }
      if (cy < -50 && ny < -.5) B.vx += p.d * 26;
      // il corpo para: di fronte la palla torna sempre in avanti, se scavalca rallenta
      if (B.vx * p.d < 60) { if (ex * p.d > -12) B.vx = p.d * Math.max(60, Math.abs(B.vx) * REG.respinta); else if (B.vx * p.d < 0) B.vx *= REG.dietro; }
      if (B.y > T - B.r) B.y = T - B.r;
      if (!p.tocco) { p.tocco = .25; ricarica(p, .035); S.ev.push({ e: 'testa', x: B.x, y: B.y, f: Math.abs(vn) }); }
      B.ultimo = p.i;
    }
  }
  const v = dist(B.vx, B.vy); if (v > 1250) { B.vx *= 1250 / v; B.vy *= 1250 / v; }
  B.x = lim(B.x, B.r, W - B.r);
  // palla incastrata: la rimette in aria
  S.fermo = v < 75 ? S.fermo + dt : 0;
  if (S.fermo > 1.6) { S.fermo = 0; B.vy = -760; B.vx = (caso(S) - .5) * 160; S.ev.push({ e: 'testa', x: B.x, y: B.y, f: 300 }); }
}

// ---------- tiri speciali ----------
const VSP = { bro: 430, doc: 820, doclady: 820, argus: 1080, spritzu: 800, broddoris: 760, brodij: 1650, pavone: 1000, mc: 1100, ste: 260 };

// Gli speciali viaggiano in linea retta all'altezza del tocco, tenuta fra l'erba e la traversa così sono sempre nello specchio.
const quota = (y, r) => lim(y, CAMPO.T - CAMPO.PH + r + 12, CAMPO.T - Math.max(50, r));

function lancia(S, i) {
  const def = S.p[1 - i]; def.k = def.kcd = 0; // un calcio già partito nella mischia non vale come parata
  const { T } = CAMPO, p = S.p[i], B = S.b, id = p.id;
  B.x = p.x + p.d * 62; B.r = id === 'bro' ? 46 : RB; B.y = quota(B.y, B.r); B.vx = B.vy = 0;
  B.sp = { id, o: i, t: 0, volo: 0, v: VSP[id], x0: B.x, y0: B.y, vite: id === 'bro' ? 2 : 1, hc: 0, undo: 0, annullato: false };
  const agg = o => S.proj.push({ o: i, t: 0, vx: 0, vy: 0, r: 24, ...o });
  if (id === 'mc') { B.sp.ritardo = .75; [0, 1].forEach(n => agg({ k: 'colpo', x: B.x, y: T - 60 - n * 60, vx: p.d * 980, ritardo: n * .32, r: 18 })); }
  if (id === 'argus') [0, 1, 2].forEach(n => agg({ k: 'onda', x: B.x, y: T - 80, vx: p.d * 900, ritardo: n * .2, r: 70 }));
  if (id === 'pavone') S.piume = { t: 2.3, lato: 1 - i };
  if (id === 'spritzu') B.sp.xr = p.d > 0 ? lim(CAMPO.W * .74, B.x + 90, 1040) : lim(CAMPO.W * .26, 160, B.x - 90);
  S.ev.push({ e: 'lancio', i, x: B.x, y: B.y });
}

function finisciSp(S, vx, vy) {
  const B = S.b; B.sp = null; B.r = RB; B.inv = false; B.vx = vx; B.vy = vy; S.piume = null;
}

function passoSpeciale(S) {
  const { W, T } = CAMPO, B = S.b, s = B.sp, own = S.p[s.o], def = S.p[1 - s.o], d = own.d;
  s.t += STEP; s.hc = Math.max(0, s.hc - STEP);
  if (S.fase !== 'gioco') return;
  if (s.undo > 0) { // Ctrl+Z: torna al punto di partenza
    s.undo -= STEP; B.x += (s.x0 - B.x) * .14; B.y += (s.y0 - B.y) * .14; B.rot -= .5 * d; return;
  }
  if (s.ritardo > 0) { s.ritardo -= STEP; return; }
  let v = s.v;
  if (s.id === 'broddoris') {
    if (s.t < .7) { B.x += (own.x - B.x) * .2; B.y += (quota(own.y - 110, B.r) - B.y) * .14; own.vx = 0; return; } // la solleva, poi via dritta
  } else if (s.id === 'brodij') {
    const f = (s.t * 3.2) % 1; v = f < .34 ? s.v : 0;
    if (f < .34) s.nuovo = true; else if (s.nuovo) { s.nuovo = false; S.ev.push({ e: 'beat', x: B.x, y: B.y }); }
  } else if (s.id === 'ste') { // lenta e amichevole, poi il voltafaccia
    if (s.t < .8) v = 260; else { if (!s.scatto) { s.scatto = true; S.ev.push({ e: 'scatto', x: B.x, y: B.y }); } v = 2100; }
  } else if (s.id === 'spritzu') {
    if (!B.inv && !s.visto && s.t > .22) { B.inv = true; S.ev.push({ e: 'flash', x: B.x, y: B.y }); }
    if (B.inv && (B.x - s.xr) * d >= 0) { B.inv = false; s.visto = true; S.ev.push({ e: 'puf', x: B.x, y: B.y }); }
  }
  s.volo += STEP; B.x += d * v * STEP; B.rot += d * v * STEP / B.r;

  const vicino = Math.min(dist(B.x - def.x, B.y - def.y + 66) - 46, dist(B.x - def.x, B.y - def.y + 22) - 26) - B.r;
  const f = piede(def), alPiede = dist(B.x - f.x, B.y - f.y) - B.r;
  if (!B.inv && s.hc <= 0) {
    if (def.k > .04 && !bloccato(def) && (alPiede < 46 || vicino < 12)) return parata(S, def, d);
    if (vicino < 0) {
      s.hc = .5; S.ev.push({ e: 'botta', x: B.x, y: B.y });
      def.kb = d * 520;
      if (s.id === 'doc') def.sonno = 2; else def.stun = 1.1;
      if (s.id === 'bro') { def.kb = d * 750; s.v *= .62; }
      else finisciSp(S, d * REG.carambola, -500); // carambola oltre il difensore stordito
      return;
    }
  }
  if (s.t > 6 || B.x < B.r - 5 || B.x > W - B.r + 5) { B.x = lim(B.x, RB, W - RB); finisciSp(S, -d * 200, -200); }
}

// Calcio al momento giusto: qualunque speciale torna indietro, e chi l'aveva tirato può a sua volta rispedirlo.
function contrattacco(S, def) {
  const B = S.b, s = B.sp, v = s.id === 'contro' ? Math.min(1700, s.v * 1.12) : 1200;
  finisciSp(S, 0, 0); S.proj = []; B.y = quota(B.y, RB); B.ultimo = def.i;
  def.colpito = true; def.k = 0; S.p[1 - def.i].k = 0; ricarica(def, .25);
  S.fase = 'cut'; S.ft = .8; S.cut = def.i; S.contro = { v };
  S.ev.push({ e: 'contrattacco', i: def.i, x: B.x, y: B.y });
}
function rilancia(S, i) {
  const B = S.b; B.x = S.p[i].x + S.p[i].d * 62;
  B.sp = { id: 'contro', o: i, t: 0, volo: 0, v: S.contro.v, x0: B.x, y0: B.y, vite: 1, hc: 0, undo: 0, annullato: false };
  S.ev.push({ e: 'lancio', i, x: B.x, y: B.y, contro: true });
}

function parata(S, def, d) {
  if (def.k >= .24 - REG.contro && def.netto && S.b.sp.volo >= REG.bruciapelo) return contrattacco(S, def);
  const B = S.b, s = B.sp;
  def.colpito = true; ricarica(def, .2); s.hc = .35;
  S.ev.push({ e: 'parata', x: B.x, y: B.y, i: def.i });
  if (s.id === 'doc') def.sonno = 1;
  if (s.id === 'doclady' && !s.annullato) { s.annullato = true; s.undo = .55; s.v *= 1.2; S.ev.push({ e: 'undo' }); return; }
  if (s.id === 'bro' && --s.vite > 0) { B.x -= d * 70; def.kb = d * 420; return; }
  finisciSp(S, -d * 760, -330); B.ultimo = def.i;
}

function muoviExtra(S) {
  const { W } = CAMPO;
  if (S.piume && (S.piume.t -= STEP) <= 0) S.piume = null;
  S.proj = S.proj.filter(q => {
    if (q.ritardo > 0) { q.ritardo -= STEP; return true; }
    if (!q.t) S.ev.push({ e: q.k === 'colpo' ? 'cannone' : 'onda', x: q.x, y: q.y });
    q.t += STEP; q.x += q.vx * STEP;
    const v = S.p[1 - q.o], dx = Math.abs(q.x - v.x), cy = v.y - 55;
    if (dx < 45 && Math.abs(q.y - cy) < q.r + 50 && !q.preso) {
      q.preso = true; v.kb = Math.sign(q.vx) * (q.k === 'onda' ? 620 : 420);
      if (q.k === 'colpo') { v.stun = Math.max(v.stun, .3); S.ev.push({ e: 'botta', x: q.x, y: q.y }); return false; }
    }
    return q.x > 20 && q.x < W - 20;
  });
}

// ---------- computer ----------
export const LIVELLI = {
  facile:    { pigro: .62, errore: 90, para: .25, contro: .05, calcia: .45, salta: .5, scatta: .1 },
  normale:   { pigro: .86, errore: 45, para: .5,  contro: .2, calcia: .75, salta: .8, scatta: .4 },
  difficile: { pigro: 1,   errore: 12, para: .8,  contro: .45, calcia: 1,   salta: 1, scatta: .8 },
};
// livello: 'facile' | 'normale' | 'difficile', oppure un numero da 0 a 2 per i valori intermedi
const NOMI = Object.keys(LIVELLI), misti = {};
function forza(l) {
  if (LIVELLI[l]) return LIVELLI[l];
  return misti[l] ??= (() => { const n = Math.min(1, l | 0), t = l - n, a = LIVELLI[NOMI[n]], b = LIVELLI[NOMI[n + 1]], o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; return o; })();
}
export function computer(S, i, m, livello) {
  const L = forza(livello), { W, T } = CAMPO, p = S.p[i], B = S.b, d = p.d, c = {};
  if (S.fase !== 'gioco') return c;
  m.t = (m.t || 0) - 1;
  if (m.t <= 0) { m.t = 10 + Math.random() * 10; m.err = (Math.random() - .5) * L.errore; m.attivo = Math.random() < L.pigro; m.kk = Math.random() < L.calcia; m.jj = Math.random() < L.salta; m.ss = Math.random() < L.scatta; }
  const s = B.sp;
  if (s && s.o !== i) { // difesa dal tiro speciale
    if (m.sp !== s.x0 + s.y0) { m.sp = s.x0 + s.y0; m.para = Math.random() < L.para; m.contro = Math.random() < L.contro; }
    const lungo = (B.x - p.x) * d, casa = d > 0 ? 190 : W - 190;
    if (S.piume && !m.para) return c;
    if (Math.abs(p.x - casa) > 25 && lungo > 260) p.x < casa ? c.r = true : c.l = true;
    if (B.inv) return c;
    const via = lungo - 90; // chi non è da contrattacco calcia un po' prima, e se è tardi rinuncia
    if (m.para && lungo > 0 && (m.contro ? via < s.v * .06 : via < s.v * .15 && (via > s.v * .1 || s.volo < REG.bruciapelo))) { c.k = true; if (B.y < p.y - 105) c.j = true; }
    return c;
  }
  const tp = .28, px = lim(B.x + B.vx * tp, 30, W - 30) + m.err, dx = (B.x - p.x) * d;
  let meta;
  if (dx < -8) { // palla alle spalle: rientra
    meta = B.x - d * 95;
    if (B.y > p.y - 110 && Math.abs(dx) < 110 && m.jj) c.j = true;
    if (dx < -230 && B.vx * d < -120 && m.ss) c.d = -d;
  } else {
    meta = px - d * 58;
    const avanti = d > 0 ? meta : W - meta;
    if (avanti > W * .72) meta = d > 0 ? W * .72 : W * .28;
    if (B.y < 230 && B.vy < 0) meta -= d * 60;
    if (dx > 170 && dx < 330 && B.y > p.y - 120 && Math.abs(B.vx) < 260 && p.terra && m.ss) c.d = d;
  }
  if (m.attivo && Math.abs(meta - p.x) > 14) meta > p.x ? c.r = true : c.l = true;
  if (dx > -20 && dx < 105 && B.y < p.y - 108 && B.y > p.y - 250 && B.vy > -150 && m.jj) c.j = true;
  if (dx > -5 && dx < 100 && Math.abs(B.y - (p.y - 35)) < 72 && m.kk) c.k = true;
  // avversario piantato in porta: pallonetto (si calcia arretrando)
  const o = S.p[1 - i], fondo = d > 0 ? W - o.x : o.x, manca = d > 0 ? W - B.x : B.x;
  m.muro = fondo < 235 ? (m.muro || 0) + 1 : 0;
  if (c.k && m.muro > 50 && manca > 330 && manca < 760 && !p.arma && m.jj) { c.r = d < 0; c.l = d > 0; }
  if (p.en >= 1 && dx > 0 && dx < 150 && B.y > p.y - 130 && m.kk) c.s = true;
  if (p.arma > 0 && dx > -5 && dx < 100) c.k = true;
  return c;
}


// Impronta dello stato, per accorgersi se online i due dispositivi divergono.
export function impronta(S) {
  let h = 2166136261; const mix = v => { h ^= Math.round(v * 1000) | 0; h = Math.imul(h, 16777619); };
  for (const p of S.p) { mix(p.x); mix(p.y); mix(p.en); mix(p.stun); } mix(S.b.x); mix(S.b.y); mix(S.b.vx); mix(S.tempo); mix(S.gol[0]); mix(S.gol[1]); mix(S.seme % 1e6);
  return h >>> 0;
}
