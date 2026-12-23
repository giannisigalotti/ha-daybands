"""The engine: switches entities on and off following their programs.

It acts only when a band starts or ends, and remembers on disk what it switched
on. A single timer is armed for the next moment in which something has to
happen, and state changes are followed only for the entities it is waiting on.
"""

from __future__ import annotations

from collections import Counter
from collections.abc import Callable, Iterator
from copy import deepcopy
from dataclasses import asdict, dataclass, field
from datetime import date, datetime, timedelta
import hashlib
import json
import logging
from typing import Any
import uuid

from homeassistant.components import persistent_notification
from homeassistant.const import STATE_UNAVAILABLE
from homeassistant.core import (
    CALLBACK_TYPE,
    Event,
    EventStateChangedData,
    HomeAssistant,
    callback,
    split_entity_id,
)
from homeassistant.exceptions import TemplateError
from homeassistant.helpers.event import (
    async_track_point_in_utc_time,
    async_track_state_change_event,
)
from homeassistant.helpers.storage import Store
from homeassistant.helpers.template import Template
from homeassistant.util import dt as dt_util
import voluptuous as vol

from . import devices
from .const import (
    DOMAIN,
    MAX_DAYS_AHEAD,
    MAX_EVENTS,
    MAX_GROUP,
    NOTIFICATIONS,
    OFF_CHECKS,
    RUN_DOMAINS,
    RUN_GRACE,
    STORAGE_KEY,
    STORAGE_VERSION,
)
from .devices import Call, run, set_to, switch
from .presets import Presets
from .schedule import (
    Occurrence,
    check_templates,
    event_occurrence,
    items_without,
    occurrences,
    occurrences_between,
    validate_event,
    validate_look,
    validate_program,
)

_LOGGER = logging.getLogger(__name__)

# What a template may say to mean yes or no.
TEMPLATE_TRUE = frozenset({"true", "yes", "on", "enable", "1"})
TEMPLATE_FALSE = frozenset({"false", "no", "off", "disable", "0"})


@dataclass
class Memory:
    """What the engine remembers about one entity."""

    # Switched on by the engine, so to be switched off by it.
    owned: bool = False
    # Bands already dealt with: {key: {"end": iso, "status": status}}, where the
    # status is "on" (applied), "hand" (interrupted), "wait" (not available) or
    # "skip" (its condition was not true when it started).
    bands: dict[str, dict[str, str]] = field(default_factory=dict)
    # Switch-off not yet confirmed: {"since": iso, "checks": number}.
    off: dict[str, Any] | None = None
    # The last item of today left out: {"at", "entity_id", "state"}; for a
    # template, {"at", "entity_id": None, "template": the text, "error": or None}.
    skipped: dict[str, Any] | None = None
    # What a thermostat was last set to by a band: {"temperature", "hvac_mode"}.
    target: dict[str, Any] | None = None

    @property
    def empty(self) -> bool:
        """Nothing worth keeping."""
        return not (self.owned or self.bands or self.off or self.skipped)

    @property
    def waiting(self) -> bool:
        """Whether a state change of the entity matters."""
        return bool(
            self.owned
            or self.off
            or any(band["status"] == "wait" for band in self.bands.values())
        )


def _climate(entity_id: str) -> bool:
    return split_entity_id(entity_id)[0] == "climate"


def _local_date(moment: str) -> str:
    return dt_util.as_local(datetime.fromisoformat(moment)).date().isoformat()


def store_of(hass: HomeAssistant) -> Store[dict[str, Any]]:
    """Where programs and memory are saved."""
    return Store(hass, STORAGE_VERSION, STORAGE_KEY)


class Refused(Exception):
    """A change that is not allowed; the message is a code for the card."""


@dataclass(frozen=True)
class User:
    """Who asks for a change."""

    id: str
    name: str
    admin: bool


