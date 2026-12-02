import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { DuplicateBanner, Notice, PageFrame, Panel } from '../components/QuoteFrame'
import { useQuoteDraft } from '../context/useQuoteDraft'
import { pricingErrorMessage } from '../lib/usePricing'
import { ApiError } from '../services/apiClient'
import { comparePricing } from '../services/quoteService'
import type { RiskInputs } from '../types/quote'

type FieldName = keyof RiskInputs

interface FieldSpec {
  name: FieldName
  label: string
  unit: string
  min: number
  max: number
  hint: string
}

const FIELDS: FieldSpec[] = [
  { name: 'driverAge', label: 'Driver age', unit: 'years', min: 18, max: 80, hint: '18 to 80' },
  { name: 'vehicleAge', label: 'Vehicle age', unit: 'years', min: 0, max: 20, hint: '0 (new) to 20' },
  {
    name: 'annualMileage',
    label: 'Annual mileage',
    unit: 'miles / year',
    min: 0,
    max: 50000,
    hint: '0 to 50,000',
  },
  {
    name: 'priorClaims',
    label: 'Prior claims',
    unit: 'past 3 years',
    min: 0,
    max: 3,
    hint: '0 to 3',
  },
]

type Values = Record<FieldName, string>
type Errors = Partial<Record<FieldName, string>>

function initialValues(riskDetails: RiskInputs | null): Values {
  return {
    driverAge: riskDetails ? String(riskDetails.driverAge) : '',
    vehicleAge: riskDetails ? String(riskDetails.vehicleAge) : '',
    annualMileage: riskDetails ? String(riskDetails.annualMileage) : '',
    priorClaims: riskDetails ? String(riskDetails.priorClaims) : '',
  }
}

function validateField(spec: FieldSpec, raw: string): string | undefined {
  const value = raw.trim()
  if (value === '') return `${spec.label} is required.`
  if (!/^\d+$/.test(value)) return `${spec.label} must be a whole number (no decimals or letters).`
  const number = Number(value)
  if (number < spec.min || number > spec.max) {
    return `${spec.label} must be between ${spec.min.toLocaleString('en-US')} and ${spec.max.toLocaleString('en-US')}.`
  }
  return undefined
}

export function RiskDetailsPage() {
  const navigate = useNavigate()
  const { riskDetails, comparisonDeductible, fieldErrors, setRiskDetails, setFieldErrors } =
    useQuoteDraft()
  const [values, setValues] = useState<Values>(() => initialValues(riskDetails))
  const [errors, setErrors] = useState<Errors>(() => {
    const fromBackend: Errors = {}
    for (const spec of FIELDS) {
      if (fieldErrors[spec.name]) fromBackend[spec.name] = fieldErrors[spec.name]
    }
    return fromBackend
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function update(name: FieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }))
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }))
  }

  function handleBlur(spec: FieldSpec) {
    if (values[spec.name].trim() === '') return
    setErrors((current) => ({ ...current, [spec.name]: validateField(spec, values[spec.name]) }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    const nextErrors: Errors = {}
    for (const spec of FIELDS) {
      const message = validateField(spec, values[spec.name])
      if (message) nextErrors[spec.name] = message
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const validated: RiskInputs = {
      driverAge: Number(values.driverAge.trim()),
      vehicleAge: Number(values.vehicleAge.trim()),
      annualMileage: Number(values.annualMileage.trim()),
      priorClaims: Number(values.priorClaims.trim()),
    }

    // Confirm with the backend so its validation errors map onto these inputs.
    setSubmitting(true)
    try {
      await comparePricing({ ...validated, comparisonDeductible })
      setFieldErrors({})
      setRiskDetails(validated)
      navigate('/coverage')
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
        const mapped: Errors = {}
        for (const spec of FIELDS) {
          if (error.fieldErrors[spec.name]) mapped[spec.name] = error.fieldErrors[spec.name]
        }
        setErrors(mapped)
        setFieldErrors(error.fieldErrors)
      }
      setFormError(pricingErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PageFrame
      eyebrow="Your quote · Step 01"
      title="A few details, a clearer picture."
      description="Tell us a little about the driver and vehicle. These details shape every package estimate."
      step={1}
    >
      <DuplicateBanner />
      <Panel
        index="01"
        title="Driver & vehicle"
        subtitle="Your details stay in this draft while you move between steps."
      >
        <form className="risk-form" onSubmit={handleSubmit} noValidate>
          {formError && <Notice tone="error">{formError}</Notice>}
          <div className="risk-grid">
            {FIELDS.map((spec) => {
              const error = errors[spec.name]
              const errorId = `${spec.name}-error`
              const hintId = `${spec.name}-hint`
              return (
                <div className={error ? 'risk-field has-error' : 'risk-field'} key={spec.name}>
                  <label htmlFor={spec.name}>{spec.label}</label>
                  <div className="input-with-unit">
                    <input
                      id={spec.name}
                      name={spec.name}
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder={spec.hint}
                      value={values[spec.name]}
                      onChange={(event) => update(spec.name, event.target.value)}
                      onBlur={() => handleBlur(spec)}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? `${hintId} ${errorId}` : hintId}
                      disabled={submitting}
                    />
                    <span className="unit">{spec.unit}</span>
                  </div>
                  <span className="field-hint" id={hintId}>
                    Whole number, {spec.hint}
                  </span>
                  {error && (
                    <span className="field-error" id={errorId}>
                      {error}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
          <div className="form-actions">
            <button className="primary-button compact" type="submit" disabled={submitting}>
              {submitting ? 'Checking…' : 'Continue to coverage'}
              {!submitting && <span aria-hidden="true">→</span>}
            </button>
          </div>
        </form>
      </Panel>
    </PageFrame>
  )
}
