const strategy = require('../../utils/strategy')

function searchableText(term) {
  return [
    term.title,
    term.english,
    term.summary,
    term.meaning,
    term.example,
    term.warning
  ].concat(term.aliases || []).join(' ').toLowerCase()
}

Page({
  expandedIds: {
    equity: true,
    'required-equity': true,
    'bluff-range': true
  },

  allTerms: [],

  data: {
    categories: [],
    activeCategory: 'all',
    query: '',
    visibleTerms: [],
    resultCount: 0,
    totalCount: 0
  },

  onLoad(options) {
    const sourceCategories = strategy.getGlossaryCategories()
    this.allTerms = strategy.getGlossaryTerms().map((term) => {
      const category = sourceCategories.find((item) => item.id === term.category)
      return Object.assign({}, term, {
        categoryLabel: category ? category.label : '',
        searchText: searchableText(term)
      })
    })
    const focusedTerm = options && options.termId
      ? this.allTerms.find((term) => term.id === options.termId)
      : null
    if (focusedTerm) this.expandedIds[focusedTerm.id] = true
    this.setData({
      categories: [{ id: 'all', label: '全部术语', shortLabel: '全部', icon: '全' }].concat(sourceCategories),
      totalCount: this.allTerms.length,
      query: focusedTerm ? focusedTerm.title : ''
    })
    this.refreshTerms()
  },

  refreshTerms() {
    const categoryId = this.data.activeCategory
    const query = String(this.data.query || '').trim().toLowerCase()
    const terms = this.allTerms
      .filter((term) => categoryId === 'all' || term.category === categoryId)
      .filter((term) => !query || term.searchText.indexOf(query) >= 0)
      .map((term) => Object.assign({}, term, { expanded: Boolean(this.expandedIds[term.id]) }))
    this.setData({ visibleTerms: terms, resultCount: terms.length })
  },

  selectCategory(event) {
    const categoryId = event.currentTarget.dataset.categoryId || 'all'
    this.setData({ activeCategory: categoryId }, () => this.refreshTerms())
  },

  searchTerms(event) {
    this.setData({ query: event.detail.value }, () => this.refreshTerms())
  },

  clearSearch() {
    this.setData({ query: '' }, () => this.refreshTerms())
  },

  toggleTerm(event) {
    const termId = event.currentTarget.dataset.termId
    if (!termId) return
    this.expandedIds[termId] = !this.expandedIds[termId]
    this.refreshTerms()
  }
})
