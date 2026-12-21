import { requirePermission } from '../lib/actor'
import { op, run, staff, type Ctx } from './ctx'
import { seedReference, type OnboardingAnswers } from '../services/onboarding'
import { DomainError, Codes } from '../lib/errors'

const graphql = String.raw

export const onboardingTypeDefs = graphql`
  input UserUpdateProfileInput { name: String, email: String, password: String, onboardingStatus: String }
  type Mutation {
    runBiogasOnboarding(answers: JSON!, idempotencyKey: String!): JSON
    updateActiveUser(data: UserUpdateProfileInput!): User
  }
`

export const onboardingResolvers = {
  Mutation: {
    runBiogasOnboarding: op(async (_r, a: { answers: OnboardingAnswers; idempotencyKey: string }, c: Ctx) => {
      const actor = staff(c)
      requirePermission(actor, 'canManageOnboarding')
      const answers = a.answers ?? ({} as OnboardingAnswers)
      if (!['US', 'KE', 'IN', 'PK'].includes(answers.country)) throw new DomainError(Codes.INVALID_INPUT, 'Pick a country: United States, Kenya, India or Pakistan.')
      const reference = await run(c, 'runBiogasOnboarding', actor, a, uow => seedReference(uow, actor, answers), undefined, 300_000)
      await c.prisma.user.update({ where: { id: c.session!.itemId }, data: { onboardingStatus: 'completed' } })
      // Project old receipts too: never return a previously generated password.
      return { created: reference.created }
    }),
    /** The signed-in user's own name, password and onboarding status (starter parity). */
    updateActiveUser: async (_r: unknown, a: { data: { name?: string; email?: string; password?: string; onboardingStatus?: string } }, c: any) => {
      if (!c.session?.itemId) throw new DomainError(Codes.NOT_AUTHORIZED, 'Sign in to continue.')
      return c.db.User.updateOne({ where: { id: c.session.itemId }, data: a.data })
    },
  },
}
