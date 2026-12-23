import { useState } from 'react'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { Keyboard, Text as NativeText, View, type KeyboardEvent } from 'react-native'
import { renderWithTheme } from '../test/render'
import { ThemeProvider } from '../theme/ThemeProvider'
import { lightColors } from '../theme/tokens.generated'
import { Button } from './Button'
import { Field, Input } from './Field'
import { FormSection, InsetsProvider, Screen, ThemedRefresh, keyboardOverlap, useKeyboard } from './Layout'
import { List, ListFooter, ListGroup, ListItem, SectionedList } from './List'

const flat = (el: { props: { style?: unknown } }) => Object.assign({}, ...[el.props.style].flat(Infinity).filter(Boolean))

type Json = { type: string; props: Record<string, unknown>; children: (Json | string)[] | null }
/** Every rendered node, depth first. */
function nodes(json: Json | Json[] | null): Json[] {
  if (!json) return []
  const list = Array.isArray(json) ? json : [json]
  return list.flatMap((n) => [n, ...nodes((n.children ?? []).filter((c): c is Json => typeof c !== 'string'))])
}

/** Captures the keyboard listeners components add, so a test can show and hide the keyboard. */
function fakeKeyboard() {
  const handlers: Record<string, ((e?: KeyboardEvent) => void)[]> = {}
  const spy = jest.spyOn(Keyboard, 'addListener').mockImplementation(((name: string, fn: (e?: KeyboardEvent) => void) => {
    ;(handlers[name] ??= []).push(fn)
    return { remove: () => { handlers[name] = (handlers[name] ?? []).filter((f) => f !== fn) } }
  }) as never)
  const emit = (name: string, e?: Partial<KeyboardEvent>) => act(() => (handlers[name] ?? []).forEach((f) => f(e as KeyboardEvent)))
  return { spy, emit, handlers }
}

const keyboardEvent = (height: number, screenY: number) => ({ duration: 250, endCoordinates: { height, screenY, screenX: 0, width: 390 } })

afterEach(() => jest.restoreAllMocks())

describe('keyboard', () => {
  it('measures the covered part of a box', () => {
    expect(keyboardOverlap(800, null)).toBe(0)
    expect(keyboardOverlap(800, 500)).toBe(300)
    // Android shrank the window: the box ends above the keyboard.
    expect(keyboardOverlap(480, 500)).toBe(0)
  })

  it('useKeyboard follows the keyboard (iOS events)', async () => {
    const kb = fakeKeyboard()
    const Probe = () => {
      const k = useKeyboard()
      return <NativeText>{k.shown ? `shown ${k.height} at ${k.top}` : 'hidden'}</NativeText>
    }
    await renderWithTheme(<Probe />)
    expect(screen.getByText('hidden')).toBeTruthy()
    await kb.emit('keyboardWillChangeFrame', keyboardEvent(300, 544))
    expect(screen.getByText('shown 300 at 544')).toBeTruthy()
    await kb.emit('keyboardWillHide', keyboardEvent(0, 844))
    expect(screen.getByText('hidden')).toBeTruthy()
  })

  it('a frame change off screen counts as hidden', async () => {
    const kb = fakeKeyboard()
    const Probe = () => <NativeText>{useKeyboard().shown ? 'shown' : 'hidden'}</NativeText>
    await renderWithTheme(<Probe />)
    await kb.emit('keyboardWillChangeFrame', keyboardEvent(300, 544))
    await kb.emit('keyboardWillChangeFrame', keyboardEvent(0, 844))
    expect(screen.getByText('hidden')).toBeTruthy()
  })

  it('removes its listeners when unmounted', async () => {
    const kb = fakeKeyboard()
    const Probe = () => <NativeText>{String(useKeyboard().shown)}</NativeText>
    const r = await renderWithTheme(<Probe />)
    expect(kb.handlers.keyboardWillHide?.length).toBe(1)
    await r.unmount()
    expect(kb.handlers.keyboardWillHide?.length).toBe(0)
  })
})

