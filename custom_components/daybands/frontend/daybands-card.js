// Day Bands card: what is scheduled for each object, per day and per week.

const DAY = 1440;

const DOMAINS = {
  switch: { color: "#6fd39a", icon: "mdi:toggle-switch-outline" },
  light: { color: "#ffc857", icon: "mdi:lightbulb" },
  fan: { color: "#80deea", icon: "mdi:fan" },
  input_boolean: { color: "#6fd39a", icon: "mdi:toggle-switch-outline" },
  valve: { color: "#4fb3ff", icon: "mdi:water" },
  script: { color: "#b39ddb", icon: "mdi:play" },
  scene: { color: "#b39ddb", icon: "mdi:palette" },
};
const RUN_DOMAINS = ["script", "scene"];
// What a condition can look at: things that are on or off. Sensors come first.
const CONDITION_DOMAINS = ["binary_sensor", "input_boolean", "schedule", "switch", "light", "fan"];

const TEXTS = {
  en: {
    days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    letters: ["M", "T", "W", "T", "F", "S", "S"],
    day: "Day",
    week: "Week",
    loading: "Loading…",
    today: (name) => `Today, ${name}`,
    program: (name) => `Schedule for ${name}`,
    allDays: "all",
    showIdle: (n) => (n === 1 ? "Show 1 idle object" : `Show ${n} idle objects`),
    hideIdle: "Hide idle objects",
    allIdle: "Nothing is scheduled.",
    weekHint: "The whole week. The highlighted row includes today.",
    nothing: "Nothing scheduled",
    suspended: "Suspended",
    for: "for",
    runs: "runs at",
    until: "until",
    sunrise: "sunrise",
    sunset: "sunset",
    missing: "Not found in Home Assistant",
    hand: "Switched off by hand",
    resumes: { later: (time) => `: resumes at ${time}`, tomorrow: ": resumes tomorrow", day: (name) => `: resumes on ${name}` },
    waiting: "Not available: will be switched on when it is back",
    skipped: (time, name, state) => `Skipped at ${time}: ${name} is ${state}`,
    skippedTemplate: (time, error) => (error ? `Skipped at ${time}: the template does not work (${error})` : `Skipped at ${time}: the template is false`),
    states: { on: "on", off: "off", unavailable: "not available" },
    ifText: (name, state) => `if ${name} is ${state}`,
    action: {
      title: "What it does",
      both: "On and off",
      on: "Switch on",
      off: "Switch off",
      switches: { on: "switches on", off: "switches off" },
      onHint: "It stays on until you, an automation or another schedule switch it off.",
      offHint: "It also switches off what Day Bands did not switch on.",
      valveHint: "The valve stays open until something closes it: check that something does.",
    },
    condition: {
      title: "Only if",
      add: "Only if…",
      remove: "Remove",
      is: { on: "is on", off: "is off" },
      hint: "Checked when the band starts. If it is not true, the band is skipped.",
      runHint: "Checked at that time. If it is not true, nothing is run.",
      template: "Template",
      templateHint: "True or false, worked out when the band is about to start. Administrators only.",
      templateTest: "Test",
      templateUse: "Use the template",
      templateOr: "Or an entity",
      templateTrue: "Now: true",
      templateFalse: "Now: false",
      templateName: "Template",
      now: (state) => `now ${state}`,
    },
    stuck: "Could not be switched off: check it",
    edit: {
      back: "All",
      menu: "More",
      active: "Schedule on",
      paused: "Schedule suspended",
      alwaysOff: "Switch off at the end anyway",
      alwaysOffHint: "At the end of a band it is switched off even if you switched it on by hand. Useful for water.",
      isRun: { script: "Script: it runs, it has no duration", scene: "Scene: it is applied, it has no duration" },
      start: "Start",
      time: "Time",
      offset: "Offset, minutes",
      end: "End",
      endDuration: "Duration",
      endOffset: "End offset, minutes",
      endTime: "End time",
      endAt: "Ends at",
      until: { sunrise: "until sunrise", sunset: "until sunset" },
      untilHint: {
        time: "The first time of day after the start: the same day, or the next if it has passed.",
        sunrise: "It is the first sunrise after the start, also on the next day.",
        sunset: "It is the sunset of the same day: on the days it has passed at the start, the band does not run.",
      },
      endsToday: (from, to, time) => `Today: ${from} – ${to}, ${time}.`,
      notToday: "Today it does not run: at that time sunset has passed.",
      duration: "Duration",
      minutes: "min",
      modeTime: "Time",
      sunModes: "Sunrise, sunset or end time…",
      variables: "Script values",
      variablesHint: "Given to the script every time it is run. Left empty, the script uses its own.",
      byDefault: "As the script says",
      remove: "Delete",
      add: "+ Add",
      save: "Save",
      saving: "Saving…",
      saved: "Saved",
      undo: "Cancel",
      dirty: "Changes not saved yet",
      none: "Nothing scheduled",
      noDay: "No day selected: it will not run",
      readOnly: "Read only: only administrators can change the schedule.",
      discard: "Discard the changes that are not saved?",
      errors: {
        changed: "The schedule was changed elsewhere. Cancel your changes and make them again.",
        invalid: "A value is not valid.",
        unauthorized: "Only administrators can change the schedule.",
        failed: "Saving failed.",
      },
    },
    everyDay: "every day",
    shortDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    copy: {
      open: "Copy to other objects",
      saveFirst: "Save or cancel your changes to copy them.",
      title: "Copy the schedule",
      from: (name) => `From ${name}`,
      to: "Copy to",
      how: "How",
      same: "Same times",
      sequence: "In sequence",
      sequenceHint: "Each object starts when the previous one ends, in the order you tick them.",
      together: (n) => `${n} objects would be on together: check that the water pressure is enough.`,
      overlap: "Some bands overlap.",
      days: "The selected days are copied too: these objects will really be switched.",
      none: "nothing scheduled",
      replaced: (n) => (n === 1 ? "has 1 item: it will be replaced" : `has ${n} items: they will be replaced`),
      run: (n) => (n === 1 ? "Copy to 1 object" : `Copy to ${n} objects`),
      running: "Copying…",
      done: "Copy finished",
      cancel: "Cancel",
      saved: "saved",
      retry: "Retry the failed ones",
      close: "Done",
    },
    group: {
      add: "+ Bands for several objects",
      title: "Bands for several objects",
      hint: "Choose the objects: the bands you set hold for all of them.",
      count: (n) => `${n} objects`,
      change: "Change objects",
      starts: (lines) => `Starts from its bands: ${lines}`,
      same: "Same bands already",
      replaced: (n) => (n === 1 ? "Its band will be replaced" : `Its ${n} bands will be replaced`),
      leaves: (names) => `Leaves ${names}`,
      removed: "Taken out: keeps a copy of the bands",
      next: (n) => `Next with ${n} objects`,
      done: (n) => (n === 1 ? "Done with 1 object" : `Done with ${n} objects`),
      together: (names) => `With ${names}: taken out of it`,
      unsaved: "Save to apply.",
    },
    programs: {
      loadOne: "Load a program",
      saveAs: "Save as a program",
      titleCard: "All the objects of this card",
      name: "Name of the new program",
      saveObject: "Save these items",
      saveCard: "Save the current state of all objects",
      none: "No program saved yet",
      load: "Load",
      remove: "Delete",
      count: (n) => (n === 1 ? "1 object" : `${n} objects`),
      overwrite: (name) => `Replace the program "${name}"?`,
      confirmRemove: (name) => `Delete the program "${name}"?`,
      saved: "Program saved",
      loaded: (name) => `"${name}" loaded: check and save`,
      apply: (n) => (n === 1 ? "Apply to 1 object" : `Apply to ${n} objects`),
      applyTitle: (name) => `Apply "${name}"`,
      cleared: "everything will be removed",
      notIncluded: "not in this program: left as it is",
      failed: "The programs could not be read or saved.",
      back: "Back",
      applying: "Applying…",
      applied: "Program applied",
    },
    empty: "No objects in this card yet.",
    howToChoose: "To choose the objects: edit the dashboard, then Edit under this card, then “Objects in this card”.",
    notLoaded: "Add the Day Bands integration first.",
    failed: "Could not read the programs.",
    types: { all: "All", light: "Lights", switch: "Switches", fan: "Fans", valve: "Valves", input_boolean: "Helpers", script: "Scripts", scene: "Scenes" },
    editor: {
      title: "Title",
      view: "First view",
      show_view_switch: "Show the Day / Week switch",
      hide_idle: "Start with idle objects hidden (suspended or without days)",
      objects: "Objects in this card",
      search: "Search in Home Assistant…",
      more: "Type to find the others.",
      name: "Name",
      icon: "Icon (optional)",
      color: "Colour (optional)",
      up: "Move up",
      bands: "bands",
      run: "runs",
      domains: {
        binary_sensor: "binary sensor",
        schedule: "schedule helper",
        switch: "switch",
        light: "light",
        fan: "fan",
        input_boolean: "toggle helper",
        valve: "valve",
        script: "script",
        scene: "scene",
      },
    },
  },
  it: {
    days: ["lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato", "domenica"],
    letters: ["L", "M", "M", "G", "V", "S", "D"],
    day: "Giorno",
    week: "Settimana",
    loading: "Lettura…",
    today: (name) => `Oggi, ${name}`,
    program: (name) => `Programma di ${name}`,
    allDays: "tutti",
    showIdle: (n) => (n === 1 ? "Mostra 1 oggetto fermo" : `Mostra ${n} oggetti fermi`),
    hideIdle: "Nascondi gli oggetti fermi",
    allIdle: "Non c'è niente in programma.",
    weekHint: "Tutta la settimana. La riga chiara comprende oggi.",
    nothing: "Niente in programma",
    suspended: "Sospeso",
    for: "per",
    runs: "esegue alle",
    until: "fino alle",
    sunrise: "alba",
    sunset: "tramonto",
    missing: "Non trovato in Home Assistant",
    hand: "Spento a mano",
    resumes: { later: (time) => `: riprende alle ${time}`, tomorrow: ": riprende domani", day: (name) => `: riprende ${name}` },
    waiting: "Non disponibile: si accende quando torna",
    skippedTemplate: (time, error) => (error ? `Saltata alle ${time}: il template non funziona (${error})` : `Saltata alle ${time}: il template è falso`),
    skipped: (time, name, state) => `Saltata alle ${time}: ${name} ${state === "non disponibile" ? "non è" : "è"} ${state === "non disponibile" ? "disponibile" : state}`,
    states: { on: "acceso", off: "spento", unavailable: "non disponibile" },
    ifText: (name, state) => `se ${name} è ${state}`,
    action: {
      title: "Cosa fa",
      both: "Accendi e spegni",
      on: "Accendi",
      off: "Spegni",
      switches: { on: "si accende", off: "si spegne" },
      onHint: "Resta acceso finché non lo spegni tu, un'automazione o un'altra programmazione.",
      offHint: "Spegne anche quello che non ha acceso Day Bands.",
      valveHint: "La valvola resta aperta finché qualcosa non la chiude: controlla che succeda.",
    },
    condition: {
      title: "Solo se",
      add: "Solo se…",
      remove: "Togli",
      is: { on: "è acceso", off: "è spento" },
      hint: "Si controlla quando la fascia comincia. Se non è vero, la fascia salta.",
      runHint: "Si controlla a quell'ora. Se non è vero, non si esegue.",
      template: "Template",
      templateHint: "Vero o falso, calcolato quando la fascia sta per partire. Solo amministratori.",
      templateTest: "Prova",
      templateUse: "Usa il template",
      templateOr: "Oppure un'entità",
      templateTrue: "Ora: vero",
      templateFalse: "Ora: falso",
      templateName: "Template",
      now: (state) => `ora ${state}`,
    },
    stuck: "Non è stato possibile spegnerlo: controllalo",
    edit: {
      back: "Tutti",
      menu: "Altro",
      active: "Programma attivo",
      paused: "Programma sospeso",
      alwaysOff: "Alla fine spegni comunque",
      alwaysOffHint: "A fine fascia si spegne anche se l'hai acceso a mano. Utile per l'acqua.",
      isRun: { script: "Script: si esegue, non ha durata", scene: "Scena: si attiva, non ha durata" },
      start: "Inizio",
      time: "Ora",
      offset: "Scarto, minuti",
      end: "Fine",
      endDuration: "Durata",
      endOffset: "Scarto della fine, minuti",
      endTime: "Ora fine",
      endAt: "Finisce alle",
      until: { sunrise: "fino all'alba", sunset: "fino al tramonto" },
      untilHint: {
        time: "È la prima volta quell'ora dopo l'inizio: lo stesso giorno, o il giorno dopo se è già passata.",
        sunrise: "È la prima alba dopo l'inizio, anche se è il giorno dopo.",
        sunset: "È il tramonto dello stesso giorno: nei giorni in cui all'inizio è già passato, la fascia non parte.",
      },
      endsToday: (from, to, time) => `Oggi: ${from} – ${to}, ${time}.`,
      notToday: "Oggi non parte: a quell'ora il tramonto è già passato.",
      duration: "Durata",
      minutes: "min",
      modeTime: "Ora",
      sunModes: "Alba, tramonto o ora fine…",
      variables: "Valori dello script",
      variablesHint: "Passati allo script a ogni esecuzione. Se lasci vuoto, usa i suoi.",
      byDefault: "Come dice lo script",
      remove: "Elimina",
      add: "+ Aggiungi",
      save: "Salva",
      saving: "Salvataggio…",
      saved: "Salvato",
      undo: "Annulla",
      dirty: "Modifiche non ancora salvate",
      none: "Niente in programma",
      noDay: "Nessun giorno scelto: non parte",
      readOnly: "Sola lettura: solo gli amministratori possono cambiare il programma.",
      discard: "Scartare le modifiche non salvate?",
      errors: {
        changed: "Il programma è stato cambiato altrove. Annulla le modifiche e rifalle.",
        invalid: "Un valore non è valido.",
        unauthorized: "Solo gli amministratori possono cambiare il programma.",
        failed: "Salvataggio non riuscito.",
      },
    },
    everyDay: "tutti i giorni",
    shortDays: ["lun", "mar", "mer", "gio", "ven", "sab", "dom"],
    copy: {
      open: "Copia su altri oggetti",
      saveFirst: "Per copiare, salva o annulla le modifiche.",
      title: "Copia la programmazione",
      from: (name) => `Da ${name}`,
      to: "Copia su",
      how: "Come",
      same: "Stessi orari",
      sequence: "In sequenza",
      sequenceHint: "Ogni oggetto parte quando finisce il precedente, nell'ordine in cui lo spunti.",
      together: (n) => `${n} oggetti sarebbero accesi insieme: controlla che la pressione basti.`,
      overlap: "Alcune fasce si sovrappongono.",
      days: "Si copiano anche i giorni scelti: questi oggetti verranno comandati davvero.",
      none: "niente in programma",
      replaced: (n) => (n === 1 ? "ha 1 programmazione: verrà sostituita" : `ha ${n} programmazioni: verranno sostituite`),
      run: (n) => (n === 1 ? "Copia su 1 oggetto" : `Copia su ${n} oggetti`),
      running: "Copia in corso…",
      done: "Copia terminata",
      cancel: "Annulla",
      saved: "salvato",
      retry: "Riprova quelli non riusciti",
      close: "Fine",
    },
    group: {
      add: "+ Fasce per più oggetti",
      title: "Fasce per più oggetti",
      hint: "Scegli gli oggetti: le fasce che definisci valgono per tutti.",
      count: (n) => `${n} oggetti`,
      change: "Cambia oggetti",
      starts: (lines) => `Si parte dalle sue fasce: ${lines}`,
      same: "Ha già le stesse fasce",
      replaced: (n) => (n === 1 ? "La sua fascia sarà sostituita" : `Le sue ${n} fasce saranno sostituite`),
      leaves: (names) => `Si stacca da ${names}`,
      removed: "Tolto: tiene una copia delle fasce",
      next: (n) => `Avanti con ${n} oggetti`,
      done: (n) => (n === 1 ? "Conferma 1 oggetto" : `Conferma ${n} oggetti`),
      together: (names) => `Insieme a ${names}: si staccherà`,
      unsaved: "Salva per applicare.",
    },
    programs: {
      loadOne: "Carica un programma",
      saveAs: "Salva come programma",
      titleCard: "Tutti gli oggetti di questa card",
      name: "Nome del nuovo programma",
      saveObject: "Salva questa programmazione",
      saveCard: "Salva la situazione attuale di tutti gli oggetti",
      none: "Nessun programma salvato",
      load: "Carica",
      remove: "Elimina",
      count: (n) => (n === 1 ? "1 oggetto" : `${n} oggetti`),
      overwrite: (name) => `Sostituire il programma "${name}"?`,
      confirmRemove: (name) => `Eliminare il programma "${name}"?`,
      saved: "Programma salvato",
      loaded: (name) => `"${name}" caricato: controlla e salva`,
      apply: (n) => (n === 1 ? "Applica a 1 oggetto" : `Applica a ${n} oggetti`),
      applyTitle: (name) => `Applica "${name}"`,
      cleared: "verrà tolto tutto",
      notIncluded: "non è in questo programma: resta com'è",
      failed: "Non è stato possibile leggere o salvare i programmi.",
      back: "Indietro",
      applying: "Applicazione in corso…",
      applied: "Programma applicato",
    },
    empty: "In questa card non ci sono ancora oggetti.",
    howToChoose: "Per scegliere gli oggetti: Modifica la plancia, poi Modifica sotto questa card, poi «Oggetti di questa card».",
    notLoaded: "Aggiungi prima l'integrazione Day Bands.",
    failed: "Lettura dei programmi non riuscita.",
    types: { all: "Tutti", light: "Luci", switch: "Interruttori", fan: "Ventole", valve: "Valvole", input_boolean: "Virtuali", script: "Script", scene: "Scene" },
    editor: {
      title: "Titolo",
      view: "Vista iniziale",
      show_view_switch: "Mostra il selettore Giorno / Settimana",
      hide_idle: "All'apertura nascondi gli oggetti fermi (sospesi o senza giorni)",
      objects: "Oggetti di questa card",
      search: "Cerca in Home Assistant…",
      more: "Scrivi per trovare gli altri.",
      name: "Nome",
      icon: "Icona (facoltativa)",
      color: "Colore (facoltativo)",
      up: "Sposta su",
      bands: "a fasce",
      run: "si esegue",
      domains: {
        binary_sensor: "sensore binario",
        schedule: "helper programma",
        switch: "interruttore",
        light: "luce",
        fan: "ventilatore",
        input_boolean: "interruttore virtuale",
        valve: "valvola",
        script: "script",
        scene: "scena",
      },
    },
  },
};

