import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { expect, within, userEvent, waitFor, fn } from 'storybook/test';
import { Card, CardProps, CardBlock } from './index';
import {
  Heading,
  Field,
  Label,
  Select,
  Textfield,
  Paragraph,
  Button,
} from '@digdir/designsystemet-react';
import { TrashFillIcon, PlusIcon } from '@navikt/aksel-icons';
import cat1 from '../../assets/images/person.png';

const meta: Meta<typeof Card> = {
  title: 'Components/Card',
  component: Card,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'tinted'],
      description: 'Change the background color of the card.',
      defaultValue: 'default',
    },
    'data-color': {
      control: 'select',
      options: ['primary-color-red', 'secondary-color-orange', 'secondary-color-rust', 'secondary-color-pink', 'additional-color-ocean', 'additional-color-jungle', 'neutral'],
      description: 'Changes color for descendant Designsystemet components.',
      defaultValue: 'neutral',
    },
    'data-size': {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Changes size for descendant Designsystemet components.',
      defaultValue: 'md',
    },
    asChild: {
      control: 'boolean',
      description: 'Render as child element (e.g., <a> or <button>)',
      defaultValue: false,
    },
    children: {
      control: false,
      description: 'Card content (ReactNode)',
    },
  } as ArgTypes<CardProps>,
};

export default meta;

type Story = StoryObj<typeof Card>;

export const Default: Story = {
  render: (args) => (
    <Card {...args}>
      <CardBlock>
        <h3>Bli frivillig</h3>
        <p>
          Finn en aktivitet i lokalforeningen din og bli med som frivillig.
        </p>
      </CardBlock>
      <CardBlock>
        <p>Over 40 000 frivillige er med i dag.</p>
      </CardBlock>
      <CardBlock>
        <small>Oppdatert i år</small>
      </CardBlock>
    </Card>
  ),
  args: {
    'data-color': 'neutral',
    variant: 'default',
  },
};

export const Tinted: Story = {
  render: (args) => (
    <Card {...args}>
      <CardBlock>
        <h3>Tinted Card</h3>
        <p>This card uses the tinted variant.</p>
      </CardBlock>
    </Card>
  ),
  args: {
    'data-color': 'primary-color-red',
    variant: 'tinted',
  },
};

export const WithImage: Story = {
    name: 'Example with Image',
    render: (args) => (
      <Card {...args} style={{ maxWidth: '300px' }}>
        <CardBlock>
          <img
            src="https://picsum.photos/seed/storybook/300/200"
            alt="Random placeholder image"
            style={{ width: '100%', display: 'block', aspectRatio: '3 / 2', objectFit: 'cover' }}
          />
        </CardBlock>
        <CardBlock>
          <h3>Card with Image</h3>
          <p>The image uses an online placeholder.</p>
        </CardBlock>
      </Card>
    ),
    args: {
      'data-color': 'neutral',
    },
  };
  

export const AsLink: Story = {
  render: (args) => <Card {...args} style={{ maxWidth: '300px' }} />,
  args: {
    asChild: true,
    children: (
      <a href="https://designsystemet.no/">
        <h3>Finn lokalforeningen din</h3>
        <p>Hele kortet er en lenke.</p>
      </a>
    ),
    'data-color': 'secondary-color-rust',
    variant: 'tinted',
  },
};

export const AsButton: Story = {
  render: (args) => <Card {...args} style={{ maxWidth: '300px' }} />,
  args: {
    asChild: true,
    children: (
      // HTML allows only phrasing content inside a button.
      <button type="button" onClick={() => alert('Card clicked!')}>
        Legg til et nytt kort
      </button>
    ),
    'data-color': 'additional-color-ocean',
  },
};

export const ComposedContent: Story = {
  render: (args) => (
    <Card {...args}>
      <CardBlock>
        <h3>Førstehjelpskurs</h3>
        <p>Lær grunnleggende førstehjelp på tre timer.</p>
        <div style={{ marginTop: 'var(--ds-size-4, 16px)' }}>
          <Button variant="primary" data-size="sm">
            Meld deg på
          </Button>
        </div>
      </CardBlock>
      <CardBlock>
        <small>Kurset er gratis</small>
      </CardBlock>
    </Card>
  ),
  args: {
    'data-color': 'neutral',
    variant: 'tinted',
  },
};

