# 源码与发布路径

- `index.html` 直接引用源码。应用入口和课程注册在 `src/core/`，图谱、公式与释义在 `src/components/`，资料、练习、打印、样式分别在 `src/library/`、`src/practice/`、`src/print/`、`src/styles/`。
- `generated/` 存全站索引，按需加载的课程索引随课程保留。构建将入口引用的共享脚本和样式映射回原公开文件名，新增共享资源须检查名称冲突和部署路径。
- `courses/` 按课程存正文、清单与专题材料。功率半导体第二章的生成与验证程序在 `courses/power-semiconductors/studies/chapter-2/`。原下载路径 `answers/` 只保留公开网页和插图。
- `resources/local/` 存本地资料，禁止提交。公开附件登记在 `config/publication-rights.json`。构建脚本按白名单输出到 `dist/`。
- `audit/` 是可运行的验收台。审查报告按范围存放在 `docs/reviews/`，新记录使用 YYYY-MM-DD 日期。
