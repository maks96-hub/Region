import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import '@fontsource/libre-caslon-display/400.css'
import '@fontsource-variable/instrument-sans/index.css'
import '@fontsource/oranienbaum/400.css'
import '@fontsource-variable/onest/index.css'
import './index.css'
import { App } from './App'
import { BASENAME, lang } from './lib/lang'

// npm run build:portable builds a version that works from any folder without server rewrites.
const app = import.meta.env.VITE_PORTABLE ? <HashRouter basename={BASENAME}><App /></HashRouter> : <BrowserRouter basename={BASENAME}><App /></BrowserRouter>
document.documentElement.lang = lang === 'ru' ? 'ru' : 'en-GB'
// In the portable version the browser's arrows can lead to the other language without loading the page.
if (import.meta.env.VITE_PORTABLE) window.addEventListener('popstate', () => { if (/^#\/ru(?=[/?#]|$)/.test(location.hash) !== (lang === 'ru')) location.reload() })
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
createRoot(document.getElementById('root')!).render(<StrictMode>{app}</StrictMode>)
