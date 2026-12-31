import Contact from './Contact'
import MedicineGuide from './MedicineGuide'
import { MobileMenu } from './MobileMenu'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BadgeCheck, Quote, Check, ChevronDown, Grid2X2, List, Menu, Minus,
  Plus, Search, ShoppingBag, ShoppingCart, UserRound, Tags, SlidersHorizontal, Star, Trash2,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { canAccess, cartLines, publicProducts, useCms, usePreview } from './cms'
import { shoppingCopy, format, money, orderAmounts, productCount, safeHref, safeImage, wholesalePrice } from './domain'
import type { CmsSection, CmsState, LinkItem, Product, QuoteContact } from './domain'
import { Brand, CmsIcon, CompanyMark, Dialog, Field, Picture, Select, ThemeToggle, Toggle, useSmoothScroll } from './ui'

type Bag = Record<string, number>
function CompanySlider({ state, active, select }: { state: CmsState; active: string; select: (id: string) => void }) {
  const companies = state.companies.filter(company => company.visible)
  if (!companies.length) return null
  return <div className="company-window" role="region" aria-label="Company logos">
    {[false, true].map(clone => <div key={String(clone)} className="company-grid" aria-hidden={clone || undefined}
      style={{ animationDuration: Math.max(24, companies.length * 8) + 's' }}>
      {companies.map(item => <button className="company-card" type="button" aria-pressed={active === item.id}
        tabIndex={clone ? -1 : 0} aria-label={format(state.copy.shopCompany, { company: item.name })} key={item.id}
        onClick={() => select(active === item.id ? '' : item.id)}>
        <CompanyMark company={item} /><strong title={item.tagline}>{item.name}</strong>
      </button>)}
    </div>)}
  </div>
}

const bagKey = 'derma-wholesale:bag'
const Ebook = lazy(() => import('./Ebook'))
const maximum = 9999
type Sort = 'featured' | 'discount' | 'price' | 'desc' | 'az'
type Panel = 'search' | 'cart' | 'menu' | 'product'
type StateCopy = CmsState['copy']

function loadBag(): Bag {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(bagKey) ?? '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    return Object.fromEntries(Object.entries(value).filter(([, qty]) => Number.isInteger(qty) && qty >= 1 && qty <= maximum))
  } catch { return {} }
}

function ProductPrice({ product, state }: { product: Product; state: CmsState }) {
  return product.mrp === 0
    ? <span className="price-request">{state.copy.pricePending}</span>
    : <span className="product-price mono"><strong>{money(wholesalePrice(product), state.settings.currency)}</strong>
      {product.discount > 0 && <del aria-label={state.copy.mrp}>{money(product.mrp, state.settings.currency)}</del>}
    </span>
}

function Action({ link, quote, className = '', children }: { link: LinkItem; quote: () => void; className?: string; children?: ReactNode }) {
  if (!link.label) return null
  return link.href === '#quote'
    ? <button type="button" className={className} onClick={quote}>{link.label}{children}</button>
    : <a className={className} href={safeHref(link.href)}>{link.label}{children}</a>
}

function Heading({ section }: { section: CmsSection }) {
  return <div className="section-heading">{section.eyebrow && <p className="eyebrow"><span />{section.eyebrow}</p>}<h2>{section.title}</h2>{section.description && <p>{section.description}</p>}</div>
}

function Reviews({ state, section }: { state: CmsState; section: CmsSection }) {
  const [position, setPosition] = useState(0)
  const reviews = state.testimonials
  if (!reviews.length) return null
  const index = position % reviews.length
  const review = reviews[index]
  return <section id="testimonials" className="reviews">
    <Heading section={section} />
    <div className="review-body" aria-live="polite">
      <Quote aria-hidden="true" size={44} strokeWidth={1.4} />
      <div className="review-stars" aria-label={review.rating + ' out of 5 stars'}>{Array.from({ length: Math.max(0, Math.min(5, review.rating)) }, (_, i) => <Star size={16} fill="currentColor" key={i} />)}</div>
      <blockquote>{review.quote}</blockquote>
      <strong>{review.name}</strong><small>{review.company}</small>
    </div>
    {reviews.length > 1 && <div className="review-nav">
      <span>{index + 1} / {reviews.length}</span>
      <button type="button" className="icon-button" aria-label="Previous review" onClick={() => setPosition((index + reviews.length - 1) % reviews.length)}><ArrowLeft size={17} /></button>
      <button type="button" className="icon-button" aria-label="Next review" onClick={() => setPosition((index + 1) % reviews.length)}><ArrowRight size={17} /></button>
    </div>}
  </section>
}

