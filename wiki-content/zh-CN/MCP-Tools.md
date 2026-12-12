# MCP 与工具集

**为什么已连接却找不到协作工具？**

客户端通过 MCP 调用工具。core 包含记忆操作，code 增加代码相关能力，full 包含记忆与协作，power 提供更多管理能力，mesh 仅提供协作工具。工具集与记忆项目彼此独立。

## 操作示例

查看客户端实际启动的命令、环境变量和工具清单。需要同时使用记忆与协作时，可把该客户端的 `SLM_MCP_PROFILE` 设为 `full`。若已有 `SLM_MCP_TOOLS` 白名单或启动脚本覆盖变量，先检查最终生效值。只开放确实需要的工具。

## 检查结果

重新加载该客户端的 MCP 连接。检查工具清单同时出现 `recall` 和 `mesh_inbox`。没有变化时检查是否仍在使用旧进程。完整的收发验证见[协作节点](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/mesh.md)。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/mcp.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/MCP-Tools.md) · [中文 Wiki 首页](Home.md)
