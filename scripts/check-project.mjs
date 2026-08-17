import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(scriptDir, '..')

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolutePath = path.join(directory, entry.name)
    return entry.isDirectory() ? walk(absolutePath) : [absolutePath]
  })
}

function relative(filePath) {
  return path.relative(projectRoot, filePath)
}

function checkJsonFiles(files) {
  files.filter((file) => file.endsWith('.json')).forEach((file) => {
    JSON.parse(fs.readFileSync(file, 'utf8'))
  })
}

function checkPages() {
  const appConfig = JSON.parse(fs.readFileSync(path.join(projectRoot, 'app.json'), 'utf8'))
  const tabPaths = new Set(appConfig.tabBar.list.map((tab) => `/${tab.pagePath}`))
  appConfig.pages.forEach((pagePath) => {
    ;['.js', '.json', '.wxml', '.wxss'].forEach((extension) => {
      assert(fs.existsSync(path.join(projectRoot, `${pagePath}${extension}`)), `${pagePath}${extension} 不存在`)
    })
  })

  appConfig.tabBar.list.forEach((tab) => {
    assert(appConfig.pages.includes(tab.pagePath), `tabBar 页面未在 pages 注册：${tab.pagePath}`)
  })

  walk(path.join(projectRoot, 'pages')).filter((file) => file.endsWith('.js')).forEach((file) => {
    const source = fs.readFileSync(file, 'utf8')
    for (const match of source.matchAll(/wx\.switchTab\(\{\s*url:\s*['"]([^'"]+)['"]/g)) {
      assert(tabPaths.has(match[1]), `${relative(file)} 使用 switchTab 打开非 tabBar 页面：${match[1]}`)
    }
    for (const match of source.matchAll(/wx\.navigateTo\(\{\s*url:\s*['"]([^?'"`]+)[^'"`]*['"]/g)) {
      assert(!tabPaths.has(match[1]), `${relative(file)} 使用 navigateTo 打开 tabBar 页面：${match[1]}`)
    }
  })
}

function checkJavaScript(files) {
  files.filter((file) => file.endsWith('.js')).forEach((file) => {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' })
    const source = fs.readFileSync(file, 'utf8')
    const requirePattern = /require\(['"](\.{1,2}\/[^'"]+)['"]\)/g
    for (const match of source.matchAll(requirePattern)) {
      const base = path.resolve(path.dirname(file), match[1])
      const found = [base, `${base}.js`, `${base}.json`, path.join(base, 'index.js')].some((candidate) => fs.existsSync(candidate))
      assert(found, `${relative(file)} 引用了不存在的模块：${match[1]}`)
    }
  })
}

function checkWxmlHandlers(files) {
  files.filter((file) => file.endsWith('.wxml')).forEach((wxmlFile) => {
    const jsFile = wxmlFile.replace(/\.wxml$/, '.js')
    const wxml = fs.readFileSync(wxmlFile, 'utf8')
    const js = fs.readFileSync(jsFile, 'utf8')
    const handlerPattern = /(?:bind|catch)(?:tap|input|change|confirm|submit)="([A-Za-z_$][\w$]*)"/g
    for (const match of wxml.matchAll(handlerPattern)) {
      const methodPattern = new RegExp(`\\b${match[1]}\\s*\\(`)
      assert(methodPattern.test(js), `${relative(wxmlFile)} 绑定了未实现的方法：${match[1]}`)
    }
  })
}

function checkWxmlTags(files) {
  files.filter((file) => file.endsWith('.wxml')).forEach((wxmlFile) => {
    const source = fs.readFileSync(wxmlFile, 'utf8').replace(/<!--[\s\S]*?-->/g, '')
    const stack = []
    const tagPattern = /<(\/)?([A-Za-z][\w-]*)([^>]*)>/g
    for (const match of source.matchAll(tagPattern)) {
      const closing = Boolean(match[1])
      const tagName = match[2]
      const selfClosing = /\/\s*$/.test(match[3])
      if (selfClosing) continue
      if (!closing) {
        stack.push(tagName)
        continue
      }
      const openingTag = stack.pop()
      assert(openingTag === tagName, `${relative(wxmlFile)} 标签不匹配：${openingTag || '无'} / ${tagName}`)
    }
    assert(stack.length === 0, `${relative(wxmlFile)} 存在未闭合标签：${stack.join(', ')}`)
  })
}

function checkRuntimeData() {
  const runtimePath = path.join(projectRoot, 'data', 'runtime.js')
  assert(fs.existsSync(runtimePath), '缺少 data/runtime.js，请先执行 npm run build:data')
  const runtimeText = fs.readFileSync(runtimePath, 'utf8')
  assert(runtimeText.startsWith('// 本文件由 scripts/build-data.mjs'), 'runtime.js 不是由数据构建脚本生成')
  assert(runtimeText.includes('"spots"'), 'runtime.js 中没有策略 Spot')
  assert(runtimeText.includes('"glossary"'), 'runtime.js 中没有新手术语词典')
}

const files = walk(projectRoot).filter((file) => !file.includes(`${path.sep}.git${path.sep}`))
checkJsonFiles(files)
checkPages()
checkJavaScript(files)
checkWxmlHandlers(files)
checkWxmlTags(files)
checkRuntimeData()

console.log(`项目检查通过：${files.length} 个文件，JSON、页面注册、模块引用、脚本语法、WXML 标签和事件绑定均一致。`)
