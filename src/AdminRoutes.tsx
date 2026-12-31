import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminShell, Login, ProtectedRoute } from './Admin'
import { CategoriesManager, CompaniesManager, MediaManager, ProductsManager } from './AdminCatalog'
import { LandingManager, SettingsManager, StoriesManager } from './AdminContent'
import { AuditManager, OrdersManager, Overview, TeamManager } from './AdminOps'

export default function AdminRoutes() {
  return <Routes>
    <Route path="login" element={<Login />} />
    <Route element={<ProtectedRoute><AdminShell /></ProtectedRoute>}>
      <Route index element={<Overview />} />
      <Route path="products" element={<ProtectedRoute permission="products"><ProductsManager /></ProtectedRoute>} />
      <Route path="companies" element={<ProtectedRoute permission="companies"><CompaniesManager /></ProtectedRoute>} />
      <Route path="categories" element={<ProtectedRoute permission="categories"><CategoriesManager /></ProtectedRoute>} />
      <Route path="landing" element={<ProtectedRoute permission="landing"><LandingManager /></ProtectedRoute>} />
      <Route path="media" element={<ProtectedRoute permission="media"><MediaManager /></ProtectedRoute>} />
      <Route path="stories" element={<ProtectedRoute permission="stories"><StoriesManager /></ProtectedRoute>} />
      <Route path="orders" element={<ProtectedRoute permission="orders"><OrdersManager /></ProtectedRoute>} />
      <Route path="price-sheet" element={<ProtectedRoute permission="price-sheet"><ProductsManager readOnly /></ProtectedRoute>} />
      <Route path="team" element={<ProtectedRoute permission="team"><TeamManager /></ProtectedRoute>} />
      <Route path="settings" element={<ProtectedRoute permission="settings"><SettingsManager /></ProtectedRoute>} />
      <Route path="audit" element={<ProtectedRoute permission="audit"><AuditManager /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Route>
  </Routes>
}
