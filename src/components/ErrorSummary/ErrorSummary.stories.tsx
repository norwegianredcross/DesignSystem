import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { expect, within, userEvent, waitFor } from 'storybook/test';
import { ErrorSummary, ErrorSummaryProps } from './index';
import { Textfield } from '@digdir/designsystemet-react';

const meta: Meta<typeof ErrorSummary> = {
  title: 'Components/ErrorSummary',
  component: ErrorSummary,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'ErrorSummary provides an overview of errors or omissions that need correction on a page or step.',
      },
    },
  },
  argTypes: {
    'data-size': {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Changes size for descendant Designsystemet components.',
      defaultValue: 'md',
    },
    asChild: {
      control: 'boolean',
      description: 'Render as child element',
      defaultValue: false,
    },
    children: {
      control: false,
      description:
        'Must contain ErrorSummary.Heading and ErrorSummary.List with Items/Links',
    },
    heading: { table: { disable: true } },
  } as ArgTypes<ErrorSummaryProps>,
};

export default meta;

type Story = StoryObj<typeof ErrorSummary>;

export const Default: Story = {
  render: (args) => (
    <ErrorSummary {...args}>
      <ErrorSummary.Heading>
        For å gå videre må du rette opp følgende feil:
      </ErrorSummary.Heading>
      <ErrorSummary.List>
        <ErrorSummary.Item>
          <ErrorSummary.Link href="#fodselsdato">
            Fødselsdato kan ikke være etter år 2005
          </ErrorSummary.Link>
        </ErrorSummary.Item>
        <ErrorSummary.Item>
          <ErrorSummary.Link href="#telefon">
            Telefonnummer kan kun inneholde siffer
          </ErrorSummary.Link>
        </ErrorSummary.Item>
        <ErrorSummary.Item>
          <ErrorSummary.Link href="#epost">
            E-post må være gyldig
          </ErrorSummary.Link>
        </ErrorSummary.Item>
      </ErrorSummary.List>
    </ErrorSummary>
  ),
  args: {
    'data-size': 'md',
  },
};

export const WithTextFields: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <Textfield
        id="textfield-error-1" 
        label="Fornavn"
        error="Fornavn må være minst 2 tegn"
      />
      <Textfield
        id="textfield-error-2" 
        label="Telefon"
        error="Telefonnummer kan kun inneholde siffer"
      />
      <ErrorSummary {...args}>
        <ErrorSummary.Heading>
          For å gå videre må du rette opp følgende feil:
        </ErrorSummary.Heading>
        <ErrorSummary.List>
          <ErrorSummary.Item>
            <ErrorSummary.Link href="#textfield-error-1">
              Fornavn må være minst 2 tegn
            </ErrorSummary.Link>
          </ErrorSummary.Item>
          <ErrorSummary.Item>
            <ErrorSummary.Link href="#textfield-error-2">
              Telefonnummer kan kun inneholde siffer
            </ErrorSummary.Link>
          </ErrorSummary.Item>
        </ErrorSummary.List>
      </ErrorSummary>
    </div>
  ),
  args: {
    'data-size': 'md',
  },
};


export const TestMountFocusAndSemantics: Story = {
  name: 'Test: Mount Focus And Heading Association',
  render: (args) => (
    <ErrorSummary {...args}>
      <ErrorSummary.Heading>
        For å gå videre må du rette opp følgende feil:
      </ErrorSummary.Heading>
      <ErrorSummary.List>
        <ErrorSummary.Item>
          <ErrorSummary.Link href="#felt-fodselsdato">
            Fødselsdato kan ikke være etter år 2005
          </ErrorSummary.Link>
        </ErrorSummary.Item>
        <ErrorSummary.Item>
          <ErrorSummary.Link href="#felt-telefon">
            Telefonnummer kan kun inneholde siffer
          </ErrorSummary.Link>
        </ErrorSummary.Item>
      </ErrorSummary.List>
    </ErrorSummary>
  ),
  args: {
    'data-size': 'md',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const summary = canvasElement.querySelector('.ds-error-summary') as HTMLElement;

    // The summary takes focus on mount so screen readers announce the errors.
    await waitFor(() => {
      expect(summary).toHaveAttribute('tabindex', '-1');
      expect(summary).toHaveFocus();
    });

    const heading = canvas.getByRole('heading', {
      level: 2,
      name: 'For å gå videre må du rette opp følgende feil:',
    });
    await waitFor(() => {
      expect(heading).toHaveAttribute('id');
      expect(summary).toHaveAttribute('aria-labelledby', heading.id);
    });

    expect(within(summary).getByRole('list')).toBeInTheDocument();
    const links = within(summary).getAllByRole('link');
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute('href', '#felt-fodselsdato');
    expect(links[1]).toHaveAttribute('href', '#felt-telefon');
  },
};

export const TestLinksMoveFocusToFields: Story = {
  name: 'Test: Links Move Focus To Fields',
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* The entry animation refocuses the summary and can steal focus from the target field. */}
      <style>{'.ds-error-summary { animation: none !important; }'}</style>
      <Textfield
        id="test-felt-fornavn"
        label="Fornavn"
        error="Fornavn må være minst 2 tegn"
      />
      <Textfield
        id="test-felt-epost"
        label="E-post"
        error="E-post må være gyldig"
      />
      <ErrorSummary {...args}>
        <ErrorSummary.Heading>
          For å gå videre må du rette opp følgende feil:
        </ErrorSummary.Heading>
        <ErrorSummary.List>
          <ErrorSummary.Item>
            <ErrorSummary.Link href="#test-felt-fornavn">
              Fornavn må være minst 2 tegn
            </ErrorSummary.Link>
          </ErrorSummary.Item>
          <ErrorSummary.Item>
            <ErrorSummary.Link href="#test-felt-epost">
              E-post må være gyldig
            </ErrorSummary.Link>
          </ErrorSummary.Item>
        </ErrorSummary.List>
      </ErrorSummary>
    </div>
  ),
  args: {
    'data-size': 'md',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const firstNameInput = canvas.getByRole('textbox', { name: 'Fornavn' });
    const emailInput = canvas.getByRole('textbox', { name: 'E-post' });

    for (const link of canvas.getAllByRole('link')) {
      const targetId = (link.getAttribute('href') ?? '').slice(1);
      const target = document.getElementById(targetId);
      expect(target).toBeInstanceOf(HTMLInputElement);
    }

    // Real fragment navigation unloads the Vitest page. Simulate focus only after checking
    // that the component allows the browser's default action.
    const activateLink = async (name: string) => {
      const link = canvas.getByRole('link', { name });
      link.addEventListener(
        'click',
        (event) => {
          expect(event.defaultPrevented).toBe(false);
          event.preventDefault();
          const targetId = (link.getAttribute('href') ?? '').slice(1);
          document.getElementById(targetId)?.focus();
        },
        { once: true },
      );
      await userEvent.click(link);
    };

    await activateLink('Fornavn må være minst 2 tegn');
    await waitFor(() => expect(firstNameInput).toHaveFocus());

    await activateLink('E-post må være gyldig');
    await waitFor(() => expect(emailInput).toHaveFocus());
  },
};
