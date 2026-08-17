const assert = require('node:assert/strict')

const strategy = require('../utils/strategy')
const battle = require('../utils/battle')
const engine = require('../utils/poker-engine')

assert.equal(engine.createDeck().length, 52)
assert.equal(new Set(engine.createDeck()).size, 52)
assert.equal(engine.cardView('Ts', false).rank, '10', '牌面应把内部的 T 显示为 10')
assert.equal(engine.cardView('Th', false).suit, '♥', '显示转换不应改变花色')
assert.equal(engine.evaluateFive(['As', 'Ks', 'Qs', 'Js', 'Ts']).category, 8)
assert.equal(engine.evaluateFive(['As', 'Ah', 'Ad', 'Ac', 'Kd']).category, 7)
assert.equal(engine.evaluateFive(['As', 'Ah', 'Ad', 'Kc', 'Kd']).category, 6)
assert.equal(engine.evaluateFive(['As', '2h', '3d', '4c', '5s']).vector[1], 5)
assert.equal(engine.evaluateBest(['As', 'Ks', 'Qs', 'Js', 'Ts', '2h', '3d']).name, '同花顺')

const lineup = battle.createLineup()
assert.equal(lineup.length, strategy.getOpponentTypes().length)

let sizingState = engine.startHand(engine.createTable(battle.createLineup()), 900)
let sizingActor = engine.nextActor(sizingState)
let sizingActions = engine.getAvailableActions(sizingState, sizingActor.id)
assert.deepEqual(
  sizingActions.filter((action) => action.type === 'raise' && !action.isAllIn).map((action) => action.targetBet),
  [2, 2.2, 2.5, 3],
  '未开池应提供 2、2.2、2.5、3BB 四种开池尺度'
)
assert.ok(sizingActions.some((action) => action.isAllIn), '每个可加注节点应提供有效全下')
const customOpen = engine.createCustomAction(sizingState, sizingActor.id, 3.7)
assert.equal(customOpen.targetBet, 3.7, '自定义开池应支持 0.1BB 步进')
sizingState = engine.applyAction(sizingState, sizingActor.id, customOpen)
assert.equal(sizingState.currentBet, 3.7, '自定义金额应能作为合法行动写入牌局')

let limpState = engine.startHand(engine.createTable(battle.createLineup()), 901)
let limpActor = engine.nextActor(limpState)
limpState = engine.applyAction(limpState, limpActor.id, engine.getAvailableActions(limpState, limpActor.id).find((action) => action.type === 'call'))
limpActor = engine.nextActor(limpState)
const isolationAction = engine.getAvailableActions(limpState, limpActor.id).find((action) => action.type === 'raise' && !action.isAllIn)
assert.equal(isolationAction.targetBet, 5, '面对一位 Limper 应隔离加注到 5BB')
assert.ok(isolationAction.sizeHint.includes('1 位 Limper'))

let threeBetState = engine.startHand(engine.createTable(battle.createLineup()), 902)
let threeBetActor = engine.nextActor(threeBetState)
let openAction = engine.getAvailableActions(threeBetState, threeBetActor.id).find((action) => action.targetBet === 2.5)
threeBetState = engine.applyAction(threeBetState, threeBetActor.id, openAction)
threeBetActor = engine.nextActor(threeBetState)
let threeBetAction = engine.getAvailableActions(threeBetState, threeBetActor.id).find((action) => action.type === 'raise' && !action.isAllIn)
assert.equal(threeBetAction.targetBet, 7.5, '位置内 3-bet 应约为开池的 3 倍')
assert.ok(threeBetAction.sizeHint.includes('IP 3×'))

let oopState = engine.startHand(engine.createTable(battle.createLineup()), 903)
for (let foldIndex = 0; foldIndex < 3; foldIndex += 1) {
  const actor = engine.nextActor(oopState)
  const fold = engine.getAvailableActions(oopState, actor.id).find((action) => action.type === 'fold')
  oopState = engine.applyAction(oopState, actor.id, fold)
}
let buttonActor = engine.nextActor(oopState)
openAction = engine.getAvailableActions(oopState, buttonActor.id).find((action) => action.targetBet === 2.5)
oopState = engine.applyAction(oopState, buttonActor.id, openAction)
let smallBlindActor = engine.nextActor(oopState)
threeBetAction = engine.getAvailableActions(oopState, smallBlindActor.id).find((action) => action.type === 'raise' && !action.isAllIn)
assert.equal(threeBetAction.targetBet, 10, '位置外 3-bet 应约为开池的 4 倍')
assert.ok(threeBetAction.sizeHint.includes('OOP 4×'))
oopState = engine.applyAction(oopState, smallBlindActor.id, threeBetAction)
const fourBetActor = engine.nextActor(oopState)
const fourBetTargets = engine.getAvailableActions(oopState, fourBetActor.id)
  .filter((action) => action.type === 'raise' && !action.isAllIn)
  .map((action) => action.targetBet)
