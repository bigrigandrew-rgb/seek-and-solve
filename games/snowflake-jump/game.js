"use strict";
// Snowflake Jump: the page. Puzzle logic lives in puzzle.js (window.JumpPuzzle).

const LEVELS = {
  starter: { label: "Starter · 4 snowflakes", k: 5, count: 4, pick: "easy" },
  easy: { label: "Easy · 6 snowflakes", k: 5, count: 6, pick: "easy" },
  medium: { label: "Medium · 8 snowflakes", k: 6, count: 8, pick: "easy" },
  hard: { label: "Hard · 10 snowflakes", k: 6, count: 10, pick: "hard" },
  expert: { label: "Expert · 12 snowflakes", k: 7, count: 12, pick: "hard" },
  full: { label: "Full tree · 15 snowflakes", k: 4, full: true }
};
// Ornament colors: the tree is decorated with these when the snow is cleared.
const COLORS = ["#d23b3b", "#e5a91a", "#2f6fd0", "#b04fc4", "#c9ccd4", "#e46a2c"];
const H = Math.sqrt(3) / 2;
const SVG = "http://www.w3.org/2000/svg";
// A four-pointed star shaped like a cross: the bottom arm is the longest. Unit size.
const CROSS_STAR = "M0,-.75 L.12,-.12 L.55,0 L.12,.12 L0,1.15 L-.12,.12 L-.55,0 L-.12,-.12 Z";
// The star is small and dim in the target triangle while playing, and rises
// to the tip of the tree, big and bright, after a win.
const STAR_SCALE = { play: 0.22, won: 0.54 };
const STAR_WON_Y = -0.15;

const svg = document.querySelector("#board");
const levelSelect = document.querySelector("#level");
const progress = document.querySelector("#progress");
const status = document.querySelector("#status");
const undoButton = document.querySelector("#undo");
const restartButton = document.querySelector("#restart");
const hintButton = document.querySelector("#hint");

let storageKey = "snowflake-jump-v1";
let level, board, puzzle, history, filled, pieces, tiles, centers, focusCell = 0;
let selected = null;
let hint = null;
let ringLayer, pieceLayer, decorLayer, star;

for (const [id, { label }] of Object.entries(LEVELS)) levelSelect.append(new Option(label, id));

function el(name, attrs = {}, parent = null) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (parent) parent.append(node);
  return node;
}
const point = ([r, p]) => [p - r / 2, r * H];
const fmt = n => n.toFixed(3);

function loadGame() {
  try {
    const game = JSON.parse(localStorage.getItem(storageKey));
    if (!game || !Object.hasOwn(LEVELS, game.level)) return null;
    const { k } = LEVELS[game.level];
    const n = k * k;
    if (!Array.isArray(game.start) || game.start.length !== n || game.start.some(x => x !== 0 && x !== 1) ||
        !Number.isInteger(game.target) || game.target < 0 || game.target >= n ||
        !Array.isArray(game.history)) return null;
    // Replay the saved jumps; drop the save if any is not legal.
    const replayBoard = JumpPuzzle.makeBoard(k);
    const state = [...game.start];
    for (const move of game.history) {
      if (!Array.isArray(move) || move.length !== 3) return null;
      const [from, over, to] = move;
      if (!replayBoard.jumps.some(m => m.from === from && m.over === over && m.to === to) ||
          !state[from] || !state[over] || state[to]) return null;
      state[from] = 0; state[over] = 0; state[to] = 1;
    }
    return game;
  } catch {
    return null;
  }
}

function saveGame() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      level, start: puzzle.filled, target: puzzle.target, history: history.map(m => [m.from, m.over, m.to])
    }));
  } catch {
    // Play continues if the browser blocks local storage.
  }
}

function message(text, kind = "") {
  status.textContent = text;
  status.dataset.message = kind;
}

