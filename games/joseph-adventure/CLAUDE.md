# CLAUDE.md — Joseph in Egypt: A Bible Text Adventure

## Project Overview

A browser-based text adventure game for elementary school students learning
to type and think logically. The game is set in the Biblical story of Joseph
(Genesis 37–50) and runs as three static files (`index.html`, `joseph.css`,
`joseph.js`) with no server, no login, and no external JavaScript. It is part
of the Seek & Solve arcade (`games/index.html`), listed in
`games/common/catalog.js` as free play only (`"hunt": false`).

---

## Educational Context

- **Audience:** Elementary school students (roughly grades 3–5)
- **Subject:** Technology class — typing skills, logical thinking, reading comprehension
- **Platform:** Chromebook, standard school browser (Chrome)
- **Deployment:** Static files on any host (GitHub Pages, etc.) or opened
  directly from disk; `index.html` works from `file://`
- **No accounts or sign-in required**

---

## Design Decisions (Do Not Change Without Discussion)

### Syntax is strict by design
Students must type exact commands (`take coat`, not `pick up coat`). This is
intentional — it teaches precise communication with computers. Do not add
fuzzy matching or synonym handling unless explicitly requested.

### No links or clickable UI
Everything is typed. This is a command processor, not a point-and-click game.
No buttons, no hyperlinks in the game interface.

### No graphics in v1
The aesthetic is a dark terminal — green text on black, monospace font.
Background images per room are planned for a later version. Do not add
inline images without being asked.

### Plain static files
The game is `index.html` + `joseph.css` + `joseph.js`, loaded with plain
`<link>` and `<script src>` tags. No build tools, no npm, no bundlers, no
ES modules (so it still runs from `file://`). Teachers can share the
folder or the arcade link.

### Save system
Game state is saved to `localStorage` with key `joseph_adventure_v1`.
This may be unreliable on managed Chromebooks (district MDM policies
sometimes restrict localStorage). A printable save-code system (short
alphanumeric string the student writes down) is planned as a fallback.

---

## Current Tech Stack

- Vanilla HTML/CSS/JavaScript — no frameworks
- Google Fonts: `Share Tech Mono` (body), `Cinzel` (headings), imported in
  `joseph.css`; offline they fall back to the system monospace and serif fonts
- No external JS libraries
- CSS custom properties for theming

---

## Game Architecture

### State Object
```js
{
  room: "room_id",         // current room
  inventory: ["item_id"],  // items the player is carrying
  flags: { ... },          // boolean story flags (events triggered, etc.)
  moves: 0                 // move counter
}
```

### Room Object
```js
{
  id: "room_id",
  name: "Display Name",
  description: `Multi-line text shown on first visit or LOOK`,
  exits: { north: "other_room_id", ... },
  items: ["item_id"],       // items currently in this room
  visited: false,
  events: {
    onEnter: (state) => { return ["line1", "line2"]; }
  }
}
```

### Item Object
```js
{
  id: "item_id",
  name: "display name",    // what the player types to reference it
  description: `Text shown on INSPECT`,
  takeable: true,
  fixed: false
}
```

### Special Commands
Room-specific commands are registered in `GAME.specialCommands[room_id]`:
```js
{
  "inspect pit": (state) => { return { lines: [...], moveToRoom: "room_id" }; }
}
```

### Commands Implemented
| Command              | Description                              |
|----------------------|------------------------------------------|
| `look`               | Describe current room                    |
| `walk [direction]`   | Move north/south/east/west               |
| `take [item]`        | Pick up an item                          |
| `drop [item]`        | Drop a carried item                      |
| `inspect [item]`     | Examine an item or feature               |
| `inventory` / `inv`  | List carried items                       |
| `pray`               | Context-sensitive; works in the pit      |
| `wait`               | Context-sensitive; triggers pit escape   |
| `save`               | Save state to localStorage               |
| `load`               | Load state from localStorage             |
| `help`               | Show command list                        |

---

## Story Structure (Levels 1–2 — Complete)

### Map (north is up)

