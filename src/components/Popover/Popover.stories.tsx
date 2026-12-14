import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { expect, within, userEvent, waitFor, fn } from 'storybook/test';
import { useId, useState } from 'react';
import { Popover, PopoverProps } from './index';
import { Button, Paragraph } from '@digdir/designsystemet-react';

const meta: Meta<typeof Popover> = {
  title: 'Components/Popover',
  component: Popover,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Popover displays information or interactive elements over other content, anchored to a trigger element.',
      },
    },
    layout: 'centered', 
  },
  argTypes: {
    placement: {
      control: 'select',
      options: [
        'top', 'right', 'bottom', 'left',
        'top-start', 'top-end', 'right-start', 'right-end',
        'bottom-start', 'bottom-end', 'left-start', 'left-end',
      ],
      description: 'Placement of the popover relative to the trigger.',
      defaultValue: 'top',
    },
    'data-size': {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Changes size for descendant Designsystemet components.',
      defaultValue: 'md',
    },
    'data-color': {
      control: 'select',
      options: ['primary-color-red', 'secondary-color-orange', 'secondary-color-rust', 'secondary-color-pink', 'additional-color-ocean', 'additional-color-jungle', 'neutral', 'danger', 'info', 'success', 'warning'],
      description: 'Changes color scheme of the popover.',
      defaultValue: 'neutral',
    },
    id: {
      control: false,
      description: 'The id a `popovertarget` on the trigger points to.',
    },
    open: {
      control: 'boolean',
      description: 'Controls the open/closed state (controlled mode).',
      table: { disable: true }, 
    },
    variant: {
      control: 'select',
      options: ['default', 'tinted'],
      description: 'Change the background color of the popover.',
      defaultValue: 'default',
    },
    onOpen: {
      action: 'opened',
      description: 'Callback when the popover wants to open.',
      table: { disable: true },
    },
    onClose: {
      action: 'closed',
      description: 'Callback when the popover wants to close.',
      table: { disable: true },
    },
    autoPlacement: {
      control: 'boolean',
      description: 'Whether to enable auto placement.',
      defaultValue: true,
    },
    asChild: {
      control: 'boolean',
      description: 'Render as child element',
      defaultValue: false,
    },
    children: {
      control: 'text', 
      description: 'Popover content.',
      defaultValue: 'Popover Content',
    },
  } as ArgTypes<PopoverProps>,
};

export default meta;

type Story = StoryObj<typeof Popover>;

// --- Basic Example ---
export const Default: Story = {
  render: function Render(args) {
    const id = useId();
    return (
      <>
        <Button popovertarget={id}>Open Popover</Button>
        <Popover {...args} id={id}>{args.children}</Popover>
      </>
    );
  },
  args: {
    children: 'This is the default popover content.',
    placement: 'bottom',
    'data-color': 'neutral',
    variant: 'default',
  },
};

// Popover.Trigger and Popover.TriggerContext are deprecated; kept until they are removed.
export const DefaultTrigger: Story = {
  tags: ['deprecated-api'],
  render: (args) => (
    <Popover.TriggerContext>
      <Popover.Trigger>Open Popover</Popover.Trigger>
      <Popover {...args}>{args.children}</Popover>
    </Popover.TriggerContext>
  ),
  args: {
    children: 'This is the default popover content.',
    placement: 'bottom',
    'data-color': 'neutral',
    variant: 'default',
  },
  name: 'Default (Trigger, deprecated)',
};

// --- Example without TriggerContext ---
export const WithoutContext: Story = {
  render: (args) => (
    <>
      <Button popovertarget={args.id}>
        Open Popover (No Context)
      </Button>
      <Popover {...args}>{args.children}</Popover>
    </>
  ),
  args: {
    id: 'my-popover-example-no-context', 
    children: 'Content for popover without context.',
    placement: 'right',
    'data-color': 'primary-color-red',
  },
};

// --- Example with Interactive Content ---
export const InteractiveContent: Story = {
  render: function Render(args) {
    const id = useId();
    return (
      <>
        <Button popovertarget={id}>Confirm Action</Button>
        <Popover {...args} id={id}>
          <Paragraph data-size="sm">Are you sure you want to proceed?</Paragraph>
          <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
            <Button data-size="sm" variant="secondary" onClick={() => alert('Cancelled')}>
              Cancel
            </Button>
            <Button data-size="sm" variant="primary" onClick={() => alert('Confirmed')}>
              Confirm
            </Button>
          </div>
        </Popover>
      </>
    );
  },
  args: {
    children: null, 
    placement: 'bottom-end',
    'data-color': 'neutral',
    variant: 'tinted',
  },
  name: 'With Interactive Content',
};

