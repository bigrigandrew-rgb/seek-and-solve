"use strict";

const LEVELS = {
  beginner: { label: "Beginner", size: 5 },
  intermediate: { label: "Intermediate", size: 7 },
  expert: { label: "Expert", size: 9 }
};
const START = 0;
const DIRECTIONS = [
  { name: "up", label: "North ↑", dx: 0, dy: -1, opposite: "down", key: "ArrowUp" },
  { name: "right", label: "East →", dx: 1, dy: 0, opposite: "left", key: "ArrowRight" },
  { name: "down", label: "South ↓", dx: 0, dy: 1, opposite: "up", key: "ArrowDown" },
  { name: "left", label: "West ←", dx: -1, dy: 0, opposite: "right", key: "ArrowLeft" }
];
const QUESTIONS = {
  beginner: [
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
  ],
  intermediate: [
  { text: "Who interpreted dreams in prison and later in Pharaoh's palace?", answers: ["Moses", "Joseph", "Samuel", "Elijah"], correct: "Joseph" },
  { text: "What did God ask Abraham to sacrifice?", answers: ["Isaac", "Lot", "Jacob", "Isaac's brother"], correct: "Isaac" },
  { text: "Who was the first king of Israel?", answers: ["David", "Solomon", "Saul", "Samuel"], correct: "Saul" },
  { text: "Where did Moses receive the Ten Commandments?", answers: ["Mount Sinai", "Mount Carmel", "Mount Zion", "Mount Olivet"], correct: "Mount Sinai" },
  { text: "Who was Jesus' cousin who prepared the way for him?", answers: ["John the Baptist", "Andrew", "James", "Philip"], correct: "John the Baptist" },
  { text: "Which apostle was a tax collector before following Jesus?", answers: ["Matthew", "Peter", "Bartholomew", "Thomas"], correct: "Matthew" },
  { text: "Who was thrown into the furnace by King Nebuchadnezzar?", answers: ["Daniel and Ezekiel", "Shadrach, Meshach and Abednego", "Peter and James", "Joshua and Caleb"], correct: "Shadrach, Meshach and Abednego" },
  { text: "What did Ruth gather in the fields of Boaz?", answers: ["Grapes", "Wheat stalks", "Olive branches", "Sheaves of barley"], correct: "Sheaves of barley" },
  { text: "Which judge defeated the Midianites with only 300 men?", answers: ["Samson", "Gideon", "Deborah", "Jephthah"], correct: "Gideon" },
  { text: "In what town did Mary and Martha live?", answers: ["Bethany", "Jericho", "Emmaus", "Joppa"], correct: "Bethany" },
  { text: "Which Gospel writer was also a physician?", answers: ["Luke", "Mark", "Matthew", "John"], correct: "Luke" },
  { text: "What did Jesus walk on during a storm?", answers: ["The shore", "The water", "A boat", "The sand"], correct: "The water" }
  ],
  expert: [
  { text: "Which prophet confronted King Ahab and Queen Jezebel on Mount Carmel?", answers: ["Elijah", "Elisha", "Amos", "Micah"], correct: "Elijah" },
  { text: "Who succeeded Moses as leader of Israel?", answers: ["Aaron", "Joshua", "Caleb", "Eleazar"], correct: "Joshua" },
  { text: "Which king wrote many of the Proverbs?", answers: ["David", "Solomon", "Josiah", "Hezekiah"], correct: "Solomon" },
  { text: "What was the name of Jacob's firstborn son?", answers: ["Reuben", "Simeon", "Levi", "Judah"], correct: "Reuben" },
  { text: "Who was the Roman governor who sentenced Jesus to be crucified?", answers: ["Herod", "Pontius Pilate", "Felix", "Nero"], correct: "Pontius Pilate" },
  { text: "In which Old Testament book does the name of God never appear?", answers: ["Esther", "Job", "Ruth", "Jonah"], correct: "Esther" },
  { text: "Which prophet saw a valley of dry bones come to life?", answers: ["Jeremiah", "Isaiah", "Ezekiel", "Daniel"], correct: "Ezekiel" },
  { text: "Who restored Peter and told him to feed Jesus' sheep?", answers: ["John", "The angel Gabriel", "Jesus", "James"], correct: "Jesus" },
  { text: "In Acts, which city is called the birthplace of the believers being called Christians?", answers: ["Jerusalem", "Antioch", "Corinth", "Rome"], correct: "Antioch" },
  { text: "Which judge made a vow that led to the sacrifice of his daughter?", answers: ["Gideon", "Samson", "Jephthah", "Barak"], correct: "Jephthah" },
  { text: "Who was King Hezekiah's prophet and adviser?", answers: ["Isaiah", "Jeremiah", "Nahum", "Hosea"], correct: "Isaiah" },
  { text: "Which disciple was a Canaanite known as Simon the Zealot?", answers: ["Simon Peter", "Simon the Zealot", "Andrew", "Judas Iscariot"], correct: "Simon the Zealot" }
  ]
};

const board = document.getElementById("board");
const questionEl = document.getElementById("question");
const answersEl = document.getElementById("answers");
const directionsEl = document.getElementById("directions");
const statusEl = document.getElementById("status");
const stepsEl = document.getElementById("steps");
const levelSelect = document.getElementById("level");
const cells = [];

let maze;
let size = LEVELS.intermediate.size;
let finish = size * size - 1;
let level = "intermediate";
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

function buildBoard() {
  board.replaceChildren();
  cells.length = 0;
  board.style.setProperty("--maze-size", size);
  board.setAttribute("aria-label", `${LEVELS[level].label} hedge maze with a shepherd and a lost lamb`);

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
  if (questionIndex >= questionOrder.length) {
    questionOrder = shuffle(QUESTIONS[level]);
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
    const x = position % size;
    const y = Math.floor(position / size);
    const nextX = x + direction.dx;
    const nextY = y + direction.dy;
    const canMove = phase === "move" && !finished && maze[position].has(direction.name) &&
      nextX >= 0 && nextX < size && nextY >= 0 && nextY < size;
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

  position += direction.dy * size + direction.dx;
  steps++;
  stepsEl.textContent = `👣 ${steps} ${steps === 1 ? "step" : "steps"}`;
  drawActors();

  if (position === finish) {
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
  level = levelSelect.value;
  size = LEVELS[level].size;
  finish = size * size - 1;
  maze = makeMaze();
  position = START;
  steps = 0;
  finished = false;
  questionOrder = shuffle(QUESTIONS[level]);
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
levelSelect.addEventListener("change", startNewMaze);

Hunt.start(station => {
  if (Hunt.embedded) {
    let preferred = Hunt.option(station, "level", "intermediate").toLowerCase();
    if (!Object.hasOwn(LEVELS, preferred)) preferred = "intermediate";
    levelSelect.value = preferred;
    levelSelect.disabled = true;
  }
  startNewMaze();
});
