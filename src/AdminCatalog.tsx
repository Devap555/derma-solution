import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ArrowDown, ArrowUp, Copy, Grid2X2, ImagePlus, List, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { imageRef, readImage, useCms } from './cms'
import { icons, money, productCount, tones, uid, wholesalePrice } from './domain'
import type { Category, Company, Product } from './domain'
import { CmsIcon, CompanyMark, Confirm, Dialog, Field, ImageField, ImageUpload, Picture, Select, TextArea, Toggle } from './ui'

export function ManagerHeading({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <div className="manager-heading"><div><h1>{title}</h1><p>{description}</p></div>{children && <div className="manager-actions">{children}</div>}</div>
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="admin-empty">{children}</p>
}

export const emptyProduct: Omit<Product, 'id'> = {
  name: '', pack: '', companyId: '', categoryId: '', sku: '', image: '', mrp: 0, discount: 0,
  moq: 1, visible: true, featured: false, inStock: false, availabilityPending: true,
  composition: '', description: '', usage: '', batch: '',
}

export function ProductEditor({
  product, close, onSaved, onDelete, onMove, canMovePrev, canMoveNext, title,
}: {
  product: Product
  close: () => void
  onSaved?: (saved: Product, isNew: boolean) => void
  onDelete?: () => void
  onMove?: (step: -1 | 1) => void
  canMovePrev?: boolean
  canMoveNext?: boolean
  title?: string
}) {
  const { state, write } = useCms()
  const [draft, setDraft] = useState({ ...product })
  const [error, setError] = useState('')
  const existing = state.products.some(({ id }) => id === draft.id)
  const set = <K extends keyof Product>(key: K, value: Product[K]) => setDraft((previous) => ({ ...previous, [key]: value }))
  const save = async (event: FormEvent) => {
    event.preventDefault()
    const name = draft.name.trim()
    const sku = draft.sku.trim()
    if (!name || !sku) { setError('Enter a product name and SKU.'); return }
    const action = existing && draft.discount !== product.discount ? 'Updated discount for ' : existing ? 'Updated ' : 'Added product '
    let savedValue: Product | null = null
    if (await write('products', action + name, (next) => {
      if (next.products.some((p) => p.id !== draft.id && p.sku.toLowerCase() === sku.toLowerCase())) throw new Error('This SKU already exists.')
      const value = {
        ...draft, name, sku, image: imageRef(draft.image),
        samplePrice: !!draft.samplePrice && draft.mrp === product.mrp && draft.discount === product.discount,
        sampleStock: !!draft.sampleStock && draft.inStock === product.inStock && draft.availabilityPending === product.availabilityPending,
      }
      savedValue = value
      const index = next.products.findIndex(({ id }) => id === value.id)
      if (index >= 0) next.products[index] = value
      else next.products.push(value)
    })) {
      if (savedValue) onSaved?.(savedValue, !existing)
      close()
    }
  }
  const setPrice = (wholesale: number) => set('discount', draft.mrp <= 0 ? 0 : Math.round(Math.max(0, Math.min(100, (1 - wholesale / draft.mrp) * 100)) * 10000) / 10000)
  const stock = draft.availabilityPending ? 'pending' : draft.inStock ? 'yes' : 'no'
  return <Dialog title={title ?? (existing ? 'Edit product' : 'Add product')} kind="product-editor" onClose={close}>
    <form onSubmit={save}>
      <div className="product-editor-fields">
        <div className="form-stack">
          <div className="form-grid">
            <Field label="Product name" value={draft.name} required maxLength={140} onChange={(event) => set('name', event.target.value)} />
            <Field label="Pack size" value={draft.pack} onChange={(event) => set('pack', event.target.value)} />
            <Select label="Company" value={draft.companyId} set={(value) => set('companyId', value)}><option value="">Unassigned</option>{state.companies.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select>
            <Select label="Category" value={draft.categoryId} set={(value) => set('categoryId', value)}><option value="">Unassigned</option>{state.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select>
            <Field label="SKU" value={draft.sku} required maxLength={64} onChange={(event) => set('sku', event.target.value)} />
            <Field label="Batch information" value={draft.batch} onChange={(event) => set('batch', event.target.value)} />
            <Field label={'MRP (' + state.settings.currency + ')'} type="number" min="0" max="100000000" step=".01" value={draft.mrp / 100} onChange={(event) => set('mrp', Math.round(Number(event.target.value) * 100))} />
            <Field label="Discount %" type="number" min="0" max="100" step=".0001" value={draft.discount} onChange={(event) => set('discount', Number(event.target.value))} />
            <Field label="Wholesale price" type="number" min="0" max={draft.mrp / 100} step=".01" disabled={!draft.mrp} value={wholesalePrice(draft) / 100} onChange={(event) => setPrice(Number(event.target.value) * 100)} />
            <Field label="Minimum order quantity" type="number" required min={1} max={9999} value={draft.moq || ''} onChange={(event) => set('moq', Number(event.target.value))} />
          </div>
          <p className="muted">{draft.samplePrice ? 'Sample pricing. Enter your own rate or set MRP to 0 for price on request.' : 'Leave MRP at 0 to show price on request.'}</p>
          {product.samplePrice && draft.mrp === product.mrp && draft.discount === product.discount && <Toggle label="Confirm these prices" checked={!draft.samplePrice} set={confirmed => set('samplePrice', !confirmed)} />}
          <Select label="Stock status" value={stock} set={(value) => setDraft((previous) => ({ ...previous, inStock: value === 'yes', availabilityPending: value === 'pending' }))}>
            <option value="pending">Confirm availability</option><option value="yes">In stock</option><option value="no">Out of stock</option>
          </Select>
          <div className="form-inline">
            {product.sampleStock && draft.inStock === product.inStock && draft.availabilityPending === product.availabilityPending && <Toggle label="Confirm stock" checked={!draft.sampleStock} set={confirmed => set('sampleStock', !confirmed)} />}
            <Toggle label="Visible" checked={draft.visible} set={(value) => set('visible', value)} />
            <Toggle label="Featured" checked={draft.featured} set={(value) => set('featured', value)} />
          </div>
        </div>
        <div className="form-stack">
          <ImageField label="Product image" value={draft.image} set={(value) => set('image', value)} />
          <TextArea label="Salt / composition" value={draft.composition} set={(value) => set('composition', value)} />
          <TextArea label="Full description" value={draft.description} set={(value) => set('description', value)} />
          <TextArea label="Usage notes" value={draft.usage} set={(value) => set('usage', value)} />
        </div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        {(onDelete || onMove) && (
          <div style={{ marginInlineEnd: 'auto', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {onMove && (
              <>
                <button type="button" className="button secondary" disabled={!canMovePrev} onClick={() => onMove(-1)}><ArrowUp size={14} /> Earlier</button>
                <button type="button" className="button secondary" disabled={!canMoveNext} onClick={() => onMove(1)}><ArrowDown size={14} /> Later</button>
              </>
            )}
            {onDelete && existing && <button type="button" className="button danger" onClick={onDelete}><Trash2 size={14} /> Delete</button>}
          </div>
        )}
        <button type="button" className="button secondary" onClick={close}>Cancel</button>
        <button className="button primary" type="submit">Save product</button>
      </div>
    </form>
  </Dialog>
}

export function ProductsManager({ readOnly = false }: { readOnly?: boolean }) {
  const { state, write } = useCms()
  const [draft, setDraft] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState<Product | null>(null)
  const [query, setQuery] = useState('')
  const [company, setCompany] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [cards, setCards] = useState(false)
  const list = state.products.filter((product) => {
    if (company && product.companyId !== company || category && product.categoryId !== category) return false
    if (status === 'active' && !product.visible || status === 'hidden' && product.visible || status === 'stock' && (product.inStock || product.availabilityPending) || status === 'featured' && !product.featured || status === 'pending' && !product.availabilityPending) return false
    const index = [product.name, product.sku, product.composition, state.companies.find(({ id }) => id === product.companyId)?.name].join(' ').toLowerCase()
    return query.trim().toLowerCase().split(/\s+/).every((word) => index.includes(word))
  })
  const companyName = (id: string) => state.companies.find((company) => company.id === id)?.name ?? 'Unassigned'
  const stockName = (product: Product) => product.inStock ? 'In stock' : product.availabilityPending ? 'Confirm availability' : 'Out of stock'
  const switchValue = (product: Product, field: 'visible' | 'inStock' | 'featured', value: boolean) => {
    const verb = field === 'visible' ? value ? 'Published ' : 'Hidden ' : field === 'featured' ? 'Updated featured status for ' : 'Updated stock for '
    write('products', verb + product.name, (next) => {
      const match = next.products.find(({ id }) => id === product.id)
      if (!match) throw new Error('Product was removed.')
      match[field] = value
      if (field === 'inStock') { match.availabilityPending = false; match.sampleStock = false }
    })
  }
  const switches = (product: Product) => <div className="row-switches">
    <Toggle label="Visible" checked={product.visible} set={(value) => switchValue(product, 'visible', value)} />
    <Toggle label="In stock" checked={product.inStock} set={(value) => switchValue(product, 'inStock', value)} />
    <Toggle label="Featured" checked={product.featured} set={(value) => switchValue(product, 'featured', value)} />
  </div>
  const actions = (product: Product) => <div className="row-actions"><button type="button" className="icon-button" aria-label={'Edit ' + product.name} onClick={() => setDraft(product)}><Pencil size={15} /></button><button type="button" className="icon-button delete-icon" aria-label={'Delete ' + product.name} onClick={() => setDeleting(product)}><Trash2 size={15} /></button></div>
  const price = (product: Product) => product.mrp ? money(wholesalePrice(product), state.settings.currency) : 'On request'

  return <>
    <ManagerHeading title={readOnly ? 'Product price sheet' : 'Products'} description={readOnly ? 'Read-only wholesale pricing and pack information.' : 'Manage wholesale prices, product media, and availability.'}>
      {!readOnly && <button type="button" className="button primary" onClick={() => setDraft({ ...emptyProduct, id: uid() })}><Plus size={17} /> Add product</button>}
    </ManagerHeading>
    {list.some(p => p.samplePrice || p.sampleStock) && <p className="route-notice">Sample prices and stock are shown for preview. Edit each product to confirm your rates and availability.</p>}
    <div className="admin-filters">
      <label className="search-field"><Search size={17} /><input type="search" aria-label="Search products" placeholder="Search products or SKUs" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <Select compact label="Company" value={company} set={setCompany}><option value="">All companies</option>{state.companies.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select>
      <Select compact label="Category" value={category} set={setCategory}><option value="">All categories</option>{state.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select>
      <Select compact label="Status" value={status} set={setStatus}><option value="">All statuses</option><option value="active">Active</option><option value="hidden">Hidden</option><option value="stock">Out of stock</option><option value="pending">Confirm availability</option><option value="featured">Featured</option></Select>
      <div className="row-actions"><button className="icon-button" type="button" aria-label="Table view" aria-pressed={!cards} onClick={() => setCards(false)}><List size={17} /></button><button className="icon-button" type="button" aria-label="Card view" aria-pressed={cards} onClick={() => setCards(true)}><Grid2X2 size={17} /></button></div>
    </div>
    {!list.length ? <Empty>No products match your filters.</Empty> : cards ? <div className="admin-product-cards">
      {list.map((product) => <article key={product.id} className="admin-card inventory-card"><Picture src={product.image} /><h2>{product.name}</h2><p className="muted">{companyName(product.companyId)} · {product.sku}</p><p className="mono">{price(product)} · {stockName(product)}</p>{!readOnly && <>{switches(product)}{actions(product)}</>}</article>)}
    </div> : <div className="table-wrap"><table className="admin-table">
      <thead><tr><th>Product</th><th>Company</th><th>Wholesale</th><th>Availability</th>{!readOnly && <><th>Controls</th><th>Actions</th></>}</tr></thead>
      <tbody>{list.map((product) => <tr key={product.id}>
        <td><div className="table-product"><Picture src={product.image} /><span><strong>{product.name}</strong><small className="mono">{product.sku} {product.pack && '· ' + product.pack}</small></span></div></td>
        <td>{companyName(product.companyId)}</td><td><span className="mono">{price(product)}</span>{product.discount > 0 && <small className="table-discount">{product.discount}% off{product.samplePrice && ' · Sample'}</small>}</td>
        <td><span className={'status-pill ' + (product.inStock ? 'mint' : product.availabilityPending ? 'clinical' : 'coral')}>{stockName(product)}</span></td>
        {!readOnly && <><td>{switches(product)}</td><td>{actions(product)}</td></>}
      </tr>)}</tbody>
    </table></div>}
    {draft && !readOnly && <ProductEditor key={draft.id} product={draft} close={() => setDraft(null)} />}
    {deleting && !readOnly && <Confirm title="Delete product" description={'Remove ' + deleting.name + ' from the catalogue? Existing quotes retain their product details.'} close={() => setDeleting(null)} action={async () => {
      if (await write('products', 'Deleted product ' + deleting.name, (next) => { next.products = next.products.filter(({ id }) => id !== deleting.id) })) setDeleting(null)
    }} />}
  </>
}

function moveItem<T>(items: T[], index: number, step: number) {
  const target = index + step
  if (index < 0 || target < 0 || target >= items.length) return
  ;[items[index], items[target]] = [items[target], items[index]]
}
export { moveItem }

export function CompaniesManager() {
  const { state, write } = useCms()
  const [draft, setDraft] = useState<Company | null>(null)
  const [deleting, setDeleting] = useState<Company | null>(null)
  const edit = <K extends keyof Company>(field: K, value: Company[K]) => setDraft((previous) => previous && ({ ...previous, [field]: value }))
  return <>
    <ManagerHeading title="Companies" description="Manage the names and logos shown in Shop by company."><button className="button primary" onClick={() => setDraft({ id: uid(), name: '', monogram: '', tagline: '', logo: '', visible: true })}><Plus size={17} /> Add company</button></ManagerHeading>
    <div className="record-list">
      {state.companies.map((company) => <article className="record-row company-row" key={company.id}>
        <CompanyMark company={company} />
        <div className="record-main"><strong>{company.name}</strong><small>{company.tagline && company.tagline + ' · '}{productCount(state.products.filter((p) => p.companyId === company.id).length)}</small></div>
        <Toggle label="Visible" checked={company.visible} set={(value) => write('companies', (value ? 'Published ' : 'Hidden ') + company.name, (next) => { const match = next.companies.find(({ id }) => id === company.id); if (match) match.visible = value })} />
        <div className="row-actions">
          <ImageUpload label="Upload logo" name={'Upload logo for ' + company.name} set={(logo) => setDraft({ ...company, logo })} />
          <button className="button secondary" aria-label={'Edit ' + company.name} onClick={() => setDraft(company)}><Pencil size={15} /> Edit</button>
          <button className="icon-button delete-icon" aria-label={'Delete ' + company.name} onClick={() => setDeleting(company)}><Trash2 size={15} /></button>
        </div>
      </article>)}
    </div>
    {!state.companies.length && <Empty>No companies yet.</Empty>}
    {draft && <Dialog title="Company details" kind="company-editor" onClose={() => setDraft(null)}><form className="form-stack" onSubmit={async (event) => {
      event.preventDefault()
      if (await write('companies', 'Saved company ' + draft.name, (next) => {
        const updated = { ...draft, name: draft.name.trim(), logo: imageRef(draft.logo) }
        if (!updated.name) throw new Error('Enter a company name.')
        const index = next.companies.findIndex(({ id }) => id === draft.id)
        if (index === -1) next.companies.push(updated)
        else next.companies[index] = updated
      })) setDraft(null)
    }}>
      <Field label="Company name" value={draft.name} required onChange={(event) => edit('name', event.target.value)} />
      <ImageField label="Company logo" uploadLabel="Upload logo" value={draft.logo} set={(value) => edit('logo', value)} />
      <div className="form-grid">
        <Field label="Monogram" value={draft.monogram} placeholder="Optional initials" maxLength={5} onChange={(event) => edit('monogram', event.target.value)} />
        <Field label="Tagline" value={draft.tagline} placeholder="Optional" onChange={(event) => edit('tagline', event.target.value)} />
      </div>
      <Toggle label="Visible" checked={draft.visible} set={(value) => edit('visible', value)} />
      <div className="form-actions">
        <button type="button" className="button secondary" onClick={() => setDraft(null)}>Cancel</button>
        <button className="button primary" type="submit">Save company</button>
      </div>
    </form></Dialog>}
    {deleting && <Confirm title="Delete company" description={'Remove ' + deleting.name + '? Its products will become unassigned.'} close={() => setDeleting(null)} action={async () => {
      if (await write('companies', 'Deleted company ' + deleting.name, (next) => {
        next.companies = next.companies.filter(({ id }) => id !== deleting.id)
        next.products.forEach((p) => { if (p.companyId === deleting.id) p.companyId = '' })
      })) setDeleting(null)
    }} />}
  </>
}

export function CategoriesManager() {
  const { state, write } = useCms()
  const [draft, setDraft] = useState<Category | null>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)
  const edit = <K extends keyof Category>(field: K, value: Category[K]) => setDraft((previous) => previous && ({ ...previous, [field]: value }))
  const move = (id: string, step: number) => write('categories', 'Reordered categories', (next) => moveItem(next.categories, next.categories.findIndex((item) => item.id === id), step))
  return <>
    <ManagerHeading title="Categories" description="Create and reorder the storefront filter categories."><button className="button primary" onClick={() => setDraft({ id: uid(), name: '', icon: 'flask', tone: 'mint', visible: true })}><Plus size={17} /> Add category</button></ManagerHeading>
    <div className="record-list">
      {state.categories.map((category, index) => <article className="record-row" key={category.id}>
        <span className={'symbol ' + category.tone}><CmsIcon name={category.icon} /></span>
        <div className="record-main"><strong>{category.name}</strong><small>{state.products.filter((p) => p.categoryId === category.id).length} products</small></div>
        <Toggle label="Visible" checked={category.visible} set={(value) => write('categories', (value ? 'Published ' : 'Hidden ') + category.name, (next) => { const match = next.categories.find(({ id }) => id === category.id); if (match) match.visible = value })} />
        <div className="row-actions">
          <button className="icon-button" aria-label={'Move up ' + category.name} disabled={!index} onClick={() => move(category.id, -1)}><ArrowUp size={15} /></button>
          <button className="icon-button" aria-label={'Move down ' + category.name} disabled={index === state.categories.length - 1} onClick={() => move(category.id, 1)}><ArrowDown size={15} /></button>
          <button className="icon-button" aria-label={'Edit ' + category.name} onClick={() => setDraft(category)}><Pencil size={15} /></button>
          <button className="icon-button delete-icon" aria-label={'Delete ' + category.name} onClick={() => setDeleting(category)}><Trash2 size={15} /></button>
        </div>
      </article>)}
    </div>
    {!state.categories.length && <Empty>No categories yet.</Empty>}
    {draft && <Dialog title="Category details" onClose={() => setDraft(null)}><form className="form-stack" onSubmit={async (event) => {
      event.preventDefault()
      if (await write('categories', 'Saved category ' + draft.name, (next) => {
        const updated = { ...draft, name: draft.name.trim() }
        if (!updated.name) throw new Error('Enter a category name.')
        const index = next.categories.findIndex(({ id }) => id === draft.id)
        if (index === -1) next.categories.push(updated)
        else next.categories[index] = updated
      })) setDraft(null)
    }}>
      <Field label="Category name" value={draft.name} required onChange={(event) => edit('name', event.target.value)} />
      <div className="form-grid"><Select label="Icon" value={draft.icon} set={(value) => edit('icon', value as Category['icon'])}>{icons.map((icon) => <option key={icon}>{icon}</option>)}</Select><Select label="Color" value={draft.tone} set={(value) => edit('tone', value as Category['tone'])}>{tones.map((tone) => <option key={tone}>{tone}</option>)}</Select></div>
      <span className={'symbol ' + draft.tone}><CmsIcon name={draft.icon} /></span>
      <Toggle label="Visible" checked={draft.visible} set={(value) => edit('visible', value)} />
      <button className="button primary" type="submit">Save category</button>
    </form></Dialog>}
    {deleting && <Confirm title="Delete category" description={'Remove ' + deleting.name + '? Its products will become unassigned.'} close={() => setDeleting(null)} action={async () => {
      if (await write('categories', 'Deleted category ' + deleting.name, (next) => {
        next.categories = next.categories.filter(({ id }) => id !== deleting.id)
        next.products.forEach((p) => { if (p.categoryId === deleting.id) p.categoryId = '' })
      })) setDeleting(null)
    }} />}
  </>
}

export function MediaManager() {
  const { state, write, notify } = useCms()
  const [deleting, setDeleting] = useState('')
  const [image, setImage] = useState<{ name: string; source: string } | null>(null)
  const [query, setQuery] = useState('')
  const list = state.media.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    <ManagerHeading title="Media library" description="Manage product images, partner logos, and storefront banners.">
      <label className="button primary file-button"><ImagePlus size={17} /> Upload image<input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp,image/gif" onChange={async (event) => {
        const file = event.target.files?.[0]
        event.currentTarget.value = ''
        if (!file) return
        try { setImage({ name: file.name, source: await readImage(file) }) } catch (error) { notify((error as Error).message, true) }
      }} /></label>
      <button className="button secondary" onClick={() => setImage({ name: '', source: '' })}><Plus size={16} /> Add URL</button>
    </ManagerHeading>
    <div className="admin-filters"><label className="search-field"><Search size={17} /><input type="search" aria-label="Search media" placeholder="Search media" value={query} onChange={(event) => setQuery(event.target.value)} /></label></div>
    {list.length ? <div className="media-grid">
      {list.map((asset) => <article className="admin-card media-card" key={asset.id}><Picture src={asset.source} alt={asset.name} /><div><strong>{asset.name}</strong><div className="row-actions">
        <button className="icon-button" aria-label={'Copy image reference for ' + asset.name} onClick={async () => { try { await navigator.clipboard.writeText(asset.source); notify('Copied image reference') } catch { notify('Clipboard access is unavailable.', true) } }}><Copy size={15} /></button>
        <button className="icon-button delete-icon" aria-label={'Delete ' + asset.name} onClick={() => setDeleting(asset.id)}><Trash2 size={15} /></button>
      </div></div></article>)}
    </div> : <Empty>No media found.</Empty>}
    {image && <Dialog title="Add media" onClose={() => setImage(null)}><form className="form-stack" onSubmit={async (event) => {
      event.preventDefault()
      if (await write('media', 'Added media ' + image.name, (next) => {
        const source = imageRef(image.source)
        if (!source || !image.name.trim()) throw new Error('An image and name are required.')
        next.media.push({ ...image, name: image.name.trim(), source, id: uid() })
      })) setImage(null)
    }}>
      <Field label="Media name" required value={image.name} onChange={(event) => setImage({ ...image, name: event.target.value })} />
      <ImageField label="Image" value={image.source} set={(source) => setImage({ ...image, source })} />
      <button className="button primary" type="submit">Save media</button>
    </form></Dialog>}
    {deleting && <Confirm title="Remove media reference" description="Existing sections and products will keep their saved image references." close={() => setDeleting('')} action={async () => {
      if (await write('media', 'Deleted media reference', (next) => { next.media = next.media.filter(({ id }) => id !== deleting) })) setDeleting('')
    }} />}
  </>
}
