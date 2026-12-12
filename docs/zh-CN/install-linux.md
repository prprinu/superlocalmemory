# Linux 隔离安装

**系统 Python 不能安装包怎么办？**

使用受支持的 64 位 Linux 和 Python 3.12 至 3.14。将依赖安装到虚拟环境，系统软件继续使用自己的解释器。

## 操作示例

在定制仓库根目录执行 `python3.12 -m venv ~/.slm-venv`，然后 `~/.slm-venv/bin/python -m pip install .`。运行 `~/.slm-venv/bin/slm setup`。把该环境中 slm 的绝对路径填到客户端。

## 检查结果

用同一路径执行 `slm doctor`。macOS 会话归档脚本依赖客户端目录布局，Linux 的标准服务可独立于该扩展运行。

---

[中文目录](README.md) · [英文原文](../install-linux.md) · [上一篇 · 首次安装与验证](getting-started.md) · [下一篇 · 最小验证流程](QUICK_PROOF.md)
