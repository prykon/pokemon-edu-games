// ---------- Trainer's School ----------
// A walk-up building in town (see SCHOOL_POS in data.js, isSchoolAt in
// town.js) where the player can pick a math skill and flip through an
// open book that works a fresh example problem step by step, using the
// exact same recipe definitions (LEVEL_UNLOCKS/RECIPE_BY_KEY) and number
// generators (genForRecipe) that drive in-battle questions — so what's
// taught here always matches what's actually asked in battle.

function interactWithSchool() {
  showTownMessage(t('schoolEnterPrompt', { name: SAVE.profile.name }), () => openSchoolScreen());
}

function openSchoolScreen() {
  renderSchoolTeacherView();
  showScreen('screen-school');
}

function exitSchool() {
  schoolState = null;
  showScreen('screen-town');
}

// Left/right arrow keys flip the book — this is also what a TV remote's
// D-pad sends as regular ArrowLeft/ArrowRight key events on a focused page,
// so no separate handling is needed for that case.
function setupSchoolControls() {
  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('screen-school').classList.contains('active')) return;
    if (!schoolState) return;
    if (e.key === 'ArrowLeft') { flipBook(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { flipBook(1); e.preventDefault(); }
  });
}

function renderSchoolTeacherView() {
  const lessonButtons = ALL_RECIPE_KEYS.map(key =>
    `<button class="rpg-btn lesson-btn" data-recipe-key="${key}">${recipeLabelFor(key)}</button>`
  ).join('');

  document.getElementById('school-content').innerHTML = `
    <div class="school-teacher">
      <p class="npc-text">${t('schoolGreeting', { name: SAVE.profile.name })}</p>
    </div>
    <div class="lesson-grid">${lessonButtons}</div>
    <button class="rpg-btn" id="btn-school-exit">${t('schoolExit')}</button>
  `;

  document.querySelectorAll('.lesson-btn').forEach(btn => {
    btn.addEventListener('click', () => startLesson(btn.getAttribute('data-recipe-key')));
  });
  document.getElementById('btn-school-exit').addEventListener('click', exitSchool);
}

// { key, pages, pageIndex } — one page of the book is shown at a time,
// filling the whole book area (see renderBookPage) so the text can be big
// enough for a kid to read without wrapping awkwardly.
let schoolState = null;

function startLesson(key) {
  const recipe = RECIPE_BY_KEY[key];
  const example = genForRecipe(recipe);
  schoolState = { key, pages: buildLessonPages(recipe, example), pageIndex: 0 };
  renderSchoolBookView();
}

function renderSchoolBookView() {
  document.getElementById('school-content').innerHTML = `
    <div class="school-teacher">
      <p class="npc-text">${recipeLabelFor(schoolState.key)}</p>
    </div>
    <div class="school-book">
      <button class="book-arrow" id="book-prev">&#10094;</button>
      <div class="book-page" id="book-page"></div>
      <button class="book-arrow" id="book-next">&#10095;</button>
    </div>
    <div class="book-indicator" id="book-indicator"></div>
    <div class="school-actions">
      <button class="rpg-btn small-btn" id="btn-school-newexample">${t('schoolNewExample')}</button>
      <button class="rpg-btn small-btn" id="btn-school-back">${t('schoolBackToLessons')}</button>
      <button class="rpg-btn" id="btn-school-exit">${t('schoolExit')}</button>
    </div>
  `;

  document.getElementById('book-prev').addEventListener('click', () => flipBook(-1));
  document.getElementById('book-next').addEventListener('click', () => flipBook(1));
  document.getElementById('btn-school-newexample').addEventListener('click', () => startLesson(schoolState.key));
  document.getElementById('btn-school-back').addEventListener('click', renderSchoolTeacherView);
  document.getElementById('btn-school-exit').addEventListener('click', exitSchool);

  renderBookPage();
}

function pageHtml(page) {
  return `<h3>${page.title}</h3><div class="book-page-body">${page.body}</div>`;
}

