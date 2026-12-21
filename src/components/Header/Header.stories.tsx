import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { searchItemsFixture } from './searchItems.fixture';
import { expect, within, userEvent, waitFor, fn } from 'storybook/test';
import { Header } from './index';
import avatarPlaceholder from '../../assets/images/person2.jpg';

const meta: Meta<typeof Header> = {
  title: 'Components/Header',
  component: Header,
  parameters: {
    layout: 'fullscreen',
    viewport: {
      defaultViewport: 'desktop',
      viewports: {
        desktop: {
          name: 'Desktop 1366px',
          styles: {
            width: '1366px',
            height: '900px',
          },
        },
        mobile: {
          name: 'Mobile',
          styles: {
            width: '375px',
            height: '667px',
          },
        },
      },
    },
    docs: {
      // Use the MDX file for documentation
      page: null, 
    },
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['default', 'compact'],
      description: "Layout density. 'compact' renders a slimmer header: transparent (non-boxed) logo area, no white logo box, reduced height.",
      table: {
        defaultValue: { summary: 'default' },
      },
    },
    'data-color': {
      control: 'select',
      options: ['primary-color-red', 'neutral', 'secondary-color-rust', 'additional-color-ocean'],
      description: 'Colour scale for the header, set on the `<header>` element: the components inside follow it. The header extension (top bar) does not: it sets light mode on itself, which puts it back on `hoved-beige`. Some red tokens are fixed regardless.',
      defaultValue: 'primary-color-red',
    },
    showUser: {
      control: 'boolean',
      description: 'Show user profile information (avatar/name)',
      defaultValue: true,
    },
    showSearch: {
      control: 'boolean',
      description: 'Show search toggle button',
      defaultValue: true,
    },
    showLogin: {
      control: 'boolean',
      description: 'Show login link',
      defaultValue: true,
    },
    children: {
      control: 'text',
      description: 'Content to display in the expandable menu',
    },
    secondaryLogo: {
      control: false,
      description: 'Secondary logo slot. Legacy boolean + secondaryLogoSrc is still supported.',
    },
    showSecondaryLogo: {
      control: 'boolean',
      description: 'Show the secondary logo on desktop. Mobile is unaffected.',
      table: { defaultValue: { summary: 'true' } },
    },
    secondaryLogoSrc: {
      control: 'text',
      description: 'Source URL for the secondary logo',
    },
    secondaryLogoAlt: {
      control: 'text',
      description: 'Alt text for the secondary logo',
    },
    extensionColor: {
      control: 'select',
      options: ['primary', 'neutral', 'tinted'],
      description: 'Background color variant for the top bar. "tinted" uses a soft pink background.',
    },
    userName: {
      control: 'text',
      description: 'Display name shown next to the avatar. The user block renders only when this is set.',
    },
    userInitials: {
      control: 'text',
      description: 'Initials rendered inside the avatar. Auto-derived from userName if omitted.',
    },
    userAvatarSrc: {
      control: 'text',
      description: 'Avatar image URL. Takes precedence over initials when provided.',
    },
    onUserClick: {
      action: 'user-clicked',
      description: 'Click handler on the user block. When set, the block becomes a keyboard-accessible button.',
    },
  },
};

export default meta;
type Story = StoryObj<typeof Header>;

// Example stories give search, login and the menu somewhere to go, so a copied example has no dead controls.
const menuLinks = (
  <ul style={{ display: 'grid', gap: 'var(--ds-size-3)', padding: 'var(--ds-size-6)', margin: 0, listStyle: 'none' }}>
    <li><a className="ds-link" href="/aktiviteter">Aktiviteter</a></li>
    <li><a className="ds-link" href="/bli-frivillig">Bli frivillig</a></li>
    <li><a className="ds-link" href="/om-oss">Om oss</a></li>
  </ul>
);
const workingDefaults = { searchHref: '/sok', children: menuLinks };

export const Default: Story = {
  args: {
    ...workingDefaults,
    showUser: true,
    userName: 'Kari Nordmann',
    showSearch: true,
    searchItems: searchItemsFixture,
    showLogin: false,
  },
};

export const WithNavItems: Story = {
  name: 'With Navigation',
  args: {
    showSearch: false,
    showLogin: false,
    showMenuButton: false,
    navItems: [
      { label: 'Aktiviteter', href: '/aktiviteter' },
      { label: 'Bli frivillig', href: '/bli-frivillig' },
      { label: 'Om oss', href: '/om-oss' },
    ],
  },
  parameters: {
    docs: {
      description: {
        story:
          'The default variant with `navItems` and no other menu content: the links show in the bar on desktop and in the menu on mobile. `showMenuButton={false}` keeps the menu button on mobile only, so desktop has no empty menu.',
      },
    },
  },
};

