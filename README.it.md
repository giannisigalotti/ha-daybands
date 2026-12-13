# Day Bands per Home Assistant

[English](README.md)

Programma dal telefono, a **fasce orarie**, qualsiasi oggetto di Home Assistant che non ha timer propri: valvole,
luci, pompe, ventilatori. A script e scene dai un orario. È Home Assistant a eseguire, quindi deve essere acceso.

<p>
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/day-it.png" width="260" alt="Vista Giorno">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/week-it.png" width="260" alt="Vista Settimana">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/edit-it.png" width="260" alt="Modifica di una fascia">
</p>

*Schermate con dati di esempio.*

## Cosa fa
- **A fasce** (acceso all'inizio, spento alla fine): `switch`, `light`, `fan`, `input_boolean`, `valve`.
- **A orario** (eseguiti una volta): `script`, `scene`.
- Vista **Giorno** e vista **Settimana**, dove i giorni uguali stanno su una sola riga.
- Orari fissi oppure **alba e tramonto** con scarto; fasce anche a cavallo della mezzanotte.
- **Solo se**: una fascia parte solo se un sensore o un interruttore è acceso, o spento.
- **Copia** su altri oggetti della card, agli stessi orari o in sequenza.
- **Programmi salvati** di un oggetto o di tutta la card.
- Si può sospendere il programma di un oggetto e nascondere quelli che non hanno nulla in programma.
- Leggero: nessun controllo a intervalli, un solo timer per il prossimo evento.
- Italiano e inglese, tema chiaro e scuro.

## La mano vince
Il motore agisce **solo all'inizio e alla fine** di una fascia: in mezzo non ripristina nulla.

| Caso | Cosa succede |
|:--|:--|
| Spegni a mano durante una fascia | resta spento; riparte dalla fascia successiva |
| Spegni e riaccendi a mano | alla fine **non** viene spento, a meno di *Alla fine spegni comunque* |
| Era già acceso quando comincia la fascia | alla fine non viene spento (stessa eccezione) |
| Più fasce sovrapposte | resta acceso finché almeno una lo richiede |
| Modifichi o sospendi durante una fascia | spegne ciò che aveva acceso e non è più richiesto |

## Solo se
Ogni fascia, script o scena può avere **una condizione**: un sensore binario, un helper, un interruttore, una luce o
un ventilatore che deve essere **acceso** oppure **spento**. Per esempio: solo se *Pioggia* è spento, solo se
*Giorno lavorativo* è acceso, solo se *Vacanza* è spento.

- Si controlla **quando la fascia comincia**. Se non è vera, la fascia salta e non parte più tardi.
- Se cambia durante la fascia non succede nulla: **non ferma l'acqua se comincia a piovere**.
- Se l'oggetto della condizione non è disponibile, la fascia salta.
- La card dice quale fascia di oggi è saltata e perché.
- Se servono più condizioni, uniscile in un sensore di Home Assistant.

## La card Calendario
`custom:daybands-calendar-card` mostra che cosa succede giorno per giorno: un **giorno** alla volta, con le frecce per
andare avanti e indietro fino a oggi, e il **mese**. Si aggiunge alla plancia come la card Day Bands (*Day Bands calendar*).

- **Schermi grandi:** quando la card è larga, mese e giorno stanno affiancati (si può anche forzare). Nelle plance
  usa una vista a pannello, o una sezione larga.
- **Aspetto** (editor della card): quali oggetti mostrare, con nome, icona e colore; righe compatte; solo consultazione,
  per un pannello a muro (nasconde i comandi, non è un permesso).
- **Alba e tramonto:** l'inizio e la fine di un evento possono seguire il sole, con anticipo o ritardo.
- **Ripeti ogni settimana** (solo amministratore): da "+ Aggiungi" si apre il programma settimanale dell'oggetto.
- **Eventi di una volta:** su una data precisa, con inizio, durata, una nota e "Solo se". Quelli conclusi sono segnati
  "fatto", si possono eliminare subito e a fine giornata si cancellano da soli.
- **Salta questa volta:** toglie una sola ripetizione, o un evento. Lo possono fare tutti, si vede chi è stato e si
  può annullare. Se è in corso, l'oggetto si spegne, se l'aveva acceso Day Bands.
- **Chi può aggiungere** (menu ⋯, solo amministratore): scegli gli oggetti su cui anche gli altri utenti possono
  creare eventi, e la durata massima. Ognuno modifica e cancella i propri. I programmi settimanali restano
  dell'amministratore. I permessi li controlla l'integrazione, non la card.
- Un oggetto con il programma sospeso non esegue nemmeno gli eventi di una volta.

## Riavvii e dispositivi irraggiungibili

| Caso | Cosa succede |
|:--|:--|
| Riavvio, fascia in corso non ancora applicata | accende per il tempo che resta |
| Riavvio, fascia finita mentre Home Assistant era spento | spegne ciò che aveva acceso |
| A metà fascia, ciò che aveva acceso risulta spento | lo lascia spento e avvisa |
| Oggetto non disponibile all'inizio | lo accende quando torna, se la fascia è ancora in corso |
| Spegnimento non riuscito | riprova dopo 1, 5 e 15 minuti e quando torna in linea, poi avvisa |
| Script o scena in ritardo di oltre 5 minuti | saltato |

## Attenzione, soprattutto con l'acqua
- **Se Home Assistant è spento quando finisce una fascia, l'oggetto resta acceso fino al riavvio.** Per l'acqua
  serve una protezione sul dispositivo (su Tasmota, `PulseTime`).
- Rimuovendo l'integrazione, ciò che è acceso in quel momento **resta acceso**.
- Salvando una fascia che comprende l'ora attuale, l'oggetto si accende subito.
- La durata è tempo reale: 30 minuti restano 30 minuti anche la notte del cambio d'ora.

## Requisiti
Home Assistant 2026.10 o successivo (sviluppato e provato con 2026.10 e 2026.12).

## Installazione
1. In HACS apri **⋮ → Repository personalizzati**, aggiungi `https://github.com/giannisigalotti/ha-daybands`
   con tipo *Integrazione*, poi scarica **Day Bands**.
2. Riavvia Home Assistant.
3. **Impostazioni → Dispositivi e servizi → Aggiungi integrazione → Day Bands**. Non c'è nulla da configurare.
4. Modifica una plancia, aggiungi la card **Day Bands** e scegli gli oggetti.

La card è registrata dall'integrazione: non serve aggiungere risorse alle plance.
Senza HACS, copia `custom_components/daybands` nella cartella `custom_components` e segui i passi 2–4.

## Come si usa
- Gli oggetti si scelgono nell'editor della card: **Modifica la plancia → Modifica** sotto la card →
  **Oggetti di questa card**.
- Tocca un oggetto per aprirlo, **+ Aggiungi** per una fascia nuova, poi scegli i giorni: senza giorni non parte.
- **Salva** e **Annulla** compaiono solo se hai modificato qualcosa.
- In **⋯** c'è il resto: *Alla fine spegni comunque*, copia, programmi salvati.
- Tutti vedono i programmi; **solo gli amministratori** li modificano.

I programmi appartengono all'**oggetto**, non alla card: due card che mostrano lo stesso oggetto vedono le stesse
fasce. Copia e programmi salvati portano le fasce, non la sospensione né *Alla fine spegni comunque*.

## Opzioni della card
| Opzione | Significato | Valore iniziale |
|:--|:--|:--|
| `title` | Titolo della card | nessuno |
| `view` | Vista iniziale: `day` (Giorno) o `week` (Settimana) | `day` |
| `show_view_switch` | Selettore Giorno / Settimana | acceso |
| `hide_idle` | All'apertura nasconde gli oggetti fermi (sospesi o senza giorni) | spento |
| `entities` | Oggetti della card, in ordine | |

Ogni oggetto è il suo ID, oppure `entity` con `name`, `icon` e `color`.

```yaml
type: custom:daybands-card
title: Giardino
entities:
  - valve.orto
  - entity: light.giardino
    name: Luci giardino
    color: amber
```

## Rimozione
Togli la card dalle plance, poi l'integrazione da **Dispositivi e servizi**, poi disinstallala da HACS.
Con l'integrazione si cancellano i programmi.

## Problemi e idee
Apri una [segnalazione](https://github.com/giannisigalotti/ha-daybands/issues).

## Licenza
MIT
