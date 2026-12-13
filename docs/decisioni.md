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
