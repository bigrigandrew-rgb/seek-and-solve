// ─── JOSEPH IN EGYPT — ENGINE ─────────────────────────────────────────────────
// Game content lives in levels/levelN.js; each file calls addLevel({...}).
// index.html loads this file, then the level files, then calls startGame().

const GAME = {
  title: "Joseph in Egypt",
  version: "2.0",
  rooms: {},
  items: {},
  specialCommands: {},
  levels: {}
};

// Register one level: its rooms, items and room-specific commands.
function addLevel(def) {
  GAME.levels[def.number] = def;
  for (const [id, room] of Object.entries(def.rooms || {})) {
    room.id = id;
    room.level = def.number;
    room.items = room.items || [];
    room.exits = room.exits || {};
    room.visited = false;
    GAME.rooms[id] = room;
  }
  for (const [id, item] of Object.entries(def.items || {})) {
    item.id = id;
    GAME.items[id] = item;
  }
  for (const [roomId, cmds] of Object.entries(def.specials || {})) {
    GAME.specialCommands[roomId] = Object.assign(GAME.specialCommands[roomId] || {}, cmds);
  }
}

// The same handler for several typed phrases: { ...anyOf(["a", "b"], fn) }
function anyOf(phrases, fn) {
  const out = {};
  phrases.forEach(p => { out[p] = fn; });
  return out;
}

// ─── TEXT HELPERS ─────────────────────────────────────────────────────────────

// Lowercase, drop punctuation, collapse spaces. Used for every command.
function norm(s) {
  return String(s).toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?;:"“”'()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const NUM_WORDS = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100
};

// A single word or digits -> number, or null. "22", "five", "twenty-two".
function toNum(word) {
  if (word == null) return null;
  if (/^\d+$/.test(word)) return parseInt(word, 10);
  const parts = word.split("-");
  if (parts.length === 2 && NUM_WORDS[parts[0]] >= 20 && NUM_WORDS[parts[1]] < 10) {
    return NUM_WORDS[parts[0]] + NUM_WORDS[parts[1]];
  }
  return NUM_WORDS[word] ?? null;
}

// First number anywhere in a phrase ("say it is 15" -> 15, "twenty two" -> 22).
function findNumber(text) {
  const words = norm(text).split(" ");
  for (let i = 0; i < words.length; i++) {
    const n = toNum(words[i]);
    if (n === null) continue;
    const next = toNum(words[i + 1]);
    if (n >= 20 && n % 10 === 0 && n < 100 && next !== null && next < 10) return n + next;
    return n;
  }
  return null;
}

// Whole-word checks on a normalized phrase: hasAll("we are honest men", "honest") -> true.
function hasAll(text, ...parts) { return parts.every(p => (" " + text + " ").includes(" " + p + " ")); }
function hasAny(text, ...parts) { return parts.some(p => hasAll(text, p)); }

// ─── GAME STATE ───────────────────────────────────────────────────────────────

const SAVE_KEY = "joseph_adventure_v2";
const OLD_SAVE_KEY = "joseph_adventure_v1";

const ROOM_INIT = {};

function snapshotRooms() {
  for (const [id, room] of Object.entries(GAME.rooms)) {
    ROOM_INIT[id] = {
      items: [...room.items],
      itemQty: room.itemQty ? { ...room.itemQty } : undefined,
      hidden: room.hidden ? [...room.hidden] : undefined
    };
  }
}

function resetRooms() {
  for (const [id, room] of Object.entries(GAME.rooms)) {
    const init = ROOM_INIT[id];
    room.visited = false;
    room.items = [...init.items];
    if (init.itemQty) room.itemQty = { ...init.itemQty }; else delete room.itemQty;
    if (init.hidden) room.hidden = [...init.hidden]; else delete room.hidden;
  }
}

function newState() {
  return {
    level: 1,
    player: "Joseph",
    room: null,
    inventory: [],
    worn: [],
    silver: 0,
    flags: {},
    moves: 0,
    levelMoves: 0,
    levelHints: 0,
    hintTier: {},
    notes: [],
    needs: { thirsty: 20, hungry: 15, tired: 10, sad: 15 },
    needsWarned: {},
    levelDone: false,
    faintTries: 0,
    completeQueued: null
  };
}

let state = newState();

function currentLevel() { return GAME.levels[state.level] || GAME.levels[1]; }

// ─── OUTPUT ───────────────────────────────────────────────────────────────────

const output = document.getElementById("output");
const cmdInput = document.getElementById("cmd-input");
const statusLocation = document.getElementById("status-location");
const statusInv = document.getElementById("status-inv");
const statusLevel = document.getElementById("status-level");
const statusPlayer = document.getElementById("status-player");
const needsBar = document.getElementById("needs-bar");

function print(text, cls = "response") {
  const div = document.createElement("div");
  div.className = "line " + cls;
  div.textContent = text;
  output.appendChild(div);
  output.scrollTop = output.scrollHeight;
}

function printBlank() {
  const div = document.createElement("div");
  div.className = "line spacer";
  div.innerHTML = "&nbsp;";
  output.appendChild(div);
}

