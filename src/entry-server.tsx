import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { App } from './App'

export { metaFor, paths } from './data/meta'
export const render = (url: string) => renderToString(<StaticRouter location={url}><App /></StaticRouter>)
