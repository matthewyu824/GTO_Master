const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A']
const pokerBot = require('./poker-bot')
const SUITS = ['s', 'h', 'd', 'c']
const SUIT_SYMBOLS = { s: '♠', h: '♥', d: '♦', c: '♣' }
const POSITION_BY_OFFSET = ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO']
const STREET_LABELS = {
  preflop: '翻前',
  flop: '翻牌',
  turn: '转牌',
  river: '河牌',
  showdown: '摊牌'
}
const CATEGORY_NAMES = ['高牌', '一对', '两对', '三条', '顺子', '同花', '葫芦', '四条', '同花顺']
const SLOT_CLASSES = [
  'seat-bottom',
  'seat-bottom-left',
  'seat-top-left',
  'seat-top',
  'seat-top-right',
  'seat-bottom-right'
]

function roundChip(value) {
  return Math.round(value * 10) / 10
}

function formatBb(value) {
  const rounded = roundChip(value)
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function createDeck() {
  const deck = []
  RANKS.forEach((rank) => SUITS.forEach((suit) => deck.push(`${rank}${suit}`)))
  return deck
}

function shuffleDeck() {
  const deck = createDeck()
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1))
    const card = deck[index]
    deck[index] = deck[target]
    deck[target] = card
  }
  return deck
}

function cardRankValue(card) {
  return RANKS.indexOf(card.charAt(0)) + 2
}

function cardView(card, hidden) {
  if (!card || hidden) return { hidden: true, rank: '', suit: '', colorClass: '' }
  const suit = card.charAt(1)
  const rank = card.charAt(0)
  return {
    hidden: false,
    rank: rank === 'T' ? '10' : rank,
    suit: SUIT_SYMBOLS[suit],
    colorClass: suit === 'h' || suit === 'd' ? 'red-card' : ''
  }
}

function combinations(values, count) {
  const result = []
  function visit(start, picked) {
    if (picked.length === count) {
      result.push(picked.slice())
      return
    }
    for (let index = start; index <= values.length - (count - picked.length); index += 1) {
      picked.push(values[index])
      visit(index + 1, picked)
      picked.pop()
    }
  }
  visit(0, [])
  return result
}

function compareVectors(first, second) {
  const length = Math.max(first.length, second.length)
  for (let index = 0; index < length; index += 1) {
    const difference = (first[index] || 0) - (second[index] || 0)
    if (difference !== 0) return difference
  }
  return 0
}

function straightHigh(uniqueRanks) {
  const ranks = uniqueRanks.slice().sort((a, b) => b - a)
  if (ranks.indexOf(14) >= 0) ranks.push(1)
  let run = 1
  for (let index = 1; index < ranks.length; index += 1) {
    if (ranks[index - 1] - 1 === ranks[index]) run += 1
    else if (ranks[index - 1] !== ranks[index]) run = 1
    if (run >= 5) return ranks[index - 4]
  }
  return 0
}

function evaluateFive(cards) {
  const ranks = cards.map(cardRankValue).sort((a, b) => b - a)
  const suits = cards.map((card) => card.charAt(1))
  const counts = {}
  ranks.forEach((rank) => { counts[rank] = (counts[rank] || 0) + 1 })
  const groups = Object.keys(counts).map(Number).sort((first, second) => {
    if (counts[first] !== counts[second]) return counts[second] - counts[first]
    return second - first
  })
  const flush = suits.every((suit) => suit === suits[0])
  const straight = straightHigh(Array.from(new Set(ranks)))

  if (flush && straight) return { vector: [8, straight], category: 8 }
  if (counts[groups[0]] === 4) return { vector: [7, groups[0], groups[1]], category: 7 }
  if (counts[groups[0]] === 3 && counts[groups[1]] === 2) return { vector: [6, groups[0], groups[1]], category: 6 }
  if (flush) return { vector: [5].concat(ranks), category: 5 }
  if (straight) return { vector: [4, straight], category: 4 }
  if (counts[groups[0]] === 3) {
    const kickers = groups.filter((rank) => counts[rank] === 1).sort((a, b) => b - a)
    return { vector: [3, groups[0]].concat(kickers), category: 3 }
  }
  const pairs = groups.filter((rank) => counts[rank] === 2).sort((a, b) => b - a)
  if (pairs.length >= 2) {
    const kicker = groups.filter((rank) => counts[rank] === 1).sort((a, b) => b - a)[0]
    return { vector: [2, pairs[0], pairs[1], kicker], category: 2 }
  }
  if (pairs.length === 1) {
    const kickers = groups.filter((rank) => counts[rank] === 1).sort((a, b) => b - a)
    return { vector: [1, pairs[0]].concat(kickers), category: 1 }
  }
  return { vector: [0].concat(ranks), category: 0 }
}

