# SuperLocalMemory 中文定制版

[Gemini 桌面版接入指南（Mac · 本地 MCP）](docs/zh-CN/gemini-mac.md)

**在 Codex、Claude Code 和 Antigravity 之间继续同一个项目。** 按工作目录隔离记忆，按客户端浏览本机对话，在原文旁生成接力提示。

[中文使用手册](docs/zh-CN/README.md) · [中文 Wiki](https://github.com/prprinu/superlocalmemory/wiki) · [安装与接入](SETUP_FOR_AGENTS.md) · [故障排查](SUPPORT.md) · [参与贡献](CONTRIBUTING.md) · [English](README.en.md)

## 你想做什么？

| 任务 | 从这里开始 |
| --- | --- |
| 找回某次对话 | [完整会话](docs/zh-CN/memories.md) → 搜索原始标题或工作目录 |
| 更换编程助手 | [跨客户端接力](docs/zh-CN/handoff.md) → 保存进度、复制提示、核对工作目录 |
| 看是谁保存了记忆 | [多助手记忆](docs/zh-CN/agents.md) → 核对来源和项目 |
| 排查连接待确认 | [已连接应用](docs/zh-CN/apps.md) → 查看实例和握手状态 |
| 让两个助手互发消息 | [协作节点](docs/zh-CN/mesh.md) → 核实收发工具，测试收件 |
| 防止项目混淆 | [项目与范围](docs/zh-CN/profiles.md) → 确认目录、项目标识和共享范围 |

## 安装这个分支

以下命令适用于已安装 Git 和 Python 3.13 的 Apple Silicon Mac，在新目录和独立环境安装。已有运行实例时，先核实数据目录并建立[还原点](docs/zh-CN/backup.md)，不要让两个服务同时管理同一个库。

```bash
git clone --branch ui/zh-glass https://github.com/prprinu/superlocalmemory.git
cd superlocalmemory
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install .
slm setup
slm doctor
slm dashboard
```

从设置向导选择需要的客户端。安装后按[最小验证流程](docs/zh-CN/QUICK_PROOF.md)测试写入和检索。[Linux 安装](docs/zh-CN/install-linux.md)和[客户端接入](docs/zh-CN/ide-setup.md)各有单独说明。

### 启用本机会话归档

归档功能需要额外配置。按[归档部署说明](extras/zh-glass/README.md)设置 `SLM_CHAT_ROOT` 并生成目录索引。使用同一数据目录启动仪表盘，在“记忆库”点“同步本机记录”。归档依赖本机已有的客户端文件，只有远程标题时无法重建原文。标准记忆工具与完整会话归档各自更新。

- **Claude Code** 按原生文件夹、会话、子会话展示，各层按最后活动时间倒序。没有时间的远程标题单独标注。
- **Codex** 保留项目切换和本机原文，接力前确认分支和未提交改动。
- **Antigravity** 无文件夹会话按原生标题列出，不会自动绑定到正在使用的目录。

## 隐私与维护

原始会话归档包含明文。请把数据目录放在仓库外，不要把对话、数据库、令牌或带个人路径的截图提交到公开仓库。连接网页助手或启用外部模型前，请查看[数据流向](docs/zh-CN/privacy-diagnostics.md)和[访问权限](docs/zh-CN/remote-access/README.md)。

本分支基于 [Qualixar 的 SuperLocalMemory](https://github.com/qualixar/superlocalmemory) v4.2.36。中文界面、项目菜单和会话接力维护在 `ui/zh-glass`，`main` 保留上游基线。官方同名安装包不包含这里的定制改动。[版本更新方法](docs/zh-CN/upgrade-engine.md) · [英文原版首页](README.en.md) · [版权归属](ATTRIBUTION.md) · [AGPL-3.0 许可](LICENSE)
