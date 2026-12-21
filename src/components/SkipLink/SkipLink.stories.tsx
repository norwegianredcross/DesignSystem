import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { expect, within, userEvent, waitFor } from 'storybook/test';
import { SkipLink, SkipLinkProps } from './index';

const meta: Meta<typeof SkipLink> = {
  title: 'Components/SkipLink',
  component: SkipLink,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'SkipLink allows keyboard users to bypass navigation and jump directly to the main content.',
      },
    },
    notes: 'To see the SkipLink, click inside the Story canvas and press the Tab key.',
    layout: 'padded',
  },
  argTypes: {

    children: {
      control: 'text',
      description: 'The content to display inside the skiplink.',
      defaultValue: 'Hopp til hovedinnhold',
    },
    href: {
      control: 'text',
      description: 'Href of the element ID to skip to (e.g., #main-content).',
      defaultValue: '#main-content-story', 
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
  } as ArgTypes<SkipLinkProps>,
};

export default meta;

type Story = StoryObj<typeof SkipLink>;

export const Default: Story = {
  render: (args) => (
    <>
      <SkipLink {...args} />
      <main
        id={args.href?.substring(1)} 
        tabIndex={-1} 
        style={{
          padding: 'var(--ds-size-8)',
          marginTop: 'var(--ds-size-4)',
          border: 'var(--ds-border-width-default) dashed var(--ds-color-border-default)',
        }}
      >
        Hovedinnholdet, som hopplenken flytter fokus til. Last siden på nytt og trykk Tab for å vise lenken.
      </main>
    </>
  ),
  args: {

    children: 'Hopp til hovedinnhold',
    href: '#main-content-story',
    'data-size': 'md',
    'data-color': 'primary-color-red',
  },
};


export const TestFocusAndActivation: Story = {
  name: 'Test: Focus Reveal And Activation',
  render: (args) => (
    <>
      <SkipLink {...args} />
      <nav aria-label="Hovedmeny">
        <a href="#unused-1">Aktiviteter</a> <a href="#unused-2">Om oss</a>
      </nav>
      <main
        id="test-hovedinnhold"
        tabIndex={-1}
        style={{ padding: 'var(--ds-size-8)', border: 'var(--ds-border-width-default) dashed var(--ds-color-border-default)' }}
      >
        Hovedinnholdet på siden.
      </main>
    </>
  ),
  args: {
    children: 'Hopp til hovedinnhold',
    href: '#test-hovedinnhold',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const skipLink = canvas.getByRole('link', { name: 'Hopp til hovedinnhold' });
    expect(skipLink).toHaveAttribute('href', '#test-hovedinnhold');

    expect(skipLink.offsetWidth).toBeLessThanOrEqual(1);
    expect(skipLink.offsetHeight).toBeLessThanOrEqual(1);

    await userEvent.tab();
    expect(skipLink).toHaveFocus();

    await waitFor(() => expect(skipLink.offsetWidth).toBeGreaterThan(1));
    expect(skipLink.offsetHeight).toBeGreaterThan(1);

    const main = canvas.getByText('Hovedinnholdet på siden.');
    const target = document.getElementById(
      (skipLink.getAttribute('href') ?? '').slice(1),
    );
    expect(target).toBe(main);
    expect(main.tabIndex).toBe(-1);

    // The link must leave navigation to the browser. See baseline.test.ts for the focus check.
    let prevented: boolean | undefined;
    skipLink.addEventListener(
      'click',
      (event) => {
        prevented = event.defaultPrevented;
        // Fragment navigation would tear down the test page here.
        event.preventDefault();
      },
      { once: true },
    );
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(prevented).toBe(false));
    main.focus();

    expect(skipLink.offsetWidth).toBeLessThanOrEqual(1);
  },
};
