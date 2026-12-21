import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import React, { useState } from 'react';
import { expect, within, userEvent, waitFor, fn } from 'storybook/test';
import { Textfield, TextfieldProps } from './index';
import { Button, Divider, Paragraph } from '@digdir/designsystemet-react';

const meta: Meta<typeof Textfield> = {
  title: 'Components/Textfield',
  component: Textfield,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Textfield is a composed component for text input or textarea, including label, description, validation, affixes, and counter.',
      },
    },
    layout: 'padded',
  },
  argTypes: {
    label: {
      control: 'text',
      description: 'Label for the textfield (use this OR aria-label)',
      defaultValue: 'Label',
    },
    disabled: {
      control: 'boolean',
      description: 'Disables the textfield',
      defaultValue: false,
    },
    readOnly: {
      control: 'boolean',
      description: 'Makes the textfield read-only',
      defaultValue: false,
    },
    multiline: {
      control: 'boolean',
      description: 'Renders a Textarea instead of Input',
      defaultValue: false,
    },
    description: {
      control: 'text',
      description: 'Description displayed below the label',
    },
    error: {
      control: 'text',
      description: 'Error message displayed below the input',
    },
    counter: {
      control: 'number',
      description: 'Enables character counter with optional limit',
    },
    prefix: {
      control: 'text',
      description: 'Prefix displayed before the input',
    },
    suffix: {
      control: 'text',
      description: 'Suffix displayed after the input',
    },
    'aria-label': { control: 'text', if: { arg: 'label', exists: false } },
    'aria-labelledby': { control: 'text' },
    'data-size': {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Changes size for descendant Designsystemet components.',
      defaultValue: 'md',
    },
    type: {
      control: 'select',
      options: [
        'text', 'number', 'email', 'password', 'search', 'tel', 'url', 'date',
        'datetime-local', 'month', 'week', 'time', 'color', 'file', 'hidden',
      ],
      description: 'Input type (ignored if multiline is true)',
      defaultValue: 'text',
      if: { arg: 'multiline', eq: false },
    },
    size: {
      control: 'number',
      description: 'HTML size attribute (input width in characters)',
      if: { arg: 'multiline', eq: false },
    },
    rows: {
      control: 'number',
      description: 'HTML rows attribute (textarea height in lines)',
      if: { arg: 'multiline', eq: true },
    },
    value: { control: 'text', table: { disable: true } },
    defaultValue: { control: 'text' },
    name: { control: 'text' },
    placeholder: { control: 'text' },
    required: { control: 'boolean' },
    maxLength: { control: 'number' },
    id: { control: 'text' },
    'aria-invalid': { control: 'boolean' },
    'aria-describedby': { control: 'text' },
  } as ArgTypes<TextfieldProps>,
};

export default meta;

type Story = StoryObj<typeof Textfield>;

export const Default: Story = {
  args: {
    label: 'Navn',
    name: 'name-default',
    placeholder: 'Skriv inn navnet ditt',
  },
};

export const Multiline: Story = {
  args: {
    label: 'Beskrivelse',
    name: 'description-multiline',
    multiline: true,
    rows: 4,
    placeholder: 'Skriv en lengre beskrivelse...',
  },
};

export const WithAffixes: Story = {
  args: {
    label: 'Hvor mange kroner koster det per måned?',
    name: 'cost-affix',
    prefix: 'NOK',
    suffix: 'pr. mnd',
    type: 'number',
  },
  name: 'With Prefix/Suffix',
};

export const WithCounter: Story = {
  args: {
    label: 'Melding (maks 100 tegn)',
    name: 'message-counter',
    multiline: true,
    rows: 3,
    counter: 100,
    maxLength: 100,
  },
  name: 'With Character Counter',
};

export const WithDescription: Story = {
  args: {
    label: 'E-post',
    name: 'email-desc',
    description: 'Vi sender en bekreftelse til denne adressen.',
    type: 'email',
  },
};

export const WithError: Story = {
  args: {
    label: 'Telefonnummer *',
    name: 'phone-error',
    error: 'Telefonnummer kan kun inneholde siffer.',
    required: true,
    type: 'tel',
    'aria-invalid': true,
  },
  name: 'With Error',
};

export const Disabled: Story = {
  args: {
    label: 'Deaktivert felt',
    name: 'disabled-field',
    disabled: true,
    defaultValue: 'Kan ikke endres',
  },
};

export const ReadOnly: Story = {
  args: {
    label: 'Kun lesbart felt',
    name: 'readonly-field',
    readOnly: true,
    defaultValue: 'Denne verdien er satt.',
  },
};

