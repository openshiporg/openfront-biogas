import Link from 'next/link'
import { q, company, viewer, requestTime } from '../../lib/server'
import { label, when } from '../../lib/format'
import { Page, Row, Section, Status, Tabs, Meta, Empty } from '../../components/ui'
import { CommandForm } from '../../components/CommandForm'

const VIEWS = [
  { key: 'open', label: 'Open', where: { status: { in: ['new', 'contacted', 'survey_scheduled', 'surveyed', 'quoted'] } } },
  { key: 'late', label: 'Late first contact', where: { status: { equals: 'new' }, firstContactAt: null } },
  { key: 'won', label: 'Won', where: { status: { equals: 'won' } } },
  { key: 'lost', label: 'Lost', where: { status: { in: ['lost', 'unqualified'] } } },
  { key: 'all', label: 'All', where: {} },
] as const
const BOARD = ['new', 'contacted', 'survey_scheduled', 'surveyed', 'quoted']
const SOURCES = ['phone', 'walk_in', 'field_agent', 'dealer', 'event', 'referral']
const INTERESTS = ['home', 'farm', 'institution', 'parts', 'service']

/** P2 leads board by status, late first contacts flagged; P3 add a lead by hand. */
export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ view?: string; ref?: string | string[]; page?: string | string[] }> }) {
  const sp = await searchParams
  const path = '/dashboard/platform/leads'
  const reference = typeof sp.ref === 'string' ? sp.ref.trim().toUpperCase() : ''
  const invalid = Array.isArray(sp.ref) || (!!reference && !/^L-\d{6,10}$/.test(reference))
  // The customer has the request number, not its current sales stage.
  const view = VIEWS.find(v => v.key === (reference ? 'all' : sp.view)) ?? VIEWS[0]
  const size = 200
  const page = !reference && typeof sp.page === 'string' && /^[1-9]\d{0,6}$/.test(sp.page) ? Number(sp.page) : 1
  const viewHref = `${path}?view=${view.key}`
  const [co, me] = await Promise.all([company(), viewer()])
  const nowIso = new Date(requestTime()).toISOString()
  const where = reference ? { number: { equals: reference } }
    : view.key === 'late' ? { ...view.where, firstResponseDueAt: { lt: nowIso } } : view.where
  const d = invalid ? { leads: [], late: undefined } : await q<any>(`query($w: LeadWhereInput!, $n: DateTime!, $skip: Int!, $take: Int!) {
    leads(where: $w, orderBy: [{ createdAt: desc }, { id: desc }], skip: $skip, take: $take) { id number status source interest firstResponseDueAt firstContactAt createdAt customer { name phone } site { city region } assignedTo { name } }
    late: leadsCount(where: { status: { equals: "new" }, firstContactAt: null, firstResponseDueAt: { lt: $n } })
  }`, { w: where, n: nowIso, skip: (page - 1) * size, take: reference ? 1 : size + 1 })
  const leads = d.leads.slice(0, size)
  const late = (l: any) => l.status === 'new' && !l.firstContactAt && l.firstResponseDueAt && l.firstResponseDueAt < nowIso
  const rows = (list: any[]) => list.map((l: any) => (
    <Row key={l.id} href={`/dashboard/platform/leads/${l.id}`}>
      <span>{l.number} · {l.customer?.name ?? ''} {late(l) ? <span className="ml-1 rounded bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-700">Late</span> : null}</span>
      <Meta>{label(l.interest)} · {label(l.source)} · {[l.site?.city, l.site?.region].filter(Boolean).join(', ')} · {l.assignedTo?.name ?? 'Unassigned'} · {when(l.createdAt, co.timezone)}</Meta>
      <Status value={l.status} />
    </Row>
  ))
  return (
    <Page title="Leads">
      <Tabs active={view.key} items={VIEWS.map(v => ({ key: v.key, label: v.label, href: `/dashboard/platform/leads?view=${v.key}`, count: v.key === 'late' ? d.late : undefined }))} />
      <form action={path} method="get" role="search" className="flex flex-wrap items-center gap-2">
        <label htmlFor="lead-reference" className="text-sm font-medium">Lead reference</label>
        <input id="lead-reference" key={reference} name="ref" type="search" defaultValue={invalid ? '' : reference} placeholder="L-000012" maxLength={32} required className="h-9 min-w-0 rounded-md border bg-background px-3 text-sm" />
        <div className="inline-flex gap-1 rounded-lg bg-muted p-1">
          <button type="submit" className="rounded-md bg-background px-3 py-1.5 text-sm font-medium shadow-sm">Find lead</button>
          {reference || invalid ? <Link href={path} className="px-3 py-1.5 text-sm">Clear</Link> : null}
        </div>
      </form>
      {me.can('canManageLeads') && !reference && !invalid ? (
        <Section title="Add a lead">
          <CommandForm
            op="addLead" submit="Add lead" paths={['/dashboard/platform/leads']}
            nest={{ input: ['name', 'phone', 'email', 'source', 'interest', 'addressLine', 'city', 'region', 'postcode', 'country', 'message', 'referralCode'] }}
            fields={[
              { name: 'name', label: 'Name', required: true },
              { name: 'phone', label: 'Phone', kind: 'tel', width: 'sm' },
              { name: 'email', label: 'Email', kind: 'email' },
              { name: 'source', label: 'How they came', kind: 'select', options: SOURCES.map(s => ({ value: s, label: label(s) })), width: 'sm' },
              { name: 'interest', label: 'Interest', kind: 'select', options: INTERESTS.map(s => ({ value: s, label: label(s) })), width: 'sm' },
              { name: 'addressLine', label: 'Address' },
              { name: 'city', label: 'Town', width: 'sm' },
              { name: 'region', label: 'Region', width: 'sm' },
              { name: 'postcode', label: 'Postcode', width: 'sm' },
              { name: 'country', label: 'Country', width: 'sm', defaultValue: co.currencyCode === 'USD' ? 'US' : '' },
              { name: 'referralCode', label: 'Referred by (code)', width: 'sm' },
              { name: 'message', label: 'What they asked', width: 'lg' },
            ]}
          />
        </Section>
      ) : null}
      {invalid ? <p role="alert">Enter one lead reference in the format L-000012.</p>
        : reference ? <Section title={reference}>{leads.length ? rows(leads) : <Empty>No matching lead.</Empty>}</Section>
        : page > 1 && !leads.length ? <Empty>No more leads. <Link href={viewHref} className="underline">First page</Link></Empty>
        : view.key === 'open' ? BOARD.map(s => {
        const list = leads.filter((l: any) => l.status === s)
        return (
          <Section key={s} title={`${label(s)} · ${list.length}`}>
            {list.length ? rows(list) : <Empty>None.</Empty>}
          </Section>
        )
      }) : (
        <Section title={view.label}>{leads.length ? rows(leads) : <Empty>No leads here.</Empty>}</Section>
      )}
      {leads.length > 0 && (page > 1 || d.leads.length > size) ? (
        <nav aria-label="Lead pages" className="flex items-center gap-3 text-sm">
          {page > 1 ? <Link className="underline" href={`${viewHref}&page=${page - 1}`}>Newer leads</Link> : null}
          <span>Page {page}</span>
          {d.leads.length > size ? <Link className="underline" href={`${viewHref}&page=${page + 1}`}>Older leads</Link> : null}
        </nav>
      ) : null}
    </Page>
  )
}
