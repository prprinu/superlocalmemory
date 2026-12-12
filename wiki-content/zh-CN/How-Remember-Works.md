# 从写入到可检索

客户端提交内容时可携带项目、记忆类型、来源和幂等标识。服务会检查写入条件，再保存记录并准备检索所需的索引。

## 操作示例

在测试项目运行 slm remember "演示环境使用蓝色标签" --json --sync，检查返回状态，再用 slm recall "演示环境标签" 验证。

## 检查结果

遇到未完成的写入时先查看队列和健康状态。长消息可能拆成多个事实，所以一次写入并不一定只对应一条检索结果。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/remember.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/How-Remember-Works.md) · [中文 Wiki 首页](Home.md)
