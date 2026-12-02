import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useQuoteDraft } from '../context/useQuoteDraft'
import { usePricingLifecycle } from '../hooks/usePricingLifecycle'
import { Brand } from './Brand'

const navigationItems = [
  { to: '/risk-details', label: 'Risk details', index: '01' },
  { to: '/coverage', label: 'Coverage builder', index: '02' },
  { to: '/comparison', label: 'Compare', index: '03' },
  { to: '/saved-quotes', label: 'Saved quotes', index: '04' },
]

export function AppLayout() {
  const navigate = useNavigate()
  const { resetDraft } = useQuoteDraft()
  const pricingActions = usePricingLifecycle()

  function exitPreview() {
    resetDraft()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Brand />
          <nav className="primary-nav" aria-label="Quote builder">
            {navigationItems.map((item) => (
              <NavLink
                key={item.to}
                className={({ isActive }) =>
                  isActive ? 'nav-link active' : 'nav-link'
                }
                to={item.to}
              >
                <span className="nav-index">{item.index}</span>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="topbar-actions">
            <span className="preview-label">Preview mode</span>
            <button className="sign-out" onClick={exitPreview} type="button">
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M8 3.5H4.8c-.7 0-1.3.6-1.3 1.3v10.4c0 .7.6 1.3 1.3 1.3H8M12 13.5l3.5-3.5L12 6.5M7 10h8.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="page-content">
        <Outlet context={pricingActions} />
      </main>
    </div>
  )
}
