// src/components/Dialog/Dialog.stories.tsx
import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { expect, within, userEvent, waitFor, fn } from 'storybook/test';
import { useId, useRef } from 'react';
import { Dialog, DialogProps } from './index';
import { Button } from '../Button';
import { Heading, Paragraph, Textfield } from '@digdir/designsystemet-react';

const meta: Meta<typeof Dialog> = {
  title: 'Components/Dialog',
  component: Dialog,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  argTypes: {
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
    closeButton: {
      control: 'text', 
      description:
        'Screen reader label of close button. Set false to hide the close button.',
      defaultValue: 'Lukk dialogvindu',
    },
    closedby: {
      control: 'select',
      options: ['none', 'closerequest', 'any'],
      description:
        'Light dismiss behavior, allowing to close on backdrop click by setting closedby="any".',
      defaultValue: 'closerequest',
    },
    modal: {
      control: 'boolean',
      description: 'Toggle modal and non-modal dialog.',
      defaultValue: true,
    },
    open: {
      control: 'boolean',
      description:
        'Controls the open/closed state (primarily for programmatic control).',
      table: { disable: true },
    },
    onClose: {
      action: 'closed',
      description: 'Callback that is called when the dialog is closed.',
      table: { disable: true },
    },
    asChild: {
      control: 'boolean',
      description: 'Render as child element',
      defaultValue: false,
    },
    children: {
      control: false,
      description: 'Dialog content, often using Dialog.Block',
    },
  } as ArgTypes<DialogProps>,
};

export default meta;

type Story = StoryObj<typeof Dialog>;

// --- Basic Example ---
export const Basic: Story = {
  render: function Render(args) {
    const id = useId();
    return (
      <>
        <Button command={args.modal === false ? '--show-non-modal' : 'show-modal'} commandfor={id}>
          Open Dialog
        </Button>
        <Dialog {...args} id={id}>
          <Dialog.Block>
            <Heading data-size="xs">Dialog Header</Heading>
          </Dialog.Block>
          <Dialog.Block>
            <Paragraph>This is the main content of the dialog.</Paragraph>
          </Dialog.Block>
          <Dialog.Block>
            <Button variant="secondary" command="close" commandfor={id}>
              Close
            </Button>
          </Dialog.Block>
        </Dialog>
      </>
    );
  },
  args: {
    modal: true,
    closedby: 'closerequest',
    closeButton: 'Lukk dialogvindu',
    'data-color': 'neutral',
  },
  name: 'Basic',
};

// Dialog.Trigger and Dialog.TriggerContext are deprecated; kept until they are removed.
export const DefaultTrigger: Story = {
  tags: ['deprecated-api'],
  render: (args) => (
    <Dialog.TriggerContext>
      <Dialog.Trigger>Open Dialog</Dialog.Trigger>
      <Dialog {...args}>
        <Dialog.Block>
          <Heading data-size="xs">Dialog Header</Heading>
        </Dialog.Block>
        <Dialog.Block>
          <Paragraph>This is the main content of the dialog.</Paragraph>
        </Dialog.Block>
        <Dialog.Block>
          <Button variant="secondary" type="button">
            Close
          </Button>
        </Dialog.Block>
      </Dialog>
    </Dialog.TriggerContext>
  ),
  args: {
    modal: true,
    closedby: 'closerequest',
    closeButton: 'Lukk dialogvindu',
    'data-color': 'neutral',
  },
  name: 'Basic (Trigger, deprecated)',
};

// --- Programmatic Control with Ref ---
export const ProgrammaticRef: Story = {
  tags: ['client-only'],
  render: (args) => {
    const dialogRef = useRef<HTMLDialogElement>(null);
    return (
      <>
        <Button onClick={() => dialogRef.current?.showModal()}>
          Open Dialog with ref
        </Button>
        <Dialog ref={dialogRef} {...args}>
          <Dialog.Block>
            <Heading data-size="xs">Programmatic Dialog</Heading>
          </Dialog.Block>
          <Dialog.Block>
            <Paragraph>
              This dialog was opened using a ref and showModal().
            </Paragraph>
            <Paragraph>
              Use the Escape key or the close button (if enabled) to close.
            </Paragraph>
          </Dialog.Block>
          <Dialog.Block>
            <Button
              variant="secondary"
              type="button"
              onClick={() => dialogRef.current?.close()}
            >
              Close Programmatically
            </Button>
          </Dialog.Block>
        </Dialog>
      </>
    );
  },
  args: {
    modal: true,
    closeButton: 'Lukk dialogvindu',
    
  },
  name: 'Programmatic (Ref)',
};

