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
