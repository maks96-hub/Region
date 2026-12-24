import type { Destination, DestinationId } from './types.ts'

export const DESTINATIONS: Destination[] = [
  {
    id: 'mediterranean', name: 'Mediterranean', image: 'positano', gallery: ['valletta', 'dubrovnik', 'naples'],
    line: 'Barcelona, Rome, Sicily, Malta and the Adriatic, with a port on most days.',
    intro: 'Our Mediterranean season runs from April to October on two ships. Aurelia sails round trips from Barcelona along the French and Italian coasts. Thalassa leaves from Trieste for Dalmatia, Corfu and Malta. The distances between ports are short, so most days start with breakfast already alongside.',
    season: 'April to October', weather: '17 °C in April, 30 °C in August',
    facts: [{ label: 'Departure ports', value: 'Barcelona, Trieste' }, { label: 'Ships', value: 'Aurelia, Thalassa' }],
    notes: [
      { title: 'When to go', text: 'May, June and the second half of September are the easiest months for walking in cities. In July and August, start early and swim in the afternoon.' },
      { title: 'Seven nights or ten', text: 'The shorter route covers the big cities. The longer one adds Sicily and Malta and has two days at sea.' },
      { title: 'Getting there', text: 'Barcelona airport is twenty-five minutes from the port by taxi. For Trieste, many guests fly to Venice and take the train.' },
    ],
  },
  {
    id: 'caribbean', name: 'Caribbean', image: 'caribbean-aerial', gallery: ['grenada', 'bonaire', 'samana'],
    line: 'Winter sailings from San Juan and Barbados to islands that most ships skip.',
    intro: 'From November to March Aurelia sails from San Juan and Solenne from Bridgetown. We spend more time in the south, in Grenada, Bonaire and Curaçao, where the weather is drier and the piers are less crowded than in the north.',
    season: 'November to March', weather: '27 to 30 °C, with short showers',
    facts: [{ label: 'Departure ports', value: 'San Juan, Bridgetown' }, { label: 'Ships', value: 'Aurelia, Solenne' }],
    notes: [
      { title: 'When to go', text: 'January to March is the dry season. Samaná Bay has humpback whales from mid-January until late March.' },
      { title: 'In the water', text: 'Bonaire is a marine park you can enter from the shore. In Barbados, the wrecks of Carlisle Bay lie in less than ten metres.' },
      { title: 'Which ship', text: 'Aurelia has more to do on board and is the better choice with children. Solenne is quieter and stays in port later.' },
    ],
  },
  {
    id: 'norwegian-fjords', name: 'Norwegian Fjords', image: 'fjord-reine', gallery: ['geiranger', 'bergen', 'alesund'],
    line: 'Geiranger and Flåm in summer, Lofoten and the northern lights in winter.',
    intro: 'Borealis was built for this coast. In summer she leaves from Hamburg for the western fjords, and twice as far north to Lofoten and Tromsø. From January to early March she is based in Tromsø and sails in the dark on purpose.',
    season: 'January to March and May to September', weather: '12 to 20 °C in summer, −8 to 2 °C in winter',
    facts: [{ label: 'Departure ports', value: 'Hamburg, Tromsø' }, { label: 'Ship', value: 'Borealis' }],
    notes: [
      { title: 'When to go', text: 'May for waterfalls, June and July for the midnight sun, late August for warm colours and fewer visitors. January and February have the longest nights.' },
      { title: 'What to bring', text: 'Layers and a good raincoat. Bergen has rain on more than 200 days a year.' },
      { title: 'On deck', text: 'The best hour of the fjord voyages is often the arrival. The daily programme says when to be outside and on which side.' },
    ],
  },
  {
    id: 'greek-islands', name: 'Greek Islands', image: 'santorini-domes', gallery: ['mykonos', 'rhodes', 'santorini-terrace'],
    line: 'Santorini, Mykonos and Rhodes with late departures, plus Ephesus and Istanbul.',
    intro: 'Solenne sails from Athens between June and September. She stays in the islands until late in the evening, which changes the day: you can go ashore after the heat, have dinner in town and take the last tender back.',
    season: 'June to September', weather: '26 to 33 °C, windy in August',
    facts: [{ label: 'Departure port', value: 'Piraeus (Athens)' }, { label: 'Ship', value: 'Solenne' }],
    notes: [
      { title: 'When to go', text: 'June has long days and cooler water. September is warm, with calmer wind and fewer people.' },
      { title: 'The wind', text: 'The meltemi blows from the north in July and August. It keeps the temperature bearable and sometimes changes the order of the ports.' },
      { title: 'Add Istanbul', text: 'The nine-night route goes through the Dardanelles and stays in Istanbul for two days.' },
    ],
  },
  {
    id: 'french-riviera', name: 'French Riviera', image: 'riviera-coast', gallery: ['villefranche', 'monaco', 'portofino'],
    line: 'From Nice to Portofino, Corsica and Monaco, for four nights or seven.',
    intro: 'Solenne starts and ends her season here, in spring and again in October. The four-night voyage is the shortest we offer. The seven-night route adds Corsica, Rome and Marseille and finishes with a night in Port Hercule.',
    season: 'April to June and October', weather: '16 to 24 °C',
    facts: [{ label: 'Departure port', value: 'Nice (Villefranche)' }, { label: 'Ship', value: 'Solenne' }],
    notes: [
      { title: 'When to go', text: 'Late April and May for gardens and open tables, October for warm sea and quiet streets.' },
      { title: 'Small harbours', text: 'Villefranche and Portofino are tender ports. With 540 guests the boats are rarely full.' },
      { title: 'Before or after', text: 'Nice airport is twenty minutes from the tender pier. We can book two nights in the old town.' },
    ],
  },
  {
    id: 'arabian-gulf', name: 'Arabian Gulf', image: 'dubai-dusk', gallery: ['abu-dhabi', 'doha', 'doha-night'],
    line: 'A warm week in winter: Dubai, Abu Dhabi and Doha, with nights in port.',
    intro: 'Thalassa is based in Dubai from December to March. The three cities are close together, so the week is about evenings: museums that open until nine, souks after sunset and two nights alongside.',
    season: 'December to March', weather: '20 to 27 °C, cooler after dark',
    facts: [{ label: 'Departure port', value: 'Dubai' }, { label: 'Ship', value: 'Thalassa' }],
    notes: [
      { title: 'When to go', text: 'December to February for mild days. March is warmer and good for the pool deck.' },
      { title: 'What to wear', text: 'Light clothes that cover shoulders and knees for mosques and government buildings. On board there is no difference to other routes.' },
      { title: 'Getting there', text: 'Dubai has direct flights from most European capitals. The port is half an hour from the airport.' },
    ],
  },
  {
    id: 'northern-europe', name: 'Northern Europe', image: 'copenhagen', gallery: ['stockholm', 'riga', 'hamburg'],
    line: 'Baltic capitals and North Sea cities on round trips from Copenhagen.',
    intro: 'Halcyon spends the summer in Copenhagen. One route goes east to Gdańsk, Riga, Tallinn, Helsinki and Stockholm. The other goes west to Edinburgh, Bruges, Amsterdam and Hamburg and comes back through the Kiel Canal.',
    season: 'May to September', weather: '14 to 23 °C, light until 22:30 in June',
    facts: [{ label: 'Departure port', value: 'Copenhagen' }, { label: 'Ship', value: 'Halcyon' }],
    notes: [
      { title: 'When to go', text: 'June and July have the longest evenings. September is quieter and has better light.' },
      { title: 'City days', text: 'All ports have good public transport, and most old towns are within walking distance of the ship.' },
      { title: 'Two weeks', text: 'Both routes start and end in Copenhagen, so they can be combined into seventeen nights.' },
    ],
  },
  {
    id: 'south-pacific', name: 'South Pacific', image: 'bora-bora', gallery: ['moorea', 'milford-sound', 'sydney'],
    line: 'Bora Bora and Rangiroa from Papeete, New Zealand from Sydney.',
    intro: 'In the northern winter Halcyon crosses to the other side of the world. The January and February voyages stay among the Society Islands. From late February she sails from Sydney to the fiords and cities of New Zealand.',
    season: 'January to April', weather: '28 °C in Polynesia, 14 to 23 °C in New Zealand',
    facts: [{ label: 'Departure ports', value: 'Papeete, Sydney' }, { label: 'Ship', value: 'Halcyon' }],
    notes: [
      { title: 'When to go', text: 'January and February are warm and humid in Polynesia, with calm lagoons between showers. March is late summer in New Zealand.' },
      { title: 'The crossing', text: 'The Tasman Sea has a reputation. Halcyon was built for it, and cabins amidships move least.' },
      { title: 'Getting there', text: 'Plan at least one night in Papeete or Sydney before you board. Long flights do run late.' },
    ],
  },
]

export const destination = (id: DestinationId | string): Destination | undefined => DESTINATIONS.find((d) => d.id === id)
