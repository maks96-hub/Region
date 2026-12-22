import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { bySlug } from '../data/catalog'
import { fabrics } from '../data/fabrics'
import { hasWebGL, openItem, reduced, useInView } from '../lib/motion'
import type { FabricHandle } from '../three/FabricScene'

const FabricScene = lazy(() => import('../three/FabricScene'))

export function FabricLab() {
  const [n, setN] = useState(0)
  const [touched, setTouched] = useState(false)
  const [ref, view] = useInView<HTMLElement>('120px')
  const calm = useMemo(reduced, [])
  const webgl = useMemo(hasWebGL, [])
  const handle = useRef<FabricHandle | null>(null)
  const f = fabrics[n]
  const item = bySlug(f.item)!

  return (
    <section className="fabric" id="fabric" ref={ref} style={{ '--stage': f.stage, '--cloth': f.color } as React.CSSProperties}>
      <div className="fabric__view">
        {webgl && view.ever && (
          <Suspense fallback={null}>
            <FabricScene fabric={f} active={view.now} calm={calm} handle={handle} onTouch={() => setTouched(true)} />
          </Suspense>
        )}
      </div>
      <div className="wrap fabric__in">
        <div className="fabric__foot">
          <div className="fabric__pick">
            <h2>Потяните ткань</h2>
            <div className="fabric__row">
              <div className="seg seg--dark" role="group" aria-label="Ткань">
                {fabrics.map((x, i) => (
                  <button key={x.id} type="button" aria-pressed={i === n} onClick={() => setN(i)}>{x.name}</button>
                ))}
              </div>
              <button className="btn btn--dark" type="button" onClick={() => { handle.current?.gust(); setTouched(true) }}>
                <Icon name="wind" size={20} /> Подуть
              </button>
            </div>
          </div>
          <div className="fabric__note" aria-live="polite">
            <p className="fabric__w">{f.weight}</p>
            <p>{f.text}</p>
            <button className="link" type="button" onClick={() => openItem(item.slug)}>
              {item.name}<Icon name="chevron" size={16} />
            </button>
          </div>
        </div>
      </div>
      <span className="fabric__hand" data-off={touched} aria-hidden />
    </section>
  )
}
