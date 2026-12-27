// Day board: a visit held by someone without a column (the owner, or a technician who is no longer active) must name
// them, and must not look like a visit nobody has.
// The real SchedulePage and its layout components, rendered. Page reads, links and the action controls are stand-ins.
// Run: node --test tests/schedule-day-board.test.cjs
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const DAY = '2030-01-07'
function load(file, ports) {
  const fileName = path.join(__dirname, '..', 'features', file)
  const { outputText } = ts.transpileModule(fs.readFileSync(fileName, 'utf8'), { fileName,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } })
  const out = {}
  Function('exports', 'require', outputText)(out, name => { assert.ok(Object.hasOwn(ports, name), name); return ports[name] })
  return out
}
const link = { __esModule: true, default: ({ href, children }) => React.createElement('a', { href }, children) }
const jsx = require('react/jsx-runtime')
const format = load('platform/lib/format.ts', {})
const ui = load('platform/components/ui.tsx', {
  'react/jsx-runtime': jsx, 'next/link': link, '@/lib/utils': { cn: () => '' }, '../lib/format': format,
  '@/features/dashboard/components/PageContainer': { PageContainer: ({ children }) => children },
})

const ana = { id: 'ana', name: 'Ana' }, ben = { id: 'ben', name: 'Ben' }, olu = { id: 'olu', name: 'Olu' }
const field = (person, canManageSettings = false) => ({ ...person, branch: null, role: { canManageSettings } })
const visit = (number, technicians, more = {}) => ({ id: number, number, type: 'service', status: 'scheduled', version: 1, scheduledDate: DAY, customer: { name: `Customer ${number}` }, site: {}, technicians, ...more })

/** The board as groups: each heading with its count and the visit rows under it. */
async function board(day, users, more = {}) {
  const Page = load('platform/schedule/screens/SchedulePage.tsx', {
    'react/jsx-runtime': jsx, 'next/link': link, '../../lib/format': format, '../../components/ui': ui,
    '../../components/ActionButton': { ActionButton: ({ vars }) => React.createElement('button', { 'data-cancels': vars.visitId }) },
    '../components/AddDayOff': { AddDayOff: () => null },
    '../components/BookingNotice': { BookingNotice: ({ children }) => children }, '../components/SlotPicker': { SlotPicker: ({ visitId, techs }) => React.createElement('i', { 'data-moves': visitId, 'data-techs': techs.map(t => t.name).join() }) },
    '../../lib/server': {
      q: async () => ({ day, week: day, waiting: [], users, technicianTimeOffs: [], ...more }),
      company: async () => ({ timezone: 'UTC', currencyCode: 'USD' }), viewer: async () => ({ can: () => true }),
      todayIso: () => DAY, plusDays: (date, n) => new Date(Date.parse(date) + n * 864e5).toISOString().slice(0, 10),
    },
  }).default
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ date: DAY }) }))
  const plain = part => part.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  const groups = {}
  for (const part of html.split(/<div class="rounded-lg border p-3">/).slice(1)) {
    const [, title, count] = part.match(/<span class="font-medium">(.*?)<\/span><span[^>]*>(.*?)<\/span>/)
    const rows = part.split('<h2')[0].split('/field/').slice(1).map(row => [row.match(/^[^"]+/)[0], plain(row).match(/ · with ([^·]*?)$/)?.[1] ?? null])
    groups[title] = { count, rows }
  }
  return { html, text: plain(html), groups, rows: [...html.matchAll(/\/field\/([^"]+)"/g)].map(m => m[1]), moves: [...html.matchAll(/data-moves="([^"]+)" data-techs="([^"]*)"/g)].map(m => [m[1], m[2]]) }
}

test('a visit left with a deactivated technician names them, apart from a visit nobody has', async () => {
  const { groups, rows } = await board([visit('V-1', [ana]), visit('V-2', []), visit('V-3', [ben])], [field(ben)])
  assert.deepEqual(groups, {
    Ben: { count: '1 visit(s)', rows: [['V-3', null]] },
    'Other assignees': { count: '1 visit(s)', rows: [['V-1', 'Ana']] },
    'No technician': { count: '1 visit(s)', rows: [['V-2', null]] },
  })
  assert.deepEqual([...rows].sort(), ['V-1', 'V-2', 'V-3'])
})

test('a visit the owner holds names the owner', async () => {
  const { groups } = await board([visit('V-1', [olu])], [field(olu, true), field(ben)])
  assert.deepEqual(groups['Other assignees'].rows, [['V-1', 'Olu']])
  assert.equal(groups['No technician'], undefined)
})

test('a shared visit stays in the active technician\'s column with everyone named; with no active one, both are named', async () => {
  const { groups } = await board([visit('V-1', [ana, ben]), visit('V-2', [ana, olu])], [field(ben)])
  assert.deepEqual(groups.Ben.rows, [['V-1', 'Ana, Ben']])
  assert.deepEqual(groups['Other assignees'].rows, [['V-2', 'Ana, Olu']])
})

test('both kinds can still be moved to an active technician or cancelled; finished visits cannot', async () => {
  const { moves, html } = await board([visit('V-1', [ana]), visit('V-2', []), visit('V-3', [ana], { status: 'completed' })], [field(ben)])
  assert.deepEqual(moves, [['V-1', 'Ben'], ['V-2', 'Ben']])
  assert.equal([...html.matchAll(/data-cancels/g)].length, 2)
})

test('an ordinary day, an empty day and visits waiting for a slot get no extra group or label', async () => {
  const usual = await board([visit('V-1', [ana])], [field(ana), field(ben)], { waiting: [visit('V-9', [], { status: 'requested', scheduledDate: null })] })
  assert.deepEqual(usual.groups, { Ana: { count: '1 visit(s)', rows: [['V-1', null]] }, Ben: { count: '0 visit(s)', rows: [] } })
  assert.doesNotMatch(usual.text, /with |Other assignees|No technician/)
  const empty = await board([], [field(ben)])
  assert.match(empty.text, /No visits on this day/)
  assert.deepEqual(Object.keys(empty.groups), ['Ben'])
})
