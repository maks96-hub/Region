import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { Button, Split } from '../components/ui'
import { contact } from '../data/site'
import { keepDraft } from '../lib/hot'
import { reveal } from '../lib/scroll'

const ease = [0.22, 1, 0.36, 1] as const
const modes = ['Ocean', 'Air', 'Road', 'Rail', 'Not sure yet'] as const
const empty = { name: '', company: '', email: '', phone: '', origin: '', destination: '', mode: '', cargo: '', volume: '', unit: 'm³' }
type Data = typeof empty
type Errors = Partial<Record<keyof Data, string>>

function check(d: Data): Errors {
  const e: Errors = {}
  if (d.name.trim().length < 2) e.name = 'Enter your full name.'
  if (!d.company.trim()) e.company = 'Enter your company name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) e.email = 'Enter an email address such as name@company.com.'
  if (d.phone.replace(/\D/g, '').length < 7) e.phone = 'Enter a phone number with the country code.'
  if (!d.origin.trim()) e.origin = 'Enter the pick-up city or port.'
  if (!d.destination.trim()) e.destination = 'Enter the delivery city or port.'
  else if (d.origin.trim().toLowerCase() === d.destination.trim().toLowerCase()) e.destination = 'Origin and destination are the same.'
  if (!d.mode) e.mode = 'Choose a transportation type.'
  if (d.cargo.trim().length < 5) e.cargo = 'Describe the goods in a few words.'
  if (!(Number(d.volume.replace(',', '.')) > 0)) e.volume = 'Enter a number above zero.'
  return e
}

