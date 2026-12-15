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

## 3. Add it to the catalog

Add an entry to `games/common/catalog.js`:

```json
{
  "id": "my-game", "title": "My Game", "emoji": "🧩", "hunt": true, "reveal": "overlay",
  "blurb": "One sentence for the arcade menu."
}
```

`reveal` decides how a station shows the next clue:

| `reveal` | The station… | Used by |
|---|---|---|
| `overlay` | shows the clue and password in a pop-up when the game calls `Hunt.win()` | most games |
| `secret` | passes `{clue, password}` to the game as `station.secret`, and the game shows them its own way | `terminal` |
| `image` | hides the clue and password in pictures made by `tools/build.py`, passed as `station.secret.images` | `image-diff`, `hidden-image` |
| (`hunt: false`) | can't be a station; the game is free play only | `joseph-adventure` |

The game then shows up in the arcade menu and can be used in hunt files.
