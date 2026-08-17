const assert = require('node:assert/strict')

const strategy = require('../utils/strategy')
const battle = require('../utils/battle')
const engine = require('../utils/poker-engine')

function opponentProfile(profileId) {
  return strategy.getOpponentTypes().find((profile) => profile.id === profileId)
}

function headsUpFixture(profileId) {
  const state = engine.startHand(engine.createTable(battle.createLineup()), 7300)
  const hero = state.players.find((player) => player.isHero)
  const bot = state.players.find((player) => !player.isHero)
  state.players.forEach((player) => {
    player.folded = player.id !== hero.id && player.id !== bot.id
    player.allIn = false
    player.streetBet = 0
    player.stack = 100
  })
  hero.position = 'UTG'
  bot.position = 'BB'
  bot.profile = opponentProfile(profileId)
  state.status = 'playing'
  state.result = null
  state.pending = [bot.id]
  state.revealAll = false
  return { state, hero, bot }
}

function facingOpenFixture(profileId, cards, callers) {
  const fixture = headsUpFixture(profileId)
  const { state, hero, bot } = fixture
  hero.holeCards = ['Ah', 'Js']
  bot.holeCards = cards
  hero.stack = 93
  hero.streetBet = 7
  bot.stack = 100
  bot.streetBet = 0
  state.street = 'preflop'
  state.streetLabel = '翻前'
  state.board = []
  state.pot = 7 + callers * 7
  state.currentBet = 7
  state.lastRaiseSize = 6
  state.raiseCount = 1
  state.actionLog = [{
    id: 'open',
    street: 'preflop',
    playerId: hero.id,
    playerName: hero.name,
    position: hero.position,
    actionType: 'raise',
    amount: 7,
    label: '加注到 7BB'
  }]
  for (let index = 0; index < callers; index += 1) {
    state.actionLog.push({
      id: `caller-${index}`,
      street: 'preflop',
      playerId: `caller-${index}`,
      playerName: `冷跟者${index + 1}`,
      position: 'HJ',
      actionType: 'call',
      amount: 7,
      label: '跟注 7BB'
    })
  }
  return fixture
}

function unopenedFixture(profileId, position, cards) {
  const fixture = headsUpFixture(profileId)
  const { state, hero, bot } = fixture
  hero.position = 'BB'
  bot.position = position
  hero.streetBet = 1
  hero.stack = 99
  bot.streetBet = 0
  bot.stack = 100
  bot.holeCards = cards
  state.street = 'preflop'
  state.streetLabel = '翻前'
  state.board = []
  state.pot = 1.5
  state.currentBet = 1
  state.lastRaiseSize = 1
  state.raiseCount = 0
  state.actionLog = []
  return fixture
}

function postflopFixture(profileId, street, board, cards, betAmount, potBeforeBet) {
  const fixture = headsUpFixture(profileId)
  const { state, hero, bot } = fixture
  hero.position = 'BTN'
  bot.position = 'BB'
  hero.holeCards = ['4c', '5c']
  bot.holeCards = cards
  hero.streetBet = betAmount
  hero.stack = 100 - betAmount
  bot.streetBet = 0
  bot.stack = 100
  state.street = street
  state.streetLabel = street
  state.board = board
  state.pot = potBeforeBet + betAmount
  state.currentBet = betAmount
  state.lastRaiseSize = Math.max(1, betAmount)
  state.raiseCount = betAmount > 0 ? 1 : 0
  state.actionLog = betAmount > 0 ? [{
    id: 'postflop-bet',
    street,
    playerId: hero.id,
    playerName: hero.name,
    position: hero.position,
    actionType: 'bet',
    amount: betAmount,
    label: `下注 ${betAmount}BB`
  }] : []
  return fixture
}

function sampleActions(fixture, count) {
  const actions = []
  for (let index = 0; index < count; index += 1) {
    const action = engine.decideOpponentAction(fixture.state, fixture.bot.id)
    assert.ok(action, 'AI 在合法行动节点必须给出行动')
    assert.ok(
      engine.getAvailableActions(fixture.state, fixture.bot.id).some((available) => available.id === action.id),
      `AI 行动 ${action.id} 必须来自当前合法行动集合`
    )
    actions.push(action)
  }
  return actions
}

