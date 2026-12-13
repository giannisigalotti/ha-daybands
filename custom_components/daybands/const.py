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
BAND_DOMAINS = ("switch", "light", "fan", "input_boolean", "valve")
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
}
