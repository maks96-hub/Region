type Handler<T> = (payload: T) => void;

/** Минимальная типизированная шина событий */
export class Emitter<Events extends object> {
  private map = new Map<keyof Events, Set<Handler<never>>>();
  on<K extends keyof Events>(name: K, fn: Handler<Events[K]>): () => void {
    let set = this.map.get(name);
    if (!set) this.map.set(name, (set = new Set()));
    set.add(fn as Handler<never>);
    return () => set!.delete(fn as Handler<never>);
  }
  emit<K extends keyof Events>(name: K, payload: Events[K]): void {
    this.map.get(name)?.forEach((fn) => (fn as Handler<Events[K]>)(payload));
  }
}
