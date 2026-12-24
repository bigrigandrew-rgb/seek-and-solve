const animals = [
  { name: "Lion", emoji: "🦁" },
  { name: "Elephant", emoji: "🐘" },
  { name: "Giraffe", emoji: "🦒" },
  { name: "Zebra", emoji: "🦓" },
  { name: "Monkey", emoji: "🐒" },
  { name: "Tiger", emoji: "🐯" }
];

const board = document.getElementById("board");
const timeLabel = document.getElementById("time");
const movesLabel = document.getElementById("moves");
const restartButton = document.getElementById("restartButton");
const soundButton = document.getElementById("soundButton");
const winModal = document.getElementById("winModal");
const winSummary = document.getElementById("winSummary");
const playAgainButton = document.getElementById("playAgainButton");

let firstCard = null;
let secondCard = null;
let lockBoard = false;
let moves = 0;
let matches = 0;
let elapsed = 0;
let timerId = null;
let soundOn = true;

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
  firstCard = null;
  secondCard = null;
  lockBoard = false;
}

function handleCardClick(card) {
  if (lockBoard || card === firstCard || card.classList.contains("matched")) return;
  startTimer();
  card.classList.add("flipped");
  playTone(420);

  if (!firstCard) {
    firstCard = card;
    return;
  }

  secondCard = card;
  moves += 1;
  movesLabel.textContent = moves;

  if (firstCard.dataset.animal === secondCard.dataset.animal) {
    firstCard.classList.add("matched");
    secondCard.classList.add("matched");
    firstCard.setAttribute("aria-label", `${firstCard.dataset.animal}, matched`);
    secondCard.setAttribute("aria-label", `${secondCard.dataset.animal}, matched`);
    matches += 1;
    playTone(660, 0.14);
    resetTurn();
    if (matches === animals.length) finishGame();
  } else {
    lockBoard = true;
    playTone(180, 0.12);
    setTimeout(() => {
      firstCard.classList.remove("flipped");
      secondCard.classList.remove("flipped");
      resetTurn();
    }, 750);
  }
}

function finishGame() {
  stopTimer();
  setTimeout(() => {
    winSummary.textContent = `You found all 6 pairs in ${moves} moves and ${formatTime(elapsed)}!`;
    winModal.hidden = false;
    playTone(880, 0.2);
    Hunt.win();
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
  firstCard = null;
  secondCard = null;
  lockBoard = false;
  moves = 0;
  matches = 0;
  elapsed = 0;
  movesLabel.textContent = "0";
  timeLabel.textContent = "0:00";
  winModal.hidden = true;
  board.replaceChildren();

  const deck = shuffle(animals.flatMap(animal => [{ ...animal }, { ...animal }]));
  deck.forEach(animal => board.appendChild(createCard(animal)));
}

restartButton.addEventListener("click", startGame);
playAgainButton.addEventListener("click", startGame);
soundButton.addEventListener("click", () => {
  soundOn = !soundOn;
  soundButton.textContent = soundOn ? "🔊" : "🔇";
  soundButton.setAttribute("aria-label", soundOn ? "Mute sound" : "Turn on sound");
  if (soundOn) playTone(520);
});

Hunt.start(() => {
  startGame();
});
