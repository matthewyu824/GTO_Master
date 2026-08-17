const assert = require('node:assert/strict')

let pageDefinition = null
global.Page = (definition) => { pageDefinition = definition }

require('../pages/glossary/glossary')
assert.ok(pageDefinition, '术语词典页面应成功注册')

const page = Object.assign({}, pageDefinition)
page.data = JSON.parse(JSON.stringify(pageDefinition.data))
page.expandedIds = Object.assign({}, pageDefinition.expandedIds)
page.allTerms = []
page.setData = function setData(updates, callback) {
  Object.keys(updates).forEach((key) => { this.data[key] = updates[key] })
  if (callback) callback()
}

page.onLoad()
assert.equal(page.data.categories.length, 7, '词典应包含全部入口和 6 个术语分类')
assert.equal(page.data.totalCount, 47, '词典应加载 47 个新手术语')
assert.equal(page.data.visibleTerms.length, 47, '默认应展示全部术语')
assert.equal(page.data.visibleTerms.find((term) => term.id === 'equity').expanded, true, '权益解释应默认展开')
assert.equal(page.data.visibleTerms.find((term) => term.id === 'required-equity').expanded, true, '跟注门槛解释应默认展开')
assert.equal(page.data.visibleTerms.find((term) => term.id === 'bluff-range').expanded, true, '诈唬区间解释应默认展开')

page.searchTerms({ detail: { value: '诈唬概率' } })
assert.ok(page.data.visibleTerms.some((term) => term.id === 'bluff-range'), '应能通过用户常说的“诈唬概率”找到诈唬区间')

page.searchTerms({ detail: { value: 'SPR' } })
assert.ok(page.data.visibleTerms.some((term) => term.id === 'spr'), '英文缩写搜索应忽略大小写')

page.clearSearch()
page.selectCategory({ currentTarget: { dataset: { categoryId: 'positions' } } })
assert.ok(page.data.visibleTerms.length > 0, '位置分类应包含术语')
assert.ok(page.data.visibleTerms.every((term) => term.category === 'positions'), '分类筛选不应混入其他分类')

page.selectCategory({ currentTarget: { dataset: { categoryId: 'all' } } })
page.toggleTerm({ currentTarget: { dataset: { termId: 'range' } } })
assert.equal(page.data.visibleTerms.find((term) => term.id === 'range').expanded, true, '点击术语应展开白话解释')

console.log('新手术语词典测试通过：核心概率、分类、中文别名、英文缩写、搜索与展开交互均正常。')
