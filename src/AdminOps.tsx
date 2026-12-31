import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, ClipboardList, Download, Pencil, Printer, Shield, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Empty, ManagerHeading } from './AdminCatalog'
import { derivePassword, publicProducts, useCms } from './cms'
import { allowedStatuses, dateLabel, initials, money, orderAmounts, quoteStatuses, roleNames, rolePermissions, uid } from './domain'
import type { AdminUser, OrderInquiry, QuoteStatus, RoleId } from './domain'
import { Dialog, download, Field, Select, TextArea, Toggle } from './ui'

export function Overview() {
  const { state, user } = useCms()
  const publicCount = publicProducts(state).length
  const pending = state.orders.filter(({ status }) => status === 'New').length
  const canSeeOrders = user?.role === 'owner' || user?.role === 'sales'
  const stats = user?.role === 'sales' ? [
    { label: 'Total inquiries', value: state.orders.length }, { label: 'New inquiries', value: pending },
    { label: 'Quoted', value: state.orders.filter(({ status }) => status === 'Quoted').length },
    { label: 'Dispatched', value: state.orders.filter(({ status }) => status === 'Dispatched').length },
  ] : [
    { label: 'Total products', value: state.products.length }, { label: 'Visible / hidden', value: publicCount + ' / ' + (state.products.length - publicCount) },
    { label: 'Out of stock', value: state.products.filter((product) => !product.inStock && !product.availabilityPending).length },
    { label: 'Partner companies', value: state.companies.filter(({ visible }) => visible).length },
    ...(canSeeOrders ? [{ label: 'Total inquiries', value: state.orders.length }, { label: 'New inquiries', value: pending }, { label: 'Quoted', value: state.orders.filter(({ status }) => status === 'Quoted').length }, { label: 'Dispatched', value: state.orders.filter(({ status }) => status === 'Dispatched').length }] : []),
    { label: 'Published sections', value: state.sections.filter(({ visible }) => visible).length },
  ]
  return <div className="dashboard">
    <div className="dashboard-section-heading"><div><span>AT A GLANCE</span><h2>Workspace snapshot</h2></div><p>Live totals from your workspace</p></div>
    <div className="kpi-grid">{stats.slice(0, 5).map(({ label, value }) => <article className="admin-card kpi-card" key={label}><p>{label}</p><strong className="mono">{value}</strong></article>)}</div>
    <div className="overview-grid">
      {canSeeOrders && <section className="admin-card overview-panel">
        <div className="editor-row-title"><h2>Recent inquiries</h2><Link className="text-link" to="/admin/orders">View all <ArrowRight size={16} /></Link></div>
        {state.orders.length ? <ul className="overview-list">{state.orders.slice(0, 5).map((order) => <li key={order.id}>
          <Link to={'/admin/orders?quote=' + order.id}><span><strong>{order.contact.organization}</strong><small className="mono">{order.id}</small></span><span className="status-pill mint">{order.status}</span></Link>
        </li>)}</ul> : <Empty>Quote requests from the storefront will appear here.</Empty>}
      </section>}
      {user?.role === 'owner' && <section className="admin-card overview-panel">
        <div className="editor-row-title"><h2>Recent activity</h2><Link className="text-link" to="/admin/audit">Audit log <ArrowRight size={16} /></Link></div>
        {state.audit.length ? <ul className="overview-list">{state.audit.slice(0, 5).map((entry) => <li key={entry.id}><span><strong>{entry.action}</strong><small>{entry.actor} · {dateLabel(entry.at)}</small></span></li>)}</ul> : <Empty>Recorded workspace changes will appear here.</Empty>}
      </section>}
      {!canSeeOrders && <section className="admin-card overview-panel"><h2>Your workspace</h2><p className="muted">Open an available manager to edit and publish your changes.</p><Link className="text-link" to={user?.role === 'catalog' ? '/admin/products' : '/admin/landing'}>Open manager <ArrowRight size={16} /></Link></section>}
    </div>
  </div>
}

