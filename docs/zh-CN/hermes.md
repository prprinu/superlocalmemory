# 接入 Hermes

**怎样只更新 Hermes 的集成？**

先确认 Hermes 与 slm 在运行用户的环境中均可找到。保留现有 MCP 配置副本。

## 操作示例

运行 `slm doctor`，再用 `slm upgrade-hosts` 预览变更。确认目标后执行 `slm upgrade-hosts --host hermes --apply`，重开 Hermes。

## 检查结果

让 Hermes 列出记忆工具，用测试项目中的已知事实验证检索。如果工具缺失，检查宿主实际读取的配置文件与命令路径。

---

[中文目录](README.md) · [英文原文](../hermes.md) · [上一篇 · 升级客户端集成](host-upgrades.md) · [下一篇 · 接入 OpenCode](opencode.md)
