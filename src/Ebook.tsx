import './ebook.css'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { useReducedMotion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, BookOpen, ChevronLeft, ChevronRight, List, Maximize2,
  Minimize2, Minus, Pencil, Plus, RotateCcw, Search, Trash2,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { emptyProduct, moveItem, ProductEditor } from './AdminCatalog'
import { canAccess, useCms } from './cms'
import { EbookMobileBook } from './EbookMobileBook'
import { buildEbookPages, buildEbookSheets, padPage } from './ebookData'
import type { EbookPage } from './ebookData'
import { format, money, safeHref, safeImage, shoppingCopy, uid, wholesalePrice } from './domain'
import type { CmsState, Product } from './domain'
import { CmsIcon, CompanyMark, Confirm, DermaLogo, Dialog, Picture } from './ui'

interface EbookProps {
  products: Product[]
  state: CmsState
  bag: Record<string, number>
  add: (product: Product, quantity: number) => void
  change: (id: string, quantity: number) => void
  open: (id: string) => void
  quote: () => void
}

function isInteractive(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest('button, a, input, select, textarea, label, .ebook-no-flip'))
}

function nextSku(products: Product[]) {
  const max = products.reduce((highest, p) => {
    const match = /^DS-(\d+)$/i.exec(p.sku.trim())
    return match ? Math.max(highest, Number(match[1])) : highest
  }, 0)
  return 'DS-' + String(max + 1).padStart(3, '0')
}

function CoverFace({
  state, productCount, brandCount, categoryCount, onOpen,
}: {
  state: CmsState; productCount: number; brandCount: number; categoryCount: number; onOpen: () => void
}) {
  const { settings } = state
  return (
    <div className="ebook-cover">
      <span className="ebook-cover-ring" aria-hidden="true" />
      <div className="ebook-cover-top">
        <span className="ebook-cover-brand">
          <DermaLogo size={36} />
          <span>{settings.name} <em>{settings.accent}</em></span>
        </span>
      </div>
      <div className="ebook-cover-main">
        <p className="ebook-cover-kicker"><BookOpen size={13} /> Wholesale Product E-Book</p>
        <h2>Catalogue <span>Edition {new Date().getFullYear()}</span></h2>
        <p>{settings.footerBio || 'Multi-brand dermatology and pharmaceutical catalogue for pharmacies, clinics, and healthcare buyers.'}</p>
      </div>
      <div className="ebook-cover-bottom">
        <div className="ebook-cover-stats">
          <div><strong className="mono">{productCount}</strong><small>Products</small></div>
          <div><strong className="mono">{brandCount}</strong><small>Brands</small></div>
          <div><strong className="mono">{categoryCount}</strong><small>Categories</small></div>
        </div>
        <button type="button" className="button ebook-cover-cta" onClick={onOpen}>
          Open Catalogue <ArrowRight size={17} />
        </button>
        <p className="ebook-cover-foot">Flip pages with arrows, click corners, or swipe left/right.</p>
      </div>
    </div>
  )
}

