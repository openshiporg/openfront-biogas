const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')

function load(fileName, imports) {
  const { outputText, diagnostics } = ts.transpileModule(fs.readFileSync(fileName, 'utf8'), {
    fileName, reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  })
  assert.equal(diagnostics.length, 0)
  const out = {}
  Function('exports', 'require', outputText)(out, id => imports[id] ?? {})
  return out
}

// Exercise both the catalog reader and the screen. gqlOrNull returns null on GraphQL failure.
function screens(result) {
  const store = load('features/storefront/lib/data/store.ts', {
    react: { cache: fn => fn },
    './client': { gqlOrNull: async (_, variables) => variables?.slug === 'item' ? result : null },
  })
  return load('features/storefront/screens/CatalogScreens.tsx', {
    'react/jsx-runtime': require('react/jsx-runtime'), 'next/link': { default: 'link' },
    'next/navigation': { notFound() { throw new Error('404') } },
    '../lib/data/store': store, '../lib/format': { money: () => '', word: s => s },
    '../components/PartArt': { partImage: () => null },
    '../components/ui': { PageHead: 'head', Section: 'section' },
  })
}
function find(node, type) {
  if (Array.isArray(node)) return node.flatMap(child => find(child, type))
  if (!node?.props) return []
  return node.type === type ? [node.props] : find(node.props.children, type)
}

for (const [screen, back, type] of [['SystemScreen', '/systems', 'digester_kit'], ['PartScreen', '/shop', 'part']]) {
  const render = result => screens(result)[screen]({ slug: 'item' })
  test(`${screen}: failed or incomplete read offers retry and catalog navigation, not 404`, async () => {
    for (const result of [null, {}, { products: null }, { products: {} }, { products: [null] }, { products: [{ slug: 'item' }] }, { products: [{ id: '1', slug: 'other' }] }]) {
      const view = await render(result)
      assert.equal(find(view, 'p').some(p => p.role === 'alert'), true)
      const retry = find(view, 'a').find(a => a.children === 'Try again')
      assert.equal(retry.href, '')
      assert.ok(find(view, 'link').some(a => a.href === back))
    }
  })
  test(`${screen}: a successful empty lookup still returns not found`, async () => {
    await assert.rejects(render({ products: [] }), /^Error: 404$/)
  })
  test(`${screen}: a successful read renders the requested product`, async () => {
    const view = await render({ products: [{ id: '1', slug: 'item', type, name: 'Item' }] })
    assert.equal(find(view, 'head')[0].title, 'Item')
    assert.ok(!find(view, 'p').some(p => p.role === 'alert'))
  })
}
