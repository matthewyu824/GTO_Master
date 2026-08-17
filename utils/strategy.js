const catalog = require('../data/runtime')

const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2']

function getGameDefinition(gameDefinitionId) {
  return catalog.gameDefinitions.find((game) => game.id === gameDefinitionId) || null
}

function getSource(sourceId) {
  return catalog.sources.find((source) => source.id === sourceId) || null
}

function getPack(packId) {
  return catalog.packs.find((pack) => pack.id === packId) || null
}

function getOpponentTypes() {
  return (catalog.opponentTypes || []).slice()
}

function getManualCards() {
  return (catalog.manualCards || []).slice()
}

function getGlossaryCategories() {
  return catalog.glossary && catalog.glossary.categories ? catalog.glossary.categories.slice() : []
}

function getGlossaryTerms() {
  return catalog.glossary && catalog.glossary.terms ? catalog.glossary.terms.slice() : []
}

function getAllSpots() {
  const spots = []
  catalog.packs.forEach((pack) => {
    const gameDefinition = getGameDefinition(pack.gameDefinitionId)
    const source = getSource(pack.sourceId)
    pack.spots.forEach((spot) => {
      spots.push(Object.assign({}, spot, {
        packId: pack.id,
        packTitle: pack.title,
        packStatus: pack.status,
        disclaimer: pack.disclaimer,
        gameDefinition,
        source
      }))
    })
  })
  return spots.sort((a, b) => a.order - b.order)
}

function getSpot(spotId) {
  return getAllSpots().find((spot) => spot.id === spotId) || null
}

function handIdAt(rowIndex, columnIndex) {
  const rowRank = RANKS[rowIndex]
  const columnRank = RANKS[columnIndex]
  if (rowIndex === columnIndex) return `${rowRank}${columnRank}`
  if (rowIndex < columnIndex) return `${rowRank}${columnRank}s`
  return `${columnRank}${rowRank}o`
}

function getActionMeta(spot, actionId) {
  return spot.actions.find((action) => action.id === actionId) || {
    id: actionId,
    label: actionId,
    shortLabel: actionId,
    color: '#A7AEA9'
  }
}

function describeHand(spot, handId) {
  const strategy = spot && spot.hands ? spot.hands[handId] : null
  if (!strategy) return null

  const frequencyRows = spot.actions.map((action) => ({
    id: action.id,
    label: action.label,
    shortLabel: action.shortLabel,
    color: action.color,
    frequency: strategy.frequencies[action.id] || 0
  }))
  const sorted = frequencyRows.slice().sort((a, b) => b.frequency - a.frequency)
  const positiveActions = sorted.filter((action) => action.frequency > 0)

  return {
    handId,
    frequencies: strategy.frequencies,
    frequencyRows,
    positiveActions,
    dominantAction: sorted[0],
    isMixed: positiveActions.length > 1,
    principle: strategy.principle || spot.defaultPrinciple
  }
}

function cellStyleForHand(hand) {
  if (!hand) return 'background:#E5E2DA;color:#9A9F9B;'
  if (hand.isMixed) {
    const colors = []
    let cursor = 0
    hand.frequencyRows.forEach((action) => {
      if (action.frequency <= 0) return
      const end = cursor + action.frequency
      colors.push(`${action.color} ${cursor}%`, `${action.color} ${end}%`)
      cursor = end
    })
    return `background:linear-gradient(135deg,${colors.join(',')});color:#fff;`
  }
  return `background:${hand.dominantAction.color};color:#fff;`
}

function buildMatrix(spot) {
  return RANKS.map((rank, rowIndex) => ({
    rank,
    cells: RANKS.map((columnRank, columnIndex) => {
      const handId = handIdAt(rowIndex, columnIndex)
      const hand = describeHand(spot, handId)
      return {
        handId,
        hasData: Boolean(hand),
        dominantShortLabel: hand ? hand.dominantAction.shortLabel : '',
        style: cellStyleForHand(hand)
      }
    })
  }))
}

function getLibraryGroups() {
  return catalog.gameDefinitions.map((game) => {
    const packs = catalog.packs.filter((pack) => pack.gameDefinitionId === game.id)
    const spots = []
    packs.forEach((pack) => {
      pack.spots.forEach((spot) => {
        spots.push({
          id: spot.id,
          title: spot.title,
          subtitle: spot.subtitle,
          category: spot.category,
          handCount: Object.keys(spot.hands).length,
          packId: pack.id,
          packStatus: pack.status
        })
      })
    })
    return {
      game,
      packs,
      spots: spots.sort((a, b) => {
        const first = getSpot(a.id)
        const second = getSpot(b.id)
        return first.order - second.order
      })
    }
  })
}

function evaluateChoice(spot, handId, selectedActionId) {
  const hand = describeHand(spot, handId)
  if (!hand) return null
  const selectedFrequency = hand.frequencies[selectedActionId] || 0
  const maxFrequency = Math.max.apply(null, hand.frequencyRows.map((row) => row.frequency))
  let resultType = 'wrong'
  if (selectedFrequency === maxFrequency && selectedFrequency > 0) resultType = 'correct'
  else if (selectedFrequency > 0) resultType = 'acceptable'

  return {
    resultType,
    selectedFrequency,
    dominantActionId: hand.dominantAction.id,
    dominantFrequency: hand.dominantAction.frequency,
    frequencyRows: hand.frequencyRows,
    principle: hand.principle
  }
}

function makeQuestionPool(spotId) {
  const spots = spotId && spotId !== 'all' ? [getSpot(spotId)].filter(Boolean) : getAllSpots()
  const pool = []
  spots.forEach((spot) => {
    Object.keys(spot.hands).forEach((handId) => pool.push({ spotId: spot.id, handId }))
  })
  return pool
}

function pickRandomQuestion(spotId, excludeKey) {
  let pool = makeQuestionPool(spotId)
  if (pool.length > 1 && excludeKey) {
    pool = pool.filter((item) => `${item.spotId}:${item.handId}` !== excludeKey)
  }
  if (!pool.length) return null
  const picked = pool[Math.floor(Math.random() * pool.length)]
  const spot = getSpot(picked.spotId)
  return {
    key: `${picked.spotId}:${picked.handId}`,
    handId: picked.handId,
    spot,
    hand: describeHand(spot, picked.handId)
  }
}

function getCatalog() {
  return catalog
}

module.exports = {
  RANKS,
  getCatalog,
  getGameDefinition,
  getSource,
  getPack,
  getOpponentTypes,
  getManualCards,
  getGlossaryCategories,
  getGlossaryTerms,
  getAllSpots,
  getSpot,
  getActionMeta,
  describeHand,
  buildMatrix,
  getLibraryGroups,
  evaluateChoice,
  pickRandomQuestion
}
