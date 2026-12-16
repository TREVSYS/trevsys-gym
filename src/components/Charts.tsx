import { useState } from 'react'
import { usePalette } from '@/lib/theme'

// Single-series charts: marks in the theme's secondary colour (≥3:1 on the dark surface),
// recessive grid, hover/tap tooltip, and a screen-reader table.

interface Pt { label: string; value: number; tip?: string }

export function BarChart({ data, height = 160, format = (v: number) => String(v), title }: { data: Pt[]; height?: number; format?: (v: number) => string; title: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const MARK = usePalette().secondary
  const max = Math.max(1, ...data.map((d) => d.value))
  const W = 320, H = height, pad = { l: 4, r: 4, t: 18, b: 22 }
  const bw = (W - pad.l - pad.r) / data.length
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max)
  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
        {[0.5, 1].map((f) => <line key={f} x1={pad.l} x2={W - pad.r} y1={y(max * f)} y2={y(max * f)} stroke="#262626" strokeDasharray="2 4" />)}
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke="#333" />
        {data.map((d, i) => {
          const x = pad.l + i * bw + 3
          const w = Math.max(4, bw - 6)
          const top = y(d.value)
          const h = H - pad.b - top
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
              <rect x={pad.l + i * bw} y={pad.t} width={bw} height={H - pad.t - pad.b} fill="transparent" />
              {d.value > 0 && <path d={`M${x},${H - pad.b} v${-(h - 4)} q0,-4 4,-4 h${w - 8} q4,0 4,4 v${h - 4} z`} fill={MARK} opacity={hover == null || hover === i ? 1 : 0.45} />}
              <text x={x + w / 2} y={H - 6} textAnchor="middle" fontSize="10" fill="#737373">{d.label}</text>
            </g>
          )
        })}
        {data.length > 0 && data[data.length - 1].value > 0 && hover == null && (
          <text x={pad.l + (data.length - 1) * bw + bw / 2} y={y(data[data.length - 1].value) - 5} textAnchor="middle" fontSize="10" fill="#F5F5F5">{format(data[data.length - 1].value)}</text>
        )}
      </svg>
      {hover != null && (
        <div className="pointer-events-none absolute top-0 rounded-lg border border-line bg-[#111] px-2 py-1 text-xs shadow-lg" style={{ left: `${((hover + 0.5) / data.length) * 100}%`, transform: 'translateX(-50%)' }}>
          <div className="text-faint">{data[hover].tip ?? data[hover].label}</div>
          <div className="font-semibold tabular-nums">{format(data[hover].value)}</div>
        </div>
      )}
      <table className="sr-only"><caption>{title}</caption><tbody>{data.map((d, i) => <tr key={i}><th>{d.tip ?? d.label}</th><td>{format(d.value)}</td></tr>)}</tbody></table>
    </figure>
  )
}

export function LineChart({ data, height = 160, format = (v: number) => String(v), title }: { data: Pt[]; height?: number; format?: (v: number) => string; title: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const MARK = usePalette().secondary
  if (data.length === 0) return <p className="py-8 text-center text-sm text-faint">Sem dados ainda.</p>
  const vals = data.map((d) => d.value)
  let lo = Math.min(...vals), hi = Math.max(...vals)
  if (hi - lo < 1) { lo -= 1; hi += 1 }
  const padV = (hi - lo) * 0.15; lo -= padV; hi += padV
  const W = 320, H = height, pad = { l: 8, r: 8, t: 16, b: 22 }
  const x = (i: number) => data.length === 1 ? W / 2 : pad.l + (i / (data.length - 1)) * (W - pad.l - pad.r)
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - (v - lo) / (hi - lo))
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.value)}`).join(' ')
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    let best = 0
    data.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i })
    setHover(best)
  }
  const last = data.length - 1
  const step = Math.ceil(data.length / 6)
  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" role="img" aria-label={title} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)}>
        {[0.25, 0.75].map((f) => <line key={f} x1={pad.l} x2={W - pad.r} y1={pad.t + (H - pad.t - pad.b) * f} y2={pad.t + (H - pad.t - pad.b) * f} stroke="#262626" strokeDasharray="2 4" />)}
        <path d={path} fill="none" stroke={MARK} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (i % step === 0 || i === last) && <text key={i} x={x(i)} y={H - 6} textAnchor={data.length > 1 && i === last ? 'end' : i === 0 && data.length > 1 ? 'start' : 'middle'} fontSize="10" fill="#737373">{d.label}</text>)}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="#525252" />}
        {(hover != null ? [hover] : [last]).map((i) => <circle key={i} cx={x(i)} cy={y(data[i].value)} r="4.5" fill={MARK} style={{ stroke: 'var(--color-card)' }} strokeWidth="2" />)}
        {hover == null && <text x={Math.min(x(last), W - 30)} y={y(data[last].value) - 9} textAnchor="middle" fontSize="10" fill="#F5F5F5">{format(data[last].value)}</text>}
      </svg>
      {hover != null && (
        <div className="pointer-events-none absolute top-0 rounded-lg border border-line bg-[#111] px-2 py-1 text-xs shadow-lg" style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover === last ? '-90%' : hover === 0 ? '-10%' : '-50%'})` }}>
          <div className="text-faint">{data[hover].tip ?? data[hover].label}</div>
          <div className="font-semibold tabular-nums">{format(data[hover].value)}</div>
        </div>
      )}
      <table className="sr-only"><caption>{title}</caption><tbody>{data.map((d, i) => <tr key={i}><th>{d.tip ?? d.label}</th><td>{format(d.value)}</td></tr>)}</tbody></table>
    </figure>
  )
}
