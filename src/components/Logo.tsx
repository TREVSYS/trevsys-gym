import { useId } from 'react'

export function TrevsysMark({ size = 32 }: { size?: number }) {
  // Unique gradient id: a shared id breaks when the first copy sits in a hidden subtree.
  const id = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#B9B4FF" /><stop offset="1" stopColor="#8E84FF" /></linearGradient></defs>
      <rect width="512" height="512" rx="112" fill="#171717" stroke="#262626" strokeWidth="8" />
      <path d="M136 150h240v52h-94v180h-52V202h-94z" fill={`url(#${id})`} />
      <rect x="96" y="226" width="40" height="110" rx="12" fill="#B9B4FF" />
      <rect x="376" y="226" width="40" height="110" rx="12" fill="#B9B4FF" />
      <rect x="136" y="266" width="240" height="30" rx="8" fill="#8E84FF" opacity=".55" />
    </svg>
  )
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <TrevsysMark size={compact ? 30 : 36} />
      <div className="leading-none">
        <div className="text-[17px] font-extrabold tracking-tight">Gym<span className="text-primary">Flow</span></div>
        {!compact && <div className="mt-1 text-[9px] font-semibold tracking-[0.28em] text-faint">BY TREVSYS</div>}
      </div>
    </div>
  )
}
