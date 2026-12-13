# SPDX-License-Identifier: AGPL-3.0-or-later
import re, os, sys, json, sqlite3, html, hashlib, tempfile, subprocess, datetime, collections, fcntl
from pathlib import Path
from functools import lru_cache

ROOT = Path(__file__).resolve().parents[1]
HOME = Path.home()
UNKNOWN = {
    Path("/"),
    HOME,
    HOME / "Downloads",
    HOME / "Documents",
    HOME / "Desktop",
    HOME / "Projects",
    HOME / "Library",
    HOME / "Documents/Codex",
    Path("/private/tmp"),
}
TEST_PROJECT = ROOT / "smoke"


@lru_cache(maxsize=1024)
def canonical_project(raw):
    if not isinstance(raw, str) or not raw.startswith("/"):
        return None
    path = Path(raw).resolve()
    if not path.is_relative_to(HOME) or path in UNKNOWN:
        return None
    if path.is_relative_to(HOME / "Library/Application Support/Claude/scratch-workspaces"):
        return None
    if path != TEST_PROJECT and path.is_relative_to(ROOT):
        return None
    if path.is_dir():
        probe = subprocess.run(
            ["/usr/bin/git", "-C", str(path), "rev-parse", "--show-toplevel"], capture_output=True, text=True, timeout=2
        )
        if probe.returncode == 0:
            candidate = Path(probe.stdout.strip()).resolve()
            if candidate not in UNKNOWN:
                return candidate
    return path


def unique_project(paths):
    projects = {canonical_project(path) for path in paths if path}
    if not projects or None in projects:
        return None
    roots = {p for p in projects if not any(p != other and p.is_relative_to(other) for other in projects)}
    return next(iter(roots)) if len(roots) == 1 else None


def profile_id(project):
    label = re.sub("[^a-z0-9]+", "-", project.name.lower()).strip("-")[:34] or "project"
    digest = hashlib.sha256(os.fsencode(project)).hexdigest()[:12]
    return f"{label}-{digest}"


def records(path):
    with path.open("rb") as stream:
        for line in stream:
            try:
                value = json.loads(line)
            except ValueError:
                continue
            if isinstance(value, dict):
                yield value


from urllib.parse import urlparse, unquote

os.umask(0o077)
root = Path(__file__).resolve().parents[1] / "state" / "local-chats"
root.mkdir(exist_ok=True, mode=0o700)
lock = (root / ".build.lock").open("a")
fcntl.flock(lock, fcntl.LOCK_EX)
esc = html.escape


def db(p):
    return sqlite3.connect(p.as_uri() + "?mode=ro", uri=True)


def text(v):
    if isinstance(v, str):
        return v
    out = []
    for b in v or []:
        if not isinstance(b, dict):
            continue
        if isinstance(b.get("text"), str):
            out.append(b["text"])
        elif b.get("type") in ("image", "localImage", "document", "file", "input_image"):
            out.append("〔附件见原客户端〕")
    return "\n".join(out)


def separate(role, body, t):
    if role != "user":
        yield role, body, t
        return
    if body.strip().startswith("[Request interrupted by user") and body.strip().endswith("]"):
        yield "system", body, t
        return
    if body.lstrip().startswith("<system-reminder>") and "<side-sessions-event>" in body:
        yield "system", body, t
        return
    pattern = r"(<(system-reminder|task-notification|local-command-stdout|local-command-stderr|bash-stdout|bash-stderr|ADDITIONAL_METADATA|side-sessions-event)\b[^>]*>.*?</\2>)"
    pos = 0
    for match in re.finditer(pattern, body, re.S):
        if body[pos : match.start()].strip():
            yield role, body[pos : match.start()], t
        yield "system", match.group(), t
        pos = match.end()
    if body[pos:].strip():
        yield role, body[pos:], t


