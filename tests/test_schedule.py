"""Validation of the programs."""

import pytest
import voluptuous as vol

from custom_components.daybands.schedule import validate_program

from .conftest import band, run


def test_defaults() -> None:
    assert validate_program("light.a", {}) == {
        "enabled": True,
        "always_off": False,
        "items": [],
    }


@pytest.mark.parametrize(
    ("entity_id", "item"),
    [
        ("climate.a", band("09:00", 10)),
        ("script.a", band("09:00", 10)),
        ("light.a", run("09:00")),
        ("light.a", band("09:00", 0)),
        ("light.a", band("09:00", 1441)),
        ("light.a", band("24:00", 10)),
        ("light.a", {**band("09:00", 10), "days": [True]}),
        ("light.a", {**band("09:00", 10), "mode": "sunset", "start": 721}),
    ],
)
def test_refused(entity_id: str, item: dict) -> None:
    with pytest.raises(vol.Invalid):
        validate_program(entity_id, {"items": [item]})


@pytest.mark.parametrize(
    "only_if",
    [
        {"entity_id": "sensor.rain", "state": "on"},
        {"entity_id": "binary_sensor.rain", "state": "raining"},
        {"entity_id": "switch.lamp", "state": "on"},
    ],
)
def test_bad_condition(only_if: dict) -> None:
    with pytest.raises(vol.Invalid):
        validate_program(
            "switch.lamp", {"items": [{**band("09:00", 10), "only_if": only_if}]}
        )
