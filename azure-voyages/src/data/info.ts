export const CONTACT = {
  phone: '+44 20 7946 0142',
  phoneHref: 'tel:+442079460142',
  email: 'voyages@azurevoyages.example',
  groups: 'groups@azurevoyages.example',
  press: 'press@azurevoyages.example',
  hours: 'Monday to Friday 09:00 to 18:00, Saturday 10:00 to 16:00 (London time)',
  office: 'Azure Voyages, Shad Thames, London',
  emergency: '+44 20 7946 0911',
}

export interface FaqGroup { title: string; items: { q: string; a: string }[] }

export const FAQ: FaqGroup[] = [
  {
    title: 'Before you book',
    items: [
      { q: 'What does the fare include?', a: 'Your cabin, all meals in the included restaurants, tea, coffee and water, entertainment, the gym, the indoor pool, children’s clubs, port charges and taxes. Service charges are included and we do not add gratuities to your bill.' },
      { q: 'What costs extra?', a: 'Alcoholic drinks, shore trips, spa treatments, fast Wi-Fi, travel insurance and flights. Suites include some of these, which is listed on each cabin page.' },
      { q: 'Are prices per person or per cabin?', a: 'Per person, based on two people sharing. If you travel alone, the single supplement is between 25% and 70% depending on the cabin and the date. The booking summary shows the exact amount.' },
      { q: 'Can I hold a cabin before paying?', a: 'Yes, for 72 hours and without a deposit. After that the cabin is released automatically.' },
      { q: 'Which cabin has the least movement?', a: 'Lower decks in the middle of the ship. If you are sensitive to motion, choose an interior or ocean view cabin amidships and avoid the bow.' },
    ],
  },
  {
    title: 'Payment and changes',
    items: [
      { q: 'How much is the deposit?', a: '20% of the fare. The balance is due 90 days before departure. For bookings made later than that, the full amount is due at once.' },
      { q: 'Can I change my booking?', a: 'You can change the date, route or cabin free of charge up to 90 days before departure. You pay the difference if the new fare is higher, and we refund it if it is lower.' },
      { q: 'What happens if I cancel?', a: 'You lose the deposit if you cancel more than 90 days before departure. After that the charge rises in steps. The full table is in our booking conditions.' },
      { q: 'What if you cancel a voyage?', a: 'You choose between a full refund within 14 days and another voyage of the same value.' },
    ],
  },
  {
    title: 'Documents and health',
    items: [
      { q: 'Do I need a passport?', a: 'Yes. It must be valid for six months after the end of the voyage. For routes inside the EU, a national identity card is enough for EU citizens.' },
      { q: 'Do I need a visa?', a: 'That depends on your nationality and the route. Each voyage page mentions the ports where visas are common. We can advise you, but obtaining the visa is your responsibility.' },
      { q: 'Is there a doctor on board?', a: 'Every ship has a medical centre with at least one doctor and two nurses, on call at all hours. Treatment is charged, so travel insurance with medical cover is required.' },
      { q: 'Can I travel while pregnant?', a: 'Up to the 23rd week at the end of the voyage. After the 12th week, please bring a letter from your doctor.' },
    ],
  },
  {
    title: 'On board',
    items: [
      { q: 'What should I wear in the evening?', a: 'Smart casual on most evenings. Voyages of ten nights or more have two formal evenings, and there is always a restaurant where you can skip them.' },
      { q: 'Is there Wi-Fi?', a: 'Messaging and mail are included. Fast Wi-Fi for video calls and streaming costs €14 a day per device. In deep fjords and mid-ocean the connection can be slow.' },
      { q: 'Can I smoke?', a: 'Only in the marked areas on the open deck. Balconies and cabins are non-smoking, including e-cigarettes.' },
      { q: 'Are the ships accessible?', a: 'Each ship has step-free routes to all public decks and between 8 and 28 accessible cabins. Tender ports are not possible with a powered wheelchair. Please call us before booking so that we can check the route together.' },
      { q: 'Can I bring my dog?', a: 'Only registered assistance dogs, and only on routes where every port allows them ashore.' },
    ],
  },
]

export const CONDITIONS: { id: string; title: string; paragraphs: string[]; table?: { head: string[]; rows: string[][] } }[] = [
  { id: 'booking', title: 'Making a booking', paragraphs: ['A booking is confirmed when we have received the deposit and sent you a confirmation with a reference number. The person who makes the booking must be at least 18 and is responsible for the details of everyone in the party.', 'Names must match the passport or identity card. We correct spelling mistakes free of charge up to 14 days before departure.'] },
  { id: 'payment', title: 'Prices and payment', paragraphs: ['Prices are in euros, per person, for two people sharing a cabin. They include port charges, taxes and service charges.', 'The deposit is 20% of the fare. The balance is due 90 days before departure. If it has not arrived seven days after the reminder, we may cancel the booking and apply the charges below.', 'After confirmation the fare does not change, except when a government introduces a new passenger tax.'] },
  { id: 'cancellation', title: 'If you cancel', paragraphs: ['Please cancel in writing. The date on which we receive your message counts.'], table: { head: ['Days before departure', 'Charge'], rows: [['More than 90', 'Deposit (20%)'], ['89 to 60', '40% of the fare'], ['59 to 30', '60% of the fare'], ['29 to 15', '80% of the fare'], ['14 or fewer, or no-show', '100% of the fare']] } },
  { id: 'changes', title: 'If you change your booking', paragraphs: ['Changes of date, route or cabin are free up to 90 days before departure and depend on availability. Later changes cost €75 per person.', 'You can transfer your place to another person up to 14 days before departure for €50.'] },
  { id: 'our-changes', title: 'If we change or cancel', paragraphs: ['The captain may change the route, the order of ports or the time in port for reasons of weather, safety or port congestion. If a port is left out, we refund its port charges to your on-board account.', 'If we cancel a voyage or change the departure date by more than 24 hours, you may choose a full refund within 14 days or another voyage of the same value.'] },
  { id: 'documents', title: 'Travel documents and insurance', paragraphs: ['You are responsible for passports, visas and vaccinations. We cannot refund the fare if a port authority refuses entry.', 'Travel insurance with medical cover of at least €1,000,000 per person is required on all routes.'] },
  { id: 'conduct', title: 'On board', paragraphs: ['Smoking is allowed only in marked areas on the open deck. Drones, candles and cooking equipment cannot be brought on board.', 'The captain may refuse boarding to anyone who puts other guests or crew at risk. In that case the fare is not refunded.'] },
  { id: 'data', title: 'Your data', paragraphs: ['We use your details to manage the booking and pass them on only where port and border authorities require it. This website is a demonstration. Details entered in the booking form stay in your browser and are not sent anywhere.'] },
]