meta = {}
local = {}
for file in (HOME / "Library/Application Support/Claude/claude-code-sessions").rglob("local_*.json"):
    try:
        r = json.loads(file.read_text())
    except (OSError, ValueError):
        continue
    if r.get("cliSessionId") and r.get("sessionId"):
        local[r["sessionId"]] = r
for r in local.values():
    spawned = r.get("spawnedFrom")
    parent = (
        r.get("displayParentSessionId")
        or (spawned.get("sessionId") if isinstance(spawned, dict) else None)
        or r.get("forkedFromSessionId")
    )
    scratch = str(r.get("cwd") or "").startswith(
        str(HOME / "Library/Application Support/Claude/scratch-workspaces") + "/"
    )
    where = (r.get("folderPlace") or {}).get("cwd") or r.get("originCwd") or r.get("cwd")
    group = "无文件夹" if scratch or not where else Path(where).name
    meta[r["cliSessionId"]] = dict(
        sideGroup=group,
        activeAt=r.get("lastActivityAt") or 0,
        archived=bool(r.get("isArchived")),
        scratch=scratch,
        native=r.get("title") or "",
        parent=local.get(parent, {}).get("cliSessionId"),
        kind="子会话" if parent else "桌面会话",
        desktop=True,
    )


def sessions():
    actions = {
        "commandExecution": "执行命令",
        "fileChange": "修改文件",
        "mcpToolCall": "调用工具",
        "imageView": "查看图片",
        "webSearch": "搜索网页",
        "subAgentActivity": "代理工作",
        "imageGeneration": "生成图片",
    }

    if (HOME / ".codex/state_5.sqlite").is_file() and (HOME / ".codex/thread_history_1.sqlite").is_file():
        with db(HOME / ".codex/state_5.sqlite") as state, db(HOME / ".codex/thread_history_1.sqlite") as hist:
            for sid, cwd, name, title, parent, project in state.execute(
                "select t.id,t.cwd,t.name,t.title,t.attached_thread_parent_id,p.name from threads t left join projects p on t.project_id=p.id where t.source not like '%subagent%'"
            ):
                meta[sid] = dict(
                    native=name or title or "",
                    kind="子会话" if parent else ("项目会话" if project else "独立会话"),
                    parent=parent,
                    appProject=project or "",
                )
                msgs = []
                for kind, data, ms in hist.execute(
                    "select item_type,item_json,created_at_ms from thread_items where thread_id=? and item_type in ('userMessage','agentMessage','commandExecution','fileChange','mcpToolCall','imageView','webSearch','subAgentActivity','imageGeneration') order by rollout_ordinal",
                    (sid,),
                ):
                    if kind in actions:
                        msgs.append(("activity", actions[kind], datetime.datetime.fromtimestamp(ms / 1000).isoformat()))
                        continue
                    r = json.loads(data)
                    user = kind == "userMessage"
                    msgs.append(
                        (
                            "user" if user else ("progress" if r.get("phase") == "commentary" else "assistant"),
                            text(r.get("content") if user else r.get("text")),
                            datetime.datetime.fromtimestamp(ms / 1000).isoformat(),
                        )
                    )
                yield "Codex", sid, canonical_project(cwd), msgs
    for p in (HOME / ".claude/projects").glob("*/*.jsonl"):
        paths = set()
        msgs = []
        attrs = meta.setdefault(p.stem, dict(kind="本地记录"))
        names = {}
        derived = []
        for r in records(p):
            for field in ("customTitle", "aiTitle", "agentName"):
                if r.get("type") in ("custom-title", "ai-title", "agent-name") and r.get(field):
                    names[field] = r[field]
            if r.get("type") == "derived-from":
                derived = r.get("sessions") or []
            if r.get("type") not in ("user", "assistant") or r.get("isMeta") or r.get("isSidechain"):
                continue
            if r.get("cwd"):
                paths.add(r["cwd"])
            v = r.get("message") or {}
            if not isinstance(v, dict):
                continue
            body = text(v.get("content"))
            blocks = v.get("content") or []
            calls = (
                [b for b in blocks if isinstance(b, dict) and b.get("type") == "tool_use"]
                if isinstance(blocks, list)
                else []
            )
            if body:
                role = (
                    "system"
                    if r.get("isCompactSummary")
                    or body.startswith(
                        "This session is being continued from a previous conversation that ran out of context."
                    )
                    else ("progress" if calls else r["type"])
                )
                msgs.extend(separate(role, body, r.get("timestamp", "")))
            for b in calls:
                name = b.get("name", "")
                msgs.append(
                    (
                        "activity",
                        name
                        if name
                        in {"Read", "Write", "Edit", "Bash", "Grep", "Glob", "Task", "WebFetch", "WebSearch", "Agent"}
                        else "调用工具",
                        r.get("timestamp", ""),
                    )
                )
        attrs["native"] = (
            attrs.get("native") or names.get("customTitle") or names.get("aiTitle") or names.get("agentName") or ""
        )
        if not attrs.get("desktop"):
            for edge in reversed(derived):
                if edge.get("via") in ("fork", "subprocess") and edge.get("id") != p.stem:
                    attrs.update(parent=edge["id"], kind="历史分支" if edge["via"] == "fork" else "后台子进程")
                    break
        proj = unique_project({x for x in paths if canonical_project(x)})
        yield "Claude Code", p.stem, proj, msgs
    seen = set()
    for base in (HOME / ".gemini").glob("antigravity*"):
        if not (base / "conversation_summaries.db").is_file():
            continue
        with db(base / "conversation_summaries.db") as c:
            for sid, uris, title, parent, project in c.execute(
                "select conversation_id,workspace_uris,title,parent_conversation_id,project_id from conversation_summaries"
            ):
                meta.setdefault(
                    sid,
                    dict(
                        native=title or "",
                        parent=parent,
                        kind="子会话" if parent else ("独立会话" if project == "outside-of-project" else "项目会话"),
                    ),
                )
                if not sid or "/" in sid or sid in seen:
                    continue
                path = base / "brain" / sid / ".system_generated/logs"
                p = path / "transcript_full.jsonl"
                if not p.exists():
                    p = path / "transcript.jsonl"
                if not p.exists():
                    continue
                seen.add(sid)
                urls = [urlparse(x) for x in json.loads(uris or "[]")]
                proj = unique_project([unquote(u.path) for u in urls if u.scheme == "file" and not u.netloc])
                roles = {"USER_INPUT": "user", "PLANNER_RESPONSE": "assistant"}
                yield (
                    "Antigravity",
                    sid,
                    proj,
                    [
                        (roles[r["type"]], r["content"], str(r.get("created_at") or ""))
                        for r in records(p)
                        if r.get("type") in roles and isinstance(r.get("content"), str)
                    ],
                )


