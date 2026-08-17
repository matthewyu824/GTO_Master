const POSITION_RFI_ADJUSTMENT = {
  UTG: -5,
  HJ: 0,
  CO: 8,
  BTN: 22,
  SB: 15,
  BB: 0
}

const POSITION_DEFEND_MULTIPLIER = {
  UTG: 0.55,
  HJ: 0.65,
  CO: 0.8,
  BTN: 0.95,
  SB: 0.95,
  BB: 1.35
}

const OPENER_DEFEND_ADJUSTMENT = {
  UTG: -7,
  HJ: -3,
  CO: 2,
  BTN: 6,
  SB: 4,
  BB: 0
}

const PROFILE_RFI_CALIBRATION = {
  nit: 5,
  tag: 8,
  lag: 12,
  'calling-station': 11,
  balanced: 12
}

// 牌力分数与 1,326 个翻前组合的大致累计百分位。决策使用“范围百分比”而不是
// 一组互不相关的固定分数，才能让画像上的 VPIP / PFR / 3-bet 真正反映到牌桌上。
const RANGE_SCORE_ANCHORS = [
  [2, 86.6], [4, 82], [6, 77.4], [8, 74.8], [10, 70.4], [12, 69.4],
  [15, 65], [18, 62.2], [20, 60.6], [22, 58.6], [25, 55.8], [28, 54.2],
  [30, 52.6], [32, 51.2], [35, 50.6], [38, 49.4], [40, 48], [42, 47],
  [45, 45.6], [48, 44.2], [50, 43.8], [52, 42.6], [55, 41], [58, 40],
  [60, 39], [65, 37], [70, 34.2], [75, 32.2], [80, 28.8]
]

const PROFILE_STYLES = {
  nit: {
    aggression: 0.3,
    bluff: 0.05,
    semiBluff: 0.18,
    float: 0.03,
    callBias: -0.08,
    valueRaise: 0.5,
    continuationBet: 0.28
  },
  tag: {
    aggression: 0.72,
    bluff: 0.24,
    semiBluff: 0.46,
    float: 0.14,
    callBias: 0,
    valueRaise: 0.68,
    continuationBet: 0.58
  },
  lag: {
    aggression: 0.9,
    bluff: 0.43,
    semiBluff: 0.68,
    float: 0.38,
    callBias: 0.04,
    valueRaise: 0.76,
    continuationBet: 0.76
  },
  'calling-station': {
    aggression: 0.22,
    bluff: 0.03,
    semiBluff: 0.12,
    float: 0.36,
    callBias: 0.16,
    valueRaise: 0.34,
    continuationBet: 0.2
  },
  balanced: {
    aggression: 0.6,
    bluff: 0.27,
    semiBluff: 0.48,
    float: 0.2,
    callBias: 0,
    valueRaise: 0.62,
    continuationBet: 0.55
  }
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value))
}

function rankValue(card) {
  const ranks = '23456789TJQKA'
  return ranks.indexOf(card.charAt(0)) + 2
}

function canonicalHand(cards) {
  if (!cards || cards.length !== 2) return ''
  const first = rankValue(cards[0])
  const second = rankValue(cards[1])
  const highCard = first >= second ? cards[0] : cards[1]
  const lowCard = first >= second ? cards[1] : cards[0]
  if (first === second) return `${highCard.charAt(0)}${lowCard.charAt(0)}`
  return `${highCard.charAt(0)}${lowCard.charAt(0)}${cards[0].charAt(1) === cards[1].charAt(1) ? 's' : 'o'}`
}

function preflopQuality(cards) {
  if (!cards || cards.length !== 2) return 0
  const first = rankValue(cards[0])
  const second = rankValue(cards[1])
  const high = Math.max(first, second)
  const low = Math.min(first, second)
  if (first === second) {
    // 口袋对子即使点数不高，也具有稳定的摊牌价值和击中暗三条的隐含赔率；
    // 不能沿用两张散牌的高牌评分，否则 CO/BTN 会系统性漏开中小对子。
    const pairScores = { 2: 48, 3: 51, 4: 54, 5: 57, 6: 61, 7: 65, 8: 69, 9: 74, 10: 80, 11: 86, 12: 92, 13: 97, 14: 100 }
    return pairScores[first]
  }

  const suited = cards[0].charAt(1) === cards[1].charAt(1)
  const gap = high - low
  let score = (high - 2) * 4 + (low - 2) * 1.6
  if (suited) score += 6
  if (gap === 1) score += 7
  else if (gap === 2) score += 4
  else if (gap === 3) score += 1
  else if (gap >= 5) score -= 3
  if (high === 14) score += 6
  if (high >= 11 && low >= 10) score += 8
  if (suited && gap <= 2 && high <= 10) score += 9
  return clamp(Math.round(score * 10) / 10, 0, 100)
}

