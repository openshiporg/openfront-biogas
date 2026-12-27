// Schedule: technicians who share a name are told apart by branch wherever the board names them, using only what the page already loads.
// The real SchedulePage, rendered. Page reads and the action controls are stand-ins; the pickers' choices are read from what the page gives them.
// Run: node --test tests/schedule-same-name.test.cjs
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
  const { outputText } = ts.transpileModule(fs.readFileSync(fileName, 'utf8'), { fileName, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } })
  const out = {}
  Function('exports', 'require', outputText)(out, name => { assert.ok(Object.hasOwn(ports, name), name); return ports[name] })
  return out
}
const link = { __esModule: true, default: ({ href, children }) => React.createElement('a', { href }, children) }
const jsx = require('react/jsx-runtime'), format = load('platform/lib/format.ts', {})
const ui = load('platform/components/ui.tsx', { 'react/jsx-runtime': jsx, 'next/link': link, '@/lib/utils': { cn: () => '' }, '../lib/format': format, '@/features/dashboard/components/PageContainer': { PageContainer: ({ children }) => children } })

const user = (id, name, branch, owner = false) => ({ id, name, branch: branch && { name: branch }, role: { canManageSettings: owner } })
const visit = (number, ...technicians) => ({ id: number, number, type: 'service', status: 'scheduled', version: 1, scheduledDate: DAY, customer: { name: 'Dana' }, site: {}, technicians })
// A visit or day off names its technician without a branch, as the page's query does.
const person = ({ id, name }) => ({ id, name })

async function board(users, { day = [], off = [], down = false } = {}) {
  const given = {}, asked = []
  const Page = load('platform/schedule/screens/SchedulePage.tsx', {
    'react/jsx-runtime': jsx, 'next/link': link, '../../lib/format': format, '../../components/ui': ui, '../../components/ActionButton': { ActionButton: () => null },
    '../components/BookingNotice': { BookingNotice: ({ children }) => children },
    '../components/AddDayOff': { AddDayOff: ({ techs }) => { given.dayOff = techs; return null } }, '../components/SlotPicker': { SlotPicker: ({ techs }) => { given.picker = techs; return null } },
    '../../lib/server': {
      q: async query => { asked.push(query); if (down) throw new Error('Visits could not be loaded'); return { day, week: day, waiting: [], waitingCount: 0, users, technicianTimeOffs: off.map((technician, i) => ({ id: `off${i}`, date: DAY, technician })) } },
      company: async () => ({ timezone: 'UTC', currencyCode: 'USD' }), viewer: async () => ({ can: () => true }), todayIso: () => DAY, plusDays: date => date,
    },
  }).default
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }))
  const text = html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|')
  return { ...given, asked, columns: [...html.matchAll(/<div class="rounded-lg border p-3"><div[^>]*><span class="font-medium">(.*?)<\/span>/g)].map(match => match[1]), crews: [...text.matchAll(/ · with ([^|]*)/g)].map(match => match[1].trim()), off: [...text.matchAll(/\|([^|]*) · Mon, Jan 7\|/g)].map(match => match[1]) }
}
const north = user('n', 'Juan Pérez', 'North'), south = user('s', 'Juan Pérez', 'South'), ana = user('a', 'Ana', 'North')

test('two technicians with one name are told apart in the columns, both pickers, crews and days off', async () => {
  const page = await board([ana, north, south], { day: [visit('V-1', person(north), person(ana)), visit('V-2', person(south))], off: [person(south)] })
  assert.deepEqual(page.columns, ['Ana', 'Juan Pérez (North)', 'Juan Pérez (South)'])
  const choices = [{ id: 'a', name: 'Ana' }, { id: 'n', name: 'Juan Pérez (North)' }, { id: 's', name: 'Juan Pérez (South)' }]
  assert.deepEqual(page.picker, [{ id: 'a', name: 'Ana (North)' }, ...choices.slice(1)], 'a move shows every known branch')
  assert.deepEqual(page.dayOff, choices)
  assert.deepEqual([...new Set(page.crews)], ['Juan Pérez (North), Ana'])
  assert.deepEqual(page.off, ['Juan Pérez (South)'])
})

test('the owner counts too, and capitals or spaces do not hide a shared name', async () => {
  const page = await board([north, user('o', ' juan pérez', 'Head office', true)], { day: [visit('V-1', person(north))] })
  assert.deepEqual(page.picker.map(tech => tech.name), ['Juan Pérez (North)', ' juan pérez (Head office)'])
})

test('nothing is made up: a missing branch stays missing, and someone no longer listed keeps the name on the visit', async () => {
  const page = await board([north, user('x', 'Juan Pérez', null)], { day: [visit('V-1', { id: 'gone', name: 'Juan Pérez' })] })
  assert.deepEqual(page.columns.slice(0, 2), ['Juan Pérez (North)', 'Juan Pérez'])
  assert.deepEqual(page.crews, ['Juan Pérez'])
})

test('after a failed read, reloading shows the labels again', async () => {
  await assert.rejects(board([north, south], { down: true }), /could not be loaded/)
  assert.deepEqual((await board([north, south])).columns, ['Juan Pérez (North)', 'Juan Pérez (South)'])
})

test('normal: people with their own name are shown as before, and the page asks for nothing new', async () => {
  const page = await board([ana, north, user('o', 'Olu', 'South', true)], { day: [visit('V-1', person(ana), person(north))], off: [person(ana)] })
  assert.deepEqual(page.columns, ['Ana', 'Juan Pérez'])
  assert.deepEqual(page.picker.map(tech => tech.name), ['Ana (North)', 'Juan Pérez (North)', 'Olu (South)'], 'a move shows every known branch')
  assert.deepEqual(page.dayOff.map(tech => tech.name), ['Ana', 'Juan Pérez', 'Olu'])
  assert.deepEqual([[...new Set(page.crews)], page.off], [['Ana, Juan Pérez'], ['Ana']])
  assert.equal(page.asked.length, 1)
  assert.match(page.asked[0], /users\([^\n]*\{ id name branch \{ name \} role \{ canManageSettings \} \}/)
  assert.match(page.asked[0], /technician \{ id name \}/)
})
