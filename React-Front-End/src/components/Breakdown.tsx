import { formatFactor, formatMoney } from '../lib/format'
import { PACKAGES } from '../lib/packages'
import type { PricingResponse } from '../types/quote'

export function BreakdownTable({
  comparison,
  selectedPackage,
  basePremium,
}: {
  comparison: PricingResponse
  selectedPackage: string
  basePremium: number | null
}) {
  const money = (value: number) => formatMoney(value, comparison.currency)
  const cell = (code: string) => (code === selectedPackage ? 'is-selected' : undefined)
  return (
    <div className="table-scroll">
      <table className="breakdown-table">
        <thead>
          <tr>
            <th scope="col">Annual estimate</th>
            {PACKAGES.map((info) => (
              <th scope="col" key={info.code} className={cell(info.code)}>
                {info.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {basePremium !== null && (
            <tr>
              <th scope="row">Base liability premium</th>
              {PACKAGES.map((info) => (
                <td key={info.code} className={cell(info.code)}>
                  {money(basePremium)}
                </td>
              ))}
            </tr>
          )}
          <tr>
            <th scope="row">Adjusted liability</th>
            {PACKAGES.map((info) => (
              <td key={info.code} className={cell(info.code)}>
                {money(comparison[info.key].liability)}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Collision add-on</th>
            {PACKAGES.map((info) => (
              <td key={info.code} className={cell(info.code)}>
                {info.collision ? money(comparison[info.key].collision) : <span className="muted">Not included</span>}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Comprehensive add-on</th>
            {PACKAGES.map((info) => (
              <td key={info.code} className={cell(info.code)}>
                {info.comprehensive ? (
                  money(comparison[info.key].comprehensive)
                ) : (
                  <span className="muted">Not included</span>
                )}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Deductible</th>
            {PACKAGES.map((info) => {
              const price = comparison[info.key]
              return (
                <td key={info.code} className={cell(info.code)}>
                  {price.deductibleApplicable && price.deductible !== null ? (
                    money(price.deductible).replace('.00', '')
                  ) : (
                    <span className="muted">Not applicable</span>
                  )}
                </td>
              )
            })}
          </tr>
          <tr className="total-row">
            <th scope="row">Total per year</th>
            {PACKAGES.map((info) => (
              <td key={info.code} className={cell(info.code)}>
                {money(comparison[info.key].annualTotal)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  )
}

export function RiskFactorList({ comparison }: { comparison: PricingResponse }) {
  const factors = comparison.riskFactors
  return (
    <dl className="factor-list">
      <div>
        <dt>Driver</dt>
        <dd>{formatFactor(factors.driverFactor)}</dd>
      </div>
      <div>
        <dt>Mileage</dt>
        <dd>{formatFactor(factors.mileageFactor)}</dd>
      </div>
      <div>
        <dt>Claims</dt>
        <dd>{formatFactor(factors.claimsFactor)}</dd>
      </div>
      <div>
        <dt>Vehicle age</dt>
        <dd>{formatFactor(factors.vehicleFactor)}</dd>
      </div>
      <div>
        <dt>Deductible</dt>
        <dd>{formatFactor(comparison.deductibleFactor)}</dd>
      </div>
    </dl>
  )
}

