import type { Cabin, CabinId } from './types.ts'

export const CABINS: Cabin[] = [
  {
    id: 'interior', name: 'Interior Cabin', image: 'cabin-interior', gallery: ['bath-gold', 'cabin-detail-linen'],
    line: 'No window, no draught, completely dark at night. The best value on board.',
    intro: 'Interior cabins are in the middle of the ship, where there is least movement. They have the same bed, bathroom and service as an ocean view cabin. If you plan to be in port or on deck all day, this is the sensible choice.',
    area: '17 m²', balcony: null, guests: '1 to 3', beds: 'Queen bed or two singles, one fold-down berth',
    amenities: ['Rain shower', 'Hairdryer', 'Minibar', 'Safe', 'Desk with USB-C and EU, UK and US sockets', '43-inch television'],
    included: ['Daily housekeeping', 'Room service from 06:00 to 23:00', 'Bathrobes on request'],
    factor: 1, suits: 'Solo travellers, light sleepers and anyone who would rather spend the money ashore.',
  },
  {
    id: 'ocean-view', name: 'Ocean View Cabin', image: 'cabin-ocean', gallery: ['cabin-ship-window', 'bath-marble', 'porthole'],
    line: 'A large fixed window and a wide bed facing the light.',
    intro: 'The window does not open, but it is nearly two metres wide, and the bed is placed so you can see the horizon without getting up. Most of these cabins are on the lower decks forward, close to the waterline and very quiet.',
    area: '20 m²', balcony: null, guests: '1 to 3', beds: 'Queen bed or two singles, one sofa bed',
    amenities: ['Picture window with blackout curtain', 'Rain shower', 'Sofa', 'Minibar', 'Safe', 'Espresso machine', '43-inch television'],
    included: ['Daily housekeeping', 'Room service from 06:00 to 23:00', 'Bathrobes and slippers'],
    factor: 1.24, suits: 'Northern routes, where a balcony gets less use.',
  },
  {
    id: 'balcony', name: 'Balcony Suite', image: 'cabin-balcony', gallery: ['cabin-balcony-chairs', 'bath-grey', 'cabin-breakfast'],
    line: 'Sliding glass doors, two chairs outside and the sea below.',
    intro: 'Almost six out of ten cabins in the fleet are balcony suites. The balcony is deep enough for breakfast at a table, and the doors can stay open at night because the air conditioning switches itself off.',
    area: '26 m²', balcony: '6 m²', guests: '1 to 4', beds: 'King bed or two singles, one sofa bed, one fold-down berth',
    amenities: ['Private balcony with table and two chairs', 'Rain shower or bath', 'Sofa', 'Espresso machine', 'Minibar, refilled daily', 'Safe', '50-inch television'],
    included: ['Breakfast on the balcony', 'Daily housekeeping, twice', '24-hour room service', 'Bathrobes and slippers'],
    factor: 1.62, suits: 'Warm routes, sea days and scenic sailing.',
  },
  {
    id: 'premium', name: 'Premium Suite', image: 'cabin-premium', gallery: ['suite-loft', 'bath-tub', 'cabin-premium-2'],
    line: 'A separate sitting area, a bath and a balcony twice the usual length.',
    intro: 'Premium suites are on the upper decks amidships. The sitting area can be closed off with a curtain, which is useful if one of you gets up early. The suite host looks after eight suites and can book restaurants, the spa and shore trips for you.',
    area: '42 m²', balcony: '12 m²', guests: '1 to 4', beds: 'King bed, one double sofa bed',
    amenities: ['Balcony with dining table and two loungers', 'Bath and separate shower', 'Dressing area', 'Espresso machine', 'Minibar and spirits', 'Sound system', '55-inch television'],
    included: ['Priority boarding', 'Suite host', 'Laundry, one bag every two days', 'Access to the thermal area of the spa', 'All restaurants without supplement'],
    factor: 2.45, suits: 'Longer voyages and families of four.',
  },
  {
    id: 'royal', name: 'Royal Suite', image: 'suite-royal-living', gallery: ['suite-royal-bedroom', 'bath-wood', 'dining-window'],
    line: 'Two rooms at the stern, with the wake below and a whirlpool by the window.',
    intro: 'There are thirty-six Royal Suites in the fleet and none on Borealis. Each has a living room, a separate bedroom and a balcony across the stern or the corner of the ship. Dinner can be served in the suite from any restaurant menu.',
    area: '84 m²', balcony: '28 m²', guests: '1 to 5', beds: 'King bed, one double sofa bed, one single',
    amenities: ['Living room with dining table for six', 'Bedroom with whirlpool bath', 'Second bathroom', 'Balcony with loungers and dining table', 'Pantry with espresso machine and wine fridge', 'Two 65-inch televisions'],
    included: ['Private transfer to and from the ship', 'Suite host', 'Laundry and pressing', 'Unlimited thermal area of the spa', 'All restaurants without supplement', 'Drinks package', 'Fast Wi-Fi'],
    factor: 5.1, suits: 'Anniversaries, larger families and guests who prefer to stay in.',
  },
]

export const cabin = (id: CabinId | string): Cabin | undefined => CABINS.find((c) => c.id === id)
export const CABIN_ORDER: CabinId[] = ['interior', 'ocean-view', 'balcony', 'premium', 'royal']
