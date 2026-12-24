/** Сезоны продуктов: месяцы от 1 до 12, интервал может переходить через Новый год. */
export type Produce = { name: string; from: number; to: number; source: string; dish: string; now: string }
export const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const produce: Produce[] = [
  { name: 'Radicchio di Verona', from: 11, to: 3, source: 'Treviso and Verona', dish: 'radicchio', now: 'Best after the first frost, when it turns sweeter.' },
  { name: 'Skrei', from: 1, to: 4, source: 'Lofoten, Norway', dish: 'cod', now: 'Winter cod on its way south to spawn. Four months, then it is over.' },
  { name: 'Morels', from: 3, to: 5, source: 'Garmisch and the Dolomites', dish: 'filetto', now: 'We buy more than we need and dry the rest for the fillet.' },
  { name: 'Green asparagus', from: 4, to: 6, source: 'Schrobenhausen', dish: 'asparagus', now: 'Stops on 24 June, as it does everywhere in Bavaria.' },
  { name: 'Peaches', from: 6, to: 9, source: 'Lake Garda', dish: 'radicchio', now: 'Bought hard, used soft, about four days later.' },
  { name: 'Ox-heart tomatoes', from: 6, to: 10, source: 'Reichenau island', dish: 'tomato', now: 'Off the menu the moment they start tasting of water.' },
  { name: 'Porcini', from: 8, to: 11, source: 'Bavarian Forest', dish: 'porcini', now: 'Two foragers, no contract, and a phone call at six in the morning.' },
  { name: 'Delica pumpkin', from: 9, to: 2, source: 'Mantua', dish: 'pumpkin', now: 'Stored for a month before we cook it, so the starch turns to sugar.' },
  { name: 'Black truffle', from: 11, to: 3, source: 'Lessinia', dish: 'tagliolini', now: 'Shaved at the table and charged by weight.' },
  { name: 'Tarocco oranges', from: 12, to: 4, source: 'Catania', dish: 'orange', now: 'They colour in the cold nights below Etna.' },
]

export const inSeason = (p: Produce, m: number) => (p.from <= p.to ? m >= p.from && m <= p.to : m >= p.from || m <= p.to)
/** Отрезки для шкалы: один или два, если сезон переходит через Новый год. */
export const spans = (p: Produce): [number, number][] => (p.from <= p.to ? [[p.from, p.to]] : [[1, p.to], [p.from, 12]])
