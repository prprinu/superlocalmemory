# 健康状态与修复

**后台整理时可以继续使用吗？**

健康页用于区分服务是否可用、索引是否就绪以及旧记录是否需要补全。启动时模型和索引可能仍在预热。

## 操作示例

先运行 `slm status` 和 `slm doctor` 查看状态。等待后台任务结束，再重试一次检索。若有修复建议，先确认影响范围并创建[还原点](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/restore-points.md)。

## 检查结果

项目切换提示有操作尚未结束时，等待写入完成再切换。不要反复重启服务或删除数据库。仍失败时按[故障排查](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/troubleshooting.md)保留脱敏诊断信息。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/health.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/Health-and-Repair.md) · [中文 Wiki 首页](Home.md)
