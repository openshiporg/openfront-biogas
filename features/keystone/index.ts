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

// No built-in secret in production: the MCP OAuth kit signs tokens and consent tickets with it too.
if (process.env.NODE_ENV !== "production" && !process.env.SESSION_SECRET) process.env.SESSION_SECRET = 'development-only-session-secret-not-for-production'
const sessionSecret = process.env.SESSION_SECRET || ''
if (sessionSecret.length < 32) throw new Error("SESSION_SECRET of at least 32 characters is required in production")
const sessionConfig = {
  maxAge: 60 * 60 * 24 * 30,
  secret: sessionSecret,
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
