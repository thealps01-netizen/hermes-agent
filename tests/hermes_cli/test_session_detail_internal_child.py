"""``GET /api/sessions/{id}`` marks a delegate child as internal, as the gateway's detail route does.

Exact-id reads resolve a subagent's own session (the desktop opens one as a watch tab) while list
endpoints omit it; without the bit the desktop lists the child as an ordinary chat.
"""

from __future__ import annotations

import asyncio

import pytest

import hermes_cli.web_routers.sessions as sessions_router


class _Record:
    def __init__(self, model_config: dict) -> None:
        self.model_config = model_config

    def as_session_row(self) -> dict:
        return {"id": "child", "source": "subagent", "title": None}


class _Store:
    def __init__(self, record: _Record) -> None:
        self.sessions = type("Sessions", (), {"get": staticmethod(lambda _sid: record)})()


def _detail(monkeypatch: pytest.MonkeyPatch, model_config: dict) -> dict:
    store = _Store(_Record(model_config))
    monkeypatch.setattr(sessions_router, "_resolve_session_id", lambda _store, sid: sid)
    monkeypatch.setattr(sessions_router, "_with_db", lambda _profile, fn, read_only=False: fn(store))
    return asyncio.run(sessions_router.get_session_detail("child", None))


def test_a_delegate_child_is_internal(monkeypatch: pytest.MonkeyPatch) -> None:
    assert _detail(monkeypatch, {"_delegate_from": "parent", "_subagent_id": "sa-0"})["is_internal_child"] is True


def test_an_ordinary_session_is_not(monkeypatch: pytest.MonkeyPatch) -> None:
    assert _detail(monkeypatch, {})["is_internal_child"] is False
    assert _detail(monkeypatch, {"_branched_from": "other"})["is_internal_child"] is False
