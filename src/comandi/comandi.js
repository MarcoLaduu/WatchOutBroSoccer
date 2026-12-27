// Tastiera, tocco e controller diventano gli stessi comandi: l, r, j (salto), k (calcio), s (speciale), d (scatto).
import { accendi } from '../audio/suoni.js';
import { leggiPad } from './pad.js';
import { $, B } from '../schermate/comune.js';
import { pausa, riprendi, saltaVS, fineVS, mio } from '../schermate/gioco.js';
import { indietro } from '../schermate/menu.js';
import { aggiorna } from '../schermate/scelta.js';
import { stato } from '../stato.js';

export const giu = new Set(), buf = { k: 0, s: 0, j: 0, d: 0 }, tap = { c: '', t: 0, d: 0 };
const TASTI = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'k', KeyJ: 'k', ArrowDown: 's', KeyS: 's', KeyK: 's' };
// calcio, speciale e salto valgono anche se premuti un attimo prima del momento buono; due colpi veloci di freccia = scatto
const premi = (c, t) => {
  giu.add(c); if (c in buf) buf[c] = 8; accendi();
  if (c === 'l' || c === 'r') { if (tap.c === c && t - tap.t < 260) { buf.d = 8; tap.d = c === 'l' ? -1 : 1; tap.c = ''; } else { tap.c = c; tap.t = t; } }
};
export const azzera = () => { giu.clear(); for (const k in buf) buf[k] = 0; tap.c = ''; };
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (stato.modo === 'gioca') pausa(); else if (stato.modo === 'pausa') riprendi(); else if (e.code === 'Escape') indietro(); return; }
  const c = TASTI[e.code]; if (!c || stato.modo !== 'gioca') return;
  if (saltaVS()) { e.preventDefault(); if (!e.repeat) fineVS(); return; }
  e.preventDefault(); if (!e.repeat) premi(c, e.timeStamp);
});
addEventListener('keyup', e => { const c = TASTI[e.code]; if (c) giu.delete(c); });
addEventListener('blur', () => { azzera(); if (stato.modo === 'gioca' && !stato.sfida.rete) pausa(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && stato.modo === 'gioca' && !stato.sfida.rete) pausa(); });
// tocco: il dito può scivolare da un pulsante all'altro
const dita = new Map();
const sotto = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#tocchi [data-c]')?.dataset.c;
function dito(e) { const v = dita.get(e.pointerId), n = sotto(e); if (v === n) return; if (v) giu.delete(v); dita.set(e.pointerId, n); if (n) premi(n, e.type === 'pointerdown' ? e.timeStamp : -1e9); segna(); }
const via = e => { const v = dita.get(e.pointerId); dita.delete(e.pointerId); if (v && ![...dita.values()].includes(v)) giu.delete(v); segna(); };
const segna = () => document.querySelectorAll('#tocchi [data-c]').forEach(b => b.classList.toggle('giu', [...dita.values()].includes(b.dataset.c)));
$('tocchi').addEventListener('pointerdown', e => { e.preventDefault(); try { e.target.releasePointerCapture(e.pointerId); } catch {} dito(e); });
addEventListener('pointermove', e => { if (dita.has(e.pointerId)) dito(e); });
addEventListener('pointerup', via); addEventListener('pointercancel', via);
$('tocchi').addEventListener('contextmenu', e => e.preventDefault());
// iPhone: niente zoom col doppio tocco (anche fuori dai tasti) o con due dita durante la partita. Gli altri pulsanti restano cliccabili.
document.addEventListener('touchend', e => { if (stato.modo === 'gioca' && e.cancelable && (e.target.closest?.('#tocchi') || !e.target.closest?.('button,a,input'))) e.preventDefault(); }, { passive: false });
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => { if (stato.modo === 'gioca') e.preventDefault(); }, { passive: false });
if (matchMedia('(pointer: coarse)').matches) B.classList.add('touch');
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') B.classList.add('touch'); }, { passive: true });

// controller
export const giraPad = () => { leggiPad({
  gioca: () => stato.modo === 'gioca', premi: c => premi(c, performance.now()), lascia: c => giu.delete(c),
  scatto: d => { buf.d = 8; tap.d = d || (stato.scena.S.p[mio()].d); }, pausa: () => pausa(),
  indietro: start => { if (stato.modo === 'pausa') riprendi(); else if (!start) indietro(); },
  primo: () => { B.classList.add('pad'); aggiorna(); }, perso: () => { B.classList.remove('pad'); azzera(); if (stato.modo === 'gioca' && !stato.sfida.rete) pausa(); },
}); requestAnimationFrame(giraPad); };

export function leggi() { const c = { l: giu.has('l'), r: giu.has('r'), j: giu.has('j') || buf.j > 0, k: buf.k > 0, s: buf.s > 0, d: buf.d > 0 ? tap.d : 0 }; for (const k in buf) buf[k] = Math.max(0, buf[k] - 1); return c; }
