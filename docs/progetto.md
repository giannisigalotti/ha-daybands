# Progetto

## Pezzi
- Integrazione custom `daybands`: motore, archivio dei programmi, comandi websocket (scrittura solo per amministratori).
- Card Lovelace `custom:daybands-card`, servita e registrata dall'integrazione, con editor grafico.

## Dati
I programmi appartengono all'**oggetto**, non alla card: due card che mostrano lo stesso oggetto vedono le stesse fasce.
Salvati in HA (`Store`).

    entity_id: { enabled, always_off, items: [ { kind: "band" | "run",
                 mode: "time" | "sunrise" | "sunset", start (minuti o scarto), duration, days[7] da lunedì } ] }

Il tipo si ricava dal dominio:

| Tipo | Domini (prima versione) | Comando |
|:--|:--|:--|
| Fascia (acceso/spento) | switch, light, fan, input_boolean, valve | accendi a inizio, spegni a fine (per valve: apri/chiudi) |
| Esecuzione | script, scene | una volta, all'orario |

## Motore
Si calcola il **prossimo istante in cui deve succedere qualcosa** e si arma **un solo timer**
(`async_track_point_in_utc_time`). Si ricalcola quando:
- scatta il timer;
- cambia un programma;
- HA ha finito di avviarsi, o cambiano fuso o posizione.

Si ascoltano i cambi di stato **solo** degli oggetti che il motore ha acceso, o che aspetta tornino in linea.
Orari calcolati in ora locale e convertiti in UTC, con prove sui giorni di cambio dell'ora.
Alba e tramonto dalle funzioni astrali di HA.

Il motore agisce **solo all'inizio e alla fine** di una fascia: in mezzo non ripristina nulla, quindi non può
entrare in un ciclo con automazioni o comandi manuali.

## Cosa si ricorda su disco
- quali oggetti ha acceso lui, per quale fascia;
- quali fasce sono state interrotte a mano (fino alla loro fine);
- le esecuzioni già fatte.

Dato che il motore non spegne mai a metà fascia, uno spegnimento arrivato in quel tempo è per forza dell'utente
(o del dispositivo). "Non disponibile" non conta come intervento manuale.

## Casi
| Caso | Comportamento |
|:--|:--|
| Riavvio, fascia in corso mai applicata | accende per il tempo che resta |
| Riavvio, fascia finita mentre HA era spento, oggetto acceso dal motore | spegne |
| Riavvio a metà fascia, oggetto acceso dal motore ora spento | lascia spento e avvisa |
| Oggetto non disponibile all'inizio | applica quando torna, se la fascia è ancora in corso |
| Spegnimento non riuscito | ritenta a 1, 5 e 15 minuti e quando torna in linea, poi notifica |
| Fasce sovrapposte sullo stesso oggetto | resta acceso finché almeno una lo richiede |
| Programma modificato o sospeso durante una fascia | spegne ciò che aveva acceso e non è più richiesto |

**Limite da scrivere nel README:** se HA è spento quando finisce la fascia, l'oggetto resta acceso fino al riavvio.
Per l'acqua serve una protezione sul dispositivo (su Tasmota, `PulseTime`).

## Card
Da `ha-tasmota-timers`: viste Giorno e Settimana (giorni uguali raggruppati), fasce chiuse con una aperta alla volta,
Salva solo se serve, menu ⋯, copia su altri oggetti, programmi salvati, tasto per nascondere i fermi, contrasto sul tema scuro.
Di nuovo: nell'editor si scelgono entità e il tipo si capisce da solo; riga di stato per l'intervento manuale
("Spenta a mano: riprende domani"); "Alla fine spegni comunque" nel menu dell'oggetto.
Italiano e inglese.

## Passi, uno alla volta
1. Motore con prove a orologio simulato (riavvii, mezzanotte, cambio d'ora, intervento manuale).
2. Card in sola lettura.
3. Modifica.
4. Copia, programmi, script e scene.
5. Prova in casa, prima su un `input_boolean`, solo dopo su acqua.
6. Pubblicazione: repository, release, richiesta a HACS (ognuno solo con il via esplicito).
