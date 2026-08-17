const strategy = require('../../utils/strategy')
const storage = require('../../utils/storage')

function handTypeLabel(handId) {
  if (handId.length === 2) return '口袋对子'
  if (handId.endsWith('s')) return '同花手牌'
  return '非同花手牌'
}

Page({
  data: {
    spotOptions: [],
    selectedSpotIndex: 0,
    selectedSpotId: 'all',
    question: null,
    answered: false,
    selectedActionId: '',
    result: null,
    stats: storage.getStats()
  },

  onLoad() {
    const spots = strategy.getAllSpots()
    const state = storage.getState()
    const spotOptions = [{
      id: 'all',
      title: '全部 Spot 随机',
      subtitle: `${spots.length} 个可用场景`
    }].concat(spots.map((spot) => ({
      id: spot.id,
      title: spot.title,
      subtitle: spot.subtitle
    })))
    let selectedSpotIndex = spotOptions.findIndex((option) => option.id === state.settings.trainerSpotId)
    if (selectedSpotIndex < 0) selectedSpotIndex = 0

    this.setData({
      spotOptions,
      selectedSpotIndex,
      selectedSpotId: spotOptions[selectedSpotIndex].id
    })
    this.nextQuestion()
  },

  onShow() {
    this.setData({ stats: storage.getStats() })
  },

  changeSpot(event) {
    const selectedSpotIndex = Number(event.detail.value)
    const selectedSpotId = this.data.spotOptions[selectedSpotIndex].id
    storage.setTrainerSpotId(selectedSpotId)
    this.setData({ selectedSpotIndex, selectedSpotId })
    this.nextQuestion()
  },

  nextQuestion() {
    const excludeKey = this.data.question ? this.data.question.key : ''
    const rawQuestion = strategy.pickRandomQuestion(this.data.selectedSpotId, excludeKey)
    if (!rawQuestion) {
      wx.showToast({ title: '这个分类暂时没有题目', icon: 'none' })
      return
    }

    const question = Object.assign({}, rawQuestion, {
      handType: handTypeLabel(rawQuestion.handId),
      actions: rawQuestion.spot.actions,
      firstRank: rawQuestion.handId.charAt(0),
      secondRank: rawQuestion.handId.charAt(1),
      secondSuit: rawQuestion.handId.endsWith('s') ? '♠' : '♥',
      secondCardRed: !rawQuestion.handId.endsWith('s')
    })
    this.setData({
      question,
      answered: false,
      selectedActionId: '',
      result: null,
      stats: storage.getStats()
    })
  },

  chooseAction(event) {
    if (this.data.answered) return
    const selectedActionId = event.currentTarget.dataset.actionId
    const question = this.data.question
    const evaluation = strategy.evaluateChoice(question.spot, question.handId, selectedActionId)
    if (!evaluation) return

    const selectedAction = strategy.getActionMeta(question.spot, selectedActionId)
    const resultMeta = {
      correct: {
        title: '高频行动',
        copy: `这是该示例策略中的最高频选择（${evaluation.selectedFrequency}%）。`,
        tone: 'correct'
      },
      acceptable: {
        title: '可接受的混频',
        copy: `这是一个有效的低频选择（${evaluation.selectedFrequency}%）。`,
        tone: 'acceptable'
      },
      wrong: {
        title: '需要复习',
        copy: '这个行动在示例策略中的频率为 0%，已自动加入错题本。',
        tone: 'wrong'
      }
    }[evaluation.resultType]

    storage.recordTraining({
      spotId: question.spot.id,
      handId: question.handId,
      selectedActionId,
      selectedActionLabel: selectedAction.label,
      selectedFrequency: evaluation.selectedFrequency,
      resultType: evaluation.resultType,
      dominantActionId: evaluation.dominantActionId
    })

    const result = Object.assign({}, evaluation, resultMeta, {
      selectedActionLabel: selectedAction.label,
      frequencyRows: evaluation.frequencyRows.map((row) => Object.assign({}, row, {
        barStyle: `width:${row.frequency}%;background:${row.color};`
      }))
    })
    this.setData({
      answered: true,
      selectedActionId,
      result,
      stats: storage.getStats()
    })
  },

  openMatrix() {
    if (!this.data.question) return
    wx.navigateTo({
      url: `/pages/range/range?spotId=${this.data.question.spot.id}&handId=${this.data.question.handId}`
    })
  },

  openMistakes() {
    wx.setStorageSync('gto_textbook_review_target', 'mistakes')
    wx.switchTab({ url: '/pages/review/review' })
  }
})
