const assert = require('node:assert/strict')

const memory = {}
let navigatedUrl = ''
let pageDefinition = null
const scheduled = []

global.wx = {
  getStorageSync(key) {
    return memory[key]
  },
  setStorageSync(key, value) {
    memory[key] = JSON.parse(JSON.stringify(value))
  },
  navigateTo(options) {
    navigatedUrl = options.url
  },
  showToast() {},
  showModal(options) {
    if (options.success) options.success({ confirm: false, cancel: true })
  }
}
global.Page = (definition) => {
  pageDefinition = definition
}

const originalSetTimeout = global.setTimeout
const originalClearTimeout = global.clearTimeout
global.setTimeout = (callback) => {
  const token = { callback, cleared: false }
  scheduled.push(token)
  return token
}
global.clearTimeout = (token) => {
  if (token) token.cleared = true
}

require('../pages/battle/battle')
assert.ok(pageDefinition, '实战页面应成功注册')

const page = Object.assign({}, pageDefinition)
page.data = JSON.parse(JSON.stringify(pageDefinition.data))
page.timers = []
page.lineup = []
page.table = null
page.gameState = null
page.setData = function setData(updates) {
  Object.keys(updates).forEach((key) => { this.data[key] = updates[key] })
}

function drainUntilPause() {
  let safety = 80
  while (scheduled.length && safety > 0) {
    const token = scheduled.shift()
    if (!token.cleared) token.callback()
    safety -= 1
    if (page.data.phase === 'hero' || page.data.phase === 'complete') break
  }
  assert.ok(safety > 0, '自动行动不应无限循环')
}

page.onLoad()
page.openManual()
assert.ok(page.data.manualGuide && page.data.manualGuide.cards.length > 0, '发牌或对手行动期间也应能打开手册')
assert.equal(page.data.manualLevel, 1, '手册每次应从一级思考提示开始')
assert.ok(page.data.manualGuide.nodeSummary && page.data.manualGuide.prompt, '手册应包含节点摘要与思考题')
page.closeManual()
drainUntilPause()
let attempts = 8
while (page.data.phase === 'complete' && attempts > 0) {
  page.startNewHand()
  drainUntilPause()
  attempts -= 1
}

assert.equal(page.data.players.length, 6, '完整牌桌应显示 6 个座位')
assert.equal(page.data.heroCards.length, 2, 'Hero 应拿到两张底牌')
assert.ok(page.data.actionLog.length >= 2, '行动日志应至少包含盲注')

page.showTermTip({ detail: { termId: 'equity', clientX: 180, clientY: 280 } })
assert.equal(page.data.termTipVisible, true, '点击高亮术语应打开小气泡')
assert.equal(page.data.termTip.title, '权益', '小气泡应显示对应术语解释')
assert.ok(page.data.termTipStyle.includes('left:') && page.data.termTipStyle.includes('top:'), '小气泡应定位在点击位置附近')
page.openTermGlossary()
assert.equal(navigatedUrl, '/pages/glossary/glossary?termId=equity', '气泡应能跳到该术语的完整词典页')
page.hideTermTip()
assert.equal(page.data.termTipVisible, false, '术语气泡应能关闭')

const opponent = page.data.players.find((player) => !player.isHero)
page.showProfile({ currentTarget: { dataset: { playerId: opponent.id } } })
assert.equal(page.data.profileVisible, true, '点击对手应打开玩家画像')
page.closeProfile()

