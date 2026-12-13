# 接入开发工具

[Gemini 桌面版接入指南（Mac · 本地 MCP）](gemini-mac.md)

**如何让客户端和仪表盘用同一个库？**

命令行、桌面启动器和客户端可能读取不同环境。先确认服务实际使用的数据目录和 slm 可执行文件。

## 操作示例

用 `slm connect --list` 看支持的客户端。按需运行 `slm connect codex` 或 `slm connect claude-code`。手动接入时选择 stdio，命令填可执行文件的绝对路径，参数填 `mcp`，环境变量指向同一数据目录。

## 检查结果

重新载入客户端，列出工具并查一条已知记录。没有工具时看[连接诊断](apps.md)，有工具但内容不同时看[项目隔离](profiles.md)。

---

[中文目录](README.md) · [英文原文](../ide-setup.md) · [上一篇 · 最小验证流程](QUICK_PROOF.md) · [下一篇 · 插件、技能和钩子](plugins.md)
