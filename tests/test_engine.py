"""The engine, with a simulated clock."""

from datetime import timedelta

from homeassistant.components import persistent_notification
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.daybands.const import STORAGE_KEY

from .conftest import House, band, run

LAMP = "switch.lamp"
ON = f"turn_on {LAMP}"
OFF = f"turn_off {LAMP}"


def notifications(hass: HomeAssistant) -> list[str]:
    return list(persistent_notification._async_get_or_create_notifications(hass))


async def test_band_on_and_off(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 30))
    await house.goto("2026-12-13 08:59")
    assert house.take() == []
    await house.goto("2026-12-13 09:00")
    assert house.take() == [ON]
    await house.goto("2026-12-13 09:29")
    assert house.take() == []
    await house.goto("2026-12-13 09:30")
    assert house.take() == [OFF]
    await house.goto("2026-12-14 09:00")
    assert house.take() == [ON]


async def test_valve(house: House) -> None:
    await house.set("valve.water", "closed")
    await house.start()
    await house.program("valve.water", band("09:00", 10))
    await house.goto("2026-12-13 09:30")
    assert house.take() == ["open_valve valve.water", "close_valve valve.water"]


async def test_days_and_across_midnight(house: House) -> None:
    await house.start()
    # Sunday only, from 23:00 to 01:00 of Monday.
    await house.program(LAMP, band("23:00", 120, "0000001"))
    await house.goto("2026-12-13 23:00")
    assert house.take() == [ON]
    await house.goto("2026-12-14 00:59")
    assert house.take() == []
    await house.goto("2026-12-14 01:00")
    assert house.take() == [OFF]
    await house.goto("2026-12-15 01:00")
    assert house.take() == []


async def test_added_band_in_progress_applies_now(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("07:30", 60))
    assert house.take() == [ON]
    await house.goto("2026-12-13 08:30")
    assert house.take() == [OFF]


async def test_already_on_is_left_on(house: House) -> None:
    await house.set(LAMP, "on")
    await house.start()
    await house.program(LAMP, band("09:00", 30))
    await house.goto("2026-12-13 10:00")
    assert house.take() == []


async def test_switched_off_by_hand_stays_off(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 60))
    await house.goto("2026-12-13 09:10")
    house.take()
    await house.set(LAMP, "off")
    await house.goto("2026-12-13 11:00")
    assert house.take() == []
    assert notifications(house.hass) == []
    await house.goto("2026-12-14 09:00")
    assert house.take() == [ON]


async def test_off_and_on_by_hand_is_left_on(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 60))
    await house.goto("2026-12-13 09:10")
    await house.set(LAMP, "off")
    await house.set(LAMP, "on")
    house.take()
    await house.goto("2026-12-13 11:00")
    assert house.take() == []


async def test_always_off(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 60), always_off=True)
    await house.goto("2026-12-13 09:10")
    await house.set(LAMP, "off")
    await house.set(LAMP, "on")
    house.take()
    await house.goto("2026-12-13 11:00")
    assert house.take() == [OFF]


async def test_unavailable_is_not_a_hand(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 60))
    await house.goto("2026-12-13 09:10")
    house.take()
    await house.set(LAMP, "unavailable")
    await house.set(LAMP, "on")
    await house.goto("2026-12-13 10:00")
    assert house.take() == [OFF]


async def test_back_from_unavailable_but_off(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 60))
    await house.goto("2026-12-13 09:10")
    house.take()
    await house.set(LAMP, "unavailable")
    await house.set(LAMP, "off")
    await house.goto("2026-12-13 10:00")
    assert house.take() == []
    assert notifications(house.hass) == [f"daybands_left_off_{LAMP}"]


async def test_unavailable_at_start(house: House) -> None:
    await house.set(LAMP, "unavailable")
    await house.start()
    await house.program(LAMP, band("09:00", 60))
    await house.goto("2026-12-13 09:20")
    assert house.take() == []
    await house.set(LAMP, "off")
    assert house.take() == [ON]
    await house.goto("2026-12-13 10:00")
    assert house.take() == [OFF]


