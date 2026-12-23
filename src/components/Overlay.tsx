import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, PanResponder, Pressable, ScrollView, View, useWindowDimensions } from 'react-native'
import { alpha } from '../theme/color'
import { nativeDriver, useReducedMotion } from '../theme/motion'
import { opacity } from '../theme/opacity'
import { useTheme } from '../theme/ThemeProvider'
import { radius } from '../theme/tokens.generated'
import { IconButton } from './Button'
import { OverlayLayer, useOverlayWidth, type OverlayPresentation } from './OverlayHost'
import { Stack } from './Stack'
import { Heading } from './Text'

/** The scrim behind dialogs and sheets: a press on it closes them when they may be dismissed. */
function useScrim() {
  const { colors, scheme } = useTheme()
  return alpha(colors.scrim, scheme === 'dark' ? opacity.scrimDark : opacity.scrim)
}

/** A cross drawn with two bars, so the library needs no icon set. */
export function CloseGlyph({ color, size = 14 }: { color: string; size?: number }) {
  const bar = { position: 'absolute' as const, width: size, height: 1.75, borderRadius: 1, backgroundColor: color }
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[bar, { transform: [{ rotate: '45deg' }] }]} />
      <View style={[bar, { transform: [{ rotate: '-45deg' }] }]} />
    </View>
  )
}

export interface ModalProps {
  open: boolean
  title: string
  onClose: () => void
  children?: ReactNode
  /** Buttons along the bottom, at the right. */
  footer?: ReactNode
  /** false: only the buttons close it (the scrim and the back button do nothing). Default true. */
  dismissable?: boolean
  /** 'modal' (default) opens over the whole window; 'inline' opens inside the nearest OverlayHost. */
  presentation?: OverlayPresentation
}

/** A dialog in the middle of the screen, for a decision or a short form. */
export function Modal({ open, title, onClose, children, footer, dismissable = true, presentation = 'modal' }: ModalProps) {
  const { colors, shadows } = useTheme()
  const scrim = useScrim()
  const reduced = useReducedMotion()
  const inline = useOverlayWidth(presentation) !== null
  // Inline there is no native fade, so the dialog fades and settles in itself.
  const enter = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (!inline) return
    if (open) {
      enter.setValue(reduced ? 1 : 0)
      if (!reduced) Animated.timing(enter, { toValue: 1, duration: 180, useNativeDriver: nativeDriver }).start()
    }
  }, [open, inline, reduced, enter])
  const close = () => {
    if (dismissable) onClose()
  }
  return (
    <OverlayLayer presentation={presentation} visible={open} animationType="fade" onRequestClose={close}>
      <Animated.View style={{ flex: 1, justifyContent: 'center', padding: 20, ...(inline ? { opacity: enter, transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1] }) }] } : null) }}>
        <Pressable testID="scrim" accessible={false} onPress={close} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: scrim }} />
        <View accessibilityViewIsModal aria-modal style={{ maxHeight: '85%', alignSelf: 'center', width: '100%', maxWidth: 480, borderRadius: radius.float, backgroundColor: colors.surface, boxShadow: shadows.dialog, overflow: 'hidden' }}>
          <Stack direction="row" align="center" gap={2} paddingX={5} style={{ paddingTop: 16 }}>
            <Heading level={2} size="lg" style={{ flex: 1 }}>{title}</Heading>
            {dismissable && <IconButton label="Close" variant="ghost" size="sm" icon={<CloseGlyph color={colors.muted} />} onPress={onClose} />}
          </Stack>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: footer ? 16 : 20 }}>{children}</ScrollView>
          {footer !== undefined && (
            <Stack direction="row" justify="flex-end" gap={2} paddingX={5} paddingY={3} style={{ borderTopWidth: 1, borderTopColor: colors.lineSoft, backgroundColor: colors.panel }}>
              {footer}
            </Stack>
          )}
        </View>
      </Animated.View>
    </OverlayLayer>
  )
}

export interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title?: string
  children?: ReactNode
  footer?: ReactNode
  /** Widest the sheet grows on a tablet or a wide web page, where it stands centered over the bottom edge. Default 560. */
  maxWidth?: number
  /** 'modal' (default) opens over the whole window; 'inline' opens inside the nearest OverlayHost. */
  presentation?: OverlayPresentation
}

/** From this window width the sheet stops spanning the screen and stands centered, as on a tablet. */
const SHEET_WIDE = 600

/**
 * A sheet that slides up from the bottom edge: the phone's place for a list of choices, details or a short form.
 * On a phone it spans the width; on a tablet or a wide web page it keeps to `maxWidth`, centered, and stops short of the
 * bottom edge. Dragging it down, a press on the scrim and the back button close it.
 */
export function BottomSheet({ open, onClose, title, children, footer, maxWidth = 560, presentation = 'modal' }: BottomSheetProps) {
  const { colors, shadows } = useTheme()
  const scrim = useScrim()
  const reduced = useReducedMotion()
  const { height, width } = useWindowDimensions()
  const hostWidth = useOverlayWidth(presentation)
  const wide = (hostWidth ?? width) >= SHEET_WIDE
  const [shown, setShown] = useState(open)
  const y = useRef(new Animated.Value(height)).current
  const fade = useRef(new Animated.Value(0)).current
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (open) setShown(true)
    const run = (toY: number, toFade: number, done?: () => void) => {
      if (reduced) {
        y.setValue(toY)
        fade.setValue(toFade)
        done?.()
        return
      }
      Animated.parallel([
        Animated.timing(y, { toValue: toY, duration: 220, useNativeDriver: nativeDriver }),
        Animated.timing(fade, { toValue: toFade, duration: 220, useNativeDriver: nativeDriver }),
      ]).start(() => done?.())
    }
    if (open) run(0, 1)
    else run(height, 0, () => setShown(false))
  }, [open, reduced, height, y, fade])

  const drag = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 90 || g.vy > 1) closeRef.current()
        else Animated.spring(y, { toValue: 0, useNativeDriver: nativeDriver, bounciness: 0 }).start()
      },
    }),
  ).current

  return (
    <OverlayLayer presentation={presentation} visible={open || shown} onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: fade }}>
          <Pressable testID="scrim" accessible={false} onPress={onClose} style={{ flex: 1, backgroundColor: scrim }} />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          aria-modal
          style={{
            maxHeight: wide ? '72%' : '88%', width: '100%', alignSelf: 'center', backgroundColor: colors.surface, boxShadow: shadows.dialog, transform: [{ translateY: y }],
            ...(wide
              ? { maxWidth, marginBottom: 24, borderRadius: radius.float, overflow: 'hidden' as const }
              : { borderTopLeftRadius: radius.float, borderTopRightRadius: radius.float }),
          }}
        >
          <View {...drag.panHandlers} style={{ paddingTop: 8, paddingBottom: title ? 4 : 8 }}>
            <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.lineStrong }} />
            {title !== undefined && <Heading level={2} size="lg" style={{ paddingHorizontal: 20, paddingTop: 12 }}>{title}</Heading>}
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: footer ? 12 : 32 }}>{children}</ScrollView>
          {footer !== undefined && (
            <Stack direction="row" justify="flex-end" gap={2} paddingX={5} style={{ paddingTop: 12, paddingBottom: 28, borderTopWidth: 1, borderTopColor: colors.lineSoft }}>
              {footer}
            </Stack>
          )}
        </Animated.View>
      </View>
    </OverlayLayer>
  )
}