function evaluateBest(cards) {
  if (cards.length < 5) return null
  let best = null
  combinations(cards, 5).forEach((combo) => {
    const result = evaluateFive(combo)
    if (!best || compareVectors(result.vector, best.vector) > 0) {
      best = Object.assign({}, result, { cards: combo })
    }
  })
  return Object.assign({}, best, { name: CATEGORY_NAMES[best.category] })
}

function makePlayer(player, seatIndex) {
  return {
    id: player.id,
    name: player.name,
    avatar: player.avatar,
    isHero: Boolean(player.isHero),
    profile: player.profile || null,
    profileColor: player.profile ? player.profile.color : '#D9B56F',
    seatIndex,
    slotClass: SLOT_CLASSES[seatIndex],
    position: '',
    stack: typeof player.stack === 'number' ? player.stack : 100,
    holeCards: [],
    folded: false,
    allIn: false,
    streetBet: 0,
    totalContribution: 0,
    actionLabel: '',
    actionTone: ''
  }
}

function createTable(lineup) {
  const hero = {
    id: 'hero',
    name: '你',
    avatar: '我',
    isHero: true,
    stack: 100
  }
  const opponents = lineup.map((opponent) => ({
    id: opponent.id,
    name: opponent.name,
    avatar: opponent.avatar,
    profile: opponent.profile,
    stack: opponent.stackBb || 100
  }))
  return {
    players: [hero].concat(opponents).map(makePlayer),
    buttonSeat: 5,
    sessionStartingHeroStack: 100
  }
}

function seatByPosition(state, position) {
  return state.players.find((player) => player.position === position)
}

function assignPositions(players, buttonSeat) {
  players.forEach((player) => {
    const offset = (player.seatIndex - buttonSeat + players.length) % players.length
    player.position = POSITION_BY_OFFSET[offset]
  })
}

function orderedPlayersFromSeat(state, startSeat) {
  const result = []
  for (let offset = 0; offset < state.players.length; offset += 1) {
    const seatIndex = (startSeat + offset) % state.players.length
    const player = state.players.find((item) => item.seatIndex === seatIndex)
    if (player) result.push(player)
  }
  return result
}

function commitChips(state, player, amount) {
  const committed = roundChip(Math.min(player.stack, Math.max(0, amount)))
  player.stack = roundChip(player.stack - committed)
  player.streetBet = roundChip(player.streetBet + committed)
  player.totalContribution = roundChip(player.totalContribution + committed)
  state.pot = roundChip(state.pot + committed)
  if (player.stack <= 0) player.allIn = true
  return committed
}

function actionLogItem(state, player, actionType, label, amount) {
  return {
    id: `${state.handNumber}-${state.actionCounter}`,
    street: state.street,
    streetLabel: STREET_LABELS[state.street],
    playerId: player.id,
    playerName: player.name,
    position: player.position,
    profileCode: player.profile ? player.profile.code : '',
    actionType,
    label,
    amount: amount || 0
  }
}

function logAction(state, player, actionType, label, amount) {
  state.actionCounter += 1
  state.actionLog.push(actionLogItem(state, player, actionType, label, amount))
  player.actionLabel = label
  player.actionTone = actionType === 'bet' || actionType === 'raise' ? 'raise' : actionType
}