const profileIds = strategy.getOpponentTypes().map((profile) => profile.id)

const nitSevensInCutoff = sampleActions(unopenedFixture('nit', 'CO', ['7h', '7s']), 30)
assert.ok(
  nitSevensInCutoff.every((action) => action.type === 'raise' && action.targetBet === 2.5),
  '前位全部弃牌后，即使 NIT 在 CO 拿到 77 也应正常开池'
)

profileIds.forEach((profileId) => {
  ;[['Ts', '2d'], ['Kh', '2c']].forEach((cards) => {
    const actions = sampleActions(facingOpenFixture(profileId, cards, 1), 30)
    assert.ok(
      actions.every((action) => action.type === 'fold'),
      `${profileId} 不应以 ${cards.join('')} 面对 UTG 7BB open 和冷跟继续`
    )
  })
})

const premiumThreeBet = sampleActions(facingOpenFixture('tag', ['As', 'Ad'], 0), 12)
assert.ok(premiumThreeBet.every((action) => action.type === 'raise' && action.targetBet === 28), 'BB 用 AA 面对 7BB open 应稳定 3-bet 到约 4 倍')

const premiumSqueeze = sampleActions(facingOpenFixture('tag', ['As', 'Ad'], 1), 12)
assert.ok(premiumSqueeze.every((action) => action.type === 'raise' && action.targetBet === 35), '出现一位冷跟者后，BB 的 AA 应挤压到约 5 倍而非 55BB')

const airFacingPot = sampleActions(
  postflopFixture('lag', 'flop', ['As', 'Kd', '8c'], ['Qh', '3d'], 20, 20),
  30
)
assert.ok(airFacingPot.every((action) => action.type === 'fold'), '无对无听牌面对满池下注不应因 LAG 标签随机跟注')

const strongFacingPot = sampleActions(
  postflopFixture('tag', 'flop', ['As', 'Kd', '8c'], ['Ah', 'Ad'], 20, 20),
  30
)
assert.ok(strongFacingPot.every((action) => action.type === 'call' || action.type === 'raise'), '顶三条面对下注不应弃牌')

const comboDraw = sampleActions(
  postflopFixture('tag', 'flop', ['7s', '6d', '2s'], ['9s', '8s'], 10, 30),
  40
)
assert.ok(comboDraw.every((action) => action.type === 'call' || action.type === 'raise'), '强组合听牌面对合理尺度应继续')

const boardOnlyDraw = sampleActions(
  postflopFixture('balanced', 'turn', ['9s', '8h', '7d', '6c'], ['Ah', '2d'], 20, 20),
  30
)
assert.ok(boardOnlyDraw.every((action) => action.type === 'fold'), '四连张公共牌不能让未参与听牌的 A2o 被误判为强听牌')

const boardOnlyTwoPair = sampleActions(
  postflopFixture('balanced', 'river', ['As', 'Ah', 'Kd', 'Kc', 'Qs'], ['2h', '3d'], 0, 30),
  30
)
assert.ok(boardOnlyTwoPair.every((action) => action.type === 'check'), '公共牌自带两对时，底牌未改善牌型不应被当作价值下注')

const topPairValue = sampleActions(
  postflopFixture('tag', 'flop', ['Kh', '7d', '2c'], ['Ks', 'Qd'], 0, 24),
  200
)
const valueBetCount = topPairValue.filter((action) => action.type === 'bet').length
assert.ok(valueBetCount >= 80 && valueBetCount <= 180, `顶对好踢脚应混合价值下注，当前样本为 ${valueBetCount}/200`)

console.log(`AI 决策测试通过：覆盖 ${profileIds.length} 类画像、CO 口袋对子开池、大开池响应、挤压尺度、价值牌、空气牌、组合听牌和公共牌误判。`)
