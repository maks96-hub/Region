import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { DishDialog } from '../components/DishDialog'
import { Leaf } from '../components/Leaf'
import { Photo } from '../components/Photo'
import { allergens, categories, dishById, dishes, euro, type Allergen, type CategoryId, type Dish } from '../data/menu'
import { isFinePointer, useReducedMotion } from '../lib/env'
import { gsap } from '../lib/gsap'
import { useScroll } from '../lib/smooth'
import { useTitle } from '../lib/title'

type Sort = 'menu' | 'up' | 'down'
const sorts: Record<Sort, string> = { menu: 'Menu order', up: 'Price, low to high', down: 'Price, high to low' }
const isCat = (v: string | null): v is CategoryId => categories.some((c) => c.id === v)
const ease = [0.19, 1, 0.22, 1] as const
/** Только те аллергены, что действительно есть в меню. */
const present = (Object.keys(allergens) as Allergen[]).filter((a) => dishes.some((d) => d.allergens.includes(a)))

/** Ряды по два и по три: ни один не остаётся рваным. */
function rows<T>(list: T[]): T[][] {
  const n = list.length
  const sizes: number[] = []
  let left = n
  if (n % 3 === 1 && n > 1) { sizes.push(2, 2); left -= 4 }
  else if (n % 3 === 2) { sizes.push(2); left -= 2 }
  else if (n === 1) { sizes.push(1); left = 0 }
  while (left > 0) { sizes.push(3); left -= 3 }
  if (sizes.length > 2 && sizes[1] === 2) sizes.push(sizes.splice(1, 1)[0]) // вторая пара уходит в конец
  let i = 0
  return sizes.map((s) => list.slice(i, (i += s)))
}

