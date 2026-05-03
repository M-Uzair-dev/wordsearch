// =============================================================================
// selection.js — Player selection logic and input event handling
//
// Handles everything from the moment the player presses the mouse button (or
// touches the screen) to the moment they release it:
//   • Tracks which cell the drag started on (the "anchor").
//   • As the pointer moves, figures out which cells are between the anchor and
//     the current cell along a straight line and highlights them.
//   • On release, hands the selected string to checkSelection() which decides
//     if it matches a word.
//
// Straight-line rule: the game only allows horizontal, vertical, and exact
// 45° diagonal selections. Any path that would create a zigzag or an off-axis
// diagonal is silently ignored — the selection simply doesn't update.
//
// Depends on: config.js (COLS), grid.js (wordGridEl, cellEls)
// =============================================================================

// ---------------------------------------------------------------------------
// Selection state
// ---------------------------------------------------------------------------

// True while the player is holding the mouse button / touching the screen.
let isSelecting = false;

// The cell element where the current drag started.
// Stays fixed until the player releases and starts a new drag.
let anchor = null;

// The currently highlighted cell elements, in order from anchor outward.
// Handed to markFound() in game.js when the player releases.
let selected = [];

// Set of word strings the player has already found this game.
// Used by checkSelection() to skip words that were already found, and by
// hints.js to avoid hinting at words that are already done.
let foundWords = new Set();

// ---------------------------------------------------------------------------
// highlight(box) — Update the visual selection from anchor to box
// ---------------------------------------------------------------------------
function highlight(box) {
  // First call of a new drag: just set the anchor and highlight that one cell.
  if (!anchor) {
    anchor  = box;
    selected = [box];
    box.classList.add("selecting");
    document.getElementById("sel-word").textContent = box.textContent;
    return;
  }

  // Read row/col coordinates stored on each element by renderGrid() in grid.js.
  const ar = +anchor.dataset.r, ac = +anchor.dataset.c;
  const br = +box.dataset.r,    bc = +box.dataset.c;

  // Delta from anchor to current cell.
  const dr = br - ar;
  const dc = bc - ac;

  // If the pointer is still on the anchor cell, do nothing.
  if (dr === 0 && dc === 0) return;

  // Enforce straight-line rule:
  // A valid path is horizontal (dr=0), vertical (dc=0), or a 45° diagonal
  // (|dr| === |dc|). Any other combination is off-axis — ignore it.
  // This means the selection won't update when the pointer crosses a cell
  // that isn't in line with the anchor, which naturally prevents zigzags.
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return;

  // Compute the unit step in each axis (values will be -1, 0, or +1).
  const len = Math.max(Math.abs(dr), Math.abs(dc));
  const ldr = dr / len;
  const ldc = dc / len;

  // Walk from anchor to box, collecting every cell along the straight line.
  const newSelected = [];
  for (let i = 0; i <= len; i++)
    newSelected.push(cellEls[(ar + i * ldr) * COLS + (ac + i * ldc)]);

  // Remove the "selecting" highlight from cells that were in the old selection
  // but are no longer in the new one (e.g. when the player drags back toward
  // the anchor). Skip cells that are already permanently found — we don't
  // want to accidentally remove their green "found" highlight.
  selected.forEach((b) => {
    if (!b.dataset.found) b.classList.remove("selecting");
  });

  // Apply highlight to every cell in the new selection.
  newSelected.forEach((b) => b.classList.add("selecting"));
  selected = newSelected;

  // Update the live "Selecting: …" preview in the right panel.
  document.getElementById("sel-word").textContent =
    newSelected.map((b) => b.textContent).join("");
}

// ---------------------------------------------------------------------------
// checkSelection() — Called on mouseup / touchend to validate the selection
// ---------------------------------------------------------------------------
function checkSelection() {
  if (!isSelecting) return;
  isSelecting = false;
  anchor      = null;

  // Reset the live preview label.
  document.getElementById("sel-word").textContent = "—";

  // Build the string the player selected and its reverse.
  // Words can be placed (and therefore found) in any direction, so we accept
  // both the forward and backward reading of the selection.
  const typed    = selected.map((b) => b.textContent).join("");
  const reversed = typed.split("").reverse().join("");

  // Look for a matching word that hasn't been found yet.
  const match = WORDS.find(
    (w) => (w === typed || w === reversed) && !foundWords.has(w)
  );

  if (match) {
    // Correct! Hand off to markFound() in game.js.
    markFound(match, [...selected]);
  } else {
    // Wrong — remove the yellow highlight from all selected cells
    // (but leave already-found cells untouched).
    selected.forEach((b) => {
      if (!b.dataset.found) b.classList.remove("selecting");
    });

    // Shake the grid card to give the player tactile feedback.
    // Only shake for selections of 2+ letters to avoid shaking on accidental
    // single-cell clicks.
    if (typed.length >= 2) {
      const gc = document.querySelector(".grid-card");
      gc.classList.add("shake");
      setTimeout(() => gc.classList.remove("shake"), 400);
    }
  }

  selected = [];
}

// ---------------------------------------------------------------------------
// Event listeners — wire up mouse and touch input to the selection functions
// ---------------------------------------------------------------------------

// MOUSE: press down on a cell → start a new selection.
wordGridEl.addEventListener("mousedown", (e) => {
  if (!e.target.classList.contains("cell")) return;
  isSelecting = true;
  anchor      = null;
  selected    = [];
  highlight(e.target);
});

// MOUSE: move while holding button → extend the selection.
wordGridEl.addEventListener("mouseover", (e) => {
  if (!isSelecting || !e.target.classList.contains("cell")) return;
  highlight(e.target);
});

// MOUSE: release anywhere on the page → validate.
// Listening on document (not just the grid) ensures we catch releases that
// happen outside the grid after the pointer drifted off the edge.
document.addEventListener("mouseup", checkSelection);

// TOUCH: finger down → start selection.
// passive:false allows e.preventDefault() which stops the page from scrolling
// while the player is trying to drag across the grid.
wordGridEl.addEventListener(
  "touchstart",
  (e) => {
    e.preventDefault();
    // elementFromPoint finds the cell under the finger, since touch events
    // fire on the element where the touch started, not where the finger is.
    const el = document.elementFromPoint(e.touches[0].clientX, e.touches[0].clientY);
    if (!el?.classList.contains("cell")) return;
    isSelecting = true;
    anchor      = null;
    selected    = [];
    highlight(el);
  },
  { passive: false }
);

// TOUCH: finger moves → extend selection.
wordGridEl.addEventListener(
  "touchmove",
  (e) => {
    e.preventDefault();
    if (!isSelecting) return;
    const el = document.elementFromPoint(e.touches[0].clientX, e.touches[0].clientY);
    if (el?.classList.contains("cell")) highlight(el);
  },
  { passive: false }
);

// TOUCH: finger lifts → validate.
document.addEventListener("touchend", checkSelection);
