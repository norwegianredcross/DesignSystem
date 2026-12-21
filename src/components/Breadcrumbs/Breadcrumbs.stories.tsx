import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { expect, within, waitFor } from 'storybook/test';
import {
  Breadcrumbs,
  BreadcrumbsProps,
  BreadcrumbsList,
  BreadcrumbsItem,
  BreadcrumbsLink,
} from './index';

const meta: Meta<typeof Breadcrumbs> = {
  title: 'Components/Breadcrumbs',
  component: Breadcrumbs,
  tags: ['autodocs'],
  argTypes: {
    'aria-label': {
      control: 'text',
      description: 'Sets the screen reader label for the Breadcrumbs area',
      defaultValue: 'Du er her',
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
  } as ArgTypes<BreadcrumbsProps>,
};

export default meta;

type Story = StoryObj<typeof Breadcrumbs>;

export const OnlyBackButton: Story = {
  name: 'Example Only Back Button', 
  render: (args) => (
    <Breadcrumbs {...args}>
      <BreadcrumbsLink aria-label="Tilbake til nivå 3" href="/niva-3">
        Nivå 3
      </BreadcrumbsLink>
    </Breadcrumbs>
  ),
};

export const OnlyPath: Story = {
  name: 'Example Only Path', 
  render: (args) => (
    <Breadcrumbs {...args}>
      <BreadcrumbsList>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="https://designsystemet.no/">Nivå 1</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="https://designsystemet.no/niva-2/">Nivå 2</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="https://designsystemet.no/niva-3/">Nivå 3</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="#">Nivå 4</BreadcrumbsLink>
        </BreadcrumbsItem>
      </BreadcrumbsList>
    </Breadcrumbs>
  ),
  args: {
    'aria-label': 'Du er her:',
  },
};

export const BackAndPath: Story = {
  name: 'Example Back Button and Path', 
  render: (args) => (
    <Breadcrumbs {...args}>
      <BreadcrumbsLink aria-label="Tilbake til nivå 3" href="/niva-3">
        Nivå 3
      </BreadcrumbsLink>
      <BreadcrumbsList>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="https://designsystemet.no/">Nivå 1</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="https://designsystemet.no/niva-2/">Nivå 2</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="https://designsystemet.no/niva-3/">Nivå 3</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="#">Nivå 4</BreadcrumbsLink>
        </BreadcrumbsItem>
      </BreadcrumbsList>
    </Breadcrumbs>
  ),
  args: {
    'aria-label': 'Du er her:',
  },
};

export const LargeOcean: Story = {
  name: 'Example Custom Size and Color', 
  render: (args) => (
    <Breadcrumbs {...args}>
      <BreadcrumbsList>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="#">Nivå 1</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="#">Nivå 2</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="#">Nivå 3</BreadcrumbsLink>
        </BreadcrumbsItem>
      </BreadcrumbsList>
    </Breadcrumbs>
  ),
  args: {
    'aria-label': 'Du er her:',
    'data-size': 'lg',
    'data-color': 'additional-color-ocean',
  },
};


export const TestPathSemantics: Story = {
  name: 'Test: Path Semantics And Current Page',
  render: (args) => (
    <Breadcrumbs {...args}>
      <BreadcrumbsList>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="/">Forsiden</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="/aktiviteter">Aktiviteter</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="/aktiviteter/besokstjenesten">
            Besøkstjenesten
          </BreadcrumbsLink>
        </BreadcrumbsItem>
      </BreadcrumbsList>
    </Breadcrumbs>
  ),
  args: {
    'aria-label': 'Du er her:',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // The navigation role appears when the custom element upgrades.
    const nav = await waitFor(() =>
      canvas.getByRole('navigation', { name: 'Du er her:' }),
    );

    const list = within(nav).getByRole('list');
    expect(list.tagName).toBe('OL');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);

    const home = canvas.getByRole('link', { name: 'Forsiden' });
    const activities = canvas.getByRole('link', { name: 'Aktiviteter' });
    const current = canvas.getByRole('link', { name: 'Besøkstjenesten' });
    expect(home).toHaveAttribute('href', '/');
    expect(activities).toHaveAttribute('href', '/aktiviteter');
    expect(current).toHaveAttribute('href', '/aktiviteter/besokstjenesten');

    await waitFor(() => expect(current).toHaveAttribute('aria-current', 'page'));
    expect(home).not.toHaveAttribute('aria-current');
    expect(activities).not.toHaveAttribute('aria-current');
  },
};

export const TestBackButtonAndPath: Story = {
  name: 'Test: Back Button And Path',
  render: (args) => (
    <Breadcrumbs {...args}>
      <BreadcrumbsLink aria-label="Tilbake til aktiviteter" href="/aktiviteter">
        Aktiviteter
      </BreadcrumbsLink>
      <BreadcrumbsList>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="/">Forsiden</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="/aktiviteter">Aktiviteter</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="/aktiviteter/leksehjelp">
            Leksehjelp
          </BreadcrumbsLink>
        </BreadcrumbsItem>
      </BreadcrumbsList>
    </Breadcrumbs>
  ),
  args: {
    'aria-label': 'Du er her:',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() =>
      expect(
        canvas.getByRole('navigation', { name: 'Du er her:' }),
      ).toBeInTheDocument(),
    );

    // At 650px and above, CSS hides the back link when the full trail is present.
    const backLink = canvasElement.querySelector(
      '.ds-breadcrumbs > a',
    ) as HTMLAnchorElement;
    expect(backLink).toHaveAttribute('aria-label', 'Tilbake til aktiviteter');
    expect(backLink).toHaveAttribute('href', '/aktiviteter');
    expect(backLink).not.toBeVisible();

    const current = canvas.getByRole('link', { name: 'Leksehjelp' });
    await waitFor(() => expect(current).toHaveAttribute('aria-current', 'page'));
    expect(backLink).not.toHaveAttribute('aria-current');
  },
};

export const TestBackButtonOnly: Story = {
  name: 'Test: Back Button Only Variant',
  render: (args) => (
    <Breadcrumbs {...args}>
      <BreadcrumbsLink aria-label="Tilbake til aktiviteter" href="/aktiviteter">
        Aktiviteter
      </BreadcrumbsLink>
    </Breadcrumbs>
  ),
  args: {
    'aria-label': 'Du er her:',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const backLink = canvas.getByRole('link', { name: 'Tilbake til aktiviteter' });
    expect(backLink).toHaveAttribute('href', '/aktiviteter');
    expect(backLink).not.toHaveAttribute('aria-current');

    // Digdir omits the navigation landmark for a lone back link.
    const wrapper = canvasElement.querySelector('.ds-breadcrumbs') as HTMLElement;
    await waitFor(() => expect(wrapper).not.toHaveAttribute('role'));
    expect(canvas.queryByRole('navigation')).not.toBeInTheDocument();
  },
};
