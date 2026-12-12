# 故障排查

先记录当前版本、失败操作、出现时间和实际提示。用 slm status、slm doctor 确认服务是否启动以及使用的数据目录。

## 操作示例

页面空白时先检查端口与缓存。查不到对话时更新本机记录，查不到长期记忆时检查项目范围。出现连接待确认时在对应应用重载 MCP。

## 检查结果

仅在有备份并理解影响后使用 slm doctor --fix。将能重复问题的最小步骤和脱敏日志附到反馈中。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/troubleshooting.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/Troubleshooting.md) · [中文 Wiki 首页](Home.md)