assert.deepEqual(fourBetTargets, [22, 25], '4-bet 应提供 2.2 倍和 2.5 倍两个尺度')
const fourBetAction = engine.getAvailableActions(oopState, fourBetActor.id).find((action) => action.targetBet === 22)
oopState = engine.applyAction(oopState, fourBetActor.id, fourBetAction)
const afterFourBetActor = engine.nextActor(oopState)
if (afterFourBetActor) {
  assert.equal(
    engine.getAvailableActions(oopState, afterFourBetActor.id).some((action) => action.type === 'raise'),
    false,
    '完成 4-bet 后本街不应继续生成 5-bet'
  )
}

let postflopState = engine.startHand(engine.createTable(battle.createLineup()), 904)
while (postflopState.street === 'preflop' && postflopState.status === 'playing') {
  const actor = engine.nextActor(postflopState)
  const actions = engine.getAvailableActions(postflopState, actor.id)
  const action = actions.find((item) => item.type === 'call') || actions.find((item) => item.type === 'check')
  postflopState = engine.applyAction(postflopState, actor.id, action)
}
assert.equal(postflopState.street, 'flop')
const flopActor = engine.nextActor(postflopState)
const postflopHints = engine.getAvailableActions(postflopState, flopActor.id)
  .filter((action) => action.type === 'bet' && !action.isAllIn)
  .map((action) => action.sizeHint)
assert.deepEqual(postflopHints, ['25% POT', '33% POT', '50% POT', '75% POT', '100% POT'])

let table = engine.createTable(lineup)
let showdownCount = 0

for (let handNumber = 1; handNumber <= 80; handNumber += 1) {
  let state = engine.startHand(table, handNumber)
  const chipsAtStart = state.players.reduce((sum, player) => sum + player.stack, 0) + state.pot
  const dealtCards = state.players.flatMap((player) => player.holeCards)
  assert.equal(new Set(dealtCards).size, 12, '底牌不能重复')
  let safety = 260

  while (state.status === 'playing' && safety > 0) {
    const actor = engine.nextActor(state)
    assert.ok(actor, '牌局进行中必须有行动玩家')
    let action
    if (actor.isHero) {
      const actions = engine.getAvailableActions(state, actor.id)
      action = actions.find((item) => item.type === 'check')
        || actions.find((item) => item.type === 'call')
        || actions.find((item) => item.type === 'fold')
        || actions[0]
    } else {
      action = engine.decideOpponentAction(state, actor.id)
    }
    assert.ok(action, `${actor.name} 应获得一个合法行动`)
    state = engine.applyAction(state, actor.id, action)
    safety -= 1
  }

  assert.ok(safety > 0, '牌局不应陷入无限行动')
  assert.equal(state.status, 'complete')
  assert.equal(state.pot, 0)
  assert.ok(state.result && state.result.winners.length > 0)
  const chipsAtEnd = state.players.reduce((sum, player) => sum + player.stack, 0)
  assert.ok(Math.abs(chipsAtEnd - chipsAtStart) < 0.001, '单手牌筹码总量应守恒')
  const allCards = state.players.flatMap((player) => player.holeCards).concat(state.board)
  assert.equal(new Set(allCards).size, allCards.length, '整手牌不能出现重复牌')
  if (state.result.type === 'showdown') {
    showdownCount += 1
    assert.equal(state.board.length, 5)
  }
  table = engine.tableFromState(state)
}

assert.ok(showdownCount > 0, '模拟样本中应出现摊牌')

let foldState = engine.startHand(engine.createTable(battle.createLineup()), 1000)
let foldSafety = 12
while (foldState.status === 'playing' && foldSafety > 0) {
  const actor = engine.nextActor(foldState)
  const actions = engine.getAvailableActions(foldState, actor.id)
  const action = actions.find((item) => item.type === 'fold') || actions[0]
  foldState = engine.applyAction(foldState, actor.id, action)
  foldSafety -= 1
}
assert.equal(foldState.result.type, 'fold', '所有其他玩家弃牌时应直接结算底池')
assert.equal(foldState.revealAll, true, '学习模式下即使以弃牌结束，也应亮出全部底牌用于复盘')

console.log(`完整牌局引擎测试通过：连续完成 80 手，覆盖 ${showdownCount} 次摊牌及弃牌直接结算。`)
