import type { MuscleGroup } from '@/lib/types'
import { usePalette } from '@/lib/theme'

/** Simple front/back body diagram that highlights the trained muscle group. */
export function MuscleFigure({ group, pattern, className }: { group: MuscleGroup; pattern?: string; className?: string }) {
  const pal = usePalette()
  const on = pal.primary, off = '#2A2A2A', sec = pal.secondary + '66'
  const back = group === 'costas' || pattern === 'flexao-joelho' || pattern === 'abducao-horizontal'
  const c = {
    chest: group === 'peito' ? on : group === 'ombros' && pattern?.startsWith('empurrar') ? sec : off,
    delts: group === 'ombros' ? on : group === 'peito' || group === 'costas' ? sec : off,
    arms: group === 'bracos' ? on : group === 'costas' || group === 'peito' ? sec : off,
    torso: group === 'costas' ? on : off,
    thighs: group === 'pernas' && pattern !== 'flexao-plantar' ? on : off,
    calves: group === 'pernas' ? (pattern === 'flexao-plantar' ? on : sec) : off,
  }
  return (
    <svg viewBox="0 0 120 200" className={className} aria-hidden="true">
      <text x="60" y="196" textAnchor="middle" fontSize="8" fill="#737373">{back ? 'vista posterior' : 'vista anterior'}</text>
      <circle cx="60" cy="18" r="11" fill="#333" />
      <rect x="54" y="28" width="12" height="7" fill="#333" />
      <ellipse cx="38" cy="42" rx="10" ry="8" fill={c.delts} />
      <ellipse cx="82" cy="42" rx="10" ry="8" fill={c.delts} />
      {back
        ? <path d="M44 36 h32 l6 22 -8 30 h-28 l-8 -30z" fill={c.torso === off ? '#333' : c.torso} />
        : <><rect x="45" y="36" width="14" height="20" rx="4" fill={c.chest} /><rect x="61" y="36" width="14" height="20" rx="4" fill={c.chest} /><rect x="47" y="58" width="26" height="30" rx="5" fill="#333" /></>}
      <rect x="25" y="50" width="10" height="30" rx="5" fill={c.arms} />
      <rect x="85" y="50" width="10" height="30" rx="5" fill={c.arms} />
      <rect x="23" y="82" width="9" height="28" rx="4.5" fill="#333" />
      <rect x="88" y="82" width="9" height="28" rx="4.5" fill="#333" />
      <path d="M46 88 h28 l2 12 h-32z" fill={group === 'pernas' && pattern?.includes('quadril') ? on : '#333'} />
      <rect x="44" y="100" width="15" height="42" rx="7" fill={c.thighs} />
      <rect x="61" y="100" width="15" height="42" rx="7" fill={c.thighs} />
      <rect x="46" y="146" width="11" height="34" rx="5.5" fill={c.calves} />
      <rect x="63" y="146" width="11" height="34" rx="5.5" fill={c.calves} />
    </svg>
  )
}
