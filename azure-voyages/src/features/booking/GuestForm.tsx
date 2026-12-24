import type { Guest } from '@/services/booking'
import { t } from '@/lib/lang'

export type Errors = Record<string, string>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validate(guests: Guest[], contact: { email: string; phone: string }, departs: string): Errors {
  const e: Errors = {}
  guests.forEach((g, i) => {
    if (!g.firstName.trim()) e[`g${i}-first`] = t('Enter the first name as in the passport.', 'Введите имя, как в загранпаспорте.')
    if (!g.lastName.trim()) e[`g${i}-last`] = t('Enter the family name as in the passport.', 'Введите фамилию, как в загранпаспорте.')
    if (!g.born) e[`g${i}-born`] = t('Enter the date of birth.', 'Введите дату рождения.')
    else if (g.born >= new Date().toISOString().slice(0, 10)) e[`g${i}-born`] = t('The date of birth must be in the past.', 'Дата рождения должна быть в прошлом.')
    else if (i === 0 && Number(departs.slice(0, 4)) - Number(g.born.slice(0, 4)) - (departs.slice(5) < g.born.slice(5) ? 1 : 0) < 18) e[`g${i}-born`] = t('The first guest must be at least 18 on the day of departure.', 'Первому гостю в день отправления должно быть не меньше 18 лет.')
  })
  if (!EMAIL.test(contact.email.trim())) e.email = t('Enter an email address such as name@example.com.', 'Введите адрес почты, например name@example.com.')
  if (contact.phone.replace(/\D/g, '').length < 7) e.phone = t('Enter a phone number with the country code.', 'Введите номер телефона с кодом страны.')
  return e
}

export function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: (p: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => React.ReactNode }) {
  const note = error ?? hint
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} className={`mt-1.5 text-[0.875rem] ${error ? 'text-[#96311f]' : 'text-muted'}`}>{note}</p>}
    </div>
  )
}

export function GuestForm({ guests, contact, notes, errors, onGuests, onContact, onNotes }: {
  guests: Guest[]; contact: { email: string; phone: string }; notes: string; errors: Errors
  onGuests: (g: Guest[]) => void; onContact: (c: { email: string; phone: string }) => void; onNotes: (n: string) => void
}) {
  const set = (i: number, patch: Partial<Guest>) => onGuests(guests.map((g, n) => (n === i ? { ...g, ...patch } : g)))
  return (
    <div className="grid gap-10">
      {guests.map((g, i) => (
        <fieldset key={i}>
          <legend className="t-4 mb-4">{t('Guest ', 'Гость ')}{i + 1}{i === 0 ? t(', contact person', ', контактное лицо') : ''}</legend>
          <div className="grid items-start gap-5 sm:grid-cols-3">
            <Field id={`g${i}-first`} label={t('First name', 'Имя')} error={errors[`g${i}-first`]}>{(p) => <input {...p} className="field" autoComplete={i === 0 ? 'given-name' : 'off'} value={g.firstName} onChange={(e) => set(i, { firstName: e.target.value })} />}</Field>
            <Field id={`g${i}-last`} label={t('Family name', 'Фамилия')} error={errors[`g${i}-last`]}>{(p) => <input {...p} className="field" autoComplete={i === 0 ? 'family-name' : 'off'} value={g.lastName} onChange={(e) => set(i, { lastName: e.target.value })} />}</Field>
            <Field id={`g${i}-born`} label={t('Date of birth', 'Дата рождения')} error={errors[`g${i}-born`]}>{(p) => <input {...p} type="date" className="field" autoComplete={i === 0 ? 'bday' : 'off'} max={new Date().toISOString().slice(0, 10)} min="1915-01-01" value={g.born} onChange={(e) => set(i, { born: e.target.value })} />}</Field>
          </div>
        </fieldset>
      ))}
      <fieldset>
        <legend className="t-4 mb-4">{t('Contact details', 'Как с вами связаться')}</legend>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <Field id="email" label={t('Email', 'Почта')} error={errors.email} hint={t('In this demonstration nothing is sent.', 'Это демонстрация, мы ничего не отправляем.')}>{(p) => <input {...p} type="email" inputMode="email" autoComplete="email" className="field" value={contact.email} onChange={(e) => onContact({ ...contact, email: e.target.value })} />}</Field>
          <Field id="phone" label={t('Phone', 'Телефон')} error={errors.phone}>{(p) => <input {...p} type="tel" autoComplete="tel" className="field" value={contact.phone} onChange={(e) => onContact({ ...contact, phone: e.target.value })} />}</Field>
          <div className="sm:col-span-2"><Field id="notes" label={t('Requests (optional)', 'Пожелания (необязательно)')} hint={t('For example a cot, a diet or a cabin close to the lifts.', 'Например, детская кроватка, диета или каюта рядом с лифтом.')}>{(p) => <textarea {...p} rows={3} className="field" value={notes} onChange={(e) => onNotes(e.target.value)} />}</Field></div>
        </div>
      </fieldset>
    </div>
  )
}
