# 常用命令速查

先执行 slm --help 查看安装版本的命令，给子命令追加 --help 可核对参数。

## 操作示例

服务状态用 slm status，诊断用 slm doctor，界面用 slm dashboard。写入用 slm remember "内容"，查找用 slm recall "问题"，查看项目用 slm profile list。

## 检查结果

运行 slm mesh status 检查通信。运行 slm proposals --help 或 slm corrections --help 查看整理与纠正入口。自动化脚本应检查退出码以及命令支持的 JSON 字段。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/cli-reference.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/CLI-Reference.md) · [中文 Wiki 首页](Home.md)
