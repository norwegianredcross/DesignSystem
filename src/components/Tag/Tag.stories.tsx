import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { Tag, TagProps } from './index'; 

const meta: Meta<typeof Tag> = {
  title: 'Components/Tag',
  component: Tag,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Tags are static labels used to categorize elements or communicate status, progress, or process.',
      },
    },
    layout: 'centered', 
  },
  argTypes: {
    children: {
      control: 'text',
      description: 'The text content of the tag.',
      defaultValue: 'New',
    },
    'data-size': {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Changes size for descendant Designsystemet components.',
      defaultValue: 'md',
    },
    'data-color': {
      control: 'select',
      options: [
        'neutral', 'success', 'warning', 'danger', 'info',
        'primary-color-red', 'secondary-color-orange', 'secondary-color-rust', 'secondary-color-pink',
        'additional-color-ocean', 'additional-color-jungle'
      ],
      description: 'Change the color scheme of the tag.',
      defaultValue: 'neutral',
    },
    shape: { table: { disable: true } },
  } as ArgTypes<TagProps>,
};

export default meta;

type Story = StoryObj<typeof Tag>;

// --- Basic Example ---
export const Default: Story = {
  args: {
    children: 'Beta',
    'data-color': 'info',
    'data-size': 'md',
  },
};

// --- Size Variants ---
export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
      <Tag data-size="sm" data-color={args['data-color']}>sm</Tag>
      <Tag data-size="md" data-color={args['data-color']}>md</Tag>
      <Tag data-size="lg" data-color={args['data-color']}>lg</Tag>
    </div>
  ),
  args: {
    'data-color': 'neutral',
  },
  argTypes: {
    'data-size': { control: false },
    children: { control: false }, 
  },
};

// --- Color Variants ---
export const Colors: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
      <Tag data-color="neutral" data-size={args['data-size']}>neutral</Tag>
      <Tag data-color="success" data-size={args['data-size']}>success</Tag>
      <Tag data-color="warning" data-size={args['data-size']}>warning</Tag>
      <Tag data-color="danger" data-size={args['data-size']}>danger</Tag>
      <Tag data-color="info" data-size={args['data-size']}>info</Tag>
      <Tag data-color="secondary-color-rust" data-size={args['data-size']}>secondary-color-rust</Tag>
      <Tag data-color="additional-color-ocean" data-size={args['data-size']}>additional-color-ocean</Tag>
      <Tag data-color="additional-color-jungle" data-size={args['data-size']}>additional-color-jungle</Tag>
      <Tag data-color="primary-color-red" data-size={args['data-size']}>primary-color-red</Tag>
    </div>
  ),
  args: {
    'data-size': 'md',
  },
  argTypes: {
    'data-color': { control: false },
    children: { control: false }, 
  },
};

// --- Activity-card example: two tags side by side ---
export const ActivityCardTags: Story = {
  name: 'Activity card tags',
  render: () => (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
      <Tag data-color="info">Behov</Tag>
      <Tag data-color="primary-color-red">Categori</Tag>
    </div>
  ),
  argTypes: {
    'data-color': { control: false },
    'data-size': { control: false },
    children: { control: false },
  },
};

// --- With Icon ---
export const WithIcon: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
      <Tag data-size={args['data-size']} data-color={args['data-color']}>
        <span style={{ display: 'inline-flex', alignItems: 'center' }}>
          <span aria-hidden style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', marginRight: 6 }} />
          <span>Med ikon</span>
        </span>
      </Tag>
    </div>
  ),
  args: {
    'data-size': 'md',
    'data-color': 'primary-color-red',
  },
  name: 'With Icon',
};

export const TestStaticContract: Story = {
  name: 'Test: Static Contract',
  tags: ['!autodocs'],
  args: {
    children: 'Pågående',
    'data-color': 'warning',
    'data-size': 'sm',
    variant: 'outline',
    shape: 'rounded',
  },
  play: async ({ canvasElement }) => {
    const tag = within(canvasElement).getByText('Pågående');

    await expect(tag.tagName).toBe('SPAN');
    await expect(tag).toHaveAttribute('data-color', 'warning');
    await expect(tag).toHaveAttribute('data-size', 'sm');
    await expect(tag).toHaveAttribute('data-variant', 'outline');
    await expect(tag).toHaveAttribute('data-shape', 'rounded');
    await expect(tag.style.borderRadius).toBe('');
    await expect(getComputedStyle(tag).borderTopLeftRadius).toBe(radiusDefault(tag));
  },
};

const radiusDefault = (el: HTMLElement) => {
  const probe = document.createElement('div');
  probe.style.borderRadius = 'var(--ds-border-radius-default)';
  el.parentElement!.appendChild(probe);
  const value = getComputedStyle(probe).borderTopLeftRadius;
  probe.remove();
  return value;
};

export const TestPlainHtml: Story = {
  name: 'Test: Plain HTML and Style Override',
  tags: ['!autodocs'],
  render: () => (
    <div style={{ display: 'flex', gap: '8px' }}>
      <span className="ds-tag">plain</span>
      <span className="ds-tag" data-variant="outline">plain-outline</span>
      <Tag>react</Tag>
      <Tag shape="squared">react-squared</Tag>
      <Tag style={{ borderRadius: '0px' }}>react-style-wins</Tag>
      <Tag data-shape="custom">react-own-attr</Tag>
      <Tag shape="rounded" data-shape="custom">react-own-attr-wins</Tag>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const radius = (text: string) => getComputedStyle(c.getByText(text)).borderTopLeftRadius;
    const pill = radiusDefault(c.getByText('plain'));

    await expect(pill).not.toBe(radius('react-style-wins'));
    for (const text of ['plain', 'plain-outline', 'react', 'react-squared']) {
      await expect(radius(text)).toBe(pill);
    }
    await expect(radius('react-style-wins')).toBe('0px');
    await expect(c.getByText('react-squared')).not.toHaveAttribute('data-shape');
    await expect(c.getByText('react-own-attr')).toHaveAttribute('data-shape', 'custom');
    await expect(c.getByText('react-own-attr-wins')).toHaveAttribute('data-shape', 'custom');
  },
};
