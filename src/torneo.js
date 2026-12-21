// Regole del torneo: nessuna grafica. Lo stato T è un oggetto semplice, salvabile così com'è.
import { AMICI, nuovaPartita, passo, computer } from './partita.js';

export const TURNI = ['Preliminare', 'Quarti di finale', 'Semifinale', 'Finale'];
// livello del computer turno per turno (0 facile, 1 normale, 2 difficile, con valori intermedi)
export const SCALA = { facile: [0, .3, .65, 1], normale: [.5, .9, 1.25, 1.6], difficile: [1.2, 1.5, 1.8, 2] };

const mescola = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const partita = (a, b = null) => ({ a, b, g: null });
export const vince = m => m.g ? (m.g[0] > m.g[1] ? m.a : m.b) : null;

// Il giocatore è sempre il primo della prima partita di ogni turno.
export function nuovoTorneo(io, base) {
  const x = mescola(AMICI.map(a => a.id).filter(id => id !== io));
  return { io, base, turno: 0, ripescaggio: true, stato: 'gioca', campione: null,
    partite: [[partita(io, x[0]), partita(x[1], x[2])], [partita(null, x[3]), partita(x[4], x[5]), partita(x[6], x[7]), partita(null, x[8])], [partita(null), partita(null)], [partita(null)]] };
}
export const prossima = T => ({ io: T.io, lui: T.partite[T.turno][0].b, liv: SCALA[T.base][T.turno] });

function simula(a, b) {
  const S = nuovaPartita(a, b, 60, Math.random() * 1e9 | 0), m = [{}, {}];
  for (let k = 0; k < 60 * 400 && S.fase !== 'fine'; k++) passo(S, [computer(S, 0, m[0], 'normale'), computer(S, 1, m[1], 'normale')]);
  if (S.gol[0] === S.gol[1]) S.gol[Math.random() < .5 ? 0 : 1]++;
  return S.gol;
}
function chiudiTurno(T) { // gioca le altre partite e compila il turno dopo
  const P = T.partite[T.turno], D = T.partite[T.turno + 1];
  P.forEach(m => { if (!m.g) m.g = simula(m.a, m.b); });
  const w = P.map(vince);
  if (!D) { T.campione = w[0]; return; }
  if (T.turno === 0) { D[0].a = w[0]; D[3].a = w[1]; } else D.forEach((m, i) => { m.a = w[i * 2]; m.b = w[i * 2 + 1]; });
  T.turno++;
}
// Risultato della partita del giocatore. Se perde, il torneo aspetta: ripescaggio oppure eliminato().
export function risultato(T, gol) {
  T.partite[T.turno][0].g = [...gol];
  if (gol[0] > gol[1]) { chiudiTurno(T); if (T.campione) T.stato = 'vinto'; } else T.stato = 'perso';
  return T;
}
export function ripesca(T) { T.ripescaggio = false; T.stato = 'gioca'; T.partite[T.turno][0].g = null; return T; }
export function eliminato(T) { T.uscito = T.turno; T.stato = 'fuori'; while (!T.campione) chiudiTurno(T); return T; }