header = """<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';base-uri 'none'"><title>本机对话原文</title>
<style>body{margin:32px auto;padding:0 20px;max-width:850px;background:#f5f6fb;color:#202335;font:16px/1.72 system-ui;overflow-wrap:anywhere}a{color:#5142ae;text-decoration:none}a:hover{text-decoration:underline}h1{font-size:25px;margin:16px 0 4px}small,aside{color:#66677f;font-size:13px}section,article{display:block;padding:16px 20px;margin:14px 0;border:1px solid #e3e3ed;border-radius:16px;background:white}article.user{background:#eeebff;border-color:#dcd6ff}pre{white-space:pre-wrap;font:inherit;margin:8px 0;tab-size:4}nav{position:sticky;top:0;padding:12px;background:#f5f6fbef}b{color:#433498}section a{display:block;font-weight:600}summary{cursor:pointer}</style><body>"""


def write(name, s):
    data = (header + s + "</body></html>").encode()
    dst = root / name
    if dst.exists() and dst.read_bytes() == data:
        return
    with tempfile.NamedTemporaryFile(dir=root, delete=False) as f:
        f.write(data)
    os.replace(f.name, dst)


def dt(v):
    try:
        return datetime.datetime.fromisoformat(v.replace("Z", "+00:00")).astimezone().strftime("%Y-%m-%d %H:%M")
    except (ValueError, AttributeError):
        return str(v)[:19]


