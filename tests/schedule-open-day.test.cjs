// Schedule date bar: the open day is marked for screen readers, whether or not it is today, and only that day.
// The real SchedulePage and date helpers, rendered. Page reads, today's date and the action controls are stand-ins.
// Run: node --test tests/schedule-open-day.test.cjs
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const TODAY = '2030-01-07', PATH = '/dashboard/platform/schedule'
function load(file, ports) {
  const fileName = path.join(__dirname, '..', 'features', file)
  const { outputText } = ts.transpileModule(fs.readFileSync(fileName, 'utf8'), { fileName,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } })
  const out = {}
  Function('exports', 'require', outputText)(out, name => { assert.ok(Object.hasOwn(ports, name), name); return ports[name] })
  return out
}
const link = { __esModule: true, default: ({ children, ...props }) => React.createElement('a', props, children) }
const jsx = require('react/jsx-runtime'), nothing = () => null
const format = load('platform/lib/format.ts', {})
const ui = load('platform/components/ui.tsx', {
  'react/jsx-runtime': jsx, 'next/link': link, '@/lib/utils': { cn: () => '' }, '../lib/format': format,
  '@/features/dashboard/components/PageContainer': { PageContainer: ({ children }) => children },
})

/** Opens the page at an address; returns every link in the date bar. */
async function open(address = PATH, { down = false } = {}) {
  const visit = id => ({ id, number: id, type: 'service', status: 'scheduled', scheduledDate: '2030-01-10', customer: {}, site: {}, technicians: [] })
  const Page = load('platform/schedule/screens/SchedulePage.tsx', {
    'react/jsx-runtime': jsx, 'next/link': link, '../../lib/format': format, '../../components/ui': ui,
    '../../components/ActionButton': { ActionButton: nothing }, '../components/AddDayOff': { AddDayOff: nothing }, '../components/BookingNotice': { BookingNotice: ({ children }) => children }, '../components/SlotPicker': { SlotPicker: nothing },
    '../../lib/server': {
      q: async () => { if (down) throw new Error('Visits could not be loaded'); return { day: [], week: [visit('V-1'), visit('V-2')], waiting: [visit('V-9')], waitingCount: 120, users: [], technicianTimeOffs: [] } },
      company: async () => ({ timezone: 'UTC', currencyCode: 'USD' }), viewer: async () => ({ can: () => true }),
      todayIso: () => TODAY, plusDays: (date, n) => new Date(Date.parse(date) + n * 864e5).toISOString().slice(0, 10),
    },
  }).default
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve(Object.fromEntries(new URL(address, 'https://biogas.invalid').searchParams)) }))
  const bar = html.slice(0, html.indexOf('<h2'))
  const links = [...bar.matchAll(/<a ([^>]*)>(.*?)<\/a>/g)].map(([, attributes, text]) => ({ text, href: attributes.match(/href="([^"]*)"/)[1].replaceAll('&amp;', '&'), current: attributes.match(/aria-current="([^"]*)"/)?.[1], shaded: /bg-muted/.test(attributes) }))
  return { html, links, marked: links.filter(item => item.current !== undefined).map(item => [item.text, item.current]) }
}

test('today, a later day and an earlier day are each marked when open, and never as the current date', async () => {
  for (const [address, day] of [[PATH, 'Mon, Jan 7'], [`${PATH}?date=2030-01-10`, 'Thu, Jan 10 · 2'], [`${PATH}?date=2029-12-31`, 'Mon, Dec 31']]) {
    const { links, marked } = await open(address)
    assert.deepEqual(marked, [[day, 'page']])
    assert.deepEqual(links.filter(item => item.shaded).map(item => item.text), [day], 'the mark matches the shading')
  }
})

test('the mark follows the dispatcher along the bar and back to today', async () => {
  const go = async (from, text) => open(from.links.find(item => item.text === text).href)
  let page = await go(await open(), 'Thu, Jan 10 · 2')
  assert.deepEqual(page.marked, [['Thu, Jan 10 · 2', 'page']])
  page = await go(page, 'Previous day')
  assert.deepEqual(page.marked, [['Wed, Jan 9', 'page']])
  page = await go(page, 'Today')
  assert.deepEqual(page.marked, [['Mon, Jan 7', 'page']])
})

test('the open day is still marked on another page of waiting visits, and the page links are not', async () => {
  const { html, marked } = await open(`${PATH}?date=2030-01-10&waiting=2`)
  assert.deepEqual(marked, [['Thu, Jan 10 · 2', 'page']])
  assert.equal(html.match(/aria-current/g).length, 1)
})

test('after a failed read, reloading marks the same day', async () => {
  const address = `${PATH}?date=2030-01-10`
  await assert.rejects(open(address, { down: true }), /could not be loaded/)
  assert.deepEqual((await open(address)).marked, [['Thu, Jan 10 · 2', 'page']])
})

test('normal: the days, counts and addresses in the bar are unchanged', async () => {
  const { links } = await open(`${PATH}?date=2030-01-10&waiting=2`)
  assert.deepEqual(links.map(item => [item.text, item.href.replace(PATH, '')]), [
    ['←', '?date=2030-01-03&waiting=2'], ['Previous day', '?date=2030-01-09&waiting=2'], ['Thu, Jan 10 · 2', '?date=2030-01-10&waiting=2'], ['Fri, Jan 11', '?date=2030-01-11&waiting=2'], ['Sat, Jan 12', '?date=2030-01-12&waiting=2'],
    ['Sun, Jan 13', '?date=2030-01-13&waiting=2'], ['Mon, Jan 14', '?date=2030-01-14&waiting=2'], ['Tue, Jan 15', '?date=2030-01-15&waiting=2'], ['Wed, Jan 16', '?date=2030-01-16&waiting=2'],
    ['→', '?date=2030-01-17&waiting=2'], ['Today', '?waiting=2'],
  ])
})
