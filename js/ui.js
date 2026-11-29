function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function openModal(html) {
  const overlay = document.getElementById('modal-overlay');
  const panel = document.getElementById('modal-panel');
  panel.innerHTML = html;
  overlay.hidden = false;
}

function closeModal() {
  document.getElementById('modal-overlay').hidden = true;
}

function hpFillClass(pct) {
  if (pct > 50) return 'var(--hp-green)';
  if (pct > 20) return 'var(--hp-yellow)';
  return 'var(--hp-red)';
}

function setHpBar(fillEl, hp, maxHp) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  fillEl.style.width = pct + '%';
  fillEl.style.background = pct > 50 ? '#4caf50' : (pct > 20 ? '#ffc107' : '#e53935');
}
