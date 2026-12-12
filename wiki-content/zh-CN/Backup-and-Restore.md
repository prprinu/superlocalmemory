# 还原点与云备份

**更新前应该保留什么？**

还原点用于回到之前的记忆库状态，云备份用于保留另一份副本。原始客户端日志和本地会话归档可能位于数据库之外。

## 操作示例

更新前创建还原点并记录版本、项目和时间。单独保管配置与原始会话。需要异地副本时，检查[云备份](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/cloud-backup.md)的目标、权限及加密方式。

## 检查结果

在隔离的数据目录验证恢复，抽查一条较早和一条最近的记录。确认无误再决定是否恢复到工作目录，避免覆盖更新后新增的记忆。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/backup.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/Backup-and-Restore.md) · [中文 Wiki 首页](Home.md)
