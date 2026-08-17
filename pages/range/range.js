const strategy = require('../../utils/strategy')
const storage = require('../../utils/storage')

Page({
  data: {
    spot: null,
    matrix: [],
    handCount: 0,
    selectedHandId: '',
    selectedHand: null,
    detailVisible: false,
    noteDraft: '',
    favorite: false
  },

  onLoad(options) {
    const spot = strategy.getSpot(options.spotId)
    if (!spot) {
      wx.showToast({ title: '没有找到这个 Spot', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 800)
      return
    }

    const viewSpot = Object.assign({}, spot, {
      gameTags: spot.gameDefinition ? spot.gameDefinition.tags : []
    })
    this.setData({
      spot: viewSpot,
      matrix: strategy.buildMatrix(spot),
      handCount: Object.keys(spot.hands).length
    })
    wx.setNavigationBarTitle({ title: spot.title })

    if (options.handId) this.openHandById(options.handId)
  },

  onShow() {
    if (!this.data.selectedHandId || !this.data.spot) return
    this.setData({
      favorite: storage.isFavorite(this.data.spot.id, this.data.selectedHandId),
      noteDraft: storage.getNote(this.data.spot.id, this.data.selectedHandId)
    })
  },

  selectHand(event) {
    const handId = event.currentTarget.dataset.handId
    const hasData = event.currentTarget.dataset.hasData
    if (!hasData) {
      wx.showToast({ title: '演示策略暂未收录这手牌', icon: 'none' })
      return
    }
    this.openHandById(handId)
  },

  openHandById(handId) {
    const hand = strategy.describeHand(this.data.spot, handId)
    if (!hand) return
    const selectedHand = Object.assign({}, hand, {
      frequencyRows: hand.frequencyRows.map((row) => Object.assign({}, row, {
        barStyle: `width:${row.frequency}%;background:${row.color};`
      }))
    })
    this.setData({
      selectedHandId: handId,
      selectedHand,
      favorite: storage.isFavorite(this.data.spot.id, handId),
      noteDraft: storage.getNote(this.data.spot.id, handId),
      detailVisible: true
    })
  },

  closeDetail() {
    this.setData({ detailVisible: false })
  },

  noop() {},

  toggleFavorite() {
    const favorite = storage.toggleFavorite(this.data.spot.id, this.data.selectedHandId)
    this.setData({ favorite })
    wx.showToast({ title: favorite ? '已收藏' : '已取消收藏', icon: 'none' })
  },

  updateNote(event) {
    this.setData({ noteDraft: event.detail.value })
  },

  saveNote() {
    const noteDraft = storage.saveNote(this.data.spot.id, this.data.selectedHandId, this.data.noteDraft)
    this.setData({ noteDraft })
    wx.showToast({ title: noteDraft ? '笔记已保存' : '空笔记已移除', icon: 'none' })
  }
})