// --- Close on Backdrop Click ---
export const CloseOnBackdrop: Story = {
  render: function Render(args) {
    const id = useId();
    return (
      <>
        <Button command="show-modal" commandfor={id}>Open (Close on Backdrop)</Button>
        <Dialog {...args} id={id}>
          <Dialog.Block>
            <Heading data-size="xs">Backdrop Close</Heading>
          </Dialog.Block>
          <Dialog.Block>
            <Paragraph>Click outside this dialog to close it.</Paragraph>
          </Dialog.Block>
        </Dialog>
      </>
    );
  },
  args: {
    modal: true,
    closedby: 'any',
    closeButton: 'Lukk dialogvindu',
  },
  name: 'Close on Backdrop',
};

// --- Non-Modal Example ---
export const NonModal: Story = {
  render: function Render(args) {
    const id = useId();
    return (
      <>
        <Button command="--show-non-modal" commandfor={id}>Open Non-Modal</Button>
        <Dialog {...args} id={id}>
          <Dialog.Block>
            <Heading data-size="xs">Non-Modal Dialog</Heading>
          </Dialog.Block>
          <Dialog.Block>
            <Paragraph>
              You can interact with the page behind this dialog.
            </Paragraph>
          </Dialog.Block>
        </Dialog>
      </>
    );
  },
  args: {
    modal: false,
    closeButton: 'Lukk dialogvindu',
  },
  name: 'Non-Modal',
};

// --- Example with Form ---
export const WithForm: Story = {
  render: function Render(args) {
    const id = useId();
    return (
      <>
        <Button command="show-modal" commandfor={id}>Open Form Dialog</Button>
        <Dialog {...args} id={id}>
          <form
            method="dialog"
            onSubmit={(e) => {
              e.preventDefault();
              alert('Form submitted!');
            }}
          >
            <Dialog.Block>
              <Heading data-size="xs">Enter Details</Heading>
            </Dialog.Block>
            <Dialog.Block>
              <Textfield
                label="Your Name"
                name="your-name"
                autoFocus 
              />
            </Dialog.Block>
            <Dialog.Block>
              <div style={{ display: 'flex', gap: 'var(--ds-size-3)' }}>
                <Button variant="secondary" type="reset"> 
                  Cancel
                </Button>
                <Button variant="primary" type="submit">
                  Submit
                </Button>
              </div>
            </Dialog.Block>
          </form>
        </Dialog>
      </>
    );
  },
  args: {
    modal: true,
    closeButton: 'Lukk dialogvindu',
  },
  name: 'With Form',
};

// --- INTERACTION TESTS ---

export const TestInteraction: Story = {
  name: 'Test: Interaction',
  render: () => (
    <>
      <Button command="show-modal" commandfor="dialog-test-interaction">Open Dialog</Button>
      <Dialog id="dialog-test-interaction" modal={true} closeButton="Lukk dialogvindu">
        <Dialog.Block>
          <Heading data-size="xs">Test Dialog</Heading>
        </Dialog.Block>
        <Dialog.Block>
          <Paragraph>Dialog content for testing.</Paragraph>
        </Dialog.Block>
      </Dialog>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Click trigger to open dialog
    const trigger = canvas.getByRole('button', { name: /open dialog/i });
    await userEvent.click(trigger);

    // Dialog should be visible
    const body = within(document.body);
    await waitFor(() => {
      expect(body.getByRole('dialog')).toBeInTheDocument();
    });

    // Close button should be present and work
    const dialog = body.getByRole('dialog');
    const dialogCanvas = within(dialog);
    const closeButton = dialogCanvas.getByRole('button', { name: /lukk/i });
    expect(closeButton).toBeInTheDocument();
    await userEvent.click(closeButton);

    // Dialog should close
    await waitFor(() => {
      expect(dialog).not.toHaveAttribute('open');
    });
  },
};

