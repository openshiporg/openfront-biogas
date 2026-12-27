// Schedule: each technician offered for a move shows the branch the page already loaded, and nothing else about the choice changes.
// The real SchedulePage, rendered. Page reads and the action controls are stand-ins; the pickers' choices are read from what the page gives them.
// Run: node --test tests/schedule-move-branches.test.cjs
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

async function board(users, { day = [visit('V-1', person(users[0]))], waiting = [], off = [], down = false } = {}) {
  const given = {}, asked = []
  const Page = load('platform/schedule/screens/SchedulePage.tsx', {
    'react/jsx-runtime': jsx, 'next/link': link, '../../lib/format': format, '../../components/ui': ui, '../../components/ActionButton': { ActionButton: () => null },
    '../components/BookingNotice': { BookingNotice: ({ children }) => children },
    '../components/AddDayOff': { AddDayOff: ({ techs }) => { given.dayOff = techs; return null } }, '../components/SlotPicker': { SlotPicker: props => { (given.pickers ??= {})[props.visitId] = props; return null } },
    '../../lib/server': {
      q: async query => { asked.push(query); if (down) throw new Error('Visits could not be loaded'); return { day, week: day, waiting, waitingCount: waiting.length, users, technicianTimeOffs: off.map((technician, i) => ({ id: `off${i}`, date: DAY, technician })) } },
      company: async () => ({ timezone: 'UTC', currencyCode: 'USD' }), viewer: async () => ({ can: () => true }), todayIso: () => DAY, plusDays: date => date,
    },
  }).default
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }))
  const text = html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|')
  return { ...given, asked, columns: [...html.matchAll(/<div class="rounded-lg border p-3"><div[^>]*><span class="font-medium">(.*?)<\/span>/g)].map(match => match[1]), crews: [...text.matchAll(/ · with ([^|]*)/g)].map(match => match[1].trim()), off: [...text.matchAll(/\|([^|]*) · Mon, Jan 7\|/g)].map(match => match[1]) }
}
const nia = user('n', 'Nia', 'North'), sol = user('s', 'Sol', 'South'), flo = user('f', 'Flo', null), olu = user('o', 'Olu', 'Head office', true)
const waits = { ...visit('V-9'), status: 'requested', scheduledDate: null }
const names = props => props.techs.map(tech => tech.name)

test('Move shows every known branch before a technician is chosen, and leaves an unknown one blank', async () => {
  const page = await board([flo, nia, sol, olu, user('b', 'Bo', '')])
  assert.deepEqual(names(page.pickers['V-1']), ['Flo', 'Nia (North)', 'Sol (South)', 'Bo', 'Olu (Head office)'])
})

test('only the words change: same people, ids and order as booking, and the lookup and visit are passed on as before', async () => {
  const { pickers } = await board([flo, nia, sol, olu], { waiting: [waits] })
  const { 'V-1': move, 'V-9': book } = pickers
  assert.deepEqual(move.techs.map(tech => tech.id), book.techs.map(tech => tech.id))
  assert.deepEqual(move.techs.map(tech => Object.keys(tech)), book.techs.map(() => ['id', 'name']))
  assert.deepEqual([move.visitId, move.expectedVersion, move.branchId, move.submit], ['V-1', 1, undefined, 'Move'])
})

test('a branch is never written twice, for a shared name or one that already carries it', async () => {
  const page = await board([user('1', 'Juan', 'North'), user('2', 'Juan', 'South'), user('3', 'Kim (North)', 'North'), user('4', 'Lee', 'North'), user('5', 'Lee', null)])
  assert.deepEqual(names(page.pickers['V-1']), ['Juan (North)', 'Juan (South)', 'Kim (North)', 'Lee (North)', 'Lee'])
  assert.deepEqual(page.columns, ['Juan (North)', 'Juan (South)', 'Kim (North)', 'Lee (North)', 'Lee'])
})

test('after a failed read, reloading shows the branches again', async () => {
  await assert.rejects(board([nia, sol], { down: true }), /could not be loaded/)
  assert.deepEqual(names((await board([nia, sol])).pickers['V-1']), ['Nia (North)', 'Sol (South)'])
})

test('normal: booking, days off, columns and crews keep plain names, and the page asks for nothing new', async () => {
  const page = await board([nia, sol], { waiting: [waits], day: [visit('V-1', person(nia), person(sol))], off: [person(sol)] })
  assert.deepEqual([names(page.pickers['V-9']), page.dayOff.map(tech => tech.name), page.columns, [...new Set(page.crews)], page.off], [['Nia', 'Sol'], ['Nia', 'Sol'], ['Nia', 'Sol'], ['Nia, Sol'], ['Sol']])
  assert.equal(page.asked.length, 1)
  const day = page.asked[0].match(/day: visits[\s\S]*?week:/)[0]
  assert.doesNotMatch(day, /branch/)
  assert.match(page.asked[0], /\{ id name branch \{ name \} role \{ canManageSettings \} \}/)
})
