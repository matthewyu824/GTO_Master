const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const glossary = require('../utils/glossary')

function termIds(text) {
  return glossary.annotateText(text).filter((segment) => segment.isTerm).map((segment) => segment.termId)
}

assert.deepEqual(
  termIds('权益 42% · 跟注门槛 25% · 诈唬区间 12%–26%'),
  ['equity', 'required-equity', 'bluff-range'],
  '三个核心概率必须分别链接到正确解释'
)
assert.deepEqual(
  termIds('3-BET · OOP 4× · ALL-IN · 50% POT'),
  ['three-bet', 'in-position', 'all-in', 'bet-size'],
  '动态下注提示中的英文术语必须可识别'
)
assert.deepEqual(
  termIds('BTN NIT · VPIP 18% · SPR 4'),
  ['positions-six-max', 'player-types', 'vpip', 'spr'],
  '位置、玩家画像和统计缩写必须可识别'
)
assert.equal(termIds('BBSAMPLE').length, 0, '英文缩写不应误匹配到更长单词内部')
assert.equal(glossary.getTerm('equity').title, '权益')
assert.equal(glossary.getTerm('missing-term'), null)

const battleWxml = fs.readFileSync(path.join(__dirname, '..', 'pages', 'battle', 'battle.wxml'), 'utf8')
const highlightCount = (battleWxml.match(/<term-text/g) || []).length
assert.ok(highlightCount >= 100, `实战页应广泛接入术语高亮，当前只有 ${highlightCount} 处`)
assert.ok(battleWxml.includes('class="term-tip-popover"'), '实战页应包含就地术语气泡')

console.log(`实战术语高亮测试通过：识别核心概率、下注、位置和画像术语，页面接入 ${highlightCount} 处动态文本。`)
