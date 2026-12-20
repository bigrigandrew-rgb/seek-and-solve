// Star Lights puzzle logic: the triangle board, a generator and a solver.
// No DOM here, so tools can load it in Node to test the generator.
//
// A board of side k (a triangle cut into quarters again and again) has k rows.
// Row r holds 2r + 1 small triangles, numbered left to right with j = 0..2r:
// even j point up, odd j point down. Cell index = r*r + j.
//
// Every cell lies in three bands, one for each side of the big triangle:
//   band 0..k-1     rows (horizontal), clue drawn at the left side
//   band k..2k-1    "rising" bands parallel to the left side, clue at the right side
//   band 2k..3k-1   "falling" bands parallel to the right side, clue at the bottom
(function (root) {
  "use strict";

  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  // Geometry and neighbor lists for a board of side k.
  function makeBoard(k) {
    const cells = [];
    for (let r = 0; r < k; r++) {
      for (let j = 0; j <= 2 * r; j++) {
        const up = j % 2 === 0;
        const i = up ? j / 2 : (j - 1) / 2;
        // Lattice points are [row, position]; position runs 0..row.
        const points = up ? [[r, i], [r + 1, i], [r + 1, i + 1]] : [[r, i], [r, i + 1], [r + 1, i + 1]];
        cells.push({
          r, j, up, points,
          bands: [r, k + Math.floor(j / 2), 2 * k + r - Math.ceil(j / 2)]
        });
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
    const near = cells.map(() => new Set());
    const shared = cells.map(() => new Map());
    for (const group of byPoint.values()) {
      for (const a of group) {
        for (const b of group) {
          if (a === b) continue;
          near[a].add(b);
          shared[a].set(b, (shared[a].get(b) || 0) + 1);
        }
      }
    }
    const edges = shared.map(map => [...map].filter(([, count]) => count === 2).map(([b]) => b));
    const bands = Array.from({ length: 3 * k }, () => []);
    cells.forEach((cell, index) => { for (const band of cell.bands) bands[band].push(index); });
    return { k, cells, near: near.map(set => [...set]), edges, bands };
  }

  // Place `count` stars so that no two touch, even at a corner.
  function placeStars(board, count) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const blocked = new Uint8Array(board.cells.length);
      const stars = [];
      for (const cell of shuffle(board.cells.map((_, i) => i))) {
        if (blocked[cell]) continue;
        stars.push(cell);
        blocked[cell] = 1;
        for (const other of board.near[cell]) blocked[other] = 1;
        if (stars.length === count) return stars;
      }
    }
    return null;
  }

  // Grow one connected region around each star, taking edge-sharing cells at random.
  function growRegions(board, stars) {
    const regions = Array(board.cells.length).fill(-1);
    const frontiers = stars.map((cell, color) => {
      regions[cell] = color;
      return [...board.edges[cell]];
    });
    const sizes = stars.map(() => 1);
    let left = board.cells.length - stars.length;
    while (left) {
      // Smaller regions grow first, so sizes stay fairly even.
      let color = -1;
      let best = Infinity;
      for (let c = 0; c < stars.length; c++) {
        if (!frontiers[c].length) continue;
        const score = sizes[c] + Math.random() * 3;
        if (score < best) { best = score; color = c; }
      }
      if (color < 0) return null;
      const frontier = frontiers[color];
      const pick = Math.floor(Math.random() * frontier.length);
      const cell = frontier[pick];
      frontier[pick] = frontier[frontier.length - 1];
      frontier.pop();
      if (regions[cell] !== -1) continue;
      regions[cell] = color;
      sizes[color]++;
      left--;
      for (const next of board.edges[cell]) if (regions[next] === -1) frontier.push(next);
    }
    return regions;
  }

  // Count solutions, stopping at `limit`. clues[band] is a number or null.
  function countSolutions(board, regions, clues, limit = 2) {
    const n = board.cells.length;
    const regionCount = Math.max(...regions) + 1;
    const members = Array.from({ length: regionCount }, () => []);
    regions.forEach((color, cell) => members[color].push(cell));
    const bandCount = clues.length;
    const placed = new Int32Array(bandCount);
    const blocked = new Int32Array(n);
    const filled = new Uint8Array(regionCount);
    const cellBands = board.cells.map(cell => cell.bands);
    let solutions = 0;

    function usable(cell) {
      if (blocked[cell]) return false;
      for (const band of cellBands[cell]) {
        if (clues[band] !== null && placed[band] >= clues[band]) return false;
      }
      return true;
    }

    function search(left) {
      if (!left) {
        for (let b = 0; b < bandCount; b++) if (clues[b] !== null && placed[b] !== clues[b]) return;
        solutions++;
        return;
      }
      // Each clued band must still be able to reach its number:
      // every open region can add at most one star to it.
      const reach = new Int32Array(bandCount);
      let bestRegion = -1;
      let bestOptions = null;
      for (let color = 0; color < regionCount; color++) {
        if (filled[color]) continue;
        const options = members[color].filter(usable);
        if (!options.length) return;
        const seen = new Set();
        for (const cell of options) for (const band of cellBands[cell]) seen.add(band);
        for (const band of seen) reach[band]++;
        if (!bestOptions || options.length < bestOptions.length) {
          bestRegion = color;
          bestOptions = options;
        }
      }
      for (let b = 0; b < bandCount; b++) {
        if (clues[b] !== null && placed[b] + reach[b] < clues[b]) return;
      }
      filled[bestRegion] = 1;
      for (const cell of bestOptions) {
        blocked[cell]++;
        for (const other of board.near[cell]) blocked[other]++;
        for (const band of cellBands[cell]) placed[band]++;
        search(left - 1);
        for (const band of cellBands[cell]) placed[band]--;
        for (const other of board.near[cell]) blocked[other]--;
        blocked[cell]--;
        if (solutions >= limit) break;
      }
      filled[bestRegion] = 0;
    }

    search(regionCount);
    return solutions;
  }

  // Solve the way a person would, without guessing. Returns true if every star
  // is found. depth 0 uses only direct rules; depth 1 also tries a star in a
  // tile and crosses the tile out if the direct rules then hit a contradiction.
  function solveByLogic(board, regions, clues, depth = 1) {
    const n = board.cells.length;
    const regionCount = Math.max(...regions) + 1;
    const members = Array.from({ length: regionCount }, () => []);
    regions.forEach((color, cell) => members[color].push(cell));
    const cellBands = board.cells.map(cell => cell.bands);

    // state: 0 = open, 1 = star, 2 = crossed out.
    function propagate(state) {
      let changed = true;
      while (changed) {
        changed = false;
        const place = cell => {
          state[cell] = 1;
          for (const other of members[regions[cell]]) if (other !== cell && state[other] === 0) state[other] = 2;
          for (const other of board.near[cell]) {
            if (state[other] === 1) return false;
            state[other] = 2;
          }
          changed = true;
          return true;
        };
        for (let color = 0; color < regionCount; color++) {
          let stars = 0;
          const open = [];
          for (const cell of members[color]) {
            if (state[cell] === 1) stars++;
            else if (state[cell] === 0) open.push(cell);
          }
          if (stars > 1 || (!stars && !open.length)) return false;
          if (!stars && open.length === 1 && !place(open[0])) return false;
        }
        for (let band = 0; band < clues.length; band++) {
          if (clues[band] === null) continue;
          let stars = 0;
          const open = [];
          for (const cell of board.bands[band]) {
            if (state[cell] === 1) stars++;
            else if (state[cell] === 0) open.push(cell);
          }
          const need = clues[band] - stars;
          if (need < 0) return false;
          if (need === 0) {
            for (const cell of open) { state[cell] = 2; changed = true; }
            continue;
          }
          // Each region with an open tile here can add at most one star.
          const open_regions = new Set(open.map(cell => regions[cell]));
          for (const color of [...open_regions]) {
            if (members[color].some(cell => state[cell] === 1)) open_regions.delete(color);
          }
          if (open_regions.size < need) return false;
          if (open_regions.size === need) {
            // Those regions must put their star inside this band.
            const inBand = new Set(board.bands[band]);
            for (const color of open_regions) {
              for (const cell of members[color]) {
                if (state[cell] === 0 && !inBand.has(cell)) { state[cell] = 2; changed = true; }
              }
            }
          }
        }
      }
      return true;
    }

    const state = new Uint8Array(n);
    if (!propagate(state)) return false;
    for (;;) {
      if (state.filter(s => s === 1).length === regionCount) return true;
      if (depth < 1) return false;
      let progress = false;
      for (let cell = 0; cell < n; cell++) {
        if (state[cell] !== 0) continue;
        const trial = state.slice();
        trial[cell] = 1;
        let ok = true;
        for (const other of board.near[cell]) {
          if (trial[other] === 1) ok = false;
          trial[other] = 2;
        }
        for (const other of members[regions[cell]]) if (other !== cell) trial[other] = 2;
        if (!ok || !propagate(trial)) {
          state[cell] = 2;
          progress = true;
          if (!propagate(state)) return false;
        }
      }
      if (!progress) return false;
    }
  }

  // keep: share of the removable clues to keep (0 = as few clues as possible).
  // depth: how hard the reasoning may be (see solveByLogic).
  function makePuzzle(k, stars, keep = 0, depth = 1) {
    const board = makeBoard(k);
    for (let attempt = 0; attempt < 2000; attempt++) {
      const solution = placeStars(board, stars);
      if (!solution) continue;
      const regions = growRegions(board, solution);
      if (!regions) continue;
      const full = Array(3 * k).fill(0);
      for (const cell of solution) for (const band of board.cells[cell].bands) full[band]++;
      if (!solveByLogic(board, regions, full, depth)) continue;
      const clues = [...full];
      const removable = [];
      for (const band of shuffle(full.map((_, b) => b))) {
        const saved = clues[band];
        clues[band] = null;
        if (solveByLogic(board, regions, clues, depth)) removable.push(band);
        else clues[band] = saved;
      }
      // Put back some of the removed clues for gentler levels.
      for (const band of removable.slice(0, Math.round(removable.length * keep))) clues[band] = full[band];
      return { k, regions, clues, solution: [...solution].sort((a, b) => a - b), board };
    }
    throw new Error(`Could not make a ${k}-row puzzle`);
  }

  const api = { makeBoard, placeStars, growRegions, countSolutions, solveByLogic, makePuzzle, shuffle };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.StarPuzzle = api;
})(this);
