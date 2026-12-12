# 接入开发工具

**如何让客户端和仪表盘用同一个库？**

命令行、桌面启动器和客户端可能读取不同环境。先确认服务实际使用的数据目录和 slm 可执行文件。

## 操作示例

用 `slm connect --list` 看支持的客户端。按需运行 `slm connect codex` 或 `slm connect claude-code`。手动接入时选择 stdio，命令填可执行文件的绝对路径，参数填 `mcp`，环境变量指向同一数据目录。

## 检查结果

重新载入客户端，列出工具并查一条已知记录。没有工具时看[连接诊断](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/apps.md)，有工具但内容不同时看[项目隔离](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/profiles.md)。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/ide-setup.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/IDE-Setup.md) · [中文 Wiki 首页](Home.md)
