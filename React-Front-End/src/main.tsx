import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './context/AuthProvider'
import { QuoteDraftProvider } from './context/QuoteDraftProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QuoteDraftProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </QuoteDraftProvider>
  </StrictMode>,
)
