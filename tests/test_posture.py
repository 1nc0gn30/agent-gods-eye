"""Unit tests for the radar threat posture aggregator.

100% Python Standard Library — Zero External Dependencies.
"""

from __future__ import annotations

import unittest

from agent_gods_eye.radar import RadarEngine


def _t(ip, score, level=None):
    d = {"ip": ip, "threat_score": score}
    if level is not None:
        d["threat_level"] = level
    return d


class TestThreatPosture(unittest.TestCase):
    def test_levels_mean_and_top_host(self):
        out = RadarEngine.threat_posture([
            _t("10.0.0.1", 90, "CRITICAL"),
            _t("10.0.0.2", 60, "HIGH"),
            _t("10.0.0.3", 20, "LOW"),
        ])
        self.assertEqual(out["target_count"], 3)
        self.assertEqual(out["by_level"], {"CRITICAL": 1, "HIGH": 1, "LOW": 1})
        self.assertAlmostEqual(out["mean_score"], 56.7, places=1)
        self.assertEqual(out["top_ip"], "10.0.0.1")
        self.assertEqual(out["top_score"], 90)

    def test_level_derived_from_score_when_missing(self):
        out = RadarEngine.threat_posture([_t("10.0.0.9", 80)])
        self.assertEqual(out["by_level"], {"CRITICAL": 1})

    def test_empty_input_is_zeroed(self):
        out = RadarEngine.threat_posture([])
        self.assertEqual(out, {"target_count": 0, "mean_score": 0.0,
                               "by_level": {}, "top_ip": None, "top_score": 0})

    def test_garbage_entries_never_raise(self):
        out = RadarEngine.threat_posture([None, "junk", 7, {"threat_score": "high", "ip": "10.0.0.5"}])
        self.assertEqual(out["target_count"], 1)
        self.assertEqual(out["by_level"], {"LOW": 1})

    def test_scores_clamped_to_range(self):
        out = RadarEngine.threat_posture([_t("10.0.0.1", 500), _t("10.0.0.2", -40)])
        self.assertAlmostEqual(out["mean_score"], 50.0)
        self.assertEqual(out["top_score"], 100)


if __name__ == "__main__":
    unittest.main()