export const TestKeyboardDismissAndFocusReturn: Story = {
  name: 'Test: Keyboard Close And Focus Return',
  render: (args) => (
    <>
      <Button command="show-modal" commandfor="dialog-test-keyboard">Åpne registrering</Button>
      <Dialog id="dialog-test-keyboard" {...args} modal closeButton="Lukk registrering">
        <Dialog.Block>
          <Heading data-size="xs">Registrer navn</Heading>
        </Dialog.Block>
        <Dialog.Block>
          <Textfield label="Navn" autoFocus />
          <Button type="button">Lagre</Button>
        </Dialog.Block>
      </Dialog>
    </>
  ),
  args: {
    onClose: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Åpne registrering' });

    trigger.focus();
    await userEvent.keyboard('{Enter}');

    const dialog = await within(document.body).findByRole('dialog');
    expect(within(dialog).getByRole('textbox', { name: 'Navn' })).toBeInTheDocument();
    await waitFor(() => {
      expect(dialog).toHaveAttribute('open');
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    });
    const closeButton = within(dialog).getByRole('button', {
      name: 'Lukk registrering',
    });
    expect(closeButton).toHaveFocus();
    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(dialog).not.toHaveAttribute('open');
      expect(args.onClose).toHaveBeenCalledTimes(1);
      expect(trigger).toHaveFocus();
    });
  },
};

export const TestLightDismiss: Story = {
  name: 'Test: Light Dismiss (Backdrop And Close Request)',
  render: (args) => (
    <>
      <Button command="show-modal" commandfor="dialog-test-light-dismiss">Åpne dialog</Button>
      <Dialog id="dialog-test-light-dismiss" {...args} modal closeButton="Lukk">
        <Dialog.Block>
          <Heading data-size="xs">Lukk meg</Heading>
        </Dialog.Block>
      </Dialog>
    </>
  ),
  args: {
    closedby: 'any',
    onClose: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Åpne dialog' });

    // closedby="any" must reach the native attribute: the BROWSER handles
    // Escape (close request) from it, and Digdir's own listener handles
    // backdrop clicks from it.
    await userEvent.click(trigger);
    const dialog = await within(document.body).findByRole('dialog');
    await waitFor(() => expect(dialog).toHaveAttribute('open'));
    expect(dialog).toHaveAttribute('closedby', 'any');

    // 1. Backdrop click. The ::backdrop pseudo-element cannot be targeted,
    // but Digdir tracks pointerdown coordinates against the dialog's box:
    // a press+click landing on the <dialog> element OUTSIDE its content
    // rect counts as a backdrop press and closes it. Synthetic pointer
    // events drive that listener directly.
    const rect = dialog.getBoundingClientRect();
    await userEvent.pointer({
      keys: '[MouseLeft]',
      target: dialog,
      coords: { x: rect.left - 40, y: rect.top - 40 },
    });
    await waitFor(() => {
      expect(dialog).not.toHaveAttribute('open');
      expect(args.onClose).toHaveBeenCalledTimes(1);
    });

    // 2. Close request - the code path Escape triggers in a real browser.
    // Native Escape handling only reacts to TRUSTED key events, which a
    // test cannot synthesize, so we invoke requestClose(): it dispatches
    // 'cancel' and closes unless prevented, exactly like Escape does.
    await userEvent.click(trigger);
    await waitFor(() => expect(dialog).toHaveAttribute('open'));
    // requestClose is newer than TypeScript's DOM lib; Digdir polyfills it
    // where the browser lacks it.
    (dialog as HTMLDialogElement & { requestClose: () => void }).requestClose();
    await waitFor(() => {
      expect(dialog).not.toHaveAttribute('open');
      expect(args.onClose).toHaveBeenCalledTimes(2);
    });
  },
};

export const TestModalContainsTabFocus: Story = {
  name: 'Test: Modal Contains Tab Focus',
  render: () => (
    <>
      <Button type="button">Før dialogen</Button>
      <Button command="show-modal" commandfor="dialog-test-focus">Åpne fokusdialog</Button>
      <Dialog id="dialog-test-focus" modal closeButton="Lukk fokusdialog">
        <Dialog.Block>
          <Textfield label="Fornavn" autoFocus />
          <Button type="button">Bekreft</Button>
        </Dialog.Block>
      </Dialog>
      <Button type="button">Etter dialogen</Button>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole('button', { name: 'Åpne fokusdialog' }),
    );

    const dialog = await within(document.body).findByRole('dialog');
    await waitFor(() =>
      expect(dialog).toContainElement(document.activeElement as HTMLElement),
    );

    for (let step = 0; step < 5; step += 1) {
      await userEvent.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }

    expect(canvas.getByRole('button', { name: 'Etter dialogen' })).not.toHaveFocus();
  },
};
