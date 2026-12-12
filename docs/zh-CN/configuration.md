# 配置文件和环境变量

先用 slm status 确认当前实例，核对 SLM_DATA_DIR 和启动器使用的配置文件。

## 操作示例

区分 daemon 的运行模式、MCP 进程的工具集和项目范围。逐项调整并重载对应进程。用 slm flags --help 检查按需检索、提示线索和测量开关。

## 检查结果

用相同测试查询复核行为。用量测量可通过 slm measurement off 调整，保留变更前的值以便恢复。

---

[中文目录](README.md) · [英文原文](../configuration.md) · [上一篇 · 媒体模型与下载](media-pack.md) · [下一篇 · 常用命令速查](cli-reference.md)