function printLines(lines, cls = "response") {
  lines.forEach(l => {
    if (l === "") printBlank();
    else print(l, cls);
  });
}

// Text that may be a string, an array of lines, or a function of state.
function textLines(t) {
  if (typeof t === "function") t = t(state);
  if (t == null) return [];
  if (Array.isArray(t)) return t;
  return String(t).trim().split("\n").map(l => l.trim());
}

function updateStatus() {
  const room = GAME.rooms[state.room];
  statusLocation.textContent = room ? room.name : "—";
  statusInv.textContent = state.inventory.length || state.silver ? inventoryNames().join(", ") : "nothing";
  if (statusLevel) statusLevel.textContent = state.level ?? 1;
  if (statusPlayer) statusPlayer.textContent = state.player || "Joseph";

  needsBar.innerHTML = "";
  const labels = { thirsty: "Thirst", hungry: "Hunger", tired: "Tiredness", sad: "Sadness" };
  for (const [key, label] of Object.entries(labels)) {
    const pct = Math.min(100, Math.max(0, Math.round(state.needs[key])));
    const color = pct >= 76 ? "var(--error)" : pct >= 51 ? "var(--amber)" : "var(--green-dim)";
    const ind = document.createElement("div");
    ind.className = "need-indicator";
    ind.innerHTML =
      `<div class="need-label">${label}</div>` +
      `<div class="need-track"><div class="need-fill" style="width:${pct}%;background-color:${color}"></div></div>`;
    needsBar.appendChild(ind);
  }
}

// ─── NEEDS ────────────────────────────────────────────────────────────────────

function addNeed(key, amount) {
  state.needs[key] = Math.min(100, Math.max(0, state.needs[key] + amount));
}

// Each level can slow the needs down with needsRate (1 = Level 1's pace).
function tickNeeds() {
  const rate = currentLevel().needsRate ?? 1;
  addNeed("thirsty", 2.5 * rate);
  addNeed("hungry", 1.5 * rate);
  addNeed("tired", (2 + carriedWeight()) * rate);
  addNeed("sad", 0.5 * rate);
}

function checkNeedsWarnings() {
  const n = state.needs;
  const thresholds = [
    { key: "thirsty", lvl: 50, msg: "Your mouth is dry. You need water." },
    { key: "thirsty", lvl: 80, msg: "You are very thirsty. Find water soon." },
    { key: "hungry",  lvl: 50, msg: "Your stomach growls. You need food." },
    { key: "hungry",  lvl: 80, msg: "You are very hungry. You need to eat." },
    { key: "tired",   lvl: 50, msg: "Your feet are heavy. You need rest." },
    { key: "tired",   lvl: 80, msg: "You can barely keep your eyes open. You must rest." },
    { key: "sad",     lvl: 50, msg: "Your heart is heavy with sorrow." },
    { key: "sad",     lvl: 80, msg: "A deep sadness weighs on your heart. Praying may help." },
  ];
  for (const t of thresholds) {
    const warnKey = t.key + "_" + t.lvl;
    if (n[t.key] >= t.lvl && !state.needsWarned[warnKey]) {
      state.needsWarned[warnKey] = true;
      print(t.msg, "system");
    }
    if (n[t.key] < t.lvl - 10) delete state.needsWarned[warnKey];
  }
}

// ─── ITEM HELPERS ─────────────────────────────────────────────────────────────

function itemMatches(id, arg) {
  const item = GAME.items[id];
  if (!item) return false;
  return item.name === arg || id === arg || item.name.includes(arg) ||
    (item.plural && item.plural.includes(arg)) || (item.aliases || []).includes(arg);
}

function findIn(list, arg) { return list.find(id => itemMatches(id, arg)); }

function has(itemId) { return state.inventory.includes(itemId); }
function countOf(itemId) { return state.inventory.filter(i => i === itemId).length; }
function isWearing(itemId) { return state.worn.includes(itemId); }

function removeFromInventory(itemId, n = 1) {
  for (let i = 0; i < n; i++) {
    const idx = state.inventory.indexOf(itemId);
    if (idx !== -1) state.inventory.splice(idx, 1);
  }
}

function addToInventory(itemId, n = 1) {
  for (let i = 0; i < n; i++) state.inventory.push(itemId);
}

function addToRoom(roomId, itemId, n = 1) {
  const room = GAME.rooms[roomId];
  const item = GAME.items[itemId];
  if (item.stackable) {
    room.itemQty = room.itemQty || {};
    room.itemQty[itemId] = (room.itemQty[itemId] || (room.items.includes(itemId) ? 1 : 0)) + n;
  }
  if (!room.items.includes(itemId)) room.items.push(itemId);
}

function weightOf(itemId) { return GAME.items[itemId]?.weight ?? 1; }
function carriedWeight() { return state.inventory.reduce((sum, id) => sum + weightOf(id), 0); }

function plural(item, n) { return n === 1 ? item.name : (item.plural || item.name + "s"); }

