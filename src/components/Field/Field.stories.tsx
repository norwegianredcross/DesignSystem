import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { expect, within, userEvent, waitFor } from 'storybook/test';
import { Field, FieldProps, FieldDescription, FieldCounter } from './index';
import {
  Field as DigDirField,
  Input,
  Label,
  Textarea,
  Select,
  ValidationMessage,
} from '@digdir/designsystemet-react';

const meta: Meta<typeof Field> = {
  title: 'Components/Field',
  component: Field,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Field is used to structure form elements with labels, descriptions, errors, prefixes, suffixes, and counters.',
      },
    },
  },
  argTypes: {
    position: {
      control: 'select',
      options: ['start', 'end'],
      description: 'Position of toggle inputs (radio, checkbox, switch)',
      defaultValue: 'start',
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
      description: 'Text fields, Select and Textarea stay neutral; data-color only colours focus and checked controls.',
    },
    children: {
      control: false,
      description:
        'Field content, typically Label, Input, Textarea or Select, with FieldDescription and ValidationMessage.',
    },
  } as ArgTypes<FieldProps>,
};

export default meta;

type Story = StoryObj<typeof Field>;

export const DefaultTextfield: Story = {
  name: 'Example Basic',
  render: (args) => (
    <Field {...args}>
      <Label id="textfield-default-label" htmlFor="textfield-default">
        Label
      </Label>
      <FieldDescription>Short description for the field</FieldDescription>
      <Input
        id="textfield-default"
        placeholder="Enter text..."
      />
      <ValidationMessage>Error message</ValidationMessage>
    </Field>
  ),
  args: {
    'data-size': 'md',
  },
};

export const WithCounter: Story = {
  name: 'Example with Counter',
  render: (args) => (
    <Field {...args}>
      <Label id="textarea-counter-label" htmlFor="textarea-counter">
        Legg til en beskrivelse
      </Label>
      <Textarea
        id="textarea-counter"
        maxLength={50}
        rows={3}
        aria-labelledby="textarea-counter-label"
      />
      <FieldCounter limit={50} />
    </Field>
  ),
  args: {
    'data-size': 'md',
  },
};


export const AffixExamples: Story = {
  name: 'Example Affixes',
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }} data-color={args['data-color']}>
      <>
        <Label id="affix-example1-label" htmlFor="affix-example1">
          Hvor mange kroner koster det per måned?
        </Label>
        <Field data-size={args['data-size']} style={{ display: 'inline-block', width: 'max-content', maxWidth: '100%' }}>
          <DigDirField.Affixes>
            <DigDirField.Affix>NOK</DigDirField.Affix>
            <Input
              id="affix-example1"
              type="number"
              aria-labelledby="affix-example1-label"
            />
            <DigDirField.Affix>pr. mnd.</DigDirField.Affix>
          </DigDirField.Affixes>
        </Field>
      </>

      <>
        <Label id="affix-example2-label" htmlFor="affix-example2">
          Hvor mange kilo veier eplene du har valgt?
        </Label>
        <Field data-size={args['data-size']} style={{ display: 'inline-block', width: 'max-content', maxWidth: '100%' }}>
          <DigDirField.Affixes>
            <Textarea
              id="affix-example2"
              rows={2}
              aria-labelledby="affix-example2-label"
            />
            <DigDirField.Affix>KG</DigDirField.Affix>
          </DigDirField.Affixes>
        </Field>
      </>

      <>
        <Label id="affix-example3-label" htmlFor="affix-example3">
          Hvor mange kroner koster det?
        </Label>
        <Field data-size={args['data-size']} style={{ display: 'inline-block', width: 'max-content', maxWidth: '100%' }}>
          <DigDirField.Affixes>
            <DigDirField.Affix>NOK</DigDirField.Affix>
            <Select id="affix-example3" aria-labelledby="affix-example3-label">
              <Select.Option value="-1">Velg &hellip;</Select.Option>
              <Select.Option value="10">10</Select.Option>
              <Select.Option value="20">20</Select.Option>
              <Select.Option value="30">30</Select.Option>
            </Select>
          </DigDirField.Affixes>
        </Field>
      </>

      <>
        <Label id="affix-example4-label" htmlFor="affix-example4">
          No affix
        </Label>
        <Field data-size={args['data-size']}>
          <Input id="affix-example4" />
        </Field>
      </>

      <>
        <Label id="affix-example5-label" htmlFor="affix-example5">
          No affix and small size
        </Label>
        <Field data-size="sm">
          <Input id="affix-example5" />
        </Field>
      </>

      <>
        <Label id="affix-example6-label" htmlFor="affix-example6">
          No affix and large size
        </Label>
        <Field data-size="lg">
          <Input id="affix-example6" />
        </Field>
      </>

      <>
        <Label id="affix-example7-label" htmlFor="affix-example7">
          Affix and small size
        </Label>
        <Field data-size="sm" style={{ display: 'inline-block', width: 'max-content', maxWidth: '100%' }}>
          <DigDirField.Affixes>
            <DigDirField.Affix>NOK</DigDirField.Affix>
            <Input id="affix-example7" aria-labelledby="affix-example7-label" />
            <DigDirField.Affix>pr. mnd.</DigDirField.Affix>
          </DigDirField.Affixes>
        </Field>
      </>

      <>
        <Label id="affix-example8-label" htmlFor="affix-example8">
          Affix and large size
        </Label>
        <Field data-size="lg" style={{ display: 'inline-block', width: 'max-content', maxWidth: '100%' }}>
          <DigDirField.Affixes>
            <DigDirField.Affix>NOK</DigDirField.Affix>
            <Input id="affix-example8" aria-labelledby="affix-example8-label" />
            <DigDirField.Affix>pr. mnd.</DigDirField.Affix>
          </DigDirField.Affixes>
        </Field>
      </>
    </div>
  ),
  args: {
    'data-size': 'md',
  },
  argTypes: {
    position: { control: false },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const groups = canvasElement.querySelectorAll('.ds-field-affixes');
    expect(groups.length).toBeGreaterThan(0);

    for (const group of groups) {
      expect(group.querySelector('.ds-field-affixes')).toBeNull();
      const first = group.firstElementChild!;
      const last = group.lastElementChild!;
      const wrapperStyle = getComputedStyle(group);
      expect(getComputedStyle(first).borderTopLeftRadius).toBe(wrapperStyle.borderTopLeftRadius);
      expect(getComputedStyle(last).borderTopRightRadius).toBe(wrapperStyle.borderTopRightRadius);
      for (const child of Array.from(group.children)) {
        if (child !== first) expect(getComputedStyle(child).borderTopLeftRadius).toBe('0px');
        if (child !== last) expect(getComputedStyle(child).borderTopRightRadius).toBe('0px');
      }
    }

    const amount = canvas.getByRole('spinbutton', { name: 'Hvor mange kroner koster det per måned?' });
    await userEvent.type(amount, '250');
    expect(amount).toHaveValue(250);
    expect(amount).toHaveFocus();
  },
};


