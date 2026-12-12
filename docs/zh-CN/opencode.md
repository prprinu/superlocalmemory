# 接入 OpenCode

**本机 MCP 应该选择哪种类型？**

在 OpenCode 的 MCP 配置中加入一个本地服务。保留其他服务，避免用示例覆盖整个文件。

## 操作示例

在 mcp 下新增 superlocalmemory 项。把 type 设为 local，command 设为包含 slm 绝对路径和 mcp 参数的数组，启用该服务。具体 JSON 结构见本页英文对照。

## 检查结果

重开项目，查看工具清单。若终端能运行而宿主失败，检查宿主环境中的路径和文件权限。

---

[中文目录](README.md) · [英文原文](../opencode.md) · [上一篇 · 接入 Hermes](hermes.md) · [下一篇 · 接入 pi.dev](pi-dev-integration.md)
