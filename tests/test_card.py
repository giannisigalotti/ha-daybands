"""The pure functions of the card, run with node."""

import json
from pathlib import Path
import shutil
import subprocess

import pytest

CARD = (
    Path(__file__).parents[1] / "custom_components/daybands/frontend/daybands-card.js"
)
HARNESS = """
const registry = {};
globalThis.HTMLElement = class {};
globalThis.window = globalThis;
globalThis.customElements = { define: (name, cls) => (registry[name] = cls) };
require(process.argv[1]);
const { endOn, setEnd, copyItems, overlapping, summary, daysText, stepDuration, newItem, setMode, marksOf, describe, endText, nowIn, cssColor, weekRows, statusText, entriesOf, matching, typedDuration, durationFrom, conditions, conditionText, TEXTS } = registry["daybands-card"].logic;
const { ownLook, lookToImport } = registry["daybands-card"].shared;
const day = (...on) => [0, 1, 2, 3, 4, 5, 6].map((d) => on.includes(d));
const band = { kind: "band", mode: "time", start: 1380, duration: 120, days: day(4) };
const sunset = { kind: "band", mode: "sunset", start: -20, duration: 300, days: day(0) };
const run = { kind: "run", mode: "time", start: 1380, duration: 0, days: day(0) };
const sun = Array(7).fill({ sunrise: 360, sunset: 1080 });
const text = (items, d) => marksOf(items, d, sun).map((m) => describe(m, TEXTS.it));
const retro = [{ ...band, start: 620, duration: 5, days: day(0) }];
const second = copyItems(retro, 1, true);
const late = copyItems([band], 0, true)[0];
const moved = newItem("light");
setMode(moved, "sunset");
const offset = moved.start;
setMode(moved, "time");
const hand = (resumes) =>
  statusText({ status: "hand", resumes }, "Europe/Rome", TEXTS.it, new Date("2026-12-13T08:00:00Z"));
const hass = {
  states: {
    "light.b": { attributes: { friendly_name: "Beta" } },
    "light.a": { attributes: { friendly_name: "Alfa" } },
    "switch.hidden": { attributes: {} },
    "script.a": { attributes: { friendly_name: "Aaa" } },
    "sensor.x": { attributes: {} },
  },
  entities: { "switch.hidden": { hidden: true } },
};
const dry = { ...band, only_if: { entity_id: "binary_sensor.rain", state: "off" } };
const names = () => "Pioggia";
const skipped = (state) =>
  statusText({ status: "skipped", skipped: { at: "2026-12-13T06:00:00+00:00", entity_id: "binary_sensor.rain", state } }, "Europe/Rome", TEXTS.it, new Date(), names);
const sensors = { states: { "binary_sensor.rain": { attributes: {} }, "switch.a": { attributes: {} }, "light.me": { attributes: {} }, "sensor.x": { attributes: {} } } };
const night = { ...band, start: 1320, duration: 0, until: { mode: "sunrise", offset: 15 }, days: day(0) };
const dusk = { ...band, start: 540, duration: 0, until: { mode: "sunset", offset: -30 }, days: day(0) };
const late2 = { ...dusk, start: 1200 };
const changed = newItem("light");
setEnd(changed, "sunset");
const withSun = structuredClone(changed);
setEnd(changed, "duration");
const ending = (item, d) => marksOf([item], d, sun).map((m) => endText(m, TEXTS.it));
console.log(JSON.stringify({
  endTexts: [ending(band, 4), ending(band, 5), ending(sunset, 0), ending(run, 0), ending(night, 0), ending({ ...band, action: "on" }, 4)],
  ends: [endOn(night, 0, sun), endOn({ ...night, start: 300 }, 0, sun), endOn(dusk, 0, sun), endOn(late2, 0, sun)],
  untilMarks: [marksOf([night], 0, sun), marksOf([night], 1, sun), marksOf([late2], 0, sun)].map((l) => l.map((m) => [m.from, m.to])),
  untilWords: [summary(night, TEXTS.it), text([dusk], 0), text([night], 1), summary(dusk, TEXTS.en)],
  setEnd: [withSun.until, withSun.duration, "until" in changed, changed.duration],
  condition: [conditionText(dry, TEXTS.it, names), conditionText(band, TEXTS.it, names), skipped("on"), skipped("unavailable"),
    copyItems([dry], 0, true)[0].only_if, conditions(sensors, "light.me", "")],
  friday: marksOf([band], 4).map((m) => [m.from, m.to]),
  saturday: marksOf([band], 5).map((m) => [m.from, m.to]),
  texts: [text([band], 4), text([band], 5), text([sunset], 0), text([run], 0)],
  rows: weekRows([{ ...band, start: 540, days: day(0, 2, 4) }], sun, 6, TEXTS.it).map((r) => [r.label, r.today]),
  now: nowIn("Europe/Rome", new Date("2026-12-13T06:30:00Z")),
  hand: [hand("2026-12-13T18:30:00Z"), hand("2026-12-14T08:00:00Z"), hand("2026-12-16T08:00:00Z"), hand(null)],
  other: [statusText({ status: null }, "Europe/Rome", TEXTS.it), statusText({ status: "stuck" }, "Europe/Rome", TEXTS.it) !== ""],
  words: [summary({ ...band, start: 540, duration: 90 }, TEXTS.it), summary(sunset, TEXTS.it), summary(run, TEXTS.it),
    daysText(day(0, 2), TEXTS.it), daysText(day(0, 1, 2, 3, 4, 5, 6), TEXTS.it)],
  steps: [stepDuration(60, true), stepDuration(75, false), stepDuration(3, false), stepDuration(1440, true),
    stepDuration(13, true), stepDuration(13, false), stepDuration(5, false), stepDuration(1, false), stepDuration(60, false)],
  typed: ["13", "2", "0", "1441", "1.5", "x"].map(typedDuration),
  hours: ["2:45", "2h45", "2h", "2.45", "2,45", " 1:05 ", "0:30", "2:60", "2.5", "25:00", "24:00", "2h 45min", ":30"].map(typedDuration),
  boxes: [["2", "45"], ["", "45"], ["0", "45"], ["2", ""], ["1", "90"], ["", ""], ["0", "0"], ["24", "0"], ["24", "1"], ["2", "x"], ["123", "0"]].map(([h, m]) => durationFrom(h, m)),
  own: [
    ownLook({ "light.a": { color: "red" } }, { entity: "light.a", name: "Old", color: "blue" }),
    ownLook({}, { entity: "light.a", name: "Old", color: "blue" }),
    ownLook({ "light.a": {} }, { entity: "light.a", name: "Old" }),
  ],
  imports: [
    lookToImport({}, { entity: "light.a", name: "Old", icon: "", color: "blue" }),
    lookToImport({}, { entity: "light.a" }),
    lookToImport({ "light.a": {} }, { entity: "light.a", name: "Old" }),
    lookToImport(undefined, { entity: "light.a", name: "Old" }),
  ],
  items: [newItem("light").kind, newItem("scene").kind, newItem("scene").duration, offset, moved.start],
  copy: [copyItems(retro, 0, false)[0].start, second[0].start, retro[0].start, late.start, late.days.indexOf(true),
    copyItems([sunset], 3, true)[0].start],
  overlap: [overlapping([retro, copyItems(retro, 0, false)]), overlapping([retro, copyItems(retro, 0, true), second])],
  colors: [cssColor("blue", "#000"), cssColor('red" onload="x', "#000")],
  entries: entriesOf({ entities: ["light.a", { entity: "script.b", name: "B" }, "sensor.x", null] }),
  matching: [matching(hass, ["light.b"], ""), matching(hass, ["light.b"], "alf")],
}));
"""