export const Controlled: Story = {
  render: (args) => {
    const [value, setValue] = useState<string>('');
    // Storybook args must not override the label, value or change handler.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { label: _label, value: _value, onChange: _onChange, ...rest } = args;

    return (
      <>
        <Textfield
          label="Kontroller meg!"
          value={value}
          onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            setValue(e.target.value)
          }
          {...(rest as Record<string, unknown>)}
        />
        <Divider style={{ margin: 'var(--ds-size-4) 0 var(--ds-size-2) 0' }} />
        <Paragraph style={{ margin: '0' }}>
          Du har skrevet inn: {value || '(ingenting)'}
        </Paragraph>
        <Button onClick={() => setValue('Kake')} style={{ marginTop: 'var(--ds-size-2)' }}>
          Jeg vil ha Kake
        </Button>
      </>
    );
  },
  args: {
    name: 'controlled-field',
    placeholder: 'Skriv noe...',
    'data-size': 'md',
  },
};


export const TestTypingUpdatesValue: Story = {
  name: 'Test: Typing Updates Value',
  args: {
    label: 'Fornavn',
    name: 'test-typing',
    onChange: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    // The ds-field element links the label to the input asynchronously.
    const input = await waitFor(() => canvas.getByLabelText('Fornavn'));

    await userEvent.type(input, 'Frodo Baggins');
    expect(input).toHaveValue('Frodo Baggins');
    expect(args.onChange).toHaveBeenCalledTimes('Frodo Baggins'.length);

    const label = canvas.getByText('Fornavn');
    await waitFor(() => {
      expect(label).toHaveAttribute('for', input.id);
    });
  },
};

export const TestControlledValue: Story = {
  name: 'Test: Controlled Value',
  render: (args) => {
    const [value, setValue] = useState<string>('');
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { label: _label, value: _value, onChange, ...rest } = args;
    return (
      <>
        <Textfield
          label="Kontrollert felt"
          value={value}
          onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            setValue(e.target.value);
            (onChange as ((event: unknown) => void) | undefined)?.(e);
          }}
          {...(rest as Record<string, unknown>)}
        />
        <Paragraph data-testid="mirror">Verdi: {value || '(ingenting)'}</Paragraph>
        <Button onClick={() => setValue('Kake')}>Sett til Kake</Button>
      </>
    );
  },
  args: {
    name: 'test-controlled',
    onChange: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = await waitFor(() => canvas.getByLabelText('Kontrollert felt'));

    await userEvent.type(input, 'Bergen');
    expect(input).toHaveValue('Bergen');
    expect(canvas.getByTestId('mirror')).toHaveTextContent('Verdi: Bergen');
    expect(args.onChange).toHaveBeenCalled();

    await userEvent.click(canvas.getByRole('button', { name: 'Sett til Kake' }));
    expect(input).toHaveValue('Kake');
    expect(canvas.getByTestId('mirror')).toHaveTextContent('Verdi: Kake');
  },
};

export const TestDescriptionAssociation: Story = {
  name: 'Test: Description Association',
  args: {
    label: 'E-post',
    name: 'test-description',
    description: 'Vi sender en bekreftelse til denne adressen.',
    type: 'email',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = await waitFor(() => canvas.getByLabelText('E-post'));
    const description = canvas.getByText('Vi sender en bekreftelse til denne adressen.');

    // The ds-field element assigns IDs and sets aria-describedby asynchronously.
    await waitFor(() => {
      expect(description).toHaveAttribute('id');
      expect(input.getAttribute('aria-describedby')).toContain(description.id);
    });
  },
};

export const TestErrorState: Story = {
  name: 'Test: Error State',
  args: {
    label: 'Telefonnummer',
    name: 'test-error',
    type: 'tel',
    required: true,
    error: 'Telefonnummer kan kun inneholde siffer.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = await waitFor(() => canvas.getByLabelText(/Telefonnummer/));

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeRequired();

    const errorMessage = canvas.getByText('Telefonnummer kan kun inneholde siffer.');
    expect(errorMessage).toBeVisible();

    await waitFor(() => {
      expect(errorMessage).toHaveAttribute('id');
      expect(input.getAttribute('aria-describedby')).toContain(errorMessage.id);
    });
  },
};

