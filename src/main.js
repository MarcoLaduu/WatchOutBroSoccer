import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import './stile.css';
import Phaser from 'phaser';
import Scena from './scena.js';
import { AMICI, amico, nuovaPartita, computer, impronta } from './partita.js';
import { testa, caricaFacce } from './disegni.js';
import { accendi, setMuto, suona, musica, setMusica } from './suoni.js';
import { NetSession, VERSIONE, impacca, spacca, shareLink, cleanCode } from './net.js';
import { CAMPI, campo, risolvi, CAMPO_TURNO } from './campi.js';
import { leggiPad, vibraPad, attivo as padAttivo } from './pad.js';
import { TURNI, nuovoTorneo, prossima, risultato, ripesca, eliminato, vince } from './torneo.js';

await caricaFacce();
const $ = id => document.getElementById(id), B = document.body, M = document.querySelector('main');
// titolo del menu: ogni lettera in un suo pezzo, così può cadere e ondeggiare per conto suo (l'animazione è nel CSS)
{ const h = document.querySelector('#testata h1'); let i = 0; h.setAttribute('aria-label', h.innerHTML.split('<br>').join(' '));
  h.innerHTML = h.innerHTML.split('<br>').map(r => [...r].map(c => c === ' ' ? ' ' : `<span class="l" style="--i:${i++}" aria-hidden="true">${c}</span>`).join('')).join('<br>'); }
// scelta dei giocatori: pensata per circa 1180x820, sui monitor più grandi si ingrandisce fin dove ci sta
const scala = () => M.style.setProperty('--z', Math.max(1, Math.min(M.clientWidth / 1180, M.clientHeight / 820)).toFixed(3));
addEventListener('resize', scala); scala();
const VISTE = ['menu', 'scelte', 'gioca', 'pausa', 'fine', 'torneo', 'lobby'];
const vista = v => { B.classList.remove(...VISTE); B.classList.add(v); M.scrollTo(0, 0); musica(v === 'gioca' ? 'partita' : 'menu'); }; // una schermata alla volta
const piano = () => musica('partita', { vol: .35 }); // pausa e fine partita: la musica resta ma più bassa
const LIV = { facile: 'Facile', normale: 'Normale', difficile: 'Difficile' };
let st = { io: 'bro', lui: 'mc', liv: 'facile', campo: 'mare', muto: false, musica: true, vibra: true }, chi = 'io', per = 'partita', scena, modo = 'menu', timer;
try { const v = JSON.parse(localStorage.getItem('testoni')); if (v && amico(v.io) && amico(v.lui) && LIV[v.liv]) st = { ...st, ...v }; if (st.campo !== 'caso') st.campo = campo(st.campo).id; } catch {}
let T = null, coppe = {}, sfida = null; // torneo in corso, coppe vinte, partita in corso
try { T = JSON.parse(localStorage.getItem('testoni-torneo')); if (!T?.partite || !amico(T.io)) T = null; } catch { T = null; }
try { coppe = JSON.parse(localStorage.getItem('testoni-coppe')) || {}; } catch {}
const salvaT = () => { try { localStorage.setItem('testoni-torneo', JSON.stringify(T)); localStorage.setItem('testoni-coppe', JSON.stringify(coppe)); } catch {} };
const ricorda = () => { try { localStorage.setItem('testoni', JSON.stringify(st)); } catch {} };
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

