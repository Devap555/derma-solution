import { lazy, Suspense, useState } from 'react'
import { ArrowRight, ArrowUpRight, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { CmsState, Product } from './domain'
import { Picture } from './ui'

const SkinViewer = lazy(() => import('./SkinViewer').catch(() => ({ default: () => <div className="skin-view" role="status">3D view unavailable. Please refresh to try again.</div> })))

const topics = [
  { id: 'acne', name: 'Acne', title: 'A blocked pore', body: 'Oil can collect in a pore and block its opening. The raised spot in the model shows one way acne can appear.', source: 'American Academy of Dermatology', url: 'https://www.aad.org/public/diseases/acne/causes/acne-causes' },
  { id: 'eczema', name: 'Eczema', title: 'Dry, cracked skin', body: 'Atopic eczema can make skin itchy and dry. The fine lines show cracks that can form on the surface. A patch may also become scaly or thickened.', source: 'NHS', url: 'https://www.nhs.uk/conditions/atopic-eczema/' },
  { id: 'psoriasis', name: 'Psoriasis', title: 'A raised, scaly patch', body: 'With psoriasis, new skin cells form unusually quickly. Cells build up on the surface and can form thick patches with scales, as shown here.', source: 'American Academy of Dermatology', url: 'https://www.aad.org/public/diseases/psoriasis/what/overview' },
  { id: 'layers', name: 'Skin layers', title: 'Beneath the surface', body: 'The epidermis forms the outer surface. Beneath it, the dermis contains hair follicles and blood vessels. The deeper hypodermis contains fat that helps cushion the body.', source: 'Cleveland Clinic', url: 'https://my.clevelandclinic.org/health/body/10978-skin' },
] as const

export type SceneId = typeof topics[number]['id']

export default function MedicineGuide({ products, state, open }: { products: Product[]; state: CmsState; open: (id: string) => void }) {
  const [active, setActive] = useState<SceneId>('acne')
  const [term, setTerm] = useState('')
  const [limit, setLimit] = useState(6)
  const topic = topics.find(t => t.id === active)!
  const results = products.filter(p => {
    const text = [p.name, p.composition, p.sku, p.pack, state.companies.find(c => c.id === p.companyId)?.name].join(' ').toLowerCase()
    return term.trim().toLowerCase().split(/\s+/).every(word => text.includes(word))
  })
  return <div className="container guide-page">
    <div className="guide-heading guide-hero-heading"><div><p className="eyebrow"><span />Skin &amp; product information</p><h1>Medicine guide</h1><p className="guide-intro">Explore skin in 3D and find the composition listed on product packs.</p></div><a href="#ingredients" className="button secondary">Look up ingredients <ArrowRight size={16} /></a></div>
    <section className="guide-feature" aria-label="Skin condition explorer">
      <div className="guide-copy">
        <p className="eyebrow"><span />Explore skin in 3D</p>
        <div className="topic-choices">{topics.map(t => <button key={t.id} type="button" aria-pressed={active === t.id} onClick={() => setActive(t.id)}>{t.name}</button>)}</div>
        <div aria-live="polite"><h2>{topic.title}</h2><p>{topic.body}</p></div>
        <a className="text-link" target="_blank" rel="noreferrer" href={topic.url}>{topic.source}<ArrowUpRight size={15} /></a>
      </div>
      <Suspense fallback={<div className="skin-view" role="status">Loading 3D model...</div>}><SkinViewer sceneId={active} title={topic.title} /></Suspense>
    </section>
    <p className="guide-note">These simplified models show examples. Skin conditions vary in appearance. A clinician can assess symptoms and advise on treatment.</p>
    <section id="ingredients">
      <div className="guide-heading">
        <div><h2>What’s in the pack?</h2><p>Find the composition listed on each product’s packaging.</p></div>
        <label className="search-field"><Search size={19} /><input aria-label="Search medicines and ingredients" type="search" placeholder="Search by name, ingredient or SKU" value={term} onChange={e => { setTerm(e.target.value); setLimit(6) }} /></label>
      </div>
      <p className="guide-note" role="status">{results.length} {results.length === 1 ? 'match' : 'matches'} · Check the current pack and leaflet for the complete ingredient list and strength.</p>
      <div className="ingredient-list">
        {results.slice(0,limit).map(product => <article key={product.id}>
          <Picture src={product.image} alt={product.name + ' packaging'} />
          <div>
            <small>{product.sku}{product.pack && ' · ' + product.pack}</small>
            <h3>{product.name}</h3>
            <p>{product.composition || 'Ask the distributor for the current label.'}</p>
            <button className="text-link" onClick={() => open(product.id)}>View pack <ArrowRight size={15} /></button>
          </div>
        </article>)}
      </div>
      {!results.length && <button className="button secondary" onClick={() => setTerm('')}>Clear search</button>}
      {results.length > limit && <button className="button secondary load-more" onClick={() => setLimit(limit + 6)}>Show more medicines</button>}
      <Link className="button primary load-more" to="/products">Browse all products <ArrowRight size={16} /></Link>
    </section>
  </div>
}
