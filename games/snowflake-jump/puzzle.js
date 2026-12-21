// Snowflake Jump puzzle logic: the triangle board, jumps, a generator and a solver.
// No DOM here, so tools can load it in Node to test the generator.
//
// A board of side k has k rows. Row r holds 2r + 1 small triangles, numbered
// left to right with j = 0..2r: even j point up, odd j point down.
// Cell index = r*r + j.
//
// A jump: a snowflake on triangle `from` hops over a snowflake on a triangle
// `over` that shares an edge with it, onto an empty triangle `to` that shares
// another edge of `over`. The snowflake on `over` is taken off. The snowflake
// lands on a triangle pointing the same way it started.
(function (root) {
  "use strict";

  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  function makeBoard(k) {
    const cells = [];
    for (let r = 0; r < k; r++) {
      for (let j = 0; j <= 2 * r; j++) {
        const up = j % 2 === 0;
        const i = up ? j / 2 : (j - 1) / 2;
        // Lattice points are [row, position]; position runs 0..row.
        const points = up ? [[r, i], [r + 1, i], [r + 1, i + 1]] : [[r, i], [r, i + 1], [r + 1, i + 1]];
        cells.push({ r, j, up, points });
      }
    }
    const byPoint = new Map();
    cells.forEach((cell, index) => {
      for (const [r, p] of cell.points) {
        const key = r * 1000 + p;
        if (!byPoint.has(key)) byPoint.set(key, []);
        byPoint.get(key).push(index);
      }
    });
    const shared = cells.map(() => new Map());
    for (const group of byPoint.values()) {
      for (const a of group) for (const b of group) if (a !== b) shared[a].set(b, (shared[a].get(b) || 0) + 1);
    }
    const edges = shared.map(map => [...map].filter(([, n]) => n === 2).map(([b]) => b));
    const jumps = [];
    edges.forEach((list, from) => {
      for (const over of list) for (const to of edges[over]) if (to !== from) jumps.push({ from, over, to });
    });
    return { k, cells, edges, jumps };
  }

  function legalJumps(board, filled) {
    return board.jumps.filter(m => filled[m.from] && filled[m.over] && !filled[m.to]);
  }

  // Can this position be cleared down to one snowflake on `target`?
  // Returns a list of jumps that does it, or null.
  function solve(board, filled, target, budget = 200000) {
    const seen = new Set();
    const path = [];
    const state = filled.slice();
    let left = state.reduce((s, x) => s + x, 0);
    let steps = 0;
    function search() {
      if (left === 1) return state[target] === 1;
      if (++steps > budget) throw new Error("budget");
      const key = state.join("");
      if (seen.has(key)) return false;
      seen.add(key);
      for (const m of board.jumps) {
        if (!state[m.from] || !state[m.over] || state[m.to]) continue;
        state[m.from] = 0; state[m.over] = 0; state[m.to] = 1; left--;
        path.push(m);
        if (search()) return true;
        path.pop();
        state[m.from] = 1; state[m.over] = 1; state[m.to] = 0; left++;
      }
      return false;
    }
    try {
      return search() ? path : null;
    } catch {
      return null;
    }
  }

  // Share of random games (each jump picked at random) that win: lower is harder.
  function randomWinRate(board, filled, target, games = 300) {
    let wins = 0;
    for (let g = 0; g < games; g++) {
      const state = filled.slice();
      for (;;) {
        const options = legalJumps(board, state);
        if (!options.length) break;
        const m = options[Math.floor(Math.random() * options.length)];
        state[m.from] = 0; state[m.over] = 0; state[m.to] = 1;
      }
      if (state.reduce((s, x) => s + x, 0) === 1 && state[target]) wins++;
    }
    return wins / games;
  }

  // Build a puzzle backwards: one snowflake on the target, then `count - 1`
  // jumps played in reverse (a snowflake on `to` hops back to `from` and puts
  // a snowflake back on `over`). The result can always be solved.
  // pick: "easy" keeps the candidate random play wins most often, "hard" the least.
  function makePuzzle(k, count, { pick = "easy", candidates = 8, target = 0 } = {}) {
    const board = makeBoard(k);
    let best = null;
    let found = 0;
    for (let attempt = 0; attempt < 500 && found < candidates; attempt++) {
      const filled = Array(board.cells.length).fill(0);
      filled[target] = 1;
      let ok = true;
      for (let step = 1; step < count; step++) {
        const options = board.jumps.filter(m => filled[m.to] && !filled[m.over] && !filled[m.from]);
        if (!options.length) { ok = false; break; }
        const m = options[Math.floor(Math.random() * options.length)];
        filled[m.to] = 0; filled[m.over] = 1; filled[m.from] = 1;
      }
      // A snowflake already on the target at the start makes the goal look done.
      if (!ok || filled[target]) continue;
      found++;
      const rate = randomWinRate(board, filled, target, 200);
      if (!best || (pick === "easy" ? rate > best.rate : rate < best.rate)) best = { k, filled, target, rate };
    }
    if (!best) throw new Error(`Could not make a puzzle with ${count} snowflakes`);
    return best;
  }

  // The classic start: every triangle full but one. Picks an empty triangle
  // from which the last snowflake can still reach the target.
  function makeFullPuzzle(k, target = 0) {
    const board = makeBoard(k);
    for (const hole of shuffle(board.cells.map((_, i) => i))) {
      const filled = Array(board.cells.length).fill(1);
      filled[hole] = 0;
      if (solve(board, filled, target)) return { k, filled, target, rate: 0 };
    }
    throw new Error("No full-board start can reach the target");
  }

  const api = { makeBoard, legalJumps, solve, randomWinRate, makePuzzle, makeFullPuzzle, shuffle };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.JumpPuzzle = api;
})(this);
