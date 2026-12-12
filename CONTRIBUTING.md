# 参与中文定制版

[首页](README.md) · [英文贡献规范](CONTRIBUTING.en.md) · [行为准则](CODE_OF_CONDUCT.md) · [安全报告](SECURITY.md)

## 从哪里开始

欢迎修正文档与翻译、改进可访问性、提交脱敏复现或完善测试。修改本分支的功能时，向 **prprinu/superlocalmemory 的 ui/zh-glass 分支** 提交合并请求。上游通用修复可另按英文规范提交。

1. 从 ui/zh-glass 创建主题分支。在仓库根目录执行下面的开发命令。
2. Python 实现位于 `src/superlocalmemory`，界面位于其 `ui` 子目录，归档扩展位于 `extras/zh-glass`。仅使用隔离的测试目录与虚构会话。
3. 中文指南位于 `docs/zh-CN`，中文 Wiki 镜像位于 `wiki-content/zh-CN`。调整页面名称或路径时同步更新帮助入口和测试。保留英文原文与可执行命令中的标识符。

```bash
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -e ".[dev]"
python -m pytest tests/test_server/test_local_apps_detection.py
git diff --check
```

## 界面验证

安装项目的界面测试依赖后，运行以下检查。涉及项目选择器时，分别检查浅色与深色、键盘操作、窄屏以及选择独立会话后项目是否保持不变。

```bash
node --test tests/ui/test_dash_home_help_theme.mjs
node extras/zh-glass/test-groups.cjs
node extras/zh-glass/test-menu.cjs
```

## 提交与评审

在合并请求里写清用户遇到的问题、改动范围、验证命令、结果及回滚方式。仅附脱敏截图，隐藏真实工作区、对话标题和项目路径。安全漏洞请按安全报告说明私下联系维护者。提交前确认遵守[许可证](LICENSE)及原作者署名要求。
