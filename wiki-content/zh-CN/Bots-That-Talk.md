# 协作节点与消息收发

**怎样让两个正在运行的助手通信？**

每张卡片对应一个在协作服务登记的会话。长串字符是会话或节点标识。一个客户端可能有多个节点。心跳活跃仅说明后台还在运行。远程节点为零时，本机客户端仍可通信。

## 操作示例

运行 `slm mesh status` 检查服务，再用 `slm mesh peers` 查询节点。让两个助手各自列出工具并确认有 `mesh_peers`、`mesh_send` 和 `mesh_inbox`。如果只有 core，按[MCP 工具集](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/mcp-tools.md)调整并重新连接。对照工作目录和节点标识，选中目标卡片，在右侧发送一条不含隐私的测试消息。

## 检查结果

请收件助手调用 `mesh_inbox` 查看消息，也可以用 `mesh_wait` 单次等待最多 20 秒。收到后让它回复约定的短语。发送成功只表示服务接收消息。页面不会主动启动模型、分配代码权限或保证执行。任务接力请看[接力指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/handoff.md)。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/mesh.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/Bots-That-Talk.md) · [中文 Wiki 首页](Home.md)
