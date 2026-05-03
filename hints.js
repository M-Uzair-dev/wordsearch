// =============================================================================
// hints.js — Hint system
//
// Gives the player a nudge by briefly glowing the first letter of a random
// unfound word. The player has a limited number of hints per game.
//
// useHint() is called from the "Use a Hint!" button in index.html via onclick.
// It is also called by main.js during initGame() to reset the count.
//
// Depends on: config.js (WORDS, COLS), grid.js (wordPlacements, cellEls),
//             selection.js (foundWords)
// =============================================================================

// How many hints the player has left this game.
// Set high for development so hints don't run out during testing.
let hintCount = 100;

// ---------------------------------------------------------------------------
// useHint() — Highlight the first letter of a random unfound word
// ---------------------------------------------------------------------------
function useHint() {
  // Do nothing if the player has used all their hints.
  if (hintCount <= 0) return;

  // Build a list of words that haven't been found yet.
  // foundWords lives in selection.js and is shared via global scope.
  const unfound = WORDS.filter((w) => !foundWords.has(w));
  if (!unfound.length) return; // all words already found — shouldn't happen

  // Pick a random unfound word to hint at.
  const word  = unfound[Math.floor(Math.random() * unfound.length)];

  // wordPlacements[word] is an array of [row, col] pairs recorded by
  // buildGrid() in grid.js. Index 0 is the first letter of the word.
  const cells = wordPlacements[word];
  if (!cells) return; // safety check in case placement failed

  // Deduct the hint and update the counter in the score row.
  hintCount--;
  document.getElementById("hints-count").textContent = hintCount;

  // Disable the button once the last hint is used.
  if (!hintCount) document.getElementById("hint-btn").disabled = true;

  // Look up the DOM element for the first letter of the hinted word.
  // cellEls is the flat array built by renderGrid() in grid.js.
  const el = cellEls[cells[0][0] * COLS + cells[0][1]];
  if (!el) return;

  // Add the CSS class that triggers the glowing pulse animation.
  // Remove it after 5 seconds so the grid goes back to normal.
  el.classList.add("hint-glow");
  setTimeout(() => el.classList.remove("hint-glow"), 5000);
}
