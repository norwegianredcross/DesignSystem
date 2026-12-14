import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import React, { useState } from 'react';
// --- CORRECTED IMPORT ---
import { format, parse, isValid, subDays, isSameDay } from 'date-fns';
import { nb } from 'date-fns/locale';
import { action } from 'storybook/actions';
import { expect, within, userEvent, fn, waitFor } from 'storybook/test';

import { DatePicker, DatePickerProps } from './index'; // Assuming index exports DatePicker
import { LanguageProvider, useLanguage } from '../../context/LanguageContext';
import { DateInput } from '../DateInput';
import { CalendarIcon } from '../../assets/images/CalendarIcon'; // Adjust path if needed

// Storybook Meta Configuration
const meta: Meta<typeof DatePicker> = {
  title: 'Components/DatePicker',
  component: DatePicker,
  tags: ['autodocs'],
  parameters: {
    // Optional parameters like layout
    layout: 'centered',
  },
  argTypes: {
    // ArgTypes for the DatePicker component itself
    initialDate: {
      control: { type: 'date' },
      description: 'Initial month to display in the calendar.',
    },
    selectedDate: {
      control: { type: 'date' },
      description: 'The currently selected date (primarily for standalone calendar stories).',
    },
    onDateSelect: {
      action: 'dateSelected',
      description: 'Callback function when a date is selected in the calendar.',
    },
    // --- ADDED ---
    'data-size': {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Component size',
      defaultValue: 'md',
    },
    'data-color': {
      control: 'select',
      options: ['primary-color-red', 'secondary-color-orange', 'secondary-color-rust', 'secondary-color-pink', 'additional-color-ocean', 'additional-color-jungle', 'neutral'],
      description: 'Color scheme',
      defaultValue: 'neutral',
    },
    // --- END ADDED ---
  } as ArgTypes<DatePickerProps>,
};

export default meta;

// Type for standalone calendar stories
type CalendarStory = StoryObj<typeof DatePicker>;

// --- Stories for the standalone Calendar ---
// These use a render function with local state for interactivity within Storybook

export const DefaultCalendar: CalendarStory = {
  tags: ['client-only'],
  name: 'Calendar Only (Default)',
  render: (args) => {
    const [storySelectedDate, setStorySelectedDate] = useState<Date | null>(
      args.selectedDate || null,
    );

    const handleSelect = (date: Date) => {
      setStorySelectedDate(date);
      args.onDateSelect?.(date); // Call the Storybook action logger
    };

    return (
      <DatePicker
        {...args} // Pass through initialDate etc.
        selectedDate={storySelectedDate} // Use story's local state for highlighting
        onDateSelect={handleSelect} // Use story's local handler
      />
    );
  },
  args: {
    // Default args for this story
    initialDate: new Date(),
    selectedDate: null,
    onDateSelect: action('dateSelected'), // Log actions in Storybook panel
  },
};

export const CalendarWithSelectedDate: CalendarStory = {
  tags: ['client-only'],
  name: 'Calendar Only (Selected)',
  render: (args) => {
    // Initialize state from args.selectedDate if provided
    const [storySelectedDate, setStorySelectedDate] = useState<Date | null>(
      args.selectedDate || new Date(), // Default to today if args.selectedDate is not set
    );

    const handleSelect = (date: Date) => {
      setStorySelectedDate(date);
      args.onDateSelect?.(date);
    };

    return (
      <DatePicker
        {...args}
        selectedDate={storySelectedDate}
        onDateSelect={handleSelect}
      />
    );
  },
  args: {
    // Pinned to a fixed PAST date, not new Date(): this story is a visual
    // regression target, and a today-based date moved the selected/today
    // markers every day — the baseline broke three days after it was taken.
    // A past month stays identical forever (today never re-enters it).
    initialDate: new Date(2026, 5, 15),
    selectedDate: new Date(2026, 5, 15),
    onDateSelect: action('dateSelected'),
  },
};

