// Controller: muove il giocatore in partita e il cursore nei menu.
// Azioni come da tastiera: l, r, j (salto), k (calcio), s (speciale); pausa a parte.
const TASTI = { 0: 'j', 2: 'k', 1: 'k', 3: 's', 14: 'l', 15: 'r', 12: 'j' }; // A salto, X o B calcio, Y speciale, croce
const SCATTO = [4, 5, 6, 7], PAUSA = [8, 9], ZONA = .35;
let prima = {}, usato = null, rip = 0;

const stato = g => { // una levetta non torna mai a zero esatto: sotto ZONA si ignora
  const b = i => !!g.buttons[i]?.pressed, x = g.axes[0] || 0, y = g.axes[1] || 0, s = {};
  for (const i in TASTI) if (b(i)) s[TASTI[i]] = true;
  if (x < -ZONA) s.l = true; if (x > ZONA) s.r = true;
  s.dash = SCATTO.some(b); s.pausa = PAUSA.some(b); s.ok = b(0); s.no = b(1);
  s.su = b(12) || y < -.6; s.giu = b(13) || y > .6; s.sx = !!s.l; s.dx = !!s.r;
  return s;
};
export const attivo = () => usato !== null;
export const vibraPad = (ms, forte) => { try { navigator.getGamepads()[usato]?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: forte, weakMagnitude: Math.min(1, forte + .2) })?.catch?.(() => {}); } catch {} };

// da chiamare a ogni fotogramma. a: { gioca(), premi(c), lascia(c), scatto(dir), pausa(), indietro(), primo(), perso() }
export function leggiPad(a) {
  let lista; try { lista = [...navigator.getGamepads?.() || []].filter(g => g?.connected); } catch { return; }
  if (usato !== null && !lista.some(g => g.index === usato)) { usato = null; for (const c of 'lrjks') if (prima[c]) a.lascia(c); prima = {}; a.perso(); return; }
  // vale il controller toccato per ultimo
  const g = lista.find(g => g.index !== usato && Object.values(stato(g)).some(Boolean) && !Object.values(prima).some(Boolean)) || lista.find(g => g.index === usato); if (!g) return;
  if (g.index !== usato) { usato = g.index; a.primo(); }
  const s = stato(g), nuovo = k => s[k] && !prima[k];
  if (a.gioca()) {
    for (const c of 'lrjks') { if (nuovo(c)) a.premi(c); else if (!s[c] && prima[c]) a.lascia(c); }
    if (nuovo('dash')) a.scatto(s.l ? -1 : s.r ? 1 : 0);
    if (nuovo('pausa')) a.pausa();
  } else {
    for (const c of 'lrjks') if (!s[c] && prima[c]) a.lascia(c);
    const ora = performance.now(), dir = s.su ? 'su' : s.giu ? 'giu' : s.sx ? 'sx' : s.dx ? 'dx' : '';
    if (dir && (nuovo(dir) || ora > rip)) { rip = ora + (nuovo(dir) ? 380 : 140); sposta(dir); }
    if (nuovo('ok')) { const e = document.activeElement; if (e?.matches?.('button') && visibile(e)) e.click(); else sposta('giu'); }
    if (nuovo('no') || nuovo('pausa')) a.indietro(nuovo('pausa'));
  }
  prima = s;
}

const visibile = e => !e.disabled && e.checkVisibility?.({ visibilityProperty: true }) !== false && e.getClientRects().length > 0;
function sposta(dir) { // va al pulsante più vicino in quella direzione
  const p = [document.getElementById('opzioni'), document.getElementById('pannello')].find(e => e && !e.hidden), tutti = [...(p || document).querySelectorAll('button')].filter(visibile); if (!tutti.length) return;
  const vai = e => { e.focus({ preventScroll: true, focusVisible: true }); e.scrollIntoView({ block: 'nearest' }); };
  const da = document.activeElement; if (!tutti.includes(da)) return vai(tutti[0]);
  const c = e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r]; }, [x, y, R] = c(da), oriz = dir === 'sx' || dir === 'dx', v = dir === 'dx' || dir === 'giu' ? 1 : -1;
  let best, min = 1e9;
  for (const e of tutti) { if (e === da) continue; const [ex, ey, r] = c(e), avanti = (oriz ? ex - x : ey - y) * v; if (avanti < 8) continue;
    const fuori = oriz ? Math.max(0, r.top - R.bottom, R.top - r.bottom) : Math.max(0, r.left - R.right, R.left - r.right), lato = oriz ? Math.abs(ey - y) : Math.abs(ex - x), k = avanti + fuori * 4 + lato * .5; if (oriz && fuori > 0) continue; if (k < min) { min = k; best = e; } }
  if (best) vai(best);
}
