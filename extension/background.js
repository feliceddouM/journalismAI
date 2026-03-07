/**
 * Background service worker.
 * Coordinates the sync: collects post URLs from the activity page,
 * then for each post navigates DIRECTLY to its analytics page
 * (linkedin.com/analytics/post-summary/urn:li:activity:XXXXX/)
 * and scrapes from there — no clicking required.
 */

const SCRAPE_DELAY_MS = 2500;  // wait after page load before scraping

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

// ─── URL helpers ──────────────────────────────────────────────────────────────

/**
 * Extract a numeric LinkedIn activity ID from any post URL format:
 *   /posts/username_slug-activity-7432632916335083520-AbCd/
 *   /feed/update/urn:li:activity:7432632916335083520/
 *   /feed/update/urn:li:share:7432632916335083520/
 *   /feed/update/urn:li:ugcPost:7432632916335083520/
 */
function extractActivityId(postUrl) {
  let m = postUrl.match(/-activity-(\d{10,})/);
  if (m) return m[1];
  m = postUrl.match(/urn:li:(?:activity|share|ugcPost):(\d{10,})/);
  if (m) return m[1];
  return null;
}

/**
 * Convert any LinkedIn post URL to the dedicated analytics page URL.
 * Returns null if no activity ID can be extracted.
 */
function getAnalyticsUrl(postUrl) {
  const id = extractActivityId(postUrl);
  return id
    ? `https://www.linkedin.com/analytics/post-summary/urn:li:activity:${id}/`
    : null;
}

// ─── Main sync orchestrator ───────────────────────────────────────────────────

async function startSync(profileUrl) {
  if (syncState.running) return;

  console.log('[LI-sync] startSync called, profileUrl=', profileUrl);
  broadcast({ running: true, total: 0, done: 0, errors: [], log: ['Starting sync…'] });

  try {
    // Step 1: Open the activity feed page
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    console.log('[LI-sync] active tab:', tab?.id, tab?.url);
    const activityUrl = `${profileUrl.replace(/\/$/, '')}/recent-activity/all/`;
    console.log('[LI-sync] navigating to activity page:', activityUrl);

    await chrome.tabs.update(tab.id, { url: activityUrl });
    await waitForTabLoad(tab.id);
    await sleep(3500); // LinkedIn SPA needs time to render

    // Step 2: Collect post URLs
    broadcast({ log: [...syncState.log, 'Collecting post URLs…'] });
    console.log('[LI-sync] sending COLLECT_POSTS');
    let collectResult;
    try {
      collectResult = await chrome.tabs.sendMessage(tab.id, { action: 'COLLECT_POSTS' });
    } catch (e) {
      console.warn('[LI-sync] COLLECT_POSTS failed first try:', e.message, '— retrying');
      await sleep(3000);
      collectResult = await chrome.tabs.sendMessage(tab.id, { action: 'COLLECT_POSTS' });
    }

    console.log('[LI-sync] COLLECT_POSTS result:', collectResult);
    if (collectResult.error) throw new Error(collectResult.error);
    const postUrls = collectResult.urls || [];
    console.log('[LI-sync] collected URLs:', postUrls);

    if (postUrls.length === 0) {
      broadcast({
        running: false,
        log: [...syncState.log, 'No posts found. Make sure you are logged in and the feed loaded fully.'],
      });
      return;
    }

    broadcast({ total: postUrls.length, log: [...syncState.log, `Found ${postUrls.length} posts. Syncing…`] });

    // Step 3: For each post, navigate directly to its analytics page and scrape
    for (let i = 0; i < postUrls.length; i++) {
      if (!syncState.running) break;

      const postUrl = postUrls[i];
      const analyticsUrl = getAnalyticsUrl(postUrl);
      console.log(`[LI-sync] post ${i + 1}: ${postUrl} → ${analyticsUrl}`);

      if (!analyticsUrl) {
        syncState.errors.push(`Post ${i + 1}: could not derive analytics URL from ${postUrl}`);
        broadcast({ errors: syncState.errors, log: [...syncState.log, `  ⚠ Skipped (unrecognised URL format)`] });
        continue;
      }

      broadcast({ log: [...syncState.log, `[${i + 1}/${postUrls.length}] Syncing post…`] });

      try {
        await chrome.tabs.update(tab.id, { url: analyticsUrl });
        await waitForTabLoad(tab.id);
        await sleep(SCRAPE_DELAY_MS);

        console.log(`[LI-sync] sending SCRAPE_ANALYTICS_PAGE for post ${i + 1}`);
        const result = await chrome.tabs.sendMessage(tab.id, {
          action: 'SCRAPE_ANALYTICS_PAGE',
          postUrl,
        });
        console.log(`[LI-sync] scrape result post ${i + 1}:`, result);

        if (result.error) {
          syncState.errors.push(`Post ${i + 1}: ${result.error}`);
          broadcast({ errors: syncState.errors, log: [...syncState.log, `  ⚠ ${result.error}`] });
        } else {
          broadcast({ done: syncState.done + 1, log: [...syncState.log, `  ✓ ${result.status}`] });
        }
      } catch (e) {
        console.error(`[LI-sync] error on post ${i + 1}:`, e);
        syncState.errors.push(`Post ${i + 1}: ${e.message}`);
        broadcast({ errors: syncState.errors, log: [...syncState.log, `  ⚠ ${e.message}`] });
      }

      await sleep(500);
    }

    broadcast({
      running: false,
      log: [...syncState.log, `Done. ${syncState.done} synced, ${syncState.errors.length} errors.`],
    });

  } catch (e) {
    console.error('[LI-sync] fatal error:', e);
    broadcast({ running: false, log: [...syncState.log, `Error: ${e.message}`] });
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function waitForTabLoad(tabId, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Tab load timeout')), timeoutMs);
    function listener(id, info) {
      if (id === tabId && info.status === 'complete') {
        clearTimeout(timer);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    }
    chrome.tabs.onUpdated.addListener(listener);
  });
}

// ─── Message handler ──────────────────────────────────────────────────────────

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
