# CLAUDE.md — Joseph in Egypt: A Bible Text Adventure

## Project Overview

A browser-based text adventure game for elementary school students learning
to type and think logically. The game is set in the Biblical story of Joseph
(Genesis 37–50) and runs as plain static files (`index.html`, `joseph.css`,
`joseph.js` and `levels/`) with no server, no login, and no external JavaScript. It is part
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
The game is `index.html` + `joseph.css` + `joseph.js` + `levels/levelN.js`,
loaded with plain `<link>` and `<script src>` tags. No build tools, no npm, no bundlers, no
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

`joseph.js` is the engine only. Each level is its own file, `levels/levelN.js`,
which calls `addLevel({...})`. `index.html` loads the engine, then the level
files in order, then calls `startGame()`. The full level plan, with the skills
each level teaches, is in `LEVELS.md`.

### Level definition
```js
addLevel({
  number: 3, title: "The Prison", player: "Joseph", start: "prison_hall",
  startNeeds: {...}, startInventory: [...], startSilver: 0,
  needsRate: 0.5,          // how fast needs rise (Level 1 = 1)
  carryLimit: 2,           // optional
  hideExits: true,         // don't list exits (Level 5 on)
  hintCost: { sad: 4, tired: 0 },
  intro: [...], newCommands: [["say [words]", "Speak"]],
  rooms: {...}, items: {...},
  specials: { roomId: { "exact typed phrase": (state) => result } },
  command: (verb, arg, input, state) => true if handled,   // level verbs
  hint: (state) => ({ id, tiers: [nudge, point, almost-tell] })
});
```
Every level starts fresh (`beginLevel`): inventory, needs, flags and rooms are
reset. Room ids must be unique across all levels.

### Room hooks
`description` (string or function of state), `exits`, `items`, `itemQty`,
`hidden` (found with `search`), `scenery` (things to inspect),
`readables`, `people` (who can be given things), `restable`,
`events.onEnter`, `beforeWalk(dir)` (return true to stop the walk),
`exitBlocked`/`exitBlockedMsg`, `beforeTake`/`afterTake`,
`beforeDrop`/`afterDrop`, `onGive(itemId, who)`, `sayDefault`, `noExitMsg`.

Items: `name`, `aliases`, `plural`, `stackable`, `weight` (0 = not counted for
the carry limit or tiredness), `consumable`, `wearable`, `readText`.

### Engine helpers for level code
`print`, `printLines`, `moveToRoom`, `levelComplete(lines)` (prints after the
command), `switchPlayer(name)`, `addNeed`, `has`, `countOf`, `isWearing`,
`addToInventory`, `removeFromInventory`, `addToRoom`, `findNumber`, `hasAny`,
`hasAll`, `anyOf`.

Typed input is normalized (lowercase, punctuation removed) before matching, and
numbers can be digits or words ("15", "fifteen").

### Commands
`look`, `walk`, `take`/`drop` (with numbers), `inspect`, `read`, `inventory`,
`eat`, `drink`, `rest`, `status`, `pray`, `wait`, `say`, `give X to Y`, `wear`,
`search`, `note`/`notes`, `hint`, `continue`, `restart` (this level),
`new game`, `help`. Level-only verbs: `shave` (3), `buy`/`pay`/`load` (5),
`seat` (6), `load N water` (7). Hidden teacher command: `teacher level N`.

### Needs, hints and restarts
- Needs rise every command at the level's `needsRate`. At 100, hunger and thirst
  stop you walking; with no food or water nearby, three tries make you faint,
  which restarts the current level. Tiredness at 100 needs `rest`; sadness at
  100 needs `pray`.
- Hints cost sadness and tiredness from Level 3 on.
- Wrong answers to puzzles never end the game. Dead ends are only for moral
  choices (Level 2).

### Saving
Saved to `localStorage` key `joseph_adventure_v2`: the state plus each room's
items and visited flag. Version 1 saves are migrated on load.

---

## Story Structure (Levels 1–7 — Complete)

Each level file starts with a map comment. Rules for every map:
- Every exit must be two-way and consistent (if A's north is B, B's south is A).
- No two rooms in a level may sit on the same grid square. Different levels may
  reuse the same grid (Level 5 is Level 1's land in famine).
- Areas may be joined by one-way story events instead of exits.
- The only deliberate exception is `egypt_road`'s south exit, which loops to
  itself (the endless road).

| Level | File | Player | Ends when |
|---|---|---|---|
| 1 Canaan to Egypt | level1.js | Joseph | Potiphar buys Joseph at the market |
| 2 Potiphar's House | level2.js | Joseph | `flee` from Potiphar's wife |
| 3 The Prison | level3.js | Joseph | shaved, robed, in the warden's room |
| 4 The Palace | level4.js | Joseph | 15 sacks stored and counted |
| 5 Famine in Canaan | level5.js | Judah | back in Egypt with Benjamin, gifts, 72 silver |
| 6 The Silver Cup | level6.js | Benjamin, Judah, Joseph | `say do not be afraid` |
| 7 Bring Father Home | level7.js | Judah, then Joseph | epilogue quiz answered |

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
The same "stop and trust God" moment returns in Level 3 (pray before explaining
dreams) and Level 7 (worship at Beersheba).

---

## Planned Features (Not Yet Built)

- [ ] Per-room background images (full-screen, dark, thematic)
- [ ] Printable save-code system (base64 or short alphanumeric)
- [ ] `score` command showing progress

---

## Style & Tone Guidelines

- Language should be accessible to a 3rd–5th grader
- Descriptions are evocative but not scary or violent
- The pit scene conveys loneliness and prayer, not trauma; the baker's fate is
  told gently ("his dream does not end happily")
- Scripture references are woven in naturally (not preachy). Quote short
  phrases; for the long verse students type (Gen 46:3) use the public-domain
  World English Bible.
- Correct Biblical names: Jacob, Joseph, Reuben, Simeon, Levi, Judah,
  Potiphar, Pharaoh, Ishmaelites
- Time period: approximately 1700 BC, ancient Near East

---

## File Structure

```
index.html               ← game page; loads the engine and levels in order
joseph.css
joseph.js                ← engine
levels/level1.js … level7.js
LEVELS.md                ← level plan and skills
CLAUDE.md                ← this file
```

---

## How to Continue Development

Open `index.html` in a browser to play. `teacher level N` jumps to any level.

To add a room: add it to that level's `rooms`, wire exits both ways, update
the map comment at the top of the file, and add any new items to `items`.

To add a level: create `levels/levelN.js` with `addLevel`, add its
`<script>` tag to `index.html` before `startGame()`, and add it to `LEVELS.md`.

Keep language simple. Test on Chrome.
