import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { expect, within, userEvent } from 'storybook/test';
import { useState } from 'react';
import {
  Checkbox,
  CheckboxProps,
  Fieldset,
  useCheckboxGroup,
} from './index';
import { ValidationMessage } from '@digdir/designsystemet-react';

const meta: Meta<typeof Checkbox> = {
  title: 'Components/Checkbox',
  component: Checkbox,
  tags: ['autodocs'],
  argTypes: {
    label: {
      control: 'text',
      description: 'Checkbox label',
      defaultValue: 'Checkbox label',
    },
    description: {
      control: 'text',
      description: 'Description for field',
    },
    disabled: {
      control: 'boolean',
      description: 'Disables element',
      defaultValue: false,
    },
    readOnly: {
      control: 'boolean',
      description: 'Toggle readOnly',
      defaultValue: false,
    },
    value: {
      control: 'text',
      description: 'Value of the input element',
    },
    'data-size': {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Changes size for descendant Designsystemet components.',
      defaultValue: 'md',
    },
    'data-color': {
      control: 'select',
      options: ['primary-color-red', 'secondary-color-orange', 'secondary-color-rust', 'secondary-color-pink', 'additional-color-ocean', 'additional-color-jungle', 'neutral'],
      description: 'Changes color for descendant Designsystemet components.',
      defaultValue: 'neutral',
    },
    error: {
      control: 'text',
      description: 'Error message for field (often used with Fieldset)',
    },
    'aria-label': { control: 'text' },
    'aria-labelledby': { control: 'text' },
    checked: { control: false },
    defaultChecked: { control: false },
  } as ArgTypes<CheckboxProps>,
};

export default meta;

type Story = StoryObj<typeof Checkbox>;

export const Default: Story = {
  name: 'Example Default',
  args: {
    label: 'Jeg vil ha nyhetsbrev',
    name: 'nyhetsbrev',
    value: 'ja',
  },
};

export const WithDescription: Story = {
  name: 'Example with Description',
  args: {
    label: 'Jeg vil bli kontaktet om frivillig arbeid',
    description: 'Vi ringer deg innen en uke.',
    name: 'kontakt',
    value: 'ja',
  },
};

export const Disabled: Story = {
  name: 'Example Disabled',
  args: {
    label: 'Medlemskap (allerede valgt)',
    disabled: true,
    name: 'medlemskap',
    value: 'ja',
    checked: true,
  },
};

export const ReadOnly: Story = {
  name: 'Example ReadOnly',
  args: {
    label: 'Vilkårene er godtatt',
    readOnly: true,
    name: 'vilkar',
    value: 'ja',
    checked: true,
  },
};

export const CheckboxGroup: Story = {
  name: 'Example Group',
  render: () => {
    const [selectedValues, setSelectedValues] = useState<string[]>(['email']);
    const { getCheckboxProps } = useCheckboxGroup({
      name: 'contact-preference',
      value: selectedValues,
      onChange: setSelectedValues,
    });

    return (
      <Fieldset>
        <Fieldset.Legend>Hvordan vil du helst at vi skal kontakte deg?</Fieldset.Legend>
        <Fieldset.Description>
          Velg alle alternativene som er relevante for deg.
        </Fieldset.Description>
        <Checkbox label="E-post" {...getCheckboxProps('email')} />
        <Checkbox label="Telefon" {...getCheckboxProps('phone')} />
        <Checkbox label="SMS" {...getCheckboxProps('sms')} />
      </Fieldset>
    );
  },
};

export const CheckboxGroupWithError: Story = {
  name: 'Example Group With Error',
  render: () => {
    const [selectedValues, setSelectedValues] = useState<string[]>([]);
    const { getCheckboxProps, validationMessageProps } = useCheckboxGroup({
      name: 'contact-preference-error',
      value: selectedValues,
      onChange: setSelectedValues,
      error: selectedValues.length === 0 ? 'Velg minst ett alternativ' : undefined,
    });

    return (
      <Fieldset>
        <Fieldset.Legend>Hvordan vil du helst at vi skal kontakte deg?</Fieldset.Legend>
        <Checkbox label="E-post" {...getCheckboxProps('email')} />
        <Checkbox label="Telefon" {...getCheckboxProps('phone')} />
        <Checkbox label="SMS" {...getCheckboxProps('sms')} />
        <ValidationMessage {...validationMessageProps} />
      </Fieldset>
    );
  },
};

export const SingleWithError: Story = {
  name: 'Example Single With Error',
  render: () => {
    const [samtykke, setSamtykke] = useState(false);
    return (
      <Checkbox
        label="Jeg samtykker til at opplysningene mine lagres"
        name="samtykke"
        value="ja"
        checked={samtykke}
        onChange={(event) => setSamtykke(event.target.checked)}
        error={samtykke ? undefined : 'Du må samtykke for å gå videre'}
      />
    );
  },
};

export const TestSingleErrorClears: Story = {
  name: 'Test: Single Error Clears When Checked',
  tags: ['!autodocs'],
  render: SingleWithError.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Du må samtykke for å gå videre')).toBeVisible();
    await userEvent.click(canvas.getByLabelText('Jeg samtykker til at opplysningene mine lagres'));
    await expect(canvas.queryByText('Du må samtykke for å gå videre')).toBeNull();
  },
};

export const Indeterminate: Story = {
  name: 'Example Indeterminate',
  render: () => {
    const [selectedValues, setSelectedValues] = useState<string[]>(['nyheter', 'kurs']);
    const allValues = ['nyheter', 'arrangementer', 'kurs', 'innsamlinger'];
    const { getCheckboxProps } = useCheckboxGroup({
      name: 'indeterminate-group',
      value: selectedValues,
      onChange: setSelectedValues,
    });

    return (
      <Fieldset>
        <Fieldset.Legend>Velg innhold</Fieldset.Legend>
        <Checkbox
          label="Velg alle"
          {...getCheckboxProps({ allowIndeterminate: true })}
        />
        <div style={{ marginInlineStart: 'var(--ds-size-5)', display: 'flex', flexDirection: 'column' }}>
          {allValues.map((val) => (
            <Checkbox
              key={val}
              label={val.charAt(0).toUpperCase() + val.slice(1)}
              {...getCheckboxProps(val)}
            />
          ))}
        </div>
      </Fieldset>
    );
  },
  argTypes: {
    label: { control: false },
    description: { control: false },
    value: { control: false },
    checked: { control: false },
    defaultChecked: { control: false },
    error: { control: false },
    disabled: { control: false },
    readOnly: { control: false },
  },
};


export const TestInteraction: Story = {
  name: 'Test: Interaction',
  render: () => (
    <Fieldset>
      <Checkbox label="Option A" value="a" name="test-checkbox" />
      <Checkbox label="Option B" value="b" name="test-checkbox" />
      <Checkbox label="Disabled" value="c" name="test-checkbox" disabled />
    </Fieldset>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const checkboxA = canvas.getByRole('checkbox', { name: /option a/i });
    const checkboxB = canvas.getByRole('checkbox', { name: /option b/i });
    const checkboxDisabled = canvas.getByRole('checkbox', { name: /disabled/i });

    expect(checkboxA).not.toBeChecked();
    expect(checkboxB).not.toBeChecked();

    await userEvent.click(checkboxA);
    expect(checkboxA).toBeChecked();

    await userEvent.click(checkboxB);
    expect(checkboxA).toBeChecked();
    expect(checkboxB).toBeChecked();

    expect(checkboxDisabled).toBeDisabled();
  },
};
