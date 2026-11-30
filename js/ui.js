function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
  playBgm(SCREEN_BGM[id] || null);
}

// The loudest the music ever gets (at 100% in settings) — full raw volume
// is too loud for a continuous backing track.
const BASE_BGM_VOLUME = 0.5;

// Streamed directly from vgmtreasurechest.com rather than hosted in this
// repo, so we're not distributing copies of the copyrighted soundtrack.
const BGM_TITLE = new Audio('https://nu.vgmtreasurechest.com/soundtracks/pokemon-emerald-enhanced-soundtrack/vsckrewv/1-03%20Title%20Theme.mp3');
const BGM_TOWN = new Audio('https://nu.vgmtreasurechest.com/soundtracks/pokemon-emerald-enhanced-soundtrack/ysrggmsc/1-19%20Petalburg%20City.mp3');
const BGM_BATTLE = new Audio('https://nu.vgmtreasurechest.com/soundtracks/pokemon-emerald-enhanced-soundtrack/zrisptxk/1-08%20Wild%20Pok%C3%A9mon%20Battle%21.mp3');
const BGM_VICTORY = new Audio('https://nu.vgmtreasurechest.com/soundtracks/pokemon-emerald-enhanced-soundtrack/hhllvxya/1-09%20Wild%20Pok%C3%A9mon%20Defeated%21.mp3');
BGM_TITLE.loop = true;
BGM_TOWN.loop = true;
BGM_BATTLE.loop = true;

// Which looping track plays for each full-screen view; the one-shot
// BGM_VICTORY isn't screen-tied, it's swapped in directly by battle.js.
const SCREEN_BGM = {
  'screen-title': BGM_TITLE,
  'screen-config': BGM_TITLE,
  'screen-starter': BGM_TITLE,
  'screen-town': BGM_TOWN,
  'screen-school': BGM_TOWN,
  'screen-battle': BGM_BATTLE
};

let currentBgm = null;

function playBgm(track) {
  if (currentBgm === track) return;
  if (currentBgm) {
    currentBgm.pause();
    currentBgm.currentTime = 0;
  }
  currentBgm = track;
  applyMusicVolume();
}

// Applies the current music-volume setting to whatever's playing — a
// volume of 0 pauses it outright rather than just playing silently, and
// raising it back up resumes it. Called both on track changes and whenever
// the settings slider moves.
function applyMusicVolume() {
  if (!currentBgm) return;
  const vol = SAVE.settings.musicVolume;
  if (vol > 0) {
    currentBgm.volume = BASE_BGM_VOLUME * vol;
    currentBgm.play().catch(() => {});
  } else {
    currentBgm.pause();
  }
}

// The very first playBgm() call (on initial page load) usually isn't inside
// a user gesture, so browsers block it. This retries once the player
// actually interacts with the page.
document.addEventListener('pointerdown', () => {
  if (currentBgm && currentBgm.paused) applyMusicVolume();
}, { once: true });
document.addEventListener('keydown', () => {
  if (currentBgm && currentBgm.paused) applyMusicVolume();
}, { once: true });

// Escapes user-typed text (Pokémon nicknames) before it's interpolated into
// a template-string modal, so a stray quote or "<" can't break the markup.
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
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

function setXpBar(labelEl, fillEl, creature) {
  labelEl.textContent = 'Lv.' + creature.level;
  const pct = Math.max(0, Math.min(100, (creature.xp / XP_PER_LEVEL) * 100));
  fillEl.style.width = pct + '%';
}
