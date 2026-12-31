"use strict";

const START = 0;
// path: how many steps the shortest route to the lamb takes.
const LEVELS = {
  beginner: { size: 6, path: [12, 16], pool: "easy" },
  intermediate: { size: 7, path: [18, 22], pool: "medium" },
  advanced: { size: 8, path: [24, 30], pool: "hard" },
  // As long as advanced: these questions take real searching, so a bigger maze would drag.
  expert: { size: 8, path: [24, 30], pool: "expert", clues: true }
};
const DIRECTIONS = [
  { name: "up", dx: 0, dy: -1, opposite: "down", key: "ArrowUp" },
  { name: "right", dx: 1, dy: 0, opposite: "left", key: "ArrowRight" },
  { name: "down", dx: 0, dy: 1, opposite: "up", key: "ArrowDown" },
  { name: "left", dx: -1, dy: 0, opposite: "right", key: "ArrowLeft" }
];
const board = document.getElementById("board");
const questionEl = document.getElementById("question");
const answersEl = document.getElementById("answers");
const hintEl = document.getElementById("hint");
const directionsEl = document.getElementById("directions");
const statusEl = document.getElementById("status");
const stepsEl = document.getElementById("steps");
const levelSelect = document.getElementById("level");
const cells = [];
// Kept between mazes, so questions don't repeat until the level's whole pool has been asked.
const queues = {};

let size;
let finish;
let maze;
let position;
let trail; // places walked from, newest last, so a penalty can retrace them
let misses; // wrong answers to the current question
let hint; // what the Hint button shows for the current question
let steps;
let phase;
let finished;

function shuffle(items) {
  const shuffled = items.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function carveMaze() {
  const passages = Array.from({ length: size * size }, () => new Set());
  const visited = new Set([START]);
  const stack = [START];

  while (stack.length) {
    const current = stack[stack.length - 1];
    const x = current % size;
    const y = Math.floor(current / size);
    const options = DIRECTIONS.filter(direction => {
      const nextX = x + direction.dx;
      const nextY = y + direction.dy;
      const next = nextY * size + nextX;
      return nextX >= 0 && nextX < size && nextY >= 0 && nextY < size && !visited.has(next);
    });

    if (!options.length) {
      stack.pop();
      continue;
    }

    const direction = options[Math.floor(Math.random() * options.length)];
    const next = (y + direction.dy) * size + x + direction.dx;
    passages[current].add(direction.name);
    passages[next].add(direction.opposite);
    visited.add(next);
    stack.push(next);
  }

  return passages;
}

function pathLength(passages) {
  const distance = new Map([[START, 0]]);
  for (const current of distance.keys()) {
    for (const direction of DIRECTIONS) {
      const next = current + direction.dy * size + direction.dx;
      if (passages[current].has(direction.name) && !distance.has(next)) {
        distance.set(next, distance.get(current) + 1);
      }
    }
  }
  return distance.get(finish);
}

// Carve mazes until one has a route of the right length for the level (this takes a few tries).
function makeMaze([shortest, longest]) {
  let passages;
  let length;
  do {
    passages = carveMaze();
    length = pathLength(passages);
  } while (length < shortest || length > longest);
  return passages;
}

function buildBoard() {
  board.replaceChildren();
  cells.length = 0;
  board.style.setProperty("--size", size);

  for (let i = 0; i < size * size; i++) {
    const cell = document.createElement("div");
    const x = i % size;
    const y = Math.floor(i / size);
    cell.className = `maze-cell${(x + y) % 2 ? " alt" : ""}${i === finish ? " destination" : ""}`;
    cell.setAttribute("aria-hidden", "true");
    board.append(cell);
    cells.push(cell);
  }

  for (let i = 0; i < size * size; i++) {
    const x = i % size;
    const y = Math.floor(i / size);
    const cell = cells[i];
    for (const direction of DIRECTIONS) {
      if (!maze[i].has(direction.name)) {
        continue;
      }
      const side = direction.name === "up" ? "Top" : direction.name === "right" ? "Right" :
        direction.name === "down" ? "Bottom" : "Left";
      const oppositeSide = direction.opposite === "up" ? "Top" : direction.opposite === "right" ? "Right" :
        direction.opposite === "down" ? "Bottom" : "Left";
      cell.style[`border${side}Width`] = "0";
      const neighbor = (y + direction.dy) * size + x + direction.dx;
      cells[neighbor].style[`border${oppositeSide}Width`] = "0";
    }
  }

  drawActors();
}

function drawActors() {
  for (const cell of cells) {
    cell.replaceChildren();
  }

  const actor = document.createElement("span");
  actor.className = "actor";
  if (position === finish) {
    actor.innerHTML = '<span class="shepherd">🧑‍🌾</span><span class="lamb">🐑</span>';
  } else {
    actor.innerHTML = '<span class="shepherd">🧑‍🌾</span>';
  }
  cells[position].append(actor);

  if (position !== finish) {
    const lamb = document.createElement("span");
    lamb.className = "actor";
    lamb.innerHTML = '<span class="lamb">🐑</span>';
    cells[finish].append(lamb);
  }
}

function setStatus(message, kind = "") {
  statusEl.textContent = message;
  statusEl.dataset.message = kind;
}

function getQuestion() {
  const { pool, clues } = LEVELS[levelSelect.value];
  if (!queues[pool]?.length) {
    queues[pool] = shuffle(QUESTIONS[pool]);
  }
  const [text, correct, wrong1, wrong2, wrong3, reference] = queues[pool].pop();
  const wrong = [wrong1, wrong2, wrong3];
  const hint = clues ? `💡 ${reference}` : reference ? `📖 Look up ${reference}` : "📖 Check your Bible";
  return { text, correct, hint, answers: [correct, ...wrong] };
}

function showQuestion() {
  phase = "answer";
  misses = 0;
  const question = getQuestion();
  questionEl.textContent = question.text;
  hint = question.hint;
  hintEl.textContent = "💡 Hint";
  hintEl.hidden = false;
  answersEl.replaceChildren();

  for (const answer of shuffle(question.answers)) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = answer;
    button.addEventListener("click", () => checkAnswer(button, answer === question.correct, question.correct));
    answersEl.append(button);
  }

  renderDirections();
}

