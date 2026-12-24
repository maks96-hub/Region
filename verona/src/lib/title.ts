import { useEffect } from 'react'

export function useTitle(title: string, description?: string) {
  useEffect(() => {
    document.title = title
    const m = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!m || !description) return
    const old = m.content
    m.content = description
    return () => { m.content = old }
  }, [title, description])
}
