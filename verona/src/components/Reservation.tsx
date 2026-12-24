import { createContext, Suspense, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CloseButton, Portal, useDialog } from './Dialog'
import { Photo } from './Photo'
import { useReducedMotion } from '../lib/env'
import { Guard, lazyRetry } from '../lib/load'
import { site } from '../config/site'

const BookingForm = lazyRetry(() => import('./BookingForm').then((m) => ({ default: m.BookingForm })))

export type Draft = { guests?: number; date?: string; time?: string }
type Api = { openReservation: (d?: Draft) => void; closeReservation: () => void }
const Ctx = createContext<Api>({ openReservation: () => {}, closeReservation: () => {} })
export const useReservation = () => useContext(Ctx)

const ease = [0.76, 0, 0.24, 1] as const

export function ReservationProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const openReservation = useCallback((d?: Draft) => setDraft(d ?? {}), [])
  const closeReservation = useCallback(() => setDraft(null), [])
  const api = useMemo(() => ({ openReservation, closeReservation }), [openReservation, closeReservation])
  return (
    <Ctx.Provider value={api}>
      {children}
      <Portal>
        <AnimatePresence>{draft && <Panel key="r" draft={draft} close={closeReservation} />}</AnimatePresence>
      </Portal>
    </Ctx.Provider>
  )
}

function Panel({ draft, close }: { draft: Draft; close: () => void }) {
  const ref = useDialog(true, close)
  const reduced = useReducedMotion()
  const d = reduced ? 0 : 0.95
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label="Reserve a table" tabIndex={-1} className="fixed inset-0 z-[110] outline-none">
      <motion.div className="absolute inset-0 bg-ink/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} onClick={close} />
      <motion.div
        className="absolute inset-0 grid bg-umber lg:grid-cols-[38%_1fr]"
        initial={{ clipPath: 'inset(0% 0% 0% 100%)' }}
        animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
        exit={{ clipPath: 'inset(0% 0% 0% 100%)' }}
        transition={{ duration: d, ease }}
      >
        <div className="relative hidden overflow-hidden lg:block">
          <motion.div className="absolute inset-0" initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ duration: d * 1.7, ease: [0.19, 1, 0.22, 1] }}>
            <Photo name="room-two" alt="Two glasses and a small brass lamp on a corner table by the window" ratio="fill" className="size-full" sizes="40vw" eager />
          </motion.div>
        </div>
        <div data-lenis-prevent className="relative overflow-y-auto overscroll-contain">
          <CloseButton onClick={close} label="Close the reservation form" className="fixed right-3 top-3 z-10 lg:right-6 lg:top-6" />
          <motion.div
            className="mx-auto flex min-h-full max-w-[860px] flex-col justify-center px-[var(--gutter)] py-16 lg:py-20"
            initial={{ opacity: 0, y: reduced ? 0 : 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: d * 0.6, ease: [0.19, 1, 0.22, 1] }}
          >
            <Guard fallback={<p className="t-lead">The booking form did not load. Please call us: <a className="link link-on" href={site.phoneHref}>{site.phone}</a></p>}>
            <Suspense fallback={<div className="min-h-[60vh]" />}>
              <BookingForm initial={draft} onDone={close} heading />
            </Suspense>
            </Guard>
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}
