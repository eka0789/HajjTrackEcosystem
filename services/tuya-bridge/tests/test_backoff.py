"""Unit test backoff kuota tuya-bridge.

Jalankan dari services/tuya-bridge:
    python -m pytest tests/ -q
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import tuya_bridge as tb  # noqa: E402


def test_normal_pakai_poll_sec():
    assert tb._backoff(5.0, 0, 0) == 5.0
    assert tb._backoff(2.0, 0, 0) == 2.0


def test_quota_mundur_eksponensial_dan_terkunci_maks():
    assert tb._backoff(5.0, 1, 0) == 300.0
    assert tb._backoff(5.0, 2, 0) == 600.0
    assert tb._backoff(5.0, 3, 0) == 1200.0
    assert tb._backoff(5.0, 4, 0) == 1800.0
    assert tb._backoff(5.0, 99, 0) == 1800.0


def test_error_lain_mundur_hingga_60_dtk():
    assert tb._backoff(5.0, 0, 1) == 10.0
    assert tb._backoff(5.0, 0, 2) == 20.0
    assert tb._backoff(5.0, 0, 4) == 60.0
    assert tb._backoff(5.0, 0, 99) == 60.0


def test_quota_menang_dibanding_error():
    assert tb._backoff(5.0, 1, 5) == 300.0


def test_backoff_env_custom():
    tb.QUOTA_BACKOFF_SEC = 60.0
    try:
        assert tb._backoff(5.0, 1, 0) == 60.0
        assert tb._backoff(5.0, 3, 0) == 240.0
    finally:
        tb.QUOTA_BACKOFF_SEC = 300.0
