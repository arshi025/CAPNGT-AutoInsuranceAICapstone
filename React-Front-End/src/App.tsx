import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useOutletContext,
} from 'react-router-dom'
import './App.css'
import { AppLayout } from './components/AppLayout'
import { useQuoteDraft } from './context/useQuoteDraft'
import type { PricingOutletContext } from './hooks/usePricingLifecycle'
import { LoginPage } from './pages/PlaceholderPages'
import { ComparisonPage } from './pages/ComparisonPage'
import { CoveragePage } from './pages/CoveragePage'
import { RiskDetailsPage } from './pages/RiskDetailsPage'
import { SavedQuoteDetailsPage } from './pages/SavedQuoteDetailsPage'
import { SavedQuotesPage } from './pages/SavedQuotesPage'

function RequireRiskDetails() {
  const { riskDetails } = useQuoteDraft()
  const pricingContext = useOutletContext<PricingOutletContext>()
  return riskDetails ? (
    <Outlet context={pricingContext} />
  ) : (
    <Navigate to="/risk-details" replace />
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<AppLayout />}>
          <Route path="/risk-details" element={<RiskDetailsPage />} />
          <Route element={<RequireRiskDetails />}>
            <Route path="/coverage" element={<CoveragePage />} />
            <Route path="/comparison" element={<ComparisonPage />} />
          </Route>
          <Route path="/saved-quotes" element={<SavedQuotesPage />} />
          <Route
            path="/saved-quotes/:quoteId"
            element={<SavedQuoteDetailsPage />}
          />
        </Route>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
