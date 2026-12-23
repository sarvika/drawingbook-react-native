import { useEffect, useId, useState, useSyncExternalStore } from 'react'
import { View } from 'react-native'
import { useTheme } from '../theme/ThemeProvider'
import { Button } from './Button'
import { AlertGlyph } from './glyphs'
import { Modal } from './Overlay'
import type { OverlayPresentation } from './OverlayHost'
import { Stack } from './Stack'
import { Text } from './Text'

/** What a confirmation asks. The same fields as on the web. */
export interface ConfirmOptions {
  title: string
  message: string
  /** The confirming button, such as "Delete" or "Stop sync". */
  confirmLabel: string
  /** `danger` (default) for removing or stopping something: a red button and a warning mark. */
  tone?: 'danger' | 'default'
  /** The other button. Default "Cancel". */
  cancelLabel?: string
}

interface Ask extends ConfirmOptions {
  id: number
  resolve: (ok: boolean) => void
}

/*
 * A small store outside React, as toast has: confirmDialog() can be called from anywhere, such as an event handler or
 * a hook, and the mounted ConfirmHost shows the questions one at a time, in order.
 */
let queue: Ask[] = []
let nextId = 1
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const getQueue = () => queue

/** The hosts that are mounted, newest last. Only the newest shows the dialog, so a host in a preview takes over. */
let hosts: string[] = []
const hostListeners = new Set<() => void>()
const getHosts = () => hosts
const subscribeHosts = (l: () => void) => {
  hostListeners.add(l)
  return () => hostListeners.delete(l)
}

/**
 * Opens the confirmation dialog and resolves to true when the person confirms, false when they cancel. Needs a
 * ConfirmHost mounted once near the root. Without one it resolves to false at once, so nothing destructive runs.
 */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  if (hosts.length === 0) {
    if (typeof console !== 'undefined') console.warn('confirmDialog: no ConfirmHost is mounted, so the answer is no.')
    return Promise.resolve(false)
  }
  return new Promise((resolve) => {
    queue = [...queue, { ...options, id: nextId++, resolve }]
    emit()
  })
}

/** Runs `action` once the person confirms; does nothing when they cancel. */
export function confirmThen(options: ConfirmOptions, action: () => void): void {
  void confirmDialog(options).then((ok) => { if (ok) action() })
}

export interface ConfirmHostProps {
  /** 'modal' (default) over the whole window; 'inline' inside the nearest OverlayHost. */
  presentation?: OverlayPresentation
}

/**
 * Shows the questions confirmDialog asks, one at a time: a title, the message, Cancel and the confirming button. The
 * scrim, the close button and Android's back button cancel. Mount it once, near the root, next to the Toaster.
 */
export function ConfirmHost({ presentation = 'modal' }: ConfirmHostProps) {
  const { colors } = useTheme()
  const id = useId()
  const all = useSyncExternalStore(subscribe, getQueue, getQueue)
  const mounted = useSyncExternalStore(subscribeHosts, getHosts, getHosts)
  useEffect(() => {
    hosts = [...hosts, id]
    hostListeners.forEach((l) => l())
    return () => {
      hosts = hosts.filter((h) => h !== id)
      hostListeners.forEach((l) => l())
      // The last host gone: nothing can answer the open questions, so they are answered no.
      if (hosts.length === 0) {
        queue.forEach((a) => a.resolve(false))
        queue = []
        emit()
      }
    }
  }, [id])
  const active = mounted[mounted.length - 1] === id
  const ask = active ? all[0] : undefined
  // Kept while the dialog fades out, so its text does not vanish first.
  const [shown, setShown] = useState<Ask | undefined>(ask)
  useEffect(() => { if (ask) setShown(ask) }, [ask])
  const answer = (ok: boolean) => {
    if (!ask) return
    queue = queue.filter((a) => a.id !== ask.id)
    emit()
    ask.resolve(ok)
  }
  const q = ask ?? shown
  const danger = (q?.tone ?? 'danger') === 'danger'
  return (
    <Modal
      open={!!ask}
      title={q?.title ?? ''}
      onClose={() => answer(false)}
      presentation={presentation}
      footer={q && (
        <>
          <Button variant="secondary" onPress={() => answer(false)}>{q.cancelLabel ?? 'Cancel'}</Button>
          <Button variant={danger ? 'danger-solid' : 'primary'} onPress={() => answer(true)}>{q.confirmLabel}</Button>
        </>
      )}
    >
      {q && (
        <Stack direction="row" gap={3} align="flex-start">
          {danger && (
            <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.badSoft }}>
              <AlertGlyph color={colors.bad} size={16} />
            </View>
          )}
          <Text tone="muted" style={{ flex: 1, paddingTop: danger ? 6 : 0 }}>{q.message}</Text>
        </Stack>
      )}
    </Modal>
  )
}