describe('Screen', () => {
  it('keeps clear of the insets on the chosen edges', async () => {
    await renderWithTheme(
      <InsetsProvider insets={{ top: 47, right: 0, bottom: 34, left: 0 }}>
        <Screen testID="s" edges={['bottom']}><NativeText>Body</NativeText></Screen>
      </InsetsProvider>,
    )
    expect(flat(screen.getByTestId('s')).paddingTop).toBe(0)
    expect(flat(screen.getByTestId('s')).backgroundColor).toBe(lightColors.canvas)
    expect(screen.getByText('Body')).toBeTruthy()
  })

  it('puts the footer under the content, with the bottom inset until the keyboard shows', async () => {
    const kb = fakeKeyboard()
    await renderWithTheme(
      <InsetsProvider insets={{ top: 0, right: 0, bottom: 34, left: 0 }}>
        <Screen footer={<View testID="footer"><Button>Save</Button></View>}><NativeText>Body</NativeText></Screen>
      </InsetsProvider>,
    )
    const band = () => flat(screen.getByTestId('footer').parent as never)
    expect(band().paddingBottom).toBe(12 + 34)
    await kb.emit('keyboardWillChangeFrame', keyboardEvent(300, 544))
    expect(band().paddingBottom).toBe(12)
  })

  it('pulls to refresh when scrolling', async () => {
    const onRefresh = jest.fn()
    const r = await renderWithTheme(<Screen scroll refreshing={false} onRefresh={onRefresh}><NativeText>Body</NativeText></Screen>)
    const scroller = nodes(r.toJSON() as Json).find((n) => n.props.refreshControl)
    const control = scroller?.props.refreshControl as { type: unknown; props: { refreshing: boolean; onRefresh: () => void } }
    expect(control.type).toBe(ThemedRefresh)
    expect(control.props.refreshing).toBe(false)
    control.props.onRefresh()
    expect(onRefresh).toHaveBeenCalled()
  })

  it('FormSection gives a heading and the fields', async () => {
    await renderWithTheme(
      <Screen scroll>
        <FormSection title="Profile" description="Shown to your team" footer="You can change it later.">
          <Field label="Name"><Input value="" onChangeText={() => {}} /></Field>
        </FormSection>
      </Screen>,
    )
    expect(screen.getByRole('header', { name: 'Profile' })).toBeTruthy()
    expect(screen.getByText('Shown to your team')).toBeTruthy()
    expect(screen.getByText('You can change it later.')).toBeTruthy()
  })
})