function roomItemNames(room) {
  return room.items.map(id => {
    const item = GAME.items[id];
    if (!item) return id;
    const qty = room.itemQty?.[id];
    if (qty !== undefined && qty > 1) return `${qty} ${plural(item, qty)}`;
    return item.name;
  });
}

function inventoryNames() {
  const counts = {};
  for (const id of state.inventory) counts[id] = (counts[id] || 0) + 1;
  const names = Object.entries(counts).map(([id, n]) => {
    const item = GAME.items[id];
    if (!item) return id;
    return n > 1 ? `${n} ${plural(item, n)}` : item.name;
  });
  if (state.silver > 0) names.push(`${state.silver} silver`);
  return names;
}

// Split "3 grain" -> {n: 3, rest: "grain"}; "grain" -> {n: 1, rest: "grain"}.
function parseQty(arg) {
  const m = arg.match(/^(\S+)\s+(.+)$/);
  if (m) {
    const n = toNum(m[1]);
    if (n !== null) return { n, rest: m[2], explicit: true };
  }
  return { n: 1, rest: arg, explicit: false };
}

// ─── LEVEL FLOW ───────────────────────────────────────────────────────────────

function beginLevel(n, opts = {}) {
  const L = GAME.levels[n];
  resetRooms();
  const notes = state.notes || [];
  state = newState();
  state.notes = notes;
  state.level = n;
  state.player = L.player || "Joseph";
  state.inventory = [...(L.startInventory || [])];
  state.silver = L.startSilver || 0;
  if (L.startNeeds) state.needs = { ...L.startNeeds };

  if (!opts.quiet) {
    printBlank();
    print("━".repeat(55), "system");
    print(`★  Level ${n}: ${L.title}  ★`, "heading");
    print(`You are ${state.player}.`, "heading");
    printBlank();
    if (L.intro) printLines(textLines(L.intro), "narration");
    if (L.newCommands?.length) {
      printBlank();
      print("New in this level:", "system");
      L.newCommands.forEach(([cmd, desc]) => print(`  ${cmd.padEnd(24)} ${desc}`, "system"));
    }
    print("━".repeat(55), "system");
  }
  moveToRoom(L.start);
}

// Call from any event; the summary prints after the current command finishes.
function levelComplete(lines = []) {
  state.completeQueued = lines;
}

function printLevelComplete() {
  const lines = state.completeQueued;
  state.completeQueued = null;
  state.levelDone = true;
  const n = state.level;
  printBlank();
  if (lines.length) { printLines(lines, "success"); printBlank(); }
  print(`★  Level ${n} complete!  ★`, "heading");
  print(`Moves: ${state.levelMoves}     Hints used: ${state.levelHints}`, "system");
  printBlank();
  const next = GAME.levels[n + 1];
  if (next) {
    print(`Type CONTINUE to begin Level ${n + 1}: ${next.title}.`, "system");
    print("Type RESTART to play this level again.", "system");
  } else {
    print("★  THE END  ★", "heading");
    print("Type NEW GAME to play the whole story again.", "system");
  }
}

// Change who the player is in the middle of a level.
function switchPlayer(name, lines = []) {
  state.player = name;
  printBlank();
  print(`— You are now ${name} —`, "heading");
  if (lines.length) printLines(lines, "narration");
  printBlank();
}

// Fainting restarts the current level, never the whole game.
function faint(reason) {
  printBlank();
  printLines([
    reason,
    "Everything goes dark. You faint.",
    "",
    "When you wake, you are back where this part of the story began.",
    "God has not given up on you. Try again — and look after yourself this time."
  ], "error");
  beginLevel(state.level, { quiet: true });
}

// ─── COMMAND PARSER ───────────────────────────────────────────────────────────

const ALLOWED_WHEN_DONE = new Set(["continue", "restart", "help", "notes", "note", "status",
  "inventory", "inv", "look", "teacher", "new"]);

function handleCommand(raw) {
  const input = norm(raw);
  if (!input) return;

  print("> " + raw.trim(), "prompt");
  state.moves++;
  state.levelMoves++;

  const [verb, ...rest] = input.split(" ");
  const arg = rest.join(" ");

  if (state.levelDone && !ALLOWED_WHEN_DONE.has(verb)) {
    const next = GAME.levels[state.level + 1];
    print(next
      ? `Level ${state.level} is complete. Type CONTINUE to go on to Level ${state.level + 1}.`
      : "The story is complete. Type NEW GAME to play again.", "system");
  } else {
    if (!state.levelDone && !["help", "notes", "status", "inventory", "inv", "hint"].includes(verb)) tickNeeds();
    dispatch(verb, arg, input, raw);
  }

  if (state.completeQueued) printLevelComplete();
  checkNeedsWarnings();
  updateStatus();
  autoSave();
}

