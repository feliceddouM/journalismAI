/**
 * LinkedIn Stats Tracker — Content Script
 *
 * Runs on all linkedin.com pages. Handles two tasks:
 *
 * 1. COLLECT mode (on /recent-activity/all/):
 *    Scrolls the page to load all posts, then returns a list of post URLs.
 *
 * 2. SCRAPE mode (on an individual post or feed page):
 *    Opens the analytics panel for each post URL in the queue,
 *    waits for the data to appear, scrapes it, and sends it to localhost:8000.
 */

const API_BASE = 'http://localhost:8000/api';

// ─── Helpers ────────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getText(el, selector) {
  const node = el ? el.querySelector(selector) : null;
  return node ? node.textContent.trim() : null;
}

function parseNum(str) {
  if (!str) return 0;
  return parseInt(str.replace(/[^\d]/g, ''), 10) || 0;
}

// ─── Collect post URLs from the activity feed ────────────────────────────────

async function collectPostUrls() {
  // Scroll to load more posts (LinkedIn lazy-loads)
  let lastHeight = 0;
  for (let i = 0; i < 20; i++) {
    window.scrollTo(0, document.body.scrollHeight);
    await sleep(1800);
    if (document.body.scrollHeight === lastHeight) break;
    lastHeight = document.body.scrollHeight;
  }
  window.scrollTo(0, 0);

  const urls = new Set();

  // LinkedIn post URLs appear in several formats depending on page/post type:
  // 1. /posts/username_slug-activity-XXXXXXXXXXXXXXX-XXXX/   ← most common on activity page
  // 2. /feed/update/urn:li:activity:XXXXXXXXXXXXXXX/
  // 3. /feed/update/urn:li:share:XXXXXXXXXXXXXXX/
  // 4. /feed/update/urn:li:ugcPost:XXXXXXXXXXXXXXX/
  const isPostUrl = href =>
    /linkedin\.com\/posts\/.+-activity-\d/.test(href) ||
    /linkedin\.com\/feed\/update\/urn:li:(activity|share|ugcPost):\d/.test(href);

  for (const a of document.querySelectorAll('a[href]')) {
    const href = a.href;
    if (!isPostUrl(href)) continue;
    try {
      const url = new URL(href);
      const clean = `${url.origin}${url.pathname.replace(/\/$/, '')}/`;
      urls.add(clean);
    } catch (_) {}
  }

  return Array.from(urls);
}

// ─── Scrape analytics from an open post page ─────────────────────────────────

async function openAnalyticsPanel() {
  // Try clicking the "••• More" button on the post to open the menu
  const moreButtons = Array.from(document.querySelectorAll(
    'button[aria-label*="more"], button[aria-label*="More"], ' +
    '.feed-shared-control-menu__trigger, ' +
    'button.update-components-actor__more-button'
  ));

  for (const btn of moreButtons) {
    btn.click();
    await sleep(600);

    // Look for "View analytics" or "Analytics" menu item
    const menuItems = Array.from(document.querySelectorAll(
      '[role="menuitem"], .artdeco-dropdown__item, li.feed-shared-control-menu__item'
    ));
    const analyticsItem = menuItems.find(el =>
      /analytics/i.test(el.textContent)
    );

    if (analyticsItem) {
      analyticsItem.click();
      return true;
    }

    // Close the menu and try the next button
    document.body.click();
    await sleep(300);
  }
  return false;
}

async function waitForAnalyticsPanel(timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    // LinkedIn analytics panel selectors (may vary — covers several layouts)
    const panel =
      document.querySelector('.analytics-container') ||
      document.querySelector('[data-test-id="analytics-panel"]') ||
      document.querySelector('.post-analytics-container') ||
      // Fallback: look for a container with the word "Impressions"
      Array.from(document.querySelectorAll('*')).find(el =>
        el.children.length > 0 &&
        el.textContent.includes('Impressions') &&
        el.textContent.includes('Members reached') &&
        el.closest('dialog, aside, .artdeco-modal, [role="dialog"]')
      );
    if (panel) return panel;
    await sleep(400);
  }
  return null;
}

/**
 * Scrape key-value rows from the analytics panel.
 * LinkedIn renders them as pairs of elements — label on one line, value on the next.
 */
