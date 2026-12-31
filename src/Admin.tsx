import './admin-login.css'
import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  Activity, AlertCircle, ArrowLeft, Eye, EyeOff, ArrowUpRight, Boxes, Building2, ClipboardList,
  FileText, FileImage, Grid2X2, LayoutDashboard, LayoutTemplate, Lock, LogIn, LogOut, Mail, Menu,
  Settings2, ShieldCheck, UsersRound,
} from 'lucide-react'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { canAccess, useCms } from './cms'
import { demoPassword, demoState, initials, roleNames } from './domain'
import type { Permission } from './domain'
import { Brand, DermaLogo, Dialog, ThemeToggle } from './ui'

const nav = [
  { path: '', label: 'Overview', permission: 'overview', icon: LayoutDashboard },
  { path: 'products', label: 'Products', permission: 'products', icon: Boxes },
  { path: 'companies', label: 'Companies', permission: 'companies', icon: Building2 },
  { path: 'categories', label: 'Categories', permission: 'categories', icon: Grid2X2 },
  { path: 'landing', label: 'Landing page CMS', permission: 'landing', icon: LayoutTemplate },
  { path: 'media', label: 'Media library', permission: 'media', icon: FileImage },
  { path: 'stories', label: 'Testimonials & FAQs', permission: 'stories', icon: FileText },
  { path: 'orders', label: 'Inquiries & orders', permission: 'orders', icon: ClipboardList },
  { path: 'price-sheet', label: 'Product price sheet', permission: 'price-sheet', icon: FileText },
  { path: 'team', label: 'Team & roles', permission: 'team', icon: UsersRound },
  { path: 'audit', label: 'Audit log', permission: 'audit', icon: Activity },
  { path: 'settings', label: 'Site settings', permission: 'settings', icon: Settings2 },
] satisfies ReadonlyArray<{ path: string; label: string; permission: Permission; icon: typeof Boxes }>

export { nav as adminNav }

export function ProtectedRoute({ permission, children }: { permission?: Permission; children: ReactNode }) {
  const { user } = useCms()
  const location = useLocation()
  if (!user) return <Navigate to="/admin/login" replace state={{ from: location.pathname + location.search }} />
  if (permission && !canAccess(user.role, permission)) return <Navigate to="/admin" replace state={{ restricted: true }} />
  return children
}

