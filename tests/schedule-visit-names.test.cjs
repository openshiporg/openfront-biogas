// Schedule board: a visit's controls say which visit they belong to, in words its row already shows, and still act on that visit.
// The real SchedulePage, SlotPicker and ActionButton, rendered. Page reads and the two server calls are stand-ins; nothing is sent.
// Run: node --test tests/schedule-visit-names.test.cjs
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const DAY = '2030-01-07'
const ports = {
  react: React, 'react/jsx-runtime': require('react/jsx-runtime'),
  'next/link': { __esModule: true, default: ({ children, ...props }) => React.createElement('a', props, children) }, 'next/navigation': { useRouter: () => ({ refresh() {} }) },
  '@/lib/utils': { cn: (...names) => names.filter(Boolean).join(' ') }, '@/features/dashboard/components/PageContainer': { PageContainer: ({ children }) => children },
  '../../actions/commands': { runQuery: assert.fail, runCommand: assert.fail }, '../actions/commands': { runCommand: assert.fail },
  '../../components/CommandForm': { inputClass: '' }, '../components/AddDayOff': { AddDayOff: () => null },
}
const cache = {}
function load(file) {
  if (cache[file]) return cache[file]
  const out = cache[file] = {}
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } })
  Function('exports', 'require', outputText)(out, id => {
    if (Object.hasOwn(ports, id)) return ports[id]
    const base = id.startsWith('@/') ? path.join(__dirname, '..', id.slice(2)) : path.resolve(path.dirname(file), id)
    return load([`${base}.ts`, `${base}.tsx`].find(fs.existsSync))
  })
  return out
}
const platform = path.join(__dirname, '../features/platform')
const ana = { id: 'ana', name: 'Ana', role: {} }, ben = { id: 'ben', name: 'Ben', role: {} }
const visit = (number, name, more = {}) => ({ id: `id-${number}`, number, type: 'survey', status: 'scheduled', version: 3, scheduledDate: DAY, customer: name && { name, phone: '5550100' }, site: {}, technicians: [ana], ...more })
const waits = { status: 'requested', scheduledDate: null, technicians: [] }

/** Each visit row: its group name, its buttons, and the visit each control acts on. */
async function board(day, waiting = [], { canManage = true, down = false } = {}) {
  ports['../../lib/server'] = {
    q: async () => { if (down) throw new Error('Visits could not be loaded'); return { day, week: [], waiting, waitingCount: waiting.length, users: [ana, ben], technicianTimeOffs: [] } },
    company: async () => ({ timezone: 'UTC', currencyCode: 'USD' }), viewer: async () => ({ can: () => canManage }), todayIso: () => DAY, plusDays: date => date,
  }
  const screen = `${platform}/schedule/screens/SchedulePage.tsx`
  delete cache[screen] // so it reads this board's visits
  const page = await load(screen).default({ searchParams: Promise.resolve({}) })
  const { SlotPicker } = load(`${platform}/schedule/components/SlotPicker.tsx`), { ActionButton } = load(`${platform}/components/ActionButton.tsx`)
  const plain = html => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
  const walk = node => Array.isArray(node) ? node.flatMap(walk) : node?.props ? [node, ...walk(node.props.children)] : []
  return walk(page).filter(node => node.type === 'div' && String(node.key).startsWith('id-')).map(row => {
    const html = renderToStaticMarkup(row), parts = walk(row)
    return {
      group: row.props.role === 'group' ? row.props['aria-label'] : undefined, buttons: [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map(match => plain(match[1])),
      seen: plain(html.replace(/<span class="sr-only">.*?<\/span>/g, '')), shown: [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map(match => plain(match[1].replace(/<span class="sr-only">.*?<\/span>/g, ''))),
      acts: [parts.find(node => node.type === SlotPicker)?.props, parts.find(node => node.type === ActionButton)?.props.vars].map(target => target && [target.visitId, target.expectedVersion]),
    }
  })
}

test('no two visits share a control name, waiting or booked, even for the same customer and type', async () => {
  const rows = await board([visit('V-103', 'Rivera'), visit('V-104', 'Rivera')], [visit('V-101', 'Rivera', waits), visit('V-102', 'Okafor', waits)])
  assert.deepEqual(rows.map(row => row.buttons), [
    ['Book…: V-101 · Survey · Rivera', 'Cancel visit: V-101 · Survey · Rivera'], ['Book…: V-102 · Survey · Okafor', 'Cancel visit: V-102 · Survey · Okafor'],
    ['Move…: V-103 · Survey · Rivera', 'Cancel visit: V-103 · Survey · Rivera'], ['Move…: V-104 · Survey · Rivera', 'Cancel visit: V-104 · Survey · Rivera'],
  ])
  assert.deepEqual(rows.map(row => row.group), ['V-101 · Survey · Rivera', 'V-102 · Survey · Okafor', 'V-103 · Survey · Rivera', 'V-104 · Survey · Rivera'])
})

test('names use only words the row already shows, and nothing private or missing', async () => {
  for (const row of await board([visit('V-1', 'Rivera'), visit('V-2', null), visit(null, 'Okafor')])) {
    for (const word of row.group.split(' · ')) assert.ok(row.seen.includes(word), word)
    assert.doesNotMatch(`${row.group} ${row.buttons}`, /5550100|null|undefined/)
    assert.ok(row.group.split(' · ').every(Boolean), `no gap in "${row.group}"`)
  }
})

test('a named control still acts on the visit it names', async () => {
  for (const row of await board([visit('V-103', 'Rivera')], [visit('V-101', 'Rivera', waits), visit('V-102', 'Okafor', { ...waits, version: 7 })])) {
    const number = row.group.split(' · ')[0], target = [`id-${number}`, number === 'V-102' ? 7 : 3]
    assert.deepEqual(row.acts, [target, target])
  }
})

test('after a failed read, reloading brings the named controls back', async () => {
  await assert.rejects(board([], [], { down: true }), /could not be loaded/)
  assert.equal((await board([visit('V-1', 'Rivera')]))[0].buttons[0], 'Move…: V-1 · Survey · Rivera')
})

test('normal: what is visible is unchanged, and finished visits or staff who cannot manage visits get no controls', async () => {
  assert.deepEqual((await board([visit('V-1', 'Rivera')], [visit('V-2', 'Okafor', waits)])).map(row => row.shown), [['Book…', 'Cancel visit'], ['Move…', 'Cancel visit']])
  assert.deepEqual((await board([visit('V-1', 'Rivera', { status: 'completed' })]))[0].buttons, [])
  assert.deepEqual((await board([visit('V-1', 'Rivera')], [], { canManage: false }))[0].buttons, [])
})