let heroDecisionCount = 0
let sawManualCards = false
let sawSizingControls = false
let loopSafety = 40
while (page.data.phase !== 'complete' && loopSafety > 0) {
  drainUntilPause()
  if (page.data.phase === 'hero') {
    page.openManual()
    assert.equal(page.data.manualVisible, true)
    assert.ok(page.data.manualGuide && page.data.manualGuide.cards.length > 0, '每个 Hero 决策点都应有上下文手册')
    assert.equal(page.data.manualLevel, 1)
    page.revealNextManualLevel()
    assert.equal(page.data.manualLevel, 2, '一级提示后应能展开节点分析')
    assert.ok(page.data.manualGuide.analysisFacts.length >= 2)
    page.setManualLevel({ currentTarget: { dataset: { level: 3 } } })
    assert.equal(page.data.manualLevel, 3, '应能进入策略与下一街计划')
    assert.ok(page.data.manualGuide.baseline && page.data.manualGuide.nextStreetPlan)
    assert.ok(page.data.manualGuide.decisionSupport && page.data.manualGuide.decisionSupport.primaryLabel, '三级手册应给出明确行动建议')
    assert.ok(page.data.manualGuide.decisionSupport.equity.sampleCount > 0, '三级手册应显示本地权益估算')
    sawManualCards = true
    if (page.data.manualGuide.exactStrategy) {
      page.openExactStrategy()
      assert.ok(navigatedUrl.includes('/pages/range/range?spotId='), '精确手册应能打开矩阵详情')
    }
    page.closeManual()
    if (page.data.bettingBounds) {
      assert.ok(page.data.allInAction, '可加注节点应显示有效全下')
      page.toggleCustomBet()
      assert.equal(page.data.customBetVisible, true, '自定义金额面板应能展开')
      page.changeCustomBet({ detail: { value: page.data.bettingBounds.minimum } })
      assert.ok(page.data.customBetLabel.includes('BB'))
      page.toggleCustomBet()
      assert.equal(page.data.customBetVisible, false, '自定义金额面板应能收起')
      sawSizingControls = true
    }
    const action = page.data.actions.find((item) => item.type === 'check')
      || page.data.actions.find((item) => item.type === 'call')
      || page.data.actions.find((item) => item.type === 'fold')
      || page.data.actions[0]
    assert.ok(action, 'Hero 应获得合法行动按钮')
    page.chooseAction({ currentTarget: { dataset: { actionId: action.id } } })
    assert.equal(page.data.feedbackVisible, true, '完成行动后应暂停牌局并展示决策反馈')
    assert.ok(page.data.lastDecision.solves && page.data.lastDecision.risk, '反馈应解释行动作用与主要风险')
    assert.ok(page.data.lastDecision.alternative && page.data.lastDecision.nextPlan, '反馈应提供替代方案与下一步计划')
    page.closeDecisionFeedback()
    assert.equal(page.data.feedbackVisible, false)
    heroDecisionCount += 1
  }
  loopSafety -= 1
}

assert.ok(loopSafety > 0, '页面牌局应能正常结束')
assert.equal(page.data.phase, 'complete')
assert.ok(page.data.handResult && page.data.handResult.winners.length > 0)
assert.equal(page.data.boardCards.length, 5, 'Hero 持续跟注或过牌时应完整发到河牌')
assert.ok(heroDecisionCount > 0, 'Hero 应至少完成一次决策')
assert.equal(sawManualCards, true)
assert.equal(sawSizingControls, true, '完整牌局中应出现新版下注尺度与自定义金额控件')
assert.ok(page.data.battleStats.handCount >= 1, '完成牌局应写入本地记录')
assert.equal(page.data.battleStats.total, heroDecisionCount, '每次 Hero 决策都应写入实战决策记录')
assert.ok(page.data.handReview && page.data.handReview.entries.length === heroDecisionCount, '牌局结束后应生成按街点评')
page.openHandReview()
assert.equal(page.data.handReviewVisible, true, '应能打开整手复盘报告')
page.closeHandReview()
assert.equal(page.data.handReviewVisible, false)
page.openManual()
assert.ok(page.data.manualGuide.cards.length > 0, '牌局结束后仍应能够打开手册复盘')
page.closeManual()

global.setTimeout = originalSetTimeout
global.clearTimeout = originalClearTimeout

console.log(`完整实战页面测试通过：完成 1 手牌局、${heroDecisionCount} 次 Hero 决策，并在每个节点生成手册。`)
