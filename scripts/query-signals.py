#!/usr/bin/env python3
"""Read an AI Radar daily snapshot and emit a sorted selection as JSON."""

import argparse
from datetime import date, datetime
import json
from pathlib import Path
import subprocess
import sys
from zoneinfo import ZoneInfo


TIMEZONE = "America/Mexico_City"
IMPACT_RANK = {"low": 0, "medium": 1, "medium_high": 2, "high": 3}
DEFAULT_DATA_DIR = Path(__file__).resolve().parents[1] / "data" / "daily"


def parse_day(value):
    try:
        parsed = date.fromisoformat(value)
        if parsed.isoformat() != value:
            raise ValueError
    except ValueError:
        raise argparse.ArgumentTypeError("day must be a valid YYYY-MM-DD date") from None
    return value


def positive_integer(value):
    try:
        parsed = int(value)
        if parsed <= 0:
            raise ValueError
    except ValueError:
        raise argparse.ArgumentTypeError("limit must be a positive integer") from None
    return parsed


class JsonArgumentParser(argparse.ArgumentParser):
    def error(self, message):
        print(json.dumps({"error": message}, ensure_ascii=False), file=sys.stderr)
        self.exit(2)


def load_snapshot(data_dir, day):
    path = data_dir / f"{day}.json"
    validator = Path(__file__).with_name("read-daily-snapshot.js")
    result = subprocess.run(
        ["node", str(validator), str(path), day],
        capture_output=True, encoding="utf-8", check=False,
    )
    if result.returncode != 0:
        raise ValueError(result.stderr.strip() or "snapshot validation failed")
    return json.loads(result.stdout)


def select_signals(snapshot, limit, sort_by, order):
    signals = snapshot["signals"]
    descending = order == "desc"
    keys = {
        "news_date": lambda signal: signal["news_date"],
        "impact": lambda signal: IMPACT_RANK[signal["impact"]["level"]],
        "title": lambda signal: signal["title"].casefold(),
    }
    if sort_by == "original":
        ordered = list(reversed(signals)) if descending else list(signals)
    else:
        ordered = sorted(signals, key=keys[sort_by], reverse=descending)
    selected = ordered[:limit]
    return {
        "schema_version": snapshot["schema_version"],
        "date": snapshot["date"],
        "timezone": snapshot["timezone"],
        "total": len(signals),
        "returned": len(selected),
        "query": {"limit": limit, "sort": sort_by, "order": order},
        "signals": selected,
    }


def main(argv=None):
    parser = JsonArgumentParser(description=__doc__)
    parser.add_argument("--day", "--date", type=parse_day,
                        default=datetime.now(ZoneInfo(TIMEZONE)).date().isoformat(),
                        help=f"snapshot date YYYY-MM-DD (default: today in {TIMEZONE})")
    parser.add_argument("--limit", "-n", type=positive_integer, default=5,
                        help="maximum number of signals (default: 5)")
    parser.add_argument("--sort", choices=("original", "news_date", "impact", "title"),
                        default="news_date", help="sort field (default: news_date)")
    parser.add_argument("--order", choices=("asc", "desc"), default="desc",
                        help="sort direction (default: desc)")
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR,
                        help="directory containing YYYY-MM-DD.json snapshots")
    args = parser.parse_args(argv)
    try:
        snapshot = load_snapshot(args.data_dir, args.day)
        result = select_signals(snapshot, args.limit, args.sort, args.order)
    except (OSError, UnicodeError, ValueError, argparse.ArgumentTypeError) as error:
        print(json.dumps({"error": str(error)}, ensure_ascii=False), file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
