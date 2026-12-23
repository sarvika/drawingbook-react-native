import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { BackHandler, Modal as NativeModal, View, type StyleProp, type ViewStyle } from 'react-native'

/** How a dialog or sheet is shown: over the whole window, or inside the nearest OverlayHost. */
export type OverlayPresentation = 'modal' | 'inline'

interface HostValue {
  width: number
  set: (key: string, node: ReactNode | null) => void
}

const HostContext = createContext<HostValue | null>(null)

export interface OverlayHostProps {
  children?: ReactNode
  style?: StyleProp<ViewStyle>
}

/**
 * An area that dialogs and sheets with `presentation="inline"` open inside, instead of over the whole window:
 * a preview of a phone screen, a tablet's split view or a design tool. They cover only this area, which clips them.
 */
export function OverlayHost({ children, style }: OverlayHostProps) {
  const [layers, setLayers] = useState<Record<string, ReactNode>>({})
  const [width, setWidth] = useState(0)
  const set = useCallback((key: string, node: ReactNode | null) => {
    setLayers((all) => {
      if (node === null) {
        if (!(key in all)) return all
        const { [key]: _gone, ...rest } = all
        return rest
      }
      return { ...all, [key]: node }
    })
  }, [])
  const value = useMemo(() => ({ width, set }), [width, set])
  return (
    <HostContext.Provider value={value}>
      <View style={[{ overflow: 'hidden' }, style]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {children}
        {Object.entries(layers).map(([key, node]) => (
          <View key={key} pointerEvents="box-none" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}>{node}</View>
        ))}
      </View>
    </HostContext.Provider>
  )
}

/** The width of the OverlayHost an inline overlay opens in; null when it opens over the window. */
export function useOverlayWidth(presentation: OverlayPresentation): number | null {
  const host = useContext(HostContext)
  return presentation === 'inline' && host ? host.width : null
}

function Inline({ host, visible, onRequestClose, children }: { host: HostValue; visible: boolean; onRequestClose: () => void; children: ReactNode }) {
  const key = useId()
  useLayoutEffect(() => {
    host.set(key, visible ? children : null)
  })
  useEffect(() => () => host.set(key, null), [host, key])
  useEffect(() => {
    if (!visible) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { onRequestClose(); return true })
    return () => sub.remove()
  }, [visible, onRequestClose])
  return null
}

/**
 * Where an overlay's content goes: React Native's Modal over the whole window, or the nearest OverlayHost for
 * `presentation="inline"`. Without an OverlayHost above it, inline falls back to the window.
 */
export function OverlayLayer({ presentation, visible, onRequestClose, animationType = 'none', children }: {
  presentation: OverlayPresentation
  visible: boolean
  onRequestClose: () => void
  animationType?: 'none' | 'fade'
  children: ReactNode
}) {
  const host = useContext(HostContext)
  if (presentation === 'inline' && host) return <Inline host={host} visible={visible} onRequestClose={onRequestClose}>{children}</Inline>
  return (
    <NativeModal visible={visible} transparent animationType={animationType} onRequestClose={onRequestClose} statusBarTranslucent>
      {children}
    </NativeModal>
  )
}
