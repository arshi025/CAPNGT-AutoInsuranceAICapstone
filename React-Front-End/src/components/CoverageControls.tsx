import { useQuoteDraft } from '../context/useQuoteDraft'
import { formatMoney } from '../lib/format'
import { DEDUCTIBLES, PACKAGES } from '../lib/packages'
import type { PricingState } from '../lib/usePricing'

export function DeductiblePicker({ disabled = false }: { disabled?: boolean }) {
  const { comparisonDeductible, setComparisonDeductible } = useQuoteDraft()
  return (
    <fieldset className="deductible-picker" disabled={disabled}>
      <legend>Comparison deductible</legend>
      <div className="segmented">
        {DEDUCTIBLES.map((amount) => (
          <label
            className={amount === comparisonDeductible ? 'segment is-active' : 'segment'}
            key={amount}
          >
            <input
              type="radio"
              name="comparisonDeductible"
              value={amount}
              checked={amount === comparisonDeductible}
              onChange={() => setComparisonDeductible(amount)}
            />
            {formatMoney(amount).replace('.00', '')}
          </label>
        ))}
      </div>
      <p className="field-hint">
        Applies to collision and comprehensive only. Basic has no deductible.
      </p>
    </fieldset>
  )
}

/** Selectable package cards showing the backend's annual totals. */
export function PackagePicker({ pricing }: { pricing: PricingState }) {
  const { selectedPackage, setSelectedPackage, comparisonDeductible } = useQuoteDraft()
  return (
    <div className="package-picker" role="radiogroup" aria-label="Coverage package">
      {PACKAGES.map((info) => {
        const selected = info.code === selectedPackage
        const price = pricing.data ? pricing.data[info.key] : null
        return (
          <label className={selected ? 'package-card is-selected' : 'package-card'} key={info.code}>
            <input
              type="radio"
              name="selectedPackage"
              value={info.code}
              checked={selected}
              onChange={() => setSelectedPackage(info.code)}
            />
            {selected && <span className="featured-tag">Selected</span>}
            <h3>{info.name}</h3>
            <p>{info.tagline}</p>
            <ul className="coverage-list">
              <li className="is-included">Liability</li>
              <li className={info.collision ? 'is-included' : 'is-excluded'}>Collision</li>
              <li className={info.comprehensive ? 'is-included' : 'is-excluded'}>
                Comprehensive
              </li>
            </ul>
            <div className="package-meta">
              <span>Deductible</span>
              <strong>
                {info.code === 'BASIC'
                  ? 'Not applicable'
                  : formatMoney(comparisonDeductible).replace('.00', '')}
              </strong>
            </div>
            <div className="package-total" aria-live="polite">
              {pricing.status === 'ready' && price ? (
                <>
                  <strong>{formatMoney(price.annualTotal, pricing.data?.currency)}</strong>
                  <span>/ year</span>
                </>
              ) : pricing.status === 'error' ? (
                <span className="muted">Unavailable</span>
              ) : (
                <span className="muted">Calculating…</span>
              )}
            </div>
          </label>
        )
      })}
    </div>
  )
}
