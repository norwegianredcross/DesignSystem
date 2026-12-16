// src/components/Avatar/Avatar.stories.tsx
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
    variant: {
      control: 'select',
      options: ['circle', 'square'],
      description: 'The shape of the avatar.',
      defaultValue: 'circle',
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
    initials: {
      control: 'text',
      description: 'Initials to display inside the avatar.',
    },
    children: {
      control: 'text',
      description: 'Image, icon or initials to display inside the avatar.',
    },
  } as ArgTypes<AvatarProps>,
};

export default meta;

type Story = StoryObj<typeof Avatar>;

// --- Example Default ---
export const Default: Story = {
  name: 'Example Default',
  args: {
    'aria-label': 'Ola Nordmann',
  },
};

// --- Example with Initials ---
export const WithInitials: Story = {
  name: 'Example with Initials',
  args: {
    'aria-label': 'Ola Nordmann',
    children: 'ON',
  },
};

// --- Example with Image ---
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

// --- Example Square ---
export const Square: Story = {
  name: 'Example Square',
  args: {
    'aria-label': 'Ola Nordmann',
    style: { '--dsc-avatar-radius': 'var(--ds-border-radius-sm)' } as CSSProperties,
    children: 'ON',
  },
};

// --- INTERACTION TESTS ---

/**
 * Tests the text modes of the Avatar: it is exposed as role="img" named via
 * aria-label; the initials prop is carried on data-initials (rendered by
 * CSS), string children render as visible text, and an avatar without
 * children or initials still works as a labelled fallback. Size, color and
 * variant are reflected as data attributes.
 */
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

    // Every avatar is an img labelled with the person's name
    const kari = canvas.getByRole('img', { name: 'Kari Nordmann' });
    const ola = canvas.getByRole('img', { name: 'Ola Nordmann' });
    const per = canvas.getByRole('img', { name: 'Per Hansen' });
    const anne = canvas.getByRole('img', { name: 'Anne Larsen' });

    // Initials are exposed on data-initials (visualized by CSS)
    expect(kari).toHaveAttribute('data-initials', 'KN');
    // The default (circle) shape is CSS, not an attribute - only an explicit
    // variant is reflected (see anne below).

    // String children render as visible text inside the avatar
    expect(within(ola).getByText('ON')).toBeVisible();
    expect(ola).not.toHaveAttribute('data-initials');

    // Fallback: no children and no initials still yields a labelled avatar
    expect(per).not.toHaveAttribute('data-initials');
    expect(per.textContent).toBe('');

    // Size, color and shape are reflected as attributes
    expect(anne).toHaveAttribute('data-variant', 'square');
    expect(anne).toHaveAttribute('data-size', 'lg');
    expect(anne).toHaveAttribute('data-color', 'secondary-color-rust');
    expect(anne).toHaveAttribute('data-initials', 'AL');
  },
};

/**
 * Tests image mode: the avatar wrapper keeps the accessible name while the
 * inner img is decorative so the name is not announced twice.
 */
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

    // The avatar wrapper is the accessible img, named by aria-label
    const avatar = canvas.getByRole('img', { name: 'Ola Nordmann' });
    expect(avatar).toBeVisible();

    // Empty alt makes our photo decorative; no specific wrapper tag or
    // redundant aria-hidden attribute is required for that accessible result.
    const photo = within(avatar).getByAltText('');
    expect(photo).toHaveAttribute('alt', '');
    expect(photo).toHaveAttribute('src', avatarPlaceholder);

    // Exactly one accessible img is exposed (no double announcement)
    expect(canvas.getAllByRole('img')).toHaveLength(1);
  },
};
