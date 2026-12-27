<div align="center">

# ⚽ WatchOut Bro Soccer

**Calcio 1 contro 1 a testoni, con le facce degli amici.**
Partita veloce, torneo e sfida online con un link. Dal browser, su PC e telefono.

### [▶ Gioca adesso](https://marcoladuu.github.io/WatchOutBroSoccer/)

![Menu principale](media/menu.jpg)

</div>

| Scegli chi sei e chi sfidi | Faccia a faccia prima del calcio d'inizio |
|---|---|
| ![Scelta dei giocatori](media/scelta.jpg) | ![Schermata VS](media/vs.jpg) |

![In partita allo stadio](media/partita.jpg)

---

## Come si gioca

- La partita dura **60 secondi** e vince chi segna di più.
- In parità c'è il **golden gol**: 20 secondi in cui segna chi può. Se nessuno segna, perde chi ha la palla nella propria metà campo.
- Il corpo para: una palla presa di fronte torna sempre in avanti.
- **Tiro speciale:** la barra sotto il tuo nome si riempie col tempo e toccando la palla. Quando è piena premi Speciale: per 3 secondi ti avvolge un'aura dorata, e se tocchi la palla (piede, testa o corpo) parte la mossa. Se l'aura scade, la barra torna a zero. Se nel frattempo c'è un gol, alla ripresa l'aura riparte piena. Vola sempre dritto, all'altezza a cui tocchi la palla (mai sopra la traversa).
- **Parata e contrattacco:** uno speciale si para calciando. Se calci al momento esatto parte il **Contrattacco**: la mossa torna indietro in fiamme, e l'avversario può rispedirtela a sua volta.
- **Scatto:** premi due volte di fila la stessa freccia. Dura un attimo, poi serve un secondo di pausa.
- Calcia correndo in avanti per un **tiro teso**, indietreggiando per un **pallonetto**.

### Comandi

| | Tastiera | Telefono | Controller |
|---|---|---|---|
| Correre | <kbd>←</kbd> <kbd>→</kbd> o <kbd>A</kbd> <kbd>D</kbd> | frecce in basso a sinistra | levetta o croce |
| Scatto | <kbd>←</kbd><kbd>←</kbd> o <kbd>→</kbd><kbd>→</kbd> | due tocchi sulla freccia | dorsali |
| Saltare | <kbd>↑</kbd> o <kbd>W</kbd> | **Salto** | A |
| Calciare | <kbd>Spazio</kbd> o <kbd>J</kbd> | **Calcio** | X |
| Tiro speciale | <kbd>↓</kbd>, <kbd>S</kbd> o <kbd>K</kbd> | **Speciale** | Y |
| Pausa | <kbd>Esc</kbd> o <kbd>P</kbd> | tasto in alto a sinistra | Start |

Sul telefono il gioco va a schermo intero e si gioca in orizzontale. Se il telefono resta in verticale, la pagina si gira da sola.

Su iPhone Safari non permette lo schermo intero alle pagine web: per togliere le barre bisogna aggiungere il gioco alla schermata Home (Condividi → Aggiungi alla schermata Home) e aprirlo da lì. Il gioco lo spiega all'avvio.

## Modalità

**Partita veloce:** scegli te, l'avversario (o "A caso"), la difficoltà del computer (facile, normale, difficile) e il campo.

**Torneo:** 10 iscritti, 4 turni (preliminare, quarti, semifinale, finale), ognuno su un campo diverso, con la finale allo stadio. Il computer diventa più forte a ogni turno. Se vieni eliminato hai un ripescaggio. Il torneo si salva e lo riprendi quando vuoi.

**Sfida un amico:** crei una sfida, mandi il link e l'amico entra dal suo telefono o PC. Funziona anche da reti diverse, per esempio Wi-Fi di casa contro 4G. Il campo lo sceglie chi invita. Si può entrare anche con il codice di 4 caratteri, da **Sfida un amico → Ho un invito**: serve su iPhone per giocare dall'icona sulla schermata Home, perché i link si aprono sempre in Safari. Dovete avere la stessa versione del gioco: se non entra, ricaricate la pagina tutti e due.

## I personaggi

Dieci amici, con le stesse caratterizzazioni, statistiche e frasi di *WatchOut Bro Fighters*. Ognuno ha velocità, salto e potenza diversi e un suo tiro speciale.

