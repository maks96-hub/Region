import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { allergens, categories, euro, type Dish } from '../data/menu'
import { useReducedMotion } from '../lib/env'
import { Arrow, CloseButton, Portal, useDialog } from './Dialog'
import { Leaf } from './Leaf'
import { Photo } from './Photo'
import { useReservation } from './Reservation'
import { Button } from './Button'

type Props = { dish: Dish | null; list: Dish[]; onChange: (d: Dish) => void; onClose: () => void }

export function DishDialog({ dish, list, onChange, onClose }: Props) {
  return (
    <Portal>
      <AnimatePresence>{dish && <Panel key="d" dish={dish} list={list} onChange={onChange} onClose={onClose} />}</AnimatePresence>
    </Portal>
  )
}

function Panel({ dish, list, onChange, onClose }: Props & { dish: Dish }) {
  const ref = useDialog(true, onClose)
  const reduced = useReducedMotion()
  const { openReservation } = useReservation()
  const scroller = useRef<HTMLDivElement>(null)
  const i = list.findIndex((d) => d.id === dish.id)
  const at = (n: number) => list[(i + n + list.length) % list.length]
  const step = (n: number) => list.length > 1 && onChange(at(n))

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => { scroller.current?.scrollTo(0, 0) }, [dish.id])

  const ease = [0.76, 0, 0.24, 1] as const
  const cat = categories.find((c) => c.id === dish.category)!
  return (
    <motion.div
      ref={ref} role="dialog" aria-modal="true" aria-labelledby="dish-title" tabIndex={-1}
      className="fixed inset-0 z-[105] bg-coal outline-none"
      initial={{ clipPath: 'inset(100% 0% 0% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
      transition={{ duration: reduced ? 0 : 0.85, ease }}
    >
      <div ref={scroller} data-lenis-prevent className="h-full overflow-y-auto overscroll-contain lg:grid lg:grid-cols-[minmax(0,54%)_1fr] lg:overflow-hidden">
        <div className="relative aspect-[4/5] max-h-[72svh] w-full overflow-hidden bg-ink lg:aspect-auto lg:h-full lg:max-h-none">
          <AnimatePresence initial={false}>
            <motion.div
              key={dish.id} className="absolute inset-0"
              initial={{ clipPath: 'inset(0% 0% 0% 100%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ opacity: 0.999 }}
              transition={{ duration: reduced ? 0 : 0.9, ease }}
            >
              <motion.div className="size-full" initial={{ scale: reduced ? 1 : 1.18 }} animate={{ scale: 1 }} transition={{ duration: 1.5, ease: [0.19, 1, 0.22, 1] }}>
                <Photo name={dish.id} alt={`${dish.name}: ${dish.line}`} ratio="fill" className="size-full" sizes="(min-width: 1024px) 54vw, 100vw" eager />
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div data-lenis-prevent className="flex flex-col px-[var(--gutter)] pb-28 pt-8 lg:h-full lg:overflow-y-auto lg:px-[4.5vw] lg:pb-12 lg:pt-[calc(var(--nav-h)+2vh)]">
          <motion.div key={dish.id} className="my-auto" initial={{ opacity: 0, y: reduced ? 0 : 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: reduced ? 0 : 0.3, ease: [0.19, 1, 0.22, 1] }}>
            <p className="t-small flex flex-wrap items-center gap-x-5 gap-y-1 text-sand">
              {cat.name}
              {dish.veg && <span className="flex items-center gap-1.5 text-[#a9c07f]"><Leaf /> Vegetarian</span>}
              {dish.season && <span>{dish.season}</span>}
            </p>
            <h2 id="dish-title" className="t-h2 mt-3">{dish.name}</h2>
            <p className="t-lead mt-4 max-w-[44ch] text-sand">{dish.line}</p>
            <p className="num mt-6 flex items-baseline gap-4">
              <span className="font-display text-4xl">{euro(dish.price)}</span>
              {dish.priceNote && <span className="text-sand">{dish.priceNote}</span>}
              <span className="text-sand">{dish.portion}</span>
            </p>
            <p className="mt-6 max-w-[52ch]">{dish.note}</p>

            <h3 className="mt-9 font-sans text-[0.95rem] font-semibold">Ingredients</h3>
            <ul className="mt-2.5 grid grid-cols-2 gap-x-8">
              {dish.ingredients.map((x) => <li key={x} className="border-t border-cream/12 py-2">{x}</li>)}
            </ul>
            <dl className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <div>
                <dt className="text-[0.95rem] font-semibold">Allergens</dt>
                <dd className="mt-1 text-sand">{dish.allergens.length ? dish.allergens.map((a) => allergens[a]).join(', ') : 'None of the listed allergens'}</dd>
              </div>
              {dish.pairing && (
                <div>
                  <dt className="text-[0.95rem] font-semibold">We would pour</dt>
                  <dd className="mt-1 text-sand">{dish.pairing}</dd>
                </div>
              )}
            </dl>
            <div className="mt-9"><Button tone="solid" onClick={() => { onClose(); openReservation() }}>Reserve a table</Button></div>
          </motion.div>
        </div>
      </div>

      <CloseButton onClick={onClose} label="Close the dish" className="absolute right-3 top-3 bg-coal/85 lg:right-6 lg:top-5 lg:bg-transparent" />
      {list.length > 1 && (
        <div className="absolute bottom-0 right-0 flex bg-coal max-lg:inset-x-0 max-lg:justify-between lg:bottom-6 lg:left-[calc(54%-7.5rem)] lg:right-auto lg:w-[7.5rem]">
          <button type="button" onClick={() => step(-1)} aria-label={`Previous: ${at(-1).name}`} className="flex h-[3.75rem] items-center gap-3 px-5 transition-colors hover:bg-brass hover:text-ink lg:w-1/2 lg:justify-center"><Arrow dir="left" /><span className="lg:hidden">Previous</span></button>
          <button type="button" onClick={() => step(1)} aria-label={`Next: ${at(1).name}`} className="flex h-[3.75rem] items-center gap-3 px-5 transition-colors hover:bg-brass hover:text-ink lg:w-1/2 lg:justify-center"><span className="lg:hidden">Next</span><Arrow /></button>
        </div>
      )}
    </motion.div>
  )
}