function dispatch(verb, arg, input, raw) {
  if (trySpecialCommand(input)) return;
  const L = currentLevel();
  if (L.command && L.command(verb, arg, input, state) === true) return;

  switch (verb) {
    case "look":       cmdLook(); break;
    case "walk":       cmdWalk(arg); break;
    case "take":       cmdTake(arg); break;
    case "drop":       cmdDrop(arg); break;
    case "inspect":    cmdInspect(arg); break;
    case "read":       cmdRead(arg); break;
    case "inventory":
    case "inv":        cmdInventory(); break;
    case "eat":        cmdEat(arg); break;
    case "drink":      cmdDrink(arg); break;
    case "rest":       cmdRest(); break;
    case "status":     cmdStatus(); break;
    case "pray":       cmdPray(); break;
    case "wait":       print("You wait. Time passes, but nothing seems to change.", "response"); break;
    case "climb":      print("You look around but find nothing to climb here.", "error"); break;
    case "say":        cmdSay(arg); break;
    case "give":       cmdGive(arg); break;
    case "wear":       cmdWear(arg); break;
    case "search":     cmdSearch(); break;
    case "note":       cmdNote(raw); break;
    case "notes":      cmdNotes(); break;
    case "hint":       cmdHint(); break;
    case "continue":   cmdContinue(); break;
    case "restart":    cmdRestart(); break;
    case "new":
      if (arg === "game") cmdNewGame();
      else print('Did you mean NEW GAME?', "error");
      break;
    case "teacher":    cmdTeacher(arg); break;
    case "help":       cmdHelp(); break;
    default:
      print(`Unknown command: "${verb}". Type HELP for a list of commands.`, "error");
  }
}

// Room-specific exact commands. A handler may return false to pass the command on.
function trySpecialCommand(input) {
  const roomSpecials = GAME.specialCommands[state.room];
  if (!roomSpecials) return false;
  const handler = roomSpecials[input];
  if (!handler) return false;
  const result = handler(state);
  if (result === false) return false;
  applyResult(result);
  return true;
}

function applyResult(result) {
  if (!result) return;
  if (result.lines) printLines(result.lines, result.cls || "narration");
  if (result.moveToRoom) moveToRoom(result.moveToRoom);
  if (result.roomChanged) cmdLook();
}

// ─── MOVEMENT ─────────────────────────────────────────────────────────────────

function printExits(room) {
  if (currentLevel().hideExits) return;
  const exits = Object.keys(room.exits);
  if (exits.length) print("Exits: " + exits.join(", ") + ".", "response");
  else print("There are no obvious exits.", "response");
}

function cmdLook() {
  const room = GAME.rooms[state.room];
  printBlank();
  print(room.name.toUpperCase(), "heading");
  printBlank();
  printLines(textLines(room.description), "narration");
  if (room.items.length > 0) {
    printBlank();
    print("You can see: " + roomItemNames(room).join(", ") + ".", "response");
  }
  printExits(room);
  printBlank();
}

function hasConsumable(kind) {
  const room = GAME.rooms[state.room];
  return state.inventory.some(id => GAME.items[id]?.consumable === kind) ||
    room.items.some(id => GAME.items[id]?.consumable === kind);
}

function cmdWalk(dir) {
  if (!dir) { print("Walk where? Try: walk north, walk south, walk east, walk west.", "error"); return; }
  if (!["north", "south", "east", "west"].includes(dir)) {
    print("You can walk north, south, east or west.", "error");
    return;
  }

  const room = GAME.rooms[state.room];
  if (room.beforeWalk && room.beforeWalk(dir, state) === true) return;

  const n = state.needs;
  const starving = n.hungry >= 100 ? ["food", "You are too hungry to walk. You must eat something first."]
                 : n.thirsty >= 100 ? ["drink", "You are too thirsty to walk. You must drink something first."]
                 : null;
  if (starving) {
    if (!hasConsumable(starving[0])) {
      state.faintTries++;
      if (state.faintTries >= 3) {
        faint(starving[0] === "food" ? "You have had nothing to eat for far too long." : "You have had nothing to drink for far too long.");
        return;
      }
      print(starving[1] + (starving[0] === "food" ? " You have nothing to eat." : " You have nothing to drink."), "error");
      return;
    }
    print(starving[1], "error");
    if (!state.inventory.some(id => GAME.items[id]?.consumable === starving[0])) {
      print(`(There is some here. Take it first, then ${starving[0] === "food" ? "eat" : "drink"}.)`, "system");
    }
    return;
  }
  if (n.tired >= 100) { print("You are too tired to walk. You must rest first.", "error"); return; }
  if (n.sad >= 100) {
    print("Your heart is too heavy to go on. You feel like giving up.", "error");
    print("Try praying. God hears you, wherever you are.", "system");
    return;
  }

  if (room.exitBlocked && room.exitBlocked(state)) {
    printLines(textLines(room.exitBlockedMsg || "Something keeps you from leaving."), "error");
    return;
  }
  const dest = room.exits[dir];
  if (!dest) {
    print(room.noExitMsg ? textLines(room.noExitMsg)[0] : `You cannot walk ${dir} from here.`, "error");
    return;
  }
  state.faintTries = 0;
  moveToRoom(dest);
}

