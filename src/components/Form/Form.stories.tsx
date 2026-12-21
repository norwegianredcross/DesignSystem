import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { ArrowLeftIcon } from '@navikt/aksel-icons';
import { Form } from './index';
import { Button } from '../Button';
import { Field } from '../Field';
import { Fieldset, FieldsetLegend } from '../Fieldset';
import { Input } from '../Input';
import { Label } from '../Label';
import { Tag } from '../Tag';
import { Heading } from '../Heading';
import { ErrorSummary, ErrorSummaryHeading, ErrorSummaryItem, ErrorSummaryLink, ErrorSummaryList } from '../ErrorSummary';
import { Radio } from '../Radio';
import { ValidationMessage } from '../ValidationMessage';

const meta: Meta<typeof Form> = {
  title: 'Components/Form',
  component: Form,
  tags: ['autodocs'],
  // The examples post to /neste; in Storybook nothing is sent.
  decorators: [
    (Story) => (
      <div onSubmitCapture={(event) => event.preventDefault()}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Form lays out a form step: fields fill the column, have space between label, input and error, and buttons keep their own width.',
      },
    },
  },
};

export default meta;

type Story = StoryObj<typeof Form>;

export const Default: Story = {
  render: () => (
    <Form aria-label="Eksempel" action="/neste" method="post" style={{ maxWidth: '36rem' }} noValidate>
      <Button asChild variant="tertiary" data-color="neutral" back>
        <a href="/forrige">
          <ArrowLeftIcon aria-hidden />
          Tilbake
        </a>
      </Button>
      <Heading level={1} data-size="md">
        Dine opplysninger
      </Heading>
      <ErrorSummary>
        <ErrorSummaryHeading>For å gå videre må du rette opp følgende:</ErrorSummaryHeading>
        <ErrorSummaryList>
          <ErrorSummaryItem>
            <ErrorSummaryLink href="#epost">Skriv inn e-postadressen din</ErrorSummaryLink>
          </ErrorSummaryItem>
        </ErrorSummaryList>
      </ErrorSummary>
      <Field>
        <Label htmlFor="navn">
          Navn <Tag data-size="sm">Valgfritt</Tag>
        </Label>
        <Input id="navn" name="navn" autoComplete="name" />
      </Field>
      <Field>
        <Label htmlFor="epost">E-post</Label>
        <Input id="epost" name="epost" type="email" autoComplete="email" aria-invalid />
        <ValidationMessage>Skriv inn e-postadressen din</ValidationMessage>
      </Field>
      <Fieldset>
        <FieldsetLegend>
          Hvordan vil du bli kontaktet? <Tag data-size="sm">Valgfritt</Tag>
        </FieldsetLegend>
        <Radio name="kontakt" value="epost" label="På e-post" />
        <Radio name="kontakt" value="sms" label="På SMS" />
      </Fieldset>
      <Button type="submit">Neste</Button>
    </Form>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const form = canvasElement.querySelector('form') as HTMLFormElement;
    await expect(getComputedStyle(form).display).toBe('grid');

    // Fields and the error summary fill the column; the button keeps its own width.
    const summary = canvasElement.querySelector('.ds-error-summary') as HTMLElement;
    await expect(getComputedStyle(summary).justifySelf).toBe('stretch');
    const submit = canvas.getByRole('button', { name: 'Neste' });
    await expect(submit.getBoundingClientRect().width).toBeLessThan(form.getBoundingClientRect().width / 2);

    // A label holding the «Valgfritt» tag spans the field, with the tag in the row.
    const label = canvasElement.querySelector('label:has(> .ds-tag)') as HTMLElement;
    await expect(getComputedStyle(label).display).toBe('flex');

    // The back button is pulled out to the left so its arrow lines up with the title.
    const back = canvas.getByRole('link', { name: 'Tilbake' });
    await expect(getComputedStyle(back).marginInlineStart).not.toBe('0px');
  },
};
