// node --test tests/shop-filters.test.cjs
const { test } = require('node:test')
const assert = require('node:assert/strict')
const ts = require('typescript')
const fs = require('node:fs')

function load(fileName, modules) {
  const { outputText, diagnostics } = ts.transpileModule(fs.readFileSync(fileName, 'utf8'), {
    fileName, reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  assert.deepEqual(diagnostics, [])
  const exports = {}
  Function('exports', 'require', outputText)(exports, id => id === 'react/jsx-runtime' ? require(id) : modules[id] ?? {})
  return exports
}
const categories = [{ id: 'a', name: 'Spare parts', slug: 'parts' }, { id: 'b', name: 'Lights', slug: 'lights' }]
const systems = [{ id: 'x', name: 'Home', slug: 'home' }, { id: 'y', name: 'Farm', slug: 'farm' }]
const products = [
  { id: '1', category: categories[0], fitsSlugs: ['home'] },
  { id: '2', category: categories[1], fitsSlugs: ['home'] },
  { id: '3', category: categories[0], fitsSlugs: ['farm'] },
]
const screen = load('features/storefront/screens/CatalogScreens.tsx', {
  '../lib/data/store': { getShop: async () => ({ products, categories }), getSystems: async () => systems },
  '../components/ui': { Section: 'section', PageHead: 'header', Empty: 'aside' }, 'next/link': { default: 'a' },
})
const page = load('app/(storefront)/shop/page.tsx', { '@/features/storefront/screens/CatalogScreens': screen })
async function browse(params) {
  const element = await page.default({ searchParams: Promise.resolve(params) })
  const nodes = []
  function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit)
    if (!node?.props) return
    nodes.push(node.props); visit(node.props.children)
  }
  visit(await element.type(element.props))
  return {
    ids: nodes.find(n => n.products)?.products.map(p => p.id) ?? [],
    active: nodes.find(n => n['aria-current'] === 'page')?.children,
    fits: nodes.find(n => n.id === 'fits')?.defaultValue,
    hidden: nodes.find(n => n.name === 'category')?.value,
    lights: nodes.find(n => n.children === 'Lights' && n.href)?.href,
  }
}

test('repeated identical categories still show their products', async () => {
  const view = await browse({ category: ['parts', 'parts'] })
  assert.deepEqual(view.ids, ['1', '3']); assert.equal(view.active, 'Spare parts'); assert.equal(view.hidden, 'parts')
})
test('repeated fits values select one system and keep category links usable', async () => {
  const view = await browse({ fits: ['home', 'home'] })
  assert.deepEqual(view.ids, ['1', '2']); assert.equal(view.fits, 'home'); assert.equal(view.lights, '/shop?category=lights&fits=home')
})
test('conflicting duplicates follow the first value of each single-select filter', async () => {
  const view = await browse({ category: ['parts', 'lights'], fits: ['farm', 'home'] })
  assert.deepEqual(view.ids, ['3']); assert.equal(view.hidden, 'parts'); assert.equal(view.fits, 'farm')
})
test('initial empty filter values mean everything and any system', async () => {
  const view = await browse({ category: ['', 'parts'], fits: ['', 'home'] })
  assert.deepEqual(view.ids, ['1', '2', '3']); assert.equal(view.active, 'Everything'); assert.equal(view.lights, '/shop?category=lights')
})
test('normal combined filters and unfiltered browsing are unchanged', async () => {
  assert.deepEqual((await browse({ category: 'lights', fits: 'home' })).ids, ['2'])
  assert.deepEqual((await browse({})).ids, ['1', '2', '3'])
})
test('unknown filters do not silently widen the catalog', async () => {
  assert.deepEqual((await browse({ fits: 'missing' })).ids, [])
  assert.deepEqual((await browse({ category: ['missing', 'parts'] })).ids, [])
})
