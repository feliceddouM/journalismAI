const API_BASE = 'http://localhost:8000/api';

const syncBtn = document.getElementById('syncBtn');
const stopBtn = document.getElementById('stopBtn');
const profileInput = document.getElementById('profileUrl');
const progressBox = document.getElementById('progressBox');
const progressLabel = document.getElementById('progressLabel');
const progressBar = document.getElementById('progressBar');
const progressCount = document.getElementById('progressCount');
const logBox = document.getElementById('logBox');
const doneBanner = document.getElementById('doneBanner');
const errorBanner = document.getElementById('errorBanner');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');

// ─── Backend health check ─────────────────────────────────────────────────────

async function checkBackend() {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(2000) });
    if (res.ok) {
      statusDot.className = 'dot ok';
      statusText.textContent = 'Tracker backend is running';
      syncBtn.disabled = false;
      return true;
    }
  } catch (_) {}
  statusDot.className = 'dot err';
  statusText.textContent = 'Backend offline — run ./start.sh first';
  syncBtn.disabled = true;
  return false;
}

// ─── Restore saved profile URL ────────────────────────────────────────────────

chrome.storage.local.get('profileUrl', ({ profileUrl }) => {
  if (profileUrl) profileInput.value = profileUrl;
});
profileInput.addEventListener('input', () => {
  chrome.storage.local.set({ profileUrl: profileInput.value });
});

// ─── Sync button ──────────────────────────────────────────────────────────────

syncBtn.addEventListener('click', async () => {
  const profileUrl = profileInput.value.trim();
  if (!profileUrl || !profileUrl.includes('linkedin.com/in/')) {
    alert('Please enter your LinkedIn profile URL.\nExample: https://www.linkedin.com/in/your-name/');
    return;
  }

  doneBanner.style.display = 'none';
  errorBanner.style.display = 'none';
  progressBox.style.display = 'block';
  logBox.innerHTML = '';

  chrome.runtime.sendMessage({ action: 'START_SYNC', profileUrl });
});

stopBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'STOP_SYNC' });
});

// ─── Listen for state updates from background ─────────────────────────────────

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'SYNC_STATE') renderState(msg.state);
});

// Also poll on open in case sync started in a previous popup session
chrome.runtime.sendMessage({ action: 'GET_STATE' }, (res) => {
  if (res && res.state) renderState(res.state);
});

function renderState(state) {
  const { running, total, done, errors, log } = state;

  syncBtn.style.display = running ? 'none' : 'block';
  stopBtn.style.display = running ? 'block' : 'none';

  if (total > 0) {
    const pct = Math.round((done / total) * 100);
    progressBar.style.width = `${pct}%`;
    progressLabel.textContent = running
      ? `Syncing post ${done + 1} of ${total}…`
      : `Sync complete`;
    progressCount.textContent = `${done} synced · ${errors.length} errors`;
  } else {
    progressLabel.textContent = running ? 'Collecting posts…' : '';
    progressBar.style.width = '0%';
  }

  // Render log lines
  logBox.innerHTML = '';
  for (const line of (log || []).slice(-30)) {
    const div = document.createElement('div');
    div.className = 'log-line' + (line.includes('✓') ? ' ok' : line.includes('⚠') ? ' warn' : line.includes('Error') ? ' err' : '');
    div.textContent = line;
    logBox.appendChild(div);
  }
  logBox.scrollTop = logBox.scrollHeight;

  if (!running && total > 0 && done > 0) {
    doneBanner.textContent = `✓ ${done} post${done !== 1 ? 's' : ''} synced successfully.`;
    doneBanner.style.display = 'block';
  }

  if (errors.length > 0) {
    errorBanner.textContent = `${errors.length} post${errors.length !== 1 ? 's' : ''} had errors — analytics may not have been accessible.`;
    errorBanner.style.display = 'block';
  }
}

// ─── Init ─────────────────────────────────────────────────────────────────────
checkBackend();
