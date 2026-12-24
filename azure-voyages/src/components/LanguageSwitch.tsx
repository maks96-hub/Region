import type { MouseEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { cx } from '@/lib/format'
import { lang, pageIn, t, type Lang } from '@/lib/lang'
import { SWITCH } from '@/lib/switch'

const LANGUAGES: { id: Lang; short: string; name: string }[] = [{ id: 'en', short: 'EN', name: 'English' }, { id: 'ru', short: 'RU', name: 'Русский' }]

/** Links to the same page in the other language. The short form in the header has only the other language on a phone. The page is loaded anew, see PageStage for the transition. */
export function LanguageSwitch({ long, className }: { long?: boolean; className?: string }) {
  useLocation() // The addresses follow the page.
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    window.dispatchEvent(new CustomEvent(SWITCH, { detail: e.currentTarget.getAttribute('href') }))
  }
  return (
    <div role="group" aria-label={t('Language', 'Язык')} className={cx('flex items-center', className)}>
      {LANGUAGES.map((l) => (
        <a key={l.id} href={pageIn(l.id)} lang={l.id} hrefLang={l.id} aria-current={l.id === lang ? 'true' : undefined} onClick={l.id === lang ? (e) => e.preventDefault() : go} className={cx('group/lang relative grid min-h-11 place-items-center px-1.5 font-[520]', long ? 'text-[0.9375rem]' : cx('min-w-11 text-[0.9375rem] xs:min-w-9 xs:text-[0.875rem]', l.id === lang && 'max-xs:hidden'))}>
          <span className="relative">{long ? l.name : <><span aria-hidden="true">{l.short}</span><span className="sr">{l.name}</span></>}<span aria-hidden="true" className={cx('absolute inset-x-0 -bottom-1 h-px origin-left bg-current transition-transform duration-500 ease-[var(--ease-out)]', l.id === lang ? 'scale-x-100' : 'scale-x-0 group-hover/lang:scale-x-100')} /></span>
        </a>
      ))}
    </div>
  )
}
