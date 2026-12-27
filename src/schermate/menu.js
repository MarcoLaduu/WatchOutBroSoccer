// Menu principale (con la partita dimostrativa dietro) e opzioni.
import { vibraPad } from '../comandi/pad.js';
import { risolvi } from '../grafica/campi.js';
import { nuovaPartita, computer } from '../regole/partita.js';
import { vista, $, calmo, B } from './comune.js';
import { seme, inizia, pausa } from './gioco.js';
import { guida } from './intero.js';
import { chiudiRete } from './lobby.js';
import { aggiorna, apriScelte } from './scelta.js';
import { nuovoT } from './tabellone.js';
import { stato } from '../stato.js';

// titolo del menu: ogni lettera in un suo pezzo, così può cadere e ondeggiare per conto suo (l'animazione è nel CSS)
{ const h = document.querySelector('#testata h1'); let i = 0; h.setAttribute('aria-label', h.innerHTML.split('<br>').join(' '));
  h.innerHTML = h.innerHTML.split('<br>').map(r => [...r].map(c => c === ' ' ? ' ' : `<span class="l" style="--i:${i++}" aria-hidden="true">${c}</span>`).join('')).join('<br>'); }
export function demo() {
  stato.modo = 'menu'; vista('menu'); clearTimeout(stato.timer); $('cut').hidden = $('avviso').hidden = $('opzioni').hidden = true;
  if (!stato.scena) return;
  const avvia = () => stato.scena.nuova(nuovaPartita(stato.scelte.io, stato.scelte.lui, 60, seme()), { muto: true, campo: risolvi(stato.scelte.campo), calmo, ingressi: (S, m) => [computer(S, 0, m[0], 'normale'), computer(S, 1, m[1], 'normale')], evento: e => { if (e.e === 'fine') stato.timer = setTimeout(() => stato.modo === 'menu' && avvia(), 2500); } });
  avvia();
}
export function demo2() { chiudiRete(); $('pannello').hidden = true; demo(); aggiorna(); }
export function indietro() { if (!$('guida').hidden) guida(false); else if (!$('opzioni').hidden) opzioni(false); else if (stato.modo === 'scelte') demo(); else if (stato.modo === 'torneo' || stato.modo === 'lobby') demo2(); }

export const opzioni = si => { $('opzioni').hidden = !si; if (si) $('chiudi-opz').focus({ preventScroll: true }); else if (stato.modo === 'menu') $('apri-opz').focus({ preventScroll: true }); };
$('gioca').onclick = () => apriScelte('partita');
$('via').onclick = () => stato.per === 'torneo' ? nuovoT() : inizia();
$('indietro').onclick = () => demo();
$('apri-opz').onclick = () => opzioni(true); $('chiudi-opz').onclick = () => opzioni(false);
$('btn-pausa').onclick = () => stato.modo === 'gioca' && pausa();
$('muto').onclick = () => { stato.scelte.muto = !stato.scelte.muto; aggiorna(); };
$('musica').onclick = () => { stato.scelte.musica = !stato.scelte.musica; aggiorna(); };
$('vibra').onclick = () => { stato.scelte.vibra = !stato.scelte.vibra; aggiorna(); if (stato.scelte.vibra) { try { if (B.classList.contains('touch')) navigator.vibrate?.(60); } catch {} vibraPad(150, .6); } };
