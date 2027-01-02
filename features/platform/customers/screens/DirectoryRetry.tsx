'use client'

import { useRouter } from 'next/navigation'

export function DirectoryRetry({ href }: { href: string }) {
  const router = useRouter()
  return <a href={href} referrerPolicy="no-referrer" className="underline" onClick={event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    // Refresh in place: a full document load discards the uncontrolled add form.
    router.refresh()
  }}>Retry</a>
}