const COPPA = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M16 8h32v5h10c0 14-5 20-13 21-2 5-6 8-9 9v7h10v8H18v-8h10v-7c-3-1-7-4-9-9C11 33 6 27 6 13h10zm0 10h-5c1 6 3 9 6 10-1-3-1-6-1-10zm32 0c0 4 0 7-1 10 3-1 5-4 6-10z" fill="#ffd23f" stroke="#2b1a1d" stroke-width="3.5" stroke-linejoin="round"/><path d="M22 14h6v16c-4-3-6-8-6-16z" fill="#fff3b8"/></svg>';
// ---------- ritratti e menu ----------
function ritratto(c, id, umore = 'ok') { const g = c.getContext('2d'), k = c.width / 152; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, 152, 152); g.translate(76, 95); testa(g, id, umore); }
const CASELLE = AMICI.map(a => `<button type="button" data-id="${a.id}" style="--c:${a.col}"><canvas width="180" height="180" aria-hidden="true"></canvas><span>${a.nome}</span><em></em></button>`).join('');
$('rosa').innerHTML = $('l-rosa').innerHTML = CASELLE;
document.querySelectorAll('#l-rosa button').forEach(b => { ritratto(b.firstChild, b.dataset.id); b.onclick = () => scegliOnline(b.dataset.id); });
const tic = () => suona({ e: 'tic' }), salta = el => { el.classList.remove('salta'); void el.offsetWidth; el.classList.add('salta'); };
// cambia per un attimo l'espressione di una faccia, con un saltello
function smorfia(c, id, u, torna, ms) { ritratto(c, id, u); salta(c); clearTimeout(c._t); c._t = setTimeout(() => ritratto(c, ...torna()), ms); }
function sceglie(id) {
  st[chi] = id; if (st.io === st.lui) { const o = chi === 'io' ? 'lui' : 'io'; st[o] = AMICI[(AMICI.findIndex(a => a.id === st.io) + 1) % AMICI.length].id; } aggiorna();
  suona({ e: 'scegli' }); if (calmo) return;
  smorfia($('rosa').querySelector(`[data-id="${id}"] canvas`), id, 'calcio', () => [id], 650); salta($('scelta-' + chi).querySelector('canvas'));
}
document.querySelectorAll('#rosa button').forEach(b => {
  ritratto(b.firstChild, b.dataset.id); b.onclick = () => { fermaGiro(); sceglie(b.dataset.id); };
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') tic(); }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) tic(); });
});
// avversario (o giocatore) a caso: le facce girano come una slot e rallentano fino a fermarsi
let giraT = 0;
function fermaGiro() { clearTimeout(giraT); giraT = 0; $('caso').removeAttribute('aria-busy'); }
$('caso').onclick = () => {
  fermaGiro(); const altro = per === 'partita' ? st[chi === 'io' ? 'lui' : 'io'] : '', pool = AMICI.map(a => a.id).filter(id => id !== altro);
  const scelto = pool.filter(id => id !== st[chi])[Math.random() * (pool.length - 1) | 0];
  if (calmo) return sceglie(scelto);
  const n = 14; let i = 0; $('caso').setAttribute('aria-busy', 'true');
  const gira = () => {
    if (modo !== 'scelte') return fermaGiro();
    if (++i >= n) { fermaGiro(); return sceglie(scelto); }
    const prima = st[chi]; let id; do id = pool[Math.random() * pool.length | 0]; while (id === prima || id === scelto && i < n - 1);
    st[chi] = id; aggiorna(); tic(); giraT = setTimeout(gira, 35 + i * i * 0.9);
  };
  gira();
};
// le due facce grandi ogni tanto fanno una smorfia
setInterval(() => {
  if (modo !== 'scelte' || calmo || giraT || document.hidden || Math.random() < .35) return;
  const k = per === 'torneo' || Math.random() < .5 ? 'io' : 'lui', id = st[k], solito = k === 'io' ? 'ok' : 'calcio', altre = ['ok', 'calcio', 'stun'].filter(u => u !== solito);
  smorfia($('scelta-' + k).querySelector('canvas'), id, altre[Math.random() < .7 ? 0 : 1], () => [st[k], k === 'io' ? 'ok' : 'calcio'], 900);
}, 1800);
$('livelli').innerHTML = Object.entries(LIV).map(([k, v]) => `<button type="button" data-l="${k}">${v}</button>`).join('');
document.querySelectorAll('#livelli button').forEach(b => { b.onclick = () => { st.liv = b.dataset.l; aggiorna(); }; });
const NOMECAMPO = id => id === 'caso' ? 'A caso' : campo(id).nome;
$('campi').innerHTML = [...CAMPI.map(c => c.id), 'caso'].map(id => `<button type="button" data-campo="${id}">${id === 'caso' ? '<i aria-hidden="true">?</i>' : '<canvas width="300" height="150" aria-hidden="true"></canvas>'}<span>${NOMECAMPO(id)}</span></button>`).join('');
document.querySelectorAll('#campi button').forEach(b => { const c = b.querySelector('canvas'); if (c) { const g = c.getContext('2d'); g.scale(.25, .25); campo(b.dataset.campo).sfondo(g, 1200, 600); } b.onclick = () => { st.campo = b.dataset.campo; aggiorna(); }; });
for (const k of ['io', 'lui']) $('scelta-' + k).onclick = () => { if (per === 'partita' && chi !== k) { fermaGiro(); chi = k; tic(); } aggiorna(); };
function aggiorna() {
  $('fondo').style.setProperty('--c1', amico(st.io).col); $('fondo').style.setProperty('--c2', amico(st.lui).col);
  for (const k of ['io', 'lui']) {
    const a = amico(st[k]), e = $('scelta-' + k), q = v => Math.round((v - .84) / .36 * 100);
    e.style.setProperty('--c', a.col); e.setAttribute('aria-pressed', chi === k); ritratto(e.querySelector('canvas'), a.id, k === 'io' ? 'ok' : 'calcio');
    e.querySelector('b').textContent = a.nome; e.querySelector('strong').textContent = a.tiro; e.querySelector('p').textContent = a.desc;
    e.querySelector('.barre').innerHTML = [['Velocità', a.vel], ['Salto', a.salto], ['Potenza', a.pot]].map(([n, v]) => `<i>${n}<s><u style="width:${q(v)}%"></u></s></i>`).join('');
  }
  document.querySelectorAll('#rosa button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === st[chi]));
  document.querySelectorAll('#livelli button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === st.liv));
  document.querySelectorAll('#campi button').forEach(b => b.setAttribute('aria-pressed', b.dataset.campo === st.campo));
  document.querySelectorAll('#rosa em').forEach(e => { const n = coppe[e.parentNode.dataset.id]; e.innerHTML = n ? COPPA + n : ''; e.title = n ? `Tornei vinti: ${n}` : ''; });
  document.querySelectorAll('.vai-torneo').forEach(b => { b.textContent = T && T.stato !== 'fuori' && T.stato !== 'vinto' ? 'Riprendi torneo' : 'Torneo'; });
  $('chi').textContent = chi === 'io' ? 'Scegli il tuo giocatore' : 'Scegli l\'avversario';
  B.classList.toggle('per-torneo', per === 'torneo'); $('s-titolo').textContent = per === 'torneo' ? 'Torneo' : 'Partita veloce'; $('via').textContent = per === 'torneo' ? 'Inizia torneo' : 'Gioca';
  $('muto').setAttribute('aria-pressed', st.muto); $('muto').textContent = st.muto ? 'Audio spento' : 'Audio acceso'; setMuto(st.muto); $('musica').setAttribute('aria-pressed', st.musica); $('musica').textContent = st.musica ? 'Musica accesa' : 'Musica spenta'; $('musica').disabled = st.muto; setMusica(st.musica); $('vibra').hidden = !puoVibrare(); $('vibra').setAttribute('aria-pressed', st.vibra); $('vibra').textContent = st.vibra ? 'Vibrazione accesa' : 'Vibrazione spenta'; ricorda();
}

// ---------- comandi ----------
const giu = new Set(), buf = { k: 0, s: 0, j: 0, d: 0 }, tap = { c: '', t: 0, d: 0 };
const TASTI = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'k', KeyJ: 'k', ArrowDown: 's', KeyS: 's', KeyK: 's' };
// calcio, speciale e salto valgono anche se premuti un attimo prima del momento buono; due colpi veloci di freccia = scatto
const premi = (c, t) => {
  giu.add(c); if (c in buf) buf[c] = 8; accendi();
  if (c === 'l' || c === 'r') { if (tap.c === c && t - tap.t < 260) { buf.d = 8; tap.d = c === 'l' ? -1 : 1; tap.c = ''; } else { tap.c = c; tap.t = t; } }
};
const azzera = () => { giu.clear(); for (const k in buf) buf[k] = 0; tap.c = ''; };
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (modo === 'gioca') pausa(); else if (modo === 'pausa') riprendi(); else if (e.code === 'Escape') indietro(); return; }
  const c = TASTI[e.code]; if (!c || modo !== 'gioca') return;
  if (saltaVS()) { e.preventDefault(); if (!e.repeat) fineVS(); return; }
  e.preventDefault(); if (!e.repeat) premi(c, e.timeStamp);
});
addEventListener('keyup', e => { const c = TASTI[e.code]; if (c) giu.delete(c); });
addEventListener('blur', () => { azzera(); if (modo === 'gioca' && !sfida.rete) pausa(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && modo === 'gioca' && !sfida.rete) pausa(); });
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
document.addEventListener('touchend', e => { if (modo === 'gioca' && e.cancelable && (e.target.closest?.('#tocchi') || !e.target.closest?.('button,a,input'))) e.preventDefault(); }, { passive: false });
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => { if (modo === 'gioca') e.preventDefault(); }, { passive: false });
if (matchMedia('(pointer: coarse)').matches) B.classList.add('touch');
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') B.classList.add('touch'); }, { passive: true });

