// Simulazione senza grafica: finali, equilibrio dei personaggi, trucchi troppo facili.
import * as P from '../src/regole/partita.js';
const R = +process.argv[2] || 8, st = {}; let tot = 0, n = 0, gold = 0, contro = 0, golc = 0;
P.AMICI.forEach(a => st[a.id] = { v: 0, n: 0, sp: 0, g: 0, par: 0 });
function gioca(a, b, seme, c0, c1, ev) {
  const S = P.nuovaPartita(a, b, 60, seme), m = [{}, {}]; let k = 0;
  while (S.fase !== 'fine' && k++ < 60 * 400) {
    P.passo(S, [c0(S, m[0]), c1(S, m[1])]); ev?.(S);
    if (![S.b.x, S.b.y, S.p[0].x, S.p[1].x].every(isFinite)) throw Error('NaN');
  }
  return S;
}
const cpu = (i, l) => (S, m) => P.computer(S, i, m, l);
for (const a of P.AMICI) for (const b of P.AMICI) if (a !== b) for (let r = 0; r < R; r++) {
  let who = -1, t0 = -9, ultimo = -1, tc = -9;
  const S = gioca(a.id, b.id, n * 7 + 3, cpu(0, 'normale'), cpu(1, 'normale'), S => { for (const e of S.ev) {
    if (e.e === 'speciale') { who = e.i; t0 = S.t; st[S.p[who].id].sp++; }
    if (e.e === 'gol' && e.chi === who && S.t - t0 < 4) st[S.p[who].id].g++;
    if (e.e === 'parata') st[S.p[who].id].par++; if (e.e === 'contrattacco') { contro++; ultimo = e.i; tc = S.t; } if (e.e === 'gol' && e.chi === ultimo && S.t - tc < 3) golc++; } });
  n++; tot += S.gol[0] + S.gol[1]; gold += S.golden;
  if (S.fase !== 'fine') console.log('NON FINITA', a.id, b.id); else st[S.p[S.vince].id].v++;
  st[a.id].n++; st[b.id].n++;
}
console.log('partite', n, 'gol medi', (tot / n).toFixed(1), 'golden', gold, 'contrattacchi', contro, 'a segno', golc);
for (const k in st) { const s = st[k]; console.log(k.padEnd(10), 'vinte', Math.round(s.v / s.n * 100) + '%', '| speciale a segno', Math.round(s.g / s.sp * 100) + '%', '| parate', Math.round(s.par / s.sp * 100) + '%'); }
const trucchi = { fermo: () => ({}), 'solo avanti+calcio': S => ({ r: true, k: true }), 'fermo in porta e calcia': S => ({ l: S.p[0].x > 140, k: true, s: true }) };
for (const l of ['facile', 'normale', 'difficile']) for (const t in trucchi) {
  let v = 0; const N = 60; for (let i = 0; i < N; i++) v += gioca('bro', 'mc', i * 13 + 1, trucchi[t], cpu(1, l)).vince === 0;
  console.log(l.padEnd(10), t.padEnd(24), 'vince', Math.round(v / N * 100) + '%');
}
