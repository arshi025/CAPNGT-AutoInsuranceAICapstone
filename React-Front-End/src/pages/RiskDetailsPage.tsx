import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { DuplicateDraftNotice } from '../components/DuplicateDraftNotice'
import { useQuoteDraft } from '../context/useQuoteDraft'
import type { RiskField, RiskFormValues } from '../types/quote'

interface RiskFieldConfig {
  name: RiskField
  label: string
  unit: string
  hint: string
  min: number
  max: number
}

const riskFieldConfig = {
  driverAge: {
    name: 'driverAge',
    label: 'Driver age',
    unit: 'years',
    hint: 'Enter a whole number from 18 to 80.',
    min: 18,
    max: 80,
  },
  vehicleAge: {
    name: 'vehicleAge',
    label: 'Vehicle age',
    unit: 'years',
    hint: 'Enter a whole number from 0 to 20.',
    min: 0,
    max: 20,
  },
  annualMileage: {
    name: 'annualMileage',
    label: 'Annual mileage',
    unit: 'miles / year',
    hint: 'Enter a whole number from 0 to 50,000.',
    min: 0,
    max: 50000,
  },
  priorClaims: {
    name: 'priorClaims',
    label: 'Prior claims',
    unit: 'past 3 years',
    hint: 'Claims in the past three years; enter 0 to 3.',
    min: 0,
    max: 3,
  },
} satisfies Record<RiskField, RiskFieldConfig>

const riskFields = Object.values(riskFieldConfig)

const backendFieldNames: Record<string, RiskField> = {
  driverAge: 'driverAge',
  driver_age: 'driverAge',
  vehicleAge: 'vehicleAge',
  vehicle_age: 'vehicleAge',
  annualMileage: 'annualMileage',
  annual_mileage: 'annualMileage',
  priorClaims: 'priorClaims',
  prior_claims: 'priorClaims',
}

function mapBackendFieldErrors(errors: Record<string, string>) {
  const mapped: Partial<Record<RiskField, string>> = {}
  let hasUnmappedErrors = false

  for (const [field, message] of Object.entries(errors)) {
    const riskField = backendFieldNames[field]
    if (riskField) {
      mapped[riskField] = message
    } else {
      hasUnmappedErrors = true
    }
  }

  return { mapped, hasUnmappedErrors }
}

type ValueValidation =
  | { value: number; error: null }
  | { value: null; error: string }

function validateValue(value: string, field: RiskFieldConfig): ValueValidation {
  const trimmedValue = value.trim()
  if (!trimmedValue) {
    return { value: null, error: `${field.label} is required.` }
  }
  if (!/^\d+$/.test(trimmedValue)) {
    return {
      value: null,
      error: 'Enter a whole number using digits only.',
    }
  }

  const parsedValue = Number(trimmedValue)
  if (parsedValue < field.min || parsedValue > field.max) {
    return {
      value: null,
      error: `Enter a value from ${field.min.toLocaleString()} to ${field.max.toLocaleString()} ${field.unit}.`,
    }
  }

  return { value: parsedValue, error: null }
}

function validateRiskForm(values: RiskFormValues) {
  const parsed: Record<RiskField, ValueValidation> = {
    driverAge: validateValue(values.driverAge, riskFieldConfig.driverAge),
    vehicleAge: validateValue(values.vehicleAge, riskFieldConfig.vehicleAge),
    annualMileage: validateValue(
      values.annualMileage,
      riskFieldConfig.annualMileage,
    ),
    priorClaims: validateValue(values.priorClaims, riskFieldConfig.priorClaims),
  }
  const errors: Partial<Record<RiskField, string>> = {}

  for (const field of riskFields) {
    const result = parsed[field.name]
    if (result.error) errors[field.name] = result.error
  }

  if (
    Object.keys(errors).length > 0 ||
    parsed.driverAge.value === null ||
    parsed.vehicleAge.value === null ||
    parsed.annualMileage.value === null ||
    parsed.priorClaims.value === null
  ) {
    return { errors, riskDetails: null }
  }

  return {
    errors,
    riskDetails: {
      driverAge: parsed.driverAge.value,
      vehicleAge: parsed.vehicleAge.value,
      annualMileage: parsed.annualMileage.value,
      priorClaims: parsed.priorClaims.value,
    },
  }
}

