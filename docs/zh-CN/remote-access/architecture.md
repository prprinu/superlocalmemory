# 网页连接架构

远端客户端通过 HTTPS 和 OAuth 申请访问。网关处理授权，运行在本机的连接器建立出站连接，记忆引擎执行获准的操作。

## 操作示例

排障时分别验证身份授权、网关、设备连接和本机引擎。确认返回内容只发给获准的调用端。

## 检查结果

禁用外部连接后复测本地使用。网关不可用时，本机服务应仍可独立运行。

---

[中文目录](../README.md) · [英文原文](../../remote-access/architecture.md) · [上一篇 · 连接验收](acceptance.md) · [下一篇 · Cloudflare 网关运维](cloudflare-operations.md)
