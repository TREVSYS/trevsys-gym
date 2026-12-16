import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { router } from './router'
import { installAudioUnlock } from './lib/audio'
import { getState, subscribe } from './lib/store'
import { applyTheme } from './lib/theme'
import './styles.css'

declare const __SINGLE__: boolean

installAudioUnlock()

// Colour theme: apply before the first paint and whenever the setting changes (also from sync).
let theme = getState().settings.theme
applyTheme(theme)
subscribe(() => { const t = getState().settings.theme; if (t !== theme) { theme = t; applyTheme(t) } })

if (!__SINGLE__ && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}) })
}

createRoot(document.getElementById('root')!).render(<StrictMode><RouterProvider router={router} /></StrictMode>)