export const Guest: Story = {
  args: {
    ...workingDefaults,
    showUser: false,
    showSearch: true,
    searchItems: searchItemsFixture,
    showLogin: true,
    loginHref: '/logg-inn',
  },
  parameters: {
    docs: {
      description: {
        story: 'Configuration for a non-authenticated user (Guest). Shows login link instead of user profile.',
      },
    },
  },
};

export const NoSearch: Story = {
  args: {
    ...workingDefaults,
    showUser: true,
    userName: 'Kari Nordmann',
    showSearch: false,
    showLogin: false,
  },
};

export const Mobile: Story = {
  args: {
    ...workingDefaults,
    showUser: true,
    userName: 'Kari Nordmann', // On mobile the name is hidden via CSS; only the avatar shows
    showSearch: true,
    searchItems: searchItemsFixture,
    showLogin: false,
  },
  parameters: {
    viewport: {
      defaultViewport: 'mobile',
    },
  },
};

export const WithSecondaryLogo: Story = {
  args: {
    ...workingDefaults,
    showUser: true,
    userName: 'Kari Nordmann',
    showSearch: true,
    searchItems: searchItemsFixture,
    showLogin: false,
    secondaryLogo: true,
    secondaryLogoSrc: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Figma-1-logo.png/640px-Figma-1-logo.png',
    secondaryLogoAlt: 'Figma Logo',
  },
  parameters: {
    docs: {
      description: {
        story: 'Header with a secondary logo displayed next to the main logo, separated by a divider.',
      },
    },
  },
};

export const WithMenuContent: Story = {
  args: {
    showUser: true,
    userName: 'Kari Nordmann',
    showSearch: true,
    searchItems: searchItemsFixture,
    showLogin: false,
    searchHref: '/sok',
    children: menuLinks,
  },
};

export const WithRealUser: Story = {
  args: {
    ...workingDefaults,
    showUser: true,
    showSearch: true,
    searchItems: searchItemsFixture,
    showLogin: false,
    userName: 'Ola Nordmann',
  },
  parameters: {
    docs: {
      description: {
        story: 'Pass `userName` and the avatar initials are auto-derived (here: "ON").',
      },
    },
  },
};

export const WithExplicitInitials: Story = {
  args: {
    ...workingDefaults,
    showUser: true,
    showSearch: true,
    searchItems: searchItemsFixture,
    showLogin: false,
    userName: 'Ola',
    userInitials: 'ON',
  },
  parameters: {
    docs: {
      description: {
        story: 'Override auto-derivation by supplying `userInitials` explicitly.',
      },
    },
  },
};

export const WithAvatarImage: Story = {
  args: {
    ...workingDefaults,
    showUser: true,
    showSearch: true,
    searchItems: searchItemsFixture,
    showLogin: false,
    userName: 'Kari Hansen',
    userAvatarSrc: avatarPlaceholder,
  },
  parameters: {
    docs: {
      description: {
        story: 'When `userAvatarSrc` is provided, the avatar renders the image instead of initials.',
      },
    },
  },
};

export const ClickableUser: Story = {
  args: {
    ...workingDefaults,
    showUser: true,
    showSearch: true,
    searchItems: searchItemsFixture,
    showLogin: false,
    userName: 'Ola Nordmann',
    onUserClick: fn(),
  },
  parameters: {
    docs: {
      description: {
        story: 'When `onUserClick` is provided, the user block becomes a keyboard-accessible button (role="button", tabIndex=0, Enter/Space activation).',
      },
    },
  },
};

export const NeutralColor: Story = {
  args: {
    ...workingDefaults,
    'data-color': 'neutral',
    showUser: true,
    userName: 'Kari Nordmann',
    showSearch: true,
    searchItems: searchItemsFixture,
    showLogin: false,
  },
  parameters: {
    docs: {
      description: {
        story: '`data-color="neutral"` sets the colour scale for the components inside the header. The top bar (`extension`) does not follow it: it stays on light `hoved-beige`.',
      },
    },
  },
};

