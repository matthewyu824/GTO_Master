const assert = require('node:assert/strict')

const strategy = require('../utils/strategy')
const engine = require('../utils/poker-engine')

function percentage(value, total) {
  return total ? (value / total) * 100 : 0
}

function inBand(value, minimum, maximum, label) {
  assert.ok(value >= minimum && value <= maximum, `${label} 应位于 ${minimum}%–${maximum}%，当前为 ${value.toFixed(1)}%`)
}

let seed = 20260817
const originalRandom = Math.random
Math.random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}

const lineup = strategy.getOpponentTypes().map((profile, index) => ({
  id: `frequency-${profile.id}`,
  name: profile.code,
  avatar: String(index + 1),
  profile,
  stackBb: 100
}))

let table = engine.createTable(lineup)
const stats = {}
let flopHands = 0
const handCount = 7000

function row(code) {
  if (!stats[code]) {
    stats[code] = {
      hands: 0,
      vpip: 0,
      pfr: 0,
      threeBetOpportunities: 0,
      threeBets: 0,
      postflopActions: 0,
      postflopAggression: 0
    }
  }
  return stats[code]
}

try {
  for (let handNumber = 1; handNumber <= handCount; handNumber += 1) {
    let state = engine.startHand(table, handNumber)

    while (state.status === 'playing') {
      const actor = engine.nextActor(state)
      const code = actor.profile ? actor.profile.code : 'HERO-REG'
      const current = row(code)
      const available = engine.getAvailableActions(state, actor.id)
      const preflopActions = state.actionLog.filter((item) => item.street === 'preflop' && item.actionType !== 'blind' && item.actionType !== 'street')
      const raisesBefore = preflopActions.filter((item) => item.actionType === 'raise' || item.actionType === 'bet').length
      const action = engine.decideOpponentAction(state, actor.id)

      if (state.street === 'preflop' && raisesBefore === 1 && available.some((item) => item.type === 'raise')) {
        current.threeBetOpportunities += 1
        if (action.type === 'raise') current.threeBets += 1
      }
      if (state.street !== 'preflop') {
        current.postflopActions += 1
        if (action.type === 'bet' || action.type === 'raise') current.postflopAggression += 1
      }
      state = engine.applyAction(state, actor.id, action)
    }

    if (state.board.length >= 3) flopHands += 1
    state.players.forEach((player) => {
      if (!player.profile) return
      const current = row(player.profile.code)
      const actions = state.actionLog.filter((item) => item.playerId === player.id && item.street === 'preflop' && item.actionType !== 'blind')
      current.hands += 1
      if (actions.some((item) => item.actionType === 'call' || item.actionType === 'raise' || item.actionType === 'bet')) current.vpip += 1
      if (actions.some((item) => item.actionType === 'raise' || item.actionType === 'bet')) current.pfr += 1
    })
    table = engine.tableFromState(state)
  }
} finally {
  Math.random = originalRandom
}

const observed = {}
Object.keys(stats).forEach((code) => {
  const current = stats[code]
  observed[code] = {
    vpip: percentage(current.vpip, current.hands),
    pfr: percentage(current.pfr, current.hands),
    threeBet: percentage(current.threeBets, current.threeBetOpportunities),
    aggression: percentage(current.postflopAggression, current.postflopActions)
  }
})

inBand(percentage(flopHands, handCount), 38, 53, '整桌看翻牌率')
inBand(observed.NIT.vpip, 11, 20, 'NIT VPIP')
inBand(observed.NIT.pfr, 7, 15, 'NIT PFR')
inBand(observed.TAG.vpip, 19, 31, 'TAG VPIP')
inBand(observed.TAG.pfr, 15, 26, 'TAG PFR')
inBand(observed.LAG.vpip, 36, 50, 'LAG VPIP')
inBand(observed.LAG.pfr, 26, 39, 'LAG PFR')
inBand(observed.CS.vpip, 38, 53, 'CS VPIP')
inBand(observed.CS.pfr, 9, 19, 'CS PFR')
inBand(observed.REG.vpip, 23, 36, 'REG VPIP')
inBand(observed.REG.pfr, 16, 28, 'REG PFR')

inBand(observed.NIT.threeBet, 2, 7, 'NIT 3-bet')
inBand(observed.TAG.threeBet, 5, 12, 'TAG 3-bet')
inBand(observed.LAG.threeBet, 10, 20, 'LAG 3-bet')
inBand(observed.CS.threeBet, 2, 8, 'CS 3-bet')
inBand(observed.REG.threeBet, 6, 14, 'REG 3-bet')

assert.ok(observed.LAG.vpip > observed.TAG.vpip + 10, 'LAG 应显著比 TAG 更宽')
assert.ok(observed.CS.vpip - observed.CS.pfr > 20, 'CS 应以大量跟注/limp 而非频繁加注构成宽范围')
assert.ok(observed.LAG.aggression > observed.CS.aggression + 8, 'LAG 翻后主动频率应显著高于 CS')

console.log(`AI 频率校准测试通过：翻牌率 ${percentage(flopHands, handCount).toFixed(1)}%，LAG ${observed.LAG.vpip.toFixed(1)}/${observed.LAG.pfr.toFixed(1)}，CS ${observed.CS.vpip.toFixed(1)}/${observed.CS.pfr.toFixed(1)}，REG ${observed.REG.vpip.toFixed(1)}/${observed.REG.pfr.toFixed(1)}。`)
