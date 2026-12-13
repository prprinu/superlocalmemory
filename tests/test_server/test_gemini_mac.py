# SPDX-License-Identifier: AGPL-3.0-or-later
import os
import sqlite3
import sys

from superlocalmemory.infra.mcp_processes import host_from_client
from superlocalmemory.server.routes.local_apps import _gemini_configured


def test_saved_connector(tmp_path, monkeypatch):
    monkeypatch.setenv("HOME", str(tmp_path))
    store = tmp_path / "Library/Application Support/com.google.GeminiMacOS/Data/custom-local-mcp-servers.store"
    store.parent.mkdir(parents=True)
    assert not _gemini_configured("/bin/slm-gemini")
    assert not store.exists()
    store.write_bytes(b"unknown format")
    assert not _gemini_configured("/bin/slm-gemini")
    store.unlink()
    db = sqlite3.connect(store)
    db.execute("CREATE TABLE ZPERSISTENTCUSTOMLOCALMCPSERVER (ZCOMMAND, ZNAME)")
    db.execute("INSERT INTO ZPERSISTENTCUSTOMLOCALMCPSERVER VALUES ('/bin/slm-gemini', 'SuperLocalMemory')")
    db.commit()
    db.close()
    before = store.read_bytes()
    assert _gemini_configured("/bin/slm-gemini")
    assert not _gemini_configured("/bin/other")
    assert before == store.read_bytes()


def test_desktop_entry(monkeypatch):
    from superlocalmemory.cli import gemini_mac
    monkeypatch.setattr(os, "environ", dict(os.environ, SLM_MCP_HOST="", SLM_MCP_ALL_TOOLS="1", SLM_MCP_TOOLS="x"))
    assert host_from_client(None, ancestors=["Gemini.app"]) == "gemini-mac"
    assert host_from_client(None, ancestors=["gemini-cli"]) == "gemini-cli"
    monkeypatch.setattr(sys, "argv", ["slm-gemini"])
    seen = []
    monkeypatch.setattr("superlocalmemory.cli.main.main", lambda: seen.append(sys.argv[:]))
    gemini_mac.main()
    assert seen == [["slm", "mcp"]]
    assert os.environ["SLM_MCP_PROFILE"] == "core"
    assert host_from_client(None, ancestors=[]) == "gemini-mac"
    assert "SLM_MCP_ALL_TOOLS" not in os.environ and "SLM_MCP_TOOLS" not in os.environ
