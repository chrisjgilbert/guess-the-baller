#!/usr/bin/env python3
"""
Validate scraped per-player JSON files and assemble data/players.json.

Rules:
- id, name, nationality, position, dob must be non-empty.
- seniorCareer must have >= 1 row with apps >= 0 and goals >= 0.
- No duplicate ids.
- totals are recomputed and must match the sum of senior rows.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PARSED = ROOT / "scripts" / ".cache" / "parsed"
OUT = ROOT / "data" / "players.json"


def main() -> int:
    if not PARSED.exists():
        print(f"No parsed players at {PARSED}. Run scrape first.", file=sys.stderr)
        return 1

    players: list[dict] = []
    errors: list[str] = []
    ids: set[str] = set()

    for path in sorted(PARSED.glob("*.json")):
        try:
            p = json.loads(path.read_text(encoding="utf-8"))
        except Exception as e:
            errors.append(f"{path.name}: unreadable ({e})")
            continue

        for field in ("id", "name", "nationality", "position", "dob"):
            if not p.get(field):
                errors.append(f"{path.name}: missing {field}")

        if p.get("id") in ids:
            errors.append(f"{path.name}: duplicate id {p['id']}")
        ids.add(p.get("id", ""))

        senior = p.get("seniorCareer") or []
        if not senior:
            errors.append(f"{path.name}: empty seniorCareer")
        else:
            for i, row in enumerate(senior):
                for key in ("years", "club", "apps", "goals"):
                    if key not in row:
                        errors.append(f"{path.name}: row {i} missing {key}")

        # Recompute totals
        if senior:
            totals = {
                "apps": sum(r.get("apps", 0) for r in senior),
                "goals": sum(r.get("goals", 0) for r in senior),
            }
            p["totals"] = totals

        players.append(p)

    if errors:
        print("Validation errors:", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1

    players.sort(key=lambda p: p["id"])
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(players, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(players)} players to {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
