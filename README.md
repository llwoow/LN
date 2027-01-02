<div align="center">

# LN

**按学科组织的学习网站：用连贯讲解、知识联系和自主分析，帮助理解并复用知识。**

[在线阅读](https://llwoow.github.io/LN/) · [课程一览](#课程) · [功能](#功能与用法) · [本地运行](#本地运行) · [参与贡献](#参与贡献) · [维护文档](docs/README.md)

[![课程内容：CC BY-NC-SA 4.0](https://img.shields.io/badge/content-CC%20BY--NC--SA%204.0-lightgrey)](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans)
[![代码：MIT](https://img.shields.io/badge/code-MIT-lightgrey)](LICENSE)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/reader-dark.png">
  <img src="docs/images/reader-light.png" alt="LN 阅读页：电机学 2.2 空载运行，左侧课程目录，右侧本节速跳" width="100%">
</picture>

LN 是一个纯静态的中文学习网站，用原生 HTML、CSS 和 JavaScript 写成，无需注册，打开即可阅读。正文按知识之间的联系组织，公式用 KaTeX 排版，每个公式都能就地查看符号含义；课程配有知识图谱、全站搜索和练习。界面采用「静墨」设计，支持日间、夜间和手机阅读。

## 课程

首页共 18 门课程，按学科分组：

| 分组 | 课程 | 主要内容 |
|---|---|---|
| 电气工程 | [电机学](https://llwoow.github.io/LN/#course/electrical-machines) | 磁路、变压器、直流电机、交流电机，含[直流电机 3D 模型](https://llwoow.github.io/LN/#course/electrical-machines/winding-model) |
| 电气工程 | [电磁兼容原理及应用](https://llwoow.github.io/LN/#course/electromagnetic-compatibility) | 干扰耦合、接地、屏蔽、滤波、测试、静电、浪涌与电力系统 EMC |
| 控制与信号 | [自动控制原理](https://llwoow.github.io/LN/#course/automatic-control) | 数学模型、时域分析、根轨迹、频域分析与校正 |
| 控制与信号 | [数字信号处理](https://llwoow.github.io/LN/#course/digital-signal-processing) | 离散信号与系统、Z 变换、DFT/FFT、数字滤波器 |
| 电子与嵌入式 | [功率半导体器件](https://llwoow.github.io/LN/#course/power-semiconductors) | 半导体物理基础、功率器件、制造与选型 |
| 电子与嵌入式 | [机器人电驱工程](https://llwoow.github.io/LN/#course/robot-drive-engineering) | 电路与测量、嵌入式、功率驱动、电机控制与机器人集成 |
| 材料与能源 | [电工材料](https://llwoow.github.io/LN/#course/electrical-materials) | 电介质、半导体、导电、磁性、储能材料与测试技术 |
| 材料与能源 | [新能源材料与器件](https://llwoow.github.io/LN/#course/new-energy-materials) | 太阳能电池、氢能、电化学储能等 |
| 通用能力 | [英语](https://llwoow.github.io/LN/#course/english) | 日常交流、项目协作与语法、复习与迁移 |
| 高中 | 语文、数学、英语、物理、化学、生物学、思想政治、历史、地理 | 教材目录与专题学习；英语另有复习讲义，物理另有试卷讲解 |

此外还有三个跨课程入口：[跨课程知识](https://llwoow.github.io/LN/#knowledge)按共享原理连接不同课程的知识点，[练习](https://llwoow.github.io/LN/#practice)汇总各课程题目，[实作与资料](https://llwoow.github.io/LN/#resources)收录可复算的模型与外部资料。

## 功能与用法

### 符号释义

点公式旁的「符号」，或直接点公式里带下划线的符号，就能看到各符号的含义与单位。

![公式的符号释义弹层](docs/images/symbol-popover.png)

### 固定公式对照

在释义弹层里点「固定」，公式会留在右侧，边读推导边回看前面的式子。

![固定到右侧的对照公式](docs/images/pinned-formulas.png)

### 知识图谱与多端阅读

进入课程先看到按章节组织的知识图谱，可筛选章节、查找节点，点节点进入正文。手机上目录收进抽屉，点式号下的点线即可打开符号释义。

<table>
  <tr>
    <td width="72%"><img src="docs/images/knowledge-map.png" alt="电机学知识图谱"></td>
    <td width="28%"><img src="docs/images/reader-mobile.png" alt="手机上的阅读页"></td>
  </tr>
</table>

- **全站搜索**：按概念、公式、方法、习题、难点、跨学科、研究筛选，结果直接定位到正文或题目。
- **本节速跳与前后翻页**：阅读页右侧列出本节知识点，顶部可跳到上一节、下一节。
- **练习**：逐题练习、章节测试、错题集与收藏集，作答后给出反馈和推理过程。
- **外观**：五套配色（黑白、鼠尾草、雾靛、暖沙、灰玫瑰），日间、夜间或跟随系统。
- **打印与 PDF**：顶栏「PDF」可打印当前页面或导出为 PDF。
- **本地记录**：收藏、外观、练习记录默认只保存在当前浏览器，不会自动上传，也不会自动跨设备同步。需要跨设备使用时，可在练习页的「掌握度档案」中导入或导出 JSON，或主动与自己的私有 GitHub 仓库同步掌握度档案。

## 本地运行

只想阅读的话，直接打开[在线站点](https://llwoow.github.io/LN/)即可。要在本机查看源码，只需要 Python 3：

```bash
git clone https://github.com/llwoow/LN.git
cd LN
python3 -m http.server 8000
```

然后打开 <http://localhost:8000/>。站点是原生静态页面，不需要安装依赖或构建。

## 项目结构

```text
index.html          站点入口
src/
  core/             应用入口与课程注册
  components/       知识图谱、符号释义、公式固定、发布相关组件
  library/          资料库与高中资料
  practice/         练习
  print/            打印与 PDF
  styles/           样式与「静墨」设计令牌
courses/            各课程的正文、清单、释义与专题材料
generated/          参考资料索引与全站释义索引（由脚本生成）
assets/             KaTeX、图标等静态资源
scripts/            构建、索引生成与检查脚本
tests/              Python 单元测试、Node 测试与 Playwright 浏览器测试
docs/               维护文档：规范、构建说明、进度与审查记录
audit/              课程验收台
config/             公开附件登记
```

更细的说明见[源码与发布路径](docs/architecture/layout.md)。

## 构建与检查

构建和测试使用 Python 3.12 与 Node.js 22，与 GitHub Actions 一致。浏览器测试另外需要 Playwright：

```bash
python3 -m pip install playwright
python3 -m playwright install chromium
```

发布前在仓库根目录依次执行：

```bash
python3 scripts/build-reference-index.py --check   # 参考资料索引是否最新
python3 scripts/build-glossary.py --check           # 释义索引是否最新
python3 -m unittest discover -s tests -v            # Python 单元测试
for f in tests/*.test.cjs; do node "$f" || exit 1; done   # Node 测试
python3 scripts/build-static.py                     # 生成 dist/
python3 scripts/check-publication.py --dist         # 检查发布目录
python3 -m http.server 8000 --directory dist        # 预览构建结果
```

索引过期时，去掉对应命令的 `--check` 重新生成，并检查差异。浏览器回归测试的完整列表见 [Pages 工作流](.github/workflows/pages.yml)，细节见[本地检查与部署](docs/maintenance/BUILD.md)。

> 注意：`build-static.py` 会重新生成 `courses/practice/bank.js` 和 `courses/practice/bank.json`，可能只改变题目顺序。构建后请用 `git status` 看一眼，不要把无关的顺序变化一起提交。

## 部署

推送或合并到 `main` 后，[Deploy LN to GitHub Pages](https://github.com/llwoow/LN/actions/workflows/pages.yml) 依次做隐私检查、索引与测试、构建和浏览器检查，全部通过后把 `dist/` 发布到 GitHub Pages。任何一步失败都会保留上一版站点。只改 README 或 `docs/` 的拉取请求不会触发这个工作流。

## 参与贡献

欢迎指出内容错误、失效链接和阅读体验问题，可以通过 [Issue](https://github.com/llwoow/LN/issues) 反馈，或提交拉取请求。

1. 先读 [AGENTS.md](AGENTS.md) 和[维护导航](docs/README.md)，按任务类型阅读对应规范。
2. 从 `main` 新建分支修改。讲解、公式与定义遵循[教学要求](docs/standards/TEACHING.md)，界面遵循[界面规范](docs/standards/DESIGN.md)。
3. 改了正文、公式或释义后，重新生成相关索引；改了界面后，补上或更新对应的浏览器测试。
4. 运行上一节的检查，确认 `git status` 里没有意外改动的生成文件。
5. 提交前按[隐私与资料发布规范](docs/standards/PUBLICATION.md)确认来源、授权和个人信息：无权公开的教材原件、扫描件和个人资料不要放进仓库。

## 许可

本仓库采用双重许可，版权所有人为 llwoow：

| 部分 | 许可 |
|---|---|
| **代码**：`src/`、`scripts/`、`tests/`、`.github/workflows/`、`index.html`、`audit/` 的程序文件，以及 `courses/` 和 `assets/practice/` 中的交互实验、模型与示例程序（`.js`、`.css`、`.py`、`.c`、`.m` 等） | [MIT](LICENSE) |
| **内容**：课程正文、讲解、题目与解答、符号释义、插图、动画，以及 `docs/` 等文档，无论存放为 `.js`、`.html`、`.json`、`.md` 还是图片、音视频 | [CC BY-NC-SA 4.0](LICENSE-CONTENT) |

课程正文多数以 `.js` 文件保存（例如 `courses/*/lessons/*.js`），这类文件装的是内容，按内容许可使用。课程清单、知识图谱数据、题库和由脚本生成的索引（`generated/`）同样属于内容。

**使用内容时**，按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans) 的要求：

- **署名**：注明作者 llwoow、作品名称 LN、来源链接 <https://github.com/llwoow/LN> 和许可链接，并说明是否做过修改。
- **非商业**：不得用于商业目的。
- **相同方式共享**：改编后的内容须以相同许可发布。

**第三方材料**不在上述许可范围内，权利归原作者，并按其各自的许可使用：

- 公式排版使用 [KaTeX](https://katex.org/) 0.16.11，MIT 许可，见 [assets/katex/LICENSE](assets/katex/LICENSE)。
- 英语复习讲义的合成语音使用 Flite 生成，说明见 [courses/hs-english/review-2027/NOTICE.txt](courses/hs-english/review-2027/NOTICE.txt)。
- 练习复算示例中的 Palmer Penguins 数据为 CC0，见 [assets/practice/checks/data/README.txt](assets/practice/checks/data/README.txt)。
- 正文中引用或参考的教材、论文和外部资料，权利归原权利人所有。
