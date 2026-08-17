const strategy = require('../../utils/strategy')
const storage = require('../../utils/storage')

const TAB_IDS = ['mistakes', 'favorites', 'notes', 'history']

function formatTime(timestamp) {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const pad = (value) => (value < 10 ? `0${value}` : String(value))
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function decorateEntry(entry) {
  const spot = strategy.getSpot(entry.spotId)
  if (!spot) return null
  const hand = strategy.describeHand(spot, entry.handId)
  return Object.assign({}, entry, {
    key: `${entry.spotId}:${entry.handId}`,
    spotTitle: spot.title,
    spotSubtitle: spot.subtitle,
    dominantLabel: hand ? hand.dominantAction.label : '',
    dominantFrequency: hand ? hand.dominantAction.frequency : 0
  })
}

Page({
  data: {
    activeTab: 'mistakes',
    stats: storage.getStats(),
    mistakes: [],
    favorites: [],
    notes: [],
    history: []
  },

  onShow() {
    const requestedTab = wx.getStorageSync('gto_textbook_review_target')
    const activeTab = TAB_IDS.indexOf(requestedTab) >= 0 ? requestedTab : this.data.activeTab
    if (requestedTab) wx.removeStorageSync('gto_textbook_review_target')
    this.refresh(activeTab)
  },

  refresh(activeTab) {
    const state = storage.getState()
    const mistakes = Object.keys(state.mistakes).map((key) => state.mistakes[key])
      .sort((a, b) => b.lastWrongAt - a.lastWrongAt)
      .map((entry) => {
        const decorated = decorateEntry(entry)
        if (!decorated) return null
        const spot = strategy.getSpot(entry.spotId)
        const selectedAction = strategy.getActionMeta(spot, entry.selectedActionId)
        return Object.assign({}, decorated, {
          selectedActionLabel: entry.selectedActionLabel || selectedAction.label,
          timeLabel: formatTime(entry.lastWrongAt)
        })
      })
      .filter(Boolean)

    const favorites = Object.keys(state.favorites).map((key) => state.favorites[key])
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((entry) => Object.assign({}, decorateEntry(entry), { timeLabel: formatTime(entry.createdAt) }))
      .filter((entry) => entry.spotTitle)

    const notes = Object.keys(state.notes).map((key) => state.notes[key])
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((entry) => Object.assign({}, decorateEntry(entry), { timeLabel: formatTime(entry.updatedAt) }))
      .filter((entry) => entry.spotTitle)

    const history = state.trainingRecords.slice(0, 80).map((record) => {
      const decorated = decorateEntry(record)
      if (!decorated) return null
      const resultLabels = {
        correct: '高频行动',
        acceptable: '可接受混频',
        wrong: '错误'
      }
      return Object.assign({}, decorated, {
        resultLabel: resultLabels[record.resultType],
        originLabel: record.origin === 'battle' ? '模拟实战' : 'Trainer',
        timeLabel: formatTime(record.createdAt)
      })
    }).filter(Boolean)

    this.setData({
      activeTab: activeTab || this.data.activeTab,
      stats: storage.getStats(),
      mistakes,
      favorites,
      notes,
      history
    })
  },

  switchTab(event) {
    this.setData({ activeTab: event.currentTarget.dataset.tab })
  },

  openDetail(event) {
    const spotId = event.currentTarget.dataset.spotId
    const handId = event.currentTarget.dataset.handId
    wx.navigateTo({ url: `/pages/range/range?spotId=${spotId}&handId=${handId}` })
  },

  removeMistake(event) {
    const spotId = event.currentTarget.dataset.spotId
    const handId = event.currentTarget.dataset.handId
    wx.showModal({
      title: '移出错题本？',
      content: '训练历史仍会保留，只移除这道待复习错题。',
      confirmText: '移出',
      confirmColor: '#B94B46',
      success: (result) => {
        if (!result.confirm) return
        storage.removeMistake(spotId, handId)
        this.refresh('mistakes')
      }
    })
  },

  removeFavorite(event) {
    const spotId = event.currentTarget.dataset.spotId
    const handId = event.currentTarget.dataset.handId
    storage.toggleFavorite(spotId, handId)
    this.refresh('favorites')
    wx.showToast({ title: '已取消收藏', icon: 'none' })
  },

  resetAllData() {
    wx.showModal({
      title: '清空本地学习数据？',
      content: '训练记录、错题、收藏和个人笔记都将删除，且无法恢复。示例策略不会受影响。',
      confirmText: '确认清空',
      confirmColor: '#B94B46',
      success: (result) => {
        if (!result.confirm) return
        storage.resetAll()
        this.refresh('mistakes')
        wx.showToast({ title: '本地数据已清空', icon: 'none' })
      }
    })
  },

  openTrainer() {
    wx.navigateTo({ url: '/pages/trainer/trainer' })
  }
})
