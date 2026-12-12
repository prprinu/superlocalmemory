# 插件、技能和钩子

**装了插件，为什么没有自动保存所有聊天？**

插件打包客户端集成，技能提供任务说明，Hook 在指定事件触发，MCP 则提供可调用工具。完整会话依赖另外的原始记录。

## 操作示例

确认客户端启用了哪个插件，列出 MCP 工具，再检查会话开始、用户提交或结束事件是否绑定了 Hook。已有自定义启动器时先备份，避免重复注册。

## 检查结果

用一条明确的决定测试自动保存。在[多助手记忆](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/agents.md)查看来源，在[记忆库](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/memories.md)单独验证会话原文。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/plugins.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/Plugins-Skills-and-Hooks.md) · [中文 Wiki 首页](Home.md)
