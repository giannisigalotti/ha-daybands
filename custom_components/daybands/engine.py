"""The engine: switches entities on and off following their programs.

It acts only when a band starts or ends, and remembers on disk what it switched
on. A single timer is armed for the next moment in which something has to
happen, and state changes are followed only for the entities it is waiting on.
"""

from __future__ import annotations

from collections.abc import Callable
from copy import deepcopy
from dataclasses import asdict, dataclass, field
from datetime import datetime, timedelta
import hashlib
import json
import logging
from typing import Any

from homeassistant.components import persistent_notification
from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import (
    CALLBACK_TYPE,
    Event,
    EventStateChangedData,
    HomeAssistant,
    State,
    callback,
    split_entity_id,
)
from homeassistant.helpers.event import (
    async_track_point_in_utc_time,
    async_track_state_change_event,
)
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import (
    DOMAIN,
    NOTIFICATIONS,
    OFF_CHECKS,
    RUN_DOMAINS,
    RUN_GRACE,
    STORAGE_KEY,
    STORAGE_VERSION,
)
from .presets import Presets
from .schedule import Occurrence, occurrences, validate_program

_LOGGER = logging.getLogger(__name__)

type Call = tuple[str, str, str]  # domain, service, entity_id


@dataclass
class Memory:
    """What the engine remembers about one entity."""

    # Switched on by the engine, so to be switched off by it.
    owned: bool = False
    # Bands already dealt with: {key: {"end": iso, "status": status}}, where the
    # status is "on" (applied), "hand" (interrupted) or "wait" (not available).
    bands: dict[str, dict[str, str]] = field(default_factory=dict)
    # Switch-off not yet confirmed: {"since": iso, "checks": number}.
    off: dict[str, Any] | None = None

    @property
    def empty(self) -> bool:
        """Nothing worth keeping."""
        return not (self.owned or self.bands or self.off)

    @property
    def waiting(self) -> bool:
        """Whether a state change of the entity matters."""
        return bool(
            self.owned
            or self.off
            or any(band["status"] == "wait" for band in self.bands.values())
        )


def _is_on(state: State | None) -> bool | None:
    """On, off, or None when it cannot be told."""
    if state is None or state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
        return None
    if state.domain == "valve":
        return state.state in ("open", "opening")
    return state.state == "on"


def _call(entity_id: str, on: bool) -> Call:
    """Service that switches an entity."""
    domain = split_entity_id(entity_id)[0]
    if domain == "valve":
        return domain, "open_valve" if on else "close_valve", entity_id
    return domain, "turn_on" if on else "turn_off", entity_id


def store_of(hass: HomeAssistant) -> Store[dict[str, Any]]:
    """Where programs and memory are saved."""
    return Store(hass, STORAGE_VERSION, STORAGE_KEY)


