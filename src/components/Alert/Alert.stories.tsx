import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from 'storybook/test';
import { Alert } from './index';

const meta = {
  title: 'Components/Alert',
  component: Alert,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    'data-color': {
      control: 'select',
      options: ['info', 'warning', 'success', 'danger'],
      description: 'The visual style of the alert.',
      table: {
        category: 'Appearance',
      },
    },
    'data-size': {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'The size of the alert.',
      table: {
        category: 'Appearance',
      },
    },
    children: {
      control: 'text',
      description: 'The content of the alert.',
    },
    title: {
      control: 'text',
      description: 'Synlig tittel øverst i varselet.',
    },
    titleLevel: {
      control: 'select',
      options: [undefined, 2, 3, 4, 5, 6],
      description:
        'Semantisk overskriftsnivå for tittelen. Uten nivå rendres tittelen som fremhevet tekst uten overskriftssemantikk.',
    },
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {
  name: 'Informasjon',
  args: {
    'data-color': 'info',
    title: 'Informasjon',
    children:
      'Har du husket å bestille passtime? Det er lange køer for å bestille pass om dagen.',
  },
};

export const Suksess: Story = {
  name: 'Suksess',
  args: {
    'data-color': 'success',
    title: 'Gratulerer!',
    children:
      'Du kan nå starte selskapet ditt. Det ser ut til at regnestykket går i pluss.',
  },
};

export const Advarsel: Story = {
  name: 'Advarsel',
  args: {
    'data-color': 'warning',
    title: 'Vi har tekniske problemer',
    children:
      'Det gjør at du kan bli avbrutt mens du fyller ut skjemaet. Vi jobber med å rette problemene.',
  },
};

export const Feilmelding: Story = {
  name: 'Feilmelding',
  args: {
    'data-color': 'danger',
    title: 'Det har skjedd en feil',
    children:
      'Vi klarer ikke å hente informasjonen du ser etter akkurat nå. Prøv igjen litt senere.',
  },
};

export const UtenTittel: Story = {
  name: 'Uten Tittel',
  args: {
    'data-color': 'info',
    children: 'Du har 7 dager igjen på å fullføre søknaden.',
  },
};

export const MedLenke: Story = {
  name: 'Med Lenke',
  args: {
    'data-color': 'warning',
    title: 'Søknadsfristen går ut om 3 dager',
  },
  render: (args) => (
    <Alert {...args}>
      Fristen for å søke opptak til utdanning er 15. april.{' '}
      <a href="#">Søk nå</a>
    </Alert>
  ),
};

export const MedOverskrift: Story = {
  name: 'Med overskrift',
  args: {
    'data-color': 'info',
    title: 'Endringer i åpningstidene',
    titleLevel: 4,
    children: 'Kontoret er stengt 24. desember.',
  },
};

export const SmallSize: Story = {
  name: 'Liten størrelse',
  args: {
    'data-color': 'info',
    'data-size': 'sm',
    title: 'Liten alert',
    children: 'Dette er en liten alert.',
  },
};

export const LargeSize: Story = {
  name: 'Stor størrelse',
  args: {
    'data-color': 'info',
    'data-size': 'lg',
    title: 'Stor alert',
    children: 'Dette er en stor alert.',
  },
};

export const TestTitleRendering: Story = {
  name: 'Test: Title Rendering',
  tags: ['!autodocs'],
  args: {
    'data-color': 'info',
    title: 'Viktig informasjon',
    children: 'Selve meldingen.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Tittelen er synlig tekst, men IKKE en overskrift uten titleLevel
    const title = canvas.getByText('Viktig informasjon');
    await expect(title).toBeVisible();
    await expect(canvas.queryByRole('heading')).not.toBeInTheDocument();

    // Tittelen skal ikke lenger lekke som native title-tooltip på rota
    const alertRoot = canvasElement.querySelector('.ds-alert');
    await expect(alertRoot).not.toHaveAttribute('title');
  },
};

export const TestTitleHeadingLevel: Story = {
  name: 'Test: Title Heading Level',
  tags: ['!autodocs'],
  args: {
    'data-color': 'warning',
    title: 'Frist nærmer seg',
    titleLevel: 3,
    children: 'Søknadsfristen er 15. april.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = canvas.getByRole('heading', { level: 3, name: 'Frist nærmer seg' });
    await expect(heading).toBeVisible();
  },
};

export const TestStaticContract: Story = {
  name: 'Test: Static Contract',
  tags: ['!autodocs'],
  args: {
    'data-color': 'danger',
    'data-size': 'lg',
    children: 'Kunne ikke lagre endringene.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const message = canvas.getByText('Kunne ikke lagre endringene.');

    await expect(message).toHaveClass('ds-alert');
    await expect(message).toHaveAttribute('data-color', 'danger');
    await expect(message).toHaveAttribute('data-size', 'lg');
  },
};

const size2 = (el: HTMLElement) => {
  const probe = document.createElement('div');
  probe.style.marginBottom = 'var(--ds-size-2)';
  el.appendChild(probe);
  const value = getComputedStyle(probe).marginBottom;
  probe.remove();
  return value;
};

export const TestPlainHtmlTitleSpacing: Story = {
  name: 'Test: Plain HTML Title Spacing',
  tags: ['!autodocs'],
  render: () => (
    <div style={{ display: 'grid', gap: '16px' }}>
      <div className="ds-alert" data-color="info">
        <h2 className="ds-heading">plain-heading-title</h2>
        <p className="ds-paragraph">Plain HTML body.</p>
      </div>
      <div className="ds-alert" data-color="info">
        <p className="ds-heading">plain-p-title</p>
        <p className="ds-paragraph">Plain HTML body.</p>
      </div>
      <div className="ds-alert" data-color="info">
        <p>Body first.</p>
        <p className="ds-heading" data-size="xs">not-first-heading</p>
      </div>
      <Alert data-color="info" title="react-title">React body.</Alert>
      <Alert data-color="info" title="react-heading-title" titleLevel={3}>
        React body.
      </Alert>
      <div className="ds-alert" data-color="info">
        <p className="ds-heading">plain-title-only</p>
      </div>
      <Alert data-color="info" title="react-title-only" />
      <Alert data-color="info" title="react-interpolated-title">
        Du har {3} ulagrede endringer.
      </Alert>
      <div className="ds-alert" data-color="info">
        <h2 className="ds-heading" data-size="lg">own-size-title</h2>
        <p className="ds-paragraph">Plain HTML body.</p>
      </div>
      <h2 className="ds-heading" data-size="lg">own-size-reference</h2>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const expected = size2(canvasElement);
    await expect(expected).not.toBe('0px');

    for (const text of ['plain-heading-title', 'plain-p-title', 'react-title', 'react-heading-title', 'react-interpolated-title']) {
      const el = c.getByText(text);
      await expect(el.style.marginBottom).toBe('');
      await expect(getComputedStyle(el).marginBottom).toBe(expected);
    }
    // The visible gap between title and body, not only the margin: a plain <p> would add its own.
    for (const text of ['plain-heading-title', 'plain-p-title']) {
      const title = c.getByText(text);
      const body = title.nextElementSibling as HTMLElement;
      const gap = body.getBoundingClientRect().top - title.getBoundingClientRect().bottom;
      await expect(`${Math.round(gap)}px`).toBe(expected);
    }
    for (const text of ['react-title', 'react-heading-title']) {
      await expect(c.getByText(text)).not.toHaveAttribute('data-size');
    }
    await expect(getComputedStyle(c.getByText('not-first-heading')).marginBottom).toBe('0px');
    // A title with its own data-size keeps that size.
    await expect(getComputedStyle(c.getByText('own-size-title')).fontSize).toBe(
      getComputedStyle(c.getByText('own-size-reference')).fontSize,
    );
    // A title with nothing under it adds no space at the bottom.
    for (const text of ['plain-title-only', 'react-title-only']) {
      await expect(getComputedStyle(c.getByText(text)).marginBottom).toBe('0px');
    }
  },
};

export const TestTitleFollowsAlertSize: Story = {
  name: 'Test: Title Follows Alert Size',
  tags: ['!autodocs'],
  render: () => (
    <div style={{ display: 'grid', gap: '16px' }}>
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <Alert key={size} data-color="info" data-size={size} title={`title-${size}`}>
          <p className="ds-paragraph">Body.</p>
        </Alert>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const fontSize = (size: string) => parseFloat(getComputedStyle(c.getByText(`title-${size}`)).fontSize);
    // Figma: 18/7, 21/8 and 24/9 px. The title scales with the Alert, and the gap is the Alert's --ds-size-2.
    await expect(fontSize('sm')).toBeLessThan(fontSize('md'));
    await expect(fontSize('md')).toBeLessThan(fontSize('lg'));
    for (const size of ['sm', 'md', 'lg']) {
      const title = c.getByText(`title-${size}`);
      const gap = title.nextElementSibling!.getBoundingClientRect().top - title.getBoundingClientRect().bottom;
      await expect(`${Math.round(gap)}px`).toBe(size2(title.parentElement!));
    }
  },
};
