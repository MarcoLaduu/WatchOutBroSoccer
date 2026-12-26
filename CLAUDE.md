# WatchOut Bro Soccer

Gioco di calcio 1 contro 1 a testoni, 2D cartoon, nel browser (PC e telefono). Privato, solo per gli amici.

For any game-development task, load the `router` skill first and follow the skill it points to.
(Skill: `npx skills add gamedev-skills/awesome-gamedev-agent-skills -y`)

## Struttura
- `src/partita.js`: regole, fisica, tiri speciali e computer. Nessuna grafica, passo fisso 1/60 s, stato serializzabile, casualità con seme (serve per l'online).
- `src/scena.js`: scena Phaser 4 che disegna lo stato. `src/disegni.js`: personaggi e campo su canvas. `src/suoni.js`: effetti sintetizzati e musica (`public/musica/menu.mp3` e `partita.mp3`, in loop; se mancano si gioca in silenzio).
- `src/campi.js`: i quattro campi (mare, palestra, neve, stadio), solo scenografia. `src/pad.js`: controller in partita e nei menu.
- `src/main.js`: menu, tastiera, touch, vibrazione, HUD. `src/torneo.js`: regole del torneo (10 iscritti, 4 turni, livello crescente, un ripescaggio). `test/simula.mjs`: simulazione di equilibrio (`npm test`).

## Regole decise
- Schermate: menu principale (partita dimostrativa dietro) → scelta giocatori (partita veloce o torneo) → presentazione VS (partita ferma, si salta con un tasto tranne online) → partita; opzioni dall'ingranaggio. Su telefono sempre orizzontale: schermo intero al tocco e, se resta in verticale, `main` ruotato via CSS; su iPhone lo schermo intero esiste solo aprendo il gioco dalla schermata Home, spiegato da `#guida` all'avvio (misure in cqw/cqh, non vw/vh).
- Partita da 60 s, in parità golden gol di 20 s, poi perde chi ha la palla nella propria metà. Comandi: sinistra, destra, salto, calcio, speciale; due colpi veloci sulla stessa freccia = scatto (0,15 s, poi 1 s di pausa).
- Ritmo: circa 7 gol a partita a livello normale. Le manopole sono in `REG` dentro `partita.js`; se si cambiano, rilanciare `npm test` e alzare `VERSIONE` in `net.js`. Una porta più bassa rende imbattibile chi sta fermo in porta: lasciarla a 200.
- Il corpo para: di fronte la palla torna sempre in avanti. I due giocatori si muovono a turni alterni (`giro`), così nessun lato è favorito.
- Torneo: ogni turno ha il suo campo, finale allo stadio. Online il campo lo sceglie chi invita.
- Barra speciale: si carica col tempo e toccando la palla; premuto lo speciale, resta attivo 4 s e parte al primo tocco di palla (piede, testa o corpo); se c'è un gol prima del lancio, alla ripresa è di nuovo attivo per 4 s. Si para calciando al momento giusto.
- 10 personaggi da WatchOut Bro Fighters (stesse caratterizzazioni, look, statistiche e frasi): Bro, Il Doc, Doc Lady, Sergente Argus, Socio Spritzu, Broddoris, Brodi J, Il Pavone, Mc, Ste. Esclusi Drrrrrrago, Piripinna e Ilary Head.
- Facce: caricature di tre quarti con ombre dipinte, molto somiglianti alle foto degli amici, tre espressioni (normale, calcio, colpito), tutte fatte: `src/facce/<id>-{ok,calcio,stun}.webp`.

## Online
- `src/net.js`: sfida su invito con PeerJS e lockstep (dal picchiaduro WatchOut Bro Fighters). Si scambiano solo i tasti, quindi `partita.js` deve dare gli stessi numeri ovunque: niente `Math.random`, `Math.sin` o `Math.hypot` nelle regole.
- `src/turn.js`: server TURN di Metered per reti diverse.
- `test/online.mjs`: due copie della partita con rete simulata devono restare identiche.

## Pubblicazione
GitHub Pages, ramo main, cartella /docs. `npm run deploy` fa build, commit e push.

## Prossimi passi
1. Ranked con login e coppe (solo se richiesto).
