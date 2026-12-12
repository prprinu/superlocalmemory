# SuperLocalMemory 中文 Wiki

[仓库首页](https://github.com/prprinu/superlocalmemory) · [快速开始](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/getting-started.md) · [打开完整会话](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/memories.md) · [跨客户端接力](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/handoff.md) · [故障排查](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/troubleshooting.md)

适用于基于 v4.2.36 的中文定制版。按任务编写，每篇提供操作与验证步骤。英文对照保留完整参数、平台差异与历史说明。

## 仪表盘各页指南

- [仪表盘](Dashboard-Tour.md)　如何确认第一次写入成功？
- [知识图谱](Knowledge-Graph-and-Entities.md)　图上的线代表什么？
- [多助手记忆](Multi-Agent-Memory.md)　如何判断哪家助手留下了记忆？
- [记忆大脑](Living-Brain.md)　为什么这里的数据和记忆数量不同？
- [健康状态与修复](Health-and-Repair.md)　后台整理时可以继续使用吗？
- [治理与审计](Governance.md)　如何确认谁能看到数据？
- [技能演进](Skill-Evolution.md)　如何安全地试用改进建议？
- [受限循环](Bounded-Loops.md)　这个页面会自己启动任务吗？
- [回答核验](Answer-Check.md)　结果很相似，为什么仍提示证据不足？
- [协作节点与消息收发](Bots-That-Talk.md)　怎样让两个正在运行的助手通信？
- [设置与运行模式](Modes-Explained.md)　如何选择运行模式？
- [上下文优化](Optimize.md)　如何知道节省了多少上下文？
- [MCP 与工具集](MCP-Tools.md)　为什么已连接却找不到协作工具？
- [文档与图片](Pictures-and-Documents.md)　怎样查找截图或扫描件？
- [还原点与云备份](Backup-and-Restore.md)　更新前应该保留什么？

## 起步与接入

- [首次安装与验证](Getting-Started.md)　第一次使用应该从哪里开始？
- [Linux 隔离安装](Installation.md)　系统 Python 不能安装包怎么办？
- [最小验证流程](Quick-Start-Tutorial.md)　如何判断问题发生在客户端还是记忆库？
- [接入开发工具](IDE-Setup.md)　如何让客户端和仪表盘用同一个库？
- [插件、技能和钩子](Plugins-Skills-and-Hooks.md)　装了插件，为什么没有自动保存所有聊天？
- [升级客户端集成](Host-Upgrades.md)　升级后为什么工具还是旧的？
- [框架适配器](Framework-Adapters.md)　自建应用怎么复用记忆能力？

## 记忆、会话与接力

- [项目与记忆范围](Profiles.md)　两个相同名称的目录会混在一起吗？
- [自动记忆](Auto-Memory.md)　怎样确认 Hook 生效？
- [检索与来源](How-Recall-Works.md)　问了问题却只有相关片段，怎么办？
- [记忆类型与长期规则](Memory-Kinds.md)　保存决定和保存计划有什么区别？
- [导入旧记录](Ingestion-Adapters.md)　如何避免批量导入后混淆项目？

## 配置、诊断与优化

- [配置文件和环境变量](Configuration.md)
- [常用命令速查](CLI-Reference.md)
- [故障排查](Troubleshooting.md)

## 部署、权限与备份

- [团队登录模式](Security-Company-Mode-and-Teams.md)
- [成员与角色](RBAC-Teams.md)
- [数据治理与保留](Compliance.md)
- [隐私与本机诊断](Privacy-and-Data-Flow.md)
- [云端备份](Cloud-Backup.md)

## 网络应用与机器人

- [网页访问](Web-Access-and-Connected-Apps.md)
- [逐个连接网页应用](Connect-Web-Apps.md)

## 技术参考与项目维护

- [系统架构](Architecture.md)
- [检索分数含义](Retrieval-Score-Contract.md)
- [基准与研究结果](Research-Foundations.md)

## 常见问题

- [升级记忆引擎](Upgrade-Memory-Engine.md)
- [主动提醒与提示线索](Active-Memory.md)
- [个人资料的查阅与清除](GDPR-Compliance.md)
- [常见问题与解答](FAQ.md)
- [功能选择与操作入口](Capabilities-and-Operations.md)
- [向量模型与索引](Embedding-Models.md)
- [从写入到可检索](How-Remember-Works.md)
