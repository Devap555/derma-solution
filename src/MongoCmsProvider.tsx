import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import { CmsContext } from './cms'
import type { Context } from './cms'
import { duplicate } from './domain'
import type { OrderInquiry } from './domain'

type Snapshot = Pick<Context, 'user' | 'state' | 'demo'> & { revision: number }
const fields = ['products','companies','categories','settings','sections','hero','copy','trust','announcement','cta','media','team','faqs','testimonials'] as const

async function request<T>(path: string, body?: unknown, method = 'POST'): Promise<T> {
  const response = await fetch('/api/' + path, body === undefined ? { cache: 'no-store' } : {
    method, headers: { 'Content-Type': 'application/json', 'X-Derma-Request': '1' }, body: JSON.stringify(body),
  })
  if (!response.headers.get('Content-Type')?.includes('application/json')) throw new Error('Start the Derma Solution API and retry.')
  const value = await response.json()
  if (!response.ok) throw new Error(value.error || 'Unable to save. Try again.')
  return value
}

export function MongoCmsProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Snapshot | null>(null)
  const [failure, setFailure] = useState(false)
  const [notice, setNotice] = useState<Context['notice']>(null)
  const channel = useRef<BroadcastChannel | null>(null)
  const sequence = useRef(0)
  const pending = useRef(false)
  const sync = useCallback(async () => {
    if (pending.current) return
    const id = ++sequence.current
    try {
      const result = await request<Snapshot>('state')
      if (id !== sequence.current) return
      setData(previous => JSON.stringify(previous) === JSON.stringify(result) ? previous : result)
      setFailure(false)
    } catch { if (id === sequence.current) setFailure(true) }
  }, [])
  useEffect(() => {
    void sync()
    const refresh = () => { if (!document.hidden) void sync() }
    const timer = setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    if ('BroadcastChannel' in window) {
      channel.current = new BroadcastChannel('derma-db-updates')
      channel.current.onmessage = sync
    }
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus',refresh)
      channel.current?.close()
    }
  }, [sync])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(timer)
  }, [notice])
  const notify: Context['notify'] = (text,error=false) => setNotice({text,error})

  if (!data) return <div className="route-loading" role="status">{failure ?
    <><p>Could not connect to the catalogue.</p><button className="button primary" onClick={sync}>Retry</button></> : 'Loading catalogue…'}</div>

  async function commit(path: string, body: unknown, method = 'POST') {
    if (pending.current) { notify('Please wait for the current save.',true); return false }
    pending.current = true
    ++sequence.current
    try {
      const current = await request<Snapshot>(path,body,method)
      setData(current)
      setFailure(false)
      channel.current?.postMessage('refresh')
      return true
    } catch (error) {
      notify((error as Error).message,true)
      pending.current = false
      void sync()
      return false
    } finally { pending.current = false }
  }
  const {user,state,demo,revision} = data
  const write: Context['write'] = async (permission, action, change) => {
    try {
      const next = duplicate(state)
      change(next)
      const restore = permission === 'settings' && (action === 'Restored CMS backup' || action === 'Reset CMS to demo data')
      const changes = Object.fromEntries(fields.filter(key => !(restore && key === 'team') &&
        JSON.stringify(state[key]) !== JSON.stringify(next[key])).map(key => [key,next[key]]))
      const success = await commit('admin/' + (restore ? 'restore' : permission), { changes, revision, action }, 'PATCH')
      if (success) notify(action)
      return success
    } catch (error) { notify((error as Error).message,true); return false }
  }
  const submitContact: Context['submitContact'] = async details => {
    const { id } = await request<{ id: string }>('contact', details)
    channel.current?.postMessage('refresh')
    void sync()
    return id
  }
  const submitQuote: Context['submitQuote'] = async (contact,bag) => {
    try {
      const order = await request<OrderInquiry>('orders',{contact,bag,revision})
      channel.current?.postMessage('refresh')
      void sync()
      return order
    } catch (error) { notify((error as Error).message,true); void sync(); return null }
  }
  const updateOrder: Context['updateOrder'] = async (id,status,notes) => {
    const previous = state.orders.find(o=>o.id===id)?.status
    const saved = await commit('orders/' + encodeURIComponent(id), {previous,status,notes}, 'PATCH')
    if (saved) notify('Updated inquiry ' + id)
    return saved
  }
  return <CmsContext.Provider value={{
    user,state,write,demo,remote:true,notice,notify,submitQuote,submitContact,updateOrder,
    login:(email,password) => commit('login',{email,password}),
    logout:async () => { await commit('logout',{}) },
  }}>
    {failure && <p className="route-notice" role="alert">Connection interrupted. Checking for updates…</p>}
    {children}
    {notice && <div className={'toast' + (notice.error ? ' error-toast' : '')} role={notice.error ? 'alert' : 'status'}>
      {notice.error ? <X size={17} /> : <Check size={17} />}{notice.text}
    </div>}
  </CmsContext.Provider>
}
