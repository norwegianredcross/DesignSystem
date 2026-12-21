/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { expect, within, userEvent, waitFor, fn } from 'storybook/test';
import { useState, useRef, useEffect, useCallback, FormEvent } from 'react';
import {
  Suggestion,
  SuggestionProps,
} from './index';
import { Field } from '../Field';
import { Label } from '../Label';
import { Spinner } from '../SpinnerLoader';

const useDebounceCallback = (
  callback: (...args: any[]) => void,
  delay: number,
) => {
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const debouncedCallback = useCallback(
    (...args: any[]) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = window.setTimeout(() => {
        callback(...args);
      }, delay);
    },
    [callback, delay],
  );

  return debouncedCallback;
};

const meta: Meta<typeof Suggestion> = {
  title: 'Components/Suggestion',
  component: Suggestion,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A searchable "select" component, with support for single or multiple selections. Use when a standard <Select> is not sufficient.',
      },
    },
    // Remove these axe exceptions when Digdir fixes the combobox attributes
    // and places options inside the listbox. See TESTING.md.
    a11y: {
      config: {
        rules: [
          { id: 'aria-allowed-role', enabled: false },
          { id: 'aria-required-parent', enabled: false },
          { id: 'aria-valid-attr-value', enabled: false },
        ],
      },
    },
  },
  argTypes: {
    multiple: {
      control: 'boolean',
      description: 'Allows the user to select multiple items',
      defaultValue: false,
    },
    creatable: {
      control: 'boolean',
      description: 'Allows the user to create new items',
      defaultValue: false,
    },
    filter: {
      control: 'boolean',
      description:
        'Filter options based on input (set to false to show all). A custom filter function can also be provided.',
      defaultValue: true,
    },
    name: {
      control: 'text',
      description: 'The name of the associated form control',
    },
    selected: { table: { disable: true } },
    defaultSelected: { table: { disable: true } },
    onSelectedChange: { table: { disable: true } },
    onBeforeMatch: { table: { disable: true } },
    renderSelected: { table: { disable: true } },
    children: { table: { disable: true } },
  } as ArgTypes<SuggestionProps>,
};

export default meta;

// Spread story args leave multiple unresolved, so TypeScript cannot match selected to one variant.
type Story = StoryObj<typeof Suggestion>;

type StorySuggestionItem = {
  label: string;
  value: string;
  __new__?: boolean;
};

const defaultOptions: StorySuggestionItem[] = [
  { label: 'Sogndal', value: 'sogndal' },
  { label: 'Oslo', value: 'oslo' },
  { label: 'Bergen', value: 'bergen' },
  { label: 'Trondheim', value: 'trondheim' },
  { label: 'Stavanger', value: 'stavanger' },
];

export const Default: Story = {
  render: (args) => {
    const [selected, setSelected] = useState<StorySuggestionItem | undefined>(
      undefined,
    );
    return (
      <Field>
        <Label>Velg en destinasjon</Label>
        <Suggestion
          {...args}
          selected={selected as any}
          onSelectedChange={((item: unknown) => {
            if (!Array.isArray(item)) {
              setSelected(item as StorySuggestionItem);
            }
          }) as any}
          name="single-destination"
        >
          <Suggestion.Input />
          <Suggestion.Clear />
          <Suggestion.List>
            <Suggestion.Empty>Ingen treff</Suggestion.Empty>
            {defaultOptions.map((opt) => (
              <Suggestion.Option
                key={opt.value}
                label={opt.label}
                value={opt.value}
              >
                {opt.label}
              </Suggestion.Option>
            ))}
          </Suggestion.List>
        </Suggestion>
      </Field>
    );
  },
  args: {
    multiple: false,
    creatable: false,
  },
};