function activePlayers(state) {
  return state.players.filter((player) => !player.folded)
}

function nextStreetName(street) {
  if (street === 'preflop') return 'flop'
  if (street === 'flop') return 'turn'
  if (street === 'turn') return 'river'
  return 'showdown'
}

function dealBoard(state, street) {
  if (street === 'flop') state.board.push(state.deck.pop(), state.deck.pop(), state.deck.pop())
  else if (street === 'turn' || street === 'river') state.board.push(state.deck.pop())
}

function startStreet(state, street) {
  state.street = street
  dealBoard(state, street)
  state.players.forEach((player) => {
    player.streetBet = 0
    player.actionLabel = ''
    player.actionTone = ''
  })
  state.currentBet = 0
  state.lastRaiseSize = 1
  state.raiseCount = 0
  const startSeat = (state.buttonSeat + 1) % state.players.length
  state.pending = orderedPlayersFromSeat(state, startSeat)
    .filter((player) => !player.folded && !player.allIn)
    .map((player) => player.id)
  state.actionCounter += 1
  state.actionLog.push({
    id: `${state.handNumber}-${state.actionCounter}`,
    street,
    streetLabel: STREET_LABELS[street],
    actionType: 'street',
    label: STREET_LABELS[street],
    cards: state.board.slice()
  })
  if (!state.pending.length) {
    if (street === 'river') finishShowdown(state)
    else startStreet(state, nextStreetName(street))
  }
}

function finishByFold(state) {
  const winner = activePlayers(state)[0]
  const award = state.pot
  winner.stack = roundChip(winner.stack + award)
  state.pot = 0
  state.status = 'complete'
  state.pending = []
  // 学习模式在任何结算方式下都亮出底牌，便于复盘对手范围。
  state.revealAll = true
  state.result = {
    type: 'fold',
    title: `${winner.name} 赢得底池`,
    copy: `其他玩家均已弃牌，${winner.position} 获得 ${award}BB。`,
    winners: [winner.id],
    winnerNames: [winner.name],
    award,
    handName: ''
  }
}

function finishShowdown(state) {
  const contenders = activePlayers(state)
  const evaluations = contenders.map((player) => ({
    player,
    evaluation: evaluateBest(player.holeCards.concat(state.board))
  }))
  let bestVector = evaluations[0].evaluation.vector
  evaluations.slice(1).forEach((entry) => {
    if (compareVectors(entry.evaluation.vector, bestVector) > 0) bestVector = entry.evaluation.vector
  })
  const winners = evaluations.filter((entry) => compareVectors(entry.evaluation.vector, bestVector) === 0)
  const award = state.pot
  const share = roundChip(award / winners.length)
  winners.forEach((entry) => { entry.player.stack = roundChip(entry.player.stack + share) })
  const distributed = roundChip(share * winners.length)
  if (distributed !== award) winners[0].player.stack = roundChip(winners[0].player.stack + award - distributed)
  state.pot = 0
  state.status = 'complete'
  state.street = 'showdown'
  state.pending = []
  state.revealAll = true
  state.result = {
    type: 'showdown',
    title: winners.length > 1 ? '平分底池' : `${winners[0].player.name} 赢得底池`,
    copy: `${winners.map((entry) => entry.player.name).join('、')} 以${winners[0].evaluation.name}获得 ${award}BB。`,
    winners: winners.map((entry) => entry.player.id),
    winnerNames: winners.map((entry) => entry.player.name),
    award,
    handName: winners[0].evaluation.name,
    evaluations: evaluations.map((entry) => ({
      playerId: entry.player.id,
      name: entry.evaluation.name,
      vector: entry.evaluation.vector
    }))
  }
}

function normalizePending(state) {
  state.pending = state.pending.filter((playerId) => {
    const player = state.players.find((item) => item.id === playerId)
    return player && !player.folded && !player.allIn
  })
}

