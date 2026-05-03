// =============================================================================
// config.js — Game-wide constants
//
// All the values that control the game's rules and content live here.
// Change anything in this file and the rest of the code adapts automatically
// without you needing to touch grid.js, selection.js, or any other file.
// =============================================================================

// Number of rows and columns in the letter grid.
// Both must match the CSS  grid-template-columns / grid-template-rows repeat()
// value in style.css (currently set to 12 there too).
const ROWS = 12;
const COLS = 12;

// The words the player has to find.
// Rules:
//   - Must be UPPERCASE (the grid is built and compared in uppercase).
//   - Each word must be shorter than both ROWS and COLS so it can always fit.
//   - Fewer words = easier game; more words = harder game.
const WORDS = [
  "APPLE", "GRAPE", "OWL",
  "CAT",   "DOG",   "SUN",
  "STAR",  "FISH",  "MOON", "LOVE",
];

// The 8 directions a word can be placed in the grid.
// Each entry maps a human-readable name to a [rowDelta, colDelta] step.
//   [0,  1] means "move right one column each letter"
//   [1,  1] means "move down-right diagonally each letter"
//   [-1,-1] means "move up-left diagonally each letter"  ...etc.
// Having all 8 directions means words can go in any straight line,
// including all four diagonals.
const DIRS = {
  right:        [ 0,  1],
  left:         [ 0, -1],
  down:         [ 1,  0],
  up:           [-1,  0],
  "down-right": [ 1,  1],
  "down-left":  [ 1, -1],
  "up-right":   [-1,  1],
  "up-left":    [-1, -1],
};
