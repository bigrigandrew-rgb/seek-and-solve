"use strict";
// Tri-doku: the page. Puzzle logic lives in puzzle.js (window.TriPuzzle).

const LEVELS = {
  starter: { label: "Starter · 16 triangles", k: 4, keep: 0.5 },
  easy: { label: "Easy · 36 triangles", k: 6, keep: 0.4 },
  medium: { label: "Medium · 64 triangles", k: 8, keep: 0.2 },
  hard: { label: "Hard · 100 triangles", k: 10, keep: 0 },
  expert: { label: "Expert · 144 triangles", k: 12, keep: 0 }
};
const H = Math.sqrt(3) / 2;
const SVG = "http://www.w3.org/2000/svg";
// Where the small note numbers sit, from the triangle's center.
const NOTE_SPOTS = {
  up: [[-0.09, -0.03], [0.09, -0.03], [-0.18, 0.15], [0.18, 0.15]],
  down: [[-0.18, -0.15], [0.18, -0.15], [-0.09, 0.03], [0.09, 0.03]]
};

const svg = document.querySelector("#board");
const levelSelect = document.querySelector("#level");
const progress = document.querySelector("#progress");
const status = document.querySelector("#status");
const notesButton = document.querySelector("#notes");
const undoButton = document.querySelector("#undo");
const tapButton = document.querySelector("#tapmode");
const showPeers = document.querySelector("#show-peers");

let storageKey = "tri-doku-v1";
let level, board, puzzle, values, notes, tiles, selected = 0;
let notesMode = false;
let tapMode = true;             // tap a triangle 1-4 times quickly to enter that number
const TAP_WINDOW = 500;         // ms between taps that still count as one run
const TAP_SETTLE = 300;         // ms after the last tap before the number shows
let tapRun = { cell: -1, count: 0, time: 0, committed: true, hadValue: false };
let tapTimer = 0;

// Put the counted taps on the board now (also called early if the player does something else).
function flushTap() {
  if (!tapTimer) return;
  clearTimeout(tapTimer);
  tapTimer = 0;
  const { cell, count, committed, hadValue } = tapRun;
  if (selected !== cell) select(cell);
  tapRun.committed = true;
  // One tap on a triangle that already has a number blanks it instead of playing a 1.
  enter(count === 5 || (count === 1 && hadValue) ? 0 : count, { set: true, merge: committed });
}
function cancelTap() {
  clearTimeout(tapTimer);
  tapTimer = 0;
  tapRun = { cell: -1, count: 0, time: 0, committed: true, hadValue: false };
}
let history = [];
let checked = false;

for (const [id, { label }] of Object.entries(LEVELS)) levelSelect.append(new Option(label, id));

function el(name, attrs = {}, parent = null) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (parent) parent.append(node);
  return node;
}
const point = ([r, p]) => [p - r / 2, r * H];
const fmt = n => n.toFixed(3);
const isDigit = d => Number.isInteger(d) && d >= 0 && d <= 4;

function loadGame() {
  try {
    const game = JSON.parse(localStorage.getItem(storageKey));
    if (!game || !Object.hasOwn(LEVELS, game.level)) return null;
    const n = LEVELS[game.level].k ** 2;
    const ok = (list, test) => Array.isArray(list) && list.length === n && list.every(test);
    if (!ok(game.givens, isDigit) || !ok(game.solution, d => isDigit(d) && d > 0) ||
        !ok(game.values, isDigit) || !ok(game.notes, m => Number.isInteger(m) && m >= 0 && m < 32)) return null;
    return game;
  } catch {
    return null;
  }
}

function saveGame() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      level, givens: puzzle.givens, solution: puzzle.solution, values, notes, showPeers: showPeers.checked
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
  svg.setAttribute("viewBox", `${fmt(-k / 2 - 0.15)} -0.15 ${fmt(k + 0.3)} ${fmt(k * H + 0.3)}`);
  tiles = [];
  const layer = el("g", { role: "row" }, svg);
  board.cells.forEach((cell, index) => {
    const pts = cell.points.map(point);
    const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3;
    const cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    // Blocks pointing down are shaded, so neighboring blocks always differ.
    const block = board.blocks[board.blockOf[index]];
    const downBlock = block.filter(c => !board.cells[c].up).length === 3;
    const g = el("g", {
      class: `tile${downBlock ? " block-shade" : ""}${puzzle.givens[index] ? " given" : ""}`,
      role: "gridcell", tabindex: index === selected ? 0 : -1, "data-cell": index
    }, layer);
    el("polygon", { points: pts.map(p => p.map(fmt).join(",")).join(" ") }, g);
    const value = el("text", { class: "value", x: fmt(cx), y: fmt(cy + (cell.up ? -0.02 : 0.04)), "aria-hidden": "true" }, g);
    const noteEls = NOTE_SPOTS[cell.up ? "up" : "down"].map(([dx, dy]) =>
      el("text", { class: "note", x: fmt(cx + dx), y: fmt(cy + dy), "aria-hidden": "true" }, g));
    tiles.push({ g, value, noteEls, label: `Row ${cell.r + 1}, triangle ${cell.j + 1}, pointing ${cell.up ? "up" : "down"}` });
  });
  const walls = el("g", { class: "blocks", "aria-hidden": "true" }, svg);
  board.edges.forEach((list, a) => {
    for (const b of list) {
      if (b < a || board.blockOf[a] === board.blockOf[b]) continue;
      const shared = board.cells[a].points.filter(([r, p]) => board.cells[b].points.some(([r2, p2]) => r === r2 && p === p2));
      const [[x1, y1], [x2, y2]] = shared.map(point);
      el("line", { x1: fmt(x1), y1: fmt(y1), x2: fmt(x2), y2: fmt(y2) }, walls);
    }
  });
  el("polygon", { class: "outline", points: `0,0 ${fmt(-k / 2)},${fmt(k * H)} ${fmt(k / 2)},${fmt(k * H)}`, "aria-hidden": "true" }, svg);
}

