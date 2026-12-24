import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Arrow } from './Arrow'
import { Picture } from './Picture'
import { cx } from '@/lib/format'
import { image, preload } from '@/lib/images'
import { lockScroll } from '@/lib/motion'
import { t } from '@/lib/lang'

const EASE = [0.76, 0, 0.24, 1] as const
const swap = {
  in: (d: number) => ({ clipPath: d > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)', zIndex: 2 }),
  on: { clipPath: 'inset(0% 0% 0% 0%)', zIndex: 2 },
  out: (d: number) => ({ x: d > 0 ? '-16%' : '16%', zIndex: 1 }),
}

/** Large photograph with thumbnails. The new picture is drawn over the old one like a curtain. */
export function Gallery({ names, className, ratio = 'aspect-[3/2]', label }: { names: string[]; className?: string; ratio?: string; label: string }) {
  const [[index, dir], set] = useState<[number, number]>([0, 1])
  const [open, setOpen] = useState(false)
  const go = (i: number) => set(([now]) => [(i + names.length) % names.length, i > now ? 1 : -1])
  const name = names[index]!
  return (
    <div className={className} role="group" aria-label={label}>
      <div className={cx('relative overflow-hidden', ratio)}>
        <AnimatePresence initial={false} custom={dir}>
          <motion.div key={name} custom={dir} variants={swap} initial="in" animate="on" exit="out" transition={{ duration: 0.95, ease: EASE }} className="absolute inset-0 overflow-hidden">
            <motion.div className="h-full w-full" initial={{ scale: 1.14 }} animate={{ scale: 1 }} transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}><Picture name={name} sizes="(min-width: 64rem) 70vw, 100vw" /></motion.div>
          </motion.div>
        </AnimatePresence>
        <button type="button" className="absolute inset-0 z-10" onClick={() => setOpen(true)} aria-label={t('Open the photograph in full size', 'Открыть фотографию на весь экран')} data-cursor={t('Enlarge', 'Увеличить')} />
      </div>
      <div className="mt-3 flex items-center justify-between gap-4">
        <ul className="no-bar flex gap-2 overflow-x-auto sm:gap-3">
          {names.map((n, i) => (
            <li key={n} className="shrink-0"><button type="button" onClick={() => go(i)} onPointerEnter={() => preload(n, '70vw')} aria-label={t(`Photograph ${i + 1}: ${image(n).alt}`, `Фотография ${i + 1}: ${image(n).alt}`)} aria-current={i === index} className="group block h-14 w-20 overflow-hidden sm:h-20 sm:w-30"><Picture name={n} sizes="120px" alt="" className={cx('transition-opacity duration-500', i === index ? 'opacity-100' : 'opacity-55 group-hover:opacity-100')} /></button></li>
          ))}
        </ul>
        <div className="flex shrink-0 gap-2"><button type="button" onClick={() => set([(index - 1 + names.length) % names.length, -1])} className="grid h-12 w-12 place-items-center border border-current/30 transition-colors hover:border-current" aria-label={t('Previous photograph', 'Предыдущая фотография')}><Arrow className="rotate-180" /></button><button type="button" onClick={() => set([(index + 1) % names.length, 1])} className="grid h-12 w-12 place-items-center border border-current/30 transition-colors hover:border-current" aria-label={t('Next photograph', 'Следующая фотография')}><Arrow /></button></div>
      </div>
      <AnimatePresence>{open && <Lightbox names={names} start={index} onClose={() => setOpen(false)} />}</AnimatePresence>
    </div>
  )
}

/** Full-screen view. Arrow keys change the photograph, Escape closes. */
export function Lightbox({ names, start, onClose }: { names: string[]; start: number; onClose: () => void }) {
  const [[index, dir], set] = useState<[number, number]>([start, 1])
  const close = useRef<HTMLButtonElement>(null)
  const step = (d: number) => set(([i]) => [(i + d + names.length) % names.length, d])
  useEffect(() => lockScroll(), [])
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    close.current?.focus()
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'Tab') { const all = [...document.querySelectorAll<HTMLElement>('[data-lightbox] button')]; const i = all.indexOf(document.activeElement as HTMLElement); e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus() } }
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); before?.focus({ preventScroll: true }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const name = names[index]!
  return (
    <motion.div data-lightbox role="dialog" aria-modal="true" aria-label={t('Photographs', 'Фотографии')} className="on-dark fixed inset-0 z-[90] flex flex-col bg-night text-warm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      <div className="flex items-center justify-between px-5 py-4"><p className="num text-[0.9375rem] text-silver">{index + 1}{t(' of ', ' из ')}{names.length}</p><button ref={close} type="button" onClick={onClose} className="px-3 py-2 text-[0.9375rem] font-semibold">{t('Close', 'Закрыть')}</button></div>
      <motion.div className="relative mx-5 grow overflow-hidden" drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.08} onDragEnd={(_, i) => Math.abs(i.offset.x) > 60 && step(i.offset.x < 0 ? 1 : -1)}>
        <AnimatePresence initial={false} custom={dir}><motion.div key={name} custom={dir} variants={swap} initial="in" animate="on" exit="out" transition={{ duration: 0.8, ease: EASE }} className="absolute inset-0"><Picture name={name} sizes="100vw" className="!bg-transparent" imgClassName="!object-contain" /></motion.div></AnimatePresence>
      </motion.div>
      <div className="flex items-center justify-between gap-6 px-5 py-5"><p className="text-[0.9375rem] text-silver">{image(name).alt}</p><div className="flex gap-2"><button type="button" onClick={() => step(-1)} className="grid h-12 w-12 place-items-center border border-warm/35 hover:border-warm" aria-label={t('Previous photograph', 'Предыдущая фотография')}><Arrow className="rotate-180" /></button><button type="button" onClick={() => step(1)} className="grid h-12 w-12 place-items-center border border-warm/35 hover:border-warm" aria-label={t('Next photograph', 'Следующая фотография')}><Arrow /></button></div></div>
    </motion.div>
  )
}
