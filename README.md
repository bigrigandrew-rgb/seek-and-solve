# Seek & Solve

> *Seek, and ye shall find.* (Matthew 7:7)

Educational browser games for the classroom, plus a tool that turns them into a
**QR-code treasure hunt**: hide QR codes around a building, and each one opens a locked puzzle.
Solving it reveals where the next code is hidden and the password that opens it.

Each game practices a real skill: logic, typing, first steps in programming, using a photo
editor, binary search, or reading a Bible story closely. The hunt adds teamwork and a lot of
running around. It started at a Christian school in 2025, built for a middle-school class.

Everything here is static HTML: no server, no accounts, nothing to install for players.
It runs on Chromebooks, phones and any web host.

## The games

| | Game | What it teaches |
|---|---|---|
| 🧸 | **Toy Sort**: sort toys into the correct category bins | Sorting and categorizing |
| 🌈 | **Color Bars**: tap seven shuffled stripes in rainbow order | Sequencing (ROYGBIV) |
| 🖼️ | **Hidden Message**: two identical-looking photos hide text in their difference | Image layers and blend modes |
| 🔦 | **Hidden Image**: a "black" picture with a secret in its darkest pixels | Levels and brightness |
| 🔢 | **Guess the Number**: 1–100 in six tries, with a hangman | Binary search |
| 🚀 | **Rocket Math**: solve math problems to assemble and launch a rocket | Arithmetic |
| 💻 | **Terminal Puzzle**: a fake computer that only knows `ls` and `cat` | Command lines |
| 🐱 | **Cat and Mouse**: program the cat with `right 3`, `down 2` | First programming |
| ⚡ | **Typing Zap**: zap falling words, with Science and Bible word levels | Typing |
| 🦊 | **Fox Hunt**: find one fox per row, column and color region, with no two touching | Logic |
| 🕯️ | **Candlelight**: set out candles to light every street in Bethlehem, with no candle shining on another | Logic and proof |
| 🐑 | **Shepherd's Maze**: answer Bible trivia to guide a shepherd through a hedge maze to his lost lamb | Bible trivia and navigation |
| 🌟 | **Star Lights**: one star per color region on a triangle tree; edge numbers count the stars in each line | Logic |
| 🔺 | **Tri-doku**: Sudoku on a triangle; 1–4 in every block, no repeats three in a row along any line | Logic and number sense |
| ❄️ | **Snowflake Jump**: hop snowflakes off the tree until the last one lands on top as the star | Planning ahead |
| ⛪ | **Stained Glass**: color a nativity window in four colors, with no touching panes alike | Logic and elimination |
| 🎄 | **Christmas Memory Match**: find six sets of three matching holiday treasures | Visual memory |
| 📖 | **Christmas Bible Quiz**: sort 26 signs in a Christmas scene into “in the Bible” and “not there,” then see the verses | Bible knowledge and careful reading |
| 🦁 | **Safari Pals**: match safari animals in Beginner pairs, Standard triples, or a harder Expert game | Visual memory |
| 🔮 | **Marble Sort**: sort colored marbles into matching tubes | Planning and logic |
| 🐪 | **Joseph in Egypt**: a text adventure through Genesis 37–50 | Reading and precise typing |

Open `games/index.html` in a browser to play them all. Joseph in Egypt is free play only; the
others can also be hunt stations.

## Make a treasure hunt

```sh
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt

cp hunts/example.yaml hunts/private/my-hunt.yaml     # hunts/private/ is never committed
# edit it: your stations, hiding places, clues and passwords

python tools/build.py hunts/private/my-hunt.yaml --base-url https://your-site.example/hunt/
```

The build writes:

- `build/my-hunt/site/`: upload this to your `--base-url` (it must be https).
- `build/my-hunt/print/index.html`: QR codes to cut out, start cards for each team, and the
  answer key. Print it; **don't** upload it.

A hunt file is short:

```yaml
title: Spring Treasure Hunt
loop: true            # last station leads back to the first, so teams can start anywhere
menu: false           # true also shows the game menu on the site's front page
stations:
  - name: rainbow
    game: color-bars
    password: hacker
    hidden_at: Under the welcome mat           # for you, on the answer key
    clue: |                                    # shown to players at the station before
      Where we come in each day, where we say goodbye,
      it's hiding, look closely, and say "I spy!"
  # ...more stations...
finale:
  message: You cracked every clue!
```

See **[docs/designing-a-hunt.md](docs/designing-a-hunt.md)** for planning the route, writing
clues, choosing games and their options, and testing.

### How it stays secret without a server

Each station page carries its content **encrypted** (AES-GCM, with a key derived from the
password). The right password unlocks it in the browser, so the page source shows nothing
useful. The final page is locked with all the passwords together. Station addresses are random,
and they're saved in `<hunt>.ids.json` so printed QR codes keep working when you rebuild.

## Project layout

```
games/                  the games; each folder works on its own
  index.html            the game menu
  common/catalog.js     list of games (menu + build read it)
  common/game.js        the small bridge between a game and a hunt station
station/                templates and script for locked station pages and the finale
tools/build.py          hunt file -> static site + print sheet
hunts/example.yaml      an example hunt using every station game
docs/                   guides for hunt designers and game makers
```

Adding a game? See [docs/adding-a-game.md](docs/adding-a-game.md).

## License

MIT. See [LICENSE](LICENSE).
