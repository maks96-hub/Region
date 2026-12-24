export type CategoryId = 'starters' | 'salads' | 'soups' | 'pasta' | 'mains' | 'seafood' | 'desserts' | 'drinks'

export const allergens = {
  gluten: 'Gluten',
  crustaceans: 'Crustaceans',
  egg: 'Egg',
  fish: 'Fish',
  soy: 'Soy',
  milk: 'Milk',
  nuts: 'Tree nuts',
  celery: 'Celery',
  mustard: 'Mustard',
  sesame: 'Sesame',
  sulphites: 'Sulphites',
  molluscs: 'Molluscs',
} as const
export type Allergen = keyof typeof allergens

export type Dish = {
  id: string
  category: CategoryId
  name: string
  /** Строка под названием: что лежит на тарелке */
  line: string
  /** Пара фраз для открытой карточки */
  note: string
  ingredients: string[]
  price: number
  priceNote?: string
  portion: string
  allergens: Allergen[]
  veg?: boolean
  season?: string
  pairing?: string
}

export const categories: { id: CategoryId; name: string; intro: string }[] = [
  { id: 'starters', name: 'Starters', intro: 'Small plates. Two of them make a light dinner.' },
  { id: 'salads', name: 'Salads', intro: 'Leaves come from the Reichenau growers on Lake Constance.' },
  { id: 'soups', name: 'Soups', intro: 'Stocks are started at eight in the morning and served the same day.' },
  { id: 'pasta', name: 'Pasta & Risotto', intro: 'Pasta is rolled by hand every afternoon. Risotto takes nineteen minutes.' },
  { id: 'mains', name: 'Main Courses', intro: 'Meat and vegetables from the charcoal oven and the cast-iron pan.' },
  { id: 'seafood', name: 'Seafood', intro: 'Delivered Tuesday to Saturday. When it is gone, it is gone.' },
  { id: 'desserts', name: 'Desserts', intro: 'Made in our own pastry kitchen by Pia Lorenz.' },
  { id: 'drinks', name: 'Drinks', intro: 'Aperitivi, wine by the glass and one very good drink without alcohol.' },
]