function scrapeAnalyticsPanel(panel) {
  const data = {};

  // Strategy: find all text nodes inside the panel and pair label→value
  // LinkedIn typically uses dt/dd, or consecutive divs, or li elements
  const rows = panel.querySelectorAll('li, [class*="analytic"], [class*="insight"], dt, tr');

  for (const row of rows) {
    const text = row.textContent.replace(/\s+/g, ' ').trim();

    const patterns = [
      [/impressions[:\s]+([\d,]+)/i, 'impressions'],
      [/members reached[:\s]+([\d,]+)/i, 'members_reached'],
      [/profile viewers?[:\s]+([\d,]+)/i, 'profile_viewers'],
      [/followers? gained[:\s]+([\d,]+)/i, 'follows'],
      [/reactions?[:\s]+([\d,]+)/i, 'reactions'],
      [/comments?[:\s]+([\d,]+)/i, 'comments'],
      [/reposts?[:\s]+([\d,]+)/i, 'reposts'],
      [/saves?[:\s]+([\d,]+)/i, 'saves'],
      [/sends?[:\s]+([\d,]+)/i, 'sends'],
      [/top job title[:\s]+(.+)/i, 'top_job_title'],
      [/top location[:\s]+(.+)/i, 'top_location'],
      [/top industry[:\s]+(.+)/i, 'top_industry'],
    ];

    for (const [re, field] of patterns) {
      const m = text.match(re);
      if (m && !(field in data)) {
        data[field] = ['impressions','members_reached','profile_viewers','follows',
                       'reactions','comments','reposts','saves','sends'].includes(field)
          ? parseNum(m[1])
          : m[1].trim();
      }
    }
  }

  // Fallback: scan all text nodes with large numbers for known labels
  if (Object.keys(data).length < 3) {
    const allText = panel.innerText || panel.textContent;
    const lines = allText.split(/\n/).map(l => l.trim()).filter(Boolean);
    for (let i = 0; i < lines.length - 1; i++) {
      const label = lines[i].toLowerCase();
      const value = lines[i + 1];
      if (/^impression/.test(label)) data.impressions = parseNum(value);
      else if (/members reached/.test(label)) data.members_reached = parseNum(value);
      else if (/profile viewer/.test(label)) data.profile_viewers = parseNum(value);
      else if (/follower.*gained/.test(label)) data.follows = parseNum(value);
      else if (/^reaction/.test(label)) data.reactions = parseNum(value);
      else if (/^comment/.test(label)) data.comments = parseNum(value);
      else if (/^repost/.test(label)) data.reposts = parseNum(value);
      else if (/^save/.test(label)) data.saves = parseNum(value);
      else if (/^send/.test(label)) data.sends = parseNum(value);
      else if (/top job title/.test(label)) data.top_job_title = value;
      else if (/top location/.test(label)) data.top_location = value;
      else if (/top industry/.test(label)) data.top_industry = value;
    }
  }

  return data;
}

// ─── Get post metadata from the current page ────────────────────────────────

function getPostMeta() {
  // Post URL from canonical or current URL
  const canonical = document.querySelector('link[rel="canonical"]');
  const post_url = canonical ? canonical.href : window.location.href.split('?')[0];

  // Date: look for time element with datetime attribute
  const timeEl = document.querySelector('time[datetime], .feed-shared-actor__sub-description time');
  let published_at = null;
  if (timeEl) {
    const dt = timeEl.getAttribute('datetime') || timeEl.textContent;
    try { published_at = new Date(dt).toISOString().split('T')[0]; } catch (_) {}
  }

  // Excerpt: first ~120 chars of post text
  const textEl = document.querySelector(
    '.feed-shared-update-v2__description, ' +
    '.feed-shared-text, ' +
    '[data-test-id="main-feed-activity-card__commentary"]'
  );
  const title_excerpt = textEl
    ? textEl.textContent.trim().slice(0, 120).replace(/\s+/g, ' ')
    : null;

  return { post_url, published_at, title_excerpt };
}

// ─── Send data to local backend ──────────────────────────────────────────────

async function sendToBackend(postData) {
  const res = await fetch(`${API_BASE}/upload/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(postData),
  });
  if (!res.ok) throw new Error(`Backend error: ${res.status}`);
  return res.json();
}

// ─── Message handler (called from background.js) ─────────────────────────────

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action === 'COLLECT_POSTS') {
    collectPostUrls().then(urls => sendResponse({ urls })).catch(e => sendResponse({ error: e.message }));
    return true; // async
  }

  if (msg.action === 'SCRAPE_CURRENT_POST') {
    (async () => {
      try {
        const opened = await openAnalyticsPanel();
        if (!opened) {
          sendResponse({ error: 'Could not open analytics panel. Make sure this is your own post.' });
          return;
        }
        const panel = await waitForAnalyticsPanel();
        if (!panel) {
          sendResponse({ error: 'Analytics panel did not load in time.' });
          return;
        }
        const metrics = scrapeAnalyticsPanel(panel);
        const meta = getPostMeta();
        const postData = { ...meta, ...metrics };
        const result = await sendToBackend(postData);
        sendResponse({ ok: true, status: result.status, postData });
      } catch (e) {
        sendResponse({ error: e.message });
      }
    })();
    return true;
  }
});
