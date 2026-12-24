import { demoProvider } from './demo'
import { httpProvider } from './http'
import type { BookingProvider } from './types'

const url = import.meta.env.VITE_BOOKING_API_URL as string | undefined
export const booking: BookingProvider = url ? httpProvider(url) : demoProvider
export * from './types'
export { priceFor, cabinCapacity } from './search'
