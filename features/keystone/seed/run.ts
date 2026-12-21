/** Reference data only. Create the real owner through /dashboard/init first. */
import { PrismaClient } from '@prisma/client'
import { command } from '../lib/command'
import { systemActor } from '../lib/actor'
import { seedReference, type OnboardingAnswers } from '../services/onboarding'
import type { CountryCode } from '../../platform/onboarding/lib/presets'
const arg = (name: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3)

async function main() {
  const country = (arg('country') ?? 'US').toUpperCase() as CountryCode
  const answers: OnboardingAnswers = { country, companyName: arg('name'), sells: ['home', 'farm', 'institution', 'parts'], instalments: true, paymentMethods: ['stripe', 'mobile_money', 'bank_transfer', 'cash'] }
  const prisma = new PrismaClient({ log: [] })
  try {
    if (!(await prisma.user.findFirst({ where: { role: { name: 'Owner' } }, select: { id: true } }))) {
      throw new Error('Create your owner account at /dashboard/init before loading company settings.')
    }
    const actor = systemActor('seed')
    const reference = await command(prisma, { name: 'runBiogasOnboarding', actor, idempotencyKey: `seed:${country}:${Date.now()}`, params: answers, timeoutMs: 300_000 }, uow => seedReference(uow, actor, answers))
    console.log(JSON.stringify({ created: reference.value.created }, null, 2))
  } finally {
    await prisma.$disconnect()
  }
}

main().catch(error => {
  console.error('Seed failed:', String(error?.message ?? error).replace(/postgres(ql)?:\/\/\S+/g, '<url>').slice(0, 2000))
  process.exit(1)
})
