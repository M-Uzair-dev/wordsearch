// =============================================================================
// game.js — Found-word handling and win screen
//
// Called by selection.js whenever the player successfully selects a word.
// Responsible for:
//   • Permanently marking the found cells green.
//   • Drawing an SVG line through the found word on the grid.
//   • Checking the word off in the right-panel word list.
//   • Updating the progress bar and found counter.
//   • Showing the win screen once all words have been found.
//
// Depends on: config.js (WORDS), grid.js (wordGridEl, foundWords is in
//             selection.js but written here via closure)
// =============================================================================

// ---------------------------------------------------------------------------
// markFound(word, cells) — Permanently highlight a correctly found word
//
//   word  — the matched word string (e.g. "APPLE")
//   cells — array of <div class="cell"> elements the player selected,
//            in the order they were dragged (may be forwards or backwards)
// ---------------------------------------------------------------------------
function markFound(word, cells) {
  // Record the word so checkSelection() won't match it again.
  foundWords.add(word);

  // Swap each cell from the temporary yellow "selecting" state to the
  // permanent green "found" state.
  // dataset.found = "true" is checked by selection.js when clearing highlights
  // so it never accidentally removes the green colour.
  cells.forEach((b) => {
    b.classList.remove("selecting");
    b.classList.add("found");
    b.dataset.found = "true";
  });

  // --- Draw an SVG line through the word ---
  // The line is drawn between the centre of the first and last selected cells.
  // getBoundingClientRect() gives positions relative to the viewport, so we
  // subtract the grid's own rect to get coordinates local to the SVG canvas.
  const svg      = document.getElementById("lines-svg");
  const gridRect = wordGridEl.getBoundingClientRect();
  const fr       = cells[0].getBoundingClientRect();                  // first cell
  const lr       = cells[cells.length - 1].getBoundingClientRect();  // last cell

  const ln = document.createElementNS("http://www.w3.org/2000/svg", "line");
  ln.setAttribute("x1", fr.left - gridRect.left + fr.width  / 2);
  ln.setAttribute("y1", fr.top  - gridRect.top  + fr.height / 2);
  ln.setAttribute("x2", lr.left - gridRect.left + lr.width  / 2);
  ln.setAttribute("y2", lr.top  - gridRect.top  + lr.height / 2);
  ln.setAttribute("stroke",       "#4CAF50");
  ln.setAttribute("stroke-width", Math.round(fr.width * 0.78)); // ~78% of cell width
  ln.setAttribute("stroke-linecap", "round");
  ln.setAttribute("opacity",      "0.45");
  ln.classList.add("found-line"); // CSS animates the dash-draw on entry
  svg.appendChild(ln);

  // --- Check word off in the right panel ---
  // renderWordList() in grid.js gave each item id="w-WORD"; adding class "done"
  // triggers the CSS transition that turns it green with a strikethrough.
  const wi = document.getElementById(`w-${word}`);
  if (wi) wi.classList.add("done");

  // --- Update progress bar and found counter ---
  const pct = Math.round((foundWords.size / WORDS.length) * 100);
  document.getElementById("prog-fill").style.width  = pct + "%";
  document.getElementById("prog-text").textContent  = pct + "%";
  document.getElementById("found-count").textContent = foundWords.size;

  // --- Check for win ---
  // Small delay so the player can see the last word highlight before the
  // win screen appears on top of it.
  if (foundWords.size === WORDS.length) setTimeout(showWin, 700);
}

// ---------------------------------------------------------------------------
// showWin() — Display the celebration overlay with falling confetti
// ---------------------------------------------------------------------------
function showWin() {
  const cel  = document.getElementById("celebration");
  cel.classList.add("active"); // triggers the CSS fade-in

  // Create 70 confetti pieces with randomised size, colour, speed, and delay.
  const cols = ["#FF6B9D", "#4EC9F0", "#FFD93D", "#6BCB77", "#B39DDB", "#FF9A3C"];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement("div");
    p.className = "confetti-piece";
    p.style.cssText = `
      left:             ${Math.random() * 100}%;
      top:              -16px;
      background:       ${cols[i % cols.length]};
      width:            ${7  + Math.random() * 10}px;
      height:           ${7  + Math.random() * 10}px;
      border-radius:    ${Math.random() > 0.5 ? "50%" : "3px"};
      animation-duration:  ${2.2 + Math.random() * 2.5}s;
      animation-delay:     ${Math.random() * 1.8}s;
    `;
    cel.appendChild(p);
  }
}
