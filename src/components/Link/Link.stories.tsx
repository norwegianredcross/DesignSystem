// src/components/Link/Link.stories.tsx
import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite'; // Import React for JSX
import { expect, within } from 'storybook/test';
import { Link, LinkProps } from './index';
import { Paragraph } from '@digdir/designsystemet-react';
// --- Import Icon ---
import { EnvelopeClosedIcon } from '@navikt/aksel-icons'; // Example icon for contact

const meta: Meta<typeof Link> = {
  title: 'Components/Link',
  component: Link,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Link is a clickable text or graphic for navigation, based on the anchor tag.',
      },
    },
  },
  argTypes: {
    children: {
      control: 'text',
      description: 'The content to display inside the link.',
      defaultValue: 'Gå til designsystemet',
    },
    href: {
      control: 'text',
      description: 'The URL the link points to.',
      defaultValue: 'https://designsystemet.no/',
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
      defaultValue: 'primary-color-red',
    },
    layout: {
      control: 'radio',
      options: ['inline', 'row'],
      description:
        "'inline' keeps the link in the surrounding text. 'row' puts an icon and the text on one line.",
      defaultValue: 'inline',
    },
    asChild: {
      control: 'boolean',
      description: 'Render as child element',
      defaultValue: false,
    },
    target: { control: 'text' },
    rel: { control: 'text' },
  } as ArgTypes<LinkProps>,
};

export default meta;

type Story = StoryObj<typeof Link>;

// --- Example Default ---
export const Default: Story = {
  name: 'Example Default',
  args: {
    children: 'Gå til designsystemet',
    href: 'https://designsystemet.no/',
  },
};

// Paragraph's data-size is a strict literal union since Digdir 1.21 while the
// story args are our wider Size type; only the shared members pass through.
const paragraphSizeOf = (size: unknown) =>
  size === 'sm' || size === 'md' || size === 'lg' ? size : undefined;

// --- Example Link within Text ---
export const InText: Story = {
  name: 'Example Link within Text',
  render: (args) => (
    <Paragraph data-size={paragraphSizeOf(args['data-size'])} data-color={args['data-color']}>
      Vi bruker komponenter fra et{' '}
      <Link {...args}>fantastisk designsystem</Link>.
    </Paragraph>
  ),
  args: {
    children: 'fantastisk designsystem',
    href: 'https://designsystemet.no/',
    'data-size': 'md',
    'data-color': 'neutral',
  },
};

// --- Example Link with Icon ---
export const WithIcon: Story = {
  name: 'Example Link with Icon',
  render: (args) => (
    <Link {...args}>
      {/* Add icon before text */}
      <EnvelopeClosedIcon aria-hidden style={{ marginRight: 'var(--ds-size-1, 4px)', verticalAlign: 'middle' }} />
      {args.children} {/* Use children from args */}
    </Link>
  ),
  args: {
    children: 'Kontakt oss',
    href: 'mailto:designsystem@digdir.no', // Use mailto link
    'data-size': 'md',
    'data-color': 'primary-color-red',
  },
};

// --- Example Row Layout ---
export const Row: Story = {
  name: 'Example Row Layout',
  render: (args) => (
    <div style={{ display: 'grid' }}>
      <Link {...args}>
        <EnvelopeClosedIcon aria-hidden />
        {args.children}
      </Link>
    </div>
  ),
  args: {
    children: 'Kontakt oss',
    href: 'mailto:designsystem@digdir.no',
    layout: 'row',
  },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link');
    const style = getComputedStyle(link);
    await expect(style.display).toBe('flex');
    await expect(style.alignItems).toBe('center');
  },
};

// --- Example Different Color and Size ---
export const LargeNeutral: Story = {
  name: 'Example Large Neutral',
  args: {
    children: 'Stor nøytral lenke',
    href: '#',
    'data-size': 'lg',
    'data-color': 'neutral',
  },
};

// --- Example External Link ---
export const External: Story = {
  name: 'Example External Link',
  args: {
    children: 'Ekstern Lenke (Ny Fane)',
    href: 'https://www.digdir.no/',
    target: '_blank',
    rel: 'noopener noreferrer',
  },
};

export const TestAnchorContract: Story = {
  name: 'Test: Anchor Contract',
  tags: ['!autodocs'],
  args: {
    children: 'Åpne ekstern ressurs',
    href: 'https://www.digdir.no/',
    target: '_blank',
    rel: 'noopener noreferrer',
    'data-color': 'primary-color-red',
    'data-size': 'lg',
  },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', {
      name: 'Åpne ekstern ressurs',
    });

    await expect(link).toHaveAttribute('href', 'https://www.digdir.no/');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(link).toHaveAttribute('data-color', 'primary-color-red');
    await expect(link).toHaveAttribute('data-size', 'lg');
  },
};
