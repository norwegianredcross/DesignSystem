import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Divider, DividerProps } from './index'; 
import { Paragraph, Heading } from '@digdir/designsystemet-react'; 

// 1. Lag en ny type som inkluderer data-attributtene
type ExtendedDividerProps = DividerProps & {
  'data-size'?: 'sm' | 'md' | 'lg';
};

// 2. Bruk den nye typen i Meta
const meta: Meta<ExtendedDividerProps> = {
  title: 'Components/Divider',
  component: Divider,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Divider is used to create a visual separation between content. It renders a simple horizontal line.',
      },
    },
  },
  argTypes: {
    'data-size': {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Changes the space above and below the line (0.5em at this size), not its thickness',
      defaultValue: 'md',
    },
  } as ArgTypes<ExtendedDividerProps>, // 3. Bruk den nye typen her
};

export default meta;

// 4. Bruk den nye typen for Story
type Story = StoryObj<ExtendedDividerProps>;

// --- Basic Example ---
export const Default: Story = {
  render: (args) => (
    <div>
      <Heading level={3} data-size="xs">
        Om Røde Kors
      </Heading>
      <Paragraph>
        Røde Kors er en frivillig, humanitær organisasjon.
      </Paragraph>

      <Divider {...args} /> 

      <Heading level={3} data-size="xs">
        Bli frivillig
      </Heading>
      <Paragraph>
        Finn en aktivitet i lokalforeningen din.
      </Paragraph>

      <Divider {...args} /> 

      <Paragraph>Les mer om arbeidet vårt.</Paragraph>
    </div>
  ),
  args: {
    'data-size': 'md',
  },
};

export const TestStaticContract: Story = {
  name: 'Test: Static Contract',
  tags: ['!autodocs'],
  render: (args) => <Divider {...args} />,
  args: {
    'data-size': 'lg',
  },
  play: async ({ canvasElement }) => {
    const divider = canvasElement.querySelector('hr');

    await expect(divider).toBeInTheDocument();
    await expect(divider).toHaveClass('ds-divider');
    await expect(divider).toHaveAttribute('aria-hidden', 'true');
    await expect(divider).toHaveAttribute('data-size', 'lg');
  },
};
