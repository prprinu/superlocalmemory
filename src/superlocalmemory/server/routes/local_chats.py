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
                archiveProfile=(rows[key]["project"] if rows[key]["project"] != "unassigned" else ""),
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
        from superlocalmemory.infra.client_activity import project_participants
        from superlocalmemory.infra.data_root import canonical_data_root

        labels = {
            k: {"appLabel": v["label"], "sources": v["sources"], "testOnly": v.get("testOnly", False)}
            for k, v in entries.items()
        }
        for pid, clients in project_participants(canonical_data_root()).items():
            label = labels.setdefault(pid, {"sources": []})
            label["memoryOnlySources"] = sorted(clients.difference(label["sources"]))
            label["sources"] = sorted(clients.union(label["sources"]))
        return labels
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return {}


def _binding_target(raw, root):
    """Use the same resolved working tree and ID convention as the local hooks."""
    import hashlib
    import subprocess
    from pathlib import Path

    home = Path.home().resolve()
    try:
        if not isinstance(raw, str) or not raw.startswith("/"):
            raise ValueError
        path = Path(raw).resolve(strict=True)
        if not path.is_dir() or not path.is_relative_to(home) or path.is_relative_to(root.resolve()):
            raise ValueError
        probe = subprocess.run(["/usr/bin/git", "-C", str(path), "rev-parse", "--show-toplevel"],
                               capture_output=True, text=True, timeout=3)
        if probe.returncode == 0 and Path(probe.stdout.strip()).resolve() != path:
            raise HTTPException(400, "请填写 Git 仓库的根目录。")
        if path == home or path.relative_to(home).as_posix() in {
            "Downloads", "Documents", "Desktop", "Projects", "Library", "Documents/Codex"
        } or any(part.startswith(".") for part in path.relative_to(home).parts):
            raise ValueError
    except (OSError, RuntimeError, ValueError, subprocess.TimeoutExpired):
        raise HTTPException(400, "请选择个人目录下已存在的具体项目文件夹。")
    label = re.sub("[^a-z0-9]+", "-", path.name.lower()).strip("-")[:34] or "project"
    return {"folder": str(path), "project": label + "-" + hashlib.sha256(os.fsencode(path)).hexdigest()[:12]}


def _check_binding(folder, key, target, *, commit=False):
    """Serialize with archive rebuilds. A competing bind cannot overwrite the winner."""
    import fcntl
    import tempfile

    with (folder / ".build.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        file = folder / "bindings.json"
        bindings = json.loads(file.read_text()) if file.exists() else {}
        catalog = json.loads((folder / "catalog.json").read_text())
        row = catalog.get(key)
        if not row:
            raise HTTPException(404, "找不到原会话，请同步后重试。")
        if key in bindings and bindings[key] != target:
            raise HTTPException(409, "会话已绑定到其他项目，请刷新。")
        if row["project"] != "unassigned" and not (
            bindings.get(key) == target and row["project"] == target["project"] and row["folder"] == target["folder"]
        ):
            raise HTTPException(409, "只能绑定尚未归属项目的会话。")
        if commit and key not in bindings:
            bindings[key] = target
            with tempfile.NamedTemporaryFile(dir=folder, mode="w", delete=False) as tmp:
                json.dump(bindings, tmp)
            os.replace(tmp.name, file)


@router.post("/api/local-chat/bind")
async def bind_local_chat(request: Request, body: dict):
    """Provision project metadata only. Never switch the active profile or import facts."""
    import asyncio
    import subprocess
    import sys
    from pathlib import Path
    from superlocalmemory.server.rbac_enforce import require_global_manage
    from superlocalmemory.server.route_mutations import authorize_route_mutation
    from .profiles import create_profile
    from .helpers import ProfileSwitch, sync_profiles

    host = request.headers.get("host")
    if (not os.environ.get("SLM_CHAT_ROOT") or not request.client
            or request.client.host not in ("127.0.0.1", "::1")
            or host not in ("127.0.0.1:18797", "localhost:18797")
            or request.headers.get("origin") != "http://" + host
            or request.headers.get("sec-fetch-site") != "same-origin"
            or request.headers.get("x-local-chat") != "bind"):
        raise HTTPException(403, "Local dashboard only")
    require_global_manage(request)
    root = Path(os.environ["SLM_CHAT_ROOT"])
    folder = root / "state/local-chats"
    key = body.get("key")
    if not isinstance(key, str) or not re.fullmatch("[0-9a-f]{64}", key):
        raise HTTPException(400, "无效会话标识。")
    target = await asyncio.to_thread(_binding_target, body.get("folder"), root)
    await asyncio.to_thread(_check_binding, folder, key, target)
    pid = target["project"]
    known = {p.get("profile_id", p.get("name")) for p in sync_profiles()}
    if pid not in known:
        await create_profile(ProfileSwitch(profile_name=pid), request)
    auth = authorize_route_mutation(request, operation="update", profile_id=pid,
                                    source_agent_id="http-local-chat-bind")
    await asyncio.to_thread(_check_binding, folder, key, target, commit=True)
    auth.complete()
    try:
        await asyncio.to_thread(subprocess.run, [sys.executable, str(root / "bin/chat_archive.py")],
                                capture_output=True, check=True, timeout=90)
        row = json.loads((folder / "catalog.json").read_text()).get(key, {})
        if row.get("project") == pid and row.get("folder") == target["folder"]:
            return {"profile_id": pid, "folder": target["folder"]}
    except (ValueError, OSError, subprocess.SubprocessError):
        pass
    raise HTTPException(503, "绑定已保存，原文尚未同步成功，请重新同步本机记录。")