export default function Menu() {
  useTitle('Menu — VÉRONA, Munich', `The full menu of VÉRONA: ${dishes.length} dishes and drinks with prices, ingredients and allergens.`)
  const [params, setParams] = useSearchParams()
  const cat = isCat(params.get('category')) ? (params.get('category') as CategoryId) : 'all'
  const open = dishById(params.get('dish') ?? '') ?? null
  const [veg, setVeg] = useState(false)
  const [without, setWithout] = useState<Allergen[]>([])
  const [sort, setSort] = useState<Sort>('menu')
  const [query, setQuery] = useState('')
  const [view, setView] = useState<'photo' | 'list'>('photo')
  const [panel, setPanel] = useState(false)
  const bar = useRef<HTMLDivElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const { scrollTo } = useScroll()
  const reduced = useReducedMotion()

  const patch = useCallback((k: string, v: string | null) => {
    setParams((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); return n }, { replace: true, preventScrollReset: true })
  }, [setParams])

  const found = useMemo(() => {
    const q = query.trim().toLowerCase()
    let l = dishes.filter((d) =>
      (cat === 'all' || d.category === cat) && (!veg || d.veg) && !without.some((a) => d.allergens.includes(a)) &&
      (!q || [d.name, d.line, ...d.ingredients].join(' ').toLowerCase().includes(q)))
    if (sort !== 'menu') l = [...l].sort((a, b) => (sort === 'up' ? a.price - b.price : b.price - a.price))
    return l
  }, [cat, veg, without, sort, query])

  const groups = useMemo(
    () => (sort === 'menu' ? categories.map((c) => ({ ...c, list: found.filter((d) => d.category === c.id) })).filter((g) => g.list.length) : [{ id: 'sorted' as const, name: cat === 'all' ? 'All dishes' : categories.find((c) => c.id === cat)!.name, intro: sorts[sort], list: found }]),
    [found, sort, cat],
  )
  const count = (c: CategoryId) => dishes.filter((d) => d.category === c).length
  const filtered = veg || without.length > 0 || !!query || sort !== 'menu'
  const reset = () => { setVeg(false); setWithout([]); setQuery(''); setSort('menu') }

  const choose = (c: CategoryId | 'all') => {
    patch('category', c === 'all' ? null : c)
    const top = bar.current!.getBoundingClientRect().top + scrollY
    if (scrollY > top) scrollTo(results.current!, { offset: -(bar.current!.offsetHeight + 8), immediate: true })
  }
  // активная категория всегда видна в прокручиваемой строке
  useEffect(() => {
    bar.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'auto' })
  }, [cat])

  // «Назад» в браузере закрывает блюдо, а не уводит со страницы
  const navigate = useNavigate()
  const pushed = useRef(false)
  const onOpen = useCallback((d: Dish) => {
    const fresh = !new URLSearchParams(window.location.search).has('dish')
    if (fresh) pushed.current = true
    setParams((p) => { const n = new URLSearchParams(p); n.set('dish', d.id); return n }, { replace: !fresh, preventScrollReset: true })
  }, [setParams])
  const onClose = useCallback(() => {
    if (pushed.current) { pushed.current = false; navigate(-1) } else patch('dish', null)
  }, [navigate, patch])

  return (
    <div className="min-h-screen bg-ink pb-[clamp(90px,10vw,170px)] pt-[calc(var(--nav-h)+clamp(28px,5vw,80px))]">
      <header className="wrap grid items-end gap-x-[6vw] gap-y-6 pb-[clamp(36px,4.5vw,72px)] lg:grid-cols-[1fr_minmax(0,27rem)]">
        <h1 className="t-giant overflow-hidden pb-[0.08em]">
          <motion.span className="block" initial={{ y: reduced ? 0 : '105%' }} animate={{ y: 0 }} transition={{ duration: 1.2, delay: 0.25, ease }}>Menu</motion.span>
        </h1>
        <motion.p className="t-lead text-sand" initial={{ opacity: 0, y: reduced ? 0 : 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.5, ease }}>
          The kitchen changes three or four dishes a week. Anything marked with months is here only for those months. Prices include VAT and service.
        </motion.p>
      </header>

      <div ref={bar} className="sticky top-0 z-40 border-y border-cream/12 bg-ink">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-8 lg:flex-nowrap">
          <div role="group" aria-label="Category" className="no-bar -mx-[var(--gutter)] flex w-[calc(100%+2*var(--gutter))] gap-x-6 overflow-x-auto whitespace-nowrap px-[var(--gutter)] lg:mx-0 lg:w-auto lg:px-0">
            {[{ id: 'all' as const, name: 'All', n: dishes.length }, ...categories.map((c) => ({ id: c.id, name: c.name, n: count(c.id) }))].map((c) => (
              <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => choose(c.id)} className={`num relative h-14 shrink-0 transition-opacity duration-300 ${cat === c.id ? '' : 'opacity-65 hover:opacity-100'}`}>
                {c.name}<sup className="ml-1 text-[0.68em] text-sand">{c.n}</sup>
                {cat === c.id && <motion.span layoutId="cat" className="absolute inset-x-0 bottom-0 h-0.5 bg-brass" transition={{ duration: 0.5, ease }} />}
              </button>
            ))}
          </div>
          <div className="flex w-full items-center justify-between gap-5 border-t border-cream/12 lg:w-auto lg:border-0">
            <button type="button" onClick={() => setPanel((v) => !v)} aria-expanded={panel} aria-controls="filters" className="flex h-14 items-center gap-2.5 whitespace-nowrap">
              <svg viewBox="0 0 22 14" className="w-[22px]" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M0 3h12M18 3h4M0 11h4M10 11h12" /><circle cx="15" cy="3" r="2.400" /><circle cx="7" cy="11" r="2.400" /></svg>
              Filter and sort{filtered && <span className="size-1.5 rounded-full bg-brass" />}
            </button>
            <div role="group" aria-label="View" className="flex gap-4 whitespace-nowrap">
              {(['photo', 'list'] as const).map((v) => (
                <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`link h-11 ${view === v ? 'link-on' : 'opacity-65 hover:opacity-100'}`}>{v === 'photo' ? 'Photos' : 'List'}</button>
              ))}
            </div>
          </div>
        </div>
        <AnimatePresence initial={false}>
          {panel && (
            <motion.div id="filters" initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: reduced ? 0 : 0.5, ease }} className="overflow-hidden border-t border-cream/12">
              <div data-lenis-prevent className="wrap grid max-h-[62svh] gap-x-[5vw] gap-y-7 overflow-y-auto py-7 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)_auto]">
                <div>
                  <span className="field">
                    <input id="menu-search" type="search" placeholder=" " value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
                    <label htmlFor="menu-search">Search a dish or ingredient</label>
                  </span>
                </div>
                <fieldset>
                  <legend className="mb-3 text-sand">Leave out dishes that contain</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {present.map((a) => {
                      const on = without.includes(a)
                      return (
                        <button key={a} type="button" aria-pressed={on} onClick={() => setWithout((w) => (on ? w.filter((x) => x !== a) : [...w, a]))} className={`t-small h-11 px-4 transition-colors duration-300 ${on ? 'bg-brass text-ink line-through' : 'shadow-[inset_0_0_0_1px_rgb(241_231_216/0.22)] hover:bg-cream/10'}`}>{allergens[a]}</button>
                      )
                    })}
                  </div>
                </fieldset>
                <div className="flex flex-col gap-1">
                  <label className="flex h-11 cursor-pointer items-center gap-3">
                    <input type="checkbox" checked={veg} onChange={(e) => setVeg(e.target.checked)} className="peer sr-only" />
                    <span className="grid size-5 place-items-center border border-cream/45 transition-colors peer-checked:border-brass peer-checked:bg-brass peer-focus-visible:outline peer-focus-visible:outline-brass peer-focus-visible:outline-offset-4">{veg && <svg viewBox="0 0 12 12" className="size-3 text-ink" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M1.500 6.500l3 3 6-7" /></svg>}</span>
                    Vegetarian only
                  </label>
                  {(Object.keys(sorts) as Sort[]).map((s) => (
                    <button key={s} type="button" aria-pressed={sort === s} onClick={() => setSort(s)} className={`h-10 text-left ${sort === s ? 'text-brass' : 'opacity-75 hover:opacity-100'}`}>{sorts[s]}</button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div ref={results} className="wrap num flex min-h-14 flex-wrap items-center gap-x-6 pt-4 text-sand">
        <p aria-live="polite">{found.length === dishes.length ? `${found.length} dishes and drinks` : `${found.length} of ${dishes.length}`}</p>
        {filtered && <button type="button" className="link link-on text-cream" onClick={reset}>Clear filters</button>}
      </div>

      {found.length === 0 && (
        <div className="wrap py-[14vh]">
          <p className="t-h2 max-w-[18ch]">Nothing on the menu fits all of that.</p>
          <p className="t-lead mt-5 max-w-[44ch] text-sand">Remove a filter, or tell us when you book. The kitchen can change most plates if it knows a day ahead.</p>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.id} aria-label={g.name} className="wrap pt-[clamp(44px,5vw,90px)]">
          <div className="mb-[clamp(24px,2.6vw,44px)] flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
            <h2 className="t-h2">{g.name}</h2>
            <p className="max-w-[46ch] text-sand">{g.intro}</p>
          </div>
          {view === 'photo' ? (
            <div className="grid gap-y-[clamp(30px,3.4vw,60px)]">
              {rows(g.list).map((r, i) => (
                <div key={r.map((d) => d.id).join()} className={`grid grid-cols-1 gap-x-[clamp(16px,1.9vw,34px)] gap-y-9 sm:grid-cols-2 ${r.length === 3 ? 'lg:grid-cols-3' : i % 2 ? 'lg:grid-cols-[minmax(0,42fr)_minmax(0,58fr)]' : 'lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]'}`}>
                  {r.map((d) => <Card key={d.id} dish={d} onOpen={onOpen} row={r.length} />)}
                </div>
              ))}
            </div>
          ) : (
            <List list={g.list} onOpen={onOpen} />
          )}
        </section>
      ))}

      <p className="wrap t-small mt-[clamp(60px,7vw,110px)] max-w-[80ch] text-sand">
        Dishes are prepared in one kitchen, so traces of any allergen are possible. Aged cheeses are made with animal rennet; ask for a dish without them and we will leave them out. Truffle and lobster depend on the day’s delivery.
      </p>
      <DishDialog dish={open} list={found.length && open && found.includes(open) ? found : dishes} onChange={onOpen} onClose={onClose} />
    </div>
  )
}

