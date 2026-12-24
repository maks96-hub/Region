import { Component, type ReactNode } from 'react'
import { usePageTone } from '@/lib/tone'
import { t } from '@/lib/lang'

const KEY = 'av-reloaded'

/** Reloads the page, but not twice within half a minute, so a lasting fault cannot loop. */
function reloadOnce() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 30_000) return false
    sessionStorage.setItem(KEY, String(Date.now()))
  } catch { return false }
  window.location.reload()
  return true
}

function Message() {
  usePageTone('light')
  return (
    <section className="shell flex min-h-svh flex-col items-start justify-center" role="alert">
      <h1 className="t-1 max-w-[12ch]">{t('This page did not load', 'Страница не загрузилась')}</h1>
      <p className="lead mt-6 max-w-[34ch]">{t('Please check your connection and try again.', 'Проверьте подключение к интернету и попробуйте ещё раз.')}</p>
      <button type="button" className="btn btn-gold mt-8" onClick={() => window.location.reload()}>{t('Try again', 'Попробовать ещё раз')}</button>
    </section>
  )
}

/**
 * A page's code can fail to arrive: a weak connection, or a new version went live while the tab was open.
 * One reload normally cures it. If not, the visitor gets a message instead of an empty screen.
 */
export class LoadGuard extends Component<{ children: ReactNode }, { failed: boolean; message: boolean }> {
  state = { failed: false, message: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { if (!reloadOnce()) this.setState({ message: true }) }
  render() {
    if (!this.state.failed) return this.props.children
    if (!this.state.message) return <div className="min-h-svh" />
    return <Message />
  }
}
