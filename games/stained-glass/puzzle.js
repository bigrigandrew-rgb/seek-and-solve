"use strict";
// Stained Glass puzzle logic: no two panes that share a side may match, using four colors.
// A color set is a 4-bit mask. A board is a list of neighbor lists, one per pane.
(function () {
  const ALL = 15;
  const bits = mask => (mask & 1) + (mask >> 1 & 1) + (mask >> 2 & 1) + (mask >> 3 & 1);
  const only = mask => 31 - Math.clz32(mask);

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // The colors each empty pane can still take, given the colored ones (-1 = empty).
  function options(near, colors) {
    return near.map((list, pane) => {
      if (colors[pane] >= 0) return 1 << colors[pane];
      let mask = ALL;
      for (const other of list) if (colors[other] >= 0) mask &= ~(1 << colors[other]);
      return mask;
    });
  }

  // Solve the way a player would, without guessing. Depth 0: a pane with one color left.
  // Depth 1 also uses pairs: two touching panes that share the same two colors use both of
  // them up, so no pane touching both can have either.
  function solve(near, givens, depth) {
    const colors = givens.slice();
    const masks = options(near, colors);
    const place = (pane, color) => {
      colors[pane] = color;
      masks[pane] = 1 << color;
      for (const other of near[pane]) if (colors[other] < 0) masks[other] &= ~(1 << color);
    };
    let pairs = 0;
    for (;;) {
      const single = masks.findIndex((m, pane) => colors[pane] < 0 && bits(m) === 1);
      if (single >= 0) { place(single, only(masks[single])); continue; }
      if (depth < 1 || !usePair()) break;
      pairs++;
    }
    return { colors, pairs, solved: colors.every(c => c >= 0) };

    function usePair() {
      for (let a = 0; a < near.length; a++) {
        if (colors[a] >= 0 || bits(masks[a]) !== 2) continue;
        for (const b of near[a]) {
          if (colors[b] >= 0 || masks[b] !== masks[a]) continue;
          let changed = false;
          for (const other of near[a]) {
            if (colors[other] < 0 && near[b].includes(other) && masks[other] & masks[a]) {
              masks[other] &= ~masks[a];
              changed = true;
            }
          }
          if (changed) return true;
        }
      }
      return false;
    }
  }

  // A random way to color the whole window.
  function fill(near) {
    const colors = near.map(() => -1);
    // Busy panes first, so dead ends show up early.
    const order = shuffle(near.map((_, i) => i)).sort((a, b) => near[b].length - near[a].length);
    const place = at => {
      if (at === order.length) return true;
      const pane = order[at];
      for (const color of shuffle([0, 1, 2, 3])) {
        if (near[pane].some(other => colors[other] === color)) continue;
        colors[pane] = color;
        if (place(at + 1)) return true;
      }
      colors[pane] = -1;
      return false;
    };
    place(0);
    return colors;
  }

  // Take colors away while the rest can still be worked out.
  function carve(near, solution, depth) {
    const givens = solution.slice();
    for (const pane of shuffle(near.map((_, i) => i))) {
      givens[pane] = -1;
      if (!solve(near, givens, depth).solved) givens[pane] = solution[pane];
    }
    return givens;
  }

  // depth: which rules the player needs. extra: given panes added back. tries: how many
  // puzzles to make, keeping the one with the fewest givens (and then the most pairs).
  function makePuzzle(near, { depth = 0, extra = 0, tries = 1 } = {}) {
    let best = null;
    for (let t = 0; t < tries; t++) {
      const solution = fill(near);
      const givens = carve(near, solution, depth);
      const count = givens.filter(c => c >= 0).length;
      const score = count - solve(near, givens, depth).pairs;
      if (!best || score < best.score) best = { solution, givens, score };
    }
    const { solution, givens } = best;
    const hidden = shuffle(givens.flatMap((c, pane) => (c < 0 ? [pane] : [])));
    for (const pane of hidden.slice(0, extra)) givens[pane] = solution[pane];
    return { solution, givens };
  }

  const api = { options, solve, makePuzzle, bits, only };
  if (typeof module !== "undefined") module.exports = api;
  else window.GlassPuzzle = api;
})();
