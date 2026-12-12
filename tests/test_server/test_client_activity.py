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