function styleFor(player) {
  const profileId = player && player.profile ? player.profile.id : 'balanced'
  return PROFILE_STYLES[profileId] || PROFILE_STYLES.balanced
}

function roll(probability, random) {
  return random() < clamp(probability, 0, 1)
}

function tendenciesFor(player) {
  if (player && player.profile && player.profile.tendencies) return player.profile.tendencies
  return { vpip: 28, pfr: 23, threeBet: 10 }
}

function thresholdForRange(rangePercent) {
  const target = clamp(Number(rangePercent) || 0, 0, 100)
  if (target <= RANGE_SCORE_ANCHORS[0][0]) return 101
  for (let index = 1; index < RANGE_SCORE_ANCHORS.length; index += 1) {
    const previous = RANGE_SCORE_ANCHORS[index - 1]
    const current = RANGE_SCORE_ANCHORS[index]
    if (target > current[0]) continue
    const progress = (target - previous[0]) / (current[0] - previous[0])
    return previous[1] + (current[1] - previous[1]) * progress
  }
  const last = RANGE_SCORE_ANCHORS[RANGE_SCORE_ANCHORS.length - 1]
  return Math.max(0, last[1] - (target - last[0]) * 0.7)
}

function entersRange(quality, rangePercent, random, mixWidth) {
  const threshold = thresholdForRange(rangePercent)
  const width = typeof mixWidth === 'number' ? mixWidth : 1.2
  if (quality >= threshold + width) return true
  if (quality < threshold - width) return false
  return roll((quality - threshold + width) / (width * 2), random)
}

function rfiRangePercent(player) {
  const tendencies = tendenciesFor(player)
  const profileId = player && player.profile ? player.profile.id : 'balanced'
  const calibration = PROFILE_RFI_CALIBRATION[profileId] || 0
  return clamp(tendencies.pfr + calibration + (POSITION_RFI_ADJUSTMENT[player.position] || 0), 4, 78)
}

function limpRangePercent(player) {
  if (!player.profile || player.profile.id !== 'calling-station') return 0
  const tendencies = tendenciesFor(player)
  const positionalMultiplier = { UTG: 0.7, HJ: 0.85, CO: 1, BTN: 1.25, SB: 1.15 }[player.position] || 0.8
  return clamp(rfiRangePercent(player) + (tendencies.vpip - tendencies.pfr) * positionalMultiplier, 12, 78)
}

function openSizeRangePenalty(openSize) {
  if (openSize <= 2.5) return 0
  return clamp((openSize - 2.5) * 4.5, 0, 28)
}

function defendRangePercent(state, player, aggressor, callers) {
  const tendencies = tendenciesFor(player)
  const positionMultiplier = POSITION_DEFEND_MULTIPLIER[player.position] || 0.7
  const openerAdjustment = OPENER_DEFEND_ADJUSTMENT[aggressor ? aggressor.position : 'UTG'] || 0
  const pricePenalty = openSizeRangePenalty(state.currentBet)
  const multiwayPrice = Math.min(5, callers * 2)
  return clamp(tendencies.vpip * positionMultiplier + openerAdjustment - pricePenalty + multiwayPrice, 5, 68)
}

function threeBetRangePercent(player, aggressor) {
  const tendencies = tendenciesFor(player)
  const openerMultiplier = { UTG: 0.68, HJ: 0.84, CO: 1, BTN: 1.25, SB: 1.15 }[aggressor ? aggressor.position : 'UTG'] || 0.8
  const blindMultiplier = player.position === 'SB' || player.position === 'BB' ? 1.08 : 1
  return clamp(tendencies.threeBet * openerMultiplier * blindMultiplier, 2, 22)
}

function currentStreetActions(state, playerId) {
  return state.actionLog.filter((item) => item.playerId === playerId && item.street === state.street && item.actionType !== 'blind')
}

