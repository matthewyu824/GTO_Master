const strategy = require('./strategy')

const MANUAL_PATTERNS = [
  ['合理波动区间', 'simulation-range'],
  ['直接跟注门槛', 'required-equity'],
  ['跟注门槛', 'required-equity'],
  ['所需权益', 'required-equity'],
  ['权益余量', 'equity-margin'],
  ['底池权益', 'equity'],
  ['估计权益', 'equity'],
  ['RANGE EQUITY', 'equity'],
  ['诈唬区间', 'bluff-range'],
  ['诈唬占比', 'bluff-range'],
  ['BLUFF ESTIMATE', 'bluff-range'],
  ['本地抽样', 'monte-carlo'],
  ['蒙特卡洛', 'monte-carlo'],
  ['底池赔率', 'pot-odds'],
  ['直接赔率', 'pot-odds'],
  ['反向隐含赔率', 'implied-odds'],
  ['隐含赔率', 'implied-odds'],
  ['有效筹码', 'effective-stack'],
  ['有效全下', 'all-in'],
  ['ALL-IN', 'all-in'],
  ['All-in', 'all-in'],
  ['3-BET', 'three-bet'],
  ['3-bet', 'three-bet'],
  ['4-BET', 'three-bet'],
  ['4-bet', 'three-bet'],
  ['SQUEEZE', 'squeeze'],
  ['C-BET', 'continuation-bet'],
  ['C-bet', 'continuation-bet'],
  ['持续下注', 'continuation-bet'],
  ['开池加注', 'open-raise'],
  ['开池', 'open-raise'],
  ['跛入', 'limp'],
  ['隔离加注', 'limp'],
  ['半诈唬', 'semi-bluff'],
  ['纯诈唬', 'bluff'],
  ['诈唬', 'bluff'],
  ['弃牌率', 'fold-equity'],
  ['价值下注', 'value-bet'],
  ['薄价值', 'value-bet'],
  ['下注尺度', 'bet-size'],
  ['尺度', 'bet-size'],
  ['POT', 'bet-size'],
  ['位置内', 'in-position'],
  ['位置外', 'in-position'],
  ['位置优势', 'in-position'],
  ['IP', 'in-position'],
  ['OOP', 'in-position'],
  ['UTG', 'positions-six-max'],
  ['HJ', 'positions-six-max'],
  ['CO', 'positions-six-max'],
  ['BTN', 'positions-six-max'],
  ['SB', 'positions-six-max'],
  ['BB', 'bb-unit'],
  ['多人底池', 'heads-up-multiway'],
  ['单挑', 'heads-up-multiway'],
  ['主动权', 'initiative'],
  ['范围优势', 'range-advantage'],
  ['坚果优势', 'nut-advantage'],
  ['坚果牌', 'nuts'],
  ['坚果', 'nuts'],
  ['阻断效应', 'blocker'],
  ['阻断牌', 'blocker'],
  ['阻断', 'blocker'],
  ['行动频率', 'frequency'],
  ['混合策略', 'frequency'],
  ['混频', 'frequency'],
  ['组合听牌', 'draw'],
  ['同花听牌', 'draw'],
  ['听牌', 'draw'],
  ['摊牌价值', 'showdown-value'],
  ['顶对', 'pair-terms'],
  ['超对', 'pair-terms'],
  ['踢脚', 'pair-terms'],
  ['干燥牌面', 'board-texture'],
  ['湿润牌面', 'board-texture'],
  ['牌面动态', 'board-texture'],
  ['SPR', 'spr'],
  ['GTO', 'gto'],
  ['Solver', 'solver'],
  ['SOLVER', 'solver'],
  ['EV', 'ev'],
  ['置信度', 'confidence'],
  ['VPIP', 'vpip'],
  ['PFR', 'pfr'],
  ['NIT', 'player-types'],
  ['TAG', 'player-types'],
  ['LAG', 'player-types'],
  ['REG', 'player-types'],
  ['CS', 'player-types'],
  ['样本量', 'sample-size'],
  ['范围', 'range'],
  ['组合', 'combo'],
  ['频率', 'frequency'],
  ['权益', 'equity'],
  ['门槛', 'required-equity']
]

const terms = strategy.getGlossaryTerms()
const termMap = terms.reduce((result, term) => {
  result[term.id] = term
  return result
}, {})

function buildPatterns() {
  const patternsByText = {}
  MANUAL_PATTERNS.forEach(([text, termId]) => {
    if (termMap[termId] && !patternsByText[text.toLowerCase()]) {
      patternsByText[text.toLowerCase()] = { text, lower: text.toLowerCase(), termId }
    }
  })
  terms.forEach((term) => {
    ;[term.title, term.english].concat(term.aliases || []).forEach((text) => {
      const value = String(text || '').trim()
      if (value.length < 2 || patternsByText[value.toLowerCase()]) return
      patternsByText[value.toLowerCase()] = { text: value, lower: value.toLowerCase(), termId: term.id }
    })
  })
  return Object.keys(patternsByText)
    .map((key) => patternsByText[key])
    .sort((first, second) => second.text.length - first.text.length)
}

const patterns = buildPatterns()

function needsAsciiBoundary(pattern) {
  return /^[a-z0-9-]+$/i.test(pattern.text)
}

function hasValidBoundary(source, index, length, pattern) {
  if (!needsAsciiBoundary(pattern)) return true
  const before = index > 0 ? source.charAt(index - 1) : ''
  const after = index + length < source.length ? source.charAt(index + length) : ''
  return !/[a-z0-9]/i.test(before) && !/[a-z0-9]/i.test(after)
}

function nextMatch(source, lowerSource, cursor) {
  let best = null
  patterns.forEach((pattern) => {
    let index = lowerSource.indexOf(pattern.lower, cursor)
    while (index >= 0 && !hasValidBoundary(source, index, pattern.text.length, pattern)) {
      index = lowerSource.indexOf(pattern.lower, index + 1)
    }
    if (index < 0) return
    if (!best || index < best.index || (index === best.index && pattern.text.length > best.length)) {
      best = { index, length: pattern.text.length, termId: pattern.termId }
    }
  })
  return best
}

function annotateText(value) {
  const source = String(value === undefined || value === null ? '' : value)
  if (!source) return []
  const lowerSource = source.toLowerCase()
  const segments = []
  let cursor = 0
  let key = 0
  while (cursor < source.length) {
    const match = nextMatch(source, lowerSource, cursor)
    if (!match) {
      segments.push({ key: `plain-${key}`, text: source.slice(cursor), isTerm: false, termId: '' })
      break
    }
    if (match.index > cursor) {
      segments.push({ key: `plain-${key}`, text: source.slice(cursor, match.index), isTerm: false, termId: '' })
      key += 1
    }
    segments.push({
      key: `term-${key}`,
      text: source.slice(match.index, match.index + match.length),
      isTerm: true,
      termId: match.termId
    })
    key += 1
    cursor = match.index + match.length
  }
  return segments
}

function getTerm(termId) {
  return termMap[termId] || null
}

module.exports = {
  annotateText,
  getTerm
}
