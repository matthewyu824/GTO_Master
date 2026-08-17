const STORAGE_KEY = 'gto_textbook_state_v1'
const MAX_TRAINING_RECORDS = 1000
const MAX_BATTLE_RECORDS = 1000
const MAX_BATTLE_HANDS = 500

function freshState() {
  return {
    schemaVersion: 1,
    trainingRecords: [],
    battleRecords: [],
    battleHands: [],
    mistakes: {},
    favorites: {},
    notes: {},
    settings: {
      trainerSpotId: 'all'
    }
  }
}

function normalizeState(rawState) {
  const defaults = freshState()
  if (!rawState || typeof rawState !== 'object') return defaults
  return {
    schemaVersion: 1,
    trainingRecords: Array.isArray(rawState.trainingRecords) ? rawState.trainingRecords : [],
    battleRecords: Array.isArray(rawState.battleRecords) ? rawState.battleRecords : [],
    battleHands: Array.isArray(rawState.battleHands) ? rawState.battleHands : [],
    mistakes: rawState.mistakes && typeof rawState.mistakes === 'object' ? rawState.mistakes : {},
    favorites: rawState.favorites && typeof rawState.favorites === 'object' ? rawState.favorites : {},
    notes: rawState.notes && typeof rawState.notes === 'object' ? rawState.notes : {},
    settings: Object.assign({}, defaults.settings, rawState.settings || {})
  }
}

function getState() {
  try {
    return normalizeState(wx.getStorageSync(STORAGE_KEY))
  } catch (error) {
    return freshState()
  }
}

function setState(state) {
  wx.setStorageSync(STORAGE_KEY, normalizeState(state))
}

function ensureInitialized() {
  const state = getState()
  setState(state)
  return state
}

function strategyKey(spotId, handId) {
  return `${spotId}:${handId}`
}

function recordTraining(record) {
  const state = getState()
  const now = Date.now()
  const completeRecord = Object.assign({ id: `${now}-${Math.random().toString(16).slice(2)}`, createdAt: now }, record)
  state.trainingRecords.unshift(completeRecord)
  state.trainingRecords = state.trainingRecords.slice(0, MAX_TRAINING_RECORDS)

  if (record.resultType === 'wrong') {
    const key = strategyKey(record.spotId, record.handId)
    const current = state.mistakes[key] || {
      spotId: record.spotId,
      handId: record.handId,
      count: 0,
      firstWrongAt: now
    }
    state.mistakes[key] = Object.assign({}, current, {
      count: current.count + 1,
      selectedActionId: record.selectedActionId,
      selectedActionLabel: record.selectedActionLabel,
      lastWrongAt: now
    })
  }

  setState(state)
  return completeRecord
}

function recordBattle(record) {
  const state = getState()
  const now = Date.now()
  const completeRecord = Object.assign({ id: `battle-${now}-${Math.random().toString(16).slice(2)}`, createdAt: now }, record)
  state.battleRecords.unshift(completeRecord)
  state.battleRecords = state.battleRecords.slice(0, MAX_BATTLE_RECORDS)
  setState(state)
  return completeRecord
}

function recordBattleHand(record) {
  const state = getState()
  const now = Date.now()
  const completeRecord = Object.assign({ id: `hand-${now}-${Math.random().toString(16).slice(2)}`, createdAt: now }, record)
  state.battleHands.unshift(completeRecord)
  state.battleHands = state.battleHands.slice(0, MAX_BATTLE_HANDS)
  setState(state)
  return completeRecord
}

function toggleFavorite(spotId, handId) {
  const state = getState()
  const key = strategyKey(spotId, handId)
  if (state.favorites[key]) delete state.favorites[key]
  else state.favorites[key] = { spotId, handId, createdAt: Date.now() }
  setState(state)
  return Boolean(state.favorites[key])
}

function isFavorite(spotId, handId) {
  return Boolean(getState().favorites[strategyKey(spotId, handId)])
}

function saveNote(spotId, handId, text) {
  const state = getState()
  const key = strategyKey(spotId, handId)
  const trimmed = String(text || '').trim()
  if (!trimmed) delete state.notes[key]
  else state.notes[key] = { spotId, handId, text: trimmed, updatedAt: Date.now() }
  setState(state)
  return trimmed
}

function getNote(spotId, handId) {
  const note = getState().notes[strategyKey(spotId, handId)]
  return note ? note.text : ''
}

function removeMistake(spotId, handId) {
  const state = getState()
  delete state.mistakes[strategyKey(spotId, handId)]
  setState(state)
}

function setTrainerSpotId(spotId) {
  const state = getState()
  state.settings.trainerSpotId = spotId || 'all'
  setState(state)
}

function getStats() {
  const state = getState()
  const records = state.trainingRecords
  const correct = records.filter((record) => record.resultType === 'correct').length
  const acceptable = records.filter((record) => record.resultType === 'acceptable').length
  const wrong = records.filter((record) => record.resultType === 'wrong').length
  const score = records.length ? Math.round(((correct + acceptable * 0.5) / records.length) * 100) : 0
  return {
    total: records.length,
    correct,
    acceptable,
    wrong,
    score,
    mistakeCount: Object.keys(state.mistakes).length,
    favoriteCount: Object.keys(state.favorites).length,
    noteCount: Object.keys(state.notes).length
  }
}

function getBattleStats() {
  const state = getState()
  const records = state.battleRecords
  const hands = state.battleHands
  const correct = records.filter((record) => record.resultType === 'correct').length
  const acceptable = records.filter((record) => record.resultType === 'acceptable').length
  const wrong = records.filter((record) => record.resultType === 'wrong').length
  const graded = correct + acceptable + wrong
  const score = graded ? Math.round(((correct + acceptable * 0.5) / graded) * 100) : 0
  return {
    total: records.length,
    handCount: hands.length,
    netBb: roundToOne(hands.reduce((sum, hand) => sum + (hand.heroDelta || 0), 0)),
    graded,
    correct,
    acceptable,
    wrong,
    score
  }
}

function getBattleLearningInsight(conceptId) {
  if (!conceptId) return null
  const records = getState().battleRecords
    .filter((record) => record.conceptId === conceptId)
    .slice(0, 20)
  const graded = records.filter((record) => record.resultType !== 'ungraded')
  const wrong = graded.filter((record) => record.resultType === 'wrong').length
  if (graded.length >= 3 && wrong >= 2 && wrong / graded.length >= 0.5) {
    return {
      tone: 'warning',
      title: '这是你的近期薄弱节点',
      copy: `最近 ${graded.length} 次同类可判定决策中有 ${wrong} 次偏离示例基线，建议先停在一级提示自行回答，再逐级展开。`
    }
  }
  if (records.length >= 4) {
    const viewed = records.filter((record) => record.manualViewed).length
    if (viewed / records.length >= 0.75) {
      return {
        tone: 'neutral',
        title: '尝试减少提示依赖',
        copy: `最近 ${records.length} 次同类决策中多数打开了手册；本次可以先口述理由，再查看三级建议。`
      }
    }
  }
  return null
}

function roundToOne(value) {
  return Math.round(value * 10) / 10
}

function resetAll() {
  setState(freshState())
}

module.exports = {
  STORAGE_KEY,
  ensureInitialized,
  getState,
  setState,
  strategyKey,
  recordTraining,
  recordBattle,
  recordBattleHand,
  toggleFavorite,
  isFavorite,
  saveNote,
  getNote,
  removeMistake,
  setTrainerSpotId,
  getStats,
  getBattleStats,
  getBattleLearningInsight,
  resetAll
}
