// Staff slot picker: when a booking is refused because the slot has gone or a technician is now off that day, the
// dispatcher must still see why, and a technician who is no longer free must not be sent again.
// The real picker, with refusals raised by the real takeSlots and passed through the dashboard's real error filter.
// React's hooks run in memory; the router, the two server calls and the rows are stand-ins, so nothing is scheduled.
// Run: node --test tests/schedule-slot-picker.test.cjs
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

function load(file, ports = {}, globals = {}) {
  const fileName = path.join(__dirname, '..', 'features', file)
  const { outputText, diagnostics } = ts.transpileModule(fs.readFileSync(fileName, 'utf8'), { fileName, reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } })
  assert.equal(diagnostics.length, 0, `${file} does not parse`)
  const out = {}
  Function('exports', 'require', ...Object.keys(globals), outputText)(out, name => { assert.ok(Object.hasOwn(ports, name), name); return ports[name] }, ...Object.values(globals))
  return out
}
const jsx = (type, props) => ({ type, props })
const nodes = n => Array.isArray(n) ? n.flatMap(nodes) : n?.props ? [n, ...nodes(n.props.children)] : []
const text = n => Array.isArray(n) ? n.map(text).join('') : n?.props ? text(n.props.children) : typeof n === 'string' || typeof n === 'number' ? String(n) : ''

const { takeSlots } = load('keystone/services/scheduling.ts', {
  '../lib/errors': load('keystone/lib/errors.ts'), '../lib/time': load('keystone/lib/time.ts'),
  './settings': { getSettings: async () => ({ slotsPerTechnicianPerDay: 4, timezone: 'UTC' }) },
})
const security = load('dashboard/lib/security.ts'), { publicGraphQLErrorMessage } = security
/** The text the picker receives when takeSlots refuses this technician. */
async function refusal({ off = false, taken = false }) {
  const tx = {
    technicianTimeOff: { findFirst: async () => (off ? { id: 'off' } : null) }, $executeRaw: async () => 0,
    visitSlotUsage: { create: async () => { if (taken) throw Object.assign(new Error('duplicate'), { code: 'P2002' }) } },
  }
  const error = await takeSlots(tx, 'visit', '2030-01-07', 0, ['ana']).then(() => assert.fail('expected a refusal'), caught => caught)
  assert.equal(error.code, 'CAPACITY_FULL')
  return publicGraphQLErrorMessage({ response: { errors: [{ message: error.message, extensions: { code: error.code } }] } })
}
const MOVED = 'This was changed by someone else. Reload and try again.'
let TAKEN, OFF
test.before(async () => { TAKEN = await refusal({ taken: true }); OFF = await refusal({ off: true }) })
const slot = (slotIndex, ...technicianIds) => ({ date: '2030-01-07', slotIndex, windowStart: '2030-01-07T09:00:00Z', windowEnd: '2030-01-07T11:00:00Z', technicianIds })
const free = (...slots) => ({ ok: true, data: slots })
const no = error => ({ ok: false, error })

/** 'lost' is a connection that drops before the reply arrives. */
const answered = reply => { if (reply === 'lost') throw new TypeError('Failed to fetch'); return reply }