function buildBoard() {
  const k = board.k;
  svg.replaceChildren();
  // Almost no room above the tree: the winning star rises past the top edge of the
  // board and overlaps the title bar (the svg is overflow: visible).
  svg.setAttribute("viewBox", `${fmt(-k / 2 - 0.15)} -0.25 ${fmt(k + 0.3)} ${fmt(k * H + 0.95)}`);
  const defs = el("defs", {}, svg);
  COLORS.forEach((color, i) => {
    const grad = el("radialGradient", { id: `ball-${i}`, cx: "35%", cy: "35%", r: "70%" }, defs);
    el("stop", { offset: "0%", "stop-color": "#fff", "stop-opacity": ".7" }, grad);
    el("stop", { offset: "35%", "stop-color": color }, grad);
    el("stop", { offset: "100%", "stop-color": color, "stop-opacity": ".85" }, grad);
  });
  const glow = el("radialGradient", { id: "star-glow" }, defs);
  el("stop", { offset: "0%", "stop-color": "#fff8c8", "stop-opacity": ".95" }, glow);
  el("stop", { offset: "45%", "stop-color": "#ffe27a", "stop-opacity": ".35" }, glow);
  el("stop", { offset: "100%", "stop-color": "#ffe27a", "stop-opacity": "0" }, glow);
  el("rect", { class: "trunk", x: -0.45, y: fmt(k * H - 0.02), width: 0.9, height: 0.62, rx: 0.06, "aria-hidden": "true" }, svg);
  tiles = [];
  centers = [];
  const layer = el("g", { role: "row" }, svg);
  board.cells.forEach((cell, index) => {
    const pts = cell.points.map(point);
    const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3;
    const cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    centers.push([cx, cy]);
    const g = el("g", {
      class: `tile${cell.up ? "" : " down"}`, role: "gridcell", tabindex: index === focusCell ? 0 : -1, "data-cell": index
    }, layer);
    el("polygon", { points: pts.map(p => p.map(fmt).join(",")).join(" ") }, g);
    tiles.push({ g, label: `Row ${cell.r + 1}, triangle ${cell.j + 1}${index === puzzle.target ? ", the star spot" : ""}` });
  });
  el("polygon", { class: "outline", points: `0,0 ${fmt(-k / 2)},${fmt(k * H)} ${fmt(k / 2)},${fmt(k * H)}`, "aria-hidden": "true" }, svg);
  decorLayer = el("g", { "aria-hidden": "true" }, svg);
  buildStar();
  ringLayer = el("g", { "aria-hidden": "true" }, svg);
  pieceLayer = el("g", { "aria-hidden": "true" }, svg);
}

function buildStar() {
  star = el("g", { class: "topper", "aria-hidden": "true" }, svg);
  el("circle", { class: "glow", r: 1.1, fill: "url(#star-glow)" }, star);
  const shape = el("g", { class: "shape" }, star);
  el("path", { class: "cross-star", d: CROSS_STAR }, shape);
  // Little sparkles that wink around the star after a win.
  [[0.85, -0.55], [-0.9, -0.15], [0.7, 0.75], [-0.6, 0.9]].forEach(([x, y], i) => {
    const glint = el("g", { class: "glint", transform: `translate(${x} ${y})` }, star);
    el("path", { d: "M0,-.22 L.04,-.04 L.22,0 L.04,.04 L0,.22 L-.04,.04 L-.22,0 L-.04,-.04 Z",
      style: `animation-delay: ${(i * 0.45).toFixed(2)}s` }, glint);
  });
  placeStar(false);
}

function placeStar(won) {
  const [x, y] = won ? [0, STAR_WON_Y] : [centers[puzzle.target][0], centers[puzzle.target][1] - 0.02];
  star.style.transform = `translate(${fmt(x)}px, ${fmt(y)}px) scale(${won ? STAR_SCALE.won : STAR_SCALE.play})`;
}

// The reward: fill the tree with ornaments, from the star down.
function decorate() {
  if (decorLayer.childElementCount) return;
  board.cells.forEach((cell, index) => {
    if (index === puzzle.target) return;
    const [x, y] = centers[index];
    const g = el("g", { transform: `translate(${fmt(x)} ${fmt(y + (cell.up ? 0.03 : -0.02))})` }, decorLayer);
    const body = el("g", { class: "decor", style: `animation-delay: ${(0.7 + cell.r * 0.16 + Math.random() * 0.2).toFixed(2)}s` }, g);
    el("rect", { class: "cap", x: -0.04, y: -0.18, width: 0.08, height: 0.06, rx: 0.012 }, body);
    el("circle", { class: "ball", r: 0.13, fill: `url(#ball-${Math.floor(Math.random() * COLORS.length)})` }, body);
    el("circle", { class: "shine", cx: -0.045, cy: -0.045, r: 0.028 }, body);
  });
}

function placeAt(piece, cell) {
  const [x, y] = centers[cell];
  piece.el.style.transform = `translate(${fmt(x)}px, ${fmt(y)}px)`;
}

