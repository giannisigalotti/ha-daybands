"""Every language has every text."""

import json
from pathlib import Path
import shutil
import subprocess

import pytest

from custom_components.daybands.const import NOTIFICATIONS

LANGUAGES = {"en", "it", "de", "nl", "fr", "es"}
ROOT = Path(__file__).parent.parent / "custom_components" / "daybands"

# Prints, for each language of a card, the paths of its texts and the kind of each.
KEYS = r"""
const fs = require("fs");
const source = fs.readFileSync(process.argv[1], "utf8");
const start = source.indexOf("{", source.indexOf("const TEXTS"));
let depth = 0, end = start;
for (; end < source.length; end++) {
  if (source[end] === "{") depth++;
  if (source[end] === "}" && --depth === 0) break;
}
const texts = eval(`(${source.slice(start, end + 1)})`);
const walk = (value, path) =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.entries(value).flatMap(([key, inner]) => walk(inner, `${path}.${key}`))
    : [`${path}:${Array.isArray(value) ? `array${value.length}` : typeof value}`];
console.log(JSON.stringify(Object.fromEntries(Object.entries(texts).map(([lang, all]) => [lang, walk(all, "")]))));
"""


def _flat(data: dict, path: str = "") -> set[str]:
    return set().union(
        *(
            _flat(value, f"{path}.{key}")
            if isinstance(value, dict)
            else {f"{path}.{key}"}
            for key, value in data.items()
        )
    )


@pytest.mark.parametrize("card", ["daybands-card.js", "daybands-calendar-card.js"])
def test_the_cards(card: str) -> None:
    if not (node := shutil.which("node")):
        pytest.skip("node is not installed")
    found = json.loads(
        subprocess.run(
            [node, "-e", KEYS, str(ROOT / "frontend" / card)],
            capture_output=True,
            check=True,
            text=True,
        ).stdout
    )
    assert set(found) == LANGUAGES
    for lang, keys in found.items():
        assert set(keys) == set(found["en"]), lang


def test_the_integration() -> None:
    assert set(NOTIFICATIONS) == LANGUAGES
    for texts in NOTIFICATIONS.values():
        assert texts.keys() == NOTIFICATIONS["en"].keys()
    strings = _flat(json.loads((ROOT / "strings.json").read_text()))
    for lang in LANGUAGES:
        translated = json.loads((ROOT / "translations" / f"{lang}.json").read_text())
        assert _flat(translated) == strings, lang
