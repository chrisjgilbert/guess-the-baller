#!/usr/bin/env python3
"""
Scrape Wikipedia football player infoboxes into per-player JSON files.

Usage:
  python3 scripts/scrape_players.py
  python3 scripts/scrape_players.py --limit 10
  python3 scripts/scrape_players.py --only "Lionel Messi"
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
import unicodedata
from pathlib import Path
from urllib.parse import quote
from typing import Optional

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ROOT / "scripts"
CACHE_HTML = SCRIPTS / ".cache" / "html"
CACHE_PARSED = SCRIPTS / ".cache" / "parsed"
FAILURES = SCRIPTS / "failures.json"
SEEDS = SCRIPTS / "seeds.txt"

WIKI_API = "https://en.wikipedia.org/api/rest_v1/page/html/{title}"
HEADERS = {
    "User-Agent": "GuessTheBaller/0.1 (https://github.com/chris/guess-the-baller; chris@gosupercritical.com)",
}

RATE_LIMIT_SECS = 1.0
TIMEOUT = 30


def slugify(title: str) -> str:
    s = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()
    return s


def strip_accents(s: str) -> str:
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()


def load_seeds() -> list[str]:
    if not SEEDS.exists():
        raise FileNotFoundError(f"Seeds file not found: {SEEDS}")
    titles: list[str] = []
    for line in SEEDS.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        titles.append(line)
    return titles


def fetch_html(title: str, force: bool = False) -> str:
    CACHE_HTML.mkdir(parents=True, exist_ok=True)
    cached = CACHE_HTML / f"{slugify(title)}.html"
    if cached.exists() and not force:
        return cached.read_text(encoding="utf-8")
    url = WIKI_API.format(title=quote(title.replace(" ", "_")))
    r = requests.get(url, headers=HEADERS, timeout=TIMEOUT)
    r.raise_for_status()
    cached.write_text(r.text, encoding="utf-8")
    time.sleep(RATE_LIMIT_SECS)
    return r.text


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", text or "").strip()


def first_int(s: str) -> Optional[int]:
    m = re.search(r"-?\d+", s.replace(",", ""))
    return int(m.group()) if m else None


def parse_career_row(cell_texts: list[str]) -> Optional[dict]:
    """Expect: [years, team, apps, goals]. Extra trailing cells tolerated."""
    if len(cell_texts) < 4:
        return None
    years, team, apps_s, goals_s = cell_texts[0], cell_texts[1], cell_texts[2], cell_texts[3]

    loan = False
    # Arrow marker denotes a loan
    if "→" in team or team.startswith("→"):
        loan = True
        team = team.replace("→", "").strip()
    if "(loan)" in team.lower():
        loan = True
        team = re.sub(r"\s*\(loan\)\s*", " ", team, flags=re.I).strip()

    apps = first_int(apps_s)
    goals = first_int(goals_s)

    if years == "" or team == "" or apps is None or goals is None:
        return None
    # Years must look like a year range or single year
    if not re.search(r"\b(19|20)\d{2}\b", years):
        return None

    return {"years": years, "club": team, "loan": loan, "apps": apps, "goals": goals}


SECTION_MARKERS = {
    "senior": ("senior career",),
    "international": ("international career",),
    "other": ("youth career", "managerial career", "teams managed"),
}


def identify_section(text: str) -> Optional[str]:
    t = text.lower()
    for key, markers in SECTION_MARKERS.items():
        if any(m in t for m in markers):
            return key
    return None


def parse_nationality_from_national_team(value: str) -> str:
    """Value looks like 'Italy 30 (7)' or 'Italy U21 16 (5) Italy 30 (7)' — take the last team name before digits."""
    # Reduce to text, then drop trailing digits
    # Prefer the last national team entry (senior team is usually listed last if U-teams appear first)
    # Simplest heuristic: match last "<Word(s)> <digits>"
    matches = re.findall(r"([A-Za-zÀ-ÿ\.\-\s]+?)\s+\d+\s*\(\d+\)", value)
    if matches:
        return clean(matches[-1])
    m = re.match(r"^([^\d]+?)(?:\s+\d|$)", value)
    return clean(m.group(1) if m else value)


def parse_infobox(title: str, html: str) -> dict:
    soup = BeautifulSoup(html, "html.parser")
    box = soup.select_one("table.infobox.vcard") or soup.select_one("table.infobox")
    if not box:
        raise ValueError("no infobox found")

    # Name — use the seed title. The `.fn`/caption span sometimes includes honour
    # suffixes (e.g. "Cristiano Ronaldo GOIH ComM"), whereas the title is canonical.
    name = title

    # DOB
    bday_el = box.select_one(".bday")
    dob = clean(bday_el.get_text(" ")) if bday_el else ""

    position: str = ""
    nationality: str = ""
    place_of_birth_country: str = ""
    senior: list[dict] = []
    international_teams: list[str] = []  # e.g. ["Italy U16", "Italy U21", "Italy"]

    section: Optional[str] = None
    for tr in box.find_all("tr", recursive=True):
        cells = tr.find_all(["th", "td"], recursive=False)
        if not cells:
            continue

        # Section header: single th spanning the row
        if len(cells) == 1 and cells[0].name == "th":
            text = clean(cells[0].get_text(" "))
            sec = identify_section(text)
            if sec == "senior":
                section = "senior"
            elif sec == "international":
                section = "international"
            elif sec == "other":
                section = None
            continue

        # Label / value row (th + td)
        if len(cells) == 2 and cells[0].name == "th":
            label = clean(cells[0].get_text(" ")).lower()
            value = clean(cells[1].get_text(" "))
            if not position and "position" in label:
                position = value
                continue
            if not nationality and ("national team" in label):
                nationality = parse_nationality_from_national_team(value)
                continue
            if not place_of_birth_country and ("place of birth" in label or label == "born"):
                parts = [p.strip() for p in re.split(r",|\n", value) if p.strip()]
                if parts:
                    place_of_birth_country = parts[-1]
                continue

        # Career data row inside senior section
        if section == "senior":
            texts = [clean(c.get_text(" ")) for c in cells]
            if texts and texts[0].lower() in {"years", "year"}:
                continue
            if texts and texts[0].lower() == "total":
                section = None
                continue
            row = parse_career_row(texts)
            if row:
                senior.append(row)
            continue

        # International section: capture team names so we can pick the senior national team
        if section == "international":
            texts = [clean(c.get_text(" ")) for c in cells]
            if texts and texts[0].lower() in {"years", "year"}:
                continue
            if len(texts) >= 2 and re.search(r"\b(19|20)\d{2}\b", texts[0]):
                team = texts[1].strip()
                if team:
                    international_teams.append(team)
            continue

    # Prefer the senior national team from International career rows.
    # Strip U-team suffixes like "Italy U21" -> "Italy"; pick the team with no "U<n>" or "B" suffix
    # if any exists; otherwise fall back to stripping the suffix from the last team.
    senior_national = ""
    for t in international_teams:
        if not re.search(r"\bU\d+\b|\bU-?\d+\b|\bB\b", t):
            senior_national = t
            break
    if not senior_national and international_teams:
        last = international_teams[-1]
        senior_national = re.sub(r"\s*\b(U-?\d+|B)\b.*$", "", last).strip()

    if senior_national:
        nationality = senior_national
    elif not nationality:
        nationality = place_of_birth_country

    # Strip trailing digits or parenthetical residue
    nationality = re.sub(r"\s*\(.*?\)\s*", "", nationality).strip()
    nationality = re.sub(r"\s+\d.*$", "", nationality).strip()

    if not senior:
        raise ValueError("no senior career rows parsed")

    totals = {
        "apps": sum(r["apps"] for r in senior),
        "goals": sum(r["goals"] for r in senior),
    }

    aliases = build_aliases(name)

    return {
        "id": slugify(title),
        "name": name,
        "aliases": aliases,
        "nationality": nationality,
        "position": position,
        "dob": dob,
        "seniorCareer": senior,
        "totals": totals,
        "wikipediaTitle": title,
    }


def build_aliases(name: str) -> list[str]:
    s = {name.lower(), strip_accents(name).lower()}
    parts = name.split()
    if len(parts) > 1:
        last = parts[-1]
        s.add(last.lower())
        s.add(strip_accents(last).lower())
    return sorted(x for x in s if x)


def save_parsed(player: dict) -> None:
    CACHE_PARSED.mkdir(parents=True, exist_ok=True)
    (CACHE_PARSED / f"{player['id']}.json").write_text(
        json.dumps(player, indent=2, ensure_ascii=False), encoding="utf-8"
    )


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=None)
    ap.add_argument("--only", action="append", default=[], help="Scrape only this title (repeatable)")
    ap.add_argument("--force", action="store_true", help="Bypass HTML cache")
    args = ap.parse_args()

    titles = args.only or load_seeds()
    if args.limit:
        titles = titles[: args.limit]

    failures: list[dict] = []
    successes = 0

    for title in titles:
        try:
            html = fetch_html(title, force=args.force)
            player = parse_infobox(title, html)
            save_parsed(player)
            successes += 1
            print(f"[ok] {title}  ({len(player['seniorCareer'])} clubs, totals {player['totals']['apps']}/{player['totals']['goals']})")
        except Exception as e:
            print(f"[fail] {title}: {e}", file=sys.stderr)
            failures.append({"title": title, "error": str(e)})

    FAILURES.write_text(json.dumps(failures, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nDone. {successes}/{len(titles)} scraped. Failures logged to {FAILURES}")
    return 0 if not failures else 1


if __name__ == "__main__":
    sys.exit(main())