function moveToRoom(roomId, extraLines = []) {
  state.room = roomId;
  const room = GAME.rooms[roomId];
  printBlank();
  print("— " + room.name + " —", "heading");
  printBlank();

  let enterLines = [];
  if (room.events?.onEnter) enterLines = room.events.onEnter(state) || [];

  // onEnter may redirect to another room (e.g. auto-capture): enter it fully
  if (state.room !== roomId) {
    if (enterLines.length) {
      printBlank();
      printLines(enterLines, "success");
    }
    moveToRoom(state.room);
    return;
  }

  if (!room.visited) {
    room.visited = true;
    printLines(textLines(room.description), "narration");
  }
  if (enterLines.length) {
    printBlank();
    printLines(enterLines, "success");
  }
  if (extraLines.length) {
    printBlank();
    printLines(extraLines);
  }
  if (room.items.length > 0) {
    printBlank();
    print("You can see: " + roomItemNames(room).join(", ") + ".", "response");
  }
  printExits(room);
  printBlank();
}

// ─── ITEMS ────────────────────────────────────────────────────────────────────

function cmdTake(arg) {
  if (!arg) { print("Take what? Example: take coat", "error"); return; }
  const room = GAME.rooms[state.room];
  let { n, rest, explicit } = parseQty(arg);
  let itemId = findIn(room.items, rest);
  if (!itemId && explicit) { itemId = findIn(room.items, arg); n = 1; }
  if (!itemId) {
    const carried = findIn(state.inventory, rest);
    if (carried && !GAME.items[carried].stackable) print(`You are already carrying that.`, "error");
    else print(`There is no "${rest}" here to take.`, "error");
    return;
  }
  const item = GAME.items[itemId];
  if (!item.takeable) { print(item.cantTake || `You cannot take the ${item.name}.`, "error"); return; }
  if (n < 1) { print("Take how many?", "error"); return; }

  const avail = item.stackable ? (room.itemQty?.[itemId] ?? 1) : 1;
  if (n > avail) {
    print(avail === 1 ? `There is only one ${item.name} here.` : `There are only ${avail} ${plural(item, avail)} here.`, "error");
    return;
  }
  const limit = currentLevel().carryLimit;
  if (limit && weightOf(itemId) > 0 && carriedWeight() + n * weightOf(itemId) > limit) {
    print(`You can only carry ${limit} things at a time. You are carrying ${carriedWeight()}.`, "error");
    print("Drop something, or give it away, first.", "system");
    return;
  }
  if (room.beforeTake && room.beforeTake(itemId, n, state) === false) return;

  if (item.stackable && avail > n) {
    room.itemQty[itemId] = avail - n;
  } else {
    room.items = room.items.filter(i => i !== itemId);
    if (room.itemQty) delete room.itemQty[itemId];
  }
  addToInventory(itemId, n);
  const left = item.stackable ? (room.itemQty?.[itemId] ?? 0) : 0;
  if (n > 1) print(`You take ${n} ${plural(item, n)}.${left > 0 ? " (" + left + " left here)" : ""}`, "response");
  else if (item.stackable) print(`You take a ${item.name}.${left > 0 ? " (" + left + " left here)" : ""}`, "response");
  else print(`You take the ${item.name}.`, "response");

  if (room.afterTake) room.afterTake(itemId, n, state);
}

function cmdDrop(arg) {
  if (!arg) { print("Drop what? Example: drop coat", "error"); return; }
  let { n, rest, explicit } = parseQty(arg);
  let itemId = findIn(state.inventory, rest);
  if (!itemId && explicit) { itemId = findIn(state.inventory, arg); n = 1; }
  if (!itemId) { print(`You are not carrying a "${rest}".`, "error"); return; }
  const item = GAME.items[itemId];
  const have = countOf(itemId);
  if (n < 1) { print("Drop how many?", "error"); return; }
  if (n > have) {
    print(`You only have ${have} ${plural(item, have)}.`, "error");
    return;
  }
  const room = GAME.rooms[state.room];
  if (room.beforeDrop && room.beforeDrop(itemId, n, state) === false) return;

  removeFromInventory(itemId, n);
  addToRoom(state.room, itemId, n);
  if (item.stackable) {
    const qty = room.itemQty[itemId];
    print(`You put down ${n > 1 ? n + " " + plural(item, n) : "a " + item.name}.${qty > n ? " (" + qty + " here now)" : ""}`, "response");
  } else {
    print(`You drop the ${item.name}.`, "response");
  }
  if (room.afterDrop) room.afterDrop(itemId, n, state);
}

function cmdInspect(arg) {
  if (!arg) { print("Inspect what? Example: inspect coat", "error"); return; }
  const room = GAME.rooms[state.room];
  // A thing in the room with exactly this name wins over a partial item match.
  if (room.scenery?.[arg] !== undefined) {
    const lines = textLines(room.scenery[arg]);
    if (lines.length) { printLines(lines, "narration"); return; }
  }
  const itemId = findIn(state.inventory, arg) || findIn(state.worn, arg) || findIn(room.items, arg);
  if (itemId) {
    const item = GAME.items[itemId];
    printBlank();
    print(item.name.toUpperCase(), "heading");
    printLines(textLines(item.description), "narration");
    printBlank();
    return;
  }
  const scenery = room.scenery?.[arg];
  if (scenery !== undefined) {
    const lines = textLines(scenery);
    if (lines.length) { printLines(lines, "narration"); return; }
  }
  print(`You do not see a "${arg}" here.`, "error");
}