function TocFace({
  page, state, onJump, canEdit, onAddPage, onOpenSearch, categoryJumps,
}: {
  page: Extract<EbookPage, { kind: 'toc' }>
  state: CmsState
  onJump: (pageIndex: number) => void
  canEdit: boolean
  onAddPage: () => void
  onOpenSearch: () => void
  categoryJumps: { id: string; name: string; count: number; firstPage: number }[]
}) {
  const brandTitle = state.settings.name + ' ' + state.settings.accent
  const firstIdx = page.items[0] ? padPage(page.items[0].index + 1) : '00'
  const lastIdx = page.items.length ? padPage(page.items[page.items.length - 1].index + 1) : '00'
  return (
    <div className="ebook-inner-page">
      <header className="ebook-running-head">
        <span className="ebook-head-left">{brandTitle}</span>
        <span>{page.part === 1 ? 'Table of Contents' : 'Index (Continued)'}</span>
      </header>
      <div className="ebook-page-body ebook-toc-body" data-lenis-prevent>
        <div className="ebook-toc-heading">
          <div>
            <h2 className="ebook-toc-title">{page.part === 1 ? 'Contents' : 'More Products'}</h2>
            <p className="ebook-toc-sub">
              {page.totalProducts
                ? page.part === 1
                  ? 'Tap any product to turn straight to its specification page.'
                  : 'Complete listing with direct page jumps across the catalogue.'
                : 'No visible products are currently published.'}
            </p>
          </div>
          {page.items.length > 0 && <span className="ebook-toc-range mono">{firstIdx}–{lastIdx}</span>}
        </div>
        {page.items.length > 0 && (
          <ul className="ebook-toc-list">
            {page.items.map(entry => (
              <li key={entry.product.id}>
                <button
                  type="button"
                  className="ebook-toc-item"
                  onClick={() => onJump(entry.pageNumber)}
                  title={`${entry.product.name}${entry.product.pack ? ' · ' + entry.product.pack : ''}`}
                >
                  <span className="ebook-toc-num mono">{padPage(entry.index + 1)}</span>
                  <span className="ebook-toc-thumb">
                    <Picture src={entry.product.image} alt="" />
                  </span>
                  <span className="ebook-toc-text">
                    <span className="ebook-toc-name">{entry.product.name}</span>
                    {(entry.product.pack || entry.company?.name) && (
                      <span className="ebook-toc-meta">{entry.product.pack || entry.company?.name}</span>
                    )}
                  </span>
                  <span className="ebook-toc-dots" aria-hidden="true" />
                  <span className="ebook-toc-page mono">{padPage(entry.pageNumber)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="ebook-toc-strip">
          {page.part === 1 ? (
            <div className="ebook-toc-cats">
              {categoryJumps.map(cat => (
                <button key={cat.id} type="button" className="ebook-toc-cat-pill" onClick={() => onJump(cat.firstPage)}>
                  <span>{cat.name}</span><strong className="mono">{cat.count}</strong>
                </button>
              ))}
            </div>
          ) : (
            <>
              <span className="ebook-toc-summary mono">
                {page.totalProducts} products{page.totalProducts ? ` · p. 03–${padPage(page.totalProducts + 2)}` : ''}
              </span>
              {canEdit ? (
                <button type="button" className="button secondary ebook-toc-add" onClick={onAddPage}>
                  <Plus size={13} /> Add product page
                </button>
              ) : (
                <button type="button" className="button secondary ebook-toc-add" onClick={onOpenSearch}>
                  <Search size={13} /> Search index
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <footer className="ebook-running-foot">
        <span>Product Index</span>
        <span className="ebook-folio">{padPage(page.pageNumber)}</span>
      </footer>
    </div>
  )
}

function ProductFace({
  page, state, bag, add, change, open, eager, canEdit, onEdit,
}: {
  page: Extract<EbookPage, { kind: 'product' }>
  state: CmsState
  bag: Record<string, number>
  add: (product: Product, quantity: number) => void
  change: (id: string, quantity: number) => void
  open: (id: string) => void
  eager: boolean
  canEdit: boolean
  onEdit: (product: Product) => void
}) {
  const { product, company, category } = page
  const copy = { ...shoppingCopy, ...state.copy }
  const qty = bag[product.id] ?? 0
  const enabled = product.inStock || product.availabilityPending
  const companyLogo = company ? safeImage(company.logo) : ''
  const availability = product.inStock ? copy.available : product.availabilityPending ? copy.availabilityPending : copy.outOfStock
  const tone = category?.tone ?? 'clinical'
  const fallbackOverview = company
    ? `Packaged under the ${category?.name ?? 'wholesale'} range from ${company.name}. Confirm the current pack insert, batch details, and trade rate at quotation.`
    : `Listed under the ${category?.name ?? 'wholesale'} catalogue. Confirm the current pack insert, batch details, and trade rate at quotation.`

  return (
    <div className="ebook-inner-page">
      <header className="ebook-running-head">
        <span className="ebook-head-left">{company?.name || state.settings.name + ' ' + state.settings.accent}</span>
        <div className="ebook-head-right">
          {category && <span className={'ebook-cat-badge ' + tone}><CmsIcon name={category.icon} size={11} /> {category.name}</span>}
          {canEdit && (
            <button type="button" className="ebook-edit-pill" aria-label={'Edit ' + product.name} title="Edit this page" onClick={() => onEdit(product)}>
              <Pencil size={10} /> Edit
            </button>
          )}
        </div>
      </header>
      <div className="ebook-page-body" data-lenis-prevent>
        <div className="ebook-photo-frame">
          <div className="ebook-photo-stage">
            <Picture src={product.image} alt={product.name} eager={eager} />
          </div>
          {product.discount > 0 && (
            <span className="ebook-discount-ribbon mono">{format(copy.discount, { discount: product.discount })}</span>
          )}
          <span className="ebook-page-counter mono">{page.index + 1} / {page.totalProducts}</span>
        </div>

        <div className="ebook-product-head">
          {company && (
            <p className="ebook-company-line">
              {companyLogo && <img className="ebook-company-dot" src={companyLogo} alt="" loading="lazy" />}
              <span>{company.name}</span>
            </p>
          )}
          <h2 className="ebook-product-title">{product.name}</h2>
          <p className="ebook-pack-line">
            {product.pack && <span>{product.pack}</span>}
            <span className="mono">{product.sku}</span>
            <span className={'status-pill ' + (product.inStock ? 'mint' : product.availabilityPending ? 'clinical' : 'coral')}>
              {availability}
            </span>
          </p>
        </div>

        <div className="ebook-composition-box">
          <span className="ebook-section-label">{copy.composition}</span>
          <p>{product.composition || 'Ask the distributor for the current packaging label and composition.'}</p>
        </div>

        <dl className="ebook-spec-grid">
          <div><dt>Pack size</dt><dd>{product.pack || 'Confirm on quote'}</dd></div>
          <div><dt>{copy.sku}</dt><dd className="mono">{product.sku}</dd></div>
          <div><dt>{copy.moq}</dt><dd className="mono">{product.moq} {product.moq === 1 ? 'unit' : 'units'}</dd></div>
          <div><dt>{product.batch ? copy.batch : 'Status'}</dt><dd className={product.batch ? 'mono' : undefined}>{product.batch || availability}</dd></div>
        </dl>

        <div className="ebook-notes-block">
          <span className="ebook-section-label">{product.description ? copy.details : 'Catalogue overview'}</span>
          <p>{product.description || fallbackOverview}</p>
          {product.usage && <p style={{ marginTop: 4 }}><strong>{copy.usage}:</strong> {product.usage}</p>}
        </div>

        <div className="ebook-price-row">
          <div>
            <span className="ebook-section-label">{copy.pricing}</span>
            {product.mrp > 0 ? (
              <div className="ebook-price-main mono">
                <strong>{money(wholesalePrice(product), state.settings.currency)}</strong>
                {product.discount > 0 && <del aria-label={copy.mrp}>{money(product.mrp, state.settings.currency)}</del>}
              </div>
            ) : (
              <strong>{copy.pricePending}</strong>
            )}
          </div>
          {(product.samplePrice || product.sampleStock) && (
            <span className="status-pill clinical">Sample preview</span>
          )}
        </div>

        <div className="ebook-product-actions">
          {qty > 0 ? (
            <div className="ebook-in-cart" aria-label={copy.quantity}>
              <button
                type="button"
                className="ebook-qty-btn"
                aria-label={qty <= product.moq ? copy.remove : copy.decrease}
                onClick={() => change(product.id, qty <= product.moq ? 0 : qty - 1)}
              >
                {qty <= product.moq ? <Trash2 size={14} /> : <Minus size={14} />}
              </button>
              <strong className="mono">{qty}</strong>
              <button
                type="button"
                className="ebook-qty-btn"
                aria-label={copy.increase}
                onClick={() => change(product.id, Math.min(9999, qty + 1))}
              >
                <Plus size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="button primary ebook-add-btn"
              disabled={!enabled}
              onClick={() => add(product, product.moq)}
            >
              {enabled ? <Plus size={15} /> : null}
              {enabled ? copy.add : copy.outOfStock}
            </button>
          )}
          <button type="button" className="button secondary" onClick={() => open(product.id)}>
            Details
          </button>
        </div>
      </div>
      <footer className="ebook-running-foot">
        <span>{state.settings.name} {state.settings.accent} · Catalogue</span>
        <span className="ebook-folio">{padPage(page.pageNumber)}</span>
      </footer>
    </div>
  )
}

function BrandsFace({
  page, state, onJump,
}: {
  page: Extract<EbookPage, { kind: 'brands' }>; state: CmsState; onJump: (pageIndex: number) => void
}) {
  return (
    <div className="ebook-inner-page">
      <header className="ebook-running-head">
        <span>{state.settings.name} {state.settings.accent}</span>
        <span>Brand Directory</span>
      </header>
      <div className="ebook-page-body" data-lenis-prevent>
        <div>
          <h2 className="ebook-toc-title">Partner Companies</h2>
          <p className="ebook-toc-sub">Select any brand to jump to its first listed product page.</p>
        </div>
        <div className="ebook-brand-grid">
          {page.companies.map(({ company, count, firstPage }) => (
            <button key={company.id} type="button" className="ebook-brand-card" onClick={() => onJump(firstPage)}>
              <CompanyMark company={company} />
              <strong>{company.name}</strong>
              <small>{count} {count === 1 ? 'product' : 'products'} · p. {padPage(firstPage)}</small>
            </button>
          ))}
        </div>
      </div>
      <footer className="ebook-running-foot">
        <span>Partner Brands</span>
        <span className="ebook-folio">{padPage(page.pageNumber)}</span>
      </footer>
    </div>
  )
}

function GuideFace({
  page, state, quote,
}: {
  page: Extract<EbookPage, { kind: 'guide' }>; state: CmsState; quote: () => void
}) {
  const { settings } = state
  return (
    <div className="ebook-inner-page">
      <header className="ebook-running-head">
        <span>{settings.name} {settings.accent}</span>
        <span>How to Order</span>
      </header>
      <div className="ebook-page-body" data-lenis-prevent>
        <div>
          <h2 className="ebook-toc-title">Wholesale Ordering Guide</h2>
          <p className="ebook-toc-sub">Request stock confirmation and trade pricing directly from this catalogue.</p>
        </div>
        <ol className="ebook-steps">
          <li>
            <span className="ebook-step-num mono">1</span>
            <div><h3>Select packs & quantities</h3><p>Add products directly from any catalogue page while respecting minimum order quantities.</p></div>
          </li>
          <li>
            <span className="ebook-step-num mono">2</span>
            <div><h3>Submit your quote cart</h3><p>Share your pharmacy or clinic name, contact number, city, and optional GST or license details.</p></div>
          </li>
          <li>
            <span className="ebook-step-num mono">3</span>
            <div><h3>Confirm rates & dispatch</h3><p>Our team verifies batch availability, final wholesale pricing, tax, and delivery timeline.</p></div>
          </li>
        </ol>
        {(settings.phone || settings.email || settings.address || settings.whatsapp) && (
          <div className="ebook-guide-contact">
            <span className="ebook-section-label">Trade desk</span>
            {settings.phone && <a href={safeHref('tel:' + settings.phone)}>Phone: {settings.phone}</a>}
            {settings.email && <a href={safeHref('mailto:' + settings.email)}>Email: {settings.email}</a>}
            {/^[1-9]\d{7,14}$/.test(settings.whatsapp) && (
              <a href={'https://wa.me/' + settings.whatsapp} target="_blank" rel="noreferrer">WhatsApp: +{settings.whatsapp}</a>
            )}
            {settings.address && <p>{settings.address}</p>}
          </div>
        )}
        <div className="ebook-guide-actions">
          <button type="button" className="button primary" onClick={quote}>Open Quote Cart <ArrowRight size={16} /></button>
          <Link to="/products" className="button secondary">Grid Catalogue</Link>
          <Link to="/contact" className="button secondary">Contact Us</Link>
        </div>
      </div>
      <footer className="ebook-running-foot">
        <span>Ordering Guide</span>
        <span className="ebook-folio">{padPage(page.pageNumber)}</span>
      </footer>
    </div>
  )
}

function BackCoverFace({ state, onRestart }: { state: CmsState; onRestart: () => void }) {
  const { settings } = state
  return (
    <div className="ebook-cover ebook-cover-back">
      <span className="ebook-cover-ring" aria-hidden="true" />
      <div className="ebook-cover-top">
        <span className="ebook-cover-brand">
          <DermaLogo size={34} />
          <span>{settings.name} <em>{settings.accent}</em></span>
        </span>
      </div>
      <div className="ebook-cover-main">
        <p className="ebook-cover-kicker">End of Catalogue</p>
        <h2>Ready to place <span>a wholesale inquiry?</span></h2>
        <p>{settings.demoNotice || 'Final prices, batch details, and availability are confirmed on quotation.'}</p>
      </div>
      <div className="ebook-cover-bottom">
        <button type="button" className="button ebook-cover-cta" onClick={onRestart}>
          <RotateCcw size={16} /> Back to Front Cover
        </button>
        <p className="ebook-cover-foot">{format(settings.copyright, { year: new Date().getFullYear() })}</p>
      </div>
    </div>
  )
}

function EbookFace({
  page, state, productCount, brandCount, categoryCount, bag, add, change, open, quote, onJump, onOpenBook, onRestart, eager, canEdit, onEdit, onAddPage, onOpenSearch, categoryJumps,
}: {
  page: EbookPage; state: CmsState; productCount: number; brandCount: number; categoryCount: number
  bag: Record<string, number>; add: (product: Product, quantity: number) => void; change: (id: string, quantity: number) => void
  open: (id: string) => void; quote: () => void; onJump: (pageIndex: number) => void; onOpenBook: () => void; onRestart: () => void
  eager: boolean; canEdit: boolean; onEdit: (product: Product) => void; onAddPage: () => void; onOpenSearch: () => void
  categoryJumps: { id: string; name: string; count: number; firstPage: number }[]
}) {
  switch (page.kind) {
    case 'cover':
      return <CoverFace state={state} productCount={productCount} brandCount={brandCount} categoryCount={categoryCount} onOpen={onOpenBook} />
    case 'toc':
      return <TocFace page={page} state={state} onJump={onJump} canEdit={canEdit} onAddPage={onAddPage} onOpenSearch={onOpenSearch} categoryJumps={categoryJumps} />
    case 'product':
      return <ProductFace page={page} state={state} bag={bag} add={add} change={change} open={open} eager={eager} canEdit={canEdit} onEdit={onEdit} />
    case 'brands':
      return <BrandsFace page={page} state={state} onJump={onJump} />
    case 'guide':
      return <GuideFace page={page} state={state} quote={quote} />
    case 'back':
      return <BackCoverFace state={state} onRestart={onRestart} />
  }
}

export default function Ebook({ products, state, bag, add, change, open, quote }: EbookProps) {
  const { user, write } = useCms()
  const canEdit = !!user && canAccess(user.role, 'products')
  const location = useLocation()
  const reduced = useReducedMotion()
  const companies = useMemo(() => state.companies.filter(c => c.visible), [state.companies])
  const categories = useMemo(() => state.categories.filter(c => c.visible), [state.categories])
  const pages = useMemo(() => buildEbookPages(products, companies, categories), [products, companies, categories])
  const sheets = useMemo(() => buildEbookSheets(pages), [pages])

  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 1079px)').matches)
  const [spread, setSpread] = useState(0)
  const [pageIndex, setPageIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [turning, setTurning] = useState<number[]>([])
  const [instant, setInstant] = useState<number[]>([])
  const [tocOpen, setTocOpen] = useState(false)
  const [tocQuery, setTocQuery] = useState('')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState<Product | null>(null)
  const [pendingJumpId, setPendingJumpId] = useState('')

  const shellRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<number | null>(null)
  const dragStart = useRef<{ x: number; y: number } | null>(null)
  const dragMoved = useRef(false)
  const appliedDeepLink = useRef(false)

  const maxSpread = sheets.length
  const maxPage = pages.length - 1

  const clearTurnTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  useEffect(() => () => clearTurnTimer(), [])

  // Sync single-page vs 2-page spread when viewport crosses 1080px.
  useEffect(() => {
    const query = window.matchMedia('(max-width: 1079px)')
    const sync = (event: MediaQueryListEvent) => {
      const mobile = event.matches
      setIsMobile(mobile)
      if (mobile) setPageIndex(prev => prev)
      else setSpread(prev => Math.min(sheets.length, prev))
    }
    setIsMobile(query.matches)
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [sheets.length])

  // Track fullscreen status.
  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === shellRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const goSpread = useCallback((rawTarget: number) => {
    const target = Math.max(0, Math.min(maxSpread, rawTarget))
    setSpread(current => {
      if (target === current) return current
      const delta = target - current
      setDirection(delta > 0 ? 1 : -1)
      clearTurnTimer()

      if (reduced) {
        setTurning([])
        setInstant(sheets.map(s => s.index))
      } else if (Math.abs(delta) > 2) {
        const lead = delta > 0 ? target - 1 : target
        setInstant(sheets.filter(s => s.index !== lead).map(s => s.index))
        setTurning([lead])
      } else {
        const active: number[] = []
        const start = Math.min(current, target)
        const end = Math.max(current, target)
        for (let i = start; i < end; i++) active.push(i)
        setInstant([])
        setTurning(active)
      }

      timerRef.current = window.setTimeout(() => {
        setTurning([])
        setInstant([])
      }, 1100)

      setPageIndex(target === 0 ? 0 : Math.min(maxPage, target * 2 - 1))
      return target
    })
  }, [maxSpread, maxPage, reduced, sheets])

  const jumpToPage = useCallback((rawPage: number) => {
    const target = Math.max(0, Math.min(maxPage, rawPage))
    setPageIndex(current => {
      setDirection(target >= current ? 1 : -1)
      return target
    })
    const targetSpread = target === 0 ? 0 : Math.min(maxSpread, Math.ceil(target / 2))
    goSpread(targetSpread)
  }, [goSpread, maxPage, maxSpread])

  // Deep link support (?product=pack-04 or ?category=dermatology)
  useEffect(() => {
    if (appliedDeepLink.current) return
    const params = new URLSearchParams(location.search)
    const productParam = params.get('product')
    const categoryParam = params.get('category')
    if (productParam) {
      const idx = pages.findIndex(p => p.kind === 'product' && p.product.id === productParam)
      if (idx >= 0) {
        appliedDeepLink.current = true
        jumpToPage(idx)
      }
    } else if (categoryParam) {
      const idx = pages.findIndex(p => p.kind === 'product' && p.product.categoryId === categoryParam)
      if (idx >= 0) {
        appliedDeepLink.current = true
        jumpToPage(idx)
      }
    }
  }, [jumpToPage, location.search, pages])

  // Keep bounds safe if catalogue count changes dynamically via CMS.
  useEffect(() => {
    if (spread > maxSpread) setSpread(maxSpread)
    if (pageIndex > maxPage) setPageIndex(maxPage)
  }, [maxPage, maxSpread, pageIndex, spread])

  const prev = useCallback(() => {
    if (isMobile) jumpToPage(pageIndex - 1)
    else goSpread(spread - 1)
  }, [goSpread, isMobile, jumpToPage, pageIndex, spread])

  const next = useCallback(() => {
    if (isMobile) jumpToPage(pageIndex + 1)
    else goSpread(spread + 1)
  }, [goSpread, isMobile, jumpToPage, pageIndex, spread])

  // Keyboard page turning.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      const tag = (event.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (event.key === 'ArrowRight') { event.preventDefault(); next() }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); prev() }
      else if (event.key === 'Home') { event.preventDefault(); jumpToPage(0) }
      else if (event.key === 'End') { event.preventDefault(); jumpToPage(maxPage) }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [jumpToPage, maxPage, next, prev])

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragMoved.current = false
    if (isInteractive(event.target)) { dragStart.current = null; return }
    dragStart.current = { x: event.clientX, y: event.clientY }
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStart.current
    dragStart.current = null
    if (!start) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      dragMoved.current = true
      if (dx < 0) next()
      else prev()
    }
  }

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement === shellRef.current) await document.exitFullscreen()
      else if (shellRef.current?.requestFullscreen) await shellRef.current.requestFullscreen()
    } catch { /* Fullscreen may be blocked by the browser context. */ }
  }

  // Active category highlight & status text.
  const activePages = isMobile
    ? [pages[pageIndex]]
    : spread === 0
      ? [pages[0]]
      : spread === maxSpread
        ? [pages[maxPage]]
        : [pages[spread * 2 - 1], pages[spread * 2]]

  const activeCategoryId = activePages.find(p => p?.kind === 'product')?.product.categoryId ?? ''

  const statusLabel = isMobile
    ? pages[pageIndex]?.label ?? ''
    : spread === 0
      ? 'Front cover'
      : spread === maxSpread
        ? 'Back cover'
        : activePages.filter(Boolean).map(p => p.label).join('  ·  ')

  const counterText = isMobile
    ? pageIndex === 0 ? 'Cover' : pageIndex === maxPage ? 'Back' : `Page ${pageIndex} / ${maxPage - 1}`
    : spread === 0 ? 'Cover' : spread === maxSpread ? 'Back' : `Pages ${spread * 2 - 1}–${spread * 2} / ${maxPage - 1}`

  const canPrev = isMobile ? pageIndex > 0 : spread > 0
  const canNext = isMobile ? pageIndex < maxPage : spread < maxSpread

  const filteredIndex = useMemo(() => {
    const terms = tocQuery.toLowerCase().trim().split(/\s+/).filter(Boolean)
    return pages.filter((p): p is Extract<EbookPage, { kind: 'product' }> => {
      if (p.kind !== 'product') return false
      const text = [p.product.name, p.company?.name, p.category?.name, p.product.sku, p.product.composition, p.product.pack].join(' ').toLowerCase()
      return terms.every(term => text.includes(term))
    })
  }, [pages, tocQuery])

  // Auto-turn to a newly added or reordered product page once state updates.
  useEffect(() => {
    if (!pendingJumpId) return
    const idx = pages.findIndex(p => p.kind === 'product' && p.product.id === pendingJumpId)
    if (idx >= 0) { jumpToPage(idx); setPendingJumpId('') }
  }, [jumpToPage, pages, pendingJumpId])

  const openAddPage = () => setEditing({
    ...emptyProduct, id: uid(), sku: nextSku(state.products),
    categoryId: activeCategoryId || categories[0]?.id || '',
    companyId: companies[0]?.id || '',
  })
  const moveProductPage = (id: string, step: -1 | 1) => {
    void write('products', 'Reordered e-book pages', next => {
      moveItem(next.products, next.products.findIndex(item => item.id === id), step)
    }).then(ok => { if (ok) setPendingJumpId(id) })
  }
  const editingIndex = editing ? state.products.findIndex(p => p.id === editing.id) : -1

  const categoryJumps = useMemo(() => categories.map(cat => {
    const matches = pages.filter((p): p is Extract<EbookPage, { kind: 'product' }> => p.kind === 'product' && p.product.categoryId === cat.id)
    return { id: cat.id, name: cat.name, count: matches.length, firstPage: matches[0]?.pageNumber ?? 1 }
  }).filter(c => c.count > 0), [categories, pages])

  const renderFace = (page: EbookPage, eager: boolean) => (
    <EbookFace
      page={page} state={state} productCount={products.length} brandCount={companies.length} categoryCount={categories.length}
      bag={bag} add={add} change={change} open={open} quote={quote} onJump={jumpToPage}
      onOpenBook={() => isMobile ? jumpToPage(1) : goSpread(1)} onRestart={() => jumpToPage(0)}
      eager={eager} canEdit={canEdit} onEdit={setEditing} onAddPage={openAddPage}
      onOpenSearch={() => setTocOpen(true)} categoryJumps={categoryJumps}
    />
  )

  return (
    <section className="container ebook-page" aria-label="Product catalogue e-book">
      <div className="ebook-shell" ref={shellRef}>
        <div className="ebook-header">
          <div>
            <p className="eyebrow"><span />Interactive digital catalogue</p>
            <h1>Catalogue E-Book</h1>
            <p className="ebook-subtitle">Flip through {products.length} products — one dedicated page per formulation.</p>
          </div>
          <div className="ebook-toolbar-actions">
            {canEdit ? (
              <button type="button" className="button primary" onClick={openAddPage}>
                <Plus size={15} /> Add page
              </button>
            ) : (
              <Link className="button secondary" to="/admin/login" title="Sign in as Owner or Catalog Manager to add or edit pages">
                <Pencil size={14} /> Staff edit
              </Link>
            )}
            <button type="button" className="button secondary" onClick={() => jumpToPage(1)}>
              <List size={15} /> Contents
            </button>
            <button type="button" className="button secondary" onClick={() => setTocOpen(true)}>
              <Search size={15} /> Search<span className="ebook-hide-xs"> products</span>
            </button>
            {typeof document !== 'undefined' && document.fullscreenEnabled && (
              <button
                type="button"
                className="icon-button"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                onClick={toggleFullscreen}
              >
                {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
              </button>
            )}
          </div>
        </div>

        <nav className="ebook-jump-row" aria-label="Jump to category section">
          <button
            type="button"
            className="ebook-jump-chip"
            aria-pressed={!isMobile ? spread === 0 : pageIndex === 0}
            onClick={() => jumpToPage(0)}
          >
            <BookOpen size={14} /> Cover
          </button>
          <button
            type="button"
            className="ebook-jump-chip"
            aria-pressed={activePages.some(p => p?.kind === 'toc')}
            onClick={() => jumpToPage(1)}
          >
            <List size={14} /> Contents
          </button>
          {categories.map(cat => {
            const target = pages.findIndex(p => p.kind === 'product' && p.product.categoryId === cat.id)
            if (target < 0) return null
            return (
              <button
                key={cat.id}
                type="button"
                className="ebook-jump-chip"
                aria-pressed={activeCategoryId === cat.id}
                onClick={() => jumpToPage(target)}
              >
                <CmsIcon name={cat.icon} size={14} /> {cat.name}
              </button>
            )
          })}
        </nav>

        <div className="ebook-stage-wrap">
          <button
            type="button"
            className="icon-button ebook-side-nav"
            aria-label="Previous page"
            disabled={!canPrev}
            onClick={prev}
          >
            <ChevronLeft size={21} />
          </button>

          {isMobile ? (
            <EbookMobileBook
              pages={pages}
              pageIndex={pageIndex}
              reduced={Boolean(reduced)}
              renderFace={renderFace}
              onNext={next}
              onPrev={prev}
              isInteractive={isInteractive}
            />
          ) : (
            <div className="ebook-stage" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
              <div
                className={
                  'ebook-book' +
                  (spread === 0 ? ' is-front-closed' : spread === maxSpread ? ' is-back-closed' : '') +
                  (reduced ? ' is-reduced' : '')
                }
              >
                <div className="ebook-shadow" aria-hidden="true" />
                <div className={'ebook-edge-left' + (spread > 1 ? ' is-visible' : '')} aria-hidden="true" />
                <div className={'ebook-edge-right' + (spread < maxSpread - 1 ? ' is-visible' : '')} aria-hidden="true" />

                {sheets.map(sheet => {
                  const flipped = sheet.index < spread
                  const isTurning = turning.includes(sheet.index)
                  const isInstant = instant.includes(sheet.index)
                  const zIndex = isTurning
                    ? maxSpread + 20 + (direction > 0 ? maxSpread - sheet.index : sheet.index)
                    : flipped
                      ? sheet.index + 1
                      : maxSpread - sheet.index
                  const isNear = Math.abs(sheet.index - spread) <= 2

                  return (
                    <div
                      key={sheet.index}
                      className={
                        'ebook-sheet' +
                        (flipped ? ' is-flipped' : '') +
                        (isTurning ? ' is-turning' : '') +
                        (isInstant ? ' is-instant' : '')
                      }
                      style={{ zIndex }}
                    >
                      <div
                        className="ebook-face ebook-face-front"
                        onClick={event => {
                          if (dragMoved.current || isInteractive(event.target)) return
                          if (sheet.index === spread) goSpread(spread + 1)
                        }}
                      >
                        {renderFace(sheet.front, isNear)}
                        <span className="ebook-corner-cue" aria-hidden="true" />
                      </div>
                      <div
                        className="ebook-face ebook-face-back"
                        onClick={event => {
                          if (dragMoved.current || isInteractive(event.target)) return
                          if (sheet.index === spread - 1) goSpread(spread - 1)
                        }}
                      >
                        {renderFace(sheet.back, isNear)}
                        <span className="ebook-corner-cue" aria-hidden="true" />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            className="icon-button ebook-side-nav"
            aria-label="Next page"
            disabled={!canNext}
            onClick={next}
          >
            <ChevronRight size={21} />
          </button>
        </div>

        <div className="ebook-controls">
          <div className="ebook-nav-group">
            <button type="button" className="button secondary" disabled={!canPrev} onClick={prev}>
              <ArrowLeft size={15} /> Prev
            </button>
            <button type="button" className="icon-button" aria-label="First page" disabled={!canPrev} onClick={() => jumpToPage(0)}>
              <RotateCcw size={15} />
            </button>
          </div>

          <div className="ebook-scrubber">
            <div className="ebook-scrubber-meta">
              <strong aria-live="polite">{statusLabel}</strong>
              <span className="mono">{counterText}</span>
            </div>
            <input
              type="range"
              className="ebook-range"
              aria-label="Go to catalogue page"
              min={0}
              max={isMobile ? maxPage : maxSpread}
              value={isMobile ? pageIndex : spread}
              onChange={event => {
                const value = Number(event.target.value)
                if (isMobile) jumpToPage(value)
                else goSpread(value)
              }}
            />
          </div>

          <div className="ebook-nav-group">
            <button type="button" className="button secondary" disabled={!canNext} onClick={next}>
              Next <ArrowRight size={15} />
            </button>
          </div>
        </div>

        <p className="ebook-hint">
          {isMobile ? 'Swipe left/right or use Prev & Next to flip pages.' : 'Click a page edge, swipe, or press ← / → arrow keys to turn pages.'}
        </p>
      </div>

      {tocOpen && (
        <Dialog title="Find a Product in E-Book" onClose={() => { setTocOpen(false); setTocQuery('') }} focus={searchRef}>
          <label className="search-field">
            <Search size={18} />
            <input
              ref={searchRef}
              type="search"
              placeholder="Search product, company, composition, or SKU"
              value={tocQuery}
              onChange={event => setTocQuery(event.target.value)}
            />
          </label>
          <div className="ebook-toc-dialog-list">
            {filteredIndex.length ? filteredIndex.map(entry => (
              <button
                key={entry.product.id}
                type="button"
                className="ebook-toc-dialog-row"
                onClick={() => { jumpToPage(entry.pageNumber); setTocOpen(false); setTocQuery('') }}
              >
                <Picture src={entry.product.image} alt={entry.product.name} />
                <div>
                  <strong>{entry.product.name}</strong>
                  <small>{entry.company?.name || entry.category?.name || ''} · {entry.product.sku}{entry.product.pack ? ' · ' + entry.product.pack : ''}</small>
                </div>
                <span className="ebook-toc-page mono">p. {padPage(entry.pageNumber)}</span>
              </button>
            )) : <p className="muted">No products match your search.</p>}
          </div>
        </Dialog>
      )}
      {editing && canEdit && (
        <ProductEditor
          key={editing.id}
          product={editing}
          title={editingIndex >= 0 ? 'Edit e-book page' : 'Add e-book page'}
          close={() => setEditing(null)}
          onSaved={(saved, isNew) => { if (isNew && saved.visible) setPendingJumpId(saved.id) }}
          onMove={editingIndex >= 0 ? step => moveProductPage(editing.id, step) : undefined}
          canMovePrev={editingIndex > 0}
          canMoveNext={editingIndex >= 0 && editingIndex < state.products.length - 1}
          onDelete={editingIndex >= 0 ? () => { setDeleting(editing); setEditing(null) } : undefined}
        />
      )}
      {deleting && canEdit && (
        <Confirm
          title="Delete e-book page"
          description={'Remove ' + deleting.name + ' from the catalogue and e-book? Existing quotes retain their product details.'}
          close={() => setDeleting(null)}
          action={async () => {
            if (await write('products', 'Deleted product ' + deleting.name, next => {
              next.products = next.products.filter(({ id }) => id !== deleting.id)
            })) setDeleting(null)
          }}
        />
      )}
    </section>
  )
}
