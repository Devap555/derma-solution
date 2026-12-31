import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpRight, Download, Eye, Plus, Save, Trash2, UploadCloud } from 'lucide-react'
import { Empty, ManagerHeading, moveItem } from './AdminCatalog'
import { imageRef, previewKey, useCms, validateBackup } from './cms'
import { upgradeCatalogue } from './real-products'
import { demoState, duplicate, icons, shoppingCopy, tones, uid } from './domain'
import type { CmsSection, CmsState, FaqItem, LinkItem, SiteSettings, Testimonial, TrustCard } from './domain'
import { Confirm, download, Field, ImageField, Select, TextArea, Toggle } from './ui'

function EditorCard({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return <details className="admin-card editor-card" open={open || undefined}><summary>{title}</summary><div className="form-stack editor-content">{children}</div></details>
}

function LinkEditor({ label, item, set }: { label: string; item: LinkItem; set: (link: LinkItem) => void }) {
  return <div className="form-grid"><Field label={label + ' label'} value={item.label} onChange={(event) => set({ ...item, label: event.target.value })} /><Field label={label + ' link'} value={item.href} placeholder="#catalog" onChange={(event) => set({ ...item, href: event.target.value })} /></div>
}

function LinksEditor({ label, links, set }: { label: string; links: LinkItem[]; set: (links: LinkItem[]) => void }) {
  return <div className="form-stack"><h3>{label}</h3>
    {links.map((link, index) => <div className="link-editor-row" key={index}>
      <LinkEditor label={label + ' ' + (index + 1)} item={link} set={(item) => set(links.map((existing, i) => i === index ? item : existing))} />
      <button type="button" className="icon-button delete-icon" aria-label={'Remove link ' + (index + 1)} onClick={() => set(links.filter((_, i) => i !== index))}><Trash2 size={15} /></button>
    </div>)}
    <button type="button" className="button secondary" onClick={() => set([...links, { label: '', href: '#catalog' }])}><Plus size={16} /> Add link</button>
  </div>
}

function CardsEditor({ cards, set }: { cards: TrustCard[]; set: (cards: TrustCard[]) => void }) {
  const edit = (id: string, patch: Partial<TrustCard>) => set(cards.map((card) => card.id === id ? { ...card, ...patch } : card))
  return <>
    {cards.map((card, index) => <div className="editor-box form-stack" key={card.id}>
      <div className="editor-row-title"><strong>Card {index + 1}</strong><button type="button" className="icon-button delete-icon" aria-label={'Remove card ' + (index + 1)} onClick={() => set(cards.filter(({ id }) => id !== card.id))}><Trash2 size={15} /></button></div>
      <Field label="Card title" value={card.title} onChange={(event) => edit(card.id, { title: event.target.value })} />
      <TextArea label="Card description" value={card.description} set={(description) => edit(card.id, { description })} />
      <div className="form-grid"><Select label="Icon" value={card.icon} set={(icon) => edit(card.id, { icon: icon as TrustCard['icon'] })}>{icons.map((icon) => <option key={icon}>{icon}</option>)}</Select>
      <Select label="Color" value={card.tone} set={(tone) => edit(card.id, { tone: tone as TrustCard['tone'] })}>{tones.map((tone) => <option key={tone}>{tone}</option>)}</Select></div>
    </div>)}
    <button type="button" className="button secondary" onClick={() => set([...cards, { id: uid(), title: '', description: '', icon: 'shield', tone: 'mint' }])}><Plus size={16} /> Add card</button>
  </>
}

type FooterFields = Pick<SiteSettings, 'nav' | 'phone' | 'whatsapp' | 'email' | 'address' | 'footerBio' | 'footerLinks' | 'copyright' | 'demoNotice'>
const footerFields = (settings: SiteSettings): FooterFields => ({
  nav: settings.nav, phone: settings.phone, whatsapp: settings.whatsapp, email: settings.email,
  address: settings.address, footerBio: settings.footerBio, footerLinks: settings.footerLinks, copyright: settings.copyright, demoNotice: settings.demoNotice,
})
function FooterFieldsEditor({ value, set }: { value: FooterFields; set: (fields: FooterFields) => void }) {
  return <>
    <div className="form-grid">
      <Field label="Phone" type="tel" value={value.phone} onChange={(event) => set({ ...value, phone: event.target.value })} />
      <Field label="WhatsApp number with country code" type="tel" pattern="[1-9][0-9]{7,14}" value={value.whatsapp} onChange={(event) => set({ ...value, whatsapp: event.target.value })} />
      <Field label="Email" type="email" value={value.email} onChange={(event) => set({ ...value, email: event.target.value })} />
      <Field label="Address" value={value.address} onChange={(event) => set({ ...value, address: event.target.value })} />
    </div>
    <TextArea label="Firm bio" value={value.footerBio} set={(footerBio) => set({ ...value, footerBio })} />
    <Field label="Copyright text ({year} uses the current year)" value={value.copyright} onChange={(event) => set({ ...value, copyright: event.target.value })} />
    <TextArea label="Catalogue notice" value={value.demoNotice} set={(demoNotice) => set({ ...value, demoNotice })} />
    <LinksEditor label="Header links" links={value.nav} set={(nav) => set({ ...value, nav })} />
    <LinksEditor label="Footer links" links={value.footerLinks} set={(footerLinks) => set({ ...value, footerLinks })} />
  </>
}

const sectionNames: Record<CmsSection['id'], string> = {
  announcement: 'Announcement bar', hero: 'Hero', companies: 'Partner companies', categories: 'Categories', catalog: 'Wholesale catalog',
  trust: 'Why choose us', testimonials: 'Testimonials', faq: 'FAQ', cta: 'CTA banner',
}

export function LandingManager() {
  const { state, write, notify } = useCms()
  const [sections, setSections] = useState(() => duplicate(state.sections))
  const [hero, setHero] = useState(() => duplicate(state.hero))
  const [announcement, setAnnouncement] = useState(() => duplicate(state.announcement))
  const [cta, setCta] = useState(() => duplicate(state.cta))
  const [trust, setTrust] = useState(() => duplicate(state.trust))
  const [copy, setCopy] = useState(() => ({ ...shoppingCopy, ...state.copy }))
  const [footer, setFooter] = useState(() => footerFields(state.settings))

  const updateSection = (id: string, patch: Partial<CmsSection>) => setSections((current) => current.map((section) => section.id === id ? { ...section, ...patch } : section))
  const setVisibility = async (id: CmsSection['id'], visible: boolean) => {
    if (await write('landing', (visible ? 'Published section ' : 'Hidden section ') + sectionNames[id], (next) => {
      const section = next.sections.find((item) => item.id === id)
      if (section) section.visible = visible
    })) updateSection(id, { visible })
  }
  const reorder = async (id: CmsSection['id'], step: number) => {
    if (await write('landing', 'Reordered homepage sections', (next) => moveItem(next.sections, next.sections.findIndex((section) => section.id === id), step))) {
      setSections((previous) => {
        const copy = [...previous]
        moveItem(copy, copy.findIndex((section) => section.id === id), step)
        return copy
      })
    }
  }
  const patch = () => ({ sections, hero: { ...hero, image: imageRef(hero.image) }, announcement, cta, trust, copy })
  const save = async (event: FormEvent) => {
    event.preventDefault()
    write('landing', 'Published storefront content', (next) => {
      Object.assign(next, patch())
      Object.assign(next.settings, footer)
    })
  }
  const showPreview = () => {
    try {
      localStorage.setItem(previewKey, JSON.stringify({ ...patch(), settings: { ...state.settings, ...footer } }))
      window.open('/?preview', '_blank', 'noopener,noreferrer')
    } catch (error) { notify((error as Error).message, true) }
  }

  return <>
    <ManagerHeading title="Landing page CMS" description="Edit public content, reorder sections, and preview the storefront.">
      <button className="button secondary" type="button" onClick={showPreview}><Eye size={17} /> Preview draft</button>
      <a className="button secondary" href="/" target="_blank" rel="noreferrer">Preview live site <ArrowUpRight size={16} /></a>
      <button className="button primary" type="submit" form="landing-form"><Save size={17} /> Save &amp; publish</button>
    </ManagerHeading>
    <form id="landing-form" className="form-stack" onSubmit={save}>
      <EditorCard title="Section order & visibility" open>
        {sections.map((section, index) => <div className="editor-box form-stack" key={section.id}>
          <div className="editor-row-title">
            <strong>{sectionNames[section.id]}</strong>
            <div className="row-actions">
              <Toggle label="Show" checked={section.visible} set={(visible) => setVisibility(section.id, visible)} />
              <button type="button" className="icon-button" aria-label={'Move up ' + sectionNames[section.id]} disabled={!index} onClick={() => reorder(section.id, -1)}><ArrowUp size={15} /></button>
              <button type="button" className="icon-button" aria-label={'Move down ' + sectionNames[section.id]} disabled={index === sections.length - 1} onClick={() => reorder(section.id, 1)}><ArrowDown size={15} /></button>
            </div>
          </div>
          {section.id !== 'hero' && section.id !== 'announcement' && <div className="form-grid">
            <Field label="Section title" value={section.title} onChange={(event) => updateSection(section.id, { title: event.target.value })} />
            <Field label="Eyebrow" value={section.eyebrow} onChange={(event) => updateSection(section.id, { eyebrow: event.target.value })} />
            <Field label="Section description" value={section.description} onChange={(event) => updateSection(section.id, { description: event.target.value })} />
          </div>}
        </div>)}
      </EditorCard>
      <EditorCard title="Hero">
        <Field label="Hero badge" value={hero.badge} onChange={(event) => setHero({ ...hero, badge: event.target.value })} />
        <div className="form-grid"><Field label="Headline" value={hero.headline} onChange={(event) => setHero({ ...hero, headline: event.target.value })} /><Field label="Headline accent" value={hero.accent} onChange={(event) => setHero({ ...hero, accent: event.target.value })} /></div>
        <TextArea label="Hero summary" value={hero.summary} set={(summary) => setHero({ ...hero, summary })} />
        <LinkEditor label="Primary CTA" item={hero.primary} set={(primary) => setHero({ ...hero, primary })} />
        <LinkEditor label="Secondary CTA" item={hero.secondary} set={(secondary) => setHero({ ...hero, secondary })} />
        <ImageField label="Hero image" value={hero.image} set={(image) => setHero({ ...hero, image })} />
        <Field label="Hero image alt text" value={hero.imageAlt} onChange={(event) => setHero({ ...hero, imageAlt: event.target.value })} />
        <CardsEditor cards={hero.cards} set={(cards) => setHero({ ...hero, cards })} />
      </EditorCard>
      <EditorCard title="Announcement & CTA banner">
        <Field label="Announcement text" value={announcement.text} onChange={(event) => setAnnouncement({ ...announcement, text: event.target.value })} />
        <LinkEditor label="Announcement CTA" item={announcement.link} set={(link) => setAnnouncement({ ...announcement, link })} />
        <LinkEditor label="Banner CTA" item={cta} set={setCta} />
      </EditorCard>
      <EditorCard title="Why choose us cards"><CardsEditor cards={trust} set={setTrust} /></EditorCard>
      <EditorCard title="Header, footer & contact"><FooterFieldsEditor value={footer} set={setFooter} /></EditorCard>
      <EditorCard title="Storefront labels & forms">
        <div className="form-grid">
          {(Object.keys(copy) as (keyof CmsState['copy'])[]).map((field) => <Field label={field.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())} key={field} value={copy[field]} onChange={(event) => setCopy({ ...copy, [field]: event.target.value })} />)}
        </div>
      </EditorCard>
      <div className="form-actions"><button className="button primary" type="submit"><Save size={17} /> Save &amp; publish</button></div>
    </form>
  </>
}

