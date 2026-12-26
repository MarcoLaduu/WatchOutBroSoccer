// Speciale attivato: parte al solo tocco e resta attivo dopo un gol.
import assert from 'node:assert/strict';
import { nuovaPartita, passo, CAMPO } from '../src/partita.js';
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
  assert.equal(p.en, 1); assert.equal(p.arma, 4); assert.equal(S.p[1].arma, 0);
}
console.log('speciale ok: parte al tocco, resta attivo dopo un gol');
