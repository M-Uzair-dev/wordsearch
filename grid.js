// =============================================================================
// grid.js — Grid construction and rendering
//
// Responsible for two separate jobs:
//   1. BUILD  — Filling a 2-D data array (gridData) with words + random letters.
//   2. RENDER — Turning that data array into actual DOM <div> elements the
//               player can see and interact with.
//
// Depends on: config.js  (ROWS, COLS, WORDS, DIRS must be loaded first)
// =============================================================================

// ---------------------------------------------------------------------------
// Shared state — these variables are read by selection.js and game.js
// ---------------------------------------------------------------------------

// 2-D array [row][col] storing one lowercase letter per cell.
// Rebuilt from scratch every time initGame() is called.
let gridData = [];

// Maps each word (e.g. "APPLE") to the list of [row, col] pairs it occupies,
// in order from first letter to last.
// Example: { "CAT": [[2,3],[2,4],[2,5]], ... }
// Used by hints.js to know which cell to highlight for a given word.
let wordPlacements = {};

// Flat array of every <div class="cell"> element in DOM order.
// Index formula: cellEls[row * COLS + col]
// Having a flat array lets us look up any cell by coordinates in O(1)
// without querying the DOM each time.
let cellEls = [];

// Cached reference to the grid container element.
// Shared with selection.js (event listeners) and game.js (SVG line drawing).
const wordGridEl = document.getElementById("word-grid");

// ---------------------------------------------------------------------------
// buildGrid() — Populate gridData and wordPlacements
// ---------------------------------------------------------------------------
function buildGrid() {
  // Start with an empty ROWS×COLS grid (empty string = unfilled cell).
  gridData = Array.from({ length: ROWS }, () => Array(COLS).fill(""));
  wordPlacements = {};

  // Shuffle the word list so placement order is random each game.
  // Words placed first get first pick of space; shuffling makes sure the
  // same word doesn't always end up in the best spot.
  const shuffled = [...WORDS].sort(() => Math.random() - 0.5);
  const dirKeys  = Object.keys(DIRS);

  for (const word of shuffled) {
    let placed = false;
    let tries  = 0;

    // Keep picking random positions and directions until the word fits,
    // or give up after 400 attempts (prevents an infinite loop on very
    // crowded grids, though it should never be needed at 12×12 / 10 words).
    while (!placed && tries++ < 400) {
      // Pick a random direction from DIRS.
      const [dr, dc] = DIRS[dirKeys[Math.floor(Math.random() * dirKeys.length)]];
      const len = word.length;

      // Calculate the valid range of starting positions so the word doesn't
      // walk off the edge of the grid.
      //   If the direction is positive (+1), the start must leave room for
      //   the whole word before the far edge.
      //   If the direction is negative (-1), the start must be far enough
      //   from the near edge that going backwards still stays in bounds.
      const rMin = dr < 0 ? len - 1 : 0;
      const rMax = dr > 0 ? ROWS - len : dr < 0 ? len - 1 : ROWS - 1;
      const cMin = dc < 0 ? len - 1 : 0;
      const cMax = dc > 0 ? COLS - len : dc < 0 ? len - 1 : COLS - 1;

      // Skip this direction if there is literally no valid starting row/col
      // (can happen for very long words in a small grid).
      if (rMax < rMin || cMax < cMin) continue;

      // Pick a random starting cell within the valid range.
      const r0 = rMin + Math.floor(Math.random() * (rMax - rMin + 1));
      const c0 = cMin + Math.floor(Math.random() * (cMax - cMin + 1));

      // Walk the word letter-by-letter to check every cell it would occupy.
      const cells = [];
      let ok = true;
      for (let i = 0; i < len; i++) {
        const r = r0 + dr * i;
        const c = c0 + dc * i;

        // A cell is only a conflict if it already holds a DIFFERENT letter.
        // If it holds the same letter (two words crossing), that's fine —
        // shared letters are allowed and make the puzzle look more natural.
        if (gridData[r][c] !== "" && gridData[r][c] !== word[i]) {
          ok = false;
          break;
        }
        cells.push([r, c]);
      }

      if (ok) {
        // Write each letter into gridData and record the placement.
        cells.forEach(([r, c], i) => (gridData[r][c] = word[i]));
        wordPlacements[word] = cells;
        placed = true;
      }
    }
  }

  // Fill every cell that wasn't claimed by a word with a random letter.
  // This makes the grid look full and hides the words among noise.
  const abc = "abcdefghijklmnopqrstuvwxyz";
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (!gridData[r][c]) gridData[r][c] = abc[Math.floor(Math.random() * 26)];
}

// ---------------------------------------------------------------------------
// renderGrid() — Create a <div class="cell"> for every cell in gridData
// ---------------------------------------------------------------------------
function renderGrid() {
  // Preserve the <svg id="lines-svg"> element before wiping innerHTML —
  // it lives inside wordGridEl and we re-attach it so found-word lines
  // drawn by game.js persist across re-renders (though initGame clears them).
  const svg = document.getElementById("lines-svg");
  wordGridEl.innerHTML = "";
  wordGridEl.appendChild(svg);
  svg.innerHTML = ""; // clear any leftover lines from a previous game
  cellEls = [];

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const el = document.createElement("div");
      el.className   = "cell";
      el.textContent = gridData[r][c].toUpperCase(); // always show uppercase

      // Store coordinates as data attributes so selection.js can read them
      // directly from the element without needing to search the cellEls array.
      el.dataset.r = r;
      el.dataset.c = c;

      wordGridEl.appendChild(el);
      cellEls.push(el); // keep a flat reference for O(1) coordinate lookup
    }
  }
}

// ---------------------------------------------------------------------------
// renderWordList() — Populate the right-panel word list from WORDS
// ---------------------------------------------------------------------------
function renderWordList() {
  const listEl = document.getElementById("word-list");
  listEl.innerHTML = "";

  // Update the "X / Y" found counter's denominator (numerator is updated in
  // game.js whenever a word is found).
  document.getElementById("total-count").textContent = WORDS.length;

  WORDS.forEach((w) => {
    const d = document.createElement("div");
    d.className = "word-item";
    d.id        = `w-${w}`; // used by game.js: document.getElementById(`w-${word}`)

    // The check circle starts empty/grey; game.js adds class "done" to turn
    // it green with a checkmark when the word is found.
    d.innerHTML = `<div class="check">✓</div><span class="wt">${w}</span>`;
    listEl.appendChild(d);
  });
}
