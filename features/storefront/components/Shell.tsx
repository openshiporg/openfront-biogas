import Link from 'next/link'
import { getStore } from '../lib/data/store'
import { getViewer } from '../lib/data/session'
import { cartCount } from '../lib/data/cart'
import { telHref, whatsappHref } from '../lib/format'
import { IconCart, IconChat, IconMail, IconPhone, IconPin, IconUser } from './Art'
import { MobileMenu, NavLinks } from './NavClient'

export const NAV = [
  { href: '/systems', label: 'Systems' },
  { href: '/calculator', label: 'Calculator' },
  { href: '/shop', label: 'Shop' },
  { href: '/service-plans', label: 'Service plans' },
  { href: '/support', label: 'Support' },
]

export function Brand({ name, logoUrl, light = false }: { name: string; logoUrl: string | null; light?: boolean }) {
  return (
    <span className={light ? 'sf-brand sf-light' : 'sf-brand'}>
      {logoUrl && <img src={logoUrl} alt="" />}
      {name}
    </span>
  )
}

export async function Header() {
  const [store, viewer, count] = await Promise.all([getStore(), getViewer(), cartCount()])
  return (
    <header className="sf-header sticky top-0 z-40">
      <div className="sf-frame flex items-center justify-between gap-2 py-4">
        <Link href="/" className="flex min-w-0 items-center" aria-label={`${store.name || 'Home'}: home`}>
          <Brand name={store.name || 'Home'} logoUrl={store.logoUrl} />
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <NavLinks items={NAV} />
        </nav>
        <div className="flex shrink-0 items-center">
          <Link href={viewer ? (viewer.isStaff ? '/dashboard' : '/account') : '/sign-in'} className="sf-login" aria-label={viewer ? 'Your account' : 'Sign in'}>
            <IconUser className="h-5 w-5" /><span>{viewer ? 'Account' : 'Sign in'}</span>
          </Link>
          <Link href="/cart" className="relative flex h-11 w-11 items-center justify-center rounded-full text-[var(--forest)] hover:bg-[var(--sage)]" aria-label={count ? `Cart, ${count} item${count === 1 ? '' : 's'}` : 'Cart'}>
            <IconCart />
            {count > 0 && <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--clay)] px-1 text-xs font-bold text-white">{count}</span>}
          </Link>
          <Link href="/get-a-quote" className="sf-btn sf-btn-sm sf-quote ml-3">Get a quote</Link>
          <MobileMenu items={[...NAV, { href: viewer ? (viewer.isStaff ? '/dashboard' : '/account') : '/sign-in', label: viewer ? 'Your account' : 'Sign in' }]} phone={store.phone} />
        </div>
      </div>
    </header>
  )
}

export async function Footer() {
  const [store, viewer] = await Promise.all([getStore(), getViewer()])
  const year = new Date().getFullYear()
  return (
    <footer className="sf-footer">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.2fr_1fr_1.2fr] lg:items-start">
        <div className="space-y-4">
          <Brand name={store.name || 'Home'} logoUrl={store.logoUrl} light />
          {store.about && <p className="max-w-sm text-sm italic leading-relaxed text-white/75">{store.about.split(/(?<=\.)\s/)[0]}</p>}
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-1 text-[0.95rem]">
          {[...NAV, { href: '/get-a-quote', label: 'Get a quote' }, ...(viewer ? [] : [{ href: '/sign-in', label: 'Sign in' }]), { href: viewer?.isStaff ? '/dashboard' : '/account', label: 'Your account' }].map(l => (
            <Link key={l.href} href={l.href} className="flex min-h-11 items-center hover:text-white hover:underline">{l.label}</Link>
          ))}
        </nav>
        <div className="space-y-3 text-[0.95rem] lg:border-l lg:border-white/20 lg:pl-10">
          {store.phone && <a href={telHref(store.phone)} className="flex min-h-11 items-center gap-3 hover:text-white"><IconPhone /> {store.phone}</a>}
          {store.whatsappNumber && <a href={whatsappHref(store.whatsappNumber)} className="flex min-h-11 items-center gap-3 hover:text-white" target="_blank" rel="noreferrer"><IconChat /> WhatsApp {store.whatsappNumber}</a>}
          {store.email && <a href={`mailto:${store.email}`} className="flex min-h-11 items-center gap-3 break-all hover:text-white"><IconMail /> {store.email}</a>}
          {store.branches.filter(b => b.address).map(b => (
            <p key={b.id} className="flex gap-3"><IconPin className="mt-1 h-4 w-4 shrink-0" /><span><span className="font-bold text-white">{b.name}</span><br />{b.address}{b.phone && b.phone !== store.phone ? <><br /><a href={telHref(b.phone)} className="hover:underline">{b.phone}</a></> : null}</span></p>
          ))}
          {!store.branches.some(b => b.address) && store.address && <p className="flex gap-3"><IconPin className="mt-1 h-4 w-4 shrink-0" />{store.address}</p>}
        </div>
      </div>
      <div className="border-t border-white/20">
        <p className="mx-auto max-w-[1240px] px-4 py-4 text-sm text-white/70 sm:px-6">© {year} {store.name}</p>
      </div>
    </footer>
  )
}