function cmdRead(arg) {
  if (!arg) { print("Read what? Example: read scroll", "error"); return; }
  const room = GAME.rooms[state.room];
  if (room.readables?.[arg] !== undefined) {
    printBlank();
    printLines(textLines(room.readables[arg]), "narration");
    printBlank();
    return;
  }
  const itemId = findIn(state.inventory, arg) || findIn(state.worn, arg) || findIn(room.items, arg);
  if (itemId) {
    const item = GAME.items[itemId];
    if (!item.readText) { print(`There is nothing written on the ${item.name}.`, "error"); return; }
    printBlank();
    print(item.name.toUpperCase(), "heading");
    printLines(textLines(item.readText), "narration");
    printBlank();
    return;
  }
  const readable = room.readables?.[arg];
  if (readable !== undefined) {
    printBlank();
    printLines(textLines(readable), "narration");
    printBlank();
    return;
  }
  if (room.scenery?.[arg] !== undefined) { print(`There is nothing to read on the ${arg}.`, "error"); return; }
  print(`You do not see a "${arg}" here to read.`, "error");
}

function cmdWear(arg) {
  if (!arg) { print("Wear what? Example: wear robe", "error"); return; }
  if (findIn(state.worn, arg)) { print("You are already wearing that.", "error"); return; }
  const itemId = findIn(state.inventory, arg);
  if (!itemId) {
    const room = GAME.rooms[state.room];
    if (findIn(room.items, arg)) print("Take it first, then wear it.", "error");
    else print(`You are not carrying a "${arg}".`, "error");
    return;
  }
  const item = GAME.items[itemId];
  if (!item.wearable) { print(`You cannot wear the ${item.name}.`, "error"); return; }
  if (item.beforeWear && item.beforeWear(state) === false) return;
  removeFromInventory(itemId);
  state.worn.push(itemId);
  printLines(textLines(item.wearText || `You put on the ${item.name}.`), "response");
  if (item.afterWear) item.afterWear(state);
}

function cmdInventory() {
  const names = inventoryNames();
  if (!names.length && !state.worn.length) {
    print("You are not carrying anything.", "response");
    return;
  }
  if (names.length) {
    print("You are carrying:", "response");
    names.forEach(name => print("  • " + name, "response"));
  }
  if (state.worn.length) {
    print("You are wearing: " + state.worn.map(id => GAME.items[id].name).join(", ") + ".", "response");
  }
  const limit = currentLevel().carryLimit;
  if (limit) print(`(You can carry ${limit} things at a time.)`, "system");
}

const EAT_JOKES = [
  (n) => `You bite the ${n}. It does not taste like food. Surprising.`,
  (n) => `You try to eat the ${n}. Your stomach disagrees.`,
  (n) => `The ${n} is not on the menu. Try looking for actual food.`,
  (n) => `You chew on the ${n} for a moment. Nope.`,
  (n) => `Even a very hungry person would not eat a ${n}.`,
];
const DRINK_JOKES = [
  (n) => `You try to drink the ${n}. It is not a beverage.`,
  (n) => `The ${n} refuses to be a drink, no matter how thirsty you are.`,
  (n) => `You hold the ${n} up and wait. Nothing comes out.`,
  (n) => `Drinking a ${n} is not something wise men recommend.`,
  (n) => `The ${n} is many things. A drink is not one of them.`,
];

function consume(kind, arg, jokes, verbWord) {
  const id = state.inventory.find(i => {
    const item = GAME.items[i];
    return item?.consumable === kind && (!arg || itemMatches(i, arg));
  });
  if (id) return id;
  if (arg) {
    const wrong = findIn(state.inventory, arg);
    if (wrong) print(jokes[Math.floor(Math.random() * jokes.length)](GAME.items[wrong].name), "error");
    else if (findIn(GAME.rooms[state.room].items, arg)) print(`Take it first, then ${verbWord} it.`, "error");
    else print(`You are not carrying a "${arg}" to ${verbWord}.`, "error");
  } else {
    print(kind === "food" ? "You have nothing to eat. Look for food." : "You have nothing to drink. Look for water.", "error");
  }
  return null;
}

function cmdEat(arg) {
  const id = consume("food", arg, EAT_JOKES, "eat");
  if (!id) return;
  const item = GAME.items[id];
  removeFromInventory(id);
  addNeed("hungry", -item.nourishment);
  print(`You eat the ${item.name}. It fills your stomach. You feel better.`, "response");
}

function cmdDrink(arg) {
  const id = consume("drink", arg, DRINK_JOKES, "drink");
  if (!id) return;
  const item = GAME.items[id];
  removeFromInventory(id);
  addNeed("thirsty", -item.hydration);
  print(`You drink from the ${item.name}. Cool water runs down your throat. Much better.`, "response");
}

