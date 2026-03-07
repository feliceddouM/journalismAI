/**
 * Background service worker.
 * Coordinates the sync: collects post URLs from the activity page,
 * then visits each one, scrapes analytics, and saves to the local backend.
 */

const ACTIVITY_URL = 'https://www.linkedin.com/in/';
const LINKEDIN_ORIGIN = 'https://www.linkedin.com';
const SCRAPE_DELAY_MS = 3000;  // wait between posts to avoid rate-limiting

let syncState = {
  running: false,
  total: 0,
  done: 0,
  errors: [],
  log: [],
};

function broadcast(update) {
  Object.assign(syncState, update);
  chrome.runtime.sendMessage({ type: 'SYNC_STATE', state: { ...syncState } }).catch(() => {});
}

// ─── Main sync orchestrator ──────────────────────────────────────────────────

async function startSync(profileUrl) {
  if (syncState.running) return;

  broadcast({ running: true, total: 0, done: 0, errors: [], log: ['Starting sync…'] });

  try {
    // Step 1: Open the user's activity page in the current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const activityUrl = profileUrl
      ? `${profileUrl.replace(/\/$/, '')}/recent-activity/all/`
      : null;

    if (activityUrl) {
      await chrome.tabs.update(tab.id, { url: activityUrl });
      await waitForTabLoad(tab.id);
      await sleep(3500); // LinkedIn SPA needs extra time to render the feed
    }

    // Step 2: Collect post URLs from the activity feed
    broadcast({ log: [...syncState.log, 'Collecting post URLs…'] });
    let collectResult;
    try {
      collectResult = await chrome.tabs.sendMessage(tab.id, { action: 'COLLECT_POSTS' });
    } catch (e) {
      // Content script not yet ready — wait and retry once
      await sleep(3000);
      collectResult = await chrome.tabs.sendMessage(tab.id, { action: 'COLLECT_POSTS' });
    }

    if (collectResult.error) throw new Error(collectResult.error);
    const urls = collectResult.urls || [];
    if (urls.length === 0) {
      broadcast({
        running: false,
        log: [...syncState.log,
          'No posts found. Make sure you are logged in to LinkedIn and the activity page loaded fully.',
        ],
      });
      return;
    }

    broadcast({ total: urls.length, log: [...syncState.log, `Found ${urls.length} posts. Syncing…`] });

    // Step 3: Visit each post URL and scrape analytics
    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      broadcast({ log: [...syncState.log, `[${i + 1}/${urls.length}] ${url}`] });

      try {
        await chrome.tabs.update(tab.id, { url });
        await waitForTabLoad(tab.id);
        await sleep(SCRAPE_DELAY_MS);

        const result = await chrome.tabs.sendMessage(tab.id, { action: 'SCRAPE_CURRENT_POST' });

        if (result.error) {
          syncState.errors.push(`Post ${i + 1}: ${result.error}`);
          broadcast({ errors: syncState.errors, log: [...syncState.log, `  ⚠ ${result.error}`] });
        } else {
          broadcast({ done: syncState.done + 1, log: [...syncState.log, `  ✓ ${result.status}`] });
        }
      } catch (e) {
        syncState.errors.push(`Post ${i + 1}: ${e.message}`);
        broadcast({ errors: syncState.errors });
      }

      await sleep(500);
    }

    broadcast({
      running: false,
      log: [...syncState.log, `Done. ${syncState.done} synced, ${syncState.errors.length} errors.`]
    });

  } catch (e) {
    broadcast({ running: false, log: [...syncState.log, `Error: ${e.message}`] });
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function waitForTabLoad(tabId, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Tab load timeout')), timeoutMs);
    function listener(updatedTabId, info) {
      if (updatedTabId === tabId && info.status === 'complete') {
        clearTimeout(timer);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    }
    chrome.tabs.onUpdated.addListener(listener);
  });
}

// ─── Message handler ─────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action === 'START_SYNC') {
    startSync(msg.profileUrl);
    sendResponse({ ok: true });
    return false;
  }
  if (msg.action === 'GET_STATE') {
    sendResponse({ state: { ...syncState } });
    return false;
  }
  if (msg.action === 'STOP_SYNC') {
    syncState.running = false;
    broadcast({ running: false, log: [...syncState.log, 'Stopped.'] });
    sendResponse({ ok: true });
    return false;
  }
});