function Hero({ state, quote }: { state: CmsState; quote: () => void }) {
  const reduced = useReducedMotion()
  return (
    <section id="hero" className="wholesale-hero">
      <div className="wholesale-stage">
        <Picture src={state.hero.image} alt={state.hero.imageAlt} className="wholesale-hero-image" eager />
      </div>
      <motion.div className="container hero-inner" initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45 }}>
        <div className="hero-copy">
          {state.hero.badge && <p className="hero-badge"><span />{state.hero.badge}</p>}
          <h1><span>{state.hero.headline}</span> <em>{state.hero.accent}</em></h1>
          {state.hero.summary && <p className="hero-description">{state.hero.summary}</p>}
          <div className="hero-actions">
            <Action className="button primary" link={state.hero.primary} quote={quote}><ArrowRight size={18} /></Action>
            <Action className="button secondary" link={state.hero.secondary} quote={quote}><ArrowUpRight size={17} /></Action>
          </div>
        </div>
        {!!state.hero.cards.length && <div className="hero-floats">
          {state.hero.cards.map((card) => <div className="clinical-float" key={card.id}>
            <span className={'symbol ' + card.tone}><CmsIcon name={card.icon} size={18} /></span>
            <span><strong>{card.title}</strong>{card.description && <small>{card.description}</small>}</span>
          </div>)}
        </div>}
      </motion.div>
    </section>
  )
}

function Quantity({ value, min, change, copy, removable }: { removable?: boolean; value: number; min: number; change: (quantity: number) => void; copy: StateCopy }) {
  return <div className="quantity" aria-label={copy.quantity}>
    <button type="button" className="icon-button" aria-label={copy.decrease} disabled={!removable && value <= min} onClick={() => change(value <= min ? 0 : value - 1)}>{removable && value <= min ? <Trash2 size={14} /> : <Minus size={15} />}</button>
    <input type="number" aria-label={copy.quantity} min={min} max={maximum} value={value} onFocus={event => event.target.select()} onChange={(event) => {
      if (event.target.value) change(Math.max(min, Math.min(maximum, Math.round(Number(event.target.value)))))
    }} className="mono" />
    <button type="button" className="icon-button" aria-label={copy.increase} disabled={value >= maximum} onClick={() => change(value + 1)}><Plus size={15} /></button>
  </div>
}

