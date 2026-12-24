export interface OnboardArea {
  id: string
  name: string
  image: string
  images: string[]
  line: string
  text: string
  details: { label: string; value: string }[]
  included: string
}

export const ONBOARD: OnboardArea[] = [
  {
    id: 'dining', name: 'Fine Dining', image: 'dining-window', images: ['dining-plate', 'dining-wine', 'dining-couple'],
    line: 'Three to six restaurants per ship, and no fixed seating in any of them.',
    text: 'The Long Room is the main dining room on every ship. Its menu changes daily and follows the coast outside: anchovies in Liguria, cod in Lofoten, poisson cru in Tahiti. The smaller restaurants take reservations from sixty days before you sail, and a third of the tables are kept for the same evening.',
    details: [{ label: 'Dinner', value: '18:00 to 21:30' }, { label: 'Dress', value: 'Smart casual, two formal evenings on voyages of ten nights or more' }, { label: 'Special diets', value: 'Tell us 30 days ahead' }],
    included: 'All restaurants except Ember on Aurelia (€35). Wine is charged by the glass or bottle.',
  },
  {
    id: 'suites', name: 'Ocean Suites', image: 'suite-royal-living', images: ['cabin-balcony-chairs', 'suite-royal-bedroom', 'bath-tub'],
    line: 'Eight out of ten cabins have a window or a balcony. On Solenne, all of them do.',
    text: 'Cabins are cleaned while you are at breakfast and again during dinner. Beds can be made up as one or two, the desks have European, British and American sockets, and the bathroom heating is controlled separately. If you travel with friends, ask for connecting cabins when you book.',
    details: [{ label: 'Sizes', value: '17 to 84 m²' }, { label: 'Room service', value: '06:00 to 23:00, all night in suites' }, { label: 'Check-in', value: 'Cabins ready from 14:00' }],
    included: 'Housekeeping twice a day, bathrobes, Wi-Fi for messages and mail.',
  },
  {
    id: 'spa', name: 'Wellness & Spa', image: 'spa-pool', images: ['sauna', 'spa-face', 'spa-bath'],
    line: 'Indoor pool, sauna with a sea window, and treatment rooms open until nine.',
    text: 'The spa is forward on the upper decks, above the bridge on Aurelia and Thalassa. The thermal area has a Finnish sauna, a steam room and heated stone beds facing the sea. On port days it is almost empty, and treatments cost a fifth less between ten and four.',
    details: [{ label: 'Open', value: '07:00 to 21:00' }, { label: 'Thermal area', value: '€29 a day, €120 for the voyage' }, { label: 'Massage', value: 'From €95 for 50 minutes' }],
    included: 'Indoor pool, changing rooms and towels. The thermal area is free for Premium and Royal Suites.',
  },
  {
    id: 'entertainment', name: 'Entertainment', image: 'theatre-hall', images: ['theatre-dance', 'theatre-stage', 'theatre-lights'],
    line: 'Theatre, live music and lectures. The programme is printed the evening before.',
    text: 'There is a performance every evening and two on sea days, from string quartets to contemporary dance. Speakers join for a week at a time and stay for questions afterwards. If you would rather have a drink and a view, the Observatory has a pianist from five o’clock.',
    details: [{ label: 'Theatre', value: '19:30 and 21:45' }, { label: 'Live music', value: 'From 17:00 to midnight' }, { label: 'Lectures', value: 'Sea days at 10:30 and 15:00' }],
    included: 'All performances, concerts, films and lectures.',
  },
  {
    id: 'sports', name: 'Sports & Fitness', image: 'gym-window', images: ['gym-room', 'deck-run', 'paddle'],
    line: 'A gym with a view, a promenade for running and kayaks at the stern.',
    text: 'The gym opens at six and is busiest around eight. The promenade deck is open all day for walking, with an hour reserved for runners before breakfast. On Solenne and Halcyon, kayaks and paddleboards go into the water whenever the ship is at anchor and the sea is flat.',
    details: [{ label: 'Gym', value: '06:00 to 22:00' }, { label: 'Runners’ hour', value: '06:30 to 07:30' }, { label: 'Personal training', value: '€60 an hour' }],
    included: 'Gym, group classes, sports court and water sports equipment.',
  },
  {
    id: 'family', name: 'Family Activities', image: 'family-pool', images: ['family-craft', 'family-float', 'puerto-plata'],
    line: 'Supervised clubs for three age groups on Aurelia and Thalassa.',
    text: 'The clubs are run by trained staff and are open on sea days and port days, so parents can go ashore for a morning. Children eat with the club or with you. Halcyon, Solenne and Borealis have no clubs, and we say so when you book with children on those ships.',
    details: [{ label: 'Age groups', value: '3 to 6, 7 to 11, 12 to 17' }, { label: 'Clubs', value: '09:00 to 12:30, 14:00 to 17:30, 19:00 to 22:30' }, { label: 'Babysitting', value: '€18 an hour from 19:00' }],
    included: 'Clubs, children’s menus and cots.',
  },
]
