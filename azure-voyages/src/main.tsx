import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import '@fontsource/libre-caslon-display/400.css'
import '@fontsource-variable/instrument-sans/index.css'
import './index.css'
import { App } from './App'

// npm run build:portable builds a version that works from any folder without server rewrites.
const base = import.meta.env.BASE_URL
const app = import.meta.env.VITE_PORTABLE ? <HashRouter><App /></HashRouter> : <BrowserRouter basename={base.startsWith('/') ? base : undefined}><App /></BrowserRouter>
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
createRoot(document.getElementById('root')!).render(<StrictMode>{app}</StrictMode>)