function afterAction(state) {
  if (activePlayers(state).length === 1) {
    finishByFold(state)
    return
  }
  normalizePending(state)
  if (state.pending.length) return
  if (state.street === 'river') finishShowdown(state)
  else startStreet(state, nextStreetName(state.street))
}

function maxRaiseTarget(state) {
  const totals = activePlayers(state).map((player) => roundChip(player.streetBet + player.stack))
  return totals.length ? Math.min.apply(null, totals) : state.currentBet
}

function bettingBounds(state, playerId) {
  if (state.status !== 'playing' || state.pending[0] !== playerId) return null
  const player = state.players.find((item) => item.id === playerId)
  if (!player || player.folded || player.allIn || state.raiseCount >= 3) return null
  const callAmount = roundChip(Math.max(0, state.currentBet - player.streetBet))
  const maximum = maxRaiseTarget(state)
  const minimum = roundChip(state.currentBet + Math.max(state.lastRaiseSize, 1))
  if (maximum < minimum || player.stack <= callAmount) return null
  return {
    minimum,
    maximum,
    callAmount,
    actionType: state.currentBet === 0 ? 'bet' : 'raise',
    isEffectiveAllIn: maximum < roundChip(player.streetBet + player.stack)
  }
}

function lastPreflopAggressor(state) {
  for (let index = state.actionLog.length - 1; index >= 0; index -= 1) {
    const item = state.actionLog[index]
    if (item.street !== 'preflop') continue
    if (item.actionType === 'raise' || item.actionType === 'bet') {
      return state.players.find((player) => player.id === item.playerId) || null
    }
  }
  return null
}

function positionRank(position) {
  return ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'].indexOf(position)
}

function playerIsInPosition(player, opponent) {
  if (!player || !opponent) return false
  return positionRank(player.position) > positionRank(opponent.position)
}

function preflopLimpCount(state) {
  return new Set(state.actionLog
    .filter((item) => item.street === 'preflop' && item.actionType === 'call')
    .map((item) => item.playerId)).size
}

function preflopCallersAfterLastRaise(state) {
  const actions = state.actionLog.filter((item) => item.street === 'preflop' && item.actionType !== 'blind')
  let lastRaiseIndex = -1
  actions.forEach((item, index) => {
    if (item.actionType === 'raise' || item.actionType === 'bet') lastRaiseIndex = index
  })
  if (lastRaiseIndex < 0) return 0
  return new Set(actions.slice(lastRaiseIndex + 1)
    .filter((item) => item.actionType === 'call')
    .map((item) => item.playerId)).size
}

function presetTargets(state, player, bounds) {
  if (state.street === 'preflop') {
    if (state.raiseCount === 0 && state.currentBet <= 1) {
      const limpers = preflopLimpCount(state)
      if (limpers > 0) {
        return [{ value: 4 + limpers, hint: `隔离 · ${limpers} 位 Limper` }]
      }
      return [
        { value: 2, hint: 'MIN OPEN' },
        { value: 2.2, hint: '小开池' },
        { value: 2.5, hint: '标准开池' },
        { value: 3, hint: '大开池' }
      ]
    }
    if (state.raiseCount === 1) {
      const aggressor = lastPreflopAggressor(state)
      const inPosition = playerIsInPosition(player, aggressor)
      const multiplier = inPosition ? 3 : 4
      const callers = preflopCallersAfterLastRaise(state)
      return [{
        value: state.currentBet * (multiplier + callers),
        hint: callers
          ? `SQUEEZE · ${inPosition ? 'IP' : 'OOP'} + ${callers} CALLER`
          : `3-BET · ${inPosition ? 'IP 3×' : 'OOP 4×'}`
      }]
    }
    return [
      { value: state.currentBet * 2.2, hint: '4-BET · 2.2×' },
      { value: state.currentBet * 2.5, hint: '4-BET · 2.5×' }
    ]
  }

  if (state.currentBet === 0) {
    return [
      { value: state.pot * 0.25, hint: '25% POT' },
      { value: state.pot * 0.33, hint: '33% POT' },
      { value: state.pot * 0.5, hint: '50% POT' },
      { value: state.pot * 0.75, hint: '75% POT' },
      { value: state.pot, hint: '100% POT' }
    ]
  }

  const potAfterCall = state.pot + bounds.callAmount
  return [
    { value: state.currentBet + potAfterCall * 0.5, hint: '加注 · 50% POT' },
    { value: state.currentBet + potAfterCall * 0.75, hint: '加注 · 75% POT' },
    { value: state.currentBet + potAfterCall, hint: '满池加注' }
  ]
}

