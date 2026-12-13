# 本地资源

用户提供的原始教材、试卷及旧答案统一放在 `local/` 下；整个 `/resources/local/` 已由根目录 `.gitignore` 忽略，不进入常规 Git 提交和静态站点源码。

功率半导体器件本批材料位于 `local/power-semiconductors/`：5 份原始 PDF 保留原名和原字节，`manifest.json` 记录页数、大小与 SHA-256；`extracted/` 是本地提取文字和核读页图。

第二章源稿、验证程序和审查记录见 `../courses/power-semiconductors/studies/chapter-2/`，公开答案与矢量图位于 `../answers/power-semiconductors/chapter-2/`，打印版位于 `../output/pdf/`。忽略本地资源不会自动屏蔽这些原创答卷。

公开发布另遵循 [PUBLICATION.md](../docs/standards/PUBLICATION.md)。用户上传只表示可在当前任务中处理，不自动表示可把教材全文、整卷照片或原件包再分发到公开仓库。`.gitignore`不能清理已提交历史；现有待核范围见 [审查记录](../docs/reviews/publication/PUBLICATION-REVIEW-2026-11-13.md)。

2026-11-14：所有PDF、办公附件、资料压缩包与原卷照片仅作本地参考，包括自行生成的PDF。公开发布采用来源URL或书目/章页/题号引用；不把这些文件复制到仓库或CI产物。
