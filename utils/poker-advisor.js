const engine = require('./poker-engine')

const POSITION_OPEN_THRESHOLD = {
  UTG: 0.64,
  HJ: 0.59,
  CO: 0.54,
  BTN: 0.48,
  SB: 0.56,
  BB: 0.6
}

function roundOne(value) {
  return Math.round(Number(value || 0) * 10) / 10
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value))
}

function hashText(text) {
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function seededRandom(seedText) {
  let seed = hashText(seedText)
  return function random() {
    seed += 0x6D2B79F5
    let value = seed
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

function visibleDeck(state) {
  const hero = engine.heroPlayer(state)
  const visible = new Set((hero ? hero.holeCards : []).concat(state.board || []))
  return engine.createDeck().filter((card) => !visible.has(card))
}

function comboPairs(cards) {
  const result = []
  for (let first = 0; first < cards.length - 1; first += 1) {
    for (let second = first + 1; second < cards.length; second += 1) {
      result.push([cards[first], cards[second]])
    }
  }
  return result
}

function smoothStep(value, threshold, width) {
  return clamp((value - threshold + width) / (width * 2), 0, 1)
}

function playerActions(state, playerId, street) {
  return state.actionLog.filter((item) => item.playerId === playerId && (!street || item.street === street) && item.actionType !== 'blind')
}

function madeScore(cards, board) {
  if (!board || board.length < 3) {
    return { score: engine.handStrengthPreflop(cards), category: -1, name: '翻前组合', draws: { flushDraw: false, straightDraw: false, hasDraw: false } }
  }
  const evaluation = engine.evaluateBest(cards.concat(board))
  const draws = board.length < 5 ? engine.analyzeDraws(cards, board) : { flushDraw: false, straightDraw: false, hasDraw: false }
  let score = 0.14
  if (evaluation.category === 1) {
    const boardHigh = Math.max.apply(null, board.map((card) => engine.RANKS.indexOf(card.charAt(0)) + 2))
    const pairRank = evaluation.vector[1]
    score = pairRank >= boardHigh ? 0.58 : 0.46
  } else if (evaluation.category === 2) score = 0.72
  else if (evaluation.category === 3) score = 0.8
  else if (evaluation.category === 4) score = 0.86
  else if (evaluation.category === 5) score = 0.9
  else if (evaluation.category === 6) score = 0.95
  else if (evaluation.category >= 7) score = 0.99
  if (draws.hasDraw && score < 0.7) score += draws.flushDraw && draws.straightDraw ? 0.24 : 0.16
  return { score: clamp(score, 0, 1), category: evaluation.category, name: evaluation.name, draws }
}

function latestAggressiveAction(state, playerId, currentStreetOnly) {
  for (let index = state.actionLog.length - 1; index >= 0; index -= 1) {
    const action = state.actionLog[index]
    if (action.playerId !== playerId) continue
    if (currentStreetOnly && action.street !== state.street) continue
    if (action.actionType === 'bet' || action.actionType === 'raise') return action
  }
  return null
}

function candidateWeight(state, player, cards) {
  const profile = player.profile || { looseness: 50, aggression: 50 }
  const looseness = Number(profile.looseness || 50) / 100
  const aggression = Number(profile.aggression || 50) / 100
  const preflopScore = engine.handStrengthPreflop(cards)
  const openThreshold = (POSITION_OPEN_THRESHOLD[player.position] || 0.58) - (looseness - 0.5) * 0.22
  const preflopActions = playerActions(state, player.id, 'preflop')
  const preflopRaises = preflopActions.filter((item) => item.actionType === 'raise' || item.actionType === 'bet').length
  const preflopCalls = preflopActions.filter((item) => item.actionType === 'call').length
  let weight = 0.16 + looseness * 0.18

  if (preflopRaises) {
    const valuePart = smoothStep(preflopScore, openThreshold + (preflopRaises - 1) * 0.11, 0.2)
    const lightPart = Math.max(0, aggression - 0.48) * smoothStep(preflopScore, openThreshold - 0.18, 0.18)
    weight *= 0.05 + valuePart * 1.4 + lightPart * 0.42
  } else if (preflopCalls) {
    const playable = smoothStep(preflopScore, openThreshold - 0.2, 0.25)
    const trap = smoothStep(preflopScore, 0.78, 0.12) * 0.28
    weight *= 0.06 + playable * (0.75 + looseness * 0.45) + trap
  } else if (state.street !== 'preflop') {
    weight *= 0.16 + smoothStep(preflopScore, openThreshold - 0.22, 0.3)
  }

  const post = madeScore(cards, state.board)
  if (state.street !== 'preflop') {
    const streetActions = playerActions(state, player.id, state.street)
    streetActions.forEach((action) => {
      if (action.actionType === 'bet' || action.actionType === 'raise') {
        const valuePart = smoothStep(post.score, 0.54, 0.32)
        const semiBluffPart = post.draws.hasDraw ? 0.5 + aggression * 0.55 : 0
        const pureBluffPart = post.category === 0 ? Math.max(0, aggression - 0.42) * 0.42 : 0
        weight *= 0.05 + valuePart * 1.35 + semiBluffPart + pureBluffPart
      } else if (action.actionType === 'call') {
        const continuePart = smoothStep(post.score, 0.35, 0.3)
        weight *= 0.08 + continuePart + (post.draws.hasDraw ? 0.5 : 0)
      } else if (action.actionType === 'check') {
        weight *= 0.75 + (1 - post.score) * 0.28
      }
    })
  }
  return {
    cards,
    weight: Math.max(0.0001, weight),
    preflopScore,
    made: post
  }
}

function buildRange(state, player, deck) {
  const entries = comboPairs(deck).map((cards) => candidateWeight(state, player, cards))
  let cumulative = 0
  entries.forEach((entry) => {
    cumulative += entry.weight
    entry.cumulative = cumulative
  })
  return { entries, total: cumulative }
}

function hasDeadCard(entry, deadCards) {
  return deadCards.has(entry.cards[0]) || deadCards.has(entry.cards[1])
}

function sampleRange(range, random, deadCards) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const target = random() * range.total
    let low = 0
    let high = range.entries.length - 1
    while (low < high) {
      const middle = Math.floor((low + high) / 2)
      if (range.entries[middle].cumulative < target) low = middle + 1
      else high = middle
    }
    const entry = range.entries[low]
    if (!hasDeadCard(entry, deadCards)) return entry
  }
  return range.entries.find((entry) => !hasDeadCard(entry, deadCards)) || null
}

function sampleRunout(deck, deadCards, count, random) {
  const available = deck.filter((card) => !deadCards.has(card))
  const selected = []
  for (let index = 0; index < count && available.length; index += 1) {
    const target = Math.floor(random() * available.length)
    selected.push(available[target])
    available[target] = available[available.length - 1]
    available.pop()
  }
  return selected
}

function confidenceForEquity(state, opponentCount, sampleCount) {
  if (sampleCount < 300) return '较低'
  if (opponentCount === 1 && state.board.length >= 4) return '中等'
  if (opponentCount <= 2 && state.board.length >= 3) return '中等'
  return '较低'
}

function estimateEquity(state, options) {
  const hero = engine.heroPlayer(state)
  const opponents = engine.activePlayers(state).filter((player) => !player.isHero)
  if (!hero || !opponents.length) {
    return {
      equityPct: 100,
      winPct: 100,
      tiePct: 0,
      lowPct: 100,
      highPct: 100,
      sampleCount: 0,
      opponentCount: 0,
      confidence: '高',
      rangeLabel: '已无仍在牌局中的对手'
    }
  }

  const deck = visibleDeck(state)
  const ranges = opponents.map((player) => ({ player, range: buildRange(state, player, deck) }))
  const sampleCount = options && options.sampleCount
    ? options.sampleCount
    : (opponents.length === 1 ? 850 : 650)
  const seed = `${state.handNumber}|${state.street}|${state.board.join('-')}|${state.actionCounter}|${hero.holeCards.join('-')}|${state.pending.join('-')}`
  const random = seededRandom(seed)
  let equityTotal = 0
  let outrightWins = 0
  let ties = 0
  let completed = 0

  for (let sample = 0; sample < sampleCount; sample += 1) {
    const dead = new Set(hero.holeCards.concat(state.board))
    const sampledOpponents = []
    let valid = true
    ranges.forEach((item) => {
      if (!valid) return
      const picked = sampleRange(item.range, random, dead)
      if (!picked) {
        valid = false
        return
      }
      dead.add(picked.cards[0])
      dead.add(picked.cards[1])
      sampledOpponents.push(picked.cards)
    })
    if (!valid) continue
    const board = state.board.concat(sampleRunout(deck, dead, Math.max(0, 5 - state.board.length), random))
    const heroEvaluation = engine.evaluateBest(hero.holeCards.concat(board))
    const opponentEvaluations = sampledOpponents.map((cards) => engine.evaluateBest(cards.concat(board)))
    let bestVector = heroEvaluation.vector
    opponentEvaluations.forEach((evaluation) => {
      if (engine.compareVectors(evaluation.vector, bestVector) > 0) bestVector = evaluation.vector
    })
    if (engine.compareVectors(heroEvaluation.vector, bestVector) === 0) {
      const tiedOpponents = opponentEvaluations.filter((evaluation) => engine.compareVectors(evaluation.vector, bestVector) === 0).length
      equityTotal += 1 / (tiedOpponents + 1)
      if (tiedOpponents) ties += 1
      else outrightWins += 1
    }
    completed += 1
  }

  const divisor = Math.max(1, completed)
  const equityPct = roundOne((equityTotal / divisor) * 100)
  const winPct = roundOne((outrightWins / divisor) * 100)
  const tiePct = roundOne((ties / divisor) * 100)
  const uncertainty = state.board.length >= 4 && opponents.length === 1 ? 4 : (opponents.length >= 3 ? 8 : 6)
  return {
    equityPct,
    winPct,
    tiePct,
    lowPct: roundOne(clamp(equityPct - uncertainty, 0, 100)),
    highPct: roundOne(clamp(equityPct + uncertainty, 0, 100)),
    sampleCount: completed,
    opponentCount: opponents.length,
    confidence: confidenceForEquity(state, opponents.length, completed),
    rangeLabel: opponents.length === 1
      ? `对 ${opponents[0].position} ${opponents[0].name} 的估计范围`
      : `对 ${opponents.length} 个存活范围的多人底池估算`
  }
}

function missedDraw(cards, board) {
  if (board.length !== 5) return false
  const turnBoard = board.slice(0, 4)
  const turnDraws = engine.analyzeDraws(cards, turnBoard)
  const riverEvaluation = engine.evaluateBest(cards.concat(board))
  return turnDraws.hasDraw && riverEvaluation.category < 4 && riverEvaluation.category <= 1
}

function estimateBluff(state, equityEstimate, requiredEquity) {
  let aggressor = null
  let action = null
  for (let index = state.actionLog.length - 1; index >= 0; index -= 1) {
    const item = state.actionLog[index]
    if (item.street !== state.street || (item.actionType !== 'bet' && item.actionType !== 'raise')) continue
    const player = state.players.find((candidate) => candidate.id === item.playerId)
    if (player && !player.isHero) {
      aggressor = player
      action = item
      break
    }
  }
  if (!aggressor) {
    return {
      available: false,
      title: '当前没有对手主动下注',
      summary: '没有面对下注时，不需要用诈唬占比决定跟注。'
    }
  }

  const deck = visibleDeck(state)
  const range = buildRange(state, aggressor, deck)
  let bluffWeight = 0
  let semiBluffWeight = 0
  let totalWeight = 0
  range.entries.forEach((entry) => {
    totalWeight += entry.weight
    if (state.board.length === 5) {
      if (entry.made.category === 0 || missedDraw(entry.cards, state.board)) bluffWeight += entry.weight
    } else if (entry.made.draws.hasDraw && entry.made.category <= 1) {
      semiBluffWeight += entry.weight
    } else if (entry.made.category === 0) {
      bluffWeight += entry.weight * 0.45
    }
  })
  const rawPct = totalWeight ? ((bluffWeight + semiBluffWeight) / totalWeight) * 100 : 0
  const profileAggression = aggressor.profile ? Number(aggressor.profile.aggression || 50) : 50
  const adjusted = clamp(rawPct + (profileAggression - 50) * 0.08, 2, 62)
  const uncertainty = state.board.length === 5 ? 7 : 11
  const lowPct = Math.round(clamp(adjusted - uncertainty, 0, 100))
  const highPct = Math.round(clamp(adjusted + uncertainty, 0, 100))
  const threshold = Math.round(requiredEquity || 0)
  let interpretation = '当前估计不足以单独支持抓诈唬，需要结合你能击败的薄价值牌。'
  if (highPct < threshold) interpretation = '即使取区间上沿，也低于跟注门槛，范围层面更偏向弃牌。'
  else if (lowPct >= threshold) interpretation = '区间下沿已接近或超过跟注门槛，抓诈唬具备一定依据。'
  else interpretation = '估计区间跨过跟注门槛，这是一个接近临界的决定。'
  return {
    available: true,
    aggressorName: aggressor.name,
    aggressorPosition: aggressor.position,
    profileCode: aggressor.profile ? aggressor.profile.code : '未知',
    actionLabel: action.label,
    lowPct,
    highPct,
    midpointPct: Math.round(adjusted),
    thresholdPct: threshold,
    confidence: state.board.length === 5 && equityEstimate.opponentCount === 1 ? '中等' : '较低',
    kindLabel: state.board.length === 5 ? '纯诈唬候选' : '诈唬与半诈唬候选',
    interpretation,
    sourceNote: '依据可见行动、牌面组合和预设玩家画像估算；未读取对手真实底牌。'
  }
}

function actionTypeForStrategyId(actionId) {
  if (actionId === 'raise' || actionId === 'threeBet' || actionId === 'bet') return 'raise'
  return actionId
}

function findAction(actions, type, preferredFraction, pot) {
  if (type === 'raise') {
    const aggressive = actions.filter((action) => action.type === 'bet' || action.type === 'raise')
    if (!aggressive.length) return null
    const nonAllIn = aggressive.filter((action) => !action.isAllIn)
    const pool = nonAllIn.length ? nonAllIn : aggressive
    if (!preferredFraction || !pot) return pool[Math.floor(pool.length / 2)]
    const target = pot * preferredFraction
    return pool.slice().sort((first, second) => Math.abs((first.targetBet || 0) - target) - Math.abs((second.targetBet || 0) - target))[0]
  }
  return actions.find((action) => action.type === type) || null
}

function labelForType(type) {
  return { fold: '弃牌', call: '跟注', check: '过牌', raise: '加注/下注' }[type] || '当前行动'
}

function exactAdvice(state, exactStrategy, actions, equity) {
  const sorted = exactStrategy.frequencyRows.slice().sort((first, second) => second.frequency - first.frequency)
  const positive = sorted.filter((item) => item.frequency > 0)
  const dominant = positive[0]
  const primaryType = actionTypeForStrategyId(dominant.id)
  const primaryAction = findAction(actions, primaryType, 0, state.pot)
  const secondary = positive[1]
  const avoid = sorted.slice().reverse().find((item) => item.frequency === 0) || sorted[sorted.length - 1]
  return {
    mode: 'exact',
    badge: '示例策略建议',
    title: `首选${dominant.label}`,
    primaryType,
    secondaryType: secondary ? actionTypeForStrategyId(secondary.id) : null,
    primaryLabel: primaryAction ? primaryAction.label : dominant.label,
    secondaryLabel: secondary ? `${secondary.label} ${secondary.frequency}%` : '无主要混频分支',
    avoidLabel: avoid ? `${avoid.label} ${avoid.frequency}%` : '',
    confidence: '高 · 已匹配本地示例节点',
    summary: `${dominant.label}为当前示例策略的最高频行动（${dominant.frequency}%）。`,
    reasons: [exactStrategy.principle, '仍需保留所有非零频率的混合行动。'],
    optionRows: exactStrategy.frequencyRows,
    sourceNote: '频率来自本地原创演示策略包，并非实时 Solver 求解。',
    equity,
    gradeSizing: false,
    primaryTargetBet: primaryAction ? primaryAction.targetBet : null
  }
}

function heuristicAdvice(state, guideContext, actions, equity) {
  const hero = engine.heroPlayer(state)
  const callAmount = Math.max(0, state.currentBet - hero.streetBet)
  const requiredEquity = callAmount > 0 ? Math.round((callAmount / (state.pot + callAmount)) * 100) : 0
  const hand = madeScore(hero.holeCards, state.board)
  const preflopScore = engine.handStrengthPreflop(hero.holeCards)
  const preflopRaises = state.actionLog.filter((item) => item.street === 'preflop' && (item.actionType === 'raise' || item.actionType === 'bet')).length
  const textureTags = guideContext.textureTags || []
  const inPosition = Boolean(guideContext.inPosition)
  let primaryType = 'check'
  let secondaryType = 'raise'
  let avoidType = 'fold'
  let avoidLabelOverride = ''
  let preferredFraction = 0.33
  const reasons = []

  if (state.street === 'preflop') {
    if (preflopRaises === 0) {
      const threshold = POSITION_OPEN_THRESHOLD[hero.position] || 0.58
      if (hero.position === 'BB' && callAmount === 0) {
        primaryType = preflopScore >= threshold ? 'raise' : 'check'
        secondaryType = primaryType === 'raise' ? 'check' : 'raise'
        avoidType = 'fold'
      } else {
        primaryType = preflopScore >= threshold ? 'raise' : 'fold'
        secondaryType = preflopScore >= threshold - 0.06 ? 'raise' : null
        avoidType = primaryType === 'fold' ? 'call' : 'fold'
      }
      reasons.push(`当前位置的示例开池门槛约为 ${Math.round(threshold * 100)} 分，当前牌型强度指数约 ${Math.round(preflopScore * 100)}。`)
      reasons.push('未开池节点优先使用加注或弃牌，避免无计划跛入。')
    } else {
      const continueThreshold = 0.54 + Math.max(0, preflopRaises - 1) * 0.1
      if (preflopScore >= continueThreshold + 0.2) {
        primaryType = 'raise'
        secondaryType = 'call'
        avoidType = 'fold'
      } else if (preflopScore >= continueThreshold) {
        primaryType = 'call'
        secondaryType = 'raise'
        avoidType = 'fold'
      } else {
        primaryType = 'fold'
        secondaryType = 'call'
        avoidType = 'raise'
      }
      reasons.push(`面对 ${preflopRaises} 次主动加注，继续门槛明显高于普通开池。`)
      reasons.push(inPosition ? '位置有利提高边缘牌的权益实现。' : '位置不利使边缘跟注更容易在后续街承压。')
    }
  } else if (callAmount > 0) {
    const margin = equity.equityPct - requiredEquity
    if ((hand.category >= 2 && equity.equityPct >= 48) || (hand.category >= 3 && equity.equityPct >= 38)) {
      primaryType = 'raise'
      secondaryType = 'call'
      avoidType = 'fold'
      preferredFraction = textureTags.indexOf('connected') >= 0 || textureTags.indexOf('two-tone') >= 0 ? 0.75 : 0.5
      reasons.push('当前强成牌拥有继续价值，并可向更差成牌与听牌收费。')
    } else if (margin >= 3) {
      primaryType = 'call'
      secondaryType = hand.draws.hasDraw ? 'raise' : 'fold'
      avoidType = hand.draws.hasDraw ? 'fold' : 'raise'
      reasons.push(`估计权益比直接跟注门槛高约 ${roundOne(margin)} 个百分点。`)
    } else if (margin >= -2) {
      primaryType = inPosition ? 'call' : 'fold'
      secondaryType = inPosition ? 'fold' : 'call'
      avoidType = 'raise'
      reasons.push('估计权益接近直接赔率门槛，属于边界节点。')
    } else {
      primaryType = 'fold'
      secondaryType = 'call'
      avoidType = 'raise'
      reasons.push(`估计权益比直接跟注门槛低约 ${roundOne(Math.abs(margin))} 个百分点。`)
    }
    reasons.push('权益余量仍需扣除位置、反向隐含赔率和身后玩家继续的影响。')
  } else {
    if (hand.category >= 2) {
      primaryType = 'raise'
      secondaryType = 'check'
      avoidType = null
      avoidLabelOverride = '无计划全下'
      preferredFraction = textureTags.indexOf('connected') >= 0 || textureTags.indexOf('two-tone') >= 0 ? 0.75 : 0.5
      reasons.push('强成牌优先规划多街价值，并根据牌面动态选择收费尺度。')
    } else if (hand.category === 1) {
      primaryType = textureTags.indexOf('dry') >= 0 && inPosition ? 'raise' : 'check'
      secondaryType = primaryType === 'raise' ? 'check' : 'raise'
      avoidType = null
      avoidLabelOverride = '过大尺度'
      preferredFraction = 0.33
      reasons.push('一对类牌力处于薄价值与控制底池之间，应避免无计划扩大底池。')
    } else if (hand.draws.hasDraw) {
      primaryType = inPosition ? 'raise' : 'check'
      secondaryType = primaryType === 'raise' ? 'check' : 'raise'
      avoidType = null
      avoidLabelOverride = '无计划全下'
      preferredFraction = 0.5
      reasons.push('听牌可以分配到半诈唬与过牌范围，位置决定权益实现质量。')
    } else {
      primaryType = 'check'
      secondaryType = 'raise'
      avoidType = null
      avoidLabelOverride = '连续大尺度'
      preferredFraction = 0.33
      reasons.push('没有明确价值目标或足够弃牌目标时，过牌比无计划下注更稳健。')
    }
  }

  let primaryAction = findAction(actions, primaryType, preferredFraction, state.pot)
  if (!primaryAction) {
    primaryAction = actions[0] || null
    primaryType = primaryAction ? (primaryAction.type === 'bet' ? 'raise' : primaryAction.type) : primaryType
  }
  const secondaryAction = secondaryType ? findAction(actions, secondaryType, preferredFraction, state.pot) : null
  const avoidAction = avoidType ? findAction(actions, avoidType, preferredFraction, state.pot) : null
  const marginText = callAmount > 0
    ? `当前估计权益 ${equity.equityPct}%，直接跟注门槛约 ${requiredEquity}%。`
    : `当前对存活范围的底池权益估计约 ${equity.equityPct}%。`
  return {
    mode: 'estimate',
    badge: '范围估算建议',
    title: `建议${primaryAction ? primaryAction.label : labelForType(primaryType)}`,
    primaryType,
    secondaryType,
    primaryLabel: primaryAction ? primaryAction.label : labelForType(primaryType),
    secondaryLabel: secondaryAction ? secondaryAction.label : (secondaryType ? labelForType(secondaryType) : '无主要替代'),
    avoidLabel: avoidLabelOverride || (avoidAction ? avoidAction.label : labelForType(avoidType)),
    confidence: state.street === 'preflop' ? '中等 · 规则与范围估算' : (equity.opponentCount === 1 ? '中等 · 规则与范围估算' : '较低 · 多人底池'),
    summary: marginText,
    reasons: reasons.slice(0, 3),
    optionRows: [],
    sourceNote: '建议来自本地范围模型与理论规则，不是 Solver 精确频率。',
    equity,
    requiredEquity,
    gradeSizing: primaryType === 'raise',
    primaryTargetBet: primaryAction ? primaryAction.targetBet : null
  }
}

function buildDecisionSupport(state, guideContext) {
  const hero = engine.heroPlayer(state)
  if (!hero) return null
  const actions = engine.getAvailableActions(state, hero.id)
  const equity = estimateEquity(state)
  const exactStrategy = guideContext.exactStrategy || null
  const advice = exactStrategy
    ? exactAdvice(state, exactStrategy, actions, equity)
    : heuristicAdvice(state, guideContext, actions, equity)
  const callAmount = Math.max(0, state.currentBet - hero.streetBet)
  if (typeof advice.requiredEquity !== 'number') {
    advice.requiredEquity = callAmount > 0 ? Math.round((callAmount / (state.pot + callAmount)) * 100) : 0
  }
  advice.bluff = estimateBluff(state, equity, advice.requiredEquity || guideContext.potOdds || 0)
  advice.equity.marginPct = typeof advice.requiredEquity === 'number'
    ? roundOne(advice.equity.equityPct - advice.requiredEquity)
    : null
  return advice
}

function normalizeActionType(action) {
  return action.type === 'bet' ? 'raise' : action.type
}

function gradeAdvice(advice, action) {
  if (!advice || !action) return { resultType: 'ungraded', label: '未评分' }
  const selectedType = normalizeActionType(action)
  if (selectedType === advice.primaryType) {
    if (advice.gradeSizing && advice.primaryTargetBet && action.targetBet) {
      const ratio = action.targetBet / advice.primaryTargetBet
      if (action.isAllIn && ratio > 1.45) return { resultType: 'wrong', label: '方向相同但尺度过大' }
      if (ratio < 0.68 || ratio > 1.5) return { resultType: 'acceptable', label: '方向正确，尺度需调整' }
    }
    return { resultType: 'correct', label: '符合当前首选建议' }
  }
  if (advice.secondaryType && selectedType === advice.secondaryType) {
    return { resultType: 'acceptable', label: '属于可选分支' }
  }
  return { resultType: 'wrong', label: '偏离当前估算建议' }
}

function buildReviewEntry(guide, action, feedback, grade) {
  const advice = guide.decisionSupport
  const equity = advice ? advice.equity : null
  const bluff = advice ? advice.bluff : null
  return {
    street: guide.street,
    streetLabel: guide.streetLabel,
    nodeTitle: guide.nodeSummary.title,
    boardLabel: guide.boardLabel,
    actionLine: guide.nodeSummary.actionLine,
    selectedActionLabel: action.label,
    recommendedActionLabel: advice ? advice.primaryLabel : '暂无明确建议',
    adviceMode: advice ? advice.mode : 'theory',
    resultType: grade.resultType,
    resultLabel: grade.label,
    symbol: feedback.symbol,
    tone: feedback.tone,
    equityPct: equity ? equity.equityPct : null,
    equityRange: equity ? `${equity.lowPct}%–${equity.highPct}%` : '',
    requiredEquity: advice && typeof advice.requiredEquity === 'number' ? advice.requiredEquity : null,
    bluffRange: bluff && bluff.available ? `${bluff.lowPct}%–${bluff.highPct}%` : '',
    confidence: advice ? advice.confidence : '较低',
    comment: grade.resultType === 'correct'
      ? `行动与当前${advice && advice.mode === 'exact' ? '示例策略' : '范围估算'}首选一致。`
      : (grade.resultType === 'acceptable'
          ? '这是可解释的替代分支，关键是保持后续计划。'
          : `当前更推荐“${advice ? advice.primaryLabel : '其他行动'}”；需要复盘权益、赔率和行动目的。`),
    solves: feedback.solves,
    risk: feedback.risk,
    nextPlan: feedback.nextPlan
  }
}

function buildHandReview(decisions, result, heroDelta) {
  const entries = (decisions || []).slice()
  const scoreValue = { correct: 92, acceptable: 75, wrong: 42, ungraded: 68 }
  const score = entries.length
    ? Math.round(entries.reduce((sum, entry) => sum + (scoreValue[entry.resultType] || 68), 0) / entries.length)
    : 0
  let grade = '待观察'
  let tone = 'neutral'
  if (score >= 88) {
    grade = '执行出色'
    tone = 'correct'
  } else if (score >= 72) {
    grade = '整体合理'
    tone = 'acceptable'
  } else if (score > 0) {
    grade = '建议复盘'
    tone = 'wrong'
  }
  const correctEntries = entries.filter((entry) => entry.resultType === 'correct')
  const wrongEntries = entries.filter((entry) => entry.resultType === 'wrong')
  const strongest = correctEntries[0] || entries[0] || null
  const leak = wrongEntries[0] || entries.find((entry) => entry.resultType === 'acceptable') || null
  return {
    score,
    grade,
    tone,
    decisionCount: entries.length,
    correctCount: correctEntries.length,
    wrongCount: wrongEntries.length,
    heroDelta: roundOne(heroDelta),
    outcomeTitle: result ? result.title : '本手结束',
    summary: wrongEntries.length
      ? `共完成 ${entries.length} 次决策，其中 ${wrongEntries.length} 次偏离当前建议。评分只依据行动当时的可见信息，不因输赢反推。`
      : `共完成 ${entries.length} 次决策，没有明显偏离当前建议。最终输赢不影响策略评分。`,
    bestTitle: strongest ? `${strongest.streetLabel} · ${strongest.selectedActionLabel}` : '暂无可点评决策',
    bestCopy: strongest ? strongest.comment : '本手没有记录到 Hero 决策。',
    leakTitle: leak ? `${leak.streetLabel} · ${leak.selectedActionLabel}` : '没有明显问题',
    leakCopy: leak ? `${leak.comment} ${leak.risk}` : '继续保持先比较范围、赔率与下一街计划的流程。',
    entries
  }
}

module.exports = {
  estimateEquity,
  estimateBluff,
  buildDecisionSupport,
  gradeAdvice,
  buildReviewEntry,
  buildHandReview
}
