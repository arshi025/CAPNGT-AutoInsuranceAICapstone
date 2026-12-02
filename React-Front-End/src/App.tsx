import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import { AppLayout } from './components/AppLayout'
import { RequireAuth } from './components/RequireAuth'
import { LoginPage } from './pages/LoginPage'
import { ComparisonPage } from './pages/ComparisonPage'
import { CoveragePage } from './pages/CoveragePage'
import { RiskDetailsPage } from './pages/RiskDetailsPage'
import { SavedQuoteDetailPage } from './pages/SavedQuoteDetailPage'
import { SavedQuotesPage } from './pages/SavedQuotesPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/risk-details" element={<RiskDetailsPage />} />
            <Route path="/coverage" element={<CoveragePage />} />
            <Route path="/comparison" element={<ComparisonPage />} />
            <Route path="/saved-quotes" element={<SavedQuotesPage />} />
            <Route path="/saved-quotes/:id" element={<SavedQuoteDetailPage />} />
          </Route>
        </Route>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
