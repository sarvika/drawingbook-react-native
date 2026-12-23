import { useState } from 'react'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { Text as NativeText } from 'react-native'
import { renderWithTheme } from '../test/render'
import { useTheme } from '../theme/ThemeProvider'
import { darkColors, lightColors } from '../theme/tokens.generated'
import { Badge } from './Badge'
import { Button, IconButton } from './Button'
import { Checkbox, Switch } from './Choice'
import { Field, Input } from './Field'
import { BottomSheet, Modal } from './Overlay'
import { OverlayHost } from './OverlayHost'
import { Segmented } from './Segmented'
import { Select } from './Select'
import { Card } from './Surface'
import { Heading, Text } from './Text'
import { Toaster, toast } from './Toast'
import { Empty } from './States'
import { NavItem, NavLabel, NavList, NavSection } from './Nav'

const flat = (el: { props: { style?: unknown } }) => Object.assign({}, ...[el.props.style].flat(Infinity).filter(Boolean))

describe('ThemeProvider', () => {
  it('gives the light or dark tokens', async () => {
    const Probe = () => <NativeText>{useTheme().colors.surface}</NativeText>
    await renderWithTheme(<Probe />, 'dark')
    expect(screen.getByText(darkColors.surface)).toBeTruthy()
  })

  it('switches the theme with setMode', async () => {
    const Probe = () => {
      const { scheme, setMode } = useTheme()
      return <Button onPress={() => setMode('dark')}>{scheme}</Button>
    }
    await renderWithTheme(<Probe />)
    await fireEvent.press(screen.getByRole('button', { name: 'light' }))
    expect(screen.getByRole('button', { name: 'dark' })).toBeTruthy()
  })
})

describe('Text', () => {
  it('defaults to 14px ink at the top and inherits inside another Text', async () => {
    await renderWithTheme(<Text>Outer <Text weight="semibold">inner</Text></Text>)
    const outer = flat(screen.getByText(/Outer/))
    expect(outer).toMatchObject({ fontSize: 14, lineHeight: 20, color: lightColors.ink })
    const inner = flat(screen.getByText('inner'))
    expect(inner.fontSize).toBeUndefined()
    expect(inner.color).toBeUndefined()
    expect(inner.fontWeight).toBe('600')
  })

  it('makes a heading a header for screen readers', async () => {
    await renderWithTheme(<Heading level={1}>Invoices</Heading>)
    expect(flat(screen.getByRole('header', { name: 'Invoices' }))).toMatchObject({ fontSize: 24 })
  })
})

