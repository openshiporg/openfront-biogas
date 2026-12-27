// Schedule, visits waiting for a slot: a visit due last January must not read like one due next January.
// The real SchedulePage, layout, date formatting and company-day rule, rendered at a fixed time in a company's time zone.
// Page reads, links and the action controls are stand-ins. No database or network.
// Run: node --test tests/schedule-due-dates.test.cjs
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

function load(file, ports) {
  const fileName = path.join(__dirname, '..', 'features', file)
  const { outputText } = ts.transpileModule(fs.readFileSync(fileName, 'utf8'), { fileName,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } })
  const out = {}
  Function('exports', 'require', outputText)(out, name => { assert.ok(Object.hasOwn(ports, name), name); return ports[name] })
  return out
}
const jsx = require('react/jsx-runtime')
const link = { __esModule: true, default: ({ href, children }) => React.createElement('a', { href }, children) }
const format = load('platform/lib/format.ts', {})
const server = load('platform/lib/server.ts', { '@/features/dashboard/lib/keystoneClient': {} })
const ui = load('platform/components/ui.tsx', {
  'react/jsx-runtime': jsx, 'next/link': link, '@/lib/utils': { cn: () => '' }, '../lib/format': format,
  '@/features/dashboard/components/PageContainer': { PageContainer: ({ children }) => children },
})

/** The due text on each waiting visit, at `now`. */
async function due(t, dates, { now = '2026-12-26T18:00:00Z', timezone = 'America/Chicago' } = {}) {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(now) })
  try {
    const waiting = dates.map((dueAt, i) => ({ id: `v${i}`, number: `V-${i}`, type: 'follow_up', status: 'requested', version: 1, scheduledDate: null, dueAt, customer: { name: 'Dana' }, site: { city: 'Waco' }, technicians: [] }))
    const none = () => null
    const { default: Page } = load('platform/schedule/screens/SchedulePage.tsx', {
      'react/jsx-runtime': jsx, 'next/link': link, '../../lib/format': format, '../../components/ui': ui,
      '../../components/ActionButton': { ActionButton: none }, '../components/BookingNotice': { BookingNotice: ({ children }) => children }, '../components/SlotPicker': { SlotPicker: none }, '../components/AddDayOff': { AddDayOff: none },
      '../../lib/server': {
        ...server, company: async () => ({ timezone, currencyCode: 'USD' }), viewer: async () => ({ can: () => true }),
        q: async () => ({ day: [], week: [], waiting, waitingCount: waiting.length, users: [], technicianTimeOffs: [] }),
      },
    })
    const text = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) })).replace(/<[^>]+>/g, '\n')
    return dates.map((_, i) => text.match(new RegExp(`V-${i}(.*) · Waco`))[1])
  } finally { t.mock.timers.reset() }
}

test('the same day in different years is told apart, and only the past one is late', async t => {
  assert.deepEqual(await due(t, ['2026-01-05T16:00:00.000Z', '2027-01-05T16:00:00.000Z']), [' · due Jan 5, 2026 · late', ' · due Jan 5, 2027'])
})

test('a visit is late from the day after it is due, whatever the time of day', async t => {
  assert.deepEqual(await due(t, ['2026-12-25T18:00:00.000Z', '2026-12-26T06:30:00.000Z', '2026-12-26T18:30:00.000Z', '2026-12-27T18:00:00.000Z']),
    [' · due Dec 25, 2026 · late', ' · due Dec 26, 2026', ' · due Dec 26, 2026', ' · due Dec 27, 2026'])
})

test('the due day and "late" follow the company\'s time zone, not UTC', async t => {
  // 01:30 UTC on 1 January is still the evening of 31 December in Chicago, and already the morning of 1 January in Nairobi.
  const at = ['2027-01-01T01:30:00.000Z']
  assert.deepEqual(await due(t, at, { now: '2027-01-01T03:00:00Z' }), [' · due Dec 31, 2026'])
  assert.deepEqual(await due(t, at, { now: '2027-01-01T15:00:00Z' }), [' · due Dec 31, 2026 · late'])
  assert.deepEqual(await due(t, at, { now: '2027-01-01T15:00:00Z', timezone: 'Africa/Nairobi' }), [' · due Jan 1, 2027'])
})

test('a visit with no due date shows none', async t => {
  assert.deepEqual(await due(t, [null]), [''])
})