export const MultiSelect: Story = {
  render: (args) => {
    const [selected, setSelected] = useState<StorySuggestionItem[]>([
      defaultOptions[1]!,
    ]);
    return (
      <Field>
        <Label>Velg destinasjoner</Label>
        <Suggestion
          {...args}
          selected={selected as any}
          onSelectedChange={((items: unknown) => {
            if (Array.isArray(items)) {
              setSelected(items as StorySuggestionItem[]);
            }
          }) as any}
          name="multi-destination"
        >
          <Suggestion.Input />
          <Suggestion.Clear />
          <Suggestion.List>
            <Suggestion.Empty>Ingen treff</Suggestion.Empty>
            {defaultOptions.map((opt) => (
              <Suggestion.Option
                key={opt.value}
                label={opt.label}
                value={opt.value}
              >
                {opt.label}
              </Suggestion.Option>
            ))}
          </Suggestion.List>
        </Suggestion>
      </Field>
    );
  },
  args: {
    multiple: true,
  },
  name: 'Multi-Select',
};

export const Creatable: Story = {
  render: (args) => {
    const [options, setOptions] = useState<StorySuggestionItem[]>(defaultOptions);
    const [selected, setSelected] = useState<StorySuggestionItem[]>([]);

    const handleSelectedChange = (items: StorySuggestionItem[]) => {
      const newItem = items.find((item) => (item as any).__new__);
      if (newItem) {
        const newOption = {
          label: newItem.label,
          value: newItem.value,
        };
        setOptions((prev) => [...prev, newOption]);
      }
      setSelected(items);
    };

    return (
      <Field>
        <Label>Velg eller lag destinasjoner</Label>
        <Suggestion
          {...args}
          selected={selected as any}
          onSelectedChange={((items: unknown) => {
            if (Array.isArray(items)) {
              handleSelectedChange(items as StorySuggestionItem[]);
            }
          }) as any}
          name="creatable-destination"
        >
          <Suggestion.Input />
          <Suggestion.Clear />
          <Suggestion.List>
            <Suggestion.Empty>
              Ingen treff (trykk Enter for å lage ny)
            </Suggestion.Empty>
            {options.map((opt) => (
              <Suggestion.Option
                key={opt.value}
                label={opt.label}
                value={opt.value}
              >
                {opt.label}
              </Suggestion.Option>
            ))}
          </Suggestion.List>
        </Suggestion>
      </Field>
    );
  },
  args: {
    multiple: true,
    creatable: true,
  },
};

export const AsyncLoading: Story = {
  render: (args) => {
    const [value, setValue] = useState('');
    const [options, setOptions] = useState<string[] | null>(null);
    const [selected, setSelected] = useState<StorySuggestionItem | undefined>();

    const apiCall = async (value: string) => {
      const api = `https://restcountries.com/v2/name/${value}?fields=name`;
      try {
        const response = await fetch(api);
        if (!response.ok) {
          setOptions([]);
          return;
        }
        const countries = await response.json();
        setOptions(
          Array.isArray(countries) ? countries.map(({ name }) => name) : [],
        );
      } catch (error) {
        console.error('Failed to fetch countries:', error);
        setOptions([]);
      }
    };

    const debounced = useDebounceCallback(apiCall, 500);

    // The broader FormEvent parameter also accepts React input events.
    const handleInput = (event: FormEvent<HTMLInputElement>) => {
      const inputValue = event.currentTarget.value;
      setValue(inputValue);
      setOptions(null);
      const trimmedValue = inputValue.trim();
      if (!trimmedValue) return;
      debounced(encodeURIComponent(trimmedValue));
    };

    const handleSelectedChange = (item: unknown) => {
      if (!Array.isArray(item) && item) {
        const selectedItem = item as StorySuggestionItem;
        setValue(selectedItem.label);
        setSelected(selectedItem);
        setOptions(null);
      }
    };

    return (
      <Field lang="en">
        <Label>Search for countries (in english)</Label>
        <Suggestion
          {...args}
          selected={selected as any}
          onSelectedChange={handleSelectedChange as any}
        >
          <Suggestion.Input onInput={handleInput} value={value} />
          <Suggestion.Clear />
          <Suggestion.List singular="%d country" plural="%d countries">
            {value ? (
              <Suggestion.Empty>
                {options ? (
                  'Ingen treff'
                ) : (
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Spinner aria-hidden="true" data-size="sm" /> Laster...
                  </span>
                )}
              </Suggestion.Empty>
            ) : null}
            {options?.map((option) => (
              <Suggestion.Option key={option} label={option} value={option}>
                {option}
              </Suggestion.Option>
            ))}
          </Suggestion.List>
        </Suggestion>
      </Field>
    );
  },
  args: {
    // The API already filters the results.
    filter: false,
  },
  name: 'Async Loading',
};