// controller
const giraPad = () => { leggiPad({
  gioca: () => modo === 'gioca', premi: c => premi(c, performance.now()), lascia: c => giu.delete(c),
  scatto: d => { buf.d = 8; tap.d = d || (scena.S.p[mio()].d); }, pausa: () => pausa(),
  indietro: start => { if (modo === 'pausa') riprendi(); else if (!start) indietro(); },
  primo: () => { B.classList.add('pad'); aggiorna(); }, perso: () => { B.classList.remove('pad'); azzera(); if (modo === 'gioca' && !sfida.rete) pausa(); },
}); requestAnimationFrame(giraPad); };

function indietro() { if (!$('guida').hidden) guida(false); else if (!$('opzioni').hidden) opzioni(false); else if (modo === 'scelte') demo(); else if (modo === 'torneo' || modo === 'lobby') demo2(); }

// vibrazione: telefono (dove il browser la permette) e controller
const puoVibrare = () => (!!navigator.vibrate && matchMedia('(pointer: coarse)').matches) || padAttivo();
function vibra(ms, forte = .5) { if (!st.vibra || modo !== 'gioca') return; if (B.classList.contains('touch')) try { navigator.vibrate?.(ms); } catch {} if (padAttivo()) vibraPad([].concat(ms)[0], forte); }
function scossa(e, S) {
  const io = mio();
  if (e.e === 'tiro' && S.b.ultimo === io) vibra(18, .3);
  if (e.e === 'palo') vibra(25, .3);
  if (e.e === 'parata') vibra(e.i === io ? 60 : 30, .7);
  if (e.e === 'lancio') vibra(45, .6);
  if (e.e === 'botta') vibra(90, 1);
  if (e.e === 'gol') vibra(e.chi === io ? [60, 50, 60, 50, 140] : 160, .9);
}

function leggi() { const c = { l: giu.has('l'), r: giu.has('r'), j: giu.has('j') || buf.j > 0, k: buf.k > 0, s: buf.s > 0, d: buf.d > 0 ? tap.d : 0 }; for (const k in buf) buf[k] = Math.max(0, buf[k] - 1); return c; }

