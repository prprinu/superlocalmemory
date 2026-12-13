"""Local per-client request times. Store no prompts, identifiers or results."""
import os
from pathlib import Path

CLIENTS = ("claude-code", "codex", "antigravity", "gemini-mac")


def mark(root, host, action):
    if host not in CLIENTS or action not in ("read", "write"):
        return
    try:
        folder = Path(root) / "client-activity"
        folder.mkdir(mode=0o700, exist_ok=True)
        if folder.is_symlink():
            return
        fd = os.open(folder / f"{host}.{action}", os.O_CREAT | os.O_WRONLY |
                     getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0), 0o600)
        try:
            os.utime(fd)
        finally:
            os.close(fd)
    except (OSError, ValueError, TypeError, NotImplementedError):
        pass  # Telemetry must never break a tool or a hook.


def activity(root):
    result = {}
    for host in CLIENTS:
        result[host] = {}
        for action in ("read", "write"):
            try:
                stamp = (Path(root) / "client-activity" / f"{host}.{action}").lstat()
                result[host][action] = int(stamp.st_mtime * 1000)
            except OSError:
                continue
    return result


# Profile participation is distinct from the process-wide request timestamps.
# Empty markers survive archive rebuilds. They contain no prompts, facts or paths.
PROJECT_CLIENTS = {"codex": "Codex", "claude-code": "Claude Code",
                   "antigravity": "Antigravity", "gemini-mac": "Gemini"}


def record_participant(root, host, profile):
    import re
    if host not in PROJECT_CLIENTS or not isinstance(profile, str):
        return
    profile = profile.strip()
    if profile == "default" or not re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", profile):
        return
    try:
        directory = Path(root) / "project-participants"
        directory.mkdir(mode=0o700, exist_ok=True)
        if not directory.is_symlink():
            fd = os.open(directory / (profile + "." + host), os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
            os.close(fd)
    except OSError:
        pass  # Existing markers and optional metadata must never break a write.


def record_remember_result(root, host, arguments, result):
    import json
    if not isinstance(arguments, dict) or not arguments.get("profile_id") or getattr(result, "is_error", False):
        return
    if arguments.get("scope") not in (None, "", "personal"):
        return
    payload = getattr(result, "structured_content", None)
    if not payload:
        try:
            payload = json.loads(result.content[0].text)
        except (AttributeError, IndexError, TypeError, ValueError):
            return
    if isinstance(payload, dict) and payload.get("success") is True:
        record_participant(root, host, arguments["profile_id"])


def project_participants(root):
    directory = Path(root) / "project-participants"
    projects = {}
    try:
        if not directory.is_symlink():
            for entry in directory.iterdir():
                profile, sep, host = entry.name.rpartition(".")
                if sep and host in PROJECT_CLIENTS and not entry.is_symlink() and entry.is_file():
                    projects.setdefault(profile, set()).add(PROJECT_CLIENTS[host])
    except OSError:
        pass
    return projects
