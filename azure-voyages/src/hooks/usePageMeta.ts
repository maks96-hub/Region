import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { pageIn } from '@/lib/lang'

export function usePageMeta(title: string, description?: string) {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = title.includes('Azure Voyages') ? title : `${title} | Azure Voyages`
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  }, [title, description])
  // Search engines learn that both languages show the same page.
  useEffect(() => {
    if (import.meta.env.VITE_PORTABLE) return
    for (const l of ['en', 'ru'] as const) {
      const link = document.head.querySelector<HTMLLinkElement>(`link[hreflang="${l}"]`) ?? document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'alternate', hreflang: l }))
      link.href = window.location.origin + pageIn(l).split(/[?#]/)[0]
    }
  }, [pathname])
}
