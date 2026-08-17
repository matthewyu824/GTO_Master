const assert = require('node:assert/strict')
const profiles = require('../utils/battle')
const engine = require('../utils/poker-engine')
const manual = require('../utils/poker-manual')
const advisor = require('../utils/poker-advisor')

function stateAtHeroDecision(handNumber) {
  const table = engine.createTable(profiles.createLineup())
  let state = engine.startHand(table, handNumber)
  let safety = 80
  while (state.status === 'playing' && safety > 0) {
    const actor = engine.nextActor(state)
    if (actor && actor.isHero) return state
    const action = engine.decideOpponentAction(state, actor.id)
    state = engine.applyAction(state, actor.id, action)
    safety -= 1
  }
  return null
}

let state = null
for (let handNumber = 1; handNumber <= 12 && !state; handNumber += 1) {
  state = stateAtHeroDecision(handNumber)
}
assert.ok(state, '应能生成 Hero 决策节点')

const guide = manual.buildGuide(state)
assert.ok(guide.decisionSupport, '手册应包含明确行动建议')
assert.ok(guide.decisionSupport.primaryLabel, '行动建议应给出首选行动')
assert.ok(guide.decisionSupport.equity.sampleCount >= 600, '权益估算应完成足够的本地抽样')
assert.ok(guide.decisionSupport.equity.equityPct >= 0 && guide.decisionSupport.equity.equityPct <= 100)

const repeated = advisor.estimateEquity(state)
assert.equal(repeated.equityPct, guide.decisionSupport.equity.equityPct, '同一节点的范围估算应保持稳定')

const riverState = JSON.parse(JSON.stringify(state))
const hero = engine.heroPlayer(riverState)
const opponent = riverState.players.find((player) => !player.isHero)
riverState.players.forEach((player) => { player.folded = player.id !== hero.id && player.id !== opponent.id })
riverState.board = riverState.deck.slice(-5)
riverState.street = 'river'
riverState.status = 'playing'
riverState.pot = 40
riverState.currentBet = 15
riverState.lastRaiseSize = 15
riverState.raiseCount = 1
hero.streetBet = 0
opponent.streetBet = 15
riverState.pending = [hero.id]
riverState.actionCounter += 2
riverState.actionLog.push({
  id: 'river-street',
  street: 'river',
  streetLabel: '河牌',
  actionType: 'street',
  label: '河牌',
  cards: riverState.board.slice()
})
riverState.actionLog.push({
  id: 'river-bet',
  street: 'river',
  streetLabel: '河牌',
  playerId: opponent.id,
  playerName: opponent.name,
  position: opponent.position,
  profileCode: opponent.profile.code,
  actionType: 'bet',
  label: '下注 15BB',
  amount: 15
})

const riverGuide = manual.buildGuide(riverState)
assert.ok(riverGuide.decisionSupport.bluff.available, '面对河牌下注应展示诈唬区间')
assert.ok(riverGuide.decisionSupport.bluff.lowPct <= riverGuide.decisionSupport.bluff.highPct)
assert.ok(riverGuide.decisionSupport.requiredEquity > 0, '面对下注应计算直接跟注门槛')

const actions = engine.getAvailableActions(riverState, hero.id)
const selected = actions.find((action) => action.type === riverGuide.decisionSupport.primaryType) || actions[0]
const grade = advisor.gradeAdvice(riverGuide.decisionSupport, selected)
const feedback = manual.buildDecisionFeedback(riverGuide, selected, null, grade)
const entry = advisor.buildReviewEntry(riverGuide, selected, feedback, grade)
const review = advisor.buildHandReview([entry], { title: '测试牌局结束' }, -3.5)
assert.equal(review.decisionCount, 1)
assert.ok(review.score > 0)
assert.ok(review.entries[0].recommendedActionLabel)

console.log(`本地策略顾问测试通过：权益 ${riverGuide.decisionSupport.equity.equityPct}%，诈唬估计 ${riverGuide.decisionSupport.bluff.lowPct}%–${riverGuide.decisionSupport.bluff.highPct}%，建议 ${riverGuide.decisionSupport.primaryLabel}。`)