@pytest.mark.skipif(shutil.which("node") is None, reason="node is not installed")
def test_logic() -> None:
    out = json.loads(
        subprocess.run(
            ["node", "-e", HARNESS, str(CARD)],
            check=True,
            capture_output=True,
            text=True,
        ).stdout
    )
    assert out["condition"] == [
        "se Pioggia è spento",
        "",
        "Saltata alle 07:00: Pioggia è acceso",
        "Saltata alle 07:00: Pioggia non è disponibile",
        {"entity_id": "binary_sensor.rain", "state": "off"},
        ["binary_sensor.rain", "switch.a"],
    ]
    # Until sunrise at 06:00 plus 15: the next morning, or this one if it is ahead.
    # Until sunset at 18:00 minus 30: the same day, or not at all.
    assert out["ends"] == [1815, 375, 1050, None]
    # The end after a band that lasts a given time; not after one running on from
    # yesterday, a run, a band that ends with the sun or a switch.
    assert out["endTexts"] == [
        ["fino\u00a0alle\u00a001:00"],
        [""],
        ["fino\u00a0alle\u00a022:40"],
        [""],
        [""],
        [""],
    ]
    assert out["untilMarks"] == [[[1320, 1440]], [[0, 375]], []]
    assert out["untilWords"] == [
        "22:00 · fino all'alba +15′",
        ["09:00 fino al tramonto −30′"],
        ["da ieri, fino alle 06:15"],
        "09:00 · until sunset −30′",
    ]
    assert out["setEnd"] == [{"mode": "sunset", "offset": 0}, 0, False, 60]
    assert out["friday"] == [[1380, 1440]]
    assert out["saturday"] == [[0, 60]]
    assert out["texts"] == [
        ["23:00 per 2h"],
        ["da ieri, fino alle 01:00"],
        ["tramonto −20′ per 5h"],
        ["esegue alle 23:00"],
    ]
    assert out["rows"] == [["L M V", False], ["M G S D", True]]
    assert out["now"] == {"date": "2026-12-13", "day": 6, "minutes": 450}
    assert out["hand"] == [
        "Spento a mano: riprende alle 19:30",
        "Spento a mano: riprende domani",
        "Spento a mano: riprende mercoledì",
        "Spento a mano",
    ]
    assert out["other"] == ["", True]
    assert out["words"] == [
        "09:00 · 1h 30′",
        "Tramonto −20′ · 5h",
        "Esegue alle 23:00",
        "lun mer",
        "tutti i giorni",
    ]
    assert out["steps"] == [75, 60, 2, 1440, 15, 10, 4, 1, 55]
    assert out["typed"] == [13, 2, None, None, None, None]
    assert out["hours"] == [
        165,
        165,
        120,
        165,
        165,
        65,
        30,
        None,
        None,
        None,
        1440,
        165,
        None,
    ]
    # Hours and minutes in two boxes; an empty box is 0.
    assert out["boxes"] == [165, 45, 45, 120, 150, None, None, 1440, None, None, None]
    # Day Bands' look wins; until there is one, the card's own; reset is final.
    assert out["own"] == [
        {"color": "red"},
        {"name": "Old", "color": "blue"},
        {},
    ]
    assert out["imports"] == [{"name": "Old", "color": "blue"}, None, None, None]
    assert out["items"] == ["band", "run", 0, 0, 420]
    # Friday 23:00 for two hours: the next one starts on Saturday at 01:00.
    # An offset from the sun cannot go beyond twelve hours.
    assert out["copy"] == [620, 630, 620, 60, 5, 720]
    assert out["overlap"] == [True, False]
    assert out["colors"] == ["var(--blue-color, #000)", "#000"]
    assert out["entries"] == [
        {"entity": "light.a"},
        {"entity": "script.b", "name": "B"},
    ]
    # Scripts and scenes come after what is switched on and off.
    assert out["matching"] == [["light.b", "light.a", "script.a"], ["light.a"]]
