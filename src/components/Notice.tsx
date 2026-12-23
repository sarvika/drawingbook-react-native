import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Pressable, View } from 'react-native'
import { alpha } from '../theme/color'
import { nativeDriver, useReducedMotion } from '../theme/motion'
import { useTheme } from '../theme/ThemeProvider'
import type { Colors } from '../theme/tokens.generated'
import { radius } from '../theme/tokens.generated'
import { AlertGlyph, InfoGlyph, TickGlyph } from './glyphs'
import type { IconComponent } from './Icon'
import { CloseGlyph } from './Overlay'
import { Text } from './Text'

export type NoticeTone = 'info' | 'warn' | 'ok' | 'bad' | 'neutral'
export type NoticeVariant = 'card' | 'outline' | 'soft' | 'solid'

export interface NoticeProps {
  /** Default `neutral`. */
  tone?: NoticeTone
  /** `card` (default) a raised white card; `outline` white with an edge of the tone; `soft` a tinted fill; `solid` a strong fill. */
  variant?: NoticeVariant
  title?: ReactNode
  /** A line under the title. */
  children?: ReactNode
  /** A button on the right, such as Retry. */
  action?: ReactNode
  /** In place of the tone's mark. */
  icon?: IconComponent
  /** Adds a close button. The notice fades out, then this is called: remove it from your state there. */
  onDismiss?: () => void
  dismissLabel?: string
  /** The small form, for an error inside a form. */
  compact?: boolean
  /** For an error that blocks: screen readers interrupt to read it. Otherwise it is read in order. */
  alert?: boolean
  /** Fades in when it first shows. For a notice that appears after the screen has loaded. */
  appear?: boolean
  /** Said once by screen readers when it shows, such as "Sync failed". For a notice that appears later. */
  announce?: string
  testID?: string
}

const TONE: Record<NoticeTone, { tile: keyof Colors; ink: keyof Colors; line: keyof Colors; solid: keyof Colors; onSolid: keyof Colors }> = {
  info: { tile: 'accentSoft', ink: 'accentInk', line: 'infoLine', solid: 'accent', onSolid: 'onAccent' },
  warn: { tile: 'warnSoft', ink: 'warn', line: 'warnLine', solid: 'warn', onSolid: 'surface' },
  ok: { tile: 'okSoft', ink: 'ok', line: 'okLine', solid: 'ok', onSolid: 'surface' },
  bad: { tile: 'badSoft', ink: 'bad', line: 'badLine', solid: 'badSolid', onSolid: 'onBadSolid' },
  neutral: { tile: 'hover', ink: 'ink2', line: 'lineStrong', solid: 'inverse', onSolid: 'onInverse' },
}

/** The tone's own mark: a tick for ok, "!" for warn and bad, "i" otherwise. */
function Mark({ tone, color, size }: { tone: NoticeTone; color: string; size: number }) {
  if (tone === 'ok') return <TickGlyph color={color} size={size} />
  if (tone === 'warn' || tone === 'bad') return <AlertGlyph color={color} size={size} />
  return <InfoGlyph color={color} size={size} />
}

/**
 * A message in the page: a tinted mark, a bold title, an optional line, an action and an optional close
 * button. The action sits under the text, where a narrow screen has room for it; in the compact form, on the right.
 * For a message after an action that goes away by itself, use toast; for a question, confirmDialog.
 */
export function Notice({ tone = 'neutral', variant = 'card', title, children, action, icon: Glyph, onDismiss, dismissLabel = 'Dismiss', compact, alert, appear, announce, testID }: NoticeProps) {
  const { colors, shadows } = useTheme()
  const reduced = useReducedMotion()
  const t = TONE[tone]
  const solid = variant === 'solid'
  const tiled = variant === 'card' || variant === 'outline'
  const fade = useRef(new Animated.Value(appear && !reduced ? 0 : 1)).current
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (announce) AccessibilityInfo.announceForAccessibility(announce)
    if (appear && !reduced) Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: nativeDriver }).start()
    // Once, when it first shows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const dismiss = () => {
    if (leaving) return
    setLeaving(true)
    if (reduced) return onDismiss?.()
    Animated.timing(fade, { toValue: 0, duration: 150, useNativeDriver: nativeDriver }).start(() => onDismiss?.())
  }

  const ink = solid ? colors[t.onSolid] : undefined
  const markColor = solid ? colors[t.onSolid] : tiled ? colors[t.ink] : colors[t.ink]
  const markSize = compact ? 14 : 16
  const mark = Glyph ? <Glyph size={markSize} color={markColor} strokeWidth={2} /> : <Mark tone={tone} color={markColor} size={markSize} />
  const box =
    variant === 'card' ? { backgroundColor: colors.surface, ...(compact ? { borderWidth: 1, borderColor: colors.line } : { boxShadow: shadows.card }) }
    : variant === 'outline' ? { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors[t.line] }
    : variant === 'soft' ? { backgroundColor: tone === 'neutral' ? colors.tonal : colors[t.tile], borderWidth: 1, borderColor: tone === 'neutral' ? colors.line : colors[t.line] }
    : { backgroundColor: colors[t.solid] }

  return (
    <Animated.View
      testID={testID}
      accessibilityRole={alert ? 'alert' : undefined}
      role={alert ? 'alert' : 'note'}
      accessibilityLiveRegion={alert ? 'assertive' : undefined}
      style={[
        { flexDirection: 'row', alignItems: 'flex-start', gap: tiled ? 12 : 10, borderRadius: compact ? radius.item : radius.float, paddingHorizontal: compact ? 12 : 14, paddingVertical: compact ? 8 : 12, opacity: fade },
        box,
      ]}
    >
      {tiled ? (
        <View style={{ width: compact ? 24 : 32, height: compact ? 24 : 32, borderRadius: compact ? radius.chip : radius.item, alignItems: 'center', justifyContent: 'center', backgroundColor: colors[t.tile] }}>
          {mark}
        </View>
      ) : (
        <View style={{ paddingTop: compact ? 0 : 1, alignSelf: compact ? 'center' : 'flex-start' }}>{mark}</View>
      )}
      <View style={{ flex: 1, minWidth: 0, alignSelf: compact ? 'center' : undefined, paddingTop: tiled && !compact ? 2 : 0, gap: 2 }}>
        {title !== undefined && <Text size="sm" weight="semibold" style={ink ? { color: ink } : undefined}>{title}</Text>}
        {children !== undefined && (
          <Text size="sm" tone={solid ? undefined : title !== undefined ? (tiled ? 'muted' : 'ink-2') : 'ink'} style={ink ? { color: ink, opacity: title !== undefined ? 0.9 : 1 } : undefined}>
            {children}
          </Text>
        )}
        {!compact && action !== undefined && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{action}</View>}
      </View>
      {compact && action !== undefined && <View style={{ alignSelf: 'center' }}>{action}</View>}
      {onDismiss && (
        <View style={{ alignSelf: compact ? 'center' : 'flex-start' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={dismissLabel}
            onPress={dismiss}
            hitSlop={8}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
              width: 28, height: 28, borderRadius: radius.item, alignItems: 'center', justifyContent: 'center', marginTop: compact ? 0 : -2, marginRight: -4,
              backgroundColor: pressed || hovered ? (solid ? alpha(colors[t.onSolid], 0.15) : colors.hover) : 'transparent',
            })}
          >
            <CloseGlyph color={solid ? colors[t.onSolid] : colors.muted} size={12} />
          </Pressable>
        </View>
      )}
    </Animated.View>
  )
}