export const TestCompositionWiring: Story = {
  name: 'Test: Label, Description And Validation Wiring',
  render: (args) => (
    <Field {...args}>
      <Label>Fullt navn</Label>
      <FieldDescription>Skriv både fornavn og etternavn</FieldDescription>
      <Input />
      <ValidationMessage>Du må fylle ut navn</ValidationMessage>
    </Field>
  ),
  args: {
    'data-size': 'md',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // The ds-field element associates labels with inputs asynchronously.
    const input = await waitFor(() => canvas.getByLabelText('Fullt navn'));
    const label = canvas.getByText('Fullt navn');
    expect(input).toHaveAttribute('id');
    expect(label).toHaveAttribute('for', input.id);

    const description = canvas.getByText('Skriv både fornavn og etternavn');
    const validation = canvas.getByText('Du må fylle ut navn');
    await waitFor(() => {
      expect(description).toHaveAttribute('id');
      expect(validation).toHaveAttribute('id');
      const describedBy = input.getAttribute('aria-describedby') ?? '';
      expect(describedBy).toContain(description.id);
      expect(describedBy).toContain(validation.id);
    });

    await waitFor(() => {
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    await userEvent.click(label);
    expect(input).toHaveFocus();

    await userEvent.type(input, 'Frodo Baggins');
    expect(input).toHaveValue('Frodo Baggins');
  },
};

// Leave maxLength unset so users can exceed the counter limit.
export const TestCounterCountsDown: Story = {
  name: 'Test: Counter Counts Down While Typing',
  render: (args) => (
    <Field {...args}>
      <Label>Kort melding</Label>
      <Textarea rows={3} />
      <FieldCounter limit={25} />
    </Field>
  ),
  args: {
    'data-size': 'md',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = await waitFor(() => canvas.getByLabelText('Kort melding'));

    // CSS displays the counter text from data-label.
    const counter = canvasElement.querySelector('[data-field="counter"]');
    expect(counter).not.toBeNull();

    await waitFor(() => {
      expect(counter).toHaveAttribute('data-label', '25 tegn igjen');
      expect(counter).toHaveAttribute('data-state', 'under');
    });

    await userEvent.type(textarea, 'Røde Kors');
    await waitFor(() => {
      expect(counter).toHaveAttribute('data-label', '16 tegn igjen');
    });

    await userEvent.type(textarea, ' i hele Norge, hver eneste dag');
    await waitFor(() => {
      expect(counter).toHaveAttribute('data-label', '14 tegn for mye');
      expect(counter).toHaveAttribute('data-state', 'over');
    });
  },
};
