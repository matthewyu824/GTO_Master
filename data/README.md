# 策略数据结构

《GTO教科书》把“玩法定义、内容来源、策略包”分成三个层次，避免以后导入多本书或不同玩法时互相覆盖。

## 目录职责

- `game-definitions.json`：定义桌型、人数、有效筹码、抽水模型等条件。
- `sources.json`：记录书籍、个人整理、Solver 输出或原创示例的来源元数据。
- `opponent-types.json`：定义模拟实战中的对手画像、倾向指标和观察提示。
- `manual-cards.json`：定义完整牌局中按街道、牌面、位置和牌力触发的补充知识卡。节点摘要、三级提示、理论倾向、画像调整和下一街计划由 `utils/poker-manual.js` 根据实时牌局状态生成；范围权益、诈唬区间、明确行动建议和整手点评由 `utils/poker-advisor.js` 在本地生成。
- `glossary.json`：定义首页新手术语词典的分类、白话解释、例子、别名和常见误区，可继续追加不同书籍或玩法中的术语。
- `packs/*.json`：一个策略包对应一个玩法定义和一个主要来源，内部包含若干 Spot。
- `index.json`：控制哪些策略包被启用以及显示顺序。
- `runtime.js`：由构建脚本生成，供微信小程序在运行时直接加载。

## 导入一个新策略包

1. 先在 `game-definitions.json` 添加或复用玩法定义。
2. 在 `sources.json` 登记来源。书籍内容请只录入你有权使用的摘要、索引和个人笔记。
3. 复制 `packs/demo-cash-6max-100bb.json` 的结构，新建一个策略包。
4. 在 `index.json` 登记策略包。
5. 在项目目录执行 `npm run build:data`，再执行 `npm run check`。

每个手牌的 `frequencies` 必须合计为 100，且行动 ID 必须先在对应 Spot 的 `actions` 中声明。构建脚本会检查重复 ID、无效手牌、缺失引用、越界频率和频率总和。

## 扩展建议

- 同一本书的不同章节可以使用同一个 `sourceId`、多个策略包。
- Cash 与鱿鱼应使用不同的 `gameDefinitionId`，不要只用标签区分。
- 同一 Spot 在不同筹码深度或加注尺度下应使用不同 ID。
- 原文页码可放在 `sourceLocator`，解释建议使用个人转述，不要大段复制原文。
