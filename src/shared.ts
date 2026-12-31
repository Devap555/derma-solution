import { allowedStatuses, demoState, rolePermissions, wholesalePrice } from './domain'
import type { CmsState } from './domain'
type QuoteBag = Record<string, number>

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function matches(value: unknown, example: unknown): boolean {
  if (Array.isArray(example)) return Array.isArray(value) && (example.length === 0 || value.every((item) => matches(item, example[0])))
  if (isObject(example)) return isObject(value) && Object.entries(example).every(([field, shape]) => matches(value[field], shape))
  return typeof value === typeof example && (typeof value !== 'number' || Number.isFinite(value))
}

export function validateBackup(value: unknown): value is CmsState {
  if (!matches(value, demoState)) return false
  const state = value as CmsState
  if (!['INR', 'AED', 'USD'].includes(state.settings.currency) || state.settings.taxPercent < 0 || state.settings.taxPercent > 100) return false
  if (!Object.values(state.copy).every(label => typeof label === 'string')) return false
  if (!state.hero.cards.every(card => matches(card, demoState.trust[0]))) return false
  if (!state.team.some((user) => user.active && user.role === 'owner') || state.team.some((user) => !Object.hasOwn(rolePermissions, user.role))) return false
  if (state.sections.length !== demoState.sections.length || demoState.sections.some((section) => state.sections.filter(({ id }) => id === section.id).length !== 1)) return false
  if (state.products.some((p) => !Number.isSafeInteger(p.mrp) || p.mrp < 0 || p.discount < 0 || p.discount > 100 || !Number.isInteger(p.moq) || p.moq < 1 || p.moq > 9999)) return false
  const quoteExample = {
    id: '', createdAt: '', contact: { organization: '', contact: '', phone: '', city: '', license: '' },
    items: [{ productId: '', sku: '', name: '', company: '', quantity: 0, unit: 0, mrp: 0 }],
    status: '', currency: '', taxPercent: 0, notes: '',
  }
  const auditExample = { id: '', at: '', actor: '', action: '' }
  return state.orders.every((order) => matches(order, quoteExample) && Object.hasOwn(allowedStatuses, order.status) && ['INR','AED','USD'].includes(order.currency) && Number.isFinite(Date.parse(order.createdAt))) &&
    state.audit.every((entry) => matches(entry, auditExample) && Number.isFinite(Date.parse(entry.at))) &&
    [state.products, state.team, state.companies, state.categories, state.media, state.orders, state.audit].every((list) => new Set(list.map(({ id }) => id)).size === list.length)
}

export function publicProducts(state: CmsState) {
  return state.products.filter((product) => product.visible &&
    (!product.companyId || state.companies.some(({ id, visible }) => id === product.companyId && visible)) &&
    (!product.categoryId || state.categories.some(({ id, visible }) => id === product.categoryId && visible)))
}

export function cartLines(state: CmsState, bag: QuoteBag) {
  return publicProducts(state).flatMap((product) => {
    const quantity = bag[product.id]
    if (!quantity) return []
    return [{
      samplePrice: product.samplePrice, productId: product.id, sku: product.sku, name: product.name,
      company: state.companies.find(({ id }) => product.companyId === id)?.name ?? '',
      quantity: Math.max(product.moq, Math.min(9999, quantity)), mrp: product.mrp, unit: wholesalePrice(product),
    }]
  })
}

