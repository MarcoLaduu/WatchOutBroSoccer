// Vibrazione: telefono (dove il browser la permette) e controller
import { attivo as padAttivo, vibraPad } from './pad.js';
import { B } from '../schermate/comune.js';
import { mio } from '../schermate/gioco.js';
import { stato } from '../stato.js';

export const puoVibrare = () => (!!navigator.vibrate && matchMedia('(pointer: coarse)').matches) || padAttivo();
function vibra(ms, forte = .5) { if (!stato.scelte.vibra || stato.modo !== 'gioca') return; if (B.classList.contains('touch')) try { navigator.vibrate?.(ms); } catch {} if (padAttivo()) vibraPad([].concat(ms)[0], forte); }
export function scossa(e, S) {
  const io = mio();
  if (e.e === 'tiro' && S.b.ultimo === io) vibra(18, .3);
  if (e.e === 'palo') vibra(25, .3);
  if (e.e === 'parata') vibra(e.i === io ? 60 : 30, .7);
  if (e.e === 'contrattacco') vibra(e.i === io ? [40, 30, 120] : 80, 1);
  if (e.e === 'lancio') vibra(45, .6);
  if (e.e === 'botta') vibra(90, 1);
  if (e.e === 'gol') vibra(e.chi === io ? [60, 50, 60, 50, 140] : 160, .9);
}