export function StoriesManager() {
  const { state, write } = useCms()
  const [reviews, setReviews] = useState(() => duplicate(state.testimonials))
  const [faqs, setFaqs] = useState(() => duplicate(state.faqs))
  const editReview = (id: string, patch: Partial<Testimonial>) => setReviews((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item))
  const editFaq = (id: string, patch: Partial<FaqItem>) => setFaqs((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item))
  return <>
    <ManagerHeading title="Testimonials & FAQs" description="Publish partner reviews and answers to wholesale questions."><button form="stories-form" type="submit" className="button primary"><Save size={17} /> Publish changes</button></ManagerHeading>
    <form id="stories-form" className="form-stack" onSubmit={async (event) => {
      event.preventDefault()
      const removed = state.testimonials.filter(({ id }) => !reviews.some((item) => item.id === id)).length + state.faqs.filter(({ id }) => !faqs.some((item) => item.id === id)).length
      write('stories', removed ? 'Deleted ' + removed + ' review or FAQ entries and published changes' : 'Published testimonials and FAQs', (next) => {
        next.testimonials = reviews
        next.faqs = faqs
      })
    }}>
      <EditorCard title="Testimonials" open>
        {!reviews.length && <Empty>No testimonials yet.</Empty>}
        {reviews.map((review, index) => <div className="editor-box form-stack" key={review.id}>
          <div className="editor-row-title"><strong>Review {index + 1}</strong><button type="button" className="icon-button delete-icon" aria-label={'Remove review ' + (index + 1)} onClick={() => setReviews(reviews.filter(({ id }) => id !== review.id))}><Trash2 size={15} /></button></div>
          <div className="form-grid">
            <Field label="Reviewer name" required value={review.name} onChange={(event) => editReview(review.id, { name: event.target.value })} />
            <Field label="Company" value={review.company} onChange={(event) => editReview(review.id, { company: event.target.value })} />
            <Field label="Rating" required type="number" min="1" max="5" value={review.rating} onChange={(event) => editReview(review.id, { rating: Number(event.target.value) })} />
          </div>
          <TextArea label="Review" required value={review.quote} set={(quote) => editReview(review.id, { quote })} />
        </div>)}
        <button type="button" className="button secondary" onClick={() => setReviews([...reviews, { id: uid(), name: '', company: '', quote: '', rating: 5 }])}><Plus size={17} /> Add review</button>
      </EditorCard>
      <EditorCard title="Frequently asked questions" open>
        {!faqs.length && <Empty>No FAQ entries yet.</Empty>}
        {faqs.map((faq, index) => <div className="editor-box form-stack" key={faq.id}>
          <div className="editor-row-title"><strong>Question {index + 1}</strong><button type="button" className="icon-button delete-icon" aria-label={'Remove question ' + (index + 1)} onClick={() => setFaqs(faqs.filter(({ id }) => id !== faq.id))}><Trash2 size={15} /></button></div>
          <Field label="Question" required value={faq.question} onChange={(event) => editFaq(faq.id, { question: event.target.value })} />
          <TextArea label="Answer" required value={faq.answer} set={(answer) => editFaq(faq.id, { answer })} />
        </div>)}
        <button type="button" className="button secondary" onClick={() => setFaqs([...faqs, { id: uid(), question: '', answer: '' }])}><Plus size={17} /> Add FAQ</button>
      </EditorCard>
    </form>
  </>
}

