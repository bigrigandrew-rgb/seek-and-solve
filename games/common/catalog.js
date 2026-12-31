// The list of games. The game menu reads it, and so does tools/build.py
// (it reads the JSON array after "GAME_CATALOG =", so keep
// this file plain JSON inside the brackets: double quotes, no comments inside).
//
//   id       folder name under games/
//   tab      "misc" puts it on the menu's Misc tab; leave out for the main tab
//   hunt     true if the game can be a hunt station
//   reveal   how a hunt station shows the next clue:
//              "overlay" - the station shows it when the game reports a win
//              "secret"  - the game shows it itself (e.g. as a file in the terminal)
//              "image"   - the build hides it inside generated pictures
window.GAME_CATALOG = [
  {
    "id": "toy-sort", "title": "Toy Sort", "emoji": "🧸", "hunt": true, "reveal": "overlay",
    "blurb": "Sort the toys into the right bins by type."
  },
  {
    "id": "marble-sort", "title": "Marble Sort", "emoji": "🔮", "hunt": true, "reveal": "overlay",
    "blurb": "Move colorful marbles between tubes until every tube holds just one color."
  },
  {
    "id": "fox-hunt", "title": "Fox Hunt", "emoji": "🦊", "hunt": true, "reveal": "overlay",
    "blurb": "Hunt the foxes hiding in the forest: one per lane, aisle and patch of woods, and no two can be neighbors."
  },
  {
    "id": "candlelight", "title": "Candlelight", "emoji": "🕯️", "hunt": true, "reveal": "overlay",
    "blurb": "Set out candles to light every street in Bethlehem, but never let one candle shine on another."
  },
  {
    "id": "shepherd-maze", "title": "Shepherd's Maze", "emoji": "🐑", "hunt": true, "reveal": "overlay",
    "blurb": "Answer Bible trivia to guide a shepherd through a hedge maze and find his lost lamb."
  },
  {
    "id": "star-lights", "title": "Star Lights", "emoji": "🌟", "hunt": true, "reveal": "overlay",
    "blurb": "Light one star in each color of a triangle tree. Numbers count the stars in each line."
  },
  {
    "id": "tri-doku", "title": "Tri-doku", "emoji": "🔺", "hunt": true, "reveal": "overlay",
    "blurb": "Sudoku on triangles: 1 to 4 in every block, and no repeats three in a row along a line."
  },
  {
    "id": "snowflake-jump", "title": "Snowflake Jump", "emoji": "❄️", "hunt": true, "reveal": "overlay",
    "blurb": "Clear the snow off the tree: hop snowflakes until the last one lands on top and becomes the star."
  },
  {
    "id": "stained-glass", "title": "Stained Glass", "emoji": "⛪", "hunt": true, "reveal": "overlay",
    "blurb": "Color a nativity window with four colors, so that no two touching panes match."
  },
  {
    "id": "christmas-memory", "title": "Christmas Memory Match", "emoji": "🎄", "hunt": true, "reveal": "overlay",
    "blurb": "Flip the cards and find matching Christmas pairs or sets, with Beginner, Standard and Expert levels."
  },
  {
    "id": "christmas-bible-quiz", "title": "Christmas Bible Quiz", "emoji": "📖", "hunt": true, "reveal": "overlay",
    "blurb": "Which parts of the Christmas picture are really in the Bible, and which are not?"
  },
  {
    "id": "safari-pals", "title": "Safari Pals", "emoji": "🦁", "hunt": true, "reveal": "overlay",
    "blurb": "Match safari animals in Beginner pairs, Standard triples, or a harder Expert game."
  },
  {
    "id": "joseph-adventure", "title": "Joseph in Egypt", "emoji": "🐪", "hunt": false, "reveal": null,
    "blurb": "A text adventure through the story of Joseph. Type your way out of the pit."
  },
  {
    "id": "cat-mouse", "title": "Cat and Mouse", "emoji": "🐱", "hunt": true, "reveal": "overlay",
    "blurb": "Write a little program to steer the cat to the mouse."
  },
  {
    "id": "typing-zap", "title": "Typing Zap", "emoji": "⚡", "hunt": true, "reveal": "overlay",
    "blurb": "Type the falling words before they hit the ground."
  },
  {
    "id": "color-bars", "title": "Color Bars", "emoji": "🌈", "hunt": true, "tab": "misc", "reveal": "overlay",
    "blurb": "Seven shuffled stripes. Tap them in the right order."
  },
  {
    "id": "image-diff", "title": "Hidden Message", "emoji": "🖼️", "hunt": true, "tab": "misc", "reveal": "image",
    "blurb": "Two pictures that look the same, but the secret is in the difference."
  },
  {
    "id": "hidden-image", "title": "Hidden Image", "emoji": "🔦", "hunt": true, "tab": "misc", "reveal": "image",
    "blurb": "A picture that looks black. What tools can reveal its secret light?"
  },
  {
    "id": "guess-number", "title": "Guess the Number", "emoji": "🔢", "hunt": true, "tab": "misc", "reveal": "overlay",
    "blurb": "1 to 100 in six tries. Is it luck, or is there a strategy?"
  },
  {
    "id": "rocket-math", "title": "Rocket Math", "emoji": "🚀", "hunt": true, "reveal": "overlay",
    "blurb": "Solve simple math problems to build and launch a rocket."
  },
  {
    "id": "terminal", "title": "Terminal Puzzle", "emoji": "💻", "hunt": true, "tab": "misc", "reveal": "secret",
    "blurb": "A computer that only understands ls and cat. Find the password file."
  }
]
