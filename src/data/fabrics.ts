// Ткани для 3D-блока. Цифры физики можно крутить: сайт сразу покажет разницу.
export type FabricId = 'silk' | 'linen' | 'wool' | 'nylon'
export type Fabric = {
  id: FabricId
  name: string
  weight: string
  text: string
  item: string
  color: string
  stage: string
  physics: { gravity: number; damping: number; bend: number; wind: number; stretch: number }
  look: { roughness: number; sheen: number; sheenColor: string; sheenRoughness: number; clearcoat: number; normal: number; repeat: number; metalness: number; /** насколько надуты стёганые секции */ puff: number }
}

export const fabrics: Fabric[] = [
  {
    id: 'silk', name: 'Шёлк', weight: '70 г/м²', item: 'plate-zapah',
    text: 'Почти ничего не весит. Долго летит за рукой и складывается мелкими волнами.',
    color: '#cf2f1c', stage: '#5c1410',
    physics: { gravity: 5.2, damping: 0.992, bend: 0.02, wind: 1.5, stretch: 1 },
    look: { roughness: 0.38, sheen: 0.35, sheenColor: '#ff9a7a', sheenRoughness: 0.3, clearcoat: 0.1, normal: 0.12, repeat: 26, metalness: 0.12, puff: 0 },
  },
  {
    id: 'linen', name: 'Лён', weight: '185 г/м²', item: 'bluza',
    text: 'Держит залом и быстро сохнет. Складки крупные, край жёсткий.',
    color: '#dccbab', stage: '#40545c',
    physics: { gravity: 8.5, damping: 0.978, bend: 0.32, wind: 0.75, stretch: 1 },
    look: { roughness: 0.92, sheen: 0.25, sheenColor: '#fff3da', sheenRoughness: 0.8, clearcoat: 0, normal: 0.9, repeat: 5, metalness: 0, puff: 0 },
  },
  {
    id: 'wool', name: 'Шерсть', weight: '420 г/м²', item: 'palto-poyas',
    text: 'Тяжёлая и спокойная. Падает ровно, ветер её почти не трогает.',
    color: '#31507c', stage: '#101f38',
    physics: { gravity: 13, damping: 0.962, bend: 0.5, wind: 0.28, stretch: 1 },
    look: { roughness: 1, sheen: 1, sheenColor: '#9db9e6', sheenRoughness: 0.55, clearcoat: 0, normal: 1.1, repeat: 16, metalness: 0, puff: 0 },
  },
  {
    id: 'nylon', name: 'Нейлон с пухом', weight: '240 г/м²', item: 'puhovik',
    text: 'Стёганые секции держат объём, поэтому ткань не мнётся, а пружинит.',
    color: '#f0b90f', stage: '#17383a',
    physics: { gravity: 6.4, damping: 0.97, bend: 0.72, wind: 0.6, stretch: 1 },
    look: { roughness: 0.38, sheen: 0.2, sheenColor: '#fff1b0', sheenRoughness: 0.4, clearcoat: 0.55, normal: 1, repeat: 1, metalness: 0, puff: 0.075 },
  },
]