export function SettingsManager() {
  const { state, write, notify, demo, remote } = useCms()
  const [settings, setSettings] = useState(() => duplicate(state.settings))
  const [backup, setBackup] = useState<CmsState | null>(null)
  const [reset, setReset] = useState(false)
  const edit = <K extends keyof SiteSettings>(field: K, value: SiteSettings[K]) => setSettings((current) => ({ ...current, [field]: value }))
  const save = async (event: FormEvent) => {
    event.preventDefault()
    write('settings', 'Saved site settings', (next) => { next.settings = { ...settings, logo: imageRef(settings.logo), icon: imageRef(settings.icon) } })
  }
  const restore = async (backup: CmsState, action: string) => {
    if (await write('settings', action, (next) => {
      const audit = new Map([...backup.audit, ...next.audit].map((entry) => [entry.id, entry]))
      Object.assign(next, upgradeCatalogue(duplicate(backup), demoState, demo))
      next.audit = Array.from(audit.values()).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    })) {
      setSettings(duplicate(backup.settings))
      setBackup(null)
      setReset(false)
    }
  }
  return <>
    <ManagerHeading title="Site settings" description="Manage storefront branding, business details, currency, search metadata, and backups."><button form="settings-form" type="submit" className="button primary"><Save size={17} /> Save settings</button></ManagerHeading>
    <form id="settings-form" onSubmit={save} className="form-stack">
      <EditorCard title="Branding & currency" open>
        <div className="form-grid">
          <Field label="Firm name" required value={settings.name} onChange={(event) => edit('name', event.target.value)} />
          <Field label="Wordmark accent" value={settings.accent} onChange={(event) => edit('accent', event.target.value)} />
          <Field label="Tagline" value={settings.tagline} onChange={(event) => edit('tagline', event.target.value)} />
          <Select label="Currency" value={settings.currency} set={(value) => edit('currency', value as SiteSettings['currency'])}><option value="INR">₹ INR</option><option value="AED">AED</option><option value="USD">$ USD</option></Select>
          <Select label="Storefront theme" value={settings.theme} set={(value) => edit('theme', value as SiteSettings['theme'])}><option value="daylight">Daylight</option><option value="botanical">Botanical</option></Select>
          <Field label="Estimated tax %" type="number" required min="0" max="100" step=".01" value={settings.taxPercent} onChange={(event) => edit('taxPercent', Number(event.target.value))} />
        </div>
        <p className="muted">Clear the custom wordmark to switch to the default SVG mark and editable firm name.</p>
        <ImageField label="Custom logo" value={settings.logo} set={(value) => edit('logo', value)} />
        <ImageField label="Site icon" value={settings.icon} set={(value) => edit('icon', value)} />
      </EditorCard>
      <EditorCard title="Business & contact details">
        <div className="form-grid">
          <Field label="Drug license" value={settings.drugLicense} onChange={(event) => edit('drugLicense', event.target.value)} />
          <Field label="GST registration" value={settings.gst} onChange={(event) => edit('gst', event.target.value)} />
          <Field label="Wholesale ID" value={settings.wholesaleId} onChange={(event) => edit('wholesaleId', event.target.value)} />
        </div>
        <FooterFieldsEditor value={footerFields(settings)} set={(footer) => setSettings({ ...settings, ...footer })} />
      </EditorCard>
      <EditorCard title="Search engine metadata">
        <Field label="SEO title" required value={settings.seoTitle} onChange={(event) => edit('seoTitle', event.target.value)} />
        <TextArea label="Meta description" value={settings.seoDescription} set={(value) => edit('seoDescription', value)} />
      </EditorCard>
    </form>
    <div className="admin-card backup-card">
      <h2>Backup &amp; restore</h2><p className="muted">{remote ? 'Restore replaces catalogue and site content only. Accounts and orders stay in MongoDB.' : 'The backup includes the catalogue, inquiries, staff records, and audit history.'}</p>
      <div className="form-inline">
        <button className="button secondary" onClick={() => download('derma-solution-backup.json', JSON.stringify(state, null, 2), 'application/json')}><Download size={17} /> Export JSON</button>
        <label className="button secondary file-button"><UploadCloud size={17} /> Import JSON<input className="sr-only" type="file" accept="application/json,.json" onChange={async (event) => {
          const file = event.target.files?.[0]
          event.currentTarget.value = ''
          if (!file) return
          try { const data: unknown = JSON.parse(await file.text()); if (!validateBackup(data)) throw new Error('Invalid backup'); setBackup(data) } catch { notify('That file is not a valid Derma Solution backup.', true) }
        }} /></label>
        <button className="button danger" onClick={() => setReset(true)}>Reset to demo data</button>
      </div>
    </div>
    {backup && <Confirm title="Restore from backup" description={remote ? "Replace site content and catalogue with this backup?" : "Replace current content, orders, and staff records with the selected backup?"} close={() => setBackup(null)} label="Restore backup" action={() => restore(backup, 'Restored CMS backup')} />}
    {reset && <Confirm title="Reset workspace" description={remote ? "Reset catalogue and site content? This keeps accounts and orders." : "Reset this demo including staff and orders?"} close={() => setReset(false)} label="Reset workspace" action={() => restore(demoState, 'Reset CMS to demo data')} />}
  </>
}

