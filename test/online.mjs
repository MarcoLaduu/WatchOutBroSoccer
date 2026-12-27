// Due dispositivi simulati, con ritardo, sbalzi e pacchetti persi: le partite devono restare identiche.
import { nuovaPartita, passo, computer, impronta, AMICI } from '../src/regole/partita.js';
import { NetSession, impacca, spacca } from '../src/rete/net.js';
const N = 24; let passi = 0, speciali = 0, attese = 0;
for (let g = 0; g < N; g++) {
  const a = AMICI[g % 10].id, b = AMICI[(g * 3 + 1) % 10].id, posta = []; let ora = 0;
  const D = [0, 1].map(i => { const n = new NetSession(); n.host = !i; n.resetLockstep(4, g); return { n, S: nuovaPartita(a, b, 60, g * 97 + 5), m: {}, h: [] }; });
  D.forEach((d, i) => { d.n.sendFast = d.n.send = m => { if (Math.random() > .08) posta.push({ t: ora + 2 + Math.random() * (g % 5) * 3, i: 1 - i, m: JSON.parse(JSON.stringify(m)) }); }; });
  D[0].n.receive({ t: 'in', m: g - 1, f0: 50, b: Array(40).fill(3), a: 90 }); // pacchetto vecchio: va scartato
  while (D.some(d => d.S.fase !== 'fine') && ora++ < 60 * 500) {
    for (let k = posta.length; k--;) if (posta[k].t <= ora) D[posta[k].i].n.receive(posta.splice(k, 1)[0].m);
    D.forEach((d, i) => { if (Math.random() < .03) return; // un fotogramma saltato
      d.n.pushLocal(impacca(computer(d.S, i, d.m, 'normale'))); let r, fatti = 0;
      while (fatti < 2 && d.n.next < d.n.gen - d.n.delay && (r = d.n.ready())) { passo(d.S, r.map(spacca)); d.n.advance(); fatti++; passi++; speciali += d.S.ev.some(e => e.e === 'speciale'); d.h.push(impronta(d.S)); }
      if (!fatti) attese++; });
  }
  const k = Math.min(D[0].h.length, D[1].h.length); for (let i = 0; i < k; i++) if (D[0].h[i] !== D[1].h[i]) throw Error(`sfasate: partita ${g}, passo ${i}`);
  if (D[0].S.fase !== 'fine' || D[0].S.gol.join() !== D[1].S.gol.join()) throw Error('finale diverso ' + g);
}
console.log(`online ok: ${N} partite identiche, ${passi} passi, ${speciali / 2} speciali, attese ${(attese / passi * 100).toFixed(1)}%`);