class Engine:
    """Apply the programs."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Initialize, without doing anything yet."""
        self.hass = hass
        self.programs: dict[str, dict[str, Any]] = {}
        self.memory: dict[str, Memory] = {}
        # One-off events, by id.
        self.events: dict[str, dict[str, Any]] = {}
        # Occurrences left out by someone: {"entity_id|key": {...}}.
        self.skips: dict[str, dict[str, str]] = {}
        # Where everybody may add events: {entity_id: longest duration}.
        self.allowed: dict[str, int] = {}
        # Name, icon and colour chosen for an object, shared by all cards.
        self.looks: dict[str, dict[str, str]] = {}
        # Runs already done: {"entity_id|key": iso start}.
        self._done: dict[str, str] = {}
        self._store = store_of(hass)
        self.presets = Presets(hass)
        self._saved: dict[str, Any] | None = None
        self._running = False
        self._started_at = dt_util.utcnow()
        # Runs before these moments are not to be done.
        self._edited_at: dict[str, datetime] = {}
        self._cancel_timer: CALLBACK_TYPE | None = None
        self._cancel_states: CALLBACK_TYPE | None = None
        self._watched: set[str] = set()
        self._listeners: list[Callable[[], None]] = []

    @callback
    def async_listen(self, listener: Callable[[], None]) -> CALLBACK_TYPE:
        """Call `listener` whenever programs or memory change."""
        self._listeners.append(listener)

        @callback
        def remove() -> None:
            self._listeners.remove(listener)

        return remove

    def members(self, entity_id: str) -> list[str]:
        """Return who shares the weekly program of an entity, itself included."""
        if not (group := (self.programs.get(entity_id) or {}).get("group")):
            return [entity_id]
        return [e for e, p in self.programs.items() if p.get("group") == group]

    def describe(self, entity_id: str) -> dict[str, Any]:
        """Program of an entity and what is happening to it."""
        program = self.programs.get(entity_id) or {
            "enabled": True,
            "always_off": False,
            "items": [],
        }
        status = resumes = skipped = None
        if memory := self.memory.get(entity_id):
            statuses = {band["status"] for band in memory.bands.values()}
            if memory.off and memory.off["checks"] == len(OFF_CHECKS):
                status = "stuck"
            elif "wait" in statuses:
                status = "waiting"
            elif statuses - {"skip"} == {"hand"}:
                status = "hand"
            elif (
                memory.skipped
                and _local_date(memory.skipped["at"])
                == dt_util.now().date().isoformat()
            ):
                status, skipped = "skipped", memory.skipped
        if status == "hand":
            now = dt_util.utcnow()
            starts = [
                o.start for o in self._occurrences(entity_id, now) if o.start > now
            ]
            resumes = min(starts).isoformat() if starts else None
        members = self.members(entity_id)
        return {
            **program,
            **({"members": members} if len(members) > 1 else {}),
            "status": status,
            "resumes": resumes,
            "skipped": skipped,
            "revision": self.revision(entity_id),
        }

    def revision(self, entity_id: str) -> str:
        """Fingerprint of a saved program, to notice changes made elsewhere."""
        program = json.dumps(self.programs.get(entity_id), sort_keys=True)
        # Who shares it is part of it: a member less is a change too.
        if len(members := self.members(entity_id)) > 1:
            program += ",".join(sorted(members))
        return hashlib.sha256(program.encode()).hexdigest()[:12]

    async def async_load(self) -> None:
        """Read what was saved."""
        await self.presets.async_load()
        if (data := await self._store.async_load()) is None:
            return
        self.programs = data["programs"]
        self.memory = {
            entity_id: Memory(**memory) for entity_id, memory in data["memory"].items()
        }
        self._done = data["done"]
        self.events = data.get("events", {})
        self.skips = data.get("skips", {})
        self.allowed = data.get("allowed", {})
        self.looks = data.get("looks", {})

    async def async_start(self, *_: Any) -> None:
        """Catch up with what happened while Home Assistant was not running."""
        self._running = True
        self._started_at = dt_util.utcnow()
        for memory in self.memory.values():
            # A switch-off still to be confirmed gets all its attempts again.
            if memory.off:
                memory.off = {"since": self._started_at.isoformat(), "checks": 0}
        await self._async_evaluate(check=set(self.memory))

    @callback
    def async_stop(self) -> None:
        """Stop following time and states."""
        self._running = False
        if self._cancel_timer:
            self._cancel_timer()
            self._cancel_timer = None
        self._watch(set())

    async def async_set_program(
        self,
        entity_id: str,
        program: dict[str, Any] | None,
        entities: list[str] | None = None,
    ) -> None:
        """Save, change or (with None) delete the program of an entity.

        A program may be shared: `entities` says by whom from now on, and left
        out it stays with those who share it already. Who leaves keeps a copy.
        """
        previous = self.members(entity_id)
        if entities is None:
            entities = previous
        if not 0 < len(entities) <= MAX_GROUP or len(set(entities)) != len(entities):
            raise vol.Invalid("a list of different entities is needed")
        if program is None:
            for member in entities:
                self.programs.pop(member, None)
        else:
            checked = {e: validate_program(e, program) for e in entities}
            for new in checked.values():
                check_templates(self.hass, new["items"])
            if len({split_entity_id(e)[0] in RUN_DOMAINS for e in entities}) > 1:
                raise vol.Invalid("bands and runs cannot share a program")
            if len(entities) > 1:
                group = (self.programs.get(entity_id) or {}).get("group")
                group = group or uuid.uuid4().hex[:12]
                for new in checked.values():
                    new["group"] = group
                for member in previous:
                    if member not in checked and member in self.programs:
                        self.programs[member].pop("group", None)
            elif len(previous) > 1:
                for member in previous:
                    self.programs[member].pop("group", None)
            self.programs.update(checked)
        self._drop_lonely_groups()
        await self._async_changed(*entities)

    def _drop_lonely_groups(self) -> None:
        """Undo the sharing of a program that only one entity has."""
        counts = Counter(p.get("group") for p in self.programs.values())
        for program in self.programs.values():
            if counts[program.get("group")] == 1:
                program.pop("group", None)

    async def _async_changed(self, *entity_ids: str) -> None:
        """Apply a change of what is scheduled for some entities."""
        now = dt_util.utcnow()
        for entity_id in entity_ids:
            self._edited_at[entity_id] = now
            if memory := self.memory.get(entity_id):
                # Bands that are no longer wanted are forgotten.
                keys = {o.key for o in self._occurrences(entity_id, now)}
                memory.bands = {k: v for k, v in memory.bands.items() if k in keys}
                memory.skipped = None
        await self._async_evaluate()

    def _occurrences(self, entity_id: str, now: datetime) -> list[Occurrence]:
        """Everything that is going to apply to an entity, weekly or once."""
        program = self.programs.get(entity_id)
        # A suspended entity is left alone, also by one-off events.
        if program and not program["enabled"]:
            return []
        found = list(occurrences(self.hass, program, now))
        for event_id, event in self.events.items():
            if event["entity_id"] == entity_id and (
                occurrence := event_occurrence(self.hass, event_id, event)
            ):
                found.append(occurrence)
        return [o for o in found if f"{entity_id}|{o.key}" not in self.skips]

    # ----- One-off events, skips and who may add -----

    async def async_save_event(
        self, data: dict[str, Any], user: User, event_id: str | None = None
    ) -> str:
        """Add a one-off event, or change the one with this id.

        With `entities` the same event is made for each of them: they share a
        group, and are changed, skipped and deleted together.
        """
        previous = None
        if event_id is not None:
            if (previous := self.events.get(event_id)) is None:
                raise Refused("not_found")
            if not user.admin and previous["user_id"] != user.id:
                raise Refused("unauthorized")
        data = dict(data)
        entities = data.pop("entities", None)
        if entities is None:
            entities = [data.get("entity_id")]
        elif (
            not isinstance(entities, list)
            or not 0 < len(entities) <= MAX_GROUP
            or len({str(e) for e in entities}) != len(entities)
        ):
            raise vol.Invalid("a list of different entities is needed")
        events = [validate_event({**data, "entity_id": e}) for e in entities]
        for event in events:
            if "template" in (event.get("only_if") or {}):
                # A template reads any entity: it is the administrator's.
                if not user.admin:
                    raise Refused("unauthorized")
                check_templates(self.hass, [event])
        if len({event["kind"] for event in events}) > 1:
            raise Refused("mixed")
        # The moment is the same for all of them.
        event = events[0]
        now = dt_util.utcnow()
        if (occurrence := event_occurrence(self.hass, "new", event)) is None:
            # No such sunrise or sunset, or the end comes before the start.
            raise Refused("no_end" if "until" in event else "no_sun")
        if max(occurrence.start, occurrence.end) <= now:
            raise Refused("past")
        today = dt_util.now().date()
        if (date.fromisoformat(event["date"]) - today).days > MAX_DAYS_AHEAD:
            raise Refused("too_far")
        members = self._members(event_id) if event_id is not None else []
        if len(self.events) - len(members) + len(events) > MAX_EVENTS:
            raise Refused("too_many")
        if not user.admin:
            for event in events:
                self._check_allowed(event, occurrence, members)
        # Those that stay keep their id: what is running goes on.
        kept = {self.events[i]["entity_id"]: i for i in members}
        if len(events) == 1 and event_id is not None:
            kept = {events[0]["entity_id"]: event_id}
        group = None
        if len(events) > 1:
            group = (previous or {}).get("group") or uuid.uuid4().hex[:12]
        # It stays of who made it, also when an administrator changes it.
        owner = previous or {"user_id": user.id, "user_name": user.name}
        changed = {self.events.pop(i)["entity_id"] for i in members}
        saved = []
        for event in events:
            new_id = kept.get(event["entity_id"]) or uuid.uuid4().hex[:12]
            self.events[new_id] = {
                **event,
                **({"group": group} if group else {}),
                "user_id": owner["user_id"],
                "user_name": owner["user_name"],
            }
            saved.append(new_id)
            changed.add(event["entity_id"])
        await self._async_changed(*changed)
        return saved[0]

    def _members(self, event_id: str) -> list[str]:
        """Return the events that go together with one, itself included."""
        if not (group := self.events[event_id].get("group")):
            return [event_id]
        return [i for i, e in self.events.items() if e.get("group") == group]

    def _check_allowed(
        self, event: dict[str, Any], new: Occurrence, replaced: list[str]
    ) -> None:
        """Keep the events of those who are not administrators within limits."""
        entity_id = event["entity_id"]
        if (longest := self.allowed.get(entity_id)) is None:
            raise Refused("not_allowed")
        if event["kind"] == "run" or event.get("action") == "off":
            return
        # Left on with no end: only where there is no longest duration.
        if event.get("action") == "on":
            if longest < 1440:
                raise Refused("only_on")
            return
        # Events one after the other count together.
        spans = [(new.start, new.end)]
        for other_id, other in self.events.items():
            if (
                other_id not in replaced
                and other["entity_id"] == entity_id
                and (occurrence := event_occurrence(self.hass, other_id, other))
            ):
                spans.append((occurrence.start, occurrence.end))
        start, end = new.start, new.end
        while True:
            joined = [(a, b) for a, b in spans if a <= end and b >= start]
            first = min(a for a, _ in joined)
            last = max(b for _, b in joined)
            if (first, last) == (start, end):
                break
            start, end = first, last
        if end - start > timedelta(minutes=longest):
            raise Refused("too_long")

    async def async_delete_event(self, event_id: str, user: User) -> None:
        """Forget a one-off event."""
        if (event := self.events.get(event_id)) is None:
            raise Refused("not_found")
        if not user.admin and event["user_id"] != user.id:
            raise Refused("unauthorized")
        members = self._members(event_id)
        await self._async_changed(*{self.events.pop(i)["entity_id"] for i in members})

    async def async_delete_item(self, entity_id: str, key: str, user: User) -> None:
        """Take out of a weekly program the item of an occurrence, for every week.

        Of a shared program it goes for all who share it.
        """
        if not user.admin:
            raise Refused("unauthorized")
        program = self.programs.get(entity_id)
        if not program or (items := items_without(self.hass, program, key)) is None:
            raise Refused("not_found")
        changed = {
            "enabled": program["enabled"],
            "always_off": program["always_off"],
            **({"rest": program["rest"]} if "rest" in program else {}),
            "items": items,
        }
        # A program with nothing in it is not worth keeping.
        if changed == {"enabled": True, "always_off": False, "items": []}:
            changed = None
        await self.async_set_program(entity_id, changed)

    async def async_skip(
        self, entity_id: str, key: str, skipped: bool, user: User
    ) -> None:
        """Leave out one occurrence, or put it back. Anybody may.

        Of an event on more objects it is left out for all of them.
        """
        now = dt_util.utcnow()
        found = next((o for o in self._agenda_of(entity_id, now) if o.key == key), None)
        together = [(entity_id, key, found)]
        if found and not found.event_id:
            # A shared weekly program: left out for all who share it.
            together = [
                (member, key, found)
                for member in self.members(entity_id)
                if any(o.key == key for o in self._agenda_of(member, now))
            ]
        elif found:
            together = []
            for member in self._members(found.event_id):
                event = self.events[member]
                if other := event_occurrence(self.hass, member, event):
                    together.append((event["entity_id"], other.key, other))
        if not skipped:
            removed = [self.skips.pop(f"{e}|{k}", None) for e, k, _ in together]
            if not any(removed):
                raise Refused("not_found")
        else:
            if found is None:
                raise Refused("not_found")
            if max(found.start, found.end) <= now:
                raise Refused("past")
            for other_entity, other_key, other in together:
                self.skips[f"{other_entity}|{other_key}"] = {
                    "end": max(other.start, other.end).isoformat(),
                    "user_id": user.id,
                    "user_name": user.name,
                }
        await self._async_changed(*{e for e, _, _ in together})

    async def async_set_allowed(self, allowed: dict[str, int]) -> None:
        """Choose where everybody may add events."""
        self.allowed = dict(allowed)
        await self._async_save()

    async def async_set_look(
        self, entity_id: str, look: dict[str, Any], only_new: bool = False
    ) -> None:
        """Name, icon and colour of an object, the same in every card.

        only_new is for what a card had in its own configuration: it is taken
        only if nothing was chosen yet, so the first card to bring it wins.
        """
        look = validate_look(look)
        if only_new and entity_id in self.looks:
            return
        # Kept also when empty: chosen in Day Bands, Home Assistant's look,
        # and what a card still has in its configuration is no longer used.
        self.looks[entity_id] = look
        await self._async_save()

    def _agenda_of(
        self, entity_id: str, now: datetime, days: int = MAX_DAYS_AHEAD
    ) -> list[Occurrence]:
        """Occurrences from yesterday on, also skipped or suspended ones."""
        today = dt_util.as_local(now).date()
        first, last = today - timedelta(days=1), today + timedelta(days=days)
        found: list[Occurrence] = []
        if program := self.programs.get(entity_id):
            found = list(occurrences_between(self.hass, program, first, last))
        for event_id, event in self.events.items():
            if (
                event["entity_id"] == entity_id
                and first <= date.fromisoformat(event["date"]) <= last
                and (occurrence := event_occurrence(self.hass, event_id, event))
            ):
                found.append(occurrence)
        return found

    def agenda(self, days: int) -> list[dict[str, Any]]:
        """Return what happens from today on, of all the entities with something."""
        now = dt_util.utcnow()
        midnight = dt_util.start_of_local_day()
        entities = set(self.programs) | {e["entity_id"] for e in self.events.values()}
        result = []
        for entity_id in entities:
            program = self.programs.get(entity_id)
            memory = self.memory.get(entity_id)
            left_out = memory.skipped if memory else None
            for o in self._agenda_of(entity_id, now, days - 1):
                if max(o.start, o.end) < midnight:
                    continue
                event = self.events.get(o.event_id) if o.event_id else None
                skip = self.skips.get(f"{entity_id}|{o.key}")
                result.append(
                    {
                        "entity_id": entity_id,
                        "key": o.key,
                        "start": o.start.isoformat(),
                        "end": o.end.isoformat(),
                        "only_if": o.only_if,
                        "action": o.action,
                        "target": o.target,
                        "event_id": o.event_id,
                        "event": event,
                        "group": None
                        if o.event_id or not program
                        else program.get("group"),
                        "skipped_by": skip["user_name"] if skip else None,
                        "suspended": bool(program and not program["enabled"]),
                        # Left out because its condition was not true.
                        "left_out": left_out
                        if left_out and left_out["at"] == o.start.isoformat()
                        else None,
                    }
                )
        return sorted(result, key=lambda o: (o["start"], o["entity_id"]))

    async def async_config_changed(self, *_: Any) -> None:
        """Time zone or location changed: every time has to be computed again."""
        self._started_at = dt_util.utcnow()
        await self._async_evaluate()

    async def _async_timer(self, _: datetime) -> None:
        self._cancel_timer = None
        await self._async_evaluate()

    async def _async_state_changed(self, event: Event[EventStateChangedData]) -> None:
        entity_id = event.data["entity_id"]
        old = devices.is_on(event.data["old_state"])
        new = devices.is_on(event.data["new_state"])
        if old == new or (memory := self.memory.get(entity_id)) is None:
            return
        if old and new is False and memory.owned:
            # The engine never switches off within a band: this was someone else.
            self._release(memory)
        await self._async_evaluate(check={entity_id} if old is None else set())

    @staticmethod
    def _release(memory: Memory) -> None:
        """Give up an entity until its bands in progress are over."""
        memory.owned = False
        memory.target = None
        for band in memory.bands.values():
            if band["status"] != "skip":
                band["status"] = "hand"

    async def _async_evaluate(self, check: set[str] | None = None) -> None:
        """Do what is due now and arm the timer for what comes next.

        `check` holds the entities whose state may have changed unseen: after a
        restart, or back from being unavailable.
        """
        if not self._running:
            await self._async_save()
            return
        now = dt_util.utcnow()
        calls: list[Call] = []
        moments: list[datetime] = []
        self._forget_past(now)
        entities = set(self.programs) | set(self.memory)
        entities |= {event["entity_id"] for event in self.events.values()}
        for entity_id in sorted(entities):
            found = self._occurrences(entity_id, now)
            memory = self.memory.setdefault(entity_id, Memory())
            if memory.skipped and _local_date(memory.skipped["at"]) != (
                dt_util.as_local(now).date().isoformat()
            ):
                memory.skipped = None
            if split_entity_id(entity_id)[0] in RUN_DOMAINS:
                self._do_runs(entity_id, memory, found, now, calls)
                moments += [o.start for o in found if o.start > now]
                if memory.empty:
                    del self.memory[entity_id]
                continue
            bands = [o for o in found if not o.action]
            switches = [o for o in found if o.action]
            self._do_switches(entity_id, memory, switches, bands, now, calls)
            self._do_bands(
                entity_id, memory, bands, now, entity_id in (check or ()), calls
            )
            moments += [m for o in found for m in (o.start, o.end) if m > now]
            moments += [
                datetime.fromisoformat(band["end"]) for band in memory.bands.values()
            ]
            # During a band the switch-off is on hold: see _do_bands.
            active = any(
                o.start <= now < o.end
                and memory.bands.get(o.key, {}).get("status") != "skip"
                for o in found
            )
            if memory.off and not active and memory.off["checks"] < len(OFF_CHECKS):
                moments.append(self._next_check(memory))
            if memory.empty:
                del self.memory[entity_id]
        self._done = {
            key: start
            for key, start in self._done.items()
            if now - datetime.fromisoformat(start) < timedelta(days=2)
        }

        # Past events and skips are dropped at midnight.
        if self.events or self.skips:
            tomorrow = dt_util.as_local(now) + timedelta(days=1)
            moments.append(dt_util.start_of_local_day(tomorrow))

        if self._cancel_timer:
            self._cancel_timer()
            self._cancel_timer = None
        if moments:
            self._cancel_timer = async_track_point_in_utc_time(
                self.hass, self._async_timer, min(moments)
            )
        self._watch({e for e, memory in self.memory.items() if memory.waiting})

        # Saved before acting, so that nothing switched on is ever forgotten.
        await self._async_save()
        for call in calls:
            self.hass.async_create_task(self._async_call(*call))

    def _forget_past(self, now: datetime) -> None:
        """Drop events and skips of the days before today."""
        midnight = dt_util.start_of_local_day(dt_util.as_local(now))
        for event_id, event in list(self.events.items()):
            occurrence = event_occurrence(self.hass, event_id, event)
            if occurrence is None:
                old = date.fromisoformat(event["date"]) < midnight.date()
            else:
                old = max(occurrence.start, occurrence.end) < midnight
            if old:
                del self.events[event_id]
        self.skips = {
            name: skip
            for name, skip in self.skips.items()
            if datetime.fromisoformat(skip["end"]) >= midnight
        }

    def _met(self, occurrence: Occurrence) -> bool:
        """Whether the condition of an item, if it has one, is true now."""
        if not (only_if := occurrence.only_if):
            return True
        if "template" in only_if:
            return self.template_value(only_if["template"])[0]
        state = self.hass.states.get(only_if["entity_id"])
        return state is not None and state.state == only_if["state"]

    def template_value(self, text: str) -> tuple[bool, str | None]:
        """Evaluate a template: its truth, and what is wrong with it if anything.

        What cannot be read as true or false counts as false.
        """
        try:
            value = Template(text, self.hass).async_render(parse_result=False)
        except TemplateError as err:
            _LOGGER.warning("Condition template failed: %s", err)
            return False, str(err)
        word = str(value).strip().lower()
        if word in TEMPLATE_TRUE:
            return True, None
        if word in TEMPLATE_FALSE:
            return False, None
        return False, f"not true or false: {value}"

    def _skip(self, memory: Memory, occurrence: Occurrence) -> None:
        """Note an item left out because its condition is not true."""
        assert occurrence.only_if
        if "template" in occurrence.only_if:
            text = occurrence.only_if["template"]
            memory.skipped = {
                "at": occurrence.start.isoformat(),
                "entity_id": None,
                "template": text,
                "error": self.template_value(text)[1],
            }
            return
        entity_id = occurrence.only_if["entity_id"]
        state = self.hass.states.get(entity_id)
        memory.skipped = {
            "at": occurrence.start.isoformat(),
            "entity_id": entity_id,
            "state": STATE_UNAVAILABLE if devices.is_on(state) is None else state.state,
        }

    def _do_runs(
        self,
        entity_id: str,
        memory: Memory,
        found: list[Occurrence],
        now: datetime,
        calls: list[Call],
    ) -> None:
        for occurrence in self._due(entity_id, memory, found, now):
            calls.append(run(entity_id, occurrence.variables))

    def _do_switches(
        self,
        entity_id: str,
        memory: Memory,
        found: list[Occurrence],
        bands: list[Occurrence],
        now: datetime,
        calls: list[Call],
    ) -> None:
        """Do what only switches on or off, leaving nothing to be undone later."""
        for occurrence in self._due(entity_id, memory, found, now):
            is_on = devices.is_on(self.hass.states.get(entity_id))
            in_band = any(
                o.start <= now < o.end
                and memory.bands.get(o.key, {}).get("status") != "skip"
                for o in bands
            )
            if occurrence.action == "on":
                memory.off = None
                # A band still going on switches off at its end as usual.
                if not in_band:
                    memory.owned = False
                    memory.target = None
                if _climate(entity_id) and occurrence.target:
                    # A thermostat is set also when it is on already.
                    calls.append(set_to(entity_id, occurrence.target))
                elif is_on is not True:
                    calls.append(switch(entity_id, True))
                continue
            memory.owned = False
            memory.target = None
            # A band that could not start yet is not to start any more.
            for band in memory.bands.values():
                if band["status"] == "wait":
                    band["status"] = "on"
            if is_on is False:
                continue
            # Checked and tried again like the end of a band, but not during one:
            # there it could later switch off what somebody switched on again.
            if not in_band:
                memory.off = {"since": now.isoformat(), "checks": 0}
            if is_on is not None:
                calls.append(switch(entity_id, False))

    def _due(
        self,
        entity_id: str,
        memory: Memory,
        found: list[Occurrence],
        now: datetime,
    ) -> Iterator[Occurrence]:
        """Give what has no duration and is to be done now, once."""
        since = max(
            self._started_at,
            self._edited_at.get(entity_id, self._started_at),
            now - RUN_GRACE,
        )
        for occurrence in found:
            done = f"{entity_id}|{occurrence.key}"
            if since <= occurrence.start <= now and done not in self._done:
                self._done[done] = occurrence.start.isoformat()
                if not self._met(occurrence):
                    self._skip(memory, occurrence)
                    continue
                memory.skipped = None
                yield occurrence

    def _do_bands(
        self,
        entity_id: str,
        memory: Memory,
        found: list[Occurrence],
        now: datetime,
        check: bool,
        calls: list[Call],
    ) -> None:
        is_on = devices.is_on(self.hass.states.get(entity_id))
        active = {o.key: o for o in found if o.start <= now < o.end}

        for occurrence in found:
            if band := memory.bands.get(occurrence.key):
                # A new location or time zone moves a band: if it is now still
                # to come, it has to be applied when it starts.
                if occurrence.start > now:
                    del memory.bands[occurrence.key]
                else:
                    band["end"] = occurrence.end.isoformat()
        ended = [
            key
            for key, band in memory.bands.items()
            if datetime.fromisoformat(band["end"]) <= now
        ]
        # A skipped band that ends asks for nothing, not even "always off".
        finished = any(memory.bands[key]["status"] != "skip" for key in ended)
        for key in ended:
            del memory.bands[key]

        # The condition is looked at once, when the band starts.
        for key, occurrence in active.items():
            if key not in memory.bands and not self._met(occurrence):
                memory.bands[key] = {
                    "end": occurrence.end.isoformat(),
                    "status": "skip",
                }
                self._skip(memory, occurrence)
        active = {
            key: occurrence
            for key, occurrence in active.items()
            if memory.bands.get(key, {}).get("status") != "skip"
        }

        if check and memory.owned and active and is_on is False:
            self._release(memory)
            self._notify(entity_id, "left_off")

        if memory.off and not active:
            self._follow_off(entity_id, memory, is_on, now, check, calls)

        new = [
            key
            for key in active
            if key not in memory.bands or memory.bands[key]["status"] == "wait"
        ]
        for key in new:
            memory.bands[key] = {
                "end": active[key].end.isoformat(),
                "status": "wait" if is_on is None else "on",
            }
        # The band that started last says what a thermostat is set to.
        wanted = None
        if _climate(entity_id) and active:
            latest = max(active.values(), key=lambda o: (o.start, o.key))
            wanted = latest.target or None
        if new and is_on is not None:
            if wanted:
                # A thermostat is the engine's once a band sets it, also if it
                # was on already: the band decides the temperature.
                memory.owned = True
                memory.target = wanted
                calls.append(set_to(entity_id, wanted))
            else:
                # What was already on stays with whoever switched it on, unless
                # it is still on because the engine could not switch it off.
                if is_on is False or memory.off:
                    memory.owned = True
                if is_on is False:
                    calls.append(switch(entity_id, True))
            memory.off = None
        elif finished and wanted and memory.owned and is_on and wanted != memory.target:
            # Of two bands one over the other, the first ended: back to the
            # other one. What was changed by hand in between is left.
            memory.target = wanted
            calls.append(set_to(entity_id, wanted))
        if new:
            memory.skipped = None

        program = self.programs.get(entity_id, {})
        always_off = program.get("always_off")
        rest = program.get("rest") if _climate(entity_id) else None
        if not active and (memory.owned or (finished and always_off)):
            if rest and self._can_rest(entity_id, rest):
                self._rest(entity_id, memory, rest, is_on, calls)
                return
            memory.owned = False
            memory.target = None
            if is_on is not False:
                memory.off = {"since": now.isoformat(), "checks": 0}
            if is_on is not None:
                calls.append(switch(entity_id, False))

    def _can_rest(self, entity_id: str, rest: dict[str, Any]) -> bool:
        """Whether this thermostat can do what its program says outside of bands.

        A program shared by several thermostats may ask for the auto mode of
        one that has none: that one is switched off instead.
        """
        if rest.get("hvac_mode") != "auto":
            return True
        state = self.hass.states.get(entity_id)
        if state is None or devices.is_on(state) is None:
            # Not known yet: it is decided when it comes back.
            return True
        return "auto" in (state.attributes.get("hvac_modes") or [])

    @staticmethod
    def _rest(
        entity_id: str,
        memory: Memory,
        rest: dict[str, Any],
        is_on: bool | None,
        calls: list[Call],
    ) -> None:
        """Bring a thermostat to what it does outside of bands."""
        if is_on is None:
            # Done when it comes back: it stays the engine's until then.
            return
        mode = (memory.target or {}).get("hvac_mode")
        memory.owned = False
        memory.target = None
        if not is_on:
            # Switched off by hand during the band: it stays off.
            return
        if "temperature" in rest:
            target = {"temperature": rest["temperature"]}
            calls.append(
                set_to(entity_id, {**target, **({"hvac_mode": mode} if mode else {})})
            )
        else:
            # Back to the thermostat's own schedule: the mode only.
            calls.append(set_to(entity_id, {"hvac_mode": rest["hvac_mode"]}))

    def _follow_off(
        self,
        entity_id: str,
        memory: Memory,
        is_on: bool | None,
        now: datetime,
        check: bool,
        calls: list[Call],
    ) -> None:
        """Check a switch-off, and try again while it is not confirmed."""
        assert memory.off
        if is_on is False:
            memory.off = None
            persistent_notification.async_dismiss(
                self.hass, f"{DOMAIN}_stuck_on_{entity_id}"
            )
            return
        due = memory.off["checks"] < len(OFF_CHECKS) and now >= self._next_check(memory)
        if due:
            memory.off["checks"] += 1
            if memory.off["checks"] == len(OFF_CHECKS):
                self._notify(entity_id, "stuck_on")
                due = False
        if is_on is not None and (due or check):
            calls.append(switch(entity_id, False))

    @staticmethod
    def _next_check(memory: Memory) -> datetime:
        assert memory.off
        since = datetime.fromisoformat(memory.off["since"])
        return since + timedelta(minutes=OFF_CHECKS[memory.off["checks"]])

    @callback
    def _watch(self, entity_ids: set[str]) -> None:
        if entity_ids == self._watched:
            return
        if self._cancel_states:
            self._cancel_states()
            self._cancel_states = None
        self._watched = entity_ids
        if entity_ids:
            self._cancel_states = async_track_state_change_event(
                self.hass, entity_ids, self._async_state_changed
            )

    def _notify(self, entity_id: str, message: str) -> None:
        state = self.hass.states.get(entity_id)
        language = self.hass.config.language
        texts = NOTIFICATIONS.get(language.split("-")[0], NOTIFICATIONS["en"])
        persistent_notification.async_create(
            self.hass,
            texts[message].format(name=state.name if state else entity_id),
            title="Day Bands",
            notification_id=f"{DOMAIN}_{message}_{entity_id}",
        )

    async def _async_call(
        self,
        domain: str,
        service: str,
        entity_id: str,
        data: dict[str, Any] | None = None,
    ) -> None:
        data = {**(data or {}), "entity_id": entity_id}
        try:
            await self.hass.services.async_call(domain, service, data, blocking=True)
        except Exception:
            # A switch-off is checked and tried again anyway.
            _LOGGER.exception("%s.%s failed for %s", domain, service, entity_id)

    async def _async_save(self) -> None:
        data = deepcopy(
            {
                "programs": self.programs,
                "memory": {e: asdict(m) for e, m in self.memory.items()},
                "done": self._done,
                "events": self.events,
                "skips": self.skips,
                "allowed": self.allowed,
                "looks": self.looks,
            }
        )
        if data != self._saved:
            self._saved = data
            for listener in list(self._listeners):
                listener()
            await self._store.async_save(data)