function ProductDrawer({ product, state, add, close, quote }: { quote: () => void; product: Product; state: CmsState; add: (p: Product, qty: number) => void; close: () => void }) {
  const [quantity, setQuantity] = useState(product.moq)
  const [added, setAdded] = useState(false)
  const copy = { ...shoppingCopy, ...state.copy }
  const company = state.companies.find(({ id }) => id === product.companyId)
  const enabled = product.inStock || product.availabilityPending
  return (
    <Dialog kind="drawer" title={product.name} onClose={close} closeLabel={copy.close}>
      <Picture src={product.image} alt={product.name} className="detail-photo" />
      <p className="product-company">{company?.name}</p>
      <p className="muted">{product.pack}</p>
      <div className="detail-price"><ProductPrice product={product} state={state} /><span className={'status-pill ' + (product.inStock ? 'mint' : product.availabilityPending ? 'clinical' : 'coral')}>{product.inStock ? copy.available : product.availabilityPending ? copy.availabilityPending : copy.outOfStock}</span></div>
      {(product.samplePrice || product.sampleStock) && <p className="sample-note">Sample pricing and availability for preview.</p>}
      <dl className="detail-spec">
        {[[copy.sku, product.sku], [copy.batch, product.batch], [copy.moq, product.moq], [copy.composition, product.composition], [copy.details, product.description], [copy.usage, product.usage]].filter(([, value]) => value !== '').map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <div className="detail-actions">
        <Quantity min={product.moq} value={Math.max(product.moq, quantity)} change={setQuantity} copy={copy} />
        <button className="button primary" disabled={!enabled} onClick={() => { add(product, quantity); setAdded(true) }}>{added ? <Check size={17} /> : <Plus size={17} />}{enabled ? added ? copy.added : copy.add : copy.outOfStock}</button>
      </div>
      {added && <button className="button primary full" onClick={quote}>{copy.viewCart} <ArrowRight size={17} /></button>}
    </Dialog>
  )
}

function QuoteDrawer({ state, bag, change, clear, close }: { state: CmsState; bag: Bag; change: (id: string, quantity: number) => void; clear: () => void; close: () => void }) {
  const { submitQuote } = useCms()
  const [success, setSuccess] = useState('')
  const [checkout, setCheckout] = useState(false)
  const [working, setWorking] = useState(false)
  const [details, setDetails] = useState<Record<string, string>>({})
  const [error, setError] = useState(false)
  const { settings } = state
  const copy = { ...shoppingCopy, ...state.copy }
  const lines = cartLines(state, bag)
  const pricingConfirmed = lines.every((line) => line.mrp > 0)
  const totals = orderAmounts(lines, settings.taxPercent)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const contact = Object.fromEntries(['organization', 'contact', 'phone', 'city', 'license'].map((field) => [field, String(data.get(field) ?? '').trim()])) as unknown as QuoteContact
    if (working) return
    setWorking(true)
    const order = await submitQuote(contact, bag)
    setWorking(false)
    if (!order) { setError(true); return }
    setError(false)
    setSuccess(order.id)
    clear()
  }
  return (
    <Dialog kind="drawer" title={copy.bag} onClose={close} closeLabel={copy.close}>
      {(success || lines.length > 0) && <ol className="order-progress">
        {[copy.reviewCart, copy.businessDetails, copy.confirmation].map((step,i) => <li key={step} aria-current={i === (success ? 2 : checkout ? 1 : 0) ? 'step' : undefined}>{i + 1}. {step}</li>)}
      </ol>}
      {success ? <div className="empty-state"><span className="symbol mint"><BadgeCheck size={24} /></span><h3>{copy.quoteSuccess}</h3><p className="mono">{format(copy.quoteReference, { id: success })}</p><p>{copy.nextSteps}</p><button className="button primary" onClick={close}>{copy.close}</button></div>
        : !lines.length ? <div className="empty-state"><span className="symbol mint"><ShoppingBag size={24} /></span><p>{copy.emptyCart}</p><a href="#catalog" className="button primary" onClick={close}>{copy.browse}<ArrowRight size={17} /></a></div>
          : <>
            {lines.some(line => line.samplePrice) && <p className="sample-note">This preview includes sample prices. No payment is collected.</p>}
            {!checkout && <ul className="cart-list">
              {lines.map((line) => {
                const product = state.products.find(({ id }) => id === line.productId)!
                return <li className="cart-line" key={line.productId}>
                  <Picture src={product.image} />
                  <div><strong>{line.name}</strong><small className="mono">{line.sku}</small><span>{line.mrp ? money(line.unit * line.quantity, settings.currency) : copy.pricePending}</span></div>
                  <Quantity value={line.quantity} min={product.moq} change={(quantity) => change(line.productId, quantity)} copy={copy} />
                  <button type="button" className="icon-button" aria-label={copy.remove + ' ' + line.name} onClick={() => change(line.productId, 0)}><Trash2 size={16} /></button>
                </li>
              })}
            </ul>}
            <dl className="cart-totals">
              {pricingConfirmed ? [[copy.subtotal, totals.subtotal], [copy.savings, totals.savings], [format(copy.tax, { tax: settings.taxPercent }), totals.tax], [copy.total, totals.total]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="mono">{money(Number(value), settings.currency)}</dd></div>)
                : <div><dt>{copy.pendingTotals}</dt><dd>{copy.pricePending}</dd></div>}
            </dl>
            {!checkout ? <div className="form-stack">
              <button className="button primary full" onClick={() => setCheckout(true)}>{copy.continueToDetails} <ArrowRight size={16} /></button>
              <button className="button secondary full" onClick={close}>{copy.continueShopping}</button>
            </div> : <form onSubmit={submit} className="quote-form form-stack" onChange={event => {
              const input = event.target
              if (!(input instanceof HTMLInputElement)) return
              setDetails(previous => ({ ...previous, [input.name]: input.value }))
            }}>
              <button className="text-link" type="button" onClick={() => setCheckout(false)}>← {copy.editCart}</button>
              <h3>{copy.quote}</h3><p className="muted">{copy.quoteIntro}</p>
              <Field label={copy.organization} name="organization" defaultValue={details.organization} autoComplete="organization" required maxLength={140} />
              <div className="form-grid">
                <Field label={copy.contact} name="contact" defaultValue={details.contact} autoComplete="name" required maxLength={100} />
                <Field label={copy.phone} name="phone" defaultValue={details.phone} type="tel" autoComplete="tel" required minLength={7} maxLength={30} pattern="(?:[ +\(\)\-]*[0-9]){7,15}[ +\(\)\-]*" title="Enter a phone number with 7 to 15 digits" />
                <Field label={copy.city} name="city" defaultValue={details.city} autoComplete="address-level2" required maxLength={90} />
                <Field label={copy.license} name="license" defaultValue={details.license} maxLength={80} />
              </div>
              {error && <p className="form-error" role="alert">{copy.quoteError}</p>}
              <button className="button primary full" type="submit" disabled={working}>{working ? 'Submitting…' : copy.quote}<ArrowRight size={18} /></button>
            </form>}
          </>}
    </Dialog>
  )
}

