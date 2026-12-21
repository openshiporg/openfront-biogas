const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const { buildSchema, graphql } = require('graphql')

// Execute the actual page query against the generated schema and a bounded in-memory list.
const schema = buildSchema(fs.readFileSync('schema.graphql', 'utf8'))
const fileName = 'features/platform/leads/screens/LeadsPage.tsx'
const { outputText, diagnostics } = ts.transpileModule(fs.readFileSync(fileName, 'utf8'), {
  fileName, reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
})
assert.equal(diagnostics.length, 0)
const path = '/dashboard/platform/leads'
const records = Array.from({ length: 201 }, (_, i) => ({
  id: String(i + 1), number: `L-${String(i + 1).padStart(6, '0')}`, status: 'new', source: 'website', interest: 'farm',
  createdAt: '2026-01-01T00:00:00.000Z', firstContactAt: null, firstResponseDueAt: '2026-01-02T00:00:00.000Z',
}))
function find(node, type) {
  if (Array.isArray(node)) return node.flatMap(n => find(n, type))
  if (!node?.props) return []
  return node.type === type ? [node.props] : find(node.props.children, type)
}
async function render(params, visible = records, manager = false) {
  const calls = []
  const q = async (source, variableValues) => {
    const result = await graphql({ schema, source, variableValues, rootValue: {
      leads({ where, orderBy, take, skip }) {
        calls.push({ where, orderBy, take, skip })
        const rows = visible.filter(r => (!where.number || where.number.equals === r.number) &&
          (!where.status?.in || where.status.in.includes(r.status)) && (!where.status?.equals || where.status.equals === r.status))
        return rows.reverse().slice(skip, skip + take)
      },
      leadsCount: () => visible.length,
      lead: ({ where }) => {
        const row = visible.find(r => r.id === where.id)
        return row && { ...row, visits: [], activities: [], quotes: [], assessments: [] }
      },
      products: () => [], paymentPlanTemplates: () => [],
    } })
    assert.ifError(result.errors?.[0])
    return result.data
  }
  const deps = {
    'react/jsx-runtime': require('react/jsx-runtime'), 'next/link': { default: 'a' },
    '../../lib/server': { q, viewer: async () => ({ can: permission => manager && permission === 'canManageLeads' }), company: async () => ({ timezone: 'UTC' }), requestTime: () => Date.UTC(2026, 0, 3) },
    'next/navigation': { notFound: () => assert.fail('unexpected missing lead') },
    '../../components/ActionButton': { ActionButton: 'action' },
    '../components/LeadTools': { AreaCheck: 'area', SizeForm: 'size' },
    '../components/QuoteBuilder': { QuoteBuilder: 'builder' },
    '../../lib/format': { label: String, when: String, contactLinks: () => ({}) }, '../../components/CommandForm': { CommandForm: 'command' },
    '../../components/ui': { Page: 'main', Row: 'row', Section: 'section', Status: 'status', Tabs: 'tabs', Meta: 'meta', Empty: 'empty' },
  }
  const out = {}
  Function('exports','require',outputText)(out, id => { assert.ok(Object.hasOwn(deps,id),id); return deps[id] })
  const page = await out.default({ searchParams: Promise.resolve(params) })
  function screen(file) {
    const module = {}
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file, compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } })
    Function('exports', 'require', code.outputText)(module, id => deps[id])
    return module.default
  }
  return { calls, page, screen, rows: find(page, 'row').map(r => r.href), links: find(page, 'a').map(a => a.href) }
}

test('staff can open the exact website reference outside the newest 200, regardless of status', async () => {
  for (const status of ['new', 'survey_scheduled', 'quoted', 'won', 'unqualified']) {
    const result = await render({ ref: ' l-000001 ', view: 'late', page: '2' }, [{ ...records[0], status }, ...records.slice(1)])
    assert.equal(result.rows.length, 1)
    assert.equal(result.rows[0], `${path}/1`)
    assert.equal(result.calls[0].where.number.equals, 'L-000001')
    assert.equal(result.calls[0].skip, 0)
  }
})

test('a staff lookup opens the original lead and carries its identity to the quote builder', async () => {
  const { rows, screen } = await render({ ref: 'L-000001' }, records, true)
  const detail = await screen('features/platform/leads/screens/LeadPage.tsx')({ params: Promise.resolve({ id: rows[0].split('/').pop() }) })
  const link = find(detail, 'a').find(a => a.children === 'Build a quote')
  assert.equal(link.href, '/dashboard/platform/quotes/new?leadId=1')
  const params = Object.fromEntries(new URL(link.href, 'https://example.invalid').searchParams)
  const quote = await screen('features/platform/quotes/screens/NewQuotePage.tsx')({ searchParams: Promise.resolve(params) })
  assert.deepEqual(find(quote, 'builder')[0].target, { leadId: '1', kind: 'sale' })
})

test('unknown or inaccessible reference never falls back to unrelated leads', async () => {
  const result = await render({ ref: 'L-000001' }, records.slice(1))
  assert.equal(result.rows.length, 0)
  assert.ok(result.links.includes(path))
})

test('late queue reaches the oldest request without repeating rows or losing the overdue predicate', async () => {
  const first = await render({ view: 'late' })
  assert.equal(first.rows.length, 200)
  const more = `${path}?view=late&page=2`
  assert.ok(first.links.includes(more))
  const last = await render(Object.fromEntries(new URL(more, 'https://example.invalid').searchParams))
  assert.deepEqual(last.rows, [`${path}/1`])
  assert.equal(new Set([...first.rows, ...last.rows]).size, 201)
  assert.equal(last.calls[0].where.firstResponseDueAt.lt, '2026-01-03T00:00:00.000Z')
  assert.equal(last.calls[0].where.firstContactAt, null)
  assert.equal(last.calls[0].orderBy[1].id, 'desc')
  assert.ok(last.links.includes(`${path}?view=late&page=1`))
  assert.ok(!last.links.some(link => link.includes('page=3')))
})

test('reference form submits a read only; malformed and repeated references never broaden the list', async () => {
  const { page, calls } = await render({ page: '999999999999999999' })
  assert.equal(calls[0].skip, 0)
  const form = find(page, 'form')[0]
  assert.equal(form.action, path)
  assert.equal(form.method, 'get')
  assert.equal(find(form.children, 'input')[0].name, 'ref')
  for (const ref of [['L-000001','L-000002'], 'bad', 'L-000001 OR']) {
    const invalid = await render({ ref })
    assert.equal(invalid.rows.length, 0)
    assert.equal(invalid.calls.length, 0)
  }
})

test('a stale page offers a way back to the first page of the same view', async () => {
  const result = await render({ view: 'won', page: '4' }, [])
  assert.ok(result.links.includes(`${path}?view=won`))
})
