import { useEffect, useId, useRef, useState } from 'react'
import type { InputHTMLAttributes, ReactNode, RefObject } from 'react'
import {
  Boxes, Droplet, FlaskConical, Headset, ImageOff, Leaf, Moon, Pill, ShieldCheck,
  Snowflake, Sparkles, Sun, Truck, UploadCloud, X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import Lenis from 'lenis'
import { readImage, useCms } from './cms'
import { safeImage } from './domain'
import type { Company, IconId, SiteSettings } from './domain'

const iconMap = { shield: ShieldCheck, truck: Truck, boxes: Boxes, headset: Headset, leaf: Leaf, pill: Pill, sun: Sun, drop: Droplet, sparkles: Sparkles, flask: FlaskConical, snow: Snowflake }
export function CmsIcon({ name, size = 20 }: { name: IconId; size?: number }) {
  const Icon = iconMap[name] ?? Boxes
  return <Icon size={size} aria-hidden="true" />
}

export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.mode === 'dark')
  useEffect(() => {
    const sync = () => setDark(document.documentElement.dataset.mode === 'dark')
    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] })
    return () => observer.disconnect()
  }, [])
  const title = dark ? 'Switch to light theme' : 'Switch to dark theme'
  return <button className="icon-button theme-toggle" type="button" title={title} aria-label={title} onClick={() => {
    const mode = dark ? 'light' : 'dark'
    document.documentElement.dataset.mode = mode
    setDark(!dark)
    try { localStorage.setItem('derma:mode', mode) } catch { /* The current page retains the selection. */ }
  }}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
}

export function DermaLogo({ size = 36 }: { size?: number }) {
  const gradient = useId()
  return (
    <svg className="derma-logo" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs><linearGradient id={gradient} x2="1" y2="1"><stop stopColor="#17998C" /><stop offset="1" stopColor="#12B76A" /></linearGradient></defs>
      <path d="M0 17C0 4 4 0 17 0h14c13 0 17 4 17 17v14c0 13-4 17-17 17H17C4 48 0 44 0 31Z" fill={'url(#' + gradient + ')'} />
      <path d="M23 10c-1.3 5.4-10 10-10 17.2a10 10 0 0 0 20 0C33 20 24.3 15.4 23 10Z" fill="none" stroke="white" strokeWidth="2.1" strokeLinejoin="round" />
      <path d="M19 33c-.8-5.5 3.3-9.3 9.2-10.4.3 6-2.8 9.8-8.7 9.3m-2 2.9 7.1-7.7m9.5-14.3v7m-3.5-3.5h7" fill="none" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export function Brand({ settings, home = '/' }: { settings: SiteSettings; home?: string }) {
  const { name, accent, tagline } = settings
  const logo = safeImage(settings.logo)
  const [broken, setBroken] = useState('')
  const content = <>
    {logo && broken !== logo
      ? <img className="brand-image" src={logo} alt={name + ' ' + accent} onError={() => setBroken(logo)} />
      : <span className="brand-lockup"><DermaLogo /><span><strong>{name}</strong> <em>{accent}</em></span></span>}
    {tagline && <small>{tagline}</small>}
  </>
  return home.startsWith('#') ? <a className="brand" href={home}>{content}</a> : <Link className="brand" to={home}>{content}</Link>
}

export function Picture({ src, alt = '', className, eager, fallback }: { src: string; alt?: string; className?: string; eager?: boolean; fallback?: ReactNode }) {
  const source = safeImage(src)
  const [failed, setFailed] = useState('')
  return source && failed !== source
    ? <img src={source} alt={alt} className={className} onError={() => setFailed(source)} fetchPriority={eager ? 'high' : 'auto'} loading={eager ? 'eager' : 'lazy'} />
    : fallback ?? <span className={'image-fallback ' + (className ?? '')} aria-label={alt || undefined}><ImageOff size={20} aria-hidden="true" /></span>
}

export function CompanyMark({ company }: { company: Company }) {
  return <span className="company-mark">
    <Picture src={company.logo} alt={company.name + ' logo'} fallback={
      <span className="company-initials">{company.monogram || company.name.slice(0, 2).toUpperCase()}</span>
    } />
  </span>
}

export function useSmoothScroll(isDialogOpen: boolean) {
  const instance = useRef<Lenis | null>(null)
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const coarse = matchMedia('(pointer: coarse)')
    const update = () => {
      instance.current?.destroy()
      instance.current = preference.matches || coarse.matches ? null : new Lenis({ autoRaf: true, anchors: true, duration: .8, allowNestedScroll: true })
      if (document.querySelector('dialog[open]')) instance.current?.stop()
    }
    update()
    preference.addEventListener('change', update)
    coarse.addEventListener('change', update)
    return () => {
      preference.removeEventListener('change', update)
      coarse.removeEventListener('change', update)
      instance.current?.destroy()
      instance.current = null
    }
  }, [])
  useEffect(() => {
    if (isDialogOpen) instance.current?.stop()
    else instance.current?.start()
  }, [isDialogOpen])
  return instance
}