groups = collections.defaultdict(list)
counts = collections.Counter()
manifest = {}
catalog = {}
binding_file = root / "bindings.json"
bindings = json.loads(binding_file.read_text()) if binding_file.exists() else {}
for src, sid, proj, msgs in sessions():
    # A manual choice follows this client and session only, regardless of title changes.
    key = hashlib.sha256((src + sid).encode()).hexdigest()
    bound = bindings.get(key)
    if bound:
        chosen = Path(bound["folder"])
        if chosen.is_absolute() and chosen.is_relative_to(HOME) and profile_id(chosen) == bound["project"]:
            proj = chosen
        else:
            proj = None
    msgs = [m for m in msgs if m[1]]
    if not any(m[0] != "activity" for m in msgs) or proj == TEST_PROJECT:
        continue
    if src == "Antigravity":
        msgs = [x for m in msgs for x in separate(*m)]
        msgs = [
            (
                role,
                re.sub(r"^\s*<USER_REQUEST>(.*)</USER_REQUEST>\s*$", r"\1", body, flags=re.S)
                if role == "user"
                else body,
                t,
            )
            for role, body, t in msgs
        ]
    if src != "Codex":
        later = False
        for i in reversed(range(len(msgs))):
            role, content, t = msgs[i]
            if role == "user":
                later = False
            elif role == "assistant":
                if later:
                    msgs[i] = ("progress", content, t)
                later = True
    steps = {}
    texts = []
    for role, content, t in msgs:
        if role == "activity":
            steps.setdefault(str(len(texts)), []).append(content)
        else:
            texts.append((role, content, t))
    msgs = texts
    progress = [i for i, m in enumerate(msgs) if m[0] == "progress"]
    msgs = [("assistant" if role == "progress" else role, c, t) for role, c, t in msgs]
    pid = profile_id(proj) if proj else "unassigned"
    name = key + ".html"
    date = dt(msgs[0][2])
    title = next((m[1] for m in msgs if m[0] == "user"), "未命名会话")
    title = " ".join(title.split())
    title = esc(title[:105]) + ("…" if len(title) > 105 else "")
    info = meta.get(sid, {})
    if bound and proj:
        info = {**info, "kind": "已绑定项目", "bound": True}
    native = info.get("native", "").strip()
    if native:
        title = esc(native)
    elif info.get("kind") == "后台子进程":
        title = "后台子进程"
    link = '<a href="' + pid + '.html">← ' + esc(proj.name if proj else "未归类") + "</a>"
    body = (
        "<nav>"
        + link
        + '　<a href="#end">到末尾 ↓</a></nav><h1>'
        + title
        + "</h1><aside>"
        + src
        + " · "
        + esc(date)
        + "</aside><aside>"
        + str(len(msgs))
        + " 条消息 · 本机文字原文 · ⌘F 查找</aside>"
    )
    for i, (role, content, t) in enumerate(msgs, 1):
        rendered = esc(content)
        assert html.unescape(rendered) == content
        if role == "system":
            body += "<details><summary>系统记录</summary>"
        body += f'<article class="{role}"><b>{"我" if role == "user" else ("系统记录" if role == "system" else src)}</b>　<small>#{i}　{esc(dt(t))}</small><pre>{rendered}</pre></article>'
        if role == "system":
            body += "</details>"
    write(name, body + '<footer id="end">' + link + '　<a href="#">回到顶部 ↑</a></footer>')
    groups[pid].append(
        (
            date,
            f'<section><small>{esc(date)}　{src}　·　{len(msgs)} 条消息</small><a href="{name}">{title or "打开对话"}</a></section>',
            str(proj or "未归类"),
        )
    )
    catalog[name[:-5]] = dict(
        **info,
        project=pid,
        count=len(msgs),
        source=src,
        date=date,
        title=html.unescape(title),
        session=sid,
        folder=str(proj or ""),
        progress=progress,
        steps=steps,
    )
    counts[src] += 1
    manifest[sid] = [pid, len(msgs), name]
