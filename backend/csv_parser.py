"""
Parse LinkedIn's per-post CSV export format.

The LinkedIn CSV is a vertical key-value file (not a table), like:
  Post URL,https://www.linkedin.com/feed/...
  Post Date,Dec 5, 2025
  Post Publish Time,1:35 PM
  ...
  Impressions,849
  Members reached,357
  ...

Supports uploading multiple files at once (one file per post).
"""

import io
from datetime import date
from typing import Optional
import pandas as pd

# Maps canonical field name → list of known LinkedIn CSV label variants (lowercased)
FIELD_MAP = {
    "post_url":        ["post url", "url"],
    "published_at":    ["post date", "date"],
    "publish_time":    ["post publish time", "publish time", "time"],
    "impressions":     ["impressions"],
    "members_reached": ["members reached", "unique impressions", "unique views", "reach"],
    "profile_viewers": ["profile viewers from this post", "profile viewers", "profile views"],
    "follows":         ["followers gained from this post", "followers gained", "follows", "new followers"],
    "reactions":       ["reactions", "likes", "total reactions"],
    "comments":        ["comments", "total comments"],
    "reposts":         ["reposts", "shares", "total shares"],
    "saves":           ["saves", "bookmarks"],
    "sends":           ["sends on linkedin", "sends", "messages"],
    "top_job_title":   ["top job title"],
    "top_location":    ["top location"],
    "top_industry":    ["top industry"],
}


def _safe_int(value) -> int:
    try:
        return int(str(value).strip().replace(",", ""))
    except (ValueError, TypeError):
        return 0


def _parse_date(value: str) -> Optional[date]:
    try:
        return pd.to_datetime(value.strip()).date()
    except Exception:
        return None


def parse_linkedin_csv(file_bytes: bytes, filename: str = "") -> tuple[Optional[dict], Optional[str]]:
    """
    Parse a single vertical LinkedIn post CSV.
    Returns (post_dict, error_message). On success error_message is None.
    """
    try:
        text = file_bytes.decode("utf-8-sig")  # handle Excel BOM
    except UnicodeDecodeError:
        text = file_bytes.decode("latin-1")

    # Build a key→value lookup from the CSV rows
    lookup: dict[str, str] = {}
    try:
        df = pd.read_csv(io.StringIO(text), header=None, dtype=str)
        for _, row in df.iterrows():
            if len(row) >= 2 and pd.notna(row[0]) and pd.notna(row[1]):
                key = str(row[0]).strip().lower()
                val = str(row[1]).strip()
                lookup[key] = val
    except Exception as e:
        return None, f"{filename}: failed to read CSV — {e}"

    if not lookup:
        return None, f"{filename}: empty or unreadable file"

    # Resolve canonical fields from the lookup
    result: dict = {}
    for canonical, variants in FIELD_MAP.items():
        for variant in variants:
            if variant in lookup:
                result[canonical] = lookup[variant]
                break

    # Parse and validate published_at (required)
    raw_date = result.get("published_at")
    if not raw_date:
        return None, f"{filename}: missing Post Date"
    parsed_date = _parse_date(raw_date)
    if not parsed_date:
        return None, f"{filename}: unparseable date '{raw_date}'"
    result["published_at"] = parsed_date

    # Coerce integer fields
    for field in ("impressions", "members_reached", "profile_viewers", "follows",
                  "reactions", "comments", "reposts", "saves", "sends"):
        result[field] = _safe_int(result.get(field, 0))

    # Ensure string fields are clean
    for field in ("post_url", "publish_time", "top_job_title", "top_location", "top_industry"):
        val = result.get(field)
        result[field] = val if val else None

    return result, None


def parse_multiple_csvs(files: list[tuple[str, bytes]]) -> tuple[list[dict], list[str]]:
    """
    Parse a list of (filename, file_bytes) tuples.
    Returns (list_of_post_dicts, list_of_error_strings).
    """
    posts = []
    errors = []
    for filename, file_bytes in files:
        post, error = parse_linkedin_csv(file_bytes, filename)
        if error:
            errors.append(error)
        elif post:
            posts.append(post)
    return posts, errors
