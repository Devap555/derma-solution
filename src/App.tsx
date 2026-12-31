import { lazy, Suspense } from 'react'
import { MotionConfig } from 'framer-motion'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CmsProvider as BrowserDemo } from './cms'
import { MongoCmsProvider } from './MongoCmsProvider'
import Storefront from './Storefront'

const CmsProvider = import.meta.env.DEV || document.querySelector('meta[name=derma-api]') ? MongoCmsProvider : BrowserDemo
const AdminRoutes = lazy(() => import('./AdminRoutes'))

export default function App() {
  return <MotionConfig reducedMotion="user"><CmsProvider><BrowserRouter>
    <Routes>
      <Route path="/" element={<Storefront />} />
      <Route path="/products" element={<Storefront />} />
      <Route path="/ebook" element={<Storefront />} />
      <Route path="/contact" element={<Storefront />} />
      <Route path="/medicine-guide" element={<Storefront />} />
      <Route path="/admin/*" element={<Suspense fallback={<p className="route-loading" role="status">Loading administration…</p>}><AdminRoutes /></Suspense>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </BrowserRouter></CmsProvider></MotionConfig>
}