// ---------- partita ----------
const seme = () => (Math.random() * 1e9) | 0;
function demo() {
  modo = 'menu'; vista('menu'); clearTimeout(timer); $('cut').hidden = $('avviso').hidden = $('opzioni').hidden = true;
  if (!scena) return;
  const avvia = () => scena.nuova(nuovaPartita(st.io, st.lui, 60, seme()), { muto: true, campo: risolvi(st.campo), calmo, ingressi: (S, m) => [computer(S, 0, m[0], 'normale'), computer(S, 1, m[1], 'normale')], evento: e => { if (e.e === 'fine') timer = setTimeout(() => modo === 'menu' && avvia(), 2500); } });
  avvia();
}
function inizia(S, sf) {
  sfida = sf ?? { io: st.io, lui: st.lui, liv: st.liv };
  sfida.campo ??= sfida.torneo ? CAMPO_TURNO[T.turno] : risolvi(st.campo);
  accendi(); azzera(); modo = 'gioca'; clearTimeout(timer); vista('gioca'); musica('partita', { daCapo: true }); document.activeElement?.blur?.();
  $('cut').hidden = $('pannello').hidden = true;
  S ??= nuovaPartita(sfida.io, sfida.lui, 60, sfida.seme ?? seme());
  S.p.forEach((p, i) => { const e = $('g' + i), a = amico(p.id); e.style.setProperty('--c', a.col); e.querySelector('b').textContent = a.nome; ritratto(e.querySelector('canvas'), a.id); });
  hud.prec = {};
  azzera();
  scena.nuova(S, { calmo, campo: sfida.campo, rete: sfida.rete, ingressi: (S, m) => [leggi(), computer(S, 1, m[1], sfida.liv)], hud, evento });
  presenta();
  $('ping').textContent = '';
}
// presentazione VS: la partita resta ferma finché non finisce (o la si salta, se non si è online)
let vsT = 0;
function presenta() {
  const v = $('vs'), durata = calmo ? 1400 : 1900;
  scena.S.p.forEach((p, i) => { const d = v.querySelector('.v' + i), a = amico(p.id); d.style.setProperty('--c', a.col); d.querySelector('b').textContent = a.nome; d.querySelector('span').textContent = a.tiro; ritratto(d.querySelector('canvas'), a.id, 'calcio'); });
  v.querySelector('p').textContent = (sfida.torneo ? TURNI[T.turno] + ' · ' : '') + campo(sfida.campo).nome;
  v.style.setProperty('--fuori', (durata - 220) / 1000 + 's'); v.hidden = true; void v.offsetWidth; v.hidden = false;
  scena.regia.pausa = true; suona({ e: 'vs' }); clearTimeout(vsT); vsT = setTimeout(fineVS, durata);
}
function fineVS() {
  clearTimeout(vsT); if ($('vs').hidden) return; $('vs').hidden = true; if (modo !== 'gioca') return;
  azzera(); scena.regia.pausa = false; avviso(sfida.torneo ? TURNI[T.turno] : 'Pronti?', 1300);
}
const saltaVS = () => !$('vs').hidden && modo === 'gioca' && !sfida.rete;
addEventListener('pointerdown', e => { if (saltaVS()) { e.preventDefault(); e.stopPropagation(); fineVS(); } }, true);
const mio = () => sfida?.rete ? sfida.rete.io : 0; // quale dei due giocatori sono io
function hud(S) {
  const p = hud.prec, set = (k, v, f) => { if (p[k] !== v) { p[k] = v; f(v); } };
  set('pt', S.gol.join('–'), v => { $('punti').textContent = v; });
  set('t', S.golden ? 'Golden ' + Math.ceil(S.tg ?? 0) : Math.ceil(S.tempo) + '', v => { $('tempo').textContent = v; $('tempo').classList.toggle('corto', S.golden ? S.tg <= 8 : S.tempo <= 10); });
  S.p.forEach((q, i) => {
    set('e' + i, Math.round(q.en * 100), v => { $('g' + i).querySelector('u').style.width = v + '%'; if (i === mio()) $('spec').style.setProperty('--p', v + '%'); });
    set('s' + i, q.arma > 0 ? 'Tocca la palla!' : q.en >= 1 ? 'Speciale pronto' : '', v => { $('g' + i).classList.toggle('pronto', !!v); if (i === mio()) { $('spec').classList.toggle('pronto', !!v); } });
  });
}
function avviso(s, ms = 1100) { const e = $('avviso'); e.hidden = true; void e.offsetWidth; e.textContent = s; e.hidden = false; clearTimeout(avviso.t); avviso.t = setTimeout(() => { e.hidden = true; }, ms); }
function evento(e, S) {
  if (e.e === 'calcio' && e.i === mio()) buf.k = 0;
  if (e.e === 'dash' && e.i === mio()) buf.d = 0;
  if (e.e === 'arma' && e.i === mio()) avviso('Tocca la palla!', 900);
  if (e.e === 'fischio' && S.tempo > 59.9) avviso('Via!', 700);
  if (e.e === 'golden') avviso('Golden gol: chi segna vince', 1900);
  if (e.e === 'ultimi') avviso('Via la palla!', 1100);
  scossa(e, S);
  if (e.e === 'gol') avviso(e.chi === mio() ? 'Gol!' : `Gol di ${amico(S.p[e.chi].id).nome}`, 1700);
  if (e.e === 'speciale') { const a = amico(S.p[e.i].id), c = $('cut'); c.hidden = true; void c.offsetWidth; c.className = 'lato' + e.i; c.style.setProperty('--c', a.col); c.querySelector('b').textContent = a.tiro; c.querySelector('span').textContent = a.nome; ritratto(c.querySelector('canvas'), a.id, 'calcio'); c.hidden = false; }
  if (e.e === 'lancio') $('cut').hidden = true;
  if (e.e === 'fine') timer = setTimeout(() => finita(S), 1500);
}
function pannello(titolo, testo, id, umore, ...btn) {
  $('pannello').hidden = false; $('p-titolo').textContent = titolo; $('p-testo').textContent = testo; ritratto($('p-testa'), id, umore);
  $('p-btn').replaceChildren(...btn.map(([t, f, c]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = c || 'secondario'; b.onclick = f; return b; })); $('p-btn').firstChild.focus({ preventScroll: true });
}
function finita(S) {
  if (modo !== 'gioca') return; modo = 'fine'; B.classList.add('fine'); piano(); if (sfida.torneo) return finitaT(S); if (sfida.rete) return finitaR(S); const v = S.vince === 0, a = amico(S.p[S.vince].id);
  pannello(v ? 'Hai vinto!' : 'Hai perso', `${amico(S.p[0].id).nome} ${S.gol[0]}–${S.gol[1]} ${amico(S.p[1].id).nome}${S.aipunti ? ', per possesso' : S.golden ? ', al golden gol' : ''}. «${a.frase}»`, a.id, 'gioia', ['Rivincita', () => inizia(), 'primario'], ['Cambia giocatori', cambia], ['Menu', demo2]);
}
const cambia = () => { $('pannello').hidden = true; $('cut').hidden = true; apriScelte('partita'); };
function demo2() { chiudiRete(); $('pannello').hidden = true; demo(); aggiorna(); }
function pausa() { clearTimeout(vsT); $('vs').hidden = true; if (sfida.rete) return pausaR(); modo = 'pausa'; azzera(); scena.regia.pausa = true; B.classList.add('pausa'); piano(); const S = scena.S; pannello('In pausa', B.classList.contains('touch') ? 'Tocca due volte una freccia per lo scatto. Calcia avanzando per un tiro teso, indietreggiando per un pallonetto.' : padAttivo() ? 'Levetta per muoverti, A salta, X calcia, Y tiro speciale, dorsali per lo scatto.' : 'Frecce per muoverti, due colpi veloci per lo scatto. Su per saltare, spazio per calciare, giù per il tiro speciale.', S.p[0].id, 'sonno', ['Riprendi', riprendi, 'primario'], ...(sfida.torneo ? [['Torna al tabellone', tabellone]] : [['Ricomincia', () => inizia()], ['Cambia giocatori', cambia], ['Menu', demo2]])); }
function riprendi() { if (sfida.rete) rete.send({ t: 'pausa', on: false }); modo = 'gioca'; $('pannello').hidden = true; B.classList.remove('pausa'); scena.regia.pausa = false; musica('partita'); document.activeElement?.blur?.(); }