function buildAggressiveAction(state, targetBet, options) {
  const actionType = state.currentBet === 0 ? 'bet' : 'raise'
  const labelPrefix = actionType === 'bet' ? '下注' : '加注到'
  return {
    id: options.id || `${actionType}-${formatBb(targetBet)}`,
    type: actionType,
    label: options.label || `${labelPrefix} ${formatBb(targetBet)}BB`,
    sizeHint: options.sizeHint || '',
    targetBet,
    isAllIn: Boolean(options.isAllIn),
    isCustom: Boolean(options.isCustom)
  }
}

function getAvailableActions(state, playerId) {
  if (state.status !== 'playing' || state.pending[0] !== playerId) return []
  const player = state.players.find((item) => item.id === playerId)
  if (!player || player.folded || player.allIn) return []
  const callAmount = roundChip(Math.max(0, state.currentBet - player.streetBet))
  const actions = []
  if (callAmount > 0) {
    actions.push({ id: 'fold', type: 'fold', label: '弃牌', amount: 0 })
    actions.push({ id: 'call', type: 'call', label: `跟注 ${formatBb(callAmount)}BB`, amount: callAmount })
  } else {
    actions.push({ id: 'check', type: 'check', label: '过牌', amount: 0 })
  }

  const bounds = bettingBounds(state, playerId)
  if (!bounds) return actions
  const seenTargets = []
  presetTargets(state, player, bounds).forEach((preset) => {
    const targetBet = roundChip(Math.min(bounds.maximum, Math.max(bounds.minimum, preset.value)))
    if (targetBet <= state.currentBet || targetBet >= bounds.maximum || seenTargets.indexOf(targetBet) >= 0) return
    seenTargets.push(targetBet)
    actions.push(buildAggressiveAction(state, targetBet, { sizeHint: preset.hint }))
  })

  const allInPrefix = bounds.isEffectiveAllIn ? '有效全下到' : '全下到'
  actions.push(buildAggressiveAction(state, bounds.maximum, {
    id: `allin-${bounds.actionType}-${formatBb(bounds.maximum)}`,
    label: `${allInPrefix} ${formatBb(bounds.maximum)}BB`,
    sizeHint: bounds.isEffectiveAllIn ? '按最短有效筹码' : 'ALL-IN',
    isAllIn: true
  }))
  return actions
}

function getBettingBounds(state, playerId) {
  const bounds = bettingBounds(state, playerId)
  if (!bounds) return null
  let contextLabel = state.currentBet === 0 ? '下注总额' : '加注到总额'
  if (state.street === 'preflop') {
    if (state.raiseCount === 0) contextLabel = preflopLimpCount(state) ? '隔离加注到' : '开池到'
    else if (state.raiseCount === 1) contextLabel = '3-bet 到'
    else contextLabel = '4-bet 到'
  }
  return Object.assign({}, bounds, { contextLabel })
}

function createCustomAction(state, playerId, rawTarget) {
  const bounds = bettingBounds(state, playerId)
  if (!bounds || typeof rawTarget !== 'number' || Number.isNaN(rawTarget)) return null
  const targetBet = roundChip(Math.min(bounds.maximum, Math.max(bounds.minimum, rawTarget)))
  return buildAggressiveAction(state, targetBet, {
    id: `custom-${bounds.actionType}-${formatBb(targetBet)}`,
    sizeHint: '自定义金额',
    isCustom: true
  })
}

