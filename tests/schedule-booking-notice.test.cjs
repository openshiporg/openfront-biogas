// The board's booking message: it lasts while its day is open, can be dismissed, and never comes back by itself.
// The real component; React's hooks run in memory.
// Run: node --test tests/schedule-booking-notice.test.cjs
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

const fileName = path.join(__dirname, '../features/platform/schedule/components/BookingNotice.tsx')
const { outputText } = ts.transpileModule(fs.readFileSync(fileName, 'utf8'), { fileName, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } })
const jsx = (type, props) => ({ type, props })
const nodes = n => Array.isArray(n) ? n.flatMap(nodes) : n?.props ? [n, ...nodes(n.props.children)] : []

function board(view) {
  const cells = []
  let index, again, effects, notice, focused = 0
  const React = {
    createContext: () => ({ Provider: 'provider' }), useContext: () => notice,
    useState(initial) { const cell = cells[index++] ??= { value: initial }; return [cell.value, next => { cell.value = next; again = true }] },
    useRef(current) { return cells[index++] ??= { current } },
    useMemo(make) { return (cells[index++] ??= { value: make() }).value },
    useEffect(run) { effects.push(run) },
  }
  const out = {}
  Function('exports', 'require', outputText)(out, id => ({ react: React, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' } })[id])
  const draw = () => {
    let tree
    do { index = 0; again = false; effects = []; tree = nodes(out.BookingNotice({ view, children: 'the board' })) } while (again)
    const line = tree.find(n => n.props.role === 'status')
    line.props.ref.current = { focus: options => { assert.deepEqual(options, { preventScroll: true }); focused++ } }
    notice = tree[0].props.value
    effects.forEach(run => run())
    return { tree, line }
  }
  draw()
  return {
    says: () => nodes(draw().line).find(n => n.type === 'span')?.props.children ?? '', book: text => notice.show(text), attempt: () => notice.clear(),
    day(next) { view = next; draw() }, dismiss: () => draw().tree.find(n => n.type === 'button').props.onClick(), focused: () => focused,
    line: () => draw().line.props, board: () => draw().tree[0].props.children.at(-1),
  }
}

test('a booking is announced in a line that was already on the page, and stays while its day is open', () => {
  const page = board('2030-01-07')
  assert.deepEqual([page.line().role, page.line().tabIndex, page.says()], ['status', -1, ''])
  page.book('V-101 booked.')
  assert.equal(page.says(), 'V-101 booked.')
  page.day('2030-01-07')
  assert.equal(page.says(), 'V-101 booked.')
  assert.equal(page.focused(), 0, 'it does not take focus by itself')
})

test('it goes when another day is opened and does not come back with the first day', () => {
  const page = board('2030-01-07')
  page.book('V-101 booked.')
  page.day('2030-01-10')
  assert.equal(page.says(), '')
  page.day('2030-01-07')
  assert.equal(page.says(), '')
  page.book('V-102 booked.')
  assert.equal(page.says(), 'V-102 booked.')
})

test('Dismiss clears it and keeps the keyboard there; a new attempt clears it too', () => {
  const page = board('2030-01-07')
  page.book('V-101 booked.')
  page.dismiss()
  assert.deepEqual([page.says(), page.focused()], ['', 1])
  page.book('V-102 booked.')
  page.attempt()
  assert.equal(page.says(), '')
})

test('normal: with nothing booked there is no visible line or button, and the board is untouched', () => {
  const page = board('2030-01-07')
  assert.equal(page.line().className, 'sr-only')
  assert.equal(page.board(), 'the board')
  assert.throws(() => page.dismiss())
})
