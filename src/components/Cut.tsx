import type { CSSProperties, ReactNode } from 'react'

/** Фон-выкройка: неподвижные линии кроя, как на листе из швейного журнала.
 *  Каждая деталь нарисована в пяти размерах, у каждого размера свой штрих. */

type Piece = { w: number; h: number; d: string; /** точка, от которой растут размеры */ at: [number, number]; grow: [number, number]; n: number; name: string; label: [number, number]; more?: ReactNode }

const DASH = [undefined, '13 7', '2.5 6', '15 6 3 6', undefined]

/** долевая нить: стрелка в обе стороны */
const Grain = ({ x, y, l }: { x: number; y: number; l: number }) => (
  <path d={`M${x} ${y}v${l}M${x - 7} ${y + 13}l7-13 7 13M${x - 7} ${y + l - 13}l7 13 7-13`} />
)
/** петли под пуговицы */
const Holes = ({ x, ys }: { x: number; ys: number[] }) => <path d={ys.map((y) => `M${x} ${y}h30M${x} ${y - 6}v12M${x + 30} ${y - 6}v12`).join('')} />
/** надсечки, по которым совмещают детали */
const Notch = ({ at }: { at: [number, number, number][] }) => <>{at.map(([x, y, r]) => <path key={`${x}-${y}`} d="M-7 0 0 13 7 0" transform={`translate(${x} ${y}) rotate(${r})`} />)}</>

const pieces = {
  front: {
    w: 400, h: 920, at: [0, 420], grow: [0.036, 0.021], n: 1, name: 'Полочка', label: [96, 560],
    d: 'M0 900V190C46 188 90 150 98 60L292 118C268 210 276 304 354 356 340 500 338 640 396 900 262 920 120 916 0 900Z',
    more: <><Grain x={230} y={420} l={330} /><Holes x={14} ys={[250, 380, 510, 640]} /><path d="M196 700l-17-210-17 210" strokeDasharray="7 5" /><path d="M120 760h170v14H120z" /><Notch at={[[274, 236, 90], [352, 520, 90], [0, 720, -90]]} /></>,
  },
  back: {
    w: 384, h: 910, at: [0, 420], grow: [0.036, 0.021], n: 2, name: 'Спинка', label: [70, 330],
    d: 'M0 40C40 44 84 30 104 0L304 70C276 162 284 272 352 322 336 480 342 640 384 900 250 912 120 910 0 906Z',
    more: <><Grain x={190} y={400} l={360} /><path d="M0 40V906" strokeDasharray="22 6 4 6 4 6" strokeWidth="2.4" /><path d="M196 74l16 92 18-84" strokeDasharray="7 5" /><Notch at={[[284, 200, 90], [284, 220, 90], [344, 520, 90]]} /></>,
  },
  sleeve: {
    w: 490, h: 850, at: [245, 520], grow: [0.042, 0.026], n: 3, name: 'Рукав', label: [130, 430],
    d: 'M0 262C78 244 116 64 236 20 352 40 408 186 486 250L412 822C320 840 178 840 86 824Z',
    more: <><Grain x={300} y={330} l={360} /><path d="M20 262H470" strokeDasharray="7 5" /><path d="M150 836l8-120 8 120" strokeDasharray="7 5" /><Notch at={[[104, 148, -52], [116, 128, -52], [386, 150, 50], [236, 20, 0]]} /></>,
  },
  trousers: {
    w: 400, h: 1130, at: [220, 300], grow: [0.05, 0.018], n: 6, name: 'Брюки, перед', label: [150, 520],
    d: 'M120 0C112 60 104 120 100 180 92 240 50 280-10 292 30 420 96 760 112 1120H338C350 800 384 520 380 300 378 190 362 80 336 0Z',
    more: <><Grain x={226} y={620} l={400} /><path d="M196 0l10 116 12-116M262 0l9 104 11-104" strokeDasharray="7 5" /><path d="M334 0C318 74 322 120 372 168" /><path d="M36 520H372" strokeDasharray="7 5" /><Notch at={[[60, 560, -90], [368, 560, 90], [106, 100, -90]]} /></>,
  },
  skirt: {
    w: 880, h: 880, at: [0, 0], grow: [0.034, 0.034], n: 8, name: 'Юбка-солнце', label: [440, 120],
    d: 'M150 0A150 150 0 0 1 0 150V860A860 860 0 0 0 860 0Z',
    more: <><path d="M106 106l500 500M606 606l-4-15M606 606l-15-4M106 106l4 15M106 106l15 4" /><path d="M0 150V860" strokeDasharray="22 6 4 6 4 6" strokeWidth="2.4" /><path d="M139 58 795 329M58 139l271 656" strokeDasharray="7 5" /></>,
  },
  hood: {
    w: 430, h: 460, at: [200, 440], grow: [0.05, 0.05], n: 4, name: 'Капюшон', label: [120, 250],
    d: 'M0 420C-30 300-20 120 90 40 200-30 370 20 410 160 430 260 400 360 380 440 280 420 120 400 0 420Z',
    more: <><Grain x={290} y={120} l={220} /><path d="M352 432C372 350 398 262 380 176" strokeDasharray="7 5" /><Notch at={[[90, 40, -40], [120, 408, 180], [260, 418, 180]]} /></>,
  },
  collar: {
    w: 500, h: 180, at: [220, 60], grow: [0.045, 0.09], n: 5, name: 'Воротник', label: [150, 108],
    d: 'M0 40C120 72 300 72 420 0L470 98C330 172 110 172-30 132Z',
    more: <><path d="M-14 88C116 126 308 126 446 48" strokeDasharray="7 5" /><Notch at={[[210, 64, 180], [330, 46, 170]]} /></>,
  },
  brim: {
    w: 640, h: 640, at: [320, 320], grow: [0.055, 0.055], n: 9, name: 'Поля шляпы', label: [250, 330],
    d: 'M320 0A320 320 0 1 1 319 0ZM320 190A130 130 0 1 0 321 190Z',
    more: <><path d="M320 14V180M320 460V626M14 320H180M460 320H626" strokeDasharray="7 5" /></>,
  },
  pocket: {
    w: 200, h: 240, at: [90, 0], grow: [0.05, 0.05], n: 7, name: 'Карман', label: [46, 110],
    d: 'M0 0H180V190L90 230 0 190Z',
    more: <path d="M0 34H180" strokeDasharray="7 5" />,
  },
} satisfies Record<string, Piece>

