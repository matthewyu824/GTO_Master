const assert = require('node:assert/strict')

const battle = require('../utils/battle')
const engine = require('../utils/poker-engine')
const manual = require('../utils/poker-manual')

assert.equal(manual.canonicalHandId(['As', '5s']), 'A5s')
assert.equal(manual.canonicalHandId(['Kh', 'Qd']), 'KQo')
assert.equal(manual.canonicalHandId(['Tc', 'Th']), 'TT')
assert.ok(manual.boardTexture(['As', '7d', '2c']).tags.includes('dry'))
assert.ok(manual.boardTexture(['9s', '8h', '7d']).tags.includes('connected'))
assert.ok(manual.boardTexture(['Kh', 'Kd', '3s']).tags.includes('paired'))
assert.ok(manual.boardTexture(['Ah', '8h', '2h']).tags.includes('monotone'))

const table = engine.createTable(battle.createLineup())
let exactState = null
for (let handNumber = 1; handNumber <= 6; handNumber += 1) {
  let state = engine.startHand(table, handNumber)
  const hero = engine.heroPlayer(state)
  if (hero.position !== 'CO' && hero.position !== 'BTN') continue
  let safety = 6
  while (state.status === 'playing' && engine.nextActor(state) && !engine.nextActor(state).isHero && safety > 0) {
    const actor = engine.nextActor(state)
    const fold = engine.getAvailableActions(state, actor.id).find((action) => action.type === 'fold')
    state = engine.applyAction(state, actor.id, fold)
    safety -= 1
  }
  if (state.status === 'playing' && engine.nextActor(state).isHero) {
    engine.heroPlayer(state).holeCards = ['As', '5s']
    exactState = state
    break
  }
}
assert.ok(exactState, '应构造出 CO 或 BTN 未开池节点')
const exactGuide = manual.buildGuide(exactState)
assert.ok(exactGuide.exactStrategy, '已有矩阵数据时应精确匹配手册')
assert.equal(exactGuide.exactStrategy.handId, 'A5s')
assert.ok(exactGuide.cards.some((card) => card.id === 'preflop-foundation'))
assert.equal(exactGuide.baseline.kind, 'exact')
assert.equal(exactGuide.baseline.badge, '精确策略')
assert.equal(exactGuide.prompt.questions.length, 3)
assert.ok(exactGuide.nodeSummary.actionLine)
assert.ok(exactGuide.nextStreetPlan.branches.length >= 2)

const postflopState = engine.startHand(engine.createTable(battle.createLineup()), 20)
const postflopHero = engine.heroPlayer(postflopState)
postflopHero.holeCards = ['Ah', 'Qs']
postflopState.street = 'flop'
postflopState.board = ['As', '7d', '2c']
postflopState.currentBet = 6
postflopState.pot = 12
postflopHero.streetBet = 0
postflopState.pending = ['hero']
const postflopGuide = manual.buildGuide(postflopState)
assert.equal(postflopGuide.madeHand, '顶对')
assert.equal(postflopGuide.potOdds, 33)
assert.ok(postflopGuide.tags.includes('dry'))
assert.ok(postflopGuide.tags.includes('facing-bet'))
assert.ok(postflopGuide.cards.some((card) => card.id === 'pot-odds'))
assert.ok(postflopGuide.cards.some((card) => card.id === 'medium-made-hand'))
assert.equal(postflopGuide.exactStrategy, null)
assert.equal(postflopGuide.baseline.kind, 'theory')
assert.ok(postflopGuide.analysisFacts.some((fact) => fact.id === 'pot-odds'))
assert.ok(postflopGuide.risks.length > 0)
assert.ok(postflopGuide.concept.id)

const feedback = manual.buildDecisionFeedback(postflopGuide, { type: 'call', label: '跟注 6BB' }, null)
assert.equal(feedback.resultType, 'ungraded')
assert.ok(feedback.solves.includes('跟注'))
assert.ok(feedback.risk)
assert.ok(feedback.alternative)
assert.ok(feedback.nextPlan)

console.log('三级局中教练测试通过：节点摘要、精确/理论基线、数学分析、风险、下一街计划与行动反馈均正常。')
