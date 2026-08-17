const strategy = require('../../utils/strategy')
const storage = require('../../utils/storage')

Page({
  data: {
    stats: storage.getStats(),
    battleStats: storage.getBattleStats(),
    spotCount: 0,
    handCount: 0,
    glossaryCount: 0
  },

  onLoad() {
    const spots = strategy.getAllSpots()
    const handCount = spots.reduce((sum, spot) => sum + Object.keys(spot.hands).length, 0)
    this.setData({
      spotCount: spots.length,
      handCount,
      glossaryCount: strategy.getGlossaryTerms().length
    })
  },

  onShow() {
    this.setData({
      stats: storage.getStats(),
      battleStats: storage.getBattleStats()
    })
  },

  onPullDownRefresh() {
    this.setData({
      stats: storage.getStats(),
      battleStats: storage.getBattleStats()
    })
    wx.stopPullDownRefresh()
  },

  openLibrary() {
    wx.navigateTo({ url: '/pages/library/library' })
  },

  openTrainer() {
    wx.navigateTo({ url: '/pages/trainer/trainer' })
  },

  openBattle() {
    wx.navigateTo({ url: '/pages/battle/battle' })
  },

  openGlossary() {
    wx.navigateTo({ url: '/pages/glossary/glossary' })
  },

  openReview(event) {
    const target = event.currentTarget.dataset.target || 'mistakes'
    wx.setStorageSync('gto_textbook_review_target', target)
    wx.switchTab({ url: '/pages/review/review' })
  }
})
