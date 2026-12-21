const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

// Execute the real resolver, command, receipt checks and cart conversion. Only the
// transaction/store, ancillary services, and framework boundaries are in memory.
const compiled = new Map()
function load(file, imports = {}) {
  if (!compiled.has(file)) {
    const source = fs.readFileSync(path.join(__dirname, '../features', file + '.ts'), 'utf8')
    const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
    compiled.set(file, new Function('exports', 'require', 'process', js))
  }
  const out = {}
  compiled.get(file)(out, name => {
    if (name === 'node:crypto' || name === 'graphql') return require(name)
    if (Object.hasOwn(imports, name)) return imports[name]
    // Unused resolver dependencies must never be invoked.
    return {}
  }, { env: {} })
  return out
}
const core = (file, deps) => load('keystone/' + file, deps)
const errors = core('lib/errors'), canonical = core('lib/canonical'), db = core('lib/db')
const actor = core('lib/actor', { '../access': core('access'), './errors': errors })
const receipts = core('lib/idempotency', { './canonical': canonical, './db': db, './errors': errors })
const webhooks = { recordWebhookEvents: async (_, events) => { assert.deepEqual(events, []); return [] } }
const unit = core('lib/unitOfWork', { './canonical': canonical, './db': db, '../../webhooks/outbound': webhooks })
const command = core('lib/command', { './actor': actor, './canonical': canonical, './idempotency': receipts, './unitOfWork': unit })
const ctx = core('mutations/ctx', { '../lib/actor': actor, '../lib/errors': errors, '../lib/command': command })
const key = 'attempt-one', token = 'a'.repeat(32), other = 'b'.repeat(32)
const product = { id: 'part', name: 'Hose', priceAmount: 100, isPublished: true, sellOnline: true }
function fixture() {
  const counts = { orders: 0, sessions: 0, availability: 0, customers: 0, conversions: 0, receipts: 0 }
  const state = { rows: new Map(), carts: [] }
  const carts = core('services/carts', {
    '../lib/canonical': canonical, '../lib/actor': actor, '../lib/errors': errors,
    './settings': { getSettings: async () => ({ currencyCode: 'USD' }) }, './util': { req: v => v },
    './pricing': { priceLines: lines => ({ lines: lines.map(l => ({ ...l, totalAmount: 100 })), subtotalAmount: 100, taxAmount: 0, totalAmount: 100 }) },
    './stock': { availableQuantity: async () => { counts.availability++; return 1 } },
    './leads': { findOrCreateCustomer: async () => ({ id: 'customer-' + ++counts.customers }) },
    './orders': { createOrderFromLines: async (_, __, input) => {
      const id = ++counts.orders
      return { id, number: 'O-' + id, publicCode: 'order-' + id, totalAmount: 100, currencyCode: 'USD', customerId: input.customerId }
    } },
    './money': { openSession: async (_, input) => {
      const id = ++counts.sessions
      return { id, publicCode: 'pay-' + input.target.orderId }
    } },
  })
  for (const [i, value] of [token, other].entries()) state.carts.push({ id: 'cart-' + i, tokenHash: carts.hashToken(value), status: 'active', name: 'Buyer', fulfilment: 'pickup', pickupBranchId: 'branch', lines: [{ id: 'line', product, quantity: 1 }] })
  const prisma = {
    $executeRaw: async () => 1,
    $queryRaw: async (_, id) => [{ id }],
    commandReceipt: {
      findUnique: async ({ where }) => state.rows.get(where.keyHash),
      create: async ({ data }) => { assert.ok(!state.rows.has(data.keyHash)); state.rows.set(data.keyHash, data); counts.receipts++ },
    },
    cart: {
      findUnique: async ({ where }) => state.carts.find(row => Object.entries(where).every(([k,v]) => row[k] === v)),
      update: async ({ where, data }) => { counts.conversions++; Object.assign(state.carts.find(row => row.id === where.id), data) },
    },
    product: { findMany: async () => [product] }, customer: { findUnique: async ({ where }) => where },
    paymentSession: { update: async () => {} },
  }
  // Serialize at the transaction boundary to model receipt/row locking, not database concurrency.
  let tail = Promise.resolve()
  prisma.$transaction = work => {
    const result = tail.then(() => work(prisma))
    tail = result.catch(() => {})
    return result
  }
  const resolver = () => core('mutations/storefront', {
    '../lib/errors': errors, '../lib/actor': actor, '../lib/idempotency': receipts, './ctx': ctx, '../services/carts': carts,
  }).storefrontResolvers.Mutation.completeCart
  const complete = (value, k = key, user, cookie = false) => resolver()(null, { idempotencyKey: k }, {
    prisma, req: { headers: cookie ? { cookie: `biogas_cart=${value}` } : { 'x-cart-token': value } },
    session: user ? { itemId: user, data: { isActive: true, customer: { id: user } } } : null,
  })
  function once() {
    assert.deepEqual(counts, { orders: 1, sessions: 1, availability: 1, customers: 1, conversions: 1, receipts: 1 })
    assert.equal(state.carts[0].tokenHash, null)
    assert.equal(state.carts[0].status, 'converted')
    assert.equal(state.carts[1].status, 'active')
    assert.ok(!JSON.stringify([...state.rows.values()]).includes(token))
  }
  function action() {
    const jar = new Map([['biogas_cart', { value: token }]])
    const headers = { cookies: async () => jar, headers: async () => new Map() }
    const client = load('storefront/lib/data/client', {
      'next/headers': headers,
      '@/features/keystone/context': { keystoneContext: { withRequest: async req => ({ graphql: {
        raw: async ({ query, variables }) => {
          assert.match(query, /completeCart/)
          try {
            const result = await resolver()(null, { idempotencyKey: variables.k }, { req, prisma })
            return { data: { completeCart: result } }
          } catch (e) { return { errors: [e] } }
        },
      } }) } },
    })
    const invalidations = []
    const actions = load('storefront/lib/actions', {
      'next/headers': headers, 'next/cache': { revalidatePath: p => invalidations.push(p) }, './data/client': client,
    })
    return { jar, place: actions.completeCartAction, invalidations }
  }
  return { complete, once, state, counts, action }
}
const denied = error => ['NOT_FOUND', 'INVALID_TRANSITION', 'IDEMPOTENCY_KEY_REUSED'].includes(error.extensions?.code)
test('lost guest response: a fresh resolver returns the exact committed order and payment link', async () => {
  const f = fixture()
  const first = await f.complete(token)
  assert.equal(first.sessionCode, 'pay-1')
  assert.equal(first.orderCode, 'order-1')
  f.once()
  assert.deepEqual(await f.complete(token, key, null, true), first)
  f.once()
})
test('receipt is not a lookup by key, token alone, or a different customer', async () => {
  const f = fixture()
  await f.complete(token)
  for (const t of [undefined, '', 'short', other, 'c'.repeat(32)]) await assert.rejects(f.complete(t), denied)
  await assert.rejects(f.complete(token, 'different-key'), denied)
  await assert.rejects(f.complete(token, key, 'account'), denied)
  f.once()
})
test('lost action body after cookie processing: same attempt can still reach its payment link', async () => {
  const f = fixture()
  const { jar, place, invalidations } = f.action()
  const first = await place(key)
  assert.equal(first.ok, true)
  assert.equal(first.data.sessionCode, 'pay-1')
  assert.deepEqual(await place(key), first)
  assert.deepEqual(invalidations, [])
  jar.set('biogas_cart', { value: other })
  assert.equal((await place(key)).ok, false)
  assert.equal(jar.get('biogas_cart').value, other)
  f.once()
})
test('wrong operation, changed fingerprint and obsolete guest identity never release a receipt', async () => {
  for (const change of [{ operation: 'anotherOperation' }, { requestFingerprint: 'different' }, { actorId: 'guest:cart:cart-0' }]) {
    const f = fixture()
    await f.complete(token)
    Object.assign(f.state.rows.get(receipts.keyHash(key)), change)
    await assert.rejects(f.complete(token), denied)
    f.once()
  }
})
test('another active guest can finish independently but cannot recover the first receipt', async () => {
  const f = fixture()
  const a = await f.complete(token)
  const b = await f.complete(other, 'other-key')
  assert.notEqual(a.orderCode, b.orderCode)
  assert.notEqual(a.sessionCode, b.sessionCode)
  await assert.rejects(f.complete(other, key), denied)
  await assert.rejects(f.complete(token, 'other-key'), denied)
  assert.deepEqual(await f.complete(token), a)
  assert.deepEqual(await f.complete(other, 'other-key'), b)
  assert.equal(f.counts.orders, 2)
  assert.equal(f.counts.sessions, 2)
  assert.equal(f.counts.customers, 2)
})
test('signed-in receipt stays bound to its own account', async () => {
  const f = fixture()
  const first = await f.complete(token, key, 'account')
  await assert.rejects(f.complete(token), denied)
  await assert.rejects(f.complete(token, key, 'another'), denied)
  assert.deepEqual(await f.complete(undefined, key, 'account'), first)
  assert.equal(f.counts.orders, 1)
})
test('overlapping same-key calls return one result; another key cannot convert again', async () => {
  const f = fixture()
  const [a,b,c] = await Promise.allSettled([f.complete(token), f.complete(token), f.complete(token,'another-key')])
  assert.equal(a.status, 'fulfilled'); assert.deepEqual(a,b)
  assert.equal(c.status, 'rejected'); assert.ok(denied(c.reason))
  f.once()
})
