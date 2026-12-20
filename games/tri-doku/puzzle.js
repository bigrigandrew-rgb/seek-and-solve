// Tri-doku puzzle logic: the triangle board, blocks, a generator and solvers.
// No DOM here, so tools can load it in Node to test the generator.
//
// A board of side k (k even) has k rows. Row r holds 2r + 1 small triangles,
// numbered left to right with j = 0..2r: even j point up, odd j point down.
// Cell index = r*r + j. The board splits into blocks of four triangles
// (the board cut one step less), and each block holds the numbers 1-4.
// Along every line of triangles (across, or along either slanted side), any
// three triangles in a row hold different numbers. Neighbors on a line share
// an edge; triangles two apart on a line point the same way and touch at a corner.
(function (root) {
  "use strict";

  const DIGITS = 4;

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
    // Block = the triangle of the half-size grid that holds the cell's center.
    // In lattice coordinates (row, position, row - position), flooring halves
    // of the center's coordinates names that triangle.
    const blockKeys = new Map();
    const blockOf = cells.map(cell => {
      const row = cell.points.reduce((s, [r]) => s + r, 0) / 3;
      const pos = cell.points.reduce((s, [, p]) => s + p, 0) / 3;
      const key = [Math.floor(row / 2), Math.floor(pos / 2), Math.floor((row - pos) / 2)].join();
      if (!blockKeys.has(key)) blockKeys.set(key, blockKeys.size);
      return blockKeys.get(key);
    });
    const blocks = Array.from({ length: blockKeys.size }, () => []);
    blockOf.forEach((block, cell) => blocks[block].push(cell));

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
    // Two apart on a line = pointing the same way and touching at a corner.
    const corners = shared.map((map, a) => [...map.keys()].filter(b => cells[a].up === cells[b].up));
    // Peers: cells that may not share a number with this one.
    const peers = cells.map((_, cell) => [...new Set([...blocks[blockOf[cell]], ...edges[cell], ...corners[cell]])]
      .filter(c => c !== cell));
    return { k, cells, blocks, blockOf, edges, peers };
  }

  // A random full board, filled by backtracking.
  function randomSolution(board) {
    const n = board.cells.length;
    const grid = new Uint8Array(n);
    const order = board.blocks.flat();
    function fill(at) {
      if (at === n) return true;
      const cell = order[at];
      for (const d of shuffle([1, 2, 3, 4])) {
        if (board.peers[cell].some(p => grid[p] === d)) continue;
        grid[cell] = d;
        if (fill(at + 1)) return true;
      }
      grid[cell] = 0;
      return false;
    }
    return fill(0) ? [...grid] : null;
  }

  // Count solutions of a grid (0 = empty), stopping at `limit`.
  function countSolutions(board, grid, limit = 2) {
    const n = board.cells.length;
    const g = grid.slice();
    let solutions = 0;
    function options(cell) {
      let mask = 0b11110;
      for (const p of board.peers[cell]) mask &= ~(1 << g[p]);
      return mask;
    }
    function search() {
      let best = -1, bestMask = 0, bestCount = 9;
      for (let c = 0; c < n; c++) {
        if (g[c]) continue;
        const mask = options(c);
        let count = 0;
        for (let d = 1; d <= DIGITS; d++) if (mask & (1 << d)) count++;
        if (!count) return;
        if (count < bestCount) { best = c; bestMask = mask; bestCount = count; }
      }
      if (best < 0) { solutions++; return; }
      for (let d = 1; d <= DIGITS && solutions < limit; d++) {
        if (!(bestMask & (1 << d))) continue;
        g[best] = d;
        search();
      }
      g[best] = 0;
    }
    search();
    return solutions;
  }

  // Solve the way a person would. Level 0: a triangle with one possible number
  // left, or a number with one possible place left in a block. Level 1 adds
  // pairs: two triangles in a block that can only be the same two numbers
  // claim them. Returns true if the board fills in completely.
  function solveByLogic(board, grid, level = 1) {
    const n = board.cells.length;
    const g = grid.slice();
    const cand = new Array(n);
    for (let c = 0; c < n; c++) {
      cand[c] = 0;
      if (g[c]) continue;
      let mask = 0b11110;
      for (const p of board.peers[c]) mask &= ~(1 << g[p]);
      cand[c] = mask;
    }
    const bits = m => { let k = 0; for (let d = 1; d <= DIGITS; d++) if (m & (1 << d)) k++; return k; };
    function place(c, d) {
      g[c] = d;
      cand[c] = 0;
      for (const p of board.peers[c]) cand[p] &= ~(1 << d);
    }
    for (;;) {
      let progress = false;
      for (let c = 0; c < n; c++) {
        if (g[c]) continue;
        if (!cand[c]) return false;
        if (bits(cand[c]) === 1) { place(c, Math.log2(cand[c])); progress = true; }
      }
      for (const block of board.blocks) {
        for (let d = 1; d <= DIGITS; d++) {
          if (block.some(c => g[c] === d)) continue;
          const spots = block.filter(c => !g[c] && cand[c] & (1 << d));
          if (!spots.length) return false;
          if (spots.length === 1) { place(spots[0], d); progress = true; }
        }
      }
      if (!progress && level >= 1) {
        for (const block of board.blocks) {
          const open = block.filter(c => !g[c]);
          for (let a = 0; a < open.length; a++) {
            for (let b = a + 1; b < open.length; b++) {
              const m = cand[open[a]];
              if (bits(m) !== 2 || cand[open[b]] !== m) continue;
              for (const c of open) {
                if (c !== open[a] && c !== open[b] && cand[c] & m) { cand[c] &= ~m; progress = true; }
              }
            }
          }
        }
      }
      if (g.every(Boolean)) return true;
      if (!progress) return false;
    }
  }

  // Remove givens one at a time while the puzzle stays solvable by logic.
  // keep: share of the removable givens to put back (gentler puzzles).
  function makePuzzle(k, keep = 0, level = 1) {
    const board = makeBoard(k);
    const solution = randomSolution(board);
    const grid = [...solution];
    const removed = [];
    for (const cell of shuffle(grid.map((_, i) => i))) {
      grid[cell] = 0;
      if (solveByLogic(board, grid, level)) removed.push(cell);
      else grid[cell] = solution[cell];
    }
    for (const cell of removed.slice(0, Math.round(removed.length * keep))) grid[cell] = solution[cell];
    return { k, givens: grid, solution, board };
  }

  const api = { makeBoard, randomSolution, countSolutions, solveByLogic, makePuzzle, shuffle };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TriPuzzle = api;
})(this);