export const NoFilter: Story = {
  render: (args) => {
    const [selected, setSelected] = useState<StorySuggestionItem | undefined>(
      undefined,
    );
    return (
      <Field>
        <Label>Velg en destinasjon (viser alltid alle)</Label>
        <Suggestion
          {...args}
          selected={selected as any}
          onSelectedChange={((item: unknown) => {
            if (!Array.isArray(item)) {
              setSelected(item as StorySuggestionItem);
            }
          }) as any}
          name="no-filter-destination"
        >
          <Suggestion.Input />
          <Suggestion.Clear />
          <Suggestion.List>
            <Suggestion.Empty>Listen er tom</Suggestion.Empty>
            {defaultOptions.map((opt) => (
              <Suggestion.Option
                key={opt.value}
                label={opt.label}
                value={opt.value}
              >
                {opt.label}
              </Suggestion.Option>
            ))}
          </Suggestion.List>
        </Suggestion>
      </Field>
    );
  },
  args: {
    filter: false,
  },
  name: 'No Filter',
};


// Pin the clear label and selected markup so tests are independent of Digdir defaults.
const clearSelectionLabel = 'Fjern valgt destinasjon';
const renderSelectedDestination = ({ label, value }: StorySuggestionItem) => (
  <span data-testid="selected-destination" data-value={value}>{label}</span>
);

const SingleSelectTestRender = (args: SuggestionProps) => {
  // Use null for an empty selection because undefined switches to uncontrolled mode.
  const [selected, setSelected] = useState<StorySuggestionItem | null>(null);
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Field>
        <Label>Velg en destinasjon</Label>
        <Suggestion
          {...args}
          selected={selected as any}
          renderSelected={renderSelectedDestination}
          data-sr-clear={clearSelectionLabel}
          onSelectedChange={((item: unknown) => {
            (args.onSelectedChange as any)?.(item);
            if (!Array.isArray(item)) {
              setSelected(item as StorySuggestionItem | null);
            }
          }) as any}
          name="test-destination"
        >
          <Suggestion.Input />
          <Suggestion.Clear aria-label={clearSelectionLabel} />
          <Suggestion.List>
            <Suggestion.Empty>Ingen treff</Suggestion.Empty>
            {defaultOptions.map((opt) => (
              <Suggestion.Option key={opt.value} label={opt.label} value={opt.value}>
                {opt.label}
              </Suggestion.Option>
            ))}
          </Suggestion.List>
        </Suggestion>
      </Field>
    </form>
  );
};

const MultiSelectTestRender = ({
  controlled = true,
  ...args
}: SuggestionProps & { controlled?: boolean }) => {
  const [selected, setSelected] = useState<StorySuggestionItem[]>([]);
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Field>
        <Label>Velg destinasjoner</Label>
        <Suggestion
          {...args}
          multiple
          // Both controlled and uncontrolled stories must start empty regardless of args.
          defaultSelected={undefined}
          selected={controlled ? selected : undefined}
          renderSelected={renderSelectedDestination}
          data-sr-clear={clearSelectionLabel}
          onSelectedChange={(items: StorySuggestionItem[]) => {
            (args.onSelectedChange as any)?.(items);
            if (controlled) setSelected(items);
          }}
          name="test-multi-destination"
        >
          <Suggestion.Input />
          <Suggestion.Clear aria-label={clearSelectionLabel} />
          <Suggestion.List>
            <Suggestion.Empty>Ingen treff</Suggestion.Empty>
            {defaultOptions.map((opt) => (
              <Suggestion.Option key={opt.value} label={opt.label} value={opt.value}>
                {opt.label}
              </Suggestion.Option>
            ))}
          </Suggestion.List>
        </Suggestion>
      </Field>
    </form>
  );
};

