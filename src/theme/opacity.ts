/**
 * Named opacity steps, so a disabled control or a scrim looks the same in every component. The colors come from the
 * tokens; these are the few places where a whole element fades.
 */
export const opacity = {
  /** A control that cannot be used: a button, a checkbox, a chip. */
  disabled: 0.5,
  /** Secondary text on a filled surface, such as the time on your own chat message. */
  secondary: 0.75,
  /** Content waiting on something, such as a message that is still sending. */
  pending: 0.7,
  /** The scrim behind a dialog or a sheet, in the light theme. */
  scrim: 0.3,
  /** The scrim in the dark theme, where a lighter one would not separate the layers. */
  scrimDark: 0.6,
} as const

export type OpacityStep = keyof typeof opacity
