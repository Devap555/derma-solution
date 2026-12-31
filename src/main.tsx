import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/jetbrains-mono'
import 'lenis/dist/lenis.css'
import './styles.css'
import App from './App'

try {
  if (localStorage.getItem('derma:mode') === 'dark') document.documentElement.dataset.mode = 'dark'
} catch { /* Default to daylight without local storage. */ }

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