export function Login() {
  const { state, user, login, demo } = useCms()
  const location = useLocation()
  const [show, setShow] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const destination = typeof location.state?.from === 'string' && /^\/admin(?:\/|\?|$)/.test(location.state.from) ? location.state.from : '/admin'
  const signIn = async (mail: string, secret: string) => {
    if (working) return
    setError('')
    setWorking(true)
    try { if (!await login(mail, secret)) setError('The email or password is incorrect, or the account is suspended.') }
    catch { setError('Sign-in could not be saved in this browser. Try again on localhost or HTTPS.') }
    finally { setWorking(false) }
  }
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void signIn(email, password) }
  if (user) return <Navigate to={destination} replace />
  return <main className="login-page">
    <section className="login-visual" aria-label="Workspace overview">
      <div className="login-visual-brand">
        <DermaLogo size={34} />
        <span>{state.settings.name} <em>{state.settings.accent}</em></span>
      </div>
      <div className="login-visual-inner">
        <p className="login-visual-kicker"><ShieldCheck size={13} /> Derma Solution · Admin</p>
        <h2>Your wholesale workspace, in one place.</h2>
        <p>Manage products, digital e-book pages, partner companies, and buyer quote inquiries from a single secure console.</p>
        <div className="login-feature-list">
          <div className="login-feature-item">
            <span className="login-feature-icon"><Boxes size={18} /></span>
            <div><strong>Products &amp; e-book catalogue</strong><small>Edit rates, packs, stock and flipbook pages</small></div>
          </div>
          <div className="login-feature-item">
            <span className="login-feature-icon"><Building2 size={18} /></span>
            <div><strong>Partner companies</strong><small>Maintain brand logos, listings and categories</small></div>
          </div>
          <div className="login-feature-item">
            <span className="login-feature-icon"><ClipboardList size={18} /></span>
            <div><strong>Wholesale inquiries</strong><small>Review quote carts and respond faster</small></div>
          </div>
        </div>
      </div>
      <div className="login-visual-meta">
        <ShieldCheck size={15} />
        <span>Role-based staff access · Protected sessions</span>
      </div>
    </section>

    <section className="login-content">
      <header className="login-options">
        <Link className="login-back-pill" to="/"><ArrowLeft size={15} /> Back to storefront</Link>
        <ThemeToggle />
      </header>
      <div className="login-stage">
        <div className="login-card">
          <div className="login-card-brand"><Brand settings={state.settings} home="/" /></div>
          <div className="login-card-head">
            <span className="login-pill"><ShieldCheck size={12} /> Staff portal</span>
            <h1>Admin sign in</h1>
            <p>Enter your work credentials to access the Derma Solution workspace.</p>
          </div>
          <form className="login-form" onSubmit={submit}>
            <label className="login-field">
              <span>Work email</span>
              <div className="login-input-wrap">
                <Mail size={17} className="login-input-icon" aria-hidden="true" />
                <input type="email" autoComplete="username" required placeholder="name@dermasolution.com" value={email} onChange={event => setEmail(event.target.value)} />
              </div>
            </label>
            <label className="login-field">
              <span>Password</span>
              <div className="login-input-wrap">
                <Lock size={17} className="login-input-icon" aria-hidden="true" />
                <input type={show ? 'text' : 'password'} autoComplete="current-password" required placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} />
                <button type="button" className="login-eye" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </div>
            </label>
            {error && <p className="login-error-box" role="alert"><AlertCircle size={16} aria-hidden="true" /><span>{error}</span></p>}
            <button type="submit" className="button primary full login-submit" disabled={working}><LogIn size={17} /> {working ? 'Signing in…' : 'Sign in to workspace'}</button>
          </form>
          {demo && (
            <div className="login-demo">
              <div className="login-demo-divider"><span>Quick demo sign-in</span></div>
              <div className="login-demo-grid">
                {demoState.team.map(member => (
                  <button
                    key={member.id}
                    type="button"
                    className="login-demo-btn"
                    disabled={working}
                    onClick={() => void signIn(member.email, demoPassword)}
                  >
                    <strong>{roleNames[member.role]}</strong>
                    <small className="mono">{member.email}</small>
                  </button>
                ))}
              </div>
              <p className="login-demo-note">Demo password: <code className="mono">{demoPassword}</code> · Shown in demo mode only.</p>
            </div>
          )}
          <footer className="login-card-foot">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Authorized staff only. Access permissions follow your assigned role.</span>
          </footer>
        </div>
      </div>
    </section>
  </main>
}

export function AdminShell() {
  const { state, user, logout } = useCms()
  const [drawer, setDrawer] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  useEffect(() => { window.scrollTo(0, 0) }, [location.pathname])
  if (!user) return null
  const current = nav.find(({ path }) => '/admin' + (path ? '/' + path : '') === location.pathname)
  const items = nav.filter(({ permission }) => canAccess(user.role, permission))
  const signOut = async () => { await logout(); navigate('/admin/login', { replace: true }) }
  const links = (click?: () => void) => <nav className="admin-nav" aria-label="Admin navigation">
    {items.map(({ path, label, icon: Icon }) => <NavLink key={path} to={'/admin' + (path ? '/' + path : '')} end onClick={click}><Icon size={18} /><span>{label}</span></NavLink>)}
  </nav>
  const account = <div className="admin-account"><span className="user-avatar">{initials(user.name)}</span><div><strong>{user.name}</strong><small>{roleNames[user.role]}</small></div></div>
  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <Brand settings={state.settings} home="/admin" />
      {links()}
      <div className="admin-sidebar-bottom">{account}<button className="button secondary full" onClick={signOut}><LogOut size={17} /> Sign out</button></div>
    </aside>
    <div className="admin-workspace">
      <header className="admin-topbar">
        <div><button className="icon-button admin-menu-trigger" aria-label="Open admin menu" onClick={() => setDrawer(true)}><Menu size={20} /></button><strong>{current?.label ?? 'Administration'}</strong></div>
        <div><ThemeToggle /><Link className="button secondary storefront-link" to="/"><span>Storefront</span><ArrowUpRight size={16} /></Link>{account}</div>
      </header>
      <main className="admin-main">
        {location.state?.restricted && <p className="route-notice" role="alert">Your role does not have access to that page.</p>}
        <Outlet />
      </main>
    </div>
    {drawer && <Dialog title="Administration" kind="drawer admin-drawer-mobile" onClose={() => setDrawer(false)}>
      {account}{links(() => setDrawer(false))}<button className="button secondary full" onClick={signOut}><LogOut size={17} /> Sign out</button>
    </Dialog>}
  </div>
}