const findVisibleSuggestionOption = async (canvasElement: HTMLElement, label: string) =>
  await waitFor(() => {
    const option = within(canvasElement).getByRole('option', { name: label });
    expect(option).toBeVisible();
    expect(option).not.toHaveAttribute('aria-disabled', 'true');
    return option;
  });

const expectSuggestionSelection = (canvasElement: HTMLElement, name: string, values: string[]) => {
  const selectedValues = within(canvasElement).queryAllByTestId('selected-destination')
    .map((el) => el.getAttribute('data-value'));
  expect(selectedValues).toEqual(values);
  const form = canvasElement.querySelector('form');
  expect(form).not.toBeNull();
  expect(new FormData(form!).getAll(name)).toEqual(values);
};

// Digdir links labels asynchronously. The combobox and listbox share a label,
// so a label query alone matches both.
const findSuggestionInput = async (canvas: ReturnType<typeof within>) =>
  await waitFor(() => canvas.getByRole('combobox', { name: 'Velg en destinasjon' }));

export const TestComboboxAria: Story = {
  name: 'Test: Combobox Aria Attributes',
  render: SingleSelectTestRender,
  args: { onSelectedChange: fn() as any },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = await findSuggestionInput(canvas);
    // This query only works for single select. The hidden multi-select adds a second listbox.
    const list = await canvas.findByRole('listbox', { hidden: true });

    // The native popover needs real browser events in tests.
    // Storybook runs without Vitest's browser provider.
    const interactions = import.meta.env.MODE === 'test'
      ? (await import('vitest/browser')).userEvent
      : userEvent;
    await interactions.click(input);
    await interactions.keyboard('{ArrowDown}');
    // In parallel runs the popover can take more than a second to open.
    await waitFor(
      () => {
        expect(input).toHaveAttribute('aria-controls', list.id);
        expect(input).toHaveAttribute('aria-expanded', 'true');
        expect(list).toBeVisible();
      },
      { timeout: 4000 },
    );
  },
};

export const TestFilterOnTyping: Story = {
  name: 'Test: Typing Filters Options',
  render: SingleSelectTestRender,
  args: { onSelectedChange: fn() as any },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = await findSuggestionInput(canvas);

    await userEvent.click(input);

    await waitFor(() => {
      expect(canvas.getAllByRole('option')).toHaveLength(defaultOptions.length);
      for (const { label } of defaultOptions) {
        expect(canvas.getByRole('option', { name: label })).toBeVisible();
      }
    });

    await userEvent.type(input, 'berg');
    await waitFor(() => {
      expect(canvas.getAllByRole('option')).toHaveLength(1);
      expect(canvas.getByRole('option', { name: 'Bergen' })).toBeVisible();
      expect(canvas.queryByRole('option', { name: 'Oslo' })).not.toBeInTheDocument();
    });
  },
};

export const TestKeyboardSelection: Story = {
  name: 'Test: Keyboard Selection',
  render: SingleSelectTestRender,
  args: { onSelectedChange: fn() as any },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = await findSuggestionInput(canvas);

    await userEvent.click(input);
    await userEvent.type(input, 'osl');

    // Focus stays on the combobox while aria-activedescendant identifies the active option.
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => {
      const activeId = input.getAttribute('aria-activedescendant');
      expect(activeId).toBeTruthy();
      const active = canvasElement.ownerDocument.getElementById(activeId ?? '');
      expect(active).toHaveAttribute('role', 'option');
      expect(active?.textContent).toBe('Oslo');
    });

    await userEvent.keyboard('{Enter}');
    await waitFor(() => {
      expect(args.onSelectedChange).toHaveBeenLastCalledWith({
        label: 'Oslo',
        value: 'oslo',
      });
      expect(input).toHaveValue('Oslo');
    });
  },
};

