/** Все данные ресторана в одном месте: меняются здесь, обновляются на всём сайте. */
export const site = {
  name: 'VÉRONA',
  city: 'Munich',
  street: 'Lindenhofgasse 9',
  postcode: '80539',
  district: 'Lehel',
  phone: '+49 89 99998 214', // номер из диапазона, выделенного в Германии для вымышленных контактов
  phoneHref: 'tel:+498999998214',
  email: 'table@verona-restaurant.example',
  instagram: { label: 'Instagram', url: 'https://www.instagram.com/' },
  tiktok: { label: 'TikTok', url: 'https://www.tiktok.com/' },
  coords: { lat: 48.1402, lon: 11.5905 },
} as const

export type Service = { name: 'Lunch' | 'Dinner'; from: string; lastSeating: string; closes: string }

/** Ключ: день недели, как в Date.getDay(). Пустой массив: закрыто. */
export const hours: Record<number, Service[]> = {
  0: [],
  1: [],
  2: [{ name: 'Dinner', from: '18:00', lastSeating: '21:30', closes: '23:30' }],
  3: [{ name: 'Dinner', from: '18:00', lastSeating: '21:30', closes: '23:30' }],
  4: [{ name: 'Dinner', from: '18:00', lastSeating: '21:30', closes: '23:30' }],
  5: [
    { name: 'Lunch', from: '12:00', lastSeating: '13:30', closes: '15:00' },
    { name: 'Dinner', from: '18:00', lastSeating: '22:00', closes: '00:30' },
  ],
  6: [
    { name: 'Lunch', from: '12:00', lastSeating: '13:30', closes: '15:00' },
    { name: 'Dinner', from: '18:00', lastSeating: '22:00', closes: '00:30' },
  ],
}

/** Дни в году, когда ресторан закрыт (месяц-день). */
export const closedDates = ['12-24', '12-25', '12-26', '01-01']

/** Зал: используется в форме и в текстах. */
export const room = { seats: 52, counter: 9, maxOnline: 8, bookAheadDays: 90 }

export const hoursTable = [
  { days: 'Tuesday to Thursday', time: '18:00 – 23:30' },
  { days: 'Friday and Saturday', time: '12:00 – 15:00, 18:00 – 00:30' },
  { days: 'Sunday and Monday', time: 'Closed' },
]

/** Адрес, на который уходит заявка. Пока он пуст, сайт работает в честном демо-режиме. */
export const reservationEndpoint: string = import.meta.env.VITE_RESERVATION_ENDPOINT ?? ''
