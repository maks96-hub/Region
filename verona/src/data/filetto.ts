export type Step = { id: string; name: string; text: string }

/** Порядок сборки блюда. Каждому шагу соответствует группа объектов в 3D-модели. */
export const steps: Step[] = [
  { id: 'puree', name: 'Celeriac purée', text: 'Baked whole in a salt crust for three hours, passed twice, then pulled across the plate with the back of a spoon.' },
  { id: 'meat', name: 'Beef fillet', text: 'Simmental, dry-aged for twenty-eight days. Seared in cast iron and rested for as long as it was cooked.' },
  { id: 'roots', name: 'Carrots and shallots', text: 'Three colours of heritage carrot, glazed in their own juice. The shallots are roasted in their skins.' },
  { id: 'morels', name: 'Morels', text: 'Picked in April, dried on racks above the ovens and brought back to life in Marsala.' },
  { id: 'jus', name: 'Amarone jus', text: 'Two days of veal bones and a bottle of Amarone for every four litres. Poured last, at the table if you sit at the counter.' },
  { id: 'herbs', name: 'Sorrel and salt', text: 'Red-veined sorrel for acidity, a few flakes of Cervia salt. Then it leaves the kitchen.' },
]

/** Точки на готовом блюде: координаты в системе модели. */
export const pins: { step: string; at: [number, number, number] }[] = [
  { step: 'puree', at: [-0.78, 0.13, 0.38] },
  { step: 'meat', at: [0.36, 0.52, 0.34] },
  { step: 'roots', at: [-0.98, 0.2, -0.12] },
  { step: 'morels', at: [0.68, 0.36, -0.3] },
  { step: 'jus', at: [0.1, 0.09, 0.82] },
  { step: 'herbs', at: [-0.06, 0.84, -0.08] },
]
