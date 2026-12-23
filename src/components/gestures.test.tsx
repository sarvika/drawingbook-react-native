import { createRef, type ComponentRef, type ReactNode } from 'react'
import { AccessibilityInfo, Text as RNText, View } from 'react-native'
import { act, fireEvent, renderHook, screen } from '@testing-library/react-native'
import { renderWithTheme } from '../test/render'
import { Swiper, nextPage, pageAt } from './Swiper'
import { ListItem } from './List'
import { RowActionsContext, rowActionProps } from './rowActions'
import { calmTransitions, screenTransitions, useScreenTransitions } from '../theme/transitions'

// The optional native packages are not installed here: stand-ins with the same props.
const mockSwipeable = { close: jest.fn(), openLeft: jest.fn(), openRight: jest.fn(), reset: jest.fn() }
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const { forwardRef, useImperativeHandle } = require('react')
  const { View } = require('react-native')
  return {
    __esModule: true,
    default: forwardRef((p: Record<string, unknown> & { children: ReactNode }, ref: unknown) => {
      useImperativeHandle(ref, () => mockSwipeable)
      const left = (p.renderLeftActions as undefined | (() => ReactNode))?.()
      const right = (p.renderRightActions as undefined | (() => ReactNode))?.()
      return <View testID={p.testID as string}><View testID="left">{left}</View>{p.children}<View testID="right">{right}</View></View>
    }),
  }
}, { virtual: true })
jest.mock('expo-blur', () => {
  const { View } = require('react-native')
  return { BlurView: (p: object) => <View {...p} />, BlurTargetView: (p: object) => <View {...p} /> }
}, { virtual: true })

/* eslint-disable @typescript-eslint/no-require-imports */
const { SwipeRow } = require('../gestures') as typeof import('../gestures')
const { BlurSurface } = require('../blur') as typeof import('../blur')

const layout = (width: number) => ({ nativeEvent: { layout: { width, height: 200, x: 0, y: 0 } } })
const scroll = (x: number) => ({ nativeEvent: { contentOffset: { x, y: 0 }, contentSize: { width: 900, height: 200 }, layoutMeasurement: { width: 300, height: 200 } } })

describe('Swiper maths', () => {
  it('rests on the nearest page, within the pages', () => {
    expect(pageAt(0, 300, 3)).toBe(0)
    expect(pageAt(149, 300, 3)).toBe(0)
    expect(pageAt(151, 300, 3)).toBe(1)
    expect(pageAt(900, 300, 3)).toBe(2)
    expect(pageAt(-40, 300, 3)).toBe(0)
    expect(pageAt(100, 0, 3)).toBe(0)
  })
  it('autoplays forward and loops or stops', () => {
    expect(nextPage(0, 3, true)).toBe(1)
    expect(nextPage(2, 3, true)).toBe(0)
    expect(nextPage(2, 3, false)).toBeNull()
    expect(nextPage(0, 1, true)).toBeNull()
  })
})

describe('Swiper', () => {
  const pages = ['Lake', 'Dunes', 'Forest']
  const renderPage = (p: string) => <RNText>{p}</RNText>

  async function setup(extra: Partial<Parameters<typeof Swiper<string>>[0]> = {}) {
    const onIndexChange = jest.fn()
    await renderWithTheme(<Swiper items={pages} renderItem={renderPage} label="Photos" onIndexChange={onIndexChange} height={200} testID="sw" {...extra} />)
    // FlatList renders once the width is known.
    await fireEvent(screen.getByTestId('sw').children[0] as never, 'layout', layout(300))
    return onIndexChange
  }

  it('reports the page a swipe rests on, and says where it is', async () => {
    const onIndexChange = await setup()
    const dots = screen.getByRole('adjustable', { name: 'Photos' })
    expect(dots.props.accessibilityValue).toMatchObject({ now: 1, max: 3, text: '1 of 3' })
    await fireEvent.scroll(screen.getByTestId('sw-list'), scroll(310))
    expect(onIndexChange).toHaveBeenCalledWith(1)
    expect(screen.getByRole('adjustable', { name: 'Photos' }).props.accessibilityValue.text).toBe('2 of 3')
    // The same page again is not a change.
    await fireEvent.scroll(screen.getByTestId('sw-list'), scroll(290))
    expect(onIndexChange).toHaveBeenCalledTimes(1)
  })

  it('turns pages from the screen reader, and stops at the ends', async () => {
    const onIndexChange = await setup()
    const dots = () => screen.getByRole('adjustable', { name: 'Photos' })
    await fireEvent(dots(), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } })
    expect(onIndexChange).not.toHaveBeenCalled()
    await fireEvent(dots(), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } })
    await fireEvent(dots(), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } })
    await fireEvent(dots(), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } })
    expect(onIndexChange.mock.calls).toEqual([[1], [2]])
  })

  it('hides pages out of view from screen readers', async () => {
    await setup()
    expect(screen.getByText('Lake')).toBeOnTheScreen()
    expect(screen.queryByText('Dunes')).toBeNull()
    expect(screen.getByText('Dunes', { includeHiddenElements: true })).toBeTruthy()
  })

  it('autoplays, and not while a screen reader is on', async () => {
    jest.useFakeTimers()
    try {
      const onIndexChange = await setup({ autoplay: 3000 })
      await act(async () => { await Promise.resolve() })
      await act(() => jest.advanceTimersByTime(3000))
      expect(onIndexChange).toHaveBeenCalledWith(1)

      jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValueOnce(true)
      const again = await setup({ autoplay: 3000 })
      await act(async () => { await Promise.resolve() })
      await act(() => jest.advanceTimersByTime(9000))
      expect(again).not.toHaveBeenCalled()
    } finally {
      jest.useRealTimers()
    }
  })

  it('shows arrows on request, without a first-page Previous', async () => {
    const onIndexChange = await setup({ arrows: true })
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    await fireEvent.press(screen.getByRole('button', { name: 'Next' }))
    expect(onIndexChange).toHaveBeenCalledWith(1)
  })
})