/** `reads` answers each request for free slots in turn, `bookings` each attempt to book. */
function picker(reads, bookings = [], props = {}) {
  const cells = [], running = new Set(), sent = [], asked = []
  let index = 0, refreshed = 0, effects = []
  // Focus as Chrome and Safari keep it: a button that becomes disabled or disappears loses it to the page body.
  const body = {}, listeners = new Set(), moved = type => { for (const entry of [...listeners]) if (entry.type === type) entry.run() }
  const page = { body, activeElement: body, addEventListener: (type, run) => listeners.add({ type, run }), removeEventListener: (type, run) => { for (const entry of listeners) if (entry.type === type && entry.run === run) listeners.delete(entry) } }
  const focus = element => { page.activeElement = element; moved('focusin') }
  // Each control on screen by name; a control that goes away and comes back is a new element, and a disabled one cannot take focus.
  const controls = new Map(), refs = new Set()
  const React = {
    useState(initial) {
      const cell = cells[index++] ??= { value: initial }
      return [cell.value, next => { cell.value = typeof next === 'function' ? next(cell.value) : next }]
    },
    useRef(current) { return cells[index++] ??= { current } },
    useEffect(run, deps) { const cell = cells[index++] ??= {}; if (!cell.deps || deps.some((value, i) => value !== cell.deps[i])) { cell.deps = deps; effects.push(() => { cell.stop?.(); cell.stop = run() }) } },
    useTransition: () => [running.size > 0, work => { const job = Promise.resolve(work()).finally(() => running.delete(job)); running.add(job) }],
  }
  // The board's message, outside the picker: its text, and focus when it is given.
  const line = { text: '' }, notice = props.board === false ? null : { show: text => { line.text = text }, clear: () => { line.text = '' }, focus: () => focus(line) }
  const ports = {
    react: React, './BookingNotice': { useBookingNotice: () => notice }, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
    'next/navigation': { useRouter: () => ({ refresh() { refreshed++ } }) }, '@/lib/utils': { cn: () => '' },
    '@/features/dashboard/lib/security': security, '../../components/CommandForm': { inputClass: '' }, '../../components/ActionButton': { pillClass: '' },
    '../../actions/commands': {
      runQuery: async (operation, input) => { assert.equal(operation, 'staffVisitSlots'); asked.push(input); assert.ok(reads.length, 'unexpected read of free slots'); return answered(reads.shift()) },
      runCommand: async (operation, { input }, key) => { assert.equal(operation, 'scheduleVisit'); sent.push({ version: input.expectedVersion, technicianIds: input.technicianIds, slotIndex: input.slotIndex, key }); assert.ok(bookings.length, 'unexpected booking'); return answered(bookings.shift()) },
    },
  }
  const out = load('platform/schedule/components/SlotPicker.tsx', ports, { document: page })
  const view = () => {
    index = 0; effects = []
    const tree = nodes(out.SlotPicker({ visitId: 'visit', expectedVersion: 3, from: '2030-01-06', techs: [{ id: 'ana', name: 'Ana' }, { id: 'ben', name: 'Ben' }, { id: 'cy', name: 'Cy' }], timezone: 'UTC', paths: [], ...props }))
    const buttons = tree.filter(n => n.type === 'button'), open = tree.some(n => n.type === 'select')
    const shown = new Map([
      ...tree.filter(n => n.type === 'label').map(n => [text(n.props.children[0] ?? n), nodes(n).find(field => field.type === 'select')]),
      ...buttons.map((n, i) => [i ? text(n).split(':')[0] : open ? 'Book' : 'Book…', n]),
    ])
    for (const name of controls.keys()) if (!shown.has(name)) controls.delete(name)
    for (const [name, n] of shown) {
      const element = controls.get(name) ?? { focus() { if (controls.get(name) === element && !element.disabled) focus(element) } }
      element.disabled = Boolean(n.props.disabled)
      controls.set(name, element)
    }
    // As React does, refs are cleared when their element goes away.
    for (const ref of refs) ref.current = null
    refs.clear()
    for (const n of tree) if (n.props.ref) { refs.add(n.props.ref); n.props.ref.current = [...shown].map(([name, node]) => node === n && controls.get(name)).find(Boolean) ?? { contains: element => [...controls.values()].includes(element) } }
    if (page.activeElement.focus && (page.activeElement.disabled || ![...controls.values()].includes(page.activeElement))) page.activeElement = body
    effects.forEach(run => run())
    return tree
  }
  const select = label => { const field = view().find(n => n.type === 'label' && text(n).startsWith(label)); return field && nodes(field).find(n => n.type === 'select') }
  const settle = async () => { while (running.size) await Promise.all(running) }
  const ui = {
    sent, asked, refreshed: () => refreshed,
    locked: () => ['Free slot', 'Technician', 'Second'].map(label => Boolean(select(label).props.disabled)),
    /** What a select shows: its value only while that value is still offered. */
    shows: label => { const field = select(label); return field && nodes(field).some(n => n.type === 'option' && n.props.value === field.props.value) ? field.props.value : '' },
    choose: (label, value) => {
      const field = select(label)
      assert.ok(nodes(field).some(n => n.type === 'option' && n.props.value === value), `${label} offers ${value}`)
      field.props.onChange({ target: { value } })
    },
    pick: (slotIndex, technician, second) => { ui.choose('Free slot', `2030-01-07|${slotIndex}`); ui.choose('Technician', technician); if (second) ui.choose('Second', second) },
    press: async (label = 'Book') => { view().find(n => n.type === 'button' && text(n).startsWith(label)).props.onClick({ type: 'click' }); await settle() },
    /** Clicks Close as a browser would: a disabled button does nothing. Returns whether the picker is still open. */
    close: () => { const button = view().find(n => n.type === 'button' && text(n) === 'Close'); if (!button.props.disabled) button.props.onClick(); return ui.buttons().includes('Close') },
    focusBook: () => ui.focus('Book'), focus: name => { view(); controls.get(name).focus() }, focusElsewhere: () => focus({}), clickBlankPage: () => { page.activeElement = body; moved('pointerdown') }, visitElsewhere: () => { focus({}); page.activeElement = body },
    /** Where focus is once the page has settled. */
    focused: () => { view(); return page.activeElement === body ? 'page' : [...controls].find(([, element]) => element === page.activeElement)?.[0] ?? 'elsewhere' },
    said: () => line.text, onMessage: () => page.activeElement === line,
    /** The refreshed board no longer has this picker: React cleans up its effects, and any focus inside it is lost. */
    leave: () => { if ([...controls.values()].includes(page.activeElement)) page.activeElement = body; for (const cell of cells) cell.stop?.() },
    listening: () => listeners.size,
    off: () => view().filter(n => n.type === 'button' && n.props.disabled).map(text),
    buttons: () => view().filter(n => n.type === 'button').map(text),
    note: () => view().filter(n => n.props.role === 'status').map(text).join(' | '),
    alert: () => view().filter(n => n.props.role === 'alert').map(text).join(' | '),
    text: () => { index = 0; return view().filter(n => n.type === 'span').map(text).join(' | ') },
  }
  return ui
}

test('the submitted slot and crew stay locked until booking succeeds', async () => {
  let finish
  const reply = new Promise(resolve => { finish = resolve })
  const ui = picker([free(slot(0, 'ana', 'ben', 'cy'), slot(1, 'cy'))], [reply])
  await ui.press()
  ui.pick(0, 'ana', 'ben')
  assert.deepEqual(ui.locked(), [false, false, false])
  const booking = ui.press()
  assert.deepEqual(ui.locked(), [true, true, true])
  assert.equal(ui.sent[0].slotIndex, 0)
  assert.deepEqual(ui.sent[0].technicianIds, ['ana', 'ben'])
  assert.doesNotMatch(ui.text(), /Booked/)
  finish({ ok: true, data: {} })
  await booking
  assert.match(ui.text(), /Booked/)
  assert.equal(ui.refreshed(), 1)
})

test('a refusal keeps choices locked through refresh, then allows a corrected booking', async () => {
  let refresh
  const reloading = new Promise(resolve => { refresh = resolve })
  const ui = picker([free(slot(0, 'ana', 'ben')), reloading], [no(OFF), { ok: true, data: {} }])
  await ui.press()
  ui.pick(0, 'ana')
  const booking = ui.press()
  await Promise.resolve()
  assert.equal(ui.asked.length, 2)
  assert.deepEqual(ui.locked(), [true, true, true])
  refresh(free(slot(0, 'ben'), slot(1, 'cy')))
  await booking
  assert.match(ui.alert(), /off that day/)
  assert.deepEqual(ui.locked(), [false, false, false])
  assert.equal(ui.shows('Technician'), '')
  assert.equal(ui.sent.length, 1)
  ui.pick(1, 'cy')
  await ui.press()
  assert.equal(ui.sent[1].slotIndex, 1)
  assert.deepEqual(ui.sent[1].technicianIds, ['cy'])
  assert.notEqual(ui.sent[0].key, ui.sent[1].key)
  assert.equal(ui.refreshed(), 1)
})

test('when the slot has just been taken, the reason stays on screen after the free slots reload', async () => {
  const ui = picker([free(slot(0, 'ana'), slot(1, 'ana')), free(slot(1, 'ana'))], [no(TAKEN)])
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  assert.equal(ui.asked.length, 2)
  assert.match(ui.alert(), /That slot was just taken/)
  assert.equal(ui.shows('Free slot'), '')
})

test('a second technician who is no longer free is dropped and not sent again', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben', 'cy')), free(slot(0, 'ana', 'cy'))], [no(TAKEN), { ok: true, data: {} }])
  await ui.press()
  ui.pick(0, 'ana', 'ben')
  await ui.press()
  assert.equal(ui.shows('Technician'), 'ana')
  assert.equal(ui.shows('Second'), '')
  await ui.press()
  assert.deepEqual(ui.sent.map(booking => booking.technicianIds), [['ana', 'ben'], ['ana']])
  assert.notEqual(ui.sent[0].key, ui.sent[1].key)
})

