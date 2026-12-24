import type { BookingProvider } from './types'
import { t } from '@/lib/lang'

/** Talks to a real reservation system. Set VITE_BOOKING_API_URL to use it. */
export function httpProvider(base: string): BookingProvider {
  const call = async <T>(path: string, init?: RequestInit): Promise<T> => {
    const r = await fetch(`${base.replace(/\/$/, '')}${path}`, { ...init, headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...init?.headers } })
    if (!r.ok) throw new Error((await r.json().catch(() => null))?.message ?? t(`The reservation system answered with status ${r.status}.`, `Система бронирования ответила с ошибкой ${r.status}.`))
    return r.json() as Promise<T>
  }
  return {
    demo: false,
    search: (c) => call(`/sailings?${new URLSearchParams(Object.entries(c).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)]))}`),
    sailing: (id) => call(`/sailings/${encodeURIComponent(id)}`),
    quote: (sailingId, cabin, guests) => call('/quotes', { method: 'POST', body: JSON.stringify({ sailingId, cabin, guests }) }),
    book: (request) => call('/bookings', { method: 'POST', body: JSON.stringify(request) }),
  }
}
