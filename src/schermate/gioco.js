// La partita vista dal giocatore: presentazione VS, punteggio, avvisi, pausa e fine.
import { accendi, musica, suona } from '../audio/suoni.js';
import { azzera, leggi, buf } from '../comandi/comandi.js';
import { attivo as padAttivo } from '../comandi/pad.js';
import { scossa } from '../comandi/vibrazione.js';
import { CAMPO_TURNO, risolvi, campo } from '../grafica/campi.js';
import { nuovaPartita, amico, computer } from '../regole/partita.js';
import { TURNI } from '../regole/torneo.js';
import { vista, $, ritratto, calmo, avviso, B, piano, pannello } from './comune.js';
import { finitaR, pausaR } from './lobby.js';
import { demo2 } from './menu.js';
import { apriScelte } from './scelta.js';
import { finitaT, tabellone } from './tabellone.js';
import { stato } from '../stato.js';

export const seme = () => (Math.random() * 1e9) | 0;
export function inizia(S, sf) {
  stato.sfida = sf ?? { io: stato.scelte.io, lui: stato.scelte.lui, liv: stato.scelte.liv };
  stato.sfida.campo ??= stato.sfida.torneo ? CAMPO_TURNO[stato.torneo.turno] : risolvi(stato.scelte.campo);
  accendi(); azzera(); stato.modo = 'gioca'; clearTimeout(stato.timer); vista('gioca'); musica('partita', { daCapo: true }); document.activeElement?.blur?.();
  $('cut').hidden = $('pannello').hidden = true;
  S ??= nuovaPartita(stato.sfida.io, stato.sfida.lui, 60, stato.sfida.seme ?? seme());
  S.p.forEach((p, i) => { const e = $('g' + i), a = amico(p.id); e.style.setProperty('--c', a.col); e.querySelector('b').textContent = a.nome; ritratto(e.querySelector('canvas'), a.id); });
  hud.prec = {};
  azzera();
  stato.scena.nuova(S, { calmo, campo: stato.sfida.campo, rete: stato.sfida.rete, ingressi: (S, m) => [leggi(), computer(S, 1, m[1], stato.sfida.liv)], hud, evento });
  presenta();
  $('ping').textContent = '';
}
// presentazione VS: la partita resta ferma finché non finisce (o la si salta, se non si è online)
let vsT = 0;
function presenta() {
  const v = $('vs'), durata = calmo ? 1400 : 1900;
  stato.scena.S.p.forEach((p, i) => { const d = v.querySelector('.v' + i), a = amico(p.id); d.style.setProperty('--c', a.col); d.querySelector('b').textContent = a.nome; d.querySelector('span').textContent = a.tiro; ritratto(d.querySelector('canvas'), a.id, 'calcio'); });
  v.querySelector('p').textContent = (stato.sfida.torneo ? TURNI[stato.torneo.turno] + ' · ' : '') + campo(stato.sfida.campo).nome;
  v.style.setProperty('--fuori', (durata - 220) / 1000 + 's'); v.hidden = true; void v.offsetWidth; v.hidden = false;
  stato.scena.regia.pausa = true; suona({ e: 'vs' }); clearTimeout(vsT); vsT = setTimeout(fineVS, durata);
}
export function fineVS() {
  clearTimeout(vsT); if ($('vs').hidden) return; $('vs').hidden = true; if (stato.modo !== 'gioca') return;
  azzera(); stato.scena.regia.pausa = false; avviso(stato.sfida.torneo ? TURNI[stato.torneo.turno] : 'Pronti?', 1300);
}
export const saltaVS = () => !$('vs').hidden && stato.modo === 'gioca' && !stato.sfida.rete;
addEventListener('pointerdown', e => { if (saltaVS()) { e.preventDefault(); e.stopPropagation(); fineVS(); } }, true);
export const mio = () => stato.sfida?.rete ? stato.sfida.rete.io : 0; // quale dei due giocatori sono io
function hud(S) {
  const p = hud.prec, set = (k, v, f) => { if (p[k] !== v) { p[k] = v; f(v); } };
  set('pt', S.gol.join('–'), v => { $('punti').textContent = v; });
  set('t', S.golden ? 'Golden ' + Math.ceil(S.tg ?? 0) : Math.ceil(S.tempo) + '', v => { $('tempo').textContent = v; $('tempo').classList.toggle('corto', S.golden ? S.tg <= 8 : S.tempo <= 10); });
  S.p.forEach((q, i) => {
    set('e' + i, Math.round(q.en * 100), v => { $('g' + i).querySelector('u').style.width = v + '%'; if (i === mio()) $('spec').style.setProperty('--p', v + '%'); });
    set('s' + i, q.arma > 0 ? 'Tocca la palla!' : q.en >= 1 ? 'Speciale pronto' : '', v => { $('g' + i).classList.toggle('pronto', !!v); if (i === mio()) { $('spec').classList.toggle('pronto', !!v); } });
  });
}
function evento(e, S) {
  if (e.e === 'calcio' && e.i === mio()) buf.k = 0;
  if (e.e === 'dash' && e.i === mio()) buf.d = 0;
  if (e.e === 'arma' && e.i === mio()) avviso('Tocca la palla!', 900);
  if (e.e === 'fischio' && S.tempo > 59.9) avviso('Via!', 700);
  if (e.e === 'golden') avviso('Golden gol: chi segna vince', 1900);
  if (e.e === 'ultimi') avviso('Via la palla!', 1100);
  scossa(e, S);
  if (e.e === 'gol') avviso(e.chi === mio() ? 'Gol!' : `Gol di ${amico(S.p[e.chi].id).nome}`, 1700);
  if (e.e === 'speciale' || e.e === 'contrattacco') { const contro = e.e === 'contrattacco', a = amico(S.p[e.i].id), c = $('cut'); c.hidden = true; void c.offsetWidth; c.className = 'lato' + e.i; c.style.setProperty('--c', a.col); c.classList.toggle('contro', contro); c.querySelector('b').textContent = contro ? 'Contrattacco!' : a.tiro; c.querySelector('span').textContent = a.nome; ritratto(c.querySelector('canvas'), a.id, 'calcio'); c.hidden = false; }
  if (e.e === 'lancio') $('cut').hidden = true;
  if (e.e === 'fine') stato.timer = setTimeout(() => finita(S), 1500);
}
function finita(S) {
  if (stato.modo !== 'gioca') return; stato.modo = 'fine'; B.classList.add('fine'); piano(); if (stato.sfida.torneo) return finitaT(S); if (stato.sfida.rete) return finitaR(S); const v = S.vince === 0, a = amico(S.p[S.vince].id);
  pannello(v ? 'Hai vinto!' : 'Hai perso', `${amico(S.p[0].id).nome} ${S.gol[0]}–${S.gol[1]} ${amico(S.p[1].id).nome}${S.aipunti ? ', per possesso' : S.golden ? ', al golden gol' : ''}. «${a.frase}»`, a.id, 'gioia', ['Rivincita', () => inizia(), 'primario'], ['Cambia giocatori', cambia], ['Menu', demo2]);
}
const cambia = () => { $('pannello').hidden = true; $('cut').hidden = true; apriScelte('partita'); };
export function pausa() { clearTimeout(vsT); $('vs').hidden = true; if (stato.sfida.rete) return pausaR(); stato.modo = 'pausa'; azzera(); stato.scena.regia.pausa = true; B.classList.add('pausa'); piano(); const S = stato.scena.S; pannello('In pausa', B.classList.contains('touch') ? 'Tocca due volte una freccia per lo scatto. Calcia avanzando per un tiro teso, indietreggiando per un pallonetto.' : padAttivo() ? 'Levetta per muoverti, A salta, X calcia, Y tiro speciale, dorsali per lo scatto.' : 'Frecce per muoverti, due colpi veloci per lo scatto. Su per saltare, spazio per calciare, giù per il tiro speciale.', S.p[0].id, 'sonno', ['Riprendi', riprendi, 'primario'], ...(stato.sfida.torneo ? [['Torna al tabellone', tabellone]] : [['Ricomincia', () => inizia()], ['Cambia giocatori', cambia], ['Menu', demo2]])); }
export function riprendi() { if (stato.sfida.rete) stato.rete.send({ t: 'pausa', on: false }); stato.modo = 'gioca'; $('pannello').hidden = true; B.classList.remove('pausa'); stato.scena.regia.pausa = false; musica('partita'); document.activeElement?.blur?.(); }