test('a lead technician who is no longer free must be chosen again before anything is sent', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben')), free(slot(0, 'ben'))], [no(TAKEN), { ok: true, data: {} }])
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  assert.equal(ui.shows('Technician'), '')
  await ui.press()
  assert.equal(ui.sent.length, 1)
  assert.equal(ui.alert(), 'Pick a technician.')
  ui.choose('Technician', 'ben')
  await ui.press()
  assert.deepEqual(ui.sent[1].technicianIds, ['ben'])
})

test('when no slots are left, both the refusal and the empty list are stated', async () => {
  const ui = picker([free(slot(0, 'ana')), free()], [no(TAKEN)])
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  assert.match(ui.alert(), /That slot was just taken/)
  assert.match(ui.text(), /No free slots in the next 14 days/)
})

test('when the reload also fails, both problems are stated', async () => {
  const ui = picker([free(slot(0, 'ana')), no('Lookup failed')], [no(TAKEN)])
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  assert.match(ui.alert(), /That slot was just taken.*Lookup failed/)
})

test('a lead technician now off that day is dropped after one reload, with the reason shown and nothing resent', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben'), slot(1, 'ana')), free(slot(0, 'ben'))], [no(OFF), { ok: true, data: {} }])
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  assert.equal(ui.asked.length, 2)
  assert.equal(ui.sent.length, 1)
  assert.match(ui.alert(), /That technician is off that day/)
  assert.equal(ui.shows('Technician'), '')
  assert.throws(() => ui.choose('Technician', 'ana'), /offers ana/)
  ui.choose('Technician', 'ben')
  await ui.press()
  assert.deepEqual(ui.sent.map(booking => booking.technicianIds), [['ana'], ['ben']])
  assert.notEqual(ui.sent[0].key, ui.sent[1].key)
  assert.equal(ui.asked.length, 2)
})

test('a second technician now off that day is dropped and the lead is kept', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben', 'cy')), free(slot(0, 'ana', 'cy'))], [no(OFF)])
  await ui.press()
  ui.pick(0, 'ana', 'ben')
  await ui.press()
  assert.equal(ui.shows('Technician'), 'ana')
  assert.equal(ui.shows('Second'), '')
  assert.match(ui.alert(), /That technician is off that day/)
  assert.equal(ui.sent.length, 1)
})

test('if the day off was cancelled meanwhile, the same booking is only retried by hand and keeps its key', async () => {
  const ui = picker([free(slot(0, 'ana')), free(slot(0, 'ana'))], [no(OFF), { ok: true, data: {} }])
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  assert.equal(ui.sent.length, 1)
  assert.equal(ui.shows('Technician'), 'ana')
  await ui.press()
  assert.equal(ui.sent.length, 2)
  assert.equal(ui.sent[0].key, ui.sent[1].key)
})

test('another refusal is shown without a reload, and trying the same booking again reuses its key', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben'))], [no(MOVED), { ok: true, data: {} }])
  await ui.press()
  ui.pick(0, 'ana', 'ben')
  await ui.press()
  assert.equal(ui.alert(), MOVED)
  assert.equal(ui.asked.length, 1)
  await ui.press()
  assert.deepEqual(ui.sent.map(booking => booking.technicianIds), [['ana', 'ben'], ['ana', 'ben']])
  assert.equal(ui.sent[0].key, ui.sent[1].key)
  assert.equal(ui.refreshed(), 1)
  assert.match(ui.text(), /Booked/)
  assert.equal(ui.alert(), '')
})

test('opening the picker shows no error unless the free slots fail to load, and changing slot clears the technicians', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben'), slot(1, 'ana', 'ben'))])
  await ui.press()
  assert.equal(ui.alert(), '')
  ui.pick(0, 'ana', 'ben')
  ui.choose('Free slot', '2030-01-07|1')
  assert.equal(ui.shows('Technician'), '')
  assert.equal(ui.shows('Second'), '')
  const failed = picker([no('Lookup failed')])
  await failed.press()
  assert.equal(failed.alert(), 'Lookup failed')
})

const starts = ui => ui.asked.map(request => `${request.from}+${request.days}`)

test('later and earlier dates page two weeks at a time and never go before today', async () => {
  const ui = picker([free(slot(0, 'ana')), free(), free(slot(0, 'ana'))])
  await ui.press()
  assert.ok(!ui.buttons().includes('Earlier dates'))
  ui.pick(0, 'ana')
  await ui.press('Later')
  assert.equal(ui.shows('Free slot'), '')
  assert.match(ui.text(), /No free slots from Sun, Jan 20 to Sat, Feb 2/)
  await ui.press('Earlier')
  assert.deepEqual(starts(ui), ['2030-01-06+14', '2030-01-20+14', '2030-01-06+14'])
  assert.equal(ui.shows('Free slot'), '')
  assert.ok(!ui.buttons().includes('Earlier dates'))
  assert.equal(ui.sent.length, 0)
})

test('a visit booked beyond the first two weeks opens around its own date', async () => {
  for (const [near, expected] of [['2030-03-10', '2030-03-03'], ['2030-01-20', '2030-01-13'], ['2030-01-19', '2030-01-06'], ['2029-12-01', '2030-01-06'], [null, '2030-01-06']]) {
    const ui = picker([free()], [], { near })
    await ui.press()
    assert.deepEqual(starts(ui), [`${expected}+14`], String(near))
  }
  const ui = picker([free(), free()], [], { near: '2030-01-20' })
  await ui.press()
  await ui.press('Earlier')
  assert.equal(ui.asked[1].from, '2030-01-06')
})

test('when later dates fail to load, the dates and choice on screen stay and it can be tried again', async () => {
  const ui = picker([free(slot(0, 'ana')), no('Lookup failed'), free(slot(1, 'ana'))])
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press('Later')
  assert.equal(ui.alert(), 'Lookup failed')
  assert.equal(ui.shows('Technician'), 'ana')
  await ui.press('Later')
  assert.equal(ui.alert(), '')
  assert.deepEqual(starts(ui), ['2030-01-06+14', '2030-01-20+14', '2030-01-20+14'])
})

test('a refused booking on later dates reloads those same dates', async () => {
  const ui = picker([free(), free(slot(0, 'ana')), free(slot(1, 'ana'))], [no(TAKEN)])
  await ui.press()
  await ui.press('Later')
  ui.pick(0, 'ana')
  await ui.press()
  assert.match(ui.alert(), /That slot was just taken/)
  assert.deepEqual(starts(ui).slice(1), ['2030-01-20+14', '2030-01-20+14'])
})