describe('Button', () => {
  it('presses, and ignores presses while loading or disabled', async () => {
    const onPress = jest.fn()
    const { rerender } = await renderWithTheme(<Button onPress={onPress}>Save</Button>)
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
    expect(onPress).toHaveBeenCalledTimes(1)

    await rerender(<Button loading onPress={onPress}>Save</Button>)
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('button', { name: 'Save' }).props.accessibilityState).toMatchObject({ busy: true })
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('names an icon button for screen readers', async () => {
    await renderWithTheme(<IconButton label="Close" icon={<NativeText>x</NativeText>} />)
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy()
  })
})

describe('Badge and Card', () => {
  it('shows the badge words and the card title, note and footer', async () => {
    await renderWithTheme(
      <Card title="This month" note="Up to yesterday" footer={<Button>Open</Button>}>
        <Badge tone="green">Paid</Badge>
      </Card>,
    )
    expect(screen.getByRole('header', { name: 'This month' })).toBeTruthy()
    expect(screen.getByText('Up to yesterday')).toBeTruthy()
    expect(screen.getByText('Paid')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Open' })).toBeTruthy()
  })
})

describe('Field and Input', () => {
  it('shows the error in place of the hint and marks the field', async () => {
    await renderWithTheme(
      <Field label="Email" hint="Your work address" error="Enter an email, e.g. name@sarvika.com">
        <Input accessibilityLabel="Email" invalid />
      </Field>,
    )
    expect(screen.getByText('Enter an email, e.g. name@sarvika.com')).toBeTruthy()
    expect(screen.queryByText('Your work address')).toBeNull()
  })

  it('types into the field', async () => {
    const onChangeText = jest.fn()
    await renderWithTheme(<Input accessibilityLabel="Name" onChangeText={onChangeText} />)
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Jay')
    expect(onChangeText).toHaveBeenCalledWith('Jay')
  })
})

describe('Checkbox and Switch', () => {
  function Both() {
    const [a, setA] = useState(false)
    const [b, setB] = useState(true)
    return (
      <>
        <Checkbox label="Urgent" checked={a} onChange={setA} />
        <Switch label="Reminders" checked={b} onChange={setB} />
      </>
    )
  }

  it('toggle from their label', async () => {
    await renderWithTheme(<Both />)
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Urgent' }))
    expect(screen.getByRole('checkbox', { name: 'Urgent' })).toBeChecked()
    await fireEvent.press(screen.getByRole('switch', { name: 'Reminders' }))
    expect(screen.getByRole('switch', { name: 'Reminders' })).not.toBeChecked()
  })
})

describe('Segmented', () => {
  it('chooses an option and skips a disabled one', async () => {
    const onChange = jest.fn()
    await renderWithTheme(
      <Segmented label="Group by" value="day" onChange={onChange} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month', disabled: true }]} />,
    )
    expect(screen.getByRole('radio', { name: 'Day' })).toBeChecked()
    await fireEvent.press(screen.getByRole('radio', { name: 'Week' }))
    expect(onChange).toHaveBeenCalledWith('week')
    await fireEvent.press(screen.getByRole('radio', { name: 'Month' }))
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})

describe('Select', () => {
  const OPTIONS = ['Jaipur', 'Pune', 'Delhi', 'Mumbai', 'Chennai', 'Kolkata', 'Indore', 'Surat', 'Bhopal'].map((c) => ({ value: c.toLowerCase(), label: c }))

  function City() {
    const [v, setV] = useState<string | null>(null)
    return <Select label="City" placeholder="Choose a city" options={OPTIONS} value={v} onChange={setV} />
  }

  it('opens the list, searches it and chooses', async () => {
    await renderWithTheme(<City />)
    await fireEvent.press(screen.getByRole('button', { name: 'City: Choose a city' }))
    await fireEvent.changeText(screen.getByLabelText('Search City'), 'pun')
    expect(screen.queryByRole('radio', { name: 'Jaipur' })).toBeNull()
    await fireEvent.press(screen.getByRole('radio', { name: 'Pune' }))
    expect(screen.getByRole('button', { name: 'City: Pune' })).toBeTruthy()
  })
})

describe('Modal', () => {
  it('closes from the close button, and not from the scrim when it may not be dismissed', async () => {
    const onClose = jest.fn()
    const { rerender } = await renderWithTheme(<Modal open title="Delete invoice?" onClose={onClose}><Text>It cannot be undone.</Text></Modal>)
    expect(screen.getByText('It cannot be undone.')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }))
    await fireEvent.press(screen.getByTestId('scrim', { includeHiddenElements: true }))
    expect(onClose).toHaveBeenCalledTimes(2)

    await rerender(<Modal open title="Delete invoice?" onClose={onClose} dismissable={false} footer={<Button>Delete</Button>} />)
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
    await fireEvent.press(screen.getByTestId('scrim', { includeHiddenElements: true }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('opens inside an OverlayHost with presentation inline, and goes when closed', async () => {
    const onClose = jest.fn()
    const { rerender } = await renderWithTheme(
      <OverlayHost><Text>Screen</Text><Modal presentation="inline" open title="Delete invoice?" onClose={onClose}><Text>It cannot be undone.</Text></Modal></OverlayHost>,
    )
    expect(screen.getByText('Screen')).toBeTruthy()
    expect(screen.getByText('It cannot be undone.')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    await rerender(<OverlayHost><Text>Screen</Text><Modal presentation="inline" open={false} title="Delete invoice?" onClose={onClose}><Text>It cannot be undone.</Text></Modal></OverlayHost>)
    expect(screen.queryByText('It cannot be undone.')).toBeNull()
  })

  it('falls back to the window when inline has no OverlayHost', async () => {
    await renderWithTheme(<Modal presentation="inline" open title="Delete invoice?" onClose={() => {}}><Text>It cannot be undone.</Text></Modal>)
    expect(screen.getByText('It cannot be undone.')).toBeTruthy()
  })
})

describe('BottomSheet', () => {
  it('opens inside an OverlayHost with presentation inline', async () => {
    await renderWithTheme(<OverlayHost><BottomSheet presentation="inline" open title="Filters" onClose={() => {}}><Text>Urgent only</Text></BottomSheet></OverlayHost>)
    expect(screen.getByText('Filters')).toBeTruthy()
    expect(screen.getByText('Urgent only')).toBeTruthy()
  })
})

describe('toast', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(async () => {
    await act(() => toast.dismiss())
    jest.useRealTimers()
  })

  it('shows a message, runs its action and goes after its time', async () => {
    const undo = jest.fn()
    await renderWithTheme(<Toaster />)
    await act(() => {
      toast.success('Entry deleted', { action: { label: 'Undo', onPress: undo } })
    })
    expect(screen.getByText('Entry deleted')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Undo' }))
    expect(undo).toHaveBeenCalled()
    expect(screen.queryByText('Entry deleted')).toBeNull()

    await act(() => {
      toast('Saved')
    })
    await act(async () => {
      jest.advanceTimersByTime(4100)
    })
    expect(screen.queryByText('Saved')).toBeNull()
  })
})

describe('Empty', () => {
  it('says what is missing and offers the action', async () => {
    await renderWithTheme(<Empty title="No entries yet" action={<Button variant="primary">Add entry</Button>}>Log your first hours.</Empty>)
    expect(screen.getByRole('header', { name: 'No entries yet' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add entry' })).toBeTruthy()
  })
})

describe('Nav', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(async () => {
    // Let the fold animations finish inside act before the timers go back.
    await act(async () => { jest.runOnlyPendingTimers() })
    jest.useRealTimers()
  })
  const settle = () => act(async () => { jest.advanceTimersByTime(400) })

  it('opens a page and marks the open one', async () => {
    const go = jest.fn()
    await renderWithTheme(
      <NavList>
        <NavItem label="Home" active onPress={() => go('home')} />
        <NavSection title="Components">
          <NavItem label="Button" onPress={() => go('button')} />
        </NavSection>
      </NavList>,
    )
    expect(screen.getByRole('link', { name: 'Home' }).props.accessibilityState).toMatchObject({ selected: true })
    await fireEvent.press(screen.getByRole('link', { name: 'Button' }))
    expect(go).toHaveBeenCalledWith('button')
  })

  it('folds a section and unfolds it again', async () => {
    await renderWithTheme(
      <NavList>
        <NavSection title="Components">
          <NavLabel>Actions</NavLabel>
          <NavItem label="Button" onPress={() => {}} />
        </NavSection>
      </NavList>,
    )
    const header = screen.getByRole('button', { name: 'Components' })
    expect(header.props.accessibilityState).toMatchObject({ expanded: true })
    await fireEvent.press(header)
    await settle()
    expect(screen.queryByText('Button')).toBeNull()
    expect(screen.getByRole('button', { name: 'Components' }).props.accessibilityState).toMatchObject({ expanded: false })
    await fireEvent.press(screen.getByRole('button', { name: 'Components' }))
    await settle()
    expect(screen.getByText('Button')).toBeTruthy()
  })

  it('unfolds a folded item whose page is open, and folds it from its chevron', async () => {
    await renderWithTheme(
      <NavList>
        <NavSection title="Components">
          <NavItem label="Appbar" onPress={() => {}}>
            <NavItem label="Appbar.Action" active onPress={() => {}} />
          </NavItem>
        </NavSection>
      </NavList>,
    )
    expect(screen.getByRole('link', { name: 'Appbar.Action' })).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Fold Appbar' }))
    await settle()
    expect(screen.queryByText('Appbar.Action')).toBeNull()
    expect(screen.getByRole('button', { name: 'Unfold Appbar' })).toBeTruthy()
  })
})
