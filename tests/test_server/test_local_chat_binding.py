# SPDX-License-Identifier: AGPL-3.0-or-later
import hashlib
import json
from pathlib import Path
import shutil
import sqlite3
import subprocess
import sys

from fastapi import HTTPException
import pytest

from superlocalmemory.server.routes.local_chats import _binding_target, _check_binding


def test_binding_survives_refresh_without_capturing_same_title(tmp_path, monkeypatch):
    monkeypatch.setenv("HOME", str(tmp_path))
    root = tmp_path / "service"
    script = root / "bin/chat_archive.py"
    script.parent.mkdir(parents=True)
    (root / "state").mkdir()
    shutil.copy(Path(__file__).resolve().parents[2] / "extras/zh-glass/chat_archive.py", script)
    base = tmp_path / ".gemini/antigravity"
    base.mkdir(parents=True)
    db = sqlite3.connect(base / "conversation_summaries.db")
    db.execute("CREATE TABLE conversation_summaries (conversation_id,workspace_uris,title,parent_conversation_id,project_id)")
    for sid in ("one", "two"):
        db.execute("INSERT INTO conversation_summaries VALUES (?, '[]', 'Same title', '', 'outside-of-project')", (sid,))
        logs = base / "brain" / sid / ".system_generated/logs"
        logs.mkdir(parents=True)
        (logs / "transcript.jsonl").write_text(json.dumps({"type":"USER_INPUT","content":"hello","created_at":"2026-01-02"}))
    db.commit()
    db.close()
    folder = root / "state/local-chats"
    key = hashlib.sha256(b"Antigravityone").hexdigest()
    other = hashlib.sha256(b"Antigravitytwo").hexdigest()
    project = tmp_path / "Sample Project"
    project.mkdir()
    target = _binding_target(str(project), root)
    assert target["project"] == "sample-project-" + hashlib.sha256(str(project).encode()).hexdigest()[:12]
    subprocess.run([sys.executable, script], check=True)
    _check_binding(folder, key, target, commit=True)
    for _ in range(2):
        subprocess.run([sys.executable, script], check=True)
        rows = json.loads((folder / "catalog.json").read_text())
        assert rows[key]["folder"] == str(project)
        assert rows[key]["project"] == target["project"]
        assert rows[other]["project"] == "unassigned"
        _check_binding(folder, key, target, commit=True)
    with pytest.raises(HTTPException) as err:
        _check_binding(folder, key, dict(target, project="different"), commit=True)
    assert err.value.status_code == 409
    for raw in ("relative", str(tmp_path), str(root), str(tmp_path / "missing")):
        with pytest.raises(HTTPException):
            _binding_target(raw, root)