export const Compact: Story = {
  args: {
    searchHref: '/sok',
    variant: 'compact',
    showUser: false,
    showSearch: true,
    searchItems: searchItemsFixture,
    showLogin: false,
    showMenuButton: false,
    showNavItems: true,
    navItems: [
      { label: 'Design', href: 'design' },
      { label: 'Komponenter', href: 'components' },
      { label: 'Kode', href: 'code' },
    ],
  },
  parameters: {
    docs: {
      description: {
        story: "The `compact` variant: a slimmer, lighter header (transparent logo area, no white logo box, reduced height). Useful for documentation sites, dashboards, or any app wanting a lighter top bar.",
      },
    },
  },
};

export const WithoutJavaScriptLinks: Story = {
  name: 'Links That Work Without JavaScript',
  args: {
    showSearch: true,
    searchHref: '/sok',
    searchItems: searchItemsFixture,
    showCta: true,
    ctaHref: '/gi-gave',
    showLanguageSwitch: true,
    languageHrefs: { NO: '/', EN: '/en' },
    showHeaderExtension: true,
  },
  parameters: {
    docs: {
      description: {
        story: 'With `searchHref`, `ctaHref` and `languageHrefs`, search, the CTA and the language switch are real links and forms, so they work before JavaScript has loaded.',
      },
    },
  },
};

// --- INTERACTION TESTS ---

export const TestInteraction: Story = {
  name: 'Test: Interaction',
  args: {
    showUser: true,
    userName: 'Kari Nordmann',
    showSearch: true,
    searchItems: searchItemsFixture,
    showLogin: false,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Logo link should be present
    const logoLink = canvas.getByRole('link', { name: /hjem/i });
    expect(logoLink).toBeInTheDocument();

    // Menu button should be present and toggle
    const menuButton = canvas.getByRole('button', { name: /meny/i });
    expect(menuButton).toBeInTheDocument();
    expect(canvas.queryByRole('region', { name: 'Meny' })).not.toBeInTheDocument();

    await userEvent.click(menuButton);

    await waitFor(() => {
      expect(canvas.getByRole('region', { name: 'Meny' })).toBeVisible();
    });

    // Close menu
    await userEvent.click(menuButton);

    await waitFor(() => {
      expect(canvas.queryByRole('region', { name: 'Meny' })).not.toBeInTheDocument();
    });

    // Search button should be present and toggle
    const searchButton = canvas.getByRole('button', { name: /søk/i });
    expect(searchButton).toBeInTheDocument();
    expect(searchButton).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(searchButton);

    await waitFor(() => {
      expect(searchButton).toHaveAttribute('aria-expanded', 'true');
    });
  },
};

export const TestMobileMenuFlow: Story = {
  name: 'Test: Mobile Menu Flow',
  args: {
    // showMenuButton is OFF on purpose: below 850px the Header forces the
    // menu button through CSS because desktop navigation is hidden.
    showMenuButton: false,
    showNavItems: true,
    showUser: false,
    showSearch: false,
    showLogin: false,
    showLanguageSwitch: true,
    navItems: [
      { label: 'Design', href: 'design' },
      { label: 'Komponenter', href: 'components' },
    ],
    children: (
      <nav aria-label="Mobilmeny">
        <a href="#design">Design</a>
      </nav>
    ),
  },
  parameters: {
    viewport: { defaultViewport: 'mobile' },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // CSS exposes the menu toggle at the mobile breakpoint.
    const menuButton = await canvas.findByRole('button', { name: /meny/i });
    expect(canvas.queryByRole('region', { name: 'Meny' })).not.toBeInTheDocument();

    // Open: the slotted menu content renders, and the language switcher
    // moves INTO the overlay (mobile places utilities inside the menu).
    await userEvent.click(menuButton);
    await waitFor(() => {
      expect(canvas.getByRole('region', { name: 'Meny' })).toBeVisible();
      expect(canvas.getByRole('navigation', { name: 'Mobilmeny' })).toBeVisible();
      expect(canvas.getByText('Språk')).toBeVisible();
    });

    // The menu is light, so the language label and link use the neutral text colour, not the header's contrast
    // colour, also on a page without data-color-scheme (Storybook always sets one, which hid this).
    const utilities = canvasElement.ownerDocument.querySelector('.rk-header__menu-utilities') as HTMLElement;
    const schemed: [Element, string][] = [];
    for (let el = utilities.parentElement; el; el = el.parentElement) {
      const value = el.getAttribute('data-color-scheme');
      if (value) {
        schemed.push([el, value]);
        el.removeAttribute('data-color-scheme');
      }
    }
    try {
      const probe = document.createElement('span');
      probe.style.color = 'var(--ds-color-neutral-text-default)';
      utilities.append(probe);
      const neutralText = getComputedStyle(probe).color;
      probe.remove();
      for (const selector of ['.rk-header__language-label', '.rk-header__language-link']) {
        expect(getComputedStyle(utilities.querySelector(selector)!).color).toBe(neutralText);
      }
    } finally {
      for (const [el, value] of schemed) el.setAttribute('data-color-scheme', value);
    }
    // Not behind prefers-color-scheme: with a dark OS the menu is still neutral.
    const inColorSchemeQuery = (rule: CSSRule): boolean =>
      [...((rule as CSSGroupingRule).cssRules ?? [])].some((child) =>
        child instanceof CSSStyleRule && child.selectorText.includes('.rk-header__menu-utilities .rk-header__language-')
          ? rule instanceof CSSMediaRule && rule.conditionText.includes('prefers-color-scheme')
          : inColorSchemeQuery(child),
      );
    const sheets = [...canvasElement.ownerDocument.styleSheets].flatMap((sheet) => {
      try {
        return [...sheet.cssRules];
      } catch {
        return [];
      }
    });
    expect(sheets.some(inColorSchemeQuery)).toBe(false);

    // Close via the same native toggle.
    await userEvent.click(menuButton);
    await waitFor(() => {
      expect(canvas.queryByRole('region', { name: 'Meny' })).not.toBeInTheDocument();
      expect(canvas.queryByRole('navigation', { name: 'Mobilmeny' })).not.toBeInTheDocument();
    });
  },
};

