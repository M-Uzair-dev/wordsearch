// =============================================================================
// timer.js — Game clock
//
// Counts up from 0:00 from the moment a game starts and updates the
// "Time" pill in the score row every second.
//
// startTimer() is called by main.js at the end of initGame().
// Calling it again (on Play Again) automatically cancels the previous
// interval before starting a fresh one.
//
// Depends on: nothing (only touches the DOM element #timer-count)
// =============================================================================

// Handle for the setInterval so we can cancel it when a new game starts.
let timerInterval = null;

// Timestamp (ms) recorded when the current game began.
let startTime = null;

// ---------------------------------------------------------------------------
// startTimer() — Reset the clock and begin counting
// ---------------------------------------------------------------------------
function startTimer() {
  // Cancel any interval from a previous game to prevent two timers running
  // at the same time if the player hits Play Again before the first one stops.
  clearInterval(timerInterval);

  startTime = Date.now();

  timerInterval = setInterval(() => {
    const totalSeconds = Math.floor((Date.now() - startTime) / 1000);
    const minutes      = Math.floor(totalSeconds / 60);
    const seconds      = totalSeconds % 60;

    // Format as M:SS (e.g. "0:09", "1:42").
    // padStart ensures seconds are always two digits.
    document.getElementById("timer-count").textContent =
      `${minutes}:${String(seconds).padStart(2, "0")}`;
  }, 1000);
}