function renderBookPage() {
  const page = schoolState.pages[schoolState.pageIndex];
  document.getElementById('book-page').innerHTML = pageHtml(page);
  document.getElementById('book-indicator').textContent = t('schoolPageIndicator', {
    n: schoolState.pageIndex + 1, total: schoolState.pages.length
  });
  document.getElementById('book-prev').disabled = schoolState.pageIndex === 0;
  document.getElementById('book-next').disabled = schoolState.pageIndex >= schoolState.pages.length - 1;

  // Pages with a multiplication arrow diagram measure digit positions with
  // getBoundingClientRect, which needs layout (and the pixel font, so the
  // digits aren't still metriced in a fallback font) settled first.
  if (page.onRender) {
    requestAnimationFrame(() => {
      page.onRender();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => page.onRender());
    });
  }
}

// Re-measure and redraw the current page's arrow (if any) when the layout
// changes size — otherwise rotating the device mid-lesson would leave an
// arrow pointing at stale coordinates.
window.addEventListener('resize', () => {
  if (!schoolState) return;
  const page = schoolState.pages[schoolState.pageIndex];
  if (page && page.onRender) requestAnimationFrame(() => page.onRender());
});

function flipBook(delta) {
  const next = schoolState.pageIndex + delta;
  if (next < 0 || next >= schoolState.pages.length) return;
  schoolState.pageIndex = next;
  renderBookPage();
}

function equationBlock(a, op, b, answer) {
  const line = `${a} ${op} ${b}` + (answer !== undefined ? ` = ${answer}` : ' = ?');
  return `<div class="book-equation">${line}</div>`;
}

// Renders a stack of grid rows — {op, value} for a number row, {line:true}
// for the rule between operands and result, {op,value,answer:true} for the
// bolded final row — as "one number beneath the other" instead of side by
// side (see .book-vmath in style.css, which uses a CSS grid so every row's
// digits line up on the same right edge regardless of digit count). A row
// can use {op, parts:[{text,id,highlight}, ...]} instead of a plain value
// to split a multi-digit number into individually-targetable digit spans —
// used by the arrow-annotated multiplication tableaus below, which need to
// point an arrow at one specific digit rather than the whole number.
function renderVmathRows(rows) {
  return rows.map(r => {
    if (r.line) return '<span class="bv-line"></span>';
    const opHtml = `<span class="bv-op">${r.op || ''}</span>`;
    if (r.parts) {
      const numHtml = r.parts.map(p =>
        `<span class="bv-digit${p.highlight ? ' bv-highlight' : ''}"${p.id ? ` id="${p.id}"` : ''}>${p.text}</span>`
      ).join('');
      return opHtml + `<span class="bv-num bv-multi">${numHtml}</span>`;
    }
    const cls = 'bv-num' + (r.answer ? ' bv-answer' : '') + (r.highlight ? ' bv-highlight' : '');
    return opHtml + `<span class="${cls}"${r.id ? ` id="${r.id}"` : ''}>${r.value}</span>`;
  }).join('');
}

function vmathBlock(rows) {
  return `<div class="book-vmath">${renderVmathRows(rows)}</div>`;
}

// Same as vmathBlock, but wrapped in a positioned container plus an empty
// SVG overlay so an arrow can later be drawn over specific digit ids (see
// drawMultArrow) — used only where the lesson needs to point out which two
// digits a multiplication step actually multiplies.
let vmathWrapCounter = 0;
function vmathBlockWithArrow(rows) {
  const wrapId = 'vmw-' + (vmathWrapCounter++);
  return {
    wrapId,
    html: `<div class="book-vmath-wrap" id="${wrapId}"><div class="book-vmath">${renderVmathRows(rows)}</div><svg class="vmath-arrow-svg"></svg></div>`
  };
}

