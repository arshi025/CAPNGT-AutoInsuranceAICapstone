import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import { AppLayout } from './components/AppLayout'
import {
  ComparisonPage,
  CoveragePage,
  LoginPage,
  SavedQuotesPage,
} from './pages/PlaceholderPages'
import { RiskDetailsPage } from './pages/RiskDetailsPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<AppLayout />}>
          <Route path="/risk-details" element={<RiskDetailsPage />} />
          <Route path="/coverage" element={<CoveragePage />} />
          <Route path="/comparison" element={<ComparisonPage />} />
          <Route path="/saved-quotes" element={<SavedQuotesPage />} />
        </Route>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
