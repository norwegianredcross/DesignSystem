import type { CSSProperties } from 'react';
import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { Avatar, AvatarProps } from './index';
import avatarPlaceholder from '../../assets/images/person2.jpg';

const meta: Meta<typeof Avatar> = {
  title: 'Components/Avatar',
  component: Avatar,
  tags: ['autodocs'],
  argTypes: {
    'aria-label': {
      control: 'text',
      description: 'The name of the person the avatar represents.',
      defaultValue: 'Ola Nordmann',
    },
    'data-color': {
      control: 'select',
      options: ['primary-color-red', 'secondary-color-orange', 'secondary-color-rust', 'secondary-color-pink', 'additional-color-ocean', 'additional-color-jungle', 'neutral'],
      description: 'Color variant.',
      defaultValue: 'primary-color-red',
    },
    'data-size': {
      control: 'select',
      options: ['xs', 'sm', 'md', 'lg'],
      description: 'Size of the avatar.',
      defaultValue: 'md',
    },
    children: {
      control: 'text',
      description: 'Image, icon or initials to display inside the avatar.',
    },
  } as ArgTypes<AvatarProps>,
};

export default meta;

type Story = StoryObj<typeof Avatar>;

export const Default: Story = {
  name: 'Example Default',
  args: {
    'aria-label': 'Ola Nordmann',
  },
};

export const WithInitials: Story = {
  name: 'Example with Initials',
  args: {
    'aria-label': 'Ola Nordmann',
    children: 'ON',
  },
};

export const WithImage: Story = {
  name: 'Example with Image',
  args: {
    'aria-label': 'Ola Nordmann',
    children: (
      <img
        src={avatarPlaceholder}
        alt="" 
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
    ),
  },
};

export const Square: Story = {
  name: 'Example Square',
  args: {
    'aria-label': 'Ola Nordmann',
    style: { '--dsc-avatar-radius': 'var(--ds-border-radius-sm)' } as CSSProperties,
    children: 'ON',
  },
};


export const TestInitialsAndAttributes: Story = {
  name: 'Test: Initials, Fallback And Attributes',
  render: () => (
    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
      <Avatar aria-label="Kari Nordmann" initials="KN" />
      <Avatar aria-label="Ola Nordmann">ON</Avatar>
      <Avatar aria-label="Per Hansen" />
      <Avatar
        aria-label="Anne Larsen"
        initials="AL"
        variant="square"
        data-size="lg"
        data-color="secondary-color-rust"
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const kari = canvas.getByRole('img', { name: 'Kari Nordmann' });
    const ola = canvas.getByRole('img', { name: 'Ola Nordmann' });
    const per = canvas.getByRole('img', { name: 'Per Hansen' });
    const anne = canvas.getByRole('img', { name: 'Anne Larsen' });

    // CSS renders the initials from data-initials.
    expect(kari).toHaveAttribute('data-initials', 'KN');

    expect(within(ola).getByText('ON')).toBeVisible();
    expect(ola).not.toHaveAttribute('data-initials');

    expect(per).not.toHaveAttribute('data-initials');
    expect(per.textContent).toBe('');

    // Digdir draws the default circle in CSS without a data-variant attribute.
    expect(anne).toHaveAttribute('data-variant', 'square');
    expect(anne).toHaveAttribute('data-size', 'lg');
    expect(anne).toHaveAttribute('data-color', 'secondary-color-rust');
    expect(anne).toHaveAttribute('data-initials', 'AL');
  },
};

export const TestImageMode: Story = {
  name: 'Test: Image Mode Accessibility',
  render: () => (
    <Avatar aria-label="Ola Nordmann">
      <img
        src={avatarPlaceholder}
        alt=""
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
    </Avatar>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const avatar = canvas.getByRole('img', { name: 'Ola Nordmann' });
    expect(avatar).toBeVisible();

    // Empty alt text keeps screen readers from announcing the name twice.
    const photo = within(avatar).getByAltText('');
    expect(photo).toHaveAttribute('alt', '');
    expect(photo).toHaveAttribute('src', avatarPlaceholder);

    expect(canvas.getAllByRole('img')).toHaveLength(1);
  },
};
