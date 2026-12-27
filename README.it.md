# Day Bands per Home Assistant

[English](README.md)

Programma dal telefono, a **fasce orarie**, qualsiasi oggetto di Home Assistant che non ha timer propri: valvole,
luci, pompe, ventilatori, interruttori virtuali. A script e scene dai un orario. Due card: il **programma
settimanale** degli oggetti e un **calendario** per quello che succede giorno per giorno, eventi di una volta compresi.

È Home Assistant a eseguire, quindi deve essere acceso.

<p>
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/day-it.png" width="260" alt="Vista Giorno">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/week-it.png" width="260" alt="Vista Settimana">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/edit-it.png" width="260" alt="Modifica di una fascia">
</p>

*Tutte le schermate usano dati di esempio.*

**Indice:** [Cosa fa](#cosa-fa) · [Installazione](#installazione) · [Primi passi](#primi-passi) ·
[Esempi](#esempi) · [Card settimanale](#la-card-settimanale) · [Card calendario](#la-card-calendario) ·
[Schermi grandi](#schermi-grandi) · [Come si comporta](#come-si-comporta)

## Cosa fa
- **A fasce** (acceso all'inizio, spento alla fine): `switch`, `light`, `fan`, `input_boolean`, `valve`.
- **Termostati** (`climate`): una temperatura e una modalità per ogni fascia; fuori spento, una temperatura di riposo o di nuovo in automatico.
- **A orario** (eseguiti una volta): `script`, `scene`.
- Orari fissi oppure **alba e tramonto**, in anticipo o in ritardo; fasce anche a cavallo della mezzanotte.
- Una fascia finisce dopo una durata, in ore e minuti, **a un'ora precisa**, oppure **fino all'alba o al tramonto**.
- **Accendi** o **Spegni** da soli: un momento solo, senza niente da annullare dopo.
- **Solo se**: una fascia parte solo se un sensore o un interruttore è acceso, o spento.
- **Calendario**: eventi di una volta, anche **per più oggetti insieme**, "salta questa volta" e chi altro può aggiungerne.
  Gli amministratori da lì creano, cambiano ed eliminano anche le fasce settimanali.
- **Le stesse fasce per più oggetti**: scegli gli oggetti, le definisci una volta e li vedi su una riga sola. Si fa dalla
  card settimanale o dal calendario, e la composizione del gruppo si cambia quando vuoi.
- **Copia** su altri oggetti, agli stessi orari o in sequenza, e **programmi salvati**.
- Sugli schermi grandi le due card si dispongono **affiancate**.
- Leggero: nessun controllo a intervalli, un solo timer per il prossimo evento.
- Inglese, italiano, tedesco, olandese, francese e spagnolo, secondo la lingua di Home Assistant; tema chiaro e scuro.
  Le correzioni alle traduzioni sono benvenute: apri una issue.

## Installazione
Serve Home Assistant **2026.10 o successivo**.

Il modo più rapido è questo pulsante: apre il repository nel tuo Home Assistant.

[![Apri il repository nel Marketplace del tuo Home Assistant.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=giannisigalotti&repository=ha-daybands&category=integration)

1. Scaricala: con il pulsante qui sopra, oppure cerca **Day Bands** nel Marketplace
   (Home Assistant 2026.11 o successivo) o in HACS (2026.10).
2. Riavvia Home Assistant.
3. **Impostazioni → Dispositivi e servizi → Aggiungi integrazione → Day Bands**. Non c'è nulla da configurare.
4. Modifica una plancia e aggiungi la card **Day Bands**, la card **Day Bands calendar**, o entrambe.

Le card le registra l'integrazione: non ci sono risorse da aggiungere.
Senza HACS, copia `custom_components/daybands` nella tua cartella `custom_components` e segui i passi 2–4.

## Primi passi
1. Aggiungi la card **Day Bands** e nel suo editor spunta gli oggetti sotto **Oggetti di questa card**.
2. Tocca un oggetto, poi **+ Aggiungi**.
3. Imposta inizio e durata e **scegli i giorni**: senza nessun giorno non parte.
4. **Salva**.

## Esempi

### Annaffiare l'orto, se non piove
Valvola *Orto*, due fasce tutti i giorni:

| Inizio | Durata | Giorni | Solo se |
|:--|:--|:--|:--|
| 07:00 | 10 minuti | tutti | *Pioggia* è spento |
| 19:30 | 15 minuti | tutti | |

*Pioggia* è un sensore binario o un helper che hai già. Con l'acqua leggi anche
[Attenzione](#attenzione-soprattutto-con-lacqua) e accendi **⋯ → Alla fine spegni comunque**.

```yaml
type: custom:daybands-card
title: Giardino
entities:
  - valve.orto
  - light.giardino
```

### Luci esterne tutta la notte
Luce *Luci giardino*, una fascia: **Alba o tramonto…** → inizio **Tramonto**, scarto −20 minuti, fine **Alba**.
Segue le stagioni da sola.

### La pompa solo sabato, per questa volta
Nella card calendario: **+ Aggiungi** → *Pompa piscina* → **Una volta** → *sabato* → 10:00 per 60 minuti → **Salva**.
L'evento sparisce quando il suo giorno è passato.

### Una cena fuori: tutto insieme
**+ Aggiungi** → spunta *Luci giardino*, *Portico* e *Pompa piscina* → *sabato* → 19:00 per 4 ore → **Salva**.
È un evento solo: lo modifichi, lo salti o lo elimini per tutti. Ogni oggetto viene comunque acceso e spento per
conto suo.

### Stasera no
Tocca l'evento nel calendario → **Salta questa volta**. Il programma settimanale non cambia, si vede chi l'ha
saltato e si può annullare.

### Riscaldamento: caldo quando sei in casa, più basso il resto del tempo
Aggiungi `climate.soggiorno` alla card, aprilo e in **Fuori dalle fasce** scegli **Temperatura**, 17°. Poi
**+ Aggiungi**: 06:30 per 120 minuti, **Caldo**, 21°, da lunedì a venerdì; un'altra alle 17:00 per 330 minuti a 20,5°.

<p>
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/climate-day-it.png" width="260" alt="Termostati nella vista Giorno">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/climate-edit-it.png" width="260" alt="Una fascia di un termostato">
</p>

### Uno script alle 23 nelle sere lavorative
Aggiungi `script.buonanotte` alla card, **+ Aggiungi**, ora 23:00, giorni da lunedì a giovedì e domenica.

### Le luci del giardino, tutte uguali
Sotto l'elenco della card settimanale **+ Fasce per più oggetti** → spunta *Faretti*, *Vialetto* e *Portico* →
**Avanti** → dal **Tramonto** per 240 minuti → **Salva**. Nell'elenco sono una riga sola: cambi l'orario una volta e
vale per tutte e tre.

### Una fascia settimanale che non serve più
Nel calendario tocca uno dei suoi giorni → **Elimina dal programma settimanale** (amministratori). Sparisce da tutte
le settimane; per saltare un giorno solo c'è **Salta questa volta**.

### Tutto spento la sera
Aggiungi le luci alla card, scegline una, **+ Aggiungi**, **Spegni**, ore 23:30, tutti i giorni. Spegne anche
quello che era stato acceso a mano. Con **+ Fasce per più oggetti** lo fai una volta per tutte le luci.

### Un tablet a parete
Un calendario che mostra solo il giardino, senza pulsanti:

```yaml
type: custom:daybands-calendar-card
title: Giardino
layout: wide
compact: true
read_only: true
entities:
  - entity: valve.orto
    name: Orto
  - light.giardino
```

## La card settimanale
`custom:daybands-card` · *Day Bands*

- Vista **Giorno**, un oggetto sotto l'altro su una barra di 24 ore, e vista **Settimana**, dove i giorni uguali
  stanno su una sola riga.
- Gli oggetti si scelgono nell'editor: **Modifica plancia → Modifica** sotto la card → **Oggetti di questa card**. Lì, e
  in **+ Fasce per più oggetti**, si cerca per nome o si filtra per tipo, come nel calendario.
- Tocca un oggetto per aprirlo. **Salva** e **Annulla** compaiono solo se hai cambiato qualcosa.
- L'interruttore accanto al nome **sospende** tutto il programma dell'oggetto.
- In **⋯**: *Alla fine spegni comunque*, copia su altri oggetti (stessi orari, o uno dopo l'altro), programmi salvati
  di un oggetto o di tutta la card.
- Tutti vedono i programmi; **solo gli amministratori** li cambiano.

### Le stesse fasce per più oggetti

<p>
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/group-pick-it.png" width="260" alt="Scelta degli oggetti">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/group-edit-it.png" width="260" alt="Le fasce del gruppo">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/group-it.png" width="260" alt="Il gruppo nell'elenco">
</p>

Sotto l'elenco, **+ Fasce per più oggetti**: spunta gli oggetti (almeno due, al massimo 20), poi **Avanti**, imposta le
fasce e **Salva**. Nell'elenco diventano una riga sola, con tutti i nomi e un'unica barra.

- **Quello che cambi vale per tutti**: fasce, sospensione e *Alla fine spegni comunque*.
- **Fasce di partenza**: quelle del primo oggetto spuntato che ne ha. Quelle degli altri vengono sostituite, e la
  card lo dice prima di salvare.
- **Cambiare il gruppo**: aprilo e tocca **Cambia oggetti**. Chi aggiungi prende le fasce del gruppo; chi togli ne
  tiene una copia e torna su una riga sua. Con un solo oggetto il gruppo si scioglie.
- **Chi può stare insieme**: luci, interruttori, ventole, helper e valvole tra loro; script e scene tra loro.
- **Dal calendario**: **Nuovo evento → Ogni settimana**, spunta più oggetti e **Avanti**. Nel calendario il gruppo è una
  riga sola: *Salta questa volta* ed *Elimina dal programma settimanale* valgono per tutti.
- **Copia su altri oggetti** copiando su uno che sta in un gruppo lo stacca dal gruppo.
- Accensioni e spegnimenti restano di ciascuno: se ne spegni uno a mano, gli altri non cambiano.

Il programma è dell'**oggetto**, non della card: due card che mostrano lo stesso oggetto vedono le stesse fasce.
Copia e programmi salvati portano le fasce, non la sospensione né *Alla fine spegni comunque*.

| Opzione | Significato | Predefinito |
|:--|:--|:--|
| `title` | Titolo della card | nessuno |
| `view` | Prima vista: `day` o `week` | `day` |
| `show_view_switch` | Selettore Giorno / Settimana | `true` |
| `hide_idle` | Parte con gli oggetti fermi nascosti (sospesi o senza giorni) | `false` |
| `entities` | Oggetti della card, in ordine | |

Ogni oggetto è il suo entity ID.

### Nome, icona e colore
Un oggetto mostra il nome e l'icona che ha in Home Assistant e il colore del suo tipo. Un amministratore può sceglierne
altri da **⋯ → Nome, icona e colore…** dell'oggetto, in tutte e due le card: valgono per **tutte le card di Day Bands**,
su ogni plancia, e in Home Assistant l'entità non cambia. **Ripristina** torna a quelli di Home Assistant.
`name`, `icon` e `color` scritti in una card dalle versioni precedenti vengono importati una volta, la prima volta che
un amministratore apre la card, se l'oggetto non ne ha già di suoi.

## La card calendario
`custom:daybands-calendar-card` · *Day Bands calendar*

<p>
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/cal-day-it.png" width="260" alt="Calendario, un giorno">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/cal-month-it.png" width="260" alt="Calendario, mese">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/cal-new-it.png" width="260" alt="Nuovo evento">
</p>

- **Giorno**: un giorno alla volta, frecce per andare avanti, tocca la data per tornare a oggi.
- **Mese**: puntini per i programmi settimanali, un cerchio per gli eventi di una volta; tocca un giorno per vederlo.
- **Eventi di una volta**: data, inizio, durata o alba/tramonto, una nota e "Solo se". Quelli finiti sono segnati
  "fatto", si possono eliminare subito e spariscono quando il giorno è passato.
- **Trovare gli oggetti**: cerca per nome, oppure scegli un tipo (luci, interruttori, valvole, script…); quelli
  già spuntati restano in cima.
- **Più oggetti in un evento**: spuntane fino a 20. Inizio, durata, nota e "Solo se" valgono per tutti. Script e
  scene, che non hanno durata, si scelgono solo tra loro. Chi non è amministratore deve essere abilitato su ciascuno,
  e conta il limite più basso.
- **Filtri**: due righe di tasti scelgono cosa si vede. **Tipo**: programmi settimanali, eventi singoli. **Gruppi**:
  quelli che crei nell'editor della card, ognuno con nome, icona e oggetti; **Altro** raccoglie ciò che non è in nessun
  gruppo. Una voce si vede se il suo tipo è acceso e lo è almeno uno dei suoi gruppi. I filtri cambiano solo la vista:
  ciò che è nascosto continua a funzionare. Con la card stretta stanno dietro **Filtra**. Ogni dispositivo ricorda la
  sua scelta e **Mostra tutto** riaccende tutto. Nell'editor scegli anche cosa è acceso all'apertura; se cambi quel
  predefinito, sostituisce la scelta che ogni dispositivo aveva fatto.
- **Salta questa volta** toglie una sola ripetizione, o un evento. Lo possono fare tutti, si vede chi l'ha fatto e si
  può annullare. Se è in corso, l'oggetto si spegne, se l'aveva acceso Day Bands.
- **Ogni settimana** (amministratori): aggiungendo, apre il programma settimanale dell'oggetto scelto, oppure, con più
  oggetti spuntati, **Avanti** per dare a tutti le stesse fasce. In un gruppo c'è anche **Cambia oggetti**.
- **Fasce settimanali** (amministratori): toccandone una puoi aprire il programma o **eliminarla dal programma
  settimanale**, per tutte le settimane e, se è di un gruppo, per tutti i suoi oggetti. Con la card larga il programma è
  già lì, accanto alla voce.
- **Chi può aggiungere** (⋯, amministratori): gli oggetti su cui anche gli altri utenti possono creare eventi di una
  volta, e la durata massima. Ognuno modifica ed elimina i propri. I programmi settimanali restano
  dell'amministratore. I permessi li controlla l'integrazione, non la card.
- Un oggetto con il programma sospeso non esegue nemmeno gli eventi di una volta.

| Opzione | Significato | Predefinito |
|:--|:--|:--|
| `title` | Titolo della card | *Calendario* |
| `layout` | `auto` (secondo la larghezza), `narrow` o `wide` | `auto` |
| `view` | Prima vista nella disposizione stretta: `day` o `month` | `day` |
| `compact` | Righe compatte | `false` |
| `read_only` | Sola consultazione: non si aggiunge né si cambia. Non è un permesso | `false` |
| `entities` | Mostra solo questi oggetti | tutti |
| `types` | Tipi accesi all'apertura: `weekly`, `once` | entrambi |
| `groups` | Gruppi di filtri: `name`, `icon`, `entities`; `off: true` per partire spento | nessuno |
| `other` | `false` per partire con **Altro** spento | `true` |

```yaml
type: custom:daybands-calendar-card
groups:
  - name: Riscaldamento
    icon: mdi:fire
    entities: [climate.soggiorno]
  - name: Natale
    icon: mdi:pine-tree
    entities: [switch.luci_natale, switch.alberetto_natale]
    off: true
```

## Schermi grandi
Da 640 pixel di larghezza in su le due card affiancano due cose: il calendario mese e giorno (e su due colonne
anche il modulo dell'evento e la voce che apri), la card settimanale l'elenco degli oggetti e il programma di quello scelto.

<p>
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/wide-it.png" width="420" alt="Card settimanale, larga">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/cal-wide-it.png" width="420" alt="Card calendario, larga">
</p>

- In una vista a **sezioni**, fai la sezione **larga due colonne**: le card occupano da sole tutta la sezione.
- Va bene anche una vista a **pannello**.
- Sul telefono tornano strette.

## Come si comporta

### La mano vince
Il motore agisce **solo all'inizio e alla fine** di una fascia: in mezzo non ripristina nulla.

| Caso | Cosa succede |
|:--|:--|
| Spegni a mano durante una fascia | resta spento; riparte dalla fascia successiva |
| Spegni e riaccendi a mano | alla fine **non** viene spento, a meno di *Alla fine spegni comunque* |
| Era già acceso quando comincia la fascia | alla fine non viene spento (stessa eccezione) |
| Più fasce sovrapposte | resta acceso finché almeno una lo richiede |
| Modifichi o sospendi durante una fascia | spegne ciò che aveva acceso e non è più richiesto |

### Accendi, spegni
Oltre ad *Accendi e spegni*, una fascia (e un evento del calendario) può fare una cosa sola, a un orario o con il
sole.

- **Accendi**: quello che accende **resta acceso** finché non lo spegni tu, un'automazione o un'altra
  programmazione. Chi su un oggetto ha una durata massima, lì non può usarlo.
- **Spegni**: spegne chiunque l'abbia acceso. Se non ha conferma riprova, a meno che in quel momento non ci sia
  una fascia in corso.
- Script e scene si eseguono e basta: non hanno né l'uno né l'altro.
- **Valori per uno script**: se lo script definisce dei `fields`, a ogni esecuzione (una voce settimanale, o un evento
  di una volta del calendario) si possono dare valori propri: numeri, scelte, testo, sì/no, un oggetto, un orario. Quello
  che lasci vuoto lo decide lo script col suo valore predefinito. Non c'è quando più script condividono la voce.

### Termostati
Una fascia di un `climate` imposta una **modalità** (solo quelle che il termostato ha) e una **temperatura** (con il suo
passo, i suoi limiti e la sua unità). Per un termostato i pulsanti sono **Fascia**, **Imposta** (una temperatura, senza
fine) e **Spegni**.

- **Fuori dalle fasce**, una regola per termostato, che si applica quando finisce una fascia: **Spento** (all'inizio),
  una **temperatura di riposo**, oppure **Auto**. Auto imposta solo la modalità automatica e non tocca la temperatura:
  il termostato torna al suo programma (con Tado, quello dell'app Tado). Compare solo per i termostati che hanno la
  modalità automatica; in un programma condiviso con uno che non ce l'ha, quello viene spento.
- All'inizio di una fascia il termostato viene impostato **anche se era già acceso**: la temperatura la decide la fascia.
- Una temperatura **cambiata a mano** durante la fascia resta fino alla fine; spento a mano, resta spento.
- **Fasce sovrapposte**: vale quella cominciata per ultima; quando finisce si torna all'altra.
- I termostati che hanno solo un intervallo (minima e massima) si accendono e si spengono soltanto.
- In un evento del calendario con termostati e altri oggetti, la temperatura va solo ai termostati.

### Solo se
Ogni fascia, script o scena può avere **una condizione**: un sensore binario, un helper, un interruttore, una luce o
un ventilatore che deve essere **acceso** oppure **spento**.

- Si controlla **quando la fascia comincia**. Se non è vera, la fascia salta e non parte più tardi.
- Se cambia durante la fascia non succede nulla: **non ferma l'acqua se comincia a piovere**.
- Se l'oggetto della condizione non è disponibile, la fascia salta.
- La card dice quale fascia di oggi è saltata e perché.
- **Template** (amministratori): al posto di un'entità, la condizione può essere un template di Home Assistant che dice
  vero o falso, per esempio `{{ is_state('sensor.pioggia', 'off') and states('sensor.mm') | float(0) < 1 }}`. **Prova**
  mostra cosa dà adesso. Un template che dà errore, o che non dice vero o falso, vale falso e la card lo scrive.
  Lo scrive solo un amministratore, anche in un evento del calendario.
- Per più condizioni, scrivile in un solo template (oppure uniscile in un sensore di Home Assistant).

### Alba e tramonto
- *Ora fine* è la prima volta quell'ora dopo l'inizio: lo stesso giorno, o il giorno dopo se è già passata.
- *Fino all'alba* è la prima alba dopo l'inizio, anche del giorno dopo.
- *Fino al tramonto* è quello dello stesso giorno: nei giorni in cui all'inizio è già passato, la fascia non parte.
- Lo scarto arriva a 12 ore, in anticipo o in ritardo.

### Riavvii e dispositivi irraggiungibili

| Caso | Cosa succede |
|:--|:--|
| Riavvio, fascia in corso non ancora applicata | acceso per il tempo che resta |
| Riavvio, fascia finita mentre HA era spento | spegne ciò che aveva acceso |
| Durante la fascia, ciò che aveva acceso risulta spento | lo lascia spento e ti avvisa |
| Oggetto non disponibile all'inizio | acceso quando torna, se la fascia è ancora in corso |
| Uno spegnimento non riesce | riprova dopo 1, 5 e 15 minuti e quando torna in linea, poi ti avvisa |
| Script o scena in ritardo di oltre 5 minuti | saltato |

### Attenzione, soprattutto con l'acqua
- **Se Home Assistant è spento quando una fascia finisce, l'oggetto resta acceso finché HA non riparte.** Con l'acqua
  usa una protezione sul dispositivo (su Tasmota, `PulseTime`).
- Se rimuovi l'integrazione, ciò che è acceso in quel momento **resta acceso**.
- Salvando una fascia che comprende l'ora attuale, l'oggetto si accende subito.
- La durata è tempo trascorso: 30 minuti restano 30 minuti anche la notte del cambio d'ora.

## Rimozione
Togli le card dalle plance, poi l'integrazione da **Dispositivi e servizi**, poi disinstallala da HACS.
I programmi vengono cancellati con l'integrazione.

## Timer dentro il relè
Per i relè Tasmota, [Tasmota Timers](https://github.com/giannisigalotti/ha-tasmota-timers) mostra e modifica i timer
tenuti **dentro il relè**, che continuano a funzionare anche con Home Assistant spento.

## Problemi e idee
Apri una [segnalazione](https://github.com/giannisigalotti/ha-daybands/issues).

## Altre integrazioni
Le altre integrazioni per Home Assistant dello stesso autore sono elencate nel [profilo GitHub](https://github.com/giannisigalotti).

## Licenza
MIT
