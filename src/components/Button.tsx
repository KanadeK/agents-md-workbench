import type { ComponentPropsWithRef, ReactNode } from 'react'

type ButtonProps = ComponentPropsWithRef<'button'> & {
  icon?: ReactNode
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger'
  compact?: boolean
}

export function Button({
  children,
  className = '',
  compact = false,
  icon,
  type = 'button',
  variant = 'secondary',
  ...props
}: ButtonProps) {
  return (
    <button
      className={`button button--${variant}${compact ? ' button--compact' : ''} ${className}`}
      type={type}
      {...props}
    >
      {icon ? (
        <span className="button__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="button__label">{children}</span>
    </button>
  )
}
