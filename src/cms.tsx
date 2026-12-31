import { cartLines, validateBackup } from './shared'
export { publicProducts, cartLines, validateBackup } from './shared'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import { upgradeCatalogue } from './real-products'
import {
  allowedStatuses, demoPassword, demoState, duplicate, rolePermissions, safeImage, uid,
} from './domain'
import type { ContactMessage, AdminUser, CmsState, OrderInquiry, Permission, QuoteContact, QuoteStatus, RoleId } from './domain'

const key = 'derma-wholesale:cms:1'
const sessionKey = 'derma-wholesale:session'
export const previewKey = 'derma-wholesale:preview'
const sessionDuration = 8 * 60 * 60 * 1000

type Session = { userId: string; token: string; expires: number }
export type Write = (permission: Permission, action: string, change: (next: CmsState) => void) => Promise<boolean>
type QuoteBag = Record<string, number>
export type Context = {
  demo: boolean
  remote: boolean
  state: CmsState
  user: AdminUser | null
  write: Write
  login: (email: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  notice: { text: string; error: boolean } | null
  notify: (message: string, error?: boolean) => void
  submitContact: (details: ContactMessage) => Promise<string>
  submitQuote: (contact: QuoteContact, bag: QuoteBag) => Promise<OrderInquiry | null>
  updateOrder: (id: string, status: QuoteStatus, notes: string) => Promise<boolean>
}

export const CmsContext = createContext<Context | null>(null)

function stored<T>(storageKey: string): T | null {
  try { return JSON.parse(localStorage.getItem(storageKey) ?? 'null') as T | null } catch { return null }
}

function readState(): CmsState {
  const saved = stored<unknown>(key)
  return upgradeCatalogue(validateBackup(saved) ? saved : duplicate(demoState), demoState)
}

export async function derivePassword(password: string, salt: string) {
  const encoder = new TextEncoder()
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 210000 }, material, 256)
  return Array.from(new Uint8Array(bits), (value) => value.toString(16).padStart(2, '0')).join('')
}

function actorFor(state: CmsState, session: Session | null) {
  return session && session.expires > Date.now() && typeof session.token === 'string' && session.token.length > 20
    ? state.team.find(({ id, active }) => id === session.userId && active) ?? null
    : null
}