const later = () => { let answer; const reply = new Promise(resolve => { answer = resolve }); return [reply, answer] }

test('Close does nothing while a booking is being sent, so it cannot look cancelled', async () => {
  const [reply, answer] = later()
  const ui = picker([free(slot(0, 'ana'))], [reply])
  await ui.press()
  ui.pick(0, 'ana')
  const booking = ui.press()
  assert.equal(ui.close(), true)
  assert.equal(ui.shows('Technician'), 'ana')
  answer({ ok: true, data: {} })
  await booking
  assert.match(ui.text(), /Booked/)
  assert.ok(!ui.buttons().includes('Close'))
  assert.deepEqual([ui.sent.length, ui.refreshed()], [1, 1])
})

test('after a refusal, Close waits for the free slots to reload, then closes the picker for good', async () => {
  const [reload, answer] = later()
  const ui = picker([free(slot(0, 'ana')), reload, free(slot(1, 'ana'))], [no(TAKEN)])
  await ui.press()
  ui.pick(0, 'ana')
  const booking = ui.press()
  await Promise.resolve()
  assert.equal(ui.asked.length, 2)
  assert.equal(ui.close(), true)
  answer(free(slot(1, 'ana')))
  await booking
  assert.match(ui.alert(), /That slot was just taken/)
  assert.equal(ui.close(), false)
  assert.equal(ui.sent.length, 1)
  await ui.press()
  assert.equal(ui.alert(), '')
  assert.ok(ui.buttons().includes('Close'))
})

test('Close waits for other dates to load, and works at once when nothing is running or a request has failed', async () => {
  const [dates, answer] = later()
  const ui = picker([free(slot(0, 'ana')), dates])
  await ui.press()
  const loading = ui.press('Later')
  assert.equal(ui.close(), true)
  answer(no('Lookup failed'))
  await loading
  assert.equal(ui.close(), false)
  const refused = picker([free(slot(0, 'ana'))], [no(MOVED)])
  await refused.press()
  refused.pick(0, 'ana')
  await refused.press()
  assert.equal(refused.close(), false)
  assert.equal(refused.sent.length, 1)
})

test('a visit changed by someone else can be reloaded, and is only booked again by choosing again', async () => {
  const props = { expectedVersion: 3 }
  const ui = picker([free(slot(0, 'ana')), free(slot(0, 'ana'), slot(1, 'ana'))], [no(MOVED), { ok: true, data: {} }], props)
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  assert.equal(ui.alert(), MOVED)
  assert.deepEqual([ui.sent.length, ui.refreshed()], [1, 0])
  await ui.press('Reload visit')
  assert.deepEqual([ui.sent.length, ui.refreshed(), ui.asked.length, ui.alert()], [1, 1, 1, ''])
  assert.deepEqual(ui.buttons(), ['Book…'])
  props.expectedVersion = 4
  await ui.press()
  assert.equal(ui.shows('Free slot'), '')
  await ui.press('Book')
  assert.equal(ui.sent.length, 1)
  ui.pick(1, 'ana')
  await ui.press('Book')
  assert.deepEqual(ui.sent.map(booking => booking.version), [3, 4])
  assert.notEqual(ui.sent[0].key, ui.sent[1].key)
})

test('a visit that can no longer be moved can be reloaded; other problems do not offer it', async () => {
  const offered = async (error, reads = []) => {
    const ui = picker([free(slot(0, 'ana')), ...reads], [no(error)])
    await ui.press()
    assert.ok(!ui.buttons().includes('Reload visit'))
    ui.pick(0, 'ana')
    await ui.press()
    assert.ok(ui.alert())
    return ui.buttons().includes('Reload visit')
  }
  assert.equal(await offered('This visit can no longer be moved.'), true)
  assert.equal(await offered(TAKEN, [free(slot(0, 'ana'))]), false)
  assert.equal(await offered(OFF, [free(slot(0, 'ana'))]), false)
  assert.equal(await offered('Only active field staff can be assigned to a visit.'), false)
})

/** A chosen slot with focus on Book, sent from the keyboard. */
async function sendFromKeyboard(...replies) {
  const [reply, answer] = later()
  const ui = picker([free(slot(0, 'ana')), ...replies], [reply, { ok: true, data: {} }])
  await ui.press()
  ui.pick(0, 'ana')
  ui.focusBook()
  const booking = ui.press()
  assert.equal(ui.focused(), 'page')
  return { ui, answer: async result => { answer(result); await booking } }
}

test('after a refusal, focus is back on Book, and booking again reuses the key', async () => {
  const { ui, answer } = await sendFromKeyboard()
  await answer(no(MOVED))
  assert.equal(ui.focused(), 'Book')
  assert.equal(ui.sent.length, 1, 'nothing is resent by itself')
  await ui.press()
  assert.equal(ui.sent[0].key, ui.sent[1].key)
})

test('focus waits for the free slots to reload, whether or not they load', async () => {
  for (const result of [free(slot(0, 'ana')), no('Lookup failed')]) {
    const [reload, loaded] = later()
    const { ui, answer } = await sendFromKeyboard(reload)
    const refused = answer(no(TAKEN))
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(ui.asked.length, 2)
    assert.equal(ui.focused(), 'page')
    loaded(result)
    await refused
    assert.equal(ui.focused(), 'Book')
  }
})

test('a dispatcher who moved on while waiting is left alone', async () => {
  for (const [move, where] of [['focusElsewhere', 'elsewhere'], ['clickBlankPage', 'page'], ['visitElsewhere', 'page']]) {
    const { ui, answer } = await sendFromKeyboard()
    ui[move]()
    await answer(no(MOVED))
    assert.equal(ui.focused(), where)
    assert.equal(ui.listening(), 0)
  }
})

test('focus that moved on before the page first showed the wait is left alone too', async () => {
  const [reply, answer] = later()
  const ui = picker([free(slot(0, 'ana'))], [reply])
  await ui.press()
  ui.pick(0, 'ana')
  ui.focusBook()
  const booking = ui.press()
  ui.focusElsewhere()
  assert.equal(ui.focused(), 'elsewhere')
  answer(no(MOVED))
  await booking
  assert.equal(ui.focused(), 'elsewhere')
})

