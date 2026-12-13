# Day Bands for Home Assistant

[Italiano](README.it.md)

Schedule from your phone, with **time bands**, any Home Assistant object that has no timers of its own: valves,
lights, pumps, fans. Give scripts and scenes a time to run. Home Assistant does the switching, so it has to be on.

<p>
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/day-en.png" width="260" alt="Day view">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/week-en.png" width="260" alt="Week view">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/edit-en.png" width="260" alt="Editing a band">
</p>

*Screenshots with example data.*

## Features
- **Bands** (on at the start, off at the end): `switch`, `light`, `fan`, `input_boolean`, `valve`.
- **Runs** (once, at a given time): `script`, `scene`.
- **Day** view and **Week** view, where identical days share a row.
- Fixed times or **sunrise and sunset** with offset; bands can cross midnight.
- **Only if**: a band starts only if a sensor or a switch is on, or off.
- **Copy** to other objects of the card, with the same times or in sequence.
- **Saved programs** for one object or for a whole card.
- Suspend the schedule of an object, and hide those with nothing scheduled.
- Light: no polling, a single timer for the next event.
- Italian and English, light and dark theme.

## Your hand wins
The engine acts **only at the start and at the end** of a band: in between it restores nothing.

| Case | What happens |
|:--|:--|
| You switch it off during a band | it stays off; the next band starts it again |
| You switch it off and on again | it is **not** switched off at the end, unless *Switch off at the end anyway* |
| It was already on when the band starts | it is not switched off at the end (same exception) |
| Overlapping bands | it stays on while at least one asks for it |
| You change or suspend the schedule during a band | what it had switched on and is no longer wanted is switched off |

## Only if
Every band, script or scene can have **one condition**: a binary sensor, a helper, a switch, a light or a fan that
has to be **on** or **off**. For example: only if *Rain* is off, only if *Workday* is on, only if *Holiday* is off.

- It is checked **when the band starts**. If it is not true, the band is skipped and does not start later.
- What happens to it during the band changes nothing: **water is not stopped if it starts raining**.
- If the object of the condition is not available, the band is skipped.
- The card says which band of today was skipped, and why.
- If you need more than one condition, join them in a Home Assistant sensor.

## The Calendar card
`custom:daybands-calendar-card` shows what happens day by day: one **day** at a time, with arrows to go forward and
back to today, and the **month**. Add it to a dashboard like the Day Bands card (*Day Bands calendar*).

- **Large screens:** when the card is wide, month and day sit side by side (it can be forced too). Use a panel view,
  or a wide section.
- **Looks** (card editor): which objects to show, with name, icon and colour; compact rows; view only, for a wall
  panel (it hides the controls, it is not a permission).
- **Sunrise and sunset:** the start and the end of an event can follow the sun, earlier or later.
- **Repeat every week** (administrators only): from "+ Add", opens the weekly schedule of the object.
- **One-off events:** on a date, with start, duration, a note and "Only if". Finished ones are marked "done", can be deleted right away and are removed once their day is over.
- **Skip this time:** leaves out a single repetition, or an event. Everybody may do it, it shows who did, and it can be
  undone. If it is running, the object is switched off, if Day Bands had switched it on.
- **Who may add** (⋯ menu, administrators only): choose the objects on which other users may create events too, and the
  longest duration. Everybody changes and deletes their own. Weekly schedules stay with the administrator. Permissions
  are checked by the integration, not by the card.
- An object whose schedule is suspended does not run one-off events either.

## Restarts and unreachable devices

| Case | What happens |
|:--|:--|
| Restart, a band in progress not applied yet | switched on for the time that is left |
| Restart, a band ended while Home Assistant was off | what it had switched on is switched off |
| During a band, what it had switched on is found off | it is left off and you are notified |
| Object unavailable at the start | switched on when it is back, if the band is still in progress |
| A switch-off fails | tried again after 1, 5 and 15 minutes and when it is back online, then you are notified |
| Script or scene more than 5 minutes late | skipped |

## Take care, above all with water
- **If Home Assistant is off when a band ends, the object stays on until it starts again.** For water, use a
  protection on the device itself (on Tasmota, `PulseTime`).
- If you remove the integration, what is on at that moment **stays on**.
- Saving a band that includes the present time switches the object on at once.
- Durations are elapsed time: 30 minutes stay 30 minutes also on the night the clocks change.

## Requirements
Home Assistant 2026.10 or later (developed and tried with 2026.10 and 2026.12).

## Installation
1. In HACS open **⋮ → Custom repositories**, add `https://github.com/giannisigalotti/ha-daybands` with type
   *Integration*, then download **Day Bands**.
2. Restart Home Assistant.
3. **Settings → Devices & services → Add integration → Day Bands**. There is nothing to configure.
4. Edit a dashboard, add the **Day Bands** card and choose the objects.

The integration registers the card: there are no dashboard resources to add.
Without HACS, copy `custom_components/daybands` into your `custom_components` folder and follow steps 2–4.

## How to use it
- Objects are chosen in the card editor: **Edit dashboard → Edit** under the card → **Objects in this card**.
- Tap an object to open it, **+ Add** for a new band, then choose the days: with no day it does not run.
- **Save** and **Cancel** appear only when you have changed something.
- The rest is in **⋯**: *Switch off at the end anyway*, copy, saved programs.
- Everyone sees the schedules; **only administrators** change them.

A schedule belongs to the **object**, not to the card: two cards showing the same object see the same bands.
Copy and saved programs carry the bands, not the suspension nor *Switch off at the end anyway*.

## Card options
| Option | Meaning | Default |
|:--|:--|:--|
| `title` | Card title | none |
| `view` | First view: `day` or `week` | `day` |
| `show_view_switch` | Day / Week switch | on |
| `hide_idle` | Start with idle objects hidden (suspended or without days) | off |
| `entities` | Objects of the card, in order | |

Each object is its entity ID, or `entity` with `name`, `icon` and `color`.

```yaml
type: custom:daybands-card
title: Garden
entities:
  - valve.vegetable_garden
  - entity: light.garden
    name: Garden lights
    color: amber
```

## Removal
Remove the card from your dashboards, then the integration from **Devices & services**, then uninstall it from HACS.
The schedules are deleted with the integration.

## Problems and ideas
Open an [issue](https://github.com/giannisigalotti/ha-daybands/issues).

## License
MIT
