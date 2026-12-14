import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { expect, within, userEvent, waitFor, fn } from 'storybook/test';
import { useId, useState } from 'react';
import { Dropdown, DropdownProps } from './index';
import { Button } from '../Button';
import { Paragraph } from '@digdir/designsystemet-react'; 

const meta: Meta<typeof Dropdown> = {
  title: 'Components/Dropdown',
  component: Dropdown,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    placement: {
      control: 'select',
      options: [
        'top',
        'right',
        'bottom',
        'left',
        'top-start',
        'top-end',
        'right-start',
        'right-end',
        'bottom-start',
        'bottom-end',
        'left-start',
        'left-end',
      ],
      description: 'The placement of the dropdown',
      defaultValue: 'bottom-start',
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
      defaultValue: 'neutral',
    },
    id: {
      control: false,
      description: 'The id a `popovertarget` on the trigger points to.',
    },
    asChild: {
      control: 'boolean',
      description: 'Render as child element',
      defaultValue: false,
    },
    open: {
      control: 'boolean',
      description: 'When a boolean is provided, the popover will be controlled.',
      table: { disable: true },
    },
    onClose: {
      action: 'closed',
      description: 'Callback when the popover wants to close.',
      table: { disable: true },
    },
    onOpen: {
      action: 'opened',
      description: 'Callback when the popover wants to open.',
      table: { disable: true },
    },
    autoPlacement: {
      control: 'boolean',
      description: 'Whether to enable auto placement.',
      defaultValue: true,
    },
    children: {
      control: false,
      description:
        'Dropdown content, typically Dropdown.Heading, Dropdown.List, etc.',
    },
  } as ArgTypes<DropdownProps>,
};

export default meta;

type Story = StoryObj<typeof Dropdown>;

// --- Basic Example ---
export const Default: Story = {
  render: function Render(args) {
    const id = useId();
    return (
      <>
        <Button popovertarget={id}>Open Dropdown</Button>
        <Dropdown {...args} id={id}>
          <Dropdown.Heading>Options</Dropdown.Heading>
          <Dropdown.List>
            <Dropdown.Item>
              <Dropdown.Button onClick={() => alert('Edit clicked')}>
                Edit
              </Dropdown.Button>
            </Dropdown.Item>
            <Dropdown.Item>
              <Dropdown.Button onClick={() => alert('Copy clicked')}>
                Copy
              </Dropdown.Button>
            </Dropdown.Item>
            <Dropdown.Item>
              <Dropdown.Button onClick={() => alert('Delete clicked')} data-color="danger">
                Delete
              </Dropdown.Button>
            </Dropdown.Item>
          </Dropdown.List>
        </Dropdown>
      </>
    );
  },
  args: {
    placement: 'bottom-start',
    'data-color': 'neutral',
  },
};

// Dropdown.Trigger and Dropdown.TriggerContext are deprecated; kept until they are removed.
export const DefaultTrigger: Story = {
  tags: ['deprecated-api'],
  render: (args) => (
    <Dropdown.TriggerContext>
      <Dropdown.Trigger>Open Dropdown</Dropdown.Trigger>
      <Dropdown {...args}>
        <Dropdown.Heading>Options</Dropdown.Heading>
        <Dropdown.List>
          <Dropdown.Item>
            <Dropdown.Button onClick={() => alert('Edit clicked')}>
              Edit
            </Dropdown.Button>
          </Dropdown.Item>
          <Dropdown.Item>
            <Dropdown.Button onClick={() => alert('Copy clicked')}>
              Copy
            </Dropdown.Button>
          </Dropdown.Item>
          <Dropdown.Item>
            <Dropdown.Button onClick={() => alert('Delete clicked')} data-color="danger">
              Delete
            </Dropdown.Button>
          </Dropdown.Item>
        </Dropdown.List>
      </Dropdown>
    </Dropdown.TriggerContext>
  ),
  args: {
    placement: 'bottom-start',
    'data-color': 'neutral',
  },
  name: 'Default (Trigger, deprecated)',
};

// --- Example with the id in args ---
export const WithoutContext: Story = {
  render: (args) => (
    <>
      <Button popovertarget={args.id}>Open Dropdown (No Context)</Button>
      <Dropdown {...args}>
        <Dropdown.Heading>Menu</Dropdown.Heading>
        <Dropdown.List>
          <Dropdown.Item>
            <Dropdown.Button>Action 1</Dropdown.Button>
          </Dropdown.Item>
          <Dropdown.Item>
            <Dropdown.Button>Action 2</Dropdown.Button>
          </Dropdown.Item>
        </Dropdown.List>
      </Dropdown>
    </>
  ),
  args: {
    id: 'my-dropdown-example', 
    'data-color': 'secondary-color-rust',
  },
};

// --- Example showing different placement ---
export const TopPlacement: Story = {
  render: function Render(args) {
    const id = useId();
    return (
      <>
        <Button popovertarget={id}>Open (Top)</Button>
        <Dropdown {...args} id={id}>
          <Dropdown.List>
            <Dropdown.Item>
              <Dropdown.Button>Item A</Dropdown.Button>
            </Dropdown.Item>
            <Dropdown.Item>
              <Dropdown.Button>Item B</Dropdown.Button>
            </Dropdown.Item>
          </Dropdown.List>
        </Dropdown>
      </>
    );
  },
  args: {
    placement: 'top-start',
    'data-color': 'additional-color-ocean',
  },
};

