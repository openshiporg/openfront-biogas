import Link from 'next/link'
import { ArrowDownRight, ArrowUpRight, MoveRight } from 'lucide-react'
import { getFaqs, getPlanTemplates, getStore, getStories, getSystems, fromMonthly } from '../lib/data/store'
import { money } from '../lib/format'
import { Faqs } from '../components/Faqs'
import { SystemGrid } from './CatalogScreens'

const steps = [
  ['Site survey', 'We measure your space and estimate how much gas your food scraps or animal manure can produce.'],
  ['Installation', 'Our crew installs the digester, connects the gas line and checks the fittings.'],
  ['First flame', 'We light the stove with you and show you how to feed the system and use the slurry as fertiliser.'],
  ['Ongoing care', 'The same team is on hand for check-ups, spare parts and repairs.'],
]

export async function HomeScreen() {
  const [store, systems, stories, faqs, templates] = await Promise.all([getStore(), getSystems(), getStories(), getFaqs(), getPlanTemplates()])
  const lowest = systems.length ? systems.reduce((a, b) => (a.priceAmount <= b.priceAmount ? a : b)) : null
  const monthly = lowest ? fromMonthly(lowest.priceAmount, templates) : null
  return (
    <div className="sf-home">
      <section className="sf-hero">
        <div className="sf-hero-copy">
          <span className="sf-kicker">Home &amp; farm biogas</span>
          <h1>Waste in.<br /><em>Flame on.</em></h1>
          <p>{store.heroText || 'Turn food scraps and manure into cooking gas with a biodigester installed and serviced by our team.'}</p>
          {lowest && !store.heroText && <p>From {money(lowest.priceAmount, lowest.currencyCode, { whole: true })}{monthly ? ` or ${money(monthly, lowest.currencyCode)} a month` : ''}.</p>}
          <div className="sf-actions">
            <Link href="/get-a-quote" className="sf-btn">Get a quote <MoveRight size={20} /></Link>
            <Link href="/calculator" className="sf-link">Size my system <ArrowUpRight size={18} /></Link>
          </div>
        </div>
        <figure>
          <img src="/storefront/system-home.jpg" alt="A dome digester tucked between a vegetable garden and a home" fetchPriority="high" />
          <figcaption><ArrowDownRight size={19} /> Fixed-dome digester</figcaption>
        </figure>
      </section>
      {store.impactNumbers.length > 0 && <dl className="sf-impact sf-frame">
        {store.impactNumbers.map(n => <div key={n.label}><dt>{n.label}</dt><dd>{n.value}</dd></div>)}
      </dl>}
      {systems.length > 0 && <section className="sf-block sf-frame">
        <span className="sf-kicker">Biogas systems</span>
        <div className="sf-split"><h2>Find your fit</h2><Link href="/systems" className="sf-link">Compare all systems <MoveRight size={20} /></Link></div>
        <SystemGrid systems={systems.slice(0, 3)} templates={templates} />
      </section>}
      <section className="sf-process sf-block">
        <div className="sf-pair sf-frame">
          <img src="/storefront/service.jpg" alt="A technician taking measurements at a home digester" loading="lazy" />
          <div>
            <span className="sf-kicker">Installation &amp; care</span>
            <h2>From site to stove</h2>
            <ol>{steps.map(([title, detail], i) => <li key={title}><span>0{i + 1}</span><div><h3>{title}</h3><p>{detail}</p></div></li>)}</ol>
            <Link href="/service-plans" className="sf-link">View service plans <ArrowUpRight size={18} /></Link>
          </div>
        </div>
      </section>
      {store.about && <section className="sf-frame sf-pair sf-block">
        <div><span className="sf-kicker">About {store.name}</span><h2>Meet the crew</h2><p className="whitespace-pre-line">{store.about}</p><Link className="sf-link mt-4" href="/support">Get support <ArrowUpRight size={18} /></Link></div>
        <img src="/storefront/team.jpg" alt="The installation team" loading="lazy" />
      </section>}
      {stories.length > 0 && <section className="sf-frame sf-block border-t border-[var(--line)]"><h2>Customer stories</h2>
        <div className="grid gap-8 md:grid-cols-3">{stories.slice(0, 3).map(s => <figure key={s.id}>
          <blockquote className="text-xl">“{s.body}”</blockquote><figcaption className="mt-5 font-bold">{s.customerName}{s.location && ` · ${s.location}`}</figcaption>
          {s.savingsText && <p>{s.savingsText}</p>}
        </figure>)}</div>
      </section>}
      {faqs.length > 0 && <section className="sf-frame sf-block grid gap-6 border-t border-[var(--line)] md:grid-cols-[1fr_1.5fr]"><h2>Common questions</h2><Faqs items={faqs.slice(0, 8)} /></section>}
      <section className="sf-closing sf-block"><div className="sf-frame sf-split">
        <div><h2>Start with a site survey</h2><p>Tell us about your site for a written quote.{store.surveyFeeAmount > 0 ? ` The survey costs ${money(store.surveyFeeAmount, store.currencyCode)}, credited toward your system.` : store.configured ? ' Your site survey is free.' : ''}</p></div>
        <Link className="sf-btn" href="/get-a-quote">Get a quote <MoveRight /></Link>
      </div></section>
    </div>
  )
}