function cmdRest() {
  const room = GAME.rooms[state.room];
  if (state.needs.tired < 20) {
    print("You are not tired enough to rest right now.", "response");
    return;
  }
  if (room.restable) {
    addNeed("tired", -40);
    addNeed("hungry", 5);
    addNeed("sad", -5);
    printLines(textLines(room.restMessage || "You rest for a while. You feel more refreshed."), "narration");
  } else {
    addNeed("tired", -20);
    addNeed("hungry", 10);
    addNeed("sad", -5);
    print("You rest on the ground, one eye open. It is not comfortable, but your legs thank you.", "narration");
    print("The uneasy rest leaves you hungrier than before.", "system");
  }
}

function cmdPray() {
  addNeed("sad", -15);
  addNeed("tired", -5);
  print("You bow your head and pray. A quiet peace settles over you.", "narration");
}

function cmdStatus() {
  printBlank();
  print(`HOW ${(state.player || "Joseph").toUpperCase()} FEELS`, "heading");
  const labels = { thirsty: "Thirst", hungry: "Hunger", tired: "Tiredness", sad: "Sadness" };
  const descs = [[0, 29, "fine"], [30, 50, "a little"], [51, 75, "quite"], [76, 100, "very"]];
  for (const [key, label] of Object.entries(labels)) {
    const v = Math.round(state.needs[key]);
    const word = descs.find(([lo, hi]) => v >= lo && v <= hi)?.[2] ?? "fine";
    const cls = v >= 76 ? "error" : v >= 51 ? "success" : "system";
    print(`  ${label.padEnd(9)} — ${word}`, cls);
  }
  if (carriedWeight() > 2) {
    print(`  (Carrying ${carriedWeight()} things is making you tired faster.)`, "system");
  }
  printBlank();
}

// ─── SPEAKING AND GIVING ──────────────────────────────────────────────────────

function cmdSay(arg) {
  if (!arg) { print("Say what? Example: say hello", "error"); return; }
  print(`You say, "${arg}."`, "response");
  const room = GAME.rooms[state.room];
  print(room.sayDefault ? textLines(room.sayDefault)[0] : "No one answers.", "narration");
}

function cmdGive(arg) {
  const m = arg.match(/^(.+?) to (.+)$/);
  if (!m) { print("Give what to whom? Example: give bread to old man", "error"); return; }
  const [, what, who] = m;
  const itemId = findIn(state.inventory, what);
  if (!itemId) { print(`You are not carrying a "${what}".`, "error"); return; }
  const room = GAME.rooms[state.room];
  if (room.people && !room.people.includes(who)) {
    print(`There is no "${who}" here.`, "error");
    return;
  }
  const result = room.onGive ? room.onGive(itemId, who, state) : null;
  if (result) { applyResult(result); return; }
  if (!room.people) print(`There is no "${who}" here.`, "error");
  else print(`The ${who} does not need the ${GAME.items[itemId].name}.`, "response");
}

function cmdSearch() {
  const room = GAME.rooms[state.room];
  addNeed("tired", 4);
  if (room.hidden?.length) {
    const found = room.hidden.map(id => GAME.items[id].name);
    room.hidden.forEach(id => addToRoom(state.room, id));
    room.hidden = [];
    print("You search carefully, turning over stones and looking in every corner...", "narration");
    print("You find: " + found.join(", ") + "!", "success");
  } else {
    print("You search carefully, but you find nothing useful. Searching is tiring work.", "response");
  }
}

// ─── NOTES AND HINTS ──────────────────────────────────────────────────────────

function cmdNote(raw) {
  const text = raw.trim().replace(/^note\s*/i, "").trim();
  if (!text) { print("Write what? Example: note seven fat cows", "error"); return; }
  state.notes.push(text);
  if (state.notes.length > 40) state.notes.shift();
  print("You write it in your notebook. (Type NOTES to read it.)", "response");
}

function cmdNotes() {
  if (!state.notes.length) {
    print("Your notebook is empty. Type NOTE and some words to write in it.", "response");
    return;
  }
  printBlank();
  print("YOUR NOTEBOOK", "heading");
  state.notes.forEach((t, i) => print(`  ${i + 1}. ${t}`, "narration"));
  printBlank();
}

function cmdHint() {
  const L = currentLevel();
  const h = L.hint ? L.hint(state) : null;
  if (!h) { print("No hint right now. Look around and inspect things.", "system"); return; }
  const tier = state.hintTier[h.id] || 0;
  const shown = Math.min(tier, h.tiers.length - 1);
  state.hintTier[h.id] = tier + 1;
  state.levelHints++;
  print(`Hint ${shown + 1} of ${h.tiers.length}: ${h.tiers[shown]}`, "success");
  const cost = L.hintCost;
  if (cost && (cost.sad || cost.tired)) {
    if (cost.sad) addNeed("sad", cost.sad);
    if (cost.tired) addNeed("tired", cost.tired);
    print("(Hints cost something: you feel a little more tired and discouraged.)", "system");
  }
}