export const TestMouseSelection: Story = {
  name: 'Test: Mouse Selection',
  render: SingleSelectTestRender,
  args: { onSelectedChange: fn() as any },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = await findSuggestionInput(canvas);
    const list = await canvas.findByRole('listbox', { hidden: true });

    await userEvent.click(input);
    await userEvent.type(input, 'trond');

    const trondheim = await findVisibleSuggestionOption(canvasElement, 'Trondheim');

    await userEvent.click(trondheim);
    await waitFor(() => {
      expect(args.onSelectedChange).toHaveBeenLastCalledWith({
        label: 'Trondheim',
        value: 'trondheim',
      });
      expect(input).toHaveValue('Trondheim');
      expect(list).not.toBeVisible();
    });
  },
};

export const TestEscapeClosesList: Story = {
  name: 'Test: Escape Closes List',
  render: SingleSelectTestRender,
  args: { onSelectedChange: fn() as any },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = await findSuggestionInput(canvas);
    const list = await canvas.findByRole('listbox', { hidden: true });

    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => {
      expect(list).toBeVisible();
    });

    await userEvent.keyboard('{Escape}');
    // Check visibility directly because aria-expanded alone cannot prove the list closed.
    await waitFor(() => {
      expect(list).not.toBeVisible();
    });
    expect(args.onSelectedChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('');
  },
};

export const TestEmptyState: Story = {
  name: 'Test: Empty State',
  render: SingleSelectTestRender,
  args: { onSelectedChange: fn() as any },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = await findSuggestionInput(canvas);

    await userEvent.click(input);
    await userEvent.type(input, 'finnes-ikke');

    const empty = await waitFor(() => canvas.getByText('Ingen treff'));
    expect(empty).toBeVisible();
    await waitFor(() => {
      for (const { label } of defaultOptions) {
        expect(canvas.queryByRole('option', { name: label })).not.toBeInTheDocument();
      }
    });
  },
};

export const TestClearSelection: Story = {
  name: 'Test: Clear Selection',
  render: SingleSelectTestRender,
  args: { onSelectedChange: fn() as any },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = await findSuggestionInput(canvas);

    await userEvent.click(input);
    await userEvent.type(input, 'sogn');
    const sogndal = await findVisibleSuggestionOption(canvasElement, 'Sogndal');
    await userEvent.click(sogndal);
    await waitFor(() => {
      expect(args.onSelectedChange).toHaveBeenLastCalledWith({ label: 'Sogndal', value: 'sogndal' });
      expect(input).toHaveValue('Sogndal');
      expectSuggestionSelection(canvasElement, 'test-destination', ['sogndal']);
    });

    const clearButton = await canvas.findByRole('button', { name: clearSelectionLabel });
    await userEvent.click(clearButton);

    await waitFor(() => {
      expect(input).toHaveValue('');
    });
    expect(input).toHaveFocus();

    // Blurring and refocusing the input must leave the selection empty.
    await userEvent.tab();
    await waitFor(() => {
      expect(args.onSelectedChange).toHaveBeenLastCalledWith(null);
      expect(input).toHaveValue('');
      expectSuggestionSelection(canvasElement, 'test-destination', []);
    });
    await userEvent.click(input);
    await waitFor(() => {
      expect(input).toHaveValue('');
      expectSuggestionSelection(canvasElement, 'test-destination', []);
    });
  },
};

