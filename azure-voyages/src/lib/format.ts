const eur = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
export const price = (n: number) => eur.format(n)

const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o })
const long = f({ day: 'numeric', month: 'long', year: 'numeric' })
const medium = f({ day: 'numeric', month: 'short', year: 'numeric' })
const short = f({ day: 'numeric', month: 'short' })
const weekday = f({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const monthYear = f({ month: 'long', year: 'numeric' })

const d = (iso: string) => new Date(`${iso.length === 7 ? `${iso}-01` : iso}T00:00:00Z`)
export const dateLong = (iso: string) => long.format(d(iso))
export const dateMedium = (iso: string) => medium.format(d(iso))
export const dateShort = (iso: string) => short.format(d(iso))
export const dateWeekday = (iso: string) => weekday.format(d(iso))
export const month = (iso: string) => monthYear.format(d(iso))
export const addDays = (iso: string, n: number) => new Date(d(iso).getTime() + n * 86_400_000).toISOString().slice(0, 10)

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen']
export const words = (n: number) => WORDS[n] ?? String(n)
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`
export const listOf = (items: string[]) => (items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
