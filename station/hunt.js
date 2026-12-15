// Treasure-hunt station runtime. Static, no server needed.
//
// Each station page carries its content encrypted (AES-GCM, key from PBKDF2 of
// the password). The right password decrypts it in the browser; then the game
// loads in an iframe, and winning it shows the next clue and password.
// The finale page works the same way, keyed by every station password at once.
(function () {
  "use strict";
  const S = window.STATION;
  const $ = id => document.getElementById(id);
  const enc = new TextEncoder();
  const normalize = s => s.trim().toLowerCase().replace(/\s+/g, " ");
  const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const storageKey = "hunt:" + location.pathname;

  async function decrypt(secret) {
    const base = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: bytes(S.salt), iterations: S.iterations, hash: "SHA-256" },
      base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    try {
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(S.iv) }, key, bytes(S.data));
      return JSON.parse(new TextDecoder().decode(plain));
    } catch {
      return null;
    }
  }

  function remember(value) {
    try { sessionStorage.setItem(storageKey, JSON.stringify(value)); } catch { /* private mode */ }
  }
  function recall() {
    try { return JSON.parse(sessionStorage.getItem(storageKey)); } catch { return null; }
  }

  function say(text) {
    const msg = $("msg");
    msg.textContent = text;
    msg.classList.remove("shake");
    void msg.offsetWidth;
    msg.classList.add("shake");
  }

  // ── Station ────────────────────────────────────────────────────────────────
  function openStation(payload) {
    document.title = payload.title;
    $("gate").hidden = true;
    const frame = $("game");
    frame.hidden = false;

    window.addEventListener("message", event => {
      if (event.source !== frame.contentWindow || !event.data) return;
      if (event.data.type === "hunt:ready") {
        frame.contentWindow.postMessage(
          { type: "hunt:start", station: { options: payload.options || {}, secret: payload.secret || null } }, "*");
        frame.focus();
      } else if (event.data.type === "hunt:win" && payload.reveal) {
        showReveal(payload.reveal);
        try { sessionStorage.setItem(storageKey + ":solved", "1"); } catch { /* ignore */ }
      }
    });
    frame.src = payload.game;

    if (payload.reveal) {
      $("show-clue").onclick = () => showReveal(payload.reveal);
      $("close-reveal").onclick = () => { $("reveal").hidden = true; frame.focus(); };
      try {
        if (sessionStorage.getItem(storageKey + ":solved")) $("show-clue").hidden = false;
      } catch { /* ignore */ }
    }
  }

  function showReveal(reveal) {
    $("reveal-clue").textContent = reveal.clue;
    if (reveal.password) {
      $("reveal-password").textContent = reveal.password;
      $("reveal-password-row").hidden = false;
      $("reveal-nopass").hidden = true;
    } else {
      $("reveal-password-row").hidden = true;
      $("reveal-nopass").hidden = false;
    }
    $("reveal").hidden = false;
    $("show-clue").hidden = false;
  }

  async function unlockStation(password, quiet) {
    const payload = await decrypt(normalize(password));
    if (!payload) {
      if (!quiet) say("Not quite. Check the spelling and try again.");
      return;
    }
    remember(password);
    openStation(payload);
  }

  // ── Finale ─────────────────────────────────────────────────────────────────
  function buildFinaleInputs() {
    const list = $("passwords");
    for (let i = 0; i < S.count; i++) {
      const label = document.createElement("label");
      label.textContent = `Password ${i + 1}`;
      const field = document.createElement("input");
      field.autocomplete = "off";
      field.autocapitalize = "off";
      field.spellcheck = false;
      label.append(field);
      list.append(label);
    }
  }

  async function unlockFinale(passwords, quiet) {
    const unique = [...new Set(passwords.map(normalize).filter(Boolean))].sort();
    if (unique.length !== S.count) {
      if (!quiet) say(`You need ${S.count} different passwords. You have ${unique.length}.`);
      return;
    }
    const payload = await decrypt(unique.join("\n"));
    if (!payload) {
      if (!quiet) say("At least one password isn't right yet. Keep going!");
      return;
    }
    remember(passwords);
    document.title = payload.title;
    $("gate").hidden = true;
    $("victory-title").textContent = payload.title;
    $("victory-message").textContent = payload.message;
    const games = $("victory-games");
    for (const game of payload.games) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = game.url;
      link.target = "_blank";
      link.textContent = game.title;
      item.append(link);
      games.append(item);
    }
    $("victory").hidden = false;
  }

  // ── Start ──────────────────────────────────────────────────────────────────
  if (!window.crypto || !crypto.subtle) {
    $("msg").textContent = "This page needs a secure (https) connection to unlock.";
    $("gate").querySelector("button").disabled = true;
    return;
  }

  const saved = recall();
  if (S.kind === "finale") {
    buildFinaleInputs();
    $("gate").addEventListener("submit", e => {
      e.preventDefault();
      unlockFinale([...$("passwords").querySelectorAll("input")].map(f => f.value));
    });
    if (Array.isArray(saved)) unlockFinale(saved, true);
  } else {
    $("gate").addEventListener("submit", e => {
      e.preventDefault();
      unlockStation($("pw").value);
    });
    if (typeof saved === "string") unlockStation(saved, true);
  }
})();
