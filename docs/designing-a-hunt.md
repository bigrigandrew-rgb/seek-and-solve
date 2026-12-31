# Designing a Treasure Hunt

A hunt is a chain of **stations**. Each station is a QR code you hide somewhere in the building.
Scanning it opens a locked page. The password opens a puzzle game, and winning the game shows
two things:

1. a **clue** to where the next QR code is hidden, and
2. the **password** for the next station.

A final page asks for every password at once, so teams have to finish every station to win.

The hunt mixes two kinds of fun: running around to *find* things, and sitting down to *solve*
things. Alternate between them and nobody gets bored.

## 1. Plan the route

Walk the building and choose one hiding place per station. Good places are at kid height,
reachable without climbing, and not somewhere another class is working.

Then choose a shape:

- **Loop** (`loop: true`): the last station leads back to the first. Give every team a different
  start card and they spread out across the stations instead of crowding one spot. Each team plays
  every station, and they all end up at the finale. This is the best choice for several teams.
- **Line** (`loop: false`): everyone starts at station 1 and works to the end. The last station
  points to the final page. This is simpler for a single group.

## 2. Write the clues

A clue leads to a hiding place. Rhyming couplets work well for middle schoolers: they're fun
to read aloud and easy to tweak. Describe the place by what happens there, not by its name.
"Where your meal gets warm" is better than "the microwave".

Some that worked well (adapt them to your building):

> Where you go out to play, just by the door,
> in a corner not seen, there's something more.

> Where meals are served, both hot and sweet,
> look just below where you grab your treat.
> Bend down low, take a peek inside,
> your next big clue is where it hides!

> Beneath the place where lessons unfold,
> you'll find a secret, brave and bold.
> Not just any desk, but look with care:
> the one where the teacher sits, it's hiding there!

> No need to wander, stay right here,
> your next clue is very near.

Tips:

- Use landmarks only the players would know, such as a teacher's desk or a poster on the wall.
- Keep at least one clue easy, so a stuck team still gets somewhere.
- Read every clue aloud while standing at its hiding place.

## 3. Choose passwords

- Every station needs its own password, because the final page asks for all of them.
- Passwords ignore capital letters and extra spaces. `Glass  Ladder` matches `glass ladder`.
- Fun passwords that link to the puzzle work well, such as `roygbiv` after Color Bars or `guessed`
  after Guess the Number. Avoid words that are easy to misspell.

## 4. Pick the games

| Game | Good for | Time | Options |
|---|---|---|---|
| `color-bars` | A quick warm-up; younger kids | 1 min | none |
| `guess-number` | Discovering binary search | 2–5 min | `max` (100), `tries` (6) |
| `terminal` | "Hacker" feel; reading carefully | 3 min | `files`: extra decoy files `{name: text}` |
| `cat-mouse` | First taste of programming | 3–5 min | `size` (16), `level` (1; 2 = no fence and must stop on the mouse, 3 = hedge maze, 4 = jumping over logs) |
| `typing-zap` | Typing practice | 1–2 min | `seconds` (60) |
| `fox-hunt` | Logic puzzle; the hardest one | 5–15 min | `size` (8 in a hunt; 6 is gentler), `attack` (false; true = stepping on a fox ends the game) |
| `candlelight` | Logic puzzle: light up a dark town; has a Hint button | 3–15 min | `level`: `easy` (hunt default), `medium`, `hard` |
| `shepherd-maze` | Bible trivia: each right answer is one step through a maze | 3–15 min; `expert` takes much longer | `level`: `beginner` (default), `intermediate`, `advanced`, `expert` (hard even for adults; have Bibles handy) |
| `star-lights` | Logic puzzle on a triangle "tree" | 5–15 min | `level`: `starter`, `easy` (hunt default), `medium`, `hard`, `expert` |
| `tri-doku` | Sudoku-style number logic on triangles | 5–15 min | `level`: `starter`, `easy` (hunt default), `medium`, `hard`, `expert` |
| `snowflake-jump` | Planning ahead, peg-solitaire style; has a Hint button | 3–10 min | `level`: `starter`, `easy`, `medium` (hunt default), `hard`, `expert`, `full` |
| `stained-glass` | Four-color logic on a nativity window; has a Hint button | 5–10 min | `level`: `easy` (hunt default), `medium`, `hard` |
| `christmas-bible-quiz` | Bible knowledge; have a Bible handy for teams that need to look things up | 3–10 min | `pass` (20): how many of the 26 must be right |
| `image-diff` | Using a photo editor | 5–10 min | `photo`, `caption`, `strength` (10) |
| `hidden-image` | Using a photo editor | 3–5 min | none |

The two image puzzles send kids to [Photopea](https://www.photopea.com), a free photo editor
that runs in the browser. Each puzzle has a built-in hint. For `image-diff`, give a photo of your own
(`photo: beach.jpg`, path relative to the hunt file). Busy photos with lots of detail work best.
Without one, the build makes a colorful abstract picture.

You can use a game more than once. Six to eight stations is plenty for a 45-minute hunt.

## 5. Write the hunt file

Copy `hunts/example.yaml` to `hunts/private/my-hunt.yaml`. The `private` folder is never
committed, so your passwords stay off GitHub. Then edit it. Each station looks like this:

```yaml
  - name: rainbow                  # a short label, used for the station's web address
    game: color-bars
    password: hacker               # opens this station
    hidden_at: Under the welcome mat by the front door   # for you, on the answer key
    clue: |                        # leads players here, shown at the station before
      Where we come in each day, where we say goodbye,
      it's hiding, look closely, and say "I spy!"
```

## 6. Build, test, print

```sh
python tools/build.py hunts/private/my-hunt.yaml --base-url https://your-site.example/hunt/
```

- Upload the contents of `build/my-hunt/site/` to that web address. It must be **https**, because
  the browser only unlocks pages on secure connections.
- Open `build/my-hunt/print/index.html` and print it. It has the QR codes to cut out, the start
  cards, and the answer key. **Don't upload the print folder.**
- Play the whole hunt yourself on a phone before the day.

The build saves each station's web address in `my-hunt.ids.json`, next to the hunt file. Keep that
file: it means you can fix a typo and rebuild without reprinting the QR codes.

## Hosting

Any static web host works: your own website, GitHub Pages, Netlify, and so on. The site is
plain HTML; there's nothing to install on the server.

Set `menu: true` if you also want the site's front page to list every game for free play.
Leave it `false` for a hunt where the QR codes are the only way in.

## Is it "hackable"?

Each station's content is encrypted with its password, so viewing the page source doesn't give
the answers away. Once a station is unlocked, though, a determined kid with the browser's developer tools can
find the next clue without winning the game. That's fine: treat it as a bonus achievement.
The first hunts in this project hid passwords in page comments on purpose ("Are you a hacker?
Peek at the code…").
