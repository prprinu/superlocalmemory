# MCP 工具调用速查

先通过 tools/list 检查实际工具。启动时显式白名单 SLM_MCP_TOOLS 使用逗号分隔的工具名，会影响预设工具集。详见[MCP 配置](mcp.md)。

## 操作示例

remember 写入，recall 检索，search 查找候选，fetch 读取指定事实，list_recent 查近期记录。session_init 与 close_session 管理会话。对支持范围的操作明确指定项目与个人范围。

## 检查结果

协作先用 mesh_status、mesh_peers 核实节点，再用 mesh_send 发送，收件端用 mesh_inbox 或 mesh_wait。仅用 mesh 预设会缺少常规记忆工具。变更后重新连接并复查工具清单。

---

[中文目录](README.md) · [英文原文](../mcp-tools.md) · [上一篇 · 循环执行证据与验收](bounded-loops-bridge.md) · [下一篇 · 图片和文档的导入与维护](pictures-and-documents.md)
