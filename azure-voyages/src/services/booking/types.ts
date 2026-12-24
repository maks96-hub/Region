import type { CabinId, DestinationId } from '@/data/types'
import type { Sailing } from '@/data/sailings'

export interface SearchCriteria {
  destination?: DestinationId
  /** Port id of the first day. */
  port?: string
  /** Earliest departure month, YYYY-MM. */
  month?: string
  /** Search only the chosen month instead of everything from that month on. */
  exact?: boolean
  length?: 'short' | 'week' | 'long'
  guests?: number
  cabin?: CabinId
  maxPrice?: number
  sort?: 'date' | 'price' | 'length'
}

export interface Guest { firstName: string; lastName: string; born: string }

export interface BookingRequest {
  sailingId: string
  cabin: CabinId
  guests: Guest[]
  contact: { email: string; phone: string }
  notes: string
}

export interface Quote {
  perPerson: number
  supplement: number
  total: number
  deposit: number
  balanceDue: string
}

export interface BookingConfirmation { reference: string; createdAt: string; request: BookingRequest; quote: Quote; demo: boolean }

/**
 * Everything the website needs from a reservation system. The demo provider answers from local data,
 * the HTTP provider passes the same calls to a real backend. See README.md for the endpoints.
 */
export interface BookingProvider {
  readonly demo: boolean
  search(criteria: SearchCriteria): Promise<Sailing[]>
  sailing(id: string): Promise<Sailing | null>
  quote(sailingId: string, cabin: CabinId, guests: number): Promise<Quote>
  book(request: BookingRequest): Promise<BookingConfirmation>
}
