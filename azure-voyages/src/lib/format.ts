import { lang, LOCALE, t } from './lang'

const eur = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
export const price = (n: number) => eur.format(n)
const whole = new Intl.NumberFormat(LOCALE)
/** 2,180 in English, 2 180 in Russian. */
export const num = (n: number) => whole.format(n)

const f = (o: Intl.DateTimeFormatOptions) => { const x = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', ...o }); return (iso: string) => x.format(d(iso)).replace(/\s?г\.$/, '') }
const d = (iso: string) => new Date(`${iso.length === 7 ? `${iso}-01` : iso}T00:00:00Z`)
/** Russian months and weekdays are written small. Where they open a line they need a capital. */
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export const dateLong = f({ day: 'numeric', month: 'long', year: 'numeric' })
export const dateMedium = f({ day: 'numeric', month: 'short', year: 'numeric' })
export const dateShort = f({ day: 'numeric', month: 'short' })
const weekday = f({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
export const dateWeekday = (iso: string) => capital(weekday(iso))
const monthYear = f({ month: 'long', year: 'numeric' })
export const month = (iso: string) => capital(monthYear(iso))
export const addDays = (iso: string, n: number) => new Date(d(iso).getTime() + n * 86_400_000).toISOString().slice(0, 10)
const monthName = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', month: 'long' })
/** January to December. */
export const MONTHS = Array.from({ length: 12 }, (_, i) => capital(monthName.format(new Date(Date.UTC(2027, i, 1)))))

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen']
const WORDS_RU = ['Ни одного', 'Один', 'Два', 'Три', 'Четыре', 'Пять', 'Шесть', 'Семь', 'Восемь', 'Девять', 'Десять', 'Одиннадцать', 'Двенадцать', 'Тринадцать']
export const words = (n: number) => t(WORDS, WORDS_RU)[n] ?? String(n)

/** One, two and five of each thing: Russian has three forms. */
const FORMS: Record<string, [string, string, string]> = {
  night: ['ночь', 'ночи', 'ночей'], day: ['день', 'дня', 'дней'], guest: ['гость', 'гостя', 'гостей'], departure: ['отправление', 'отправления', 'отправлений'], route: ['маршрут', 'маршрута', 'маршрутов'],
  type: ['тип', 'типа', 'типов'], knot: ['узел', 'узла', 'узлов'], 'nautical mile': ['морская миля', 'морские мили', 'морских миль'],
  port: ['порт', 'порта', 'портов'], deck: ['палуба', 'палубы', 'палуб'], ship: ['корабль', 'корабля', 'кораблей'], cabin: ['каюта', 'каюты', 'кают'], country: ['страна', 'страны', 'стран'], photograph: ['фотография', 'фотографии', 'фотографий'],
}
const rules = new Intl.PluralRules('ru')
/** The word without the number. */
export function wordFor(n: number, one: string, many = `${one}s`): string {
  if (lang === 'en') return n === 1 ? one : many
  const [a, b, c] = FORMS[one] ?? [one, one, one]
  return { one: a, few: b, many: c, other: c, zero: c, two: b }[rules.select(n)]
}
export const plural = (n: number, one: string, many?: string) => `${num(n)}\u00a0${wordFor(n, one, many)}`
/** Names in the middle of a sentence. Russian common nouns start with a small letter there. */
export const inList = (names: string[]) => names.map((n, i) => (i > 0 && /^[А-ЯЁ]/.test(n) ? n[0]!.toLowerCase() + n.slice(1) : n))

export const listOf = (items: string[]) => (items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} ${t('and', 'и')} ${items.at(-1)}`)
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