// Six arms with a pair of side branches each; `variant` changes where the
// branches sit, so the snowflakes are not all alike.
function snowflakePath(variant) {
  const [at, len, tip] = [[0.09, 0.06, false], [0.11, 0.05, true], [0.07, 0.07, true]][variant % 3];
  const arm = 0.17;
  let d = "";
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    const ux = Math.cos(a), uy = Math.sin(a);
    d += `M0,0 L${fmt(ux * arm)},${fmt(uy * arm)} `;
    const branches = tip ? [[at, len], [0.145, 0.03]] : [[at, len]];
    for (const [t, l] of branches) {
      const bx = ux * t, by = uy * t;
      for (const side of [-1, 1]) {
        const b = a + side * 0.85;
        d += `M${fmt(bx)},${fmt(by)} L${fmt(bx + Math.cos(b) * l)},${fmt(by + Math.sin(b) * l)} `;
      }
    }
  }
  return d.trim();
}

function makePieceEl(piece) {
  const g = el("g", { class: "flake" }, pieceLayer);
  const body = el("g", { class: "body" }, g);
  const d = snowflakePath(piece.id);
  el("path", { class: "edge", d }, body);
  el("path", { class: "line", d }, body);
  el("circle", { class: "hub", r: 0.028 }, body);
  piece.el = g;
  placeAt(piece, piece.cell);
}

// Rebuild the snowflakes by replaying the jumps from the start (no animation).
function rebuildPieces() {
  pieceLayer.replaceChildren();
  filled = [...puzzle.filled];
  pieces = [];
  filled.forEach((f, cell) => { if (f) pieces.push({ id: pieces.length, cell }); });
  for (const m of history) {
    const mover = pieces.find(p => p.cell === m.from);
    pieces = pieces.filter(p => p.cell !== m.over);
    mover.cell = m.to;
    filled[m.from] = 0; filled[m.over] = 0; filled[m.to] = 1;
  }
  for (const piece of pieces) makePieceEl(piece);
}

function legalFrom(cell) {
  return board.jumps.filter(m => m.from === cell && filled[m.over] && !filled[m.to]);
}

function render(note = null) {
  const left = pieces.length;
  const won = left === 1 && filled[puzzle.target] === 1;
  const anyMove = JumpPuzzle.legalJumps(board, filled).length > 0;
  ringLayer.replaceChildren();
  const landing = selected === null ? [] : legalFrom(selected);
  for (const m of landing) {
    const [x, y] = centers[m.to];
    el("circle", { class: `ring${hint && hint.to === m.to && hint.from === selected ? " hint-to" : ""}`,
      cx: fmt(x), cy: fmt(y), r: 0.21 }, ringLayer);
  }
  for (const piece of pieces) piece.el.classList.toggle("lifted", piece.cell === selected);
  tiles.forEach((tile, cell) => {
    tile.g.classList.toggle("hint-from", Boolean(hint) && hint.from === cell);
    const what = cell === selected ? "picked-up snowflake"
      : landing.some(m => m.to === cell) ? "empty, you can land here"
      : filled[cell] ? "snowflake" : "empty";
    tile.g.setAttribute("aria-label", `${tile.label}, ${what}`);
  });
  svg.classList.toggle("won", won);
  placeStar(won);
  if (won) decorate();
  else decorLayer.replaceChildren();
  progress.textContent = won ? "Snow cleared!" : `${left} ${left === 1 ? "snowflake" : "snowflakes"} left`;
  undoButton.disabled = history.length === 0;
  restartButton.disabled = history.length === 0;
  hintButton.disabled = won;
  if (won) {
    message("The snow is gone and the last snowflake became the Christmas star. Merry Christmas! 🎄", "win");
    Hunt.win();
  } else if (note) {
    message(...note);
  } else if (!anyMove) {
    message(left === 1
      ? "One snowflake left, but it isn’t on the star. Undo or start over."
      : "No jumps left. Undo or start over.", "error");
  } else if (selected !== null) {
    message(landing.length ? "Tap a glowing ring to jump there." : "This snowflake has no jump right now. Pick another.");
  } else {
    message("Tap a snowflake to pick it up.");
  }
}

