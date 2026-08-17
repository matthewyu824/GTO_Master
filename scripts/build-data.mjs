import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(scriptDir, '..')
const dataDir = path.join(projectRoot, 'data')
const ranks = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2']

function readJson(relativePath) {
  const absolutePath = path.join(dataDir, relativePath)
  return JSON.parse(fs.readFileSync(absolutePath, 'utf8'))
}

function validHands() {
  const values = new Set()
  ranks.forEach((rowRank, rowIndex) => {
    ranks.forEach((columnRank, columnIndex) => {
      if (rowIndex === columnIndex) values.add(`${rowRank}${columnRank}`)
      else if (rowIndex < columnIndex) values.add(`${rowRank}${columnRank}s`)
      else values.add(`${columnRank}${rowRank}o`)
    })
  })
  return values
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function validate(catalog) {
  const gameIds = new Set()
  const sourceIds = new Set()
  const packIds = new Set()
  const spotIds = new Set()
  const opponentTypeIds = new Set()
  const manualCardIds = new Set()
  const glossaryCategoryIds = new Set()
  const glossaryTermIds = new Set()
  const allowedHands = validHands()

  catalog.gameDefinitions.forEach((game) => {
    assert(!gameIds.has(game.id), `重复的 game definition id：${game.id}`)
    gameIds.add(game.id)
  })

  catalog.sources.forEach((source) => {
    assert(!sourceIds.has(source.id), `重复的 source id：${source.id}`)
    sourceIds.add(source.id)
  })

  catalog.opponentTypes.forEach((opponentType) => {
    assert(!opponentTypeIds.has(opponentType.id), `重复的 opponent type id：${opponentType.id}`)
    assert(opponentType.looseness >= 0 && opponentType.looseness <= 100, `${opponentType.id} 的 looseness 越界`)
    assert(opponentType.aggression >= 0 && opponentType.aggression <= 100, `${opponentType.id} 的 aggression 越界`)
    assert(opponentType.tendencies.vpip >= opponentType.tendencies.pfr, `${opponentType.id} 的 VPIP 不应低于 PFR`)
    opponentTypeIds.add(opponentType.id)
  })

  catalog.manualCards.forEach((manualCard) => {
    assert(!manualCardIds.has(manualCard.id), `重复的 manual card id：${manualCard.id}`)
    assert(Array.isArray(manualCard.triggerTags) && manualCard.triggerTags.length > 0, `${manualCard.id} 缺少触发标签`)
    assert(Array.isArray(manualCard.checklist) && manualCard.checklist.length > 0, `${manualCard.id} 缺少检查清单`)
    manualCardIds.add(manualCard.id)
  })

  catalog.glossary.categories.forEach((category) => {
    assert(!glossaryCategoryIds.has(category.id), `重复的 glossary category id：${category.id}`)
    assert(category.label && category.shortLabel, `${category.id} 缺少术语分类名称`)
    glossaryCategoryIds.add(category.id)
  })

  catalog.glossary.terms.forEach((term) => {
    assert(!glossaryTermIds.has(term.id), `重复的 glossary term id：${term.id}`)
    assert(glossaryCategoryIds.has(term.category), `${term.id} 引用了不存在的术语分类`)
    assert(term.title && term.summary && term.meaning && term.example && term.warning, `${term.id} 的新手解释不完整`)
    assert(Array.isArray(term.aliases), `${term.id} 的 aliases 不是数组`)
    glossaryTermIds.add(term.id)
  })

  catalog.packs.forEach((pack) => {
    assert(!packIds.has(pack.id), `重复的 pack id：${pack.id}`)
    assert(gameIds.has(pack.gameDefinitionId), `${pack.id} 引用了不存在的 game definition`)
    assert(sourceIds.has(pack.sourceId), `${pack.id} 引用了不存在的 source`)
    packIds.add(pack.id)

    pack.spots.forEach((spot) => {
      assert(!spotIds.has(spot.id), `重复的 spot id：${spot.id}`)
      spotIds.add(spot.id)
      const actionIds = new Set(spot.actions.map((action) => action.id))
      assert(actionIds.size === spot.actions.length, `${spot.id} 含有重复 action id`)

      Object.entries(spot.hands).forEach(([handId, hand]) => {
        assert(allowedHands.has(handId), `${spot.id} 含有无效手牌：${handId}`)
        const frequencyEntries = Object.entries(hand.frequencies)
        const total = frequencyEntries.reduce((sum, [, value]) => sum + value, 0)
        assert(Math.abs(total - 100) < 0.001, `${spot.id}/${handId} 的频率合计不是 100`)
        frequencyEntries.forEach(([actionId, value]) => {
          assert(actionIds.has(actionId), `${spot.id}/${handId} 引用了未声明行动：${actionId}`)
          assert(value >= 0 && value <= 100, `${spot.id}/${handId}/${actionId} 频率越界`)
        })
      })
    })
  })
}

const index = readJson('index.json')
const gameDefinitionsFile = readJson('game-definitions.json')
const sourcesFile = readJson('sources.json')
const opponentTypesFile = readJson('opponent-types.json')
const manualCardsFile = readJson('manual-cards.json')
const glossaryFile = readJson('glossary.json')
const enabledPackEntries = index.packs
  .filter((entry) => entry.enabled)
  .sort((a, b) => a.order - b.order)
const packs = enabledPackEntries.map((entry) => readJson(entry.file))

enabledPackEntries.forEach((entry, indexPosition) => {
  assert(packs[indexPosition].id === entry.id, `${entry.file} 的 id 与 index.json 不一致`)
})

const catalog = {
  schemaVersion: index.schemaVersion,
  generatedAt: 'build-time',
  gameDefinitions: gameDefinitionsFile.gameDefinitions,
  sources: sourcesFile.sources,
  opponentTypes: opponentTypesFile.opponentTypes,
  manualCards: manualCardsFile.manualCards,
  glossary: glossaryFile,
  packs
}

validate(catalog)

const banner = '// 本文件由 scripts/build-data.mjs 从 data/*.json 生成，请勿手工修改。\n'
const output = `${banner}module.exports = ${JSON.stringify(catalog, null, 2)}\n`
fs.writeFileSync(path.join(dataDir, 'runtime.js'), output, 'utf8')

const spotCount = packs.reduce((sum, pack) => sum + pack.spots.length, 0)
const handCount = packs.reduce(
  (sum, pack) => sum + pack.spots.reduce((spotSum, spot) => spotSum + Object.keys(spot.hands).length, 0),
  0
)
console.log(`数据构建完成：${packs.length} 个策略包，${spotCount} 个 Spot，${handCount} 条手牌策略，${catalog.opponentTypes.length} 种对手类型，${catalog.manualCards.length} 张知识卡，${catalog.glossary.terms.length} 个术语。`)
