# 韩日双语图解单词本

一个纯前端的背单词网站：同时学习 **韩语** 和 **日语**，以中文为母语、英语辅助。词表按《Korean Picture Dictionary（韩-英-中-日）》的 13 个主题、约 100 个小节整理，共约 2180 个词条。

## 功能

- **学习**：单词卡片展示韩语（含罗马音）、日语（汉字 + 假名 + 罗马音）、中文、英语，以及 emoji 图示；一键朗读韩语 / 日语（浏览器语音合成）。
- **词源**：每个词都标注类型 —— 汉字词（给出汉字和逐字读音）、**韩日同源**（两种语言用同一组汉字）、中韩同源、外来语、固有词、混合词；可以只筛选「韩日同源」的词一起记。
- **练习**：简化版 SM-2 间隔重复。题型有闪卡自评、四选一、听音选词、拼写（韩文 / 日语假名），方向可选 中↔韩、中↔日、韩↔日。答错的词会在本轮稍后再出现。
- **进度**：各章节掌握情况、今日待复习、连续学习天数；进度保存在浏览器本地，可导出 / 导入。

## 使用

直接用浏览器打开 `index.html` 即可，无需安装或构建。

也可以用 GitHub Pages 发布：仓库 Settings → Pages → Source 选 `main` 分支根目录。

## 目录

```
index.html        页面
css/style.css     样式
js/app.js         学习 / 练习 / 进度逻辑
data/words.js     生成的词库（不要手改）
tools/words.tsv   词表源数据：页码、韩语、英语、中文、日语、汉字
tools/cats.tsv    13 个大类
tools/subcats.tsv 小节（按原书起始页）
tools/build.py    生成 data/words.js：补全罗马音、假名读音、词源说明、emoji
```

修改词表后重新生成：

```bash
pip install pykakasi hanja opencc korean-romanizer
python3 tools/build.py
```

（可选）更好的 emoji 匹配：把 npm 包 `emojilib@4` 和 `unicode-emoji-json` 解压到 `tools/vendor/emojilib` 和 `tools/vendor/unicode-emoji-json`。

## 说明

- 原书插图受版权保护，本仓库是公开的，所以 **没有收录书中扫描插图**，改用 emoji；卡片上标注了「原书第 N 页」，可以对照自己的书看原图。
- 词表是根据原书逐页整理的（原书 PDF 是扫描件，OCR 错误很多，因此人工校读），少数页面的补充词汇做了精简。汉字一栏和词源说明为整理时补充。
- 日语假名 / 罗马音由 pykakasi 自动生成，韩语罗马音由程序按国语罗马字生成，少数词可能有误，以朗读为准。
