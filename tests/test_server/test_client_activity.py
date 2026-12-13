from superlocalmemory.infra.client_activity import activity, mark


def test_activity_is_scoped_and_content_free(tmp_path):
    mark(tmp_path, "codex", "read")
    mark(tmp_path, "claude-code", "write")
    mark(tmp_path, "../unknown", "read")
    mark(tmp_path, "antigravity", "invalid")
    times = activity(tmp_path)
    assert times["codex"]["read"] > 0 and "write" not in times["codex"]
    assert times["claude-code"]["write"] > 0 and "read" not in times["claude-code"]
    assert not times["antigravity"]
    files = list((tmp_path / "client-activity").iterdir())
    assert len(files) == 2 and all(p.read_bytes() == b"" for p in files)


def test_participation_follows_only_explicit_successful_personal_writes(tmp_path):
    from types import SimpleNamespace
    from superlocalmemory.infra.client_activity import project_participants, record_remember_result

    result = SimpleNamespace(structured_content={"success": True})
    for args in ({}, {"profile_id":"../bad"}, {"profile_id":"bad","scope":"shared"}, {"profile_id":"default"}):
        record_remember_result(tmp_path, "gemini-mac", args, result)
    args = {"profile_id":"demo", "scope":"personal"}
    record_remember_result(tmp_path, "gemini-mac", args, SimpleNamespace(structured_content={"success":False}))
    record_remember_result(tmp_path, "gemini-mac", args, SimpleNamespace(is_error=True))
    assert not project_participants(tmp_path)
    for _ in range(2):
        record_remember_result(tmp_path, "gemini-mac", args, result)
    text = SimpleNamespace(content=[SimpleNamespace(text='{"success":true}')])
    record_remember_result(tmp_path, "codex", args, text)
    assert project_participants(tmp_path) == {"demo":{"Gemini","Codex"}}
    assert all(f.stat().st_size == 0 for f in (tmp_path/"project-participants").iterdir())


def test_mcp_participation_with_real_sdk_result(tmp_path):
    import asyncio
    from superlocalmemory.infra.client_activity import project_participants
    from superlocalmemory.mcp.http_transport import SLMFastMCP

    server = SLMFastMCP("test")
    server._activity_client = (tmp_path, "gemini-mac")

    @server.tool()
    def remember(profile_id: str) -> dict:
        return {"success": True, "fact_ids":["sample"]}

    @server.tool()
    def recall(profile_id: str) -> dict:
        return {"success": True}

    asyncio.run(server.call_tool("recall", {"profile_id":"reader"}))
    asyncio.run(server.call_tool("remember", {"profile_id":"writer"}))
    assert project_participants(tmp_path) == {"writer":{"Gemini"}}