function preflopActions(state) {
  return state.actionLog.filter((item) => item.street === 'preflop' && item.actionType !== 'blind' && item.actionType !== 'street')
}

function preflopRaises(state) {
  return preflopActions(state).filter((item) => item.actionType === 'raise' || item.actionType === 'bet')
}

function callersAfterLastRaise(state) {
  const actions = preflopActions(state)
  let lastRaiseIndex = -1
  actions.forEach((action, index) => {
    if (action.actionType === 'raise' || action.actionType === 'bet') lastRaiseIndex = index
  })
  if (lastRaiseIndex < 0) return actions.filter((action) => action.actionType === 'call').length
  return actions.slice(lastRaiseIndex + 1).filter((action) => action.actionType === 'call').length
}

function lastAggressor(state, street) {
  for (let index = state.actionLog.length - 1; index >= 0; index -= 1) {
    const action = state.actionLog[index]
    if (street && action.street !== street) continue
    if (action.actionType === 'bet' || action.actionType === 'raise') {
      return state.players.find((player) => player.id === action.playerId) || null
    }
  }
  return null
}

function isInPosition(player, opponent) {
  if (!player || !opponent) return false
  const order = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN']
  return order.indexOf(player.position) > order.indexOf(opponent.position)
}

function isSuitedConnector(cards) {
  return cards[0].charAt(1) === cards[1].charAt(1) && Math.abs(rankValue(cards[0]) - rankValue(cards[1])) <= 2
}

function isWheelAce(cards) {
  const ranks = cards.map(rankValue)
  return cards[0].charAt(1) === cards[1].charAt(1) && ranks.indexOf(14) >= 0 && Math.min.apply(null, ranks) <= 5
}

function isBroadway(cards) {
  return cards.every((card) => rankValue(card) >= 10)
}

function isSensibleThreeBetBluff(cards) {
  const quality = preflopQuality(cards)
  return isWheelAce(cards) || (isSuitedConnector(cards) && quality >= 48) || (cards[0].charAt(1) === cards[1].charAt(1) && isBroadway(cards))
}

function closestAggressive(actions, target, allowAllIn) {
  const aggressive = actions.filter((action) => action.type === 'bet' || action.type === 'raise')
  const standard = aggressive.filter((action) => !action.isAllIn)
  const pool = standard.length ? standard : (allowAllIn ? aggressive : [])
  if (!pool.length) return null
  return pool.slice().sort((first, second) => Math.abs((first.targetBet || 0) - target) - Math.abs((second.targetBet || 0) - target))[0]
}

function preflopRaiseAction(state, player, actions, context) {
  const allIn = actions.find((action) => action.isAllIn)
  if (!context.raises.length) {
    const target = context.limpers > 0 ? 4 + context.limpers : (player.profile && player.profile.id === 'lag' ? 2.2 : 2.5)
    return closestAggressive(actions, target, false) || (context.premium ? allIn : null)
  }
  if (context.raises.length === 1) {
    const multiplier = context.inPosition ? 3 : 4
    const target = state.currentBet * (multiplier + context.callers)
    return closestAggressive(actions, target, false) || (context.premium ? allIn : null)
  }
  const target = state.currentBet * (context.inPosition ? 2.2 : 2.4)
  const selected = closestAggressive(actions, target, false)
  if (selected) return selected
  return context.premium ? allIn : null
}