const textsOf = (hass) =>
  TEXTS[(hass?.locale?.language || hass?.language || "en").slice(0, 2)] || TEXTS.en;

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const clock = (minutes) => {
  const m = ((minutes % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

const length = (minutes) => {
  if (minutes < 60) return `${minutes}′`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)}h${rest ? ` ${rest}′` : ""}`;
};

// Theme names come from the colour picker of HA; anything else is ignored.
const cssColor = (value, fallback) => {
  if (/^#[0-9a-f]{3,8}$/i.test(value || "")) return value;
  if (/^[a-z-]+$/i.test(value || "")) return `var(--${value}-color, ${fallback})`;
  return fallback;
};

// The objects of a card may be written as plain entity ids.
const entriesOf = (config) =>
  (config.entities || [])
    .map((entry) => (typeof entry === "string" ? { entity: entry } : entry))
    .filter((entry) => entry && DOMAINS[String(entry.entity).split(".")[0]]);

// Time of day of an item on a weekday (0 = Monday), or null if it is not known.
const timeOn = (item, day, sun) => {
  if (item.mode === "time") return item.start;
  const event = sun?.[day]?.[item.mode];
  if (event === null || event === undefined) return null;
  return (((event + item.start) % DAY) + DAY) % DAY;
};

// Whether an item goes on for a while: not a script or a scene, and not what only
// switches on or off.
const lasts = (item) => item.kind === "band" && !item.action;

// End of a band that starts on a weekday, in minutes from the start of that day
// (so more than a day if it crosses midnight). Null if it is not known, or if
// sunset has passed already and the band does not run.
const endOn = (item, day, sun) => {
  const from = timeOn(item, day, sun);
  if (from === null) return null;
  if (!item.until) return from + item.duration;
  const { mode, offset, at } = item.until;
  // At a time of day: the first one after the start.
  if (mode === "time") return from < at ? at : at + DAY;
  for (const ahead of mode === "sunrise" ? [0, 1] : [0]) {
    const event = sun?.[(day + ahead) % 7]?.[mode];
    if (event === null || event === undefined) return null;
    const end = ahead * DAY + event + offset;
    if (end > from) return end;
  }
  return null;
};

// The days on which an item does not run because its end comes first.
const neverRuns = (item, day, sun) => {
  if (item.until?.mode !== "sunset") return false;
  const from = timeOn(item, day, sun);
  const sunset = sun?.[day]?.sunset;
  return from !== null && typeof sunset === "number" && sunset + item.until.offset <= from;
};

// What one object does on a weekday: bands (minutes from..to) and runs.
const marksOf = (items, day, sun) => {
  const marks = [];
  const previous = (day + 6) % 7;
  for (const item of items) {
    // A band started the day before may still be running after midnight.
    if (lasts(item) && item.days[previous]) {
      const end = endOn(item, previous, sun);
      if (end !== null && end > DAY) marks.push({ item, from: 0, to: end - DAY, spill: true });
    }
    if (item.days[day] && !neverRuns(item, day, sun)) {
      const from = timeOn(item, day, sun);
      const end = lasts(item) ? endOn(item, day, sun) : null;
      marks.push({ item, from, to: end === null ? null : Math.min(end, DAY) });
    }
  }
  return marks.sort((a, b) => (a.from ?? DAY) - (b.from ?? DAY));
};

// Short name of a group of days: runs of three or more become "M–T".
const daysLabel = (days, t) => {
  if (days.length === 7) return t.allDays;
  const runs = [];
  for (const day of days) {
    const run = runs[runs.length - 1];
    if (run && run[run.length - 1] === day - 1) run.push(day);
    else runs.push([day]);
  }
  return runs
    .map((run) =>
      run.length > 2
        ? `${t.letters[run[0]]}–${t.letters[run[run.length - 1]]}`
        : run.map((day) => t.letters[day]).join(" "),
    )
    .join(" ");
};

// One row for all the days on which the same things happen.
const weekRows = (items, sun, today, t) => {
  const groups = new Map();
  for (let day = 0; day < 7; day++) {
    const marks = marksOf(items, day, sun);
    // Sunrise and sunset move by a minute or so from one day to the next:
    // for them the programmed offset is compared, not the time of that day.
    const key = JSON.stringify(
      marks
        .map(({ item, from, to, spill }) =>
          JSON.stringify(
            item.mode === "time" && !item.until
              ? [from, to, item.kind, item.action]
              : [item.mode, item.start, item.duration, item.kind, Boolean(spill), item.until, item.action],
          ),
        )
        .sort(),
    );
    const group = groups.get(key) || { days: [], marks };
    group.days.push(day);
    if (day === today) group.marks = marks;
    groups.set(key, group);
  }
  return [...groups.values()].map(({ days, marks }) => ({
    label: daysLabel(days, t),
    names: days.map((day) => t.days[day]).join(", "),
    today: days.includes(today),
    marks,
  }));
};

const signed = (minutes) => (minutes ? ` ${minutes < 0 ? "−" : "+"}${length(Math.abs(minutes))}` : "");

// "until sunrise +15′".
const untilText = (item, t) =>
  item.until.mode === "time" ? `${t.until} ${clock(item.until.at)}` : `${t.edit.until[item.until.mode]}${signed(item.until.offset)}`;

const describe = (mark, t) => {
  const { item } = mark;
  if (mark.spill) return `${t.until} ${clock(mark.to)}`;
  let when = mark.from === null ? "" : clock(mark.from);
  if (item.mode !== "time") {
    const sign = item.start < 0 ? "−" : "+";
    const offset = item.start ? ` ${sign}${length(Math.abs(item.start))}` : "";
    when = `${t[item.mode]}${offset}`;
  }
  if (item.action) {
    return item.mode === "time" ? `${t.action.switches[item.action]} ${when}` : `${when} · ${t.action.switches[item.action]}`;
  }
  if (item.until) return `${when} ${untilText(item, t)}`;
  if (item.kind === "band") return `${when} ${t.for} ${length(item.duration)}`;
  return item.mode === "time" ? `${t.runs} ${when}` : when;
};

// Date, weekday (0 = Monday) and minutes of a moment in the zone of Home Assistant.
const nowIn = (timeZone, date = new Date()) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    day: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(parts.weekday),
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
};

const stateWord = (state, t) => t.states[state] || t.states.unavailable;

// The condition of an item in words, or nothing.
const conditionText = (item, t, nameOf) => {
  if (!item.only_if) return "";
  if (item.only_if.template) return `${t.condition.templateName}: ${templateName(item.only_if.template)}`;
  return t.ifText(nameOf(item.only_if.entity_id), stateWord(item.only_if.state, t));
};

// The line under an object the engine could not treat as programmed.
const statusText = (program, timeZone, t, date = new Date(), nameOf = (id) => id) => {
  if (program.status === "skipped") {
    const { at, entity_id: entity, state } = program.skipped;
    if (program.skipped.template) return t.skippedTemplate(clock(nowIn(timeZone, new Date(at)).minutes), templateName(program.skipped.error || "", 80));
    return t.skipped(clock(nowIn(timeZone, new Date(at)).minutes), nameOf(entity), stateWord(state, t));
  }
  if (program.status !== "hand") return program.status ? t[program.status] : "";
  if (!program.resumes) return t.hand;
  const now = nowIn(timeZone, date);
  const next = nowIn(timeZone, new Date(program.resumes));
  if (next.date === now.date) return t.hand + t.resumes.later(clock(next.minutes));
  const days = Math.round((Date.parse(next.date) - Date.parse(now.date)) / 86400000);
  return t.hand + (days === 1 ? t.resumes.tomorrow : t.resumes.day(t.days[next.day]));
};

const percent = (minutes) => `${((minutes / DAY) * 100).toFixed(3)}%`;

const track = (marks, now) => {
  const shapes = marks
    .filter((mark) => mark.from !== null)
    .map((mark) =>
      mark.item.kind === "band" && mark.to !== null
        ? `<i class="band" style="left:${percent(mark.from)};width:${percent(mark.to - mark.from)}"></i>`
        : `<i class="dot${mark.item.action === "off" ? " hollow" : ""}" style="left:${percent(mark.from)}"></i>`,
    )
    .join("");
  const line = now === null ? "" : `<i class="now" style="left:${percent(now)}"></i>`;
  return `<span class="track">${shapes}${line}</span>`;
};

const SCALE = `<span class="scale"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></span>`;

// Buttons of the duration: single minutes up to 5, then fives up to an hour, then
// quarters. A value typed by hand goes to the next of these.
const stepDuration = (value, up) => {
  const at = up ? value : value - 1;
  const step = at < 5 ? 1 : at < 60 ? 5 : 15;
  const next = up ? (Math.floor(value / step) + 1) * step : (Math.ceil(value / step) - 1) * step;
  return Math.max(1, Math.min(DAY, next));
};

// Minutes typed by hand, or null if they are not a duration.
const typedDuration = (text) => {
  const value = Number(text);
  return Number.isInteger(value) && value >= 1 && value <= DAY ? value : null;
};

const newItem = (domain) => {
  const run = RUN_DOMAINS.includes(domain);
  return {
    kind: run ? "run" : "band",
    mode: "time",
    start: run ? 1380 : 420,
    duration: run ? 0 : 15,
    days: [false, false, false, false, false, false, false],
  };
};

// Change between a time of day and an offset from the sun: different things.
const setMode = (item, mode) => {
  if (item.mode === mode) return;
  if (mode === "time") item.start = item.kind === "band" ? 420 : 1380;
  else if (item.mode === "time") item.start = 0;
  item.mode = mode;
};

// A band lasts a given time ("duration"), or ends with the sun.
const setEnd = (item, value) => {
  if (value === "duration") {
    delete item.until;
    item.duration ||= 60;
  } else if (value === "time") {
    // Where the band was going to end, or an hour after it starts.
    const was = item.until ? null : item.mode === "time" ? (item.start + (item.duration || 60)) % DAY : null;
    item.until = { mode: "time", offset: 0, at: item.until?.at ?? was ?? 1320 };
    item.duration = 0;
  } else {
    item.until = { mode: value, offset: item.until?.mode === "time" ? 0 : item.until?.offset || 0 };
    item.duration = 0;
  }
};

// On and off again ("both"), or only one of the two, at one moment.
const setAction = (item, value) => {
  if (value === "both") {
    delete item.action;
    item.duration ||= 15;
  } else {
    item.action = value;
    item.duration = 0;
    delete item.until;
  }
};

// The days of an item in words.
const daysText = (days, t) => {
  if (days.every(Boolean)) return t.everyDay;
  if (!days.some(Boolean)) return t.edit.noDay;
  return t.shortDays.filter((_, day) => days[day]).join(" ");
};

const capital = (text) => text[0].toUpperCase() + text.slice(1);

// One line for an item: when it starts and how long it lasts.
const summary = (item, t) => {
  let when = clock(item.start);
  if (item.mode !== "time") {
    const offset = item.start ? ` ${item.start < 0 ? "−" : "+"}${length(Math.abs(item.start))}` : "";
    when = `${capital(t[item.mode])}${offset}`;
  }
  if (item.action) {
    const does = t.action.switches[item.action];
    return item.mode === "time" ? `${capital(does)} ${when}` : `${when} · ${does}`;
  }
  if (item.until) return `${when} · ${untilText(item, t)}`;
  if (item.kind === "band") return `${when} · ${length(item.duration)}`;
  return item.mode === "time" ? `${capital(t.runs)} ${when}` : when;
};

// What is saved of a program.
const programOf = ({ enabled, always_off: alwaysOff, items }) => ({
  enabled,
  always_off: alwaysOff,
  items: structuredClone(items),
});

const domainOf = (entity) => entity.split(".")[0];
// The most that can share a program.
const SHARED = 20;
const sameItems = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const kindOf = (entity) => (RUN_DOMAINS.includes(domainOf(entity)) ? "run" : "band");

// The items of an object as they are given to another one. In sequence, the
// object in this position (from 0) starts its bands after those before it.
const copyItems = (items, position, sequence) =>
  items.map((original) => {
    const item = structuredClone(original);
    // A band that ends with the sun has no length to shift the next one by.
    if (!sequence || !lasts(item) || item.until) return item;
    item.start += (position + 1) * item.duration;
    if (item.mode === "time") {
      // Pushed past midnight: it happens on the following days.
      const later = Math.floor(item.start / DAY) % 7;
      item.days = original.days.map((_, day) => original.days[(day - later + 7) % 7]);
      item.start %= DAY;
    } else item.start = Math.min(item.start, 720);
    return item;
  });

// Whether bands at a time of day of different objects run at the same moment.
const overlapping = (lists) => {
  const busy = [];
  return lists.some((items, object) =>
    items
      .filter((i) => lasts(i) && i.mode === "time" && !i.until)
      .some((item) =>
        item.days.some((on, day) => {
          // With no day chosen, compare the times as if they were on the same one.
          const none = !item.days.some(Boolean);
          if (!on && !(none && day === 0)) return false;
          const from = day * DAY + item.start;
          const to = from + item.duration;
          const hit = busy.some((b) => b.object !== object && from < b.to && b.from < to);
          busy.push({ object, from, to });
          return hit;
        }),
      ),
  );
};

const linesOf = (items, t, nameOf) =>
  items
    .map((item) => {
      const text = describe({ item, from: item.mode === "time" ? item.start : null }, t);
      return item.only_if ? `${text}, ${conditionText(item, t, nameOf)}` : text;
    })
    .join(" · ");

// The entities that can be chosen as a condition of an object, by name.
const conditions = (hass, self, search) => {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const nameOf = (id) => hass.states[id]?.attributes.friendly_name || id;
  const rank = (id) => CONDITION_DOMAINS.indexOf(id.split(".")[0]);
  return Object.keys(hass.states)
    .filter((id) => rank(id) >= 0 && id !== self && !hass.entities?.[id]?.hidden)
    .filter((id) => words.every((word) => `${nameOf(id)} ${id}`.toLowerCase().includes(word)))
    .sort((a, b) => rank(a) - rank(b) || nameOf(a).localeCompare(nameOf(b)));
};

const STYLE = `
  :host { display: block; --db-muted: color-mix(in srgb, var(--primary-text-color) 60%, var(--secondary-text-color));
    --db-surface: color-mix(in srgb, var(--primary-text-color) 6%, var(--card-background-color)); }
  ha-card { padding: 16px; display: flex; flex-direction: column; gap: 10px; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  h1 { margin: 0; font-size: 22px; font-weight: 600; }
  button { font: inherit; color: var(--primary-text-color); cursor: pointer; background: none; border: 0; padding: 0; }
  button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .switch { display: flex; padding: 3px; border-radius: 14px; background: var(--db-surface); }
  .switch button { flex: 1; min-height: 40px; border-radius: 12px; }
  .switch button[aria-pressed="true"] { background: var(--card-background-color); font-weight: 600; }
  .days { display: flex; gap: 4px; }
  .days button { flex: 1; min-width: 0; height: 44px; border-radius: 12px; font-weight: 600; border: 1px solid var(--divider-color); }
  .days button.today { border-color: var(--primary-text-color); }
  .days button[aria-pressed="true"] { background: var(--primary-color); color: var(--text-primary-color); }
  .hint, .times, .scale, .letter { color: var(--db-muted); }
  .hint { font-size: 13px; }
  .object { padding: 14px; border-radius: 16px; background: var(--db-surface); }
  .object.chosen { box-shadow: inset 0 0 0 2px var(--primary-color); }
  ha-card.wide { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0; }
  .wide > div { display: flex; flex-direction: column; gap: 10px; }
  .wide > div:first-child { padding-right: 16px; }
  .wide > div:last-child { padding-left: 16px; border-left: 1px solid var(--divider-color); }
  .object.dim .icon, .object.dim .track { opacity: .6; }
  .object.dim .name { color: var(--db-muted); }
  .head { display: flex; align-items: center; gap: 12px; }
  .icon { flex: none; width: 36px; height: 36px; border-radius: 18px; display: flex; align-items: center; justify-content: center;
    color: var(--object); background: color-mix(in srgb, var(--object) 18%, transparent); }
  .title { flex: 1; min-width: 0; }
  .name { display: block; font-size: 16px; font-weight: 600; }
  .times { display: block; font-size: 13px; }
  .badge { flex: none; font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 10px; background: var(--warning-color); color: #1c1c1c; }
  .rows { display: block; margin-top: 10px; }
  .row { display: flex; align-items: center; gap: 8px; height: 14px; border-radius: 4px; }
  .row.today { background: color-mix(in srgb, var(--primary-text-color) 12%, transparent); }
  .letter { flex: none; width: 56px; font-size: 11px; text-align: center; white-space: nowrap; }
  .track { flex: 1; display: block; position: relative; height: 8px; border-radius: 4px;
    background: color-mix(in srgb, var(--primary-text-color) 10%, transparent); }
  .track i { position: absolute; box-sizing: border-box; }
  .band { top: 0; bottom: 0; min-width: 5px; border-radius: 4px; background: var(--object); }
  .dot { top: -2px; width: 12px; height: 12px; margin-left: -6px; border-radius: 6px; background: var(--object); }
  .row .dot { top: 0; width: 8px; height: 8px; margin-left: -4px; border-radius: 4px; }
  .dot.hollow { background: var(--card-background-color); border: 2px solid var(--object); }
  .now { top: -4px; bottom: -4px; width: 2px; background: var(--primary-text-color); }
  .scale { display: flex; justify-content: space-between; font-size: 11px; margin-top: 4px; }
  .week .scale { margin-left: 64px; }
  .note { font-size: 13px; margin-top: 8px; color: var(--warning-color); }
  .eye { display: flex; align-items: center; justify-content: center; gap: 4px; min-width: 44px; height: 40px; margin-left: auto;
    padding: 0 10px; border-radius: 20px; font-size: 13px; font-weight: 600; }
  .eye[aria-pressed="true"] { background: var(--db-surface); }
  .object[data-open] { cursor: pointer; }
  .object[data-open]:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .chevron { flex: none; color: var(--db-muted); }
  .name.all { white-space: normal; line-height: 1.35; }
  .icon.stack { position: relative; }
  .count { position: absolute; right: -4px; bottom: -4px; min-width: 18px; height: 18px; border-radius: 9px; display: flex;
    align-items: center; justify-content: center; font-size: 11px; font-weight: 700; background: var(--primary-color); color: var(--text-primary-color); }
  .members { display: flex; flex-wrap: wrap; gap: 6px; }
  .members span { font-size: 13px; padding: 5px 10px; border-radius: 16px; background: var(--db-surface); }
  .add-group { min-height: 48px; border-radius: 14px; border: 1px dashed var(--divider-color); }
  .bar { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .back { align-self: flex-start; min-height: 40px; color: var(--primary-color); }
  .dots { width: 44px; height: 44px; border-radius: 22px; font-size: 22px; font-weight: 700; }
  .sheet { border-radius: 16px; padding: 4px 14px 10px; background: var(--db-surface); border: 1px solid var(--divider-color); }
  .sheet button { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; min-height: 48px; text-align: left; }
  .toggle { flex: none; position: relative; width: 48px; height: 28px; border-radius: 14px; background: var(--divider-color); }
  .toggle::after { content: ""; position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 11px; background: #fff; }
  .toggle[aria-checked="true"] { background: var(--primary-color); }
  .toggle[aria-checked="true"]::after { left: 23px; }
  .row-item { display: flex; justify-content: space-between; align-items: center; gap: 8px; text-align: left;
    padding: 14px; border-radius: 16px; background: var(--db-surface); }
  .big { display: block; font-size: 19px; font-weight: 700; text-align: left; }
  .box { padding: 14px; border-radius: 16px; background: var(--db-surface); display: flex; flex-direction: column; gap: 12px;
    outline: 1px solid var(--primary-color); }
  .remove { color: var(--error-color); min-height: 36px; }
  .choice { display: flex; gap: 6px; }
  .choice button { flex: 1; min-height: 44px; border-radius: 12px; border: 1px solid var(--divider-color); }
  .choice button[data-act="action"] { flex: 1 1 auto; white-space: nowrap; padding: 0 6px; }
  .choice button[aria-pressed="true"], .week-days button[aria-pressed="true"] { background: var(--primary-color); color: var(--text-primary-color); }
  .label { color: var(--db-muted); font-size: 14px; }
  .stepper { display: flex; align-items: center; gap: 8px; }
  .stepper button { width: 44px; height: 44px; border-radius: 22px; border: 1px solid var(--divider-color); font-size: 20px; }
  .value { min-width: 64px; text-align: center; font-size: 20px; font-weight: 700; }
  input.minutes { font: inherit; font-size: 20px; font-weight: 700; width: 68px; min-height: 44px; box-sizing: border-box; text-align: center;
    color: var(--primary-text-color); background: var(--card-background-color); border: 1px solid var(--divider-color); border-radius: 12px; -moz-appearance: textfield; }
  input.minutes::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
  input[type="time"] { font: inherit; font-size: 20px; font-weight: 700; color: var(--primary-text-color); background: var(--card-background-color);
    border: 1px solid var(--divider-color); border-radius: 12px; padding: 8px 10px; min-height: 44px; }
  .cond { display: flex; flex-direction: column; gap: 8px; border-top: 1px solid var(--divider-color); padding-top: 12px; }
  .chip { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 44px; padding: 0 14px;
    border-radius: 12px; border: 1px solid var(--divider-color); font-weight: 600; text-align: left; }
  .choice button[data-act="cond-state"][aria-pressed="true"] { background: var(--primary-color); color: var(--text-primary-color); }
  .week-days { display: flex; gap: 4px; }
  .week-days button { flex: 1; min-width: 0; height: 40px; border-radius: 20px; border: 1px solid var(--divider-color); font-weight: 600; }
  .add { min-height: 48px; border-radius: 14px; border: 1px dashed var(--secondary-text-color); }
  .link { align-self: flex-start; min-height: 36px; color: var(--primary-color); font-size: 14px; }
  .foot { display: flex; align-items: center; gap: 16px; }
  .foot[hidden] { display: none; }
  .save { flex: 1; min-height: 52px; border-radius: 14px; background: var(--primary-color); color: var(--text-primary-color); font-weight: 700; }
  button:disabled { opacity: .45; cursor: default; }
  .types { display: flex; flex-wrap: wrap; gap: 6px; }
  .types button { min-height: 36px; padding: 0 14px; border-radius: 18px; font-size: 14px; border: 1px solid var(--divider-color); }
  .types button[aria-pressed="true"] { background: var(--primary-color); border-color: var(--primary-color); color: var(--text-primary-color); }
  header .dots { margin-left: auto; }
  header .eye + .dots { margin-left: 0; }
  .sheet button + button, .sheet .hint + button { border-top: 1px solid var(--divider-color); }
  h2 { margin: 0; font-size: 19px; }
  .target { display: flex; align-items: center; gap: 12px; text-align: left; padding: 12px; border-radius: 14px; background: var(--db-surface); }
  .tick { flex: none; box-sizing: border-box; width: 24px; height: 24px; border-radius: 7px; border: 2px solid var(--secondary-text-color);
    display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; }
  .tick.on { background: var(--primary-color); border-color: var(--primary-color); color: var(--text-primary-color); }
  .tick.ok { background: var(--success-color, #43a047); border-color: var(--success-color, #43a047); color: #fff; }
  .tick.ko { background: var(--warning-color); border-color: var(--warning-color); color: #1c1c1c; }
  .panel-box { padding: 14px; border-radius: 16px; background: var(--db-surface); display: flex; flex-direction: column; gap: 10px; }
  .preview { display: flex; align-items: center; gap: 8px; font-size: 12px; }
  .preview .who { width: 74px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .preview + .scale { margin: -4px 0 0 82px; }
  .lines { font-size: 12px; line-height: 1.6; }
  .var-row .field { width: 55%; }
  .field.code { font-family: ui-monospace, monospace; font-size: 14px; resize: vertical; }
  .tpl-result .good { color: var(--success-color, #4caf50); font-weight: 700; }
  .tpl-result .bad { color: var(--error-color); font-weight: 700; }
  .var-row input[type=checkbox] { width: 22px; height: 22px; }
  .field { font: inherit; box-sizing: border-box; width: 100%; min-height: 44px; padding: 8px 12px; border-radius: 12px;
    color: var(--primary-text-color); background: var(--card-background-color); border: 1px solid var(--divider-color); }
  .outline { min-height: 48px; border-radius: 14px; border: 1px solid var(--primary-color); color: var(--primary-color); }
  .small { min-height: 40px; padding: 0 14px; border-radius: 20px; border: 1px solid var(--primary-color); color: var(--primary-color); }
  .panel-save { min-height: 52px; border-radius: 14px; background: var(--primary-color); color: var(--text-primary-color); font-weight: 700; }
`;

// From this width on, the list of objects and the schedule of one stay side by side.
const WIDE = 640;
// Wait between two attempts to reach the integration.
const RETRY = 15000;

class DayBandsCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement("daybands-card-editor");
  }

  static getStubConfig() {
    return { entities: [] };
  }

  setConfig(config) {
    if (config.entities !== undefined && !Array.isArray(config.entities)) {
      throw new Error("entities must be a list");
    }
    this._config = { view: "day", show_view_switch: true, ...config };
    this._entries = entriesOf(this._config);
    this._view = this._config.view === "week" ? "week" : "day";
    this._day = null;
    this._hideIdle = Boolean(this._config.hide_idle);
    this._unsubscribe();
    this._data = null;
    // Opened by the calendar: what it follows, and what it only read to choose from.
    this._following = null;
    this._others = {};
    this._draft = null;
    this._panel = null;
    this._menu = false;
    if (this._hass) this._subscribe();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) {
      this._subscribe();
      return;
    }
    // Only what is shown is worth redrawing: states change all the time.
    if (this._look() !== this._shown) this._refresh();
  }

  getCardSize() {
    return 1 + (this._entries?.length || 1) * (this._view === "week" ? 4 : 2);
  }

  // In a sections view it takes the whole section: give the section more
  // columns and the card has the room to go side by side.
  getGridOptions() {
    return { columns: "full", min_columns: 6 };
  }

  // Opened on one object by the calendar, it is that object's schedule and nothing else.
  _measure(width) {
    // Hidden elements have no width: the last layout stays.
    const wide = !this._config?.open && (width ? width >= WIDE : Boolean(this._wide));
    if (wide === Boolean(this._wide)) return;
    this._wide = wide;
    // What was shown beside the list only because there was room goes away with it.
    if (!wide && this._draft?.auto && !this._draft.dirty && !this._panel) this._draft = null;
    this._menu = false;
    if (this._hass && this.shadowRoot) this._render();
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

  // The line of the present time moves; the sun times are those of the day.
  _tick() {
    if (this._data && nowIn(this._hass.config.time_zone).date !== this._date) this._subscribe();
    else this._refresh();
  }

  // A redraw the user did not ask for must not close a picker or a keyboard.
  _refresh() {
    if (this.shadowRoot?.activeElement?.tagName === "INPUT") return;
    this._render();
  }

  _look() {
    const shown = new Set([...this._entries.map((e) => e.entity), ...Object.keys(this._data?.programs || {})]);
    const states = [...shown].map((entity) => {
      const state = this._hass.states[entity];
      return state ? `${state.attributes.friendly_name}|${state.attributes.icon}` : "-";
    });
    return `${textsOf(this._hass).day}|${this._hass.themes?.darkMode}|${states.join(",")}`;
  }

  _unsubscribe() {
    this._request = (this._request || 0) + 1;
    clearTimeout(this._retry);
    this._subscription?.then((unsubscribe) => unsubscribe()).catch(() => {});
    this._subscription = null;
  }

  // Opened by the calendar the card follows what it shows, not all it could choose.
  get _watched() {
    const { open, group } = this._config;
    if (!open) return this._entries.map((entry) => entry.entity);
    return this._following || [...new Set([open, ...(group || [])])];
  }

  _subscribe() {
    if (!this._entries) return;
    this._unsubscribe();
    this._error = null;
    this._date = nowIn(this._hass.config.time_zone).date;
    this._render();
    if (!this._entries.length) return;
    const request = this._request;
    this._subscription = this._hass.connection.subscribeMessage(
      (data) => {
        if (request !== this._request) return;
        const first = !this._data;
        this._data = { ...data, programs: { ...this._others, ...data.programs } };
        if (first && this._config.open) return this._openConfigured();
        // Changed elsewhere and nothing to lose: the open object follows.
        const draft = this._draft;
        if (draft && !draft.dirty && !draft.saving) this._load(draft, this._data.programs[draft.anchor]);
        this._refresh();
      },
      { type: "daybands/subscribe", entities: this._watched },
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

  _object(entry) {
    const domain = entry.entity.split(".")[0];
    const state = this._hass.states[entry.entity];
    const program = this._data.programs[entry.entity] || { enabled: true, items: [] };
    return {
      name: entry.name || state?.attributes.friendly_name || entry.entity,
      icon: entry.icon || state?.attributes.icon || DOMAINS[domain].icon,
      color: cssColor(entry.color, DOMAINS[domain].color),
      program,
      missing: !state,
      items: program.items.filter((item) => item.days.some(Boolean)),
    };
  }

  // Who shares the program of an object, itself included, in the order of the card.
  _membersOf(entity) {
    const members = this._data?.programs[entity]?.members;
    return members ? this._inOrder(members) : [entity];
  }

  _inOrder(entities) {
    const listed = this._entries.map((entry) => entry.entity);
    const place = (entity) => (listed.includes(entity) ? listed.indexOf(entity) : listed.length);
    return [...entities].sort((a, b) => place(a) - place(b));
  }

  // One row for each program: who shares it with an object shown before has none.
  get _rows() {
    const seen = new Set();
    return this._entries.filter(({ entity }) => {
      if (seen.has(entity)) return false;
      for (const member of this._membersOf(entity)) seen.add(member);
      return true;
    });
  }

  // What the open program is called: the object, or all of those who share it.
  _draftName() {
    return this._namesOf(this._draft.members);
  }

  _namesOf(entities) {
    return entities.map((entity) => this._nameOf(entity)).join(", ");
  }

  // What the engine says of each of them, with its name when there are several.
  _notes(entities) {
    const t = textsOf(this._hass);
    return entities
      .map((entity) => {
        const program = this._data.programs[entity];
        const note = !this._hass.states[entity]
          ? t.missing
          : program
            ? statusText(program, this._hass.config.time_zone, t, new Date(), this._stateName)
            : "";
        return note && entities.length > 1 ? `${this._nameOf(entity)}: ${note}` : note;
      })
      .filter(Boolean)
      .map((note) => `<div class="note">${escapeHtml(note)}</div>`)
      .join("");
  }

  // Nothing will ever happen: suspended, or nothing with a day chosen.
  _isIdle(entry) {
    const { program, items } = this._object(entry);
    return !program.enabled || !items.length;
  }

  _objectHtml(entry, day, now) {
    const t = textsOf(this._hass);
    const object = this._object(entry);
    const { program, items } = object;
    const sun = this._data.sun;
    let times = null;
    let body;
    let empty;
    if (this._view === "day") {
      const marks = marksOf(items, day, sun);
      empty = !marks.length;
      times = empty
        ? t.nothing
        : marks
            .map((mark) => {
              const text = describe(mark, t);
              // What runs on from yesterday has already passed its condition.
              return mark.item.only_if && !mark.spill ? `${text}, ${conditionText(mark.item, t, this._stateName)}` : text;
            })
            .join(" · ");
      body = `<span class="rows">${track(marks, day === now.day ? now.minutes : null)}${SCALE}</span>`;
    } else {
      empty = !items.length;
      if (empty) times = t.nothing;
      body = `<span class="rows week">${weekRows(items, sun, now.day, t)
        .map(
          (row) => `<span class="row${row.today ? " today" : ""}">
            <span class="letter" title="${escapeHtml(row.names)}">${escapeHtml(row.label)}</span>${track(row.marks, null)}</span>`,
        )
        .join("")}${SCALE}</span>`;
    }
    const members = this._membersOf(entry.entity);
    const shared = members.length > 1;
    const suspended = !program.enabled && items.length;
    const chosen = this._wide && members.includes(this._draft?.anchor);
    return `<div class="object${empty || !program.enabled ? " dim" : ""}${chosen ? " chosen" : ""}" style="--object:${object.color}"
      ${chosen ? 'aria-current="true"' : ""} data-open="${escapeHtml(entry.entity)}" role="button" tabindex="0">
      <span class="head">
        <span class="icon${shared ? " stack" : ""}"><ha-icon icon="${escapeHtml(object.icon)}"></ha-icon>${
          shared ? `<b class="count">${members.length}</b>` : ""
        }</span>
        <span class="title"><span class="name${shared ? " all" : ""}">${escapeHtml(shared ? this._namesOf(members) : object.name)}</span>${
          times === null ? "" : `<span class="times">${escapeHtml(times)}</span>`
        }</span>
        ${suspended ? `<span class="badge">${escapeHtml(t.suspended)}</span>` : ""}
        <span class="chevron" aria-hidden="true">›</span>
      </span>${body}${this._notes(members)}</div>`;
  }

  // Shows or hides the idle objects; with them hidden it says how many there are.
  _eye() {
    if (!this._data) return "";
    const idle = this._rows.filter((entry) => this._isIdle(entry)).length;
    if (!idle) return "";
    const t = textsOf(this._hass);
    const label = escapeHtml(this._hideIdle ? t.showIdle(idle) : t.hideIdle);
    return `<button class="eye" data-idle aria-pressed="${this._hideIdle}" aria-label="${label}" title="${label}">
      <ha-icon icon="${this._hideIdle ? "mdi:eye-off-outline" : "mdi:eye-outline"}"></ha-icon>${
        this._hideIdle ? `<span>${idle}</span>` : ""
      }</button>`;
  }

  // The name Home Assistant gives to any entity.
  _stateName = (entity) => this._hass.states[entity]?.attributes.friendly_name || entity;

  _whenText(item, t) {
    const days = daysText(item.days, t);
    return item.only_if ? `${days} · ${conditionText(item, t, this._stateName)}` : days;
  }

  get _canEdit() {
    return Boolean(this._hass.user?.is_admin);
  }

  // Put the saved program of an object into the draft.
  _load(draft, program) {
    const members = program.members ? this._inOrder(program.members) : [draft.anchor];
    Object.assign(draft, programOf(program), { members, revision: program.revision, dirty: false, error: null, message: null });
    if (draft.open >= draft.items.length) draft.open = null;
  }

  _draftOf(entity) {
    const entry = this._entries.find((e) => e.entity === entity);
    const program = this._data?.programs[entity];
    if (!entry || !program) return null;
    // The anchor is the object whose saved program is being changed.
    const draft = { entry, anchor: entity, open: null, showModes: false, saving: false, saved: false, fresh: false };
    this._load(draft, program);
    return draft;
  }

  // Opened by the calendar: on one object, or on several that are to share a program.
  _openConfigured() {
    const { open, group } = this._config;
    if (group?.length > 1) {
      const members = this._inOrder(group);
      if (!sameItems([...members].sort(), [...this._membersOf(members[0])].sort())) {
        this._startGroup(members);
        return this._render();
      }
    }
    this._open(open);
  }

  // One program for these, to be saved: it starts from the first that has one.
  _startGroup(members) {
    const source = members.find((e) => this._data.programs[e].items.length) || members[0];
    this._draft = this._draftOf(source);
    this._draft.members = members;
    this._draft.fresh = true;
    this._draft.entry = this._entries.find((e) => e.entity === members[0]);
    this._changed();
  }

  // What saving another choice of objects does to them, said before.
  _effects() {
    const g = textsOf(this._hass).group;
    const draft = this._draft;
    const saved = this._membersOf(draft.anchor);
    if (sameItems([...saved].sort(), [...draft.members].sort())) return "";
    const notes = [];
    const add = (entity, text) => notes.push(`${this._nameOf(entity)}: ${text}`);
    for (const member of draft.members.filter((m) => !saved.includes(m))) {
      const items = this._data.programs[member]?.items || [];
      if (items.length && !sameItems(items, draft.items)) add(member, g.replaced(items.length));
      const others = this._membersOf(member).filter((m) => m !== member && !draft.members.includes(m));
      if (others.length) add(member, g.leaves(this._namesOf(others)));
    }
    if (saved.length > 1) for (const member of saved.filter((m) => !draft.members.includes(m))) add(member, g.removed);
    return notes.map((note) => `<div class="note">${escapeHtml(note)}</div>`).join("");
  }

  _open(entity) {
    // Side by side the list stays there while an object or a panel is open.
    if (this._panel?.apply?.running) return;
    const current = this._draft;
    if (current && !current.fresh && this._membersOf(entity).includes(current.anchor)) current.auto = false;
    else {
      const draft = this._draftOf(entity);
      if (!draft) return;
      if (current?.dirty && !window.confirm(textsOf(this._hass).edit.discard)) return;
      this._draft = draft;
    }
    this._panel = null;
    this._menu = false;
    this._render();
  }

  _leave() {
    if (this._draft.dirty && !window.confirm(textsOf(this._hass).edit.discard)) return;
    this._draft = null;
    this._panel = null;
    this._menu = false;
  }

  _changed() {
    this._draft.message = null;
    this._draft.dirty = true;
    this._draft.saved = false;
    this._draft.error = null;
  }

  async _save() {
    const draft = this._draft;
    const entity = draft.anchor;
    const { members } = draft;
    draft.saving = true;
    draft.error = null;
    this._render();
    try {
      const program = await this._hass.callWS({
        type: "daybands/save",
        entity_id: entity,
        entities: members,
        program: programOf(draft),
        revision: draft.revision,
      });
      this._data.programs[entity] = program;
      // Taken out of the group by this very change: go on with one that stayed.
      if (!members.includes(entity)) {
        draft.anchor = members[0];
        draft.entry = this._entries.find((e) => e.entity === members[0]) || draft.entry;
      }
      draft.fresh = false;
      // Each of them has the program now: do not wait to be told.
      for (const member of members) {
        this._data.programs[member] = { ...program, ...this._data.programs[member], ...programOf(program) };
      }
      this._load(draft, members.includes(entity) ? program : this._data.programs[draft.anchor]);
      if (this._config.open) {
        this._following = [...members];
        this._others = {};
        this._subscribe();
      }
      draft.saved = true;
    } catch (err) {
      draft.error = textsOf(this._hass).edit.errors[err?.code] ? err.code : "failed";
    }
    draft.saving = false;
    if (this._draft === draft) this._render();
  }

  // What a band that ends with the sun comes to today.
  _endToday(item, t) {
    const today = nowIn(this._hass.config.time_zone).day;
    const from = timeOn(item, today, this._data.sun);
    if (from === null) return "";
    const end = endOn(item, today, this._data.sun);
    if (end === null) return neverRuns(item, today, this._data.sun) ? t.edit.notToday : "";
    return t.edit.endsToday(clock(from), clock(end % DAY), length(end - from));
  }

  // Of one script only: what several share has no fields of its own.
  _variablesHtml(item, index) {
    const { members } = this._draft;
    if (item.kind !== "run" || members.length !== 1 || domainOf(members[0]) !== "script") return "";
    return variablesHtml(this._hass, fieldsOf(this, members[0]), item.variables, `data-item="${index}" ${this._draft.saving ? "disabled" : ""}`);
  }

  _itemHtml(item, index) {
    const t = textsOf(this._hass);
    const e = t.edit;
    const draft = this._draft;
    const off = draft.saving ? "disabled" : "";
    if (draft.open !== index) {
      return `<button class="row-item" data-act="open" data-item="${index}" aria-expanded="false" ${off}>
        <span><span class="big">${escapeHtml(summary(item, t))}</span><span class="times">${escapeHtml(this._whenText(item, t))}</span></span>
        <span class="chevron" aria-hidden="true">›</span></button>`;
    }
    const button = (act, value, pressed, label, extra = "") =>
      `<button data-act="${act}" data-item="${index}" data-value="${value}" ${
        pressed === null ? "" : `aria-pressed="${pressed}"`
      } ${extra} ${off}>${escapeHtml(label)}</button>`;
    const action = item.action || "both";
    const does =
      item.kind === "band"
        ? `<div class="label">${escapeHtml(t.action.title)}</div><div class="choice">${["both", "on", "off"]
            .map((value) => button("action", value, action === value, t.action[value]))
            .join("")}</div>${item.action ? `<div class="hint">${escapeHtml(t.action[`${action}Hint`])}</div>` : ""}${
            item.action === "on" && this._draft.members.some((m) => domainOf(m) === "valve") ? `<div class="note">${escapeHtml(t.action.valveHint)}</div>` : ""
          }`
        : "";
    const stepper = (label, act, value) => `<div class="bar"><span class="label">${escapeHtml(label)}</span>
      <span class="stepper">${button(act, -1, null, "−")}<span class="value">${escapeHtml(value)}</span>${button(act, 1, null, "+")}</span></div>`;
    const sunny = item.mode !== "time" || Boolean(item.until) || draft.showModes;
    const modes = sunny
      ? `<div class="label">${escapeHtml(e.start)}</div><div class="choice">${["time", "sunrise", "sunset"]
          .map((mode) => button("mode", mode, item.mode === mode, mode === "time" ? e.modeTime : capital(t[mode])))
          .join("")}</div>`
      : "";
    const start =
      item.mode === "time"
        ? `<label class="bar"><span class="label">${escapeHtml(lasts(item) && !sunny ? e.start : e.time)}</span>
            <input type="time" data-item="${index}" value="${clock(item.start)}" ${off}></label>`
        : stepper(e.offset, "offset", `${item.start > 0 ? "+" : ""}${item.start}`);
    return `<div class="box">
      <div class="bar"><button class="big summary" data-act="open" data-item="${index}" aria-expanded="true">${escapeHtml(summary(item, t))}</button>
        ${button("remove", "", null, e.remove, 'class="remove"')}</div>
      ${does}
      ${modes}
      ${start}
      ${
        lasts(item) && sunny
          ? `<div class="label">${escapeHtml(e.end)}</div><div class="choice">${["duration", "time", "sunrise", "sunset"]
              .map((end) =>
                button("end", end, (item.until?.mode || "duration") === end, end === "duration" ? e.endDuration : end === "time" ? e.endTime : capital(t[end])),
              )
              .join("")}</div>`
          : ""
      }
      ${
        item.until?.mode === "time"
          ? `<label class="bar"><span class="label">${escapeHtml(e.endAt)}</span>
              <input type="time" data-item="${index}" data-end="at" value="${clock(item.until.at)}" ${off}></label>`
          : item.until
            ? stepper(e.endOffset, "end-offset", `${item.until.offset > 0 ? "+" : ""}${item.until.offset}`)
            : ""
      }
      ${item.until ? `<div class="hint">${escapeHtml(e.untilHint[item.until.mode])}</div><div class="hint end-today">${escapeHtml(this._endToday(item, t))}</div>` : ""}
      ${
        lasts(item) && !item.until
          ? `<div class="bar"><span class="label">${escapeHtml(e.duration)}</span>
              <span class="stepper">${button("duration", -1, null, "−")}<input class="minutes" type="number" inputmode="numeric" min="1" max="${DAY}"
                data-item="${index}" value="${item.duration}" aria-label="${escapeHtml(e.duration)}" ${off}><span class="label">${escapeHtml(e.minutes)}</span>${button("duration", 1, null, "+")}</span></div>`
          : ""
      }
      <div class="week-days">${t.letters
        .map((letter, day) => button("toggle-day", day, item.days[day], letter, `aria-label="${escapeHtml(t.days[day])}"`))
        .join("")}</div>
      ${this._variablesHtml(item, index)}
      ${item.days.some(Boolean) ? "" : `<div class="note">${escapeHtml(e.noDay)}</div>`}
      ${sunny ? "" : `<button class="link" data-act="modes" ${off}>${escapeHtml(e.sunModes)}</button>`}
      ${
        item.only_if
          ? `<div class="cond"><div class="bar"><span class="label">${escapeHtml(t.condition.title)}</span>
              ${button("cond-remove", "", null, t.condition.remove, 'class="remove"')}</div>
              <button class="chip" data-act="cond-open" data-item="${index}" ${off}><span>${escapeHtml(
                item.only_if.template ? `${t.condition.templateName}: ${templateName(item.only_if.template)}` : this._stateName(item.only_if.entity_id),
              )}</span><span class="chevron" aria-hidden="true">›</span></button>
              ${
                item.only_if.template
                  ? ""
                  : `<div class="choice">${["on", "off"].map((state) => button("cond-state", state, item.only_if.state === state, t.condition.is[state])).join("")}</div>`
              }
              <div class="hint">${escapeHtml(lasts(item) ? t.condition.hint : t.condition.runHint)}</div></div>`
          : button("cond-open", "", null, t.condition.add, 'class="link"')
      }
    </div>`;
  }

  _detailHtml() {
    const t = textsOf(this._hass);
    const e = t.edit;
    const draft = this._draft;
    const { entry } = draft;
    const domain = entry.entity.split(".")[0];
    const object = this._object(entry);
    const run = RUN_DOMAINS.includes(domain);
    const admin = this._canEdit;
    const off = draft.saving ? "disabled" : "";
    const { members } = draft;
    const shared = members.length > 1;
    const dots = admin ? this._dots("object") : "";
    const copyable = this._targets(entry.entity).length && draft.items.length;
    const action = (act, label, disabled = false) =>
      `<button data-act="${act}" ${disabled || draft.saving ? "disabled" : ""}>${escapeHtml(label)}</button>`;
    const sheet = this._menu === "object"
      ? `<div class="sheet">${
          run
            ? ""
            : `<button data-act="always-off" role="switch" aria-checked="${draft.always_off}" ${off}>
                <span>${escapeHtml(e.alwaysOff)}</span><span class="toggle" aria-checked="${draft.always_off}"></span></button>
              <div class="hint">${escapeHtml(e.alwaysOffHint)}</div>`
        }${copyable ? action("copy-open", t.copy.open, draft.dirty) : ""}${
          copyable && draft.dirty ? `<div class="hint">${escapeHtml(t.copy.saveFirst)}</div>` : ""
        }${action("programs-load-object", t.programs.loadOne)}${
          draft.items.length ? action("programs-save-object", t.programs.saveAs) : ""
        }</div>`
      : "";
    const head = `<div class="head" style="--object:${object.color}">
      <span class="icon"><ha-icon icon="${escapeHtml(object.icon)}"></ha-icon></span>
      <span class="title"><span class="name">${escapeHtml(shared ? t.group.count(members.length) : object.name)}</span></span>
      ${
        admin
          ? `<button class="toggle" data-act="master" role="switch" aria-checked="${draft.enabled}" aria-label="${escapeHtml(e.active)}" ${off}></button>`
          : ""
      }</div>`;
    const state = draft.saving ? e.saving : draft.message || (draft.dirty ? e.dirty : draft.saved ? e.saved : draft.enabled ? "" : e.paused);
    const rows = admin
      ? draft.items.map((item, index) => this._itemHtml(item, index)).join("")
      : draft.items
          .map(
            (item) => `<div class="row-item"><span><span class="big">${escapeHtml(summary(item, t))}</span>
              <span class="times">${escapeHtml(this._whenText(item, t))}</span></span></div>`,
          )
          .join("");
    // Opened on one object by the calendar: the way back is its own.
    const back = this._config.open || this._wide ? "<span></span>" : `<button class="back" data-act="back">‹ ${escapeHtml(e.back)}</button>`;
    return `<div class="bar">${back}${dots}</div>
      ${sheet}${head}
      ${shared ? `<div class="members">${members.map((m) => `<span>${escapeHtml(this._nameOf(m))}</span>`).join("")}</div>` : ""}
      ${
        admin && this._entries.length > 1 && (shared || draft.fresh)
          ? `<button class="back" data-act="group-change" ${off}>${escapeHtml(t.group.change)}</button>`
          : ""
      }
      ${this._notes(members)}${admin ? this._effects() : ""}
      ${run ? `<div class="hint">${escapeHtml(e.isRun[domain])}</div>` : ""}
      ${state ? `<div class="hint status">${escapeHtml(state)}</div>` : ""}
      ${rows || `<div class="hint">${escapeHtml(e.none)}</div>`}
      ${admin ? `<button class="add" data-act="add" ${off}>${escapeHtml(e.add)}</button>` : `<div class="hint">${escapeHtml(e.readOnly)}</div>`}
      ${draft.error ? `<div class="note" role="alert">${escapeHtml(e.errors[draft.error])}</div>` : ""}
      <div class="foot" ${draft.dirty || draft.saving ? "" : "hidden"}>
        <button class="back" data-act="undo" ${off}>${escapeHtml(e.undo)}</button>
        <button class="save" data-act="save" ${off || (draft.fresh && !draft.items.length ? "disabled" : "")}>${escapeHtml(e.save)}</button></div>`;
  }

  _dots(scope) {
    const label = escapeHtml(textsOf(this._hass).edit.menu);
    return `<button class="dots" data-act="menu" data-value="${scope}" aria-label="${label}" title="${label}" aria-expanded="${this._menu === scope}">⋯</button>`;
  }

  // The objects of the card that can receive the items of another one.
  _targets(source) {
    const together = this._draft?.members || [source];
    return this._entries
      .map((entry) => entry.entity)
      .filter((entity) => entity !== source && !together.includes(entity) && kindOf(entity) === kindOf(source));
  }

  // Save into several objects, one after the other, noting how each one went.
  async _apply(job, entities) {
    job.running = true;
    job.results ||= {};
    for (const entity of entities) delete job.results[entity];
    this._render();
    for (const entity of entities) {
      if (job.results[entity]) continue;
      const current = this._data.programs[entity];
      const items = job.itemsFor(entity);
      // A group stays one if all of it gets the same; otherwise this one leaves it.
      const members = this._membersOf(entity);
      const whole = members.every((m) => entities.includes(m) && sameItems(job.itemsFor(m), items));
      const saved = whole ? members : [entity];
      try {
        this._data.programs[entity] = await this._hass.callWS({
          type: "daybands/save",
          entity_id: entity,
          entities: saved,
          program: { ...programOf(current), items },
          revision: current.revision,
        });
        for (const member of saved) job.results[member] = "ok";
      } catch (err) {
        const code = textsOf(this._hass).edit.errors[err?.code] ? err.code : "failed";
        for (const member of saved) job.results[member] = code;
      }
      this._render();
    }
    job.running = false;
    this._render();
  }

  _resultRows(job, entities) {
    const t = textsOf(this._hass);
    return entities
      .map((entity) => {
        const result = job.results[entity];
        const mark = result === "ok" ? "ok" : result ? "ko" : "";
        const text =
          result === "ok"
            ? `${t.copy.saved} · ${linesOf(job.itemsFor(entity), t, this._stateName) || t.copy.none}`
            : result
              ? t.edit.errors[result]
              : t.copy.running;
        return `<div class="target"><span class="tick ${mark}">${mark === "ok" ? "✓" : mark ? "!" : "…"}</span>
          <span class="title"><span class="name">${escapeHtml(this._nameOf(entity))}</span>
          <span class="times">${escapeHtml(text)}</span></span></div>`;
      })
      .join("");
  }

  _nameOf(entity) {
    const entry = this._entries.find((e) => e.entity === entity);
    return entry ? this._object(entry).name : this._stateName(entity);
  }

  // ----- Condition -----

  _conditionList() {
    const t = textsOf(this._hass);
    const found = conditions(this._hass, this._draft.entry.entity, this._panel.search);
    return (
      found
        .slice(0, LISTED)
        .map((id) => {
          const state = stateWord(this._hass.states[id].state, t);
          return `<button class="target" data-act="cond-pick" data-value="${escapeHtml(id)}">
            <span class="title"><span class="name">${escapeHtml(this._stateName(id))}</span>
            <span class="times">${escapeHtml(`${t.editor.domains[id.split(".")[0]]} · ${t.condition.now(state)}`)}</span></span></button>`;
        })
        .join("") + (found.length > LISTED ? `<div class="hint">${escapeHtml(t.editor.more)}</div>` : "")
    );
  }

  _conditionHtml() {
    const t = textsOf(this._hass);
    const source = this._object(this._draft.entry);
    return `<button class="back" data-act="panel-close">‹ ${escapeHtml(this._draftName())}</button>
      <h2>${escapeHtml(t.condition.title)}</h2>
      ${this._canEdit ? templateHtml(this._hass, this._panel) : ""}
      <input id="condition-search" class="field" type="search" value="${escapeHtml(this._panel.search)}"
        placeholder="${escapeHtml(t.editor.search)}" aria-label="${escapeHtml(t.editor.search)}">
      <div class="found" style="display:flex;flex-direction:column;gap:10px">${this._conditionList()}</div>`;
  }

  // ----- Several objects with one program -----

  async _readOthers() {
    const panel = this._panel;
    const followed = new Set(this._watched.flatMap((entity) => this._membersOf(entity)));
    const others = this._entries.map((entry) => entry.entity).filter((entity) => !followed.has(entity));
    const found = {};
    try {
      // As many at a time as the integration takes.
      for (let from = 0; from < others.length; from += 100) {
        let answer;
        const first = new Promise((resolve) => (answer = resolve));
        const unsubscribe = await this._hass.connection.subscribeMessage((data) => answer(data.programs), {
          type: "daybands/subscribe",
          entities: others.slice(from, from + 100),
        });
        Object.assign(found, await first);
        unsubscribe();
      }
      this._others = found;
      Object.assign(this._data.programs, found);
      panel.loading = false;
    } catch {
      panel.failed = true;
    }
    if (this._panel === panel) this._render();
  }

  // What the choice starts from: the open group, or the first ticked with bands.
  _groupSource() {
    const { draft, selected } = this._panel;
    if (draft) return { entity: draft.anchor, ...programOf(draft) };
    const entity = this._inOrder(selected).find((e) => this._data.programs[e].items.length);
    return entity ? { entity, ...programOf(this._data.programs[entity]) } : null;
  }

  _groupHtml() {
    const t = textsOf(this._hass);
    const g = t.group;
    const { draft, selected, loading, failed, search } = this._panel;
    const back = draft ? this._namesOf(draft.members) : t.edit.back;
    const top = `<button class="back" data-act="panel-close">‹ ${escapeHtml(back)}</button>
      <h2>${escapeHtml(g.title)}</h2><div class="hint">${escapeHtml(g.hint)}</div>`;
    if (loading) return `${top}<div class="hint">${escapeHtml(failed ? t.failed : t.loading)}</div>`;
    const current = draft?.members || [];
    const candidates = this._inOrder(new Set([...this._entries.map((entry) => entry.entity), ...current]));
    const searchable = candidates.length > 4;
    const enough = selected.length >= (draft ? 1 : 2);
    return `${top}
      ${searchable ? `<input id="group-search" class="field" type="search" value="${escapeHtml(search || "")}"
        placeholder="${escapeHtml(t.editor.search)}" aria-label="${escapeHtml(t.editor.search)}">` : ""}
      ${typesHtml(this._hass, candidates, this._panel.domain)}
      <div class="found" style="display:flex;flex-direction:column;gap:10px">${this._groupRows()}</div>
      <button class="panel-save" data-act="group-run" ${enough ? "" : "disabled"}>${escapeHtml(
        draft ? g.done(selected.length) : g.next(selected.length),
      )}</button>
      <button class="back" data-act="panel-close">${escapeHtml(t.copy.cancel)}</button>`;
  }

  _groupRows() {
    const t = textsOf(this._hass);
    const g = t.group;
    const { draft, selected, search } = this._panel;
    const current = draft?.members || [];
    const source = this._groupSource();
    const candidates = this._inOrder(new Set([...this._entries.map((entry) => entry.entity), ...current]));
    const words = (search || "").toLowerCase().split(/\s+/).filter(Boolean);
    const { domain } = this._panel;
    const found = candidates.filter(
      (entity) => ofType(entity, domain) && words.every((word) => `${this._nameOf(entity)} ${entity}`.toLowerCase().includes(word)),
    );
    // Those chosen stay on top and in sight; of many others only the first, until one searches.
    const narrowed = candidates.length > 8 || words.length || domain;
    const listed = narrowed ? [...selected, ...found.filter((entity) => !selected.includes(entity))] : candidates;
    const limit = Math.max(LISTED, selected.length);
    // Bands and runs do not go together.
    const kind = selected.length ? kindOf(selected[0]) : null;
    const rows = listed.slice(0, limit).map((entity) => {
      const on = selected.includes(entity);
      const program = this._data.programs[entity];
      const items = program?.items || [];
      const missing = !this._hass.states[entity];
      const others = this._membersOf(entity).filter((m) => m !== entity && !current.includes(m) && !selected.includes(m));
      const lines = items.length ? linesOf(items, t, this._stateName) : t.copy.none;
      let text = lines;
      if (missing) text = t.missing;
      else if (draft && current.includes(entity)) text = on ? lines : g.removed;
      else if (on && source?.entity === entity) text = g.starts(lines);
      else if (on && items.length) text = source && sameItems(items, source.items) ? g.same : g.replaced(items.length);
      if (!missing && others.length) text += ` · ${g.together(this._namesOf(others))}`;
      const no = !on && (missing || (kind && kindOf(entity) !== kind) || selected.length >= SHARED);
      return `<button class="target" data-act="group-toggle" data-value="${escapeHtml(entity)}" aria-pressed="${on}" ${no ? "disabled" : ""}>
        <span class="tick ${on ? "on" : ""}">${on ? "✓" : ""}</span>
        <span class="title"><span class="name">${escapeHtml(this._nameOf(entity))}</span><span class="times">${escapeHtml(text)}</span></span></button>`;
    });
    return rows.join("") + (listed.length > limit ? `<div class="hint">${escapeHtml(t.editor.more)}</div>` : "");
  }

  // From the choice to the bands: nothing is written until they are saved.
  _groupRun() {
    const { draft } = this._panel;
    const members = this._inOrder(this._panel.selected);
    this._panel = null;
    if (draft) {
      if (sameItems(members, draft.members)) return;
      draft.members = members;
      // What is shown stands for them; the saved program stays where it was.
      draft.entry = this._entries.find((e) => e.entity === members[0]) || draft.entry;
      this._changed();
    } else this._startGroup(members);
  }

  // ----- Copy -----

  _copyItemsFor(entity) {
    const panel = this._panel;
    return copyItems(this._draft.items, panel.selected.indexOf(entity), panel.sequence);
  }

  _copyHtml() {
    const t = textsOf(this._hass);
    const c = t.copy;
    const panel = this._panel;
    const { entry, items } = this._draft;
    const source = this._object(entry);
    const back = `<button class="back" data-act="panel-close" ${panel.running ? "disabled" : ""}>‹ ${escapeHtml(this._draftName())}</button>`;

    if (panel.results) {
      const failed = panel.selected.some((e) => panel.results[e] && panel.results[e] !== "ok");
      return `${back}<h2>${escapeHtml(panel.running ? c.running : c.done)}</h2>${this._resultRows(panel, panel.selected)}
        ${failed && !panel.running ? `<button class="outline" data-act="retry">${escapeHtml(c.retry)}</button>` : ""}
        <button class="panel-save" data-act="panel-close" ${panel.running ? "disabled" : ""}>${escapeHtml(c.close)}</button>`;
    }

    const targets = this._targets(entry.entity).map((entity) => {
      const order = panel.selected.indexOf(entity);
      const count = this._data.programs[entity].items.length;
      const missing = !this._hass.states[entity];
      const others = this._membersOf(entity).filter((m) => m !== entity);
      const text = missing
        ? t.missing
        : [count ? c.replaced(count) : c.none, others.length ? t.group.together(this._namesOf(others)) : ""].filter(Boolean).join(" · ");
      return `<button class="target" data-act="copy-toggle" data-value="${escapeHtml(entity)}" aria-pressed="${order >= 0}" ${missing ? "disabled" : ""}>
        <span class="tick ${order >= 0 ? "on" : ""}">${order < 0 ? "" : panel.sequence ? order + 1 : "✓"}</span>
        <span class="title"><span class="name">${escapeHtml(this._nameOf(entity))}</span><span class="times">${escapeHtml(text)}</span></span></button>`;
    });

    const lists = [items, ...panel.selected.map((e) => this._copyItemsFor(e))];
    const names = [this._draftName(), ...panel.selected.map((e) => this._nameOf(e))];
    const today = nowIn(this._hass.config.time_zone).day;
    const bars = lists
      .map((list, i) => {
        // The times of today, whatever the days chosen.
        const marks = list.flatMap((item) => {
          const from = timeOn(item, today, this._data.sun);
          if (from === null) return [];
          if (neverRuns(item, today, this._data.sun)) return [];
          const end = lasts(item) ? endOn(item, today, this._data.sun) : null;
          return [{ item, from, to: end === null ? null : Math.min(end, DAY) }];
        });
        return `<div class="preview" style="--object:${source.color}"><span class="who">${escapeHtml(names[i])}</span>${track(marks, null)}</div>`;
      })
      .join("");

    const bands = kindOf(entry.entity) === "band";
    const water = domainOf(entry.entity) === "valve" || this._draft.always_off;
    const notes = [];
    if (panel.selected.length) {
      if (!panel.sequence && bands && water) notes.push(c.together(lists.length));
      else if (panel.sequence && overlapping(lists)) notes.push(c.overlap);
      if (items.some((i) => i.days.some(Boolean))) notes.push(c.days);
    }
    const lines = panel.sequence
      ? panel.selected.map((e) => `<div>${escapeHtml(this._nameOf(e))}: ${escapeHtml(linesOf(this._copyItemsFor(e), t, this._stateName))}</div>`).join("")
      : "";
    const choice = (value, label, on) =>
      `<button data-act="copy-mode" data-value="${value}" aria-pressed="${on}">${escapeHtml(label)}</button>`;
    const how = bands
      ? `<div class="label">${escapeHtml(c.how)}</div>
        <div class="choice">${choice("same", c.same, !panel.sequence)}${choice("sequence", c.sequence, panel.sequence)}</div>`
      : "";
    return `${back}<h2>${escapeHtml(c.title)}</h2>
      <div class="hint">${escapeHtml(c.from(this._draftName()))}: ${escapeHtml(linesOf(items, t, this._stateName))}</div>
      <div class="label">${escapeHtml(c.to)}</div>${targets.join("")}
      ${how}
      <div class="panel-box">${bars}${SCALE}
        ${lines ? `<div class="lines">${lines}</div>` : ""}
        ${panel.sequence ? `<div class="hint">${escapeHtml(c.sequenceHint)}</div>` : ""}
        ${notes.map((n) => `<div class="note">${escapeHtml(n)}</div>`).join("")}
      </div>
      <button class="panel-save" data-act="copy-run" ${panel.selected.length ? "" : "disabled"}>${escapeHtml(c.run(panel.selected.length))}</button>
      <button class="back" data-act="panel-close">${escapeHtml(c.cancel)}</button>`;
  }

  // ----- Saved programs -----

  async _programsOpen(mode, scope) {
    const panel = { type: "programs", mode, scope, list: null, name: "", message: null, apply: null };
    this._panel = panel;
    this._render();
    try {
      panel.list = await this._hass.callWS({ type: "daybands/presets" });
    } catch {
      panel.message = textsOf(this._hass).programs.failed;
      panel.list = [];
    }
    if (this._panel === panel) this._render();
  }

  async _programSave() {
    const panel = this._panel;
    const t = textsOf(this._hass).programs;
    const name = panel.name.trim();
    if (!name || !panel.list) return;
    const same = panel.list.find((p) => p.scope === panel.scope && p.name.toLowerCase() === name.toLowerCase());
    if (same && !window.confirm(t.overwrite(same.name))) return;
    const objects =
      panel.scope === "object"
        ? [{ entity_id: this._draft.entry.entity, items: programOf(this._draft).items }]
        : this._entries.map(({ entity }) => ({ entity_id: entity, items: this._data.programs[entity].items }));
    try {
      panel.list = await this._hass.callWS({ type: "daybands/preset_save", name, scope: panel.scope, objects });
      panel.name = "";
      panel.message = t.saved;
    } catch {
      panel.message = t.failed;
    }
    if (this._panel === panel) this._render();
  }

  async _programDelete(preset) {
    const panel = this._panel;
    const t = textsOf(this._hass).programs;
    if (!window.confirm(t.confirmRemove(preset.name))) return;
    try {
      panel.list = await this._hass.callWS({ type: "daybands/preset_delete", preset_id: preset.id });
      panel.message = null;
    } catch {
      panel.message = t.failed;
    }
    if (this._panel === panel) this._render();
  }

  _programLoad(preset) {
    const panel = this._panel;
    if (panel.scope === "object") {
      // Only into the draft: nothing is written until it is saved.
      const draft = this._draft;
      draft.items = structuredClone(preset.objects[0].items);
      draft.open = null;
      this._changed();
      draft.message = textsOf(this._hass).programs.loaded(preset.name);
      this._panel = null;
    } else {
      const shown = new Set(this._entries.map((entry) => entry.entity));
      const jobs = new Map(preset.objects.filter((o) => shown.has(o.entity_id)).map((o) => [o.entity_id, o.items]));
      panel.apply = {
        name: preset.name,
        running: false,
        results: null,
        entities: [...jobs.keys()].filter((entity) => this._hass.states[entity]),
        jobs,
        itemsFor: (entity) => structuredClone(jobs.get(entity)),
      };
    }
    this._render();
  }

  // The programs that make sense here: for one object those of its kind, for
  // the card those that speak of at least one of its objects.
  _programsShown() {
    const panel = this._panel;
    const shown = new Set(this._entries.map((entry) => entry.entity));
    return (panel.list || []).filter((preset) => {
      if (preset.scope !== panel.scope) return false;
      if (panel.scope === "card") return preset.objects.some((o) => shown.has(o.entity_id));
      return preset.objects[0].items.every((item) => item.kind === kindOf(this._draft.entry.entity));
    });
  }

  _programsHtml() {
    const t = textsOf(this._hass);
    const p = t.programs;
    const panel = this._panel;
    const { apply } = panel;
    const object = panel.scope === "object" ? this._object(this._draft.entry) : null;
    const busy = apply?.running ? "disabled" : "";
    const back = `<button class="back" data-act="programs-back" ${busy}>‹ ${escapeHtml(object ? this._draftName() : p.back)}</button>`;

    if (apply?.results) {
      const failed = apply.entities.some((e) => apply.results[e] && apply.results[e] !== "ok");
      return `${back}<h2>${escapeHtml(apply.running ? p.applying : p.applied)}</h2>${this._resultRows(apply, apply.entities)}
        ${failed && !apply.running ? `<button class="outline" data-act="retry">${escapeHtml(t.copy.retry)}</button>` : ""}
        <button class="panel-save" data-act="panel-close" ${busy}>${escapeHtml(t.copy.close)}</button>`;
    }

    if (apply) {
      const rows = this._entries
        .map(({ entity }) => {
          const will = apply.entities.includes(entity);
          let text;
          if (!apply.jobs.has(entity)) text = p.notIncluded;
          else if (!will) text = t.missing;
          else text = linesOf(apply.itemsFor(entity), t, this._stateName) || p.cleared;
          return `<div class="target" style="${will ? "" : "opacity:.5"}"><span class="tick ${will ? "on" : ""}">${will ? "✓" : ""}</span>
            <span class="title"><span class="name">${escapeHtml(this._nameOf(entity))}</span><span class="times">${escapeHtml(text)}</span></span></div>`;
        })
        .join("");
      const days = apply.entities.some((e) => apply.jobs.get(e).some((item) => item.days.some(Boolean)));
      return `${back}<h2>${escapeHtml(p.applyTitle(apply.name))}</h2>${rows}
        ${days ? `<div class="note">${escapeHtml(t.copy.days)}</div>` : ""}
        <button class="panel-save" data-act="programs-apply" ${apply.entities.length ? "" : "disabled"}>${escapeHtml(p.apply(apply.entities.length))}</button>
        <button class="back" data-act="programs-back">${escapeHtml(t.copy.cancel)}</button>`;
    }

    const message = panel.message ? `<div class="hint" role="status">${escapeHtml(panel.message)}</div>` : "";
    const title = `<h2>${escapeHtml(panel.mode === "save" ? p.saveAs : p.loadOne)}</h2>
      <div class="hint">${escapeHtml(object ? this._draftName() : p.titleCard)}</div>`;
    if (panel.mode === "save") {
      return `${back}${title}
        <div class="panel-box"><label class="label" for="program-name">${escapeHtml(p.name)}</label>
          <input id="program-name" class="field" type="text" maxlength="60" value="${escapeHtml(panel.name)}">
          <button class="outline" data-act="programs-save" ${panel.name.trim() && panel.list ? "" : "disabled"}>${escapeHtml(
            panel.scope === "object" ? p.saveObject : p.saveCard,
          )}</button></div>${message}`;
    }
    const rows = this._programsShown()
      .map((preset) => {
        const text = preset.scope === "object" ? linesOf(preset.objects[0].items, t, this._stateName) : p.count(preset.objects.length);
        return `<div class="target"><span class="title"><span class="name">${escapeHtml(preset.name)}</span>
          <span class="times">${escapeHtml(text)}</span></span>
          <button class="small" data-act="programs-load" data-value="${escapeHtml(preset.id)}">${escapeHtml(p.load)}</button>
          <button class="remove" data-act="programs-delete" data-value="${escapeHtml(preset.id)}" aria-label="${escapeHtml(p.remove)}">✕</button></div>`;
      })
      .join("");
    return `${back}${title}
      ${panel.list === null ? `<div class="hint">${escapeHtml(t.loading)}</div>` : rows || `<div class="hint">${escapeHtml(p.none)}</div>`}
      ${message}`;
  }

  _panelAct(act, value) {
    const panel = this._panel;
    if (act === "group-toggle") {
      panel.selected = panel.selected.includes(value)
        ? panel.selected.filter((e) => e !== value)
        : [...panel.selected, value];
    } else if (act === "domain") panel.domain = value;
    else if (act === "group-run") this._groupRun();
    else if (act === "copy-toggle") {
      panel.selected = panel.selected.includes(value)
        ? panel.selected.filter((e) => e !== value)
        : [...panel.selected, value];
    } else if (act === "cond-template-test") {
      return templateTest(this, panel);
    } else if (act === "cond-template-use") {
      const item = this._draft.items[panel.index];
      item.only_if = { template: panel.template.trim() };
      this._changed();
      this._panel = null;
    } else if (act === "cond-pick") {
      const item = this._draft.items[panel.index];
      item.only_if = { entity_id: value, state: item.only_if?.state || "on" };
      this._changed();
      this._panel = null;
    } else if (act === "copy-mode") panel.sequence = value === "sequence";
    else if (act === "copy-run") {
      panel.itemsFor = (entity) => this._copyItemsFor(entity);
      return this._apply(panel, [...panel.selected]);
    } else if (act === "programs-apply") return this._apply(panel.apply, panel.apply.entities);
    else if (act === "retry") {
      const job = panel.type === "copy" ? panel : panel.apply;
      return this._apply(job, Object.keys(job.results).filter((e) => job.results[e] !== "ok"));
    } else if (act === "programs-save") return this._programSave();
    else if (act === "programs-load") return this._programLoad(panel.list.find((p) => p.id === value));
    else if (act === "programs-delete") return this._programDelete(panel.list.find((p) => p.id === value));
    else if (act === "programs-back" && panel.apply && !panel.apply.results) panel.apply = null;
    else this._panel = null;
    this._render();
  }

  _act(button) {
    const { act, value } = button.dataset;
    if (act === "menu") {
      this._menu = this._menu === value ? false : value;
      this._render();
      return;
    }
    // Side by side, the card's own menu works also with a panel open.
    const ofCard = act.endsWith("-card") || act === "group-new";
    if (ofCard && this._panel?.apply?.running) return;
    if (this._draft) this._draft.auto = false;
    if (this._panel && !ofCard) return this._panelAct(act, value);
    if (act !== "always-off") this._menu = false;
    if (act === "group-new") {
      if (this._draft?.dirty && !window.confirm(textsOf(this._hass).edit.discard)) return;
      this._draft = null;
      this._panel = { type: "group", draft: null, selected: [], search: "" };
      this._render();
      return;
    }
    if (act === "group-change") {
      const loading = Boolean(this._config.open);
      this._panel = { type: "group", draft: this._draft, selected: [...this._draft.members], search: "", loading };
      this._render();
      return loading ? this._readOthers() : undefined;
    }
    if (act === "copy-open") {
      this._panel = { type: "copy", selected: [], sequence: false, running: false, results: null };
      this._render();
      return;
    }
    if (act.startsWith("programs-")) {
      const [, mode, scope] = act.split("-");
      return this._programsOpen(mode, scope);
    }
    const draft = this._draft;
    const index = Number(button.dataset.item);
    const item = draft.items[index];
    if (act === "cond-open") {
      this._panel = { type: "condition", index, search: "", template: item?.only_if?.template || "", test: null };
    } else if (act === "back") this._leave();
    else if (act === "save") return this._save();
    else if (act === "undo") {
      // A group not saved yet: there is nothing to go back to.
      if (draft.fresh) {
        this._draft = null;
        // Opened by the calendar there is no list: back to what is saved.
        if (this._config.open) return this._open(draft.members[0]);
      }
      else {
        draft.entry = this._entries.find((e) => e.entity === draft.anchor) || draft.entry;
        this._load(draft, this._data.programs[draft.anchor]);
      }
    }
    else if (act === "open") {
      draft.open = draft.open === index ? null : index;
      draft.showModes = false;
    } else if (act === "modes") draft.showModes = true;
    else {
      if (act === "master") draft.enabled = !draft.enabled;
      else if (act === "always-off") draft.always_off = !draft.always_off;
      else if (act === "add") {
        draft.open = draft.items.push(newItem(draft.entry.entity.split(".")[0])) - 1;
        draft.showModes = false;
      } else if (act === "remove") {
        draft.items.splice(index, 1);
        draft.open = null;
      } else if (act === "toggle-day") item.days[Number(value)] = !item.days[Number(value)];
      else if (act === "duration") item.duration = stepDuration(item.duration, value > 0);
      else if (act === "offset") item.start = Math.max(-720, Math.min(720, item.start + 5 * Number(value)));
      else if (act === "mode") setMode(item, value);
      else if (act === "action") setAction(item, value);
      else if (act === "end") setEnd(item, value);
      else if (act === "end-offset") item.until.offset = Math.max(-720, Math.min(720, item.until.offset + 5 * Number(value)));
      else if (act === "cond-state") item.only_if.state = value;
      else if (act === "cond-remove") delete item.only_if;
      this._changed();
    }
    this._render();
  }

  _input(event) {
    const input = event.target;
    if (input.id === "condition-search") {
      this._panel.search = input.value;
      this.shadowRoot.querySelector(".found").innerHTML = this._conditionList();
      return;
    }
    if (input.id === "condition-template") {
      this._panel.template = input.value;
      this._panel.test = null;
      this.shadowRoot.querySelector(".tpl-result").innerHTML = "";
      this.shadowRoot.querySelector('[data-act="cond-template-use"]').disabled = !input.value.trim();
      return;
    }
    if (input.id === "group-search") {
      this._panel.search = input.value;
      this.shadowRoot.querySelector(".found").innerHTML = this._groupRows();
      return;
    }
    if (input.id === "program-name") {
      this._panel.name = input.value;
      this.shadowRoot.querySelector('[data-act="programs-save"]').disabled = !input.value.trim() || !this._panel.list;
      return;
    }
    if (input.dataset.var !== undefined && this._draft) {
      if (setVariable(this._draft.items[Number(input.dataset.item)], input)) {
        this._changed();
        this.shadowRoot.querySelector(".foot").hidden = false;
      }
      return;
    }
    if (!this._draft || !["time", "number"].includes(input.type) || !input.value) return;
    const item = this._draft.items[Number(input.dataset.item)];
    if (input.dataset.end) {
      const [hours, minutes] = input.value.split(":").map(Number);
      item.until.at = hours * 60 + minutes;
    } else if (input.type === "number") {
      // Half typed or out of range: the last good value stays.
      const duration = typedDuration(input.value);
      if (duration === null) return;
      item.duration = duration;
    } else {
      const [hours, minutes] = input.value.split(":").map(Number);
      item.start = hours * 60 + minutes;
    }
    this._changed();
    // No full redraw: it would close the picker.
    this.shadowRoot.querySelector(".foot").hidden = false;
    this.shadowRoot.querySelector(".summary").textContent = summary(item, textsOf(this._hass));
    const today = this.shadowRoot.querySelector(".end-today");
    if (today) today.textContent = this._endToday(item, textsOf(this._hass));
  }

  _render() {
    if (!this._config || !this._hass) return;
    const t = textsOf(this._hass);
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.addEventListener("click", (event) => this._click(event));
      this.shadowRoot.addEventListener("input", (event) => this._input(event));
      this.shadowRoot.addEventListener("keydown", (event) => {
        if ((event.key === "Enter" || event.key === " ") && event.target.dataset.open) {
          event.preventDefault();
          this._open(event.target.dataset.open);
        }
      });
    }
    this._shown = this._look();
    const now = nowIn(this._hass.config.time_zone);
    const day = this._day ?? now.day;
    const { title, show_view_switch: showSwitch } = this._config;
    let body;
    if (!this._entries.length) body = `<div class="hint">${escapeHtml(t.empty)} ${escapeHtml(t.howToChoose)}</div>`;
    else if (this._error) body = `<div class="note">${escapeHtml(t[this._error])}</div>`;
    else if (!this._data) body = `<div class="hint">${escapeHtml(t.loading)}</div>`;
    else if (!this._wide && (this._panel || this._draft)) {
      this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card>${this._sideHtml()}</ha-card>`;
      return;
    } else {
      // With room for two, the second is never left empty.
      if (this._wide && !this._draft && !this._panel) {
        const first = this._rows.find((e) => !(this._hideIdle && this._isIdle(e)) && this._data.programs[e.entity]);
        this._draft = this._draftOf((first || this._entries[0]).entity);
        if (this._draft) this._draft.auto = true;
      }
      const picker =
        this._view === "day"
          ? `<div class="days">${t.letters
              .map(
                (letter, i) => `<button data-day="${i}" class="${i === now.day ? "today" : ""}"
                  aria-pressed="${i === day}" aria-label="${escapeHtml(t.days[i])}">${letter}</button>`,
              )
              .join("")}</div>
            <div class="hint">${escapeHtml(day === now.day ? t.today(t.days[day]) : t.program(t.days[day]))}</div>`
          : `<div class="hint">${escapeHtml(t.weekHint)}</div>`;
      const shown = this._rows.filter((entry) => !(this._hideIdle && this._isIdle(entry)));
      const list = shown.map((entry) => this._objectHtml(entry, day, now)).join("");
      const several = this._canEdit && this._entries.length > 1
        ? `<button class="add-group" data-act="group-new">${escapeHtml(t.group.add)}</button>`
        : "";
      body = `${picker}${list || `<div class="hint">${escapeHtml(t.allIdle)}</div>`}${several}`;
    }
    const views = showSwitch
      ? `<div class="switch">${["day", "week"]
          .map((view) => `<button data-view="${view}" aria-pressed="${view === this._view}">${t[view]}</button>`)
          .join("")}</div>`
      : "";
    const eye = this._eye();
    const dots = this._data && this._canEdit ? this._dots("card") : "";
    const sheet =
      dots && this._menu === "card"
        ? `<div class="sheet"><button data-act="programs-load-card">${escapeHtml(t.programs.loadOne)}</button>
            <button data-act="programs-save-card">${escapeHtml(t.programs.saveAs)}</button>
            <div class="hint">${escapeHtml(t.howToChoose)}</div></div>`
        : "";
    const list = `${title || eye || dots ? `<header>${title ? `<h1>${escapeHtml(title)}</h1>` : ""}${eye}${dots}</header>` : ""}
      ${sheet}${views}${body}`;
    const two = this._wide && this._data && !this._error && (this._draft || this._panel);
    this.shadowRoot.innerHTML = `<style>${STYLE}</style>${
      two ? `<ha-card class="wide"><div>${list}</div><div>${this._sideHtml()}</div></ha-card>` : `<ha-card>${list}</ha-card>`
    }`;
  }

  // The open object, or what was asked from it.
  _sideHtml() {
    const panels = { group: () => this._groupHtml(), copy: () => this._copyHtml(), programs: () => this._programsHtml(), condition: () => this._conditionHtml() };
    return this._panel ? panels[this._panel.type]() : this._detailHtml();
  }

  _click(event) {
    const button = event.target.closest("button");
    if (!button) {
      const tile = event.target.closest("[data-open]");
      if (tile) this._open(tile.dataset.open);
      return;
    }
    if (button.dataset.act) {
      this._act(button);
      return;
    }
    this._menu = false;
    if (button.dataset.view) this._view = button.dataset.view;
    else if (button.dataset.day !== undefined) this._day = Number(button.dataset.day);
    else if (button.dataset.idle !== undefined) this._hideIdle = !this._hideIdle;
    this._render();
  }
}

// Objects listed in the editor before asking to search.
const LISTED = 40;

const matching = (hass, selected, search) => {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const nameOf = (id) => hass.states[id]?.attributes.friendly_name || id;
  const others = Object.keys(hass.states)
    .filter((id) => DOMAINS[id.split(".")[0]] && !selected.includes(id) && !hass.entities?.[id]?.hidden)
    .sort((a, b) => (kindOf(a) === "run") - (kindOf(b) === "run") || nameOf(a).localeCompare(nameOf(b)));
  return [...selected, ...others].filter((id) => {
    const text = `${nameOf(id)} ${id}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
};

// One button for each type among the objects, when there is more than one.
const typesHtml = (hass, choices, active) => {
  const { types } = textsOf(hass);
  const domains = Object.keys(types).filter((domain) => choices.some((id) => id.startsWith(`${domain}.`)));
  if (domains.length < 2) return "";
  return `<div class="types">${["", ...domains]
    .map((domain) => `<button type="button" data-act="domain" data-value="${domain}" aria-pressed="${(active || "") === domain}">${escapeHtml(types[domain || "all"])}</button>`)
    .join("")}</div>`;
};

const ofType = (id, domain) => !domain || id.startsWith(`${domain}.`);

// ----- Values given to a script -----

// What a script asks for, as the control of each value; `values` are those chosen.
const variablesHtml = (hass, fields, values, extra = "") => {
  const t = textsOf(hass);
  const rows = Object.entries(fields).map(([name, field]) => {
    const selector = field.selector || {};
    const [kind] = Object.keys(selector);
    const options = selector[kind] || {};
    const value = values?.[name];
    const label = escapeHtml(field.name || name);
    const hint = field.description ? `<div class="hint">${escapeHtml(field.description)}</div>` : "";
    const data = `data-var="${escapeHtml(name)}" ${extra}`;
    const choose = (list, current) =>
      `<select class="field var" data-kind="select" ${data}><option value="">${escapeHtml(t.edit.byDefault)}</option>${list
        .map(([v, l]) => `<option value="${escapeHtml(v)}" ${String(current) === String(v) ? "selected" : ""}>${escapeHtml(l)}</option>`)
        .join("")}</select>`;
    let control;
    if (kind === "boolean") {
      control = `<input type="checkbox" class="var" data-kind="bool" ${data} ${(value ?? field.default) ? "checked" : ""}>`;
    } else if (kind === "number") {
      const unit = options.unit_of_measurement ? ` (${escapeHtml(options.unit_of_measurement)})` : "";
      control = `<input class="field var" type="number" data-kind="number" ${data} inputmode="decimal" step="${options.step ?? "any"}"
        ${options.min !== undefined ? `min="${options.min}"` : ""} ${options.max !== undefined ? `max="${options.max}"` : ""}
        placeholder="${escapeHtml(field.default ?? "")}${unit}" value="${value ?? ""}">`;
    } else if (kind === "select" && Array.isArray(options.options) && !options.multiple) {
      control = choose(options.options.map((o) => (typeof o === "object" ? [o.value, o.label ?? o.value] : [o, o])), value);
    } else if (kind === "entity" && !options.multiple) {
      const domains = [options.domain].flat().filter(Boolean);
      const ids = Object.keys(hass.states)
        .filter((id) => !domains.length || domains.includes(id.split(".")[0]))
        .sort((a, b) => (hass.states[a].attributes.friendly_name || a).localeCompare(hass.states[b].attributes.friendly_name || b))
        .slice(0, 300);
      control = choose(ids.map((id) => [id, hass.states[id].attributes.friendly_name || id]), value);
    } else if (kind === "time" || kind === "date") {
      control = `<input class="field var" type="${kind}" data-kind="${kind}" ${data} value="${escapeHtml(String(value ?? "").slice(0, kind === "time" ? 5 : 10))}">`;
    } else {
      const text = value !== undefined && typeof value !== "string" ? JSON.stringify(value) : value ?? "";
      control = `<input class="field var" type="text" data-kind="text" ${data} maxlength="255" placeholder="${escapeHtml(field.default ?? "")}" value="${escapeHtml(text)}">`;
    }
    return `<label class="bar var-row"><span class="label">${label}${field.required ? " *" : ""}</span>${control}</label>${hint}`;
  });
  if (!rows.length) return "";
  return `<div class="label">${escapeHtml(t.edit.variables)}</div><div class="hint">${escapeHtml(t.edit.variablesHint)}</div>${rows.join("")}`;
};

// What one control says: nothing (the script's own default) when it is empty.
const readVariable = (input) => {
  const { kind } = input.dataset;
  if (kind === "bool") return input.checked;
  if (input.value === "") return undefined;
  if (kind === "number") return Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : undefined;
  return kind === "time" && input.value.length === 5 ? `${input.value}:00` : input.value;
};

// Put what a control says in a set of values; true when something changed.
const setVariable = (holder, input) => {
  const value = readVariable(input);
  const name = input.dataset.var;
  const values = { ...holder.variables };
  if (value === undefined) delete values[name];
  else values[name] = value;
  if (JSON.stringify(values) === JSON.stringify(holder.variables || {})) return false;
  if (Object.keys(values).length) holder.variables = values;
  else delete holder.variables;
  return true;
};

// The fields of a script, asked once: the card is drawn again when they arrive.
const fieldsOf = (card, entity) => {
  card._fields ||= {};
  if (!(entity in card._fields)) {
    card._fields[entity] = {};
    card._hass
      .callWS({ type: "daybands/script_fields", entity_id: entity })
      .then((fields) => {
        card._fields[entity] = fields || {};
        if (card.isConnected) card._refresh();
      })
      .catch(() => {});
  }
  return card._fields[entity];
};

// ----- Condition written as a template -----

// A template in a few words: without its brackets, on one line.
const templateName = (text, most = 40) => {
  const plain = String(text).replace(/\{\{-?|-?\}\}|\{%-?|-?%\}/g, " ").replace(/\s+/g, " ").trim();
  return plain.length > most ? `${plain.slice(0, most - 1)}…` : plain;
};

// The field to write a template, with its test; `state` holds `template` and `test`.
const templateHtml = (hass, state) => {
  const c = textsOf(hass).condition;
  return `<div class="label">${escapeHtml(c.template)}</div><div class="hint">${escapeHtml(c.templateHint)}</div>
    <textarea id="condition-template" class="field code" rows="3" spellcheck="false" aria-label="${escapeHtml(c.template)}">${escapeHtml(state.template)}</textarea>
    <div class="bar"><button class="outline small" data-act="cond-template-test">${escapeHtml(c.templateTest)}</button>
      <span class="tpl-result" role="status">${templateResultHtml(hass, state.test)}</span></div>
    <button class="panel-save" data-act="cond-template-use" ${state.template.trim() ? "" : "disabled"}>${escapeHtml(c.templateUse)}</button>
    <div class="label">${escapeHtml(c.templateOr)}</div>`;
};

const templateResultHtml = (hass, test) => {
  const c = textsOf(hass).condition;
  if (!test) return "";
  if (test.error && test.result === null) return `<span class="bad">${escapeHtml(test.error)}</span>`;
  const text = test.result ? c.templateTrue : c.templateFalse;
  return `<span class="${test.result ? "good" : "bad"}">${escapeHtml(text)}</span>${test.error ? `<span class="hint"> ${escapeHtml(test.error)}</span>` : ""}`;
};

// Ask the integration what the template gives now, and show it.
const templateTest = async (card, state) => {
  const text = state.template.trim();
  if (!text) return;
  try {
    state.test = await card._hass.callWS({ type: "daybands/template_test", template: text });
  } catch (err) {
    state.test = { result: null, error: err?.message || "?" };
  }
  const slot = card.shadowRoot?.querySelector(".tpl-result");
  if (slot) slot.innerHTML = templateResultHtml(card._hass, state.test);
};

class DayBandsCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config, entities: entriesOf(config) };
    this._render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._prepare();
    else this.shadowRoot?.querySelectorAll("ha-form").forEach((form) => (form.hass = hass));
  }

  async _prepare() {
    // ha-form is loaded by HA only when one of its own editors is opened.
    if (!customElements.get("ha-form")) {
      const helpers = await window.loadCardHelpers?.();
      const card = await helpers?.createCardElement({ type: "entities", entities: [] });
      await card?.constructor.getConfigElement?.();
    }
    this._render();
  }

  _form(data, schema, changed) {
    const form = document.createElement("ha-form");
    form.hass = this._hass;
    form.data = data;
    form.schema = schema;
    form.computeLabel = (field) => this._label(field.name);
    form.addEventListener("value-changed", (event) => {
      event.stopPropagation();
      changed(event.detail.value);
    });
    return form;
  }

  _emit(config) {
    this._config = config;
    // An object with nothing of its own is written as its entity id.
    const entities = config.entities.map((entry) => (Object.keys(entry).length === 1 ? entry.entity : entry));
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: this._clean({ ...config, entities }) },
        bubbles: true,
        composed: true,
      }),
    );
    this._render();
  }

  _label(name) {
    return textsOf(this._hass).editor[name];
  }

  // What is written in the card's configuration.
  _clean(config) {
    return config;
  }

  // A line under the title of the list of objects, and whether their order counts.
  get _objectsHint() {
    return "";
  }

  get _ordered() {
    return true;
  }

  _schema() {
    const t = textsOf(this._hass);
    return [
      { name: "title", selector: { text: {} } },
      {
        name: "view",
        selector: {
          select: { mode: "dropdown", options: [{ value: "day", label: t.day }, { value: "week", label: t.week }] },
        },
      },
      { name: "show_view_switch", selector: { boolean: {} } },
      { name: "hide_idle", selector: { boolean: {} } },
    ];
  }

  _general() {
    return {
      title: this._config.title || "",
      view: this._config.view || "day",
      show_view_switch: this._config.show_view_switch ?? true,
      hide_idle: this._config.hide_idle ?? false,
    };
  }

  // Built once, so that typing keeps the focus.
  _build() {
    const t = textsOf(this._hass);
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>
      h3 { margin: 20px 0 8px; font-size: 16px; }
      .search { font: inherit; box-sizing: border-box; width: 100%; min-height: 44px; padding: 8px 12px; border-radius: 12px;
        color: var(--primary-text-color); background: none; border: 1px solid var(--divider-color); }
      .pick { display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px 0; text-align: left; font: inherit; cursor: pointer;
        color: var(--primary-text-color); background: none; border: 0; border-bottom: 1px solid var(--divider-color); }
      .tick { flex: none; box-sizing: border-box; width: 22px; height: 22px; border-radius: 6px; border: 2px solid var(--secondary-text-color);
        display: flex; align-items: center; justify-content: center; font-size: 13px; }
      [aria-checked="true"] .tick { background: var(--primary-color); border-color: var(--primary-color); color: var(--text-primary-color); }
      .name { display: block; font-weight: 600; }
      small, .hint { display: block; color: var(--secondary-text-color); font-size: 12px; }
      .hint { padding-top: 8px; }
      .object { border: 1px solid var(--divider-color); border-radius: 12px; padding: 12px; margin-top: 12px; }
      .head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-weight: 600; }
      .up { font: inherit; cursor: pointer; color: var(--primary-color); background: none; border: 0; min-height: 36px; }
      .types { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
      .types button { font: inherit; font-size: 14px; cursor: pointer; min-height: 36px; padding: 0 14px; border-radius: 18px;
        color: var(--primary-text-color); background: none; border: 1px solid var(--divider-color); }
      .types button[aria-pressed="true"] { background: var(--primary-color); border-color: var(--primary-color); color: var(--text-primary-color); }
    </style><div id="general"></div>
    <h3>${escapeHtml(t.editor.objects)}</h3>
    ${this._objectsHint ? `<div class="hint">${escapeHtml(this._objectsHint)}</div>` : ""}
    <input class="search" type="search" placeholder="${escapeHtml(t.editor.search)}" aria-label="${escapeHtml(t.editor.search)}">
    <div id="types"></div>
    <div id="list"></div><div id="looks"></div>`;
    this._generalForm = this._form(this._general(), this._schema(), (values) => this._emit({ ...this._config, ...values }));
    this.shadowRoot.getElementById("general").append(this._generalForm);
    this.shadowRoot.querySelector(".search").addEventListener("input", () => this._renderList());
    this.shadowRoot.getElementById("types").addEventListener("click", (event) => {
      const domain = event.target.closest("[data-value]")?.dataset.value;
      if (domain === undefined) return;
      this._domain = domain;
      this._renderList();
    });
    this.shadowRoot.getElementById("list").addEventListener("click", (event) => {
      const id = event.target.closest("[data-entity]")?.dataset.entity;
      if (!id) return;
      const entities = this._config.entities.filter((entry) => entry.entity !== id);
      if (entities.length === this._config.entities.length) entities.push({ entity: id });
      this._emit({ ...this._config, entities });
    });
  }

  _renderList() {
    const t = textsOf(this._hass).editor;
    const selected = this._config.entities.map((entry) => entry.entity);
    const search = this.shadowRoot.querySelector(".search").value;
    this.shadowRoot.getElementById("types").innerHTML = typesHtml(this._hass, matching(this._hass, selected, ""), this._domain);
    // Those already ticked stay on top, of whatever type.
    const found = matching(this._hass, selected, search).filter((id) => selected.includes(id) || ofType(id, this._domain));
    const shown = found.slice(0, Math.max(LISTED, selected.length));
    const list = this.shadowRoot.getElementById("list");
    const names = shown.map((id) => this._hass.states[id]?.attributes.friendly_name || id);
    list.innerHTML =
      shown
        .map((id) => {
          const domain = id.split(".")[0];
          const state = this._hass.states[id];
          const checked = selected.includes(id);
          return `<button type="button" class="pick" role="checkbox" aria-checked="${checked}" data-entity="${escapeHtml(id)}">
            <span class="tick">${checked ? "✓" : ""}</span>
            <ha-icon icon="${escapeHtml(state?.attributes.icon || DOMAINS[domain].icon)}"></ha-icon>
            <span><span class="name">${escapeHtml(state?.attributes.friendly_name || id)}</span>
              <small>${escapeHtml(`${t.domains[domain]} · ${RUN_DOMAINS.includes(domain) ? t.run : t.bands}`)}${
              names.filter((name) => name === (state?.attributes.friendly_name || id)).length > 1 ? ` · ${escapeHtml(id)}` : ""
            }</small></span></button>`;
        })
        .join("") + (found.length > shown.length ? `<div class="hint">${escapeHtml(t.more)}</div>` : "");
  }

  // Name, icon and colour of the chosen objects.
  _renderLooks() {
    const t = textsOf(this._hass).editor;
    const root = this.shadowRoot.getElementById("looks");
    const look = (entry) => ({ name: entry.name || "", icon: entry.icon || "", color: entry.color || "" });
    const signature = this._config.entities.map((entry) => entry.entity).join(",");
    if (signature === this._signature) {
      root.querySelectorAll("ha-form").forEach((form, i) => (form.data = look(this._config.entities[i])));
      return;
    }
    this._signature = signature;
    root.innerHTML = "";
    this._config.entities.forEach((entry, index) => {
      const block = document.createElement("div");
      block.className = "object";
      const label = this._hass.states[entry.entity]?.attributes.friendly_name || entry.entity;
      block.innerHTML = `<div class="head"><span>${escapeHtml(label)}</span>${
        index && this._ordered ? `<button type="button" class="up">↑ ${escapeHtml(t.up)}</button>` : ""
      }</div>`;
      block.querySelector(".up")?.addEventListener("click", () => {
        const entities = [...this._config.entities];
        [entities[index - 1], entities[index]] = [entities[index], entities[index - 1]];
        this._emit({ ...this._config, entities });
      });
      const fields = [
        { name: "name", selector: { text: {} } },
        { name: "icon", selector: { icon: {} } },
        { name: "color", selector: { ui_color: {} } },
      ];
      block.append(
        this._form(look(entry), fields, (values) => {
          const entities = [...this._config.entities];
          const next = { ...entities[index], ...values };
          // Empty fields fall back to the defaults and are not saved.
          for (const key of ["name", "icon", "color"]) if (!next[key]) delete next[key];
          entities[index] = next;
          this._emit({ ...this._config, entities });
        }),
      );
      root.append(block);
    });
  }

  _render() {
    if (!this._hass || !this._config || !customElements.get("ha-form")) return;
    if (!this.shadowRoot) this._build();
    else this._generalForm.data = this._general();
    this._renderList();
    this._renderLooks();
  }
}

// Shared with the calendar card, which is in its own file.
DayBandsCard.shared = { DOMAINS, RUN_DOMAINS, DAY, STYLE, LISTED, escapeHtml, clock, length, cssColor, nowIn, capital, conditions, conditionText, stateWord, stepDuration, typedDuration, textsOf, matching, typesHtml, ofType, entriesOf, variablesHtml, setVariable, fieldsOf, templateName, templateHtml, templateTest, Editor: DayBandsCardEditor };

customElements.define("daybands-card", DayBandsCard);
customElements.define("daybands-card-editor", DayBandsCardEditor);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "daybands-card",
  name: "Day Bands",
  description: "Time bands for any Home Assistant object, by day and by week.",
  documentationURL: "https://github.com/giannisigalotti/ha-daybands",
});

// Pure functions, for the tests.
DayBandsCard.logic = { endOn, neverRuns, setEnd, typedDuration, conditions, conditionText, copyItems, overlapping, summary, daysText, stepDuration, newItem, setMode, marksOf, describe, nowIn, cssColor, weekRows, statusText, entriesOf, matching, TEXTS };
