// Day Bands calendar card: what happens day by day, one-off events and skips.
// The helpers are those of the Day Bands card, taken once it is defined.
// Everything is kept inside a function: the two files share no names.
(() => {

const TEXTS = {
  en: {
    title: "Calendar",
    day: "Day",
    month: "Month",
    dayBefore: "Day before",
    dayAfter: "Day after",
    backToday: "Back to today",
    next: "Next",
    loading: "Loading…",
    notLoaded: "Add the Day Bands integration first.",
    failed: "Could not read the calendar.",
    today: "Today",
    sinceYesterday: "since yesterday",
    tomorrow: "Tomorrow",
    nothing: "Nothing scheduled",
    add: "+ Add",
    back: "Calendar",
    once: "once",
    done: "done",
    skippedBy: (name) => `skipped by ${name}`,
    leftOut: (name) => `skipped: ${name}`,
    leftOutTemplate: "skipped: template",
    suspended: "suspended",
    for: "for",
    runs: "runs at",
    until: "until",
    newTitle: "New event",
    repeat: "Repeat",
    repeatHint: "Choose one or more objects, then open their weekly schedule.",
    editTitle: "Change the event",
    what: "What",
    several: "You can choose more than one.",
    when: "When",
    date: "Date…",
    start: "Start",
    duration: "Duration",
    minutes: "min",
    hours: "h",
    note: "Note",
    optional: "optional",
    longest: (name, time) => `${name}: ${time} at most.`,
    choose: "Choose what to switch on.",
    save: "Save",
    skip: "Skip this time",
    unskip: "Do not skip it any more",
    edit: "Change",
    remove: "Delete",
    program: "Open the weekly schedule",
    skipHint: "Only this time is left out. Everybody may do it, and it can be undone.",
    running: "It is running: skipping switches it off, if Day Bands switched it on.",
    over: "It is over.",
    weekly: "every week",
    addedBy: (name) => `added by ${name}`,
    confirmRemove: "Delete this event?",
    drop: "Delete from the weekly schedule",
    confirmDrop: (what, names) => `Delete "${what}" of ${names}?\nIt goes for every week, on all its days, not only on this date.`,
    monthHint: "Dots: weekly schedules. Circle: one-off events.",
    filterButton: "Filter",
    filterKind: "Type",
    filterWeekly: "Weekly",
    filterOnce: "One-off events",
    filterActive: "on",
    filterGroups: "Groups",
    filterOther: "Other",
    showAll: "Show all",
    hidden: (n) => (n === 1 ? "1 hidden" : `${n} hidden`),
    filteredOut: "Nothing to show with these filters",
    more: "More",
    permissions: "Who may add",
    permissionsHint: "Objects on which everybody may create one-off events, and for how long at most. Only administrators see this page.",
    most: "Longest, minutes",
    search: "Search in Home Assistant…",
    errors: {
      mixed: "Scripts and scenes go only with each other.",
      past: "That moment has already passed.",
      no_end: "On that day sunset has already passed at the start.",
      no_sun: "There is no sunrise or sunset on that day.",
      too_far: "Too far ahead: one year at most.",
      too_many: "There are too many events already.",
      not_allowed: "You may not add events on this object.",
      only_on: "Where there is a longest duration you cannot only switch on.",
      too_long: "Longer than allowed, also counting the events attached to it.",
      unauthorized: "Only who made it, or an administrator, may do this.",
      not_found: "It is not there any more.",
      invalid: "A value is not valid.",
      failed: "It did not work.",
    },
    editor: {
      title: "Title",
      layout: "Layout",
      view: "Initial view (narrow layout)",
      compact: "Compact rows",
      read_only: "View only: nothing can be added or changed",
      types: "Filters on when the card opens (none ticked: all)",
      groups: "Groups of filters",
      groupAdd: "+ Add a group",
      groupName: "Name",
      groupIcon: "Icon",
      groupObjects: "Objects",
      groupOn: "On when the card opens",
      groupRemove: "Delete the group",
      otherOn: "“Other” on when the card opens",
    },
    layouts: { auto: "Automatic, by width", narrow: "Always narrow", wide: "Always side by side" },
    objectsHint: "None chosen: everything is shown.",
  },
  it: {
    title: "Calendario",
    day: "Giorno",
    month: "Mese",
    dayBefore: "Giorno prima",
    dayAfter: "Giorno dopo",
    backToday: "Torna a oggi",
    next: "Prossimo",
    loading: "Lettura…",
    notLoaded: "Aggiungi prima l'integrazione Day Bands.",
    failed: "Lettura del calendario non riuscita.",
    today: "Oggi",
    sinceYesterday: "da ieri",
    tomorrow: "Domani",
    nothing: "Niente in programma",
    add: "+ Aggiungi",
    back: "Calendario",
    once: "una volta",
    done: "fatto",
    skippedBy: (name) => `saltata da ${name}`,
    leftOut: (name) => `saltata: ${name}`,
    leftOutTemplate: "saltata: template",
    suspended: "sospeso",
    for: "per",
    runs: "esegue alle",
    until: "fino alle",
    newTitle: "Nuovo evento",
    repeat: "Ripeti",
    repeatHint: "Scegli uno o più oggetti, poi apri il loro programma settimanale.",
    editTitle: "Modifica l'evento",
    what: "Cosa",
    several: "Puoi sceglierne più di uno.",
    when: "Quando",
    date: "Data…",
    start: "Inizio",
    duration: "Durata",
    minutes: "min",
    hours: "ore",
    note: "Nota",
    optional: "facoltativa",
    longest: (name, time) => `${name}: al massimo ${time}.`,
    choose: "Scegli che cosa accendere.",
    save: "Salva",
    skip: "Salta questa volta",
    unskip: "Non saltarla più",
    edit: "Modifica",
    remove: "Elimina",
    program: "Apri il programma settimanale",
    skipHint: "Salta solo questa volta. Lo possono fare tutti, e si può annullare.",
    running: "È in corso: saltandola si spegne, se l'ha acceso Day Bands.",
    over: "È già passata.",
    weekly: "ogni settimana",
    addedBy: (name) => `aggiunto da ${name}`,
    confirmRemove: "Eliminare questo evento?",
    drop: "Elimina dal programma settimanale",
    confirmDrop: (what, names) => `Eliminare "${what}" di ${names}?\nSparisce da tutte le settimane, in tutti i suoi giorni, non solo da questa data.`,
    monthHint: "Puntini: programmi settimanali. Cerchio: eventi di una volta.",
    filterButton: "Filtra",
    filterKind: "Tipo",
    filterWeekly: "Settimanali",
    filterOnce: "Eventi singoli",
    filterActive: "attivo",
    filterGroups: "Gruppi",
    filterOther: "Altro",
    showAll: "Mostra tutto",
    hidden: (n) => (n === 1 ? "1 nascosta" : `${n} nascoste`),
    filteredOut: "Niente da mostrare con questi filtri",
    more: "Altro",
    permissions: "Chi può aggiungere",
    permissionsHint: "Oggetti su cui tutti possono creare eventi di una volta, e per quanto al massimo. Solo l'amministratore vede questa pagina.",
    most: "Massimo, minuti",
    search: "Cerca in Home Assistant…",
    errors: {
      mixed: "Script e scene si scelgono solo tra loro.",
      past: "Quel momento è già passato.",
      no_end: "Quel giorno all'ora di inizio il tramonto è già passato.",
      no_sun: "Quel giorno non ci sono alba o tramonto.",
      too_far: "Troppo avanti: al massimo un anno.",
      too_many: "Ci sono già troppi eventi.",
      not_allowed: "Su questo oggetto non puoi aggiungere eventi.",
      only_on: "Dove c'è una durata massima non puoi solo accendere.",
      too_long: "Più lungo del consentito, contando anche gli eventi attaccati.",
      unauthorized: "Lo può fare solo chi l'ha creato, o un amministratore.",
      not_found: "Non c'è più.",
      invalid: "Un valore non è valido.",
      failed: "Operazione non riuscita.",
    },
    editor: {
      title: "Titolo",
      layout: "Disposizione",
      view: "Vista iniziale (disposizione stretta)",
      compact: "Righe compatte",
      read_only: "Solo consultazione: non si aggiunge e non si cambia nulla",
      types: "Filtri attivi all'apertura (nessuno spuntato: tutto)",
      groups: "Gruppi di filtri",
      groupAdd: "+ Aggiungi un gruppo",
      groupName: "Nome",
      groupIcon: "Icona",
      groupObjects: "Oggetti",
      groupOn: "Acceso all'apertura",
      groupRemove: "Elimina il gruppo",
      otherOn: "«Altro» acceso all'apertura",
    },
    layouts: { auto: "Automatica, secondo la larghezza", narrow: "Sempre stretta", wide: "Sempre affiancata" },
    objectsHint: "Nessuno scelto: si vede tutto.",
  },
  de: {
    title: "Kalender",
    day: "Tag",
    month: "Monat",
    dayBefore: "Tag davor",
    dayAfter: "Tag danach",
    backToday: "Zurück zu heute",
    next: "Nächstes",
    loading: "Wird geladen…",
    notLoaded: "Füge zuerst die Integration Day Bands hinzu.",
    failed: "Der Kalender konnte nicht gelesen werden.",
    today: "Heute",
    sinceYesterday: "seit gestern",
    tomorrow: "Morgen",
    nothing: "Nichts geplant",
    add: "+ Hinzufügen",
    back: "Kalender",
    once: "einmalig",
    done: "erledigt",
    skippedBy: (name) => `übersprungen von ${name}`,
    leftOut: (name) => `übersprungen: ${name}`,
    leftOutTemplate: "übersprungen: Template",
    suspended: "pausiert",
    for: "für",
    runs: "läuft um",
    until: "bis",
    newTitle: "Neuer Termin",
    repeat: "Wiederholen",
    repeatHint: "Wähle ein oder mehrere Objekte und öffne dann ihren Wochenplan.",
    editTitle: "Termin ändern",
    what: "Was",
    several: "Du kannst mehrere wählen.",
    when: "Wann",
    date: "Datum…",
    start: "Beginn",
    duration: "Dauer",
    minutes: "Min.",
    hours: "Std.",
    note: "Notiz",
    optional: "optional",
    longest: (name, time) => `${name}: höchstens ${time}.`,
    choose: "Wähle, was eingeschaltet werden soll.",
    save: "Speichern",
    skip: "Diesmal überspringen",
    unskip: "Nicht mehr überspringen",
    edit: "Ändern",
    remove: "Löschen",
    program: "Wochenplan öffnen",
    skipHint: "Nur dieses Mal fällt es aus. Alle dürfen das, und es lässt sich rückgängig machen.",
    running: "Es läuft: Überspringen schaltet es aus, wenn Day Bands es eingeschaltet hat.",
    over: "Es ist vorbei.",
    weekly: "jede Woche",
    addedBy: (name) => `hinzugefügt von ${name}`,
    confirmRemove: "Diesen Termin löschen?",
    drop: "Aus dem Wochenplan löschen",
    confirmDrop: (what, names) => `„${what}“ von ${names} löschen?\nEs gilt für jede Woche, an allen seinen Tagen, nicht nur an diesem Datum.`,
    monthHint: "Punkte: Wochenpläne. Kreis: einmalige Termine.",
    filterButton: "Filtern",
    filterKind: "Art",
    filterWeekly: "Wöchentlich",
    filterOnce: "Einmalige Termine",
    filterActive: "aktiv",
    filterGroups: "Gruppen",
    filterOther: "Sonstige",
    showAll: "Alle zeigen",
    hidden: (n) => (`${n} ausgeblendet`),
    filteredOut: "Mit diesen Filtern gibt es nichts zu zeigen",
    more: "Mehr",
    permissions: "Wer hinzufügen darf",
    permissionsHint: "Objekte, für die alle einmalige Termine anlegen dürfen, und wie lange höchstens. Nur Administratoren sehen diese Seite.",
    most: "Höchstdauer, Minuten",
    search: "In Home Assistant suchen…",
    errors: {
      mixed: "Skripte und Szenen gehen nur miteinander.",
      past: "Dieser Zeitpunkt ist schon vorbei.",
      no_end: "An diesem Tag ist die Sonne beim Beginn schon untergegangen.",
      no_sun: "An diesem Tag gibt es keinen Sonnenaufgang oder -untergang.",
      too_far: "Zu weit in der Zukunft: höchstens ein Jahr.",
      too_many: "Es gibt schon zu viele Termine.",
      not_allowed: "Für dieses Objekt darfst du keine Termine anlegen.",
      only_on: "Wo es eine Höchstdauer gibt, kannst du nicht nur einschalten.",
      too_long: "Länger als erlaubt, auch mit den daran hängenden Terminen.",
      unauthorized: "Nur wer es angelegt hat, oder ein Administrator, darf das.",
      not_found: "Es ist nicht mehr da.",
      invalid: "Ein Wert ist ungültig.",
      failed: "Hat nicht funktioniert.",
    },
    editor: {
      title: "Titel",
      layout: "Anordnung",
      view: "Erste Ansicht (schmale Anordnung)",
      compact: "Kompakte Zeilen",
      read_only: "Nur ansehen: nichts kann hinzugefügt oder geändert werden",
      types: "Beim Öffnen aktive Filter (keiner gewählt: alles)",
      groups: "Filtergruppen",
      groupAdd: "+ Gruppe hinzufügen",
      groupName: "Name",
      groupIcon: "Symbol",
      groupObjects: "Objekte",
      groupOn: "Beim Öffnen an",
      groupRemove: "Gruppe löschen",
      otherOn: "„Sonstige“ beim Öffnen an",
    },
    layouts: { auto: "Automatisch, nach Breite", narrow: "Immer schmal", wide: "Immer nebeneinander" },
    objectsHint: "Keine gewählt: alles wird gezeigt.",
  },
  nl: {
    title: "Agenda",
    day: "Dag",
    month: "Maand",
    dayBefore: "Dag ervoor",
    dayAfter: "Dag erna",
    backToday: "Terug naar vandaag",
    next: "Volgende",
    loading: "Laden…",
    notLoaded: "Voeg eerst de integratie Day Bands toe.",
    failed: "Kon de agenda niet lezen.",
    today: "Vandaag",
    sinceYesterday: "sinds gisteren",
    tomorrow: "Morgen",
    nothing: "Niets gepland",
    add: "+ Toevoegen",
    back: "Agenda",
    once: "eenmalig",
    done: "klaar",
    skippedBy: (name) => `overgeslagen door ${name}`,
    leftOut: (name) => `overgeslagen: ${name}`,
    leftOutTemplate: "overgeslagen: template",
    suspended: "gepauzeerd",
    for: "voor",
    runs: "draait om",
    until: "tot",
    newTitle: "Nieuwe gebeurtenis",
    repeat: "Herhalen",
    repeatHint: "Kies een of meer objecten en open dan hun weekschema.",
    editTitle: "Gebeurtenis wijzigen",
    what: "Wat",
    several: "Je kunt er meer dan één kiezen.",
    when: "Wanneer",
    date: "Datum…",
    start: "Begin",
    duration: "Duur",
    minutes: "min",
    hours: "uur",
    note: "Notitie",
    optional: "optioneel",
    longest: (name, time) => `${name}: maximaal ${time}.`,
    choose: "Kies wat aan moet.",
    save: "Opslaan",
    skip: "Deze keer overslaan",
    unskip: "Niet meer overslaan",
    edit: "Wijzigen",
    remove: "Verwijderen",
    program: "Weekschema openen",
    skipHint: "Alleen deze keer valt weg. Iedereen mag dat, en het kan ongedaan worden gemaakt.",
    running: "Het draait: overslaan zet het uit, als Day Bands het heeft aangezet.",
    over: "Het is voorbij.",
    weekly: "elke week",
    addedBy: (name) => `toegevoegd door ${name}`,
    confirmRemove: "Deze gebeurtenis verwijderen?",
    drop: "Uit het weekschema verwijderen",
    confirmDrop: (what, names) => `"${what}" van ${names} verwijderen?\nHet geldt voor elke week, op al zijn dagen, niet alleen op deze datum.`,
    monthHint: "Stippen: weekschema's. Cirkel: eenmalige gebeurtenissen.",
    filterButton: "Filteren",
    filterKind: "Soort",
    filterWeekly: "Wekelijks",
    filterOnce: "Eenmalig",
    filterActive: "actief",
    filterGroups: "Groepen",
    filterOther: "Overige",
    showAll: "Alles tonen",
    hidden: (n) => (`${n} verborgen`),
    filteredOut: "Niets te tonen met deze filters",
    more: "Meer",
    permissions: "Wie mag toevoegen",
    permissionsHint: "Objecten waarop iedereen eenmalige gebeurtenissen mag maken, en hoe lang maximaal. Alleen beheerders zien deze pagina.",
    most: "Maximaal, minuten",
    search: "Zoeken in Home Assistant…",
    errors: {
      mixed: "Scripts en scènes gaan alleen samen met elkaar.",
      past: "Dat moment is al voorbij.",
      no_end: "Op die dag is de zon bij het begin al onder.",
      no_sun: "Op die dag is er geen zonsopkomst of zonsondergang.",
      too_far: "Te ver vooruit: maximaal een jaar.",
      too_many: "Er zijn al te veel gebeurtenissen.",
      not_allowed: "Je mag voor dit object geen gebeurtenissen toevoegen.",
      only_on: "Waar een maximale duur geldt, kun je niet alleen aanzetten.",
      too_long: "Langer dan toegestaan, ook met de gebeurtenissen die eraan vastzitten.",
      unauthorized: "Alleen wie het heeft gemaakt, of een beheerder, mag dit.",
      not_found: "Het is er niet meer.",
      invalid: "Een waarde is ongeldig.",
      failed: "Het is niet gelukt.",
    },
    editor: {
      title: "Titel",
      layout: "Indeling",
      view: "Eerste weergave (smalle indeling)",
      compact: "Compacte rijen",
      read_only: "Alleen bekijken: niets kan worden toegevoegd of gewijzigd",
      types: "Filters aan bij openen (niets aangevinkt: alles)",
      groups: "Filtergroepen",
      groupAdd: "+ Groep toevoegen",
      groupName: "Naam",
      groupIcon: "Pictogram",
      groupObjects: "Objecten",
      groupOn: "Aan bij openen",
      groupRemove: "Groep verwijderen",
      otherOn: "‘Overige’ aan bij openen",
    },
    layouts: { auto: "Automatisch, op breedte", narrow: "Altijd smal", wide: "Altijd naast elkaar" },
    objectsHint: "Niets gekozen: alles wordt getoond.",
  },
  fr: {
    title: "Calendrier",
    day: "Jour",
    month: "Mois",
    dayBefore: "Jour précédent",
    dayAfter: "Jour suivant",
    backToday: "Revenir à aujourd'hui",
    next: "Prochain",
    loading: "Chargement…",
    notLoaded: "Ajoutez d'abord l'intégration Day Bands.",
    failed: "Impossible de lire le calendrier.",
    today: "Aujourd'hui",
    sinceYesterday: "depuis hier",
    tomorrow: "Demain",
    nothing: "Rien de programmé",
    add: "+ Ajouter",
    back: "Calendrier",
    once: "une fois",
    done: "fait",
    skippedBy: (name) => `sauté par ${name}`,
    leftOut: (name) => `sauté : ${name}`,
    leftOutTemplate: "sauté : modèle",
    suspended: "suspendu",
    for: "pendant",
    runs: "exécuté à",
    until: "jusqu'à",
    newTitle: "Nouvel événement",
    repeat: "Répéter",
    repeatHint: "Choisissez un ou plusieurs objets, puis ouvrez leur planning hebdomadaire.",
    editTitle: "Modifier l'événement",
    what: "Quoi",
    several: "Vous pouvez en choisir plusieurs.",
    when: "Quand",
    date: "Date…",
    start: "Début",
    duration: "Durée",
    minutes: "min",
    hours: "h",
    note: "Note",
    optional: "facultatif",
    longest: (name, time) => `${name} : ${time} au maximum.`,
    choose: "Choisissez quoi allumer.",
    save: "Enregistrer",
    skip: "Sauter cette fois",
    unskip: "Ne plus le sauter",
    edit: "Modifier",
    remove: "Supprimer",
    program: "Ouvrir le planning hebdomadaire",
    skipHint: "Seule cette fois est sautée. Tout le monde peut le faire, et cela peut être annulé.",
    running: "En cours : le sauter l'éteint, si Day Bands l'a allumé.",
    over: "C'est terminé.",
    weekly: "chaque semaine",
    addedBy: (name) => `ajouté par ${name}`,
    confirmRemove: "Supprimer cet événement ?",
    drop: "Supprimer du planning hebdomadaire",
    confirmDrop: (what, names) => `Supprimer « ${what} » de ${names} ?\nCela vaut pour chaque semaine, tous ses jours, pas seulement à cette date.`,
    monthHint: "Points : plannings hebdomadaires. Cercle : événements ponctuels.",
    filterButton: "Filtrer",
    filterKind: "Type",
    filterWeekly: "Hebdomadaires",
    filterOnce: "Ponctuels",
    filterActive: "actif",
    filterGroups: "Groupes",
    filterOther: "Autres",
    showAll: "Tout afficher",
    hidden: (n) => (n === 1 ? "1 masqué" : `${n} masqués`),
    filteredOut: "Rien à afficher avec ces filtres",
    more: "Plus",
    permissions: "Qui peut ajouter",
    permissionsHint: "Objets sur lesquels tout le monde peut créer des événements ponctuels, et pour combien de temps au maximum. Seuls les administrateurs voient cette page.",
    most: "Maximum, minutes",
    search: "Rechercher dans Home Assistant…",
    errors: {
      mixed: "Scripts et scènes ne vont qu'ensemble.",
      past: "Ce moment est déjà passé.",
      no_end: "Ce jour-là, le soleil est déjà couché au début.",
      no_sun: "Il n'y a ni lever ni coucher du soleil ce jour-là.",
      too_far: "Trop loin : un an au maximum.",
      too_many: "Il y a déjà trop d'événements.",
      not_allowed: "Vous ne pouvez pas ajouter d'événements sur cet objet.",
      only_on: "Là où il y a une durée maximale, on ne peut pas seulement allumer.",
      too_long: "Plus long que permis, en comptant aussi les événements qui y sont liés.",
      unauthorized: "Seul son auteur, ou un administrateur, peut le faire.",
      not_found: "Il n'existe plus.",
      invalid: "Une valeur n'est pas valide.",
      failed: "Cela n'a pas fonctionné.",
    },
    editor: {
      title: "Titre",
      layout: "Disposition",
      view: "Vue initiale (disposition étroite)",
      compact: "Lignes compactes",
      read_only: "Consultation seule : rien ne peut être ajouté ni modifié",
      types: "Filtres actifs à l'ouverture (aucun coché : tout)",
      groups: "Groupes de filtres",
      groupAdd: "+ Ajouter un groupe",
      groupName: "Nom",
      groupIcon: "Icône",
      groupObjects: "Objets",
      groupOn: "Actif à l'ouverture",
      groupRemove: "Supprimer le groupe",
      otherOn: "« Autres » actif à l'ouverture",
    },
    layouts: { auto: "Automatique, selon la largeur", narrow: "Toujours étroite", wide: "Toujours côte à côte" },
    objectsHint: "Aucun choisi : tout est affiché.",
  },
  es: {
    title: "Calendario",
    day: "Día",
    month: "Mes",
    dayBefore: "Día anterior",
    dayAfter: "Día siguiente",
    backToday: "Volver a hoy",
    next: "Próximo",
    loading: "Cargando…",
    notLoaded: "Añade primero la integración Day Bands.",
    failed: "No se pudo leer el calendario.",
    today: "Hoy",
    sinceYesterday: "desde ayer",
    tomorrow: "Mañana",
    nothing: "Nada programado",
    add: "+ Añadir",
    back: "Calendario",
    once: "una vez",
    done: "hecho",
    skippedBy: (name) => `omitido por ${name}`,
    leftOut: (name) => `omitido: ${name}`,
    leftOutTemplate: "omitido: plantilla",
    suspended: "en pausa",
    for: "durante",
    runs: "se ejecuta a las",
    until: "hasta",
    newTitle: "Nuevo evento",
    repeat: "Repetir",
    repeatHint: "Elige uno o más objetos y abre su horario semanal.",
    editTitle: "Cambiar el evento",
    what: "Qué",
    several: "Puedes elegir más de uno.",
    when: "Cuándo",
    date: "Fecha…",
    start: "Inicio",
    duration: "Duración",
    minutes: "min",
    hours: "h",
    note: "Nota",
    optional: "opcional",
    longest: (name, time) => `${name}: ${time} como máximo.`,
    choose: "Elige qué encender.",
    save: "Guardar",
    skip: "Omitir esta vez",
    unskip: "Dejar de omitirlo",
    edit: "Cambiar",
    remove: "Eliminar",
    program: "Abrir el horario semanal",
    skipHint: "Solo se omite esta vez. Cualquiera puede hacerlo, y se puede deshacer.",
    running: "Está en marcha: omitirlo lo apaga, si lo encendió Day Bands.",
    over: "Ya ha terminado.",
    weekly: "cada semana",
    addedBy: (name) => `añadido por ${name}`,
    confirmRemove: "¿Eliminar este evento?",
    drop: "Eliminar del horario semanal",
    confirmDrop: (what, names) => `¿Eliminar «${what}» de ${names}?\nVale para todas las semanas, en todos sus días, no solo en esta fecha.`,
    monthHint: "Puntos: horarios semanales. Círculo: eventos únicos.",
    filterButton: "Filtrar",
    filterKind: "Tipo",
    filterWeekly: "Semanales",
    filterOnce: "Eventos únicos",
    filterActive: "activo",
    filterGroups: "Grupos",
    filterOther: "Otros",
    showAll: "Mostrar todo",
    hidden: (n) => (n === 1 ? "1 oculto" : `${n} ocultos`),
    filteredOut: "Nada que mostrar con estos filtros",
    more: "Más",
    permissions: "Quién puede añadir",
    permissionsHint: "Objetos en los que cualquiera puede crear eventos únicos, y durante cuánto tiempo como máximo. Solo los administradores ven esta página.",
    most: "Máximo, minutos",
    search: "Buscar en Home Assistant…",
    errors: {
      mixed: "Scripts y escenas solo van entre sí.",
      past: "Ese momento ya ha pasado.",
      no_end: "Ese día el sol ya se ha puesto al inicio.",
      no_sun: "Ese día no hay amanecer ni atardecer.",
      too_far: "Demasiado lejos: un año como máximo.",
      too_many: "Ya hay demasiados eventos.",
      not_allowed: "No puedes añadir eventos en este objeto.",
      only_on: "Donde hay una duración máxima no se puede solo encender.",
      too_long: "Más largo de lo permitido, contando también los eventos unidos a él.",
      unauthorized: "Solo quien lo creó, o un administrador, puede hacerlo.",
      not_found: "Ya no existe.",
      invalid: "Un valor no es válido.",
      failed: "No ha funcionado.",
    },
    editor: {
      title: "Título",
      layout: "Disposición",
      view: "Vista inicial (disposición estrecha)",
      compact: "Filas compactas",
      read_only: "Solo ver: no se puede añadir ni cambiar nada",
      types: "Filtros activos al abrir (ninguno marcado: todo)",
      groups: "Grupos de filtros",
      groupAdd: "+ Añadir un grupo",
      groupName: "Nombre",
      groupIcon: "Icono",
      groupObjects: "Objetos",
      groupOn: "Activo al abrir",
      groupRemove: "Eliminar el grupo",
      otherOn: "«Otros» activo al abrir",
    },
    layouts: { auto: "Automática, según el ancho", narrow: "Siempre estrecha", wide: "Siempre lado a lado" },
    objectsHint: "Ninguno elegido: se muestra todo.",
  },
};

// Days asked for at first, and when those are not enough: a year, as far as events go.
const NEAR_DAYS = 60;
const FAR_DAYS = 366;
const MONTHS_AHEAD = 11;
// From this width the month and the chosen day are side by side.
const WIDE = 640;
const RETRY = 15000;
// As many as the integration takes in one event.
const MOST_TOGETHER = 20;

const define = (shared) => {
  const { DOMAINS, RUN_DOMAINS, DAY, STYLE, escapeHtml, clock, length, cssColor, nowIn, capital } = shared;
  const { entriesOf, Editor, conditions, conditionText, stateWord, stepDuration, typedDuration, durationField, typedBoxes, textsOf, matching, typesHtml, ofType, variablesHtml, setVariable, fieldsOf, templateName, templateHtml, templateTest, LISTED } = shared;
  const { MODE_COLORS, isClimate, climateOf, clampTemperature, defaultTarget, degrees, targetText } = shared;
  const { ownLook, lookToImport, LOOK_COLORS } = shared;

  const textsFor = (hass) => TEXTS[(hass?.locale?.language || hass?.language || "en").slice(0, 2)] || TEXTS.en;

  // Dates are "YYYY-MM-DD" in the zone of Home Assistant; arithmetic is done in UTC.
  const toUtc = (date) => new Date(`${date}T00:00:00Z`);
  const addDays = (date, days) => new Date(toUtc(date).getTime() + days * 86400000).toISOString().slice(0, 10);
  const daysBetween = (from, to) => Math.round((toUtc(to) - toUtc(from)) / 86400000);
  const weekdayOf = (date) => (toUtc(date).getUTCDay() + 6) % 7;
  const dateText = (date, language, options) =>
    new Intl.DateTimeFormat(language, { timeZone: "UTC", ...options }).format(toUtc(date));

  // The 4 to 6 weeks that show a month, Monday first. `month` is "YYYY-MM".
  const monthCells = (month) => {
    const first = `${month}-01`;
    const start = addDays(first, -weekdayOf(first));
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const date = addDays(start, i);
      if (i % 7 === 0 && i && date.slice(0, 7) !== month) break;
      cells.push({ date, out: date.slice(0, 7) !== month });
    }
    return cells;
  };

  const shiftMonth = (month, by) => {
    const date = toUtc(`${month}-01`);
    date.setUTCMonth(date.getUTCMonth() + by);
    return date.toISOString().slice(0, 7);
  };

  // How many days, today included, to ask for: enough for the month or the day shown.
  const daysNeeded = (today, month, day, far) => {
    if (month) {
      const cells = monthCells(month);
      return Math.max(far ? FAR_DAYS : NEAR_DAYS, daysBetween(today, cells[cells.length - 1].date) + 1);
    }
    return far || daysBetween(today, day || today) >= NEAR_DAYS ? FAR_DAYS : NEAR_DAYS;
  };

  // Occurrences by local day; what still runs from yesterday is under today, and
  // goes away once it is over.
  const byDay = (occurrences, timeZone, today, now = Date.now()) => {
    const days = new Map();
    for (const occurrence of occurrences) {
      let { date } = nowIn(timeZone, new Date(occurrence.start));
      if (date < today) {
        if (isOver(occurrence, now)) continue;
        date = today;
      }
      if (!days.has(date)) days.set(date, []);
      days.get(date).push(occurrence);
    }
    return new Map([...days].sort(([a], [b]) => a.localeCompare(b)));
  };

  // The groups that can be switched: those with a name and some objects. Two
  // with the same name are one.
  const groupsOf = (config) => {
    const groups = new Map();
    for (const { name, icon, entities, off } of config.groups || []) {
      if (!name?.trim() || !entities?.length) continue;
      const key = `g:${name.trim()}`;
      const group = groups.get(key) || { key, name: name.trim(), icon: "", entities: [], off: false };
      groups.set(key, { ...group, icon: group.icon || icon || "", entities: [...group.entities, ...entities], off: group.off || Boolean(off) });
    }
    return [...groups.values()];
  };

  // What the filters of the card leave: its type is on, and so is one of the
  // groups of its object, or "other" when it has none. A one-off event is what
  // has an event.
  const filtered = (occurrences, hidden, groups = []) => {
    if (!hidden.size) return occurrences;
    return occurrences.filter((o) => {
      if (hidden.has(o.event_id ? "once" : "weekly")) return false;
      if (!groups.length) return true;
      const mine = groups.filter((group) => group.entities.includes(o.entity_id));
      return mine.length ? mine.some((group) => !hidden.has(group.key)) : !hidden.has("other");
    });
  };

  // Off when the card opens: the types its configuration does not tick (none
  // ticked is all), and the groups it says.
  const hiddenByDefault = (config) => {
    const groups = groupsOf(config);
    return [
      ...(config.types?.length ? ["weekly", "once"].filter((type) => !config.types.includes(type)) : []),
      ...groups.filter((group) => group.off).map((group) => group.key),
      ...(groups.length && config.other === false ? ["other"] : []),
    ];
  };

  const whenText = (occurrence, timeZone, t, date, does) => {
    const start = nowIn(timeZone, new Date(occurrence.start));
    const minutes = Math.round((Date.parse(occurrence.end) - Date.parse(occurrence.start)) / 60000);
    if (occurrence.action) return `${does?.[occurrence.action] || occurrence.action} ${clock(start.minutes)}`;
    if (!minutes) return `${t.runs} ${clock(start.minutes)}`;
    if (date && start.date < date) return `${t.sinceYesterday}, ${t.until} ${clock(nowIn(timeZone, new Date(occurrence.end)).minutes)}`;
    return `${clock(start.minutes)} ${t.for} ${length(minutes)}`;
  };

  // " until 09:30", after the time of something that lasts, when it began that day.
  const endOf = (occurrence, timeZone, t, date) => {
    const start = nowIn(timeZone, new Date(occurrence.start));
    if (occurrence.action || Date.parse(occurrence.end) <= Date.parse(occurrence.start) || (date && start.date < date)) return "";
    // The words stay with the hour when the line breaks.
    return ` ${`${t.until} ${clock(nowIn(timeZone, new Date(occurrence.end)).minutes)}`.replaceAll(" ", "\u00a0")}`;
  };

  const isOver = (occurrence, now) => Math.max(Date.parse(occurrence.start), Date.parse(occurrence.end)) <= now;

  // What this user may do with an occurrence. The engine checks it again.
  const actionsFor = (occurrence, user, now = Date.now()) => {
    const weekly = !occurrence.event_id;
    const program = weekly && user.admin ? ["program", "drop"] : [];
    const mine = !weekly && (user.admin || occurrence.event.user_id === user.id);
    // Once it is over, a one-off event can still be cleared away before midnight.
    if (isOver(occurrence, now)) return [...(mine ? ["delete"] : []), ...program];
    const skip = occurrence.suspended ? [] : [occurrence.skipped_by ? "unskip" : "skip"];
    return [...skip, ...(mine ? ["edit", "delete"] : []), ...program];
  };

  // What goes together: the same event on more objects, or the same moment of a
  // weekly program they share.
  const togetherId = (occurrence) => {
    if (occurrence.event?.group) return `${occurrence.event.group}@${occurrence.start}`;
    return occurrence.group ? `${occurrence.group}@${occurrence.key}` : null;
  };

  // It comes once for each object: here it is one, shown by the first whose
  // schedule is not suspended.
  const oneEach = (occurrences) => {
    const rows = new Map();
    for (const occurrence of occurrences) {
      const id = togetherId(occurrence) || occurrence;
      if (!rows.has(id) || (rows.get(id).suspended && !occurrence.suspended)) rows.set(id, occurrence);
    }
    return [...rows.values()];
  };

  const EXTRA = `
    .filters { display: flex; flex-direction: column; gap: 8px; }
    .chips { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .chips > span { min-width: 40px; font-size: 13px; color: var(--db-muted); }
    .chips button, .filters .open { min-height: 36px; padding: 0 14px; border-radius: 18px; font-size: 14px; border: 1px solid var(--divider-color); }
    .chips button[aria-pressed="true"] { border-color: var(--primary-color); color: var(--primary-color);
      background: color-mix(in srgb, var(--primary-color) 14%, transparent); }
    .chips button[aria-pressed="false"] { color: var(--db-muted); }
    .chips ha-icon { --mdc-icon-size: 16px; margin-right: 6px; }
    .filters .open { align-self: flex-start; }
    .hidden-count { display: flex; justify-content: flex-end; align-items: center; gap: 12px; font-size: 13px; color: var(--db-muted); }
    .icons { display: flex; flex: none; }
    .icons .icon { background: color-mix(in srgb, var(--object) 22%, var(--card-background-color)); }
    .icons .icon + .icon { margin-left: -14px; }
    .ev { display: flex; box-sizing: border-box; align-items: center; gap: 12px; text-align: left; width: 100%; padding: 10px 12px; border-radius: 14px; background: var(--db-surface); }
    .ev.off .icon, .ev.off .title { opacity: .55; }
    .tag { flex: none; max-width: 45%; font-size: 11px; font-weight: 600; border-radius: 10px; padding: 3px 8px; background: var(--primary-color); color: var(--text-primary-color); }
    .tag.warn { background: var(--warning-color); color: #1c1c1c; }
    .tag.done { background: transparent; border: 1px solid var(--db-muted); color: var(--db-muted); }
    h4 { margin: 8px 0 0; font-size: 13px; color: var(--db-muted); }
    .nav { display: flex; justify-content: space-between; align-items: center; }
    .nav button { width: 44px; height: 44px; font-size: 22px; }
    .nav button.date { width: auto; font-size: inherit; font-weight: 700; color: var(--primary-color); }
    .grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px; text-align: center; }
    .grid .letter { width: auto; }
    .grid button { height: 44px; border-radius: 10px; font-size: 14px; border: 1px solid transparent; }
    .grid button.today { border-color: var(--primary-text-color); }
    .grid button[aria-pressed="true"] { background: var(--primary-color); color: var(--text-primary-color); }
    .grid .out { visibility: hidden; }
    .dots-row { display: flex; justify-content: center; align-items: center; gap: 3px; height: 8px; }
    .dots-row i { width: 5px; height: 5px; border-radius: 3px; }
    .dots-row i.ring { width: 4px; height: 4px; border: 2px solid currentColor; border-radius: 5px; }
    .when button { font-size: 14px; }
    .text { font: inherit; box-sizing: border-box; min-height: 44px; padding: 8px 12px; border-radius: 12px; min-width: 0; flex: 1;
      color: var(--primary-text-color); background: var(--card-background-color); border: 1px solid var(--divider-color); }
    .list { display: flex; flex-direction: column; gap: 8px; }
    .list .target[aria-pressed="true"] { outline: 1px solid var(--primary-color); }
    .page { display: flex; flex-direction: column; gap: 10px; width: 100%; max-width: 560px; margin: 0 auto; }
    .page.big { max-width: 960px; }
    .weekly { --ha-card-border-width: 0px; --ha-card-box-shadow: none; }
    .top { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .top h2 { margin: 0; }
    .wide { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 24px; align-items: start; }
    .wide > div { display: flex; flex-direction: column; gap: 10px; }
    .wide h4 { min-height: 44px; margin: 0; display: flex; align-items: center; font-size: 15px; }
    div.ev { cursor: default; }
    .compact .ev { gap: 8px; padding: 4px 10px; border-radius: 10px; }
    .compact .ev .icon { width: 26px; height: 26px; --mdc-icon-size: 16px; }
    .compact .ev .title { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 8px; }
    .compact .ev .name { font-size: 14px; }
    .menu { border-radius: 14px; padding: 0 14px; background: var(--db-surface); }
    .menu button { display: block; width: 100%; min-height: 48px; text-align: left; }
    .menu button + button { border-top: 1px solid var(--divider-color); }
    .menu button.remove { color: var(--error-color); }
    .allow { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 14px; background: var(--db-surface); }
    .allow input.minutes { width: 76px; font-size: 16px; }
    .label.thermostats { border-top: 1px solid var(--divider-color); padding-top: 12px; font-weight: 600; color: var(--primary-text-color); }
  `;

  class DayBandsCalendarCard extends HTMLElement {
    static getStubConfig() {
      return {};
    }

    static getConfigElement() {
      return document.createElement("daybands-calendar-card-editor");
    }

    setConfig(config) {
      this._config = { view: "day", layout: "auto", ...config };
      // The objects listed are the only ones shown; none listed means all.
      this._entries = entriesOf(this._config);
      this._wide = this._config.layout === "wide";
      this._view = this._config.view === "month" ? "month" : "day";
      this._unsubscribe();
      this._data = null;
      this._page = null;
      this._month = null;
      this._selected = null;
      // The day of the day view; null is today, whatever day that becomes.
      this._day = null;
      this._far = false;
      this._menu = false;
      this._groups = groupsOf(this._config);
      this._hidden = this._readHidden();
      this._filtersOpen = false;
      if (this._hass) this._subscribe();
    }

    // Cards have no id: the page, the title and the objects tell them apart.
    get _storageKey() {
      const what = [this._config.title || "", ...this._entries.map((entry) => entry.entity)];
      return `daybands-calendar:${window.location?.pathname || ""}:${what.join(",")}`;
    }

    // What is switched off on this device, so that a filter added later is on. A
    // new default in the configuration wins over the choice made before it.
    _readHidden() {
      const usual = hiddenByDefault(this._config);
      try {
        const kept = JSON.parse(window.localStorage.getItem(this._storageKey));
        // A group that is gone leaves nothing switched off behind.
        const known = new Set(["weekly", "once", "other", ...this._groups.map((group) => group.key)]);
        if (kept && kept.usual === usual.join()) return new Set(kept.off.filter((key) => known.has(key)));
      } catch {
        // Nothing kept, or nothing to keep it in.
      }
      return new Set(usual);
    }

    _setHidden(hidden) {
      this._hidden = hidden;
      try {
        const usual = hiddenByDefault(this._config).join();
        window.localStorage.setItem(this._storageKey, JSON.stringify({ usual, off: [...hidden] }));
      } catch {
        // No storage on this device: the choice lasts as long as the page.
      }
    }

    get _visible() {
      return filtered(this._data.occurrences, this._hidden, this._groups);
    }

    set hass(hass) {
      const first = !this._hass;
      this._hass = hass;
      if (this._child) this._child.hass = hass;
      if (first) this._subscribe();
    }

    getCardSize() {
      return 8;
    }

    // In a sections view it takes the whole section: give the section more
    // columns and the card has the room to go side by side.
    getGridOptions() {
      return { columns: "full", min_columns: 6 };
    }

    _measure(width) {
      const layout = this._config?.layout;
      // Hidden elements have no width: the last layout stays.
      const wide = layout === "wide" || (layout === "auto" && (width ? width >= WIDE : this._wide));
      if (wide === this._wide) return;
      this._wide = wide;
      if (this._hass && this.shadowRoot) this._show();
    }

    connectedCallback() {
      this._timer = setInterval(() => this._tick(), 60000);
      this._resizes ||= new ResizeObserver(([entry]) => this._measure(entry.contentRect.width));
      this._resizes.observe(this);
      if (this._hass && !this._subscription) this._subscribe();
    }

    disconnectedCallback() {
      clearInterval(this._timer);
      this._resizes?.disconnect();
      this._unsubscribe();
    }

    get _today() {
      return nowIn(this._hass.config.time_zone).date;
    }

    _tick() {
      if (this._data && this._today !== this._date) {
        // A panel on a wall goes back to today by itself.
        this._selected = null;
        this._month = null;
        this._subscribe();
      }
      else this._refresh();
    }

    _refresh() {
      // The weekly card looks after itself, also when it is beside the form.
      if (this.shadowRoot?.activeElement?.tagName === "INPUT" || this._page?.type === "program" || this._inline) return;
      this._render();
    }

    _unsubscribe() {
      this._request = (this._request || 0) + 1;
      clearTimeout(this._retry);
      this._subscription?.then((unsubscribe) => unsubscribe()).catch(() => {});
      this._subscription = null;
    }

    _subscribe() {
      if (!this._config) return;
      this._unsubscribe();
      this._error = null;
      this._date = this._today;
      this._month ||= this._date.slice(0, 7);
      this._days = this._needed();
      this._refresh();
      const request = this._request;
      this._subscription = this._hass.connection.subscribeMessage(
        (data) => {
          if (request !== this._request) return;
          const shown = new Set(this._entries.map((entry) => entry.entity));
          // An event is changed as a whole, also the objects this card does not show.
          this._all = data.occurrences;
          this._data = shown.size ? { ...data, occurrences: data.occurrences.filter((o) => shown.has(o.entity_id)) } : data;
          this._importLooks();
          if (!this._widen()) this._refresh();
        },
        { type: "daybands/agenda", days: this._days },
      );
      this._subscription.catch((err) => {
        if (request !== this._request) return;
        this._subscription = null;
        this._error = err?.code === "not_loaded" || err?.code === "unknown_command" ? "notLoaded" : "failed";
        this._render();
        // Opened while Home Assistant is still starting: the integration comes a little later.
        if (this.isConnected) this._retry = setTimeout(() => this._subscribe(), RETRY);
      });
    }

    get _shown() {
      const today = this._today;
      return this._day > today ? this._day : today;
    }

    // The month is on screen: as a view of its own, or beside the day.
    get _monthShown() {
      return this._wide || this._view === "month";
    }

    _needed() {
      const month = this._monthShown ? this._month : null;
      return daysNeeded(this._today, month, this._shown, this._far);
    }

    // With nothing on the day shown or after it, look further ahead. True if it asked again.
    _widen() {
      if (this._far || this._monthShown || !this._data) return false;
      const days = byDay(this._visible, this._hass.config.time_zone, this._today);
      if ([...days.keys()].some((date) => date >= this._shown)) return false;
      this._far = true;
      this._subscribe();
      return true;
    }

    // Draws, asking first for the days that are missing.
    _show() {
      if (this._needed() > this._days) this._subscribe();
      else if (!this._widen()) this._render();
    }

    _goTo(date) {
      this._day = date > this._today ? date : null;
      this._show();
    }

    // With room, the weekly schedule of the object stays beside the choice of it.
    get _inline() {
      const page = this._page;
      // Of one object at once; of several when the choice is made.
      return Boolean(this._wide && page?.type === "form" && page.weekly && (page.entities.length === 1 || (page.go && page.entities.length)));
    }

    // Of one object, or the one program that several are to share.
    _weeklyCard(entities) {
      const card = document.createElement("daybands-card");
      // All that could be chosen go along, for who changes the objects from there.
      const all = [...new Set([...entities, ...this._choices("")])];
      card.setConfig({
        entities: all.map((entity) => this._entry(entity) || entity),
        open: entities[0],
        show_view_switch: false,
        ...(entities.length > 1 ? { group: entities } : {}),
      });
      card.hass = this._hass;
      return card;
    }

    // ----- Pieces -----

    _entry(entity) {
      return this._entries.find((entry) => entry.entity === entity);
    }

    // The same name, icon and colour as in every other card.
    _own(entity) {
      return ownLook(this._data?.looks, this._entry(entity) || { entity });
    }

    _look(entity) {
      const domain = entity.split(".")[0];
      const state = this._hass.states[entity];
      const own = this._own(entity);
      return {
        name: this._stateName(entity),
        icon: own.icon || state?.attributes.icon || DOMAINS[domain].icon,
        color: cssColor(own.color, LOOK_COLORS[own.color] || DOMAINS[domain].color),
      };
    }

    _stateName = (entity) => this._own(entity).name || this._hass.states[entity]?.attributes.friendly_name || entity;

    // What this card had in its configuration goes into Day Bands, once.
    _importLooks() {
      if (this._imported || !this._hass.user?.is_admin || !this._data?.looks) return;
      this._imported = true;
      for (const entry of this._entries) {
        const look = lookToImport(this._data.looks, entry);
        if (look) this._hass.callWS({ type: "daybands/look_save", entity_id: entry.entity, look, only_new: true }).catch(() => {});
      }
    }

    _iconHtml(entity) {
      const { icon, color } = this._look(entity);
      return `<span class="icon" style="--object:${color}"><ha-icon icon="${escapeHtml(icon)}"></ha-icon></span>`;
    }

    // The occurrences of the same event on its other objects, this one included.
    _together(occurrence) {
      const id = togetherId(occurrence);
      return id ? this._all.filter((o) => togetherId(o) === id) : [occurrence];
    }

    _occurrenceHtml(occurrence, date, clickable = true) {
      const t = textsFor(this._hass);
      const base = textsOf(this._hass);
      const members = this._together(occurrence);
      const parts = [whenText(occurrence, this._hass.config.time_zone, t, date, textsOf(this._hass).action.switches)];
      // What a thermostat is set to, when it is one.
      if (occurrence.target && occurrence.action !== "off" && members.some((o) => isClimate(o.entity_id))) {
        parts[0] += ` ${base.climate.at} ${targetText(occurrence.target, base)}`;
      }
      parts[0] += endOf(occurrence, this._hass.config.time_zone, t, date);
      if (occurrence.only_if) parts.push(conditionText(occurrence, base, this._stateName));
      if (occurrence.event?.note) parts.push(occurrence.event.note);
      else if (occurrence.event) parts.push(occurrence.event.user_name);
      let tag = occurrence.event_id ? `<span class="tag">${escapeHtml(t.once)}</span>` : "";
      let off = true;
      if (occurrence.skipped_by !== null) tag = `<span class="tag warn">${escapeHtml(t.skippedBy(occurrence.skipped_by))}</span>`;
      else if (occurrence.left_out) tag = `<span class="tag warn">${escapeHtml(occurrence.left_out.template ? t.leftOutTemplate : t.leftOut(this._stateName(occurrence.left_out.entity_id)))}</span>`;
      else if (members.every((o) => o.suspended)) tag = `<span class="tag warn">${escapeHtml(t.suspended)}</span>`;
      else if ((off = isOver(occurrence, Date.now())) && occurrence.event_id) tag = `<span class="tag done">${escapeHtml(t.done)}</span>`;
      clickable &&= !this._config.read_only;
      const element = clickable ? "button" : "div";
      const act = clickable ? `data-act="show" data-value="${escapeHtml(`${occurrence.entity_id}|${occurrence.key}`)}"` : "";
      const names = members.map((o) => this._look(o.entity_id).name);
      const name = names.length > 2 ? `${names.slice(0, 2).join(", ")} +${names.length - 2}` : names.join(", ");
      const icons = members.slice(0, 3).map((o) => this._iconHtml(o.entity_id)).join("");
      return `<${element} class="ev${off ? " off" : ""}" ${act}>${members.length > 1 ? `<span class="icons">${icons}</span>` : icons}
        <span class="title"><span class="name">${escapeHtml(name)}</span>
        <span class="times">${escapeHtml(parts.join(" · "))}</span></span>${tag}</${element}>`;
    }

    _dayTitle(date) {
      const t = textsFor(this._hass);
      const language = this._hass.locale?.language || "en";
      const text = dateText(date, language, { weekday: "long", day: "numeric", month: "long" });
      const away = daysBetween(this._today, date);
      if (away === 0) return `${t.today}, ${text}`;
      if (away === 1) return `${t.tomorrow}, ${text}`;
      return capital(text);
    }

    // Who is not an administrator adds only where it was allowed.
    get _canAdd() {
      return !this._config.read_only && this._choices("").length > 0;
    }

    _addButton() {
      return this._canAdd ? `<button class="panel-save" data-act="new">${escapeHtml(textsFor(this._hass).add)}</button>` : "";
    }

    // How many rows of a day the filters take away.
    _hiddenOn(date) {
      if (!this._hidden.size) return 0;
      const rows = (occurrences) =>
        oneEach(byDay(occurrences, this._hass.config.time_zone, this._today).get(date) || []).length;
      return rows(this._data.occurrences) - rows(this._visible);
    }

    _emptyHtml(date) {
      const t = textsFor(this._hass);
      return `<div class="hint">${escapeHtml(this._hiddenOn(date) ? t.filteredOut : t.nothing)}</div>`;
    }

    // Always open where there is room; behind a button on a narrow card.
    _filtersHtml() {
      const t = textsFor(this._hass);
      const count = this._hiddenOn(this._monthShown ? this._monthDay : this._shown);
      const state = count ? t.hidden(count) : this._hidden.size ? t.filterActive : "";
      const chip = (value, label, icon) =>
        `<button data-act="filter" data-value="${escapeHtml(value)}" aria-pressed="${!this._hidden.has(value)}">${
          icon ? `<ha-icon icon="${escapeHtml(icon)}"></ha-icon>` : ""
        }${escapeHtml(label)}</button>`;
      const grouped = new Set(this._groups.flatMap((group) => group.entities));
      const other = this._data.occurrences.some((o) => !grouped.has(o.entity_id));
      const groups = this._groups.length
        ? `<div class="chips"><span>${escapeHtml(t.filterGroups)}</span>${this._groups
            .map((group) => chip(group.key, group.name, group.icon))
            .join("")}${other ? chip("other", t.filterOther) : ""}</div>`
        : "";
      const toggle = this._wide
        ? ""
        : `<button class="open" data-act="filters" aria-expanded="${this._filtersOpen}">${escapeHtml(
            !this._filtersOpen && state ? `${t.filterButton} · ${state}` : t.filterButton,
          )}</button>`;
      const rows =
        this._wide || this._filtersOpen
          ? `<div class="chips"><span>${escapeHtml(t.filterKind)}</span>${chip("weekly", t.filterWeekly)}${chip("once", t.filterOnce)}</div>${groups}`
          : "";
      const reset =
        this._hidden.size && (this._wide || this._filtersOpen)
          ? `<div class="hidden-count">${count ? `<span>${escapeHtml(t.hidden(count))}</span>` : ""}<button class="link" data-act="show-all">${escapeHtml(t.showAll)}</button></div>`
          : "";
      return `<div class="filters">${toggle}${rows}${reset}</div>`;
    }

    _dayHtml() {
      const t = textsFor(this._hass);
      const today = this._today;
      const shown = this._shown;
      const language = this._hass.locale?.language || "en";
      const days = byDay(this._visible, this._hass.config.time_zone, today);
      const found = days.get(shown) || [];
      const next = found.length ? null : [...days.keys()].find((date) => date > shown);
      const step = (by, label, arrow, disabled) =>
        `<button data-act="step" data-value="${by}" aria-label="${escapeHtml(label)}" ${disabled ? "disabled" : ""}>${arrow}</button>`;
      const name = escapeHtml(this._dayTitle(shown));
      const title =
        shown === today ? `<b>${name}</b>` : `<button class="date" data-act="today" title="${escapeHtml(t.backToday)}">${name}</button>`;
      const list = oneEach(found).map((o) => this._occurrenceHtml(o, shown)).join("");
      const further = next
        ? `<button class="link" data-act="goto" data-value="${next}">${escapeHtml(t.next)}: ${escapeHtml(dateText(next, language, { weekday: "long", day: "numeric", month: "long" }))} ›</button>`
        : "";
      return `<div class="nav">${step(-1, t.dayBefore, "‹", shown <= today)}${title}${step(1, t.dayAfter, "›", shown >= addDays(today, FAR_DAYS - 1))}</div>
        ${list || this._emptyHtml(shown)}${further}${this._addButton()}`;
    }

    // The day chosen in the month, or a sensible one of the month shown.
    get _monthDay() {
      const today = this._today;
      if (this._selected?.slice(0, 7) === this._month) return this._selected;
      return this._month === today.slice(0, 7) ? today : `${this._month}-01`;
    }

    _monthHtml() {
      return `${this._gridHtml()}${this._selectedHtml()}`;
    }

    _wideHtml() {
      return `<div class="wide"><div>${this._gridHtml()}</div><div>${this._selectedHtml()}</div></div>`;
    }

    _selectedHtml() {
      const t = textsFor(this._hass);
      const today = this._today;
      const selected = this._monthDay;
      const shown = byDay(this._visible, this._hass.config.time_zone, today).get(selected) || [];
      return `<h4>${escapeHtml(this._dayTitle(selected))}</h4>
        ${oneEach(shown).map((o) => this._occurrenceHtml(o, selected)).join("") || this._emptyHtml(selected)}
        ${selected >= today ? this._addButton() : ""}`;
    }

    _gridHtml() {
      const t = textsFor(this._hass);
      const base = textsOf(this._hass);
      const today = this._today;
      const language = this._hass.locale?.language || "en";
      const days = byDay(this._visible, this._hass.config.time_zone, today);
      const selected = this._monthDay;
      const cells = monthCells(this._month)
        .map(({ date, out }) => {
          const found = out ? [] : days.get(date) || [];
          const colors = [...new Set(found.filter((o) => !o.event_id).map((o) => this._look(o.entity_id).color))];
          const dots = colors.slice(0, 3).map((color) => `<i style="background:${color}"></i>`).join("");
          const ring = found.some((o) => o.event_id) ? `<i class="ring"></i>` : "";
          return `<button class="${out ? "out" : ""} ${date === today ? "today" : ""}" data-act="day" data-value="${date}"
            aria-pressed="${date === selected}" aria-label="${escapeHtml(this._dayTitle(date))}" ${out ? "disabled" : ""}>
            ${Number(date.slice(8))}<span class="dots-row">${dots}${ring}</span></button>`;
        })
        .join("");
      const nav = (by, label, disabled) =>
        `<button data-act="month" data-value="${by}" ${disabled ? "disabled" : ""}>${label}</button>`;
      const current = today.slice(0, 7);
      return `<div class="nav">${nav(-1, "‹", this._month <= current)}
        <b>${escapeHtml(capital(dateText(`${this._month}-01`, language, { month: "long", year: "numeric" })))}</b>
        ${nav(1, "›", this._month >= shiftMonth(current, MONTHS_AHEAD))}</div>
        <div class="grid">${base.letters.map((letter) => `<span class="letter">${letter}</span>`).join("")}${cells}</div>
        <div class="hint">${escapeHtml(t.monthHint)}</div>`;
    }

    // ----- One occurrence -----

    _find(id) {
      return this._data.occurrences.find((o) => `${o.entity_id}|${o.key}` === id);
    }

    _backButton() {
      return `<button class="back" data-act="back">‹ ${escapeHtml(textsFor(this._hass).back)}</button>`;
    }

    _errorHtml() {
      const t = textsFor(this._hass);
      return this._page?.error ? `<div class="note" role="alert">${escapeHtml(t.errors[this._page.error])}</div>` : "";
    }

    _showHtml() {
      const t = textsFor(this._hass);
      const page = this._page;
      const occurrence = this._find(page.id);
      // Side by side the pages keep the shape of the form.
      const columns = (title, left, right) =>
        `<div class="top">${this._backButton()}${title}</div><div class="wide"><div>${left}</div><div>${right}</div></div>`;
      if (!occurrence) {
        const gone = `<div class="hint">${escapeHtml(t.errors.not_found)}</div>`;
        // Changed from the schedule beside it: that one stays.
        return this._wide && page.entity ? columns("", gone, `<div class="weekly"></div>`) : `${this._backButton()}${gone}`;
      }
      const now = Date.now();
      const actions = this._config.read_only ? [] : actionsFor(occurrence, this._data.user, now);
      const { date } = nowIn(this._hass.config.time_zone, new Date(occurrence.start));
      const running = Date.parse(occurrence.start) <= now && now < Date.parse(occurrence.end);
      const hints = [occurrence.event ? t.addedBy(occurrence.event.user_name) : t.weekly];
      if (isOver(occurrence, now)) hints.push(t.over);
      else if (running && actions.includes("skip")) hints.push(t.running);
      else if (actions.includes("skip")) hints.push(t.skipHint);
      const labels = { skip: t.skip, unskip: t.unskip, edit: t.edit, delete: t.remove, program: t.program, drop: t.drop };
      // With room, the weekly schedule of the object is there already.
      const beside = this._wide && actions.includes("program");
      page.entity = beside ? occurrence.entity_id : null;
      const menu = actions
        .filter((act) => !(beside && act === "program"))
        .map((act) => `<button data-act="${act}" class="${act === "delete" || act === "drop" ? "remove" : ""}" ${this._page.busy ? "disabled" : ""}>${escapeHtml(labels[act])}</button>`)
        .join("");
      const members = this._together(occurrence);
      const all = members.length > 2 ? `<div class="hint">${escapeHtml(members.map((o) => this._stateName(o.entity_id)).join(", "))}</div>` : "";
      const title = `<h2>${escapeHtml(this._dayTitle(date))}</h2>`;
      const entry = `${this._occurrenceHtml(occurrence, null, false)}${all}`;
      const choices = menu ? `<div class="menu">${menu}</div>` : "";
      const notes = `<div class="hint">${escapeHtml(capital(hints.join(". ")))}</div>${this._errorHtml()}`;
      if (beside) return columns(title, `${entry}${choices}${notes}`, `<div class="weekly"></div>`);
      if (this._wide && menu) return columns(title, `${entry}${notes}`, choices);
      return `${this._backButton()}${title}${entry}${choices}${notes}`;
    }

    // ----- New or changed event -----

    // The objects this user may put in an event.
    _choices(search) {
      const words = search.toLowerCase().split(/\s+/).filter(Boolean);
      const found = (id) => this._hass.states[id] && words.every((word) => `${this._stateName(id)} ${id}`.toLowerCase().includes(word));
      const listed = this._entries.map((entry) => entry.entity);
      // Who is not an administrator has the objects it was allowed; a card
      // with its own list adds only to those.
      if (!this._data.user.admin) {
        return Object.keys(this._data.allowed).filter((id) => (!listed.length || listed.includes(id)) && found(id));
      }
      if (listed.length) return listed.filter(found);
      // Those already in the calendar first.
      const known = [...new Set(this._data.occurrences.map((o) => o.entity_id))].filter((id) => this._hass.states[id]);
      return matching(this._hass, known, search);
    }

    _newForm(date) {
      const now = nowIn(this._hass.config.time_zone);
      const soon = Math.min(Math.ceil((now.minutes + 1) / 15) * 15, DAY - 1);
      const choices = this._choices("");
      const entities = choices.length === 1 ? [choices[0]] : [];
      const page = { type: "form", event_id: null, entities, date: date || now.date, other: false, mode: "time", start: soon, offset: 0, action: "both", until: null, showSun: false, duration: 60, note: "", only_if: null, search: "" };
      this._fit(page);
      this._aim(page);
      return page;
    }

    _editForm(occurrence) {
      const { event } = occurrence;
      const start = nowIn(this._hass.config.time_zone, new Date(occurrence.start));
      return {
        type: "form",
        event_id: occurrence.event_id,
        entities: this._together(occurrence).map((o) => o.entity_id),
        date: event.date,
        other: true,
        mode: event.mode,
        start: start.minutes,
        offset: event.mode === "time" ? 0 : event.start,
        action: event.action || "both",
        until: event.until ? { ...event.until } : null,
        showSun: false,
        duration: event.duration || 60,
        note: event.note || "",
        only_if: event.only_if ? { ...event.only_if } : null,
        variables: event.variables ? { ...event.variables } : undefined,
        target: event.target ? { ...event.target } : undefined,
        search: "",
      };
    }

    // The longest duration this user may ask for.
    _longest(entities) {
      if (this._data.user.admin) return DAY;
      return Math.min(DAY, ...entities.map((id) => this._data.allowed[id] || DAY));
    }

    _fit(page) {
      page.duration = Math.min(page.duration, this._longest(page.entities));
      // Who has a longest duration cannot leave something on with no end.
      if (page.action === "on" && this._longest(page.entities) < DAY) page.action = "both";
    }

    // Objects that are run have no duration: they do not go with the others.
    _pick(page, entity) {
      const run = (id) => RUN_DOMAINS.includes(id.split(".")[0]);
      if (page.entities.includes(entity)) page.entities = page.entities.filter((id) => id !== entity);
      else if (page.entities.some((id) => run(id) !== run(entity))) page.entities = [entity];
      else if (page.entities.length < MOST_TOGETHER) page.entities = [...page.entities, entity];
      if (page.entities.includes(page.only_if?.entity_id)) page.only_if = null;
      // The values belong to the script they were chosen for.
      page.variables = undefined;
      this._fit(page);
      this._aim(page);
    }

    // With a thermostat chosen, a mode and a temperature to start from.
    _aim(page) {
      const info = climateOf(this._hass, page.entities);
      if (!info) return;
      const target = { ...page.target };
      if (!info.modes.includes(target.hvac_mode)) delete target.hvac_mode;
      const start = defaultTarget(info);
      if (!info.temperature) delete target.temperature;
      else if (target.temperature !== undefined) target.temperature = clampTemperature(info, target.temperature);
      page.target = { ...start, ...target };
    }

    // The mode and the temperature of the thermostats of an event.
    _targetHtml(page) {
      const info = climateOf(this._hass, page.entities);
      if (!info || page.action === "off") return "";
      const c = textsOf(this._hass).climate;
      const target = page.target || {};
      const mixed = !page.entities.every(isClimate);
      const modes = info.modes.length > 1
        ? `<div class="label">${escapeHtml(c.mode)}</div>${this._choiceHtml("hvac", info.modes.map((mode) => [mode, c.modes[mode]]), target.hvac_mode)}`
        : "";
      const temperature = info.temperature
        ? `<div class="bar"><span class="label">${escapeHtml(c.temperature)}</span><span class="stepper">
            <button data-act="temperature" data-value="-1">−</button><span class="value">${escapeHtml(
              target.temperature === undefined ? "—" : degrees(target.temperature, textsOf(this._hass)),
            )}</span><button data-act="temperature" data-value="1">+</button></span></div>`
        : `<div class="hint">${escapeHtml(c.noTemperature)}</div>`;
      const hint = mixed ? c.calendarHint : page.action === "both" ? c.bothHint : "";
      return `${mixed ? `<div class="label thermostats">${escapeHtml(c.forThermostats)}</div>` : ""}${modes}${temperature}${
        hint ? `<div class="hint">${escapeHtml(hint)}</div>` : ""
      }`;
    }

    _choiceList() {
      const base = textsOf(this._hass);
      const page = this._page.form || this._page;
      let found = this._choices(page.search);
      found = found.filter((id) => ofType(id, page.domain));
      // Those already chosen stay on top, of whatever type.
      found = [...page.entities, ...found.filter((id) => !page.entities.includes(id))];
      // With many objects only the first ones, until one searches.
      const limit = Math.max(page.search || page.domain ? LISTED : this._wide ? 6 : 4, page.entities.length);
      return (
        found
          .slice(0, limit)
          .map((id) => {
            const on = page.entities.includes(id);
            return `<button class="target" data-act="entity" data-value="${escapeHtml(id)}" aria-pressed="${on}">${this._iconHtml(id)}
              <span class="title"><span class="name">${escapeHtml(this._stateName(id))}</span>
              <span class="times">${escapeHtml(base.editor.domains[id.split(".")[0]])}</span></span>${on ? "✓" : ""}</button>`;
          })
          .join("") + (found.length > limit ? `<div class="hint">${escapeHtml(base.editor.more)}</div>` : "")
      );
    }

    get _sunny() {
      const page = this._page;
      return page.mode !== "time" || Boolean(page.until) || page.showSun;
    }

    _choiceHtml(act, values, chosen) {
      return `<div class="choice">${values
        .map(([value, label]) => `<button data-act="${act}" data-value="${value}" aria-pressed="${value === chosen}">${escapeHtml(label)}</button>`)
        .join("")}</div>`;
    }

    _offsetHtml(label, act, minutes) {
      return `<div class="bar"><span class="label">${escapeHtml(label)}</span><span class="stepper">
        <button data-act="${act}" data-value="-1">−</button><span class="value">${minutes > 0 ? "+" : ""}${minutes}</span>
        <button data-act="${act}" data-value="1">+</button></span></div>`;
    }

    // A time of day, or sunrise or sunset with an offset.
    _startHtml() {
      const base = textsOf(this._hass);
      const e = base.edit;
      const page = this._page;
      const modes = this._sunny
        ? `<div class="label">${escapeHtml(e.start)}</div>${this._choiceHtml("start-mode", [["time", e.modeTime], ["sunrise", capital(base.sunrise)], ["sunset", capital(base.sunset)]], page.mode)}`
        : "";
      const value =
        page.mode === "time"
          ? `<label class="bar"><span class="label">${escapeHtml(this._sunny ? e.time : e.start)}</span><input id="start" type="time" value="${clock(page.start)}"></label>`
          : this._offsetHtml(e.offset, "start-offset", page.offset);
      return `${modes}${value}`;
    }

    // How long, or until when. A button shows the choices with the sun.
    _endHtml(longest) {
      const t = textsFor(this._hass);
      const base = textsOf(this._hass);
      const e = base.edit;
      const page = this._page;
      const ends = this._sunny
        ? `<div class="label">${escapeHtml(e.end)}</div>${this._choiceHtml("end", [["duration", e.endDuration], ["time", e.endTime], ["sunrise", capital(base.sunrise)], ["sunset", capital(base.sunset)]], page.until?.mode || "duration")}`
        : "";
      const value = page.until
        ? `${
            page.until.mode === "time"
              ? `<label class="bar"><span class="label">${escapeHtml(e.endAt)}</span><input id="end-time" class="field" type="time" value="${clock(page.until.at)}" style="width:auto"></label>`
              : this._offsetHtml(e.endOffset, "end-offset", page.until.offset)
          }<div class="hint">${escapeHtml(e.untilHint[page.until.mode])}</div>`
        : `<div class="bar"><span class="label">${escapeHtml(t.duration)}</span><span class="stepper">
            <button data-act="duration" data-value="-1">−</button>
            ${durationField(`data-duration="1"`, page.duration, t)}
            <button data-act="duration" data-value="1">+</button></span></div>`;
      const limit = longest < DAY ? `<div class="hint">${escapeHtml(t.longest(this._stateName(page.entities.find((id) => this._longest([id]) === longest)), length(longest)))}</div>` : "";
      return `${ends}${value}${limit}`;
    }

    // What and when: one under the other, or side by side when there is room.
    _formHtml() {
      const t = textsFor(this._hass);
      const page = this._page.form || this._page;
      const title = `<h2>${escapeHtml(page.event_id ? t.editTitle : t.newTitle)}</h2>`;
      const what = this._whatHtml(page);
      if (!this._wide) return `${this._backButton()}${title}${what}${this._whenHtml(page)}`;
      // The condition takes the place of the second column only.
      const right = this._page.type === "condition" ? this._conditionHtml() : this._whenHtml(page);
      return `<div class="top">${this._backButton()}${title}</div><div class="wide"><div>${what}</div><div>${right}</div></div>`;
    }

    _whatHtml(page) {
      const t = textsFor(this._hass);
      const searchable = this._choices("").length > 4;
      // Weekly schedules are the administrator's: a new entry may go there instead.
      const repeat =
        page.event_id || !this._data.user.admin
          ? ""
          : `<div class="label">${escapeHtml(t.repeat)}</div><div class="choice">${[["once", t.once, !page.weekly], ["weekly", t.weekly, page.weekly]]
              .map(([value, label, on]) => `<button data-act="repeat" data-value="${value}" aria-pressed="${Boolean(on)}">${escapeHtml(capital(label))}</button>`)
              .join("")}</div>`;
      return `<div class="label">${escapeHtml(t.what)}</div>
        ${page.event_id ? "" : `<div class="hint">${escapeHtml(t.several)}</div>`}
        ${searchable ? `<input id="choice-search" class="field" type="search" value="${escapeHtml(page.search)}" placeholder="${escapeHtml(t.search)}" aria-label="${escapeHtml(t.search)}">` : ""}
        ${typesHtml(this._hass, this._choices(""), page.domain)}
        <div class="list choices">${this._choiceList()}</div>
        ${repeat}`;
    }

    _whenHtml(page) {
      const t = textsFor(this._hass);
      const base = textsOf(this._hass);
      if (page.weekly) {
        if (this._inline) return `<div class="weekly"></div>`;
        const chosen = page.entities.length;
        if (!chosen) return `<div class="hint">${escapeHtml(t.repeatHint)}</div>`;
        return `<button class="panel-save" data-act="weekly-open">${escapeHtml(chosen > 1 ? base.group.next(chosen) : t.program)}</button>`;
      }
      const today = this._today;
      const language = this._hass.locale?.language || "en";
      const tomorrow = addDays(today, 1);
      const saturday = addDays(today, (5 - weekdayOf(today) + 7) % 7 || 7);
      const quick = [[today, t.today], [tomorrow, t.tomorrow]];
      if (saturday !== tomorrow) quick.push([saturday, dateText(saturday, language, { weekday: "short", day: "numeric" })]);
      const isQuick = !page.other && quick.some(([date]) => date === page.date);
      const dates = quick
        .map(([date, label]) => `<button data-act="date" data-value="${date}" aria-pressed="${isQuick && date === page.date}">${escapeHtml(capital(label))}</button>`)
        .join("");
      const run = page.entities.length && RUN_DOMAINS.includes(page.entities[0].split(".")[0]);
      const longest = this._longest(page.entities);
      const condition = page.only_if
        ? `<div class="cond"><div class="bar"><span class="label">${escapeHtml(base.condition.title)}</span>
            <button class="remove" data-act="cond-remove">${escapeHtml(base.condition.remove)}</button></div>
            <button class="chip" data-act="cond-open"><span>${escapeHtml(
              page.only_if.template ? `${base.condition.templateName}: ${templateName(page.only_if.template)}` : this._stateName(page.only_if.entity_id),
            )}</span><span class="chevron">›</span></button>
            ${
              page.only_if.template
                ? ""
                : `<div class="choice">${["on", "off"]
                    .map((state) => `<button data-act="cond-state" data-value="${state}" aria-pressed="${page.only_if.state === state}">${escapeHtml(base.condition.is[state])}</button>`)
                    .join("")}</div>`
            }</div>`
        : `<button class="link" data-act="cond-open">${escapeHtml(base.condition.add)}</button>`;
      const actions = ["both", "on", "off"].filter((value) => value !== "on" || longest >= DAY);
      const valve = page.entities.some((id) => id.startsWith("valve."));
      // Only thermostats: the buttons say what is done to a thermostat.
      const thermostats = page.entities.length > 0 && page.entities.every(isClimate);
      const words = thermostats ? { ...base.action, ...base.climate.action, onHint: base.climate.onHint } : base.action;
      const does = run
        ? ""
        : `<div class="label">${escapeHtml(base.action.title)}</div>${this._choiceHtml("action", actions.map((value) => [value, words[value]]), page.action)}${
            page.action === "both" ? "" : `<div class="hint">${escapeHtml(words[`${page.action}Hint`])}</div>`
          }${page.action === "on" && valve ? `<div class="hint">${escapeHtml(base.action.valveHint)}</div>` : ""}${this._targetHtml(page)}`;
      return `${does}<div class="label">${escapeHtml(t.when)}</div>
        <div class="choice when">${dates}<button data-act="other-date" aria-pressed="${!isQuick}">${escapeHtml(t.date)}</button></div>
        ${isQuick ? "" : `<input id="date" class="field" type="date" min="${today}" value="${page.date}" aria-label="${escapeHtml(t.when)}">`}
        ${this._startHtml()}
        ${run || page.action !== "both" ? "" : this._endHtml(longest)}
        ${this._sunny ? "" : `<button class="link" data-act="sun">${escapeHtml(base.edit.sunModes)}</button>`}
        ${this._variablesHtml(page)}
        <label class="bar"><span class="label">${escapeHtml(t.note)}</span>
          <input id="note" class="text" type="text" maxlength="60" placeholder="${escapeHtml(t.optional)}" value="${escapeHtml(page.note)}"></label>
        ${condition}
        ${this._errorHtml()}
        ${page.entities.length ? "" : `<div class="hint">${escapeHtml(t.choose)}</div>`}
        <button class="panel-save" data-act="save" ${page.entities.length && !page.busy ? "" : "disabled"}>${escapeHtml(t.save)}</button>`;
    }

    // Of one script only: what several share has no fields of its own.
    _variablesHtml(page) {
      const [first] = page.entities;
      if (page.entities.length !== 1 || !first.startsWith("script.")) return "";
      return variablesHtml(this._hass, fieldsOf(this, first), page.variables, page.busy ? "disabled" : "");
    }

    _eventOf(page) {
      const start = page.mode === "time" ? page.start : page.offset;
      const [first] = page.entities;
      const what = page.entities.length > 1 ? { entities: page.entities } : { entity_id: first };
      const event = { ...what, date: page.date, mode: page.mode, start, note: page.note.trim() };
      if (!RUN_DOMAINS.includes(first.split(".")[0])) {
        if (page.action !== "both") event.action = page.action;
        else if (page.until) event.until = page.until;
        else event.duration = page.duration;
      }
      if (page.only_if) event.only_if = page.only_if;
      if (page.variables && page.entities.length === 1 && first.startsWith("script.")) event.variables = page.variables;
      if (page.target && page.action !== "off" && page.entities.some(isClimate)) event.target = page.target;
      return event;
    }

    // ----- Condition -----

    _conditionList() {
      const base = textsOf(this._hass);
      const chosen = this._page.form.entities;
      const found = conditions(this._hass, chosen[0] || null, this._page.search).filter((id) => !chosen.includes(id));
      return (
        found
          .slice(0, LISTED)
          .map((id) => {
            const state = stateWord(this._hass.states[id].state, base);
            return `<button class="target" data-act="cond-pick" data-value="${escapeHtml(id)}">
              <span class="title"><span class="name">${escapeHtml(this._stateName(id))}</span>
              <span class="times">${escapeHtml(`${base.editor.domains[id.split(".")[0]]} · ${base.condition.now(state)}`)}</span></span></button>`;
          })
          .join("") + (found.length > LISTED ? `<div class="hint">${escapeHtml(base.editor.more)}</div>` : "")
      );
    }

    _conditionHtml() {
      const t = textsFor(this._hass);
      const base = textsOf(this._hass);
      return `<button class="back" data-act="cond-back">‹ ${escapeHtml(t.newTitle)}</button><h2>${escapeHtml(base.condition.title)}</h2>
        ${this._data.user.admin ? templateHtml(this._hass, this._page) : ""}
        <input id="condition-search" class="field" type="search" value="${escapeHtml(this._page.search)}"
          placeholder="${escapeHtml(t.search)}" aria-label="${escapeHtml(t.search)}">
        <div class="list found">${this._conditionList()}</div>`;
    }

    // ----- Who may add -----

    _allowedRows() {
      const t = textsFor(this._hass);
      const base = textsOf(this._hass);
      const page = this._page;
      const first = [...new Set([...page.listed, ...Object.keys(page.allowed)])];
      const found = matching(this._hass, first, page.search);
      const limit = Math.max(page.search ? LISTED : first.length, 4);
      return (
        found
          .slice(0, limit)
          .map((id) => {
            const on = id in page.allowed;
            const run = RUN_DOMAINS.includes(id.split(".")[0]);
            return `<div class="allow">${this._iconHtml(id)}<span class="title"><span class="name">${escapeHtml(this._stateName(id))}</span></span>
              ${on && !run ? `<input class="minutes" type="number" inputmode="numeric" min="1" max="${DAY}" data-most="${escapeHtml(id)}" value="${page.allowed[id]}" aria-label="${escapeHtml(t.most)}"><span class="label">${escapeHtml(t.minutes)}</span>` : ""}
              <button class="toggle" data-act="allow" data-value="${escapeHtml(id)}" role="switch" aria-checked="${on}" aria-label="${escapeHtml(this._stateName(id))}"></button></div>`;
          })
          .join("") + (found.length > limit ? `<div class="hint">${escapeHtml(base.editor.more)}</div>` : "")
      );
    }

    _allowedHtml() {
      const t = textsFor(this._hass);
      return `${this._backButton()}<h2>${escapeHtml(t.permissions)}</h2><div class="hint">${escapeHtml(t.permissionsHint)}</div>
        <input id="allowed-search" class="field" type="search" value="${escapeHtml(this._page.search)}" placeholder="${escapeHtml(t.search)}" aria-label="${escapeHtml(t.search)}">
        <div class="list allowed">${this._allowedRows()}</div>${this._errorHtml()}
        <button class="panel-save" data-act="allowed-save" ${this._page.busy ? "disabled" : ""}>${escapeHtml(t.save)}</button>`;
    }

    // ----- The weekly schedule of one object, in its own card -----

    _showProgram(entities) {
      this._page = { type: "program" };
      this.shadowRoot.innerHTML = `<style>${STYLE}${EXTRA}</style><div class="page">${this._backButton()}<div></div></div>`;
      this._child = this._weeklyCard(entities);
      this.shadowRoot.lastElementChild.lastElementChild.append(this._child);
    }

    // Another choice closes the schedule beside it: not with changes unsaved.
    _mayLeaveWeekly() {
      return !this._child?._draft?.dirty || window.confirm(textsOf(this._hass).edit.discard);
    }

    // ----- Actions -----

    // Run a command; on success go to the page given.
    async _call(message, next = null) {
      const page = this._page;
      page.busy = true;
      page.error = null;
      this._render();
      try {
        await this._hass.callWS(message);
        if (this._page === page) this._page = next;
      } catch (err) {
        page.error = textsFor(this._hass).errors[err?.code] ? err.code : "failed";
      }
      page.busy = false;
      this._render();
    }

    _act(button) {
      const { act, value } = button.dataset;
      let page = this._page;
      // Beside the condition the objects are still there to be chosen.
      if (page?.type === "condition" && (act === "entity" || act === "repeat")) page = this._page = page.form;
      if (act === "filters") this._filtersOpen = !this._filtersOpen;
      else if (act === "filter") {
        const hidden = new Set(this._hidden);
        if (!hidden.delete(value)) hidden.add(value);
        this._setHidden(hidden);
        return this._show();
      } else if (act === "show-all") {
        this._setHidden(new Set());
        return this._show();
      } else if (act === "menu") this._menu = !this._menu;
      else if (act === "permissions") {
        this._menu = false;
        const listed = [...new Set(this._data.occurrences.map((o) => o.entity_id))];
        this._page = { type: "allowed", allowed: { ...this._data.allowed }, listed, search: "" };
      } else if (act === "back") {
        if (!this._mayLeaveWeekly()) return;
        this._child = null;
        this._page = null;
      } else if (act === "day") this._selected = value;
      else if (act === "step") return this._goTo(addDays(this._shown, Number(value)));
      else if (act === "today") return this._goTo(this._today);
      else if (act === "goto") return this._goTo(value);
      else if (act === "month") {
        this._month = shiftMonth(this._month, Number(value));
        return this._show();
      } else if (act === "show") this._page = { type: "show", id: value };
      else if (act === "new") this._page = this._newForm(this._monthShown ? this._monthDay : this._shown);
      else if (act === "skip" || act === "unskip") {
        const { entity_id: entity, key } = this._find(page.id);
        return this._call({ type: "daybands/skip", entity_id: entity, key, skipped: act === "skip" }, page);
      } else if (act === "edit") this._page = this._editForm(this._find(page.id));
      else if (act === "drop") {
        const occurrence = this._find(page.id);
        const names = this._together(occurrence).map((o) => this._look(o.entity_id).name).join(", ");
        const what = whenText(occurrence, this._hass.config.time_zone, textsFor(this._hass), null, textsOf(this._hass).action.switches);
        if (!window.confirm(textsFor(this._hass).confirmDrop(what, names))) return;
        return this._call({ type: "daybands/item_delete", entity_id: occurrence.entity_id, key: occurrence.key });
      } else if (act === "delete") {
        if (!window.confirm(textsFor(this._hass).confirmRemove)) return;
        return this._call({ type: "daybands/event_delete", event_id: this._find(page.id).event_id });
      } else if (act === "program") return this._showProgram([this._find(page.id).entity_id]);
      else if (act === "repeat") {
        if (!this._mayLeaveWeekly()) return;
        page.weekly = value === "weekly";
        page.go = false;
      } else if (act === "entity") {
        if (page.weekly && !this._mayLeaveWeekly()) return;
        page.go = false;
        this._pick(page, value);
      } else if (act === "weekly-open") {
        if (!this._wide) return this._showProgram(page.entities);
        page.go = true;
      } else if (act === "date") {
        page.date = value;
        page.other = false;
      } else if (act === "other-date") page.other = true;
      else if (act === "sun") page.showSun = true;
      else if (act === "start-mode") page.mode = value;
      else if (act === "domain") page.domain = value;
      else if (act === "action") page.action = value;
      else if (act === "start-offset") page.offset = Math.max(-720, Math.min(720, page.offset + 5 * Number(value)));
      else if (act === "end") {
        if (value === "duration") page.until = null;
        else if (value === "time") {
          const was = page.mode === "time" ? (page.start + page.duration) % DAY : 1320;
          page.until = { mode: "time", offset: 0, at: page.until?.at ?? was };
        } else page.until = { mode: value, offset: page.until?.mode === "time" ? 0 : page.until?.offset || 0 };
      }
      else if (act === "end-offset") page.until.offset = Math.max(-720, Math.min(720, page.until.offset + 5 * Number(value)));
      else if (act === "duration") page.duration = Math.min(stepDuration(page.duration, value > 0), this._longest(page.entities));
      else if (act === "cond-open") this._page = { type: "condition", form: page, search: "", template: page.only_if?.template || "", test: null };
      else if (act === "cond-template-test") return templateTest(this, page);
      else if (act === "cond-template-use") {
        page.form.only_if = { template: page.template.trim() };
        this._page = page.form;
      }
      else if (act === "cond-back") this._page = page.form;
      else if (act === "cond-pick") {
        page.form.only_if = { entity_id: value, state: page.form.only_if?.state || "on" };
        this._page = page.form;
      } else if (act === "cond-state") page.only_if.state = value;
      else if (act === "cond-remove") page.only_if = null;
      else if (act === "hvac") page.target = { ...page.target, hvac_mode: value };
      else if (act === "temperature") {
        const info = climateOf(this._hass, page.entities);
        const from = page.target?.temperature ?? defaultTarget(info).temperature;
        page.target = { ...page.target, temperature: clampTemperature(info, from + info.step * Number(value)) };
      }
      else if (act === "save") {
        const message = { type: "daybands/event_save", event: this._eventOf(page) };
        if (page.event_id) message.event_id = page.event_id;
        // The calendar follows the event to its day.
        return this._call(message).then(() => {
          if (this._page) return;
          if (!this._monthShown) return this._goTo(page.date);
          this._selected = page.date;
          this._month = page.date.slice(0, 7);
          this._show();
        });
      } else if (act === "allow") {
        if (value in page.allowed) delete page.allowed[value];
        else page.allowed[value] = RUN_DOMAINS.includes(value.split(".")[0]) ? 0 : 60;
      } else if (act === "allowed-save") return this._call({ type: "daybands/allowed_save", allowed: page.allowed });
      this._render();
    }

    _input(event) {
      const input = event.target;
      const page = this._page;
      if (!page || page.type === "program") return;
      if (input.dataset.var !== undefined) return void setVariable(page, input);
      if (input.id === "condition-template") {
        page.template = input.value;
        page.test = null;
        this.shadowRoot.querySelector(".tpl-result").innerHTML = "";
        this.shadowRoot.querySelector('[data-act="cond-template-use"]').disabled = !input.value.trim();
      } else if (input.id === "condition-search") {
        page.search = input.value;
        this.shadowRoot.querySelector(".found").innerHTML = this._conditionList();
      } else if (input.id === "choice-search") {
        (page.form || page).search = input.value;
        this.shadowRoot.querySelector(".choices").innerHTML = this._choiceList();
      } else if (input.id === "allowed-search") {
        page.search = input.value;
        this.shadowRoot.querySelector(".allowed").innerHTML = this._allowedRows();
      } else if (input.dataset.most) {
        const minutes = typedDuration(input.value);
        if (minutes !== null) page.allowed[input.dataset.most] = minutes;
      } else if (input.id === "date") {
        if (input.value) page.date = input.value;
      } else if (input.id === "start") {
        if (!input.value) return;
        const [hours, minutes] = input.value.split(":").map(Number);
        page.start = hours * 60 + minutes;
      } else if (input.id === "end-time") {
        if (!input.value) return;
        const [hours, minutes] = input.value.split(":").map(Number);
        page.until.at = hours * 60 + minutes;
      } else if (input.dataset.duration) {
        const minutes = typedBoxes(input);
        if (minutes !== null) page.duration = minutes;
      } else if (input.id === "note") page.note = input.value;
    }

    _render() {
      if (!this._config || !this._hass) return;
      if (!this.shadowRoot) {
        this.attachShadow({ mode: "open" });
        this.shadowRoot.addEventListener("click", (event) => {
          const button = event.target.closest("button[data-act], button[data-view]");
          // What happens inside the weekly card is its own business.
          if (!button || button.getRootNode() !== this.shadowRoot) return;
          if (button.dataset.act) return this._act(button);
          this._view = button.dataset.view;
          this._show();
        });
        this.shadowRoot.addEventListener("input", (event) => this._input(event));
      }
      if (this._page?.type === "program") return;
      const t = textsFor(this._hass);
      const page = this._page;
      let body;
      if (this._error) body = `<div class="note">${escapeHtml(t[this._error])}</div>`;
      else if (!this._data) body = `<div class="hint">${escapeHtml(t.loading)}</div>`;
      else if (page) {
        const condition = () => (this._wide ? this._formHtml() : this._conditionHtml());
        const pages = { show: () => this._showHtml(), form: () => this._formHtml(), condition, allowed: () => this._allowedHtml() };
        const html = pages[page.type]();
        // Pages in two columns use the width; the others stay in the middle.
        body = `<div class="page${html.includes('<div class="wide">') ? " big" : ""}">${html}</div>`;
      } else {
        const title = this._config.title ?? t.title;
        const admin = this._data.user.admin && !this._config.read_only;
        const label = escapeHtml(t.more);
        const dots = admin ? `<button class="dots" data-act="menu" aria-label="${label}" title="${label}" aria-expanded="${this._menu}">⋯</button>` : "";
        const sheet = admin && this._menu ? `<div class="sheet"><button data-act="permissions">${escapeHtml(t.permissions)}</button></div>` : "";
        // Side by side there is nothing to switch.
        const views = this._wide
          ? ""
          : `<div class="switch">${["day", "month"]
              .map((view) => `<button data-view="${view}" aria-pressed="${view === this._view}">${escapeHtml(t[view])}</button>`)
              .join("")}</div>`;
        const content = this._wide ? this._wideHtml() : this._view === "month" ? this._monthHtml() : this._dayHtml();
        body = `${title || dots ? `<header>${title ? `<h1>${escapeHtml(title)}</h1>` : ""}${dots}</header>` : ""}${sheet}${this._filtersHtml()}${views}${content}`;
      }
      this.shadowRoot.innerHTML = `<style>${STYLE}${EXTRA}</style><ha-card class="${this._config.compact ? "compact" : ""}">${body}</ha-card>`;
      const slot = this.shadowRoot.querySelector(".weekly");
      if (!slot) this._child = null;
      else {
        const entities = page.type === "show" ? [page.entity] : page.entities;
        const chosen = entities.join();
        if (this._childEntity !== chosen || !this._child) this._child = this._weeklyCard(entities);
        this._childEntity = chosen;
        slot.append(this._child);
      }
    }
  }

  class DayBandsCalendarCardEditor extends Editor {
    _label(name) {
      return textsFor(this._hass).editor[name] || super._label(name);
    }

    get _objectsHint() {
      return textsFor(this._hass).objectsHint;
    }

    get _ordered() {
      return false;
    }

    _general() {
      const config = this._config;
      return {
        title: config.title || "",
        layout: config.layout || "auto",
        view: config.view === "month" ? "month" : "day",
        compact: config.compact ?? false,
        read_only: config.read_only ?? false,
        types: config.types || [],
      };
    }

    _schema() {
      const t = textsFor(this._hass);
      const select = (options) => ({ select: { mode: "dropdown", options } });
      return [
        { name: "title", selector: { text: {} } },
        { name: "layout", selector: select(["auto", "narrow", "wide"].map((value) => ({ value, label: t.layouts[value] }))) },
        { name: "view", selector: select([{ value: "day", label: t.day }, { value: "month", label: t.month }]) },
        { name: "compact", selector: { boolean: {} } },
        { name: "read_only", selector: { boolean: {} } },
        {
          name: "types",
          selector: {
            select: { multiple: true, mode: "list", options: [{ value: "weekly", label: t.filterWeekly }, { value: "once", label: t.filterOnce }] },
          },
        },
      ];
    }

    // An empty title is the usual one, and an empty list means every object.
    _clean(config) {
      const clean = { ...config };
      // What is as usual is not written.
      if (clean.groups) clean.groups = clean.groups.map(({ off, ...group }) => (off ? { ...group, off } : group));
      if (!clean.groups?.length) delete clean.groups;
      if (!clean.groups || clean.other !== false) delete clean.other;
      if (!clean.title) delete clean.title;
      if (!clean.entities.length) delete clean.entities;
      if (!clean.types?.length) delete clean.types;
      return clean;
    }

    _build() {
      super._build();
      const box = document.createElement("div");
      box.id = "groups";
      this.shadowRoot.getElementById("general").after(box);
    }

    _render() {
      super._render();
      if (this.shadowRoot) this._renderGroups();
    }

    _setGroups(groups) {
      this._emit({ ...this._config, groups });
    }

    // Built again only when a group comes or goes: typing keeps the focus.
    _renderGroups() {
      const t = textsFor(this._hass);
      const base = textsOf(this._hass);
      const root = this.shadowRoot.getElementById("groups");
      const groups = this._config.groups || [];
      const signature = `${groups.length}|${t.editor.groups}`;
      if (signature !== this._groupsDrawn) {
        this._groupsDrawn = signature;
        root.innerHTML = `<h3>${escapeHtml(t.editor.groups)}</h3>`;
        this._groupForms = groups.map((group, index) => {
          const block = document.createElement("div");
          block.className = "object";
          block.innerHTML = `<div class="head"><button type="button" class="up remove">${escapeHtml(t.editor.groupRemove)}</button>${
            index ? `<button type="button" class="up raise">↑ ${escapeHtml(base.editor.up)}</button>` : ""
          }</div>`;
          block.querySelector(".remove").addEventListener("click", () => {
            this._groupsDrawn = null;
            this._setGroups(this._config.groups.filter((_, i) => i !== index));
          });
          block.querySelector(".raise")?.addEventListener("click", () => {
            const moved = [...this._config.groups];
            [moved[index - 1], moved[index]] = [moved[index], moved[index - 1]];
            this._setGroups(moved);
          });
          const listed = this._config.entities.map((entry) => entry.entity);
          const which = listed.length ? { include_entities: listed } : { domain: Object.keys(DOMAINS) };
          const schema = [
            { name: "groupName", selector: { text: {} } },
            { name: "groupIcon", selector: { icon: {} } },
            { name: "groupObjects", selector: { entity: { multiple: true, ...which } } },
            { name: "groupOn", selector: { boolean: {} } },
          ];
          const form = this._form(this._groupData(group), schema, (values) => {
            const changed = {
              name: values.groupName || "",
              ...(values.groupIcon ? { icon: values.groupIcon } : {}),
              entities: values.groupObjects || [],
              ...(values.groupOn ? {} : { off: true }),
            };
            this._setGroups(this._config.groups.map((other, i) => (i === index ? changed : other)));
          });
          block.append(form);
          root.append(block);
          return form;
        });
        const add = document.createElement("button");
        add.type = "button";
        add.className = "up add";
        add.textContent = t.editor.groupAdd;
        add.addEventListener("click", () => this._setGroups([...(this._config.groups || []), { name: "", entities: [] }]));
        root.append(add);
        this._otherForm = null;
        if (groups.length) {
          this._otherForm = this._form({ otherOn: this._config.other !== false }, [{ name: "otherOn", selector: { boolean: {} } }], (values) =>
            this._emit({ ...this._config, other: values.otherOn }),
          );
          root.append(this._otherForm);
        }
        return;
      }
      this._groupForms.forEach((form, index) => {
        form.hass = this._hass;
        form.data = this._groupData(groups[index]);
      });
      if (this._otherForm) this._otherForm.data = { otherOn: this._config.other !== false };
    }

    _groupData(group) {
      return { groupName: group.name || "", groupIcon: group.icon || "", groupObjects: group.entities || [], groupOn: !group.off };
    }

    // Without a list in the configuration there is still one to tick.
    _emit(config) {
      super._emit(config);
      this._config = { ...config, entities: config.entities };
    }
  }

  DayBandsCalendarCard.logic = { groupsOf, hiddenByDefault, filtered, monthCells, shiftMonth, daysNeeded, byDay, whenText, endOf, actionsFor, oneEach, TEXTS };
  customElements.define("daybands-calendar-card", DayBandsCalendarCard);
  customElements.define("daybands-calendar-card-editor", DayBandsCalendarCardEditor);

  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "daybands-calendar-card",
    name: "Day Bands calendar",
    description: "What happens day by day, with one-off events and skips.",
    documentationURL: "https://github.com/giannisigalotti/ha-daybands",
  });
};

customElements.whenDefined("daybands-card").then(() => define(customElements.get("daybands-card").shared));
})();