function decidePreflop(state, player, actions, random) {
  const style = styleFor(player)
  const quality = preflopQuality(player.holeCards)
  const raises = preflopRaises(state)
  const calls = preflopActions(state).filter((item) => item.actionType === 'call')
  const aggressor = raises.length ? state.players.find((item) => item.id === raises[raises.length - 1].playerId) : null
  const inPosition = aggressor ? isInPosition(player, aggressor) : false
  const callers = callersAfterLastRaise(state)
  const callAction = actions.find((action) => action.type === 'call')
  const checkAction = actions.find((action) => action.type === 'check')
  const foldAction = actions.find((action) => action.type === 'fold')
  const handId = canonicalHand(player.holeCards)
  const premium = ['AA', 'KK', 'QQ', 'AKs', 'AKo'].indexOf(handId) >= 0
  const context = { raises, limpers: raises.length ? 0 : calls.length, callers, inPosition, premium }
  const raiseAction = preflopRaiseAction(state, player, actions, context)

  if (!raises.length) {
    const openRange = rfiRangePercent(player)
    const limpRange = limpRangePercent(player)
    const opensHand = premium || entersRange(quality, openRange, random)
    if (checkAction && state.currentBet <= player.streetBet) {
      if (opensHand && raiseAction) return raiseAction
      return checkAction
    }
    if (opensHand) {
      return raiseAction || callAction || foldAction
    }
    if (callAction && limpRange > openRange && entersRange(quality, limpRange, random, 1.5)) return callAction
    const overlimpRange = clamp(openRange + (player.profile && player.profile.id === 'calling-station' ? 18 : 5), 8, 70)
    const playableOverlimp = calls.length && callAction && (isSuitedConnector(player.holeCards) || handId.length === 2) && entersRange(quality, overlimpRange, random)
    if (playableOverlimp && roll(player.profile && player.profile.id === 'calling-station' ? 0.82 : 0.24, random)) return callAction
    return foldAction || checkAction || callAction
  }

  if (raises.length >= 2) {
    const reraisedRange = player.profile && player.profile.id === 'lag' ? 10 : (player.profile && player.profile.id === 'nit' ? 4 : 7)
    const adjustedRange = clamp(reraisedRange - openSizeRangePenalty(state.currentBet) * 0.2, 2, 12)
    if (premium || entersRange(quality, adjustedRange, random, 0.8)) {
      if (raiseAction && (premium || roll(style.aggression * 0.42, random))) return raiseAction
      return callAction || raiseAction || foldAction
    }
    return foldAction || callAction
  }

  const defendRange = defendRangePercent(state, player, aggressor, callers)
  const threeBetRange = threeBetRangePercent(player, aggressor)
  const canThreeBet = state.currentBet <= 3.5 || premium
  const linearThreeBet = premium || entersRange(quality, threeBetRange, random, 0.9)
  const polarBluff = isSensibleThreeBetBluff(player.holeCards)
    && entersRange(quality, defendRange, random)
    && roll(style.bluff * 0.16, random)

  if (raiseAction && canThreeBet && (linearThreeBet || polarBluff)) return raiseAction
  if (entersRange(quality, defendRange, random, 1.5)) return callAction || foldAction
  return foldAction || callAction
}

function boardProfile(board) {
  const ranks = board.map(rankValue)
  const rankCounts = {}
  const suitCounts = {}
  board.forEach((card) => {
    rankCounts[card.charAt(0)] = (rankCounts[card.charAt(0)] || 0) + 1
    suitCounts[card.charAt(1)] = (suitCounts[card.charAt(1)] || 0) + 1
  })
  const unique = Array.from(new Set(ranks)).sort((first, second) => first - second)
  const maxSuit = Math.max.apply(null, Object.keys(suitCounts).map((suit) => suitCounts[suit]))
  const paired = Object.keys(rankCounts).some((rank) => rankCounts[rank] >= 2)
  const connected = unique.length >= 3 && (unique[unique.length - 1] - unique[0] <= 5 || (unique.indexOf(14) >= 0 && unique[1] <= 5))
  return {
    highRank: ranks.length ? Math.max.apply(null, ranks) : 0,
    maxSuit,
    paired,
    connected,
    wet: maxSuit >= 2 || connected,
    monotone: maxSuit >= 3
  }
}

function straightDrawUsesHoleCards(cards, board) {
  const combinedRanks = Array.from(new Set(cards.concat(board).map(rankValue)))
  const boardRanks = Array.from(new Set(board.map(rankValue)))
  const holeRanks = Array.from(new Set(cards.map(rankValue)))
  const windows = []
  for (let high = 14; high >= 6; high -= 1) {
    windows.push([high, high - 1, high - 2, high - 3, high - 4])
  }
  windows.push([5, 4, 3, 2, 14])
  return windows.some((window) => {
    const combinedHits = window.filter((rank) => combinedRanks.indexOf(rank) >= 0).length
    const boardHits = window.filter((rank) => boardRanks.indexOf(rank) >= 0).length
    const holeHits = window.filter((rank) => holeRanks.indexOf(rank) >= 0).length
    return combinedHits === 4 && boardHits < 4 && holeHits > 0
  })
}

