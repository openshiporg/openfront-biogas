import { ShopScreen } from '@/features/storefront/screens/CatalogScreens'

export const metadata = { title: 'Shop' }

// Next supplies arrays for repeated keys. Both catalog controls are single-select.
const first = (value?: string | string[]) => Array.isArray(value) ? value[0] : value

export default async function Page({ searchParams }: { searchParams: Promise<{ category?: string | string[]; fits?: string | string[] }> }) {
  const q = await searchParams
  return <ShopScreen category={first(q.category)} fits={first(q.fits)} />
}
