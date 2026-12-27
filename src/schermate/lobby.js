// Sfida un amico: inviti, lobby e partita online. Il collegamento è in rete/net.js.
import { accendi, musica } from '../audio/suoni.js';
import { azzera, leggi } from '../comandi/comandi.js';
import { CAMPI, risolvi, campo } from '../grafica/campi.js';
import { amico, impronta } from '../regole/partita.js';
import { NetSession, cleanCode, shareLink, impacca, spacca, VERSIONE } from '../rete/net.js';
import { $, CASELLE, ritratto, vista, avviso, B, piano, pannello } from './comune.js';
import { seme, inizia, mio, riprendi } from './gioco.js';
import { iphone, daHome } from './intero.js';
import { demo2 } from './menu.js';
import { NOMECAMPO } from './scelta.js';
import { stato, ricorda } from '../stato.js';

$('l-rosa').innerHTML = CASELLE;
document.querySelectorAll('#l-rosa button').forEach(b => { ritratto(b.firstChild, b.dataset.id); b.onclick = () => scegliOnline(b.dataset.id); });

export function chiudiRete() { if (stato.rete) { const n = stato.rete; stato.rete = null; n.onClose = n.onMessage = () => {}; n.send({ t: 'esco' }); setTimeout(() => n.close(), 250); } }
function apriLobby(codice) {
  accendi(); chiudiRete(); clearTimeout(stato.timer);
  const n = stato.rete = new NetSession(); stato.lobby = { io: codice ? 1 : 0, lui: null, pronto: [false, false], errore: '', partita: 0 };
  n.onMessage = m => { if (n === stato.rete) messaggio(m); }; n.onClose = perche => { if (n === stato.rete) caduta(perche); };
  schermoLobby();
  if (window.claude) { stato.lobby.errore = 'Qui le partite online sono bloccate. Funzionano dal sito del gioco, una volta pubblicato.'; n.status = 'closed'; return lobby(); }
  (codice ? n.join(codice) : n.host_()).catch(() => n.fail('Errore di collegamento'));
}
// Senza collegarsi: 'codice' per scrivere o incollare un invito, 'invito' per il link aperto da Safari su iPhone.
// iOS apre i link sempre in Safari, mai nell'app sulla schermata Home: lì si entra con il codice. La stanza accetta un solo ospite, quindi prima si sceglie dove giocare.
function lobbyFerma(passo, codice = '') {
  chiudiRete(); clearTimeout(stato.timer); stato.lobby = { io: 1, lui: null, pronto: [false, false], errore: '', partita: 0, passo, codice }; $('l-cod').value = ''; schermoLobby();
}
function entra(testo) {
  const c = cleanCode(testo); if (c.length === 4) return apriLobby(c);
  stato.lobby.nota = 'Il codice ha 4 caratteri, per esempio K7QP. Lo trovi nel messaggio del tuo amico.'; lobby();
}
function schermoLobby() {
  stato.modo = 'lobby'; $('pannello').hidden = $('cut').hidden = $('avviso').hidden = true; if (stato.scena?.regia) stato.scena.regia.pausa = true; azzera();
  vista('lobby'); lobby();
}
const collegati = () => stato.rete?.status === 'connected' && stato.lobby.lui;
function lobby() {
  if (stato.modo !== 'lobby') return;
  const v = $('l-volti'), c = v.querySelectorAll('canvas'); ritratto(c[0], stato.scelte.io); c[1].style.visibility = stato.lobby.lui ? '' : 'hidden'; if (stato.lobby.lui) ritratto(c[1], stato.lobby.lui, 'calcio');
  v.classList.toggle('attesa', !stato.lobby.lui);
  document.querySelectorAll('#l-rosa button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.id === stato.scelte.io); b.disabled = stato.lobby.pronto[stato.lobby.io]; });
  const stanza = stato.rete?.status === 'waiting', [t, p] = stato.lobby.passo === 'codice' ? ['Entra in una sfida', stato.lobby.nota || 'Scrivi il codice del tuo amico, oppure copia il suo messaggio e tocca Incolla invito.']
    : stato.lobby.passo === 'invito' ? ['Dove vuoi giocare?', 'Nell\'app a schermo intero: copia il codice, apri l\'icona del gioco, poi Sfida un amico e Ho un invito.']
    : stato.lobby.errore ? ['Collegamento non riuscito', stato.lobby.errore]
    : collegati() ? stato.lobby.pronto[stato.lobby.io] ? ['Pronto!', `Aspetto che ${amico(stato.lobby.lui).nome} sia pronto.`] : [`${amico(stato.scelte.io).nome} contro ${amico(stato.lobby.lui).nome}`, stato.lobby.pronto[1 - stato.lobby.io] ? 'Il tuo amico è pronto. Tocca a te!' : 'Scegli il giocatore e premi Pronto.']
    : stanza ? [`Codice: ${stato.rete.code}`, 'Manda il link o il codice al tuo amico e tieni aperta questa pagina. Appena entra, si parte.'] : ['Un attimo...', stato.lobby.io ? 'Mi collego al tuo amico.' : 'Preparo la stanza.'];
  $('l-titolo').textContent = t; $('l-testo').textContent = p; $('l-link').hidden = stato.lobby.passo !== 'invito' && (!stanza || !!stato.lobby.errore); $('l-codice').hidden = stato.lobby.passo !== 'codice';
  $('l-url').value = stato.lobby.passo === 'invito' ? 'BRO-' + stato.lobby.codice : stanza ? shareLink(stato.rete.code) : ''; $('l-invia').hidden = !navigator.share || stato.lobby.passo === 'invito'; if (!copiato) $('l-copia').textContent = etichetta();
  const k = [t, stato.lobby.passo, stato.lobby.codice, stanza, stato.lobby.errore, collegati(), stato.lobby.pronto[stato.lobby.io], stato.scelte.campo].join(); if (lobby.k === k) return; lobby.k = k;
  const l = stato.lobby.passo === 'codice' ? [['Indietro', () => apriLobby()]] : stato.lobby.passo === 'invito' ? [['Gioca qui in Safari', () => apriLobby(stato.lobby.codice), 'primario'], ['Menu', demo2]]
    : stato.lobby.errore ? [['Riprova', () => apriLobby(stato.lobby.io ? stato.rete?.code || stato.lobby.codice : null), 'primario'], ...(stato.lobby.io ? [['Cambia codice', () => lobbyFerma('codice')]] : []), ['Menu', demo2]] : collegati() ? [stato.lobby.pronto[stato.lobby.io] ? ['Cambio idea', () => pronto(false), 'secondario'] : ['Pronto', () => pronto(true), 'primario'], ...(stato.lobby.io ? [] : [['Campo: ' + NOMECAMPO(stato.scelte.campo), () => { const l = [...CAMPI.map(c => c.id), 'caso']; stato.scelte.campo = l[(l.indexOf(stato.scelte.campo) + 1) % l.length]; ricorda(); lobby(); }]]), ['Esci', demo2]] : [...(stanza ? [['Ho un invito', () => lobbyFerma('codice')]] : []), ['Annulla', demo2]];
  $('l-btn').replaceChildren(...l.map(([t, f, c]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = c || 'secondario'; b.onclick = f; return b; }));
}
function scegliOnline(id) { stato.scelte.io = id; ricorda(); stato.rete?.send({ t: 'scelta', id }); lobby(); }
function pronto(si) { accendi(); stato.lobby.pronto[stato.lobby.io] = si; stato.rete.send({ t: 'pronto', si }); lobby(); parti(); }
function parti() { // il via lo dà chi ospita, quando sono pronti tutti e due
  if (stato.lobby.io || !stato.lobby.pronto[0] || !stato.lobby.pronto[1] || !stato.rete) return;
  const m = { t: 'via', ids: [stato.scelte.io, stato.lobby.lui], seme: seme(), campo: risolvi(stato.scelte.campo), ritardo: stato.rete.suggestDelay(), n: stato.lobby.partita + 1 }; stato.rete.send(m); via1(m);
}
function via1(m) {
  stato.lobby.partita = m.n; stato.lobby.pronto = [false, false]; stato.lobby.impronte = {}; stato.rete.resetLockstep(m.ritardo, m.n); let fermo = 0;
  const n = stato.rete, controlla = (f, h) => { const a = stato.lobby.impronte[f]; if (a === undefined) stato.lobby.impronte[f] = h; else { delete stato.lobby.impronte[f]; if (a !== h) n.fail('I due giochi si sono sfasati'); } };
  stato.lobby.controlla = controlla;
  inizia(null, { io: m.ids[0], lui: m.ids[1], seme: m.seme, campo: campo(m.campo).id, rete: { io: stato.lobby.io,
    batti() { n.pushLocal(impacca(leggi())); if (n.ready()) fermo = 0; else if (++fermo === 45) avviso('Aspetto il tuo amico...', 1500); },
    pronti() { if (n !== stato.rete || n.next >= n.gen - n.delay) return null; const c = n.ready(); return c && c.map(spacca); },
    fatto(S) { n.advance(); if (n.next % 120 === 0) { const h = impronta(S); n.send({ t: 'imp', n: m.n, f: n.next, h }); controlla(n.next, h); } } } });
}
function messaggio(m) {
  if (m.t === 'hello') { if (m.v !== VERSIONE) return stato.rete.fail('Uno dei due ha una versione vecchia del gioco: ricaricate la pagina'); stato.rete.send({ t: 'scelta', id: stato.scelte.io }); }
  if (m.t === 'scelta' && amico(m.id)) { stato.lobby.lui = m.id; lobby(); }
  if (m.t === 'pronto') { stato.lobby.pronto[1 - stato.lobby.io] = !!m.si; lobby(); if (stato.modo === 'fine') attesaR(); parti(); }
  if (m.t === 'via' && stato.lobby.io === 1 && amico(m.ids?.[0]) && amico(m.ids?.[1])) via1(m);
  if (m.t === 'imp' && m.n === stato.lobby.partita) stato.lobby.controlla?.(m.f, m.h);
  if (m.t === 'pausa' && (stato.modo === 'gioca' || stato.modo === 'pausa')) { if (m.on) fermaR(`${amico(stato.lobby.lui).nome} ha messo in pausa`); else { stato.modo = 'gioca'; $('pannello').hidden = true; B.classList.remove('pausa'); stato.scena.regia.pausa = false; musica('partita'); } }
  if (m.t === 'lobby' && (stato.modo === 'fine' || stato.modo === 'pausa' || stato.modo === 'gioca')) { stato.lobby.pronto = [false, false]; schermoLobby(); }
  if (m.t === 'esco') stato.rete.fail('Il tuo amico è uscito');
}
function caduta(perche) {
  stato.lobby.errore = perche; stato.lobby.codice = stato.rete?.code; stato.lobby.lui = null; if (stato.modo === 'lobby') return lobby();
  if (stato.modo === 'menu') return; clearTimeout(stato.timer); stato.modo = 'fine'; azzera(); stato.scena.regia.pausa = true; $('cut').hidden = true; piano();
  pannello('Partita interrotta', perche + '.', stato.scelte.io, 'stun', ['Menu', demo2, 'primario']);
}
function fermaR(titolo) {
  stato.modo = 'pausa'; azzera(); stato.scena.regia.pausa = true; B.classList.add('pausa'); piano();
  pannello(titolo, 'La partita è ferma per tutti e due.', stato.scena.S.p[mio()].id, 'sonno', ['Riprendi', riprendi, 'primario'], ['Esci', demo2]);
}
export function pausaR() { stato.rete.send({ t: 'pausa', on: true }); fermaR('In pausa'); }
export function finitaR(S) {
  const v = S.vince === mio(), a = amico(S.p[S.vince].id); $('ping').textContent = '';
  pannello(v ? 'Hai vinto!' : 'Hai perso', `${amico(S.p[0].id).nome} ${S.gol[0]}–${S.gol[1]} ${amico(S.p[1].id).nome}${S.aipunti ? ', per possesso' : S.golden ? ', al golden gol' : ''}. «${a.frase}»`, a.id, 'gioia',
    ['Rivincita', () => { stato.lobby.pronto[stato.lobby.io] = true; stato.rete.send({ t: 'pronto', si: true }); attesaR(); parti(); }, 'primario'], ['Cambia giocatore', () => { stato.rete.send({ t: 'lobby' }); stato.lobby.pronto = [false, false]; schermoLobby(); }], ['Esci', demo2]);
  attesaR();
}
function attesaR() { const b = $('p-btn').firstChild; if (!b || !stato.sfida.rete) return; if (stato.lobby.pronto[stato.lobby.io]) { b.textContent = 'Aspetto l\'amico...'; b.disabled = true; } else if (stato.lobby.pronto[1 - stato.lobby.io]) b.textContent = 'Accetta la rivincita'; }
setInterval(() => { if (!stato.rete) return; stato.rete.keepAlive(); if (stato.modo === 'lobby') lobby(); else if (stato.modo === 'gioca' && stato.sfida.rete) $('ping').textContent = `${Math.round(stato.rete.rtt)} ms`; }, 400);
let copiato = 0; const etichetta = () => stato.lobby?.passo === 'invito' ? 'Copia codice' : 'Copia link';
$('l-copia').onclick = async () => { const b = $('l-copia'); clearTimeout(copiato); copiato = setTimeout(() => { copiato = 0; b.textContent = etichetta(); }, 1800); try { await navigator.clipboard.writeText($('l-url').value); b.textContent = 'Copiato!'; } catch { $('l-url').select(); b.textContent = 'Copialo da qui'; } };
$('l-codice').onsubmit = e => { e.preventDefault(); entra($('l-cod').value); };
if (navigator.clipboard?.readText) $('l-incolla').onclick = async () => { let s = ''; try { s = await navigator.clipboard.readText(); } catch {} if (stato.lobby?.passo !== 'codice') return; if (s) entra(s); else { stato.lobby.nota = 'Non riesco a leggere gli appunti: scrivi il codice nella casella.'; lobby(); } }; else $('l-incolla').hidden = true;
if (navigator.share) $('l-invia').onclick = () => navigator.share({ title: 'WatchOut Bro Soccer', text: `Ti sfido a WatchOut Bro Soccer! Codice: BRO-${stato.rete?.code}`, url: $('l-url').value }).catch(() => {});
document.querySelectorAll('.vai-online').forEach(b => { b.onclick = () => apriLobby(); });
export const invito = () => { const m = location.hash.match(/^#BRO-([A-Z0-9]{4})$/i); if (!m) return false; history.replaceState(null, '', location.pathname + location.search); const c = cleanCode(m[1]); if (iphone && !daHome) lobbyFerma('invito', c); else apriLobby(c); return true; };
addEventListener('hashchange', () => { if (stato.scena) invito(); });
addEventListener('pagehide', () => stato.rete?.send({ t: 'esco' }));