export const TestEscapeAndFocusReturn: Story = {
  name: 'Test: Escape Closes Overlays And Returns Focus',
  args: {
    showUser: false,
    showSearch: true,
    searchItems: searchItemsFixture,
    showLogin: false,
    showMenuButton: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const doc = canvasElement.ownerDocument;
    const searchButton = canvas.getByRole('button', { name: /søk/i });

    // Opening the search moves focus into the search field, so the screen
    // reader lands in the overlay instead of staying on the toggle button.
    await userEvent.click(searchButton);
    await waitFor(() => {
      expect(doc.activeElement).toBe(canvas.getByRole('searchbox', { name: /søk/i }));
    });

    // Escape closes the overlay and hands focus BACK to the button that
    // opened it - without this the browser drops focus to <body> and a
    // keyboard user loses their place.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(searchButton).toHaveAttribute('aria-expanded', 'false');
      expect(doc.activeElement).toBe(searchButton);
    });

    // Native menu Escape/focus behaviour is covered with real keyboard input
    // in progressiveEnhancement.test.ts (storybook userEvent is synthetic).

  },
};

export const TestThemeSwitchSync: Story = {
  name: 'Test: Theme Switch Follows Page Scheme',
  args: {
    showUser: false,
    showSearch: false,
    showLogin: false,
    showHeaderExtension: true,
    showModeToggle: true,
  },
  decorators: [
    (Story) => {
      // Simulate a page that is ALREADY dark before the Header mounts -
      // the scenario where the hardcoded 'light' initial state desynced
      // the switch and made the first toggle a visual no-op.
      document.documentElement.setAttribute('data-color-scheme', 'dark');
      return <Story />;
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    try {
      const toggle = canvas.getByRole('switch');

      // The switch reads the real scheme: page is dark, so it starts ON.
      expect(toggle).toBeChecked();

      // First toggle now actually changes the page (dark -> light).
      await userEvent.click(toggle);
      await waitFor(() => {
        expect(document.documentElement.getAttribute('data-color-scheme')).toBe('light');
        expect(toggle).not.toBeChecked();
      });
    } finally {
      document.documentElement.removeAttribute('data-color-scheme');
    }
  },
};

export const TestColorSchemeControlled: Story = {
  name: 'Test: controlled colorScheme',
  args: {
    showUser: false,
    showSearch: false,
    showLogin: false,
    showHeaderExtension: true,
    showModeToggle: true,
    onColorSchemeChange: fn(),
  },
  // The consumer owns the scheme: it holds the value, hands it to the
  // Header and applies it wherever it wants (here: nowhere on purpose, to
  // prove the Header itself no longer touches the document when controlled).
  render: (args) => {
    const [scheme, setScheme] = useState<'light' | 'dark'>('dark');
    return (
      <Header
        {...args}
        colorScheme={scheme}
        onColorSchemeChange={(next) => {
          setScheme(next);
          args.onColorSchemeChange?.(next);
        }}
      />
    );
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('switch');
    // Starts where the consumer says, whatever the page's attribute is
    // (Storybook's theme projects set one; the Header must not care).
    expect(toggle).toBeChecked();
    const pageSchemeBefore = document.documentElement.getAttribute('data-color-scheme');

    await userEvent.click(toggle);
    await waitFor(() => expect(toggle).not.toBeChecked());
    expect(args.onColorSchemeChange).toHaveBeenCalledWith('light');
    // Controlled: the Header reported the change and left the document alone.
    expect(document.documentElement.getAttribute('data-color-scheme')).toBe(pageSchemeBefore);
  },
};

export const TestUserClick: Story = {
  name: 'Test: User block click',
  args: {
    showUser: true,
    showSearch: false,
    showLogin: false,
    userName: 'Ola Nordmann',
    onUserClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    // Name renders and initials derive to "ON"
    // DigDir Avatar exposes initials via data-initials (CSS pseudo-element), not text content.
    expect(canvas.getByText('Ola Nordmann')).toBeInTheDocument();
    expect(canvas.getByLabelText('Ola Nordmann')).toHaveAttribute('data-initials', 'ON');

    // Block is a keyboard-accessible button
    const userBlock = canvas.getByRole('button', { name: /Ola Nordmann/i });
    expect(userBlock).toHaveAttribute('tabIndex', '0');

    await userEvent.click(userBlock);
    await waitFor(() => {
      expect(args.onUserClick).toHaveBeenCalledTimes(1);
    });

    userBlock.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(args.onUserClick).toHaveBeenCalledTimes(3);
  },
};

export const TestMenuSearchAndResultFlow: Story = {
  name: 'Test: Menu, Search And Result Flow',
  args: {
    showUser: false,
    showLogin: false,
    showSearch: true,
    searchItems: searchItemsFixture,
    showMenuButton: true,
    setPage: fn(),
    children: (
      <nav aria-label="Utvidet meny">
        <a href="#aktiviteter">Aktiviteter</a>
      </nav>
    ),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const menuButton = canvas.getByRole('button', { name: /meny/i });
    const searchButton = canvas.getByRole('button', { name: /søk/i });

    await userEvent.click(menuButton);
    await waitFor(() => {
      expect(canvas.getByRole('region', { name: 'Meny' })).toBeVisible();
      expect(canvas.getByRole('navigation', { name: 'Utvidet meny' })).toBeVisible();
    });

    await userEvent.click(searchButton);
    await waitFor(() => {
      expect(canvas.queryByRole('region', { name: 'Meny' })).not.toBeInTheDocument();
      expect(searchButton).toHaveAttribute('aria-expanded', 'true');
      expect(canvas.queryByRole('navigation', { name: 'Utvidet meny' })).not.toBeInTheDocument();
    });

    const input = canvas.getByRole('searchbox', { name: /søk/i });
    await userEvent.type(input, 'Dialog');
    const result = await canvas.findByRole('link', { name: 'Dialog' });
    expect(result).toHaveAttribute('href', 'components/dialog');
    await userEvent.click(result);

    expect(args.setPage).toHaveBeenCalledTimes(1);
    // Deep link: a component suggestion navigates to that component's spot
    // in the catalogue, not the catalogue root.
    expect(args.setPage).toHaveBeenCalledWith('components/dialog');
    await waitFor(() => {
      expect(searchButton).toHaveAttribute('aria-expanded', 'false');
      expect(canvas.queryByRole('searchbox', { name: /søk/i })).not.toBeInTheDocument();
    });
  },
};

export const TestSearchSuggestionAnnouncement: Story = {
  name: 'Test: Search Suggestions Announced',
  args: {
    showUser: false,
    showLogin: false,
    showSearch: true,
    searchItems: searchItemsFixture,
    showMenuButton: false,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /søk/i }));
    const input = await canvas.findByRole('searchbox', { name: /søk/i });

    // The suggestion list is visual-only; the role="status" live region is
    // what a screen reader hears. Typing must update its text with the
    // number of suggestions...
    await userEvent.type(input, 'Ta');
    await waitFor(() => {
      expect(canvas.getByRole('status')).toHaveTextContent(/forslag/);
    });

    // ...and a query without matches announces the no-results message.
    await userEvent.clear(input);
    await userEvent.type(input, 'xyzxyz');
    await waitFor(() => {
      expect(canvas.getByRole('status')).toHaveTextContent(/xyzxyz/);
    });
  },
};