export function Dialog({ title, children, onClose, kind = '', focus, closeLabel = 'Close' }: {
  title: string; children: ReactNode; onClose: () => void; kind?: string; focus?: RefObject<HTMLElement | null>; closeLabel?: string
}) {
  const { notice } = useCms()
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const closeButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const element = dialog.current!
    const previous = document.activeElement
    element.showModal()
    document.body.classList.add('dialog-open')
    const target = focus?.current ?? closeButton.current
    target?.focus()
    return () => {
      element.close()
      if (!document.querySelector('dialog[open]')) document.body.classList.remove('dialog-open')
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [focus])
  return (
    <dialog ref={dialog} aria-labelledby={titleId} className={'dialog ' + kind} data-lenis-prevent
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="dialog-body">
        <header className="dialog-heading">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-button" ref={closeButton} onClick={onClose} aria-label={closeLabel}><X size={19} /></button>
        </header>
        {notice?.error && <p className='dialog-error form-error' role='alert'>{notice.text}</p>}
        {children}
      </div>
    </dialog>
  )
}

export function Field({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return <label className="field"><span>{label}</span><input {...input} /></label>
}

export function TextArea({ label, value, set, required }: { label: string; value: string; set: (value: string) => void; required?: boolean }) {
  return <label className="field"><span>{label}</span><textarea rows={3} value={value} required={required} onChange={(event) => set(event.target.value)} /></label>
}

export function Select({ label, value, set, children, compact }: { label: string; value: string; set: (value: string) => void; children: ReactNode; compact?: boolean }) {
  return <label className={'field ' + (compact ? 'compact-field' : '')}><span>{label}</span><select value={value} onChange={(event) => set(event.target.value)}>{children}</select></label>
}

export function Toggle({ label, checked, set }: { label: string; checked: boolean; set: (state: boolean) => void }) {
  return <label className="toggle"><input type="checkbox" checked={checked} onChange={(event) => set(event.target.checked)} /><span className="toggle-track" aria-hidden="true" /><span>{label}</span></label>
}

export function ImageUpload({ label, name, set }: { label: string; name?: string; set: (value: string) => void }) {
  const uploadId = useId()
  const { notify } = useCms()
  const [busy, setBusy] = useState(false)
  return <label className="button secondary file-button" htmlFor={uploadId}>
    <UploadCloud size={17} /> {busy ? 'Loading…' : label}
    <input id={uploadId} className="sr-only" type="file" aria-label={name} disabled={busy}
      accept="image/png,image/jpeg,image/webp,image/gif" onChange={async (event) => {
        const file = event.target.files?.[0]
        event.currentTarget.value = ''
        if (!file) return
        setBusy(true)
        try { set(await readImage(file)) }
        catch (error) { notify((error as Error).message, true) }
        finally { setBusy(false) }
      }} />
  </label>
}

export function ImageField({ label, value, set, uploadLabel = 'Upload image' }: { label: string; value: string; set: (value: string) => void; uploadLabel?: string }) {
  const { state } = useCms()
  const current = state.media.find((asset) => asset.source === value)
  return (
    <div className="image-field">
      <Field label={label + ' URL'} value={value.startsWith('data:') ? '' : value} placeholder={value.startsWith('data:') ? 'Uploaded image' : 'https://…'} onChange={(event) => set(event.target.value)} />
      <div className="image-controls">
        <ImageUpload label={uploadLabel} set={set} />
        {value && <button className="text-link" type="button" onClick={() => set('')}>Clear image</button>}
      </div>
      {!!state.media.length && <Select label="Choose from media library" value={current?.id ?? ''} set={(id) => { const media = state.media.find((asset) => asset.id === id); if (media) set(media.source) }}>
        <option value="">Choose an image</option>{state.media.map((asset) => <option value={asset.id} key={asset.id}>{asset.name}</option>)}
      </Select>}
      {value && <Picture className="field-preview" src={value} />}
    </div>
  )
}

export function Confirm({ title, description, close, action, label = 'Delete' }: { title: string; description: string; close: () => void; action: () => void; label?: string }) {
  return <Dialog title={title} onClose={close}><p className="muted">{description}</p><div className="form-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button><button type="button" className="button danger" onClick={action}>{label}</button></div></Dialog>
}

export function download(filename: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

