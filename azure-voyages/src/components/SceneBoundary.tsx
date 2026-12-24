import { Component, type ReactNode } from 'react'
import { setGraphics } from '@/lib/graphics'

/** If the 3D scene cannot start (no WebGL, blocked file), the page goes on with pictures. */
export class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { setGraphics('still', false) }
  render() { return this.state.failed ? null : this.props.children }
}
