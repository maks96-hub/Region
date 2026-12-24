import { Component, lazy, type ComponentType, type ReactNode } from 'react'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Повторяет загрузку при обрыве связи: сразу, через 0,6 с и ещё через 1,2 с. */
export async function retry<T>(job: () => Promise<T>, times = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await job()
    } catch (e) {
      if (i >= times) throw e
      await wait(600 * i)
    }
  }
}

export const lazyRetry = <T extends ComponentType<any>>(job: () => Promise<{ default: T }>) => lazy(() => retry(job))

/** Ошибка внутри не роняет всю страницу: вместо сломанной части встаёт запасная. */
export class Guard extends Component<{ fallback: ReactNode; onFail?: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFail?.() }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

const KEY = 'verona-reload'
/** После обновления сайта старые файлы исчезают: открытая вкладка один раз перезагружается сама. */
export function reloadOnce() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 30_000) return
    sessionStorage.setItem(KEY, String(Date.now()))
    location.reload()
  } catch { /* хранилище закрыто: остаётся кнопка */ }
}

export function PageFailed() {
  return (
    <div className="wrap flex min-h-[100svh] flex-col items-start justify-center gap-6">
      <p className="t-h2 max-w-[18ch]">This page did not load.</p>
      <p className="t-lead max-w-[36ch] text-sand">The connection dropped on the way. Try it again.</p>
      <button type="button" onClick={() => location.reload()} className="link link-on">Load again</button>
    </div>
  )
}
