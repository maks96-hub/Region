import { setGraphics, useGraphics, type Graphics } from '@/lib/graphics'
import { cx } from '@/lib/format'

const OPTIONS: [Graphics, string][] = [['full', 'Full'], ['light', 'Light'], ['still', 'Photos']]

/** Lets the visitor choose how much work the 3D scenes give to the device. */
export function GraphicsChoice({ className }: { className?: string }) {
  const now = useGraphics()
  return (
    <fieldset className={cx('flex items-center gap-3 text-[0.875rem]', className)}>
      <legend className="float-left mr-3 text-current">3D graphics</legend>
      <div className="flex rounded-[2px] border border-current/35">
        {OPTIONS.map(([id, label]) => (
          <label key={id} className={cx('relative cursor-pointer px-3 py-1.5 transition-colors duration-300 has-focus-visible:outline-2 has-focus-visible:outline-champagne', now === id ? 'bg-champagne text-night' : 'hover:text-champagne')}>
            <input type="radio" name="graphics" className="sr" checked={now === id} onChange={() => setGraphics(id)} />{label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
