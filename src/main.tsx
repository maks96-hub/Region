import '@fontsource-variable/mona-sans/wdth.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/ui.css'
import './styles/layout.css'
import './styles/home.css'
import './styles/pages.css'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router'
import { App } from './App'

/* SITE_BASE=./ собирает версию для просмотра из любой папки: адрес страницы там менять нельзя */
const embedded = import.meta.env.BASE_URL.startsWith('.')
const app = embedded ? <MemoryRouter><App /></MemoryRouter> : <BrowserRouter basename={import.meta.env.BASE_URL}><App /></BrowserRouter>
const root = document.getElementById('root')!
/* готовый HTML оживляем, только если сервер отдал именно эту страницу */
const here = embedded ? '/' : `/${location.pathname.slice(import.meta.env.BASE_URL.length)}`.replace(/(.)\/$/, '$1')
if (root.dataset.path === here) hydrateRoot(root, app)
else { root.textContent = ''; createRoot(root).render(app) }