export const TestSearchSubmit: Story = {
  name: 'Test: Search Submit With Enter',
  args: {
    showUser: false,
    showLogin: false,
    showSearch: true,
    searchItems: searchItemsFixture,
    showMenuButton: false,
    setPage: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /søk/i }));
    const input = await canvas.findByRole('searchbox', { name: /søk/i });

    // Substring matching: "picker" is not a title PREFIX, but must still
    // suggest DatePicker (previously startsWith found nothing).
    await userEvent.type(input, 'picker');
    expect(await canvas.findByRole('link', { name: 'DatePicker' })).toBeVisible();

    // Enter runs the full search: navigates to the search page with the
    // encoded query and closes the overlay (previously a no-op).
    await userEvent.keyboard('{Enter}');
    await waitFor(() => {
      expect(args.setPage).toHaveBeenCalledWith('search/picker');
      expect(canvas.queryByRole('searchbox', { name: /søk/i })).not.toBeInTheDocument();
    });
  },
};

export const TestNavigationCallbacks: Story = {
  name: 'Test: Navigation Callbacks',
  args: {
    showUser: false,
    showSearch: false,
    showMenuButton: false,
    showNavItems: true,
    navItems: [
      { label: 'Komponenter', href: 'components' },
      { label: 'Design', href: 'design' },
    ],
    setPage: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('link', { name: 'Komponenter' }));
    expect(args.setPage).toHaveBeenLastCalledWith('components');

    await userEvent.click(canvas.getByRole('link', { name: /hjem/i }));
    expect(args.setPage).toHaveBeenLastCalledWith('home');
    expect(args.setPage).toHaveBeenCalledTimes(2);
  },
};

