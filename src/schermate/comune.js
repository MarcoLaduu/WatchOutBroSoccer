// Pezzi usati da tutte le schermate: cambio vista, ritratti, pannello e avvisi.
import { musica } from '../audio/suoni.js';
import { caricaFacce, testa } from '../grafica/disegni.js';
import { AMICI } from '../regole/partita.js';

await caricaFacce();
export const $ = id => document.getElementById(id), B = document.body, M = document.querySelector('main');
// scelta dei giocatori: pensata per circa 1180x820, sui monitor più grandi si ingrandisce fin dove ci sta
const scala = () => M.style.setProperty('--z', Math.max(1, Math.min(M.clientWidth / 1180, M.clientHeight / 820)).toFixed(3));
addEventListener('resize', scala); scala();
const VISTE = ['menu', 'scelte', 'gioca', 'pausa', 'fine', 'torneo', 'lobby'];
export const vista = v => { B.classList.remove(...VISTE); B.classList.add(v); M.scrollTo(0, 0); musica(v === 'gioca' ? 'partita' : 'menu'); }; // una schermata alla volta
export const piano = () => musica('partita', { vol: .35 }); // pausa e fine partita: la musica resta ma più bassa
export const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const COPPA = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M16 8h32v5h10c0 14-5 20-13 21-2 5-6 8-9 9v7h10v8H18v-8h10v-7c-3-1-7-4-9-9C11 33 6 27 6 13h10zm0 10h-5c1 6 3 9 6 10-1-3-1-6-1-10zm32 0c0 4 0 7-1 10 3-1 5-4 6-10z" fill="#ffd23f" stroke="#2b1a1d" stroke-width="3.5" stroke-linejoin="round"/><path d="M22 14h6v16c-4-3-6-8-6-16z" fill="#fff3b8"/></svg>';
export function ritratto(c, id, umore = 'ok') { const g = c.getContext('2d'), k = c.width / 152; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, 152, 152); g.translate(76, 95); testa(g, id, umore); }
export const CASELLE = AMICI.map(a => `<button type="button" data-id="${a.id}" style="--c:${a.col}"><canvas width="180" height="180" aria-hidden="true"></canvas><span>${a.nome}</span><em></em></button>`).join('');

export function avviso(s, ms = 1100) { const e = $('avviso'); e.hidden = true; void e.offsetWidth; e.textContent = s; e.hidden = false; clearTimeout(avviso.t); avviso.t = setTimeout(() => { e.hidden = true; }, ms); }
export function pannello(titolo, testo, id, umore, ...btn) {
  $('pannello').hidden = false; $('p-titolo').textContent = titolo; $('p-testo').textContent = testo; ritratto($('p-testa'), id, umore);
  $('p-btn').replaceChildren(...btn.map(([t, f, c]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = c || 'secondario'; b.onclick = f; return b; })); $('p-btn').firstChild.focus({ preventScroll: true });
}
