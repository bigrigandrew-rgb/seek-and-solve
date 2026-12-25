const animals = [
  { name: "Lion", emoji: "🦁" },
  { name: "Elephant", emoji: "🐘" },
  { name: "Giraffe", emoji: "🦒" },
  { name: "Zebra", emoji: "🦓" },
  { name: "Monkey", emoji: "🐒" },
  { name: "Tiger", emoji: "🐯" },
  { name: "Cheetah", emoji: "🐆" },
  { name: "Rhino", emoji: "🦏" },
  { name: "Hippo", emoji: "🦛" },
  { name: "Panda", emoji: "🐼" }
];

const board = document.getElementById("board");
const timeLabel = document.getElementById("time");
const movesLabel = document.getElementById("moves");
const restartButton = document.getElementById("restartButton");
const soundButton = document.getElementById("soundButton");
const winModal = document.getElementById("winModal");
const winSummary = document.getElementById("winSummary");
const playAgainButton = document.getElementById("playAgainButton");
const levelSelect = document.getElementById("level");
const levelPicker = document.getElementById("levelPicker");

let selectedCards = [];
let lockBoard = false;
let moves = 0;
let matches = 0;
let elapsed = 0;
let timerId = null;
let winTimeoutId = null;
let mismatchTimeoutId = null;
let soundOn = true;
let activeAnimals = animals.slice(0, 6);
let stationSetCount = null;
let cardsPerMatch = 3;

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function startTimer() {
  if (timerId) return;
  timerId = setInterval(() => {
    elapsed += 1;
    timeLabel.textContent = formatTime(elapsed);
  }, 1000);
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
}

function playTone(frequency, duration = 0.08) {
  if (!soundOn) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    oscillator.type = "sine";
    gain.gain.setValueAtTime(0.08, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  } catch (_) {
    // Audio is optional.
  }
}

function resetTurn() {
  selectedCards = [];
  lockBoard = false;
}

function handleCardClick(card) {
  if (lockBoard || selectedCards.includes(card) || card.classList.contains("matched")) return;
  startTimer();
  card.classList.add("flipped");
  playTone(420);
  selectedCards.push(card);

  if (selectedCards.length < cardsPerMatch) return;

  moves += 1;
  movesLabel.textContent = moves;
  const animalName = selectedCards[0].dataset.animal;
  const isMatch = selectedCards.every(selected => selected.dataset.animal === animalName);

  if (isMatch) {
    selectedCards.forEach(selected => {
      selected.classList.add("matched");
      selected.setAttribute("aria-label", `${selected.dataset.animal}, matched`);
    });
    matches += 1;
    playTone(660, 0.14);
    resetTurn();
    if (matches === activeAnimals.length) finishGame();
  } else {
    lockBoard = true;
    playTone(180, 0.12);
    mismatchTimeoutId = setTimeout(() => {
      selectedCards.forEach(selected => selected.classList.remove("flipped"));
      resetTurn();
      mismatchTimeoutId = null;
    }, 750);
  }
}

function finishGame() {
  stopTimer();
  winTimeoutId = setTimeout(() => {
    const levelName = levelSelect.options[levelSelect.selectedIndex].text;
    const matchName = cardsPerMatch === 2 ? "pairs" : "sets of three";
    winSummary.textContent = `${levelName}: You found all ${activeAnimals.length} ${matchName} in ${moves} moves and ${formatTime(elapsed)}!`;
    winModal.hidden = false;
    playTone(880, 0.2);
    Hunt.win();
    winTimeoutId = null;
  }, 450);
}

function createCard(animal) {
  const card = document.createElement("button");
  card.className = "card";
  card.type = "button";
  card.dataset.animal = animal.name;
  card.setAttribute("aria-label", `Hidden animal card`);
  card.innerHTML = `
    <span class="card-face card-back" aria-hidden="true"></span>
    <span class="card-face card-front" aria-label="${animal.name}" role="img">${animal.emoji}</span>
  `;
  card.addEventListener("click", () => handleCardClick(card));
  return card;
}

function startGame() {
  stopTimer();
  if (winTimeoutId) {
    clearTimeout(winTimeoutId);
    winTimeoutId = null;
  }
  if (mismatchTimeoutId) {
    clearTimeout(mismatchTimeoutId);
    mismatchTimeoutId = null;
  }
  resetTurn();
  moves = 0;
  matches = 0;
  elapsed = 0;
  movesLabel.textContent = "0";
  timeLabel.textContent = "0:00";
  winModal.hidden = true;
  board.replaceChildren();

  if (stationSetCount !== null) {
    activeAnimals = animals.slice(0, stationSetCount);
  } else {
    activeAnimals = levelSelect.value === "expert" ? animals.slice() : animals.slice(0, 6);
  }
  cardsPerMatch = levelSelect.value === "beginner" ? 2 : 3;
  board.classList.toggle("expert-board", levelSelect.value === "expert");
  const deck = shuffle(activeAnimals.flatMap(animal =>
    Array.from({ length: cardsPerMatch }, () => ({ ...animal }))
  ));
  deck.forEach(animal => board.appendChild(createCard(animal)));
}

levelSelect.addEventListener("change", () => {
  stationSetCount = null;
  startGame();
});
restartButton.addEventListener("click", startGame);
playAgainButton.addEventListener("click", startGame);
soundButton.addEventListener("click", () => {
  soundOn = !soundOn;
  soundButton.textContent = soundOn ? "🔊" : "🔇";
  soundButton.setAttribute("aria-label", soundOn ? "Mute sound" : "Turn on sound");
  if (soundOn) playTone(520);
});

Hunt.start(station => {
  if (station) {
    levelPicker.hidden = true;
    const requestedLevel = String(Hunt.option(station, "level", "")).toLowerCase();
    const requestedSets = Number(Hunt.option(station, "sets", 0));
    if (requestedSets >= 1 && requestedSets <= animals.length) {
      stationSetCount = requestedSets;
      levelSelect.value = requestedLevel === "beginner" ? "beginner" : requestedSets > 6 ? "expert" : "standard";
    } else if (requestedLevel === "beginner") {
      levelSelect.value = "beginner";
    } else if (requestedLevel === "expert" || requestedSets > 6) {
      levelSelect.value = "expert";
    } else if (requestedLevel === "standard" || requestedSets === 6) {
      levelSelect.value = "standard";
    } else {
      levelSelect.value = "standard";
      stationSetCount = null;
    }
  }
  startGame();
});