function checkAnswer(button, correct, rightAnswer) {
  if (phase !== "answer" || finished) {
    return;
  }

  if (!correct) {
    button.classList.add("wrong");
    button.disabled = true; // so the same wrong answer can't count twice
    misses++;
    // The first miss is free; every one after that sends the shepherd back a place.
    if (misses === 1) {
      setStatus("Not quite. Careful: another wrong answer moves you back!", "error");
    } else if (trail.length) {
      position = trail.pop();
      drawActors();
      setStatus("Wrong again. Back one place!", "error");
    } else {
      setStatus("Wrong again. You're at the start, so you can't go back any farther.", "error");
    }
    return;
  }

  // After two misses the question is no longer worth a step, or guessing would still pay.
  if (misses >= 2) {
    showQuestion();
    setStatus(`The answer was "${rightAnswer}". No step this time, so try a new question.`);
    answersEl.querySelector("button")?.focus();
    return;
  }

  phase = "move";
  button.classList.add("correct");
  for (const answer of answersEl.querySelectorAll("button")) {
    answer.disabled = true;
  }
  setStatus("That's right! Choose an open direction to take one step.");
  renderDirections();
  directionsEl.querySelector("button:not(:disabled)")?.focus();
}

function buildArrows() {
  for (const direction of DIRECTIONS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `arrow ${direction.name}`;
    button.dataset.direction = direction.name;
    button.setAttribute("aria-label", `Move ${direction.name}`);
    // One arrow drawing pointing up; style.css turns it for the other directions.
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 2 13h6v9h8v-9h6z"/></svg>';
    button.addEventListener("click", () => move(direction));
    directionsEl.append(button);
  }
}

function renderDirections() {
  for (const direction of DIRECTIONS) {
    directionsEl.querySelector(`[data-direction="${direction.name}"]`).disabled =
      phase !== "move" || finished || !maze[position].has(direction.name);
  }
}

function move(direction) {
  if (phase !== "move" || finished || !maze[position].has(direction.name)) {
    return;
  }

  trail.push(position);
  position += direction.dy * size + direction.dx;
  steps++;
  stepsEl.textContent = `👣 ${steps} ${steps === 1 ? "step" : "steps"}`;
  drawActors();

  if (position === finish) {
    finished = true;
    phase = "done";
    questionEl.textContent = "The shepherd found his lamb!";
    answersEl.replaceChildren();
    hintEl.hidden = true;
    renderDirections();
    setStatus(`Wonderful! You brought the lamb home in ${steps} ${steps === 1 ? "step" : "steps"}!`, "win");
    Hunt.win();
    return;
  }

  showQuestion();
  setStatus("One step closer! Answer the next question.");
  answersEl.querySelector("button")?.focus();
}

function startNewMaze() {
  const level = LEVELS[levelSelect.value];
  size = level.size;
  finish = size * size - 1;
  maze = makeMaze(level.path);
  position = START;
  trail = [];
  steps = 0;
  finished = false;
  stepsEl.textContent = "👣 0 steps";
  buildBoard();
  showQuestion();
  setStatus("Answer a Bible question to take your first step.");
}

document.addEventListener("keydown", event => {
  if (phase !== "move" || finished) {
    return;
  }
  const direction = DIRECTIONS.find(item => item.key === event.key);
  if (direction && maze[position].has(direction.name)) {
    event.preventDefault();
    move(direction);
  }
});

document.getElementById("new-maze").addEventListener("click", startNewMaze);
levelSelect.addEventListener("change", startNewMaze);
hintEl.addEventListener("click", () => { hintEl.textContent = hint; });
buildArrows();
Hunt.start(station => {
  if (station) {
    // In a hunt every team plays the same level, set by the hunt file.
    const level = String(Hunt.option(station, "level", "beginner")).toLowerCase();
    levelSelect.value = Object.hasOwn(LEVELS, level) ? level : "beginner";
    levelSelect.disabled = true;
  }
  startNewMaze();
});
