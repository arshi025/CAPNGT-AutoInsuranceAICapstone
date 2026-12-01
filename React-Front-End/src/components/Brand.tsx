import { Link } from 'react-router-dom'

interface BrandProps {
  to?: string
}

export function Brand({ to = '/risk-details' }: BrandProps) {
  return (
    <Link className="brand" to={to} aria-label="Morrow Auto home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2.8 19 5.5v5.7c0 4.7-2.8 8-7 10-4.2-2-7-5.3-7-10V5.5l7-2.7Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="m9.2 14.5 2-6 2 6M10 12.5h2.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="brand-name">
        morrow<span>auto</span>
      </span>
    </Link>
  )
}