export const TestLogoPanelGeometry: Story = {
  name: 'Test: Logo Panel Covers Exactly The Inner Row',
  parameters: {
    // Two headers side by side is a measurement harness, not a page: the
    // duplicate-banner rules fire on the arrangement itself, not on either
    // Header. Every other axe rule stays on.
    a11y: {
      config: {
        rules: [
          { id: 'landmark-no-duplicate-banner', enabled: false },
          { id: 'landmark-unique', enabled: false },
        ],
      },
    },
  },
  render: () => (
    <>
      <div data-testid="plain">
        <Header showUser={false} showSearch={false} showLogin={false} />
      </div>
      <div data-testid="extended">
        <Header
          showUser={false}
          showSearch={false}
          showLogin={false}
          showHeaderExtension
          showModeToggle
        />
      </div>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Below the mobile breakpoint the slab is display:none — nothing to measure.
    if (window.innerWidth <= 850) return;

    const inner = 119; // .rk-header__inner min-height

    // Measured, not hardcoded: the bar's height is a CSS custom property, and
    // a test that restates the number cannot notice the two drifting apart.
    const barHeight = (testId: string) => {
      const bar = canvas.getByTestId(testId).querySelector('.rk-header__extension');
      return bar ? bar.getBoundingClientRect().height : 0;
    };

    // Measuring alone is not enough: `height: var(--typo)` is invalid at
    // computed-value time, so the bar would silently fall back to auto and
    // every measured assertion below would still agree with itself. Pin that
    // the property resolves and that the bar is actually sized by it.
    const extensionHeight = getComputedStyle(
      canvas.getByTestId('extended').querySelector('header') as HTMLElement,
    )
      .getPropertyValue('--rk-header-extension-height')
      .trim();
    expect(extensionHeight, '--rk-header-extension-height must resolve').toMatch(/^\d+px$/);
    expect(barHeight('extended')).toBeCloseTo(Number.parseFloat(extensionHeight), 0);

    // The white slab that continues the logo panel out to the viewport edge
    // is a ::before on the header. It must cover the inner row EXACTLY: drift
    // is invisible against a light page but hangs a white rectangle into a
    // dark one (the bug this guards — the slab was offset by the extension
    // bar's 44px even when no extension rendered). Computed top/height are
    // the only observables a pseudo-element gives us.
    const measure = (testId: string) => {
      const header = canvas.getByTestId(testId).querySelector('header');
      expect(header).not.toBeNull();
      const el = header as HTMLElement;
      const slab = getComputedStyle(el, '::before');
      const top = Number.parseFloat(slab.top);
      const height = Number.parseFloat(slab.height);
      return { headerHeight: el.getBoundingClientRect().height, top, height, bottom: top + height };
    };

    const assertGeometry = (source: string) => {
      // No extension: the inner row starts at the top of the header, so the
      // slab must too — and end flush with the header, not below it.
      const plain = measure('plain');
      expect(barHeight('plain'), source).toBe(0);
      expect(plain.headerHeight, source).toBeCloseTo(inner, 0);
      expect(plain.top, source).toBeCloseTo(0, 0);
      expect(plain.height, source).toBeCloseTo(inner, 0);
      expect(plain.bottom, source).toBeCloseTo(plain.headerHeight, 0);

      // With the extension bar, the slab starts below it and still ends flush.
      const extended = measure('extended');
      const bar = barHeight('extended');
      expect(bar, source).toBeGreaterThan(0);
      expect(extended.headerHeight, source).toBeCloseTo(inner + bar, 0);
      expect(extended.top, source).toBeCloseTo(bar, 0);
      expect(extended.height, source).toBeCloseTo(inner, 0);
      expect(extended.bottom, source).toBeCloseTo(extended.headerHeight, 0);
    };

    assertGeometry('bundled stylesheet');

  },
};