function conflicts() {
  const bad = new Set();
  values.forEach((v, cell) => {
    if (!v) return;
    for (const p of board.peers[cell]) if (values[p] === v) bad.add(cell);
  });
  return bad;
}

function render() {
  const clash = conflicts();
  const wrong = new Set();
  if (checked) values.forEach((v, cell) => { if (v && v !== puzzle.solution[cell]) wrong.add(cell); });
  const peers = new Set(board.peers[selected]);
  const selectedValue = values[selected];
  const filled = values.filter(Boolean).length;
  const win = values.every((v, cell) => v === puzzle.solution[cell]);
  tiles.forEach((tile, cell) => {
    const v = values[cell];
    tile.value.textContent = v || "";
    tile.noteEls.forEach((note, i) => { note.textContent = !v && notes[cell] & (1 << (i + 1)) ? i + 1 : ""; });
    const conflict = clash.has(cell) || wrong.has(cell);
    tile.g.dataset.conflict = String(conflict);
    tile.g.classList.toggle("selected", cell === selected);
    tile.g.classList.toggle("peer", peers.has(cell));
    tile.g.classList.toggle("same", Boolean(selectedValue) && v === selectedValue && cell !== selected);
    const noteList = [1, 2, 3, 4].filter(d => notes[cell] & (1 << d));
    const what = v ? `${puzzle.givens[cell] ? "given " : ""}${v}` : noteList.length ? `empty, notes ${noteList.join(" ")}` : "empty";
    tile.g.setAttribute("aria-label", `${tile.label}, ${what}${conflict ? ", conflict" : ""}`);
  });
  svg.classList.toggle("show-peers", showPeers.checked);
  svg.classList.toggle("won", win);
  progress.textContent = `${filled} / ${values.length} filled`;
  undoButton.disabled = history.length === 0;
  notesButton.setAttribute("aria-pressed", String(notesMode));
  tapButton.setAttribute("aria-pressed", String(tapMode));
  if (win) {
    message("Solved! Every block and every line checks out.", "win");
    Hunt.win();
  } else if (clash.size) {
    message("Two matching numbers break a rule. They’re shown in red.", "error");
  } else if (checked) {
    message(wrong.size
      ? `${wrong.size} ${wrong.size === 1 ? "number is" : "numbers are"} not right yet, shown in red.`
      : `No mistakes so far. ${values.length - filled} triangles to go.`, wrong.size ? "error" : "");
  } else {
    message(notesMode ? "Notes are on: numbers go in small, as reminders."
      : tapMode ? "Tap a triangle 1 to 4 times, quickly, for that number."
      : "Tap a triangle, then a number.");
  }
}

function start(nextLevel, saved = null) {
  cancelTap();
  level = nextLevel;
  levelSelect.value = level;
  const { k, keep } = LEVELS[level];
  board = TriPuzzle.makeBoard(k);
  puzzle = saved ? { givens: saved.givens, solution: saved.solution } : TriPuzzle.makePuzzle(k, keep);
  values = saved ? saved.values : [...puzzle.givens];
  notes = saved ? saved.notes : Array(k * k).fill(0);
  puzzle.givens.forEach((d, cell) => { if (d) values[cell] = d; });
  history = [];
  checked = false;
  selected = puzzle.givens.findIndex(d => !d);
  if (selected < 0) selected = 0;
  buildBoard();
  render();
  saveGame();
}

function newPuzzle(nextLevel) {
  message("Making a puzzle…");
  setTimeout(() => start(nextLevel), 20);
}