// Draws a single curved arrow between two digit/number spans inside a
// vmathBlockWithArrow wrapper, pointing from "fromId" to "toId" — used to
// show literally which digit is being multiplied by which in the current
// step (arcing up or down automatically depending on which operand sits
// above the other).
function drawMultArrow(wrapId, fromId, toId, color) {
  const wrap = document.getElementById(wrapId);
  const from = document.getElementById(fromId);
  const to = document.getElementById(toId);
  const svg = wrap && wrap.querySelector('svg.vmath-arrow-svg');
  if (!wrap || !from || !to || !svg) return;

  while (svg.firstChild) svg.removeChild(svg.firstChild);

  const wrapRect = wrap.getBoundingClientRect();
  const fRect = from.getBoundingClientRect();
  const tRect = to.getBoundingClientRect();
  const x1 = fRect.left + fRect.width / 2 - wrapRect.left;
  const x2 = tRect.left + tRect.width / 2 - wrapRect.left;
  const below = fRect.top <= tRect.top;
  const y1 = (below ? fRect.bottom : fRect.top) - wrapRect.top;
  const y2 = (below ? tRect.top : tRect.bottom) - wrapRect.top;

  const arcOut = 26 + Math.min(Math.abs(x2 - x1) * 0.2, 20);
  const midX = (x1 + x2) / 2;
  const midY = below ? Math.max(y1, y2) + arcOut : Math.min(y1, y2) - arcOut;

  const ns = 'http://www.w3.org/2000/svg';
  const markerId = wrapId + '-head';
  const defs = document.createElementNS(ns, 'defs');
  const marker = document.createElementNS(ns, 'marker');
  marker.setAttribute('id', markerId);
  marker.setAttribute('markerWidth', '8');
  marker.setAttribute('markerHeight', '8');
  marker.setAttribute('refX', '6');
  marker.setAttribute('refY', '3');
  marker.setAttribute('orient', 'auto');
  const head = document.createElementNS(ns, 'path');
  head.setAttribute('d', 'M0,0 L6,3 L0,6 Z');
  head.setAttribute('fill', color);
  marker.appendChild(head);
  defs.appendChild(marker);
  svg.appendChild(defs);

  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', `M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`);
  path.setAttribute('stroke', color);
  path.setAttribute('stroke-width', '3');
  path.setAttribute('fill', 'none');
  path.setAttribute('marker-end', `url(#${markerId})`);
  svg.appendChild(path);
}

function verticalEquationBlock(a, op, b, answer) {
  return vmathBlock([
    { op: '', value: a },
    { op, value: b },
    { line: true },
    { op: '', value: answer !== undefined ? answer : '?', answer: true }
  ]);
}

// The full long-multiplication tableau for a two-digit × two-digit problem,
// revealed a row at a time as the lesson pages progress through it:
// stage 1 shows just the first partial product, stage 2 adds the second
// (shifted) partial product beneath it, stage 3 adds the total rule + sum.
function longMultTableau(a, b, partial1, partial2, answer, stage) {
  const rows = [
    { op: '', value: a },
    { op: '×', value: b },
    { line: true },
    { op: '', value: partial1 }
  ];
  if (stage >= 2) rows.push({ op: '+', value: partial2 });
  if (stage >= 3) {
    rows.push({ line: true });
    rows.push({ op: '', value: answer, answer: true });
  }
  return vmathBlock(rows);
}

const ARROW_COLOR = '#3498db';

// Two-digit × one-digit, one column at a time: splits "a" into its tens and
// ones digits so an arrow can point from whichever one this step is working
// on down to "b" — the single multiplier every column is multiplied by.
function mult2x1Tableau(a, b, highlightPlace, answerSoFar) {
  const tensA = Math.floor(a / 10), onesA = a % 10;
  const built = vmathBlockWithArrow([
    {
      parts: [
        { text: String(tensA), id: 'mx-a-tens', highlight: highlightPlace === 'tens' },
        { text: String(onesA), id: 'mx-a-ones', highlight: highlightPlace === 'ones' }
      ]
    },
    { op: '×', value: b, id: 'mx-b', highlight: true },
    { line: true },
    { op: '', value: answerSoFar !== undefined ? answerSoFar : '?', answer: answerSoFar !== undefined }
  ]);
  const fromId = highlightPlace === 'ones' ? 'mx-a-ones' : 'mx-a-tens';
  return {
    html: built.html,
    onRender: () => drawMultArrow(built.wrapId, fromId, 'mx-b', ARROW_COLOR)
  };
}