function csvCell(value: string | number) {
  const literal = String(value)
  const safe = /^[\s]*[=+\-@\t\r]/.test(literal) ? "'" + literal : literal
  return '"' + safe.replaceAll('"', '""') + '"'
}
function quoteCsv(order: OrderInquiry) {
  const rows = [
    ['Reference', 'Status', 'Pharmacy or clinic', 'Contact', 'Phone', 'City', 'GST or license', 'SKU', 'Product', 'Company', 'Quantity', 'Unit wholesale', 'Currency'],
    ...order.items.map((item) => [
      order.id, order.status, order.contact.organization, order.contact.contact, order.contact.phone, order.contact.city, order.contact.license,
      item.sku, item.name, item.company, item.quantity, item.samplePrice ? 'Sample ' + item.unit / 100 : item.mrp ? item.unit / 100 : 'Pending', order.currency,
    ]),
  ]
  download(order.id + '.csv', rows.map((row) => row.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8')
}

function OrderDetail({ order, close }: { order: OrderInquiry; close: () => void }) {
  const { updateOrder } = useCms()
  const [status, setStatus] = useState(order.status)
  const [notes, setNotes] = useState(order.notes)
  const { subtotal, savings, tax, total } = orderAmounts(order.items, order.taxPercent)
  const pricingConfirmed = order.items.every((item) => item.mrp > 0)
  const message = order.inquiry
  return <Dialog title={(message ? 'Message ' : 'Quote ') + order.id} kind="drawer editor-drawer printable" onClose={close}>
    <article className="print-content form-stack">
      <h3>{order.contact.organization}</h3>
      {order.items.some(item => item.samplePrice) && <p className="route-notice">Includes sample pricing. Confirm the rates before quoting.</p>}
      <dl className="detail-spec">
        {[['Contact', order.contact.contact], ['Phone', order.contact.phone], ['Email', message?.email], ['City', order.contact.city], ['GST / license', order.contact.license], ['Received', dateLabel(order.createdAt)], ['Status', order.status]].filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      {message ? <div className="contact-message"><h3>{message.topic}</h3><p>{message.message}</p></div> : <>
      <div className="table-wrap"><table className="admin-table"><thead><tr><th>Product</th><th>Qty</th><th>Unit price</th></tr></thead><tbody>
        {order.items.map((item) => <tr key={item.productId}><td><strong>{item.name}</strong><small className="mono">{item.sku}</small></td><td className="mono">{item.quantity}</td><td className="mono">{item.mrp ? money(item.unit, order.currency) : 'Pending'}</td></tr>)}
      </tbody></table></div>
      {pricingConfirmed ? <dl className="cart-totals">{[['Subtotal', subtotal], ['Savings', savings], ['Estimated tax', tax], ['Total estimate', total]].map(([label, amount]) => <div key={label}><dt>{label}</dt><dd className="mono">{money(Number(amount), order.currency)}</dd></div>)}</dl> : <p className="muted">Some requested items are awaiting pricing.</p>}
      </>}
    </article>
    <form className="form-stack no-print" onSubmit={async (event) => { event.preventDefault(); if (await updateOrder(order.id, status, notes.trim())) close() }}>
      <Select label={message ? "Inquiry status" : "Quote status"} value={status} set={(value) => setStatus(value as QuoteStatus)}>{allowedStatuses[order.status].filter(s => !message || s === "New" || s === "Closed").map((option) => <option key={option}>{option}</option>)}</Select>
      <TextArea label="Internal notes" value={notes} set={setNotes} />
      <div className="form-actions">
        {!message && <button type="button" className="button secondary" onClick={() => quoteCsv(order)}><Download size={16} /> CSV</button>}
        <button type="button" className="button secondary" onClick={() => window.print()}><Printer size={16} /> Print</button>
        <button type="submit" className="button primary">Save changes</button>
      </div>
    </form>
  </Dialog>
}

export function OrdersManager() {
  const { state } = useCms()
  const [filter, setFilter] = useState('')
  const [query, setQuery] = useState('')
  const [id, setId] = useState(() => new URLSearchParams(window.location.search).get('quote') ?? '')
  const selected = state.orders.find((order) => order.id === id)
  const results = state.orders.filter((order) => (!filter || order.status === filter) && [order.id, order.contact.organization, order.contact.contact, order.contact.city, order.inquiry?.email, order.inquiry?.topic, order.inquiry?.message].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    <ManagerHeading title="Inquiries & orders" description="Read contact messages, review quote requests and update their status." />
    <div className="admin-filters"><Field label="Find an inquiry" type="search" value={query} onChange={(event) => setQuery(event.target.value)} /><Select compact label="Status" value={filter} set={setFilter}><option value="">All statuses</option>{quoteStatuses.map((status) => <option key={status}>{status}</option>)}</Select></div>
    {results.length ? <div className="table-wrap"><table className="admin-table"><thead><tr><th>Reference</th><th>Business</th><th>Received</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>{results.map((order) => <tr key={order.id}><td className="mono">{order.id}</td><td><strong>{order.contact.organization}</strong><small>{order.inquiry?.topic || order.contact.city}</small></td><td>{dateLabel(order.createdAt)}</td><td><span className="status-pill mint">{order.status}</span></td><td><button className="button secondary" onClick={() => setId(order.id)}>{order.inquiry ? "Read message" : "Open quote"} <ArrowRight size={15} /></button></td></tr>)}</tbody>
    </table></div> : <Empty><ClipboardList size={26} /> No inquiries match this view.</Empty>}
    {selected && <OrderDetail key={id} order={selected} close={() => setId('')} />}
  </>
}

const roles = Object.keys(roleNames) as RoleId[]
const blankStaff: Omit<AdminUser, 'id'> = { name: '', email: '', role: 'catalog', active: true, verifier: '', salt: '' }

function StaffEditor({ staff, close }: { staff: AdminUser; close: () => void }) {
  const { state, user, write, notify } = useCms()
  const [draft, setDraft] = useState({ ...staff })
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const existing = state.team.some(({ id }) => id === staff.id)
  const self = user?.id === staff.id
  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const name = draft.name.trim(), email = draft.email.trim().toLowerCase()
      const salt = password ? uid() : draft.salt
      const verifier = password ? await derivePassword(password, salt) : draft.verifier
      if (await write('team', (existing ? 'Updated staff ' : 'Added staff ') + name, (next) => {
        if (!name || !email || (!existing && !verifier)) throw new Error('Enter a name, email, and initial password.')
        if (next.team.some((member) => member.email.toLowerCase() === email && member.id !== draft.id)) throw new Error('This email is already assigned.')
        const index = next.team.findIndex(({ id }) => id === draft.id)
        const value = { ...draft, name, email, salt, verifier }
        if (index < 0) next.team.push(value)
        else next.team[index] = value
        if (!next.team.some((member) => member.active && member.role === 'owner')) throw new Error('The workspace requires an active owner.')
      })) close()
    } catch (error) { notify((error as Error).message, true) }
    finally { setSaving(false) }
  }
  return <Dialog title={existing ? 'Edit staff account' : 'Add staff account'} onClose={close}><form className="form-stack" onSubmit={save}>
    <Field label="Full name" value={draft.name} required onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
    <Field label="Work email" value={draft.email} type="email" required onChange={(event) => setDraft({ ...draft, email: event.target.value })} />
    {self ? <p className="muted">Role · {roleNames[draft.role]}</p> : <>
      <Select label="Role" value={draft.role} set={(value) => setDraft({ ...draft, role: value as RoleId })}>{roles.map((role) => <option key={role} value={role}>{roleNames[role]}</option>)}</Select>
      <Toggle label="Active" checked={draft.active} set={(active) => setDraft({ ...draft, active })} />
    </>}
    <Field label={existing ? 'New password (optional)' : 'Initial password'} type="password" autoComplete="new-password" minLength={12} required={!existing} value={password} onChange={(event) => setPassword(event.target.value)} />
    <button className="button primary" type="submit" disabled={saving}>Save staff account</button>
  </form></Dialog>
}

export function TeamManager() {
  const { state, user, write } = useCms()
  const [staff, setStaff] = useState<AdminUser | null>(null)
  return <>
    <ManagerHeading title="Team & roles" description="Manage staff accounts and review role permissions."><button className="button primary" onClick={() => setStaff({ ...blankStaff, id: uid() })}><UserPlus size={17} /> Add staff</button></ManagerHeading>
    <div className="record-list">
      {state.team.map((member) => <article className="record-row" key={member.id}>
        <span className="user-avatar">{initials(member.name)}</span>
        <div className="record-main"><strong>{member.name}</strong><small>{member.email}</small></div>
        <span className="status-pill clinical">{roleNames[member.role]}</span>
        {member.id !== user?.id && <Toggle label="Active" checked={member.active} set={(active) => write('team', (active ? 'Activated ' : 'Suspended ') + member.name, (next) => {
          const entry = next.team.find(({ id }) => id === member.id)
          if (entry) entry.active = active
          if (!next.team.some((item) => item.active && item.role === 'owner')) throw new Error('At least one owner must stay active.')
        })} />}
        <button className="icon-button" aria-label={'Edit ' + member.name} onClick={() => setStaff(member)}><Pencil size={15} /></button>
      </article>)}
    </div>
    <div className="admin-card role-matrix"><div className="editor-row-title"><h2>Permission matrix</h2><Shield size={20} /></div><div className="permission-grid">
      {roles.map((role) => <article key={role}><h3>{roleNames[role]}</h3><ul>{rolePermissions[role].map((permission) => <li key={permission}>{permission.replace('-', ' ')}</li>)}</ul></article>)}
    </div></div>
    {staff && <StaffEditor key={staff.id} staff={staff} close={() => setStaff(null)} />}
  </>
}

export function AuditManager() {
  const { state } = useCms()
  const [query, setQuery] = useState('')
  const results = state.audit.filter((entry) => (entry.actor + ' ' + entry.action).toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    <ManagerHeading title="Audit log" description="Review the append-only activity history for this workspace." />
    <div className="admin-filters"><Field label="Filter activity" type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
    {results.length ? <div className="table-wrap"><table className="admin-table"><thead><tr><th>Action</th><th>Actor</th><th>Time</th></tr></thead><tbody>{results.map((entry) => <tr key={entry.id}><td>{entry.action}</td><td>{entry.actor}</td><td className="mono">{dateLabel(entry.at)}</td></tr>)}</tbody></table></div> : <Empty>No matching events.</Empty>}
  </>
}