function applyAction(inputState, playerId, action) {
  const state = clone(inputState)
  if (state.status !== 'playing' || state.pending[0] !== playerId) return state
  const player = state.players.find((item) => item.id === playerId)
  const available = getAvailableActions(state, playerId)
  let selected = available.find((item) => item.id === action.id || (
    item.type === action.type && (!action.targetBet || item.targetBet === action.targetBet)
  ))
  if (!selected && action.isCustom) selected = createCustomAction(state, playerId, action.targetBet)
  if (!selected) return state

  state.pending.shift()
  const callAmount = roundChip(Math.max(0, state.currentBet - player.streetBet))
  if (selected.type === 'fold') {
    player.folded = true
    logAction(state, player, 'fold', '弃牌', 0)
  } else if (selected.type === 'check') {
    logAction(state, player, 'check', '过牌', 0)
  } else if (selected.type === 'call') {
    const amount = commitChips(state, player, callAmount)
    logAction(state, player, 'call', `跟注 ${formatBb(amount)}BB`, amount)
  } else {
    const previousBet = state.currentBet
    const amount = commitChips(state, player, selected.targetBet - player.streetBet)
    state.currentBet = player.streetBet
    state.lastRaiseSize = roundChip(state.currentBet - previousBet)
    state.raiseCount += 1
    const actionType = previousBet === 0 ? 'bet' : 'raise'
    logAction(state, player, actionType, selected.label, amount)
    state.pending = orderedPlayersFromSeat(state, (player.seatIndex + 1) % state.players.length)
      .filter((item) => !item.folded && !item.allIn && item.id !== player.id && item.streetBet < state.currentBet)
      .map((item) => item.id)
  }

  afterAction(state)
  return state
}

function startHand(table, handNumber) {
  const players = clone(table.players)
  players.forEach((player) => {
    if (player.stack < 10) player.stack = 100
    player.holeCards = []
    player.folded = false
    player.allIn = false
    player.streetBet = 0
    player.totalContribution = 0
    player.actionLabel = ''
    player.actionTone = ''
  })
  const buttonSeat = (table.buttonSeat + 1) % players.length
  assignPositions(players, buttonSeat)
  const deck = shuffleDeck()
  for (let round = 0; round < 2; round += 1) {
    orderedPlayersFromSeat({ players }, (buttonSeat + 1) % players.length)
      .forEach((player) => player.holeCards.push(deck.pop()))
  }

  const state = {
    handNumber,
    status: 'playing',
    street: 'preflop',
    streetLabel: STREET_LABELS.preflop,
    players,
    buttonSeat,
    deck,
    board: [],
    pot: 0,
    currentBet: 1,
    lastRaiseSize: 1,
    raiseCount: 0,
    pending: [],
    actionLog: [],
    actionCounter: 0,
    revealAll: false,
    result: null,
    handStartHeroStack: players.find((player) => player.isHero).stack
  }
  const smallBlind = seatByPosition(state, 'SB')
  const bigBlind = seatByPosition(state, 'BB')
  commitChips(state, smallBlind, 0.5)
  logAction(state, smallBlind, 'blind', '小盲 0.5BB', 0.5)
  commitChips(state, bigBlind, 1)
  logAction(state, bigBlind, 'blind', '大盲 1BB', 1)
  const firstSeat = (bigBlind.seatIndex + 1) % players.length
  state.pending = orderedPlayersFromSeat(state, firstSeat)
    .filter((player) => !player.folded && !player.allIn)
    .map((player) => player.id)
  return state
}

function handStrengthPreflop(cards) {
  const first = cardRankValue(cards[0])
  const second = cardRankValue(cards[1])
  const high = Math.max(first, second)
  const low = Math.min(first, second)
  if (first === second) return Math.min(1, 0.46 + high / 25)
  let score = (high + low) / 32
  if (cards[0].charAt(1) === cards[1].charAt(1)) score += 0.08
  const gap = high - low
  if (gap === 1) score += 0.08
  else if (gap === 2) score += 0.04
  if (high === 14) score += 0.08
  return Math.max(0, Math.min(1, score))
}

