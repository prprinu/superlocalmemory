# 升级客户端集成

**升级后为什么工具还是旧的？**

运行中的 MCP 子进程可能继续使用旧文件，已安装的客户端配置也可能仍指向旧启动器。

## 操作示例

先运行 `slm upgrade-hosts` 查看计划，核对会改动的文件。备份自定义配置后，可针对一个目标执行 `slm upgrade-hosts --host codex --apply`。保留独立定制启动器的路径。

## 检查结果

重新加载目标连接后，检查版本和工具数量。确认一个客户端正常再处理下一家，避免一次中断所有会话。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/host-upgrades.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/Host-Upgrades.md) · [中文 Wiki 首页](Home.md)
