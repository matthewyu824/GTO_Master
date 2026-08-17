const glossary = require('../../utils/glossary')

Component({
  externalClasses: ['term-class'],

  properties: {
    text: {
      type: String,
      value: '',
      observer: 'refreshSegments'
    }
  },

  data: {
    segments: []
  },

  lifetimes: {
    attached() {
      this.refreshSegments(this.data.text)
    }
  },

  methods: {
    refreshSegments(value) {
      this.setData({ segments: glossary.annotateText(value) })
    },

    showTerm(event) {
      const touch = event.changedTouches && event.changedTouches[0]
      this.triggerEvent('termhelp', {
        termId: event.currentTarget.dataset.termId,
        clientX: touch ? touch.clientX : 0,
        clientY: touch ? touch.clientY : 0
      }, { bubbles: true, composed: true })
    }
  }
})