test('Book is not given focus it never had, and a finished booking leaves focus on the button that opened the picker', async () => {
  const [reply, refuse] = later(), [dates, loaded] = later()
  const ui = picker([free(slot(0, 'ana')), dates], [reply])
  await ui.press()
  assert.equal(ui.focused(), 'page', 'opening')
  ui.pick(0, 'ana')
  const booking = ui.press()
  assert.equal(ui.focused(), 'page')
  refuse(no(MOVED))
  await booking
  assert.equal(ui.focused(), 'page', 'refused without focus')
  const loading = ui.press('Later')
  assert.equal(ui.focused(), 'page')
  loaded(free(slot(0, 'ana')))
  await loading
  assert.equal(ui.focused(), 'page', 'other dates')
  const { ui: booked, answer } = await sendFromKeyboard()
  await answer({ ok: true, data: {} })
  assert.equal(booked.focused(), 'Book…', 'booked')
  assert.match(booked.text(), /Booked/)
  assert.equal(booked.listening(), 0)
})

const AGAIN = 'Ben is not on this booking. Choose the second technician again if needed.', BUSY = 'Ben is not on this booking: not free in this slot.'

test('after a refusal, a new slot says the second technician was left off, and sends only who is chosen', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben'), slot(1, 'ana', 'ben')), free(slot(1, 'ana', 'ben'))], [no(TAKEN), { ok: true, data: {} }])
  await ui.press()
  ui.pick(0, 'ana', 'ben')
  assert.equal(ui.note(), '')
  await ui.press()
  ui.choose('Free slot', '2030-01-07|1')
  assert.deepEqual([ui.shows('Technician'), ui.shows('Second')], ['', ''], 'nobody is put on the new slot')
  assert.equal(ui.note(), AGAIN)
  ui.choose('Technician', 'ana')
  assert.equal(ui.note(), AGAIN)
  await ui.press()
  assert.deepEqual(ui.sent.map(booking => booking.technicianIds), [['ana', 'ben'], ['ana']], 'the note does not block or change a booking')
})

test('choosing the second technician again clears the note and sends both', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben'), slot(1, 'ana', 'ben')), free(slot(1, 'ana', 'ben'))], [no(TAKEN), { ok: true, data: {} }])
  await ui.press()
  ui.pick(0, 'ana', 'ben')
  await ui.press()
  ui.pick(1, 'ana', 'ben')
  assert.equal(ui.note(), '')
  await ui.press()
  assert.deepEqual(ui.sent[1].technicianIds, ['ana', 'ben'])
})

test('a second technician who is not free is named, in the same slot after a refusal and in a new one', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben')), free(slot(0, 'ana'), slot(1, 'ana'))], [no(OFF)])
  await ui.press()
  ui.pick(0, 'ana', 'ben')
  await ui.press()
  assert.equal(ui.shows('Technician'), 'ana')
  assert.equal(ui.note(), BUSY)
  ui.choose('Free slot', '2030-01-07|1')
  assert.equal(ui.note(), BUSY)
})

test('the note follows other dates, and goes once someone else or nobody is chosen, or that person leads', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben', 'cy')), free(slot(1, 'ana', 'ben', 'cy'))])
  await ui.press()
  ui.pick(0, 'ana', 'ben')
  await ui.press('Later')
  assert.equal(ui.note(), '', 'no slot is chosen yet')
  ui.choose('Free slot', '2030-01-07|1')
  assert.equal(ui.note(), AGAIN)
  ui.choose('Technician', 'ben')
  assert.equal(ui.note(), '')
  ui.choose('Technician', 'ana')
  assert.equal(ui.note(), AGAIN)
  ui.choose('Second', 'cy')
  assert.equal(ui.note(), '')
  ui.choose('Second', '')
  ui.choose('Free slot', '2030-01-07|1')
  assert.equal(ui.note(), '', 'None was the last choice')
})

test('a visit that never had a second technician, was booked, or was reloaded starts without the note', async () => {
  const single = picker([free(slot(0, 'ana', 'ben'), slot(1, 'ana', 'ben'))])
  await single.press()
  single.pick(0, 'ana')
  single.choose('Free slot', '2030-01-07|1')
  assert.equal(single.note(), '')
  for (const [reply, after] of [[{ ok: true, data: {} }, null], [no(MOVED), 'Reload visit']]) {
    const ui = picker([free(slot(0, 'ana', 'ben')), free(slot(1, 'ana', 'ben'))], [reply])
    await ui.press()
    ui.pick(0, 'ana', 'ben')
    await ui.press()
    if (after) await ui.press(after)
    await ui.press()
    ui.choose('Free slot', '2030-01-07|1')
    assert.equal(ui.note(), '')
  }
})

// What the app returns when it loses the reply from its own API: nothing in it says the booking was refused.
const UNCLEAR = no(publicGraphQLErrorMessage(new TypeError('fetch failed')))
const MAYBE = /may already be saved/

for (const [name, reply] of [['the connection drops', 'lost'], ['the app loses the reply', UNCLEAR]]) {
  test(`when ${name}, the booking is called unconfirmed and only the same request can be sent again`, async () => {
    const ui = picker([free(slot(0, 'ana', 'ben'), slot(1, 'ana'))], [reply, { ok: true, data: {} }])
    await ui.press()
    ui.pick(0, 'ana', 'ben')
    await ui.press()
    assert.match(ui.alert(), MAYBE)
    assert.doesNotMatch(ui.text(), /Booked/)
    assert.deepEqual([ui.sent.length, ui.refreshed(), ui.asked.length], [1, 0, 1], 'nothing is resent or reloaded by itself')
    assert.deepEqual(ui.locked(), [true, true, true])
    assert.deepEqual(ui.off(), ['Later dates', 'Close'])
    await ui.press()
    assert.equal(ui.sent[0].key, ui.sent[1].key)
    assert.deepEqual(ui.sent[1].technicianIds, ['ana', 'ben'])
    assert.match(ui.text(), /Booked/)
    assert.equal(ui.alert(), '')
  })
}

test('an unconfirmed booking can be checked by hand, which reloads the page once and sends nothing', async () => {
  const props = { expectedVersion: 3 }
  const ui = picker([free(slot(0, 'ana')), free(slot(1, 'ana'))], ['lost', { ok: true, data: {} }], props)
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  await ui.press('Check booking')
  assert.deepEqual([ui.sent.length, ui.refreshed(), ui.alert()], [1, 1, ''])
  assert.deepEqual(ui.buttons(), ['Book…'])
  props.expectedVersion = 4
  await ui.press()
  ui.pick(1, 'ana')
  assert.deepEqual(ui.off(), [])
  await ui.press()
  assert.deepEqual(ui.sent.map(booking => booking.version), [3, 4])
})

