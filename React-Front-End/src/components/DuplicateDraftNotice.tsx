import { Link } from 'react-router-dom'
import { useQuoteDraft } from '../context/useQuoteDraft'

export function DuplicateDraftNotice() {
  const { duplicateSourceReference } = useQuoteDraft()

  if (!duplicateSourceReference) return null

  return (
    <aside className="duplicate-draft-notice" aria-label="Duplicated quote">
      <div>
        <strong>Editing a copy of {duplicateSourceReference}</strong>
        <p>
          This is a separate draft using current rates. The saved quote remains
          unchanged.
        </p>
      </div>
      <Link className="text-link" to="/saved-quotes">
        View saved quotes
      </Link>
    </aside>
  )
}