export const dishes: Dish[] = [
  // ───────── Starters
  {
    id: 'battuta', category: 'starters', name: 'Battuta di Fassona',
    line: 'Hand-cut Piedmontese beef, egg yolk, capers, grilled bread',
    note: 'Cut with a knife to order, never minced. Seasoned with salt, oil and lemon; the yolk does the rest.',
    ingredients: ['Fassona beef topside', 'Cured egg yolk', 'Lilliput capers', 'Shallot', 'Garda olive oil', 'Sourdough crouton'],
    price: 24, portion: '120 g', allergens: ['gluten', 'egg', 'sulphites'], pairing: 'Valpolicella Classico',
  },
  {
    id: 'char-tartare', category: 'starters', name: 'Char Tartare',
    line: 'Lake Starnberg char, chives, trout roe, rye crisps',
    note: 'The fish is cured for forty minutes in salt and bergamot zest, then diced. Break the crisps into it.',
    ingredients: ['Arctic char', 'Chives', 'Trout roe', 'Horseradish', 'Bergamot', 'Rye crisp'],
    price: 22, portion: '110 g', allergens: ['gluten', 'fish', 'milk'], pairing: 'Lugana',
  },
  {
    id: 'scallops', category: 'starters', name: 'Seared Scallops',
    line: 'Three hand-dived scallops, roast pumpkin, brown butter, pea shoots',
    note: 'Seared on one side only, so the other stays soft. The pumpkin is Delica, baked whole.',
    ingredients: ['Scallops', 'Delica pumpkin', 'Brown butter', 'Pea shoots', 'Lemon', 'Espelette pepper'],
    price: 28, portion: '130 g', allergens: ['molluscs', 'milk'], pairing: 'Soave Classico',
  },
  {
    id: 'octopus', category: 'starters', name: 'Charred Octopus',
    line: 'Ratte potatoes, courgette, saffron and bell pepper sauce',
    note: 'Simmered in its own juices for ninety minutes, then finished over charcoal.',
    ingredients: ['Octopus', 'Ratte potatoes', 'Courgette', 'Bell pepper', 'Saffron', 'Olive oil'],
    price: 26, portion: '160 g', allergens: ['molluscs', 'celery', 'sulphites'], pairing: 'Vermentino di Gallura',
  },
  {
    id: 'oysters', category: 'starters', name: 'Oysters on Ice',
    line: 'Three Gillardeau No. 3, blood orange granita, shallot vinegar',
    note: 'Opened when you order them. One comes dressed with blood orange, two are left plain.',
    ingredients: ['Gillardeau oysters', 'Blood orange', 'Shallot', 'Moscato vinegar'],
    price: 21, priceNote: '3 pieces', portion: '3 pcs', allergens: ['molluscs', 'sulphites'], pairing: 'Trento DOC Brut',
  },
  {
    id: 'arancini', category: 'starters', name: 'Arancini',
    line: 'Three rice croquettes, smoked scamorza, saffron mayonnaise',
    note: 'Yesterday’s risotto, which is how it should be. Crisp outside, still loose in the middle.',
    ingredients: ['Vialone Nano rice', 'Smoked scamorza', 'Saffron', 'Breadcrumbs', 'Rosemary', 'Egg'],
    price: 16, portion: '150 g', allergens: ['gluten', 'egg', 'milk', 'mustard'], veg: true, pairing: 'Trento DOC Brut',
  },
  {
    id: 'burrata', category: 'starters', name: 'Burrata',
    line: 'Marinated tomatoes, spelt, basil, toasted breadcrumbs',
    note: 'Flown in from Andria on Tuesdays and Fridays. Served at room temperature so the cream runs.',
    ingredients: ['Burrata', 'Datterini tomatoes', 'Spelt', 'Basil', 'Breadcrumbs', 'Olive oil'],
    price: 19, portion: '210 g', allergens: ['gluten', 'milk'], veg: true, pairing: 'Bardolino Chiaretto',
  },
  {
    id: 'asparagus', category: 'starters', name: 'Green Asparagus, Poached Egg',
    line: 'Balsamic from Modena, parsley oil, sea salt',
    note: 'On the menu for ten weeks a year, from Schrobenhausen, forty-five minutes north of here.',
    ingredients: ['Green asparagus', 'Organic egg', 'Aged balsamic', 'Parsley oil', 'Sea salt'],
    price: 18, portion: '180 g', allergens: ['egg', 'sulphites'], veg: true, season: 'April to June', pairing: 'Soave Classico',
  },
  // ───────── Salads
  {
    id: 'romaine', category: 'salads', name: 'Romaine and Sourdough',
    line: 'Anchovy dressing, cherry tomatoes, Monte Veronese',
    note: 'The croutons are fried in anchovy butter and the cheese is an eighteen-month Monte Veronese.',
    ingredients: ['Romaine lettuce', 'Sourdough croutons', 'Cherry tomatoes', 'Anchovy', 'Egg yolk', 'Monte Veronese'],
    price: 16, portion: '220 g', allergens: ['gluten', 'egg', 'fish', 'milk', 'mustard'],
  },
  {
    id: 'radicchio', category: 'salads', name: 'Radicchio and Peach',
    line: 'Purple kale, toasted walnuts, shaved Grana Padano',
    note: 'Bitter leaves, sweet fruit, salty cheese. In winter the peach becomes persimmon.',
    ingredients: ['Radicchio di Verona', 'Peach', 'Purple kale', 'Walnuts', 'Grana Padano', 'Lemon oil'],
    price: 17, portion: '230 g', allergens: ['milk', 'nuts'], veg: true,
  },
  {
    id: 'pear', category: 'salads', name: 'Spinach, Pear, Pomegranate',
    line: 'Walnuts, sorrel, grain mustard dressing',
    note: 'Williams pear from South Tyrol, sliced at the last minute. Fully vegan as it comes.',
    ingredients: ['Baby spinach', 'Williams pear', 'Pomegranate', 'Walnuts', 'Red-veined sorrel', 'Grain mustard'],
    price: 15, portion: '200 g', allergens: ['nuts', 'mustard', 'sulphites'], veg: true,
  },
  {
    id: 'orange', category: 'salads', name: 'Dandelion and Orange',
    line: 'Sicilian Tarocco orange, sunflower seeds, white balsamic',
    note: 'A sharp little salad. We like it between the pasta and the meat.',
    ingredients: ['Dandelion leaves', 'Tarocco orange', 'Sunflower seeds', 'White balsamic', 'Olive oil'],
    price: 14, portion: '170 g', allergens: ['sulphites'], veg: true, season: 'December to April',
  },
  {
    id: 'tomato', category: 'salads', name: 'Grilled Tomato and Goat’s Cheese',
    line: 'Red onion, basil cress, oregano oil',
    note: 'Three kinds of tomato, charred quickly and served warm, with cheese from a farm in Tegernsee.',
    ingredients: ['Ox-heart tomato', 'Datterini', 'Fresh goat’s cheese', 'Red onion', 'Basil cress', 'Oregano oil'],
    price: 17, portion: '240 g', allergens: ['milk'], veg: true, season: 'June to October',
  },
  // ───────── Soups
  {
    id: 'pumpkin', category: 'soups', name: 'Delica Pumpkin Soup',
    line: 'Whipped goat’s curd, poppy seed, viola',
    note: 'Roast pumpkin, vegetable stock and nothing to thicken it. The seeds are pressed for the oil.',
    ingredients: ['Delica pumpkin', 'Vegetable stock', 'Goat’s curd', 'Poppy seed', 'Pumpkin seed oil'],
    price: 14, portion: '280 ml', allergens: ['milk', 'celery'], veg: true, season: 'September to February',
  },
  {
    id: 'clams', category: 'soups', name: 'Saffron Soup with Clams',
    line: 'Venetian vongole, fennel, dill oil',
    note: 'The clams are steamed in Soave and their liquor goes back into the soup.',
    ingredients: ['Vongole veraci', 'Saffron', 'Fennel', 'Soave', 'Cream', 'Dill oil'],
    price: 19, portion: '260 ml', allergens: ['molluscs', 'milk', 'celery', 'sulphites'], pairing: 'Soave Classico',
  },
  {
    id: 'brodetto', category: 'soups', name: 'Brodetto',
    line: 'Adriatic fish and prawn stew, tomato, dill, chilli',
    note: 'Fishermen’s soup from Chioggia. Ask for bread; you will need it.',
    ingredients: ['Prawns', 'Gurnard', 'San Marzano tomato', 'Chilli', 'Garlic', 'Dill'],
    price: 22, portion: '320 ml', allergens: ['crustaceans', 'fish', 'celery', 'sulphites'], pairing: 'Bardolino Chiaretto',
  },
  {
    id: 'porcini', category: 'soups', name: 'Cream of Porcini',
    line: 'King oyster mushroom, chives, hazelnut oil',
    note: 'Dried and fresh porcini together. The dried ones carry the flavour, the fresh ones the texture.',
    ingredients: ['Porcini', 'King oyster mushroom', 'Cream', 'Shallot', 'Chives', 'Hazelnut oil'],
    price: 16, portion: '280 ml', allergens: ['milk', 'nuts', 'celery'], veg: true, pairing: 'Lugana',
  },
  // ───────── Pasta & Risotto
  {
    id: 'tagliolini', category: 'pasta', name: 'Tagliolini al Tartufo',
    line: 'Forty-yolk pasta, Alba butter, black truffle shaved at the table',
    note: 'Eight grams of truffle per plate, weighed in front of you. More on request, at the day’s price.',
    ingredients: ['Egg pasta', 'Alba butter', 'Black truffle', 'Grana Padano'],
    price: 38, portion: '180 g', allergens: ['gluten', 'egg', 'milk'], veg: true, pairing: 'Nebbiolo d’Alba',
  },
  {
    id: 'ravioli', category: 'pasta', name: 'Ravioli, Butter and Sage',
    line: 'Sheep’s ricotta, lemon zest, crisp sage, nutmeg',
    note: 'Seven to a plate. The butter is clarified, then cooked with the sage until it stops hissing.',
    ingredients: ['Egg pasta', 'Sheep’s ricotta', 'Lemon', 'Sage', 'Butter', 'Nutmeg'],
    price: 24, portion: '210 g', allergens: ['gluten', 'egg', 'milk'], veg: true, pairing: 'Lugana',
  },
  {
    id: 'pappardelle', category: 'pasta', name: 'Pappardelle, Duck Ragù',
    line: 'Veneto-style: white wine, bay, no tomato paste',
    note: 'Whole ducks, braised for five hours and picked by hand. A Sunday dish we serve all week.',
    ingredients: ['Egg pasta', 'Duck leg', 'Pancetta', 'Soffritto', 'White wine', 'Parsley'],
    price: 27, portion: '260 g', allergens: ['gluten', 'egg', 'celery', 'sulphites'], pairing: 'Valpolicella Ripasso',
  },
  {
    id: 'nero', category: 'pasta', name: 'Tagliatelle al Nero',
    line: 'Cuttlefish ink pasta, prawns, garlic, shaved ricotta salata',
    note: 'The ink goes into the dough, not the sauce, so it colours the pasta and leaves your napkin alone.',
    ingredients: ['Cuttlefish ink pasta', 'Prawns', 'Garlic', 'Chilli', 'Ricotta salata', 'Olive oil'],
    price: 29, portion: '230 g', allergens: ['gluten', 'crustaceans', 'egg', 'milk', 'molluscs'], pairing: 'Vermentino di Gallura',
  },
  {
    id: 'risotto', category: 'pasta', name: 'Risotto, Mushroom and Grana',
    line: 'Vialone Nano from Isola della Scala, wood mushrooms, chives',
    note: 'The rice grows twenty kilometres south of Verona. Loose enough to move when you tilt the plate.',
    ingredients: ['Vialone Nano rice', 'Wood mushrooms', 'Grana Padano', 'Butter', 'White wine', 'Chives'],
    price: 25, portion: '280 g', allergens: ['milk', 'celery', 'sulphites'], veg: true, pairing: 'Soave Classico',
  },
  {
    id: 'gnocchi', category: 'pasta', name: 'Potato Gnocchi',
    line: 'Cavolo nero, walnuts, aged Asiago',
    note: 'Potatoes baked on salt, very little flour. Verona has been serving gnocchi on Fridays since 1531.',
    ingredients: ['Potato gnocchi', 'Cavolo nero', 'Walnuts', 'Asiago', 'Butter', 'Black pepper'],
    price: 23, portion: '260 g', allergens: ['gluten', 'egg', 'milk', 'nuts'], veg: true, pairing: 'Bardolino',
  },
  // ───────── Main Courses
  {
    id: 'filetto', category: 'mains', name: 'Filetto all’Amarone',
    line: 'Dry-aged beef fillet, celeriac purée, morels, Amarone jus',
    note: 'The dish we opened with, and the one we have never taken off. The jus takes two days and a bottle of Amarone for every four litres.',
    ingredients: ['Simmental beef fillet', 'Celeriac', 'Heritage carrots', 'Morels', 'Shallots', 'Amarone jus', 'Garden herbs'],
    price: 54, portion: '240 g', allergens: ['milk', 'celery', 'sulphites'], pairing: 'Amarone della Valpolicella',
  },
  {
    id: 'tagliata', category: 'mains', name: 'Tagliata',
    line: 'Dry-aged sirloin, grilled shimeji and pepper, Maldon salt',
    note: 'Aged for thirty-five days, grilled hard, sliced thick. Served rare unless you tell us otherwise.',
    ingredients: ['Beef sirloin', 'Shimeji mushrooms', 'Yellow pepper', 'Maldon salt', 'Olive oil'],
    price: 46, portion: '260 g', allergens: ['sulphites'], pairing: 'Valpolicella Ripasso',
  },
  {
    id: 'lamb', category: 'mains', name: 'Saddle of Lamb',
    line: 'Lüneburg lamb, broccolini, roast potato, thyme jus',
    note: 'Roasted on the bone and carved in the kitchen. The bones make the sauce.',
    ingredients: ['Lamb saddle', 'Broccolini', 'Potato', 'Thyme', 'Garlic', 'Lamb jus'],
    price: 44, portion: '250 g', allergens: ['milk', 'celery', 'sulphites'], pairing: 'Nebbiolo d’Alba',
  },
  {
    id: 'duck', category: 'mains', name: 'Duck Breast, Redcurrant',
    line: 'Barbarie duck, candied pumpkin, redcurrant and red wine sauce',
    note: 'Started skin-down in a cold pan for fourteen minutes, so the fat renders before the meat cooks.',
    ingredients: ['Barbarie duck breast', 'Pumpkin', 'Redcurrants', 'Red wine', 'Pistachio', 'Basil'],
    price: 39, portion: '240 g', allergens: ['nuts', 'sulphites'], pairing: 'Pinot Nero, Alto Adige',
  },
  {
    id: 'crosta', category: 'mains', name: 'Filetto in Crosta',
    line: 'Beef fillet in pastry, mushroom duxelles, asparagus, gravy',
    note: 'For two people. It needs forty minutes, so order it with your starters.',
    ingredients: ['Beef fillet', 'Puff pastry', 'Mushroom duxelles', 'Prosciutto', 'Asparagus', 'Veal gravy'],
    price: 98, priceNote: 'for two', portion: '520 g', allergens: ['gluten', 'egg', 'milk', 'mustard', 'sulphites'], pairing: 'Amarone della Valpolicella',
  },
  {
    id: 'guinea', category: 'mains', name: 'Guinea Fowl',
    line: 'Glazed carrot, hazelnut, celeriac cream, blackberry',
    note: 'The leg is confited overnight and crisped before serving. Birds from Oberbayern.',
    ingredients: ['Guinea fowl leg', 'Carrot', 'Hazelnut', 'Celeriac', 'Blackberry', 'Red-veined sorrel'],
    price: 36, portion: '230 g', allergens: ['milk', 'nuts', 'celery'], pairing: 'Pinot Nero, Alto Adige',
  },
  {
    id: 'veal', category: 'mains', name: 'Milk-fed Veal Loin',
    line: 'Smoked potato purée, leek ash, spring onion, pickled carrot',
    note: 'Cooked slowly to 54 degrees and sliced thick. The purée is smoked over beech.',
    ingredients: ['Veal loin', 'Potato', 'Leek ash', 'Spring onion', 'Pickled carrot', 'Butter'],
    price: 42, portion: '230 g', allergens: ['milk', 'sulphites'], pairing: 'Lugana Riserva',
  },
  {
    id: 'aubergine', category: 'mains', name: 'Roast Aubergine',
    line: 'Tomato and caper sauce, garden herbs, toasted almonds',
    note: 'Half an aubergine, scored and roasted until it can be eaten with a spoon. Vegan as served.',
    ingredients: ['Aubergine', 'Tomato', 'Capers', 'Almonds', 'Lollo rosso', 'Garden herbs'],
    price: 26, portion: '300 g', allergens: ['nuts', 'sulphites'], veg: true, pairing: 'Bardolino Chiaretto',
  },
  // ───────── Seafood
  {
    id: 'zander', category: 'seafood', name: 'Pike-perch, Shellfish Broth',
    line: 'Crisp skin, kohlrabi, young cabbage',
    note: 'Lake fish in a sea broth: roasted prawn shells, tomato and brandy, reduced until it coats a spoon.',
    ingredients: ['Pike-perch', 'Prawn shells', 'Kohlrabi', 'Pointed cabbage', 'Brandy', 'Butter'],
    price: 38, portion: '220 g', allergens: ['fish', 'crustaceans', 'milk', 'celery', 'sulphites'], pairing: 'Soave Classico',
  },
  {
    id: 'cod', category: 'seafood', name: 'Skrei Cod, Soave Foam',
    line: 'Swiss chard, pea shoots, lemon',
    note: 'Norwegian winter cod, cooked on the skin. The foam is Soave, fish stock and very little cream.',
    ingredients: ['Skrei cod', 'Swiss chard', 'Soave', 'Pea shoots', 'Lemon', 'Cream'],
    price: 39, portion: '220 g', allergens: ['fish', 'milk', 'sulphites'], season: 'January to April', pairing: 'Soave Classico',
  },
  {
    id: 'trout', category: 'seafood', name: 'Salmon Trout, Horseradish',
    line: 'Spinach, horseradish cream, pink peppercorns',
    note: 'From a farm in the Allgäu that uses spring water. Pink in the middle, brought in the pan.',
    ingredients: ['Salmon trout', 'Spinach', 'Horseradish', 'Cream', 'Pink peppercorns'],
    price: 34, portion: '240 g', allergens: ['fish', 'milk'], pairing: 'Lugana',
  },
  {
    id: 'prawns', category: 'seafood', name: 'Red Prawns a la Plancha',
    line: 'Mazara del Vallo prawns, lime, coarse salt',
    note: 'Two minutes on a hot steel plate. No sauce. Eat them with your hands, we bring a bowl of water.',
    ingredients: ['Mazara red prawns', 'Lime', 'Sea salt', 'Olive oil', 'Mint'],
    price: 36, portion: '180 g', allergens: ['crustaceans'], pairing: 'Trento DOC Brut',
  },
  {
    id: 'lobster', category: 'seafood', name: 'Whole Lobster',
    line: 'Poached in court-bouillon, lemon, drawn butter',
    note: 'About six hundred grams, cracked for you if you like. Please order it a day ahead.',
    ingredients: ['Breton lobster', 'Court-bouillon', 'Lemon', 'Butter', 'Tarragon'],
    price: 72, portion: '600 g', allergens: ['crustaceans', 'milk', 'celery', 'sulphites'], pairing: 'Trento DOC Brut',
  },
  // ───────── Desserts
  {
    id: 'tiramisu', category: 'desserts', name: 'Tiramisù',
    line: 'Mascarpone, espresso savoiardi, cocoa crisp',
    note: 'Made at four, served from six. The coffee is brewed for it, strong and without sugar.',
    ingredients: ['Mascarpone', 'Savoiardi', 'Espresso', 'Marsala', 'Egg', 'Cocoa crisp'],
    price: 14, portion: '150 g', allergens: ['gluten', 'egg', 'milk', 'sulphites'], veg: true, pairing: 'Recioto della Valpolicella',
  },
  {
    id: 'bunet', category: 'desserts', name: 'Caramel Custard, Peach Sorbet',
    line: 'Cocoa tuile, cornflowers',
    note: 'A set custard with a dark caramel top. The sorbet is white peach and a spoon of vermouth.',
    ingredients: ['Cream', 'Egg yolk', 'Caramel', 'White peach', 'Vermouth', 'Cocoa tuile'],
    price: 15, portion: '140 g', allergens: ['gluten', 'egg', 'milk', 'sulphites'], pairing: 'Moscato d’Asti',
  },
  {
    id: 'lemon', category: 'desserts', name: 'Lemon Tart',
    line: 'Amalfi lemon, soft meringue, dark chocolate',
    note: 'Baked to order in a ten-centimetre case. The chocolate is filled with lemon liqueur.',
    ingredients: ['Amalfi lemon', 'Butter pastry', 'Meringue', '70% chocolate', 'Limoncello'],
    price: 14, portion: '130 g', allergens: ['gluten', 'egg', 'milk', 'sulphites'], pairing: 'Moscato d’Asti',
  },
  {
    id: 'gianduja', category: 'desserts', name: 'Gianduja Mousse',
    line: 'Whipped mascarpone, sour cherries, hazelnut brittle',
    note: 'Milk chocolate and Piedmont hazelnuts, served cold in a glass with cherries from the jar.',
    ingredients: ['Gianduja chocolate', 'Mascarpone', 'Amarena cherries', 'Piedmont hazelnuts', 'Honey'],
    price: 13, portion: '150 g', allergens: ['milk', 'nuts', 'egg', 'soy'], pairing: 'Recioto della Valpolicella',
  },
  {
    id: 'dome', category: 'desserts', name: 'Chocolate and Raspberry',
    line: 'Mirror glaze, coconut, raspberry macaron, redcurrants',
    note: 'Dark chocolate mousse around a frozen raspberry centre. It needs ten minutes on the plate, we allow for that.',
    ingredients: ['64% chocolate', 'Raspberries', 'Coconut', 'Almond macaron', 'Redcurrants'],
    price: 16, portion: '140 g', allergens: ['milk', 'nuts', 'egg', 'soy'], pairing: 'Brachetto d’Acqui',
  },
  {
    id: 'cheese', category: 'desserts', name: 'Cheese',
    line: 'Monte Veronese, Taleggio, Gorgonzola, fresh ricotta, bread, grapes',
    note: 'Four cheeses from Veneto and Lombardy, cut at the table. Ask for the one that smells strongest.',
    ingredients: ['Monte Veronese', 'Taleggio', 'Gorgonzola', 'Ricotta', 'Sourdough', 'Grapes'],
    price: 19, portion: '160 g', allergens: ['gluten', 'milk'], pairing: 'Recioto della Valpolicella',
  },
  // ───────── Drinks
  {
    id: 'negroni', category: 'drinks', name: 'Negroni al Sale',
    line: 'Gin, bitter, red vermouth, salted rim, orange',
    note: 'The house aperitivo. The salt pulls the bitterness back and lets the orange through.',
    ingredients: ['London dry gin', 'Bitter', 'Vermouth rosso', 'Cervia salt', 'Orange'],
    price: 15, portion: '90 ml', allergens: ['sulphites'], veg: true,
  },
  {
    id: 'spritz', category: 'drinks', name: 'Spritz Veronese',
    line: 'Bitter orange, Prosecco, soda, fresh orange',
    note: 'Finished with Prosecco at the table. Less sweet than the one you are thinking of.',
    ingredients: ['Bitter orange liqueur', 'Prosecco', 'Soda', 'Orange'],
    price: 13, portion: '200 ml', allergens: ['sulphites'], veg: true,
  },
  {
    id: 'old-fashioned', category: 'drinks', name: 'Raspberry Old Fashioned',
    line: 'Rye, raspberry eau-de-vie, Angostura',
    note: 'The raspberry spirit comes from a distillery near Lake Tegernsee. Dry, not fruity.',
    ingredients: ['Rye whiskey', 'Raspberry eau-de-vie', 'Angostura bitters', 'Raspberries'],
    price: 17, portion: '80 ml', allergens: ['gluten', 'sulphites'], veg: true,
  },
  {
    id: 'martinez', category: 'drinks', name: 'Martinez',
    line: 'Old Tom gin, vermouth, maraschino, lemon peel',
    note: 'The drink the Martini came from. Stirred for forty turns and served very cold.',
    ingredients: ['Old Tom gin', 'Vermouth rosso', 'Maraschino', 'Orange bitters', 'Lemon peel'],
    price: 16, portion: '90 ml', allergens: ['sulphites'], veg: true,
  },
  {
    id: 'grappa-sour', category: 'drinks', name: 'Grappa Sour',
    line: 'Amarone grappa, lemon, egg white, marigold',
    note: 'Shaken twice, once without ice. The flower is edible and tastes faintly of saffron.',
    ingredients: ['Amarone grappa', 'Lemon', 'Sugar', 'Egg white', 'Marigold'],
    price: 16, portion: '120 ml', allergens: ['egg', 'sulphites'], veg: true,
  },
  {
    id: 'martini', category: 'drinks', name: 'Dry Martini',
    line: 'Gin or vodka, a rinse of vermouth, two olives',
    note: 'Six to one. The glasses live in the freezer.',
    ingredients: ['Gin or vodka', 'Dry vermouth', 'Nocellara olives'],
    price: 16, portion: '90 ml', allergens: ['sulphites'], veg: true,
  },
  {
    id: 'trento-doc', category: 'drinks', name: 'Trento DOC Brut',
    line: 'Chardonnay, 36 months on the lees, by the glass',
    note: 'Mountain sparkling wine from Trentino, halfway between Verona and here. €78 the bottle.',
    ingredients: ['Chardonnay'],
    price: 14, portion: '100 ml', allergens: ['sulphites'], veg: true,
  },
  {
    id: 'amarone', category: 'drinks', name: 'Amarone della Valpolicella',
    line: 'Corvina, Corvinone, Rondinella. Classico 2018, by the glass',
    note: 'Grapes dried for a hundred days before pressing. The same wine goes into the sauce for the fillet. €135 the bottle.',
    ingredients: ['Corvina', 'Corvinone', 'Rondinella'],
    price: 24, portion: '100 ml', allergens: ['sulphites'], veg: true,
  },
  {
    id: 'garden-tonic', category: 'drinks', name: 'Garden Tonic',
    line: 'Mint, lime, cucumber distillate, tonic. No alcohol',
    note: 'We distil the cucumber ourselves on Wednesdays. Good with the prawns.',
    ingredients: ['Cucumber distillate', 'Mint', 'Lime', 'Tonic water'],
    price: 10, portion: '250 ml', allergens: [], veg: true,
  },
]

export const dishById = (id: string) => dishes.find((d) => d.id === id)
export const byCategory = (c: CategoryId) => dishes.filter((d) => d.category === c)
export const euro = (n: number) => `€${n}`
