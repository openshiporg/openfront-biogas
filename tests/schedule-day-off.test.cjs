// Schedule: a day off saved for a day the page does not list must be confirmed, with a way to open that day.
// The real SchedulePage chooses the props and the real AddDayOff handles the saved row; the shared form, links and page
// reads are stand-ins, and React's state runs in memory. Nothing is saved.
// Run: node --test tests/schedule-day-off.test.cjs
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

const TODAY = '2030-01-07', PATH = '/dashboard/platform/schedule'
function load(file, ports) {
  const fileName = path.join(__dirname, '..', 'features', file)
  const { outputText } = ts.transpileModule(fs.readFileSync(fileName, 'utf8'), { fileName,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } })
  const out = {}
  Function('exports', 'require', outputText)(out, name => { assert.ok(Object.hasOwn(ports, name), name); return ports[name] })
  return out
}
const jsx = (type, props) => ({ type, props })
const runtime = { jsx, jsxs: jsx, Fragment: 'fragment' }
const link = { __esModule: true, default: 'a' }
const nodes = n => Array.isArray(n) ? n.flatMap(nodes) : n?.props ? [n, ...nodes(n.props.children)] : []
const text = n => Array.isArray(n) ? n.map(text).join('') : n?.props ? text(n.props.children) : typeof n === 'string' || typeof n === 'number' ? String(n) : ''

let state = null, changed = false
const { AddDayOff } = load('platform/schedule/components/AddDayOff.tsx', {
  'react/jsx-runtime': runtime, 'next/link': link, '../../components/CommandForm': { CommandForm: 'form' },
  react: { useState: () => [state, next => { state = next; changed = true }] },
})

/** The Days off form on the schedule for a day and page of waiting visits; opening another day keeps its state, as React does. */
function schedule() {
  state = null
  let props
  const { default: Page } = load('platform/schedule/screens/SchedulePage.tsx', {
    'react/jsx-runtime': runtime, 'next/link': link, '../../lib/format': {},
    '../../components/ui': { Page: 'main', Row: 'div', Section: 'section', Status: 'i', Meta: 'span', Empty: 'p' },
    '../../components/ActionButton': { ActionButton: 'button' }, '../components/BookingNotice': { BookingNotice: 'div' }, '../components/SlotPicker': { SlotPicker: 'i' }, '../components/AddDayOff': { AddDayOff },
    '../../lib/server': {
      q: async () => ({ day: [], week: [], waiting: [], waitingCount: 120, technicianTimeOffs: [], users: [{ id: 'olu', name: 'Olu', role: { canManageSettings: true } }, { id: 'ana', name: 'Ana', role: {} }] }),
      company: async () => ({ timezone: 'UTC', currencyCode: 'USD' }), viewer: async () => ({ can: () => true }),
      todayIso: () => TODAY, plusDays: (date, n) => new Date(Date.parse(date) + n * 864e5).toISOString().slice(0, 10),
    },
  })
  const view = () => { let tree; do { changed = false; tree = nodes(AddDayOff(props)) } while (changed); return tree }
  return {
    open: async href => {
      const page = await Page({ searchParams: Promise.resolve(Object.fromEntries(new URL(href, 'https://biogas.invalid').searchParams)) })
      props = nodes(page).find(n => n.type === AddDayOff).props
    },
    form: () => view().find(n => n.type === 'form').props,
    /** The server's answer to a save: the stored row, as JSON. */
    save: (technicianId, day) => view().find(n => n.type === 'form').props.onDone({ id: 'off', technicianId, date: `${day}T00:00:00.000Z`, reason: '' }),
    note: () => text(view().filter(n => n.props.role === 'status')),
    link: () => view().find(n => n.type === 'a')?.props.href,
  }
}

test('a day off saved for a later week is confirmed with its person, full date and a link that keeps the waiting page', async () => {
  const page = schedule()
  await page.open(`${PATH}?date=2030-01-09&waiting=2`)
  assert.equal(page.note(), '')
  page.save('ana', '2030-01-28')
  assert.match(page.note(), /^Ana is off on Mon, Jan 28, 2030, which is not in the days listed here\./)
  assert.equal(page.link(), `${PATH}?waiting=2&date=2030-01-28`)
  await page.open(page.link())
  assert.equal(page.note(), '')
})

test('the days listed run from the open day for a week: only days outside them are pointed out', async () => {
  const page = schedule()
  await page.open(PATH)
  for (const [day, outside] of [['2030-01-06', true], ['2030-01-07', false], ['2030-01-13', false], ['2030-01-14', true], ['2031-01-08', true]]) {
    page.save('olu', day)
    assert.equal(Boolean(page.note()), outside, day)
    assert.equal(page.link(), outside ? `${PATH}?date=${day}` : undefined)
  }
  assert.match(page.note(), /^Olu is off on Wed, Jan 8, 2031/)
})

test('the note does not come back after another day has been opened, where the day off may have been removed', async () => {
  const page = schedule()
  await page.open(PATH)
  page.save('ana', '2030-02-20')
  assert.ok(page.note())
  await page.open(`${PATH}?waiting=3`)
  assert.ok(page.note())
  await page.open(`${PATH}?date=2030-01-08`)
  assert.equal(page.note(), '')
  await page.open(PATH)
  assert.equal(page.note(), '')
})

test('the form itself is unchanged: same command, fields, choices and starting date', async () => {
  const page = schedule()
  await page.open(`${PATH}?date=2030-01-09`)
  const { onDone, ...form } = page.form()
  assert.equal(typeof onDone, 'function')
  assert.deepEqual(form, {
    op: 'addTechnicianTimeOff', submit: 'Add day off', paths: [PATH],
    fields: [
      { name: 'technicianId', label: 'Technician', kind: 'select', required: true, width: 'md', options: [{ value: 'ana', label: 'Ana' }, { value: 'olu', label: 'Olu' }] },
      { name: 'date', label: 'Date', kind: 'date', required: true, width: 'md', defaultValue: '2030-01-09' },
      { name: 'reason', label: 'Reason', width: 'md' },
    ],
  })
})
