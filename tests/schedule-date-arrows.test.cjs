// Schedule date bar: the arrows move a week each way and undo each other, say so by name, and every day stays reachable.
// The real SchedulePage and its own date arithmetic, rendered. Page reads, today's date and the action controls are stand-ins.
// Run: node --test tests/schedule-date-arrows.test.cjs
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
// The page's real plusDays and todayIso, taken from the server helpers without their database imports.
const server = fs.readFileSync(path.join(__dirname, '../features/platform/lib/server.ts'), 'utf8')
const helpers = {}
Function('exports', ts.transpileModule(['plusDays', 'todayIso'].map(name => server.match(new RegExp(`^export (const|function) ${name}\\b.*$`, 'm'))[0]).join('\n'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(helpers)
const link = { __esModule: true, default: ({ children, ...props }) => React.createElement('a', props, children) }
const jsx = require('react/jsx-runtime'), nothing = () => null
const format = load('platform/lib/format.ts', {})
const ui = load('platform/components/ui.tsx', {
  'react/jsx-runtime': jsx, 'next/link': link, '@/lib/utils': { cn: () => '' }, '../lib/format': format,
  '@/features/dashboard/components/PageContainer': { PageContainer: ({ children }) => children },
})

/** Opens the page at an address; returns every link in the date bar. */
async function open(address = PATH, { down = false, timezone = 'UTC', now } = {}) {
  const asked = []
  const visit = id => ({ id, number: id, type: 'service', status: 'scheduled', scheduledDate: '2030-01-10', customer: {}, site: {}, technicians: [] })
  const Page = load('platform/schedule/screens/SchedulePage.tsx', {
    'react/jsx-runtime': jsx, 'next/link': link, '../../lib/format': format, '../../components/ui': ui,
    '../../components/ActionButton': { ActionButton: nothing }, '../components/AddDayOff': { AddDayOff: nothing }, '../components/BookingNotice': { BookingNotice: ({ children }) => children }, '../components/SlotPicker': { SlotPicker: nothing },
    '../../lib/server': {
      q: async (_query, variables) => { asked.push(variables); if (down) throw new Error('Visits could not be loaded'); return { day: [], week: [visit('V-1'), visit('V-2')], waiting: [visit('V-9')], waitingCount: 120, users: [], technicianTimeOffs: [] } },
      company: async () => ({ timezone, currencyCode: 'USD' }), viewer: async () => ({ can: () => true }),
      todayIso: zone => now ? helpers.todayIso(zone, now) : TODAY, plusDays: helpers.plusDays,
    },
  }).default
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve(Object.fromEntries(new URL(address, 'https://biogas.invalid').searchParams)) }))
  const bar = html.slice(0, html.indexOf('<h2'))
  const links = [...bar.matchAll(/<a ([^>]*)>(.*?)<\/a>/g)].map(([, attributes, text]) => ({ text, name: attributes.match(/aria-label="([^"]*)"/)?.[1] ?? text, href: attributes.match(/href="([^"]*)"/)[1].replaceAll('&amp;', '&'), current: attributes.match(/aria-current="([^"]*)"/)?.[1], shaded: /bg-muted/.test(attributes) }))
  return { html, links, days: { from: asked.at(-1).d, to: asked.at(-1).w }, marked: links.filter(item => item.current !== undefined).map(item => [item.text, item.current]) }
}

const go = async (from, name, options) => { const found = from.links.filter(item => item.name === name); assert.equal(found.length, 1, `one link named "${name}"`); return open(found[0].href, options) }
const at = day => `${PATH}?date=${day}`

test('forward then back returns to the same day, across months, years, leap days and clock changes', async () => {
  for (const day of ['2030-01-10', '2029-12-29', '2028-02-26', '2028-03-01', '2030-03-08', '2030-10-26']) {
    const start = await open(at(day)), next = await go(start, 'Forward 7 days')
    assert.equal(next.days.from, helpers.plusDays(day, 7))
    assert.equal((await go(next, 'Back 7 days')).days.from, day)
    assert.equal((await go(await go(start, 'Back 7 days'), 'Forward 7 days')).days.from, day)
  }
})

test('each step shows the week next to the last one, with no day skipped or repeated', async () => {
  const start = await open(at('2030-01-10')), next = await go(start, 'Forward 7 days'), back = await go(start, 'Back 7 days')
  assert.equal(next.days.from, helpers.plusDays(start.days.to, 1))
  assert.equal(helpers.plusDays(back.days.to, 1), start.days.from)
})

test('the day before is still one press away, and the names say how far each link goes', async () => {
  const page = await open(at('2030-01-10'))
  assert.equal((await go(page, 'Previous day')).days.from, '2030-01-09')
  assert.deepEqual(page.links.filter(item => /←|→/.test(item.text)).map(item => [item.text, item.name]), [['←', 'Back 7 days'], ['→', 'Forward 7 days']])
  assert.equal(new Set(page.links.map(item => item.name)).size, page.links.length)
})

test('every link keeps the page of waiting visits', async () => {
  const { links } = await open(`${at('2030-01-10')}&waiting=2`)
  assert.ok(links.every(item => new URL(item.href, 'https://biogas.invalid').searchParams.get('waiting') === '2'))
})

test('the arrows start from today in the company\'s time zone, and coming back lands on today', async () => {
  const options = { timezone: 'Pacific/Auckland', now: new Date('2030-01-07T20:00:00Z') }
  const start = await open(PATH, options)
  assert.equal(start.days.from, '2030-01-08')
  const next = await go(start, 'Forward 7 days', options)
  assert.equal(next.days.from, '2030-01-15')
  assert.equal(next.links.at(-1).text, 'Today')
  const home = await go(next, 'Back 7 days', options)
  assert.equal(home.days.from, '2030-01-08')
  assert.ok(!home.links.some(item => item.text === 'Today'))
})

test('normal: after a failed read the same address opens the same week, and each day in the bar opens itself', async () => {
  await assert.rejects(open(at('2030-01-10'), { down: true }), /could not be loaded/)
  const page = await open(at('2030-01-10'))
  const days = page.links.filter(item => /^\w{3}, /.test(item.text))
  assert.deepEqual(days.map(item => new URL(item.href, 'https://biogas.invalid').searchParams.get('date')), Array.from({ length: 7 }, (_, i) => helpers.plusDays('2030-01-10', i)))
})