export function CmsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(readState)
  const [session, setSession] = useState(() => stored<Session>(sessionKey))
  const [notice, setNotice] = useState<{ text: string; error: boolean; serial: number } | null>(null)
  const sequence = useRef(0)
  const user = actorFor(state, session)

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === key || event.key === null) setState(readState())
      if (event.key === sessionKey || event.key === null) setSession(stored<Session>(sessionKey))
    }
    addEventListener('storage', sync)
    return () => removeEventListener('storage', sync)
  }, [])

  useEffect(() => {
    if (!session) return
    const timer = setTimeout(() => setSession(null), Math.max(0, session.expires - Date.now()))
    return () => clearTimeout(timer)
  }, [session])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 3250)
    return () => clearTimeout(timer)
  }, [notice])

  const notify: Context['notify'] = (text, error = false) => setNotice({ text, error, serial: ++sequence.current })
  const persist = (next: CmsState) => {
    localStorage.setItem(key, JSON.stringify(next))
    setState(next)
  }
  const append = (next: CmsState, actor: string, action: string) => {
    next.audit = [{ id: uid(), at: new Date().toISOString(), actor, action }, ...next.audit]
  }

  const write: Write = async (permission, action, change) => {
    try {
      const next = readState()
      const actor = actorFor(next, stored<Session>(sessionKey))
      if (!actor || !rolePermissions[actor.role].includes(permission)) throw new Error('Your role does not have access to this action.')
      change(next)
      append(next, actor.name, action)
      persist(next)
      notify(action)
      return true
    } catch (error) {
      const message = error instanceof DOMException && error.name === 'QuotaExceededError'
        ? 'Browser storage is full. Use a smaller image or remove unused media.' : (error as Error).message
      notify(message, true)
      return false
    }
  }

  const login: Context['login'] = async (email, password) => {
    const member = readState().team.find((entry) => entry.active && entry.email.toLowerCase() === email.trim().toLowerCase())
    if (!member) return false
    const match = member.verifier
      ? await derivePassword(password, member.salt) === member.verifier
      : demoState.team.some((entry) => entry.id === member.id) && password === demoPassword
    if (!match || !readState().team.some(({ id, active, verifier }) => id === member.id && active && verifier === member.verifier)) return false
    const next = { userId: member.id, token: uid(), expires: Date.now() + sessionDuration }
    localStorage.setItem(sessionKey, JSON.stringify(next))
    setSession(next)
    return true
  }

  const logout = async () => {
    localStorage.removeItem(sessionKey)
    setSession(null)
  }

  const submitContact: Context['submitContact'] = async ({organization, contact, phone, email, topic, message}) => {
    const next = readState()
    const id = 'MSG-' + uid().slice(0, 12).toUpperCase()
    next.orders.unshift({
      id, status: 'New', createdAt: new Date().toISOString(), inquiry: { email, topic, message },
      contact: { organization, contact, phone, city: '', license: '' }, items: [], currency: next.settings.currency, taxPercent: 0, notes: '',
    })
    append(next, 'Storefront', 'Received message ' + id)
    persist(next)
    return id
  }

  const submitQuote: Context['submitQuote'] = async (contact, bag) => {
    const next = readState()
    const items = cartLines(next, bag)
    if (!contact.organization || !contact.contact || !contact.phone || !contact.city || !items.length ||
        items.length !== Object.keys(bag).length || items.some(({ productId }) => !next.products.some((p) => p.id === productId && (p.inStock || p.availabilityPending)))) return null
    const order: OrderInquiry = {
      id: 'DS-' + uid().slice(0, 8).toUpperCase(), status: 'New', createdAt: new Date().toISOString(),
      contact, items, currency: next.settings.currency, taxPercent: next.settings.taxPercent, notes: '',
    }
    try {
      next.orders.unshift(order)
      append(next, 'Storefront', 'Received quote ' + order.id)
      persist(next)
      return order
    } catch {
      return null
    }
  }

  const updateOrder: Context['updateOrder'] = (id, status, notes) => write('orders', 'Updated quote ' + id + ' · ' + status, (next) => {
    const order = next.orders.find((entry) => entry.id === id)
    if (!order || !allowedStatuses[order.status].includes(status)) throw new Error('This quote has changed. Reopen it and try again.')
    order.notes = notes
    order.status = status
  })

  return (
    <CmsContext.Provider value={{ demo: true, remote: false, state, user, write, login, logout, notice, notify, submitQuote, submitContact, updateOrder }}>
      {children}
      {notice && <div key={notice.serial} className={'toast' + (notice.error ? ' error-toast' : '')} role={notice.error ? 'alert' : 'status'}>{notice.error ? <X size={17} /> : <Check size={17} />}{notice.text}</div>}
    </CmsContext.Provider>
  )
}

export function useCms() {
  const cms = useContext(CmsContext)
  if (!cms) throw new Error('CmsProvider is required')
  return cms
}

export function canAccess(role: RoleId, permission: Permission) {
  return rolePermissions[role].includes(permission)
}

export function usePreview(state: CmsState, enabled: boolean) {
  const [draft, setDraft] = useState(() => stored<Partial<CmsState>>(previewKey))
  useEffect(() => {
    const sync = (event: StorageEvent) => { if (event.key === previewKey) setDraft(stored(previewKey)) }
    addEventListener('storage', sync)
    return () => removeEventListener('storage', sync)
  }, [])
  return enabled && draft ? { ...state, ...draft } : state
}

export async function readImage(file: File) {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 12 * 1024 * 1024) throw new Error('Choose a PNG, JPEG, WebP, or GIF up to 12 MB.')
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('The image could not be opened.'))
    reader.readAsDataURL(file)
  })
  const image = new Image()
  image.src = data
  try { await image.decode() } catch { throw new Error('The image could not be opened.') }
  if (data.length < 350_000) return data
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 1300 / Math.max(image.width, image.height))
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/webp', .84)
}

export function imageRef(value: string) {
  const clean = safeImage(value)
  if (value.trim() && !clean) throw new Error('Enter an HTTPS image URL or pick a supported image file.')
  return clean
}

