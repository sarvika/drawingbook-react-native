import { flushSync } from 'react-dom'

let styled = false

/**
 * The theme change as one reveal, as the web Drawing Book does it: the browser keeps a picture of the old page, the new
 * theme is drawn underneath at once, and a circle of it opens from where the person pressed. Returns false when the
 * browser has no view transitions, and the caller changes the theme plainly.
 */
export function reveal(x: number, y: number, apply: () => void): boolean {
  const start = (document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }).startViewTransition
  if (!start) return false
  if (!styled) {
    // Only the circle moves: the default cross-fade is off.
    const style = document.createElement('style')
    style.textContent = '::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}::view-transition-old(root){z-index:1}::view-transition-new(root){z-index:2}'
    document.head.appendChild(style)
    styled = true
  }
  const cx = x || window.innerWidth / 2
  const cy = y || window.innerHeight / 2
  const radius = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy))
  // flushSync draws the new theme before the callback returns, so the browser captures the finished page.
  const transition = start.call(document, () => flushSync(apply))
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${cx}px ${cy}px)`, `circle(${radius}px at ${cx}px ${cy}px)`] },
        { duration: 700, easing: 'cubic-bezier(0.55, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {
      // Skipped because another transition started: the theme is already applied.
    })
  return true
}
