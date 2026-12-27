# WatchOut Bro Soccer

Gioco di calcio 1 contro 1 a testoni, 2D cartoon, nel browser (PC e telefono). Privato, solo per gli amici.

For any game-development task, load the `router` skill first and follow the skill it points to.
(Skill: `npx skills add gamedev-skills/awesome-gamedev-agent-skills -y`)

## Struttura
- `src/regole/`: `partita.js` (regole, fisica, tiri speciali e computer; nessuna grafica, passo fisso 1/60 s, stato serializzabile, casualità con seme, serve per l'online) e `torneo.js` (10 iscritti, 4 turni, livello crescente, un ripescaggio).
- `src/grafica/`: `scena.js` (scena Phaser 4 che disegna lo stato), `disegni.js` (personaggi e campo su canvas), `campi.js` (mare, palestra, neve, stadio: solo scenografia), `facce/`.
- `src/schermate/`: un file per area: `menu` (con le opzioni), `scelta`, `gioco` (VS, punteggio, avvisi, pausa e fine), `tabellone` (torneo), `lobby` (online), `intero` (schermo intero e guida iPhone); `comune` ha i pezzi usati da tutte.
- `src/comandi/`: `comandi.js` (tastiera e touch), `pad.js` (controller), `vibrazione.js`. `src/audio/suoni.js`: effetti sintetizzati e musica (`public/musica/menu.mp3` e `partita.mp3`, in loop; se mancano si gioca in silenzio).
- `src/stato.js`: stato condiviso fra le schermate (`stato.modo`, `stato.scelte`, `stato.sfida`...) e salvataggi. `src/main.js`: solo avvio. Le schermate si importano a vicenda: a livello di modulo non usare valori di un'altra schermata, solo dentro le funzioni.
- `src/stile/`: un CSS per area, elencati in `index.css`; l'ordine degli import conta.
- `test/simula.mjs`: simulazione di equilibrio (`npm test`).

## Regole decise
- Schermate: menu principale (partita dimostrativa dietro) → scelta giocatori (partita veloce o torneo) → presentazione VS (partita ferma, si salta con un tasto tranne online) → partita; opzioni dall'ingranaggio. Su telefono sempre orizzontale: schermo intero al tocco e, se resta in verticale, `main` ruotato via CSS; su iPhone lo schermo intero esiste solo aprendo il gioco dalla schermata Home, spiegato da `#guida` all'avvio (misure in cqw/cqh, non vw/vh).
- Partita da 60 s, in parità golden gol di 20 s, poi perde chi ha la palla nella propria metà. Comandi: sinistra, destra, salto, calcio, speciale; due colpi veloci sulla stessa freccia = scatto (0,15 s, poi 1 s di pausa).
- Ritmo: circa 7 gol a partita a livello normale. Le manopole sono in `REG` dentro `partita.js`; se si cambiano, rilanciare `npm test` e alzare `VERSIONE` in `net.js`. Una porta più bassa rende imbattibile chi sta fermo in porta: lasciarla a 200.
- Il corpo para: di fronte la palla torna sempre in avanti. I due giocatori si muovono a turni alterni (`giro`), così nessun lato è favorito.
- Torneo: ogni turno ha il suo campo, finale allo stadio. Online il campo lo sceglie chi invita.
- Barra speciale: si carica col tempo e toccando la palla; premuto lo speciale si accende un'aura dorata di 3 s (`REG.aura`), la barra si svuota con lei e il tiro parte al primo tocco di palla (piede, testa o corpo); lanciato o scaduto, la barra riparte da zero. Se c'è un gol ad aura accesa, alla ripresa è di nuovo piena. Gli speciali volano in linea retta all'altezza del tocco (`quota`, mai sopra la traversa). Si parano calciando; se il calcio parte al massimo `REG.contro` secondi prima del contatto è un contrattacco (non a bruciapelo né martellando il tasto, `REG.bruciapelo` e `REG.raffica`; un calcio già in corso al lancio non conta): la palla torna indietro come speciale `contro` e può essere ribattuta.
- 10 personaggi da WatchOut Bro Fighters (stesse caratterizzazioni, look, statistiche e frasi): Bro, Il Doc, Doc Lady, Sergente Argus, Socio Spritzu, Broddoris, Brodi J, Il Pavone, Mc, Ste. Esclusi Drrrrrrago, Piripinna e Ilary Head.
- Facce: caricature di tre quarti con ombre dipinte, molto somiglianti alle foto degli amici, tre espressioni (normale, calcio, colpito), tutte fatte: `src/grafica/facce/<id>-{ok,calcio,stun}.webp`.

## Online
- `src/rete/net.js`: sfida su invito con PeerJS e lockstep (dal picchiaduro WatchOut Bro Fighters). Si scambiano solo i tasti, quindi `partita.js` deve dare gli stessi numeri ovunque: niente `Math.random`, `Math.sin` o `Math.hypot` nelle regole.
- Inviti: link `#BRO-XXXX` o codice da «Ho un invito». Su iPhone il link si apre solo in Safari, quindi lì si sceglie prima se giocare sul posto o copiare il codice per l'app sulla schermata Home.
- `src/rete/turn.js`: server TURN di Metered per reti diverse.
- `test/online.mjs`: due copie della partita con rete simulata devono restare identiche.

## Pubblicazione
GitHub Pages, ramo main, cartella /docs. `npm run deploy` fa build, commit e push.

## Prossimi passi
1. Ranked con login e coppe (solo se richiesto).
