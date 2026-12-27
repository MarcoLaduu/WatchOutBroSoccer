// Stato condiviso fra le schermate, e quello che si ricorda sul dispositivo.
import { campo } from './grafica/campi.js';
import { amico } from './regole/partita.js';

export const LIV = { facile: 'Facile', normale: 'Normale', difficile: 'Difficile' };
export const stato = {
  scelte: { io: 'bro', lui: 'mc', liv: 'facile', campo: 'mare', muto: false, musica: true, vibra: true }, // giocatori, livello, campo e opzioni
  chi: 'io',       // per chi si sta scegliendo: 'io' o 'lui'
  per: 'partita',  // a cosa serve la scelta: 'partita' o 'torneo'
  modo: 'menu',    // schermata: menu, scelte, gioca, pausa, fine, torneo, lobby
  scena: undefined, timer: undefined, // scena Phaser, attesa in corso
  sfida: null,     // partita in corso
  torneo: null, coppe: {}, // torneo in corso, coppe vinte
  rete: null, lobby: null, // online: sessione e stato della lobby (io: 0 ospita, 1 entra; lui, pronto)
};
try { const v = JSON.parse(localStorage.getItem('testoni')); if (v && amico(v.io) && amico(v.lui) && LIV[v.liv]) stato.scelte = { ...stato.scelte, ...v }; if (stato.scelte.campo !== 'caso') stato.scelte.campo = campo(stato.scelte.campo).id; } catch {}
try { stato.torneo = JSON.parse(localStorage.getItem('testoni-torneo')); if (!stato.torneo?.partite || !amico(stato.torneo.io)) stato.torneo = null; } catch { stato.torneo = null; }
try { stato.coppe = JSON.parse(localStorage.getItem('testoni-coppe')) || {}; } catch {}
export const salvaT = () => { try { localStorage.setItem('testoni-torneo', JSON.stringify(stato.torneo)); localStorage.setItem('testoni-coppe', JSON.stringify(stato.coppe)); } catch {} };
export const ricorda = () => { try { localStorage.setItem('testoni', JSON.stringify(stato.scelte)); } catch {} };