export function RiskDetailsPage() {
  const navigate = useNavigate()
  const {
    fieldErrors,
    riskFormValues,
    setFieldErrors,
    setRiskDetails,
    setRiskFormValues,
  } = useQuoteDraft()
  const [localErrors, setLocalErrors] = useState<
    Partial<Record<RiskField, string>>
  >({})
  const backendErrors = mapBackendFieldErrors(fieldErrors)
  const hasLocalErrors = Object.keys(localErrors).length > 0
  const hasMappedBackendErrors =
    Object.keys(backendErrors.mapped).length > 0
  const hasBlockingErrors =
    hasLocalErrors ||
    hasMappedBackendErrors ||
    backendErrors.hasUnmappedErrors

  function updateField(field: RiskField, value: string) {
    setRiskFormValues({ ...riskFormValues, [field]: value })
    setRiskDetails(null)
    setLocalErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
    setFieldErrors(
      Object.fromEntries(
        Object.entries(fieldErrors).filter(
          ([name]) =>
            backendFieldNames[name] !== undefined &&
            backendFieldNames[name] !== field,
        ),
      ),
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validation = validateRiskForm(riskFormValues)
    setLocalErrors(validation.errors)

    if (
      !validation.riskDetails ||
      hasBlockingErrorsFrom(validation.errors, backendErrors)
    ) {
      return
    }

    setRiskDetails(validation.riskDetails)
    setRiskFormValues({
      driverAge: String(validation.riskDetails.driverAge),
      vehicleAge: String(validation.riskDetails.vehicleAge),
      annualMileage: String(validation.riskDetails.annualMileage),
      priorClaims: String(validation.riskDetails.priorClaims),
    })
    setFieldErrors({})
    navigate('/coverage')
  }

  return (
    <>
      <div className="page-intro">
        <div className="page-intro-copy">
          <p className="eyebrow">Your quote · Step 01</p>
          <h1>A few details, a clearer picture.</h1>
          <p>
            Tell us a little about the driver and vehicle. These details help
            shape your coverage options.
          </p>
        </div>
        <div className="step-counter" aria-label="Step 1 of 4">
          <strong>01</strong>
          <span>
            of 04
            <br />
            quote steps
          </span>
        </div>
      </div>
      <div className="step-track" aria-label="Step 1 of 4">
        <span className="is-complete" />
        <span />
        <span />
        <span />
      </div>

      <DuplicateDraftNotice />
      <section className="preview-board risk-details-board">
        <div className="preview-board-header">
          <div className="preview-board-title">
            <span className="preview-icon">01</span>
            <div>
              <h2>Driver & vehicle</h2>
              <p>
                Your details stay in this quote draft as you move through the
                builder.
              </p>
            </div>
          </div>
          <span className="status-pill">All fields required</span>
        </div>
        <div className="preview-board-body">
          <form className="risk-form" noValidate onSubmit={handleSubmit}>
            {hasBlockingErrors && (
              <div className="risk-form-alert" role="alert">
                {backendErrors.hasUnmappedErrors
                  ? 'The server returned an error for an unrecognized field. Review your details and try again.'
                  : 'Please review the highlighted fields before continuing.'}
              </div>
            )}
            <div className="risk-form-grid">
              {riskFields.map((field) => {
                const error =
                  localErrors[field.name] ?? backendErrors.mapped[field.name]
                const inputId = `risk-${field.name}`
                const hintId = `${inputId}-hint`
                const errorId = `${inputId}-error`

                return (
                  <div className="risk-form-field" key={field.name}>
                    <label className="risk-form-label" htmlFor={inputId}>
                      <span>{field.label}</span>
                      <span className="risk-form-unit">{field.unit}</span>
                    </label>
                    <input
                      aria-describedby={
                        error ? `${hintId} ${errorId}` : hintId
                      }
                      aria-invalid={Boolean(error)}
                      autoComplete="off"
                      className={
                        error
                          ? 'risk-form-input has-error'
                          : 'risk-form-input'
                      }
                      id={inputId}
                      inputMode="numeric"
                      name={field.name}
                      onChange={(event) =>
                        updateField(field.name, event.currentTarget.value)
                      }
                      pattern="[0-9]*"
                      required
                      type="text"
                      value={riskFormValues[field.name]}
                    />
                    <p className="risk-form-hint" id={hintId}>
                      {field.hint}
                    </p>
                    {error && (
                      <p className="risk-form-error" id={errorId}>
                        {error}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
            <div className="risk-form-footer">
              <p>
                No estimates are calculated at this step. You can review or
                update these details later.
              </p>
              <button
                className="primary-button risk-form-submit"
                type="submit"
              >
                Continue to coverage <span aria-hidden="true">→</span>
              </button>
            </div>
          </form>
        </div>
      </section>
    </>
  )
}

function hasBlockingErrorsFrom(
  localErrors: Partial<Record<RiskField, string>>,
  backendErrors: ReturnType<typeof mapBackendFieldErrors>,
) {
  return (
    Object.keys(localErrors).length > 0 ||
    Object.keys(backendErrors.mapped).length > 0 ||
    backendErrors.hasUnmappedErrors
  )
}