function searchProducts(products: Product[], state: CmsState, query: string) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  return products.filter((product) => {
    const company = state.companies.find(({ id }) => id === product.companyId)?.name ?? ''
    const index = [product.name, company, product.sku, product.composition, product.pack].join(' ').toLowerCase()
    return terms.every((term) => index.includes(term))
  })
}

function SearchDrawer({ state, products, close, open }: { state: CmsState; products: Product[]; close: () => void; open: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const matches = searchProducts(products, state, query)
  return <Dialog title={state.copy.search} onClose={close} focus={input} closeLabel={state.copy.close}>
    <label className="search-field"><Search size={19} /><input ref={input} aria-label={state.copy.search} type="search" placeholder={state.copy.searchPlaceholder} value={query} onChange={(event) => setQuery(event.target.value)} /></label>
    <div className="catalog-meta"><p aria-live="polite">{productCount(matches.length, state.copy.count)}</p>
      <a href={'/products?q=' + encodeURIComponent(query)} className="text-link">{state.copy.viewAllResults ?? shoppingCopy.viewAllResults} <ArrowRight size={15} /></a>
    </div>
    {matches.length ? <div className="search-results">{matches.map((product) => <button type="button" className="search-result" onClick={() => open(product.id)} key={product.id}>
      <Picture src={product.image} /><span><strong>{product.name}</strong><small className="mono">{product.sku} {product.pack}</small></span><ArrowRight size={17} />
    </button>)}</div> : <p className="muted">{state.copy.noResults}</p>}
  </Dialog>
}

function Faq({ state }: { state: CmsState }) {
  const [open, setOpen] = useState<string | null>(null)
  const reduced = useReducedMotion()
  return <div className="faq-list">
    {state.faqs.map((faq) => <div className="faq-item" key={faq.id}>
      <h3><button type="button" aria-expanded={open === faq.id} aria-controls={'answer-' + faq.id} onClick={() => setOpen(open === faq.id ? null : faq.id)}>{faq.question}<ChevronDown size={19} /></button></h3>
      <div id={'answer-' + faq.id}><AnimatePresence initial={false}>{open === faq.id && <motion.div className="faq-answer" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduced ? 0 : .24 }}><p>{faq.answer}</p></motion.div>}</AnimatePresence></div>
    </div>)}
  </div>
}

