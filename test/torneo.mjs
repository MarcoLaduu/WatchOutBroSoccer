import * as T from '../src/regole/torneo.js';
import { AMICI } from '../src/regole/partita.js';
const ok = (c, m) => { if (!c) throw Error(m); }; const coppe = {}; let vinti = 0; const N = 60;
for (let n = 0; n < N; n++) {
  const io = AMICI[n % 10].id, t = T.nuovoTorneo(io, 'normale'); let g = 0;
  const tutti = t.partite.flat().flatMap(m => [m.a, m.b]).filter(Boolean); ok(new Set(tutti).size === 10 && tutti.length === 10, 'iscritti');
  while (t.stato === 'gioca') {
    const p = T.prossima(t); ok(p.lui && p.lui !== io && p.liv >= 0, 'avversario'); g++;
    T.risultato(t, Math.random() < .75 ? [3, 1] : [1, 2]);
    if (t.stato === 'perso') { const r = t.turno; if (t.ripescaggio) { T.ripesca(t); ok(t.turno === r && !t.partite[r][0].g, 'ripescaggio'); } else T.eliminato(t); }
  }
  ok(t.partite.flat().every(m => m.a && m.b && m.a !== m.b && m.g && m.g[0] !== m.g[1]), 'tabellone completo'); ok(T.vince(t.partite[3][0]) === t.campione, 'campione');
  ok((t.stato === 'vinto') === (t.campione === io), 'esito'); ok(JSON.stringify(JSON.parse(JSON.stringify(t))) === JSON.stringify(t), 'salvabile');
  if (t.stato === 'vinto') { vinti++; ok(g >= 4 && g <= 5, 'partite'); } else coppe[t.campione] = (coppe[t.campione] || 0) + 1;
}
console.log('tornei ok:', N, 'vinti dal giocatore:', vinti, 'altri campioni:', coppe);
