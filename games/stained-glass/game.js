"use strict";
// Stained Glass: the page. The picture is in window.js, the puzzle logic in puzzle.js.

const LEVELS = {
  easy: { label: "Easy", depth: 0, tries: 1, extra: 10 },
  medium: { label: "Medium", depth: 0, tries: 6 },
  hard: { label: "Hard", depth: 1, tries: 40 }
};
// The four glass colors. Each has its own shape, so color isn't the only clue.
const COLORS = [
  { name: "Ruby", hex: "#c62f45", shape: "M-1,0A1,1 0 1 0 1,0A1,1 0 1 0 -1,0Z" },
  { name: "Sapphire", hex: "#2a62c4", shape: "M0,-1.15L1.1,.8H-1.1Z" },
  { name: "Emerald", hex: "#23875a", shape: "M-.9,-.9H.9V.9H-.9Z" },
  { name: "Gold", hex: "#dd9b0e", shape: "M0,-1.3L.34,-.34L1.3,0L.34,.34L0,1.3L-.34,.34L-1.3,0L-.34,-.34Z" }
];
const PANES = GlassWindow.panes;
const near = PANES.map(p => p.near);
const SVG = "http://www.w3.org/2000/svg";

const svg = document.querySelector("#board");
const levelSelect = document.querySelector("#level");
const palette = document.querySelector("#palette");
const progress = document.querySelector("#progress");
const status = document.querySelector("#status");
const undoButton = document.querySelector("#undo");
const restartButton = document.querySelector("#restart");

let storageKey = "stained-glass-v1";
let level, givens, solution, colors, panes, marks, history = [];
let brush = 0, active = 0, focused = false, hinted = null;

function el(name, attrs = {}, parent = null) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (parent) parent.append(node);
  return node;
}

function message(text, kind = "") {
  status.textContent = text;
  status.dataset.message = kind;
}

function saveGame() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ level, givens, solution, colors }));
  } catch {
    // Play continues if the browser blocks local storage.
  }
}

function loadGame() {
  try {
    const game = JSON.parse(localStorage.getItem(storageKey));
    const ok = list => Array.isArray(list) && list.length === PANES.length &&
      list.every(c => Number.isInteger(c) && c >= -1 && c < 4);
    if (!game || !Object.hasOwn(LEVELS, game.level) || ![game.givens, game.solution, game.colors].every(ok) ||
        near.some((list, a) => game.solution[a] < 0 || list.some(b => game.solution[a] === game.solution[b]))) return null;
    return game;
  } catch {
    return null;
  }
}

function buildBoard() {
  svg.replaceChildren();
  svg.setAttribute("viewBox", "-3 -3 106 138");
  const defs = el("defs", {}, svg);
  const glow = el("radialGradient", { id: "glow", gradientUnits: "userSpaceOnUse", cx: 50, cy: 24, r: 95 }, defs);
  el("stop", { offset: "0%", "stop-color": "#fffbe0" }, glow);
  el("stop", { offset: "55%", "stop-color": "#fff2b0", "stop-opacity": ".55" }, glow);
  el("stop", { offset: "100%", "stop-color": "#fff2b0", "stop-opacity": "0" }, glow);
  el("path", { class: "stone", d: GlassWindow.outline }, svg);
  panes = PANES.map((pane, i) => {
    const g = el("g", { class: "pane", role: "button", tabindex: i === active ? 0 : -1, "data-pane": i }, svg);
    if (givens[i] >= 0) g.classList.add("given");
    const glass = el("path", { class: "glass", d: pane.d }, g);
    const size = Math.min(2.4, pane.room * 0.6);
    const [x, y] = pane.at;
    const ring = givens[i] >= 0 ? el("circle", { class: "ring", cx: x, cy: y, r: size * 1.55 }, g) : null;
    const symbol = el("path", { class: "symbol", transform: `translate(${x} ${y}) scale(${size * 0.85})` }, g);
    symbol.style.strokeWidth = 0.25 / (size * 0.85);
    return { g, glass, symbol, ring };
  });
  marks = el("g", { class: "marks", "aria-hidden": "true" }, svg);
  el("path", { class: "light", d: GlassWindow.outline, fill: "url(#glow)", "aria-hidden": "true" }, svg);
}

const clashes = () => colors.map((c, i) => c >= 0 && near[i].some(j => colors[j] === c));

function render() {
  const bad = clashes();
  const filled = colors.filter(c => c >= 0).length;
  const win = filled === PANES.length && !bad.includes(true);
  svg.classList.toggle("won", win);
  marks.replaceChildren();
  panes.forEach((pane, i) => {
    const color = colors[i] >= 0 ? COLORS[colors[i]] : null;
    pane.glass.style.fill = win ? PANES[i].color : color ? color.hex : "";
    pane.symbol.setAttribute("d", color ? color.shape : "");
    pane.g.setAttribute("aria-label", `Pane ${i + 1}, ${color ? color.name : "empty"}` +
      `${givens[i] >= 0 ? ", set by the glassmaker" : ""}${bad[i] ? ", matches a neighbor" : ""}`);
    if (bad[i]) el("path", { class: "clash", d: PANES[i].d }, marks);
  });
  if (hinted !== null && !win) el("path", { class: "hint", d: PANES[hinted].d }, marks);
  if (focused && !win) for (let n = 0; n < 2; n++) el("path", { class: "focus", d: PANES[active].d }, marks);
  progress.textContent = `${filled} / ${PANES.length} panes`;
  const started = colors.some((c, i) => c !== givens[i]);
  undoButton.disabled = history.length === 0;
  restartButton.disabled = !started;
  document.querySelector("#hint").disabled = win;
  if (win) {
    message("The window shines. Glory to God in the highest! ✨", "win");
    Hunt.win();
  } else if (bad.includes(true)) {
    message("Two panes that share a side have the same color.", "error");
  } else if (filled === PANES.length) {
    message("");
  } else {
    message("Pick a color, then tap panes. Touching panes must differ.");
  }
}

