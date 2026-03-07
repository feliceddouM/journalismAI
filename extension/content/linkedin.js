/**
 * LinkedIn Stats Tracker — Content Script
 *
 * Two responsibilities:
 *
 * 1. COLLECT_POSTS (on /recent-activity/all/):
 *    Scrolls the feed and returns all post URLs found.
 *
 * 2. SCRAPE_ANALYTICS_PAGE (on /analytics/post-summary/urn:li:activity:XXX/):
 *    Reads the already-rendered analytics page and returns the stats.
 *    No clicking required — background.js navigates here directly.
 */

const API_BASE = 'http://localhost:8000/api';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function parseNum(str) {
  if (str == null) return 0;
  return parseInt(String(str).replace(/[^\d]/g, ''), 10) || 0;
}

/**
 * Convert a LinkedIn relative timestamp ("1w", "2mo", "3d") to an ISO date string.
 * Used when the analytics page only shows relative time for the post.
 */
function relativeTimeToDate(text) {
  const now = new Date();
  const m = text.match(/(\d+)\s*(mo|m|w|d|h)/i);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  const unit = m[2].toLowerCase();
  if (unit === 'mo') now.setMonth(now.getMonth() - n);
  else if (unit === 'w') now.setDate(now.getDate() - n * 7);
  else if (unit === 'd') now.setDate(now.getDate() - n);
  else if (unit === 'h') now.setHours(now.getHours() - n);
  return now.toISOString().split('T')[0];
}

// ─── 1. Collect post URLs from the activity feed ──────────────────────────────

async function collectPostUrls() {
  // Scroll to lazy-load all posts
  let lastHeight = 0;
  for (let i = 0; i < 20; i++) {
    window.scrollTo(0, document.body.scrollHeight);
    await sleep(1800);
    if (document.body.scrollHeight === lastHeight) break;
    lastHeight = document.body.scrollHeight;
  }
  window.scrollTo(0, 0);

  const urls = new Set();

  // LinkedIn post URLs on the activity page:
  // /posts/username_slug-activity-XXXXXXXXXXXXXXX-XXXX/  ← most common
  // /feed/update/urn:li:activity:XXXXXXXXXXXXXXX/
  // /feed/update/urn:li:share:XXXXXXXXXXXXXXX/
  // /feed/update/urn:li:ugcPost:XXXXXXXXXXXXXXX/
  const isPostUrl = href =>
    /linkedin\.com\/posts\/.+-activity-\d/.test(href) ||
    /linkedin\.com\/feed\/update\/urn:li:(activity|share|ugcPost):\d/.test(href);

  for (const a of document.querySelectorAll('a[href]')) {
    if (!isPostUrl(a.href)) continue;
    try {
      const url = new URL(a.href);
      urls.add(`${url.origin}${url.pathname.replace(/\/$/, '')}/`);
    } catch (_) {}
  }

  return Array.from(urls);
}

// ─── 2. Scrape the dedicated analytics page ───────────────────────────────────

/**
 * Wait until the analytics page has rendered its main content.
 * The page title "Post analytics" is a reliable indicator.
 */
async function waitForAnalyticsPage(timeoutMs = 12000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const text = document.body.innerText || '';
    if (text.includes('Impressions') && text.includes('Members reached')) return true;
    await sleep(500);
  }
  return false;
}

/**
 * Scrape all stats from the /analytics/post-summary/ page.
 *
 * Page layout (from top to bottom):
 *   "Post analytics"  [Export]
 *   "Felice W. posted this • 1w"
 *   [Post excerpt]
 *
 *   Discovery
 *     608          282
 *     Impressions  Members reached      ← big number sits ABOVE its label
 *
 *   Profile activity
 *     Profile viewers from this post    9    ← label left, number right
 *     Followers gained from this post   0
 *
 *   Engagement
 *     Reactions    X
 *     Comments     X
 *     Reposts      X
 *     Saves        X
 *     Sends        X
 *
 *   Top companies / job titles / locations / industries (optional)
 */