export const ComplexComposition: Story = {
  name: 'Example Complex Composition',
  render: (args) => {
    const options = [
      { value: 'leder', label: 'Daglig leder' },
      { value: 'medlem', label: 'Styremedlem' },
      { value: 'ansatt', label: 'Ansatt' },
    ];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: '400px' }}>
        <Card {...args}>
          <CardBlock>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Heading level={3} data-size="xs">Rolle 1</Heading>
              <Button variant="secondary" data-color="danger" data-size="sm">
                <TrashFillIcon aria-hidden />
                Fjern
              </Button>
            </div>
          </CardBlock>
          <CardBlock>
            <Field>
              <Label htmlFor="rolle-select">Velg rolle</Label>
              <Select id="rolle-select">
                {options.map(({ value, label }, index) => (
                  <Select.Option key={index} value={value}>
                    {label}
                  </Select.Option>
                ))}
              </Select>
            </Field>
            <Textfield label="Fødsels- eller d-nummer" />
            <Textfield label="Etternavn" />
          </CardBlock>
          <CardBlock>
            <Button variant="secondary" data-color="primary-color-red" data-size="sm">
              Legg til rolle
              <PlusIcon aria-hidden style={{ marginLeft: '4px' }}/>
            </Button>
          </CardBlock>
        </Card>

        <Card data-color="neutral">
          <CardBlock>
            <img src={cat1} alt="katt" style={{ width: '100%', display: 'block' }}/>
          </CardBlock>
          <CardBlock>
            <Heading level={3} data-size="sm">Nøytralt kort</Heading>
            <Paragraph>
              Finn en aktivitet i lokalforeningen din og bli med som frivillig.
            </Paragraph>
          </CardBlock>
        </Card>
      </div>
    );
  },
  args: {
    'data-color': 'primary-color-red',
    'data-size': 'md',
    variant: 'default',
  },
  argTypes: {
     asChild: { control: false },
     children: { control: false },
  }
};


export const TestCardAsButton: Story = {
  name: 'Test: Card As Button Keyboard Operable',
  render: (args) => (
    <Card {...args} style={{ maxWidth: '320px' }}>
      <button type="button">Meld deg som frivillig</button>
    </Card>
  ),
  args: {
    asChild: true,
    'data-color': 'additional-color-ocean',
    onClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    const cardButton = canvas.getByRole('button', {
      name: /Meld deg som frivillig/,
    });
    expect(cardButton).toHaveClass('ds-card');
    expect(cardButton.tagName).toBe('BUTTON');

    await userEvent.tab();
    expect(cardButton).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    expect(args.onClick).toHaveBeenCalledTimes(1);
    await userEvent.keyboard(' ');
    expect(args.onClick).toHaveBeenCalledTimes(2);

    await userEvent.click(cardButton);
    expect(args.onClick).toHaveBeenCalledTimes(3);
  },
};

export const TestCardClickDelegation: StoryObj<{
  onNavigate: () => void;
  onReadMore: () => void;
}> = {
  name: 'Test: Card Click Delegates To Heading Link',
  render: (args) => (
    <Card style={{ maxWidth: '320px' }} data-color="neutral">
      <CardBlock>
        <h3>
          <a
            href="#gi-et-bidrag"
            onClick={(event) => {
              event.preventDefault();
              args.onNavigate?.();
            }}
          >
            Gi et bidrag
          </a>
        </h3>
        <Paragraph>Din støtte gjør at vi kan hjelpe flere mennesker i nød.</Paragraph>
      </CardBlock>
      <CardBlock>
        <Button
          variant="secondary"
          data-size="sm"
          onClick={() => args.onReadMore?.()}
        >
          Les mer
        </Button>
      </CardBlock>
    </Card>
  ),
  args: {
    onNavigate: fn(),
    onReadMore: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const card = canvasElement.querySelector('.ds-card') as HTMLElement;
    const link = canvas.getByRole('link', { name: 'Gi et bidrag' });

    await waitFor(() => {
      expect(link).toHaveAttribute('id');
      expect(card).toHaveAttribute('data-clickdelegatefor', link.id);
    });

    await userEvent.click(canvas.getByText(/Din støtte gjør at vi kan hjelpe/));
    expect(args.onNavigate).toHaveBeenCalledTimes(1);
    expect(args.onReadMore).not.toHaveBeenCalled();

    // Nested controls must not activate the card link.
    await userEvent.click(canvas.getByRole('button', { name: 'Les mer' }));
    expect(args.onReadMore).toHaveBeenCalledTimes(1);
    expect(args.onNavigate).toHaveBeenCalledTimes(1);

    await userEvent.click(link);
    expect(args.onNavigate).toHaveBeenCalledTimes(2);
  },
};

