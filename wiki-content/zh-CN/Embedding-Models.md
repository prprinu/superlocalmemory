# 向量模型与索引

向量模型把文本转换成可比较的表示。首次运行可能需要下载或预热，模型名称及维度变化会影响既有索引。

## 操作示例

记录现用模型并在测试副本上评估一组固定问题。用 slm embedder --help 查看当前版本支持的检查和迁移步骤。

## 检查结果

核对向量维度、索引进度、查询延迟和相关结果。保留旧配置和数据副本，避免混用不同模型生成的向量。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/embedding.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/Embedding-Models.md) · [中文 Wiki 首页](Home.md)
