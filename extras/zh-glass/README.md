# 中文磨砂玻璃界面

本分支基于 SuperLocalMemory v4.2.36，适用于 macOS 上的本机仪表盘。项目按归档记录中的客户端分组，有多个参与方的项目按具体组合分区，例如「Antigravity + Gemini」。归档同步提供原文来源，更新后的本机 MCP 进程还会为显式指定 Profile 并成功保存个人记忆的客户端记录参与标记。只读访问不改变分组。只有专用测试目录对应的项目会隐藏。无文件夹会话单独浏览，远程标题无法代替本机原文。

## 本机部署

1. 从 ui/zh-glass 分支在独立 Python 3.13 虚拟环境安装主程序。将仪表盘启动器固定到这个环境。若部署使用数据目录中的 UI 副本，需同步本分支 src/superlocalmemory/ui 中的改动。
2. 在 Git 仓库外建立仅本人可读写的本地目录，将其绝对路径设置为 SLM_CHAT_ROOT，同时传给仪表盘进程。使用与记忆写入端相同的 SLM_DATA_DIR。会话归档依赖客户端本地日志格式和匹配的项目标识。归档脚本只更新索引。仪表盘的「绑定项目」为未归属的会话创建或复用项目记忆库。
3. 在仓库根目录执行下列命令。脚本会读取本机客户端日志并在 state/local-chats 中生成包含完整原文的明文文件。请勿发布、提交或用静态服务器公开该目录。

```sh
umask 077
mkdir -p "${SLM_CHAT_ROOT:?}/bin"
cp extras/zh-glass/chat_archive.py "$SLM_CHAT_ROOT/bin/"
python3 "$SLM_CHAT_ROOT/bin/chat_archive.py"
```

4. 仅监听回环地址，在 http://127.0.0.1:18797/#memories-pane 检查项目、原文和主题。未设置 SLM_CHAT_ROOT 时本地原文接口拒绝访问。

绑定按客户端和会话标识保存在本机 state/local-chats/bindings.json。路径属于个人数据，请勿提交。升级时需同时更新归档脚本、服务端和界面，保留该文件。参阅[接力指南](../../docs/zh-CN/handoff.md)。

## 跟进上游

让 main 跟踪上游，保留 ui/zh-glass 独立分支。在临时分支合并上游，检查路由、项目切换和明暗主题，测试后再合入定制分支并部署到新环境。保留旧环境用于回滚。同步 main 不会自动升级这个分支。

在安装了 jsdom 26 的环境运行 `node extras/zh-glass/test-groups.cjs` 可验证分组行为。

## 本机应用卡片

每个客户端独立统计已握手的实例、仅检测到的进程和最近的读写请求。时间覆盖本机所有项目，只表示调用发生过。旧进程需在客户端重新建立 MCP 连接后才能使用新版统计。程序只在数据目录的 client-activity 下维护空文件的修改时间，不回填历史数据。

独立 Hook 可从 superlocalmemory.infra.client_activity 导入 mark，在发起请求前调用 mark(data_root, host, action)。host 使用 codex、claude-code 或 antigravity，action 使用 read 或 write。使用同一个本机数据目录，不传入消息内容。
