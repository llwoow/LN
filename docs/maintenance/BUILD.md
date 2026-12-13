# 本地检查与部署

在仓库根目录使用 Python 3.12、Node.js 22。直接预览源码可运行 `python -m http.server 8000`。发布前按顺序执行以下检查。

```bash
python scripts/build-reference-index.py --check
python scripts/build-glossary.py --check
python -m unittest discover -s tests -v
for f in tests/*.test.cjs; do node "$f" || exit 1; done
python scripts/build-static.py
python -m http.server 8000 --directory dist
```

索引过期时去掉对应命令的 `--check` 重建，复核差异。浏览器回归使用 Playwright 和 Chromium，执行列表以 [Pages 工作流](../../.github/workflows/pages.yml)为准。

## 构建与部署

推送或合并到 `main` 后，GitHub Actions 运行检查、执行 `python scripts/build-static.py` 并发布 `dist/` 到 GitHub Pages。工作流失败时保留前一版站点。现有 LN 站点采用独立发布流程；两个域名的浏览器学习记录不自动互通。

[Pages 工作流](https://github.com/llwoow/LN/actions/workflows/pages.yml)支持手动重新运行。公开发布的隐私、许可与历史审查按 [PUBLICATION.md](../standards/PUBLICATION.md)执行。
