# Desktop design language

The rules for the redesigned desktop UI. [design-language.html](design-language.html)
shows them as mockups (download it and open it in a browser). If the two differ, this
file wins.

## Scope

- Every screen outside a ride, on desktop, laptop and TV.
- The smallest supported window is about 800×600.
- Phone and tablet layouts are not part of it.
- Screens shared with a ride (settings, activity summary, start overlay) get the new
  style and keep their layout.
- The ride screen and its overlays, the Free Ride start screen, and the loading and exit
  screens stay as they are.

## The `NEW_UI` toggle

The new UI is built next to the old one, behind the `NEW_UI` feature toggle.

- With the toggle off, nothing looks or behaves differently.
- Only the presentation changes. New views reuse the existing logic.
- The toggle is read with the normal feature toggle mechanism (`settings.json` or the
  feature toggle service). There is no code to delay or force a refresh when it changes.

## 1. Layout

- **Left rail:** the places (Devices, Routes, Workouts, Activities). The recoloured
  helmet mark sits in its top corner.
- **Title bar:** page title or "← Back", the page's own tools, then User, Settings and
  Exit.
- **Content**, then one **action bar** at the bottom.
- Text sits on solid panels (at least 92 % opaque). Glass effects only on the frame.

## 2. Action bar

- The primary action (Start, OK) is always **bottom right**.
- Other forward actions sit directly to its left.
- Delete sits **bottom left**, on its own.
- Pages have no Cancel, because "← Back" does that. In dialogs, Cancel sits directly left
  of OK.
- Status may sit on the left of the bar (for example the device connections).

## 3. Text size

Text grows with the window height, so a laptop gets the minimum and a TV across the room
scales up. Nothing is smaller than 13 px.

| Step | Size |
|---|---|
| Label | `clamp(13px, 1.3vh, 22px)` |
| Body | `clamp(15px, 1.6vh, 26px)` |
| Title | `clamp(20px, 2.4vh, 40px)` |
| Key figure | `clamp(26px, 3.4vh, 60px)` |

## 4. Colours

Each colour has one meaning.

| Colour | Value | Meaning |
|---|---|---|
| Amber | `#dd9933` | Needs you: primary button, current page, "waiting for this device" |
| Green | `#8dc100` | Working: connected, switch on |
| Red | `#e5534b` | Failed, or Delete |
| Grey | `#7d7090` | Idle, optional, off. Control edges |
| Light blue | `#8cc4ff` | Keyboard focus and links only |

- Only the primary button is filled amber. Its text is dark (`#1c1824`).
- Hover makes the element's own colour lighter. It never borrows a state colour.
- Colour is never the only cue: a state is also written in words.
- Control edges have a contrast of at least 3:1.

Surfaces and text:

| Use | Value |
|---|---|
| Rail, title bar, action bar | `rgba(20, 16, 30, 0.92)` |
| Panels and cards | `rgba(28, 24, 36, 0.95)` |
| Panel border | `#3a3248` |
| Input background | `#16131d` |
| Text | `#f7f5fa` |
| Secondary text | `#bfb6ce` |

Colours come from the theme. No colour values in components.

## 5. Corners

- **8 px:** every control (buttons, inputs, tabs, chips).
- **12 px:** cards, device tiles, panels.
- **16 px:** dialogs.
- Fully round only for switches and status dots. No square corners.

## 6. Dialogs

- Dialogs during a ride have no dark background and no blur: the rider keeps seeing the
  road.
- Dialogs on menu pages may use both, as an option each dialog chooses.

## Devices page

- Row labels ("To ride", "Optional") sit above the device tiles.
- Tile states: amber outline means waiting for this one, green with "Connected" means
  connected, grey means not needed now, red means failed.
- The connections (Bluetooth, ANT+, …) are one status line in the action bar, with a dot
  and a word each, and one "Connections…" button that opens the interface settings.
- A problem is shown in words with its own button, for example
  "ANT+ stick not found · Fix".

## Details pages

Route, workout and activity details are pages, not dialogs. They share one reading order.

| Zone | Route | Workout | Activity |
|---|---|---|---|
| 1. Key figures, across the top | Distance, ascent, max. gradient, type | Duration, average intensity, category | Date, time, distance, average power |
| 2. Main visual, large on the left | Video or map, with a switch and a small inset of the other | Power profile | Map with photos |
| 3. Right column | Ride settings | FTP, ERG, audio signal | Files and uploads |
| 4. Below | Elevation profile | Description | Power and heart rate graph |
| 5. Action bar | Download, Add workout, **Start** | Delete (left), Add route, **Start** | Delete (left), Upload, **Ride again** |

The activity contents are examples. A page keeps everything the current dialog offers.
If a page has less content, zone 4 grows instead of leaving a gap.