// One full round of multiplying the whole two-digit "a" by a single digit
// "multiplier" (one digit of "b"), broken into the exact same two plain
// single-digit × single-digit steps as mult2x1Tableau/the 2×1 lesson —
// "multiplier × a's ones digit", then "multiplier × a's tens digit" plus
// any carry — instead of ever stating it as one two-digit × one-digit
// multiplication. Used twice by the 2×2 lesson below: once for b's ones
// digit (producing partial1) and once for b's tens digit (producing the
// unshifted partial2).
function buildMultDigitRound(a, multiplier) {
  const aOnes = a % 10, aTens = Math.floor(a / 10);

  const prod1 = multiplier * aOnes;
  const digit1 = prod1 % 10;
  const carry = Math.floor(prod1 / 10);
  const prod2 = multiplier * aTens + carry;
  const result = prod2 * 10 + digit1;

  let body1 = t('schoolMultDigitStep', { b: multiplier, a: aOnes });
  body1 += t('schoolEqualsSum', { sum: prod1 });
  body1 += carry > 0 ? t('schoolCarryNote', { digit: digit1, carry }) : t('schoolWriteNote', { digit: digit1 });
  const step1 = mult2x1Tableau(a, multiplier, 'ones');

  let body2 = t('schoolMultDigitStep', { b: multiplier, a: aTens });
  if (carry > 0) body2 += t('schoolPlusCarry', { carry });
  body2 += t('schoolEqualsSum', { sum: prod2 });
  const step2 = mult2x1Tableau(a, multiplier, 'tens', result);

  return {
    result,
    pages: [
      { title: `${multiplier} × ${aOnes}`, body: `<p>${body1}</p>${step1.html}`, onRender: step1.onRender },
      { title: `${multiplier} × ${aTens}`, body: `<p>${body2}</p>${step2.html}`, onRender: step2.onRender }
    ]
  };
}

function digitsArr(n, len) {
  return String(n).padStart(len, '0').split('').map(Number);
}

function buildLessonPages(recipe, example) {
  switch (recipe.op) {
    case 'add': return buildAddPages(example.a, example.b);
    case 'sub': return buildSubPages(example.a, example.b);
    case 'mult': return buildMultPages(example.a, example.b, recipe.digits, recipe.digitsB);
    case 'div': return buildDivPages(example.a, example.b, example.answer);
    default: return [];
  }
}

// Vertical column addition, right to left, with carries explained exactly
// as a student would work them (same for 1- and 2-digit — a 1-digit problem
// just has a single ones column and no carry).
function buildAddPages(a, b) {
  const answer = a + b;
  const pages = [{ title: t('schoolPageProblem'), body: verticalEquationBlock(a, '+', b) }];

  const maxLen = Math.max(String(a).length, String(b).length);
  const da = digitsArr(a, maxLen);
  const db = digitsArr(b, maxLen);
  let carry = 0;

  for (let i = maxLen - 1; i >= 0; i--) {
    const place = (i === maxLen - 1) ? t('placeOnes') : t('placeTens');
    const sum = da[i] + db[i] + carry;
    const digit = sum % 10;
    const carryOut = Math.floor(sum / 10);

    let body = t('schoolAddCol', { place, a: da[i], b: db[i] });
    if (carry > 0) body += t('schoolPlusCarry', { carry });
    body += t('schoolEqualsSum', { sum });
    body += carryOut > 0 ? t('schoolCarryNote', { digit, carry: carryOut }) : t('schoolWriteNote', { digit });

    pages.push({ title: t('schoolPageColumn', { place }), body: `<p>${body}</p>` });
    carry = carryOut;
  }

  pages.push({ title: t('schoolPageAnswer'), body: verticalEquationBlock(a, '+', b, answer) });
  return pages;
}

// Vertical column subtraction, right to left, borrowing from the next
// column when a digit is too small (genSub guarantees a >= b overall, so
// the leftmost column never needs to borrow further than what's available).
function buildSubPages(a, b) {
  const answer = a - b;
  const pages = [{ title: t('schoolPageProblem'), body: verticalEquationBlock(a, '−', b) }];

  const maxLen = String(a).length;
  const da = digitsArr(a, maxLen);
  const db = digitsArr(b, maxLen);
  let borrow = 0;

  for (let i = maxLen - 1; i >= 0; i--) {
    const place = (i === maxLen - 1) ? t('placeOnes') : t('placeTens');
    const topDigit = da[i] - borrow;

    let body;
    if (topDigit < db[i]) {
      const topDigit10 = topDigit + 10;
      const diff = topDigit10 - db[i];
      body = t('schoolSubCol', { place, a: topDigit, b: db[i] });
      body += t('schoolBorrowNote', { a: topDigit, b: db[i], a10: topDigit10, diff });
      borrow = 1;
    } else {
      const diff = topDigit - db[i];
      body = t('schoolSubCol', { place, a: topDigit, b: db[i] });
      body += t('schoolEqualsDiff', { diff });
      borrow = 0;
    }

    pages.push({ title: t('schoolPageColumn', { place }), body: `<p>${body}</p>` });
  }

  pages.push({ title: t('schoolPageAnswer'), body: verticalEquationBlock(a, '−', b, answer) });
  return pages;
}