class Engine:
    """Apply the programs."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Initialize, without doing anything yet."""
        self.hass = hass
        self.programs: dict[str, dict[str, Any]] = {}
        self.memory: dict[str, Memory] = {}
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

    def describe(self, entity_id: str) -> dict[str, Any]:
        """Program of an entity and what is happening to it."""
        program = self.programs.get(entity_id) or {
            "enabled": True,
            "always_off": False,
            "items": [],
        }
        status = resumes = None
        if memory := self.memory.get(entity_id):
            statuses = {band["status"] for band in memory.bands.values()}
            if memory.off and memory.off["checks"] == len(OFF_CHECKS):
                status = "stuck"
            elif "wait" in statuses:
                status = "waiting"
            elif statuses == {"hand"}:
                status = "hand"
        if status == "hand":
            now = dt_util.utcnow()
            starts = [
                o.start for o in occurrences(self.hass, program, now) if o.start > now
            ]
            resumes = min(starts).isoformat() if starts else None
        return {
            **program,
            "status": status,
            "resumes": resumes,
            "revision": self.revision(entity_id),
        }

    def revision(self, entity_id: str) -> str:
        """Fingerprint of a saved program, to notice changes made elsewhere."""
        program = json.dumps(self.programs.get(entity_id), sort_keys=True)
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
        self, entity_id: str, program: dict[str, Any] | None
    ) -> None:
        """Save, change or (with None) delete the program of an entity."""
        now = dt_util.utcnow()
        if program is None:
            self.programs.pop(entity_id, None)
        else:
            program = validate_program(entity_id, program)
            self.programs[entity_id] = program
        self._edited_at[entity_id] = now
        if memory := self.memory.get(entity_id):
            # Bands that are no longer in the program are forgotten.
            keys = {o.key for o in occurrences(self.hass, program, now)}
            memory.bands = {k: v for k, v in memory.bands.items() if k in keys}
        await self._async_evaluate()

    async def async_config_changed(self, *_: Any) -> None:
        """Time zone or location changed: every time has to be computed again."""
        self._started_at = dt_util.utcnow()
        await self._async_evaluate()

    async def _async_timer(self, _: datetime) -> None:
        self._cancel_timer = None
        await self._async_evaluate()

    async def _async_state_changed(self, event: Event[EventStateChangedData]) -> None:
        entity_id = event.data["entity_id"]
        old = _is_on(event.data["old_state"])
        new = _is_on(event.data["new_state"])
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
        for band in memory.bands.values():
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
        for entity_id in sorted(set(self.programs) | set(self.memory)):
            found = list(occurrences(self.hass, self.programs.get(entity_id), now))
            if split_entity_id(entity_id)[0] in RUN_DOMAINS:
                self._do_runs(entity_id, found, now, calls)
                moments += [o.start for o in found if o.start > now]
                continue
            memory = self.memory.setdefault(entity_id, Memory())
            self._do_bands(
                entity_id, memory, found, now, entity_id in (check or ()), calls
            )
            moments += [m for o in found for m in (o.start, o.end) if m > now]
            moments += [
                datetime.fromisoformat(band["end"]) for band in memory.bands.values()
            ]
            # During a band the switch-off is on hold: see _do_bands.
            active = any(o.start <= now < o.end for o in found)
            if memory.off and not active and memory.off["checks"] < len(OFF_CHECKS):
                moments.append(self._next_check(memory))
            if memory.empty:
                del self.memory[entity_id]
        self._done = {
            key: start
            for key, start in self._done.items()
            if now - datetime.fromisoformat(start) < timedelta(days=2)
        }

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

    def _do_runs(
        self,
        entity_id: str,
        found: list[Occurrence],
        now: datetime,
        calls: list[Call],
    ) -> None:
        since = max(
            self._started_at,
            self._edited_at.get(entity_id, self._started_at),
            now - RUN_GRACE,
        )
        for occurrence in found:
            done = f"{entity_id}|{occurrence.key}"
            if since <= occurrence.start <= now and done not in self._done:
                self._done[done] = occurrence.start.isoformat()
                calls.append((split_entity_id(entity_id)[0], "turn_on", entity_id))

    def _do_bands(
        self,
        entity_id: str,
        memory: Memory,
        found: list[Occurrence],
        now: datetime,
        check: bool,
        calls: list[Call],
    ) -> None:
        is_on = _is_on(self.hass.states.get(entity_id))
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
        for key in ended:
            del memory.bands[key]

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
        if new and is_on is not None:
            # What was already on stays with whoever switched it on, unless it is
            # still on because the engine could not switch it off.
            if is_on is False or memory.off:
                memory.owned = True
            if is_on is False:
                calls.append(_call(entity_id, True))
            memory.off = None

        always_off = self.programs.get(entity_id, {}).get("always_off")
        if not active and (memory.owned or (ended and always_off)):
            memory.owned = False
            if is_on is not False:
                memory.off = {"since": now.isoformat(), "checks": 0}
            if is_on is not None:
                calls.append(_call(entity_id, False))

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
            calls.append(_call(entity_id, False))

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
        texts = NOTIFICATIONS.get(language, NOTIFICATIONS["en"])
        persistent_notification.async_create(
            self.hass,
            texts[message].format(name=state.name if state else entity_id),
            title="Day Bands",
            notification_id=f"{DOMAIN}_{message}_{entity_id}",
        )

    async def _async_call(self, domain: str, service: str, entity_id: str) -> None:
        try:
            await self.hass.services.async_call(
                domain, service, {"entity_id": entity_id}, blocking=True
            )
        except Exception:
            # A switch-off is checked and tried again anyway.
            _LOGGER.exception("%s.%s failed for %s", domain, service, entity_id)

    async def _async_save(self) -> None:
        data = deepcopy(
            {
                "programs": self.programs,
                "memory": {e: asdict(m) for e, m in self.memory.items()},
                "done": self._done,
            }
        )
        if data != self._saved:
            self._saved = data
            for listener in list(self._listeners):
                listener()
            await self._store.async_save(data)
