import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import { Logo } from './Logo'
import { RestTimerBar } from './RestTimer'
import { PrCelebration } from './PrCelebration'
import { useApp } from '@/lib/store'
import { cx } from './ui'

const icons = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  dumbbell: 'M2 10h2v4H2zM20 10h2v4h-2zM5 7h3v10H5zM16 7h3v10h-3zM8 11h8v2H8z',
  coach: 'M12 3l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.4 7.2 17.9l.9-5.4L4.2 8.7l5.4-.8z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
}
export function Icon({ d, className }: { d: string; className?: string }) {
  return <svg viewBox="0 0 24 24" className={cx('size-6', className)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
}

const NAV = [
  { to: '/', label: 'Início', icon: icons.home },
  { to: '/treinos', label: 'Treinos', icon: icons.dumbbell },
  { to: '/coach', label: 'Coach', icon: icons.coach },
  { to: '/historico', label: 'Histórico', icon: icons.chart },
  { to: '/perfil', label: 'Perfil', icon: icons.user },
] as const

export function Shell() {
  const path = useRouterState({ select: (s) => s.location.pathname })
  const { active, sync } = useApp()
  const isActive = (to: string) => (to === '/' ? path === '/' : path.startsWith(to))
  return (
    <div className="min-h-dvh lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-[#0E0E0E] p-5 lg:flex">
        <Logo />
        <nav className="mt-8 space-y-1">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className={cx('flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium', isActive(n.to) ? 'bg-primary/12 text-primary' : 'text-muted hover:bg-white/5 hover:text-ink')}>
              <Icon d={n.icon} className="size-5" />{n.label}
              {n.to === '/treinos' && active && <span className="ml-auto size-2 rounded-full bg-success" />}
            </Link>
          ))}
        </nav>
        <div className="mt-auto text-[11px] text-faint">{sync.user ? `☁ ${sync.user}` : 'Modo offline · dados neste aparelho'}</div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Mobile header */}
        <header className="safe-top sticky top-0 z-30 border-b border-line/60 bg-bg/85 backdrop-blur lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Logo compact />
            {active && <Link to="/treinos" className="rounded-full bg-success/15 px-3 py-1 text-xs font-semibold text-success">● Treino {active.workoutId} em andamento</Link>}
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 pb-36 pt-4 lg:px-8 lg:pb-12 lg:pt-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-[#0E0E0E]/95 backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className={cx('relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-[10px] font-medium', isActive(n.to) ? 'text-primary' : 'text-faint')}>
              <Icon d={n.icon} />{n.label}
              {n.to === '/treinos' && active && <span className="absolute right-[30%] top-3 size-2 rounded-full bg-success" />}
            </Link>
          ))}
        </div>
      </nav>
      <RestTimerBar />
      <PrCelebration />
    </div>
  )
}
