const strategy = require('../../utils/strategy')
const battleProfiles = require('../../utils/battle')
const engine = require('../../utils/poker-engine')
const manual = require('../../utils/poker-manual')
const advisor = require('../../utils/poker-advisor')
const storage = require('../../utils/storage')
const glossary = require('../../utils/glossary')

function actionTone(actionType) {
  if (actionType === 'bet' || actionType === 'raise') return 'raise'
  return actionType
}

function formatBb(value) {
  const rounded = Math.round(Number(value) * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

Page({
  timers: [],
  lineup: [],
  table: null,
  gameState: null,
  handRecorded: false,
  handDecisions: [],
  manualViewedThisDecision: false,

  data: {
    handNumber: 0,
    phase: 'opponents',
    phaseLabel: '正在发牌',
    streetLabel: '翻前',
    players: [],
    boardCards: [],
    boardPlaceholders: [0, 1, 2, 3, 4],
    heroCards: [],
    heroPosition: '',
    heroStack: 100,
    pot: 0,
    currentBet: 0,
    actions: [],
    passiveActions: [],
    betActions: [],
    allInAction: null,
    bettingBounds: null,
    customBetVisible: false,
    customBetValue: 0,
    customBetLabel: '',
    actionLog: [],
    activePlayerName: '',
    handResult: null,
    heroDelta: 0,
    lastDecision: null,
    manualVisible: false,
    manualLevel: 1,
    manualGuide: null,
    feedbackVisible: false,
    handReviewVisible: false,
    handReview: null,
    profileVisible: false,
    profilePlayer: null,
    termTipVisible: false,
    termTip: null,
    termTipStyle: '',
    battleStats: storage.getBattleStats()
  },

  onLoad() {
    this.lineup = battleProfiles.createLineup()
    this.table = engine.createTable(this.lineup)
    this.startNewHand()
  },

  onShow() {
    this.setData({ battleStats: storage.getBattleStats() })
  },

  onUnload() {
    this.clearTimers()
  },

  clearTimers() {
    this.timers.forEach((timer) => clearTimeout(timer))
    this.timers = []
  },

  schedule(callback, delay) {
    const timer = setTimeout(callback, delay)
    this.timers.push(timer)
  },

  startNewHand() {
    this.clearTimers()
    if (this.gameState && this.gameState.status === 'complete') {
      this.table = engine.tableFromState(this.gameState)
    }
    const handNumber = this.data.handNumber + 1
    this.gameState = engine.startHand(this.table, handNumber)
    this.handRecorded = false
    this.handDecisions = []
    this.manualViewedThisDecision = false
    this.setData({
      handNumber,
      handResult: null,
      heroDelta: 0,
      lastDecision: null,
      manualVisible: false,
      manualLevel: 1,
      manualGuide: null,
      feedbackVisible: false,
      handReviewVisible: false,
      handReview: null,
      termTipVisible: false,
      termTip: null,
      termTipStyle: '',
      customBetVisible: false,
      bettingBounds: null
    })
    this.syncView('正在发牌')
    this.schedule(() => this.advanceGame(), 650)
  },

  syncView(phaseOverride) {
    const state = this.gameState
    if (!state) return
    const actor = engine.nextActor(state)
    const hero = engine.heroPlayer(state)
    let phase = 'opponents'
    let phaseLabel = phaseOverride || '观察对手行动'
    if (state.status === 'complete') {
      phase = 'complete'
      phaseLabel = '本手结束'
    } else if (actor && actor.isHero) {
      phase = 'hero'
      phaseLabel = '轮到你行动'
    } else if (actor) {
      phaseLabel = `${actor.position} · ${actor.name} 思考中`
    }

    const winners = state.result ? state.result.winners : []
    const players = state.players.map((player) => {
      const reveal = player.isHero || state.revealAll
      return Object.assign({}, player, {
        stackLabel: Math.round(player.stack * 10) / 10,
        cards: player.holeCards.map((card) => Object.assign(engine.cardView(card, !reveal), { key: card })),
        isActor: Boolean(actor && actor.id === player.id),
        isWinner: winners.indexOf(player.id) >= 0,
        profileCode: player.profile ? player.profile.code : ''
      })
    })
    const actions = phase === 'hero' ? engine.getAvailableActions(state, hero.id).map((action) => ({
      id: action.id,
      type: action.type,
      label: action.label,
      sizeHint: action.sizeHint || '',
      targetBet: action.targetBet,
      isAllIn: Boolean(action.isAllIn),
      tone: action.isAllIn ? 'allin' : actionTone(action.type)
    })) : []
    const passiveActions = actions.filter((action) => action.type !== 'bet' && action.type !== 'raise')
    const betActions = actions.filter((action) => (action.type === 'bet' || action.type === 'raise') && !action.isAllIn)
    const allInAction = actions.find((action) => action.isAllIn) || null
    const bettingBounds = phase === 'hero' ? engine.getBettingBounds(state, hero.id) : null
    const customBetValue = bettingBounds
      ? Math.min(bettingBounds.maximum, Math.max(bettingBounds.minimum, betActions.length ? betActions[0].targetBet : bettingBounds.minimum))
      : 0
    const actionLog = state.actionLog.slice(-14).map((item) => Object.assign({}, item, {
      tone: actionTone(item.actionType),
      isStreet: item.actionType === 'street'
    }))

    this.setData({
      phase,
      phaseLabel,
      streetLabel: engine.STREET_LABELS[state.street] || (state.street === 'complete' ? '结束' : '当前街'),
      players,
      boardCards: state.board.map((card) => Object.assign(engine.cardView(card, false), { key: card })),
      boardPlaceholders: Array.from({ length: Math.max(0, 5 - state.board.length) }).map((value, index) => index),
      heroCards: hero.holeCards.map((card) => Object.assign(engine.cardView(card, false), { key: card })),
      heroPosition: hero.position,
      heroStack: Math.round(hero.stack * 10) / 10,
      pot: state.pot,
      currentBet: state.currentBet,
      actions,
      passiveActions,
      betActions,
      allInAction,
      bettingBounds,
      customBetVisible: false,
      customBetValue,
      customBetLabel: bettingBounds ? `${bettingBounds.contextLabel} ${formatBb(customBetValue)}BB` : '',
      actionLog,
      activePlayerName: actor ? actor.name : '',
      handResult: state.result,
      battleStats: storage.getBattleStats()
    })

    if (this.data.manualVisible) this.refreshManual()
  },

  advanceGame() {
    const state = this.gameState
    if (!state || state.status === 'complete') {
      this.finalizeHand()
      return
    }
    const actor = engine.nextActor(state)
    if (!actor) return
    if (actor.isHero) {
      this.manualViewedThisDecision = false
      this.syncView()
      return
    }

    this.syncView()
    this.schedule(() => {
      const action = engine.decideOpponentAction(this.gameState, actor.id)
      if (!action) return
      this.gameState = engine.applyAction(this.gameState, actor.id, action)
      this.syncView()
      if (this.gameState.status === 'complete') this.finalizeHand()
      else this.schedule(() => this.advanceGame(), 430)
    }, 620)
  },

  mapEngineActionToStrategy(actionType, spotId) {
    if (actionType === 'raise' || actionType === 'bet') {
      return spotId === 'cash6-bb-vs-btn' || spotId === 'cash6-sb-vs-btn' ? 'threeBet' : 'raise'
    }
    return actionType
  },

  gradeExactDecision(guide, action) {
    if (!guide || !guide.exactStrategy) return null
    const spot = strategy.getSpot(guide.exactStrategy.spotId)
    const strategyActionId = this.mapEngineActionToStrategy(action.type, spot.id)
    return strategy.evaluateChoice(spot, guide.exactStrategy.handId, strategyActionId)
  },

  chooseAction(event) {
    if (this.data.phase !== 'hero') return
    const actionId = event.currentTarget.dataset.actionId
    const available = engine.getAvailableActions(this.gameState, 'hero')
    const action = available.find((item) => item.id === actionId)
    if (!action) return

    this.submitHeroAction(action)
  },

  toggleCustomBet() {
    if (this.data.phase !== 'hero' || !this.data.bettingBounds) return
    this.setData({ customBetVisible: !this.data.customBetVisible })
  },

  changeCustomBet(event) {
    if (!this.data.bettingBounds) return
    const rawValue = Number(event.detail.value)
    const value = Math.round(Math.min(this.data.bettingBounds.maximum, Math.max(this.data.bettingBounds.minimum, rawValue)) * 10) / 10
    this.setData({
      customBetValue: value,
      customBetLabel: `${this.data.bettingBounds.contextLabel} ${formatBb(value)}BB`
    })
  },

  confirmCustomBet() {
    if (this.data.phase !== 'hero') return
    const action = engine.createCustomAction(this.gameState, 'hero', Number(this.data.customBetValue))
    if (!action) {
      wx.showToast({ title: '当前金额不可用', icon: 'none' })
      return
    }
    this.submitHeroAction(action)
  },

  submitHeroAction(action) {
    if (this.data.phase !== 'hero' || !action) return

    const guide = manual.buildGuide(this.gameState)
    const evaluation = this.gradeExactDecision(guide, action)
    const adviceGrade = evaluation
      ? {
        resultType: evaluation.resultType,
        label: evaluation.resultType === 'correct'
          ? '符合示例最高频行动'
          : (evaluation.resultType === 'acceptable' ? '属于示例混频分支' : '偏离当前示例策略')
      }
      : advisor.gradeAdvice(guide.decisionSupport, action)
    const resultType = adviceGrade.resultType
    const lastDecision = manual.buildDecisionFeedback(guide, action, evaluation, adviceGrade)
    this.handDecisions.push(advisor.buildReviewEntry(guide, action, lastDecision, adviceGrade))

    const decisionRecord = {
      origin: 'battle',
      handNumber: this.data.handNumber,
      street: this.gameState.street,
      spotId: guide.exactStrategy ? guide.exactStrategy.spotId : '',
      handId: guide.handId,
      selectedActionId: action.id,
      selectedActionLabel: action.label,
      selectedFrequency: evaluation ? evaluation.selectedFrequency : null,
      resultType,
      recommendationMode: guide.decisionSupport ? guide.decisionSupport.mode : 'theory',
      recommendedActionLabel: guide.decisionSupport ? guide.decisionSupport.primaryLabel : '',
      equityPct: guide.decisionSupport ? guide.decisionSupport.equity.equityPct : null,
      requiredEquity: guide.decisionSupport ? guide.decisionSupport.requiredEquity : null,
      bluffRange: guide.decisionSupport && guide.decisionSupport.bluff.available
        ? `${guide.decisionSupport.bluff.lowPct}-${guide.decisionSupport.bluff.highPct}`
        : '',
      manualViewed: this.manualViewedThisDecision,
      conceptId: guide.concept.id,
      conceptLabel: guide.concept.label
    }
    storage.recordBattle(decisionRecord)
    if (evaluation) {
      storage.recordTraining(Object.assign({}, decisionRecord, {
        selectedActionId: this.mapEngineActionToStrategy(action.type, guide.exactStrategy.spotId),
        dominantActionId: evaluation.dominantActionId
      }))
    }

    this.gameState = engine.applyAction(this.gameState, 'hero', action)
    this.manualViewedThisDecision = false
    this.setData({ lastDecision, customBetVisible: false, feedbackVisible: true })
    this.syncView()
    if (this.gameState.status === 'complete') this.finalizeHand()
  },

  finalizeHand() {
    if (!this.gameState || this.gameState.status !== 'complete') return
    const hero = engine.heroPlayer(this.gameState)
    const heroDelta = Math.round((hero.stack - this.gameState.handStartHeroStack) * 10) / 10
    const handReview = advisor.buildHandReview(this.handDecisions, this.gameState.result, heroDelta)
    if (!this.handRecorded) {
      storage.recordBattleHand({
        handNumber: this.data.handNumber,
        heroDelta,
        resultType: this.gameState.result.type,
        winnerNames: this.gameState.result.winnerNames,
        heroWon: this.gameState.result.winners.indexOf(hero.id) >= 0,
        reviewScore: handReview.score,
        reviewGrade: handReview.grade,
        decisionCount: handReview.decisionCount,
        wrongCount: handReview.wrongCount,
        reviewSummary: handReview.summary,
        reviewBest: handReview.bestTitle,
        reviewLeak: handReview.leakTitle,
        reviewEntries: handReview.entries
      })
      this.handRecorded = true
    }
    this.setData({ heroDelta, handReview, battleStats: storage.getBattleStats() })
    this.syncView('本手结束')
  },

  refreshManual() {
    const manualGuide = manual.buildGuide(this.gameState)
    if (manualGuide && manualGuide.concept) {
      manualGuide.learningInsight = storage.getBattleLearningInsight(manualGuide.concept.id)
    }
    this.setData({ manualGuide })
  },

  openManual() {
    if (!this.gameState) return
    if (this.data.phase === 'opponents') this.clearTimers()
    this.manualViewedThisDecision = this.data.phase === 'hero' || this.manualViewedThisDecision
    this.setData({ manualVisible: true, manualLevel: 1 })
    this.refreshManual()
  },

  closeManual() {
    this.setData({ manualVisible: false })
    this.resumeAfterOverlay()
  },

  setManualLevel(event) {
    const level = Math.max(1, Math.min(3, Number(event.currentTarget.dataset.level) || 1))
    this.setData({ manualLevel: level })
  },

  revealNextManualLevel() {
    this.setData({ manualLevel: Math.min(3, this.data.manualLevel + 1) })
  },

  openDecisionFeedback() {
    if (!this.data.lastDecision) return
    if (this.data.phase === 'opponents') this.clearTimers()
    this.setData({ feedbackVisible: true })
  },

  closeDecisionFeedback() {
    this.setData({ feedbackVisible: false })
    this.resumeAfterOverlay()
  },

  openHandReview() {
    if (!this.data.handReview) return
    this.setData({ handReviewVisible: true })
  },

  closeHandReview() {
    this.setData({ handReviewVisible: false })
  },

  resumeAfterOverlay() {
    if (!this.gameState || this.gameState.status !== 'playing') return
    if (this.data.manualVisible || this.data.feedbackVisible || this.data.handReviewVisible || this.data.profileVisible || this.data.termTipVisible) return
    const actor = engine.nextActor(this.gameState)
    if (actor && !actor.isHero) this.schedule(() => this.advanceGame(), 260)
  },

  openExactStrategy() {
    const exact = this.data.manualGuide ? this.data.manualGuide.exactStrategy : null
    if (!exact) return
    wx.navigateTo({ url: `/pages/range/range?spotId=${exact.spotId}&handId=${exact.handId}` })
  },

  showProfile(event) {
    const playerId = event.currentTarget.dataset.playerId
    const player = this.data.players.find((item) => item.id === playerId)
    if (!player || player.isHero || !player.profile) return
    if (this.data.phase === 'opponents') this.clearTimers()
    this.setData({ profileVisible: true, profilePlayer: player })
  },

  closeProfile() {
    this.setData({ profileVisible: false, profilePlayer: null })
    this.resumeAfterOverlay()
  },

  showTermTip(event) {
    const detail = event.detail || {}
    const term = glossary.getTerm(detail.termId)
    if (!term) return
    if (this.data.phase === 'opponents') this.clearTimers()
    let windowInfo = { windowWidth: 375, windowHeight: 760 }
    if (typeof wx.getWindowInfo === 'function') windowInfo = wx.getWindowInfo()
    else if (typeof wx.getSystemInfoSync === 'function') windowInfo = wx.getSystemInfoSync()
    const windowWidth = Number(windowInfo.windowWidth || 375)
    const windowHeight = Number(windowInfo.windowHeight || 760)
    const bubbleWidth = Math.min(310, windowWidth - 32)
    const clientX = Number(detail.clientX || windowWidth / 2)
    const clientY = Number(detail.clientY || windowHeight / 2)
    const left = Math.max(16, Math.min(windowWidth - bubbleWidth - 16, clientX - bubbleWidth / 2))
    const estimatedHeight = 224
    const top = clientY > windowHeight * 0.58
      ? Math.max(16, clientY - estimatedHeight - 14)
      : Math.min(windowHeight - estimatedHeight - 16, clientY + 14)
    this.setData({
      termTipVisible: true,
      termTip: term,
      termTipStyle: `left:${Math.round(left)}px;top:${Math.round(top)}px;width:${Math.round(bubbleWidth)}px;`
    })
  },

  hideTermTip() {
    this.setData({ termTipVisible: false, termTip: null, termTipStyle: '' })
    this.resumeAfterOverlay()
  },

  openTermGlossary() {
    if (!this.data.termTip) return
    wx.navigateTo({ url: `/pages/glossary/glossary?termId=${this.data.termTip.id}` })
  },

  noop() {},

  changeLineup() {
    wx.showModal({
      title: '换一桌？',
      content: '当前牌局会结束，并重置为一桌新的模拟对手和 100BB 筹码。',
      confirmText: '换桌',
      confirmColor: '#176B56',
      success: (result) => {
        if (!result.confirm) return
        this.clearTimers()
        this.lineup = battleProfiles.createLineup()
        this.table = engine.createTable(this.lineup)
        this.gameState = null
        this.setData({ handNumber: 0 })
        this.startNewHand()
      }
    })
  }
})
