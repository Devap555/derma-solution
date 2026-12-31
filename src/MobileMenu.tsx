import { useEffect, useId, useRef } from 'react'
import {
  ArrowUpRight, BookOpen, Building2, ChevronRight, FlaskConical,
  Home, Mail, Package, Phone, Search, ShieldCheck, ShoppingCart, UserRound, X,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { productCount, safeHref } from './domain'
import type { Category, CmsState, LinkItem } from './domain'
import { Brand, CmsIcon, ThemeToggle } from './ui'

interface MobileMenuProps {
  state: CmsState
  links: LinkItem[]
  categories: Category[]
  productTotal: number
  units: number
  closeLabel: string
  adminLabel: string
  cartLabel: string
  searchLabel: string
  onClose: () => void
  onOpenSearch: () => void
  onOpenCart: () => void
}

function linkMeta(href: string, total: number): { icon: typeof Home; desc: string } {
  if (href === '/') return { icon: Home, desc: 'Storefront overview' }
  if (href === '/products') return { icon: Package, desc: `Browse ${productCount(total)}` }
  if (href === '/ebook') return { icon: BookOpen, desc: '3D page-flip catalogue' }
  if (href === '/contact') return { icon: Mail, desc: 'Reach our trade desk' }
  if (href === '/medicine-guide') return { icon: FlaskConical, desc: '3D skin & ingredients' }
  if (href === '#companies') return { icon: Building2, desc: 'Partner pharma brands' }
  if (href === '#trust') return { icon: ShieldCheck, desc: 'Wholesale standards' }
  return { icon: ArrowUpRight, desc: 'Open section' }
}

export function MobileMenu({
  state, links, categories, productTotal, units, closeLabel, adminLabel, cartLabel, searchLabel,
  onClose, onOpenSearch, onOpenCart,
}: MobileMenuProps) {
  const { settings } = state
  const location = useLocation()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()

  useEffect(() => {
    const el = dialogRef.current!
    const previous = document.activeElement
    el.showModal()
    document.body.classList.add('dialog-open')
    closeRef.current?.focus()
    return () => {
      el.close()
      if (!document.querySelector('dialog[open]')) document.body.classList.remove('dialog-open')
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])

  const menuLinks = links.some(l => l.href === '/medicine-guide')
    ? links
    : [...links, { label: 'Medicine guide', href: '/medicine-guide' }]

  const isActive = (href: string) =>
    href.startsWith('/') && location.pathname === href

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="dialog drawer mobile-menu-drawer"
      data-lenis-prevent
      onCancel={event => { event.preventDefault(); onClose() }}
      onClick={event => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="mm-shell">
        <header className="mm-header">
          <div className="mm-brand" onClick={onClose}>
            <span id={titleId} className="sr-only">{settings.name} {settings.accent} menu</span>
            <Brand settings={settings} home="/" />
            <small>{settings.tagline || 'Wholesale Pharmacy Supply'}</small>
          </div>
          <button ref={closeRef} type="button" className="icon-button" aria-label={closeLabel} onClick={onClose}>
            <X size={19} />
          </button>
        </header>

        <div className="mm-body">
          <div className="mm-quick">
            <button type="button" className="mm-quick-card" onClick={onOpenSearch}>
              <span className="symbol clinical"><Search size={17} /></span>
              <span><strong>{searchLabel}</strong><small>Salt, name or SKU</small></span>
            </button>
            <button type="button" className="mm-quick-card" onClick={onOpenCart}>
              <span className="symbol mint"><ShoppingCart size={17} /></span>
              <span><strong>{cartLabel}</strong><small>{units} {units === 1 ? 'item' : 'items'}</small></span>
              {units > 0 && <span className="mm-badge mono">{units}</span>}
            </button>
          </div>

          <section aria-label="Primary navigation">
            <p className="mm-label">Navigate</p>
            <nav className="mm-nav">
              {menuLinks.map((link, idx) => {
                const { icon: Icon, desc } = linkMeta(link.href, productTotal)
                const active = isActive(link.href)
                const inner = (
                  <>
                    <span className={'mm-icon' + (active ? ' is-active' : '')}><Icon size={17} /></span>
                    <span className="mm-text"><strong>{link.label}</strong><small>{desc}</small></span>
                    <ChevronRight size={16} className="mm-arrow" aria-hidden="true" />
                  </>
                )
                if (link.href === '#quote') {
                  return <button key={idx} type="button" className="mm-link" onClick={onOpenCart}>{inner}</button>
                }
                if (link.href.startsWith('/')) {
                  return <Link key={idx} to={link.href} className={'mm-link' + (active ? ' is-active' : '')} aria-current={active ? 'page' : undefined} onClick={onClose}>{inner}</Link>
                }
                const target = location.pathname !== '/' && link.href.startsWith('#') ? '/' + safeHref(link.href) : safeHref(link.href)
                return <a key={idx} href={target} className="mm-link" onClick={onClose}>{inner}</a>
              })}
            </nav>
          </section>

          {categories.length > 0 && (
            <section aria-label="Browse categories">
              <p className="mm-label">Categories</p>
              <div className="mm-cats">
                {categories.map(cat => (
                  <Link key={cat.id} to={'/products?category=' + encodeURIComponent(cat.id)} className="mm-cat-chip" onClick={onClose}>
                    <span className={'symbol ' + cat.tone}><CmsIcon name={cat.icon} size={15} /></span>
                    <span>{cat.name}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        <footer className="mm-footer">
          {settings.phone && (
            <a className="mm-contact" href={safeHref('tel:' + settings.phone)}>
              <Phone size={15} /> <span>{settings.phone}</span>
            </a>
          )}
          <div className="mm-theme-row">
            <span><strong>Appearance</strong><small>Light / Dark mode</small></span>
            <ThemeToggle />
          </div>
          <Link to="/admin/login" className="button secondary full mm-admin-btn" onClick={onClose}>
            <UserRound size={16} /> {adminLabel} <ArrowUpRight size={14} />
          </Link>
        </footer>
      </div>
    </dialog>
  )
}
