# 本机代理

只给确实需要整轮请求优化的客户端启用代理，先记录原服务地址。

## 操作示例

运行 slm optimize on 后以 slm proxy 启动服务。默认端口为 8765。可在独立终端使用 slm wrap claude 进行小范围测试。

## 检查结果

核对客户端仍能正常响应并检查优化统计。要停用时先恢复客户端原地址，再停止代理，避免应用失去连接。

---

[中文目录](README.md) · [英文原文](../proxy-setup.md) · [上一篇 · 按客户端配置优化](optimize-per-agent.md) · [下一篇 · 个人版与团队预设](deployment-tiers.md)