// ---------- torneo ----------
const incorso = () => T && (T.stato === 'gioca' || T.stato === 'perso');
function apriTorneo() { accendi(); if (incorso()) tabellone(); else apriScelte('torneo'); }
const nuovoT = () => { T = nuovoTorneo(st.io, st.liv); salvaT(); tabellone(); };
function finitaT(S) {
  const turno = T.turno, v = S.vince === 0, a = amico(S.p[S.vince].id); risultato(T, S.gol);
  if (T.stato === 'vinto') coppe[T.io] = (coppe[T.io] || 0) + 1;
  salvaT();
  const punti = `${amico(S.p[0].id).nome} ${S.gol[0]}–${S.gol[1]} ${amico(S.p[1].id).nome}${S.aipunti ? ', per possesso' : S.golden ? ', al golden gol' : ''}. «${a.frase}»`;
  if (T.stato === 'vinto') return pannello('Campione!', punti, T.io, 'gioia', ['Alza la coppa', tabellone, 'primario']);
  if (v) return pannello(turno === 2 ? 'Sei in finale!' : 'Passi il turno!', punti, a.id, 'gioia', ['Tabellone', tabellone, 'primario']);
  pannello('Sconfitta', punti, a.id, 'gioia', ...(T.ripescaggio ? [['Usa il ripescaggio', giocaTorneo, 'primario'], ['Lascia il torneo', esci]] : [['Vedi com\'è finita', esci, 'primario']]));
}
const esci = () => { eliminato(T); salvaT(); tabellone(); };
function giocaTorneo() { if (T.stato === 'perso') { ripesca(T); salvaT(); } inizia(null, { ...prossima(T), torneo: true }); }
function tabellone() {
  modo = 'torneo'; clearTimeout(timer); $('pannello').hidden = $('cut').hidden = $('avviso').hidden = true; if (scena?.regia) scena.regia.pausa = true;
  vista('torneo');
  const riga = (id, m, k) => { const w = vince(m), c = [id === T.io && 'io', w && w !== id && 'perde', w === id && 'vince'].filter(Boolean).join(' ');
    return `<div class="${c}">${id ? `<canvas width="80" height="80" data-f="${id}" data-u="${w && w !== id ? 'stun' : 'ok'}"></canvas><b>${amico(id).nome.replace(/^(Sergente|Socio) |^Il (?=Pav)/, '')}</b>` : '<b class="vuoto">?</b>'}<i>${m.g ? m.g[k] : ''}</i></div>`; };
  $('griglia').innerHTML = T.partite.map((P, t) => P.map((m, i) => `<div class="cella t${t} n${i}${incorso() && t === T.turno && !i ? ' ora' : ''}"><div class="match" aria-label="${TURNI[t]}">${riga(m.a, m, 0)}${riga(m.b, m, 1)}</div></div>`).join('')).join('');
  document.querySelectorAll('#griglia canvas').forEach(c => ritratto(c, c.dataset.f, c.dataset.u));
  const v = $('t-volti'), volti = (...l) => { v.className = l.length > 1 ? 'due' : 'uno'; v.innerHTML = l.map(() => '<canvas width="320" height="320"></canvas>').join('<strong>VS</strong>'); [...v.querySelectorAll('canvas')].forEach((c, i) => ritratto(c, ...l[i])); };
  const btn = (...l) => { $('t-btn').replaceChildren(...l.map(([t, f, c]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = c || 'secondario'; b.onclick = f; return b; })); $('t-btn').firstChild.focus({ preventScroll: true }); };
  const nuovo = ['Nuovo torneo', () => apriScelte('torneo'), 'primario'], menu = ['Menu', demo2];
  $('festa').innerHTML = '';
  if (incorso()) {
    const p = prossima(T), perso = T.stato === 'perso'; volti([p.io, 'ok'], [p.lui, 'calcio']);
    $('t-titolo').textContent = TURNI[T.turno]; $('t-testo').textContent = `${amico(p.io).nome} contro ${amico(p.lui).nome}. ${perso ? 'Hai perso, ma puoi rigiocarla.' : T.ripescaggio ? 'Hai ancora il ripescaggio.' : 'Ripescaggio già usato.'}`;
    let sicuro = 0; btn([perso ? 'Usa il ripescaggio' : 'Gioca', giocaTorneo, 'primario'], menu, ['Lascia', e => { if (sicuro++) esci(); else e.target.textContent = 'Sicuro?'; }]);
  } else {
    const c = amico(T.campione), io = T.stato === 'vinto'; volti([c.id, 'gioia']); v.insertAdjacentHTML('beforeend', COPPA);
    $('t-titolo').textContent = io ? 'Campione!' : `Vince ${c.nome}`; $('t-testo').textContent = io ? `${c.nome} alza la coppa. «${c.frase}»` : `${amico(T.io).nome} si è fermato qui: ${TURNI[T.uscito].toLowerCase()}. «${c.frase}»`;
    if (io) { suona({ e: 'gol' }); suona({ e: 'golden' }); if (!calmo) $('festa').innerHTML = Array.from({ length: 46 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#ff5a3c', '#ffd23f', '#1f8fe0', '#fff', '#2fb7a6'][i % 5]};animation-delay:${(Math.random() * 3).toFixed(2)}s;animation-duration:${(2.6 + Math.random() * 2).toFixed(2)}s"></i>`).join(''); }
    btn(nuovo, menu);
  }
}
document.querySelectorAll('.vai-torneo').forEach(b => { b.onclick = apriTorneo; });

// ---------- online: sfida con link ----------
let rete = null, L = null; // sessione e stato della lobby: io (0 ospita, 1 entra), ids, pronti
function chiudiRete() { if (rete) { const n = rete; rete = null; n.onClose = n.onMessage = () => {}; n.send({ t: 'esco' }); setTimeout(() => n.close(), 250); } }
function apriLobby(codice) {
  accendi(); chiudiRete(); clearTimeout(timer);
  const n = rete = new NetSession(); L = { io: codice ? 1 : 0, lui: null, pronto: [false, false], errore: '', partita: 0 };
  n.onMessage = m => { if (n === rete) messaggio(m); }; n.onClose = perche => { if (n === rete) caduta(perche); };
  schermoLobby();
  if (window.claude) { L.errore = 'Qui le partite online sono bloccate. Funzionano dal sito del gioco, una volta pubblicato.'; n.status = 'closed'; return lobby(); }
  (codice ? n.join(codice) : n.host_()).catch(() => n.fail('Errore di collegamento'));
}
function schermoLobby() {
  modo = 'lobby'; $('pannello').hidden = $('cut').hidden = $('avviso').hidden = true; if (scena?.regia) scena.regia.pausa = true; azzera();
  vista('lobby'); lobby();
}
const collegati = () => rete?.status === 'connected' && L.lui;
function lobby() {
  if (modo !== 'lobby') return;
  const v = $('l-volti'), c = v.querySelectorAll('canvas'); ritratto(c[0], st.io); c[1].style.visibility = L.lui ? '' : 'hidden'; if (L.lui) ritratto(c[1], L.lui, 'calcio');
  v.classList.toggle('attesa', !L.lui);
  document.querySelectorAll('#l-rosa button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.id === st.io); b.disabled = L.pronto[L.io]; });
  const stanza = rete?.status === 'waiting', [t, p] = L.errore ? ['Collegamento non riuscito', L.errore]
    : collegati() ? L.pronto[L.io] ? ['Pronto!', `Aspetto che ${amico(L.lui).nome} sia pronto.`] : [`${amico(st.io).nome} contro ${amico(L.lui).nome}`, L.pronto[1 - L.io] ? 'Il tuo amico è pronto. Tocca a te!' : 'Scegli il giocatore e premi Pronto.']
    : stanza ? ['Invita un amico', 'Mandagli il link e tieni aperta questa pagina. Appena entra, scegliete i giocatori e si parte.'] : ['Un attimo...', L.io ? 'Mi collego al tuo amico.' : 'Preparo la stanza.'];
  $('l-titolo').textContent = t; $('l-testo').textContent = p; $('l-link').hidden = !stanza || !!L.errore; if (stanza) $('l-url').value = shareLink(rete.code);
  const k = [t, stanza, L.errore, collegati(), L.pronto[L.io], st.campo].join(); if (lobby.k === k) return; lobby.k = k;
  const l = L.errore ? [['Riprova', () => apriLobby(L.io ? rete?.code || L.codice : null), 'primario'], ['Menu', demo2]] : collegati() ? [L.pronto[L.io] ? ['Cambio idea', () => pronto(false), 'secondario'] : ['Pronto', () => pronto(true), 'primario'], ...(L.io ? [] : [['Campo: ' + NOMECAMPO(st.campo), () => { const l = [...CAMPI.map(c => c.id), 'caso']; st.campo = l[(l.indexOf(st.campo) + 1) % l.length]; ricorda(); lobby(); }]]), ['Esci', demo2]] : [['Annulla', demo2]];
  $('l-btn').replaceChildren(...l.map(([t, f, c]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = c || 'secondario'; b.onclick = f; return b; }));
}
function scegliOnline(id) { st.io = id; ricorda(); rete?.send({ t: 'scelta', id }); lobby(); }
function pronto(si) { accendi(); L.pronto[L.io] = si; rete.send({ t: 'pronto', si }); lobby(); parti(); }
function parti() { // il via lo dà chi ospita, quando sono pronti tutti e due
  if (L.io || !L.pronto[0] || !L.pronto[1] || !rete) return;
  const m = { t: 'via', ids: [st.io, L.lui], seme: seme(), campo: risolvi(st.campo), ritardo: rete.suggestDelay(), n: L.partita + 1 }; rete.send(m); via1(m);
}
function via1(m) {
  L.partita = m.n; L.pronto = [false, false]; L.impronte = {}; rete.resetLockstep(m.ritardo, m.n); let fermo = 0;
  const n = rete, controlla = (f, h) => { const a = L.impronte[f]; if (a === undefined) L.impronte[f] = h; else { delete L.impronte[f]; if (a !== h) n.fail('I due giochi si sono sfasati'); } };
  L.controlla = controlla;
  inizia(null, { io: m.ids[0], lui: m.ids[1], seme: m.seme, campo: campo(m.campo).id, rete: { io: L.io,
    batti() { n.pushLocal(impacca(leggi())); if (n.ready()) fermo = 0; else if (++fermo === 45) avviso('Aspetto il tuo amico...', 1500); },
    pronti() { if (n !== rete || n.next >= n.gen - n.delay) return null; const c = n.ready(); return c && c.map(spacca); },
    fatto(S) { n.advance(); if (n.next % 120 === 0) { const h = impronta(S); n.send({ t: 'imp', n: m.n, f: n.next, h }); controlla(n.next, h); } } } });
}
function messaggio(m) {
  if (m.t === 'hello') { if (m.v !== VERSIONE) return rete.fail('Uno dei due ha una versione vecchia del gioco: ricaricate la pagina'); rete.send({ t: 'scelta', id: st.io }); }
  if (m.t === 'scelta' && amico(m.id)) { L.lui = m.id; lobby(); }
  if (m.t === 'pronto') { L.pronto[1 - L.io] = !!m.si; lobby(); if (modo === 'fine') attesaR(); parti(); }
  if (m.t === 'via' && L.io === 1 && amico(m.ids?.[0]) && amico(m.ids?.[1])) via1(m);
  if (m.t === 'imp' && m.n === L.partita) L.controlla?.(m.f, m.h);
  if (m.t === 'pausa' && (modo === 'gioca' || modo === 'pausa')) { if (m.on) fermaR(`${amico(L.lui).nome} ha messo in pausa`); else { modo = 'gioca'; $('pannello').hidden = true; B.classList.remove('pausa'); scena.regia.pausa = false; musica('partita'); } }
  if (m.t === 'lobby' && (modo === 'fine' || modo === 'pausa' || modo === 'gioca')) { L.pronto = [false, false]; schermoLobby(); }
  if (m.t === 'esco') rete.fail('Il tuo amico è uscito');
}
function caduta(perche) {
  L.errore = perche; L.codice = rete?.code; L.lui = null; if (modo === 'lobby') return lobby();
  if (modo === 'menu') return; clearTimeout(timer); modo = 'fine'; azzera(); scena.regia.pausa = true; $('cut').hidden = true; piano();
  pannello('Partita interrotta', perche + '.', st.io, 'stun', ['Menu', demo2, 'primario']);
}
function fermaR(titolo) {
  modo = 'pausa'; azzera(); scena.regia.pausa = true; B.classList.add('pausa'); piano();
  pannello(titolo, 'La partita è ferma per tutti e due.', scena.S.p[mio()].id, 'sonno', ['Riprendi', riprendi, 'primario'], ['Esci', demo2]);
}
function pausaR() { rete.send({ t: 'pausa', on: true }); fermaR('In pausa'); }
function finitaR(S) {
  const v = S.vince === mio(), a = amico(S.p[S.vince].id); $('ping').textContent = '';
  pannello(v ? 'Hai vinto!' : 'Hai perso', `${amico(S.p[0].id).nome} ${S.gol[0]}–${S.gol[1]} ${amico(S.p[1].id).nome}${S.aipunti ? ', per possesso' : S.golden ? ', al golden gol' : ''}. «${a.frase}»`, a.id, 'gioia',
    ['Rivincita', () => { L.pronto[L.io] = true; rete.send({ t: 'pronto', si: true }); attesaR(); parti(); }, 'primario'], ['Cambia giocatore', () => { rete.send({ t: 'lobby' }); L.pronto = [false, false]; schermoLobby(); }], ['Esci', demo2]);
  attesaR();
}
function attesaR() { const b = $('p-btn').firstChild; if (!b || !sfida.rete) return; if (L.pronto[L.io]) { b.textContent = 'Aspetto l\'amico...'; b.disabled = true; } else if (L.pronto[1 - L.io]) b.textContent = 'Accetta la rivincita'; }
setInterval(() => { if (!rete) return; rete.keepAlive(); if (modo === 'lobby') lobby(); else if (modo === 'gioca' && sfida.rete) $('ping').textContent = `${Math.round(rete.rtt)} ms`; }, 400);
$('l-copia').onclick = async () => { const b = $('l-copia'); try { await navigator.clipboard.writeText($('l-url').value); b.textContent = 'Copiato!'; } catch { $('l-url').select(); b.textContent = 'Copialo da qui'; } setTimeout(() => { b.textContent = 'Copia link'; }, 1800); };
if (navigator.share) $('l-invia').onclick = () => navigator.share({ title: 'WatchOut Bro Soccer', text: 'Ti sfido a WatchOut Bro Soccer!', url: $('l-url').value }).catch(() => {}); else $('l-invia').hidden = true;
document.querySelectorAll('.vai-online').forEach(b => { b.onclick = () => apriLobby(); });
const invito = () => { const m = location.hash.match(/^#BRO-([A-Z0-9]{4})$/i); if (!m) return false; history.replaceState(null, '', location.pathname + location.search); apriLobby(cleanCode(m[1])); return true; };
addEventListener('hashchange', () => { if (scena) invito(); });
addEventListener('pagehide', () => rete?.send({ t: 'esco' }));

// ---------- menu principale, scelte, opzioni ----------
function apriScelte(p) {
  accendi(); per = p; if (p === 'torneo') chi = 'io'; modo = 'scelte'; clearTimeout(timer); if (scena?.regia) scena.regia.pausa = true;
  $('opzioni').hidden = true; vista('scelte'); aggiorna(); $('via').focus({ preventScroll: true });
}
const opzioni = si => { $('opzioni').hidden = !si; if (si) $('chiudi-opz').focus({ preventScroll: true }); else if (modo === 'menu') $('apri-opz').focus({ preventScroll: true }); };
$('gioca').onclick = () => apriScelte('partita');
$('via').onclick = () => per === 'torneo' ? nuovoT() : inizia();
$('indietro').onclick = () => demo();
$('apri-opz').onclick = () => opzioni(true); $('chiudi-opz').onclick = () => opzioni(false);
$('btn-pausa').onclick = () => modo === 'gioca' && pausa();
$('muto').onclick = () => { st.muto = !st.muto; aggiorna(); };
$('musica').onclick = () => { st.musica = !st.musica; aggiorna(); };
$('vibra').onclick = () => { st.vibra = !st.vibra; aggiorna(); if (st.vibra) { try { if (B.classList.contains('touch')) navigator.vibrate?.(60); } catch {} vibraPad(150, .6); } };
// ---------- schermo intero ----------
// Telefono: a ogni tocco, se non siamo a schermo intero, lo chiediamo e blocchiamo l'orizzontale (dove il browser lo permette:
// su iPhone no: il CSS ruota la pagina e la guida spiega come aprire il gioco dalla schermata Home, unico modo per togliere le barre). Computer: non serve, la pagina riempie già la finestra; resta il pulsante nelle opzioni.
const iphone = /iPhone|iPod/.test(navigator.userAgent), daHome = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
const guida = si => { $('guida').hidden = !si; };
$('chiudi-guida').onclick = () => guida(false);
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
async function intero() {
  const d = document.documentElement, chiedi = d.requestFullscreen?.bind(d) || d.webkitRequestFullscreen?.bind(d);
  if (iphone || fsEl() || !chiedi) return;
  try { await chiedi({ navigationUI: 'hide' }); } catch { return; }
  try { await screen.orientation?.lock?.('landscape'); } catch {}
}
addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') intero(); }, true);
const cambiaFs = () => { $('intero').textContent = fsEl() ? 'Esci da schermo intero' : 'Schermo intero'; if (!fsEl() && modo === 'gioca' && !sfida.rete) pausa(); };
document.addEventListener('fullscreenchange', cambiaFs); document.addEventListener('webkitfullscreenchange', cambiaFs);
$('intero').onclick = async () => { if (iphone) { opzioni(false); guida(true); } else if (fsEl()) { try { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch {} } else intero(); };
if (iphone ? daHome : !document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen) $('intero').hidden = true;

aggiorna();
const px = Math.min(2, Math.max(1, Math.max($('campo').clientWidth, Math.min(innerWidth, innerHeight * 2)) * (devicePixelRatio || 1) / 1200));
const gioco = new Phaser.Game({ type: Phaser.AUTO, parent: 'campo', width: Math.round(1200 * px), height: Math.round(600 * px), backgroundColor: '#1fa5d8', banner: false, audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false }, scale: { mode: Phaser.Scale.NONE }, scene: [Scena] });
if (import.meta.env?.DEV || location.hash === '#prova') window.gioco = gioco;
gioco.events.once('pronta', s => {
  const hot = window.claude?.hot; scena = s; B.classList.remove('carica'); giraPad();
  hot?.snapshot?.(() => ({ st, T, sfida, tab: modo === 'torneo', S: modo === 'gioca' || modo === 'pausa' ? scena.S : null }));
  const via = d => { if (d?.st) { st = d.st; aggiorna(); } if (d?.T) T = d.T; if (d?.S) { inizia(d.S, d.sfida); pausa(); } else { demo(); if (invito()) return; if (iphone && !daHome) guida(true); if (d?.tab && T) tabellone(); } };
  hot?.ready ? hot.ready(via) : via(hot?.data);
});