| Personaggio | Tiro speciale | Cosa fa |
|---|---|---|
| **Bro** | Meta! | Carica lenta che travolge tutto: servono due parate per fermarla. |
| **Il Doc** | Siringa | Chi la prende in pieno si addormenta per 2 secondi. |
| **Doc Lady** | Ctrl+Z | Se la parano, la palla torna indietro e riparte più veloce. |
| **Sergente Argus** | Ordine del Sergente | Le sue urla spingono indietro chi difende. |
| **Socio Spritzu** | Flash | Abbaglia tutti: la palla sparisce e riappare vicino alla porta. |
| **Broddoris** | Tre luci bianche | Solleva la palla come un bilanciere e la schianta in porta. |
| **Brodi J** | Ancora una! | La palla avanza a ripetizioni, come in palestra. |
| **Il Pavone** | Ruota | Una coda enorme copre la visuale davanti alla porta. |
| **Mc** | Il re del calcetto | Tre tiri uno dopo l'altro: quello buono è l'ultimo, d'oro. |
| **Ste** | Sì fratello... NO. | La palla arriva piano piano, poi scatta di colpo. |

## I campi

🏖️ **Mare** · 🏋️ **Palestra** · ❄️ **Neve** · 🏟️ **Stadio**, oppure **A caso**.

## Opzioni

Dall'ingranaggio nel menu: audio, musica, vibrazione (telefono e controller) e schermo intero, più il riepilogo dei comandi.

---

## Per chi ci mette le mani

Fatto con [Phaser 4](https://phaser.io/) e [Vite](https://vite.dev/). L'online usa [PeerJS](https://peerjs.com/): i due dispositivi si collegano direttamente, oppure passano da un server TURN quando sono su reti diverse.

```bash
npm install       # la prima volta
npm run dev       # prova sul PC
npm run dev:rete  # prova anche dal telefono, sulla stessa Wi-Fi
npm test          # controlla torneo, online ed equilibrio delle partite
npm run deploy    # pubblica: build in docs/, commit e push
```

`npm run deploy -- "messaggio"` usa un messaggio di commit tuo. Pubblicazione su GitHub Pages: *Settings → Pages → Deploy from a branch*, ramo `main`, cartella `/docs`.

### Dove sta cosa

| File | Cosa contiene |
|---|---|
| `src/main.js` | Avvio del gioco. |
| `src/stato.js` | Stato condiviso fra le schermate e salvataggi sul dispositivo. |
| `src/regole/` | `partita.js`: regole, fisica, tiri speciali e computer, senza grafica; le manopole del ritmo sono in `REG`. `torneo.js`: regole del torneo. |
| `src/grafica/` | `scena.js`: la scena Phaser. `disegni.js`: personaggi e porte. `campi.js`: i quattro campi. `facce/<id>-{ok,calcio,stun}.webp`: le facce. |
| `src/schermate/` | Una per file: `menu` (e opzioni), `scelta`, `gioco`, `tabellone`, `lobby` (online), `intero` (schermo intero). `comune`: i pezzi usati da tutte. |
| `src/comandi/` | `comandi.js`: tastiera e touch. `pad.js`: controller. `vibrazione.js`. |
| `src/rete/` | `net.js`: sfida online. `turn.js`: server TURN. |
| `src/audio/` | `suoni.js`: effetti sonori sintetizzati e musica. |
| `src/stile/` | Un CSS per area del gioco. `index.css` li elenca: l'ordine conta. |
| `public/musica/` | `menu.mp3` e `partita.mp3`, in loop. Se mancano, si gioca in silenzio. |
| `test/` | Simulazioni: equilibrio, torneo, online. |

### Due regole da non rompere

- **L'online si scambia solo i tasti premuti**, quindi `partita.js` deve dare gli stessi numeri su ogni dispositivo: niente `Math.random`, `Math.sin` o `Math.hypot` nelle regole (c'è un generatore casuale con seme). `npm test` lo verifica giocando 24 partite su due copie con rete simulata.
- **Se cambi le regole** (`REG`, fisica, speciali), rilancia `npm test` per controllare gol medi ed equilibrio fra i personaggi, e alza `VERSIONE` in `src/rete/net.js`, così chi ha la versione vecchia non entra in una sfida sfasata.

---

<div align="center">
<sub>Progetto privato, fatto per giocare con gli amici. 🍻</sub>
</div>
