const strategy = require('../../utils/strategy')

Page({
  data: {
    groups: []
  },

  onLoad() {
    this.setData({ groups: strategy.getLibraryGroups() })
  },

  openSpot(event) {
    const spotId = event.currentTarget.dataset.spotId
    if (!spotId) return
    wx.navigateTo({ url: `/pages/range/range?spotId=${spotId}` })
  },

  showPlaceholder() {
    wx.showToast({ title: '已预留，等待导入策略', icon: 'none' })
  }
})
