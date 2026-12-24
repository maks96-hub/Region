/** Просмотр внутри Claude перезагружает страницу при обновлении. Введённое в форму при этом не теряется. На обычном сайте ничего не делает. */
interface Hot { snapshot(read: () => unknown): void; ready(start: (data: Record<string, unknown>) => void): void }

export function keepDraft<T>(read: () => T, restore: (saved: T) => void) {
  const hot = (window as Window & { claude?: { hot?: Partial<Hot> } }).claude?.hot
  hot?.snapshot?.(() => ({ draft: read() }))
  hot?.ready?.((data) => { if (data?.draft) restore(data.draft as T) })
}
