import { useRef, useState } from 'react'
import { site } from '../config/site'
import { gsap, useGSAP } from '../lib/gsap'
import { prefersReduced } from '../lib/env'

const { lat, lon } = site.coords
const embed = `https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.009}%2C${lat - 0.0045}%2C${lon + 0.009}%2C${lat + 0.0045}&layer=mapnik&marker=${lat}%2C${lon}`
export const mapLink = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`

/** Схема района по реальным координатам. Карта OpenStreetMap загружается только по нажатию. */
export function DistrictMap({ className = '' }: { className?: string }) {
  const [live, setLive] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (prefersReduced()) return
      const lines = gsap.utils.toArray<SVGPathElement>('[data-draw]', ref.current)
      lines.forEach((l) => { const n = l.getTotalLength(); gsap.set(l, { strokeDasharray: n, strokeDashoffset: n }) })
      gsap
        .timeline({ scrollTrigger: { trigger: ref.current, start: 'top 80%', once: true } })
        .to(lines, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', stagger: 0.08 })
        .from('[data-pin]', { scale: 0, transformOrigin: '50% 50%', duration: 0.8, ease: 'back.out(2)' }, '-=0.5')
        .from('[data-label]', { autoAlpha: 0, duration: 0.6, stagger: 0.05 }, '-=0.8')
    },
    { scope: ref },
  )

  return (
    <div ref={ref} className={`relative overflow-hidden bg-[#17110c] ${className}`}>
      <svg viewBox="80 60 860 640" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" role="img" aria-label={`Map of the ${site.district} district with the restaurant between St.-Anna-Platz and the river Isar`}>
        <path d="M372 172 L738 226 L905 -20 L395 -20 Z" fill="#232417" />
        <path d="M80 158 L262 170 L254 246 L80 238 Z" fill="#232417" />
        <path data-draw d="M330 800 C420 690 560 640 625 524 S720 330 757 251 S860 80 925 -20" fill="none" stroke="#33434a" strokeWidth="46" />
        <path d="M440 705 C500 672 552 636 590 578" fill="none" stroke="#17110c" strokeWidth="9" strokeLinecap="round" />
        <g fill="none" stroke="#6b5338" strokeLinecap="round">
          <path data-draw strokeWidth="7" d="M60 398 L161 417 L511 486 L625 524 L702 556 L960 590" />
          <path data-draw strokeWidth="7" d="M60 160 L286 187 L757 251 L842 299 L960 330" />
          <path data-draw strokeWidth="6" d="M240 720 L257 641 Q300 560 368 454 L358 187 L340 -20" />
          <path data-draw strokeWidth="4" d="M560 566 Q660 440 700 300 L722 246" />
          <path data-draw strokeWidth="4" d="M790 262 Q740 420 700 556 L640 720" />
        </g>
        <g fill="none" stroke="#443422" strokeWidth="2.6">
          <path d="M368 454 L660 430 M364 330 L690 366 M362 262 L700 306 M430 198 L446 470 M520 210 L528 486 M602 222 L590 505 M446 395 L640 410 M160 417 L170 640 M257 435 L262 190 M60 540 L300 556 M400 463 L380 640 M470 478 L455 690 M842 299 L820 575 M900 315 L880 582" />
        </g>
        <g className="fill-sand font-sans" fontSize="17">
          <text data-label x="560" y="110">Englischer Garten</text>
          <text data-label x="92" y="206">Hofgarten</text>
          <text data-label transform="translate(196 410) rotate(11)">Maximilianstraße</text>
          <text data-label transform="translate(400 186) rotate(8)">Prinzregentenstraße</text>
          <text data-label transform="translate(692 420) rotate(-70)" fill="#8fa6ae">Isar</text>
        </g>
        <g data-label transform="translate(452 396)">
          <rect x="-12" y="-12" width="24" height="24" fill="#2c4a72" />
          <text textAnchor="middle" y="6" fontSize="16" className="fill-cream font-sans" fontWeight="600">U</text>
          <text x="-20" y="6" textAnchor="end" fontSize="17" className="fill-sand font-sans">Lehel</text>
        </g>
        <g transform="translate(556 362)">
          <circle data-pin r="34" className="fill-brass" opacity=".18" />
          <circle data-pin r="13" className="fill-brass" />
          <text data-label x="48" y="-4" fontSize="24" className="fill-cream font-display">VÉRONA</text>
          <text data-label x="48" y="19" fontSize="16" className="fill-cream font-sans">{site.street}</text>
        </g>
      </svg>
      {live && <iframe title={`Interactive map, ${site.street}, ${site.city}`} src={embed} className="absolute inset-0 size-full border-0 bg-paper" loading="lazy" />}
      <div className="absolute bottom-4 left-4 flex flex-wrap gap-2 text-ink">
        <button type="button" onClick={() => setLive((v) => !v)} className="t-small flex h-11 items-center bg-cream px-4 font-medium transition-colors hover:bg-brass">
          {live ? 'Back to the drawing' : 'Open the live map'}
        </button>
        {live && <a href={mapLink} target="_blank" rel="noreferrer" className="t-small flex h-11 items-center bg-cream px-4 font-medium transition-colors hover:bg-brass">Full map</a>}
      </div>
    </div>
  )
}
