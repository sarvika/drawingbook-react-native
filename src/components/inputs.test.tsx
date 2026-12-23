import { useState } from 'react'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { renderWithTheme } from '../test/render'
import { Autocomplete } from './Autocomplete'
import { Chip } from './Chip'
import { filterByText, foldText, matchRange } from './filter'
import { MultiSelect, Select, summarizeLabels } from './Select'
import { RangeSlider, Slider, fraction, snapValue, valueAt } from './Slider'

const CITIES = ['Jaipur', 'Pune', 'Delhi', 'Mumbai', 'Chennai', 'Kolkata', 'Indore', 'Surat', 'Bhopal', 'Zürich', 'São Paulo', 'New Delhi']
const OPTIONS = CITIES.map((c) => ({ value: c.toLowerCase(), label: c }))

describe('filterByText', () => {
  it('ignores case and accents', () => {
    expect(foldText('São Paulo')).toBe('sao paulo')
    expect(filterByText(CITIES, 'zur', (c) => c)).toEqual(['Zürich'])
    expect(filterByText(CITIES, 'SAO', (c) => c)).toEqual(['São Paulo'])
  })

  it('puts starts-with first, then word starts, then the rest', () => {
    expect(filterByText(['Old Delhi', 'Badelhi', 'Delhi', 'New Delhi'], 'delhi', (c) => c)).toEqual(['Delhi', 'Old Delhi', 'New Delhi', 'Badelhi'])
  })

  it('returns everything for an empty query, and nothing for no match', () => {
    expect(filterByText(CITIES, '  ', (c) => c)).toHaveLength(CITIES.length)
    expect(filterByText(CITIES, 'xyz', (c) => c)).toEqual([])
  })

  it('finds the matched part in the original text, accents and all', () => {
    expect(matchRange('São Paulo', 'sao')).toEqual([0, 3])
    expect(matchRange('New Delhi', 'del')).toEqual([4, 7])
    // A decomposed accent (two code units) still maps back correctly.
    expect(matchRange('Zu\u0308rich', 'rich')).toEqual([3, 7])
    expect(matchRange('Zu\u0308rich', 'zu')).toEqual([0, 3])
    expect(matchRange('Pune', 'x')).toBeNull()
  })
})

describe('Select', () => {
  it('still chooses one, with accent-insensitive search', async () => {
    function City() {
      const [v, setV] = useState<string | null>(null)
      return <Select label="City" options={OPTIONS} value={v} onChange={setV} />
    }
    await renderWithTheme(<City />)
    await fireEvent.press(screen.getByRole('button', { name: 'City: Choose' }))
    await fireEvent.changeText(screen.getByLabelText('Search City'), 'zur')
    await fireEvent.press(screen.getByRole('radio', { name: 'Zürich' }))
    expect(screen.getByRole('button', { name: 'City: Zürich' })).toBeTruthy()
  })
})

describe('MultiSelect', () => {
  function Teams({ max, onChange }: { max?: number; onChange?: (v: string[]) => void }) {
    const [v, setV] = useState<string[]>(['pune'])
    return <MultiSelect label="Cities" options={OPTIONS} value={v} max={max} onChange={(next) => { setV(next); onChange?.(next) }} />
  }

  it('summarizes the chosen labels', () => {
    expect(summarizeLabels([])).toBeNull()
    expect(summarizeLabels(['A', 'B'])).toBe('A, B')
    expect(summarizeLabels(['A', 'B', 'C', 'D'])).toBe('A, B +2')
  })

  it('toggles options, keeps the order chosen, and shows chips', async () => {
    const onChange = jest.fn()
    await renderWithTheme(<Teams onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Cities: Pune' })).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Cities: Pune' }))
    expect(screen.getByRole('checkbox', { name: 'Pune', checked: true })).toBeTruthy()
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Delhi' }))
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Jaipur' }))
    expect(onChange).toHaveBeenLastCalledWith(['pune', 'delhi', 'jaipur'])
    expect(screen.getByText('3 chosen')).toBeTruthy()
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Pune' }))
    expect(onChange).toHaveBeenLastCalledWith(['delhi', 'jaipur'])
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByRole('button', { name: 'Cities: Delhi, Jaipur' })).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Delhi' }))
    expect(onChange).toHaveBeenLastCalledWith(['jaipur'])
  })

  it('turns the other options off at the limit, and clears', async () => {
    const onChange = jest.fn()
    await renderWithTheme(<Teams max={2} onChange={onChange} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Cities: Pune' }))
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Delhi' }))
    expect(screen.getByText('2 of 2 chosen')).toBeTruthy()
    expect(screen.getByRole('checkbox', { name: 'Surat' })).toBeDisabled()
    await fireEvent.press(screen.getByRole('button', { name: 'Clear' }))
    expect(onChange).toHaveBeenLastCalledWith([])
    expect(screen.getByRole('checkbox', { name: 'Surat' })).not.toBeDisabled()
  })
})

