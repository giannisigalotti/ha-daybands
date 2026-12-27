"""The pure functions of the calendar card, run with node."""

import json
from pathlib import Path
import shutil
import subprocess

import pytest

FRONTEND = Path(__file__).parents[1] / "custom_components/daybands/frontend"
HARNESS = """
const registry = {};
globalThis.HTMLElement = class {};
globalThis.window = globalThis;
globalThis.customElements = {
  define: (name, cls) => (registry[name] = cls),
  get: (name) => registry[name],
  whenDefined: () => Promise.resolve(),
};
require(process.argv[1]);
require(process.argv[2]);
setImmediate(() => {
  const { groupsOf, hiddenByDefault, filtered, monthCells, shiftMonth, daysNeeded, byDay, whenText, endOf, actionsFor, oneEach, TEXTS } = registry["daybands-calendar-card"].logic;
  const zone = "Europe/Rome";
  const at = (start, end, more = {}) => ({ start, end, event_id: null, event: null, skipped_by: null, suspended: false, ...more });
  const night = at("2026-12-12T22:00:00+00:00", "2026-12-13T02:00:00+00:00");
  const morning = at("2026-12-13T06:00:00+00:00", "2026-12-13T06:10:00+00:00");
  const run = at("2026-12-14T22:00:00+00:00", "2026-12-14T22:00:00+00:00");
  const once = { ...morning, event_id: "x", event: { user_id: "anna" } };
  const before = Date.parse("2026-12-13T00:00:00Z");
  const admin = { id: "a", admin: true };
  const anna = { id: "anna", admin: false };
  const bob = { id: "bob", admin: false };
  const cells = monthCells("2026-12");
  console.log(JSON.stringify({
    filtered: [[], ["weekly"], ["once"], ["weekly", "once"]].map((off) =>
      filtered([morning, once], new Set(off)).map((o) => o.event_id || "weekly")),
    usual: [{}, { types: [] }, { types: ["weekly"] }, { types: ["once"] }, { types: ["weekly", "once"] }].map(hiddenByDefault),
    groups: (() => {
      const config = { other: false, groups: [
        { name: "Natale", entities: ["a"] }, { name: " ", entities: ["b"] }, { name: "Vuoto", entities: [] },
        { name: "Stufa", entities: ["s"], off: true }, { name: "Natale", entities: ["b"] }, { name: "Doppio", entities: ["a"] },
      ] };
      const groups = groupsOf(config);
      const rows = ["a", "b", "s", "z"].map((entity_id) => ({ ...morning, entity_id }));
      const left = (...off) => filtered(rows, new Set(off), groups).map((o) => o.entity_id).join("");
      return [groups.map((g) => [g.name, g.entities.join("")]), hiddenByDefault(config), left("g:Stufa"), left("other"),
        left("g:Natale"), left("g:Natale", "g:Doppio"), left("weekly")];
    })(),
    cells: [cells.length, cells[0], cells[cells.length - 1], monthCells("2027-02").length],
    months: [shiftMonth("2026-12", 1), shiftMonth("2026-01", -1)],
    days: [
      daysNeeded("2026-12-13", null), daysNeeded("2026-12-13", null, "2027-02-10"), daysNeeded("2026-12-13", null, "2027-02-11"),
      daysNeeded("2026-12-13", "2027-01"), daysNeeded("2026-12-13", "2027-03"), daysNeeded("2026-12-13", null, null, true),
    ],
    byDay: [before, Date.parse(night.end)].map((now) => [...byDay([night, morning, run], zone, "2026-12-13", now)].map(([d, l]) => [d, l.length])),
    when: [whenText(night, zone, TEXTS.it, "2026-12-13"), whenText(night, zone, TEXTS.it), whenText(morning, zone, TEXTS.it, "2026-12-13"), whenText(run, zone, TEXTS.it)],
    // Across midnight; not again when it began the day before; across the change of the clock.
    endsAt: [
      endOf(night, zone, TEXTS.it, "2026-12-12"), endOf(night, zone, TEXTS.it, "2026-12-13"), endOf(morning, zone, TEXTS.it, "2026-12-13"),
      endOf(run, zone, TEXTS.it), endOf({ ...morning, action: "on" }, zone, TEXTS.it),
      endOf(at("2027-03-28T00:00:00+00:00", "2027-03-28T02:00:00+00:00"), zone, TEXTS.it, "2027-03-28"),
    ],
    actions: [
      actionsFor(morning, anna, before), actionsFor(morning, admin, before),
      actionsFor(once, anna, before), actionsFor(once, bob, before), actionsFor(once, admin, before),
      actionsFor({ ...morning, skipped_by: "Anna" }, bob, before), actionsFor({ ...morning, suspended: true }, admin, before),
      actionsFor(once, anna, Date.parse(once.end)), actionsFor(once, bob, Date.parse(once.end)), actionsFor(morning, admin, Date.parse(morning.end)),
    ],
    rows: oneEach([
      { entity_id: "a", start: "1", suspended: true, event: { group: "g" } }, { entity_id: "b", start: "1", event: { group: "g" } },
      { entity_id: "c", start: "1", event: {} }, { entity_id: "d", start: "1", event: null }, { entity_id: "a", start: "2", event: { group: "g" } },
      { entity_id: "e", start: "3", key: "k", event: null, group: "w" }, { entity_id: "f", start: "3", key: "k", event: null, group: "w" },
      { entity_id: "e", start: "3", key: "j", event: null, group: "w" },
    ]).map((o) => o.entity_id),
    same: JSON.stringify(Object.keys(TEXTS.en)) === JSON.stringify(Object.keys(TEXTS.it)),
  }));
});
"""