export const CalendarStartingInPreviousMonth: CalendarStory = {
  tags: ['client-only'],
  name: 'Calendar Only (Previous Month)',
  render: (args) => {
    const [storySelectedDate, setStorySelectedDate] = useState<Date | null>(
      args.selectedDate || null,
    );

    const handleSelect = (date: Date) => {
      setStorySelectedDate(date);
      args.onDateSelect?.(date);
    };

    return (
      <DatePicker
        {...args}
        selectedDate={storySelectedDate}
        onDateSelect={handleSelect}
      />
    );
  },
  args: {
    initialDate: subDays(new Date(), 40), // Start calendar view ~40 days ago
    selectedDate: null,
    onDateSelect: action('dateSelected'),
  },
};

// --- ADDED NEW STORY ---
export const CalendarWithCustomSizeAndColor: CalendarStory = {
  tags: ['client-only'],
  name: 'Calendar Only (Custom Size/Color)',
  render: (args) => {
    // Same render as DefaultCalendar
    const [storySelectedDate, setStorySelectedDate] = useState<Date | null>(
      args.selectedDate || new Date(), // Default to selecting today
    );
    const handleSelect = (date: Date) => {
      setStorySelectedDate(date);
      args.onDateSelect?.(date);
    };
    return (
      <DatePicker
        {...args}
        selectedDate={storySelectedDate}
        onDateSelect={handleSelect}
      />
    );
  },
  args: {
    initialDate: new Date(),
    selectedDate: new Date(),
    'data-size': 'lg',
    'data-color': 'additional-color-ocean',
    onDateSelect: action('dateSelected'),
  },
};
// --- END ADDED NEW STORY ---


// --- Story for Combined DateInput + DatePicker ---

// This component wraps DateInput and DatePicker, managing their shared state
const DatePickerInputCombo: React.FC<DatePickerProps> = (args) => {
  // State for the actual Date object (null if none selected/invalid)
  const [selectedDate, setSelectedDate] = useState<Date | null>(
    // Initialize from args if provided and valid, otherwise null or default
    args.selectedDate && isValid(args.selectedDate) ? args.selectedDate : null
  );
  // State for the string value displayed in the DateInput (dd.MM.yyyy format)
  const [inputValue, setInputValue] = useState<string>(
    selectedDate ? format(selectedDate, 'dd.MM.yyyy', { locale: nb }) : '',
  );

  // Handler for when a date is selected IN THE CALENDAR (DatePicker)
  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    setInputValue(format(date, 'dd.MM.yyyy', { locale: nb }));
    action('dateSelected (Calendar)')(date); // Log action in Storybook
  };

  // Handler for when the text input changes
  const handleInputChange = (
    _event: React.ChangeEvent<HTMLInputElement>, // Prefixed with underscore to indicate intentionally unused
    formattedValue: string, // Use the formatted value from DateInput's onChange
  ) => {
    setInputValue(formattedValue); // Update the string state immediately

    // Try to parse the formatted string back to a Date object
    const parsedDate = parse(formattedValue, 'dd.MM.yyyy', new Date(), {
      locale: nb,
    });

    // If parsing is successful and results in a valid date (and full length)
    if (/^\d{2}\.\d{2}\.\d{4}$/.test(formattedValue) && isValid(parsedDate)) {
      // Only update selectedDate if it's different to avoid unnecessary changes
      // *** isSameDay is used here ***
      if (!selectedDate || !isSameDay(parsedDate, selectedDate)) {
        setSelectedDate(parsedDate); // Update the Date state
        action('inputParsedAndDateSelected (Input)')(parsedDate); // Log action
      }
    } else {
      // Handle clearing the input
      if (selectedDate !== null) {
        setSelectedDate(null); // Clear the Date state
        action('inputCleared (Input)')();
      }
    }
    // Raw text belongs to the input; an incomplete date has no calendar selection.
  };

  // Display text showing the currently selected date (for demonstration)
  const formattedDateDisplay = selectedDate
    ? format(selectedDate, 'PPP', { locale: nb }) // Use a more readable format
    : 'Ingen dato valgt';

  return (
    // Container div for layout
    <div style={{ display: 'inline-block', fontFamily: 'sans-serif' }}>
      <p style={{ marginBottom: '10px', fontSize: '14px', minHeight: '20px' }}>
        Valgt dato: <strong>{formattedDateDisplay}</strong>
      </p>
      <div style={{ marginBottom: '10px' }}>
        {/* The Date Input Component */}
        <DateInput
          aria-label="Velg dato (dd.mm.åååå)"
          name="dato"
          value={inputValue} // Controlled by inputValue state
          onChange={handleInputChange} // Use the input change handler
          placeholder="dd.mm.åååå"
          suffixIcon={<CalendarIcon />}
          // Optional: Add onSuffixClick to toggle calendar visibility if needed
          // Pass down data-size and data-color to DateInput as well
          data-size={args['data-size']}
          data-color={args['data-color']}
        />
      </div>
      {/* The Date Picker (Calendar) Component */}
      <DatePicker
        {...args} // Pass through story args like initialDate, data-size, data-color
        selectedDate={selectedDate} // Calendar highlighting controlled by selectedDate state
        onDateSelect={handleDateSelect} // Connect calendar clicks to the handler
        // Ensure calendar navigates to the selected date's month if input changes it
        initialDate={selectedDate || args.initialDate || new Date()}
      />
    </div>
  );
};