export const TestDisabledState: Story = {
  name: 'Test: Disabled State',
  args: {
    label: 'Deaktivert felt',
    name: 'test-disabled',
    disabled: true,
    defaultValue: 'Kan ikke endres',
    onChange: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = await waitFor(() => canvas.getByLabelText('Deaktivert felt'));

    expect(input).toBeDisabled();
    expect(input).toHaveValue('Kan ikke endres');

    await userEvent.type(input, 'ny tekst');
    expect(input).toHaveValue('Kan ikke endres');
    expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const TestReadOnlyState: Story = {
  name: 'Test: ReadOnly State',
  args: {
    label: 'Kun lesbart felt',
    name: 'test-readonly',
    readOnly: true,
    defaultValue: 'Denne verdien er satt.',
    onChange: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = await waitFor(() => canvas.getByLabelText('Kun lesbart felt'));

    expect(input).toHaveAttribute('readonly');

    await userEvent.click(input);
    expect(input).toHaveFocus();

    await userEvent.keyboard('ny tekst');
    expect(input).toHaveValue('Denne verdien er satt.');
    expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const TestAffixes: Story = {
  name: 'Test: Prefix And Suffix',
  args: {
    label: 'Hvor mange kroner koster det per måned?',
    name: 'test-affixes',
    prefix: 'NOK',
    suffix: 'pr. mnd',
    // Storybook drops the type argument unless multiline is explicitly false.
    multiline: false,
    type: 'number',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = await waitFor(() =>
      canvas.getByLabelText('Hvor mange kroner koster det per måned?'),
    );

    expect(canvas.getByText('NOK')).toBeVisible();
    expect(canvas.getByText('pr. mnd')).toBeVisible();

    await userEvent.type(input, '150');
    expect(input).toHaveValue(150);
  },
};

export const TestCharacterCounter: Story = {
  name: 'Test: Character Counter',
  args: {
    label: 'Melding',
    name: 'test-counter',
    multiline: true,
    rows: 3,
    counter: 40,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = await waitFor(() => canvas.getByLabelText('Melding'));

    // CSS reads the counter from data-label, so there is no text node to query.
    const counter = canvasElement.querySelector('[data-field="counter"]');
    expect(counter).not.toBeNull();

    await waitFor(() => {
      expect(counter).toHaveAttribute('data-label', '40 tegn igjen');
    });

    await userEvent.type(textarea, 'Røde Kors');
    await waitFor(() => {
      expect(counter).toHaveAttribute('data-label', '31 tegn igjen');
    });

    // The counter warns about excess text without enforcing a maximum length.
    await userEvent.type(textarea, ' hjelper mennesker i nød i hele Norge idag');
    await waitFor(() => {
      expect(counter).toHaveAttribute('data-label', '11 tegn for mye');
      expect(counter).toHaveAttribute('data-state', 'over');
    });
  },
};

export const AffixStates: Story = {
  name: 'Affixes: Default, Error, Read-only And Disabled',
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--ds-size-6)' }}>
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <div key={size} data-size={size} style={{ display: 'grid', gap: 'var(--ds-size-4)' }}>
          {(['default', 'error', 'readonly', 'disabled'] as const).map((state) => (
            <div key={state} style={{ display: 'contents' }}>
              <Textfield
                label={`${size}: ${state}`}
                description="Beløp i kroner"
                defaultValue="250"
                prefix="NOK"
                suffix="pr. mnd."
                error={state === 'error' ? 'Kontroller beløpet' : undefined}
                readOnly={state === 'readonly'}
                disabled={state === 'disabled'}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const size of ['sm', 'md', 'lg']) {
      for (const state of ['default', 'error', 'readonly', 'disabled']) {
        const input = await waitFor(() => canvas.getByRole('textbox', { name: `${size}: ${state}` }));
        const group = input.closest('.ds-field-affixes')!;
        const field = input.closest('.ds-field')!;
        const affixes = group.querySelectorAll('.ds-field-affix');
        const scope = state === 'error' ? 'danger-' : 'neutral-';
        const probe = document.createElement('span');
        group.appendChild(probe);
        const tokenColor = (token: string) => {
          probe.style.color = `var(--ds-color-${token})`;
          return getComputedStyle(probe).color;
        };
        const border = state === 'readonly' ? 'neutral-border-subtle' : `${scope}border-default`;
        for (const affix of affixes) {
          expect(getComputedStyle(affix).borderTopColor).toBe(getComputedStyle(input).borderTopColor);
          expect(getComputedStyle(affix).color).toBe(tokenColor(`${scope}text-subtle`));
        }
        if (state !== 'error') expect(getComputedStyle(input).borderTopColor).toBe(tokenColor(border));
        expect(getComputedStyle(group).backgroundColor).toBe(tokenColor(`${scope}surface-tinted`));
        expect(getComputedStyle(input).backgroundColor).toBe(
          tokenColor(state === 'readonly' ? 'neutral-surface-tinted' : `${scope}surface-default`),
        );
        probe.style.paddingInline = 'var(--ds-size-4)';
        expect(getComputedStyle(input).paddingInlineStart).toBe(getComputedStyle(probe).paddingInlineStart);
        expect(getComputedStyle(field.querySelector('label')!).color).toBe(tokenColor(`${scope}text-default`));
        probe.remove();
        if (state === 'disabled') {
          expect(input).toBeDisabled();
        } else if (state === 'readonly') {
          expect(input).toHaveAttribute('readonly');
        } else {
          await userEvent.clear(input);
          await userEvent.type(input, '500');
          expect(input).toHaveValue('500');
          expect(input).toHaveFocus();
        }
      }
    }
  },
};