async def test_unavailable_for_the_whole_band(house: House) -> None:
    await house.set(LAMP, "unavailable")
    await house.start()
    await house.program(LAMP, band("09:00", 60))
    await house.goto("2026-12-13 10:30")
    await house.set(LAMP, "off")
    assert house.take() == []


async def test_failed_off_is_retried_then_notified(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 30))
    await house.goto("2026-12-13 09:10")
    house.take()
    house.broken.add(LAMP)
    await house.goto("2026-12-13 09:30")
    assert house.take() == [OFF]
    for minute in ("31", "35", "45"):
        await house.goto(f"2026-12-13 09:{int(minute) - 1}")
        assert house.take() == []
        await house.goto(f"2026-12-13 09:{minute}")
        assert house.take() == [OFF]
    assert notifications(house.hass) == []
    await house.goto("2026-12-13 09:46")
    assert notifications(house.hass) == [f"daybands_stuck_on_{LAMP}"]
    await house.goto("2026-12-13 11:00")
    assert house.take() == []
    # Back online: tried again, and the notification goes away.
    house.broken.clear()
    await house.set(LAMP, "unavailable")
    await house.set(LAMP, "on")
    assert house.take() == [OFF]
    await house.hass.async_block_till_done()
    assert notifications(house.hass) == []
    assert house.engine.memory == {}


async def test_unavailable_at_end(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 30))
    await house.goto("2026-12-13 09:10")
    house.take()
    await house.set(LAMP, "unavailable")
    await house.goto("2026-12-13 12:00")
    assert house.take() == []
    await house.set(LAMP, "on")
    assert house.take() == [OFF]


async def test_overlapping_and_adjacent_bands(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 60), band("09:30", 60), band("10:30", 30))
    await house.goto("2026-12-13 10:59")
    assert house.take() == [ON]
    await house.goto("2026-12-13 11:00")
    assert house.take() == [OFF]


async def test_hand_off_then_next_overlapping_band(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 120), band("10:00", 120))
    await house.goto("2026-12-13 09:30")
    await house.set(LAMP, "off")
    house.take()
    # A band that starts is a new request.
    await house.goto("2026-12-13 10:00")
    assert house.take() == [ON]
    await house.goto("2026-12-13 12:00")
    assert house.take() == [OFF]


async def test_suspended_or_changed_during_a_band(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("07:00", 120))
    assert house.take() == [ON]
    await house.program(LAMP, band("07:00", 120), enabled=False)
    assert house.take() == [OFF]
    await house.program(LAMP, band("07:00", 120))
    assert house.take() == [ON]
    # Longer: stays on, without a new command.
    await house.program(LAMP, band("07:00", 180))
    assert house.take() == []
    await house.engine.async_set_program(LAMP, None)
    await house.hass.async_block_till_done()
    assert house.take() == [OFF]
    assert house.engine.memory == {}


async def test_restart_during_a_band_never_applied(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 60))
    house.stop()
    house.sleep_until("2026-12-13 09:40")
    await house.start()
    assert house.take() == [ON]
    await house.goto("2026-12-13 10:00")
    assert house.take() == [OFF]


async def test_restart_after_the_end(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 60))
    await house.goto("2026-12-13 09:10")
    house.take()
    house.stop()
    house.sleep_until("2026-12-20 15:00")
    await house.start()
    assert house.take() == [OFF]


async def test_restart_found_off(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 60))
    await house.goto("2026-12-13 09:10")
    house.take()
    house.stop()
    await house.set(LAMP, "off")
    await house.start()
    await house.goto("2026-12-13 11:00")
    assert house.take() == []
    assert notifications(house.hass) == [f"daybands_left_off_{LAMP}"]


async def test_restart_keeps_hand_and_ownership(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 60))
    await house.goto("2026-12-13 09:10")
    await house.set(LAMP, "off")
    house.take()
    house.stop()
    await house.start()
    assert house.take() == []
    assert notifications(house.hass) == []


