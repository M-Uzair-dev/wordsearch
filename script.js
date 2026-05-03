// --- config ---
const ROWS = 12;
const COLS = 12;
const WORDS = [
  "APPLE", "GRAPE", "OWL",
  "CAT",   "DOG",   "SUN",
  "STAR",  "FISH",  "MOON", "LOVE",
];
const DIRS = {
  right: [0, 1],
  down: [1, 0],
  "down-right": [1, 1],
  left: [0, -1],
  up: [-1, 0],
  "down-left": [1, -1],
  "up-left": [-1, -1],
  "up-right": [-1, 1],
};

// --- grid data ---
let gridData = [];
let wordPlacements = {}; // word -> [[r,c], ...]

function buildGrid() {
  gridData = Array.from({ length: ROWS }, () => Array(COLS).fill(""));
  wordPlacements = {};

  const shuffled = [...WORDS].sort(() => Math.random() - 0.5);
  const dirKeys = Object.keys(DIRS);

  for (const word of shuffled) {
    let placed = false,
      tries = 0;
    while (!placed && tries++ < 400) {
      const [dr, dc] =
        DIRS[dirKeys[Math.floor(Math.random() * dirKeys.length)]];
      const len = word.length;
      const rMin = dr < 0 ? len - 1 : 0;
      const rMax = dr > 0 ? ROWS - len : dr < 0 ? len - 1 : ROWS - 1;
      const cMin = dc < 0 ? len - 1 : 0;
      const cMax = dc > 0 ? COLS - len : dc < 0 ? len - 1 : COLS - 1;
      if (rMax < rMin || cMax < cMin) continue;
      const r0 = rMin + Math.floor(Math.random() * (rMax - rMin + 1));
      const c0 = cMin + Math.floor(Math.random() * (cMax - cMin + 1));
      const cells = [];
      let ok = true;
      for (let i = 0; i < len; i++) {
        const r = r0 + dr * i,
          c = c0 + dc * i;
        if (gridData[r][c] !== "" && gridData[r][c] !== word[i]) {
          ok = false;
          break;
        }
        cells.push([r, c]);
      }
      if (ok) {
        cells.forEach(([r, c], i) => (gridData[r][c] = word[i]));
        wordPlacements[word] = cells;
        placed = true;
      }
    }
  }

  const abc = "abcdefghijklmnopqrstuvwxyz";
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (!gridData[r][c]) gridData[r][c] = abc[Math.floor(Math.random() * 26)];
}

// --- render ---
const wordGridEl = document.getElementById("word-grid");
let cellEls = []; // flat: cellEls[r * COLS + c]

function renderGrid() {
  const svg = document.getElementById("lines-svg");
  wordGridEl.innerHTML = "";
  wordGridEl.appendChild(svg);
  svg.innerHTML = "";
  cellEls = [];

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const el = document.createElement("div");
      el.className = "cell";
      el.textContent = gridData[r][c].toUpperCase();
      el.dataset.r = r;
      el.dataset.c = c;
      wordGridEl.appendChild(el);
      cellEls.push(el);
    }
  }
}

function renderWordList() {
  const listEl = document.getElementById("word-list");
  listEl.innerHTML = "";
  document.getElementById("total-count").textContent = WORDS.length;
  WORDS.forEach((w) => {
    const d = document.createElement("div");
    d.className = "word-item";
    d.id = `w-${w}`;
    d.innerHTML = `<div class="check">✓</div><span class="wt">${w}</span>`;
    listEl.appendChild(d);
  });
}

// --- selection (straight lines only) ---
let isSelecting = false;
let anchor = null;
let selected = [];
let foundWords = new Set();

function highlight(box) {
  if (!anchor) {
    anchor = box;
    selected = [box];
    box.classList.add("selecting");
    document.getElementById("sel-word").textContent = box.textContent;
    return;
  }

  const ar = +anchor.dataset.r,
    ac = +anchor.dataset.c;
  const br = +box.dataset.r,
    bc = +box.dataset.c;
  const dr = br - ar,
    dc = bc - ac;

  if (dr === 0 && dc === 0) return;
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return;

  const len = Math.max(Math.abs(dr), Math.abs(dc));
  const ldr = dr / len,
    ldc = dc / len;

  const newSelected = [];
  for (let i = 0; i <= len; i++)
    newSelected.push(cellEls[(ar + i * ldr) * COLS + (ac + i * ldc)]);

  selected.forEach((b) => {
    if (!b.dataset.found) b.classList.remove("selecting");
  });
  newSelected.forEach((b) => b.classList.add("selecting"));
  selected = newSelected;

  document.getElementById("sel-word").textContent = newSelected
    .map((b) => b.textContent)
    .join("");
}

// --- events ---
wordGridEl.addEventListener("mousedown", (e) => {
  if (!e.target.classList.contains("cell")) return;
  isSelecting = true;
  anchor = null;
  selected = [];
  highlight(e.target);
});

wordGridEl.addEventListener("mouseover", (e) => {
  if (!isSelecting || !e.target.classList.contains("cell")) return;
  highlight(e.target);
});

document.addEventListener("mouseup", checkSelection);

wordGridEl.addEventListener(
  "touchstart",
  (e) => {
    e.preventDefault();
    const el = document.elementFromPoint(
      e.touches[0].clientX,
      e.touches[0].clientY,
    );
    if (!el?.classList.contains("cell")) return;
    isSelecting = true;
    anchor = null;
    selected = [];
    highlight(el);
  },
  { passive: false },
);

