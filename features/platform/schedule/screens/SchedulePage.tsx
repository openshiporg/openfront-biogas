import Link from 'next/link'
import { q, company, viewer, todayIso, plusDays } from '../../lib/server'
import { label, money, when } from '../../lib/format'
import { Page, Row, Section, Status, Meta, Empty } from '../../components/ui'
import { ActionButton } from '../../components/ActionButton'
import { AddDayOff } from '../components/AddDayOff'
import { BookingNotice } from '../components/BookingNotice'
import { SlotPicker } from '../components/SlotPicker'

const VISIT = `id dueAt number type status version scheduledDate slotIndex windowStart windowEnd feeAmount feePaid publicCode
  customer { name phone } site { addressLine city } technicians { id name } lead { id number } installation { id number } ticket { id number } system { id number }`

const PATH = '/dashboard/platform/schedule'
const WAITING_SIZE = 50
const WAITING = `where: { status: { equals: "requested" }, OR: [{ dueAt: null }, { dueAt: { lte: $due } }] }`

/**
 * P22 the dispatcher's board: one day by technician, a week ahead, the visits waiting for a slot, moves and
 * cancellations, and technician days off. Free slots come from the same rule the storefront books against.
 */
export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ date?: string; waiting?: string | string[] }> }) {
  const sp = await searchParams
  const [co, me] = await Promise.all([company(), viewer()])
  const today = todayIso(co.timezone)
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? '') ? sp.date! : today
  const weekEnd = plusDays(date, 6)
  const read = (page: number) => q<any>(`query($d: CalendarDay!, $e: CalendarDay!, $w: CalendarDay!, $due: DateTime!, $skip: Int!) {
    day: visits(where: { scheduledDate: { gte: $d, lt: $e }, status: { notIn: ["cancelled"] } }, orderBy: [{ slotIndex: asc }]) { ${VISIT} }
    week: visits(where: { scheduledDate: { gte: $d, lte: $w }, status: { notIn: ["cancelled"] } }, orderBy: [{ scheduledDate: asc }]) { id scheduledDate }
    waiting: visits(${WAITING}, orderBy: [{ dueAt: asc }, { id: asc }], take: ${WAITING_SIZE}, skip: $skip) { ${VISIT} branch { id } }
    waitingCount: visitsCount(${WAITING})
    users(where: { isActive: { equals: true }, role: { canDoFieldWork: { equals: true } } }, orderBy: [{ name: asc }]) { id name branch { name } role { canManageSettings } }
    technicianTimeOffs(where: { date: { gte: $d, lte: $w } }, orderBy: [{ date: asc }]) { id date reason technician { id name } }
  }`, { d: date, e: plusDays(date, 1), w: weekEnd, due: `${plusDays(today, 30)}T23:59:59.000Z`, skip: (page - 1) * WAITING_SIZE })
  let waitingPage = typeof sp.waiting === 'string' && /^[1-9]\d{0,6}$/.test(sp.waiting) ? Number(sp.waiting) : 1
  let d = await read(waitingPage)
  // Booking the last visit on the last page leaves that page empty; show the new last page.
  const lastWaitingPage = Math.max(1, Math.ceil(d.waitingCount / WAITING_SIZE))
  if (waitingPage > lastWaitingPage) { waitingPage = lastWaitingPage; d = await read(waitingPage) }
  const firstWaiting = (waitingPage - 1) * WAITING_SIZE
  // The waiting list is the same whichever day is shown, so changing day stays on the same page of it.
  const href = (day: string, page = waitingPage) => {
    const search = new URLSearchParams()
    if (day !== today) search.set('date', day)
    if (page > 1) search.set('waiting', String(page))
    return search.size ? `${PATH}?${search}` : PATH
  }
  // Two people with one name are told apart by their branch, wherever the board names them. Anyone else keeps their plain name.
  const plain = (name: string) => name.trim().toLowerCase()
  const withBranch = (u: any) => u.branch?.name && !u.name.endsWith(`(${u.branch.name})`) ? `${u.name} (${u.branch.name})` : u.name
  const techNames = new Map<string, string>(d.users.map((u: any) => [u.id, d.users.some((x: any) => x.id !== u.id && plain(x.name) === plain(u.name)) ? withBranch(u) : u.name]))
  const nameOf = (t: any) => techNames.get(t.id) ?? t.name
  const techs = d.users.filter((u: any) => !u.role?.canManageSettings).map((u: any) => ({ id: u.id, name: techNames.get(u.id)! }))
  // Crews first, the owner last: the pickers list technicians in this order.
  const allTechs = [...techs, ...d.users.filter((u: any) => u.role?.canManageSettings).map((u: any) => ({ id: u.id, name: techNames.get(u.id)! }))]
  // Move lists technicians from every branch, so each choice shows its known branch. It says where they work, not whether they suit the visit.
  const branchNames = new Map<string, string>(d.users.map((u: any) => [u.id, withBranch(u)]))
  const moveTechs = allTechs.map((t: any) => ({ ...t, name: branchNames.get(t.id)! }))
  const canManage = me.can('canManageVisits')
  const fmt = (iso: string) => new Intl.DateTimeFormat('en-US', { timeZone: co.timezone, hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
  const dayName = (x: string) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(`${x}T00:00:00Z`))
  // As on Systems: the due date with its year in the company's time zone, and late once that day has passed.
  const dueText = (at: string) => `due ${when(at, co.timezone, 'date')}${todayIso(co.timezone, new Date(at)) < today ? ' · late' : ''}`
  const perDay = new Map<string, number>()
  for (const v of d.week) { const k = String(v.scheduledDate).slice(0, 10); perDay.set(k, (perDay.get(k) ?? 0) + 1) }
  const off = new Set(d.technicianTimeOffs.filter((t: any) => String(t.date).slice(0, 10) === date).map((t: any) => t.technician.id))
  const forTech = (id: string) => d.day.filter((v: any) => v.technicians.some((t: any) => t.id === id))
  // Visits with no column on the board: held by the owner or by someone no longer active in the field, or by nobody.
  const elsewhere = d.day.filter((v: any) => v.technicians.length && !v.technicians.some((t: any) => techs.some((x: any) => x.id === t.id)))
  const unassigned = d.day.filter((v: any) => !v.technicians.length)

  // Every row repeats the same controls; these words from the row say which visit they belong to.
  const visitName = (v: any) => [v.number, label(v.type), v.customer?.name].filter(Boolean).join(' · ')
  const visitRow = (v: any, move = true) => (
    <div key={v.id} role="group" aria-label={visitName(v)} className="space-y-1 border-b py-2 last:border-b-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Link href={`/dashboard/platform/field/${v.id}`} className="min-w-0 break-words text-sm font-medium hover:underline">
          {v.windowStart ? `${fmt(v.windowStart)} ` : ''}{label(v.type)} · {v.customer?.name ?? ''}
        </Link>
        <Status value={v.status} />
      </div>
      <Meta>
        {v.number}{v.status === 'requested' && v.dueAt ? ` · ${dueText(v.dueAt)}` : ''} · {[v.site?.addressLine, v.site?.city].filter(Boolean).join(', ')}
        {v.lead ? ` · ${v.lead.number}` : ''}{v.installation ? ` · ${v.installation.number}` : ''}{v.ticket ? ` · ${v.ticket.number}` : ''}{v.system ? ` · ${v.system.number}` : ''}
        {v.feeAmount ? ` · fee ${money(v.feeAmount, co.currencyCode)}${v.feePaid ? ' paid' : ' unpaid'}` : ''}
        {v.technicians.length > 1 || elsewhere.includes(v) ? ` · with ${v.technicians.map(nameOf).join(', ')}` : ''}
      </Meta>
      {canManage && move && ['requested', 'scheduled', 'rescheduled'].includes(v.status) ? (
        <div className="flex flex-wrap items-start gap-2">
          <SlotPicker visitId={v.id} visit={visitName(v)} expectedVersion={v.version} from={today} near={v.scheduledDate ? String(v.scheduledDate).slice(0, 10) : null} techs={v.status === 'requested' ? allTechs : moveTechs} timezone={co.timezone} branchId={v.branch?.id} submit={v.status === 'requested' ? 'Book' : 'Move'} paths={['/dashboard/platform/schedule']} />
          <ActionButton op="cancelVisit" vars={{ visitId: v.id, expectedVersion: v.version }} ask="Why is this visit cancelled? The customer sees this." paths={['/dashboard/platform/schedule']} className="border">Cancel visit<span className="sr-only">: {visitName(v)}</span></ActionButton>
        </div>
      ) : null}
    </div>
  )

  return (
    <Page title="Schedule">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {/* The bar runs a week from the open day, so the arrows move a week each way; the day before is not in it and has its own link. */}
        <Link href={href(plusDays(date, -7))} aria-label="Back 7 days" className="rounded-md border px-2 py-1">←</Link>
        <Link href={href(plusDays(date, -1))} className="rounded-md px-2 py-1 text-muted-foreground hover:underline">Previous day</Link>
        {/* "page", not "date": the open day is often not today, and "current date" would sound as if it were. */}
        {Array.from({ length: 7 }, (_, i) => plusDays(date, i)).map(x => (
          <Link key={x} href={href(x)} aria-current={x === date ? 'page' : undefined} className={x === date ? 'rounded-md bg-muted px-2 py-1 font-medium' : 'rounded-md px-2 py-1 text-muted-foreground hover:underline'}>
            {dayName(x)}{perDay.get(x) ? ` · ${perDay.get(x)}` : ''}
          </Link>
        ))}
        <Link href={href(plusDays(date, 7))} aria-label="Forward 7 days" className="rounded-md border px-2 py-1">→</Link>
        {date !== today ? <Link href={href(today)} className="text-muted-foreground underline">Today</Link> : null}
      </div>

      <BookingNotice view={date}>
      {d.waiting.length ? (
        <Section title={`Waiting for a slot (due within 30 days) · ${d.waitingCount}`}>
          {d.waiting.map((v: any) => visitRow(v))}
          {d.waitingCount > WAITING_SIZE ? (
            <nav aria-label="Waiting visit pages" className="flex items-center gap-3 text-sm">
              {waitingPage > 1 ? <Link className="underline" href={href(date, waitingPage - 1)}>Previous</Link> : null}
              <span>{firstWaiting + 1}–{firstWaiting + d.waiting.length} of {d.waitingCount}</span>
              {firstWaiting + d.waiting.length < d.waitingCount ? <Link className="underline" href={href(date, waitingPage + 1)}>Next</Link> : null}
            </nav>
          ) : null}
        </Section>
      ) : null}

      <Section title={dayName(date)}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {techs.map((t: any) => (
            <div key={t.id} className="rounded-lg border p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium">{t.name}</span>
                <Meta>{off.has(t.id) ? 'off' : `${forTech(t.id).length} visit(s)`}</Meta>
              </div>
              {forTech(t.id).map((v: any) => visitRow(v))}
              {!forTech(t.id).length && !off.has(t.id) ? <Meta>Nothing booked.</Meta> : null}
            </div>
          ))}
        </div>
        {[{ title: 'Other assignees', visits: elsewhere }, { title: 'No technician', visits: unassigned }].filter(g => g.visits.length).map(g => (
          <div key={g.title} className="rounded-lg border p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-medium">{g.title}</span>
              <Meta>{`${g.visits.length} visit(s)`}</Meta>
            </div>
            {g.visits.map((v: any) => visitRow(v))}
          </div>
        ))}
        {!d.day.length ? <Empty>No visits on this day.</Empty> : null}
      </Section>

      {canManage ? (
        <Section title="Days off">
          {d.technicianTimeOffs.map((t: any) => (
            <Row key={t.id}>
              <span>{nameOf(t.technician)} · {dayName(String(t.date).slice(0, 10))}</span><Meta>{t.reason ?? ''}</Meta>
              <ActionButton op="removeTechnicianTimeOff" vars={{ id: t.id }} paths={['/dashboard/platform/schedule']}>Remove</ActionButton>
            </Row>
          ))}
          {!d.technicianTimeOffs.length ? <Meta>No days off this week.</Meta> : null}
          <AddDayOff from={date} to={weekEnd} techs={allTechs} path={PATH} dayHref={`${PATH}?${waitingPage > 1 ? `waiting=${waitingPage}&` : ''}date=`} />
          <Meta>A day off fails if the technician already has visits that day; move them first.</Meta>
        </Section>
      ) : null}
      </BookingNotice>
    </Page>
  )
}
