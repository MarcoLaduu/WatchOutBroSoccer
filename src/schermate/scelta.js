// Scelta di giocatori, livello e campo.
import { suona, setMuto, setMusica, accendi } from '../audio/suoni.js';
import { puoVibrare } from '../comandi/vibrazione.js';
import { campo, CAMPI } from '../grafica/campi.js';
import { AMICI, amico } from '../regole/partita.js';
import { $, CASELLE, ritratto, calmo, COPPA, B, vista } from './comune.js';
import { stato, LIV, ricorda } from '../stato.js';

$('rosa').innerHTML = CASELLE;
const tic = () => suona({ e: 'tic' }), salta = el => { el.classList.remove('salta'); void el.offsetWidth; el.classList.add('salta'); };
// cambia per un attimo l'espressione di una faccia, con un saltello
function smorfia(c, id, u, torna, ms) { ritratto(c, id, u); salta(c); clearTimeout(c._t); c._t = setTimeout(() => ritratto(c, ...torna()), ms); }
function sceglie(id) {
  stato.scelte[stato.chi] = id; if (stato.scelte.io === stato.scelte.lui) { const o = stato.chi === 'io' ? 'lui' : 'io'; stato.scelte[o] = AMICI[(AMICI.findIndex(a => a.id === stato.scelte.io) + 1) % AMICI.length].id; } aggiorna();
  suona({ e: 'scegli' }); if (calmo) return;
  smorfia($('rosa').querySelector(`[data-id="${id}"] canvas`), id, 'calcio', () => [id], 650); salta($('scelta-' + stato.chi).querySelector('canvas'));
}
document.querySelectorAll('#rosa button').forEach(b => {
  ritratto(b.firstChild, b.dataset.id); b.onclick = () => { fermaGiro(); sceglie(b.dataset.id); };
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') tic(); }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) tic(); });
});
// avversario (o giocatore) a caso: le facce girano come una slot e rallentano fino a fermarsi
let giraT = 0;
function fermaGiro() { clearTimeout(giraT); giraT = 0; $('caso').removeAttribute('aria-busy'); }
$('caso').onclick = () => {
  fermaGiro(); const altro = stato.per === 'partita' ? stato.scelte[stato.chi === 'io' ? 'lui' : 'io'] : '', pool = AMICI.map(a => a.id).filter(id => id !== altro);
  const scelto = pool.filter(id => id !== stato.scelte[stato.chi])[Math.random() * (pool.length - 1) | 0];
  if (calmo) return sceglie(scelto);
  const n = 14; let i = 0; $('caso').setAttribute('aria-busy', 'true');
  const gira = () => {
    if (stato.modo !== 'scelte') return fermaGiro();
    if (++i >= n) { fermaGiro(); return sceglie(scelto); }
    const prima = stato.scelte[stato.chi]; let id; do id = pool[Math.random() * pool.length | 0]; while (id === prima || id === scelto && i < n - 1);
    stato.scelte[stato.chi] = id; aggiorna(); tic(); giraT = setTimeout(gira, 35 + i * i * 0.9);
  };
  gira();
};
// le due facce grandi ogni tanto fanno una smorfia
setInterval(() => {
  if (stato.modo !== 'scelte' || calmo || giraT || document.hidden || Math.random() < .35) return;
  const k = stato.per === 'torneo' || Math.random() < .5 ? 'io' : 'lui', id = stato.scelte[k], solito = k === 'io' ? 'ok' : 'calcio', altre = ['ok', 'calcio', 'stun'].filter(u => u !== solito);
  smorfia($('scelta-' + k).querySelector('canvas'), id, altre[Math.random() < .7 ? 0 : 1], () => [stato.scelte[k], k === 'io' ? 'ok' : 'calcio'], 900);
}, 1800);
$('livelli').innerHTML = Object.entries(LIV).map(([k, v]) => `<button type="button" data-l="${k}">${v}</button>`).join('');
document.querySelectorAll('#livelli button').forEach(b => { b.onclick = () => { stato.scelte.liv = b.dataset.l; aggiorna(); }; });
export const NOMECAMPO = id => id === 'caso' ? 'A caso' : campo(id).nome;
$('campi').innerHTML = [...CAMPI.map(c => c.id), 'caso'].map(id => `<button type="button" data-campo="${id}">${id === 'caso' ? '<i aria-hidden="true">?</i>' : '<canvas width="300" height="150" aria-hidden="true"></canvas>'}<span>${NOMECAMPO(id)}</span></button>`).join('');
document.querySelectorAll('#campi button').forEach(b => { const c = b.querySelector('canvas'); if (c) { const g = c.getContext('2d'); g.scale(.25, .25); campo(b.dataset.campo).sfondo(g, 1200, 600); } b.onclick = () => { stato.scelte.campo = b.dataset.campo; aggiorna(); }; });
for (const k of ['io', 'lui']) $('scelta-' + k).onclick = () => { if (stato.per === 'partita' && stato.chi !== k) { fermaGiro(); stato.chi = k; tic(); } aggiorna(); };
export function aggiorna() {
  $('fondo').style.setProperty('--c1', amico(stato.scelte.io).col); $('fondo').style.setProperty('--c2', amico(stato.scelte.lui).col);
  for (const k of ['io', 'lui']) {
    const a = amico(stato.scelte[k]), e = $('scelta-' + k), q = v => Math.round((v - .84) / .36 * 100);
    e.style.setProperty('--c', a.col); e.setAttribute('aria-pressed', stato.chi === k); ritratto(e.querySelector('canvas'), a.id, k === 'io' ? 'ok' : 'calcio');
    e.querySelector('b').textContent = a.nome; e.querySelector('strong').textContent = a.tiro; e.querySelector('p').textContent = a.desc;
    e.querySelector('.barre').innerHTML = [['Velocità', a.vel], ['Salto', a.salto], ['Potenza', a.pot]].map(([n, v]) => `<i>${n}<s><u style="width:${q(v)}%"></u></s></i>`).join('');
  }
  document.querySelectorAll('#rosa button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === stato.scelte[stato.chi]));
  document.querySelectorAll('#livelli button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === stato.scelte.liv));
  document.querySelectorAll('#campi button').forEach(b => b.setAttribute('aria-pressed', b.dataset.campo === stato.scelte.campo));
  document.querySelectorAll('#rosa em').forEach(e => { const n = stato.coppe[e.parentNode.dataset.id]; e.innerHTML = n ? COPPA + n : ''; e.title = n ? `Tornei vinti: ${n}` : ''; });
  document.querySelectorAll('.vai-torneo').forEach(b => { b.textContent = stato.torneo && stato.torneo.stato !== 'fuori' && stato.torneo.stato !== 'vinto' ? 'Riprendi torneo' : 'Torneo'; });
  $('chi').textContent = stato.chi === 'io' ? 'Scegli il tuo giocatore' : 'Scegli l\'avversario';
  B.classList.toggle('per-torneo', stato.per === 'torneo'); $('s-titolo').textContent = stato.per === 'torneo' ? 'Torneo' : 'Partita veloce'; $('via').textContent = stato.per === 'torneo' ? 'Inizia torneo' : 'Gioca';
  $('muto').setAttribute('aria-pressed', stato.scelte.muto); $('muto').textContent = stato.scelte.muto ? 'Audio spento' : 'Audio acceso'; setMuto(stato.scelte.muto); $('musica').setAttribute('aria-pressed', stato.scelte.musica); $('musica').textContent = stato.scelte.musica ? 'Musica accesa' : 'Musica spenta'; $('musica').disabled = stato.scelte.muto; setMusica(stato.scelte.musica); $('vibra').hidden = !puoVibrare(); $('vibra').setAttribute('aria-pressed', stato.scelte.vibra); $('vibra').textContent = stato.scelte.vibra ? 'Vibrazione accesa' : 'Vibrazione spenta'; ricorda();
}

export function apriScelte(p) {
  accendi(); stato.per = p; if (p === 'torneo') stato.chi = 'io'; stato.modo = 'scelte'; clearTimeout(stato.timer); if (stato.scena?.regia) stato.scena.regia.pausa = true;
  $('opzioni').hidden = true; vista('scelte'); aggiorna(); $('via').focus({ preventScroll: true });
}