export const TestStaticCardStructure: Story = {
  name: 'Test: Static Card Structure',
  render: (args) => (
    <Card {...args} style={{ maxWidth: '320px' }}>
      <CardBlock>
        <h3>Om Røde Kors</h3>
        <p>Røde Kors er en frivillig, medlemsstyrt organisasjon.</p>
      </CardBlock>
      <CardBlock>
        <p>Vi er til stede i lokalsamfunn over hele landet.</p>
      </CardBlock>
      <CardBlock>
        <small>Sist oppdatert 2026</small>
      </CardBlock>
    </Card>
  ),
  args: {
    'data-color': 'neutral',
    variant: 'tinted',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = canvasElement.querySelector('.ds-card') as HTMLElement;

    expect(card).not.toHaveAttribute('tabindex');
    expect(card).not.toHaveAttribute('role');
    expect(card).not.toHaveAttribute('data-clickdelegatefor');

    await userEvent.tab();
    expect(card).not.toHaveFocus();
    expect(card.contains(document.activeElement)).toBe(false);

    const blocks = card.querySelectorAll(':scope > .ds-card__block');
    expect(blocks).toHaveLength(3);
    expect(canvas.getByRole('heading', { level: 3, name: 'Om Røde Kors' })).toBeVisible();
    expect(canvas.getByText(/til stede i lokalsamfunn/)).toBeVisible();
    expect(canvas.getByText('Sist oppdatert 2026')).toBeVisible();
  },
};

export const WithHeading: Story = {
  name: 'Example with Heading',
  tags: ['!autodocs'],
  render: (args) => (
    <Card {...args} style={{ maxWidth: '360px' }}>
      <CardBlock>
        <Heading level={3} data-size="sm">
          <a href="#kort">Kortets overskrift</a>
        </Heading>
        <Paragraph>Teksten under overskriften har litt luft over seg.</Paragraph>
      </CardBlock>
    </Card>
  ),
  args: { 'data-color': 'neutral', variant: 'tinted' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole('link', { name: 'Kortets overskrift' });
    const heading = link.closest('.ds-heading') as HTMLElement;
    await expect(getComputedStyle(heading).textDecorationLine).toBe('none');
    await expect(getComputedStyle(link).textDecorationLine).toBe('none');
    await expect(getComputedStyle(link).color).toBe(getComputedStyle(heading).color);
    // The hover underline depends on click delegation to the heading link.
    await waitFor(() =>
      expect(canvasElement.querySelector('.ds-card')).toHaveAttribute('data-clickdelegatefor'),
    );
  },
};

export const WithHeadingNotClickable: Story = {
  name: 'Example with Heading, not clickable',
  tags: ['!autodocs'],
  render: (args) => (
    <Card {...args} style={{ maxWidth: '360px' }}>
      <CardBlock>
        <Heading level={3} data-size="sm">
          Kortets overskrift
        </Heading>
        <Paragraph>Uten lenke i overskriften understrekes den ikke ved hover.</Paragraph>
      </CardBlock>
    </Card>
  ),
  args: { 'data-color': 'neutral', variant: 'tinted' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.ds-card')).not.toHaveAttribute('data-clickdelegatefor');
  },
};

export const TestHeadingSize: Story = {
  name: 'Test: Heading Size In Card',
  tags: ['!autodocs'],
  render: (args) => (
    <div style={{ display: 'grid', gap: '1rem', maxWidth: '360px' }}>
      <Card {...args}>
        <CardBlock>
          <Heading level={3}>Uten størrelse</Heading>
        </CardBlock>
      </Card>
      <Card {...args}>
        <CardBlock>
          <Heading level={3} data-size="xs">
            Størrelse xs
          </Heading>
        </CardBlock>
      </Card>
      <Heading level={3} data-size="sm">
        Referanse sm
      </Heading>
      <Heading level={3} data-size="xs">
        Referanse xs
      </Heading>
    </div>
  ),
  args: { 'data-color': 'neutral', variant: 'tinted' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const size = (text: string) => getComputedStyle(canvas.getByText(text)).fontSize;
    await expect(size('Uten størrelse')).toBe(size('Referanse sm'));
    await expect(size('Størrelse xs')).toBe(size('Referanse xs'));
  },
};
