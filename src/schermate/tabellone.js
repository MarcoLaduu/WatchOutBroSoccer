// Torneo: tabellone, passaggio del turno e premiazione. Le regole sono in regole/torneo.js.
import { accendi, suona } from '../audio/suoni.js';
import { amico } from '../regole/partita.js';
import { nuovoTorneo, risultato, eliminato, ripesca, prossima, vince, TURNI } from '../regole/torneo.js';
import { pannello, $, vista, ritratto, COPPA, calmo } from './comune.js';
import { inizia } from './gioco.js';
import { demo2 } from './menu.js';
import { apriScelte } from './scelta.js';
import { stato, salvaT } from '../stato.js';

const incorso = () => stato.torneo && (stato.torneo.stato === 'gioca' || stato.torneo.stato === 'perso');
function apriTorneo() { accendi(); if (incorso()) tabellone(); else apriScelte('torneo'); }
export const nuovoT = () => { stato.torneo = nuovoTorneo(stato.scelte.io, stato.scelte.liv); salvaT(); tabellone(); };
export function finitaT(S) {
  const turno = stato.torneo.turno, v = S.vince === 0, a = amico(S.p[S.vince].id); risultato(stato.torneo, S.gol);
  if (stato.torneo.stato === 'vinto') stato.coppe[stato.torneo.io] = (stato.coppe[stato.torneo.io] || 0) + 1;
  salvaT();
  const punti = `${amico(S.p[0].id).nome} ${S.gol[0]}–${S.gol[1]} ${amico(S.p[1].id).nome}${S.aipunti ? ', per possesso' : S.golden ? ', al golden gol' : ''}. «${a.frase}»`;
  if (stato.torneo.stato === 'vinto') return pannello('Campione!', punti, stato.torneo.io, 'gioia', ['Alza la coppa', tabellone, 'primario']);
  if (v) return pannello(turno === 2 ? 'Sei in finale!' : 'Passi il turno!', punti, a.id, 'gioia', ['Tabellone', tabellone, 'primario']);
  pannello('Sconfitta', punti, a.id, 'gioia', ...(stato.torneo.ripescaggio ? [['Usa il ripescaggio', giocaTorneo, 'primario'], ['Lascia il torneo', esci]] : [['Vedi com\'è finita', esci, 'primario']]));
}
const esci = () => { eliminato(stato.torneo); salvaT(); tabellone(); };
function giocaTorneo() { if (stato.torneo.stato === 'perso') { ripesca(stato.torneo); salvaT(); } inizia(null, { ...prossima(stato.torneo), torneo: true }); }
export function tabellone() {
  stato.modo = 'torneo'; clearTimeout(stato.timer); $('pannello').hidden = $('cut').hidden = $('avviso').hidden = true; if (stato.scena?.regia) stato.scena.regia.pausa = true;
  vista('torneo');
  const riga = (id, m, k) => { const w = vince(m), c = [id === stato.torneo.io && 'io', w && w !== id && 'perde', w === id && 'vince'].filter(Boolean).join(' ');
    return `<div class="${c}">${id ? `<canvas width="80" height="80" data-f="${id}" data-u="${w && w !== id ? 'stun' : 'ok'}"></canvas><b>${amico(id).nome.replace(/^(Sergente|Socio) |^Il (?=Pav)/, '')}</b>` : '<b class="vuoto">?</b>'}<i>${m.g ? m.g[k] : ''}</i></div>`; };
  $('griglia').innerHTML = stato.torneo.partite.map((P, t) => P.map((m, i) => `<div class="cella t${t} n${i}${incorso() && t === stato.torneo.turno && !i ? ' ora' : ''}"><div class="match" aria-label="${TURNI[t]}">${riga(m.a, m, 0)}${riga(m.b, m, 1)}</div></div>`).join('')).join('');
  document.querySelectorAll('#griglia canvas').forEach(c => ritratto(c, c.dataset.f, c.dataset.u));
  const v = $('t-volti'), volti = (...l) => { v.className = l.length > 1 ? 'due' : 'uno'; v.innerHTML = l.map(() => '<canvas width="320" height="320"></canvas>').join('<strong>VS</strong>'); [...v.querySelectorAll('canvas')].forEach((c, i) => ritratto(c, ...l[i])); };
  const btn = (...l) => { $('t-btn').replaceChildren(...l.map(([t, f, c]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = c || 'secondario'; b.onclick = f; return b; })); $('t-btn').firstChild.focus({ preventScroll: true }); };
  const nuovo = ['Nuovo torneo', () => apriScelte('torneo'), 'primario'], menu = ['Menu', demo2];
  $('festa').innerHTML = '';
  if (incorso()) {
    const p = prossima(stato.torneo), perso = stato.torneo.stato === 'perso'; volti([p.io, 'ok'], [p.lui, 'calcio']);
    $('t-titolo').textContent = TURNI[stato.torneo.turno]; $('t-testo').textContent = `${amico(p.io).nome} contro ${amico(p.lui).nome}. ${perso ? 'Hai perso, ma puoi rigiocarla.' : stato.torneo.ripescaggio ? 'Hai ancora il ripescaggio.' : 'Ripescaggio già usato.'}`;
    let sicuro = 0; btn([perso ? 'Usa il ripescaggio' : 'Gioca', giocaTorneo, 'primario'], menu, ['Lascia', e => { if (sicuro++) esci(); else e.target.textContent = 'Sicuro?'; }]);
  } else {
    const c = amico(stato.torneo.campione), io = stato.torneo.stato === 'vinto'; volti([c.id, 'gioia']); v.insertAdjacentHTML('beforeend', COPPA);
    $('t-titolo').textContent = io ? 'Campione!' : `Vince ${c.nome}`; $('t-testo').textContent = io ? `${c.nome} alza la coppa. «${c.frase}»` : `${amico(stato.torneo.io).nome} si è fermato qui: ${TURNI[stato.torneo.uscito].toLowerCase()}. «${c.frase}»`;
    if (io) { suona({ e: 'gol' }); suona({ e: 'golden' }); if (!calmo) $('festa').innerHTML = Array.from({ length: 46 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#ff5a3c', '#ffd23f', '#1f8fe0', '#fff', '#2fb7a6'][i % 5]};animation-delay:${(Math.random() * 3).toFixed(2)}s;animation-duration:${(2.6 + Math.random() * 2).toFixed(2)}s"></i>`).join(''); }
    btn(nuovo, menu);
  }
}
document.querySelectorAll('.vai-torneo').forEach(b => { b.onclick = apriTorneo; });