export const TestCompactWordmarkContrast: Story = {
  name: 'Test: Compact Wordmark Stays Legible In Dark Mode',
  args: { variant: 'compact', showUser: false, showSearch: false, showLogin: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Set the scheme HERE rather than in a decorator: themeDecorator writes
    // data-color-scheme in a useEffect during render and would overwrite it.
    // play runs after that effect, so this is the value that survives.
    document.documentElement.setAttribute('data-color-scheme', 'dark');
    try {
      await waitFor(() => {
        const header = canvas.getByRole('banner');
        expect(getComputedStyle(header).backgroundColor).not.toBe('rgb(255, 255, 255)');
      });
      const header = canvas.getByRole('banner');
      const svg = header.querySelector('svg') as SVGElement;
      expect(svg, 'wordmark svg not found').not.toBeNull();

      const parse = (colour: string) => colour.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      // WCAG relative luminance, then the standard contrast ratio.
      const luminance = ([r = 0, g = 0, b = 0]: number[]) => {
        const f = (c: number) => {
          const v = c / 255;
          return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const ratio = (a: number[], b: number[]) => {
        const [hi = 0, lo = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05);
      };

      const ink = getComputedStyle(svg).color;
      const backdrop = getComputedStyle(header).backgroundColor;
      const contrast = ratio(parse(ink), parse(backdrop));

      // Compact drops the white logo panel, so the wordmark sits straight on
      // the header. 3:1 is the WCAG AA floor for non-text graphics; the
      // hardcoded #1e1e1e fill scored about 1.02 against the dark header.
      expect(contrast, `compact dark: wordmark ${ink} on ${backdrop} is ${contrast.toFixed(2)}:1`).toBeGreaterThan(3);
    } finally {
      document.documentElement.removeAttribute('data-color-scheme');
    }
  },
};

export const TestCompactIsActuallyShorter: Story = {
  name: 'Test: Compact Is Shorter Than Default',
  render: () => (
    <>
      <div data-testid="default-variant">
        <Header showUser={false} showSearch={false} showLogin={false} />
      </div>
      <div data-testid="compact-variant">
        <Header variant="compact" showUser={false} showSearch={false} showLogin={false} />
      </div>
    </>
  ),
  parameters: {
    // Two headers side by side is a measurement harness, not a page.
    a11y: {
      config: {
        rules: [
          { id: 'landmark-no-duplicate-banner', enabled: false },
          { id: 'landmark-unique', enabled: false },
        ],
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    if (window.innerWidth <= 850) return; // compact rules are desktop-only

    const height = (testId: string) =>
      (canvas.getByTestId(testId).querySelector('header') as HTMLElement).getBoundingClientRect()
        .height;

    const standard = height('default-variant');
    const compact = height('compact-variant');

    // The variant declares min-height 72px on its inner row. That was
    // unreachable while .logoWrapper stayed a fixed 119px, so compact rendered
    // at exactly the default's height and the prop did nothing.
    expect(standard, 'default header').toBeCloseTo(119, 0);
    expect(compact, `compact header is ${compact}px`).toBeCloseTo(72, 0);
  },
};

export const TestThemeToggleAlwaysReachable: Story = {
  name: 'Test: A Requested Theme Toggle Is Always Reachable',
  parameters: {
    a11y: {
      config: {
        rules: [
          { id: 'landmark-no-duplicate-banner', enabled: false },
          { id: 'landmark-unique', enabled: false },
        ],
      },
    },
  },
  render: () => (
    <>
      {/* The extension carries a switch only when showModeToggle is set. */}
      <div data-testid="extension-without-mode-toggle">
        <Header showHeaderExtension showThemeToggle showUser={false} showSearch={false} showLogin={false} />
      </div>
      <div data-testid="extension-with-mode-toggle">
        <Header
          showHeaderExtension
          showModeToggle
          showThemeToggle
          showUser={false}
          showSearch={false}
          showLogin={false}
        />
      </div>
      <div data-testid="no-extension">
        <Header showThemeToggle showUser={false} showSearch={false} showLogin={false} />
      </div>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Asking for a theme toggle must yield exactly one, whichever surface
    // provides it. Gating the main row on showHeaderExtension alone produced
    // NONE in the first case — the extension renders but holds no switch
    // unless showModeToggle is set, and below 850px CSS hides it outright.
    for (const testId of [
      'extension-without-mode-toggle',
      'extension-with-mode-toggle',
      'no-extension',
    ]) {
      const switches = within(canvas.getByTestId(testId)).queryAllByRole('switch');
      expect(switches.length, `${testId}: exactly one reachable toggle`).toBe(1);
      expect(switches[0]!.closest('header'), `${testId}: inside the header`).not.toBeNull();
    }
  },
};

/**
 * Contract: a bare <Header /> shows chrome only. It used to render a
 * placeholder user ("Frodo Baggins"), a dead login link and a search box
 * over the documentation site's own index for every consumer.
 */
export const TestBareHeaderHasNoPlaceholders: Story = {
  name: 'Test: Bare Header Has No Placeholder User, Login Or Search',
  args: {},
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.queryByText(/frodo/i)).not.toBeInTheDocument();
    expect(canvas.queryByRole('link', { name: /logg inn/i })).not.toBeInTheDocument();
    expect(canvas.queryByRole('button', { name: /søk/i })).not.toBeInTheDocument();
    expect(canvasElement.querySelector('.rk-header__user-info')).toBeNull();
  },
};

/** Opting in to the user block without a userName still shows no invented identity. */
export const TestShowUserWithoutName: Story = {
  name: 'Test: showUser Without userName Shows No User',
  args: { showUser: true },
  play: async ({ canvasElement }) => {
    expect(canvasElement.querySelector('.rk-header__user-info')).toBeNull();
    expect(within(canvasElement).queryByText(/frodo/i)).not.toBeInTheDocument();
  },
};

/** The control for the two above: with a name, the block is there under the class the tests look for. */
export const TestShowUserWithName: Story = {
  name: 'Test: showUser With userName Shows The User',
  args: { showUser: true, userName: 'Kari Nordmann' },
  play: async ({ canvasElement }) => {
    const info = canvasElement.querySelector('.rk-header__user-info');
    expect(info).not.toBeNull();
    expect(info).toHaveTextContent('Kari Nordmann');
  },
};

/**
 * The login link goes where the consumer says. With only a handler, the
 * default "#" navigation is suppressed so the page does not jump to top.
 */
export const TestLoginDestination: Story = {
  name: 'Test: Login Link Destination',
  args: {
    showLogin: true,
    onLoginClick: fn(),
    showMenuButton: false,
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole('link', { name: /logg inn/i });
    expect(link).toHaveAttribute('href', '#');
    await userEvent.click(link);
    expect(args.onLoginClick).toHaveBeenCalledTimes(1);
    // preventDefault held: no "#" fragment navigation happened
    expect(window.location.hash).toBe('');
  },
};

// Native menu keyboard navigation, Escape and pre-hydration interaction are
// exercised in progressiveEnhancement.test.ts using real browser input.

export const SecondaryLogoSlot: Story = {
  args: {
    secondaryLogo: <a href="#partner" aria-label="Partnerens startside">
      <svg width="112" height="28" viewBox="0 0 112 28" aria-hidden="true">
        <text x="0" y="21" fill="currentColor" fontSize="22">Partner</text>
      </svg>
    </a>,
    showSecondaryLogo: true,
    showSearch: true,
    children: <a href="#about">Om oss</a>,
  },
};

export const SecondaryLogoMobileOnly: Story = {
  ...SecondaryLogoSlot,
  args: { ...SecondaryLogoSlot.args, showSecondaryLogo: false },
  parameters: { viewport: { defaultViewport: 'mobile' } },
};

export const TestSecondaryLogoSlot: Story = {
  ...SecondaryLogoSlot,
  name: 'Test: Secondary Logo Slot Survives Search and Menu',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const logo = canvas.getByRole('link', { name: 'Partnerens startside' });
    expect(logo).toHaveAttribute('href', '#partner');
    await userEvent.click(canvas.getByRole('button', { name: /søk/i }));
    expect(logo).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(canvas.getByRole('button', { name: 'Meny' }));
    expect(logo).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(logo).toBeVisible();
  },
};
