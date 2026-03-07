# LinkedIn Stats Tracker

A personal web app to track your LinkedIn post performance over time.

## Features

- **Import** LinkedIn per-post CSV exports (bulk multi-file upload)
- **Dashboard** with KPI cards and charts (timeline + top posts by any metric)
- **Posts list** sortable by impressions, reactions, saves, reposts, followers gained, etc.
- **Post detail** with full metrics and radar chart + audience highlights
- **Manual entry** to add/edit posts without a CSV

## Tracked Metrics

| Metric | Description |
|--------|-------------|
| Impressions | Total post views |
| Members Reached | Unique people who saw the post |
| Profile Viewers | People who viewed your profile after the post |
| Followers Gained | New followers attributed to the post |
| Reactions | Likes, celebrates, etc. |
| Comments | Number of comments |
| Reposts | Number of reposts |
| Saves | Number of saves/bookmarks |
| Sends on LinkedIn | Times the post was shared via message |

## Quick Start

```bash
./start.sh
```

Then open **http://localhost:5173**

**Requirements:** Python 3.10+, Node.js 18+, pip

## How to Import Your Posts

1. Open a LinkedIn post
2. Click **•••** → **View analytics**
3. Click **Export** (top right of the analytics panel)
4. Save the CSV
5. Repeat for each post you want to track
6. In the app, go to **Import CSV** and upload all files at once

Re-uploading the same CSV is safe — duplicates are skipped automatically.

## Manual Entry

Go to **Add Post** in the sidebar to enter metrics manually without a CSV.
