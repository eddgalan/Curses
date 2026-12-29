"""Behavioral checks for the read-only Python CLI and its shared Node validator."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "query-signals.py"


class QuerySignalsTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.path = Path(self.directory.name) / "2026-10-22.json"
        fixture_path = SCRIPT.parent.parent / "data" / "daily" / "2026-10-22.json"
        fixture = json.loads(fixture_path.read_text(encoding="utf-8"))
        self.snapshot = {
            **fixture,
            "signals": [
                {"id": "a", "title": "Zeta", "news_date": "2026-10-20",
                 "impact": {"level": "high"}, "evidence": {"summary": "Preserve me"}},
                {"id": "b", "title": "alpha", "news_date": "2026-10-22",
                 "impact": {"level": "medium"}},
                {"id": "c", "title": "Beta", "news_date": "2026-10-21",
                 "impact": {"level": "medium_high"}},
                {"id": "d", "title": "Gamma", "news_date": "2026-10-22",
                 "impact": {"level": "low"}},
            ],
        }
        template = fixture["signals"][0]
        self.snapshot["signals"] = [
            {
                **template,
                **signal,
                "impact": {**template["impact"], **signal["impact"]},
                "evidence": {**template["evidence"], **signal.get("evidence", {})},
            }
            for signal in self.snapshot["signals"]
        ]
        self.path.write_text(json.dumps(self.snapshot), encoding="utf-8")

    def run_query(self, *arguments):
        return subprocess.run(
            [sys.executable, str(SCRIPT), "--data-dir", self.directory.name,
             "--day", "2026-10-22", *arguments],
            capture_output=True, text=True, cwd=self.directory.name,
        )

    def test_sorting_happens_before_limit_and_ties_are_stable(self):
        result = self.run_query("-n", "2")
        self.assertEqual(result.returncode, 0, result.stderr)
        data = json.loads(result.stdout)
        self.assertEqual([s["id"] for s in data["signals"]], ["b", "d"])
        self.assertEqual((data["total"], data["returned"]), (4, 2))

    def test_supported_orderings(self):
        cases = [
            ("impact", "desc", ["a", "c", "b", "d"]),
            ("impact", "asc", ["d", "b", "c", "a"]),
            ("title", "asc", ["b", "c", "d", "a"]),
            ("title", "desc", ["a", "d", "c", "b"]),
            ("news_date", "asc", ["a", "c", "b", "d"]),
            ("original", "asc", ["a", "b", "c", "d"]),
            ("original", "desc", ["d", "c", "b", "a"]),
        ]
        for sort_by, order, expected in cases:
            with self.subTest(sort=sort_by, order=order):
                result = self.run_query("--sort", sort_by, "--order", order, "-n", "99")
                self.assertEqual(result.returncode, 0, result.stderr)
                data = json.loads(result.stdout)
                self.assertEqual([s["id"] for s in data["signals"]], expected)

    def test_preserves_full_signals_and_does_not_write_snapshot(self):
        before = self.path.read_bytes()
        result = self.run_query("--sort", "original", "--order", "asc", "-n", "99")
        data = json.loads(result.stdout)
        self.assertEqual(data["signals"], self.snapshot["signals"])
        self.assertEqual(data["returned"], 4)
        self.assertEqual(self.path.read_bytes(), before)

    def test_invalid_arguments_produce_json_errors(self):
        for args in [("-n", "0"), ("-n", "-1"), ("-n", "x"),
                     ("--day", "2026-02-30"), ("--day", "../../secret"),
                     ("--sort", "unknown"), ("--order", "unknown")]:
            with self.subTest(args=args):
                result = self.run_query(*args)
                self.assertEqual(result.returncode, 2)
                self.assertEqual(result.stdout, "")
                self.assertIn("error", json.loads(result.stderr))

    def test_missing_snapshot_does_not_fall_back_to_another_day(self):
        result = self.run_query("--day", "2026-10-21")
        self.assertEqual(result.returncode, 1)
        self.assertEqual(result.stdout, "")
        self.assertIn("2026-10-21.json", json.loads(result.stderr)["error"])

    def test_malformed_snapshots_produce_json_errors(self):
        invalid = ["{", "[]"]
        for key, value in [("schema_version", "2.0.0"), ("date", "2026-10-21"),
                           ("timezone", "UTC"), ("signals", {}),
                           ("signals", [self.snapshot["signals"][0]] * 2),
                           ("signals", [{"id": "a", "title": "A", "news_date": "bad"}]),
                           ("signals", [{"id": "a", "title": "A", "news_date": "2026-10-22",
                                         "impact": {"level": []}}])]:
            invalid.append(json.dumps({**self.snapshot, key: value}))
        for content in invalid:
            with self.subTest(content=content):
                self.path.write_text(content, encoding="utf-8")
                result = self.run_query()
                self.assertEqual(result.returncode, 1)
                self.assertEqual(result.stdout, "")
                self.assertIn("error", json.loads(result.stderr))


if __name__ == "__main__":
    unittest.main()
