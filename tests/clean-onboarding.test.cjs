const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

// Execute the shipped service and mutation with recording ports, never a database.
function load(file, imports = {}) {
  const source = fs.readFileSync(path.resolve(__dirname, '../features', file + '.ts'), 'utf8')
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
  const out = {}
  new Function('exports', 'require', 'process', 'console', code)(out, name => {
    assert.ok(Object.hasOwn(imports, name), `unexpected dependency ${name}`)
    return imports[name]
  }, imports.process, imports.console)
  return out
}
const presets = load('platform/onboarding/lib/presets')
const content = load('platform/onboarding/lib/content')
function setup({ deny = false, interrupt = false, receipt } = {}) {
  const writes = [], completed = [], audits = []
  let activities = 0, executions = 0
  const tx = new Proxy({}, { get: (_, model) => ({
    findUnique: async () => null, findFirst: async () => null, count: async () => 0,
    findMany: async () => [{ type: 'warehouse', id: 'warehouse' }],
    create: async ({ data }) => { writes.push([model, data]); return { ...data, id: String(writes.length) } },
    createMany: async ({ data }) => { writes.push([model, data]) },
    update: async ({ data }) => { writes.push([model, data]) },
  }) })
  const actor = { requirePermission: (_, permission) => {
    assert.equal(permission, 'canManageOnboarding')
    if (deny) throw Error('denied')
  } }
  const errors = { DomainError: Error, Codes: { INVALID_INPUT: 'invalid' } }
  const service = load('keystone/services/onboarding', {
    '../lib/actor': actor, '../lib/errors': errors, '../lib/sequence': { randomToken: () => 'unused' },
    '../lib/cas': { auditChange: (...args) => audits.push(args[4]) }, '../access': { permissionNames: ['canManageOnboarding'] },
    '../../platform/onboarding/lib/presets': presets, '../../platform/onboarding/lib/content': content,
    './util': { str: s => s }, bcryptjs: { hash: async () => 'unused' },
  })
  const resolver = load('keystone/mutations/onboarding', {
    '../lib/actor': actor, '../lib/errors': errors, '../services/onboarding': service,
    '../services/activity': { seedActivity: async () => { activities++; return { created: { leads: 1 } } } },
    './ctx': { staff: c => c.session, op: fn => fn, run: async (_, name, __, args, work) => {
      assert.equal(name, 'runBiogasOnboarding')
      assert.equal(args.idempotencyKey, 'one')
      if (!receipt) { executions++; receipt = await work({ tx, now: new Date(0) }) }
      return receipt
    } },
  }).onboardingResolvers.Mutation.runBiogasOnboarding
  const context = { session: { itemId: 'owner' }, prisma: { user: { update: async args => {
    if (interrupt) { interrupt = false; throw Error('status interrupted') }
    completed.push(args)
  } } } }
  return { run: answers => resolver(null, { answers, idempotencyKey: 'one' }, context), writes, completed, audits,
    counts: () => ({ executions, activities }) }
}

for (const country of ['US', 'KE', 'IN', 'PK']) test(`${country}: first setup creates references, not operational records`, async () => {
  const s = setup()
  const result = await s.run({ country })
  const models = new Set(s.writes.map(([model]) => model))
  for (const required of ['companySettings', 'role', 'product', 'checklistTemplate']) assert.ok(models.has(required), required)
  assert.deepEqual([...models].filter(m => ['user', 'customer', 'lead', 'order', 'payment', 'installedSystem', 'stockLevel', 'stockMovement', 'serializedUnit'].includes(m)), [])
  assert.ok(!s.writes.some(([model, data]) => model === 'stockLocation' && data.type === 'van'))
  assert.deepEqual(s.counts(), { executions: 1, activities: 0 })
  assert.deepEqual(s.audits, ['onboarding.reference'])
  assert.deepEqual(Object.keys(result), ['created'])
  assert.deepEqual(s.completed, [{ where: { id: 'owner' }, data: { onboardingStatus: 'completed' } }])
})
for (const flag of [undefined, true, false]) test(`interrupted status, replay and old withActivity=${flag}`, async () => {
  const s = setup({ interrupt: true })
  const answers = flag === undefined ? { country: 'KE' } : { country: 'KE', withActivity: flag }
  await assert.rejects(s.run(answers), /status interrupted/)
  assert.equal(s.completed.length, 0)
  const count = s.writes.length
  const result = await s.run(answers)
  assert.equal(s.writes.length, count)
  assert.equal(s.completed.length, 1)
  assert.deepEqual(s.counts(), { executions: 1, activities: 0 })
  assert.deepEqual(Object.keys(result), ['created'])
})
test('pre-upgrade receipt never returns login material or resumes activity', async () => {
  const s = setup({ receipt: { created: { roles: 1 }, staffPassword: 'old' } })
  assert.deepEqual(await s.run({ country: 'IN' }), { created: { roles: 1 } })
  assert.equal(s.writes.length, 0)
  assert.deepEqual(s.counts(), { executions: 0, activities: 0 })
})
for (const owner of [false, true]) test(`command line: owner present=${owner}, never creates logins or activity`, async () => {
  const calls = []
  const done = Promise.withResolvers()
  class Client {
    user = { findFirst: async () => owner ? { id: 'owner' } : null }
    $disconnect() { done.resolve() }
  }
  load('keystone/seed/run', {
    process: { argv: [], exit: n => calls.push('exit:' + n) },
    console: { log: () => {}, error: message => calls.push(message) },
    '@prisma/client': { PrismaClient: Client }, '../lib/actor': { systemActor: () => ({}) },
    '../lib/command': { command: async (_, spec, work) => ({ value: await work({}) }) },
    '../services/onboarding': { seedReference: async () => { calls.push('reference'); return { created: {} } } },
    '../services/activity': { seedActivity: async () => { calls.push('activity'); return {} } },
    bcryptjs: {}, '../lib/sequence': {},
  })
  await done.promise
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(calls, owner ? ['reference'] : ['Seed failed:', 'exit:1'])
})

test('permission and validation failures do not write or complete', async () => {
  for (const deny of [true, false]) {
    const s = setup({ deny })
    await assert.rejects(s.run({ country: deny ? 'US' : 'ZZ' }), deny ? /denied/ : /invalid/)
    assert.deepEqual(s.counts(), { executions: 0, activities: 0 })
    assert.equal(s.completed.length + s.writes.length, 0)
  }
})