// --- Example showing controlled state ---
export const Controlled: Story = {
  render: (args) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
      <>
        {/* popovertarget ties the button to the menu: it positions the menu and opens or closes it through
            onOpen and onClose. */}
        <Button popovertarget="dropdown-controlled">
          {isOpen ? 'Close Controlled' : 'Open Controlled'}
        </Button>
        <Dropdown
          {...args}
          id="dropdown-controlled"
          open={isOpen}
          onOpen={() => setIsOpen(true)}
          onClose={() => setIsOpen(false)}
        >
          <Dropdown.List>
            <Dropdown.Item>
              <Dropdown.Button commandfor="dropdown-controlled" command="hide-popover">
                Close Me
              </Dropdown.Button>
            </Dropdown.Item>
            <Dropdown.Item>
              <Paragraph data-size="sm">State is controlled externally.</Paragraph>
            </Dropdown.Item>
          </Dropdown.List>
        </Dropdown>
      </>
    );
  },
  args: {
    placement: 'bottom',
    'data-color': 'primary-color-red',
  },
};

// --- INTERACTION TESTS ---

export const TestInteraction: Story = {
  name: 'Test: Interaction',
  render: () => (
    <>
      <Button popovertarget="dropdown-test-interaction">Open Dropdown</Button>
      <Dropdown id="dropdown-test-interaction" placement="bottom-start">
        <Dropdown.Heading>Options</Dropdown.Heading>
        <Dropdown.List>
          <Dropdown.Item>
            <Dropdown.Button>Edit</Dropdown.Button>
          </Dropdown.Item>
          <Dropdown.Item>
            <Dropdown.Button>Copy</Dropdown.Button>
          </Dropdown.Item>
        </Dropdown.List>
      </Dropdown>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Click trigger to open dropdown
    const trigger = canvas.getByRole('button', { name: /open dropdown/i });
    await userEvent.click(trigger);

    // Dropdown items should be visible
    const body = within(document.body);
    await waitFor(() => {
      expect(body.getByText('Edit')).toBeVisible();
    });

    // Click a menu item
    const editButton = body.getByText('Edit');
    expect(editButton).toBeInTheDocument();

    // Close by clicking trigger again
    await userEvent.click(trigger);

    await waitFor(() => {
      expect(body.queryByText('Edit')).not.toBeVisible();
    });
  },
};

export const TestKeyboardFlowAndDismiss: Story = {
  name: 'Test: Keyboard Flow And Dismiss',
  render: (args) => {
    const [action, setAction] = useState('');

    return (
      <>
        <Button popovertarget="dropdown-test-keyboard">Handlinger</Button>
        <Dropdown id="dropdown-test-keyboard" {...args} placement="bottom-start">
          <Dropdown.Heading>Dokumenthandlinger</Dropdown.Heading>
          <Dropdown.List>
            <Dropdown.Item>
              <Dropdown.Button onClick={() => setAction('Rediger valgt')}>
                Rediger
              </Dropdown.Button>
            </Dropdown.Item>
            <Dropdown.Item>
              <Dropdown.Button>Kopier</Dropdown.Button>
            </Dropdown.Item>
          </Dropdown.List>
        </Dropdown>
        {action && <p role="status">{action}</p>}
      </>
    );
  },
  args: {
    onOpen: fn(),
    onClose: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Handlinger' });

    trigger.focus();
    await userEvent.keyboard('{Enter}');

    const body = within(document.body);
    const edit = body.getByRole('button', { name: 'Rediger' });
    await waitFor(() => expect(edit).toBeVisible());

    await userEvent.tab();
    expect(edit).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(canvas.getByRole('status')).toHaveTextContent('Rediger valgt');
    expect(args.onOpen).toHaveBeenCalledTimes(1);

    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(edit).not.toBeVisible();
      expect(args.onClose).toHaveBeenCalledTimes(1);
      expect(trigger).toHaveFocus();
    });
  },
};

export const TestOutsideClickDismiss: Story = {
  name: 'Test: Outside Click Dismiss',
  render: (args) => (
    <>
      <Button popovertarget="dropdown-test-outside">Åpne meny</Button>
      <Dropdown id="dropdown-test-outside" {...args}>
        <Dropdown.List>
          <Dropdown.Item>
            <Dropdown.Button>Last ned</Dropdown.Button>
          </Dropdown.Item>
        </Dropdown.List>
      </Dropdown>
      <Button type="button">Utenfor menyen</Button>
    </>
  ),
  args: {
    onOpen: fn(),
    onClose: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Åpne meny' }));
    const item = within(document.body).getByRole('button', { name: 'Last ned' });
    await waitFor(() => expect(item).toBeVisible());

    await userEvent.click(canvas.getByRole('button', { name: 'Utenfor menyen' }));
    await waitFor(() => {
      expect(item).not.toBeVisible();
      expect(args.onOpen).toHaveBeenCalledTimes(1);
      expect(args.onClose).toHaveBeenCalledTimes(1);
    });
  },
};
