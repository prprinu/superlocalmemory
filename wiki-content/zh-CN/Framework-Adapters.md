# 框架适配器

**自建应用怎么复用记忆能力？**

适配器把框架中的写入、检索或会话操作映射到记忆引擎。先核对当前版本支持的框架和可选依赖。

## 操作示例

在隔离环境执行 `slm adapters --help`。给测试应用固定一个项目，分别测试保存、检索、关闭会话与重启后读取。保留来源标识和失败信息。

## 检查结果

核对适配器返回的条目及其范围。重试写入时使用稳定的幂等标识，防止同一事件重复入库。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/framework-adapters.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/Framework-Adapters.md) · [中文 Wiki 首页](Home.md)