function select(cell, focus = false) {
  tiles[selected].g.setAttribute("tabindex", -1);
  selected = cell;
  tiles[cell].g.setAttribute("tabindex", 0);
  if (focus) tiles[cell].g.focus();
  render();
}

// digit 0 erases.
// In tap mode, `set` places the digit instead of toggling it, and `merge` replaces the
// previous undo step so one run of taps is a single undo.
function enter(digit, { set = false, merge = false } = {}) {
  if (!set) flushTap();
  const cell = selected;
  if (puzzle.givens[cell]) {
    message("That number was given. Pick an empty triangle.");
    return;
  }
  const before = { values: [...values], notes: [...notes] };
  if (notesMode && digit) {
    if (values[cell]) return;
    notes[cell] ^= 1 << digit;
  } else if (!digit) {
    if (!values[cell] && !notes[cell]) return;
    values[cell] = 0;
    notes[cell] = 0;
  } else {
    values[cell] = !set && values[cell] === digit ? 0 : digit;
    // A placed number is no longer possible for the triangles it rules out.
    if (values[cell]) for (const p of board.peers[cell]) notes[p] &= ~(1 << digit);
  }
  if (!(merge && history.length)) history.push(before);   // merged taps keep the first step
  checked = false;
  render();
  saveGame();
}

svg.addEventListener("click", event => {
  const tile = event.target.closest(".tile");
  if (!tile) return;
  const cell = Number(tile.dataset.cell);
  if (cell !== tapRun.cell) flushTap();
  select(cell);
  if (!tapMode || notesMode || puzzle.givens[cell]) return;
  // Count quick taps on the same triangle: 1, 2, 3, 4, then erase. The number is shown once
  // the taps pause, so a double tap never flashes a 1 first.
  const now = Date.now();
  const again = tapRun.cell === cell && now - tapRun.time < TAP_WINDOW;
  tapRun = { cell, count: again ? tapRun.count % 5 + 1 : 1, time: now, committed: again && tapRun.committed,
    hadValue: again ? tapRun.hadValue : Boolean(values[cell]) };
  clearTimeout(tapTimer);
  tapTimer = setTimeout(flushTap, TAP_SETTLE);
});
svg.addEventListener("keydown", event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const tile = event.target.closest(".tile");
  if (!tile) return;
  const { r, j } = board.cells[selected];
  const k = board.k;
  let target = null;
  // Up and down keep roughly the same left-right position.
  if (event.key === "ArrowLeft" && j > 0) target = [r, j - 1];
  else if (event.key === "ArrowRight" && j < 2 * r) target = [r, j + 1];
  else if (event.key === "ArrowUp" && r > 0) target = [r - 1, Math.max(0, Math.min(2 * r - 2, j - 1))];
  else if (event.key === "ArrowDown" && r < k - 1) target = [r + 1, j + 1];
  if (event.key.startsWith("Arrow")) {
    event.preventDefault();
    if (target) select(target[0] * target[0] + target[1], true);
  }
});
document.addEventListener("keydown", event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest?.("select")) return;
  if (/^[1-4]$/.test(event.key)) enter(Number(event.key));
  else if (["0", "Backspace", "Delete"].includes(event.key)) enter(0);
  else if (event.key.toLowerCase() === "n") { notesMode = !notesMode; render(); }
  else if (event.key.toLowerCase() === "t") { flushTap(); tapMode = !tapMode; cancelTap(); render(); }
  else return;
  event.preventDefault();
});
document.querySelectorAll(".digit").forEach(button => {
  button.addEventListener("click", () => enter(Number(button.dataset.digit)));
});
notesButton.addEventListener("click", () => { notesMode = !notesMode; render(); });
tapButton.addEventListener("click", () => { flushTap(); tapMode = !tapMode; cancelTap(); render(); });
undoButton.addEventListener("click", () => {
  flushTap();
  const last = history.pop();
  if (!last) return;
  ({ values, notes } = last);
  checked = false;
  render();
  saveGame();
});
document.querySelector("#check").addEventListener("click", () => { checked = true; render(); });
document.querySelector("#new-board").addEventListener("click", () => newPuzzle(level));
levelSelect.addEventListener("change", () => newPuzzle(levelSelect.value));
showPeers.addEventListener("change", () => { render(); saveGame(); });

Hunt.start(station => {
  let preferred = "medium";
  if (Hunt.embedded) {
    // In a hunt every team plays the same level, set by the hunt file.
    preferred = Hunt.option(station, "level", "easy");
    if (!Object.hasOwn(LEVELS, preferred)) preferred = "easy";
    storageKey += ":hunt";
    levelSelect.disabled = true;
  }
  let saved = loadGame();
  if (Hunt.embedded && saved?.level !== preferred) saved = null;
  if (saved) showPeers.checked = saved.showPeers !== false;
  if (saved) start(saved.level, saved);
  else newPuzzle(preferred);
});
