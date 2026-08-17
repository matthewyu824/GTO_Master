const strategy = require('./strategy')
const engine = require('./poker-engine')
const advisor = require('./poker-advisor')

const RANK_VALUE = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, T: 10, J: 11, Q: 12, K: 13, A: 14 }
const POSITION_ORDER = ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO']

function roundOne(value) {
  return Math.round(Number(value || 0) * 10) / 10
}

function formatBb(value) {
  const rounded = roundOne(value)
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

function canonicalHandId(cards) {
  if (!cards || cards.length !== 2) return ''
  const firstRank = cards[0].charAt(0)
  const secondRank = cards[1].charAt(0)
  if (firstRank === secondRank) return `${firstRank}${secondRank}`
  const high = RANK_VALUE[firstRank] > RANK_VALUE[secondRank] ? firstRank : secondRank
  const low = high === firstRank ? secondRank : firstRank
  const suffix = cards[0].charAt(1) === cards[1].charAt(1) ? 's' : 'o'
  return `${high}${low}${suffix}`
}

function boardTexture(board) {
  if (!board || board.length < 3) {
    return { tags: [], label: '尚未发出公共牌', details: [] }
  }
  const flop = board.slice(0, 3)
  const ranks = flop.map((card) => RANK_VALUE[card.charAt(0)]).sort((a, b) => a - b)
  const suits = {}
  const rankCounts = {}
  flop.forEach((card) => {
    suits[card.charAt(1)] = (suits[card.charAt(1)] || 0) + 1
    rankCounts[card.charAt(0)] = (rankCounts[card.charAt(0)] || 0) + 1
  })
  const maxSuitCount = Math.max.apply(null, Object.keys(suits).map((suit) => suits[suit]))
  const paired = Object.keys(rankCounts).some((rank) => rankCounts[rank] > 1)
  const connected = ranks[2] - ranks[0] <= 4 || (ranks.indexOf(14) >= 0 && ranks[1] <= 5)
  const tags = []
  const details = []
  if (paired) {
    tags.push('paired')
    details.push('成对')
  }
  if (maxSuitCount === 3) {
    tags.push('monotone')
    details.push('单色')
  } else if (maxSuitCount === 2) {
    tags.push('two-tone')
    details.push('双色')
  } else {
    details.push('彩虹')
  }
  if (connected) {
    tags.push('connected')
    details.push('连通')
  }
  if (!paired && !connected && maxSuitCount === 1) {
    tags.push('dry')
    details.push('干燥')
  }
  return {
    tags,
    label: `${details.join(' · ')}牌面`,
    details
  }
}

function isHeroInPosition(state, hero) {
  const active = state.players.filter((player) => !player.folded)
  const ordered = []
  for (let offset = 1; offset <= state.players.length; offset += 1) {
    const seatIndex = (state.buttonSeat + offset) % state.players.length
    const player = active.find((item) => item.seatIndex === seatIndex)
    if (player) ordered.push(player)
  }
  return ordered.length ? ordered[ordered.length - 1].id === hero.id : false
}

function currentStreetActions(state) {
  return state.actionLog.filter((item) => item.street === state.street && item.actionType !== 'street')
}

function latestOpponentAggression(state, heroId) {
  for (let index = state.actionLog.length - 1; index >= 0; index -= 1) {
    const action = state.actionLog[index]
    if (action.playerId !== heroId && (action.actionType === 'bet' || action.actionType === 'raise')) {
      return {
        action,
        player: state.players.find((player) => player.id === action.playerId) || null
      }
    }
  }
  return null
}

function actionHistoryLabel(state) {
  const actions = currentStreetActions(state).filter((item) => item.actionType !== 'blind').slice(-4)
  if (!actions.length) return state.street === 'preflop' ? '前序尚无自愿行动' : '本街尚无行动'
  return actions.map((item) => `${item.position} ${item.label}`).join(' → ')
}

function madeHandProfile(hero, state, evaluation, draws, handId) {
  if (state.street === 'preflop') {
    const paired = handId.length === 2
    return {
      bucket: paired ? '口袋对子' : (handId.endsWith('s') ? '同花组合' : '非同花组合'),
      label: handId,
      detail: paired ? '翻前成对牌力，重点比较位置、前序加注和有效筹码。' : '翻前未成牌组合，重点比较高牌、阻断与翻后可玩性。'
    }
  }
  if (!evaluation) return { bucket: '待识别', label: '牌力信息不足', detail: '当前公共牌不足以完成牌力判断。' }

  const boardRanks = state.board.map((card) => RANK_VALUE[card.charAt(0)])
  const uniqueBoardRanks = Array.from(new Set(boardRanks)).sort((a, b) => b - a)
  const holeRanks = hero.holeCards.map((card) => RANK_VALUE[card.charAt(0)])
  const pairRank = evaluation.category === 1 ? evaluation.vector[1] : 0
  let label = evaluation.name

  if (evaluation.category === 1) {
    const boardMadePair = boardRanks.filter((rank) => rank === pairRank).length >= 2 && holeRanks.indexOf(pairRank) < 0
    if (boardMadePair) label = '公共牌对子 + 高牌'
    else if (holeRanks[0] === holeRanks[1] && holeRanks[0] > (uniqueBoardRanks[0] || 0)) label = '超对'
    else if (pairRank === uniqueBoardRanks[0]) label = '顶对'
    else if (pairRank === uniqueBoardRanks[1]) label = '中对'
    else label = '弱对'
  }

  let bucket = '高牌与弱摊牌价值'
  if (evaluation.category >= 2) bucket = '强成牌'
  else if (evaluation.category === 1) bucket = '中等摊牌价值'
  else if (draws.hasDraw) bucket = '听牌与半诈唬候选'

  const drawText = draws.flushDraw && draws.straightDraw
    ? '并带同花、顺子复合听牌'
    : (draws.flushDraw ? '并带同花听牌' : (draws.straightDraw ? '并带顺子听牌' : ''))
  return {
    bucket,
    label,
    detail: `${label}${drawText}。当前应按“${bucket}”规划，而不是只看绝对牌名。`
  }
}

function exactPreflopStrategy(state, hero, handId) {
  if (state.street !== 'preflop') return null
  const actor = engine.nextActor(state)
  if (!actor || actor.id !== hero.id) return null
  const actions = state.actionLog.filter((item) => item.actionType !== 'blind' && item.actionType !== 'street')
  const raises = actions.filter((item) => item.actionType === 'raise' || item.actionType === 'bet')
  let spotId = ''
  if (!raises.length && actions.every((item) => item.actionType === 'fold')) {
    if (hero.position === 'BTN') spotId = 'cash6-btn-rfi'
    if (hero.position === 'CO') spotId = 'cash6-co-rfi'
  } else if (raises.length === 1 && raises[0].position === 'BTN') {
    if (hero.position === 'BB') spotId = 'cash6-bb-vs-btn'
    if (hero.position === 'SB') spotId = 'cash6-sb-vs-btn'
  }
  if (!spotId) return null
  const spot = strategy.getSpot(spotId)
  const hand = spot ? strategy.describeHand(spot, handId) : null
  if (!spot || !hand) return null
  return {
    spotId,
    handId,
    title: `${spot.title} · ${handId}`,
    subtitle: spot.subtitle,
    dominantLabel: hand.dominantAction.label,
    dominantFrequency: hand.dominantAction.frequency,
    frequencyRows: hand.frequencyRows,
    principle: hand.principle,
    sourceTitle: spot.source.title
  }
}

function latestAggressor(state, heroId) {
  for (let index = state.actionLog.length - 1; index >= 0; index -= 1) {
    const action = state.actionLog[index]
    if (action.playerId !== heroId && (action.actionType === 'bet' || action.actionType === 'raise')) {
      return state.players.find((player) => player.id === action.playerId) || null
    }
  }
  return null
}

function selectCards(tags) {
  const priorities = [
    'river', 'facing-bet', 'strong-made', 'medium-made', 'draw',
    'monotone', 'paired', 'connected', 'two-tone', 'dry',
    'in-position', 'out-of-position', 'postflop', 'preflop'
  ]
  const cards = strategy.getManualCards().map((card) => {
    const matchedTags = card.triggerTags.filter((tag) => tags.indexOf(tag) >= 0)
    const priority = matchedTags.reduce((best, tag) => {
      const index = priorities.indexOf(tag)
      return Math.min(best, index < 0 ? priorities.length : index)
    }, priorities.length)
    return Object.assign({}, card, { matchedTags, priority })
  }).filter((card) => card.matchedTags.length)
  cards.sort((first, second) => first.priority - second.priority)

  const selected = []
  const categoryCounts = {}
  cards.forEach((card) => {
    if (selected.length >= 3) return
    const count = categoryCounts[card.category] || 0
    if (count >= 1) return
    categoryCounts[card.category] = count + 1
    selected.push(card)
  })
  return selected
}

function formatBoard(board) {
  return board.map((card) => {
    const view = engine.cardView(card, false)
    return `${view.rank}${view.suit}`
  }).join(' ')
}

function buildNodeSummary(state, hero, handId, texture, profile, callAmount, aggressor) {
  const actor = engine.nextActor(state)
  let actionLine = actionHistoryLabel(state)
  if (callAmount > 0 && aggressor && aggressor.player) {
    actionLine = `${aggressor.player.position} ${aggressor.player.name} ${aggressor.action.label}，你需补 ${formatBb(callAmount)}BB`
  } else if (actor && actor.id === hero.id) {
    actionLine = state.currentBet > 0 ? `行动到你，当前最高下注 ${formatBb(state.currentBet)}BB` : '行动到你，当前无需跟注'
  } else if (state.status === 'complete') {
    actionLine = '本手已经结束，可从完整行动回看决策过程'
  }
  return {
    eyebrow: actor && actor.id === hero.id ? '当前决策节点' : (state.status === 'complete' ? '本手复盘节点' : '牌局观察节点'),
    title: `${hero.position} · ${handId} · ${STREET_LABELS_SAFE(state.street)}`,
    actionLine,
    boardLine: state.board.length ? `${formatBoard(state.board)} · ${texture.label}` : '公共牌尚未发出',
    handLine: `${profile.label} · ${profile.bucket}`
  }
}

function buildPrompt(state, profile, callAmount, exactStrategy, inPosition, aggressor) {
  let title = '先定义节点，再选择行动'
  let lead = '暂时不要看答案，先用一个稳定顺序完成判断。'
  let questions = []

  if (state.street === 'preflop') {
    title = exactStrategy ? '这手牌在当前范围中承担什么职责？' : '这是开池、跟注、防守还是再加注节点？'
    questions = [
      `当前是${inPosition ? '有位置' : '位置不利'}，前序行动对我的继续范围有什么影响？`,
      profile.bucket === '口袋对子' ? '这对牌更适合直接取价值，还是保留翻后权益？' : '这手牌有哪些高牌、阻断与可玩性优势？',
      callAmount > 0 ? `补入 ${formatBb(callAmount)}BB 后，后续还会面对多少压力？` : '身后玩家会如何跟注或再加注？'
    ]
  } else if (callAmount > 0) {
    title = `面对${aggressor && aggressor.action ? aggressor.action.label : '下注'}，先比较价值、听牌与赔率`
    lead = '不要因为“牌看起来不错”自动跟注，也不要因为面对压力自动弃牌。'
    questions = [
      `我的${profile.label}能击败对手哪些价值或半诈唬组合？`,
      `跟注需要投入 ${formatBb(callAmount)}BB，这手牌能否充分实现权益？`,
      inPosition ? '利用位置跟注后，下一街哪些牌可以继续施压？' : '位置不利时，下一街再次面对下注怎么办？'
    ]
  } else {
    title = '无人下注时，先判断下注要解决什么问题'
    questions = [
      `用${profile.label}下注时，哪些更差牌会跟注？`,
      '如果希望诈唬，哪些更好牌真的可能弃牌？',
      '过牌后，我在下一街仍能保护哪些范围？'
    ]
  }
  return { title, lead, questions }
}

function buildAnalysisFacts(state, hero, profile, texture, callAmount, potOdds, spr, inPosition) {
  const facts = [
    {
      id: 'position',
      label: '位置',
      value: inPosition ? 'IP · 后行动' : 'OOP · 先行动',
      note: inPosition ? '更容易控制底池并观察对手选择。' : '边缘牌的权益实现率更低，需要提前规划后续街。',
      tone: inPosition ? 'positive' : 'warning'
    },
    {
      id: 'hand-class',
      label: '牌力职责',
      value: profile.bucket,
      note: profile.detail,
      tone: profile.bucket === '强成牌' ? 'positive' : 'neutral'
    }
  ]
  if (state.street !== 'preflop') {
    facts.push({
      id: 'texture',
      label: '牌面结构',
      value: texture.label,
      note: texture.tags.indexOf('connected') >= 0 || texture.tags.indexOf('two-tone') >= 0
        ? '动态牌面会让转牌显著改变坚果与听牌分布。'
        : '牌面变化相对有限，但仍要比较双方强牌组合。',
      tone: texture.tags.indexOf('monotone') >= 0 ? 'warning' : 'neutral'
    })
    facts.push({
      id: 'spr',
      label: '底池空间',
      value: `SPR ${spr}`,
      note: spr <= 2 ? 'SPR 较低，强一对以上更容易承担多街投入。' : (spr >= 6 ? 'SPR 较高，扩大底池需要更强的持续牌力。' : '仍有两到三轮下注空间，需要先安排尺度。'),
      tone: spr <= 2 ? 'warning' : 'neutral'
    })
  }
  if (callAmount > 0) {
    facts.push({
      id: 'pot-odds',
      label: '直接赔率',
      value: `最低约 ${potOdds}%`,
      note: `跟注 ${formatBb(callAmount)}BB，跟注后底池约 ${formatBb(state.pot + callAmount)}BB；还需扣除位置与反向隐含赔率影响。`,
      tone: 'math'
    })
  }
  return facts
}

function theoreticalBaseline(state, profile, callAmount, inPosition, texture, draws) {
  const reasons = []
  let title = '先按范围结构选择，不给出虚构频率'
  let summary = '当前没有精确策略表，只能提供方向性决策框架。'

  if (state.street === 'preflop') {
    title = callAmount > 0 ? '在弃牌、跟注与再加注之间比较职责' : '在开池与弃牌之间比较范围边界'
    summary = callAmount > 0
      ? '继续范围需要同时保留价值组合、可实现权益的跟注组合，以及少量具备阻断的再加注组合。'
      : '开池倾向由位置、身后玩家、牌型可玩性与阻断共同决定。'
    reasons.push(inPosition ? '位置有利提高边缘组合的权益实现。' : '位置不利要求更清晰的范围与后续计划。')
    reasons.push('有效筹码和前序加注次数会显著改变继续门槛。')
  } else if (callAmount > 0) {
    if (profile.bucket === '强成牌') {
      title = '继续为主，再决定跟注还是加注'
      summary = '强成牌通常不应轻易弃牌；是否加注取决于更差牌能否支付，以及对手的听牌密度。'
    } else if (profile.bucket === '中等摊牌价值') {
      title = '跟注与弃牌的边界节点'
      summary = '一对类牌力需要比较下注尺度、踢脚、对手价值密度和下一街承压能力，避免自动跟到底。'
    } else if (draws.hasDraw) {
      title = '比较跟注实现权益与半诈唬加注'
      summary = '听牌可以被动实现权益，也可用阻断和弃牌率主动进攻；出路质量比“有听牌”本身更重要。'
    } else {
      title = '继续需要足够权益或明确阻断'
      summary = '缺少成牌与强听牌时，继续主要依赖底池赔率、后门权益和能够削弱对手价值范围的阻断。'
    }
    reasons.push(`直接跟注门槛只是起点，${inPosition ? '位置有利于实现权益。' : '位置不利会提高实际继续要求。'}`)
    reasons.push(texture.tags.indexOf('connected') >= 0 ? '动态牌面要求考虑对手的强听牌与重绘。' : '相对静态牌面更重视价值范围密度。')
  } else if (profile.bucket === '强成牌') {
    title = '优先规划多街价值与保护'
    summary = '强成牌通常可以主动构建底池，但尺度应服务于更差牌支付和听牌收费，而不是只追求“大”。'
    reasons.push('先列出能够支付的更差成牌。')
    reasons.push('再检查慢打会给出多少危险免费牌。')
  } else if (profile.bucket === '中等摊牌价值') {
    title = '在薄价值与控制底池之间选择'
    summary = '中等牌力下注前应回答“更差牌是否跟注”，否则过牌保留摊牌价值往往更清晰。'
    reasons.push('下注被加注时必须有明确计划。')
    reasons.push('适量过牌能保护自己的过牌范围。')
  } else if (draws.hasDraw) {
    title = '听牌可在过牌与半诈唬之间分配'
    summary = '高质量听牌更适合承担部分主动进攻；较弱听牌应避免在反向隐含赔率较高时过度扩大底池。'
    reasons.push('比较干净出路、阻断和弃牌率。')
  } else {
    title = '弱摊牌价值优先检查过牌'
    summary = '没有明确价值目标或弃牌目标时，过牌通常比无计划下注更稳健。'
    reasons.push('诈唬需要能阻断对手跟注，并保留合理后续开火牌。')
  }
  return { kind: 'theory', badge: '理论倾向', title, summary, reasons, confidence: '框架级判断 · 不含 Solver 频率' }
}

function exactBaseline(exactStrategy) {
  if (!exactStrategy) return null
  return {
    kind: 'exact',
    badge: '精确策略',
    title: `${exactStrategy.title} · 最高频 ${exactStrategy.dominantLabel}`,
    summary: exactStrategy.principle,
    reasons: [`已匹配来源：${exactStrategy.sourceTitle}`, '频率来自本地原创示例策略包，可进入矩阵查看完整范围。'],
    confidence: '已匹配当前翻前节点与具体手牌',
    frequencyRows: exactStrategy.frequencyRows
  }
}

function buildOpponentAdjustment(state, opponentNote) {
  if (!opponentNote) {
    return {
      available: false,
      badge: '画像调整',
      title: '当前没有明确的主动对手画像',
      summary: '先执行理论基线；不要为了“猜人”跳过位置、范围和数学。',
      warning: '画像只应作为小幅修正，不能替代当前行动证据。'
    }
  }
  return {
    available: true,
    badge: '画像调整',
    title: `${opponentNote.position} ${opponentNote.name} · ${opponentNote.typeCode} ${opponentNote.typeName}`,
    summary: opponentNote.copy,
    warning: '先按理论基线决策，再用画像做小幅修正；单手牌不是可靠样本。'
  }
}

function buildNextStreetPlan(state, profile, draws, texture, callAmount) {
  if (state.street === 'river' || state.street === 'showdown' || state.status === 'complete') {
    return {
      title: '河牌没有下一街：把行动归入价值、诈唬或摊牌',
      branches: [
        { when: '准备下注', plan: '明确哪些更差牌会跟注，或哪些更好牌会弃牌。' },
        { when: '准备跟注', plan: '比较对手价值组合与错过听牌，不要只凭绝对牌力抓诈唬。' }
      ]
    }
  }
  if (state.street === 'preflop') {
    return {
      title: '先为翻牌后的常见分支做准备',
      branches: [
        { when: '主动入池后被跟注', plan: '根据高张、连通度和同花结构重新判断范围优势，不自动持续下注。' },
        { when: '面对再加注', plan: '提前区分愿意跟注、继续加注和直接放弃的组合。' },
        { when: '进入多人底池', plan: '降低纯诈唬频率，更重视坚果潜力与位置。' }
      ]
    }
  }

  let branches = []
  if (profile.bucket === '强成牌') {
    branches = [
      { when: '安全牌', plan: '继续从更差成牌和听牌取价值，并选择能顺利打完筹码的尺度。' },
      { when: '同花或顺子完成牌', plan: '重新比较坚果优势，避免把上一街强牌机械打成三街价值。' },
      { when: '遭遇加注', plan: '结合 SPR、阻断和对手画像决定继续方式，不因绝对牌名自动全下。' }
    ]
  } else if (profile.bucket === '中等摊牌价值') {
    branches = [
      { when: '低影响安全牌', plan: callAmount > 0 ? '评估对手是否会持续用错过听牌施压。' : '继续比较薄价值与过牌摊牌。' },
      { when: '高张或听牌完成', plan: '降低无阻断的自动跟注，优先保护摊牌价值。' },
      { when: '牌力改善', plan: '重新寻找可支付的更差牌，不要沿用上一街的控池计划。' }
    ]
  } else if (draws.hasDraw) {
    branches = [
      { when: '听牌完成', plan: '判断成牌是否接近坚果，并选择价值尺度。' },
      { when: '听牌未完成', plan: '只有在阻断合理且能代表价值时才继续诈唬。' },
      { when: '遭遇更大压力', plan: '重新计算赔率与剩余筹码，弱听牌不要只因“已经投入”继续。' }
    ]
  } else {
    branches = [
      { when: '牌力改善', plan: '重新判断是否具备价值目标。' },
      { when: '安全牌但仍未改善', plan: '优先保留摊牌或放弃，不无计划连续开火。' },
      { when: '牌面显著变化', plan: `结合${texture.label}重新评估谁能代表坚果。` }
    ]
  }
  return { title: '不要只决定这一街：先写好下一街分支', branches }
}

function buildRiskFlags(state, profile, texture, callAmount, spr, inPosition) {
  const flags = []
  if (!inPosition) flags.push('位置不利：继续后下一街往往需要先行动。')
  if (callAmount > 0 && profile.bucket === '中等摊牌价值') flags.push('中等牌力面对多街压力容易被动跟到底。')
  if (spr >= 6 && profile.bucket !== '强成牌') flags.push('SPR 较高：边缘牌不宜无计划扩大底池。')
  if (texture.tags.indexOf('monotone') >= 0) flags.push('单色牌面：是否持有关键花色阻断会明显改变继续质量。')
  if (texture.tags.indexOf('connected') >= 0) flags.push('连通牌面：转牌可能快速改变当前坚果。')
  if (!flags.length) flags.push('即使牌面简单，也要先确认下注的价值目标或弃牌目标。')
  return flags.slice(0, 3)
}

function conceptForGuide(state, profile, callAmount, texture, exactStrategy) {
  if (exactStrategy) return { id: `preflop-${exactStrategy.spotId}`, label: exactStrategy.title.split(' · ')[0] }
  if (callAmount > 0) return { id: `facing-bet-${profile.bucket}`, label: `面对下注 · ${profile.bucket}` }
  if (state.street === 'preflop') return { id: 'preflop-node-definition', label: '翻前节点定义' }
  if (texture.tags.indexOf('monotone') >= 0) return { id: 'monotone-board', label: '单色牌面规划' }
  if (profile.bucket === '中等摊牌价值') return { id: 'medium-showdown-value', label: '中等摊牌价值' }
  if (profile.bucket === '强成牌') return { id: 'multi-street-value', label: '多街价值规划' }
  return { id: 'postflop-action-purpose', label: '翻后行动目的' }
}

function buildGuide(state) {
  const hero = engine.heroPlayer(state)
  if (!hero) return null
  const handId = canonicalHandId(hero.holeCards)
  const callAmount = Math.max(0, state.currentBet - hero.streetBet)
  const potOdds = callAmount > 0 ? Math.round((callAmount / (state.pot + callAmount)) * 100) : 0
  const opponents = state.players.filter((player) => !player.isHero && !player.folded)
  const effectiveStack = opponents.length
    ? Math.min(hero.stack, Math.min.apply(null, opponents.map((player) => player.stack)))
    : hero.stack
  const spr = state.pot > 0 ? Math.round((effectiveStack / state.pot) * 10) / 10 : 0
  const texture = boardTexture(state.board)
  const tags = []
  let evaluation = null
  let draws = { flushDraw: false, straightDraw: false, hasDraw: false }

  if (state.street === 'preflop') {
    tags.push('preflop')
  } else {
    tags.push('postflop')
    tags.push(state.street === 'showdown' || state.street === 'complete' ? 'river' : state.street)
    texture.tags.forEach((tag) => tags.push(tag))
    evaluation = engine.evaluateBest(hero.holeCards.concat(state.board))
    draws = engine.analyzeDraws(hero.holeCards, state.board)
    if (evaluation && evaluation.category >= 2) tags.push('strong-made')
    else if (evaluation && evaluation.category === 1) tags.push('medium-made')
    if (draws.hasDraw && state.board.length < 5) tags.push('draw')
  }
  tags.push(isHeroInPosition(state, hero) ? 'in-position' : 'out-of-position')
  if (callAmount > 0) tags.push('facing-bet')

  const exactStrategy = exactPreflopStrategy(state, hero, handId)
  const aggressor = latestAggressor(state, hero.id)
  const aggressionContext = latestOpponentAggression(state, hero.id)
  const inPosition = tags.indexOf('in-position') >= 0
  const handProfile = madeHandProfile(hero, state, evaluation, draws, handId)
  const opponentNote = aggressor && aggressor.profile ? {
    name: aggressor.name,
    position: aggressor.position,
    typeCode: aggressor.profile.code,
    typeName: aggressor.profile.name,
    color: aggressor.profile.color,
    copy: aggressor.profile.tips[state.street === 'preflop' ? 'facingOpen' : 'general']
  } : null
  const nodeSummary = buildNodeSummary(state, hero, handId, texture, handProfile, callAmount, aggressionContext)
  const prompt = buildPrompt(state, handProfile, callAmount, exactStrategy, inPosition, aggressionContext)
  const analysisFacts = buildAnalysisFacts(state, hero, handProfile, texture, callAmount, potOdds, spr, inPosition)
  const baseline = exactBaseline(exactStrategy) || theoreticalBaseline(state, handProfile, callAmount, inPosition, texture, draws)
  const opponentAdjustment = buildOpponentAdjustment(state, opponentNote)
  const nextStreetPlan = buildNextStreetPlan(state, handProfile, draws, texture, callAmount)
  const risks = buildRiskFlags(state, handProfile, texture, callAmount, spr, inPosition)
  const concept = conceptForGuide(state, handProfile, callAmount, texture, exactStrategy)
  const decisionSupport = state.status === 'playing'
    ? advisor.buildDecisionSupport(state, {
      exactStrategy,
      potOdds,
      inPosition,
      textureTags: texture.tags,
      handProfile
    })
    : null

  return {
    title: state.street === 'preflop' ? '翻前决策手册' : `${STREET_LABELS_SAFE(state.street)}决策手册`,
    street: state.street,
    streetLabel: STREET_LABELS_SAFE(state.street),
    handId,
    heroPosition: hero.position,
    boardLabel: state.board.length ? formatBoard(state.board) : '暂无公共牌',
    textureLabel: texture.label,
    madeHand: handProfile.label,
    drawLabel: draws.flushDraw && draws.straightDraw
      ? '同花听牌 + 顺子听牌'
      : (draws.flushDraw ? '同花听牌' : (draws.straightDraw ? '顺子听牌' : '无明显强听牌')),
    pot: state.pot,
    callAmount,
    potOdds,
    spr,
    inPosition,
    tags,
    exactStrategy,
    cards: selectCards(tags),
    opponentNote,
    nodeSummary,
    prompt,
    analysisFacts,
    baseline,
    opponentAdjustment,
    nextStreetPlan,
    risks,
    concept,
    decisionSupport,
    actionHistoryLabel: actionHistoryLabel(state),
    disclaimer: '本手册提供学习框架和原创演示数据，不是针对当前完整状态求解的 Solver 答案。'
  }
}

function buildDecisionFeedback(guide, action, evaluation, adviceGrade) {
  const resultType = evaluation ? evaluation.resultType : (adviceGrade ? adviceGrade.resultType : 'ungraded')
  const usedEstimate = !evaluation && adviceGrade && guide.decisionSupport
  const meta = {
    correct: { title: usedEstimate ? '符合首选建议' : '符合高频基线', symbol: '✓', tone: 'correct', verdict: usedEstimate ? '范围估算匹配' : '精确策略匹配' },
    acceptable: { title: usedEstimate ? '可解释的替代行动' : '有效混频行动', symbol: '≈', tone: 'acceptable', verdict: usedEstimate ? '理论可选分支' : '精确策略中的低频分支' },
    wrong: { title: '需要复盘', symbol: '×', tone: 'wrong', verdict: usedEstimate ? '偏离当前估算建议' : '偏离当前示例策略' },
    ungraded: { title: '行动已记录', symbol: '·', tone: 'neutral', verdict: '理论框架反馈' }
  }[resultType]

  const actionType = action.type
  let solves = '这个行动推进了当前决策，但仍要用范围和下一街计划判断质量。'
  let risk = guide.risks[0]
  let alternative = '对照其他合法行动，比较它们分别从哪些更差牌取价值、逼弃哪些更好牌。'

  if (actionType === 'fold') {
    solves = '弃牌停止继续投入，避免用权益实现不足的组合承受后续压力。'
    risk = '弃牌会放弃当前底池份额；如果对手范围过宽，可能形成过度弃牌。'
    alternative = guide.callAmount > 0
      ? `若考虑跟注，至少要解释为什么能跨过约 ${guide.potOdds}% 的直接权益门槛并实现权益。`
      : '当前无需跟注时通常不应出现弃牌；请检查行动节点。'
  } else if (actionType === 'call') {
    solves = '跟注保留对手的诈唬并继续实现自己的权益，同时避免立刻把范围打得过强。'
    risk = guide.inPosition
      ? '如果下一街没有清晰继续牌，跟注可能只是推迟困难决定。'
      : '位置不利会降低权益实现，下一街再次面对下注时容易被动。'
    alternative = '若考虑加注，要说明哪些更差牌会继续，或哪些更好牌真的会弃牌。'
  } else if (actionType === 'check') {
    solves = '过牌保留摊牌价值、保护过牌范围，并避免在没有明确目标时扩大底池。'
    risk = '过牌可能让听牌免费实现权益，也可能错过从更差牌取价值。'
    alternative = '若考虑下注，先写出价值目标或弃牌目标，再选择与目标匹配的尺度。'
  } else if (actionType === 'bet') {
    solves = '下注主动构建底池或争取弃牌率，并迫使对手用继续范围回应。'
    risk = action.isAllIn ? '全下会一次性消耗全部后续决策空间，必须有足够价值或明确弃牌率。' : '下注被跟注或加注后，如果没有下一街计划，范围容易失衡。'
    alternative = '比较过牌能否更好地保留摊牌价值、诱导诈唬或保护自己的弱范围。'
  } else if (actionType === 'raise') {
    solves = '加注提高价值获取或制造弃牌率，也能阻止对手用小尺度轻松实现权益。'
    risk = action.isAllIn ? '有效全下会关闭后续调整空间，边缘牌力很容易只被更强范围继续。' : '加注会过滤掉对手弱范围，可能让自己只面对更强继续范围。'
    alternative = '比较跟注是否能保留对手诈唬、控制底池并利用下一街信息。'
  }

  if (evaluation && guide.exactStrategy) {
    alternative = resultType === 'correct'
      ? `示例中该行动频率为 ${evaluation.selectedFrequency}%；仍要保留其他非零混频分支。`
      : `示例最高频行动为“${guide.exactStrategy.dominantLabel}” ${guide.exactStrategy.dominantFrequency}%，当前选择为 ${evaluation.selectedFrequency}%。`
  }

  const firstPlan = guide.nextStreetPlan && guide.nextStreetPlan.branches.length
    ? `${guide.nextStreetPlan.branches[0].when}：${guide.nextStreetPlan.branches[0].plan}`
    : '行动后重新读取底池、范围和剩余筹码。'
  const sourceCopy = evaluation
    ? `已匹配本地示例频率 ${evaluation.selectedFrequency}%。`
    : (guide.decisionSupport
        ? `当前首选为“${guide.decisionSupport.primaryLabel}”；结论来自本地范围估算与理论规则。`
        : '当前节点没有精确频率表，本反馈只评估行动目的与主要风险。')
  const equity = guide.decisionSupport ? guide.decisionSupport.equity : null
  const bluff = guide.decisionSupport ? guide.decisionSupport.bluff : null

  return Object.assign({}, meta, {
    actionLabel: action.label,
    actionType,
    streetLabel: guide.streetLabel,
    resultType,
    copy: sourceCopy,
    shortCopy: `${action.label}｜${solves}`,
    sourceCopy,
    solves,
    risk,
    alternative,
    nextPlan: firstPlan,
    concept: guide.concept,
    baselineBadge: guide.decisionSupport ? guide.decisionSupport.badge : guide.baseline.badge,
    recommendedAction: guide.decisionSupport ? guide.decisionSupport.primaryLabel : '',
    equityPct: equity ? equity.equityPct : null,
    equityRange: equity ? `${equity.lowPct}%–${equity.highPct}%` : '',
    requiredEquity: guide.decisionSupport && typeof guide.decisionSupport.requiredEquity === 'number'
      ? guide.decisionSupport.requiredEquity
      : null,
    bluffRange: bluff && bluff.available ? `${bluff.lowPct}%–${bluff.highPct}%` : '',
    adviceConfidence: guide.decisionSupport ? guide.decisionSupport.confidence : ''
  })
}

function STREET_LABELS_SAFE(street) {
  if (street === 'complete' || street === 'showdown') return '河牌'
  return engine.STREET_LABELS[street] || '当前街'
}

module.exports = {
  canonicalHandId,
  boardTexture,
  buildGuide,
  buildDecisionFeedback
}