The world is split into areas joined by one-way story events, not by exits.
Within an area, every exit must be two-way and consistent (if A's north is B,
B's south is A) and no two rooms may sit on the same grid square. The only
deliberate exception is `egypt_road`'s south exit, which loops to itself
(the endless road).

**Level 1, part 1: Canaan to Dothan**
```
                          dothan_fields
                               |
 valley_path   rocky_slopes  palm_grove
      |             |            |
 dothan_road — ridge_road_west — ridge_road_east — open_desert
      |
 canaan_fields
      |
 canaan_home  (start)
```
- `canaan_home` — Jacob's tent; collect the coat
- `dothan_road` — Crossroads; a stranger points east
- `valley_path`, `rocky_slopes`, `open_desert` — Dead ends ("not the right way")
- `dothan_fields` — Brothers. With the coat you are pushed into the pit on
  arrival; without it, `reveal` (or `inspect pit`) leads there

**The pit** — `the_pit` has no exits; `pray`, then `wait` moves you to the camp.

**Level 1, part 2: Merchants to Egypt**
```
 desert_road — merchants_camp — flee_east
      |
 egypt_road  ⟲ (south loops until the camel event)
      ⇣ event
 egypt_market
```
- `flee_east` — Never a place you stay: its onEnter sends you back to the camp
- `egypt_road` — Walk south until hunger/thirst/tiredness hits 100; after 3
  failed walks you are put on a camel, and the next `walk south` moves you to
  the market — **Level 1 end**

**Level 2: Potiphar's house**
```
            potiphar_hall
                 |
 potiphar_garden — potiphar_gates
                 |
            egypt_market
```
- `potiphar_hall` — Gold cup and necklace; taking them leads to `prison_dead`
- `potiphar_garden` — Potiphar's wife blocks walking away: `flee` (or `run`) →
  `prison_honor` (**Level 2 end**); `follow wife` → `prison_dead` (dead end)
- `prison_dead`, `prison_honor` — No exits

### Room redirects
An `onEnter` handler may set `state.room` to another room (auto-capture,
camel ride, being marched back). `moveToRoom` then fully enters the new room,
running its `onEnter` too, so guard every `onEnter` with a flag if it must only
fire once.

### Key Puzzle
In `the_pit` there are no exits. The intended solution:
1. `inspect clay lamp` → atmospheric/faith moment
2. `pray` → narrative response
3. `wait` → triggers the escape event and moves to `merchants_camp`

This mirrors the Biblical theme: Joseph could not escape by his own strength.

---

## Planned Features (Not Yet Built)

- [x] Chapter 2: Potiphar's house
- [ ] Chapter 3: Prison — interpret the butler and baker's dreams
- [ ] Chapter 4: Pharaoh's dream — Joseph rises to power
- [ ] Chapter 5: Brothers return to Egypt; Joseph reveals himself
- [ ] `say [phrase]` command for dialogue puzzles
- [ ] Per-room background images (full-screen, dark, thematic)
- [ ] Printable save-code system (base64 or short alphanumeric)
- [ ] `score` command showing progress
- [ ] Teacher mode: a hidden command to jump to any room (for demos)

---

## Style & Tone Guidelines

- Language should be accessible to a 3rd–5th grader
- Descriptions are evocative but not scary or violent
- The pit scene conveys loneliness and prayer, not trauma
- Scripture references are woven in naturally (not preachy)
- Correct Biblical names: Jacob, Joseph, Reuben, Simeon, Levi, Judah,
  Potiphar, Pharaoh, Ishmaelites
- Time period: approximately 1700 BC, ancient Near East

---

## File Structure

```
index.html               ← game home 
CLAUDE.md                ← this file
joseph.css
joseph.js
```

---

## How to Continue Development

Open `index.html` in a browser to play. All game content (rooms, items,
events, commands) is in the `GAME` object at the top of `joseph.js`. The
engine (parser, output, state) is below it in the same file. Styles are in
`joseph.css`.

To add a new room:
1. Add an entry to `GAME.rooms`
2. Wire exits in adjacent rooms
3. Add `onEnter` event if needed
4. Add any new items to `GAME.items`

To add a new command:
1. Add a `case` to the `switch` in `handleCommand()`
2. Write a `cmd[Name]()` function

Keep content in `GAME` and the engine in `joseph.js`. Keep language simple. Test on Chrome.