function buildMultPages(a, b, digits, digitsB) {
  const answer = a * b;
  const pages = [{ title: t('schoolPageProblem'), body: verticalEquationBlock(a, '×', b) }];

  if (digits <= 1 && (!digitsB || digitsB <= 1)) {
    // Single digit × small number: shown as repeated addition.
    const chain = Array(b).fill(a).join(' + ');
    pages.push({
      title: t('schoolPageRepeat'),
      body: `<p>${t('schoolMultRepeat', { a, b })}</p><div class="book-equation small">${chain} = ${answer}</div>`
    });
  } else if (digits === 2 && (!digitsB || digitsB <= 1)) {
    // Two-digit × one-digit: ones column (with carry), then tens column —
    // each step shows the running vertical tableau so the carry's effect
    // on the next column is visible, not just described.
    const onesA = a % 10, tensA = Math.floor(a / 10);
    const prod1 = onesA * b;
    const digit1 = prod1 % 10;
    const carry = Math.floor(prod1 / 10);
    const prod2 = tensA * b + carry;

    let body1 = t('schoolMultCol', { place: t('placeOnes'), a: onesA, b });
    body1 += t('schoolEqualsSum', { sum: prod1 });
    body1 += carry > 0 ? t('schoolCarryNote', { digit: digit1, carry }) : t('schoolWriteNote', { digit: digit1 });
    const step1 = mult2x1Tableau(a, b, 'ones');
    pages.push({
      title: t('schoolPageColumn', { place: t('placeOnes') }),
      body: `<p>${body1}</p>${step1.html}`,
      onRender: step1.onRender
    });

    let body2 = t('schoolMultCol', { place: t('placeTens'), a: tensA, b });
    if (carry > 0) body2 += t('schoolPlusCarry', { carry });
    body2 += t('schoolEqualsSum', { sum: prod2 });
    const step2 = mult2x1Tableau(a, b, 'tens', answer);
    pages.push({
      title: t('schoolPageColumn', { place: t('placeTens') }),
      body: `<p>${body2}</p>${step2.html}`,
      onRender: step2.onRender
    });
  } else {
    // Two-digit × two-digit: multiply "a" by each digit of "b" in turn, each
    // round broken into plain single-digit × single-digit steps (see
    // buildMultDigitRound) — never stated as a two-digit × one-digit
    // multiplication — then shift the second round's result and add both.
    const onesB = b % 10, tensB = Math.floor(b / 10);

    const round1 = buildMultDigitRound(a, onesB);
    pages.push(...round1.pages);
    const partial1 = round1.result;

    const round2 = buildMultDigitRound(a, tensB);
    pages.push(...round2.pages);
    const partial2raw = round2.result;
    const partial2 = partial2raw * 10;

    pages.push({
      title: t('schoolPageShift'),
      body: `<p>${t('schoolMultShift', { tensB, partial2raw, partial2 })}</p>${vmathBlock([
        { op: '', value: partial2raw },
        { op: '×', value: 10 },
        { line: true },
        { op: '', value: partial2, answer: true }
      ])}`
    });
    pages.push({
      title: t('schoolPageSumPartials'),
      body: `<p>${t('schoolMultSum', { partial1, partial2, answer })}</p>${longMultTableau(a, b, partial1, partial2, answer, 3)}`
    });
  }

  pages.push({ title: t('schoolPageAnswer'), body: verticalEquationBlock(a, '×', b, answer) });
  return pages;
}

// Division here always divides evenly (genDiv only ever generates exact
// quotients), so it's taught as skip-counting groups of the divisor rather
// than a full long-division algorithm.
function buildDivPages(a, b, q) {
  const pages = [{ title: t('schoolPageProblem'), body: equationBlock(a, '÷', b) }];

  const multiples = [];
  for (let k = 1; k <= q; k++) multiples.push(k * b);

  pages.push({
    title: t('schoolPageSkipCount'),
    body: `<p>${t('schoolDivSkipCount', { b, a })}</p><div class="book-equation small">${multiples.join(', ')}</div><p>${t('schoolDivGroups', { q })}</p>`
  });

  pages.push({
    title: t('schoolPageAnswer'),
    body: `${equationBlock(a, '÷', b, q)}<p>${t('schoolDivCheck', { b, q, a })}</p>`
  });

  return pages;
}
