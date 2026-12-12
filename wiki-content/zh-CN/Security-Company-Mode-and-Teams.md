# 团队登录模式

启用后，记忆操作需要对应到工作区中具有角色的用户。单用户模式默认由运行程序的用户管理。

## 操作示例

先保留管理员恢复路径并备份配置。核对成员和工作区，再启用登录要求。分别验证登录、退出、只读查询及写入限制。

## 检查结果

查看审计事件是否包含正确主体。项目选择和用户身份属于不同维度，切换项目不会自动更换登录用户。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/company-mode.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/Security-Company-Mode-and-Teams.md) · [中文 Wiki 首页](Home.md)
