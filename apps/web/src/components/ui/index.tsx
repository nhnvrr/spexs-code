'use client'

import * as RadixSelect from '@radix-ui/react-select'
import * as RadixLabel from '@radix-ui/react-label'
import * as RadixCheckbox from '@radix-ui/react-checkbox'

// ── Shared tokens ──────────────────────────────────────────────────────────

const inputBase: React.CSSProperties = {
  width: '100%',
  backgroundColor: '#f8f6f3',
  border: '1px solid #b8b0a8',
  borderRadius: '0.375rem',
  color: '#1c1714',
  padding: '0.4rem 0.6rem',
  fontSize: '0.85rem',
  boxSizing: 'border-box',
  outline: 'none',
  transition: 'border-color 0.15s',
}

// ── Label ──────────────────────────────────────────────────────────────────

interface LabelProps {
  children: React.ReactNode
  accent?: string
  htmlFor?: string
}

export function Label({ children, accent = '#c07800', htmlFor }: LabelProps) {
  return (
    <RadixLabel.Root
      htmlFor={htmlFor}
      style={{
        display: 'block',
        fontSize: '0.72rem',
        fontWeight: 600,
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        color: accent,
        marginBottom: '0.3rem',
        userSelect: 'none',
      }}
    >
      {children}
    </RadixLabel.Root>
  )
}

// ── TextInput ─────────────────────────────────────────────────────────────

interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id?: string
}

export function TextInput({
  style,
  className,
  type,
  inputMode,
  onFocus,
  onBlur,
  ...props
}: TextInputProps) {
  const isNumeric = type === 'number'

  return (
    <input
      {...props}
      type={isNumeric ? 'text' : type}
      inputMode={isNumeric ? (inputMode ?? 'decimal') : inputMode}
      className={`nodrag${className ? ` ${className}` : ''}`}
      style={{
        ...inputBase,
        ...(isNumeric
          ? {
              textAlign: 'right',
              fontVariantNumeric: 'tabular-nums',
            }
          : {}),
        ...style,
      }}
      onFocus={(e) => {
        e.currentTarget.style.borderColor = '#c07800'
        if (isNumeric) {
          e.currentTarget.select()
        }
        onFocus?.(e)
      }}
      onBlur={(e) => {
        e.currentTarget.style.borderColor = '#b8b0a8'
        onBlur?.(e)
      }}
    />
  )
}

// ── Textarea ──────────────────────────────────────────────────────────────

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export function Textarea({ style, ...props }: TextareaProps) {
  return (
    <textarea
      {...props}
      style={{ ...inputBase, resize: 'vertical', minHeight: '80px', ...style }}
      onFocus={(e) => {
        e.currentTarget.style.borderColor = '#c07800'
        props.onFocus?.(e)
      }}
      onBlur={(e) => {
        e.currentTarget.style.borderColor = '#b8b0a8'
        props.onBlur?.(e)
      }}
    />
  )
}

// ── Select ────────────────────────────────────────────────────────────────

interface SelectOption {
  value: string
  label: string
}

interface SelectProps {
  value: string
  onValueChange: (value: string) => void
  options: SelectOption[]
  accent?: string
  id?: string
  placeholder?: string
}

export function Select({
  value,
  onValueChange,
  options,
  accent = '#c07800',
  id,
  placeholder,
}: SelectProps) {
  const current = options.find((o) => o.value === value)

  return (
    <RadixSelect.Root value={value || undefined} onValueChange={onValueChange}>
      <RadixSelect.Trigger
        id={id}
        className="nodrag"
        style={{
          ...inputBase,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          cursor: 'pointer',
        }}
        onFocus={(e) => (e.currentTarget.style.borderColor = accent)}
        onBlur={(e) => (e.currentTarget.style.borderColor = '#b8b0a8')}
      >
        <RadixSelect.Value placeholder={placeholder ?? '…'}>
          {current?.label ?? (value || undefined)}
        </RadixSelect.Value>
        <RadixSelect.Icon style={{ color: accent, fontSize: '0.75rem', flexShrink: 0 }}>
          ▾
        </RadixSelect.Icon>
      </RadixSelect.Trigger>

      <RadixSelect.Portal>
        <RadixSelect.Content className="spexs-select-content" position="popper" sideOffset={4}>
          <RadixSelect.Viewport>
            {options.map((opt) => (
              <RadixSelect.Item key={opt.value} value={opt.value} className="spexs-select-item">
                <RadixSelect.ItemText>{opt.label}</RadixSelect.ItemText>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  )
}

// ── Checkbox ──────────────────────────────────────────────────────────────

interface CheckboxProps {
  id?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label: string
}

export function Checkbox({ id, checked, onCheckedChange, label }: CheckboxProps) {
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        cursor: 'pointer',
        userSelect: 'none',
      }}
    >
      <RadixCheckbox.Root
        id={id}
        checked={checked}
        onCheckedChange={(val) => onCheckedChange(val === true)}
        style={{
          width: '1.1rem',
          height: '1.1rem',
          borderRadius: '0.25rem',
          border: `2px solid ${checked ? '#c07800' : '#b8b0a8'}`,
          backgroundColor: checked ? '#c07800' : 'transparent',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          cursor: 'pointer',
          transition: 'all 0.15s',
        }}
      >
        <RadixCheckbox.Indicator>
          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
            <path
              d="M1 4L3.5 6.5L9 1"
              stroke="#1c1714"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
      <span style={{ fontSize: '0.9rem', color: '#1c1714' }}>{label}</span>
    </label>
  )
}