function holeContribution(cards, board, evaluation, api) {
  if (!evaluation) return false
  if (board.length === 5 && api.compareVectors) {
    const boardEvaluation = api.evaluateBest(board)
    if (boardEvaluation && api.compareVectors(evaluation.vector, boardEvaluation.vector) === 0) return false
  }
  if (evaluation.category === 0) return false
  const holeRanks = cards.map(rankValue)
  if (evaluation.category === 1) return holeRanks.indexOf(evaluation.vector[1]) >= 0 || holeRanks[0] === holeRanks[1]
  return true
}

function overcardCount(cards, boardProfileValue) {
  return cards.filter((card) => rankValue(card) > boardProfileValue.highRank).length
}

function postflopProfile(player, state, api) {
  const evaluation = api.evaluateBest(player.holeCards.concat(state.board))
  const rawDraws = state.board.length < 5 ? api.analyzeDraws(player.holeCards, state.board) : { flushDraw: false, straightDraw: false, hasDraw: false }
  const draws = {
    flushDraw: rawDraws.flushDraw,
    straightDraw: rawDraws.straightDraw && straightDrawUsesHoleCards(player.holeCards, state.board)
  }
  draws.hasDraw = draws.flushDraw || draws.straightDraw
  const board = boardProfile(state.board)
  const holeRanks = player.holeCards.map(rankValue)
  const pairRank = evaluation.category === 1 ? evaluation.vector[1] : 0
  const boardRanks = state.board.map(rankValue)
  const boardOnlyPair = evaluation.category === 1 && holeRanks.indexOf(pairRank) < 0 && holeRanks[0] !== holeRanks[1]
  const overpair = holeRanks[0] === holeRanks[1] && holeRanks[0] > board.highRank
  const topPair = evaluation.category === 1 && !boardOnlyPair && pairRank === board.highRank
  const middlePair = evaluation.category === 1 && !topPair && !overpair && !boardOnlyPair
  const holeContributes = holeContribution(player.holeCards, state.board, evaluation, api)
  let madeStrength = 0.12 + overcardCount(player.holeCards, board) * 0.05
  if (boardOnlyPair) madeStrength = 0.2
  else if (middlePair) madeStrength = 0.43
  else if (topPair) {
    const kicker = Math.max.apply(null, holeRanks.filter((rank) => rank !== pairRank).concat([0]))
    madeStrength = 0.57 + (kicker >= 11 ? 0.07 : 0)
  } else if (overpair) madeStrength = 0.69
  else if (evaluation.category === 2) madeStrength = 0.77
  else if (evaluation.category === 3) madeStrength = 0.84
  else if (evaluation.category === 4) madeStrength = 0.89
  else if (evaluation.category === 5) madeStrength = 0.92
  else if (evaluation.category === 6) madeStrength = 0.96
  else if (evaluation.category >= 7) madeStrength = 0.995
  if (!holeContributes && state.board.length === 5) {
    madeStrength = evaluation.category === 0 ? madeStrength : clamp(0.2 + evaluation.category * 0.045, 0.2, 0.52)
  }

  let drawStrength = 0
  if (draws.flushDraw) drawStrength += 0.26
  if (draws.straightDraw) drawStrength += 0.21
  if (draws.flushDraw && draws.straightDraw) drawStrength += 0.08
  const twoOvercards = overcardCount(player.holeCards, board) === 2
  if (twoOvercards && state.board.length === 3) drawStrength += 0.08
  const showdownStrength = clamp(madeStrength + drawStrength * (madeStrength < 0.55 ? 0.72 : 0.25), 0, 1)
  return {
    evaluation,
    category: evaluation.category,
    board,
    draws,
    madeStrength,
    drawStrength,
    showdownStrength,
    overpair,
    topPair,
    middlePair,
    boardOnlyPair,
    twoOvercards,
    holeContributes,
    boardRanks
  }
}

function usefulBluffBlocker(player, state, profile) {
  const ranks = player.holeCards.map(rankValue)
  if (ranks.indexOf(14) >= 0 && profile.category === 0) return true
  const suitCounts = {}
  state.board.forEach((card) => { suitCounts[card.charAt(1)] = (suitCounts[card.charAt(1)] || 0) + 1 })
  const heavySuit = Object.keys(suitCounts).find((suit) => suitCounts[suit] >= 3)
  return Boolean(heavySuit && player.holeCards.some((card) => card.charAt(1) === heavySuit && rankValue(card) >= 11))
}

