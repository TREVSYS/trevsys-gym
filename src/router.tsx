import { createHashHistory, createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { Shell } from './components/Shell'
import { Dashboard } from './routes/Dashboard'
import { Workouts } from './routes/Workouts'
import { Coach } from './routes/Coach'
import { History } from './routes/History'
import { ProfilePage } from './routes/Profile'

const root = createRootRoute({ component: Shell })
const routes = [
  createRoute({ getParentRoute: () => root, path: '/', component: Dashboard }),
  createRoute({ getParentRoute: () => root, path: '/treinos', component: Workouts, validateSearch: (s: Record<string, unknown>): { w?: 'A' | 'B' | 'C' } => (['A', 'B', 'C'].includes(s.w as string) ? { w: s.w as 'A' | 'B' | 'C' } : {}) }),
  createRoute({ getParentRoute: () => root, path: '/coach', component: Coach }),
  createRoute({ getParentRoute: () => root, path: '/historico', component: History }),
  createRoute({ getParentRoute: () => root, path: '/perfil', component: ProfilePage }),
]

// Hash history: works on any static host, offline from the service worker, and inside previews.
export const router = createRouter({ routeTree: root.addChildren(routes), history: createHashHistory(), defaultPreload: 'intent' })

declare module '@tanstack/react-router' {
  interface Register { router: typeof router }
}