describe('screen transitions', () => {
  it('has the presets, and calm ones for less motion', async () => {
    expect(screenTransitions.push.animation).toBe('slide_from_right')
    expect(screenTransitions.sheet.presentation).toBe('formSheet')
    expect(calmTransitions.push.animation).toBe('fade')
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValueOnce(true)
    const { result } = await renderHook(() => useScreenTransitions())
    await act(async () => { await Promise.resolve() })
    expect(result.current).toBe(calmTransitions)
  })
})

describe('row actions', () => {
  it('merges with the element\'s own actions', () => {
    const run = jest.fn()
    const own = jest.fn()
    const p = rowActionProps([{ name: 'a', label: 'Archive', run }], { accessibilityActions: [{ name: 'activate' }], onAccessibilityAction: own })
    expect(p.accessibilityActions).toEqual([{ name: 'activate' }, { name: 'a', label: 'Archive' }])
    p.onAccessibilityAction!({ nativeEvent: { actionName: 'a' } } as never)
    p.onAccessibilityAction!({ nativeEvent: { actionName: 'activate' } } as never)
    expect(run).toHaveBeenCalledTimes(1)
    expect(own).toHaveBeenCalledTimes(1)
    expect(rowActionProps([])).toEqual({})
  })

  it('ListItem lists the actions of the row around', async () => {
    const run = jest.fn()
    await renderWithTheme(
      <RowActionsContext.Provider value={[{ name: 'x', label: 'Delete', run }]}>
        <ListItem title="Invoice 12" onPress={() => {}} />
        <ListItem title="Invoice 13" />
      </RowActionsContext.Provider>,
    )
    const pressable = screen.getByRole('button', { name: 'Invoice 12' })
    expect(pressable.props.accessibilityActions).toEqual([{ name: 'x', label: 'Delete' }])
    await fireEvent(pressable, 'accessibilityAction', { nativeEvent: { actionName: 'x' } })
    expect(run).toHaveBeenCalled()
    expect(screen.getByLabelText('Invoice 13').props.accessibilityActions).toHaveLength(1)
  })
})

describe('/gestures SwipeRow', () => {
  it('shows start and end actions, runs them and closes', async () => {
    const archive = jest.fn()
    const remove = jest.fn()
    await renderWithTheme(
      <SwipeRow start={[{ label: 'Archive', onPress: archive }]} end={[{ label: 'Delete', tone: 'danger', onPress: remove }]} testID="row">
        <ListItem title="Invoice 12" onPress={() => {}} />
      </SwipeRow>,
    )
    expect(screen.getByTestId('left')).toHaveTextContent('Archive')
    expect(screen.getByTestId('right')).toHaveTextContent('Delete')
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }))
    expect(remove).toHaveBeenCalled()
    expect(mockSwipeable.close).toHaveBeenCalled()
    // A screen reader gets both in the row's actions.
    const row = screen.getByRole('button', { name: 'Invoice 12' })
    expect(row.props.accessibilityActions.map((a: { label: string }) => a.label)).toEqual(['Archive', 'Delete'])
    await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'swipe-0' } })
    expect(archive).toHaveBeenCalled()
  })
})

describe('/blur BlurSurface', () => {
  it('blurs with the theme tint, and is solid when iOS asks for less transparency', async () => {
    const target = createRef<ComponentRef<typeof View>>()
    await renderWithTheme(<BlurSurface testID="bar" target={target}><RNText>Bar</RNText></BlurSurface>, 'dark')
    expect(screen.getByTestId('bar-blur').props.tint).toBe('dark')
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValueOnce(true)
    await renderWithTheme(<BlurSurface testID="bar2"><RNText>Bar</RNText></BlurSurface>)
    await act(async () => { await Promise.resolve() })
    expect(screen.queryByTestId('bar2-blur')).toBeNull()
    expect(screen.getByTestId('bar2')).toHaveStyle({ backgroundColor: '#FFFFFF' })
  })
})
