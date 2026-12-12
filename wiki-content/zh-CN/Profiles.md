# 项目与记忆范围

**两个相同名称的目录会混在一起吗？**

定制归档使用路径派生的标识区分同名目录。菜单展示可读名称，底层仍用完整标识。Claude 的显示分组和实际操作目录可能不同。

## 操作示例

用 `slm profile list --json` 查看项目。新建专用空间可执行 `slm profile create demo`，再执行 `slm profile switch demo`。调用 MCP 时明确传入目标 profile_id，使用个人范围。

## 检查结果

切换前等待写入结束。若路径改变，先核实旧项目与新目录关系。不要仅凭相似名称合并，也不要把无目录会话默认为当前项目。

---

[相关指南](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/profiles.md) · [上游英文 Wiki](https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/wiki-content/Profiles.md) · [中文 Wiki 首页](Home.md)
