import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'

export function cx(...c: (string | false | null | undefined)[]) { return c.filter(Boolean).join(' ') }

export function Card({ children, className, ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('rounded-2xl border border-line bg-card p-4', className)} {...rest}>{children}</div>
}

type Variant = 'primary' | 'ghost' | 'outline' | 'danger' | 'success'
export function Button({ variant = 'primary', className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const v: Record<Variant, string> = {
    primary: 'bg-primary text-black hover:brightness-110',
    ghost: 'bg-transparent text-ink hover:bg-white/5',
    outline: 'border border-line bg-card text-ink hover:border-primary/60',
    danger: 'bg-danger/15 text-danger hover:bg-danger/25',
    success: 'bg-success text-black hover:bg-[#3bd873]',
  }
  return (
    <button {...rest} className={cx('inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition active:scale-[.98] disabled:opacity-40', v[variant], className)}>
      {children}
    </button>
  )
}

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button aria-label={label} title={label} {...rest} className={cx('inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-muted transition hover:bg-white/5 hover:text-ink active:scale-95', className)}>{children}</button>
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'primary' | 'success' | 'danger' | 'warn' }) {
  const t = { neutral: 'bg-white/5 text-muted', primary: 'bg-primary/15 text-primary', success: 'bg-success/15 text-success', danger: 'bg-danger/15 text-danger', warn: 'bg-amber-400/15 text-amber-300' }[tone]
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium', t)}>{children}</span>
}

export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string }) {
  return (
    <div role="tablist" className={cx('flex rounded-xl border border-line bg-card p-1', className)}>
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={cx('min-h-10 flex-1 rounded-lg px-3 text-sm font-medium transition', value === o.value ? 'bg-primary text-black' : 'text-muted hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 999, format, label }: { value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; format?: (v: number) => string; label: string }) {
  return (
    <div className="flex items-center gap-1" aria-label={label}>
      <IconButton label={`Diminuir ${label}`} onClick={() => onChange(Math.max(min, +(value - step).toFixed(1)))} className="size-10 border border-line bg-card-2">−</IconButton>
      <span className="min-w-16 text-center font-semibold tabular-nums">{format ? format(value) : value}</span>
      <IconButton label={`Aumentar ${label}`} onClick={() => onChange(Math.min(max, +(value + step).toFixed(1)))} className="size-10 border border-line bg-card-2">+</IconButton>
    </div>
  )
}

export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = prev }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className={cx('anim-rise relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl border border-line bg-[#121212] sm:rounded-3xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-3">
          <h2 className="text-base font-semibold">{title}</h2>
          <IconButton label="Fechar" onClick={onClose}>✕</IconButton>
        </div>
        <div className="safe-bottom overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  )
}

/** Wraps a single input in a <label>; pass `group` for button groups (a label would rename their first button). */
export function Field({ label, children, hint, group }: { label: string; children: ReactNode; hint?: string; group?: boolean }) {
  const Tag = group ? 'div' : 'label'
  return (
    <Tag className="block" {...(group ? { role: 'group', 'aria-label': label } : {})}>
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-faint">{hint}</span>}
    </Tag>
  )
}

export const inputCls = 'w-full min-h-11 rounded-xl border border-line bg-card-2 px-3 text-ink placeholder:text-faint outline-none focus:border-primary'

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm">
      <span>{label}</span>
      <span className={cx('relative h-6 w-11 rounded-full transition', checked ? 'bg-primary' : 'bg-line')}>
        <span className={cx('absolute top-0.5 size-5 rounded-full bg-white transition', checked ? 'left-5.5' : 'left-0.5')} />
      </span>
    </button>
  )
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <Card className="p-3">
      <div className="text-[11px] font-medium uppercase tracking-wide text-faint">{label}</div>
      <div className="mt-1 text-xl font-bold tabular-nums">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
    </Card>
  )
}

export function ProgressBar({ value, max, tone = 'primary' }: { value: number; max: number; tone?: 'primary' | 'success' }) {
  const pct = Math.min(100, (value / Math.max(1, max)) * 100)
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={value} aria-valuemax={max}>
      <div className={cx('h-full rounded-full transition-all', tone === 'success' ? 'bg-success' : 'bg-gradient-to-r from-secondary to-primary')} style={{ width: `${pct}%` }} />
    </div>
  )
}
