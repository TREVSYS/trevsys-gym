import { getState, useApp } from './store'

export type ThemeId = 'original' | 'lima'

export interface Palette {
  label: string
  bg: string
  nav: string
  card: string
  card2: string
  line: string
  primary: string
  secondary: string
}

/** "original" is the first look (lilac); "lima" comes from the Home Workout logo (#D6F532 on #121212). */
export const THEMES: Record<ThemeId, Palette> = {
  original: { label: 'Original (lilás)', bg: '#0B0B0B', nav: '#0E0E0E', card: '#171717', card2: '#1F1F1F', line: '#262626', primary: '#B9B4FF', secondary: '#8E84FF' },
  lima: { label: 'Home Workout (lima)', bg: '#121212', nav: '#0C0C0C', card: '#1B1B1B', card2: '#242424', line: '#2E2E2E', primary: '#D6F532', secondary: '#AECB1E' },
}

export function themeId(id: string | undefined): ThemeId {
  return id && id in THEMES ? (id as ThemeId) : 'original'
}

/** Current palette, for SVG/canvas code that needs literal colours. */
export function palette(): Palette { return THEMES[themeId(getState().settings.theme)] }
export function usePalette(): Palette { return THEMES[themeId(useApp().settings.theme)] }

/** Push the palette into the Tailwind CSS variables and the browser's theme colour. */
export function applyTheme(id: string | undefined) {
  if (typeof document === 'undefined') return
  const p = THEMES[themeId(id)]
  const root = document.documentElement
  root.dataset.theme = themeId(id)
  const vars: Record<string, string> = {
    '--color-bg': p.bg, '--color-nav': p.nav, '--color-card': p.card, '--color-card-2': p.card2,
    '--color-line': p.line, '--color-primary': p.primary, '--color-secondary': p.secondary,
  }
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', p.bg)
}