test('if the page shows a newer visit while a booking is unconfirmed, Book reloads instead of sending a different request', async () => {
  const props = { expectedVersion: 3 }
  const ui = picker([free(slot(0, 'ana'))], ['lost'], props)
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  props.expectedVersion = 4
  await ui.press()
  assert.deepEqual([ui.sent.length, ui.refreshed()], [1, 1])
  assert.deepEqual(ui.buttons(), ['Book…'])
})

test('a clear refusal after an unconfirmed try ends the uncertainty', async () => {
  const ui = picker([free(slot(0, 'ana'), slot(1, 'ana')), free(slot(1, 'ana'))], ['lost', no(TAKEN), { ok: true, data: {} }])
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  await ui.press()
  assert.match(ui.alert(), /That slot was just taken/)
  assert.doesNotMatch(ui.alert(), MAYBE)
  assert.ok(!ui.buttons().includes('Check booking'))
  ui.pick(1, 'ana')
  await ui.press()
  assert.notEqual(ui.sent[1].key, ui.sent[2].key)
})

test('losing the list of free slots is only a failed load, and it can be tried again', async () => {
  const ui = picker(['lost', free(slot(0, 'ana')), 'lost', free(slot(1, 'ana'))])
  await ui.press()
  assert.equal(ui.alert(), 'Free slots could not be loaded. Try again.')
  await ui.press()
  assert.equal(ui.alert(), '')
  ui.pick(0, 'ana')
  await ui.press('Later')
  assert.match(ui.alert(), /could not be loaded/)
  assert.deepEqual(ui.locked(), [false, false, false])
  await ui.press('Later')
  assert.equal(ui.alert(), '')
})

test('a refusal about the old choice goes once the slot, technician or second technician changes', async () => {
  for (const [label, value] of [['Free slot', '2030-01-07|1'], ['Technician', 'cy'], ['Second', 'ben']]) {
    for (const reason of [TAKEN, OFF]) {
      const all = [slot(0, 'ana', 'ben', 'cy'), slot(1, 'ana', 'ben')]
      const ui = picker([free(...all), free(...all)], [no(reason)])
      await ui.press()
      ui.pick(0, 'ana')
      await ui.press()
      assert.match(ui.alert(), /Check the slot and technicians/, 'it stays until something is chosen')
      ui.choose(label, value)
      assert.equal(ui.alert(), '', `${label} after "${reason}"`)
      assert.equal(ui.sent.length, 1)
    }
  }
})

test('a new choice that is refused shows its own reason', async () => {
  const ui = picker([free(slot(0, 'ana'), slot(1, 'ana')), free(slot(1, 'ana')), free()], [no(TAKEN), no(OFF)])
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  ui.pick(1, 'ana')
  assert.equal(ui.alert(), '')
  await ui.press()
  assert.match(ui.alert(), /That technician is off that day/)
  assert.doesNotMatch(ui.alert(), /just taken/)
})

test('sending the same choice again replaces the old refusal instead of adding to it', async () => {
  const [reply, answer] = later()
  const ui = picker([free(slot(0, 'ana')), free(slot(0, 'ana'))], [no(TAKEN), reply])
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  const booking = ui.press()
  assert.equal(ui.alert(), '')
  answer(no(MOVED))
  await booking
  assert.equal(ui.alert(), MOVED)
  assert.equal(ui.sent[0].key, ui.sent[1].key)
})

test('a list that could not be refreshed is still said to be old after another choice', async () => {
  const ui = picker([free(slot(0, 'ana'), slot(1, 'ana')), no('Lookup failed')], [no(TAKEN)])
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  ui.choose('Free slot', '2030-01-07|1')
  assert.equal(ui.alert(), 'Free slots could not be refreshed: Lookup failed')
})

test('a problem that is not about the choice stays, with its way out', async () => {
  for (const [reason, action] of [[MOVED, 'Reload visit'], ['This visit can no longer be moved.', 'Reload visit'], ['The get-ready checklist is not done. Tick the items or override with a reason first.', null], ['Ticket not found.', null]]) {
    const ui = picker([free(slot(0, 'ana', 'ben'), slot(1, 'ana', 'ben'))], [no(reason)])
    await ui.press()
    ui.pick(0, 'ana')
    await ui.press()
    ui.pick(1, 'ana', 'ben')
    assert.equal(ui.alert(), reason)
    assert.equal(ui.buttons().includes('Reload visit'), action !== null)
  }
})

test('an unconfirmed booking keeps its warning and its lock', async () => {
  const ui = picker([free(slot(0, 'ana'), slot(1, 'ana'))], ['lost'])
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  assert.match(ui.alert(), MAYBE)
  assert.deepEqual(ui.locked(), [true, true, true])
  assert.ok(ui.buttons().includes('Check booking'))
})

test('normal: the reminder to choose, and a technician who may not be sent, go with the next choice', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben'))], [no('Only active field staff can be assigned to a visit.'), { ok: true, data: {} }])
  await ui.press()
  await ui.press()
  assert.equal(ui.alert(), 'Pick a slot and a technician.')
  ui.pick(0, 'ana')
  assert.equal(ui.alert(), '')
  await ui.press()
  assert.match(ui.alert(), /Only active field staff/)
  ui.choose('Technician', 'ben')
  assert.equal(ui.alert(), '')
  await ui.press()
  assert.match(ui.text(), /Booked/)
  assert.notEqual(ui.sent[0].key, ui.sent[1].key)
})

test('with a visit named, every button says which visit it is for, while waiting and after a problem too', async () => {
  const visit = 'V-101 · Survey · Rivera', named = ui => ui.buttons().map(name => { assert.ok(name.endsWith(`: ${visit}`), name); return name.slice(0, -visit.length - 2) })
  const [reply, answer] = later()
  const ui = picker([free(slot(0, 'ana')), free(slot(0, 'ana'))], [reply, no(MOVED)], { visit })
  assert.deepEqual(named(ui), ['Book…'])
  await ui.press()
  await ui.press('Later')
  assert.deepEqual(named(ui), ['Book', 'Earlier dates', 'Later dates', 'Close'])
  ui.pick(0, 'ana')
  const booking = ui.press()
  assert.equal(named(ui)[0], 'Working')
  answer(Promise.reject(new TypeError('Failed to fetch')))
  await booking
  assert.equal(named(ui).at(-1), 'Check booking')
  await ui.press()
  assert.equal(named(ui).at(-1), 'Reload visit')
  assert.equal(ui.sent[0].key, ui.sent[1].key, 'the name is not part of the request')
})

