const assert = require('node:assert/strict')

const memory = {}
global.wx = {
  getStorageSync(key) {
    return memory[key]
  },
  setStorageSync(key, value) {
    memory[key] = JSON.parse(JSON.stringify(value))
  }
}

const strategy = require('../utils/strategy')
const battle = require('../utils/battle')
const storage = require('../utils/storage')

const spots = strategy.getAllSpots()
assert.equal(spots.length, 4, '应加载 4 个演示 Spot')
assert.equal(strategy.getGlossaryCategories().length, 6, '应加载 6 个新手术语分类')
assert.equal(strategy.getGlossaryTerms().length, 47, '应加载 47 个新手术语')

spots.forEach((spot) => {
  const matrix = strategy.buildMatrix(spot)
  assert.equal(matrix.length, 13, `${spot.id} 应有 13 行`)
  assert.ok(matrix.every((row) => row.cells.length === 13), `${spot.id} 每行应有 13 格`)
  assert.equal(new Set(matrix.flatMap((row) => row.cells.map((cell) => cell.handId))).size, 169, `${spot.id} 应有 169 个唯一手牌格`)
  Object.keys(spot.hands).forEach((handId) => {
    const hand = strategy.describeHand(spot, handId)
    assert.equal(hand.frequencyRows.reduce((sum, action) => sum + action.frequency, 0), 100)
  })
})

const btn = strategy.getSpot('cash6-btn-rfi')
assert.equal(strategy.evaluateChoice(btn, 'A5s', 'raise').resultType, 'correct')
assert.equal(strategy.evaluateChoice(btn, 'A5s', 'fold').resultType, 'acceptable')
assert.equal(strategy.evaluateChoice(btn, 'AA', 'fold').resultType, 'wrong')

const lineup = battle.createLineup()
assert.equal(strategy.getOpponentTypes().length, 5, '应加载 5 种对手类型')
assert.equal(lineup.length, 5, '一桌应生成 5 名模拟对手')
assert.equal(new Set(lineup.map((player) => player.profile.id)).size, 5, '首版牌桌应覆盖 5 种不同类型')
const battleQuestion = battle.pickQuestionForLineup(lineup, '')
assert.ok(battleQuestion && battleQuestion.hand, '应根据当前对手阵容抽取一个可查手册的题目')
spots.forEach((spot) => {
  const handId = Object.keys(spot.hands)[0]
  const question = { spot, handId }
  const round = battle.createRound(question, lineup, 1)
  assert.equal(round.players.length, 6, `${spot.id} 应生成 6 个座位`)
  assert.equal(round.players.filter((player) => player.isHero).length, 1, `${spot.id} 应只有一个 Hero`)
  assert.equal(round.players.find((player) => player.isHero).position, spot.heroPosition)
  assert.equal(new Set(round.players.map((player) => player.slotClass)).size, 6, `${spot.id} 座位位置应唯一`)
  assert.ok(round.preActions.length > 0, `${spot.id} 应包含到 Hero 前的行动序列`)
  assert.ok(round.opponentInsight, `${spot.id} 应提供对手观察提示`)
})

storage.ensureInitialized()
storage.recordTraining({
  spotId: 'cash6-btn-rfi',
  handId: 'AA',
  selectedActionId: 'fold',
  selectedActionLabel: '弃牌',
  selectedFrequency: 0,
  resultType: 'wrong',
  dominantActionId: 'raise'
})
assert.equal(storage.getStats().total, 1)
assert.equal(storage.getStats().mistakeCount, 1)

assert.equal(storage.toggleFavorite('cash6-btn-rfi', 'A5s'), true)
assert.equal(storage.isFavorite('cash6-btn-rfi', 'A5s'), true)
assert.equal(storage.saveNote('cash6-btn-rfi', 'A5s', '  测试笔记  '), '测试笔记')
assert.equal(storage.getNote('cash6-btn-rfi', 'A5s'), '测试笔记')

storage.recordBattle({
  spotId: 'cash6-btn-rfi',
  handId: 'A5s',
  selectedActionId: 'raise',
  resultType: 'correct',
  manualViewed: true
})
assert.deepEqual(storage.getBattleStats(), {
  total: 1,
  handCount: 0,
  netBb: 0,
  graded: 1,
  correct: 1,
  acceptable: 0,
  wrong: 0,
  score: 100
})
storage.recordBattleHand({ handNumber: 1, heroDelta: 4.5, resultType: 'showdown', heroWon: true })
assert.equal(storage.getBattleStats().handCount, 1)
assert.equal(storage.getBattleStats().netBb, 4.5)

for (let index = 0; index < 3; index += 1) {
  storage.recordBattle({
    spotId: 'cash6-btn-rfi',
    handId: 'AA',
    selectedActionId: 'fold',
    resultType: 'wrong',
    manualViewed: true,
    conceptId: 'preflop-cash6-btn-rfi',
    conceptLabel: 'BTN RFI'
  })
}
const learningInsight = storage.getBattleLearningInsight('preflop-cash6-btn-rfi')
assert.ok(learningInsight && learningInsight.tone === 'warning', '重复错误应生成个性化薄弱节点提示')

storage.removeMistake('cash6-btn-rfi', 'AA')
assert.equal(storage.getStats().mistakeCount, 0)
storage.resetAll()
assert.deepEqual(storage.getStats(), {
  total: 0,
  correct: 0,
  acceptable: 0,
  wrong: 0,
  score: 0,
  mistakeCount: 0,
  favoriteCount: 0,
  noteCount: 0
})
assert.deepEqual(storage.getBattleStats(), {
  total: 0,
  handCount: 0,
  netBb: 0,
  graded: 0,
  correct: 0,
  acceptable: 0,
  wrong: 0,
  score: 0
})

console.log('核心逻辑测试通过：矩阵、三档判定、模拟牌桌、5 类对手、实战记录、薄弱点提示、错题、收藏和笔记均按预期工作。')
