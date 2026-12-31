import { promisify } from 'node:util'
import { pbkdf2, randomUUID } from 'node:crypto'
import { demoPassword, demoState, rolePermissions } from '../src/domain.ts'
import { upgradeCatalogue } from '../src/real-products.ts'
import { publicProducts, validateBackup } from '../src/shared.ts'

export function requireValue(ok, message = 'Invalid request.', status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
export const hashPassword = (password, salt) => promisify(pbkdf2)(password, salt, 210000, 32, 'sha256')
export const sanitizeUser = ({id, name, email, role, active}) => ({id, name, email, role, active, salt:'', verifier:''})

export async function initialState(demo, email, password) {
  const state = upgradeCatalogue(structuredClone(demoState), demoState, demo)
  if (!demo) {
    requireValue(email && password?.length >= 12 && password !== demoPassword, 'Set ADMIN_EMAIL and a unique ADMIN_PASSWORD of at least 12 characters.')
    state.testimonials = []
    Object.assign(state.sections.find(s=>s.id==="testimonials"), {visible:false,eyebrow:""})
    state.team = [{ ...state.team[0], name: 'Owner', email: email.trim().toLowerCase() }]
  }
  for (const user of state.team) {
    user.salt = randomUUID()
    user.verifier = (await hashPassword(demo ? demoPassword : password, user.salt)).toString('hex')
  }
  return state
}

export function projection(state, user) {
  const grants = rolePermissions[user?.role] || []
  const canEdit = grants.includes('products')
  return {
    ...state,
    products: canEdit ? state.products : publicProducts(state),
    companies: state.companies.filter(c => c.visible || canEdit),
    categories: state.categories.filter(c => c.visible || canEdit),
    team: grants.includes('team') ? state.team.map(sanitizeUser) : [],
    audit: grants.includes('audit') ? state.audit : [],
    media: grants.includes('media') ? state.media : [],
    orders: [],
  }
}

const sections = {
  products: ['products'], companies: ['companies', 'products'], categories: ['categories', 'products'],
  media: ['media'], stories: ['testimonials', 'faqs'],
  landing: ['sections', 'hero', 'announcement', 'cta', 'copy', 'trust'],
  settings: ['settings'], team: ['team'],
  restore: ['settings','sections','hero','announcement','cta','copy','trust','testimonials','faqs','media','products','companies','categories'],
}
const footer = ['nav', 'phone', 'whatsapp', 'email', 'address', 'footerBio', 'footerLinks', 'copyright', 'demoNotice']

function mergeTeam(records, previous, actor) {
  requireValue(Array.isArray(records) && records.length <= 100)
  const emails = new Set()
  return records.map(member => {
    const current = previous.find(u => u.id === member.id)
    const { salt, verifier } = member.verifier ? member : (current || {})
    requireValue(typeof verifier === 'string' && /^[a-f0-9]{64}$/.test(verifier) && typeof salt === 'string' && salt.length === 36, 'A password is required for new staff.')
    requireValue(typeof member.email === 'string' && member.email.includes('@') && member.name?.trim(), 'Check staff details.')
    const email = member.email.toLowerCase().trim()
    requireValue(!emails.has(email), 'This email is already in use.')
    emails.add(email)
    if (member.id === actor.id) requireValue(member.active && member.role === actor.role, 'You cannot change your own role or access.')
    return {...sanitizeUser(member), email, salt, verifier}
  })
}

export function updateState(current, actor, area, changes, demo) {
  const permission = area === 'restore' ? 'settings' : area
  requireValue(Object.hasOwn(sections,area) && rolePermissions[actor.role].includes(permission), 'Access denied.', 403)
  requireValue(changes && typeof changes === 'object')
  const state = structuredClone(current)
  for (const key of Object.keys(changes)) {
    if (key === 'settings' && area === 'landing') {
      for (const name of footer) state.settings[name] = changes.settings[name]
    } else {
      requireValue(sections[area].includes(key), 'This section cannot change that field.', 403)
      state[key] = key === 'team' ? mergeTeam(changes[key], current.team, actor) : changes[key]
    }
  }
  requireValue(state.team.some(u => u.id === actor.id && u.active), 'Cannot remove your own account.')
  requireValue(validateBackup(state), 'Invalid CMS records. Check fields and IDs.')
  requireValue(state.hero.cards.every(c => c && ['id','title','description','icon','tone'].every(k => typeof c[k] === 'string')))
  const skus = new Set()
  const ids = new Set(state.companies.map(c=>c.id))
  const categories = new Set(state.categories.map(c=>c.id))
  for (const p of state.products) {
    const sku = p.sku.trim().toLowerCase()
    requireValue(sku && p.name.trim() && !skus.has(sku), 'A product name and unique SKU are required.')
    requireValue(/^[a-zA-Z0-9_-]{1,80}$/.test(p.id) && !Object.hasOwn(Object.prototype,p.id))
    requireValue((!p.companyId || ids.has(p.companyId)) && (!p.categoryId || categories.has(p.categoryId)), 'Unknown company or category.')
    requireValue(p.mrp <= 10000000000 && (demo || !(p.samplePrice || p.sampleStock)), 'Replace sample data before publishing.')
    skus.add(sku)
  }
  requireValue(state.companies.every(c=>c.name.trim()) && state.categories.every(c=>c.name.trim()), 'A name is required.')
  return state
}
