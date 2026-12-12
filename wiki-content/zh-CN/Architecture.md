# 系统架构

客户端从 CLI、MCP 或授权的网页连接访问本机服务。服务负责权限、写入检查、检索和后台处理。

## 操作示例

沿一次请求检查客户端项目、服务数据根目录、SQLite 主记录和派生索引。检索会组合多个通道，再对候选排序并判断证据是否充分。

## 检查结果

遇到结果不一致时从主记录向外核对。派生索引、缓存与展示层都可能有独立的刷新时间。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/ARCHITECTURE.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/Architecture.md) · [中文 Wiki 首页](Home.md)
