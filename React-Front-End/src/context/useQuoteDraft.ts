import { useContext } from 'react'
import { QuoteDraftContext } from './QuoteDraftContext'

export function useQuoteDraft() {
  const context = useContext(QuoteDraftContext)
  if (!context) {
    throw new Error('useQuoteDraft must be used within QuoteDraftProvider')
  }
  return context
}