describe('Chip', () => {
  it('toggles as a checkbox when it has a selected state, and removes with its own button', async () => {
    const onPress = jest.fn()
    const onRemove = jest.fn()
    await renderWithTheme(<Chip selected onPress={onPress} onRemove={onRemove}>Paid</Chip>)
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Paid', checked: true }))
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Paid' }))
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onRemove).toHaveBeenCalledTimes(1)
  })

  it('is a plain button without a selected state, and inert when disabled', async () => {
    const onPress = jest.fn()
    await renderWithTheme(<Chip onPress={onPress} disabled>More filters</Chip>)
    expect(screen.getByRole('button', { name: 'More filters' })).toBeDisabled()
    await fireEvent.press(screen.getByRole('button', { name: 'More filters' }))
    expect(onPress).not.toHaveBeenCalled()
  })
})

describe('Autocomplete', () => {
  function Search({ onSelect, filter, suggestions = CITIES, loading }: { onSelect?: (c: string) => void; filter?: boolean; suggestions?: string[]; loading?: boolean }) {
    const [text, setText] = useState('')
    return (
      <Autocomplete
        label="City" value={text} onChangeText={setText} suggestions={suggestions} filter={filter} loading={loading}
        onSelect={(c) => { setText(c); onSelect?.(c) }}
      />
    )
  }
  const field = () => screen.getByLabelText('City')

  it('suggests matches as you type and chooses one', async () => {
    const onSelect = jest.fn()
    await renderWithTheme(<Search onSelect={onSelect} />)
    await fireEvent(field(), 'focus')
    expect(screen.queryByRole('option', { name: 'Delhi' })).toBeNull()
    await fireEvent.changeText(field(), 'del')
    expect(screen.getByRole('option', { name: 'Delhi' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'New Delhi' })).toBeTruthy()
    expect(screen.queryByRole('option', { name: 'Pune' })).toBeNull()
    await fireEvent.press(screen.getByRole('option', { name: 'New Delhi' }))
    expect(onSelect).toHaveBeenCalledWith('New Delhi')
    // Chosen: the list closes until the text changes again.
    expect(screen.queryByRole('option')).toBeNull()
    expect(field().props.value).toBe('New Delhi')
  })

  it('moves through the list with the arrow keys, chooses with Enter, closes with Escape', async () => {
    const onSelect = jest.fn()
    await renderWithTheme(<Search onSelect={onSelect} />)
    await fireEvent(field(), 'focus')
    await fireEvent.changeText(field(), 'p')
    // Pune starts with p; Jaipur and Bhopal only contain it, São Paulo has a word starting with it.
    await fireEvent(field(), 'keyPress', { nativeEvent: { key: 'ArrowDown' } })
    await fireEvent(field(), 'keyPress', { nativeEvent: { key: 'ArrowDown' } })
    expect(screen.getByRole('option', { name: 'São Paulo' })).toBeSelected()
    await fireEvent(field(), 'submitEditing')
    expect(onSelect).toHaveBeenCalledWith('São Paulo')

    await fireEvent.changeText(field(), 'ko')
    expect(screen.getByRole('option', { name: 'Kolkata' })).toBeTruthy()
    await fireEvent(field(), 'keyPress', { nativeEvent: { key: 'Escape' } })
    expect(screen.queryByRole('option')).toBeNull()
  })

  it('shows "No matches", and passes server results through with filter off', async () => {
    const { rerender } = await renderWithTheme(<Search />)
    await fireEvent(field(), 'focus')
    await fireEvent.changeText(field(), 'zzz')
    expect(screen.getByText('No matches')).toBeTruthy()
    await rerender(<Search filter={false} suggestions={['Anything the server sent']} />)
    await fireEvent(field(), 'focus')
    await fireEvent.changeText(field(), 'zzz')
    expect(screen.getByRole('option', { name: 'Anything the server sent' })).toBeTruthy()
  })

  it('shows a spinner while loading and closes a moment after the field loses focus', async () => {
    jest.useFakeTimers()
    try {
      await renderWithTheme(<Search loading />)
      await fireEvent(field(), 'focus')
      await fireEvent.changeText(field(), 'pu')
      expect(screen.getByLabelText('Loading suggestions')).toBeTruthy()
      await fireEvent(field(), 'blur')
      expect(screen.getByRole('option', { name: 'Pune' })).toBeTruthy()
      await act(() => jest.advanceTimersByTime(250))
      expect(screen.queryByRole('option', { name: 'Pune' })).toBeNull()
    } finally {
      jest.useRealTimers()
    }
  })
})