function analyzeDraws(holeCards, board) {
  const cards = holeCards.concat(board)
  const suitCounts = {}
  cards.forEach((card) => { suitCounts[card.charAt(1)] = (suitCounts[card.charAt(1)] || 0) + 1 })
  const flushSuit = Object.keys(suitCounts).find((suit) => suitCounts[suit] === 4 && holeCards.some((card) => card.charAt(1) === suit))
  const uniqueRanks = Array.from(new Set(cards.map(cardRankValue)))
  if (uniqueRanks.indexOf(14) >= 0) uniqueRanks.push(1)
  let straightDraw = false
  for (let high = 14; high >= 5; high -= 1) {
    const needed = [high, high - 1, high - 2, high - 3, high - 4]
    const hits = needed.filter((rank) => uniqueRanks.indexOf(rank) >= 0)
    if (hits.length === 4) straightDraw = true
  }
  return {
    flushDraw: Boolean(flushSuit),
    straightDraw,
    hasDraw: Boolean(flushSuit) || straightDraw
  }
}

function postflopStrength(player, state) {
  const evaluation = evaluateBest(player.holeCards.concat(state.board))
  const draws = analyzeDraws(player.holeCards, state.board)
  let score = evaluation ? evaluation.category / 8 : 0
  if (evaluation && evaluation.category === 1) score = 0.42
  if (evaluation && evaluation.category === 2) score = 0.64
  if (evaluation && evaluation.category === 3) score = 0.75
  if (draws.hasDraw && score < 0.58) score += 0.14
  return Math.min(1, score)
}

function chooseRandom(values) {
  return values[Math.floor(Math.random() * values.length)]
}

function chooseAggressiveAction(actions, strength, aggression, player, state) {
  const standardActions = actions.filter((action) => !action.isAllIn)
  const allInAction = actions.find((action) => action.isAllIn)
  if (allInAction) {
    const spr = player.stack / Math.max(state.pot, 1)
    const effectiveTarget = allInAction.targetBet
    const shortPreflop = state.street === 'preflop' && effectiveTarget <= 15
    const lowPostflopSpr = state.street !== 'preflop' && spr <= 1.5
    if ((shortPreflop || lowPostflopSpr) && strength >= 0.76 && Math.random() < 0.24 + aggression * 0.36) {
      return allInAction
    }
  }
  return standardActions.length ? chooseRandom(standardActions) : allInAction
}

function decideOpponentAction(state, playerId) {
  return pokerBot.decideOpponentAction(state, playerId, {
    getAvailableActions,
    evaluateBest,
    compareVectors,
    analyzeDraws,
    activePlayers
  })
}

function heroPlayer(state) {
  return state.players.find((player) => player.isHero)
}

function nextActor(state) {
  return state.pending.length ? state.players.find((player) => player.id === state.pending[0]) : null
}

function tableFromState(state) {
  return {
    players: state.players.map((player) => makePlayer({
      id: player.id,
      name: player.name,
      avatar: player.avatar,
      isHero: player.isHero,
      profile: player.profile,
      stack: player.stack
    }, player.seatIndex)),
    buttonSeat: state.buttonSeat,
    sessionStartingHeroStack: 100
  }
}

module.exports = {
  RANKS,
  SUITS,
  STREET_LABELS,
  CATEGORY_NAMES,
  createDeck,
  cardView,
  evaluateFive,
  evaluateBest,
  compareVectors,
  createTable,
  startHand,
  getAvailableActions,
  getBettingBounds,
  createCustomAction,
  applyAction,
  decideOpponentAction,
  analyzeDraws,
  handStrengthPreflop,
  preflopQuality: pokerBot.preflopQuality,
  heroPlayer,
  nextActor,
  tableFromState,
  activePlayers
}
