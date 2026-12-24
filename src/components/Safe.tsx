import { Component, type ReactNode } from 'react'

/** Если видеокарта отказала, на экране остаётся статичный кадр той же сцены */
export class Safe extends Component<{ children: ReactNode; onFail: () => void }, { bad: boolean }> {
  override state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  override componentDidCatch() { this.props.onFail() }
  override render() { return this.state.bad ? null : this.props.children }
}
