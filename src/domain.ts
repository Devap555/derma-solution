import { realCategories, realCompanies, realMedia, realProducts } from './real-products'
export type RoleId = 'owner' | 'catalog' | 'editor' | 'sales'
export type Permission = 'overview' | 'products' | 'companies' | 'categories' | 'landing' | 'media' | 'stories' | 'orders' | 'price-sheet' | 'team' | 'settings' | 'audit'
export type Currency = 'INR' | 'AED' | 'USD'
export type Theme = 'daylight' | 'botanical'
export type IconId = 'shield' | 'truck' | 'boxes' | 'headset' | 'leaf' | 'pill' | 'sun' | 'drop' | 'sparkles' | 'flask' | 'snow'
export type Tone = 'clinical' | 'mint' | 'olive' | 'coral'
export type SectionId = 'hero' | 'announcement' | 'companies' | 'categories' | 'catalog' | 'trust' | 'testimonials' | 'faq' | 'cta'
export type QuoteStatus = 'New' | 'Quoted' | 'Dispatched' | 'Closed'

export interface LinkItem { label: string; href: string }
export interface Product {
  id: string; name: string; pack: string; companyId: string; categoryId: string; sku: string; image: string
  samplePrice?: boolean; sampleStock?: boolean
  mrp: number; discount: number; moq: number; visible: boolean; featured: boolean; inStock: boolean; availabilityPending: boolean
  composition: string; description: string; usage: string; batch: string
}
export interface Company { id: string; name: string; logo: string; monogram: string; tagline: string; visible: boolean }
export interface Category { id: string; name: string; icon: IconId; tone: Tone; visible: boolean }
export interface CmsSection { id: SectionId; title: string; eyebrow: string; description: string; visible: boolean }
export interface HeroContent {
  badge: string; headline: string; accent: string; summary: string; image: string; imageAlt: string
  primary: LinkItem; secondary: LinkItem; cards: TrustCard[]
}
export interface TrustCard { id: string; title: string; description: string; icon: IconId; tone: Tone }
export interface FaqItem { id: string; question: string; answer: string }
export interface Testimonial { id: string; name: string; company: string; quote: string; rating: number }
export interface MediaAsset { id: string; name: string; source: string }
export interface QuoteItem { samplePrice?: boolean; productId: string; sku: string; name: string; company: string; quantity: number; unit: number; mrp: number }
export interface QuoteContact { organization: string; contact: string; phone: string; city: string; license: string }
export interface ContactMessage {
  organization: string; contact: string; phone: string; email: string; topic: string; message: string
}
export const contactTopics = ['Product availability', 'Wholesale pricing', 'Existing quote', 'Delivery', 'Other']
export interface OrderInquiry {
  inquiry?: Pick<ContactMessage, 'email' | 'topic' | 'message'>

  id: string; createdAt: string; status: QuoteStatus; contact: QuoteContact; items: QuoteItem[]
  currency: Currency; taxPercent: number; notes: string
}
export interface AdminUser { id: string; name: string; email: string; role: RoleId; active: boolean; salt: string; verifier: string }
export interface AuditEntry { id: string; at: string; actor: string; action: string }
export interface SiteSettings {
  name: string; accent: string; tagline: string; logo: string; icon: string; currency: Currency; taxPercent: number; theme: Theme
  drugLicense: string; gst: string; wholesaleId: string; phone: string; whatsapp: string; email: string; address: string
  footerBio: string; copyright: string; demoNotice: string; seoTitle: string; seoDescription: string
  nav: LinkItem[]; footerLinks: LinkItem[]
}

export const roleNames: Record<RoleId, string> = {
  owner: 'Owner', catalog: 'Catalog Manager', editor: 'Content Editor', sales: 'Sales Staff',
}

export const rolePermissions: Record<RoleId, readonly Permission[]> = {
  owner: ['overview', 'products', 'companies', 'categories', 'landing', 'media', 'stories', 'orders', 'team', 'settings', 'audit'],
  catalog: ['overview', 'products', 'companies', 'categories', 'media'],
  editor: ['overview', 'landing', 'media', 'stories'],
  sales: ['overview', 'orders', 'price-sheet'],
}