// ─── GAME CONTROL ─────────────────────────────────────────────────────────────

function cmdContinue() {
  if (!state.levelDone) {
    print("You have not finished this level yet. Type HINT if you are stuck.", "system");
    return;
  }
  if (GAME.levels[state.level + 1]) beginLevel(state.level + 1);
  else print("The story is complete. Type NEW GAME to play again from the start.", "system");
}

function cmdRestart() {
  output.innerHTML = "";
  print(`Starting Level ${state.level} again...`, "system");
  beginLevel(state.level);
}

function cmdNewGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  output.innerHTML = "";
  state = newState();
  intro(true);
}

// Hidden teacher command: "teacher level 4" jumps to the start of any level.
function cmdTeacher(arg) {
  const n = findNumber(arg);
  if (arg.startsWith("level") && GAME.levels[n]) beginLevel(n);
  else print(`Unknown command: "teacher". Type HELP for a list of commands.`, "error");
}

const BASE_COMMANDS = [
  ["look",               "Describe where you are"],
  ["walk [direction]",   "Move: north, south, east, west"],
  ["take [item]",        "Pick up an item"],
  ["drop [item]",        "Put down an item you are carrying"],
  ["inspect [thing]",    "Look closely at an item or a person"],
  ["inventory",          "List what you are carrying"],
  ["eat / drink",        "Eat or drink something you carry"],
  ["rest",               "Rest (safe places are best)"],
  ["status",             "See how you are feeling"],
  ["pray",               "Pray"],
  ["wait",               "Wait (sometimes things happen)"],
  ["hint",               "Get a hint (from Level 3, hints cost a little)"],
  ["restart",            "Start this level again"],
  ["new game",           "Start the whole story from Level 1"],
  ["help",               "Show this list"],
];

function cmdHelp() {
  printBlank();
  print("COMMANDS", "heading");
  BASE_COMMANDS.forEach(([cmd, desc]) => print(`  ${cmd.padEnd(24)} ${desc}`, "system"));
  for (let n = 1; n <= state.level; n++) {
    const L = GAME.levels[n];
    if (!L?.newCommands?.length) continue;
    printBlank();
    print(`Learned in Level ${n}:`, "system");
    L.newCommands.forEach(([cmd, desc]) => print(`  ${cmd.padEnd(24)} ${desc}`, "system"));
  }
  printBlank();
  print("Syntax matters. Type commands exactly as shown.", "system");
  printBlank();
}

// ─── SAVING ───────────────────────────────────────────────────────────────────

function autoSave() {
  try {
    const rooms = {};
    for (const [id, r] of Object.entries(GAME.rooms)) {
      rooms[id] = { items: r.items, itemQty: r.itemQty, hidden: r.hidden, visited: r.visited };
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify({ state, rooms }));
  } catch (e) {}
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (!GAME.rooms[data.state?.room]) return false;
      state = Object.assign(newState(), data.state);
      for (const [id, r] of Object.entries(data.rooms || {})) {
        if (!GAME.rooms[id]) continue;
        const room = GAME.rooms[id];
        room.items = r.items || [];
        room.visited = !!r.visited;
        if (r.itemQty) room.itemQty = r.itemQty; else delete room.itemQty;
        if (r.hidden) room.hidden = r.hidden; else delete room.hidden;
      }
      return true;
    }
    // Saves from version 1 kept only the player state.
    const old = localStorage.getItem(OLD_SAVE_KEY);
    if (old) {
      const s = JSON.parse(old);
      localStorage.removeItem(OLD_SAVE_KEY);
      if (!GAME.rooms[s.room]) return false;
      state = Object.assign(newState(), s, { player: "Joseph", worn: [], hintTier: {}, notes: [] });
      if (s.room === "egypt_market") { state.level = 1; state.levelDone = true; }
      if (s.room === "prison_honor") { state.level = 2; state.levelDone = true; }
      return true;
    }
  } catch (e) {}
  return false;
}

// ─── INPUT AND START ──────────────────────────────────────────────────────────

cmdInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const val = cmdInput.value;
    cmdInput.value = "";
    handleCommand(val);
  }
});

document.addEventListener("click", () => {
  if (!window.getSelection || !String(window.getSelection())) cmdInput.focus();
});

function intro(fresh = false) {
  printBlank();
  print("★  JOSEPH IN EGYPT  ★", "heading");
  print("   A Bible Text Adventure", "heading");
  printBlank();

  const resumed = !fresh && loadSave();
  if (resumed) print(`Your progress has been restored. You are on Level ${state.level}.`, "system");

  printBlank();
  print("Type HELP to see all commands. Type LOOK to see where you are.", "system");
  print("Syntax matters — type commands exactly as shown.", "system");

  if (resumed) {
    updateStatus();
    cmdLook();
    if (state.levelDone) print(`Level ${state.level} is complete. Type CONTINUE to go on.`, "system");
  } else {
    beginLevel(1);
  }
}

function startGame() {
  snapshotRooms();
  intro();
  updateStatus();
  cmdInput.focus();
}
