// Run with npm run test:node. Exercise the actual form handlers with deferred area reads.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const ts = require('typescript')
const source = require('node:fs').readFileSync('features/storefront/components/QuoteRequest.tsx', 'utf8')
const compiled = ts.transpileModule(source, {
  fileName: 'QuoteRequest.tsx', reportDiagnostics: true,
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
})
assert.deepEqual(compiled.diagnostics, [])

function form() {
  const state = [], effects = [], sent = []
  let index, timer, response, tree
  const hooks = {
    useState(initial) {
      const id = index++
      if (!(id in state)) state[id] = initial
      return [state[id], value => { state[id] = typeof value === 'function' ? value(state[id]) : value }]
    },
    useEffect(effect, deps) {
      const id = index++, last = effects[id]
      if (last && deps.every((v, i) => Object.is(last.deps[i], v))) return
      last?.cleanup?.()
      effects[id] = { deps, cleanup: effect() }
    },
    useTransition: () => [false, task => task()],
  }
  const modules = {
    react: hooks, 'react/jsx-runtime': require('react/jsx-runtime'), 'next/link': {},
    '../lib/format': {}, './Art': { Arrow: 'arrow', Check: 'check' },
    './client': { Field: 'field', FormError: 'error', useKey: () => ['key', () => {}] },
    './SlotPicker': { SlotPicker: 'picker' },
    '../lib/actions': {
      checkAreaAction: () => response,
      submitQuoteRequestAction: async input => { sent.push(input); return { ok: false, error: 'fixture' } },
    },
  }
  class Fields { get(key) { return ({ name: 'Sam', phone: '555' })[key] } }
  const component = {}
  Function('exports', 'require', 'setTimeout', 'clearTimeout', 'FormData', compiled.outputText)(
    component, id => modules[id], task => (timer = task), task => { if (timer === task) timer = null }, Fields)
  let activeCountry = 'AA'
  function render(country = activeCountry) {
    activeCountry = country
    index = 0
    tree = component.QuoteRequest({ initial: {}, viewer: null, country, surveyFeeAmount: 0 })
  }
  function find(predicate, item = tree) {
    if (Array.isArray(item)) return item.map(child => find(predicate, child ?? null)).find(Boolean)
    if (!item?.props) return null
    return predicate(item) ? item : find(predicate, item.props.children ?? null)
  }
  render()
  return {
    render, picker: () => find(n => n.type === 'picker'), status: () => find(n => n.props.role === 'status'),
    edit(id, value) { find(n => n.props.id === id).props.onChange({ target: { value } }); render() },
    select() { this.picker().props.onChange({ date: '2027-01-05', slotIndex: 0 }); render() },
    submit() { tree.props.onSubmit({ preventDefault() {} }); return sent.at(-1) },
    fire(value) { response = value; return timer() },
  }
}
const coverage = served => ({ ok: true, data: { served, area: { name: 'Central' } } })
for (const field of ['region', 'postcode']) {
  test(`changing ${field} immediately drops the old survey, including on return`, async () => {
    const f = form(); f.edit(field, 'A'); await f.fire(coverage(true)); f.render(); f.select()
    const key = f.picker().key
    assert.equal(f.submit().survey.slotIndex, 0)
    f.edit(field, 'B')
    assert.equal(f.submit().survey, undefined)
    assert.notEqual(f.picker().key, key)
    assert.ok(!f.status())
    f.edit(field, 'A'); assert.equal(f.picker().props.value, null)
  })
}
test('clearing the last location cannot send a hidden survey', () => {
  const f = form(); f.edit('region', 'A'); f.select(); f.edit('region', '  ')
  assert.ok(!f.picker()); assert.equal(f.submit().survey, undefined)
})
test('out-of-order negative coverage cannot hide the new picker or clear its selection', async () => {
  const f = form(); f.edit('region', 'A')
  let finish
  const pending = f.fire(new Promise(resolve => { finish = resolve }))
  f.edit('region', 'B'); await f.fire(coverage(true)); f.render(); f.select()
  finish(coverage(false)); await pending; f.render()
  assert.ok(f.picker()); assert.equal(f.submit().survey.slotIndex, 0)
})
test('negative coverage for current area excludes the slot but permits a request', async () => {
  const f = form(); f.edit('postcode', 'AA'); f.select(); await f.fire(coverage(false)); f.render()
  assert.ok(!f.picker()); assert.equal(f.submit().survey, undefined)
})
test('city or cosmetic whitespace does not change the selected area', () => {
  const f = form(); f.edit('region', 'A'); f.select(); f.edit('city', 'Town'); f.edit('region', ' A ')
  assert.equal(f.picker().props.area.region, 'A'); assert.equal(f.submit().survey.slotIndex, 0)
})
test('failed coverage is not a refusal; quote remains submittable', async () => {
  const f = form(); f.edit('region', 'A'); await f.fire(Promise.reject(new Error('offline'))); f.render()
  assert.ok(!f.status()); assert.equal(f.submit().region, 'A')
})
test('country round trip forgets coverage and selection before any new reply', async () => {
  const f = form(); f.edit('region', 'North'); await f.fire(coverage(true)); f.render(); f.select()
  assert.ok(f.status()); assert.equal(f.submit().survey.slotIndex, 0)
  for (const country of ['BB', 'AA']) {
    f.render(country)
    assert.ok(!f.status()); assert.equal(f.picker().props.value, null)
    assert.equal(f.submit().survey, undefined)
  }
  f.select(); assert.equal(f.submit().survey.slotIndex, 0)
})
test('late responses from both earlier countries cannot clear a fresh selection', async () => {
  const f = form(); f.edit('postcode', '123')
  let first, second
  const aa = f.fire(new Promise(resolve => { first = resolve }))
  f.select(); f.render('BB')
  const bb = f.fire(new Promise(resolve => { second = resolve }))
  f.render('AA'); await f.fire(coverage(true)); f.render(); f.select()
  second(coverage(false)); await bb; first(coverage(false)); await aa; f.render()
  assert.ok(f.status()); assert.equal(f.picker().props.value.slotIndex, 0)
  assert.equal(f.submit().survey.slotIndex, 0)
})
test('denial from a previous visit to the same country cannot hide the picker', async () => {
  const f = form(); f.edit('region', 'North'); await f.fire(coverage(false)); f.render()
  assert.ok(!f.picker()); f.render('BB'); f.render('AA')
  assert.ok(!f.status()); assert.equal(f.picker().props.value, null)
  assert.equal(f.submit().survey, undefined)
})