async def test_restart_before_devices_are_ready(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 60))
    await house.goto("2026-12-13 09:10")
    house.take()
    house.stop()
    await house.set(LAMP, "unavailable")
    await house.start()
    await house.set(LAMP, "on")
    await house.goto("2026-12-13 10:00")
    assert house.take() == [OFF]


async def test_saved_before_switching_on(house: House, hass_storage) -> None:
    await house.start()
    await house.program(LAMP, band("07:00", 120))
    assert hass_storage[STORAGE_KEY]["data"]["memory"][LAMP]["owned"] is True


async def test_scripts_run_once_and_are_skipped_if_missed(house: House) -> None:
    await house.start()
    await house.program("script.night", run("09:00"))
    await house.program("scene.dinner", run("07:00"))
    await house.goto("2026-12-13 09:30")
    assert house.take() == ["turn_on script.night"]
    house.stop()
    await house.start()
    assert house.take() == []
    house.stop()
    house.sleep_until("2026-12-14 09:01")
    await house.start()
    assert house.take() == []


async def test_spring_forward(house: House) -> None:
    house.sleep_until("2026-03-29 00:00")
    await house.start()
    await house.program("script.night", run("02:30"))
    await house.program(LAMP, band("01:00", 180))
    await house.goto("2026-03-29 01:59")
    assert house.take() == [ON]
    # 02:30 does not exist: it runs one hour later, once.
    await house.goto("2026-03-29 03:30")
    assert house.take() == ["turn_on script.night"]
    # Three elapsed hours, which end at 05:00 on the new clock.
    await house.goto("2026-03-29 04:59")
    assert house.take() == []
    await house.goto("2026-03-29 05:00")
    assert house.take() == [OFF]


async def test_fall_back(house: House) -> None:
    house.sleep_until("2026-10-25 00:00")
    await house.start()
    await house.program("script.night", run("02:30"))
    first = dt_util.as_utc(house.clock("2026-10-25 02:30"))
    await house.goto("2026-10-25 04:00")
    assert house.take() == ["turn_on script.night"]
    assert list(house.engine._done.values()) == [first.isoformat()]
    assert first.hour == 0


async def test_sunset_and_location_change(house: House) -> None:
    await house.start()
    await house.program(
        LAMP,
        {
            "kind": "band",
            "mode": "sunset",
            "start": 0,
            "duration": 60,
            "days": [True] * 7,
        },
    )
    # Sunset in Treviso on 13 December is at about 16:28.
    await house.goto("2026-12-13 16:15")
    assert house.take() == []
    await house.goto("2026-12-13 16:45")
    assert house.take() == [ON]
    # Sunset moves a little later: same band, no new command.
    house.hass.config.longitude -= 2
    await house.engine.async_config_changed()
    await house.hass.async_block_till_done()
    assert house.take() == []
    end = dt_util.utcnow() + timedelta(hours=2)
    await house.goto(dt_util.as_local(end).strftime("%Y-%m-%d %H:%M"))
    assert house.take() == [OFF]


async def test_one_timer_and_only_needed_listeners(house: House) -> None:
    engine = await house.start()
    await house.program(LAMP, band("09:00", 60))
    assert engine._watched == set()
    await house.goto("2026-12-13 09:00")
    assert engine._watched == {LAMP}
    await house.goto("2026-12-13 10:00")
    assert engine._watched == set()


async def test_new_band_while_the_off_is_pending(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 30), band("09:35", 30))
    await house.goto("2026-12-13 09:10")
    house.take()
    await house.set(LAMP, "unavailable")
    await house.goto("2026-12-13 09:40")
    await house.set(LAMP, "on")
    # The second band wants it on: no switch-off, and it is still the engine's.
    assert house.take() == []
    await house.goto("2026-12-13 10:05")
    assert house.take() == [OFF]