function scrapeAnalyticsPage() {
  // Scroll to bottom first so all sections are rendered
  window.scrollTo(0, document.body.scrollHeight);

  const lines = (document.body.innerText || '')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  const data = {};
  const isNum = s => /^\d[\d,.]*$/.test(s.trim());

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const next = lines[i + 1] || '';
    const lower = line.toLowerCase();

    // ── Number-then-label pattern (Discovery section) ──────────────────────
    // LinkedIn renders big stats as a number on one line, label on the next.
    if (isNum(line)) {
      const labelBelow = next.toLowerCase();
      if (labelBelow === 'impressions' && !('impressions' in data)) {
        data.impressions = parseNum(line); i++; continue;
      }
      if (labelBelow === 'members reached' && !('members_reached' in data)) {
        data.members_reached = parseNum(line); i++; continue;
      }
    }

    // ── Label-then-number pattern (Profile activity & Engagement) ──────────
    if (isNum(next)) {
      if (/profile viewers? from this post/.test(lower))   { data.profile_viewers = parseNum(next); i++; continue; }
      if (/followers? gained from this post/.test(lower))  { data.follows          = parseNum(next); i++; continue; }
      if (/^reactions$/.test(lower))                        { data.reactions        = parseNum(next); i++; continue; }
      if (/^comments$/.test(lower))                         { data.comments         = parseNum(next); i++; continue; }
      if (/^reposts$/.test(lower))                          { data.reposts          = parseNum(next); i++; continue; }
      if (/^saves$/.test(lower))                            { data.saves            = parseNum(next); i++; continue; }
      if (/^sends?$/.test(lower))                           { data.sends            = parseNum(next); i++; continue; }
    }

    // ── Top audience fields ─────────────────────────────────────────────────
    // Rendered as "Top job titles" header, then a list of entries.
    // We capture the first (most common) entry for each category.
    if (/^top job title/.test(lower) && !('top_job_title' in data) && next && !isNum(next)) {
      data.top_job_title = next; i++; continue;
    }
    if (/^top location/.test(lower) && !('top_location' in data) && next && !isNum(next)) {
      data.top_location = next; i++; continue;
    }
    if (/^top industr/.test(lower) && !('top_industry' in data) && next && !isNum(next)) {
      data.top_industry = next; i++; continue;
    }
  }

  // ── Post excerpt (first ~120 chars of post body on analytics page) ────────
  // The page shows: "Name posted this • Xw\n[post text]"
  const postedIdx = lines.findIndex(l => /posted this/.test(l));
  if (postedIdx !== -1) {
    // Collect lines after "posted this" until we hit a section header
    const sectionHeaders = /^(discovery|profile activity|engagement|top |post analytics)/i;
    const excerptLines = [];
    for (let j = postedIdx + 1; j < lines.length && j < postedIdx + 10; j++) {
      if (sectionHeaders.test(lines[j])) break;
      if (lines[j] === '...show more') break;
      excerptLines.push(lines[j]);
    }
    const excerpt = excerptLines.join(' ').trim();
    if (excerpt) data.title_excerpt = excerpt.slice(0, 120);

    // Relative date from "posted this • 1w" / "posted this • 2mo"
    const relMatch = lines[postedIdx].match(/•\s*(.+)$/);
    if (relMatch) {
      const relPart = relMatch[1].replace(/edited/i, '').trim();
      const approxDate = relativeTimeToDate(relPart);
      if (approxDate) data.published_at = approxDate;
    }
  }

  return data;
}

// ─── Send data to local backend ───────────────────────────────────────────────

async function sendToBackend(postData) {
  const res = await fetch(`${API_BASE}/upload/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(postData),
  });
  if (!res.ok) throw new Error(`Backend ${res.status}`);
  return res.json();
}

// ─── Message handler ──────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {

  // ── Collect post URLs from the activity feed page ──────────────────────────
  if (msg.action === 'COLLECT_POSTS') {
    collectPostUrls()
      .then(urls => sendResponse({ urls }))
      .catch(e  => sendResponse({ error: e.message }));
    return true;
  }

  // ── Scrape the /analytics/post-summary/ page ───────────────────────────────
  if (msg.action === 'SCRAPE_ANALYTICS_PAGE') {
    (async () => {
      try {
        const ready = await waitForAnalyticsPage();
        if (!ready) {
          sendResponse({ error: 'Analytics page did not load (no Impressions data found).' });
          return;
        }

        const metrics = scrapeAnalyticsPage();
        const postData = {
          post_url: msg.postUrl,   // original post URL passed from background.js
          published_at: metrics.published_at || new Date().toISOString().split('T')[0],
          ...metrics,
        };

        const result = await sendToBackend(postData);
        sendResponse({ ok: true, status: result.status });
      } catch (e) {
        sendResponse({ error: e.message });
      }
    })();
    return true;
  }
});