function setColor(pane, color) {
  history.push({ pane, previous: colors[pane] });
  colors[pane] = color;
  hinted = null;
  render();
  saveGame();
}

function paint(pane) {
  if (svg.classList.contains("won")) return;
  if (givens[pane] >= 0) {
    // Tapping a glassmaker's pane picks up its color.
    pickBrush(givens[pane]);
    return;
  }
  setColor(pane, colors[pane] === brush ? -1 : brush);
}

function pickBrush(color) {
  brush = color;
  [...palette.children].forEach((button, i) => {
    button.setAttribute("aria-checked", String(i === color));
    button.tabIndex = i === color ? 0 : -1;
  });
}

function select(pane, focus) {
  panes[active].g.setAttribute("tabindex", -1);
  active = pane;
  panes[pane].g.setAttribute("tabindex", 0);
  if (focus) panes[pane].g.focus();
}

// The closest pane in the direction of an arrow key.
function neighborToward(from, [dx, dy]) {
  const [x, y] = PANES[from].at;
  let best = from, bestScore = Infinity;
  PANES.forEach(({ at }, i) => {
    const along = (at[0] - x) * dx + (at[1] - y) * dy;
    const across = Math.abs((at[0] - x) * dy - (at[1] - y) * dx);
    if (i !== from && along > 1 && along + 2 * across < bestScore) { best = i; bestScore = along + 2 * across; }
  });
  return best;
}

function hint() {
  const wrong = colors.findIndex((c, i) => c >= 0 && c !== solution[i]);
  if (wrong >= 0) {
    hinted = wrong;
    render();
    message("This pane’s color won’t work out. Try another.", "error");
    return;
  }
  const masks = GlassPuzzle.options(near, colors);
  const empty = colors.flatMap((c, i) => (c < 0 ? [i] : []));
  const single = empty.find(i => GlassPuzzle.bits(masks[i]) === 1);
  if (single !== undefined) {
    hinted = single;
    render();
    message("Only one color still fits in the glowing pane.");
    return;
  }
  // Nothing is forced yet: point at a pane with few choices, and fill it if asked again.
  const pane = empty.sort((a, b) => GlassPuzzle.bits(masks[a]) - GlassPuzzle.bits(masks[b]))[0];
  if (hinted === pane) {
    setColor(pane, solution[pane]);
    return;
  }
  hinted = pane;
  render();
  message("Compare the glowing pane with its neighbors’ choices. Press Hint again to fill it.");
}

function start(nextLevel, saved = null) {
  level = nextLevel;
  levelSelect.value = level;
  const puzzle = saved || GlassPuzzle.makePuzzle(near, LEVELS[level]);
  ({ givens, solution } = puzzle);
  colors = saved ? saved.colors : givens.slice();
  history = [];
  hinted = null;
  active = givens.indexOf(-1);
  buildBoard();
  render();
  saveGame();
}

// Making a hard puzzle takes a moment, so show a message first.
function newPuzzle(nextLevel) {
  message("Cutting new glass…");
  setTimeout(() => start(nextLevel), 20);
}

for (const [id, { label }] of Object.entries(LEVELS)) levelSelect.append(new Option(label, id));
COLORS.forEach((color, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("role", "radio");
  button.setAttribute("aria-label", color.name);
  button.title = `${color.name} (${i + 1})`;
  button.style.background = color.hex;
  const icon = el("svg", { viewBox: "-1.6 -1.6 3.2 3.2", "aria-hidden": "true" }, button);
  el("path", { d: color.shape, fill: "#fff" }, icon);
  button.addEventListener("click", () => pickBrush(i));
  palette.append(button);
});
pickBrush(0);

svg.addEventListener("click", event => {
  const pane = event.target.closest(".pane");
  if (!pane) return;
  select(Number(pane.dataset.pane), false);
  paint(active);
});
svg.addEventListener("focusin", event => {
  focused = event.target.matches(":focus-visible");
  if (focused) render();
});
svg.addEventListener("focusout", () => {
  if (focused) { focused = false; render(); }
});
svg.addEventListener("keydown", event => {
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (arrows[event.key]) {
    event.preventDefault();
    focused = true;
    select(neighborToward(active, arrows[event.key]), true);
    render();
  } else if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
    event.preventDefault();
    paint(active);
  }
});
document.addEventListener("keydown", event => {
  if (!event.ctrlKey && !event.metaKey && !event.altKey && /^[1-4]$/.test(event.key)) pickBrush(event.key - 1);
});

undoButton.addEventListener("click", () => {
  const last = history.pop();
  if (!last) return;
  colors[last.pane] = last.previous;
  hinted = null;
  render();
  saveGame();
});
restartButton.addEventListener("click", () => {
  colors = givens.slice();
  history = [];
  hinted = null;
  render();
  saveGame();
});
document.querySelector("#hint").addEventListener("click", hint);
document.querySelector("#new-board").addEventListener("click", () => newPuzzle(level));
levelSelect.addEventListener("change", () => newPuzzle(levelSelect.value));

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
  if (saved) start(saved.level, saved);
  else newPuzzle(preferred);
});
