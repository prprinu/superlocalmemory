# SPDX-License-Identifier: AGPL-3.0-or-later
"""Single-command stdio entry point for the native Gemini Mac connector."""
import os
import sys


def main():
    # Register separately from both Gemini CLI and Antigravity.
    os.environ["SLM_MCP_HOST"] = "gemini-mac"
    os.environ["SLM_MCP_PROFILE"] = "core"
    os.environ.pop("SLM_MCP_ALL_TOOLS", None)
    os.environ.pop("SLM_MCP_TOOLS", None)
    sys.argv[:] = ["slm", "mcp"]
    from superlocalmemory.cli.main import main as run
    run()


if __name__ == "__main__":
    main()
