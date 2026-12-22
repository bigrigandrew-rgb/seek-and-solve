"use strict";
// Star Lights: the page. Puzzle logic lives in puzzle.js (window.StarPuzzle).

const LEVELS = {
  starter: { label: "Starter · 36 triangles", k: 6, stars: 6, keep: 0.3, depth: 0 },
  easy: { label: "Easy · 64 triangles", k: 8, stars: 8, keep: 0.3, depth: 0 },
  medium: { label: "Medium · 64 triangles", k: 8, stars: 10, keep: 0, depth: 1 },
  hard: { label: "Hard · 100 triangles", k: 10, stars: 14, keep: 0, depth: 1 },
  expert: { label: "Expert · 144 triangles", k: 12, stars: 18, keep: 0, depth: 1 }
};
// Light holiday colors, so stars, dots and crosses stay easy to read on them.
const regionColors = [
  ["Holly", "#9fd3a0"], ["Cranberry", "#f4a3a8"], ["Gold", "#f6d56b"], ["Frost", "#bcdff5"],
  ["Sugarplum", "#d2b3ec"], ["Ginger", "#f2b885"], ["Wintergreen", "#8fd6c8"], ["Cocoa", "#dcc0a3"],
  ["Mistletoe", "#c7de85"], ["Candy cane", "#f8c3d2"], ["Poinsettia", "#ec9184"], ["Silver", "#c9d2db"],
  ["Snow", "#e6f3f7"], ["Plum", "#c79dcc"], ["Honey", "#f0c56e"], ["Pine", "#9cc6a4"],
  ["Peppermint", "#f9d9d4"], ["Blue spruce", "#a6bde2"]
];
// A four-pointed star shaped like a cross: the bottom arm is the longest. Unit size.
const CROSS_STAR = "M0,-.75 L.12,-.12 L.55,0 L.12,.12 L0,1.15 L-.12,.12 L-.55,0 L-.12,-.12 Z";
const H = Math.sqrt(3) / 2;
const SVG = "http://www.w3.org/2000/svg";

const svg = document.querySelector("#board");
const levelSelect = document.querySelector("#level");
const progress = document.querySelector("#progress");
const status = document.querySelector("#status");
const showIds = document.querySelector("#show-ids");
const undoButton = document.querySelector("#undo");

let storageKey = "star-lights-v1";
let level, puzzle, board, marks, tiles, clueEls, lane, activeCell = 0, pinnedBand = null;
let history = [];
const LONG_PRESS = 420;   // ms to hold a triangle to light a star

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
    const regionCount = LEVELS[game.level].stars;
    const { regions, clues, marks: savedMarks } = game;
    if (!Array.isArray(regions) || regions.length !== n ||
        regions.some(c => !Number.isInteger(c) || c < 0 || c >= regionCount) ||
        new Set(regions).size !== regionCount ||
        !Array.isArray(clues) || clues.length !== 3 * k ||
        clues.some(c => c !== null && !(Number.isInteger(c) && c >= 0)) ||
        !Array.isArray(savedMarks) || savedMarks.length !== n ||
        savedMarks.some(m => !["blank", "star", "empty"].includes(m))) return null;
    return game;
  } catch {
    return null;
  }
}

function saveGame() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      level, regions: puzzle.regions, clues: puzzle.clues, marks, showIds: showIds.checked
    }));
  } catch {
    // Play continues if the browser blocks local storage.
  }
}

function message(text, kind = "") {
  status.textContent = text;
  status.dataset.message = kind;
}

// Where a band's clue sits: just outside the edge where the band leaves the tree,
// moved outward along the band's direction.
function clueSpot(band) {
  const k = board.k;
  let a, b, dir;
  if (band < k) {                       // rows: left side
    const r = band;
    [a, b, dir] = [[r, 0], [r + 1, 0], [-1, 0]];
  } else if (band < 2 * k) {            // rising bands: right side
    const i = band - k;
    [a, b, dir] = [[i, i], [i + 1, i + 1], [0.5, -H]];
  } else {                              // falling bands: bottom
    const i = k - 1 - (band - 2 * k);
    [a, b, dir] = [[k, i], [k, i + 1], [0.5, H]];
  }
  const [ax, ay] = point(a);
  const [bx, by] = point(b);
  return { x: (ax + bx) / 2, y: (ay + by) / 2, dir };
}