/** Presses a control from the keyboard: it has focus first, and loses it if it is switched off or goes away. */
const key = (ui, name) => { ui.focus(name); const done = ui.press(name); ui.buttons(); return done } // the page shows the wait first

test('opening lands on Free slot once the slots arrive, however long that takes, and closing returns to the opener', async () => {
  const [slots, loaded] = later()
  const ui = picker([slots, free(slot(0, 'ana'))])
  const opening = key(ui, 'Book…')
  assert.equal(ui.focused(), 'page')
  loaded(free(slot(0, 'ana')))
  await opening
  assert.equal(ui.focused(), 'Free slot')
  await key(ui, 'Close')
  assert.equal(ui.focused(), 'Book…')
  await key(ui, 'Book…')
  assert.equal(ui.focused(), 'Free slot')
})

test('when the slots cannot be loaded, focus stays with the button that was pressed', async () => {
  for (const problem of [no('Lookup failed'), 'lost']) {
    const ui = picker([problem, free(slot(0, 'ana')), problem])
    await key(ui, 'Book…')
    assert.equal(ui.focused(), 'Book…')
    await key(ui, 'Book…')
    await key(ui, 'Later dates')
    assert.equal(ui.focused(), 'Later dates')
  }
})

test('changing dates keeps focus on the button, or moves to Free slot when that button is gone', async () => {
  const ui = picker([free(slot(0, 'ana')), free(slot(0, 'ana')), free(slot(0, 'ana'))])
  await key(ui, 'Book…')
  await key(ui, 'Later dates')
  assert.equal(ui.focused(), 'Later dates')
  await key(ui, 'Earlier dates')
  assert.ok(!ui.buttons().includes('Earlier dates'))
  assert.equal(ui.focused(), 'Free slot')
})

test('a dispatcher who moves on while the picker opens is left alone, and so is one who never had focus in it', async () => {
  for (const [move, where] of [['focusElsewhere', 'elsewhere'], ['clickBlankPage', 'page'], ['visitElsewhere', 'page']]) {
    const [slots, loaded] = later()
    const ui = picker([slots])
    const opening = key(ui, 'Book…')
    assert.equal(ui.focused(), 'page')
    ui[move]()
    loaded(free(slot(0, 'ana')))
    await opening
    assert.equal(ui.focused(), where)
    assert.equal(ui.listening(), 0)
  }
  const ui = picker([free(slot(0, 'ana'))])
  await ui.press()
  await ui.press('Close')
  assert.equal(ui.focused(), 'page')
  ui.focusElsewhere()
  assert.equal(ui.focused(), 'elsewhere')
})

test('reloading the visit and checking a booking both return to the opener', async () => {
  for (const [reply, button] of [[no(MOVED), 'Reload visit'], ['lost', 'Check booking']]) {
    const ui = picker([free(slot(0, 'ana'))], [reply])
    await key(ui, 'Book…')
    ui.pick(0, 'ana')
    await key(ui, 'Book')
    assert.equal(ui.focused(), 'Book')
    await key(ui, button)
    assert.equal(ui.focused(), 'Book…')
    assert.equal(ui.sent.length, 1)
  }
})

const BOOKED = 'V-101 · Survey · Rivera booked for Mon, Jan 7, 9:00 AM with Ana, Ben.'
/** Books from the keyboard on the board; the reply is given by hand. */
async function bookOnBoard(reply, more = {}) {
  const ui = picker([free(slot(0, 'ana', 'ben')), free(slot(0, 'ana', 'ben'))], [reply, no(MOVED)], { visit: 'V-101 · Survey · Rivera', ...more })
  await key(ui, 'Book…')
  ui.pick(0, 'ana', 'ben')
  ui.focus('Book')
  const booking = ui.press()
  ui.buttons()
  return { ui, booking }
}

test('the board says what was booked only once the server confirms it, and takes the focus the row had', async () => {
  const [reply, answer] = later()
  const { ui, booking } = await bookOnBoard(reply)
  assert.equal(ui.said(), '')
  answer({ ok: true, data: {} })
  await booking
  assert.equal(ui.said(), BOOKED)
  ui.leave()
  assert.equal(ui.said(), BOOKED)
  assert.ok(ui.onMessage())
  assert.equal(ui.sent.length, 1)
})

test('a refused or unconfirmed booking is never announced as booked, even if its row then goes', async () => {
  for (const [reply, button] of [[no(MOVED), 'Reload visit'], ['lost', 'Check booking'], [UNCLEAR, 'Check booking']]) {
    const { ui, booking } = await bookOnBoard(reply)
    await booking
    assert.equal(ui.said(), '')
    ui.focus(button)
    const checking = ui.press(button)
    ui.buttons()
    ui.leave()
    await checking
    assert.equal(ui.said(), '')
    assert.ok(!ui.onMessage())
  }
})

test('the message does not take focus from a dispatcher who moved on, or from a row left in place', async () => {
  for (const move of ['focusElsewhere', 'clickBlankPage', 'visitElsewhere']) {
    const [reply, answer] = later()
    const { ui, booking } = await bookOnBoard(reply)
    ui[move]()
    answer({ ok: true, data: {} })
    await booking
    ui.leave()
    assert.equal(ui.said(), BOOKED)
    assert.ok(!ui.onMessage(), move)
  }
  const { ui, booking } = await bookOnBoard({ ok: true, data: {} })
  await booking
  assert.equal(ui.focused(), 'Book…')
  ui.leave()
  assert.ok(!ui.onMessage(), 'closed later, for another reason')
})

test('focus that moved before the page first showed the wait is not taken when the row goes', async () => {
  const ui = picker([free(slot(0, 'ana'))], [{ ok: true, data: {} }], { visit: 'V-101 · Survey · Rivera' })
  await key(ui, 'Book…')
  ui.pick(0, 'ana')
  ui.focus('Book')
  const booking = ui.press()
  ui.focusElsewhere()
  await booking
  ui.leave()
  assert.ok(ui.said())
  assert.ok(!ui.onMessage())
})

test('a new attempt clears the last message, so it cannot stand beside a refusal', async () => {
  const { ui, booking } = await bookOnBoard({ ok: true, data: {} })
  await booking
  assert.equal(ui.said(), BOOKED)
  await key(ui, 'Book…')
  ui.pick(0, 'ana')
  await key(ui, 'Book')
  assert.equal(ui.alert(), MOVED)
  assert.equal(ui.said(), '')
})

test('normal: on a page without a board message, a booking works as before', async () => {
  const { ui, booking } = await bookOnBoard({ ok: true, data: {} }, { board: false })
  await booking
  assert.match(ui.text(), /Booked/)
  ui.leave()
  assert.deepEqual([ui.said(), ui.onMessage(), ui.refreshed()], ['', false, 1])
})