function jump(m) {
  const mover = pieces.find(p => p.cell === m.from);
  const taken = pieces.find(p => p.cell === m.over);
  pieces = pieces.filter(p => p !== taken);
  taken.el.classList.add("gone");
  setTimeout(() => taken.el.remove(), 320);
  mover.cell = m.to;
  placeAt(mover, m.to);
  filled[m.from] = 0; filled[m.over] = 0; filled[m.to] = 1;
  history.push(m);
  selected = null;
  hint = null;
  render();
  saveGame();
}

function activate(cell) {
  if (svg.classList.contains("won")) return;
  if (selected !== null) {
    const m = legalFrom(selected).find(move => move.to === cell);
    if (m) { jump(m); return; }
  }
  if (filled[cell] && cell !== selected) selected = cell;
  else selected = null;
  if (hint && hint.from !== selected) hint = null;
  render();
}

function start(nextLevel, saved = null) {
  level = nextLevel;
  levelSelect.value = level;
  const cfg = LEVELS[level];
  board = JumpPuzzle.makeBoard(cfg.k);
  if (saved) puzzle = { filled: saved.start, target: saved.target };
  else puzzle = cfg.full ? JumpPuzzle.makeFullPuzzle(cfg.k) : JumpPuzzle.makePuzzle(cfg.k, cfg.count, { pick: cfg.pick });
  history = saved
    ? saved.history.map(([from, over, to]) => board.jumps.find(m => m.from === from && m.over === over && m.to === to))
    : [];
  selected = null;
  hint = null;
  focusCell = puzzle.target;
  buildBoard();
  rebuildPieces();
  render();
  saveGame();
}

function newPuzzle(nextLevel) {
  message("Snow is falling on the tree…");
  setTimeout(() => start(nextLevel), 20);
}

function moveFocus(cell) {
  tiles[focusCell].g.setAttribute("tabindex", -1);
  focusCell = cell;
  tiles[cell].g.setAttribute("tabindex", 0);
  tiles[cell].g.focus();
}

svg.addEventListener("click", event => {
  const tile = event.target.closest(".tile");
  if (!tile) return;
  const cell = Number(tile.dataset.cell);
  tiles[focusCell].g.setAttribute("tabindex", -1);
  focusCell = cell;
  tile.setAttribute("tabindex", 0);
  activate(cell);
});
svg.addEventListener("keydown", event => {
  if (event.ctrlKey || event.metaKey || event.altKey || !event.target.closest(".tile")) return;
  const { r, j } = board.cells[focusCell];
  let target = null;
  // Up and down keep roughly the same left-right position.
  if (event.key === "ArrowLeft" && j > 0) target = [r, j - 1];
  else if (event.key === "ArrowRight" && j < 2 * r) target = [r, j + 1];
  else if (event.key === "ArrowUp" && r > 0) target = [r - 1, Math.max(0, Math.min(2 * r - 2, j - 1))];
  else if (event.key === "ArrowDown" && r < board.k - 1) target = [r + 1, j + 1];
  if (event.key.startsWith("Arrow")) {
    event.preventDefault();
    if (target) moveFocus(target[0] * target[0] + target[1]);
  } else if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
    event.preventDefault();
    activate(focusCell);
  }
});

undoButton.addEventListener("click", () => {
  if (!history.length) return;
  history.pop();
  selected = null;
  hint = null;
  rebuildPieces();
  render();
  saveGame();
});
restartButton.addEventListener("click", () => {
  history = [];
  selected = null;
  hint = null;
  rebuildPieces();
  render();
  saveGame();
});
hintButton.addEventListener("click", () => {
  const path = JumpPuzzle.solve(board, filled, puzzle.target);
  if (!path) {
    selected = null;
    hint = null;
    render(["From here the star can’t be reached. Undo a few jumps.", "error"]);
    return;
  }
  hint = path[0];
  selected = hint.from;
  render(["This jump can still win. Try it!"]);
});
document.querySelector("#new-board").addEventListener("click", () => newPuzzle(level));
levelSelect.addEventListener("change", () => newPuzzle(levelSelect.value));

Hunt.start(station => {
  let preferred = "easy";
  if (Hunt.embedded) {
    // In a hunt every team plays the same level, set by the hunt file.
    preferred = Hunt.option(station, "level", "medium");
    if (!Object.hasOwn(LEVELS, preferred)) preferred = "medium";
    storageKey += ":hunt";
    levelSelect.disabled = true;
  }
  let saved = loadGame();
  if (Hunt.embedded && saved?.level !== preferred) saved = null;
  if (saved) start(saved.level, saved);
  else newPuzzle(preferred);
});