export const TestMultiSelect: Story = {
  name: 'Test: Multi-Select Interaction',
  render: (args) => <MultiSelectTestRender {...args} />,
  args: {
    multiple: true,
    onSelectedChange: fn() as any,
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = await waitFor(() => canvas.getByRole('combobox', { name: 'Velg destinasjoner' }));

    const clickOption = async (label: string) => {
      await userEvent.click(input);
      await userEvent.click(await findVisibleSuggestionOption(canvasElement, label));
    };

    await clickOption('Oslo');
    await waitFor(() => {
      expect(args.onSelectedChange).toHaveBeenLastCalledWith([
        { label: 'Oslo', value: 'oslo' },
      ]);
      expect(input).toHaveValue('');
      expectSuggestionSelection(canvasElement, 'test-multi-destination', ['oslo']);
    });

    await clickOption('Bergen');
    await waitFor(() => {
      expect(args.onSelectedChange).toHaveBeenLastCalledWith([
        { label: 'Oslo', value: 'oslo' },
        { label: 'Bergen', value: 'bergen' },
      ]);
      expect(input).toHaveValue('');
      expectSuggestionSelection(canvasElement, 'test-multi-destination', ['oslo', 'bergen']);
    });
  },
};

export const TestMultiSelectPreservesQuery: Story = {
  name: 'Test: Multi-Select Preserves Typed Query',
  render: (args) => <MultiSelectTestRender {...args} />,
  args: { multiple: true, onSelectedChange: fn() as any },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = await waitFor(() => canvas.getByRole('combobox', { name: 'Velg destinasjoner' }));
    await userEvent.click(input);
    await userEvent.type(input, 'o');
    await userEvent.click(await findVisibleSuggestionOption(canvasElement, 'Oslo'));
    await waitFor(() => {
      expect(args.onSelectedChange).toHaveBeenLastCalledWith([{ label: 'Oslo', value: 'oslo' }]);
      expect(input).toHaveValue('o');
      expectSuggestionSelection(canvasElement, 'test-multi-destination', ['oslo']);
    });

    // Keeping the query lets users select another match without retyping it.
    await userEvent.click(input);
    await userEvent.click(await findVisibleSuggestionOption(canvasElement, 'Trondheim'));
    await waitFor(() => {
      expect(args.onSelectedChange).toHaveBeenLastCalledWith([
        { label: 'Oslo', value: 'oslo' },
        { label: 'Trondheim', value: 'trondheim' },
      ]);
      expect(input).toHaveValue('o');
      expectSuggestionSelection(canvasElement, 'test-multi-destination', ['oslo', 'trondheim']);
    });
  },
};

export const TestUncontrolledMultiSelect: Story = {
  name: 'Test: Uncontrolled Multi-Select Mouse and Keyboard',
  render: (args) => <MultiSelectTestRender {...args} controlled={false} />,
  args: { multiple: true, onSelectedChange: fn() as any },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = await waitFor(() => canvas.getByRole('combobox', { name: 'Velg destinasjoner' }));
    await userEvent.click(input);
    await userEvent.click(await findVisibleSuggestionOption(canvasElement, 'Oslo'));
    await waitFor(() => {
      expect(args.onSelectedChange).toHaveBeenLastCalledWith([{ label: 'Oslo', value: 'oslo' }]);
      expect(input).toHaveValue('');
      expectSuggestionSelection(canvasElement, 'test-multi-destination', ['oslo']);
    });

    await userEvent.type(input, 'berg');
    await findVisibleSuggestionOption(canvasElement, 'Bergen');
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => {
      const activeId = input.getAttribute('aria-activedescendant');
      expect(activeId).toBeTruthy();
      const active = canvasElement.ownerDocument.getElementById(activeId ?? '');
      expect(active).toHaveAttribute('role', 'option');
      expect(active?.textContent).toBe('Bergen');
    });
    await userEvent.keyboard('{Enter}');
    await waitFor(() => {
      expect(args.onSelectedChange).toHaveBeenLastCalledWith([
        { label: 'Oslo', value: 'oslo' },
        { label: 'Bergen', value: 'bergen' },
      ]);
      expect(input).toHaveValue('berg');
      expectSuggestionSelection(canvasElement, 'test-multi-destination', ['oslo', 'bergen']);
    });
  },
};
