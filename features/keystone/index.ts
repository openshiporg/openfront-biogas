import { createAuth } from '@keystone-6/auth'
import { config } from '@keystone-6/core'
import 'dotenv/config'
import { models } from './models'
import { statelessSessions } from '@keystone-6/core/session'
import { extendGraphqlSchema } from './mutations'
import { sendPasswordResetEmail } from './lib/mail'
import { withMcpBearerSessions } from './mcp-oauth/session'
import { permissionNames } from './access'
import { throwKeystonePrismaErrors } from './lib/keystonePrismaErrors'
import { storageConfig } from './lib/storage'

const databaseURL = process.env.DATABASE_URL || 'postgres://localhost:5432/openfront_biogas'

if (!process.env.SESSION_SECRET && process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is required in production");
const sessionConfig = {
  maxAge: 60 * 60 * 24 * 30,
  secret: process.env.SESSION_SECRET || 'this secret should only be used in development',
}

const roleFields = ['id', 'name', 'discountLimitPercent', ...permissionNames].join('\n      ')

const { withAuth } = createAuth({
  listKey: 'User',
  identityField: 'email',
  secretField: 'password',
  initFirstItem: {
    fields: ['name', 'email', 'password'],
    itemData: {
      role: {
        create: {
          name: 'Owner',
          discountLimitPercent: '100',
          ...Object.fromEntries(permissionNames.map(name => [name, true])),
        },
      },
    },
  },
  passwordResetLink: {
    async sendToken(args) {
      await sendPasswordResetEmail(args.token, args.identity)
    },
  },
  sessionData: `
    name
    email
    isActive
    customer { id }
    role {
      ${roleFields}
    }
  `,
})

export default withAuth(
  config({
    db: { provider: 'postgresql', url: databaseURL, extendPrismaClient: throwKeystonePrismaErrors },
    lists: models,
    storage: storageConfig(),
    ui: {
      isAccessAllowed: ({ session }) => session?.data?.isActive !== false && session?.data.role?.canAccessDashboard === true,
    },
    session: withMcpBearerSessions(statelessSessions(sessionConfig)),
    graphql: { extendGraphqlSchema },
  })
)