function previousStreet(street) {
  if (street === 'turn') return 'flop'
  if (street === 'river') return 'turn'
  return 'preflop'
}

function actionSizingFraction(state, player, profile) {
  if (state.street === 'river') {
    if (profile.madeStrength >= 0.77 || usefulBluffBlocker(player, state, profile)) return 0.75
    return 0.5
  }
  if (profile.madeStrength >= 0.77) return profile.board.wet ? 0.75 : 0.5
  if (profile.topPair || profile.overpair) return profile.board.wet ? 0.5 : 0.33
  if (profile.draws.hasDraw) return profile.board.wet ? 0.5 : 0.33
  return profile.board.wet ? 0.5 : 0.33
}

function postflopAggressiveAction(state, player, actions, profile, allowAllIn) {
  const callAmount = Math.max(0, state.currentBet - player.streetBet)
  const fraction = actionSizingFraction(state, player, profile)
  const target = state.currentBet === 0
    ? state.pot * fraction
    : state.currentBet + (state.pot + callAmount) * (profile.madeStrength >= 0.84 ? 0.75 : 0.5)
  const allIn = actions.find((action) => action.isAllIn)
  const effectiveStack = player.stack + player.streetBet
  const spr = player.stack / Math.max(1, state.pot)
  if (allowAllIn && allIn && (spr <= 1.25 || target >= effectiveStack * 0.72)) return allIn
  return closestAggressive(actions, target, false)
}

function latestOpponentBet(state, playerId) {
  for (let index = state.actionLog.length - 1; index >= 0; index -= 1) {
    const action = state.actionLog[index]
    if (action.street !== state.street || action.playerId === playerId) continue
    if (action.actionType === 'bet' || action.actionType === 'raise') return action
  }
  return null
}

function decideFacingPostflopBet(state, player, actions, profile, style, random, api) {
  const callAction = actions.find((action) => action.type === 'call')
  const foldAction = actions.find((action) => action.type === 'fold')
  const callAmount = Math.max(0, state.currentBet - player.streetBet)
  const requiredEquity = callAmount / Math.max(1, state.pot + callAmount)
  const opponents = api.activePlayers(state).filter((item) => item.id !== player.id).length
  const multiwayPenalty = Math.max(0, opponents - 1) * 0.055
  const opponentBet = latestOpponentBet(state, player.id)
  const potBeforeBet = opponentBet ? Math.max(1, state.pot - opponentBet.amount) : state.pot
  const betFraction = opponentBet ? opponentBet.amount / potBeforeBet : requiredEquity
  const pressurePenalty = Math.max(0, betFraction - 0.65) * 0.12
  const adjustedStrength = profile.showdownStrength + style.callBias - multiwayPenalty - pressurePenalty
  const strongValue = profile.madeStrength >= 0.77
  const raiseAction = postflopAggressiveAction(state, player, actions, profile, strongValue)

  if (profile.madeStrength >= 0.9) {
    if (raiseAction && roll(0.7 + style.valueRaise * 0.25, random)) return raiseAction
    return callAction || raiseAction || foldAction
  }
  if (strongValue) {
    if (raiseAction && roll(style.valueRaise * (profile.board.wet ? 0.85 : 0.55), random)) return raiseAction
    return callAction || raiseAction || foldAction
  }
  if (profile.overpair || profile.topPair) {
    if (adjustedStrength >= requiredEquity + 0.08) return callAction || foldAction
    if (adjustedStrength >= requiredEquity - 0.02 && roll(0.52 + style.callBias, random)) return callAction || foldAction
    return foldAction || callAction
  }
  if (profile.draws.hasDraw) {
    const comboDraw = profile.draws.flushDraw && profile.draws.straightDraw
    const semiBluff = raiseAction && (comboDraw || adjustedStrength >= requiredEquity + 0.08) && roll(style.semiBluff * (opponents === 1 ? 1 : 0.45), random)
    if (semiBluff) return raiseAction
    if (adjustedStrength >= requiredEquity - 0.035) return callAction || foldAction
    return foldAction || callAction
  }
  if (profile.middlePair && adjustedStrength >= requiredEquity + 0.09 && betFraction <= 0.75) {
    return callAction || foldAction
  }
  const lightContinue = state.street === 'flop'
    && opponents === 1
    && betFraction <= 0.4
    && (profile.twoOvercards || usefulBluffBlocker(player, state, profile))
    && adjustedStrength >= requiredEquity - 0.12
  if (lightContinue && roll(style.float * (isInPosition(player, lastAggressor(state, state.street)) ? 1 : 0.72), random)) {
    return callAction || foldAction
  }
  const bluffRaiseCandidate = state.street === 'river' && opponents === 1 && usefulBluffBlocker(player, state, profile) && betFraction <= 0.75
  if (bluffRaiseCandidate && raiseAction && roll(style.bluff * 0.18, random)) return raiseAction
  return foldAction || callAction
}