async def test_restart_with_a_pending_off(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 30))
    await house.goto("2026-12-13 09:10")
    house.broken.add(LAMP)
    await house.goto("2026-12-13 09:30")
    house.take()
    house.stop()
    house.sleep_until("2026-12-13 12:00")
    await house.start()
    assert house.take() == [OFF]
    await house.goto("2026-12-13 12:01")
    assert house.take() == [OFF]
    assert notifications(house.hass) == []


async def test_band_moved_into_the_future(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("08:00", 60))
    assert house.take() == [ON]
    # 08:00 in Rome is 07:00 in London: the band is now still to come.
    await house.hass.config.async_set_time_zone("Europe/London")
    await house.engine.async_config_changed()
    await house.hass.async_block_till_done()
    assert house.take() == [OFF]
    await house.goto("2026-12-13 08:00")
    assert house.take() == [ON]


RAIN = "binary_sensor.rain"
DRY = {"only_if": {"entity_id": RAIN, "state": "off"}}


async def test_condition_true_at_start(house: House) -> None:
    await house.set(RAIN, "off")
    await house.start()
    await house.program(LAMP, {**band("09:00", 30), **DRY})
    await house.goto("2026-12-13 09:10")
    # What happens to the condition during the band does not matter.
    await house.set(RAIN, "on")
    await house.goto("2026-12-13 09:30")
    assert house.take() == [ON, OFF]


async def test_condition_false_skips_for_good(house: House) -> None:
    await house.set(RAIN, "on")
    await house.start()
    await house.program(LAMP, {**band("09:00", 30), **DRY}, always_off=True)
    await house.goto("2026-12-13 09:10")
    state = house.engine.describe(LAMP)
    assert state["status"] == "skipped"
    assert (state["skipped"]["entity_id"], state["skipped"]["state"]) == (RAIN, "on")
    await house.set(RAIN, "off")
    # Switched on by hand meanwhile: a skipped band leaves it alone.
    await house.set(LAMP, "on")
    await house.goto("2026-12-13 10:00")
    assert house.take() == []
    assert house.engine.describe(LAMP)["status"] == "skipped"
    await house.goto("2026-12-14 09:00")
    assert house.engine.describe(LAMP)["status"] is None


async def test_condition_unknown_skips(house: House) -> None:
    await house.start()
    await house.program(LAMP, {**band("09:00", 30), **DRY})
    await house.goto("2026-12-13 10:00")
    assert house.take() == []
    assert house.engine.describe(LAMP)["skipped"]["state"] == "unavailable"


async def test_skipped_band_does_not_keep_another_on(house: House) -> None:
    await house.set(RAIN, "on")
    await house.start()
    await house.program(LAMP, band("09:00", 30), {**band("09:15", 60), **DRY})
    await house.goto("2026-12-13 11:00")
    assert house.take() == [ON, OFF]


async def test_skip_survives_restart(house: House) -> None:
    await house.set(RAIN, "on")
    await house.start()
    await house.program(LAMP, {**band("09:00", 60), **DRY})
    await house.goto("2026-12-13 09:10")
    house.stop()
    await house.set(RAIN, "off")
    await house.start()
    await house.goto("2026-12-13 11:00")
    assert house.take() == []


async def test_condition_changed_during_band(house: House) -> None:
    await house.set(RAIN, "on")
    await house.start()
    await house.program(LAMP, band("07:30", 60))
    assert house.take() == [ON]
    await house.program(LAMP, {**band("07:30", 60), **DRY})
    assert house.take() == [OFF]


async def test_condition_of_a_run(house: House) -> None:
    await house.set(RAIN, "on")
    await house.start()
    await house.program("script.water", {**run("09:00"), **DRY})
    await house.goto("2026-12-13 09:01")
    assert house.take() == []
    assert house.engine.describe("script.water")["status"] == "skipped"
    await house.set(RAIN, "off")
    await house.goto("2026-12-14 09:01")
    assert house.take() == ["turn_on script.water"]
