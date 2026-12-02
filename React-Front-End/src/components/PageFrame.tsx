import type { ReactNode } from 'react'

interface PageFrameProps {
  eyebrow: string
  title: string
  description: string
  step: number
  children: ReactNode
}

export function PageFrame({
  eyebrow,
  title,
  description,
  step,
  children,
}: PageFrameProps) {
  return (
    <>
      <div className="page-intro">
        <div className="page-intro-copy">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <div className="step-counter" aria-label={`Step ${step} of 4`}>
          <strong>0{step}</strong>
          <span>
            of 04
            <br />
            quote steps
          </span>
        </div>
      </div>
      <div className="step-track" aria-label={`Step ${step} of 4`}>
        {Array.from({ length: 4 }, (_, index) => (
          <span
            className={index < step ? 'is-complete' : undefined}
            key={index}
          />
        ))}
      </div>
      {children}
    </>
  )
}