byid = {v["session"]: k for k, v in catalog.items()}
labels = {}
for k, v in catalog.items():
    par = byid.get(v.get("parent"))
    if par and par != k and catalog[par]["project"] == v["project"]:
        v["parentKey"] = par
    if not v.get("native") and v["kind"] == "后台子进程" and par:
        v["title"] = "后台子进程"
for pid, rows in groups.items():
    if pid == "unassigned":
        continue
    entries = [x for x in catalog.values() if x["project"] == pid]
    names = {x.get("appProject") or x.get("native") for x in entries if x.get("kind") != "后台子进程"} - {None, ""}
    folder = Path(rows[0][2]).name
    labels[pid] = (
        folder
        if any(x["source"] == "Claude Code" or x.get("bound") for x in entries)
        else (next(iter(names)) if len(names) == 1 else folder)
    )
with tempfile.NamedTemporaryFile(dir=root, delete=False) as f:
    f.write(json.dumps(labels).encode())
os.replace(f.name, root / "labels.json")
sources = {
    pid: dict(label=name, sources=sorted({v["source"] for v in catalog.values() if v["project"] == pid}))
    for pid, name in labels.items()
}
# Claude Desktop can keep a multi-project chat in a generic parent folder.
# Use its explicit shell paths only as fallback labels, never as transcript owners.
for session in local.values():
    folders = session.get("shellFolders")
    if not isinstance(folders, list):
        continue
    for raw in folders:
        if not isinstance(raw, str) or not raw.startswith("/") or "\x00" in raw:
            continue
        try:
            folder = Path(raw).resolve()
        except (OSError, RuntimeError, ValueError):
            continue
        if not folder.is_relative_to(HOME) or folder in UNKNOWN or folder.is_relative_to(ROOT):
            continue
        sources.setdefault(profile_id(folder), dict(label=folder.name, sources=["Claude Code"]))
sources[profile_id(TEST_PROJECT)] = dict(label="smoke", sources=[], testOnly=True)
with tempfile.NamedTemporaryFile(dir=root, delete=False) as f:
    f.write(json.dumps(sources).encode())
os.replace(f.name, root / "project-sources.json")


def sidebar():
    keys = {
        k: v for k, v in catalog.items() if v["source"] == "Claude Code" and v.get("desktop") and not v.get("archived")
    }
    children = collections.defaultdict(list)
    for k, v in keys.items():
        parent = byid.get(v.get("parent"))
        children[parent if parent in keys and parent != k else None].append(k)

    def activity(k, seen):
        if k in seen:
            return 0
        return max([keys[k]["activeAt"]] + [activity(c, seen | {k}) for c in children[k]])

    def ordered(ks):
        return sorted(ks, key=lambda k: (-activity(k, set()), keys[k]["title"]))

    seen = set()
    groups = collections.defaultdict(list)

    def add(k, group, level):
        if k in seen:
            return
        seen.add(k)
        v = keys[k]
        groups[group].append(
            dict(
                key=k,
                depth=level,
                title=v["title"],
                source="Claude Code",
                date=v["date"],
                count=v["count"],
                kind="子会话" if level else "",
                projectLabel=labels.get(v["project"], ""),
                activeAt=keys[k]["activeAt"],
            )
        )
        for child in ordered(children[k]):
            add(child, group, level + 1)

    for k in ordered(children[None]) + ordered(keys):
        add(k, keys[k]["sideGroup"], 0)
    remote = json.loads((root / "remote-titles.json").read_text()) if (root / "remote-titles.json").exists() else []
    if remote:
        groups["无文件夹"].extend(dict(title=t, remote=True, depth=0, source="Claude Code") for t in remote)
    return [dict(name=g, items=groups[g]) for g in sorted(
        groups, key=lambda name: (-max((r.get("activeAt", 0) for r in groups[name]), default=0), name.casefold())
    )]


