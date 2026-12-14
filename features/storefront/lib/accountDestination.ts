const destinations = {
  '/account': ['Sign in', 'Track your orders, pay instalments and manage service visits.'],
  '/account/orders': ['Your orders and quotes', 'Sign in to review quotes, track orders and check installation tasks.'],
  '/account/payments': ['Your payments', 'Sign in to see instalments, balances and past payments.'],
  '/account/systems': ['Your systems', 'Sign in to find your digester, check its warranty or add a service plan.'],
  '/account/support': ['Your problem reports', 'Sign in to follow your reports and upcoming visits.'],
  '/account/profile': ['Your profile', 'Sign in to manage your contact details and password.'],
  '/support': ['Report a problem', 'Sign in to choose one of your installed systems.'],
}

// Only return to known customer pages. A public record code never belongs in an auth URL.
export function accountDestination(value: unknown) {
  const path = typeof value === 'string' ? value : ''
  const detail = /^\/account\/(orders|systems|support)\/[a-zA-Z0-9_-]+$/.exec(path)
  const section = detail ? `/account/${detail[1]}` : path
  const known = Object.hasOwn(destinations, section)
  const [title, intro] = destinations[known ? section as keyof typeof destinations : '/account']
  return { title, intro, href: known ? path : '/account' }
}
