import { createContext, useContext, useEffect, useId, type ReactNode } from 'react'
import { ScrollView, View, useWindowDimensions } from 'react-native'
import { ChevronLeft, FileText, House, Settings, Users, type LucideProps } from 'lucide-react-native'
import { OverlayHost, Stack, Text, ThemeProvider, Toaster, alpha, radius, useTheme, type ThemeMode, type OverlayPresentation, type ToastOptions } from '@sarvika/drawingbook-react-native'
import { PhoneFrame } from './phone'

/** The width of the phone in doc previews: a 300 px device, 282 px of screen. */
export const DEVICE_WIDTH = 300
/** From this window width doc previews draw the phone; below it the screen fills the page, as the site is on a phone itself. */
export const DEVICE_MIN_WINDOW = 768

interface Device {
  /** How dialogs and sheets in the demo open: inside the phone when it is drawn, else over the window. */
  presentation: OverlayPresentation
  /** Options that send a toast to the phone's own Toaster when the phone is drawn. */
  toast: Pick<ToastOptions, 'toaster'>
}

const DeviceContext = createContext<Device>({ presentation: 'modal', toast: {} })

/** For a demo inside a preview: where its dialogs, sheets and toasts should show. */
export const useDevice = () => useContext(DeviceContext)

/** True when previews draw the phone frame (a tablet or a desktop window). */
export function useDeviceFrame() {
  return useWindowDimensions().width >= DEVICE_MIN_WINDOW
}

export interface ScreenDef {
  /** The screen's title in its navigation bar. */
  title: string
  /** A back chevron before the title, for a screen pushed from another. */
  back?: string
  /** One action at the right of the bar, such as an icon button. */
  action?: ReactNode
  /** A tab bar along the bottom, with this tab chosen. */
  tab?: 'Home' | 'Entries' | 'Team' | 'Settings'
  /** Pinned under the content, above the tab bar or the home indicator: a full-width primary button. */
  footer?: ReactNode
  /** Height of the screen below the status bar. Default 420. */
  height?: number
  /** `canvas` (default) for grouped lists and cards; `surface` for a plain white screen such as a form. */
  background?: 'canvas' | 'surface'
  /** The phone has a theme of its own: switching it inside the demo leaves the site as it is. */
  ownTheme?: boolean
  /** The demo fills the screen under the bar and scrolls itself (a list, or a library Screen), in place of the preview's scroll view. */
  fill?: boolean
}

function FollowSite({ mode, children }: { mode: ThemeMode; children: ReactNode }) {
  const { setMode } = useTheme()
  useEffect(() => setMode(mode), [mode, setMode])
  return <>{children}</>
}

/**
 * A theme of its own for a phone preview. It starts as the site's and follows the site's switch; a switch inside the
 * phone changes only the phone.
 */
export function OwnTheme({ children }: { children: ReactNode }) {
  const { mode, fonts } = useTheme()
  return (
    <ThemeProvider mode={mode} fonts={fonts}>
      <FollowSite mode={mode}>{children}</FollowSite>
    </ThemeProvider>
  )
}

/** The navigation bar of an app screen: an optional back link, the title and one action. */
export function AppBar({ title, back, action }: Pick<ScreenDef, 'title' | 'back' | 'action'>) {
  const { colors } = useTheme()
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 10, gap: 2 }}>
      <View style={{ minHeight: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {back ? (
          <Stack direction="row" align="center" gap={0.5} style={{ marginLeft: -6 }}>
            <ChevronLeft size={20} color={colors.accent} />
            <Text size="sm" style={{ color: colors.accent }}>{back}</Text>
          </Stack>
        ) : <View />}
        {action}
      </View>
      <Text size="2xl" weight="semibold" accessibilityRole="header">{title}</Text>
    </View>
  )
}

const TABS: { label: NonNullable<ScreenDef['tab']>; icon: (p: LucideProps) => ReactNode }[] = [
  { label: 'Home', icon: (p) => <House {...p} /> },
  { label: 'Entries', icon: (p) => <FileText {...p} /> },
  { label: 'Team', icon: (p) => <Users {...p} /> },
  { label: 'Settings', icon: (p) => <Settings {...p} /> },
]

function TabBar({ tab }: { tab: NonNullable<ScreenDef['tab']> }) {
  const { colors } = useTheme()
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.lineSoft, backgroundColor: colors.surface }}>
      {TABS.map(({ label, icon }) => {
        const on = label === tab
        return (
          <View key={label} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
            {icon({ size: 18, color: on ? colors.accent : colors.subtle, strokeWidth: on ? 2.25 : 1.75 })}
            <Text style={{ fontSize: 10, lineHeight: 12, color: on ? colors.accent : colors.subtle }} weight={on ? 'semibold' : 'medium'}>{label}</Text>
          </View>
        )
      })}
    </View>
  )
}

function HomeIndicator({ background }: { background: string }) {
  const { colors } = useTheme()
  return (
    <View style={{ height: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: background }}>
      <View style={{ width: 96, height: 4, borderRadius: 2, backgroundColor: alpha(colors.ink, 0.85) }} />
    </View>
  )
}

/**
 * An app screen for a doc preview. On a tablet or desktop window it stands in a phone: status bar, navigation bar,
 * scrolling content, an optional pinned footer and tab bar, and the home indicator. Its dialogs, sheets and toasts open
 * inside the phone. On a phone-sized window the same screen fills the width of the page, without a frame, and its
 * dialogs and sheets open over the window as they would in the app.
 */
export function DevicePreview({ screen, children }: { screen: ScreenDef; children: ReactNode }) {
  if (screen.ownTheme) return <OwnTheme><DevicePreview screen={{ ...screen, ownTheme: false }}>{children}</DevicePreview></OwnTheme>
  return <DeviceScreen screen={screen}>{children}</DeviceScreen>
}

function DeviceScreen({ screen, children }: { screen: ScreenDef; children: ReactNode }) {
  const { colors } = useTheme()
  const framed = useDeviceFrame()
  const toaster = `device-${useId()}`
  const bg = screen.background === 'surface' ? colors.surface : colors.canvas
  const body = (
    <>
      <AppBar title={screen.title} back={screen.back} action={screen.action} />
      {screen.fill ? (
        <View style={framed ? { flex: 1 } : { height: screen.height ?? 420 }}>{children}</View>
      ) : (
        <ScrollView style={{ flex: framed ? 1 : undefined }} showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 20 }}>
          {children}
        </ScrollView>
      )}
      {screen.footer !== undefined && (
        <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: screen.tab || !framed ? 10 : 4, backgroundColor: bg }}>{screen.footer}</View>
      )}
      {screen.tab && <TabBar tab={screen.tab} />}
    </>
  )
  if (!framed) {
    return (
      <View style={{ borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, backgroundColor: bg, paddingTop: 12 }}>
        {body}
      </View>
    )
  }
  return (
    <DeviceContext.Provider value={{ presentation: 'inline', toast: { toaster } }}>
      <PhoneFrame width={DEVICE_WIDTH} height={(screen.height ?? 420) + 44} label={`${screen.title} screen`} background={bg}>
        <OverlayHost style={{ flex: 1 }}>
          <View style={{ flex: 1 }}>{body}</View>
          <HomeIndicator background={screen.tab ? colors.surface : bg} />
          <Toaster id={toaster} offset={4} inset={10} />
        </OverlayHost>
      </PhoneFrame>
    </DeviceContext.Provider>
  )
}

