// Schedule: every visit waiting for a slot is reachable and counted, however many there are.
// The real SchedulePage and layout components run the page's real query against this repo's schema.graphql. Visits are in
// memory; links and the action controls are stand-ins. No database or network.
// Run: node --test tests/schedule-waiting-pages.test.cjs
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { buildSchema, graphql } = require('graphql')

const root = path.join(__dirname, '..')
const schema = buildSchema(fs.readFileSync(path.join(root, 'schema.graphql'), 'utf8'))
const TODAY = '2030-01-07', PATH = '/dashboard/platform/schedule'
function load(file, ports) {
  const fileName = path.join(root, 'features', file)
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

const OPS = { equals: (a, b) => a === b, notIn: (a, b) => !b.includes(a), gte: (a, b) => a !== null && a >= b, lte: (a, b) => a !== null && a <= b, lt: (a, b) => a !== null && a < b }
const matches = (row, where) => Object.entries(where).every(([key, want]) => key === 'OR' ? want.some(part => matches(row, part))
  : want === null ? row[key] === null : Object.entries(want).every(([op, value]) => { assert.ok(OPS[op], op); return OPS[op](row[key], value) }))

function schedule(visits) {
  let reads = 0
  const visitRows = ({ where, orderBy, take, skip = 0 }) => {
    const rows = visits.filter(visit => matches(visit, where))
    // A database promises no order between ties, and may return them differently for each page. Missing dates sort last.
    if (skip) rows.reverse()
    const value = (row, key) => row[key] ?? '\uffff'
    rows.sort((a, b) => {
      for (const order of orderBy) for (const key of Object.keys(order)) if (value(a, key) !== value(b, key)) return value(a, key) < value(b, key) ? -1 : 1
      return 0
    })
    return rows.slice(skip, take == null ? undefined : skip + take)
  }
  const Page = load('platform/schedule/screens/SchedulePage.tsx', {
    'react/jsx-runtime': jsx, 'next/link': link, '../../lib/format': format, '../../components/ui': ui,
    '../../components/ActionButton': { ActionButton: () => null }, '../components/AddDayOff': { AddDayOff: () => null },
    '../components/BookingNotice': { BookingNotice: ({ children }) => children }, '../components/SlotPicker': { SlotPicker: ({ visitId, submit }) => submit === 'Book' ? React.createElement('i', { 'data-books': visitId }) : null },
    '../../lib/server': {
      q: async (source, variableValues) => {
        reads++
        const result = await graphql({ schema, source, variableValues, rootValue: { visits: visitRows, visitsCount: ({ where }) => visits.filter(visit => matches(visit, where)).length, users: [], technicianTimeOffs: [] } })
        if (result.errors) throw result.errors[0]
        return result.data
      },
      company: async () => ({ timezone: 'UTC', currencyCode: 'USD' }), viewer: async () => ({ can: () => true }),
      todayIso: () => TODAY, plusDays: (date, n) => new Date(Date.parse(date) + n * 864e5).toISOString().slice(0, 10),
    },
  }).default
  return {
    reads: () => reads,
    open: async href => {
      const url = new URL(href, 'https://biogas.invalid')
      assert.equal(url.pathname, PATH)
      const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve(Object.fromEntries(url.searchParams)) }))
      const links = Object.fromEntries([...html.matchAll(/<a href="([^"]*)">([^<]*)<\/a>/g)].map(([, to, text]) => [text, to.replaceAll('&amp;', '&')]))
      return {
        ids: [...html.matchAll(/data-books="([^"]+)"/g)].map(m => m[1]), links,
        total: html.match(/Waiting for a slot \(due within 30 days\) · (\w+)/)?.[1], range: html.match(/<span>([^<]*) of [^<]*<\/span>/)?.[1],
      }
    },
  }
}
/** `count` waiting visits, stored newest first: many due the same day, the last few with no due date. */
const waiting = count => Array.from({ length: count }, (_, i) => ({ id: `v${String(i).padStart(3, '0')}`, number: `V-${i}`, type: 'service', status: 'requested', version: 1, scheduledDate: null,
  dueAt: i >= count - 5 ? null : `2030-01-${10 + Math.floor(i / 40)}T00:00:00.000Z`, technicians: [], feePaid: false })).reverse()

test('each waiting visit appears on exactly one page, and every page shows the full count', async () => {
  const other = [{ ...waiting(1)[0], id: 'later', dueAt: '2030-06-01T00:00:00.000Z' }, { ...waiting(1)[0], id: 'booked', status: 'scheduled', scheduledDate: '2030-02-02' }]
  const { open } = schedule([...waiting(120), ...other])
  const pages = []
  for (let href = PATH; href; href = pages.at(-1).links.Next) { pages.push(await open(href)); assert.ok(pages.length < 9) }
  assert.deepEqual(pages.map(page => [page.ids.length, page.total, page.range]), [[50, '120', '1–50'], [50, '120', '51–100'], [20, '120', '101–120']])
  const ids = pages.flatMap(page => page.ids)
  assert.deepEqual([...new Set(ids)].sort(), waiting(120).map(visit => visit.id).sort())
  assert.deepEqual((await open(pages[2].links.Previous)).ids, pages[1].ids)
  assert.equal(pages[1].links.Previous, PATH)
})

test('the 51st visit is counted and can be opened; 50 need no pages', async () => {
  const { open } = schedule(waiting(51))
  const first = await open(PATH)
  assert.deepEqual([first.total, first.ids.length], ['51', 50])
  assert.equal((await open(first.links.Next)).ids.length, 1)
  const fifty = schedule(waiting(50)), only = await fifty.open(PATH)
  assert.deepEqual([only.total, only.ids.length, only.range, only.links.Next, fifty.reads()], ['50', 50, undefined, undefined, 1])
})

test('changing day keeps the page of waiting visits, and paging keeps the day', async () => {
  const { open } = schedule(waiting(120))
  const page = await open(`${PATH}?date=2030-01-09&waiting=2`)
  assert.equal(page.links.Next, `${PATH}?date=2030-01-09&waiting=3`)
  assert.equal(page.links.Previous, `${PATH}?date=2030-01-09`)
  assert.equal(page.links.Today, `${PATH}?waiting=2`)
  assert.equal(page.links['←'], `${PATH}?date=2030-01-02&waiting=2`)
  assert.equal(page.links['Previous day'], `${PATH}?date=2030-01-08&waiting=2`)
  assert.equal(page.links['→'], `${PATH}?date=2030-01-16&waiting=2`)
  assert.deepEqual((await open(page.links['Fri, Jan 11'])).ids, page.ids)
})

test('booking the only visit on the last page shows the page before it', async () => {
  const visits = waiting(51), { open } = schedule(visits)
  const [last] = (await open(`${PATH}?waiting=2`)).ids
  Object.assign(visits.find(visit => visit.id === last), { status: 'scheduled', scheduledDate: '2030-02-02' })
  const after = await open(`${PATH}?waiting=2`)
  assert.deepEqual([after.total, after.ids.length, after.links.Previous], ['50', 50, undefined])
})

test('odd page values show a real page, and an empty list shows no section', async () => {
  const { open } = schedule(waiting(60))
  for (const value of ['0', '-1', 'x', '1.5', '']) assert.equal((await open(`${PATH}?waiting=${value}`)).range, '1–50')
  assert.equal((await open(`${PATH}?waiting=9999999`)).range, '51–60')
  assert.equal((await schedule([]).open(PATH)).total, undefined)
})