test('"Booked" goes when the picker is opened again, so closing without booking does not repeat it', async () => {
  const { ui, booking } = await bookOnBoard({ ok: true, data: {} })
  await booking
  assert.match(ui.text(), /Booked/)
  await ui.press()
  ui.pick(0, 'ben')
  await ui.press('Close')
  assert.doesNotMatch(ui.text(), /Booked/)
  assert.equal(ui.sent.length, 1)
  assert.equal(ui.said(), BOOKED, 'the board still says what really was booked')
})

test('"Booked" is gone while the slots load and if they fail to, and the next real booking shows it again', async () => {
  const [slots, loaded] = later()
  const ui = picker([free(slot(0, 'ana')), slots, free(slot(0, 'ana'))], [{ ok: true, data: {} }, { ok: true, data: {} }])
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  const opening = ui.press()
  assert.doesNotMatch(ui.text(), /Booked/)
  loaded(no('Lookup failed'))
  await opening
  assert.equal(ui.alert(), 'Lookup failed')
  assert.doesNotMatch(ui.text(), /Booked/)
  await ui.press()
  ui.pick(0, 'ana')
  await ui.press()
  assert.match(ui.text(), /Booked/)
  assert.equal(ui.sent.length, 2)
})

test('pressing Book with something missing names it and goes to that field, every time, and sends nothing', async () => {
  const ui = picker([free(slot(0, 'ana'))], [{ ok: true, data: {} }])
  await key(ui, 'Book…')
  for (let press = 0; press < 2; press++) {
    await key(ui, 'Book')
    assert.deepEqual([ui.alert(), ui.focused()], ['Pick a slot and a technician.', 'Free slot'])
  }
  ui.choose('Free slot', '2030-01-07|0')
  for (let press = 0; press < 2; press++) {
    await key(ui, 'Book')
    assert.deepEqual([ui.alert(), ui.focused()], ['Pick a technician.', 'Technician'])
  }
  assert.equal(ui.sent.length, 0)
  ui.choose('Technician', 'ana')
  assert.equal(ui.alert(), '')
  await key(ui, 'Book')
  assert.equal(ui.sent.length, 1)
  assert.match(ui.text(), /Booked/)
})

test('a missing technician does not hide that the visit was changed, and a server refusal still returns to Book', async () => {
  const ui = picker([free(slot(0, 'ana'), slot(1, 'ana'))], [no(MOVED)])
  await key(ui, 'Book…')
  ui.pick(0, 'ana')
  await key(ui, 'Book')
  assert.deepEqual([ui.alert(), ui.focused()], [MOVED, 'Book'])
  ui.choose('Free slot', '2030-01-07|1')
  await key(ui, 'Book')
  assert.deepEqual([ui.alert(), ui.focused()], [`Pick a technician. ${MOVED}`, 'Technician'])
  assert.ok(ui.buttons().includes('Reload visit'))
  assert.equal(ui.sent.length, 1)
})

const ANA_OFF = AGAIN.replace('Ben', 'Ana')

test('making the second technician the main one says who is no longer on the booking, and sends exactly what is shown', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben', 'cy'))], [{ ok: true, data: {} }])
  await ui.press()
  ui.pick(0, 'ana', 'ben')
  assert.equal(ui.note(), '')
  ui.choose('Technician', 'ben')
  assert.deepEqual([ui.shows('Technician'), ui.shows('Second')], ['ben', ''], 'nobody is swapped in')
  assert.equal(ui.note(), ANA_OFF)
  await ui.press()
  assert.deepEqual(ui.sent[0].technicianIds, ['ben'])
})

test('the note goes once the displaced technician is chosen again, is made main again, or someone else is second', async () => {
  for (const [label, value, sent] of [['Second', 'ana', ['ben', 'ana']], ['Technician', 'ana', ['ana', 'ben']], ['Second', 'cy', ['ben', 'cy']]]) {
    const ui = picker([free(slot(0, 'ana', 'ben', 'cy'))], [{ ok: true, data: {} }])
    await ui.press()
    ui.pick(0, 'ana', 'ben')
    ui.choose('Technician', 'ben')
    ui.choose(label, value)
    assert.equal(ui.note(), '')
    assert.deepEqual([ui.shows('Technician'), ui.shows('Second')], sent)
    await ui.press()
    assert.deepEqual(ui.sent[0].technicianIds, sent)
  }
})

test('replacing the main technician with a third person, or having no main one yet, leaves nobody unaccounted for', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben', 'cy'))])
  await ui.press()
  ui.pick(0, 'ana', 'ben')
  ui.choose('Technician', 'cy')
  assert.deepEqual([ui.shows('Second'), ui.note()], ['ben', ''])
  ui.choose('Technician', 'ben')
  assert.equal(ui.note(), AGAIN.replace('Ben', 'Cy'))
  ui.choose('Technician', 'ana')
  assert.deepEqual([ui.shows('Second'), ui.note()], ['ben', ''], 'the pair on screen is complete')
  const alone = picker([free(slot(0, 'ana', 'ben'))])
  await alone.press()
  alone.choose('Free slot', '2030-01-07|0')
  alone.choose('Second', 'ben')
  alone.choose('Technician', 'ben')
  assert.equal(alone.note(), '')
})

test('after a refusal the displaced technician is still named, or said not to be free', async () => {
  const ui = picker([free(slot(0, 'ana', 'ben')), free(slot(1, 'ben'))], [no(TAKEN)])
  await ui.press()
  ui.pick(0, 'ana', 'ben')
  ui.choose('Technician', 'ben')
  await ui.press()
  ui.choose('Free slot', '2030-01-07|1')
  assert.equal(ui.note(), BUSY.replace('Ben', 'Ana'))
  assert.equal(ui.sent.length, 1)
})

test('a later slot change names the second technician who was on screen, not one displaced earlier', async () => {
  for (const mains of [['ben', 'ana'], ['ben', 'cy'], ['cy']]) {
    const ui = picker([free(slot(0, 'ana', 'ben', 'cy'), slot(1, 'ana', 'ben', 'cy'))])
    await ui.press()
    ui.pick(0, 'ana', 'ben')
    for (const main of mains) ui.choose('Technician', main)
    assert.deepEqual([ui.shows('Second'), ui.note()], ['ben', ''])
    ui.choose('Free slot', '2030-01-07|1')
    assert.equal(ui.note(), AGAIN, mains.join())
  }
})
