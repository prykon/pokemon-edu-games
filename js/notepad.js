let notepadOpen = false;
let notepadColor = '#2b2b2b';
let notepadWidth = 5;
let notepadStrokes = [];
let notepadCurrentStroke = null;
let notepadCtx = null;

function setupNotepad() {
  document.getElementById('btn-toggle-notepad').addEventListener('click', () => {
    hideNotepadHint();
    notepadOpen = !notepadOpen;
    document.getElementById('notepad').hidden = !notepadOpen;
    document.getElementById('battle-box').classList.toggle('notepad-mode', notepadOpen);
    if (notepadOpen) requestAnimationFrame(layoutNotepad);
  });
  document.getElementById('notepad-hint-close').addEventListener('click', hideNotepadHint);

  document.querySelectorAll('.color-dot').forEach(btn => {
    btn.addEventListener('click', () => {
      notepadColor = btn.getAttribute('data-color');
      document.querySelectorAll('.color-dot').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  });

  document.querySelectorAll('.width-dot').forEach(btn => {
    btn.addEventListener('click', () => {
      notepadWidth = Number(btn.getAttribute('data-width'));
      document.querySelectorAll('.width-dot').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  });

  document.getElementById('notepad-undo').addEventListener('click', () => {
    notepadStrokes.pop();
    redrawNotepad();
  });
  document.getElementById('notepad-clear').addEventListener('click', () => {
    notepadStrokes = [];
    redrawNotepad();
  });

  const canvas = document.getElementById('notepad-canvas');
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', onNotepadPointerDown);
  canvas.addEventListener('pointermove', onNotepadPointerMove);
  canvas.addEventListener('pointerup', onNotepadPointerUp);
  canvas.addEventListener('pointercancel', onNotepadPointerUp);
  canvas.addEventListener('pointerleave', onNotepadPointerUp);

  window.addEventListener('resize', () => {
    if (notepadOpen) layoutNotepad();
  });
}

// One-time callout pointing at the notepad toggle — see awardXp in battle.js
// for when this fires (first time any owned Pokémon reaches level 3).
function showNotepadHint() {
  const hint = document.getElementById('notepad-hint');
  if (hint) hint.hidden = false;
}

function hideNotepadHint() {
  const hint = document.getElementById('notepad-hint');
  if (hint) hint.hidden = true;
}

// Grows the sheet to fill whatever space is left below the keypad, inside
// the battle box's own (capped) height, leaving room for the tools row.
//
// getComputedStyle().maxHeight can come back as an unresolved "100%" string
// (unlike vh units, which resolve to px), so instead of parsing it, we
// overshoot the sheet's height to force the box to render at its real
// max-height ceiling, then measure that actual rendered size.
function resizeNotepadSheet() {
  const box = document.getElementById('battle-box');
  const sheet = document.getElementById('notepad-sheet');
  const tools = document.querySelector('.notepad-tools');
  const notepad = document.getElementById('notepad');
  if (!box || !sheet || !tools || !notepad) return;

  sheet.style.height = '2000px';
  const boxRect = box.getBoundingClientRect();
  const boxPaddingBottom = parseFloat(getComputedStyle(box).paddingBottom) || 0;
  const boxContentBottom = boxRect.top + boxRect.height - boxPaddingBottom;

  const sheetTop = sheet.getBoundingClientRect().top;
  const toolsHeight = tools.getBoundingClientRect().height;
  const notepadGap = parseFloat(getComputedStyle(notepad).gap) || 8;

  const available = boxContentBottom - sheetTop - notepadGap - toolsHeight;
  sheet.style.height = Math.max(120, Math.round(available)) + 'px';
}

// Scales .notepad-problem's font-size so the wider of the two stacked
// numbers (operator included) fills as much of the box as possible, in
// both width and height, however many digits it has.
function fitNotepadProblemFont() {
  const sheet = document.getElementById('notepad-sheet');
  const problem = document.querySelector('.notepad-problem');
  if (!sheet || !problem || !sheet.clientWidth) return;

  const aText = document.getElementById('np-a').textContent;
  const bText = document.getElementById('np-b').textContent;

  const canvas = fitNotepadProblemFont._canvas || (fitNotepadProblemFont._canvas = document.createElement('canvas'));
  const ctx = canvas.getContext('2d');
  const ref = 100;
  ctx.font = `${ref}px 'Press Start 2P', monospace`;

  const opColWidth = ref * 0.8; // matches .np-op { width: 0.8em } (reserved even when empty)
  const gap = ref * 0.3; // matches .np-row { gap: 0.3em }
  const topRowWidth = opColWidth + gap + ctx.measureText(String(aText)).width;
  const bottomRowWidth = opColWidth + gap + ctx.measureText(String(bText)).width;
  const widest = Math.max(topRowWidth, bottomRowWidth);

  const containerWidth = sheet.clientWidth * 0.75;
  const containerHeight = sheet.clientHeight * 0.7;

  const widthScale = containerWidth / widest;
  const heightScale = containerHeight / (ref * 2.6); // ~2 stacked rows + line/gap

  let fontPx = Math.floor(ref * Math.min(widthScale, heightScale));
  // Long multiplication/division (double digits × or ÷ double digits) adds an
  // extra "+" row and line below for carrying out the work by hand — see
  // setNotepadProblem — so everything needs to be smaller to leave it room.
  if (!document.getElementById('np-extra-row').hidden) fontPx = Math.floor(fontPx * 0.5);
  fontPx = Math.max(16, Math.min(160, fontPx));
  problem.style.fontSize = fontPx + 'px';
}

function layoutNotepad() {
  resizeNotepadSheet();
  fitNotepadProblemFont();
  resizeNotepadCanvas();
}

function resizeNotepadCanvas() {
  const canvas = document.getElementById('notepad-canvas');
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  notepadCtx = canvas.getContext('2d');
  notepadCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  redrawNotepad();
}

function notepadLocalPoint(e) {
  const canvas = document.getElementById('notepad-canvas');
  const rect = canvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function onNotepadPointerDown(e) {
  e.preventDefault();
  const canvas = document.getElementById('notepad-canvas');
  canvas.setPointerCapture(e.pointerId);
  const p = notepadLocalPoint(e);
  notepadCurrentStroke = { color: notepadColor, width: notepadWidth, points: [p] };
  notepadStrokes.push(notepadCurrentStroke);
}

function onNotepadPointerMove(e) {
  if (!notepadCurrentStroke || !notepadCtx) return;
  e.preventDefault();
  const p = notepadLocalPoint(e);
  const pts = notepadCurrentStroke.points;
  const prev = pts[pts.length - 1];
  pts.push(p);

  notepadCtx.strokeStyle = notepadCurrentStroke.color;
  notepadCtx.lineWidth = notepadCurrentStroke.width;
  notepadCtx.lineCap = 'round';
  notepadCtx.lineJoin = 'round';
  notepadCtx.beginPath();
  notepadCtx.moveTo(prev.x, prev.y);
  notepadCtx.lineTo(p.x, p.y);
  notepadCtx.stroke();
}

function onNotepadPointerUp() {
  notepadCurrentStroke = null;
}

function redrawNotepad() {
  if (!notepadCtx) return;
  const canvas = document.getElementById('notepad-canvas');
  const dpr = window.devicePixelRatio || 1;
  notepadCtx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

  notepadStrokes.forEach(stroke => {
    if (stroke.points.length < 2) {
      notepadCtx.fillStyle = stroke.color;
      notepadCtx.beginPath();
      notepadCtx.arc(stroke.points[0].x, stroke.points[0].y, stroke.width / 2, 0, Math.PI * 2);
      notepadCtx.fill();
      return;
    }
    notepadCtx.strokeStyle = stroke.color;
    notepadCtx.lineWidth = stroke.width;
    notepadCtx.lineCap = 'round';
    notepadCtx.lineJoin = 'round';
    notepadCtx.beginPath();
    notepadCtx.moveTo(stroke.points[0].x, stroke.points[0].y);
    for (let i = 1; i < stroke.points.length; i++) {
      notepadCtx.lineTo(stroke.points[i].x, stroke.points[i].y);
    }
    notepadCtx.stroke();
  });
}

function setNotepadProblem(a, b, op) {
  notepadStrokes = [];
  notepadCurrentStroke = null;
  document.getElementById('np-a').textContent = a;
  document.getElementById('np-op').textContent = op;
  document.getElementById('np-b').textContent = b;

  // Double digits × or ÷ double digits (e.g. 23 × 45) needs working-out room
  // a single-digit problem doesn't: an extra "+" row/line for carrying the
  // long multiplication/division by hand — see fitNotepadProblemFont for the
  // matching font-size shrink.
  const isLongOp = (op === '×' || op === '÷') && String(a).length >= 2 && String(b).length >= 2;
  document.getElementById('np-extra-row').hidden = !isLongOp;
  document.getElementById('np-extra-line').hidden = !isLongOp;

  document.getElementById('notepad').hidden = !notepadOpen;
  document.getElementById('battle-box').classList.toggle('notepad-mode', notepadOpen);
  if (notepadOpen) {
    requestAnimationFrame(layoutNotepad);
  } else {
    notepadCtx = null;
  }
}