type Put = { p: keyof typeof pieces; x: string; y: string; w: number; r?: number; flip?: boolean }

/** Раскладка деталей по блокам: где лежит, какой ширины, насколько повёрнута */
const sets = {
  hero: [{ p: 'skirt', x: '-3%', y: '30%', w: 760 }, { p: 'sleeve', x: '72%', y: '16%', w: 460, r: 14 }, { p: 'collar', x: '40%', y: '66%', w: 420, r: -6 }],
  head: [{ p: 'collar', x: '58%', y: '4%', w: 560, r: -8 }, { p: 'pocket', x: '46%', y: '30%', w: 190, r: 10 }, { p: 'back', x: '84%', y: '20%', w: 380, r: 6 }, { p: 'trousers', x: '-2%', y: '46%', w: 420, r: -80 }],
  moroz: [{ p: 'hood', x: '58%', y: '0%', w: 460, r: 8 }, { p: 'front', x: '-5%', y: '22%', w: 460, r: -5 }, { p: 'back', x: '46%', y: '36%', w: 470, r: 4 }, { p: 'sleeve', x: '78%', y: '58%', w: 480, r: -12 }, { p: 'pocket', x: '30%', y: '86%', w: 200, r: -9 }],
  nol: [{ p: 'front', x: '66%', y: '1%', w: 440, r: 7, flip: true }, { p: 'collar', x: '36%', y: '2%', w: 460, r: -10 }, { p: 'sleeve', x: '-6%', y: '30%', w: 500, r: 9 }, { p: 'back', x: '44%', y: '52%', w: 460, r: -6 }, { p: 'pocket', x: '88%', y: '84%', w: 190, r: 12 }],
  dozhd: [{ p: 'sleeve', x: '56%', y: '0%', w: 480, r: -18 }, { p: 'hood', x: '86%', y: '8%', w: 420, r: 12 }, { p: 'front', x: '-6%', y: '24%', w: 460, r: 4 }, { p: 'trousers', x: '48%', y: '38%', w: 430, r: -6 }, { p: 'back', x: '82%', y: '58%', w: 440, r: 8 }, { p: 'sleeve', x: '8%', y: '74%', w: 480, r: 14 }],
  teplo: [{ p: 'trousers', x: '70%', y: '0%', w: 420, r: 9 }, { p: 'collar', x: '40%', y: '2%', w: 480, r: 6 }, { p: 'back', x: '-5%', y: '26%', w: 450, r: -6 }, { p: 'front', x: '50%', y: '44%', w: 450, r: 5 }, { p: 'trousers', x: '2%', y: '66%', w: 420, r: -8 }, { p: 'pocket', x: '88%', y: '80%', w: 200, r: -8 }],
  zhara: [{ p: 'skirt', x: '48%', y: '0%', w: 860 }, { p: 'brim', x: '-12%', y: '26%', w: 620 }, { p: 'skirt', x: '56%', y: '46%', w: 820, r: 180 }, { p: 'front', x: '4%', y: '70%', w: 430, r: -7 }],
  map: [{ p: 'brim', x: '74%', y: '46%', w: 560 }, { p: 'collar', x: '-3%', y: '60%', w: 480, r: -20 }],
  layers: [{ p: 'back', x: '46%', y: '4%', w: 470, r: 5 }, { p: 'sleeve', x: '74%', y: '10%', w: 500, r: -9 }, { p: 'pocket', x: '32%', y: '66%', w: 200, r: 11 }],
  outfit: [{ p: 'front', x: '-4%', y: '6%', w: 460, r: -6 }, { p: 'sleeve', x: '72%', y: '-6%', w: 520, r: 12 }, { p: 'collar', x: '56%', y: '80%', w: 480, r: -7 }],
  service: [{ p: 'hood', x: '4%', y: '34%', w: 430, r: -8 }, { p: 'pocket', x: '30%', y: '58%', w: 200, r: 12 }],
  foot: [{ p: 'skirt', x: '-2%', y: '6%', w: 780 }, { p: 'sleeve', x: '70%', y: '-10%', w: 500, r: -14 }],
} satisfies Record<string, Put[]>
export type CutSet = keyof typeof sets

