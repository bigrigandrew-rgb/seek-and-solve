// Shared glue between a game and a treasure-hunt station.
//
// Every game works on its own ("free play"). When a hunt station loads a game
// in its iframe, the station sends it the station data after the players
// unlock it, and the game reports a win back to the station, which then shows
// the next clue and password.
//
//   Hunt.start(station => { ... })  // station: {options, secret} or null in free play
//   Hunt.win()                       // call when the player wins
(function () {
  "use strict";
  const embedded = window.parent !== window;
  let started = false;
  let won = false;

  // In free play, add a small button back to the game menu.
  function addHomeChip() {
    if (document.querySelector("[data-home]")) return;   // the page's own title bar has one
    const style = document.createElement("style");
    style.textContent = `.home-chip {
      position: fixed; top: 8px; right: 8px; z-index: 1000; padding: 4px 11px; border-radius: 999px;
      font: 600 13px/1.6 system-ui, sans-serif; text-decoration: none; color: #fff;
      background: rgba(20, 20, 30, 0.55); opacity: 0.75; transition: opacity 0.15s;
    }
    .home-chip:hover, .home-chip:focus-visible { opacity: 1; }`;
    document.head.append(style);
    const chip = document.createElement("a");
    chip.className = "home-chip";
    chip.href = "../index.html";
    chip.textContent = "◀ All games";
    document.body.append(chip);
  }

  window.Hunt = {
    embedded,

    start(callback) {
      if (!embedded) {
        const run = () => { addHomeChip(); callback(null); };
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
        else run();
        return;
      }
      window.addEventListener("message", event => {
        const data = event.data;
        if (event.source !== window.parent || !data || data.type !== "hunt:start" || started) return;
        started = true;
        callback(data.station || { options: {} });
      });
      window.parent.postMessage({ type: "hunt:ready" }, "*");
    },

    win() {
      if (won) return;
      won = true;
      if (embedded) window.parent.postMessage({ type: "hunt:win" }, "*");
    },

    // Read a game option with a fallback, e.g. Hunt.option(station, "tries", 7).
    option(station, name, fallback) {
      const options = (station && station.options) || {};
      return options[name] !== undefined ? options[name] : fallback;
    }
  };
})();