function Card({ dish: d, onOpen, row }: { dish: Dish; onOpen: (d: Dish) => void; row: number }) {
  const reduced = useReducedMotion()
  return (
    <motion.article initial={{ opacity: 0, y: reduced ? 0 : 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -6% 0px' }} transition={{ duration: 0.9, ease }}>
      <button type="button" onClick={() => onOpen(d)} data-cursor="Open" className="group block w-full text-left">
        <span className={`relative block overflow-hidden ${row === 3 ? 'aspect-[4/5]' : 'aspect-[4/5] lg:aspect-auto lg:h-[clamp(480px,48vw,860px)]'}`}>
          <span className="block size-full transition-transform duration-[1300ms] ease-out-soft group-hover:scale-[1.055]">
            <Photo name={d.id} alt={`${d.name}: ${d.line}`} ratio="fill" className="size-full" sizes={row === 3 ? '(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 92vw' : '(min-width: 1024px) 54vw, (min-width: 640px) 46vw, 92vw'} />
          </span>
          <span className="absolute inset-x-0 bottom-0 hidden translate-y-full bg-ink/92 px-6 py-5 transition-transform duration-700 ease-out-soft group-hover:translate-y-0 group-focus-visible:translate-y-0 lg:block">
            <span className="block">{d.ingredients.join(', ')}</span>
            {d.pairing && <span className="t-small mt-1.5 block text-sand">With {d.pairing}</span>}
          </span>
        </span>
        <span className="mt-4 flex items-baseline justify-between gap-5">
          <span className="font-display text-[clamp(1.4rem,1.75vw,1.9rem)] leading-tight">{d.name}</span>
          <span className="num shrink-0 font-display text-[1.4rem]">{euro(d.price)}{d.priceNote && <span className="ml-1.5 font-sans text-[0.9rem] text-sand">{d.priceNote}</span>}</span>
        </span>
        <span className="mt-1 block max-w-[46ch] text-sand">{d.line}</span>
        <Meta d={d} />
      </button>
    </motion.article>
  )
}

function Meta({ d }: { d: Dish }) {
  return (
    <span className="t-small num mt-2 flex flex-wrap items-center gap-x-4 text-sand">
      <span>{d.portion}</span>
      {d.veg && d.category !== 'drinks' && <span className="flex items-center gap-1.5 text-[#a9c07f]"><Leaf /> Vegetarian</span>}
      {d.season && <span className="text-brass">{d.season}</span>}
    </span>
  )
}

/** Печатное меню: строка за строкой, снимок идёт за курсором по своей колонке и не закрывает текст. */
function List({ list, onOpen }: { list: Dish[]; onOpen: (d: Dish) => void }) {
  const [hover, setHover] = useState<Dish | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const on = isFinePointer()
  const wrap = useRef<HTMLDivElement>(null)
  const follow = (y: number) => {
    const slot = wrap.current?.querySelector('[data-slot]')?.getBoundingClientRect()
    if (!on || !box.current || !slot?.width) return
    gsap.set(box.current, { x: slot.left, width: slot.width })
    gsap.to(box.current, { y: Math.max(90, Math.min(y - 140, innerHeight - 320)), duration: 0.6, ease: 'power3.out', overwrite: 'auto' })
  }
  return (
    <div ref={wrap} onPointerMove={(e) => follow(e.clientY)} onPointerLeave={() => setHover(null)}>
      <ul>
        {list.map((d) => (
          <li key={d.id}>
            <button type="button" onClick={() => onOpen(d)} onPointerEnter={() => on && setHover(d)} data-cursor="Open" className="group grid w-full grid-cols-[1fr_auto] items-baseline gap-x-8 border-t border-cream/14 py-5 text-left transition-[padding] duration-500 ease-out-soft hover:pl-3 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_auto] lg:grid-cols-[minmax(0,5fr)_clamp(180px,16vw,230px)_minmax(0,6fr)_4.5rem]">
              <span className="font-display text-[clamp(1.35rem,2vw,2.1rem)] leading-tight">{d.name}</span>
              <span data-slot className="hidden lg:block" />
              <span className="max-md:order-3 max-md:col-span-2 max-md:mt-1"><span className="block text-sand">{d.line}</span><Meta d={d} /></span>
              <span className="num text-right font-display text-[1.5rem]">{euro(d.price)}</span>
            </button>
          </li>
        ))}
      </ul>
      {on && (
        <div ref={box} aria-hidden="true" className={`pointer-events-none fixed left-0 top-0 z-30 hidden overflow-hidden transition-[opacity,clip-path] duration-500 lg:block ${hover ? 'opacity-100 [clip-path:inset(0)]' : 'opacity-0 [clip-path:inset(50%_0)]'}`}>
          <div className="relative aspect-[4/5]">
            <AnimatePresence initial={false}>
              {hover && (
                <motion.div key={hover.id} className="absolute inset-0" initial={{ clipPath: 'inset(100% 0% 0% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ opacity: 0.99 }} transition={{ duration: 0.5, ease }}>
                  <Photo name={hover.id} alt="" ratio="fill" className="size-full" sizes="256px" eager />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  )
}
