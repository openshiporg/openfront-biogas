import Link from 'next/link'
import { getStore, getSystems } from '../lib/data/store'
import { getViewer } from '../lib/data/session'
import { PageHead, Section } from '../components/ui'
import { Calculator } from '../components/Calculator'
import { QuoteRequest } from '../components/QuoteRequest'
import { telHref } from '../lib/format'

/* S4 */
export async function CalculatorScreen() {
  const store = await getStore()
  return (
    <>
      <PageHead title="System calculator" intro="Estimate your gas output, system size and payback period from your daily waste and fuel costs." />
      <Section className="sf-sizing"><Calculator currencyCode={store.currencyCode} /></Section>
    </>
  )
}

/* S5 */
export async function GetAQuoteScreen({ q }: { q: { interest?: string; system?: string; assessment?: string; ref?: string } }) {
  const [store, viewer, systems] = await Promise.all([getStore(), getViewer(), q.system ? getSystems() : []])
  const selected = systems.find(s => s.slug === q.system)
  return (
    <>
      <Section className="sf-request">
        <aside>
          <span className="sf-kicker">System installation</span>
          <h1>Get a quote</h1>
          {selected && <div>
            <strong>Quote for {selected.name}</strong>
            <div><Link href={`/systems/${selected.slug}`} className="sf-link mb-2">Back to {selected.name}</Link></div>
          </div>}
          <p>Tell us about your site. We’ll send a written quote with system options and payment plans.</p>
          {store.phone && <a href={telHref(store.phone)} className="sf-link mt-3">Call {store.phone}</a>}
          <img src="/storefront/system-bag.jpg" alt="" />
        </aside>
        <QuoteRequest
          country={store.country}
          currencyCode={store.currencyCode}
          timeZone={store.timezone}
          surveyFeeAmount={store.surveyFeeAmount}
          phone={store.phone}
          initial={{ interest: q.interest, system: q.system, assessment: q.assessment, referral: q.ref }}
          viewer={viewer && !viewer.isStaff ? { name: viewer.name, email: viewer.email, phone: viewer.phone } : null}
        />
      </Section>
    </>
  )
}
