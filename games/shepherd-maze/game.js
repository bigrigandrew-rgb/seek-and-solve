"use strict";

const SIZE = 7;
const START = 0;
const FINISH = SIZE * SIZE - 1;
const DIRECTIONS = [
  { name: "up", label: "North ↑", dx: 0, dy: -1, opposite: "down", key: "ArrowUp" },
  { name: "right", label: "East →", dx: 1, dy: 0, opposite: "left", key: "ArrowRight" },
  { name: "down", label: "South ↓", dx: 0, dy: 1, opposite: "up", key: "ArrowDown" },
  { name: "left", label: "West ←", dx: -1, dy: 0, opposite: "right", key: "ArrowLeft" }
];
const QUESTIONS = [
  { text: "Who built a big ark to save his family and the animals?", answers: ["Noah", "Moses", "David", "Peter"], correct: "Noah" },
  { text: "In which town was Jesus born?", answers: ["Jerusalem", "Bethlehem", "Nazareth", "Jericho"], correct: "Bethlehem" },
  { text: "Who led the Israelites out of Egypt?", answers: ["Joshua", "Daniel", "Moses", "Joseph"], correct: "Moses" },
  { text: "What did David use to defeat Goliath?", answers: ["A sling and a stone", "A trumpet", "A net", "A wooden staff"], correct: "A sling and a stone" },
  { text: "Who was thrown into a den of lions?", answers: ["Jonah", "Daniel", "Noah", "Andrew"], correct: "Daniel" },
  { text: "Which prophet was swallowed by a great fish?", answers: ["Elijah", "Isaiah", "Jonah", "Samuel"], correct: "Jonah" },
  { text: "What food did Jesus use to feed five thousand people?", answers: ["Manna and water", "Five loaves and two fish", "Bread and grapes", "Seven loaves and a few fish"], correct: "Five loaves and two fish" },
  { text: "What is the first book of the Bible?", answers: ["Exodus", "Psalms", "Matthew", "Genesis"], correct: "Genesis" },
  { text: "Who baptized Jesus?", answers: ["John the Baptist", "Peter", "Paul", "Martha"], correct: "John the Baptist" },
  { text: "What was the name of Jesus' mother?", answers: ["Elizabeth", "Mary", "Sarah", "Ruth"], correct: "Mary" },
  { text: "Which disciple said three times that he did not know Jesus?", answers: ["Thomas", "John", "Peter", "Philip"], correct: "Peter" },
  { text: "What sea did the Israelites cross when they left Egypt?", answers: ["Dead Sea", "Sea of Galilee", "Mediterranean Sea", "Red Sea"], correct: "Red Sea" }
];

const board = document.getElementById("board");
const questionEl = document.getElementById("question");
const answersEl = document.getElementById("answers");
const directionsEl = document.getElementById("directions");
const statusEl = document.getElementById("status");
const stepsEl = document.getElementById("steps");
const cells = [];

let maze;
let position;
let steps;
let questionOrder;
let questionIndex;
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

function makeMaze() {
  const passages = Array.from({ length: SIZE * SIZE }, () => new Set());
  const visited = new Set([START]);
  const stack = [START];

  while (stack.length) {
    const current = stack[stack.length - 1];
    const x = current % SIZE;
    const y = Math.floor(current / SIZE);
    const options = DIRECTIONS.filter(direction => {
      const nextX = x + direction.dx;
      const nextY = y + direction.dy;
      const next = nextY * SIZE + nextX;
      return nextX >= 0 && nextX < SIZE && nextY >= 0 && nextY < SIZE && !visited.has(next);
    });

    if (!options.length) {
      stack.pop();
      continue;
    }

    const direction = options[Math.floor(Math.random() * options.length)];
    const next = (y + direction.dy) * SIZE + x + direction.dx;
    passages[current].add(direction.name);
    passages[next].add(direction.opposite);
    visited.add(next);
    stack.push(next);
  }

  return passages;
}

function buildBoard() {
  board.replaceChildren();
  cells.length = 0;

  for (let i = 0; i < SIZE * SIZE; i++) {
    const cell = document.createElement("div");
    const x = i % SIZE;
    const y = Math.floor(i / SIZE);
    cell.className = `maze-cell${(x + y) % 2 ? " alt" : ""}${i === FINISH ? " destination" : ""}`;
    cell.setAttribute("aria-hidden", "true");
    board.append(cell);
    cells.push(cell);
  }

  for (let i = 0; i < SIZE * SIZE; i++) {
    const x = i % SIZE;
    const y = Math.floor(i / SIZE);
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
      const neighbor = (y + direction.dy) * SIZE + x + direction.dx;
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
  if (position === FINISH) {
    actor.innerHTML = '<span class="shepherd">🧑‍🌾</span><span class="lamb">🐑</span>';
  } else {
    actor.innerHTML = '<span class="shepherd">🧑‍🌾</span>';
  }
  cells[position].append(actor);

  if (position !== FINISH) {
    const lamb = document.createElement("span");
    lamb.className = "actor";
    lamb.innerHTML = '<span class="lamb">🐑</span>';
    cells[FINISH].append(lamb);
  }
}

function setStatus(message, kind = "") {
  statusEl.textContent = message;
  statusEl.dataset.message = kind;
}

function getQuestion() {
  if (questionIndex >= questionOrder.length) {
    questionOrder = shuffle(QUESTIONS);
    questionIndex = 0;
  }
  return questionOrder[questionIndex++];
}

function showQuestion() {
  phase = "answer";
  const question = getQuestion();
  questionEl.textContent = question.text;
  answersEl.replaceChildren();

  for (const answer of shuffle(question.answers)) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = answer;
    button.addEventListener("click", () => checkAnswer(button, answer === question.correct));
    answersEl.append(button);
  }

  renderDirections();
}

function checkAnswer(button, correct) {
  if (phase !== "answer" || finished) {
    return;
  }

  if (!correct) {
    button.classList.add("wrong");
    setStatus("Not quite. Try another answer!", "error");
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

function renderDirections() {
  directionsEl.replaceChildren();
  for (const direction of DIRECTIONS) {
    const button = document.createElement("button");
    const x = position % SIZE;
    const y = Math.floor(position / SIZE);
    const nextX = x + direction.dx;
    const nextY = y + direction.dy;
    const canMove = phase === "move" && !finished && maze[position].has(direction.name) &&
      nextX >= 0 && nextX < SIZE && nextY >= 0 && nextY < SIZE;
    button.type = "button";
    button.textContent = direction.label;
    button.setAttribute("aria-label", `Move ${direction.name}`);
    button.disabled = !canMove;
    button.addEventListener("click", () => move(direction));
    directionsEl.append(button);
  }
}

function move(direction) {
  if (phase !== "move" || finished || !maze[position].has(direction.name)) {
    return;
  }

  position += direction.dy * SIZE + direction.dx;
  steps++;
  stepsEl.textContent = `👣 ${steps} ${steps === 1 ? "step" : "steps"}`;
  drawActors();

  if (position === FINISH) {
    finished = true;
    phase = "done";
    questionEl.textContent = "The shepherd found his lamb!";
    answersEl.replaceChildren();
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
  maze = makeMaze();
  position = START;
  steps = 0;
  finished = false;
  questionOrder = shuffle(QUESTIONS);
  questionIndex = 0;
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
Hunt.start(() => startNewMaze());
