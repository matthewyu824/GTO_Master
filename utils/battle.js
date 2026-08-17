const strategy = require('./strategy')

const POSITION_CYCLE = ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO']
const SLOT_CLASSES = [
  'seat-bottom',
  'seat-bottom-left',
  'seat-top-left',
  'seat-top',
  'seat-top-right',
  'seat-bottom-right'
]
const OPPONENT_NAMES = ['老周', 'Mika', '北风', 'Nova', '老K', '小满', 'Seven', '阿树', 'River', '青禾']

const PRE_ACTIONS = {
  'cash6-btn-rfi': [
    { position: 'UTG', actionId: 'fold', label: '弃牌' },
    { position: 'HJ', actionId: 'fold', label: '弃牌' },
    { position: 'CO', actionId: 'fold', label: '弃牌' }
  ],
  'cash6-co-rfi': [
    { position: 'UTG', actionId: 'fold', label: '弃牌' },
    { position: 'HJ', actionId: 'fold', label: '弃牌' }
  ],
  'cash6-bb-vs-btn': [
    { position: 'UTG', actionId: 'fold', label: '弃牌' },
    { position: 'HJ', actionId: 'fold', label: '弃牌' },
    { position: 'CO', actionId: 'fold', label: '弃牌' },
    { position: 'BTN', actionId: 'raise', label: '加注 2.5BB' },
    { position: 'SB', actionId: 'fold', label: '弃牌' }
  ],
  'cash6-sb-vs-btn': [
    { position: 'UTG', actionId: 'fold', label: '弃牌' },
    { position: 'HJ', actionId: 'fold', label: '弃牌' },
    { position: 'CO', actionId: 'fold', label: '弃牌' },
    { position: 'BTN', actionId: 'raise', label: '加注 2.5BB' }
  ]
}

function shuffle(values) {
  const result = values.slice()
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1))
    const current = result[index]
    result[index] = result[target]
    result[target] = current
  }
  return result
}

function createLineup() {
  const types = shuffle(strategy.getOpponentTypes())
  const names = shuffle(OPPONENT_NAMES).slice(0, 5)
  return names.map((name, index) => {
    const profile = types[index % types.length]
    return {
      id: `opponent-${index}-${Date.now()}`,
      name,
      avatar: name.charAt(0).toUpperCase(),
      profile,
      stackBb: randomStack()
    }
  })
}

function relativeOffset(position, heroPosition) {
  const positionIndex = POSITION_CYCLE.indexOf(position)
  const heroIndex = POSITION_CYCLE.indexOf(heroPosition)
  return (positionIndex - heroIndex + POSITION_CYCLE.length) % POSITION_CYCLE.length
}

function randomStack() {
  return Math.round(84 + Math.random() * 54)
}

function buildPlayers(heroPosition, lineup) {
  return POSITION_CYCLE.map((position) => {
    const offset = relativeOffset(position, heroPosition)
    if (offset === 0) {
      return {
        id: 'hero',
        isHero: true,
        position,
        slotClass: SLOT_CLASSES[0],
        name: '你',
        avatar: '我',
        profile: null,
        profileColor: '#D9B56F',
        stackBb: 100,
        actionLabel: '',
        actionTone: ''
      }
    }

    const opponent = lineup[offset - 1]
    return {
      id: opponent.id,
      isHero: false,
      position,
      slotClass: SLOT_CLASSES[offset],
      name: opponent.name,
      avatar: opponent.avatar,
      profile: opponent.profile,
      profileColor: opponent.profile.color,
      stackBb: opponent.stackBb,
      actionLabel: '',
      actionTone: ''
    }
  }).sort((first, second) => {
    return SLOT_CLASSES.indexOf(first.slotClass) - SLOT_CLASSES.indexOf(second.slotClass)
  })
}

function getActionTone(actionId) {
  if (actionId === 'fold') return 'fold'
  if (actionId === 'call') return 'call'
  return 'raise'
}

function actionLikelihood(actionId, profile) {
  if (!profile) return 1
  if (actionId === 'fold') return Math.max(0.2, (100 - profile.tendencies.vpip) / 100)
  if (actionId === 'call') {
    return Math.max(0.15, (profile.tendencies.vpip - profile.tendencies.pfr) / 30)
  }
  return Math.max(0.15, Math.min(1, profile.tendencies.pfr / 38))
}

function scenarioWeight(spot, lineup) {
  const players = buildPlayers(spot.heroPosition, lineup)
  const actions = PRE_ACTIONS[spot.id] || []
  if (!actions.length) return 1
  const product = actions.reduce((weight, action) => {
    const player = players.find((item) => item.position === action.position)
    return weight * actionLikelihood(action.actionId, player ? player.profile : null)
  }, 1)
  return Math.pow(product, 1 / actions.length)
}

function pickQuestionForLineup(lineup, excludeKey) {
  let candidates = []
  strategy.getAllSpots().forEach((spot) => {
    const weight = scenarioWeight(spot, lineup)
    Object.keys(spot.hands).forEach((handId) => {
      candidates.push({
        key: `${spot.id}:${handId}`,
        spot,
        handId,
        hand: strategy.describeHand(spot, handId),
        weight
      })
    })
  })
  if (candidates.length > 1 && excludeKey) {
    candidates = candidates.filter((candidate) => candidate.key !== excludeKey)
  }
  if (!candidates.length) return null

  const totalWeight = candidates.reduce((sum, candidate) => sum + candidate.weight, 0)
  let cursor = Math.random() * totalWeight
  for (let index = 0; index < candidates.length; index += 1) {
    cursor -= candidates[index].weight
    if (cursor <= 0) return candidates[index]
  }
  return candidates[candidates.length - 1]
}

function buildOpponentInsight(question, players) {
  const focusPosition = question.spot.villainPosition || 'BB'
  const focusPlayer = players.find((player) => player.position === focusPosition && !player.isHero)
  if (!focusPlayer) return null
  const tipKey = question.spot.villainPosition ? 'facingOpen' : 'defendingBlind'
  return {
    position: focusPosition,
    playerName: focusPlayer.name,
    typeCode: focusPlayer.profile.code,
    typeName: focusPlayer.profile.name,
    color: focusPlayer.profile.color,
    summary: focusPlayer.profile.summary,
    tip: focusPlayer.profile.tips[tipKey]
  }
}

function createRound(question, lineup, handNumber) {
  const players = buildPlayers(question.spot.heroPosition, lineup)
  const preActions = (PRE_ACTIONS[question.spot.id] || []).map((action, index) => ({
    id: `${handNumber}-${index}`,
    position: action.position,
    actionId: action.actionId,
    label: action.label,
    tone: getActionTone(action.actionId)
  }))
  const gameDefinition = question.spot.gameDefinition
  return {
    players,
    preActions,
    opponentInsight: buildOpponentInsight(question, players),
    tableLabel: `${gameDefinition.tableSize}-MAX · ${question.spot.stackBb}BB`,
    potBb: question.spot.villainPosition ? 4 : 1.5
  }
}

module.exports = {
  POSITION_CYCLE,
  PRE_ACTIONS,
  createLineup,
  createRound,
  getActionTone,
  pickQuestionForLineup
}