// Give each region its own color, choosing for each the unused color that
// differs most from its neighbors' colors. Same regions always get the same colors.
function pickColors() {
  const count = Math.max(...puzzle.regions) + 1;
  const touching = Array.from({ length: count }, () => new Set());
  board.edges.forEach((list, a) => {
    for (const b of list) {
      const [ra, rb] = [puzzle.regions[a], puzzle.regions[b]];
      if (ra !== rb) { touching[ra].add(rb); touching[rb].add(ra); }
    }
  });
  const rgb = regionColors.map(([, hex]) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
  const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  const chosen = Array(count).fill(-1);
  const used = new Set();
  for (let region = 0; region < count; region++) {
    let best = -1;
    let bestScore = -1;
    regionColors.forEach((_, color) => {
      if (used.has(color)) return;
      let score = Infinity;
      for (const other of touching[region]) {
        if (chosen[other] >= 0) score = Math.min(score, distance(rgb[color], rgb[chosen[other]]));
      }
      if (score > bestScore) { bestScore = score; best = color; }
    });
    chosen[region] = best;
    used.add(best);
  }
  return chosen.map(color => regionColors[color]);
}

function buildBoard() {
  const k = board.k;
  const colors = pickColors();
  svg.replaceChildren();
  // Room above the tree for the Christmas star.
  svg.setAttribute("viewBox", `${fmt(-k / 2 - 1.05)} -0.6 ${fmt(k + 2.1)} ${fmt(k * H + 1.45)}`);
  const defs = el("defs", {}, svg);
  const glow = el("radialGradient", { id: "star-glow" }, defs);
  el("stop", { offset: "0%", "stop-color": "#fff8c8", "stop-opacity": ".95" }, glow);
  el("stop", { offset: "45%", "stop-color": "#ffe27a", "stop-opacity": ".35" }, glow);
  el("stop", { offset: "100%", "stop-color": "#ffe27a", "stop-opacity": "0" }, glow);
  tiles = [];
  const tileLayer = el("g", { role: "row" }, svg);
  board.cells.forEach((cell, index) => {
    const color = puzzle.regions[index];
    const pts = cell.points.map(point);
    const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3;
    const cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    const g = el("g", { class: "tile", role: "gridcell", tabindex: index === activeCell ? 0 : -1, "data-cell": index }, tileLayer);
    el("polygon", { points: pts.map(p => p.map(fmt).join(",")).join(" "), fill: colors[color][1] }, g);
    const symbol = el("text", { class: "symbol", x: fmt(cx), y: fmt(cy + (cell.up ? 0.04 : -0.02)), "aria-hidden": "true" }, g);
    const id = el("text", { class: "region-id", x: fmt(cx), y: fmt(cy + (cell.up ? 0.2 : -0.17)), "aria-hidden": "true" }, g);
    id.textContent = color + 1;
    const where = `Row ${cell.r + 1}, triangle ${cell.j + 1}, pointing ${cell.up ? "up" : "down"}`;
    tiles.push({ g, symbol, label: `${where}, ${colors[color][0]} region ${color + 1}` });
  });

  // Thick walls between regions, and the outline of the tree.
  const walls = el("g", { class: "walls", "aria-hidden": "true" }, svg);
  board.edges.forEach((list, a) => {
    for (const b of list) {
      if (b < a || puzzle.regions[a] === puzzle.regions[b]) continue;
      const shared = board.cells[a].points.filter(([r, p]) => board.cells[b].points.some(([r2, p2]) => r === r2 && p === p2));
      const [[x1, y1], [x2, y2]] = shared.map(point);
      el("line", { x1: fmt(x1), y1: fmt(y1), x2: fmt(x2), y2: fmt(y2) }, walls);
    }
  });
  el("polygon", { class: "outline", points: `0,0 ${fmt(-k / 2)},${fmt(k * H)} ${fmt(k / 2)},${fmt(k * H)}`, "aria-hidden": "true" }, svg);
  lane = el("path", { class: "lane", "aria-hidden": "true" }, svg);

  // The Christmas star on top: dim while playing, bright and twinkling on a win.
  const topper = el("g", { class: "topper", transform: "translate(0 -0.42) scale(0.42)", "aria-hidden": "true" }, svg);
  el("circle", { class: "glow", r: 1.2, fill: "url(#star-glow)" }, topper);
  el("path", { class: "cross-star", d: CROSS_STAR }, topper);

  clueEls = [];
  const clueLayer = el("g", { role: "row", "aria-label": "Line clues" }, svg);
  puzzle.clues.forEach((value, band) => {
    if (value === null) { clueEls.push(null); return; }
    const { x, y, dir: [dx, dy] } = clueSpot(band);
    const g = el("g", { class: "clue", role: "button", tabindex: 0, "data-band": band }, clueLayer);
    // A little arrowhead pointing into the band, and a ball with a cap like an ornament.
    const tip = [x + dx * 0.08, y + dy * 0.08];
    const base = [x + dx * 0.26, y + dy * 0.26];
    const side = [-dy * 0.09, dx * 0.09];
    el("polygon", { class: "pointer", points: [tip, [base[0] + side[0], base[1] + side[1]], [base[0] - side[0], base[1] - side[1]]].map(p => p.map(fmt).join(",")).join(" ") }, g);
    el("rect", { class: "cap", x: fmt(x + dx * 0.5 - 0.06), y: fmt(y + dy * 0.5 - 0.32), width: 0.12, height: 0.09, rx: 0.02 }, g);
    el("circle", { cx: fmt(x + dx * 0.5), cy: fmt(y + dy * 0.5), r: 0.25 }, g);
    el("circle", { class: "shine", cx: fmt(x + dx * 0.5 - 0.165), cy: fmt(y + dy * 0.5 - 0.12), r: 0.032 }, g);
    const text = el("text", { x: fmt(x + dx * 0.5), y: fmt(y + dy * 0.5 + 0.01) }, g);
    text.textContent = value;
    const kind = band < k ? "row" : band < 2 * k ? "line slanting up to the right" : "line slanting down to the right";
    clueEls.push({ g, label: `${value} ${value === 1 ? "star" : "stars"} in this ${kind}` });
  });
}

function showLane(band) {
  lane.classList.toggle("on", band !== null);
  clueEls.forEach(c => c && c.g.classList.toggle("on", Number(c.g.dataset.band) === band));
  if (band === null) return;
  lane.setAttribute("d", board.bands[band].map(cell => {
    const pts = board.cells[cell].points.map(point);
    return `M${pts.map(p => p.map(fmt).join(" ")).join("L")}Z`;
  }).join(""));
}

function inspect() {
  const stars = marks.flatMap((m, cell) => (m === "star" ? [cell] : []));
  const auto = new Set();
  const conflicts = new Set();
  const broken = new Set();
  const byRegion = new Map();
  for (const cell of stars) {
    const color = puzzle.regions[cell];
    if (byRegion.has(color)) {
      conflicts.add(cell).add(byRegion.get(color));
      broken.add("region");
    } else byRegion.set(color, cell);
    for (const other of board.near[cell]) {
      auto.add(other);
      if (marks[other] === "star") {
        conflicts.add(cell);
        broken.add("touch");
      }
    }
  }
  const counts = puzzle.clues.map(() => 0);
  for (const cell of stars) for (const band of board.cells[cell].bands) counts[band]++;
  const over = new Set();
  puzzle.clues.forEach((value, band) => { if (value !== null && counts[band] > value) over.add(band); });
  const cluesMet = puzzle.clues.every((value, band) => value === null || counts[band] === value);
  return { stars, auto, conflicts, broken, counts, over, cluesMet };
}

function render(check = false) {
  const { stars, auto, conflicts, broken, counts, over, cluesMet } = inspect();
  const icons = { star: "★", empty: "×", auto: "·", blank: "" };
  const words = { star: "star", empty: "marked empty", auto: "next to a star", blank: "unmarked" };
  const regionCount = LEVELS[level].stars;
  const win = stars.length === regionCount && !conflicts.size && cluesMet;
  tiles.forEach((tile, cell) => {
    const state = marks[cell] === "blank" && auto.has(cell) ? "auto" : marks[cell];
    const conflict = (check || state === "star") && conflicts.has(cell);
    tile.g.dataset.state = state;
    tile.g.dataset.conflict = String(conflict);
    tile.symbol.textContent = icons[state];
    tile.g.setAttribute("aria-label", `${tile.label}, ${words[state]}${conflict ? ", conflict" : ""}`);
  });
  clueEls.forEach((clue, band) => {
    if (!clue) return;
    const value = puzzle.clues[band];
    clue.g.dataset.state = counts[band] > value ? "over" : value && counts[band] === value ? "done" : "";
    clue.g.setAttribute("aria-label", `${clue.label}, ${counts[band]} lit so far`);
  });
  progress.textContent = `${stars.length} / ${regionCount} stars`;
  svg.classList.toggle("show-ids", showIds.checked);
  svg.classList.toggle("won", win);
  undoButton.disabled = history.length === 0;
  if (win) {
    message("Every star is lit. Merry Christmas! 🎄", "win");
    Hunt.win();
  } else if (check) {
    const problems = [];
    if (broken.has("region")) problems.push("A color region has more than one star.");
    if (broken.has("touch")) problems.push("Some stars are touching.");
    if (over.size) problems.push("A line has more stars than its number says.");
    if (problems.length) message(problems.join(" "), "error");
    else if (stars.length === regionCount) message("Every region has a star, but a number isn’t matched yet.", "error");
    else {
      const left = regionCount - stars.length;
      message(`No mistakes so far. Light ${left} more ${left === 1 ? "star" : "stars"}.`);
    }
  } else {
    message("Tap a triangle to cross it out. Press and hold (or right-click) to light a star.");
  }
}

function start(nextLevel, saved = null) {
  level = nextLevel;
  levelSelect.value = level;
  const cfg = LEVELS[level];
  board = StarPuzzle.makeBoard(cfg.k);
  puzzle = saved
    ? { regions: saved.regions, clues: saved.clues }
    : StarPuzzle.makePuzzle(cfg.k, cfg.stars, cfg.keep, cfg.depth);
  marks = saved ? saved.marks : Array(cfg.k * cfg.k).fill("blank");
  history = [];
  activeCell = 0;
  pinnedBand = null;
  buildBoard();
  render();
  saveGame();
}

// Making the bigger puzzles takes a moment, so show a message first.
function newPuzzle(nextLevel) {
  message("Making a puzzle…");
  setTimeout(() => start(nextLevel), 20);
}

function edit(cell, action) {
  const previous = marks[cell];
  history.push({ cell, previous });
  marks[cell] = previous === action ? "blank" : action;
  render();
  saveGame();
}

function selectCell(cell, focus = false) {
  tiles[activeCell].g.setAttribute("tabindex", -1);
  activeCell = cell;
  tiles[cell].g.setAttribute("tabindex", 0);
  if (focus) tiles[cell].g.focus();
}

// Tap = cross out. Press and hold (touch or mouse) or right-click = star.
let press = null;          // { tile, x, y, timer } while a finger or mouse button is down
let lastLongPress = 0;
function endPress() {
  if (!press) return;
  clearTimeout(press.timer);
  press.tile.classList.remove("pressing");
  press = null;
}
svg.addEventListener("pointerdown", event => {
  const tile = event.target.closest(".tile");
  if (!tile || (event.pointerType === "mouse" && event.button !== 0)) return;
  endPress();
  tile.classList.add("pressing");
  press = {
    tile, x: event.clientX, y: event.clientY,
    timer: setTimeout(() => {
      const cell = Number(tile.dataset.cell);
      lastLongPress = Date.now();
      endPress();
      selectCell(cell);
      edit(cell, "star");
      navigator.vibrate?.(15);
    }, LONG_PRESS)
  };
});
svg.addEventListener("pointermove", event => {
  if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 12) endPress();
});
for (const type of ["pointerup", "pointercancel", "pointerleave"]) svg.addEventListener(type, endPress);
svg.addEventListener("contextmenu", event => {
  const tile = event.target.closest(".tile");
  if (!tile) return;
  event.preventDefault();                                     // also stops the long-press menu on touch
  if (Date.now() - lastLongPress < 900) return;               // the long press already lit a star
  const cell = Number(tile.dataset.cell);
  selectCell(cell);
  edit(cell, "star");
});
svg.addEventListener("click", event => {
  const tile = event.target.closest(".tile");
  if (tile) {
    if (Date.now() - lastLongPress < 600) return;             // the click that ends a long press
    const cell = Number(tile.dataset.cell);
    selectCell(cell);
    edit(cell, "empty");
    return;
  }
  const clue = event.target.closest(".clue");
  if (clue) {
    const band = Number(clue.dataset.band);
    pinnedBand = pinnedBand === band ? null : band;
    showLane(pinnedBand);
  }
});
svg.addEventListener("pointerover", event => {
  const clue = event.target.closest(".clue");
  if (clue && event.pointerType === "mouse") showLane(Number(clue.dataset.band));
});
svg.addEventListener("pointerout", event => {
  if (event.target.closest(".clue")) showLane(pinnedBand);
});
svg.addEventListener("keydown", event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const clue = event.target.closest(".clue");
  if (clue && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    clue.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    return;
  }
  const tile = event.target.closest(".tile");
  if (!tile) return;
  const cell = Number(tile.dataset.cell);
  const { r, j } = board.cells[cell];
  const k = board.k;
  let target = null;
  // Up and down keep roughly the same left-right position.
  if (event.key === "ArrowLeft" && j > 0) target = [r, j - 1];
  else if (event.key === "ArrowRight" && j < 2 * r) target = [r, j + 1];
  else if (event.key === "ArrowUp" && r > 0) target = [r - 1, Math.max(0, Math.min(2 * r - 2, j - 1))];
  else if (event.key === "ArrowDown" && r < k - 1) target = [r + 1, j + 1];
  if (event.key.startsWith("Arrow")) {
    event.preventDefault();
    if (target) selectCell(target[0] * target[0] + target[1], true);
  } else if ((event.key === " " || event.key === "Enter") && !event.repeat) {
    event.preventDefault();
    edit(cell, "empty");
  } else if (event.key.toLowerCase() === "x" && !event.repeat) {
    event.preventDefault();
    edit(cell, "empty");
  } else if ((event.key.toLowerCase() === "s" || event.key.toLowerCase() === "f") && !event.repeat) {
    event.preventDefault();
    edit(cell, "star");
  }
});

undoButton.addEventListener("click", () => {
  const last = history.pop();
  if (!last) return;
  marks[last.cell] = last.previous;
  render();
  if (undoButton.disabled) tiles[activeCell].g.focus();
  saveGame();
});
document.querySelector("#check").addEventListener("click", () => render(true));
document.querySelector("#new-board").addEventListener("click", () => newPuzzle(level));
levelSelect.addEventListener("change", () => newPuzzle(levelSelect.value));
showIds.addEventListener("change", () => {
  svg.classList.toggle("show-ids", showIds.checked);
  saveGame();
});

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
  showIds.checked = Boolean(saved?.showIds);
  if (saved) start(saved.level, saved);
  else newPuzzle(preferred);
});
