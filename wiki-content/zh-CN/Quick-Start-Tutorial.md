# 最小验证流程

**如何判断问题发生在客户端还是记忆库？**

先在测试项目中完成命令行写入和检索，再让客户端查找同一条记录。这样可以把服务问题与工具连接问题分开。

## 操作示例

用 `slm profile list` 核对项目，运行 `slm remember "示例应用的测试代号是蓝鹊" --kind semantic`，再运行 `slm recall "示例应用的测试代号"`。让助手针对同一项目使用 recall。

## 检查结果

命令行有结果、助手却查不到时，对照二者的服务地址、项目标识和工具列表。测试结束后仅清理自己创建的示例记录。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/QUICK_PROOF.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/Quick-Start-Tutorial.md) · [中文 Wiki 首页](Home.md)