function decideCheckedToPostflop(state, player, actions, profile, style, random, api) {
  const checkAction = actions.find((action) => action.type === 'check')
  const opponents = api.activePlayers(state).filter((item) => item.id !== player.id).length
  const headsUp = opponents === 1
  const preflopAggressor = lastAggressor(state, 'preflop')
  const previousAggressor = lastAggressor(state, previousStreet(state.street))
  const hasInitiative = Boolean(preflopAggressor && preflopAggressor.id === player.id)
  const continuedLastStreet = Boolean(previousAggressor && previousAggressor.id === player.id)
  const inPosition = headsUp ? isInPosition(player, api.activePlayers(state).find((item) => item.id !== player.id)) : false
  const valueAction = postflopAggressiveAction(state, player, actions, profile, profile.madeStrength >= 0.84)

  if (profile.madeStrength >= 0.9) {
    if (valueAction && roll(player.profile && player.profile.id === 'calling-station' ? 0.68 : 0.9, random)) return valueAction
    return checkAction || valueAction
  }
  if (profile.madeStrength >= 0.77) {
    if (valueAction && roll(0.68 + style.aggression * 0.24, random)) return valueAction
    return checkAction || valueAction
  }
  if (profile.overpair || profile.topPair) {
    let valueFrequency = profile.board.wet ? 0.72 : 0.58
    if (player.profile && player.profile.id === 'calling-station') valueFrequency -= 0.2
    if (!headsUp) valueFrequency -= 0.16
    if (state.street === 'river' && !profile.topPair && !profile.overpair) valueFrequency -= 0.2
    if (valueAction && roll(valueFrequency, random)) return valueAction
    return checkAction || valueAction
  }
  if (profile.draws.hasDraw) {
    let semiBluffFrequency = style.semiBluff
    if (!headsUp) semiBluffFrequency *= 0.48
    if (!inPosition) semiBluffFrequency *= 0.82
    if (valueAction && roll(semiBluffFrequency, random)) return valueAction
    return checkAction || valueAction
  }

  let bluffFrequency = 0
  if (headsUp && hasInitiative && state.street === 'flop') {
    bluffFrequency = style.continuationBet * (profile.board.wet ? 0.48 : 0.9)
  } else if (headsUp && continuedLastStreet && state.street !== 'flop') {
    bluffFrequency = style.bluff * (usefulBluffBlocker(player, state, profile) ? 0.9 : 0.4)
  } else if (headsUp && inPosition && state.street === 'river' && usefulBluffBlocker(player, state, profile)) {
    bluffFrequency = style.bluff * 0.45
  }
  if (valueAction && roll(bluffFrequency, random)) return valueAction
  return checkAction || actions[0]
}

function decidePostflop(state, player, actions, random, api) {
  const style = styleFor(player)
  const profile = postflopProfile(player, state, api)
  const callAction = actions.find((action) => action.type === 'call')
  if (callAction) return decideFacingPostflopBet(state, player, actions, profile, style, random, api)
  return decideCheckedToPostflop(state, player, actions, profile, style, random, api)
}

function decideOpponentAction(state, playerId, api, randomSource) {
  const player = state.players.find((item) => item.id === playerId)
  const actions = api.getAvailableActions(state, playerId)
  if (!player || !actions.length) return null
  const random = randomSource || Math.random
  if (state.street === 'preflop') return decidePreflop(state, player, actions, random)
  return decidePostflop(state, player, actions, random, api)
}

module.exports = {
  canonicalHand,
  preflopQuality,
  boardProfile,
  decideOpponentAction
}
