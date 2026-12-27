# Decisioni (13/12/2026)

Day Bands: programmare dal telefono, con fasce orarie, qualsiasi oggetto di Home Assistant che non ha timer propri.

## Nome
- Repository `ha-daybands`, dominio `daybands`, nome mostrato "Day Bands".
- Al 13/12/2026 non risulta in HACS, fra le integrazioni di Home Assistant, né in altri repository o manifest.
  Da ricontrollare prima di pubblicare.

## Decise
1. **Progetto e repository separati** da `ha-tasmota-timers`: là i timer stanno nel relè e funzionano con HA spento,
   qui è Home Assistant a eseguire.
2. **Qualsiasi oggetto di HA**, script compresi.
3. **Gli script nel modo più semplice:** script e scene si eseguono a un orario, senza durata. Niente editor di azioni libere.
4. **La mano vince:** un'azione fatta dall'utente prevale sul programma.
5. **Dopo un riavvio** si fa quello che il programma prevede, per il tempo che resta.
6. **Leggero:** nessun controllo a intervalli; il motore si sveglia solo quando serve.
7. **Card come quella di ha-tasmota-timers**, con gli stessi concetti: il più intuitiva possibile.
8. **Destinazione HACS**, anche l'elenco ufficiale.

## Confermate il 13/12/2026
9. Spegni e riaccendi a mano dentro una fascia: alla fine HA **non** spegne. Opzione "Alla fine spegni comunque" (per l'acqua).
10. Riavvio a metà fascia e oggetto acceso dal motore che risulta spento: **resta spento**, con un avviso.
11. Script che doveva partire mentre HA era spento: **saltato**.

## Da decidere
- Oggetto già acceso quando comincia la fascia: alla fine lo si spegne? (proposta: no)
- Nome italiano nell'interfaccia.

## Per una seconda versione
Condizioni (per esempio "salta se piove"), recupero degli script in ritardo, clima con temperatura.

## Idee da discutere (13/12/2026)
**Vista calendario.** La card va bene per le programmazioni stabili. Manca una vista d'insieme che mostri
sul giorno, la settimana e il mese corrente gli eventi impostati, permetta di aprirne il dettaglio da lì
e di aggiungerne di nuovi "usa e getta" (una volta sola, a una data).

Punti da chiarire quando se ne parla:
- card grande a sé oppure pannello nella barra laterale;
- gli eventi una tantum chiedono un nuovo tipo di voce con una data (oggi ci sono solo i giorni della
  settimana) e una regola per cancellarli quando sono passati;
- tutti gli oggetti programmati, senza sceglierli card per card;
- che cosa vince se un evento una tantum si sovrappone a una fascia stabile.

## Condizione "Solo se" (13/12/2026)
Disegno in `design/solo-se.png`. Una condizione per elemento (oggetto acceso o spento), controllata solo
all'inizio; se non è vera o l'oggetto non è disponibile l'elemento salta. Fermare a metà fascia è lasciato fuori.
Provato e scartato: la card sopra il motore di `scheduler-component` (ramo `prova-scheduler`): lo spegnimento perso
non si recupera e una fine legata al tramonto non supera mezzanotte. Si tiene il motore nostro.

## Calendario ed eventi singoli (13/12/2026)
Disegno in `design/calendario.png`. Seconda card con agenda e mese; eventi "una volta" e "salta questa volta".
- "Salta" (e il suo annullo) lo possono fare **tutti** gli utenti; si vede chi l'ha fatto.
- Gli eventi singoli degli utenti normali: solo sugli oggetti abilitati dall'amministratore, entro una durata
  massima; ognuno modifica e cancella i propri. I programmi settimanali restano dell'amministratore.
- Il controllo dei permessi lo fa il motore, non la card.
- La durata si può scrivere al minuto (anche 2 o 13).
- Limiti: al massimo 500 eventi singoli, fino a un anno avanti. Il massimo per gli utenti vale anche per eventi
  attaccati uno all'altro. Un oggetto sospeso non esegue nemmeno gli eventi singoli.
- Al posto dell'agenda (lista di più giorni) c'è la vista **Giorno**: un giorno alla volta, frecce avanti e indietro
  fino a oggi, "Prossimo" nei giorni vuoti. Niente passato.

## Fine all'alba o al tramonto (13/12/2026)
La fascia finisce dopo una durata, oppure con il sole, con anticipo o ritardo (fino a 12 ore), sia nei programmi
settimanali sia negli eventi di una volta (che ora possono anche iniziare con il sole).
- "Fino all'alba": la prima alba dopo l'inizio, anche del giorno dopo.
- "Fino al tramonto": quello dello stesso giorno; se all'inizio è già passato, la fascia quel giorno non parte.
- Il limite di durata degli utenti normali si controlla sui minuti effettivi di quel giorno.
- Nella copia in sequenza una fascia che finisce con il sole non viene spostata: non ha una durata.

## Schermi grandi (13/12/2026)
- Da 640 px di larghezza della card (non dello schermo): calendario con mese e giorno affiancati, card settimanale
  con elenco e programma. Il calendario si può forzare con `layout`.
- Nelle viste a sezioni le card chiedono tutta la sezione (`columns: full`): basta allargare la sezione.
- Nel modulo largo "Ogni settimana" apre il programma nella colonna destra.

## Eventi su più oggetti (13/12/2026)
- Un evento del calendario può avere fino a 20 oggetti. Il motore tiene un evento per oggetto, legati da `group`:
  si modificano, saltano ed eliminano insieme.
- Script e scene solo tra loro. Gli utenti normali devono essere abilitati su tutti.
- I programmi settimanali restavano per oggetto, con "Copia su altri oggetti" (superato, vedi sotto).

## Programmi settimanali condivisi (14/12/2026)
- Stesse fasce per più oggetti (fino a 20): ogni oggetto ha il suo programma, legato agli altri da `group`;
  il motore resta per oggetto. Si sceglie prima chi, poi le fasce.
- Nell'elenco una riga sola con tutti i nomi e il numero sull'icona (scelta rispetto alle icone affiancate).
- Si salva su tutti; chi esce dal gruppo tiene una copia. Un gruppo di uno non è un gruppo.
- Si parte dalle fasce del primo oggetto spuntato che ne ha.
- Fasce (luci, interruttori, ventole, valvole) e orari (script, scene) non stanno insieme.
- Dal calendario: con "Ogni settimana" si spuntano più oggetti, poi "Avanti". Prima di salvare si legge chi perde
  le sue fasce o esce da un gruppo.
- Dal calendario l'amministratore elimina la fascia dal programma (per tutte le settimane e tutto il gruppo), con
  conferma: comando `daybands/item_delete`.
- Nel calendario lo stesso momento è una riga sola e "salta" vale per tutti.
- Copiare su un oggetto di un gruppo lo stacca, a meno che tutto il gruppo riceva le stesse fasce.

## Solo accendi, solo spegni (13/12/2026)
- `action: "on" | "off"` su fasce ed eventi: un momento, senza durata. Assente = accendi e spegni.
- *Solo accendi* non prende in carico l'oggetto (una fascia in corso continua a spegnerlo alla fine).
- *Solo spegni* spegne chiunque l'abbia acceso, con gli stessi tentativi di una fine fascia, ma non durante una fascia.
- Chi ha una durata massima non può usare *Solo accendi*.
- Se l'oggetto non è disponibile, *Solo accendi* va perso; *Solo spegni* riprova.

## Valori per gli script (19/12/2026)
- `variables` su voci ed eventi di script: un dizionario di testi, numeri, sì/no o liste di questi (al più 20 nomi, nomi validi per uno script, testi fino a 255 caratteri). Viene passato a `script.turn_on`.
- I campi li legge la card dall'integrazione (`daybands/script_fields`), che li prende dalla descrizione del servizio dello script (la chiave è l'`unique_id`, non l'entity id).
- Valori diversi fanno una voce diversa: la chiave dell'occorrenza porta un hash dei valori.
- Solo per un oggetto alla volta: con più script che condividono la voce non c'è la sezione.

## Fine a un'ora precisa (19/12/2026)
- `until: {mode: "time", at: minuti}` su fasce ed eventi: è la prima volta quell'ora dopo l'inizio (stesso giorno, o il giorno dopo; la stessa ora dell'inizio vale 24 ore). Senza scarto.
- Funziona anche con l'inizio ad alba o tramonto.

## Condizione con template (19/12/2026)
- `only_if: {template: testo}` al posto di `{entity_id, state}`; testo di al più 1000 caratteri, controllato al salvataggio.
- Si valuta quando la fascia sta per partire; vero: sì, true, on, enable, 1; falso: no, false, off, disable, 0. Errore o altro = falso, e il motivo resta in `skipped.error`.
- Solo amministratori: i programmi sono già loro; un evento con template di un non amministratore è rifiutato (`unauthorized`).
- `daybands/template_test` (admin) per il pulsante Prova. La chiave dell'occorrenza porta un hash del testo.

## Lingue (21/12/2026)
- Interfaccia in en, it, de, nl, fr, es; la lingua è quella di Home Assistant, con ripiego sull'inglese.
- Termini come in Home Assistant tradotto: Template (de, nl), Modèle (fr), Plantilla (es); "du" in tedesco, "vous" in francese.
- `tests/test_texts.py` controlla che ogni lingua abbia tutte le voci delle card, delle notifiche e di `translations/`.
- I pulsanti di «Cosa fa» vanno a capo tra le parole se non c'è spazio.
- README solo in inglese e italiano.

## Termostati e climatizzatori (22/12/2026)
Richiesta di un utente: programmare anche le entità `climate`. Disegno in `docs/design/clima.png`.

**Idea:** non un ramo speciale nel motore, ma un **valore** sulla fascia e un piccolo **adattatore per dominio**
(cosa vuol dire acceso, come si accende a un valore, come si spegne). Oggi `_is_on` e `_call` hanno già il caso
`valve`: diventano una tabella. Domani luminosità, posizione delle tapparelle o `input_number` si aggiungono lì.

**Dati**
- Voci ed eventi di un `climate`: `target: {temperature, hvac_mode}`; la modalità è facoltativa se il
  dispositivo ne ha una sola. Limiti, passo e unità dal dispositivo, controllati quando si applica.
- Programma di un `climate`: `rest: {mode: "off"}` (predefinito) oppure `{mode: "temperature", temperature}`.
- Il valore fa parte della chiave dell'occorrenza, come le `variables` degli script.

**Comportamento**
- Inizio fascia: `climate.set_temperature` con `hvac_mode` e `temperature`. Acceso = modalità diversa da `off`.
- Fine fascia: la regola «fuori dalle fasce»: `climate.turn_off` oppure `set_temperature` a riposo.
- *Imposta* (l'attuale «Accendi»): porta a un valore senza fine. *Spegni*: come oggi.
- Fasce sovrapposte: vale quella cominciata per ultima; quando finisce si torna a quella ancora in corso.
- A metà fascia non si tocca nulla: spento a mano = fascia interrotta (come oggi);
  temperatura cambiata a mano = rispettata fino alla fine della fascia.
- Riavvio, non disponibile, tentativi e notifiche: come le altre fasce.
- Solo termostati con una temperatura singola; quelli che hanno solo l'intervallo (min/max) in questa versione
  si accendono e spengono senza temperatura.

**Card**
- Settimanale: «Cosa fa» diventa Fascia / Imposta / Spegni; righe Modalità e Temperatura; riquadro
  «Fuori dalle fasce» sotto il nome; la temperatura nella barra e nel testo; colore della barra dalla modalità.
- Calendario: riquadro «Per i termostati» se tra gli oggetti ce n'è almeno uno; con più termostati, solo le
  modalità comuni. Gli altri oggetti fanno come sempre.

**Passi**
1. Adattatori per dominio al posto di `_is_on` e `_call`, senza cambiare comportamento (test verdi).
2. Schema: dominio `climate`, `target`, `rest`; validazione e test.
3. Motore: inizio, fine, riposo, sovrapposizioni, interventi a mano, riavvio; test.
4. Card settimanale (editor, barre, testo, riquadro riposo).
5. Calendario (riquadro termostati, programma settimanale accanto).
6. Testi in tutte e sei le lingue, README en/it, schermate.
7. Prova a casa con un termostato virtuale (`generic_thermostat` su un `input_boolean` e un sensore) e,
   se Gianni vuole, con un climatizzatore vero. Poi release 0.6.0, col suo via.

**Come è stato fatto** (rispetto al disegno)
- `devices.py`: `is_on`, `switch`, `set_to`, `run`. `set_to` usa `set_temperature` (con `hvac_mode`), o
  `set_hvac_mode` se c'è solo la modalità, o `turn_on`.
- `target` è accettato su ogni fascia e `rest` su ogni programma, ma li usa solo un `climate`: così un programma
  condiviso fra un termostato e una luce resta uguale per tutti.
- Un termostato non disponibile alla fine di una fascia resta «del motore» e va a riposo quando torna.
- Temperatura dentro la barra solo nella vista Giorno (barra più alta per i termostati); in Settimana solo il colore.
- «Fuori dalle fasce» è un riquadro sempre aperto sotto il nome. In tedesco il pulsante è «Aus»: «Ausschalten» non ci stava.

## Auto fuori dalle fasce (23/12/2026)
Richiesta da un utente con termostati Tado: in «Fuori dalle fasce», accanto a Spento e Temperatura, **Auto**.
- `rest` è `{"temperature": …}` oppure `{"hvac_mode": "auto"}`. A fine fascia si chiama solo `set_hvac_mode auto`:
  con Tado il termostato torna al programma della sua app. I programmi salvati prima restano validi.
- Il pulsante compare solo se tutti i termostati del programma hanno `auto`. Se un programma condiviso chiede Auto a uno
  che non ce l'ha, quello a fine fascia viene spento, come con «Spento».

## Nome, icona e colore in comune (23/12/2026)
Richiesta dallo stesso utente: l'aspetto dato a un oggetto in una card deve valere anche nelle altre.
- **Un solo livello**, nell'integrazione, per entità (`looks` nello `Store`). Niente più aspetto per card.
- Nessuna scelta: nome e icona di Home Assistant, colore del tipo. Scelta vuota («Ripristina») salvata come `{}`:
  così quello che una card ha ancora nella sua configurazione non torna.
- Si cambia dal menu ⋯ dell'oggetto, **solo admin** (`daybands/look_save`), e vale subito per tutte le card:
  `looks` arriva con `subscribe` (card settimanale) e con `agenda` (calendario).
- Migrazione: la prima volta che un admin apre una card, `name`, `icon` e `color` della sua configurazione vengono
  copiati (`only_new`) se l'oggetto non ha ancora niente. Vince la prima card che si carica: accettato.
- Colori: quelli di Home Assistant (`--red-color`…), con il loro valore solito se il tema non li ha.
- L'editor della card non ha più i campi nome, icona e colore: dice dove si cambiano.

## Durata in ore e minuti (23/12/2026)
- Prima versione: un campo solo che accettava `45` e `2:45`. Dal telefono non andava: il tastierino numerico non ha
  i due punti. Ora sono **due caselle, ore e minuti**, tutte e due col tastierino numerico; una vuota vale 0.
  Se non c'è spazio, «Durata» va sopra le caselle.
- Tasti − e + come prima. Il dato salvato resta in minuti: nessuna migrazione. Vale anche nel calendario.

## Calendario: tipo e gruppi (27/12/2026)
Scelto sul disegno. Tasti rapidi nella card calendario per filtrare la vista; le programmazioni non cambiano.

- **Tipo:** «Settimanali» ed «Eventi singoli» (un evento ha `event_id`).
- **Gruppi:** definiti nell'editor della card (nome, icona, oggetti) e salvati nella **singola card**, non
  nell'integrazione. Configurazione: `groups: [{name, icon, entities}]`.
- **Altro:** compare da solo, se ci sono gruppi e qualche oggetto non è in nessuno.
- Si vede una voce se il suo tipo è acceso e almeno uno dei suoi gruppi è acceso.
- **Memoria per dispositivo** (`localStorage`): si salva ciò che è spento, così un gruppo nuovo si vede.
- Senza gruppi resta solo la riga «Tipo». I tasti valgono anche con `read_only`.
- I filtri valgono per elenco del giorno, pallini e anelli del mese e «Prossimo»; non per il nuovo evento.
- **Predefiniti nella card** (`types`, nell'editor): i filtri accesi all'apertura; nessuno spuntato = tutto. Il
  dispositivo ricorda le modifiche finché il predefinito non cambia. I gruppi avranno la stessa scelta.
- Contatore delle voci nascoste e «Mostra tutto».
- Sul telefono (card stretta) le righe sono richiuse in un tasto «Filtra»; con la card larga sono sempre aperte.

### Passi
1. Filtro e tasti nella card (vista giorno, mese e larga), memoria per dispositivo, testi nelle sei lingue, test.
2. Gruppi nell'editor della card, test.
3. Prova con dati di esempio e schermate; poi dal vivo, README (en, it) e rilascio 0.8.0 (col via).
