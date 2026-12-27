// Aura dello speciale: parte al solo tocco, se scade svuota la barra, dopo un gol riparte piena.
import assert from 'node:assert/strict';
import { nuovaPartita, passo, CAMPO, REG, AMICI } from '../src/regole/partita.js';
const pronta = () => { const S = nuovaPartita('mc', 'ste'); while (S.fase !== 'gioco') passo(S, [{}, {}]); S.p[0].en = 1; return S; };
const attiva = S => { Object.assign(S.b, { x: 600, y: 60, vx: 0, vy: 0 }); passo(S, [{ s: true }, {}]); assert(S.p[0].arma > 0); for (let i = 0; i < 30; i++) passo(S, [{}, {}]); assert.equal(S.p[0].k, 0); };

for (const [nome, dx, dy] of [['testa', 0, -140], ['corpo', 60, -40], ['schiena', -60, -40]]) {
  const S = pronta(), p = S.p[0]; attiva(S);
  Object.assign(S.b, { x: p.x + dx, y: p.y + dy, vx: -Math.sign(dx) * 300, vy: 0 });
  let partito = false; for (let i = 0; i < 30 && !partito; i++) { passo(S, [{}, {}]); partito = S.ev.some(e => e.e === 'speciale' && e.i === 0); }
  assert(partito, nome); assert.equal(p.en, 0); assert.equal(p.arma, 0);
}
{ // stordito: non parte
  const S = pronta(), p = S.p[0]; attiva(S); p.stun = 1; Object.assign(S.b, { x: p.x + 50, y: p.y - 40, vx: -300 });
  passo(S, [{}, {}]); assert.equal(S.fase, 'gioco'); assert(p.arma > 0);
}
for (const lato of [0, 1]) { // gol subito e gol segnato
  const S = pronta(), p = S.p[0]; attiva(S);
  Object.assign(S.b, { x: lato ? CAMPO.W - 50 : 50, y: 400, vx: 0, vy: 0 }); passo(S, [{}, {}]); assert.equal(S.fase, 'gol');
  while (S.fase !== 'gioco') passo(S, [{}, {}]);
  assert.equal(p.en, 1); assert.equal(p.arma, REG.aura); assert.equal(S.p[1].arma, 0);
}
{ // scaduta: barra a zero, poi si ricarica
  const S = pronta(), p = S.p[0]; attiva(S); let passi = 31, svanita = 0;
  while (p.arma > 0) { Object.assign(S.b, { x: 600, y: 60, vx: 0, vy: 0 }); passo(S, [{ s: true }, {}]); passi++; svanita += S.ev.some(e => e.e === 'svanita'); }
  assert(Math.abs(passi / 60 - REG.aura) < .05, 'durata ' + passi / 60); assert.equal(svanita, 1); assert.equal(p.en, 0);
  passo(S, [{ s: true }, {}]); assert.equal(p.arma, 0); assert(p.en > 0 && p.en < .01);
}
console.log('speciale ok: parte al tocco, scade in ' + REG.aura + ' s, riparte dopo un gol');

// Traiettoria dritta e contrattacco, per ogni personaggio, dai due lati e a varie altezze.
const lancio = (id, i, y) => {
  const S = nuovaPartita(i ? 'mc' : id, i ? id : 'mc'); while (S.fase !== 'gioco') passo(S, [{}, {}]);
  const p = S.p[i], o = S.p[1 - i]; p.en = 1; p.arma = 1; p.x = i ? 900 : 300; o.x = i ? 48 : CAMPO.W - 48;
  Object.assign(S.b, { x: p.x, y: p.y - 100, vx: 0, vy: 0 }); passo(S, [{}, {}]); assert.equal(S.fase, 'cut'); S.b.y = y;
  while (S.fase === 'cut') passo(S, [{}, {}]);
  return S;
};
for (const { id } of AMICI) for (const i of [0, 1]) for (const y of [150, 380, 480]) {
  const S = lancio(id, i, y), o = S.p[1 - i]; let h = null, passi = 0;
  while (S.b.sp && S.fase === 'gioco' && passi++ < 400) { // senza nessuno davanti: stessa altezza fino al gol
    o.x = i ? 1150 : 50; o.y = CAMPO.T; o.k = 0; S.b.sp.hc = 1; passo(S, [{}, {}]);
    if (S.b.sp && !(id === 'broddoris' && S.b.sp.t <= .72)) { h ??= S.b.y; assert(Math.abs(S.b.y - h) < 1e-9, id + ' non va dritta'); }
  }
  assert.equal(S.gol[i], 1, `${id} da ${y}: fuori dallo specchio`);
}
for (const { id } of AMICI) for (const i of [0, 1]) for (const [k, esito] of [[.23, 'contrattacco'], [.08, 'parata']]) {
  const S = lancio(id, i, 480), o = S.p[1 - i]; o.x = i ? 250 : 950; let visto = '', passi = 0;
  while (!visto && passi++ < 500) { o.k = k; o.x = i ? 250 : 950; o.stun = o.sonno = 0; passo(S, [{}, {}]); visto = S.ev.find(e => e.e === 'contrattacco' || e.e === 'parata')?.e || ''; }
  assert.equal(visto, esito, id);
  if (esito === 'parata') continue;
  while (S.fase === 'cut') passo(S, [{}, {}]);
  assert.equal(S.b.sp.id, 'contro'); assert.equal(S.b.sp.o, 1 - i); const x = S.b.x, v = S.b.sp.v; passo(S, [{}, {}]); assert((S.b.x - x) * o.d > 0);
  const p = S.p[i]; let ancora = false; for (let n = 0; n < 200 && !ancora; n++) { p.k = .23; passo(S, [{}, {}]); ancora = S.ev.some(e => e.e === 'contrattacco' && e.i === i); }
  assert(ancora, id + ': il contrattacco si può ribattere'); while (S.fase === 'cut') passo(S, [{}, {}]); assert(S.b.sp.v > v);
}
{ // tasto martellato: solo parata
  const S = lancio('doc', 0, 480), o = S.p[1]; let visto = '', n = 0;
  while (!visto && n++ < 300) { o.x = 950; passo(S, [{}, { k: true }]); visto = S.ev.find(e => ['contrattacco', 'parata', 'botta'].includes(e.e))?.e || ''; }
  assert(visto && visto !== 'contrattacco', visto);
}
console.log('speciali dritti e contrattacco ok per tutti');