export const tones: Tone[] = ['clinical', 'mint', 'olive', 'coral']
export const icons: IconId[] = ['shield', 'truck', 'boxes', 'headset', 'leaf', 'pill', 'sun', 'drop', 'sparkles', 'flask', 'snow']
export const quoteStatuses: QuoteStatus[] = ['New', 'Quoted', 'Dispatched', 'Closed']
export const allowedStatuses: Record<QuoteStatus, QuoteStatus[]> = {
  New: ['New', 'Quoted', 'Closed'],
  Quoted: ['Quoted', 'Dispatched', 'Closed'],
  Dispatched: ['Dispatched', 'Closed'],
  Closed: ['Closed'],
}

export const publicCopy = {
  admin: 'Admin login', bag: 'Quote cart', search: 'Search catalog', menu: 'Menu', close: 'Close',
  searchPlaceholder: 'Product, company, composition, or SKU', noResults: 'No matching products. Try another search or reset the filters.',
  all: 'All products', allCompanies: 'All companies', company: 'Company', category: 'Category',
  discountOnly: 'Discount only', inStockOnly: 'In stock', sort: 'Sort', featured: 'Featured',
  discountSort: 'Highest discount', priceSort: 'Price low to high', reset: 'Reset filters',
  count: '{count} products', more: 'Show more products', discount: '-{discount}% OFF', add: 'Add to cart', added: 'Added to cart',
  outOfStock: 'Out of stock', available: 'In stock', availabilityPending: 'Confirm availability', pricePending: 'Price on request', pendingTotals: 'Totals pending wholesale pricing', pricing: 'Wholesale', mrp: 'MRP',
  sku: 'SKU', batch: 'Batch', moq: 'Minimum order', composition: 'Composition', details: 'Product details', usage: 'Usage notes',
  quantity: 'Quantity', subtotal: 'Wholesale subtotal', savings: 'Savings vs. MRP', tax: 'Estimated tax ({tax}%)',
  total: 'Estimated total', emptyCart: 'Your quote cart is empty.', browse: 'Browse products',
  quote: 'Request wholesale quote', organization: 'Pharmacy / Clinic name', contact: 'Contact name',
  phone: 'Phone', city: 'City', license: 'GST / License (optional)',
  quoteSuccess: 'Quote inquiry received', quoteReference: 'Reference {id}',
  quoteError: 'Check product availability and minimum quantities before submitting.',
  gst: 'GST', drugLicense: 'Drug license', wholesale: 'Wholesale ID', email: 'Email', address: 'Address',
  quickLinks: 'Quick links', contactUs: 'Contact', whatsapp: 'WhatsApp', skip: 'Skip to content',
  searchResults: 'Search results', shopCompany: 'View {company} products', remove: 'Remove',
  decrease: 'Decrease quantity', increase: 'Increase quantity', productImage: 'Product image',
  quoteIntro: 'Enter your business details for a quote. Stock and final rates are confirmed after review.',
}

export const shoppingCopy = {
  reviewCart: 'Review cart', businessDetails: 'Business details', confirmation: 'Confirmation',
  continueToDetails: 'Continue to details', continueShopping: 'Continue shopping', editCart: 'Edit cart',
  nextSteps: 'Your request is awaiting review. Keep this reference for pricing and dispatch confirmation.',
  headerSearch: 'Search products, salt or SKU', viewCart: 'View cart', viewAllResults: 'View all results',
  viewAllProducts: 'View all products', backHome: 'Back to home', priceDescending: 'Price high to low',
  sortName: 'Name A–Z', inCart: 'In cart', maxPrice: 'Max price',
}

