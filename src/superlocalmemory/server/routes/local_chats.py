# SPDX-License-Identifier: AGPL-3.0-or-later
"""Opt-in local archive for the desktop dashboard. No external requests."""

import json
import os
import re
from fastapi import APIRouter, HTTPException, Request
from superlocalmemory.storage.erasure_visibility import memory_erasure_clause
from .helpers import get_active_profile, get_db_connection

router = APIRouter()


@router.post("/api/local-chat/read")
def read_local_chat(
    request: Request,
    profile: str,
    loose: bool = False,
    sidebar: bool = False,
    memory: str = "",
    key: str = "",
    refresh: bool = False,
):
    import subprocess, sys
    from pathlib import Path
    from fastapi.responses import JSONResponse

    if (
        not os.environ.get("SLM_CHAT_ROOT")
        or not request.client
        or request.client.host not in ("127.0.0.1", "::1")
        or request.headers.get("origin") not in ("http://127.0.0.1:18797", "http://localhost:18797")
        or request.headers.get("x-local-chat") != "open"
        or request.headers.get("sec-fetch-site") != "same-origin"
    ):
        raise HTTPException(403, "Local dashboard only")
    if (loose and sidebar) or ((loose or sidebar) and (memory or profile != "")):
        raise HTTPException(400, "Archive only")
    if not (loose or sidebar) and (
        not profile or profile != get_active_profile() or profile in ("index", "unassigned")
    ):
        raise HTTPException(409, "Refresh the profile")
    configured = os.environ.get("SLM_CHAT_ROOT")
    if not configured:
        raise HTTPException(404, "Local archive disabled")
    root = Path(configured)
    sid = ""
    if memory:
        conn = get_db_connection()
        try:
            row = conn.execute(
                "SELECT session_id FROM memories WHERE profile_id=? AND memory_id=? AND scope='personal' "
                + memory_erasure_clause(conn),
                (profile, memory),
            ).fetchone()
            if not row:
                raise HTTPException(404, "No local session")
            sid = row["session_id"] if isinstance(row, dict) else row[0]
        finally:
            conn.close()
        if not sid:
            raise HTTPException(404, "Missing source")
    import html

    if request.headers.get("host") not in ("127.0.0.1:18797", "localhost:18797"):
        raise HTTPException(403, "Local dashboard only")
    if refresh:
        result = subprocess.run([sys.executable, str(root / "bin/chat_archive.py")], timeout=90, capture_output=True)
        if result.returncode:
            raise HTTPException(503, "Archive refresh failed")
    folder = root / "state/local-chats"
    catalog = json.loads((folder / "catalog.json").read_text())
    rows = {
        k: v
        for k, v in catalog.items()
        if v["project"] == ("unassigned" if loose else profile) and re.fullmatch("[a-f0-9]{64}", k)
    }

    def reply(body):
        return JSONResponse(
            body, headers={"Cache-Control": "private, no-store", "Cross-Origin-Resource-Policy": "same-origin"}
        )

    if sidebar:
        groups = json.loads((folder / "claude-sidebar.json").read_text())
        if not key:
            return reply(dict(groups=groups))
        allowed = {entry.get("key") for group in groups for entry in group["items"] if not entry.get("remote")}
        rows = {
            k: v
            for k, v in catalog.items()
            if k in allowed
            and v.get("desktop")
            and v.get("source") == "Claude Code"
            and re.fullmatch("[a-f0-9]{64}", k)
        }
    if sid:
        key = next((k for k, v in rows.items() if v["session"] == sid), None)
        if not key:
            raise HTTPException(404, "Source unavailable")
    if key:
        if key not in rows:
            raise HTTPException(404, "Source unavailable")
        data = (folder / (key + ".html")).read_text()
        messages = [
            dict(role=role, time=html.unescape(t), text=html.unescape(body))
            for role, t, body in re.findall(
                r'<article class="(user|assistant|system)"><b>[^<]*</b>\s*<small>#\d+\s*([^<]*)</small><pre>([^<]*)</pre></article>',
                data,
            )
        ]
        if len(messages) != rows[key]["count"]:
            raise HTTPException(409, "Archive changed")
        return reply(
            dict(
                key=key,
                messages=messages,
                archiveProfile=(rows[key]["project"] if sidebar and rows[key]["project"] != "unassigned" else ""),
                folder=("" if loose else rows[key].get("folder", "")),
                progress=rows[key].get("progress", []),
                steps=rows[key].get("steps", {}),
            )
        )
    return reply(
        dict(
            chats=sorted(
                [
                    dict(
                        key=k,
                        title=v["title"],
                        kind=(
                            ("无文件夹" if v.get("scratch") or v["source"] == "Antigravity" else "目录未确认")
                            if loose
                            else v.get("kind", "")
                        ),
                        parentKey=v.get("parentKey"),
                        desktop=v.get("desktop", False),
                        source=v["source"],
                        date=v["date"],
                        count=v["count"],
                    )
                    for k, v in rows.items()
                ],
                key=lambda x: x["date"],
                reverse=True,
            )
        )
    )


def project_labels(request):
    """Return presentation fields only for the same-origin local project picker."""
    from pathlib import Path

    root = os.environ.get("SLM_CHAT_ROOT")
    if (
        not root
        or not request.client
        or request.client.host not in ("127.0.0.1", "::1")
        or request.headers.get("sec-fetch-site") != "same-origin"
        or request.headers.get("host") not in ("127.0.0.1:18797", "localhost:18797")
        or request.headers.get("x-local-chat") != "labels"
    ):
        return {}
    try:
        entries = json.loads((Path(root) / "state/local-chats/project-sources.json").read_text())
        return {
            k: {"appLabel": v["label"], "sources": v["sources"], "testOnly": v.get("testOnly", False)}
            for k, v in entries.items()
        }
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return {}