// Export the combined story
export const CombinedInputAndCalendar: StoryObj<typeof DatePickerInputCombo> = {
  name: 'Example Combined Input + Calendar',
  render: (args) => <DatePickerInputCombo {...args} />,
  args: {
    // Default args for the combined story
    // Set initialDate for the calendar's starting month view
    initialDate: new Date(),
    // selectedDate can be set here to provide an initial value for the combo
    // selectedDate: new Date(), // Example: Start with today selected
  },
  argTypes: {
    // Allow controlling the initial calendar month for the combo story
    initialDate: { control: { type: 'date' } },
    // Disable controls for props managed internally by DatePickerInputCombo
    selectedDate: { table: { disable: true } }, // Managed by state
    onDateSelect: { table: { disable: true } }, // Handled internally
    // Re-enable data-size and data-color controls for this story
    'data-size': {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
    'data-color': {
      control: 'select',
      options: [
        'primary-color-red',
        'secondary-color-orange',
        'secondary-color-rust',
        'secondary-color-pink',
        'additional-color-ocean',
        'additional-color-jungle',
        'neutral',
      ],
    },
  },
};

// --- INTERACTION TESTS ---

/**
 * Tests that clicking a date cell triggers the onDateSelect callback
 * and visually marks the date as selected.
 */
export const TestDateSelection: CalendarStory = {
  name: 'Test: Date Selection',
  render: (args) => {
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const handleSelect = (date: Date) => {
      setSelectedDate(date);
      args.onDateSelect?.(date);
    };
    return (
      <DatePicker
        {...args}
        selectedDate={selectedDate}
        onDateSelect={handleSelect}
      />
    );
  },
  args: {
    initialDate: new Date(2025, 0, 15), // January 2025
    onDateSelect: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    const day15Cell = canvas.getByRole('gridcell', { name: '15. januar 2025' });
    await userEvent.click(day15Cell);

    expect(args.onDateSelect).toHaveBeenCalled();
    expect(day15Cell).toHaveAttribute('aria-selected', 'true');
  },
};

/**
 * The calendar follows the ARIA grid pattern: one grid labelled by the
 * month header, 7 column headers, a single tab stop (roving tabindex),
 * and out-of-month cells disabled in every modality.
 */
export const TestGridSemantics: CalendarStory = {
  name: 'Test: Grid Semantics',
  render: (args) => <DatePicker {...args} />,
  args: {
    initialDate: new Date(2025, 0, 15),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const grid = canvas.getByRole('grid', { name: /januar 2025/i });
    expect(grid).toBeInTheDocument();
    expect(canvas.getAllByRole('columnheader').length).toBe(7);
    // 1 header + 5 uker: januar 2025 (on 1. jan – fre 31. jan) fyller
    // nøyaktig fem rader — gridet slutter nå ved månedens siste uke i
    // stedet for å alltid rendre 42 celler.
    expect(canvas.getAllByRole('row').length).toBe(6);

    // Nøyaktig ett tabstopp i hele gridet
    const tabStops = grid.querySelectorAll('[tabindex="0"]');
    expect(tabStops.length).toBe(1);
    expect(tabStops[0]).toHaveAccessibleName('15. januar 2025');

    // Celler utenfor måneden: deaktivert og ikke fokuserbare
    const outside = grid.querySelectorAll('[aria-disabled="true"]');
    expect(outside.length).toBeGreaterThan(0);
    outside.forEach((cell) => {
      expect(cell).not.toHaveAttribute('tabindex');
    });
  },
};

/**
 * Arrow keys move focus between days, End jumps to the end of the week,
 * PageDown moves a month ahead (the view follows), and Enter selects the
 * focused day.
 */
export const TestArrowKeyNavigation: CalendarStory = {
  name: 'Test: Arrow Key Navigation',
  render: (args) => {
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const handleSelect = (date: Date) => {
      setSelectedDate(date);
      args.onDateSelect?.(date);
    };
    return (
      <DatePicker
        {...args}
        selectedDate={selectedDate}
        onDateSelect={handleSelect}
      />
    );
  },
  args: {
    initialDate: new Date(2025, 0, 15),
    onDateSelect: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const doc = canvasElement.ownerDocument;
    const activeDate = () => doc.activeElement?.getAttribute('data-date');

    canvas.getByRole('gridcell', { name: '15. januar 2025' }).focus();

    await userEvent.keyboard('{ArrowRight}');
    expect(activeDate()).toBe('2025-01-16');

    await userEvent.keyboard('{ArrowDown}');
    expect(activeDate()).toBe('2025-01-23');

    await userEvent.keyboard('{ArrowLeft}');
    expect(activeDate()).toBe('2025-01-22');

    await userEvent.keyboard('{ArrowUp}');
    expect(activeDate()).toBe('2025-01-15');

    // Piltast over månedsgrensen: visningen følger fokus
    canvas.getByRole('gridcell', { name: '31. januar 2025' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(activeDate()).toBe('2025-02-01');
    expect(canvas.getByRole('grid', { name: /februar 2025/i })).toBeInTheDocument();

    // PageDown hopper en måned frem
    await userEvent.keyboard('{PageDown}');
    expect(activeDate()).toBe('2025-03-01');

    // Enter velger fokusert dag
    await userEvent.keyboard('{Enter}');
    expect(args.onDateSelect).toHaveBeenCalled();
    const selected = (args.onDateSelect as ReturnType<typeof fn>).mock.lastCall![0] as Date;
    expect(selected.getFullYear()).toBe(2025);
    expect(selected.getMonth()).toBe(2);
    expect(selected.getDate()).toBe(1);
  },
};

/**
 * Tests month navigation using the previous/next buttons.
 */
export const TestMonthNavigation: CalendarStory = {
  name: 'Test: Month Navigation',
  render: (args) => {
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    return (
      <DatePicker
        {...args}
        selectedDate={selectedDate}
        onDateSelect={setSelectedDate}
      />
    );
  },
  args: {
    initialDate: new Date(2025, 5, 15), // June 2025
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Get the month/year header text
    const getMonthYearText = () => {
      // The month-year header contains the capitalized month name and year
      const header = canvasElement.querySelector('.rk-date-picker__title');
      return header?.textContent || '';
    };

    // Verify initial month is June 2025
    expect(getMonthYearText()).toContain('2025');
    expect(getMonthYearText().toLowerCase()).toContain('juni');

    // Find and click the next month button
    const nextButton = canvas.getByRole('button', { name: /neste/i });
    await userEvent.click(nextButton);

    // Verify we're now in July 2025
    expect(getMonthYearText().toLowerCase()).toContain('juli');

    // Find and click the previous month button twice to go back to May
    const prevButton = canvas.getByRole('button', { name: /forrige/i });
    await userEvent.click(prevButton);
    await userEvent.click(prevButton);

    // Verify we're now in May 2025
    expect(getMonthYearText().toLowerCase()).toContain('mai');
  },
};

/**
 * Space selects the focused date, like Enter.
 */
export const TestSpaceSelection: CalendarStory = {
  name: 'Test: Space Selection',
  render: (args) => {
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const handleSelect = (date: Date) => {
      setSelectedDate(date);
      args.onDateSelect?.(date);
    };
    return (
      <DatePicker
        {...args}
        selectedDate={selectedDate}
        onDateSelect={handleSelect}
      />
    );
  },
  args: {
    initialDate: new Date(2025, 0, 15),
    onDateSelect: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    const day10Cell = canvas.getByRole('gridcell', { name: '10. januar 2025' });
    day10Cell.focus();
    await userEvent.keyboard(' ');

    expect(args.onDateSelect).toHaveBeenCalled();
    expect(day10Cell).toHaveAttribute('aria-selected', 'true');
  },
};

/**
 * Today's date is marked with aria-current="date".
 */
export const TestTodayHighlight: CalendarStory = {
  name: 'Test: Today Highlight',
  render: (args) => {
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    return (
      <DatePicker
        {...args}
        selectedDate={selectedDate}
        onDateSelect={setSelectedDate}
      />
    );
  },
  args: {
    initialDate: new Date(), // Current month
  },
  play: async ({ canvasElement }) => {
    const todayCells = canvasElement.querySelectorAll('[aria-current="date"]');
    expect(todayCells.length).toBe(1);

    const todayCell = todayCells[0]!;
    expect(todayCell.textContent?.trim()).toBe(new Date().getDate().toString());
    expect(todayCell).not.toHaveAttribute('aria-disabled');
  },
};
/**
 * The calendar follows the active UI language, also while mounted: the
 * picker renders under Norwegian first, the language is switched to
 * English, and the month heading, weekday headers AND the cells' accessible
 * names must all follow. Norwegian was hardcoded before; a later fix left
 * the weekday headers on a stale memo.
 */
const LanguageSwitcher = () => {
  const { setLanguage } = useLanguage();
  return (
    <button type="button" onClick={() => setLanguage('EN')}>
      Switch to English
    </button>
  );
};

export const TestFollowsUiLanguage: CalendarStory = {
  name: 'Test: Follows UI Language',
  render: (args) => (
    <LanguageProvider>
      <LanguageSwitcher />
      <DatePicker {...args} />
    </LanguageProvider>
  ),
  args: {
    initialDate: new Date(2025, 0, 15),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Mounted in Norwegian
    expect(canvas.getByRole('grid', { name: /januar 2025/i })).toBeInTheDocument();
    expect(canvas.getAllByRole('columnheader')[0]).toHaveTextContent(/^Ma/);

    await userEvent.click(canvas.getByRole('button', { name: 'Switch to English' }));

    const grid = await canvas.findByRole('grid', { name: /january 2025/i });
    expect(grid).toBeInTheDocument();
    expect(canvas.getByRole('gridcell', { name: '15 January 2025' })).toBeInTheDocument();
    // Weekday headers follow too, and the week still starts on Monday (en-GB)
    expect(canvas.getAllByRole('columnheader')[0]).toHaveTextContent(/^Mo/);
  },
};


export const TestCombinedPartialInput: StoryObj<typeof DatePickerInputCombo> = {
  name: 'Test: Combined Input Preserves Partial Dates',
  render: (args) => <DatePickerInputCombo {...args} />,
  args: { initialDate: new Date(2024, 1, 15) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox');
    await userEvent.type(input, '1');
    expect(input).toHaveValue('1');
    await userEvent.type(input, '5022024');
    expect(input).toHaveValue('15.02.2024');
    expect(canvas.getByRole('gridcell', { selected: true })).toHaveAccessibleName('15. februar 2024');
    await userEvent.keyboard('{Backspace}');
    expect(input).toHaveValue('15.02.202');
    expect(canvas.queryByRole('gridcell', { selected: true })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('gridcell', { name: '16. februar 2024' }));
    expect(input).toHaveValue('16.02.2024');
    await userEvent.clear(input);
    expect(input).toHaveValue('');
    expect(canvas.queryByRole('gridcell', { selected: true })).not.toBeInTheDocument();
  },
};

export const TestCalendarBoundaries: CalendarStory = {
  name: 'Test: Month And Year Boundaries',
  args: { initialDate: new Date(2024, 0, 31) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const active = () => canvasElement.ownerDocument.activeElement;
    canvas.getByRole('gridcell', { name: '31. januar 2024' }).focus();
    await userEvent.keyboard('{PageDown}');
    expect(active()).toHaveAccessibleName('29. februar 2024');
    await userEvent.keyboard('{Shift>}{PageDown}{/Shift}');
    expect(active()).toHaveAccessibleName('28. februar 2025');
    await userEvent.keyboard('{Shift>}{PageUp}{/Shift}');
    expect(active()).toHaveAccessibleName('28. februar 2024');
    await userEvent.keyboard('{Home}');
    expect(active()).toHaveAccessibleName('26. februar 2024');
    await userEvent.keyboard('{End}');
    expect(active()).toHaveAccessibleName('3. mars 2024');
    expect(canvas.getByRole('columnheader', { name: 'mandag' })).toHaveTextContent('Ma');
    expect(canvas.getByRole('grid').querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    await userEvent.tab();
    expect(canvas.getByRole('grid')).not.toContainElement(active() as HTMLElement);
  },
};

export const TestInvalidDateProps: CalendarStory = {
  name: 'Test: Invalid Dates Keep The Calendar Usable',
  args: { initialDate: new Date(NaN), selectedDate: new Date(NaN), onDateSelect: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const grid = await canvas.findByRole('grid');
    expect(canvas.getAllByRole('columnheader')).toHaveLength(7);
    const today = grid.querySelector<HTMLElement>('[aria-current="date"]');
    if (!today) throw new Error('Expected the current date as the fallback');
    await userEvent.click(today);
    expect(args.onDateSelect).toHaveBeenCalled();
    expect(grid.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  },
};

/** Native selection uses the browser's form state, including reset. */
export const NativeFormCalendar: CalendarStory = {
  args: { serverCalendar: {month: '2024-02', name: 'appointment', defaultValue: '2024-01-31'} },
  render: args => <form aria-label="Appointment"><DatePicker {...args}/><button type="reset">Reset</button></form>,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const form = canvas.getByRole('form') as HTMLFormElement;
    expect(canvas.getByRole('table')).toHaveAccessibleName('Februar 2024');
    expect(new FormData(form).get('appointment')).toBe('2024-01-31');
    await userEvent.click(canvas.getByRole('radio', {name:'29. februar 2024'}));
    expect(new FormData(form).getAll('appointment')).toEqual(['2024-02-29']);
    await userEvent.click(canvas.getByRole('button', {name:'Reset'}));
    expect(new FormData(form).getAll('appointment')).toEqual(['2024-01-31']);
  },
};

export const NativeCalendarWithError: CalendarStory = {
  args: { serverCalendar: {
    month: '2024-02', name: 'appointment', defaultValue: '2024-02-16', required: true,
    'aria-invalid': true, 'aria-describedby': 'native-date-help native-date-error',
  } },
  render: function ErrorCalendar(args) {
    const root = React.useRef<HTMLDivElement>(null);
    return <form aria-label="Appointment with error">
      <p id="native-date-label">Appointment date</p>
      <p id="native-date-help">Choose a date from the calendar (required).</p>
      <p id="native-date-error">This date is unavailable. Choose another date.</p>
      <button type="button" onClick={() => root.current?.focus()}>Go to date</button>
      <DatePicker {...args} ref={root} id="native-date" role="group" aria-labelledby="native-date-label" tabIndex={-1} />
    </form>;
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const radio = canvas.getByRole('radio', {name: '16. februar 2024'});
    expect(radio).toBeChecked();
    expect(radio).toBeRequired();
    expect(radio).toHaveAttribute('aria-invalid', 'true');
    expect(radio).toHaveAccessibleDescription('Choose a date from the calendar (required). This date is unavailable. Choose another date.');
    await userEvent.click(canvas.getByRole('button', {name: 'Go to date'}));
    expect(canvas.getByRole('group', {name: 'Appointment date'})).toHaveFocus();
  },
};

export const DisabledNativeCalendar: CalendarStory = {
  args: { serverCalendar: {month: '2024-02', name: 'appointment', defaultValue: '2024-01-31', disabled: true,
    navigation: {action: '/choose-date'}} },
  render: args => <form aria-label="Disabled date"><DatePicker {...args}/></form>,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    for (const control of [...canvas.getAllByRole('radio'), ...canvas.getAllByRole('button')]) expect(control).toBeDisabled();
    expect(new FormData(canvas.getByRole('form') as HTMLFormElement).has('appointment')).toBe(false);
  },
};

// Hand-written markup for February 2024, following the documented class contract.
const chevron = (d: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 28 28" fill="none" aria-hidden="true" focusable="false"><path fill-rule="evenodd" clip-rule="evenodd" d="${d}" fill="currentColor"></path></svg>`;
const chevronLeft = 'M16.952 6.96459C16.6103 6.62289 16.0563 6.62289 15.7146 6.96459L9.2979 13.3813C8.95621 13.723 8.95621 14.277 9.2979 14.6187L15.7146 21.0354C16.0563 21.3771 16.6103 21.3771 16.952 21.0354C17.2937 20.6937 17.2937 20.1396 16.952 19.7979L11.1541 14L16.952 8.20203C17.2937 7.86032 17.2937 7.3063 16.952 6.96459Z';
const chevronRight = 'M11.048 6.96459C11.3897 6.62289 11.9437 6.62289 12.2854 6.96459L18.7021 13.3813C19.0438 13.723 19.0438 14.277 18.7021 14.6187L12.2854 21.0354C11.9437 21.3771 11.3897 21.3771 11.048 21.0354C10.7063 20.6937 10.7063 20.1396 11.048 19.7979L16.8459 14L11.048 8.20203C10.7063 7.86032 10.7063 7.3063 11.048 6.96459Z';
const weekdays = [['Ma', 'mandag'], ['Ti', 'tirsdag'], ['On', 'onsdag'], ['To', 'torsdag'], ['Fr', 'fredag'], ['Lø', 'lørdag'], ['Sø', 'søndag']];
const february2024 = [
  ...[29, 30, 31].map((n) => ({ n, month: 1 })),
  ...Array.from({ length: 29 }, (_, i) => ({ n: i + 1, month: 2 })),
  ...[1, 2, 3].map((n) => ({ n, month: 3 })),
];

function plainDatePicker(id: string, { native = false, selected = 15 } = {}) {
  const day = ({ n, month }: { n: number; month: number }) => {
    const outside = month !== 2;
    const isSelected = !outside && n === selected;
    const states = `${outside ? ' data-outside' : ''}${isSelected && !native ? ' data-selected' : ''}`;
    const number = `<span class="rk-date-picker__day-number">${n}</span>`;
    const content = native && !outside
      ? `<label class="rk-date-picker__native-day"><input type="radio" name="${id}" value="2024-02-${String(n).padStart(2, '0')}" aria-label="${n}. februar 2024"${isSelected ? ' checked' : ''}>${number}</label>`
      : number;
    return `<td class="rk-date-picker__day"${states}>${content}</td>`;
  };
  const weeks = Array.from({ length: 5 }, (_, w) => `<tr class="rk-date-picker__row">${february2024.slice(w * 7, w * 7 + 7).map(day).join('')}</tr>`);
  const button = (label: string, d: string) =>
    `<button class="ds-button" data-icon="true" data-variant="tertiary" type="button" aria-label="${label}">${chevron(d)}</button>`;
  return `<div class="rk-date-picker"><div class="rk-date-picker__header"><span class="rk-date-picker__title" id="${id}-title">Februar 2024</span><div class="rk-date-picker__nav">${button('Forrige måned', chevronLeft)}${button('Neste måned', chevronRight)}</div></div><div class="rk-date-picker__viewport"><table class="rk-date-picker__grid" aria-labelledby="${id}-title"><thead><tr class="rk-date-picker__row">${weekdays.map(([short, full]) => `<th scope="col" aria-label="${full}" class="rk-date-picker__weekday">${short}</th>`).join('')}</tr></thead><tbody>${weeks.join('')}</tbody></table></div></div>`;
}

const PARTS = '.rk-date-picker__header, .rk-date-picker__title, .ds-button, .rk-date-picker__weekday, .rk-date-picker__day, .rk-date-picker__day-number';
function datePickerLayout(root: Element) {
  const origin = root.getBoundingClientRect();
  return [root, ...root.querySelectorAll(PARTS)].map((el) => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return {
      box: [rect.x - origin.x, rect.y - origin.y, rect.width, rect.height].map((v) => Math.round(v * 100) / 100),
      style: [style.backgroundColor, style.color, style.fontWeight, style.fontSize, style.borderTopColor, style.borderTopWidth, style.cursor],
    };
  });
}

/** Plain HTML with the stable classes renders like React, in callback and native mode. */
export const TestPlainHtmlMatchesReact: CalendarStory = {
  name: 'Test: Plain HTML Matches React',
  render: () => (
    <div style={{ display: 'grid', gap: 32 }}>
      <div data-case="callback" style={{ display: 'grid', gap: 16 }}>
        <div data-react><DatePicker initialDate={new Date(2024, 1, 15)} selectedDate={new Date(2024, 1, 15)} /></div>
        <div data-plain dangerouslySetInnerHTML={{ __html: plainDatePicker('plain-callback') }} />
      </div>
      <div data-case="native" style={{ display: 'grid', gap: 16 }}>
        <div data-react><DatePicker serverCalendar={{ month: '2024-02', name: 'react-native', defaultValue: '2024-02-15', navigation: { action: '/choose' } }} /></div>
        <div data-plain dangerouslySetInnerHTML={{ __html: plainDatePicker('plain-native', { native: true }) }} />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[data-react] .rk-date-picker')).toHaveLength(2));
    for (const id of ['callback', 'native']) {
      const testCase = canvasElement.querySelector(`[data-case="${id}"]`)!;
      const react = testCase.querySelector('[data-react] .rk-date-picker')!;
      const plain = testCase.querySelector('[data-plain] .rk-date-picker')!;
      expect(datePickerLayout(plain), id).toEqual(datePickerLayout(react));
    }
    const day = (id: string, n: number) => canvasElement.querySelectorAll(`[data-case="${id}"] [data-plain] .rk-date-picker__day`)[n + 2]!;
    for (const id of ['callback', 'native']) {
      expect(getComputedStyle(day(id, 15)).backgroundColor).not.toBe(getComputedStyle(day(id, 14)).backgroundColor);
    }
    expect(getComputedStyle(day('callback', -2)).backgroundColor).not.toBe(getComputedStyle(day('callback', 14)).backgroundColor);
  },
};

/** Today's emphasis follows aria-current="date", with no class of its own. */
export const TestTodayFromAriaCurrent: CalendarStory = {
  name: 'Test: Today From aria-current',
  render: () => (
    <div
      dangerouslySetInnerHTML={{
        __html: '<table class="rk-date-picker__grid"><tbody><tr class="rk-date-picker__row"><td class="rk-date-picker__day" data-day="a"><span class="rk-date-picker__day-number">1</span></td><td class="rk-date-picker__day" data-day="b"><span class="rk-date-picker__day-number">2</span></td></tr></tbody></table>',
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const cell = (name: string) => canvasElement.querySelector<HTMLElement>(`[data-day="${name}"]`)!;
    const weight = (name: string) => getComputedStyle(cell(name).querySelector('.rk-date-picker__day-number')!).fontWeight;
    const normal = weight('a');
    expect(normal).not.toBe('600');
    // font-weight transitions, so wait for it to settle.
    cell('a').setAttribute('aria-current', 'date');
    await waitFor(() => expect(weight('a')).toBe('600'));
    expect(weight('b')).toBe(normal);
    cell('a').removeAttribute('aria-current');
    await waitFor(() => expect(weight('a')).toBe(normal));
  },
};

/** A selected day stays marked when the user browses to the next month. */
export const TestSelectedDayOutsideMonth: CalendarStory = {
  name: 'Test: Selected Day Outside The Month',
  args: { initialDate: new Date(2024, 0, 31), selectedDate: new Date(2024, 0, 31) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: /neste/i }));
    const outside = canvasElement.querySelector('[data-date="2024-01-31"]')!;
    const plainOutside = canvasElement.querySelector('[data-date="2024-01-30"]')!;
    expect(outside).toHaveAttribute('data-outside');
    expect(outside).toHaveAttribute('data-selected');
    const swatch = outside.ownerDocument.createElement('span');
    swatch.style.backgroundColor = 'var(--ds-color-base-default)';
    outside.closest('.rk-date-picker')!.append(swatch);
    const selected = getComputedStyle(swatch).backgroundColor;
    swatch.remove();
    expect(selected).not.toBe(getComputedStyle(plainOutside).backgroundColor);
    // The cell was selected in January too and transitions, so check the settled colour.
    outside.getBoundingClientRect();
    await Promise.all(outside.getAnimations().map((animation) => animation.finished));
    expect(getComputedStyle(outside).backgroundColor).toBe(selected);
  },
};
