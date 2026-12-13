# 在 Mac 上把 Gemini 桌面版接入本机记忆库

在 Gemini 的对话中调用 SuperLocalMemory（SLM），可以按项目检索记忆、保存进度，或接收其他客户端的接力提示。Gemini CLI 和 Antigravity 各有独立设置。

## 首次连接

1. 在已安装中文定制版的 Mac 上打开 SLM 的「已连接应用」，展开「连接 Gemini 桌面版（Mac）」并复制启动器路径。也可以在终端运行 `command -v slm-gemini`。如果找不到启动器，先用当前分支更新安装并确认它与仪表盘使用同一个数据目录。
2. 在支持 Local MCP 的 Gemini 桌面版中打开 More → Customize → Connectors → Custom → Local MCP。
3. 名称填写 `superlocalmemory`，Command 粘贴启动器的绝对路径，无需参数。先使用默认沙盒。
4. 如果日志明确提示沙盒禁止运行 Library 内的 Python，核实启动器来源及内容后，再决定是否为这一个服务器打开 Allow full file access。此权限允许服务器访问 Mac 上的所有文件夹，超出了记忆库目录。无需给其他连接器相同权限。
5. 检查授权说明并点击 Connect。Gemini 可能把工具返回的内容交给 Google 模型处理。避免在提示或记忆里放入密钥和敏感资料。

## 如何接力

在[完整会话](memories.md)里找到目标项目，复制[接力提示](handoff.md)到 Gemini。保留其中的项目路径和 profile_id。第一次可以在提示前加上这段限制。

> 先用 superlocalmemory 的 recall，只查询下文指定的 profile_id 和个人记忆。告诉我上次进度和下一步，暂时不要写入。如果无法确定项目，请停下来询问。

核对无误后，可以要求 Gemini 用 remember 在同一个项目保存进度。当前版本的 core 工具集有 20 个工具，包含修改和删除能力。提示中的项目限制需要客户端遵循，完整文件访问本身不提供项目隔离。接通 MCP 不会自动导入 Gemini 的历史聊天，也不会自动归档每次对话。

## 如何检查或断开

- 在 SLM 的「已连接应用」刷新状态。「已配置 · 当前无进程」表示发现了保存的连接设置，此时没有检测到运行中的服务。工具列表验证结束后可能出现这个状态。
- 「已连接」表示检测到初始化握手。要验证实际调用，请查看 Gemini 的工具调用结果和 SLM 的最近读写时间。
- 仪表盘只读检查本机 Gemini 配置中匹配的名称与命令。应用更新导致配置格式变化时，空闲状态可能无法识别。此时请在 Gemini 的 Connectors 中核实。
- 要停止访问，在 Gemini 的 Connectors 中禁用或移除 superlocalmemory，关闭相关会话并刷新 SLM。移除连接不会删除已保存的记忆。

[返回中文手册](README.md) · [已连接应用](apps.md)
