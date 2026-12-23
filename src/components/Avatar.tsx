import { useState } from 'react'
import { Image as NativeImage, View, type ImageSourcePropType } from 'react-native'
import { useTheme } from '../theme/ThemeProvider'
import type { Colors } from '../theme/tokens.generated'
import { Text } from './Text'

/** The sizes the web Avatar comes in. Other sizes snap to the nearest one. */
export const AVATAR_SIZES = [20, 24, 28, 32, 40, 64] as const
export type AvatarSize = (typeof AVATAR_SIZES)[number]
export type AvatarStatus = 'online' | 'away' | 'offline'

const snap = (n: number) => AVATAR_SIZES.reduce<number>((best, s) => (Math.abs(s - n) < Math.abs(best - n) ? s : best), 28)

/** The first letters of the first two words, in capitals: "Ana López" → "AL", "Cher" → "C". The same rule as the web. */
export function initialsOf(name = ''): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join('')
}

/** Which of the seven avatar tints a name or id gets: the same on the web and here, and stable across renders. */
export function avatarTint(seed: string | number): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  const sum = [...String(seed)].reduce((total, ch) => total + ch.charCodeAt(0), 0)
  return ((sum % 7) + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7
}

const STATUS_TEXT: Record<AvatarStatus, string> = { online: 'Online', away: 'Away', offline: 'Offline' }
const STATUS_COLOR: Record<AvatarStatus, keyof Colors> = { online: 'ok', away: 'warn', offline: 'icon' }

export interface AvatarProps {
  name: string
  /** Points; snaps to 20, 24, 28, 32, 40 or 64. Default 28. */
  size?: number
  /** The photo: a URL or an image source. The initials stay underneath, so a slow or failed photo never leaves a blank. */
  src?: string | ImageSourcePropType | null
  /** What the tint is chosen from, such as the user id, so it stays the same when the name changes. Default the name. */
  seed?: string | number
  /** The avatar stands alone, without the name beside it: screen readers then read the name. Otherwise it is hidden from them. */
  alone?: boolean
  /** A dot at the bottom right, read out with the name. */
  status?: AvatarStatus
  /** The color of the ring around the status dot and around avatars in a stack. Default the surface. */
  ringColor?: string
}

/**
 * A person: initials on one of seven soft tints, or their photo over the initials. A photo that has not loaded, or
 * fails, leaves the initials, so the avatar never changes size.
 */
export function Avatar({ name, size = 28, src, seed, alone, status, ringColor }: AvatarProps) {
  const { colors } = useTheme()
  const s = snap(size)
  const tint = avatarTint(seed ?? name)
  const [failed, setFailed] = useState<unknown>(null)
  const [loaded, setLoaded] = useState<unknown>(null)
  const source = typeof src === 'string' ? (src ? { uri: src } : null) : src ?? null
  const showPhoto = source !== null && failed !== src
  const dot = Math.max(8, Math.round(s * 0.3))
  const read = alone || !!status
  return (
    <View
      accessible={read}
      accessibilityRole={read ? 'image' : undefined}
      accessibilityLabel={read ? (status ? `${name}, ${STATUS_TEXT[status]}` : name) : undefined}
      accessibilityElementsHidden={!read}
      importantForAccessibility={read ? 'yes' : 'no-hide-descendants'}
      style={{ width: s, height: s, flexShrink: 0 }}
    >
      <View
        style={{
          width: s, height: s, borderRadius: s / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
          backgroundColor: colors[`avatar${tint}Bg`], boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.06)',
        }}
      >
        <Text weight="semibold" style={{ color: colors[`avatar${tint}Fg`], fontSize: Math.max(10, Math.round(s * 0.38)), lineHeight: s }} allowFontScaling={false}>
          {initialsOf(name)}
        </Text>
        {showPhoto && (
          <NativeImage
            testID="avatar-photo"
            source={source}
            onLoad={() => setLoaded(src)}
            onError={() => setFailed(src)}
            resizeMode="cover"
            style={{ position: 'absolute', top: 0, left: 0, width: s, height: s, opacity: loaded === src ? 1 : 0 }}
          />
        )}
      </View>
      {status && (
        <View
          testID="avatar-status"
          style={{
            position: 'absolute', right: -1, bottom: -1, width: dot + 4, height: dot + 4, borderRadius: (dot + 4) / 2,
            backgroundColor: ringColor ?? colors.surface, alignItems: 'center', justifyContent: 'center',
          }}
        >
          <View style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: colors[STATUS_COLOR[status]] }} />
        </View>
      )}
    </View>
  )
}

export interface StackPerson {
  key: string
  name: string
  src?: string | ImageSourcePropType | null
  seed?: string | number
}

export interface AvatarStackProps {
  people: readonly StackPerson[]
  /** Avatars shown before "+N". Default 4. */
  max?: number
  /** Default 28. */
  size?: number
  /** What the group is read as. Default "3 people". */
  label?: string
  ringColor?: string
}

/**
 * Overlapping avatars with a "+N" for the rest. Everyone is named for screen readers: each avatar reads as its name
 * and the +N says who is left.
 */
export function AvatarStack({ people, max = 4, size = 28, label, ringColor }: AvatarStackProps) {
  const { colors } = useTheme()
  const s = snap(size)
  const shown = people.slice(0, max)
  const rest = people.slice(max)
  const ring = ringColor ?? colors.surface
  const overlap = Math.round(s * 0.25)
  const item = (i: number) => ({ marginLeft: i === 0 ? 0 : -overlap, borderRadius: (s + 4) / 2, padding: 2, backgroundColor: ring })
  return (
    <View accessibilityRole="none" role="group" accessibilityLabel={label ?? `${people.length} ${people.length === 1 ? 'person' : 'people'}`} style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' }}>
      {shown.map((p, i) => (
        <View key={p.key} style={item(i)}>
          <Avatar name={p.name} src={p.src} seed={p.seed} size={s} alone />
        </View>
      ))}
      {rest.length > 0 && (
        <View style={item(shown.length)}>
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={`and ${rest.length} more: ${rest.map((p) => p.name).join(', ')}`}
            style={{ width: s, height: s, borderRadius: s / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.tonal }}
          >
            <Text size="xs" weight="semibold" tone="ink-2" allowFontScaling={false}>+{rest.length}</Text>
          </View>
        </View>
      )}
    </View>
  )
}
