const test = require('node:test')
const assert = require('node:assert/strict')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { readFileSync, existsSync } = require('node:fs')
const { resolve } = require('node:path')
const children = ({ children }) => children
const ports = {
  'react/jsx-runtime': require('react/jsx-runtime'),
  'next/navigation': { useRouter: () => ({}) },
  'next/link': { default: 'a' },
  '../../lib/format': { money: String, label: String },
  '../../components/ui': { Page: children, Empty: children, Section: ({ title, children }) => React.createElement('section', null, React.createElement('h2', null, title), children), Meta: children,
    Row: ({ href, children }) => React.createElement('a', { href }, children), Tabs: () => null, Stat: ({ name, value }) => React.createElement('div', null, name, ': ', value) },
  '../../records/RecordForm': { RecordForm: () => 'Add customer' },
}
function load(name) {
  const fileName = resolve(__dirname, '../features/platform/customers/screens', name + '.tsx')
  if (!existsSync(fileName)) return {}
  const { outputText } = ts.transpileModule(readFileSync(fileName, 'utf8'), { fileName,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } })
  const exports = {}
  Function('exports', 'require', outputText)(exports, key => { assert.ok(Object.hasOwn(ports, key), key); return ports[key] })
  return exports
}
const reads = []
let result, role
ports['../../lib/server'] = {
  viewer: async () => ({ id: 'staff', can: key => key === role }), company: async () => ({ currencyCode: 'USD' }),
  q: async (_, { w }) => { reads.push(w); if (!result) throw Error('private diagnostic'); return result },
}
ports['./DirectoryRetry'] = load('DirectoryRetry')
const page = load('CustomersPage').default
const draw = async sp => renderToStaticMarkup(await page({ searchParams: Promise.resolve(sp) }))
const filters = { q: ' A&B ', type: 'farm', next: 'extraneous' }
test('read failures offer only the effective filters, not a role verdict or a search miss', async () => {
  result = null
  role = 'canManageQuotes'
  const html = await draw(filters)
  assert.match(html, /Customers could not be loaded/)
  assert.match(html, /href="\/dashboard\/platform\/customers\?q=A%26B&amp;type=farm"/)
  assert.doesNotMatch(html, /extraneous|diagnostic|Your role|Nobody matches|No customers yet|Add customer/)
  assert.equal(reads.at(-1).OR[0].name.contains, 'A&B')
  assert.equal(reads.at(-1).type.equals, 'farm')
})
test('bad filters never broaden to a directory read', async () => {
  const before = reads.length
  for (const sp of [{ q: ['a', 'b'] }, { type: ['farm', 'household'] }, { q: '\ud800' }]) {
    const html = await draw(sp)
    assert.match(html, /Invalid customer filters/)
    assert.doesNotMatch(html, /Retry/)
  }
  assert.equal(reads.length, before)
})
test('successful empty, miss and populated results stay distinct; permission gates add', async () => {
  role = 'canManageQuotes'
  result = { total: 0, customers: [] }
  assert.match(await draw({}), /No customers yet/)
  const miss = await draw(filters)
  assert.match(miss, /Nobody matches/)
  assert.doesNotMatch(miss, /Retry|Add customer/)
  role = 'canManageTickets'
  result = { total: 1, customers: [{ id: 'one', name: 'Farm', sites: [], storeCreditAmount: 0 }] }
  const html = await draw(filters)
  assert.match(html, /href="\/dashboard\/platform\/customers\/one"/)
  assert.match(html, /Add customer/)
  assert.doesNotMatch(html, /Retry|Nobody matches/)
})

test('type-only zero is scoped even when other customers exist', async () => {
  result = { total: 48, customers: [] }
  const html = await draw({ type: 'farm' })
  assert.match(html, /No customers of this type/)
  assert.doesNotMatch(html, /No customers yet/)
  assert.match(html, /All customers: 48/)
  assert.match(html, /With a system in view: 0<\/div>/)
})

test('directory total is not a match count or a system count', async () => {
  const customers = Array.from({ length: 100 }, (_, i) => ({
    id: String(i), sites: [], systemsCount: i === 0 ? 1 : 0, ticketsCount: 0, storeCreditAmount: 0,
  }))
  result = { total: 100, customers }
  assert.match(await draw({}), /<h2>100 customers<\/h2>/)
  result.total = 105
  assert.match(await draw({}), /Showing 100 of 105 customers/)
  for (const sp of [{ q: 'A' }, { type: 'farm' }, filters]) {
    const html = await draw(sp)
    assert.match(html, /First 100 matches/)
    assert.match(html, /With a system in view: 1<\/div>/)
  }
  result.customers = customers.slice(0, 1)
  assert.match(await draw(filters), /<h2>1 customer<\/h2>/)
})
