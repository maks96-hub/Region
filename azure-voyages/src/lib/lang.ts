/**
 * The website has two languages. The address decides: /fleet is English, /ru/fleet is Russian.
 * Texts stand side by side in the code: t('English', 'Русский').
 */
export type Lang = 'en' | 'ru'

const env = import.meta.env as ImportMetaEnv | undefined
const BASE = env?.BASE_URL ?? '/'
/** The portable build keeps the address of the page behind the # sign. */
const HASH = Boolean(env?.VITE_PORTABLE)

/** Address of the current page inside the website, with the language in front: '/ru/fleet'. */
function here(): string {
  if (typeof location === 'undefined') return '/'
  return HASH ? location.hash.slice(1) || '/' : location.pathname.slice(BASE.length - 1) + location.search + location.hash
}

/** Scripts have no address and work in English unless AV_LANG=ru is set. */
const fromScript = typeof location === 'undefined' && typeof process !== 'undefined' && process.env.AV_LANG === 'ru'
export const lang: Lang = fromScript || /^\/ru(?=[/?#]|$)/.test(here()) ? 'ru' : 'en'
export const LOCALE = lang === 'ru' ? 'ru-RU' : 'en-GB'

/** Russian typesetting: a short word such as «в» or «на» and a dash never stand alone at the edge of a line. */
const set = (s: string) => s.replace(/(?<![а-яёa-z])([а-яё]{1,2}) (?=\S|$)/gi, '$1\u00a0').replace(/ (?=[—–] )/g, '\u00a0')

export const t = <T>(en: T, ru: T): T => (lang === 'ru' ? (typeof ru === 'string' ? (set(ru) as T) : ru) : en)

/** First part of every address in the current language, for the router. */
export const BASENAME = `${HASH ? '/' : BASE}${lang === 'ru' ? 'ru' : ''}`

/** The same page in another language, as an address for a normal link. */
export function pageIn(target: Lang): string {
  const page = here().replace(/^\/ru(?=[/?#]|$)/, '') || '/'
  const path = target === 'ru' ? `/ru${page === '/' ? '' : page}` : page.startsWith('/') ? page : `/${page}`
  return HASH ? `#${path}` : BASE.slice(0, -1) + path
}
