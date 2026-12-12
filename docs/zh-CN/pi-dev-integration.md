# 接入 pi.dev

**如何通过标准输入输出连接？**

pi.dev 可使用 stdio 启动本机 MCP 服务。先在相同用户下验证命令可执行。

## 操作示例

在 MCP 服务器配置中添加 superlocalmemory，command 填 slm 路径，args 填 `["mcp"]`。保留需要的环境变量。配置位置随客户端版本而异。

## 检查结果

重启连接，确认 tools/list 返回工具。启动器的调试信息应写入标准错误，以免污染协议输出。

---

[中文目录](README.md) · [英文原文](../pi-dev-integration.md) · [上一篇 · 接入 OpenCode](opencode.md) · [下一篇 · 框架适配器](framework-adapters.md)
