"""Constants of Day Bands."""

from datetime import timedelta

DOMAIN = "daybands"
STORAGE_KEY = DOMAIN
STORAGE_VERSION = 1

FRONTEND_FILE = "daybands-card.js"
FRONTEND_URL = f"/{DOMAIN}/{FRONTEND_FILE}"
CALENDAR_FILE = "daybands-calendar-card.js"
CALENDAR_URL = f"/{DOMAIN}/{CALENDAR_FILE}"

# Domains switched on at the start of a band and off at its end.
BAND_DOMAINS = ("switch", "light", "fan", "input_boolean", "valve", "climate")
# Modes a band may give a thermostat: "off" is what happens outside of bands.
HVAC_MODES = ("heat", "cool", "heat_cool", "auto", "dry", "fan_only")
# Temperatures a band may ask for, in whatever unit the thermostat uses.
MIN_TEMPERATURE = -50
MAX_TEMPERATURE = 150

# Domains only run, once, at a given time.
RUN_DOMAINS = ("script", "scene")

# Domains a condition of an item can look at: they are either on or off.
CONDITION_DOMAINS = (
    "binary_sensor",
    "input_boolean",
    "switch",
    "light",
    "fan",
    "schedule",
)

# Limits of the one-off events.
MAX_EVENTS = 500
# Objects one event can be made for at once.
MAX_GROUP = 20
MAX_DAYS_AHEAD = 366

# Minutes after a switch-off at which the result is checked. Every check but the
# last one sends the command again; the last one gives up and notifies.
OFF_CHECKS = (1, 5, 15, 16)

# A run that is noticed later than this is skipped.
RUN_GRACE = timedelta(minutes=5)

NOTIFICATIONS = {
    "en": {
        "left_off": "{name} was switched on by Day Bands and was found off during its band. It has been left off.",
        "stuck_on": "{name} could not be switched off. Please check it: it will be tried again when it comes back online.",
    },
    "it": {
        "left_off": "{name} era stato acceso da Day Bands ed è risultato spento durante la fascia. È stato lasciato spento.",
        "stuck_on": "Non è stato possibile spegnere {name}. Controllalo: si riproverà quando torna in linea.",
    },
    "de": {
        "left_off": "{name} wurde von Day Bands eingeschaltet und während seines Zeitfensters ausgeschaltet vorgefunden. Es bleibt aus.",
        "stuck_on": "{name} konnte nicht ausgeschaltet werden. Bitte prüfen: es wird erneut versucht, wenn es wieder online ist.",
    },
    "nl": {
        "left_off": "{name} was door Day Bands aangezet en bleek tijdens zijn tijdvak uit te staan. Het is uit gelaten.",
        "stuck_on": "{name} kon niet worden uitgezet. Controleer het: het wordt opnieuw geprobeerd als het weer online is.",
    },
    "fr": {
        "left_off": "{name} avait été allumé par Day Bands et a été trouvé éteint pendant sa plage. Il a été laissé éteint.",
        "stuck_on": "Impossible d'éteindre {name}. Vérifiez-le : un nouvel essai sera fait quand il sera de nouveau en ligne.",
    },
    "es": {
        "left_off": "{name} lo había encendido Day Bands y se encontró apagado durante su franja. Se ha dejado apagado.",
        "stuck_on": "No se pudo apagar {name}. Revísalo: se volverá a intentar cuando vuelva a estar en línea.",
    },
}
