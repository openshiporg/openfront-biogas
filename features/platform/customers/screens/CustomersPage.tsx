import { DirectoryRetry } from './DirectoryRetry'
import { q, company, viewer } from '../../lib/server'
import { label, money } from '../../lib/format'
import { Page, Row, Section, Meta, Empty, Stat, Tabs } from '../../components/ui'
import { RecordForm } from '../../records/RecordForm'

const PATH = '/dashboard/platform/customers'
const TYPES = ['household', 'farm', 'institution']

// customersCount is unfiltered; at the cap we cannot infer how many matches remain.
function resultTitle(shown: number, total: number, filtered: boolean) {
  if (shown === 100 && total > shown) {
    return filtered ? 'First 100 matches' : `Showing ${shown} of ${total} customers`
  }
  return shown === 1 ? '1 customer' : `${shown} customers`
}

/** P56: find a customer by name, phone, email or number; see what each has with us; add one. */
export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; type?: string | string[] }> }) {
  const sp = await searchParams
  const [co, me] = await Promise.all([company(), viewer()])
  const malformed = [sp.q, sp.type].some(v => v !== undefined && (typeof v !== 'string' || /[\uFFFD\uD800-\uDFFF]/u.test(v)))
  const term = typeof sp.q === 'string' ? sp.q.trim() : ''
  const where: any = {}
  if (term) where.OR = ['name', 'phone', 'email', 'number', 'organisationName'].map(f => ({ [f]: { contains: term, mode: 'insensitive' } }))
  if (typeof sp.type === 'string' && TYPES.includes(sp.type)) where.type = { equals: sp.type }
  let retry = ''
  let d: any
  // Duplicate q previously threw before the directory request; never broaden malformed filters.
  if (!malformed) try {
    d = await q<any>(`query($w: CustomerWhereInput!) {
      customers(where: $w, orderBy: [{ createdAt: desc }], take: 100) {
        id number type name organisationName phone email storeCreditAmount currencyCode
        ordersCount systemsCount ticketsCount(where: { status: { notIn: ["closed", "resolved"] } }) sites(take: 1) { city region }
      }
      total: customersCount
    }`, { w: where })
  } catch {
    const params = new URLSearchParams()
    if (term) params.set('q', term)
    if (where.type) params.set('type', where.type.equals)
    retry = params.toString() ? PATH + '?' + params.toString() : PATH
  }
  const unavailable = malformed || !!retry
  const canAdd = me.can('canManageLeads') || me.can('canManageOrders') || me.can('canManageTickets')

  return (
    <Page key={me.id} title="Customers">
      {malformed ? <Empty>Invalid customer filters.</Empty> : retry ? <Empty>Customers could not be loaded. <DirectoryRetry href={retry} /></Empty> : <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat name="All customers" value={d.total} />
        <Stat name="With a system in view" value={d.customers.filter((c: any) => c.systemsCount).length} />
        <Stat name="Open tickets in view" value={d.customers.reduce((t: number, c: any) => t + c.ticketsCount, 0)} />
        <Stat name="Store credit in view" value={money(d.customers.reduce((t: number, c: any) => t + c.storeCreditAmount, 0), co.currencyCode)} />
      </div>
      <Tabs active={where.type?.equals ?? 'all'} items={[{ key: 'all', label: 'All', href: `${PATH}${term ? `?q=${encodeURIComponent(term)}` : ''}` }, ...TYPES.map(t => ({ key: t, label: label(t), href: `${PATH}?type=${t}${term ? `&q=${encodeURIComponent(term)}` : ''}` }))]} />
      </>}
      <form key={me.id + ':search'} hidden={unavailable} action={PATH} className={unavailable ? 'hidden' : 'flex flex-wrap gap-2'}>
        {where.type ? <input type="hidden" name="type" value={unavailable ? '' : where.type.equals} /> : null}
        <input name="q" defaultValue={unavailable ? '' : term} placeholder="Name, phone, email or number" className="h-9 w-full rounded-md border bg-background px-3 text-sm sm:w-80" />
        <button className="h-9 rounded-md border px-3 text-sm">Find</button>
      </form>
      {!unavailable && <Section title={resultTitle(d.customers.length, d.total, !!(term || where.type))}>
        {d.customers.length ? d.customers.map((c: any) => (
          <Row key={c.id} href={`${PATH}/${c.id}`}>
            <span className="space-y-0.5">
              <span className="block font-medium">{c.name}{c.organisationName ? ` · ${c.organisationName}` : ''}</span>
              <Meta>{c.number} · {label(c.type)}{c.phone ? ` · ${c.phone}` : ''}{c.email ? ` · ${c.email}` : ''}{c.sites[0] ? ` · ${[c.sites[0].city, c.sites[0].region].filter(Boolean).join(', ')}` : ''}</Meta>
            </span>
            <Meta>{c.ordersCount} orders · {c.systemsCount} systems{c.ticketsCount ? ` · ${c.ticketsCount} open tickets` : ''}{c.storeCreditAmount ? ` · ${money(c.storeCreditAmount, c.currencyCode)} credit` : ''}</Meta>
          </Row>
        )) : <Empty>{term ? `Nobody matches “${term}”.` : where.type ? 'No customers of this type.' : 'No customers yet.'}</Empty>}
      </Section>}
      {canAdd ? (
        <fieldset key={me.id} disabled={unavailable} hidden={unavailable}>
        <Section title="Add a customer">
          <RecordForm list="Customer" submit="Add customer" paths={[PATH]} fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'type', label: 'Type', kind: 'select', width: 'sm', options: TYPES.map(t => ({ value: t, label: label(t) })) },
            { name: 'organisationName', label: 'Farm, school or business' },
            { name: 'phone', label: 'Phone', kind: 'tel', width: 'sm' },
            { name: 'email', label: 'Email', kind: 'email' },
            { name: 'preferredContact', label: 'Best way to reach', kind: 'select', width: 'sm', options: ['whatsapp', 'call', 'sms', 'email'].map(v => ({ value: v, label: label(v) })) },
          ]} />
          <Meta>For someone asking about a system, add a lead instead so the sales follow-up starts.</Meta>
        </Section>
        </fieldset>
      ) : null}
    </Page>
  )
}
