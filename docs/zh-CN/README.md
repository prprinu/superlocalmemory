# SuperLocalMemory 中文使用手册

[Gemini 桌面版接入指南（Mac · 本地 MCP）](gemini-mac.md)

[仓库首页](https://github.com/prprinu/superlocalmemory) · [快速开始](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/getting-started.md) · [打开完整会话](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/memories.md) · [跨客户端接力](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/handoff.md) · [故障排查](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/troubleshooting.md)

适用于基于 v4.2.36 的中文定制版。按任务编写，每篇提供操作与验证步骤。英文对照保留完整参数、平台差异与历史说明。

## 仪表盘各页指南

- [仪表盘](dashboard.md)　如何确认第一次写入成功？
- [知识图谱](graph.md)　图上的线代表什么？
- [实体浏览](entities.md)　同名的项目或人物怎么区分？
- [多助手记忆](agents.md)　如何判断哪家助手留下了记忆？
- [记忆库与完整会话](memories.md)　怎样从 Claude Code 切到 Codex 继续工作？
- [记忆大脑](brain.md)　为什么这里的数据和记忆数量不同？
- [健康状态与修复](health.md)　后台整理时可以继续使用吗？
- [治理与审计](operations.md)　如何确认谁能看到数据？
- [技能演进](skills.md)　如何安全地试用改进建议？
- [受限循环](loops.md)　这个页面会自己启动任务吗？
- [回答核验](answercheck.md)　结果很相似，为什么仍提示证据不足？
- [协作节点与消息收发](mesh.md)　怎样让两个正在运行的助手通信？
- [设置与运行模式](settings.md)　如何选择运行模式？
- [上下文优化](optimize.md)　如何知道节省了多少上下文？
- [MCP 与工具集](mcp.md)　为什么已连接却找不到协作工具？
- [已连接应用](apps.md)　为什么同一个应用有好几个实例？
- [文档与图片](media.md)　怎样查找截图或扫描件？
- [机器人消息](botmsg.md)　机器人发来的内容可以直接执行吗？
- [还原点与云备份](backup.md)　更新前应该保留什么？

## 起步与接入

- [首次安装与验证](getting-started.md)　第一次使用应该从哪里开始？
- [Linux 隔离安装](install-linux.md)　系统 Python 不能安装包怎么办？
- [最小验证流程](QUICK_PROOF.md)　如何判断问题发生在客户端还是记忆库？
- [接入开发工具](ide-setup.md)　如何让客户端和仪表盘用同一个库？
- [插件、技能和钩子](plugins.md)　装了插件，为什么没有自动保存所有聊天？
- [升级客户端集成](host-upgrades.md)　升级后为什么工具还是旧的？
- [接入 Hermes](hermes.md)　怎样只更新 Hermes 的集成？
- [接入 OpenCode](opencode.md)　本机 MCP 应该选择哪种类型？
- [接入 pi.dev](pi-dev-integration.md)　如何通过标准输入输出连接？
- [框架适配器](framework-adapters.md)　自建应用怎么复用记忆能力？

## 记忆、会话与接力

- [跨客户端接力](handoff.md)　额度耗尽后如何继续同一个任务？
- [项目与记忆范围](profiles.md)　两个相同名称的目录会混在一起吗？
- [自动记忆](auto-memory.md)　怎样确认 Hook 生效？
- [检索与来源](recall.md)　问了问题却只有相关片段，怎么办？
- [记忆类型与长期规则](memory-kinds.md)　保存决定和保存计划有什么区别？
- [纠正与冲突处理](reviewed-corrections.md)　两条记录说法矛盾时该保留哪条？
- [共享范围](shared-memory.md)　多个项目怎样选择性复用经验？
- [导入旧记录](importing.md)　如何避免批量导入后混淆项目？
- [个人知识库](living-wiki.md)　知识页能追溯到哪条记忆吗？
- [记忆签名](signed-memories.md)　怎样判断保存后的内容有没有被改动？
- [媒体模型与下载](media-pack.md)　为什么第一次处理文档较慢？

## 配置、诊断与优化

- [配置文件和环境变量](configuration.md)
- [常用命令速查](cli-reference.md)
- [故障排查](troubleshooting.md)
- [错误信息速查](errors.md)
- [记忆维护与后台补全](memory-health.md)
- [选择优化方式](optimize-overview.md)
- [命令行优化](optimize-cli.md)
- [配置优化策略](optimize-config.md)
- [按客户端配置优化](optimize-per-agent.md)
- [本机代理](proxy-setup.md)

## 部署、权限与备份

- [个人版与团队预设](deployment-tiers.md)
- [团队登录模式](company-mode.md)
- [成员与角色](rbac-teams.md)
- [数据治理与保留](compliance.md)
- [隐私与本机诊断](privacy-diagnostics.md)
- [本地文件与静态加密](SECURITY-encryption-at-rest.md)
- [写入授权与身份验证](auth-write-gate.md)
- [创建和验证还原点](restore-points.md)
- [云端备份](cloud-backup.md)
- [多设备使用](multi-machine.md)
- [分布式部署](distributed-deployment.md)

## 网络应用与机器人

- [网页访问](remote-access/README.md)
- [逐个连接网页应用](remote-access/hosts.md)
- [首次授权](remote-access/onboarding.md)
- [连接验收](remote-access/acceptance.md)
- [网页连接架构](remote-access/architecture.md)
- [Cloudflare 网关运维](remote-access/cloudflare-operations.md)
- [旧版网关迁移](remote-access/cloudflare-pilot.md)
- [接入网页助手](web-agents/README.md)
- [网页助手设置提示](web-agents/setup-prompt.md)
- [长期指令示例](web-agents/instructions.md)
- [网页技能安装](web-agents/superlocalmemory-web/SKILL.md)

## 技术参考与项目维护

- [系统架构](ARCHITECTURE.md)
- [开发接口](api-reference.md)
- [检索分数含义](retrieval-score-contract.md)
- [大规模索引](scale-engine.md)
- [基准与研究结果](benchmarks.md)
- [仪表盘覆盖范围](DASHBOARD-COVERAGE.md)
- [版本发布检查](RELEASE-CHECKLIST.md)
- [分发与插件维护](release-distribution.md)
- [依赖审计例外](security/dependency-audit-exceptions.md)

## 常见问题

- [升级记忆引擎](upgrade-engine.md)
- [主动提醒与提示线索](active-memory.md)
- [个人资料的查阅与清除](data-rights.md)
- [常见问题与解答](faq.md)
- [功能选择与操作入口](capabilities.md)
- [向量模型与索引](embedding.md)
- [从写入到可检索](remember.md)

## 进阶操作

- [技能评估与回退](skill-evolution.md)
- [配置回答核验](answer-check.md)
- [循环执行证据与验收](bounded-loops-bridge.md)
- [MCP 工具调用速查](mcp-tools.md)
- [图片和文档的导入与维护](pictures-and-documents.md)
