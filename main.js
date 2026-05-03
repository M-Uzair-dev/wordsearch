// =============================================================================
// main.js — Entry point
//
// initGame() is the single function that (re)starts a complete game from
// scratch. It resets every piece of state across all modules, then calls
// each module's setup function in the correct order.
//
// It is called once automatically when the page loads, and again when the
// player clicks "Play Again!" on the win screen (via onclick="initGame()" in
// index.html).
//
// Load order in index.html must be:
//   config.js → grid.js → selection.js → game.js → timer.js → hints.js → main.js
//
// Depends on: all other files
// =============================================================================

function initGame() {
  // --- Reset selection state (selection.js) ---
  foundWords.clear();   // forget every word found in the previous game
  isSelecting = false;  // cancel any drag that was in progress
  anchor      = null;
  selected    = [];

  // --- Reset hints (hints.js) ---
  hintCount = 100;
  document.getElementById("hints-count").textContent = 100;
  document.getElementById("hint-btn").disabled       = false;

  // --- Reset score row UI ---
  document.getElementById("found-count").textContent  = 0;
  document.getElementById("prog-fill").style.width    = "0%";
  document.getElementById("prog-text").textContent    = "0%";

  // --- Reset the live selection preview label ---
  document.getElementById("sel-word").textContent = "—";

  // --- Reset the timer display (timer.js will restart the clock below) ---
  document.getElementById("timer-count").textContent = "0:00";

  // --- Hide win screen and remove old confetti pieces (game.js) ---
  document.getElementById("celebration").classList.remove("active");
  document.querySelectorAll(".confetti-piece").forEach((p) => p.remove());

  // --- Build and render a fresh grid (grid.js) ---
  buildGrid();      // fills gridData and wordPlacements with new random data
  renderGrid();     // creates the <div class="cell"> elements in the DOM
  renderWordList(); // populates the right-panel word list from WORDS

  // --- Start the game clock (timer.js) ---
  startTimer();
}

// Kick off the first game as soon as the page has loaded all scripts.
initGame();