describe('ListItem and ListGroup', () => {
  it('is a button with its title and subtitle as the label', async () => {
    const onPress = jest.fn()
    await renderWithTheme(<ListItem title="Notifications" subtitle="Push and email" value="On" chevron onPress={onPress} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Notifications, Push and email' }))
    expect(onPress).toHaveBeenCalled()
    expect(screen.getByText('On')).toBeTruthy()
  })

  it('reports disabled and selected', async () => {
    const onPress = jest.fn()
    await renderWithTheme(<ListItem title="Weekly" selected disabled onPress={onPress} />)
    const row = screen.getByRole('button', { name: 'Weekly' })
    expect(row.props.accessibilityState).toEqual({ disabled: true, selected: true })
    await fireEvent.press(row)
    expect(onPress).not.toHaveBeenCalled()
  })

  it('puts a hairline between rows only', async () => {
    const r = await renderWithTheme(
      <ListGroup header="Account" footer="Signed in as Ana.">
        <ListItem title="Email" />
        {false}
        <ListItem title="Password" />
        <ListItem title="Sign out" tone="danger" />
      </ListGroup>,
    )
    const hairlines = nodes(r.toJSON() as Json).filter((v) => {
      const s = flat(v as never)
      return s.height === 1 && s.backgroundColor === lightColors.lineSoft
    })
    expect(hairlines).toHaveLength(2)
    expect(screen.getByRole('header', { name: 'Account' })).toBeTruthy()
    expect(screen.getByText('Signed in as Ana.')).toBeTruthy()
  })
})

const PEOPLE = ['Ana', 'Ben', 'Cy'].map((name) => ({ id: name, name }))

describe('List', () => {
  it('renders the rows', async () => {
    await renderWithTheme(<List data={PEOPLE} keyExtractor={(p) => p.id} renderItem={({ item }) => <ListItem title={item.name} />} />)
    expect(screen.getByText('Ana')).toBeTruthy()
    expect(screen.getByText('Cy')).toBeTruthy()
  })

  it('shows skeleton rows while the first page loads, then the empty state', async () => {
    const r = await renderWithTheme(<List data={[]} loading renderItem={() => null} empty={<NativeText>No people</NativeText>} />)
    expect(screen.getByLabelText('Loading')).toBeTruthy()
    expect(screen.queryByText('No people')).toBeNull()
    await r.rerender(<List data={[]} renderItem={() => null} empty={<NativeText>No people</NativeText>} />)
    expect(screen.getByText('No people')).toBeTruthy()
  })

  it('shows an error with Retry in place of an empty list', async () => {
    const onRetry = jest.fn()
    await renderWithTheme(<List data={[]} renderItem={() => null} error="Could not load people" onRetry={onRetry} />)
    expect(screen.getByText('Could not load people')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalled()
  })

  it('asks for the next page once, at the end of the list', async () => {
    const onLoadMore = jest.fn()
    const onEndReached = jest.fn()
    await renderWithTheme(
      <List testID="list" data={PEOPLE} renderItem={({ item }) => <ListItem title={item.name} />} onLoadMore={onLoadMore} onEndReached={onEndReached} />,
    )
    const list = screen.getByTestId('list')
    await act(() => list.props.onEndReached({ distanceFromEnd: 0 }))
    await act(() => list.props.onEndReached({ distanceFromEnd: 0 }))
    expect(onLoadMore).toHaveBeenCalledTimes(1)
    expect(onEndReached).toHaveBeenCalledTimes(2)
  })

  it('pages: asks again once the page arrived; not when there is no more or it is loading', async () => {
    function Paged({ hasMore = true, loadingMore = false }: { hasMore?: boolean; loadingMore?: boolean }) {
      const [items, setItems] = useState(PEOPLE)
      return (
        <List testID="list" data={items} hasMore={hasMore} loadingMore={loadingMore} renderItem={({ item }) => <ListItem title={item.name} />}
          onLoadMore={() => setItems((all) => [...all, { id: `p${all.length}`, name: `Person ${all.length}` }])} />
      )
    }
    const r = await renderWithTheme(<Paged />)
    await act(() => screen.getByTestId('list').props.onEndReached({ distanceFromEnd: 0 }))
    expect(screen.getByText('Person 3')).toBeTruthy()
    await act(() => screen.getByTestId('list').props.onEndReached({ distanceFromEnd: 0 }))
    expect(screen.getByText('Person 4')).toBeTruthy()
    await r.rerender(<ThemeProvider mode="light"><Paged hasMore={false} /></ThemeProvider>)
    expect(screen.getByText('Person 4')).toBeTruthy() // same list, not a new one
    await act(() => screen.getByTestId('list').props.onEndReached({ distanceFromEnd: 0 }))
    expect(screen.queryByText('Person 5')).toBeNull()
    await r.rerender(<ThemeProvider mode="light"><Paged loadingMore /></ThemeProvider>)
    await act(() => screen.getByTestId('list').props.onEndReached({ distanceFromEnd: 0 }))
    expect(screen.queryByText('Person 5')).toBeNull()
  })

  it('the footer: spinner, error with Retry, Load more, the end', async () => {
    const onRetry = jest.fn()
    const onLoadMore = jest.fn()
    const r = await renderWithTheme(<ListFooter loadingMore />)
    expect(screen.getByLabelText('Loading more')).toBeTruthy()
    await r.rerender(<ListFooter error="Network error" onRetry={onRetry} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalled()
    await r.rerender(<ListFooter loadMore="button" onLoadMore={onLoadMore} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Load more' }))
    expect(onLoadMore).toHaveBeenCalled()
    await r.rerender(<ListFooter hasMore={false} endText="That's everyone" />)
    expect(screen.getByText("That's everyone")).toBeTruthy()
  })

  it('pull to refresh uses the theme', async () => {
    const onRefresh = jest.fn()
    await renderWithTheme(<List testID="list" data={PEOPLE} renderItem={({ item }) => <ListItem title={item.name} />} refreshing onRefresh={onRefresh} />)
    const control = screen.getByTestId('list').props.refreshControl
    expect(control.props.refreshing).toBe(true)
    control.props.onRefresh()
    expect(onRefresh).toHaveBeenCalled()
  })

  it('inset rows get the card corners on the first and last row', async () => {
    await renderWithTheme(<List variant="inset" data={PEOPLE} renderItem={({ item }) => <ListItem title={item.name} testID={item.id} />} />)
    const card = (id: string) => flat(screen.getByTestId(id).parent as never)
    expect(card('Ana').borderTopLeftRadius).toBeGreaterThan(0)
    expect(card('Ben').borderTopLeftRadius).toBe(0)
    expect(card('Cy').borderBottomLeftRadius).toBeGreaterThan(0)
  })
})

describe('SectionedList', () => {
  it('shows a header over each section', async () => {
    await renderWithTheme(
      <SectionedList
        sections={[{ title: 'Today', data: ['Standup'] }, { title: 'Tomorrow', data: ['Review', 'Retro'] }]}
        keyExtractor={(item) => item}
        renderItem={({ item }) => <ListItem title={item} />}
      />,
    )
    expect(screen.getByRole('header', { name: 'Today' })).toBeTruthy()
    expect(screen.getByRole('header', { name: 'Tomorrow' })).toBeTruthy()
    expect(screen.getByText('Retro')).toBeTruthy()
  })

  it('shows the empty state when every section is empty', async () => {
    await renderWithTheme(<SectionedList sections={[{ title: 'Today', data: [] }]} renderItem={() => null} empty={<NativeText>Nothing planned</NativeText>} />)
    expect(screen.getByText('Nothing planned')).toBeTruthy()
  })
})
