import type { Meta, StoryObj, ArgTypes } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import { useState } from 'react'; 
import { Radio, RadioProps, Fieldset, useRadioGroup } from './index'; 
import { ValidationMessage } from '@digdir/designsystemet-react'; 

const meta: Meta<typeof Radio> = {
  title: 'Components/Radio/Advanced',
  component: Radio,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Radio buttons allow users to select one option from a set. Use Fieldset for grouping.',
      },
    },
  },
  argTypes: {
    label: {
      control: 'text',
      description: 'Radio label',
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
      description: 'Error message for field (often used with Fieldset/hook)',
    },
    'aria-label': { control: 'text' },
    'aria-labelledby': { control: 'text' },
    checked: { control: false },
    defaultChecked: { control: false },
    name: { control: false }, 
  } as ArgTypes<RadioProps>,
};

export default meta;

type Story = StoryObj<typeof Radio>;

// --- Single Radio  ---
export const Single: Story = {
  render: (args) => (
    <Fieldset>
      <Fieldset.Legend>Velg et alternativ</Fieldset.Legend>
      <Radio {...args} />
    </Fieldset>
  ),
  args: {
    label: 'Enkeltvalg',
    value: 'single_option',
    name: 'single-radio-group', 
  },
};

// --- Radio Group Example ---
export const RadioGroup: Story = {
  render: (args) => {
    const [selectedValue, setSelectedValue] = useState<string>('jordbaer');
    const { getRadioProps } = useRadioGroup({
      name: 'ice-cream-flavor',
      value: selectedValue,
      onChange: (nextValue) => setSelectedValue(nextValue),
      disabled: args.disabled,
      readOnly: args.readOnly,
    });

    // useRadioGroup sets `checked` through a ref, after the page has loaded; defaultChecked puts the starting
    // choice in the server HTML too.
    const radio = (value: string) => getRadioProps({ value, defaultChecked: value === selectedValue });

    return (
      <Fieldset>
        <Fieldset.Legend>Hvilken iskremsmak liker du best?</Fieldset.Legend>
        <Fieldset.Description>
          Velg din favorittsmak blant alternativene.
        </Fieldset.Description>
        <Radio
          label="Vanilje"
          {...radio('vanilje')}
          data-size={args['data-size']} 
          data-color={args['data-color']}
        />
        <Radio
          label="Jordbær"
          description="Jordbær er best"
          {...radio('jordbaer')}
          data-size={args['data-size']}
          data-color={args['data-color']}
        />
        <Radio
          label="Sjokolade"
          {...radio('sjokolade')}
          data-size={args['data-size']}
          data-color={args['data-color']}
        />
        <Radio
          label="Jeg spiser ikke iskrem"
          {...radio('ingen')}
          data-size={args['data-size']}
          data-color={args['data-color']}
        />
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
    disabled: { control: 'boolean', defaultValue: false },
    readOnly: { control: 'boolean', defaultValue: false },
    'data-size': { control: 'select', options: ['sm', 'md', 'lg'] },
    'data-color': { control: 'select', options: ['primary-color-red', 'neutral'] }, 
  },
  args: {
    disabled: false,
    readOnly: false,
    'data-size': 'md',
  },
};

// --- Radio Group with Error ---
export const WithError: Story = {
  render: () => {
    const [selectedValue, setSelectedValue] = useState<string>('');
    const { getRadioProps, validationMessageProps } = useRadioGroup({
      name: 'ice-cream-error',
      value: selectedValue,
      onChange: setSelectedValue,
      error: selectedValue ? undefined : 'Velg en smak',
    });

    return (
      <Fieldset>
        <Fieldset.Legend>Hvilken iskremsmak liker du best?</Fieldset.Legend>
        <Fieldset.Description>
          Velg din favorittsmak blant alternativene.
        </Fieldset.Description>
        <Radio label="Vanilje" {...getRadioProps('vanilje')} />
        <Radio label="Jordbær" {...getRadioProps('jordbaer')} />
        <Radio label="Sjokolade" {...getRadioProps('sjokolade')} />
        <ValidationMessage {...validationMessageProps} />
      </Fieldset>
    );
  },
  name: 'Group with Error',
};

export const TestGroupErrorClears: Story = {
  name: 'Test: Group Error Clears On Choice',
  tags: ['!autodocs'],
  render: WithError.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Velg en smak')).toBeVisible();
    await userEvent.click(canvas.getByLabelText('Jordbær'));
    await expect(canvas.queryByText('Velg en smak')).toBeNull();
    await expect(canvas.getByLabelText('Jordbær')).not.toHaveAttribute('aria-invalid', 'true');
  },
};

// --- Inline Example ---
export const Inline: Story = {
  render: (args) => {
    const [selectedValue, setSelectedValue] = useState<string>('ja');
    const { getRadioProps } = useRadioGroup({
      name: 'contact-inline',
      value: selectedValue,
      onChange: setSelectedValue,
    });

    const radio = (value: string) => getRadioProps({ value, defaultChecked: value === selectedValue });

    return (
      <Fieldset>
        <Fieldset.Legend>Vil du bli kontaktet?</Fieldset.Legend>
        <Fieldset.Description>
          Bekreft om du ønsker å bli kontaktet per e-post.
        </Fieldset.Description>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Radio label="Ja" {...radio('ja')} data-size={args['data-size']} />
          <Radio label="Nei" {...radio('nei')} data-size={args['data-size']} />
        </div>
      </Fieldset>
    );
  },
  args: {
    'data-size': 'md',
  },
};