export interface CmsState {
  companyLogosAdded?: boolean
  catalogLayout?: number
  settings: SiteSettings
  sections: CmsSection[]
  hero: HeroContent
  announcement: { text: string; link: LinkItem }
  cta: LinkItem
  copy: typeof publicCopy & Partial<typeof shoppingCopy>
  trust: TrustCard[]
  companies: Company[]
  categories: Category[]
  products: Product[]
  testimonials: Testimonial[]
  faqs: FaqItem[]
  media: MediaAsset[]
  orders: OrderInquiry[]
  team: AdminUser[]
  audit: AuditEntry[]
}

export const demoPassword = 'DermaDemo2027!'
const routes: RoleId[] = ['owner', 'catalog', 'editor', 'sales']

export const mediaPath = (name: string) => (import.meta.env?.BASE_URL ?? '/') + 'media/' + name
const assets = {
  hero: mediaPath('wholesale-hero-v2.png'),

  logo: mediaPath('derma-logo.svg'), icon: mediaPath('derma-icon.svg'),
  originalLogo: mediaPath('brand-lockup.png'), originalIcon: mediaPath('brand-icon.png'),
}

export const demoState: CmsState = {
  settings: {
    name: 'DERMA', accent: 'SOLUTION', tagline: 'Wholesale Pharmacy Supply', logo: assets.logo, icon: assets.icon,
    currency: 'INR', taxPercent: 0, theme: 'daylight', drugLicense: '', gst: '', wholesaleId: '',
    phone: '', whatsapp: '', email: '', address: '',
    footerBio: 'Multi-brand dermatology and pharmaceutical sourcing for pharmacies, clinics, and healthcare businesses.',
    copyright: '© {year} Derma Solution. All rights reserved.',
    demoNotice: 'Product information is transcribed from supplied packaging. Prices, stock, and trade details are confirmed at quotation.',
    seoTitle: 'Derma Solution | Wholesale Pharmacy Supply',
    seoDescription: 'Explore the multi-brand Derma Solution wholesale catalogue and request a quote for your pharmacy or clinic.',
    nav: [
      { label: 'All products', href: '/products' }, { label: 'Companies', href: '#companies' },
      { label: 'About', href: '#trust' }, { label: 'Contact', href: '/contact' },
    ],
    footerLinks: [
      { label: 'Wholesale catalog', href: '#catalog' }, { label: 'Partner companies', href: '#companies' },
      { label: 'Frequently asked questions', href: '#faq' }, { label: 'Request a quote', href: '#quote' },
    ],
  },
  sections: [
    { id: 'hero', title: 'Wholesale distribution', eyebrow: '', description: '', visible: true },
    { id: 'announcement', title: 'Wholesale inquiries', eyebrow: '', description: '', visible: true },
    { id: 'companies', title: 'Shop by company', eyebrow: '', description: '', visible: true },
    { id: 'categories', title: '', eyebrow: '', description: '', visible: true },
    { id: 'catalog', title: 'Wholesale catalog', eyebrow: '', description: 'Compare pack sizes and trade prices for your pharmacy or clinic.', visible: true },
    { id: 'trust', title: 'Why choose Derma Solution?', eyebrow: '', description: '', visible: true },
    { id: 'testimonials', title: 'Partner reviews', eyebrow: 'SAMPLE REVIEWS', description: '', visible: true },
    { id: 'faq', title: 'Frequently asked questions', eyebrow: 'ORDER INFORMATION', description: '', visible: true },
    { id: 'cta', title: 'Ready to request a quote?', eyebrow: '', description: 'Review your quantities and send one request for pricing and availability.', visible: true },
  ],
  hero: {
    badge: 'Wholesale supply for clinics & pharmacies', headline: 'Wholesale Pharma & Dermatology', accent: 'Under One Roof.',
    summary: 'Compare trade prices across brands and request one quote for your entire order.',
    image: assets.hero, imageAlt: 'Skincare and pharmacy products with Codema-O, Asilul and Tacromist on mint platforms',
    primary: { label: 'Browse catalog', href: '#catalog' }, secondary: { label: 'Request a quote', href: '#quote' },
    cards: [],
  },
  announcement: { text: 'Need bulk order pricing?', link: { label: 'Request a custom quote', href: '#quote' } },
  cta: { label: 'Open quote cart', href: '#quote' },
  copy: { ...publicCopy },
  trust: [
    { id: 'trust-source', title: 'Multi-brand sourcing', description: 'Compare products from several pharmaceutical and dermatology companies in one catalogue.', icon: 'boxes', tone: 'mint' },
    { id: 'trust-prices', title: 'Transparent trade pricing', description: 'Check MRP, wholesale rates, discounts, and minimum quantities before requesting a quote.', icon: 'shield', tone: 'clinical' },
    { id: 'trust-shipping', title: 'Dispatch coordination', description: 'Confirm availability and product-specific shipping requirements during the quote process.', icon: 'truck', tone: 'olive' },
  ],
  companies: realCompanies,
  categories: realCategories,
  products: realProducts,
  testimonials: [
    { id: 'review-1', name: 'Pharmacy buyer', company: 'Independent pharmacy', quote: 'I can check the pack size and minimum quantity before adding anything to our weekly order.', rating: 5 },
    { id: 'review-2', name: 'Clinic manager', company: 'Dermatology clinic', quote: 'It helps to see products from different companies together. I can send our whole list in one request.', rating: 5 },
    { id: 'review-3', name: 'Procurement lead', company: 'Community pharmacy', quote: 'Searching by ingredient makes it easier to match a product to the stock list our team prepared.', rating: 4 },
  ],
  faqs: [
    { id: 'faq-quote', question: 'How do I request a wholesale quote?', answer: 'Add products and quantities to your quote cart, enter your business details, and submit the inquiry for review. You will receive a reference number for your request.' },
    { id: 'faq-moq', question: 'Can I order below the minimum quantity?', answer: 'Each product detail shows its minimum quantity. You can ask about pack or quantity changes when the sales team reviews the quote.' },
    { id: 'faq-final', question: 'Does submitting a quote place an order?', answer: 'Your inquiry captures the requested products and quantities. The quote review confirms availability, taxes, dispatch terms, and final prices.' },
  ],
  media: [...Object.entries(assets).map(([id, source]) => ({ id, name: id, source })), ...realMedia],
  orders: [],
  team: routes.map((role, index) => ({
    id: role, role, name: ['Aarav Shah', 'Maya Kapoor', 'Isha Mehta', 'Rohan Patel'][index],
    email: role + '@dermasolution.com', active: true, salt: '', verifier: '',
  })),
  audit: [],
}

