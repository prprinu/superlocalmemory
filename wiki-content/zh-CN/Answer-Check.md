# 回答核验

**结果很相似，为什么仍提示证据不足？**

检索会找出相关记忆，核验会进一步判断这些内容能否回答问题。相同主题下的不同属性很容易被混淆。

## 操作示例

找一条只记录数据库端口的记忆。先问端口，再问没有记载的维护时间。对比候选原文、支持程度和核验结论。

## 检查结果

第二个问题应保留不确定性。需要时补录有来源的维护计划。启用额外核验模型前先检查[运行配置](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/configuration.md)，确认问题和候选内容会交给哪个服务。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/answercheck.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/Answer-Check.md) · [中文 Wiki 首页](Home.md)