describe('Slider maths', () => {
  it('snaps to steps within the range, without floating-point noise', () => {
    expect(snapValue(47, 0, 100, 5)).toBe(45)
    expect(snapValue(48, 0, 100, 5)).toBe(50)
    expect(snapValue(-3, 0, 100, 5)).toBe(0)
    expect(snapValue(0.30000000000000004, 0, 1, 0.1)).toBe(0.3)
    expect(snapValue(99, 0, 100, 7)).toBe(98)
    expect(snapValue(12, 10, 20, 4)).toBe(14)
  })

  it('maps positions to values and back', () => {
    expect(valueAt(150, 300, 0, 100, 1)).toBe(50)
    expect(valueAt(-20, 300, 0, 100, 1)).toBe(0)
    expect(valueAt(400, 300, 0, 100, 1)).toBe(100)
    expect(valueAt(10, 0, 0, 100, 1)).toBe(0)
    expect(fraction(25, 0, 100)).toBe(0.25)
    expect(fraction(5, 5, 5)).toBe(0)
  })
})

describe('Slider', () => {
  const layout = (el: ReturnType<typeof screen.getByTestId>) => fireEvent(el, 'layout', { nativeEvent: { layout: { width: 200, height: 44, x: 0, y: 0 } } })
  // A touch that started at `from` and is now at `x`, as RN's responder system reports it.
  const touch = (from: number, x: number, t: number) => ({
    nativeEvent: { locationX: x, locationY: 22, pageX: x, pageY: 22, touches: [], changedTouches: [], identifier: 0, target: 1, timestamp: t },
    touchHistory: {
      mostRecentTimeStamp: t, numberActiveTouches: 1, indexOfSingleActiveTouch: 0,
      touchBank: [{ touchActive: true, startPageX: from, startPageY: 22, startTimeStamp: 0, currentPageX: x, currentPageY: 22, currentTimeStamp: t, previousPageX: from, previousPageY: 22, previousTimeStamp: 0 }],
    },
  })

  it('is adjustable for screen readers, with steps and a spoken value', async () => {
    const onChange = jest.fn()
    const onChangeEnd = jest.fn()
    function Volume() {
      const [v, setV] = useState(40)
      return <Slider label="Volume" value={v} step={10} onChange={(n) => { setV(n); onChange(n) }} onChangeEnd={onChangeEnd} formatValue={(n) => `${n}%`} />
    }
    await renderWithTheme(<Volume />)
    const thumb = screen.getByLabelText('Volume')
    expect(thumb.props.accessibilityRole).toBe('adjustable')
    expect(thumb.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 40, text: '40%' })
    await fireEvent(thumb, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } })
    expect(onChange).toHaveBeenLastCalledWith(50)
    expect(screen.getByLabelText('Volume').props.accessibilityValue.text).toBe('50%')
    await fireEvent(screen.getByLabelText('Volume'), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } })
    await fireEvent(screen.getByLabelText('Volume'), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } })
    expect(onChange).toHaveBeenLastCalledWith(30)
    expect(onChangeEnd).toHaveBeenCalledTimes(3)
  })

  it('does not go past its ends, and does nothing when disabled', async () => {
    const onChange = jest.fn()
    const { rerender } = await renderWithTheme(<Slider label="Volume" value={100} onChange={onChange} />)
    await fireEvent(screen.getByLabelText('Volume'), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } })
    expect(onChange).not.toHaveBeenCalled()
    await rerender(<Slider label="Volume" value={50} onChange={onChange} disabled />)
    await fireEvent(screen.getByLabelText('Volume'), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('follows a drag along the track', async () => {
    const onChange = jest.fn()
    await renderWithTheme(<Slider testID="s" label="Volume" value={0} step={5} onChange={onChange} />)
    const track = screen.getByTestId('s')
    await layout(track)
    await act(() => {
      track.props.onResponderGrant(touch(50, 50, 1))
      track.props.onResponderMove(touch(50, 110, 2))
      track.props.onResponderRelease(touch(50, 110, 3))
    })
    // A press at 50 of 200 jumps to 25; dragging 60 further moves it to 55.
    expect(onChange).toHaveBeenNthCalledWith(1, 25)
    expect(onChange).toHaveBeenNthCalledWith(2, 55)
  })
})

describe('RangeSlider', () => {
  function Price({ onChange }: { onChange: (v: [number, number]) => void }) {
    const [v, setV] = useState<[number, number]>([20, 60])
    return <RangeSlider label="price" value={v} minGap={10} step={10} onChange={(n) => { setV(n); onChange(n) }} />
  }

  it('gives each end its own adjustable thumb, and keeps them apart', async () => {
    const onChange = jest.fn()
    await renderWithTheme(<Price onChange={onChange} />)
    const low = screen.getByLabelText('Minimum price')
    const high = screen.getByLabelText('Maximum price')
    expect(low.props.accessibilityValue).toMatchObject({ min: 0, max: 50, now: 20 })
    expect(high.props.accessibilityValue).toMatchObject({ min: 30, max: 100, now: 60 })
    for (let i = 0; i < 5; i++) await fireEvent(screen.getByLabelText('Minimum price'), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } })
    // 20 → 30 → 40 → 50, then held 10 below the high end.
    expect(onChange).toHaveBeenLastCalledWith([50, 60])
    expect(onChange).toHaveBeenCalledTimes(3)
    await fireEvent(screen.getByLabelText('Maximum price'), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } })
    expect(onChange).toHaveBeenCalledTimes(3)
  })
})
