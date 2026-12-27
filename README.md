# Day Bands for Home Assistant

[Italiano](README.it.md)

Schedule from your phone, with **time bands**, any Home Assistant object that has no timers of its own: valves,
lights, pumps, fans, virtual switches. Give scripts and scenes a time to run. Two cards: the **weekly schedule** of
your objects, and a **calendar** for what happens day by day, one-off events included.

Home Assistant does the switching, so it has to be on.

<p>
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/day-en.png" width="260" alt="Day view">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/week-en.png" width="260" alt="Week view">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/edit-en.png" width="260" alt="Editing a band">
</p>

*All screenshots use example data.*

**Contents:** [Features](#features) · [Installation](#installation) · [Quick start](#quick-start) ·
[Examples](#examples) · [Weekly card](#the-weekly-card) · [Calendar card](#the-calendar-card) ·
[Large screens](#large-screens) · [How it behaves](#how-it-behaves)

## Features
- **Bands** (on at the start, off at the end): `switch`, `light`, `fan`, `input_boolean`, `valve`.
- **Thermostats** (`climate`): a temperature and a mode for each band; outside of them off, a rest temperature or back to auto.
- **Runs** (once, at a given time): `script`, `scene`.
- Fixed times or **sunrise and sunset**, earlier or later; bands can cross midnight.
- A band ends after a duration, in hours and minutes, **at a time of day**, or **until sunrise or sunset**.
- **Switch on** or **switch off** alone: one moment, with nothing undone later.
- **Only if**: a band starts only if a sensor or a switch is on, or off.
- **Calendar**: one-off events, also **for more objects at once**, "skip this time", and who else may add them.
  From there administrators also create, change and delete weekly bands.
- **The same bands for several objects**: choose them, set the bands once and see them as one row. From the weekly
  card or from the calendar, and the group can be changed at any time.
- **Copy** to other objects, with the same times or in sequence, and **saved programs**.
- Both cards go **side by side** on large screens.
- Light: no polling, a single timer for the next event.
- English, Italian, German, Dutch, French and Spanish, following the language of Home Assistant; light and dark theme.
  Corrections to the translations are welcome: open an issue.

## Installation
Home Assistant **2026.10 or later**.

The quickest way is this button: it opens the repository in your Home Assistant.

[![Open your Home Assistant instance and open this repository in the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=giannisigalotti&repository=ha-daybands&category=integration)

1. Download it: with the button above, or search for **Day Bands** in the Marketplace
   (Home Assistant 2026.11 or later) or in HACS (2026.10).
2. Restart Home Assistant.
3. **Settings → Devices & services → Add integration → Day Bands**. There is nothing to configure.
4. Edit a dashboard and add the **Day Bands** card, the **Day Bands calendar** card, or both.

The integration registers the cards: there are no dashboard resources to add.
Without HACS, copy `custom_components/daybands` into your `custom_components` folder and follow steps 2–4.

## Quick start
1. Add the **Day Bands** card and, in its editor, tick your objects under **Objects in this card**.
2. Tap an object, then **+ Add**.
3. Set start and duration and **choose the days**: with no day it does not run.
4. **Save**.

## Examples

### Watering the garden, unless it rains
Valve *Vegetable garden*, two bands every day:

| Start | Duration | Days | Only if |
|:--|:--|:--|:--|
| 07:00 | 10 minutes | all | *Rain* is off |
| 19:30 | 15 minutes | all | |

*Rain* is any binary sensor or helper you have. For water, also read [Take care](#take-care-above-all-with-water) and
turn on **⋯ → Switch off at the end anyway**.

```yaml
type: custom:daybands-card
title: Garden
entities:
  - valve.vegetable_garden
  - light.garden
```

### Outdoor lights, all night
Light *Garden lights*, one band: **Sunrise or sunset…** → start **Sunset**, offset −20 minutes, end **Sunrise**.
It follows the seasons by itself.

### A pump only on Saturday, just this once
In the calendar card: **+ Add** → *Pool pump* → **Once** → *Saturday* → 10:00 for 60 minutes → **Save**.
The event disappears once its day is over.

### A dinner outside: everything together
**+ Add** → tick *Garden lights*, *Porch* and *Pool pump* → *Saturday* → 19:00 for 4 hours → **Save**.
It is one event: change, skip or delete it for all of them. Each object is still switched on and off on its own.

### Not tonight
Tap the event in the calendar → **Skip this time**. The weekly schedule is not touched, everybody sees who skipped it,
and it can be undone.

### Heating: warm when you are home, lower the rest of the time
Add `climate.living_room` to the card, open it and in **Outside of bands** choose **Temperature**, 17°. Then
**+ Add**: 06:30 for 120 minutes, **Heat**, 21°, Monday to Friday; another at 17:00 for 330 minutes at 20.5°.

<p>
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/climate-day-en.png" width="260" alt="Thermostats in the day view">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/climate-edit-en.png" width="260" alt="A band of a thermostat">
</p>

### A script at 23:00 on weeknights
Add `script.good_night` to the card, **+ Add**, time 23:00, days Monday to Thursday and Sunday.

### All the garden lights alike
Under the list of the weekly card **+ Bands for several objects** → tick *Spots*, *Path* and *Porch* → **Next** →
from **Sunset** for 240 minutes → **Save**. In the list they are one row: change the time once, for all three.

### A weekly band you no longer need
In the calendar tap one of its days → **Delete from the weekly schedule** (administrators). It goes for every week; to
leave out a single day there is **Skip this time**.

### Everything off at night
Add the lights to the card, choose one, **+ Add**, **Switch off**, time 23:30, every day. It switches off also what was
switched on by hand. With **+ Bands for several objects** you set it once for all the lights.

### A wall tablet
A calendar that only shows the garden, without buttons:

```yaml
type: custom:daybands-calendar-card
title: Garden
layout: wide
compact: true
read_only: true
entities:
  - entity: valve.vegetable_garden
    name: Vegetables
  - light.garden
```

## The weekly card
`custom:daybands-card` · *Day Bands*

- **Day** view, one object after the other on a 24-hour bar, and **Week** view, where identical days share a row.
- Objects are chosen in the card editor: **Edit dashboard → Edit** under the card → **Objects in this card**.
  There, and in **+ Bands for several objects**, you can search by name or filter by type, as in the calendar.
- Tap an object to open it. **Save** and **Cancel** appear only when you have changed something.
- The switch beside the name **suspends** the whole schedule of the object.
- In **⋯**: *Switch off at the end anyway*, copy to other objects (same times, or each one after the other), saved
  programs for one object or for the whole card.
- Everyone sees the schedules; **only administrators** change them.

### The same bands for several objects

<p>
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/group-pick-en.png" width="260" alt="Choosing the objects">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/group-edit-en.png" width="260" alt="The bands of the group">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/group-en.png" width="260" alt="The group in the list">
</p>

Under the list, **+ Bands for several objects**: tick the objects (at least two, at most 20), then **Next**, set the
bands and **Save**. In the list they become one row, with all the names and a single bar.

- **What you change holds for all of them**: bands, suspension and *Switch off at the end anyway*.
- **Bands to start from**: those of the first ticked object that has some. Those of the others are replaced, and the
  card says so before saving.
- **Changing the group**: open it and tap **Change objects**. Who you add takes the bands of the group; who you take
  out keeps a copy and gets its own row again. With one object left there is no group any more.
- **What may go together**: lights, switches, fans, helpers and valves; scripts and scenes.
- **From the calendar**: **New event → Every week**, tick several objects and **Next**. In the calendar the group is one
  row: *Skip this time* and *Delete from the weekly schedule* hold for all of them.
- **Copy to other objects** onto one that is in a group takes it out of the group.
- Each one is still switched on its own: switching one off by hand leaves the others as they are.

A schedule belongs to the **object**, not to the card: two cards showing the same object see the same bands.
Copy and saved programs carry the bands, not the suspension nor *Switch off at the end anyway*.

| Option | Meaning | Default |
|:--|:--|:--|
| `title` | Card title | none |
| `view` | First view: `day` or `week` | `day` |
| `show_view_switch` | Day / Week switch | `true` |
| `hide_idle` | Start with idle objects hidden (suspended or without days) | `false` |
| `entities` | Objects of the card, in order | |

Each object is its entity ID.

### Name, icon and colour
An object shows its name and icon in Home Assistant and the colour of its type. An administrator can choose others
from **⋯ → Name, icon and colour…** of the object, in either card: they apply to **every Day Bands card**, on every
dashboard, and the entity in Home Assistant does not change. **Reset** goes back to Home Assistant's.
`name`, `icon` and `color` written in a card by earlier versions are brought in once, the first time an administrator
opens the card, unless the object already has its own.

## The calendar card
`custom:daybands-calendar-card` · *Day Bands calendar*

<p>
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/cal-day-en.png" width="260" alt="Calendar, one day">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/cal-month-en.png" width="260" alt="Calendar, month">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/cal-new-en.png" width="260" alt="New event">
</p>

- **Day**: one day at a time, arrows to go forward, tap the date to come back to today.
- **Month**: dots for the weekly schedules, a circle for one-off events; tap a day to see it.
- **One-off events**: a date, start, duration or sunrise/sunset, a note and "Only if". Finished ones are marked
  "done", can be deleted right away and are removed once their day is over.
- **Finding objects**: search by name, or choose a type (lights, switches, valves, scripts…); what you have ticked
  stays on top.
- **More objects in one event**: tick up to 20. Start, duration, note and "Only if" are the same for all. Scripts and
  scenes, which have no duration, go only with each other. Who is not an administrator must be allowed on every one of
  them, and the shortest of their limits counts. For objects that always go together, a Home Assistant light or switch
  group works too.
- **Filters**: two rows of buttons choose what is shown. **Type**: weekly schedules, one-off events. **Groups**: the
  ones you make in the card's editor, each with a name, an icon and its objects; **Other** gathers what is in no group.
  A row shows if its type is on and so is at least one of its groups. Filters change only the view: what is hidden
  still runs. On a narrow card they are behind **Filter**. Every device remembers its own choice, and **Show all**
  switches everything on. In the editor you also choose what is on when the card opens; changing that default replaces
  the choice each device had made.
- **Skip this time** leaves out a single repetition, or an event. Everybody may do it, it shows who did, and it can be
  undone. If it is running, the object is switched off, if Day Bands had switched it on.
- **Every week** (administrators): when adding, opens the weekly schedule of the chosen object or, with several ticked,
  **Next** gives all of them the same bands. A group also has **Change objects** there.
- **Weekly bands** (administrators): tap one to open its schedule or to **delete it from the weekly schedule**, for
  every week and, for a group, for all its objects. On a wide card the schedule is already there, beside the entry.
- **Who may add** (⋯, administrators): the objects on which other users may create one-off events too, and the longest
  duration. Everybody changes and deletes their own. Weekly schedules stay with the administrator. Permissions are
  checked by the integration, not by the card.
- An object whose schedule is suspended does not run one-off events either.

| Option | Meaning | Default |
|:--|:--|:--|
| `title` | Card title | *Calendar* |
| `layout` | `auto` (by width), `narrow` or `wide` | `auto` |
| `view` | First view in the narrow layout: `day` or `month` | `day` |
| `compact` | Compact rows | `false` |
| `read_only` | Only shows: nothing can be added or changed. It is not a permission | `false` |
| `entities` | Show only these objects | all |
| `types` | Types on when the card opens: `weekly`, `once` | both |
| `groups` | Groups of filters: `name`, `icon`, `entities`; `off: true` to start switched off | none |
| `other` | `false` to start with **Other** switched off | `true` |

```yaml
type: custom:daybands-calendar-card
groups:
  - name: Heating
    icon: mdi:fire
    entities: [climate.living_room]
  - name: Christmas
    icon: mdi:pine-tree
    entities: [switch.christmas_lights, switch.christmas_tree]
    off: true
```

## Large screens
From 640 pixels of width on, both cards put two things side by side: the calendar shows month and day (and in two
columns also the event form and an entry you open), the weekly card the list of objects and the schedule of the chosen one.

<p>
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/wide-en.png" width="420" alt="Weekly card, wide">
  <img src="https://raw.githubusercontent.com/giannisigalotti/ha-daybands/main/docs/images/cal-wide-en.png" width="420" alt="Calendar card, wide">
</p>

- In a **sections** view, make the section **two columns wide**: the cards take the whole section by themselves.
- A **panel** view works too.
- On a phone they are narrow again.

## How it behaves

### Your hand wins
The engine acts **only at the start and at the end** of a band: in between it restores nothing.

| Case | What happens |
|:--|:--|
| You switch it off during a band | it stays off; the next band starts it again |
| You switch it off and on again | it is **not** switched off at the end, unless *Switch off at the end anyway* |
| It was already on when the band starts | it is not switched off at the end (same exception) |
| Overlapping bands | it stays on while at least one asks for it |
| You change or suspend the schedule during a band | what it had switched on and is no longer wanted is switched off |

### Switch on, switch off
Besides *On and off*, a band (and an event of the calendar) can do just one of the two, at one time or with the sun.

- **Switch on**: what it switches on **stays on** until you, an automation or another schedule switch it off. Who has a
  longest duration on an object cannot use it there.
- **Switch off**: switches off whatever switched it on. If it is not confirmed, it is tried again, unless a band is
  going on at that moment.
- Scripts and scenes are simply run: they have neither.
- **Values for a script**: if the script defines `fields`, each run of it (a weekly entry, or a one-off event of the
  calendar) can be given its own values: numbers, choices, text, yes/no, an object, a time. What is left empty, the
  script decides with its own default. Not offered when several scripts share an entry.

### Thermostats
A band of a `climate` entity sets a **mode** (only those the thermostat has) and a **temperature** (with its own
step, limits and unit). For a thermostat the buttons are **Band**, **Set** (to a temperature, with no end) and
**Switch off**.

- **Outside of bands**, one rule for each thermostat, applied when a band ends: **Off** (the default), a **rest
  temperature**, or **Auto**. Auto only sets the auto mode and leaves the temperature alone: the thermostat goes back
  to its own schedule (with Tado, the one of the Tado app). It is offered only for thermostats that have the auto
  mode; in a program shared with one that has none, that one is switched off instead.
- At the start of a band the thermostat is set **also if it was on already**: the band decides the temperature.
- A temperature **changed by hand** during a band is kept until the band ends; switched off by hand, it stays off.
- **Overlapping bands**: the one that started last wins; when it ends, the other one is applied again.
- Thermostats with only a range (low and high) are just switched on and off.
- In an event of the calendar with thermostats and other objects, the temperature goes to the thermostats only.

### Only if
Every band, script or scene can have **one condition**: a binary sensor, a helper, a switch, a light or a fan that
has to be **on** or **off**.

- It is checked **when the band starts**. If it is not true, the band is skipped and does not start later.
- What happens to it during the band changes nothing: **water is not stopped if it starts raining**.
- If the object of the condition is not available, the band is skipped.
- The card says which band of today was skipped, and why.
- **Template** (administrators): instead of an entity, the condition can be a Home Assistant template that says true
  or false, like `{{ is_state('sensor.rain', 'off') and states('sensor.mm') | float(0) < 1 }}`. **Test** shows what it
  gives now. A template that fails, or does not say true or false, counts as false and the card says so.
  Only an administrator can write one, also in a calendar event.
- For several conditions, write them in one template (or join them in a Home Assistant sensor).

### Sunrise and sunset
- *End time* is the first such time after the start: the same day, or the next if it has already passed.
- *Until sunrise* is the first sunrise after the start, also on the next day.
- *Until sunset* is the sunset of the same day: on the days it has already passed at the start, the band does not run.
- The offset goes up to 12 hours, earlier or later.

### Restarts and unreachable devices

| Case | What happens |
|:--|:--|
| Restart, a band in progress not applied yet | switched on for the time that is left |
| Restart, a band ended while Home Assistant was off | what it had switched on is switched off |
| During a band, what it had switched on is found off | it is left off and you are notified |
| Object unavailable at the start | switched on when it is back, if the band is still in progress |
| A switch-off fails | tried again after 1, 5 and 15 minutes and when it is back online, then you are notified |
| Script or scene more than 5 minutes late | skipped |

### Take care, above all with water
- **If Home Assistant is off when a band ends, the object stays on until it starts again.** For water, use a
  protection on the device itself (on Tasmota, `PulseTime`).
- If you remove the integration, what is on at that moment **stays on**.
- Saving a band that includes the present time switches the object on at once.
- Durations are elapsed time: 30 minutes stay 30 minutes also on the night the clocks change.

## Removal
Remove the cards from your dashboards, then the integration from **Devices & services**, then uninstall it from HACS.
The schedules are deleted with the integration.

## Timers inside the relay
For Tasmota relays, [Tasmota Timers](https://github.com/giannisigalotti/ha-tasmota-timers) shows and edits the timers
kept **inside the relay**, which keep working when Home Assistant is off.

## Problems and ideas
Open an [issue](https://github.com/giannisigalotti/ha-daybands/issues).

## More integrations
Other Home Assistant integrations by the same author are listed on the [GitHub profile](https://github.com/giannisigalotti).

## License
MIT
