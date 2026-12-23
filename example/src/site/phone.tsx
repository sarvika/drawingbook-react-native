import { useEffect, useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { Stack, Text, alpha, useTheme } from '@sarvika/drawingbook-react-native'

export const PHONE_WIDTH = 272

/** The time as a phone's status bar shows it (9:41), kept current to the minute. */
export function useClock() {
  const read = () => {
    const d = new Date()
    return `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`
  }
  const [time, setTime] = useState(read)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      setTime(read())
      timer = setTimeout(tick, 60_000 - (Date.now() % 60_000))
    }
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000))
    return () => clearTimeout(timer)
  }, [])
  return time
}

/**
 * A phone drawn with plain views: the bezel, a screen of a fixed height in the theme's canvas color,
 * and a status bar with the camera island and the real time. The children fill the rest of the screen.
 */
export function PhoneFrame({ height, label, children, width = PHONE_WIDTH, background }: {
  height: number; label: string; children: ReactNode; width?: number; /** The screen's color. Default the theme's canvas. */ background?: string
}) {
  const { colors, scheme } = useTheme()
  const time = useClock()
  return (
    <View accessibilityLabel={label} style={{ width, padding: 9, borderRadius: 46, backgroundColor: scheme === 'dark' ? '#2A2A2F' : '#111114',
      boxShadow: `0 0 0 1px rgba(255, 255, 255, ${scheme === 'dark' ? 0.12 : 0.06}), 0 30px 60px -20px rgba(16, 16, 24, 0.45), 0 12px 24px -12px rgba(16, 16, 24, 0.3)` }}>
      <View style={{ height, borderRadius: 37, overflow: 'hidden', backgroundColor: background ?? colors.canvas }}>
        <View style={{ height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 26 }}>
          <Text size="xs" weight="semibold" tabular accessibilityLabel={`Time ${time}`}>{time}</Text>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 10, alignItems: 'center' }}>
            <View style={{ width: 86, height: 24, borderRadius: 12, backgroundColor: '#000000' }} />
          </View>
          <Stack direction="row" align="flex-end" gap={0.5}>
            {[4, 6, 8, 10].map((h) => <View key={h} style={{ width: 3, height: h, borderRadius: 1, backgroundColor: colors.ink }} />)}
            <View style={{ marginLeft: 5, width: 20, height: 10, borderRadius: 3, borderWidth: 1, borderColor: alpha(colors.ink, 0.45), padding: 1 }}>
              <View style={{ width: '75%', height: '100%', borderRadius: 1.5, backgroundColor: colors.ink }} />
            </View>
          </Stack>
        </View>
        <View style={{ flex: 1 }}>{children}</View>
      </View>
    </View>
  )
}