export default function Storefront() {
  const { state: liveState, user, notify } = useCms()
  const location = useLocation()
  const preview = new URLSearchParams(location.search).has('preview') && !!user && canAccess(user.role, 'landing')
  const state = usePreview(liveState, preview)
  const { settings } = state
  const copy = { ...shoppingCopy, ...state.copy }
  const [panel, setPanel] = useState<Panel | null>(null)
  const [productId, setProductId] = useState('')
  const [bag, setBag] = useState(loadBag)
  const [company, setCompany] = useState('')
  const [category, setCategory] = useState(() => new URLSearchParams(location.search).get('category') || '')
  const [sort, setSort] = useState<Sort>('featured')
  const [discount, setDiscount] = useState(false)
  const [stock, setStock] = useState(false)
  const full = location.pathname === '/products'
  const ebook = location.pathname === '/ebook'
  const [query, setQuery] = useState(() => full ? new URLSearchParams(location.search).get('q') || '' : '')
  const [priceCap, setPriceCap] = useState('')
  const [onlyCart, setOnlyCart] = useState(false)
  const [listView, setListView] = useState(false)
  const reduced = useReducedMotion()

  const available = publicProducts(state)
  const companies = state.companies.filter(({ visible }) => visible)
  const categories = state.categories.filter(({ visible }) => visible)
  const activeCompany = companies.some(({ id }) => id === company) ? company : ''
  const activeCategory = categories.some(({ id }) => id === category) ? category : ''
  const filtered = searchProducts(available, state, query).filter((product) => (!onlyCart || !!bag[product.id]) && (!priceCap || (product.mrp && wholesalePrice(product) <= Number(priceCap) * 100)) && (!activeCompany || activeCompany === product.companyId) &&
    (!activeCategory || activeCategory === product.categoryId) && (!discount || product.discount > 0) && (!stock || product.inStock))
    .sort((a, b) => sort === 'az' ? a.name.localeCompare(b.name) : sort === 'desc' ? wholesalePrice(b) - wholesalePrice(a) : sort === 'price' ? (a.mrp ? wholesalePrice(a) : Infinity) - (b.mrp ? wholesalePrice(b) : Infinity) || 0 :
      sort === 'discount' ? b.discount - a.discount : Number(b.featured) - Number(a.featured))
  const selected = available.find(({ id }) => productId === id)
  const scroll = useSmoothScroll(panel !== null && (panel !== 'product' || !!selected))
  const lines = cartLines(state, bag)
  const units = lines.reduce((sum, line) => sum + line.quantity, 0)
  const hasSamples = available.some(p => p.samplePrice || p.sampleStock)
  const categorySection = state.sections.find(section => section.id === 'categories')!
  const catalogSection = state.sections.find(section => section.id === 'catalog')!
  const combined = full || (catalogSection.visible && state.sections.indexOf(categorySection) + 1 === state.sections.indexOf(catalogSection))
  const activeBag = Object.fromEntries(lines.map((line) => [line.productId, line.quantity]))

  useEffect(() => {
    const id = location.hash.slice(1)
    if (!id) { window.scrollTo({ top: 0, behavior: 'instant' }); return }
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView())
    return () => cancelAnimationFrame(frame)
  }, [location.hash, location.pathname])
  useEffect(() => {
    try { localStorage.setItem(bagKey, JSON.stringify(bag)) } catch { /* The current tab keeps its cart. */ }
  }, [bag])
  useEffect(() => {
    document.title = full ? 'All products | ' + settings.seoTitle : ebook ? 'Catalogue E-Book | ' + settings.seoTitle : settings.seoTitle
    document.body.dataset.storefrontTheme = settings.theme
    document.querySelector('meta[name="description"]')?.setAttribute('content', settings.seoDescription)
    document.querySelector('link[rel="icon"]')?.setAttribute('href', safeImage(settings.icon) || '/favicon.svg')
    return () => { delete document.body.dataset.storefrontTheme }
  }, [settings, full, ebook])

  const close = () => setPanel(null)
  const quote = () => setPanel('cart')
  const open = (id: string) => { setProductId(id); setPanel('product') }
  const change = (id: string, quantity: number) => setBag((previous) => {
    const next = { ...previous }
    if (quantity > 0) next[id] = quantity
    else delete next[id]
    return next
  })
  const add = (product: Product, quantity: number) => {
    if (!product.inStock && !product.availabilityPending) return
    setBag((previous) => ({ ...previous, [product.id]: Math.min(maximum, (previous[product.id] ?? 0) + Math.max(product.moq, quantity)) }))
    if (panel) notify(copy.added)
  }
  const filter = (kind: 'company' | 'category', id: string, jump = false) => {
    if (kind === 'company') { setCompany(id); if (jump) { setCategory(''); setStock(false); setDiscount(false) } }
    else setCategory(id)
    if (jump) {
      const catalog = document.getElementById('catalog')
      if (catalog) {
        if (scroll.current) scroll.current.scrollTo(catalog, { offset: -90 })
        else catalog.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' })
      }
    }
  }
  const reset = () => { setCompany(''); setCategory(''); setDiscount(false); setStock(false); setSort('featured'); setQuery(''); setPriceCap(''); setOnlyCart(false) }
  const withContact = settings.nav.some((link) => link.href === '/contact') ? settings.nav : [...settings.nav, { label: 'Contact', href: '/contact' }]
  const headerLinks = withContact.some((link) => link.href === '/ebook')
    ? withContact
    : (() => {
        const idx = withContact.findIndex((link) => link.href === '/products')
        const next = [...withContact]
        next.splice(idx >= 0 ? idx + 1 : 0, 0, { label: 'E-Book', href: '/ebook' })
        return next
      })()
  const allowedLinks = (links: LinkItem[]) => links.filter(({ href }) => !href.startsWith('#') || ['#quote', '#top', '#', ...state.sections.filter(({ visible }) => visible).map(({ id }) => '#' + id)].includes(href))
  const nav = (links: LinkItem[], onSelect: () => void = () => {}) => allowedLinks(links).map((link, index) => link.href === '#quote'
    ? <button key={index} type="button" onClick={quote}>{link.label}</button>
    : link.href.startsWith('/')
      ? <Link to={link.href} key={index} onClick={onSelect}>{link.label}</Link>
      : <a href={location.pathname !== '/' && link.href.startsWith('#') && (!full || (link.href !== '#catalog' && link.href !== '#categories')) ? '/' + safeHref(link.href) : safeHref(link.href)} key={index} onClick={onSelect}>{link.label}</a>)

  const filters = (
        <LayoutGroup><div className="category-filters">
          <button type="button" className="filter" onClick={() => filter('category', '')} aria-pressed={!activeCategory}>
            {!activeCategory && <motion.span className="filter-selection" layoutId={reduced ? undefined : 'category-filter'} />}<Grid2X2 size={16} /><span>{copy.all}</span>
          </button>
          {categories.map((item) => <button type="button" className={'filter ' + item.tone} key={item.id} onClick={() => filter('category', activeCategory === item.id ? '' : item.id, !combined)} aria-pressed={activeCategory === item.id}>
            {activeCategory === item.id && <motion.span className="filter-selection" layoutId={reduced ? undefined : 'category-filter'} />}<CmsIcon name={item.icon} size={16} /><span>{item.name}</span>
          </button>)}
        </div></LayoutGroup>
  )
  const renderSection = (section: CmsSection) => {
    switch (section.id) {
      case 'announcement': return <section id="announcement" className="wholesale-announcement" key={section.id}><div className="container"><Tags size={17} /><span>{state.announcement.text}</span><Action link={state.announcement.link} quote={quote} className="announcement-link"><ArrowRight size={14} /></Action></div></section>
      case 'hero': return <Hero key={section.id} state={state} quote={quote} />
      case 'companies': return <section key={section.id} id="companies" className="company-section">
        <div className="container"><Heading section={section} /><CompanySlider state={state} active={activeCompany} select={id => filter('company', id, true)} /></div></section>
      case 'categories': return combined ? null : <section key={section.id} id="categories" className="container category-section"><Heading section={section} />{filters}</section>
      case 'catalog': return <section id="catalog" className="container catalog-section" key={section.id}>
        {full && <Link className="text-link back-home" to="/">← {copy.backHome}</Link>}
        <div className="catalog-heading">
          {full ? <h1>{copy.all}</h1> : <Heading section={section} />}
          <div className="catalog-sort">

            
          </div>
        </div>
<div className="catalog-controls">
          {full && <div className="product-searchbar">
          <label className="search-field"><input aria-label="Search all products" type="search" placeholder={copy.searchPlaceholder} value={query} onChange={e => setQuery(e.target.value)} /></label>
          <button className="icon-button" aria-pressed={!listView} aria-label="Grid view" onClick={() => setListView(false)}><Grid2X2 size={17} /></button>
          <button className="icon-button" aria-pressed={listView} aria-label="List view" onClick={() => setListView(true)}><List size={18} /></button>
        </div>}
        {combined && categorySection.visible && <div id="categories">
          {(categorySection.title || categorySection.eyebrow || categorySection.description) && <Heading section={categorySection} />}
          {filters}
        </div>}
        <div className="catalog-tools">
          <span className="filter-icon"><SlidersHorizontal size={18} /></span>
          <Select compact label={copy.sort} value={sort} set={(value) => { setSort(value as Sort) }}>
            <option value="featured">{copy.featured}</option><option value="discount">{copy.discountSort}</option>
            <option value="price">{copy.priceSort}</option><option value="desc">{copy.priceDescending}</option><option value="az">{copy.sortName}</option>
            </Select>
          <Select compact label={copy.company} value={activeCompany} set={(id) => filter('company', id)}><option value="">{copy.allCompanies}</option>{companies.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select>
          {!categorySection.visible && <Select compact label={copy.category} value={activeCategory} set={(id) => filter('category', id)}><option value="">{copy.all}</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select>}
          <Toggle label={copy.discountOnly} checked={discount} set={(value) => { setDiscount(value) }} />
          <Toggle label={copy.inStockOnly} checked={stock} set={(value) => { setStock(value) }} />
          {full && <><Toggle label={copy.inCart} checked={onlyCart} set={setOnlyCart} />
            <label className="field compact-field"><span>{copy.maxPrice} ({settings.currency})</span><input type="number" min="0" step=".01" placeholder="Any" value={priceCap} onChange={e => setPriceCap(e.target.value)} /></label></>}
          <p className="results-count" aria-live="polite">{productCount(filtered.length, copy.count)}</p>
          {(query || priceCap || onlyCart || activeCompany || activeCategory || discount || stock || sort !== 'featured') && <button className="text-link" onClick={reset}>{copy.reset}</button>}
        </div>
</div>
        {hasSamples && <p className="sample-note">Sample prices and stock for preview. Final rates and availability are confirmed by quote.</p>}
        {!filtered.length ? <div className="empty-catalog"><Search size={23} /><p>{copy.noResults}</p><button className="button secondary" onClick={reset}>{copy.reset}</button></div> :
          <motion.div className={'wholesale-grid' + (full && listView ? ' product-list' : '')} layout={!reduced}>
            <AnimatePresence initial={false} mode="popLayout">
              {filtered.slice(0, full ? filtered.length : 4).map((product) => {
                const companyName = companies.find(({ id }) => id === product.companyId)?.name
                const enabled = product.inStock || product.availabilityPending
                return <motion.article className="wholesale-product" key={product.id} layout={!reduced}
                  initial={{ opacity: 0, y: reduced ? 0 : 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .19 }}>
                  <button type="button" className="product-visual" aria-label={product.name + ' · ' + copy.details} onClick={() => open(product.id)}>
                    <Picture src={product.image} alt={product.name} />
                    {product.discount > 0 && <span className="discount-badge mono">{format(copy.discount, { discount: product.discount })}</span>}
                    <span className="product-open"><ArrowUpRight size={16} /></span>
                  </button>
                  <div className="wholesale-product-info">
                    {companyName && <p className="product-company">{companyName}</p>}
                    <h3><button type="button" onClick={() => open(product.id)}>{product.name}</button></h3>
                    <p className="product-pack">{product.pack ? product.pack + ' · ' : ''}<span className="mono">{product.sku}</span></p>
                    {full && <p className="product-salt">{product.composition}</p>}
                    <div className="product-card-price"><ProductPrice product={product} state={state} /></div>
                    {activeBag[product.id] ? <div className="card-stepper">
                      <Quantity removable min={product.moq} value={activeBag[product.id]} change={qty => change(product.id, qty)} copy={copy} />
                      <button type="button" className="text-link" onClick={quote}>{copy.viewCart} <ArrowRight size={14} /></button>
                    </div> : <button type="button" className="button order-add" disabled={!enabled} onClick={() => add(product, product.moq)}>
                      {enabled ? copy.add : copy.outOfStock} {enabled && <Plus size={16} />}
                    </button>}
                  </div>
                </motion.article>
              })}
            </AnimatePresence>
          </motion.div>}
        {!full && <Link className="button secondary load-more" to="/products" onClick={reset}>{copy.viewAllProducts} <ArrowRight size={16} /></Link>}
      </section>
      case 'trust': return <section id="trust" key={section.id} className="trade-trust"><div className="container section-pad"><Heading section={section} /><div className="trade-card-grid">
        {state.trust.map((card) => <article className="trade-card" key={card.id}><span className={'symbol ' + card.tone}><CmsIcon name={card.icon} /></span><h3>{card.title}</h3><p>{card.description}</p></article>)}
      </div></div></section>
      case 'testimonials': return state.testimonials.length > 0 && <div className="container section-pad" key={section.id}><Reviews state={state} section={section} /></div>
      case 'faq': return <section id="faq" key={section.id} className="container wholesale-faq section-pad"><Heading section={section} /><Faq state={state} /></section>
      case 'cta': return <section id="cta" key={section.id} className="container wholesale-cta">
        <Heading section={section} />
        <Action className="button primary" link={state.cta} quote={quote}><ArrowRight size={18} /></Action>
      </section>
    }
  }

  const sections = state.sections.filter(({ visible, id }) => visible && (id !== 'testimonials' || state.testimonials.length))
  const homepage = () => sections.map((section, i) => {
    if (section.id === 'faq' && sections[i-1]?.id === 'testimonials') return null
    if (section.id !== 'testimonials' || sections[i+1]?.id !== 'faq') return renderSection(section)
    return <div key="reviews-faq" className="container reviews-faq section-pad">
      <Reviews state={state} section={section} />
      <section id="faq"><Heading section={sections[i+1]} /><Faq state={state} /></section>
    </div>
  })

  return (
    <>
      <div id="top" />
      <a className="skip-link" href="#main">{copy.skip}</a>
      <header className="site-header">
        <div className="container nav-wrap">
          <Brand settings={settings} home={location.pathname !== '/' ? "/" : "#top"} />
          <nav className="desktop-nav" aria-label={copy.menu}>{nav(headerLinks)}</nav>
          <div className="nav-actions">
            <ThemeToggle />
            <button className="bag-trigger" type="button" onClick={quote} aria-label={copy.bag + ' (' + units + ')'}><ShoppingCart size={17} /><span className="bag-label">{copy.bag}</span><span className="bag-count mono">{units}</span></button>
            <Link className="admin-login-link" to="/admin/login"><UserRound size={17} />{copy.admin}</Link>
            <button className="icon-button menu-trigger" onClick={() => setPanel('menu')} aria-label={copy.menu}><Menu size={21} /></button>
          </div>
        </div>
      </header>
      <main id="main" className={full ? 'products-page' : ebook ? 'ebook-main' : 'home-page'}>{location.pathname === '/contact' ? <Contact quote={quote} /> : location.pathname === '/medicine-guide' ? <MedicineGuide products={available} state={state} open={open} /> : ebook ? <Suspense fallback={<p className="route-loading" role="status">Loading catalogue e-book…</p>}><Ebook products={available} state={state} bag={activeBag} add={add} change={change} open={open} quote={quote} /></Suspense> : full ? renderSection(catalogSection) : homepage()}</main>
      {!!units && !panel && <button type="button" className="cart-dock" onClick={quote}>
        <ShoppingCart size={17} /> {units} {units === 1 ? 'item' : 'items'}
        {lines.every(line => line.mrp > 0) && <strong>{money(orderAmounts(lines, settings.taxPercent).total, settings.currency)}</strong>}
        <span>{copy.viewCart} <ArrowRight size={15} /></span>
      </button>}
      <div className="floating-theme-toggle"><ThemeToggle /></div>
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-intro"><Brand settings={settings} home={location.pathname !== '/' ? "/" : "#top"} /><p className="footer-bio">{settings.footerBio}</p></div>
            <div className="footer-links"><h2>{catalogSection.title || copy.all}</h2>
              <a href="/products">{copy.all}</a>
              {categories.map(c => <a key={c.id} href={'/products?category=' + encodeURIComponent(c.id)}>{c.name}</a>)}
            </div>
            <div className="footer-links"><h2>{copy.quickLinks}</h2>{nav(settings.footerLinks)}</div>
            <div className="footer-links"><h2>Support</h2>
              <Link to="/contact">{copy.contactUs}</Link>
              <Link to="/ebook">Catalogue E-Book</Link>
              <Link to="/medicine-guide">Medicine guide</Link>
              <button type="button" onClick={quote}>{copy.bag}</button>
              {settings.phone && <a href={safeHref('tel:' + settings.phone)}>{copy.phone} · {settings.phone}</a>}
              {settings.email && <a href={safeHref('mailto:' + settings.email)}>{settings.email}</a>}
              {/^[1-9]\d{7,14}$/.test(settings.whatsapp) && <a href={'https://wa.me/' + settings.whatsapp} target="_blank" rel="noreferrer">{copy.whatsapp}<ArrowUpRight size={14} /></a>}
              {settings.address && <address>{settings.address}</address>}
            </div>
          </div>
          <div className="footer-licenses">
              {[[copy.drugLicense, settings.drugLicense], [copy.gst, settings.gst], [copy.wholesale, settings.wholesaleId]].map(([label, value]) => value && <p key={label}>{label} <span className="mono">{value}</span></p>)}
              {settings.demoNotice && <p>{settings.demoNotice}</p>}
          </div>
          <div className="footer-bottom"><p>{format(settings.copyright, { year: new Date().getFullYear() })}</p><Link to="/admin/login">{copy.admin}<ArrowUpRight size={13} /></Link></div>
        </div>
      </footer>
      {panel === 'search' && <SearchDrawer state={state} products={available} close={close} open={open} />}
      {panel === 'cart' && <QuoteDrawer state={state} bag={activeBag} change={change} clear={() => setBag({})} close={close} />}
      {panel === 'product' && selected && <ProductDrawer key={selected.id} product={selected} state={state} add={add} quote={quote} close={close} />}
      {panel === 'menu' && (
        <MobileMenu
          state={state}
          links={allowedLinks(headerLinks)}
          categories={categories}
          productTotal={available.length}
          units={units}
          closeLabel={copy.close}
          adminLabel={copy.admin}
          cartLabel={copy.bag}
          searchLabel={copy.search}
          onClose={close}
          onOpenSearch={() => setPanel('search')}
          onOpenCart={quote}
        />
      )}
    </>
  )
}



