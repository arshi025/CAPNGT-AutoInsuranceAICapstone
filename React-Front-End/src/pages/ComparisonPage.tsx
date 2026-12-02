import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DeductiblePicker } from '../components/CoverageControls'
import {
  DuplicateBanner,
  Loading,
  NeedsRiskDetails,
  Notice,
  PageFrame,
  Panel,
} from '../components/QuoteFrame'
import { useQuoteDraft } from '../context/useQuoteDraft'
import { BreakdownTable, RiskFactorList } from '../components/Breakdown'
import { formatMoney, formatNumber } from '../lib/format'
import { PACKAGES, packageName } from '../lib/packages'
import { usePricing } from '../lib/usePricing'
import { ApiError } from '../services/apiClient'
import { getQuoteConfig, saveQuote } from '../services/quoteService'
import type { PricingInputs } from '../types/quote'

function saveErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 409) return 'This save conflicted with an earlier request. Please try again.'
    if (error.status === 400) return 'The quote could not be saved. Check the name and details.'
    if (error.status === 401) return 'Your session has expired. Sign in again to continue.'
    return 'The quote could not be saved right now. Your draft is still here; try again.'
  }
  return "We couldn't reach the quote service. Your draft is still here; try again."
}


export function ComparisonPage() {
  const navigate = useNavigate()
  const {
    riskDetails,
    comparisonDeductible,
    selectedPackage,
    setSelectedPackage,
    quoteName,
    setQuoteName,
    resetDraft,
  } = useQuoteDraft()
  const pricing = usePricing(riskDetails, comparisonDeductible)
  const [basePremium, setBasePremium] = useState<number | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const saveKey = useRef<{ signature: string; key: string } | null>(null)

  useEffect(() => {
    let active = true
    getQuoteConfig()
      .then((config) => {
        const value = Number(config.config.base_premium)
        if (active && Number.isFinite(value)) setBasePremium(value)
      })
      .catch(() => {
        // The base premium is informational; the comparison still works without it.
      })
    return () => {
      active = false
    }
  }, [])

  const canSave = pricing.status === 'ready' && pricing.data !== null && !saving

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaveError(null)
    const name = quoteName.trim()
    if (!name) {
      setNameError('Give this quote a name.')
      return
    }
    if (name.length > 100) {
      setNameError('Quote name must be 100 characters or fewer.')
      return
    }
    setNameError(null)
    if (!canSave || !pricing.inputs) return

    const pricingInputs: PricingInputs = pricing.inputs
    // Reuse the idempotency key when retrying the same payload; new payload, new key.
    const signature = JSON.stringify({ name, selectedPackage, pricingInputs })
    if (!saveKey.current || saveKey.current.signature !== signature) {
      saveKey.current = { signature, key: crypto.randomUUID() }
    }

    setSaving(true)
    try {
      const saved = await saveQuote({
        quoteName: name,
        saveRequestKey: saveKey.current.key,
        selectedPackage,
        pricingInputs,
      })
      saveKey.current = null
      resetDraft()
      navigate(`/saved-quotes/${saved.id}`, { state: { justSaved: true } })
    } catch (error) {
      setSaveError(saveErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageFrame
      eyebrow="Your quote · Step 03"
      title="See the whole picture."
      description="All three packages priced from the same details, side by side. Pick one and save it."
      step={3}
    >
      <DuplicateBanner />
      <Panel
        index="03"
        title="Package comparison"
        subtitle="Fictional annual training estimates from the quote service."
        badge={pricing.data ? `Rates ${pricing.data.rateVersion}` : undefined}
      >
        {!riskDetails ? (
          <NeedsRiskDetails />
        ) : (
          <>
            <div className="comparison-summary">
              <p>
                Driver {riskDetails.driverAge} · vehicle {riskDetails.vehicleAge} yrs ·{' '}
                {formatNumber(riskDetails.annualMileage)} mi/yr · {riskDetails.priorClaims}{' '}
                {riskDetails.priorClaims === 1 ? 'claim' : 'claims'}{' '}
                <Link className="text-link" to="/risk-details">
                  Edit
                </Link>
              </p>
              <DeductiblePicker disabled={saving} />
            </div>

            {pricing.status === 'loading' && <Loading label="Calculating estimates…" />}
            {pricing.status === 'error' && (
              <Notice
                tone="error"
                action={
                  <button className="secondary-button" type="button" onClick={pricing.retry}>
                    Try again
                  </button>
                }
              >
                {pricing.error}
              </Notice>
            )}

            {pricing.status === 'ready' && pricing.data && (
              <>
                <div className="package-select" role="radiogroup" aria-label="Selected package">
                  {PACKAGES.map((info) => (
                    <label
                      key={info.code}
                      className={info.code === selectedPackage ? 'segment is-active' : 'segment'}
                    >
                      <input
                        type="radio"
                        name="comparisonPackage"
                        value={info.code}
                        checked={info.code === selectedPackage}
                        onChange={() => setSelectedPackage(info.code)}
                        disabled={saving}
                      />
                      {info.name} ·{' '}
                      {formatMoney(pricing.data![info.key].annualTotal, pricing.data!.currency)}
                    </label>
                  ))}
                </div>
                <BreakdownTable
                  comparison={pricing.data}
                  selectedPackage={selectedPackage}
                  basePremium={basePremium}
                />
                <div className="comparison-footer">
                  <RiskFactorList comparison={pricing.data} />
                  <p className="fine-print">
                    {pricing.data.currency} · {pricing.data.period.toLowerCase()} · rate version{' '}
                    {pricing.data.rateVersion}. Training estimates only, not an offer of insurance.
                  </p>
                </div>
              </>
            )}

            <form className="save-form" onSubmit={handleSave} noValidate>
              <h3>Save this quote</h3>
              <p className="field-hint">
                Saves the <strong>{packageName(selectedPackage)}</strong> package with the prices
                shown above. Saved quotes can't be changed later, only duplicated.
              </p>
              {saveError && <Notice tone="error">{saveError}</Notice>}
              <div className="save-row">
                <div className="form-field grow">
                  <label htmlFor="quoteName">Quote name</label>
                  <input
                    id="quoteName"
                    type="text"
                    maxLength={100}
                    placeholder="e.g. Family car, 2026"
                    value={quoteName}
                    onChange={(event) => {
                      setQuoteName(event.target.value)
                      if (nameError) setNameError(null)
                    }}
                    aria-invalid={nameError ? true : undefined}
                    aria-describedby={nameError ? 'quoteName-error' : undefined}
                    disabled={saving}
                  />
                  {nameError && (
                    <span className="field-error" id="quoteName-error">
                      {nameError}
                    </span>
                  )}
                </div>
                <button className="primary-button compact" type="submit" disabled={!canSave}>
                  {saving ? 'Saving…' : 'Save quote'}
                </button>
              </div>
              {pricing.status !== 'ready' && (
                <p className="field-hint">Saving is available once current prices have loaded.</p>
              )}
            </form>
          </>
        )}
      </Panel>
    </PageFrame>
  )
}