@pytest.mark.skipif(shutil.which("node") is None, reason="node is not installed")
def test_logic() -> None:
    out = json.loads(
        subprocess.run(
            [
                "node",
                "-e",
                HARNESS,
                str(FRONTEND / "daybands-card.js"),
                str(FRONTEND / "daybands-calendar-card.js"),
            ],
            check=True,
            capture_output=True,
            text=True,
        ).stdout
    )
    assert out["cells"] == [
        35,
        {"date": "2026-11-30", "out": True},
        {"date": "2027-01-03", "out": True},
        28,
    ]
    assert out["filtered"] == [["weekly", "x"], ["x"], ["weekly"], []]
    assert out["usual"] == [[], [], ["once"], ["weekly"], []]
    assert out["groups"] == [
        [["Natale", "ab"], ["Stufa", "s"], ["Doppio", "a"]],
        ["g:Stufa", "other"],
        "abz",
        "abs",
        "asz",
        "sz",
        "",
    ]
    assert out["months"] == ["2027-01", "2025-12"]
    assert out["days"] == [60, 60, 366, 60, 113, 366]
    # What runs since yesterday is shown under today, until it is over.
    assert out["byDay"] == [
        [["2026-12-13", 2], ["2026-12-14", 1]],
        [["2026-12-13", 1], ["2026-12-14", 1]],
    ]
    assert out["when"] == [
        "da ieri, fino alle 03:00",
        "23:00 per 4h",
        "07:00 per 10′",
        "esegue alle 23:00",
    ]
    assert out["endsAt"] == [
        " fino\u00a0alle\u00a003:00",
        "",
        " fino\u00a0alle\u00a007:10",
        "",
        "",
        " fino\u00a0alle\u00a004:00",
    ]
    assert out["actions"] == [
        ["skip"],
        ["skip", "program", "drop"],
        ["skip", "edit", "delete"],
        ["skip"],
        ["skip", "edit", "delete"],
        ["unskip"],
        ["program", "drop"],
        ["delete"],
        [],
        ["program", "drop"],
    ]
    assert out["rows"] == ["b", "c", "d", "a", "e", "e"]
    assert out["same"]