side = sidebar()
with tempfile.NamedTemporaryFile(dir=root, delete=False) as f:
    f.write(json.dumps(side).encode())
os.replace(f.name, root / "claude-sidebar.json")


def tree(key, seen):
    if key in seen:
        return ""
    seen.add(key)
    v = catalog[key]
    children = [k for k, w in catalog.items() if w.get("parent") == v["session"] and w["source"] == v["source"]]
    return (
        "<section><small>"
        + esc(v["kind"] + " · " + v["date"])
        + '</small><a href="'
        + key
        + '.html">'
        + esc(v["title"])
        + "</a>"
        + "".join(tree(k, seen) for k in children)
        + "</section>"
    )


page = '<a href="index.html">按目录浏览</a><h1>客户端会话</h1>'
for client in ["Claude Code", "Codex", "Antigravity"]:
    seen = set()
    keys = [k for k, v in catalog.items() if v["source"] == client]
    primary = [k for k in keys if catalog[k].get("desktop") or client != "Claude Code"]
    page += "<h2>" + client + "</h2>"
    if client == "Claude Code":
        for group in side:
            page += "<details open><summary>" + esc(group["name"]) + "</summary>"
            for entry in group["items"]:
                title = esc(entry["title"])
                if entry.get("remote"):
                    page += "<section>" + title + " · Remote Control（仅标题）</section>"
                    continue
                k = entry["key"]
                seen.add(k)
                page += (
                    '<section style="margin-left:'
                    + str(22 * entry["depth"])
                    + 'px"><a href="'
                    + k
                    + '.html">'
                    + title
                    + "</a></section>"
                )
            page += "</details>"
    for key in primary:
        if byid.get(catalog[key].get("parent")) not in primary:
            page += tree(key, seen)
    if set(keys) - seen:
        page += "<details><summary>其他本地记录与历史分支</summary>"
        for key in keys:
            if byid.get(catalog[key].get("parent")) not in keys:
                page += tree(key, seen)
        for key in keys:
            page += tree(key, seen)
        page += "</details>"
write("clients.html", page)
index = '<a href="clients.html">按客户端和父子关系浏览</a><h1>本机对话原文</h1><aside>按项目查看 · 保留问答、代码、换行 · 附件请在原客户端查看</aside>'
for pid, rows in sorted(groups.items(), key=lambda item: item[1][0][2].lower()):
    path = rows[0][2]
    label = esc(labels.get(pid, Path(path).name))
    index += f'<section><a href="{pid}.html">{label}　·　{len(rows)} 段</a><small>{esc(path)}</small></section>'
    write(
        pid + ".html",
        '<a href="index.html">← 全部项目</a><h1>'
        + label
        + "</h1><aside>"
        + esc(path)
        + " · "
        + str(len(rows))
        + " 段对话</aside>"
        + "".join(r[1] for r in sorted(rows, reverse=True)),
    )
write("index.html", index)
with tempfile.NamedTemporaryFile(dir=root, delete=False) as f:
    f.write(json.dumps(catalog).encode())
os.replace(f.name, root / "catalog.json")
(root / "manifest.json").write_text(json.dumps(manifest))
print(
    dict(counts),
    len(manifest),
    sum(x[1] for x in manifest.values()),
    "unassigned",
    len(groups.get("unassigned", [])),
    flush=True,
)
if len(sys.argv) > 1:
    key = sys.argv[1]
    if key not in ("index", "clients") and key not in groups:
        sys.exit(3)
    file = key + ".html"
    if len(sys.argv) > 2 and sys.argv[2]:
        row = manifest.get(sys.argv[2])
        if not row or row[0] != key:
            sys.exit(3)
        file = row[2]
    subprocess.run(["/usr/bin/open", str(root / file)], check=True)
