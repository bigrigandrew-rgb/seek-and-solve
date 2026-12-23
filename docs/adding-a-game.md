# Adding a Game

Every game is a folder under `games/` with an `index.html` that works when opened on its own.
To make it usable as a hunt station, it talks to the station page through `games/common/game.js`.

## 1. Make the game

```
games/my-game/index.html
```

Keep it self-contained: HTML, CSS and JavaScript in the folder, no build step, no server.
It should run from any static host and on a school Chromebook.

## 2. Connect it to the hunt

```html
<script src="../common/game.js"></script>
<script>
  Hunt.start(station => {
    // station is null in free play.
    // In a hunt it's { options, secret } from the hunt file and the build.
    const size = Hunt.option(station, "size", 10);   // option with a default
    startMyGame(size);
  });

  function onPlayerWins() {
    Hunt.win();   // the station page then shows the next clue and password
  }
</script>
```

- Start the game inside `Hunt.start`, not before. In a hunt, the station sends its options only
  after the players unlock it.
- `Hunt.win()` does nothing in free play, so keep your game's own "You win!" message.
- In free play, `game.js` adds a small "◀ All games" button in the top-right corner. Don't put
  anything important there.

### Optional: the full-screen frame

For board games, `games/snowflake-jump/index.html` is the template. Link `../common/frame.css` and
`../common/frame.js`, then fill in the regions: a slim title bar (home link with `data-home`, title,
level picker, a `data-help` button), the `.board-wrap` with your `<svg>` or canvas (it gets all the
remaining space), `.info` (progress pill and status message) and `.tools` (buttons). The How-to-play
text lives in the `.drawer`. Controls sit under the board in portrait and on the sides in landscape.
For a square board (`games/fox-hunt/`), add `square` to `<main class="stage square">` and make the board a
square `position: absolute` box sized `min(100cqw, 100cqh)`; in landscape the controls then get their own
columns beside it instead of floating over corners. Retheme with the `--bar`, `--accent` and `--frame-bg` variables. A page with a `data-home` link
doesn't get the floating "All games" chip, and the link hides itself inside a hunt.

## 3. Add it to the catalog

Add an entry to `games/common/catalog.js`:

```json
{
  "id": "my-game", "title": "My Game", "emoji": "🧩", "hunt": true, "reveal": "overlay",
  "blurb": "One sentence for the game menu."
}
```

`reveal` decides how a station shows the next clue:

| `reveal` | The station… | Used by |
|---|---|---|
| `overlay` | shows the clue and password in a pop-up when the game calls `Hunt.win()` | most games |
| `secret` | passes `{clue, password}` to the game as `station.secret`, and the game shows them its own way | `terminal` |
| `image` | hides the clue and password in pictures made by `tools/build.py`, passed as `station.secret.images` | `image-diff`, `hidden-image` |
| (`hunt: false`) | can't be a station; the game is free play only | `joseph-adventure` |

The game then shows up in the game menu and can be used in hunt files. Add `"tab": "misc"` to list it
on the menu's Misc tab, for activities that mostly make sense as hunt stations. The menu keeps the
catalog's order.