export const uid = () => crypto.randomUUID()
export const duplicate = <T,>(value: T): T => structuredClone(value)
export const wholesalePrice = (product: Pick<Product, 'mrp' | 'discount'>) => Math.round(product.mrp * (100 - product.discount) / 100)
export const money = (amount: number, currency: Currency) => new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount / 100)
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
export const dateLabel = (value: string) => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
export const format = (template: string, tokens: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (token, key: string) => key in tokens ? String(tokens[key]) : token)
export const safeHref = (href: string) => /^(?:#[\w-]+$|\/(?!\/)[^\\]*$|https?:\/\/|mailto:|tel:)/i.test(href.trim()) ? href.trim() : '#'
export const safeImage = (url: string) => /^(?:data:image\/(?:png|jpeg|webp|gif);base64,|https?:\/\/|\.?\/?media\/)/i.test(url.trim()) ? url.trim() : ''
export const orderAmounts = (items: QuoteItem[], taxPercent: number) => {
  const subtotal = items.reduce((sum, item) => sum + item.unit * item.quantity, 0)
  const savings = items.reduce((sum, item) => sum + (item.mrp - item.unit) * item.quantity, 0)
  const tax = Math.round(subtotal * taxPercent / 100)
  return { subtotal, savings, tax, total: subtotal + tax }
}





export function productCount(count: number, template = publicCopy.count) {
  return count === 1 && template === publicCopy.count ? '1 product' : format(template, { count })
}
