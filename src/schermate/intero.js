// Schermo intero, e guida per chi gioca da iPhone.
import { $ } from './comune.js';
import { pausa } from './gioco.js';
import { opzioni } from './menu.js';
import { stato } from '../stato.js';

// Telefono: a ogni tocco, se non siamo a schermo intero, lo chiediamo e blocchiamo l'orizzontale (dove il browser lo permette:
// su iPhone no: il CSS ruota la pagina e la guida spiega come aprire il gioco dalla schermata Home, unico modo per togliere le barre). Computer: non serve, la pagina riempie già la finestra; resta il pulsante nelle opzioni.
export const iphone = /iPhone|iPod/.test(navigator.userAgent), daHome = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
export const guida = si => { $('guida').hidden = !si; };
$('chiudi-guida').onclick = () => guida(false);
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
async function intero() {
  const d = document.documentElement, chiedi = d.requestFullscreen?.bind(d) || d.webkitRequestFullscreen?.bind(d);
  if (iphone || fsEl() || !chiedi) return;
  try { await chiedi({ navigationUI: 'hide' }); } catch { return; }
  try { await screen.orientation?.lock?.('landscape'); } catch {}
}
addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') intero(); }, true);
const cambiaFs = () => { $('intero').textContent = fsEl() ? 'Esci da schermo intero' : 'Schermo intero'; if (!fsEl() && stato.modo === 'gioca' && !stato.sfida.rete) pausa(); };
document.addEventListener('fullscreenchange', cambiaFs); document.addEventListener('webkitfullscreenchange', cambiaFs);
$('intero').onclick = async () => { if (iphone) { opzioni(false); guida(true); } else if (fsEl()) { try { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch {} } else intero(); };
if (iphone ? daHome : !document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen) $('intero').hidden = true;