wordGridEl.addEventListener(
  "touchmove",
  (e) => {
    e.preventDefault();
    if (!isSelecting) return;
    const el = document.elementFromPoint(
      e.touches[0].clientX,
      e.touches[0].clientY,
    );
    if (el?.classList.contains("cell")) highlight(el);
  },
  { passive: false },
);

document.addEventListener("touchend", checkSelection);

function checkSelection() {
  if (!isSelecting) return;
  isSelecting = false;
  anchor = null;
  document.getElementById("sel-word").textContent = "—";

  const typed = selected.map((b) => b.textContent).join("");
  const reversed = typed.split("").reverse().join("");
  const match = WORDS.find(
    (w) => (w === typed || w === reversed) && !foundWords.has(w),
  );

  if (match) {
    markFound(match, [...selected]);
  } else {
    selected.forEach((b) => {
      if (!b.dataset.found) b.classList.remove("selecting");
    });
    if (typed.length >= 2) {
      const gc = document.querySelector(".grid-card");
      gc.classList.add("shake");
      setTimeout(() => gc.classList.remove("shake"), 400);
    }
  }
  selected = [];
}

// --- mark found ---
function markFound(word, cells) {
  foundWords.add(word);

  cells.forEach((b) => {
    b.classList.remove("selecting");
    b.classList.add("found");
    b.dataset.found = "true";
  });

  // SVG line from first to last cell
  const svg = document.getElementById("lines-svg");
  const gridRect = wordGridEl.getBoundingClientRect();
  const fr = cells[0].getBoundingClientRect();
  const lr = cells[cells.length - 1].getBoundingClientRect();
  const ln = document.createElementNS("http://www.w3.org/2000/svg", "line");
  ln.setAttribute("x1", fr.left - gridRect.left + fr.width / 2);
  ln.setAttribute("y1", fr.top - gridRect.top + fr.height / 2);
  ln.setAttribute("x2", lr.left - gridRect.left + lr.width / 2);
  ln.setAttribute("y2", lr.top - gridRect.top + lr.height / 2);
  ln.setAttribute("stroke", "#4CAF50");
  ln.setAttribute("stroke-width", Math.round(fr.width * 0.78));
  ln.setAttribute("stroke-linecap", "round");
  ln.setAttribute("opacity", "0.45");
  ln.classList.add("found-line");
  svg.appendChild(ln);

  // Word list
  const wi = document.getElementById(`w-${word}`);
  if (wi) wi.classList.add("done");

  // Progress
  const pct = Math.round((foundWords.size / WORDS.length) * 100);
  document.getElementById("prog-fill").style.width = pct + "%";
  document.getElementById("prog-text").textContent = pct + "%";
  document.getElementById("found-count").textContent = foundWords.size;

  if (foundWords.size === WORDS.length) setTimeout(showWin, 700);
}

// --- win screen ---
function showWin() {
  const cel = document.getElementById("celebration");
  cel.classList.add("active");
  const cols = [
    "#FF6B9D",
    "#4EC9F0",
    "#FFD93D",
    "#6BCB77",
    "#B39DDB",
    "#FF9A3C",
  ];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement("div");
    p.className = "confetti-piece";
    p.style.cssText = `left:${Math.random() * 100}%;top:-16px;
      background:${cols[i % cols.length]};
      width:${7 + Math.random() * 10}px;height:${7 + Math.random() * 10}px;
      border-radius:${Math.random() > 0.5 ? "50%" : "3px"};
      animation-duration:${2.2 + Math.random() * 2.5}s;
      animation-delay:${Math.random() * 1.8}s;`;
    cel.appendChild(p);
  }
}

// --- timer ---
let timerInterval = null;
let startTime = null;

function startTimer() {
  clearInterval(timerInterval);
  startTime = Date.now();
  timerInterval = setInterval(() => {
    const s = Math.floor((Date.now() - startTime) / 1000);
    document.getElementById("timer-count").textContent =
      `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }, 1000);
}

// --- hints ---
let hintCount = 100;

function useHint() {
  if (hintCount <= 0) return;
  const unfound = WORDS.filter((w) => !foundWords.has(w));
  if (!unfound.length) return;
  const word = unfound[Math.floor(Math.random() * unfound.length)];
  const cells = wordPlacements[word];
  if (!cells) return;
  hintCount--;
  document.getElementById("hints-count").textContent = hintCount;
  if (!hintCount) document.getElementById("hint-btn").disabled = true;
  const el = cellEls[cells[0][0] * COLS + cells[0][1]];
  if (el) {
    el.classList.add("hint-glow");
    setTimeout(() => el.classList.remove("hint-glow"), 5000);
  }
}

// --- init ---
function initGame() {
  foundWords.clear();
  isSelecting = false;
  anchor = null;
  selected = [];
  hintCount = 100;
  document.getElementById("hints-count").textContent = 100;
  document.getElementById("hint-btn").disabled = false;
  document.getElementById("found-count").textContent = 0;
  document.getElementById("prog-fill").style.width = "0%";
  document.getElementById("prog-text").textContent = "0%";
  document.getElementById("sel-word").textContent = "—";
  document.getElementById("timer-count").textContent = "0:00";
  document.getElementById("celebration").classList.remove("active");
  document.querySelectorAll(".confetti-piece").forEach((p) => p.remove());

  buildGrid();
  renderGrid();
  renderWordList();
  startTimer();
}

initGame();