// --- Example with Different Color/Variant ---
export const DangerTinted: Story = {
  render: function Render(args) {
    const id = useId();
    return (
      <>
        <Button popovertarget={id}>Show Danger Info</Button>
        <Popover {...args} id={id}>{args.children}</Popover>
      </>
    );
  },
  args: {
    children: 'This action cannot be undone.',
    placement: 'top',
    'data-color': 'danger',
    variant: 'tinted',
  },
  name: 'Danger Tinted',
};

// --- Controlled Example ---
export const Controlled: Story = {
  render: (args) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
      <>
        {/* popovertarget ties the button to the popover: it positions the popover and opens or closes it
            through onOpen and onClose. */}
        <Button popovertarget="popover-controlled">
          {isOpen ? 'Close Controlled Popover' : 'Open Controlled Popover'}
        </Button>
        <Popover
          {...args}
          id="popover-controlled"
          open={isOpen}
          onOpen={() => setIsOpen(true)}
          onClose={() => setIsOpen(false)}
        >
          <Paragraph data-size="sm">This popover is controlled externally.</Paragraph>
          <Button data-size="sm" commandfor="popover-controlled" command="hide-popover" style={{ marginTop: '8px' }}>
            Close Me
          </Button>
        </Popover>
      </>
    );
  },
  args: {
    children: null,
    placement: 'bottom',
    'data-color': 'info',
  },
};

// --- INTERACTION TESTS ---

export const TestInteraction: Story = {
  name: 'Test: Interaction',
  render: () => (
    <>
      <Button popovertarget="popover-test-interaction">Open Popover</Button>
      <Popover id="popover-test-interaction" placement="bottom">Popover test content</Popover>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Click trigger to open popover
    const trigger = canvas.getByRole('button', { name: /open popover/i });
    await userEvent.click(trigger);

    // Popover content should be visible
    const body = within(document.body);
    await waitFor(() => {
      expect(body.getByText('Popover test content')).toBeVisible();
    });

    // Click trigger again to close
    await userEvent.click(trigger);

    await waitFor(() => {
      expect(body.queryByText('Popover test content')).not.toBeVisible();
    });
  },
};

export const TestEscapeDismissAndCallbacks: Story = {
  name: 'Test: Escape Dismiss And Callbacks',
  render: (args) => (
    <>
      <Button popovertarget="popover-test-escape">Vis hurtigtaster</Button>
      <Popover id="popover-test-escape" {...args} placement="bottom">
        <Button type="button">Utfør handling</Button>
      </Popover>
    </>
  ),
  args: {
    onOpen: fn(),
    onClose: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Vis hurtigtaster' });

    trigger.focus();
    await userEvent.keyboard('{Enter}');

    const action = within(document.body).getByRole('button', {
      name: 'Utfør handling',
    });
    await waitFor(() => {
      expect(action).toBeVisible();
      expect(args.onOpen).toHaveBeenCalledTimes(1);
    });

    await userEvent.keyboard('{Escape}');

    await waitFor(() => {
      expect(action).not.toBeVisible();
      expect(args.onClose).toHaveBeenCalledTimes(1);
      expect(trigger).toHaveFocus();
    });
  },
};

export const TestOutsideClickDismiss: Story = {
  name: 'Test: Outside Click Dismiss',
  render: (args) => (
    <>
      <Button popovertarget="popover-test-outside">Åpne valg</Button>
      <Popover id="popover-test-outside" {...args}>Valginnhold</Popover>
      <Button type="button">Utenfor</Button>
    </>
  ),
  args: {
    onOpen: fn(),
    onClose: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Åpne valg' }));

    const content = within(document.body).getByText('Valginnhold');
    await waitFor(() => expect(content).toBeVisible());

    await userEvent.click(canvas.getByRole('button', { name: 'Utenfor' }));
    await waitFor(() => {
      expect(content).not.toBeVisible();
      expect(args.onOpen).toHaveBeenCalledTimes(1);
      expect(args.onClose).toHaveBeenCalledTimes(1);
    });
  },
};
