import { Mask } from '@/components/motion'
import { usePageMeta } from '@/hooks/usePageMeta'
import { IMAGES } from '@/lib/images'
import { usePageTone } from '@/lib/tone'

/** Skies placed behind the ship renderings. */
const SKIES = [17951307, 1547741, 33782922, 27496001, 37515400, 28583366, 28583365]

export default function Credits() {
  usePageTone('light')
  usePageMeta('Photo credits', 'Sources of the photographs, film and map data on this website.')
  const photos = Object.values(IMAGES).filter((i) => i.id).sort((a, b) => (a.by || '~').localeCompare(b.by || '~'))
  return (
    <div className="shell pt-40 pb-[14vh] lg:pt-48">
      <Mask as="h1" now delay={0.2} className="t-hero">Photo credits</Mask>
      <div className="mt-12 grid max-w-[68rem] gap-x-[5vw] gap-y-8 md:grid-cols-2">
        <p>The photographs and both films on the first page come from Pexels and are used under the Pexels License. Colours were adjusted, and an emblem on the ship’s funnel was painted over. In two cabin pictures the view outside the window was replaced with the sea. In the South Pacific a few pictures show a similar coast and not the exact port.</p>
        <p>The five ships do not exist. The pictures of them are computer renderings made for this website. The skies behind them are photographs, listed at the end of this page. The coastlines are drawn from Natural Earth data, which is in the public domain. Routes are calculated for illustration and are not for navigation.</p>
      </div>
      <h2 className="t-2 mt-[10vh] mb-6">Photographs</h2>
      <ul className="gap-x-[4vw] text-[0.9375rem] md:columns-2 xl:columns-3">{photos.map((p) => <li key={`${p.id}-${p.alt}`} className="break-inside-avoid border-t border-line py-2.5"><span className="block">{p.alt}</span><a className="inline-link text-muted" href={`https://www.pexels.com/photo/${p.id}/`} target="_blank" rel="noreferrer">{p.by ? `${p.by}, ` : ''}Pexels {p.id}</a></li>)}</ul>
      <h2 className="t-2 mt-[10vh] mb-6">Skies behind the ships</h2>
      <ul className="flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-4 text-[0.9375rem]">{SKIES.map((id) => <li key={id}><a className="inline-link text-muted" href={`https://www.pexels.com/photo/${id}/`} target="_blank" rel="noreferrer">Pexels {id}</a></li>)}</ul>
    </div>
  )
}