export function Contact() {
  const { pathname } = useLocation()
  const preset = ({ ocean: 'Ocean', air: 'Air', road: 'Road', rail: 'Rail' } as Record<string, string>)[pathname.split('/').pop() ?? ''] ?? ''
  const [d, setD] = useState<Data>({ ...empty, mode: preset })
  const [errors, setErrors] = useState<Errors>({})
  const [tried, setTried] = useState(false)
  const [state, setState] = useState<'edit' | 'send' | 'done'>('edit')
  const [ref, setRef] = useState('')
  const form = useRef<HTMLFormElement>(null)
  const done = useRef<HTMLHeadingElement>(null)
  const id = useId()

  const latest = useRef(d)
  latest.current = d
  useEffect(() => keepDraft(() => latest.current, setD), [])

  const set = (k: keyof Data, v: string) => {
    const next = { ...d, [k]: v }
    setD(next)
    if (tried) setErrors(check(next))
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    const found = check(d)
    setErrors(found)
    const first = (Object.keys(empty) as (keyof Data)[]).find((k) => found[k])
    if (first) { form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return }
    setState('send')
    window.setTimeout(() => { setRef(`Q-${String(Date.now()).slice(-6)}`); setState('done'); window.setTimeout(() => { done.current?.focus({ preventScroll: true }); reveal(done.current?.parentElement ?? null) }, 60) }, 1100)
  }
  const field = (k: keyof Data, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, after?: ReactNode) => (
    <div className={`field f-${k} ${errors[k] ? 'is-bad' : ''}`}>
      <label htmlFor={`${id}${k}`}>{label}</label>
      <div className="field__box">
        <input id={`${id}${k}`} name={k} value={d[k]} onChange={(e) => set(k, e.target.value)} onBlur={() => tried && setErrors(check(d))} aria-invalid={!!errors[k]} aria-describedby={`${id}${k}e`} required {...extra} />
        {after}<span className="field__bar" />
      </div>
      <p className="field__error" id={`${id}${k}e`}>{errors[k]}</p>
    </div>
  )
  const lane = d.origin.trim() || d.destination.trim()

  return (
    <section id="contact" className="contact" data-tone="dark" aria-labelledby="contact-h">
      <div className="wrap grid">
        <div className="contact__side">
          <Split as="h2" id="contact-h" className="t-h1">Let’s Move Your Business Forward.</Split>
          <p className="t-lead">Tell us what moves, from where and by when. A freight specialist replies within one working day with a route, a price and a fallback.</p>
          <dl>
            <div><dt>Email</dt><dd>{contact.email}</dd></div>
            <div><dt>Phone</dt><dd className="num">{contact.phone}</dd></div>
            <div><dt>Head office</dt><dd>{contact.office.join(', ')}</dd></div>
          </dl>
        </div>
        <div className="contact__form">
          <AnimatePresence mode="wait" initial={false}>
            {state === 'done' ? (
              <motion.div key="done" className="sent" initial={{ clipPath: 'inset(0% 0% 100% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease }}>
                <svg viewBox="0 0 400 60" className="sent__route" fill="none" aria-hidden="true">
                  <circle cx="8" cy="46" r="5" fill="currentColor" /><circle cx="392" cy="46" r="5" fill="currentColor" />
                  <motion.path d="M8 46C120-8 280-8 392 46" stroke="currentColor" strokeWidth="1.6" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35, duration: 1.2, ease }} />
                </svg>
                <h3 ref={done} tabIndex={-1} className="t-h2">Your request is ready, {d.name.trim().split(' ')[0]}.</h3>
                <p className="t-lead">{d.origin.trim()} to {d.destination.trim()}, {d.mode === 'Not sure yet' ? 'mode to be advised' : `${d.mode.toLowerCase()} freight`}, {d.volume} {d.unit}. Reference <span className="num">{ref}</span>.</p>
                <p className="sent__demo">This is a demonstration site. Nothing was sent or stored.</p>
                <Button variant="light" onClick={() => { setD(empty); setErrors({}); setTried(false); setState('edit') }}>Start another request</Button>
              </motion.div>
            ) : (
              <motion.form key="form" ref={form} onSubmit={submit} noValidate exit={{ opacity: 0, transition: { duration: 0.2 } }} aria-label="Shipment quotation request">
                {field('name', 'Full name', { autoComplete: 'name' })}
                {field('company', 'Company name', { autoComplete: 'organization' })}
                {field('email', 'Email address', { type: 'email', autoComplete: 'email', inputMode: 'email' })}
                {field('phone', 'Phone number', { type: 'tel', autoComplete: 'tel', inputMode: 'tel' })}
                {field('origin', 'Origin', { placeholder: 'City or port' })}
                {field('destination', 'Destination', { placeholder: 'City or port' })}
                <div className={`contact__lane ${lane ? 'is-on' : ''}`} aria-hidden="true"><span>{d.origin.trim() || 'Origin'}</span><i /><span>{d.destination.trim() || 'Destination'}</span></div>
                <fieldset className={`field f-mode ${errors.mode ? 'is-bad' : ''}`} style={{ border: 0, padding: 0, minWidth: 0 }} aria-describedby={`${id}modee`}>
                  <legend>Transportation type</legend>
                  <div className="seg">
                    {modes.map((m) => <label key={m} className={d.mode === m ? 'is-on' : ''}><input type="radio" name="mode" value={m} checked={d.mode === m} onChange={() => set('mode', m)} />{m}</label>)}
                  </div>
                  <p className="field__error" id={`${id}modee`}>{errors.mode}</p>
                </fieldset>
                <div className={`field f-cargo ${errors.cargo ? 'is-bad' : ''}`}>
                  <label htmlFor={`${id}cargo`}>Cargo description</label>
                  <div className="field__box">
                    <textarea id={`${id}cargo`} name="cargo" rows={3} value={d.cargo} onChange={(e) => set('cargo', e.target.value)} placeholder="Goods, packaging, temperature or hazard class" aria-invalid={!!errors.cargo} aria-describedby={`${id}cargoe`} required />
                    <span className="field__bar" />
                  </div>
                  <p className="field__error" id={`${id}cargoe`}>{errors.cargo}</p>
                </div>
                {field('volume', 'Estimated shipment volume', { inputMode: 'decimal', placeholder: '0' },
                  <select className="unit" aria-label="Unit" value={d.unit} onChange={(e) => set('unit', e.target.value)}>{['m³', 'tonnes', 'pallets', '20′ containers', '40′ containers'].map((u) => <option key={u}>{u}</option>)}</select>)}
                <div className="contact__send">
                  <Button type="submit" disabled={state === 'send'}>{state === 'send' ? 'Preparing your request' : 'Request a Shipment Quote'}</Button>
                  <p className="t-small" role="status">{tried && Object.keys(errors).length > 0 ? `${Object.keys(errors).length} ${Object.keys(errors).length === 1 ? 'field needs' : 'fields need'} attention.` : 'Demo form. Nothing leaves your browser.'}</p>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
