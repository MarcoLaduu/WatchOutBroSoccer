// Avvio: carica stile e schermate, poi fa partire Phaser.
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import './stile/index.css';
import Phaser from 'phaser';
import { giraPad } from './comandi/comandi.js';
import Scena from './grafica/scena.js';
import { $, B } from './schermate/comune.js';
import { inizia, pausa } from './schermate/gioco.js';
import { iphone, daHome, guida } from './schermate/intero.js';
import { invito } from './schermate/lobby.js';
import { demo } from './schermate/menu.js';
import { aggiorna } from './schermate/scelta.js';
import { tabellone } from './schermate/tabellone.js';
import { stato } from './stato.js';

aggiorna();
const px = Math.min(2, Math.max(1, Math.max($('campo').clientWidth, Math.min(innerWidth, innerHeight * 2)) * (devicePixelRatio || 1) / 1200));
const gioco = new Phaser.Game({ type: Phaser.AUTO, parent: 'campo', width: Math.round(1200 * px), height: Math.round(600 * px), backgroundColor: '#1fa5d8', banner: false, audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false }, scale: { mode: Phaser.Scale.NONE }, scene: [Scena] });
if (import.meta.env?.DEV || location.hash === '#prova') window.gioco = gioco;
gioco.events.once('pronta', s => {
  const hot = window.claude?.hot; stato.scena = s; B.classList.remove('carica'); giraPad();
  hot?.snapshot?.(() => ({ st: stato.scelte, T: stato.torneo, sfida: stato.sfida, tab: stato.modo === 'torneo', S: stato.modo === 'gioca' || stato.modo === 'pausa' ? stato.scena.S : null }));
  const via = d => { if (d?.st) { stato.scelte = d.st; aggiorna(); } if (d?.T) stato.torneo = d.T; if (d?.S) { inizia(d.S, d.sfida); pausa(); } else { demo(); if (invito()) return; if (iphone && !daHome) guida(true); if (d?.tab && stato.torneo) tabellone(); } };
  hot?.ready ? hot.ready(via) : via(hot?.data);
});