export function Cut({ set }: { set: CutSet }) {
  return (
    <div className="cut" aria-hidden>
      {(sets[set] as Put[]).map(({ p, x, y, w, r = 0, flip }, i) => {
        const c: Piece = pieces[p]
        return (
          <svg key={i} viewBox={`-44 -24 ${c.w + 88} ${c.h + 48}`} style={{ left: x, top: y, '--w': `${w}px`, transform: `rotate(${r}deg)${flip ? ' scaleX(-1)' : ''}` } as CSSProperties}>
            {DASH.map((dash, k) => (
              <path key={k} d={c.d} strokeDasharray={dash} vectorEffect="non-scaling-stroke"
                transform={`translate(${c.at[0]} ${c.at[1]}) scale(${1 - c.grow[0] * k} ${1 - c.grow[1] * k}) translate(${-c.at[0]} ${-c.at[1]})`} />
            ))}
            {c.more}
            {!flip && <g className="cut__text"><text x={c.label[0]} y={c.label[1]} className="cut__n">{c.n}</text><text x={c.label[0]} y={c.label[1] + 26}>{c.name}</text></g>}
          </svg>
        )
      })}
    </div>
  )
}

/** Портновская лента: деления и цифры, как на настоящей */
export function Tape() {
  return <div className="tape" aria-hidden>{Array.from({ length: 40 }, (_, i) => <span key={i}>{i + 1}</span>)}</div>
}
