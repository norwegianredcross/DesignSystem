import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import React from 'react';
import { Carousel, type CarouselProps } from './index';
import { Spinner } from '../SpinnerLoader';
import { expect, within, userEvent, waitFor } from 'storybook/test';
import demo1 from '../../assets/images/carousel-demo-1.svg';
import demo2 from '../../assets/images/carousel-demo-2.svg';
import demo3 from '../../assets/images/carousel-demo-3.svg';

const meta: Meta<typeof Carousel> = {
  title: 'Components/Carousel',
  component: Carousel,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    autoPlay: {
      control: 'boolean',
      description: 'Automatically advance slides',
      defaultValue: false,
    },
    autoDelay: {
      control: 'number',
      description: 'Autoplay delay in seconds',
      defaultValue: 5,
    },
    showArrows: {
      control: 'boolean',
      description: 'Show previous/next arrow buttons',
      defaultValue: true,
    },
    showDots: {
      control: 'boolean',
      description: 'Show position dots',
      defaultValue: true,
    },
    images: { table: { disable: true } },
    variant: {
      control: 'text',
      description: 'Variant of the carousel (optional)',
    },
    slidesPerView: {
      control: { type: 'number', min: 1, max: 5, step: 0.1 },
      description: 'Number of slides to show at once',
      defaultValue: 1,
    },
    slideSpacing: {
      control: 'number',
      description: 'Spacing between slides in px',
      defaultValue: 16,
    },
    cornerRadius: {
      control: 'number',
      description: 'Corner radius for images in px',
      defaultValue: 0,
    },
    'data-size': {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Size token',
    },
    'data-color': {
      control: 'select',
      options: ['primary-color-red', 'secondary-color-orange', 'secondary-color-rust', 'secondary-color-pink', 'additional-color-ocean', 'additional-color-jungle', 'neutral', 'danger'],
      description: 'Color token',
    },
  } as ArgTypes<CarouselProps>,
};

export default meta;
type Story = StoryObj<typeof Carousel>;

export const Default: Story = {
  args: {
    images: [
      {
        src: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=1200&auto=format&fit=crop',
        alt: 'Solnedgang',
      },
      {
        src: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?q=80&w=1200&auto=format&fit=crop',
        alt: 'Fjell',
      },
      {
        src: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?q=80&w=1200&auto=format&fit=crop',
        alt: 'Skog',
      },
    ],
    autoPlay: false,
    autoDelay: 5,
    showArrows: true,
    showDots: true,
    slidesPerView: 1,
    slideSpacing: 16,
    cornerRadius: 0,
  },
  render: (args) => (
    <div style={{ 
      width: '900px', 
      height: '520px', 
      margin: '0 auto', // Center horizontally
      display: 'flex',
      justifyContent: 'center'
    }}>
      <Carousel {...args} />
    </div>
  ),
};

export const MultipleSlides: Story = {
  args: {
    ...Default.args,
    slidesPerView: 2.5,
    slideSpacing: 20,
    cornerRadius: 12,
  },
  render: (args) => (
    <div style={{ 
      width: '1000px', 
      height: '400px', 
      padding: '20px',
      margin: '0 auto', // Center horizontally
      display: 'flex',
      justifyContent: 'center'
    }}>
      <Carousel {...args} />
    </div>
  ),
};

// --- Supabase-powered Story (example feeding images in) ---
type Page =
  | 'Hd'
  | 'Noytralitet'
  | 'Frivillighet'
  | 'Enhet'
  | 'Uavhenighet'
  | 'Humanitet'
  | 'Upartiskhet'
  | 'Konferanselokaler'
  | 'Moterom';

const DEFAULT_STORAGE_BASE_URL =
  'https://fusvxvxrpryswlszwljt.supabase.co/storage/v1/object/public/rodekorskonferanse';

const IMG_EXT = ['jpg', 'jpeg', 'png'];

const folderByPage: Record<string, { path: string; isSpacesFolder: boolean }> = {
  Hd: { path: 'images/spaces/Hd', isSpacesFolder: true },
  Noytralitet: { path: 'images/spaces/Noytralitet', isSpacesFolder: true },
  Frivillighet: { path: 'images/spaces/Frivillighet', isSpacesFolder: true },
  Enhet: { path: 'images/spaces/Enhet', isSpacesFolder: true },
  Uavhenighet: { path: 'images/spaces/Uavhenighet', isSpacesFolder: true },
  Humanitet: { path: 'images/spaces/Humanitet', isSpacesFolder: true },
  Upartiskhet: { path: 'images/spaces/Upartiskhet', isSpacesFolder: true },
  Konferanselokaler: { path: 'images/Konferanselokaler', isSpacesFolder: false },
  Moterom: { path: 'images/Moterom', isSpacesFolder: false },
};

const formatAltText = (filename: string) =>
  filename
    .replace(/\.[^.]+$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

function getImageUrl(storageBaseUrl: string, page: string, filename: string): string {
  const folderInfo = folderByPage[page];
  if (!folderInfo) {
    return `${storageBaseUrl}/images/spaces/${page}/${filename}`;
  }
  return `${storageBaseUrl}/${folderInfo.path}/${filename}`;
}

function createImageLoader() {
  const cache = new Map<string, boolean>();
  const pendingChecks = new Map<string, Promise<boolean>>();
  return function checkImageUrl(url: string): Promise<boolean> {
    if (cache.has(url)) return Promise.resolve(cache.get(url) as boolean);
    if (pendingChecks.has(url)) return pendingChecks.get(url) as Promise<boolean>;
    const p = new Promise<boolean>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const done = (ok: boolean) => {
        cache.set(url, ok);
        pendingChecks.delete(url);
        resolve(ok);
      };
      const timeout = window.setTimeout(() => {
        img.src = '';
        done(false);
      }, 5000);
      img.onload = () => {
        window.clearTimeout(timeout);
        done(true);
      };
      img.onerror = () => {
        window.clearTimeout(timeout);
        done(false);
      };
      img.src = url;
    });
    pendingChecks.set(url, p);
    return p;
  };
}
const checkImageUrl = createImageLoader();

async function discoverImagesForPage(storageBaseUrl: string, page: Page) {
  const results: { src: string; alt: string }[] = [];
  const expectedCount = 6;
  for (let i = 1; i <= expectedCount; i++) {
    const num = i.toString().padStart(2, '0');
    // First extension/casing that resolves wins; the break ends the search
    // for this slide number.
    for (const ext of IMG_EXT) {
      const filename = `${page}_${num}.${ext}`;
      const url = getImageUrl(storageBaseUrl, page, filename);
      if (await checkImageUrl(url)) {
        results.push({ src: url, alt: formatAltText(filename) });
        break;
      }
      const lowerFilename = `${page.toLowerCase()}_${num}.${ext}`;
      const lowerUrl = getImageUrl(storageBaseUrl, page, lowerFilename);
      if (await checkImageUrl(lowerUrl)) {
        results.push({ src: lowerUrl, alt: formatAltText(lowerFilename) });
        break;
      }
    }
  }
  return results;
}

export const WithSupabase: Story = {
  args: {
    autoPlay: false,
    autoDelay: 4,
    showArrows: true,
    showDots: true,
  },
  render: (args) => <SupabaseExample {...args} />,
};

function SupabaseExample(args: Omit<CarouselProps, 'images'>) {
  const [images, setImages] = React.useState<{ src: string; alt: string }[] | null>(null);
  const page: Page = 'Konferanselokaler';
  const base = DEFAULT_STORAGE_BASE_URL;

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const found = await discoverImagesForPage(base, page);
      if (!cancelled) setImages(found);
    })();
    return () => {
      cancelled = true;
    };
  }, [base, page]);

  return (
    <div style={{
      width: '900px',
      height: '520px',
      margin: '0 auto', // Center horizontally
      display: 'flex',
      justifyContent: 'center'
    }}>
      {images === null ? (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', height: '100%' }}>
          <Spinner aria-label="Laster bilder" aria-hidden={true} data-size="sm" />
          Laster bilder…
        </div>
      ) : (
        <Carousel {...(args as CarouselProps)} images={images} slidesPerView={1} />
      )}
    </div>
  );
}

// --- INTERACTION TESTS ---

// Lokale fixtures — testene skal ikke avhenge av eksterne bildetjenester.
// Query-suffikset gir en tredje unik URL fra samme fil.
const localImages = [
  { src: demo1, alt: 'Test bilde 1' },
  { src: demo2, alt: 'Test bilde 2' },
  { src: demo3, alt: 'Test bilde 3' },
];
const testImages = localImages;

/**
 * Tests that next/previous arrow buttons navigate between slides.
 */
export const TestArrowNavigation: Story = {
  name: 'Test: Arrow Navigation',
  args: {
    images: testImages,
    showArrows: true,
    showDots: true,
    autoPlay: false,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Wait for carousel to initialize
    await waitFor(() => {
      expect(canvas.getByRole('button', { name: /neste/i })).toBeInTheDocument();
    });

    // Find the navigation buttons
    const nextButton = canvas.getByRole('button', { name: /neste/i });
    const prevButton = canvas.getByRole('button', { name: /forrige/i });

    // Find all dot buttons to track position
    const dots = canvas.getAllByRole('button', { name: /gå til bilde/i });
    expect(dots.length).toBe(3);

    // Initially, first dot should be selected
    expect(dots[0]).toHaveAttribute('aria-current', 'true');

    // Click next button
    await userEvent.click(nextButton);

    // Wait for the carousel to update
    await waitFor(() => {
      expect(dots[1]).toHaveAttribute('aria-current', 'true');
    });

    // Click next again
    await userEvent.click(nextButton);

    await waitFor(() => {
      expect(dots[2]).toHaveAttribute('aria-current', 'true');
    });

    // Click previous to go back
    await userEvent.click(prevButton);

    await waitFor(() => {
      expect(dots[1]).toHaveAttribute('aria-current', 'true');
    });
  },
};

/**
 * Tests that clicking on dots navigates to the corresponding slide.
 */
export const TestDotNavigation: Story = {
  name: 'Test: Dot Navigation',
  args: {
    images: testImages,
    showArrows: true,
    showDots: true,
    autoPlay: false,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Wait for carousel to initialize
    await waitFor(() => {
      expect(canvas.getAllByRole('button', { name: /gå til bilde/i }).length).toBe(3);
    });

    const dots = canvas.getAllByRole('button', { name: /gå til bilde/i });

    // Initially, first dot should be selected
    expect(dots[0]).toHaveAttribute('aria-current', 'true');

    // Click on the third dot
    await userEvent.click(dots[2]!);

    await waitFor(() => {
      expect(dots[2]).toHaveAttribute('aria-current', 'true');
    });

    // Click on the first dot to go back
    await userEvent.click(dots[0]!);

    await waitFor(() => {
      expect(dots[0]).toHaveAttribute('aria-current', 'true');
    });
  },
};

/**
 * Tests that arrows are disabled when there's only one image.
 */
export const TestSingleImageDisabledArrows: Story = {
  name: 'Test: Single Image (Disabled Arrows)',
  args: {
    images: [testImages[0]!],
    showArrows: true,
    showDots: true,
    autoPlay: false,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Wait for carousel to initialize
    await waitFor(() => {
      expect(canvas.getByRole('button', { name: /neste/i })).toBeInTheDocument();
    });

    // Find the navigation buttons
    const nextButton = canvas.getByRole('button', { name: /neste/i });
    const prevButton = canvas.getByRole('button', { name: /forrige/i });

    // Arrows should be disabled with only one image
    expect(nextButton).toBeDisabled();
    expect(prevButton).toBeDisabled();

    // Dots should not be shown with only one image
    const dots = canvas.queryAllByRole('button', { name: /gå til bilde/i });
    expect(dots.length).toBe(0);
  },
};

/**
 * Tests that arrows can be hidden via showArrows prop.
 */
export const TestHiddenArrows: Story = {
  name: 'Test: Hidden Arrows',
  args: {
    images: testImages,
    showArrows: false,
    showDots: true,
    autoPlay: false,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Wait for dots to appear (indicates carousel is ready)
    await waitFor(() => {
      expect(canvas.getAllByRole('button', { name: /gå til bilde/i }).length).toBe(3);
    });

    // Arrows should not be present
    const nextButton = canvas.queryByRole('button', { name: /neste/i });
    const prevButton = canvas.queryByRole('button', { name: /forrige/i });

    expect(nextButton).not.toBeInTheDocument();
    expect(prevButton).not.toBeInTheDocument();

    // Dots should still work
    const dots = canvas.getAllByRole('button', { name: /gå til bilde/i });
    expect(dots.length).toBe(3);
  },
};

/**
 * Tests that dots can be hidden via showDots prop.
 */
export const TestHiddenDots: Story = {
  name: 'Test: Hidden Dots',
  args: {
    images: testImages,
    showArrows: true,
    showDots: false,
    autoPlay: false,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Wait for arrows to appear
    await waitFor(() => {
      expect(canvas.getByRole('button', { name: /neste/i })).toBeInTheDocument();
    });

    // Dots should not be present
    const dots = canvas.queryAllByRole('button', { name: /gå til bilde/i });
    expect(dots.length).toBe(0);

    // Arrows should still work
    const nextButton = canvas.getByRole('button', { name: /neste/i });
    expect(nextButton).toBeInTheDocument();
  },
};

/**
 * Tests that empty state is handled gracefully.
 */
export const TestEmptyState: Story = {
  name: 'Test: Empty State',
  args: {
    images: [],
    showArrows: true,
    showDots: true,
    autoPlay: false,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    // Check that the empty message is displayed
    expect(canvasElement.textContent).toContain('Ingen bilder');
  },
};

/**
 * Tests that images have proper alt text for accessibility.
 */
export const TestImageAltText: Story = {
  name: 'Test: Image Alt Text',
  args: {
    images: testImages,
    showArrows: true,
    showDots: true,
    autoPlay: false,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    // Wait for <img> elements to be rendered (use querySelectorAll to
    // avoid picking up SVG icons that also match role="img")
    await waitFor(() => {
      const imgs = canvasElement.querySelectorAll('img');
      expect(imgs.length).toBeGreaterThan(0);
    });

    // Check that every <img> tag has a non-empty alt attribute
    const imgs = canvasElement.querySelectorAll('img');
    imgs.forEach((img) => {
      expect(img).toHaveAttribute('alt');
      expect(img.getAttribute('alt')).not.toBe('');
    });
  },
};

/**
 * Tests dot navigation has proper ARIA attributes.
 */
export const TestDotsAccessibility: Story = {
  name: 'Test: Dots Accessibility',
  args: {
    images: testImages,
    showArrows: true,
    showDots: true,
    autoPlay: false,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Wait for carousel to initialize
    await waitFor(() => {
      expect(canvas.getAllByRole('button', { name: /gå til bilde/i }).length).toBe(3);
    });

    // Dots live in a labelled group (plain buttons, not a fake tabs pattern)
    const group = canvas.getByRole('group', { name: /bildeposisjon/i });
    expect(group).toBeInTheDocument();

    // Each dot is labelled; exactly one is marked current
    const dots = canvas.getAllByRole('button', { name: /gå til bilde/i });
    dots.forEach((dot) => {
      expect(dot).toHaveAttribute('aria-label');
    });
    const current = dots.filter((dot) => dot.getAttribute('aria-current') === 'true');
    expect(current.length).toBe(1);
  },
};

/**
 * A parent re-render passing a new array literal with identical content must
 * not blank already-loaded slides.
 */
export const TestRerenderKeepsSlides: Story = {
  name: 'Test: Re-render Keeps Slides Visible',
  render: () => {
    const [, setTick] = React.useState(0);
    return (
      <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
        {/* Inline literal: new identity on every render, same content */}
        <Carousel
          images={[
            { src: localImages[0]!.src, alt: 'Lokalt bilde 1' },
            { src: localImages[1]!.src, alt: 'Lokalt bilde 2' },
          ]}
          showArrows
          showDots
        />
        <button type="button" onClick={() => setTick((n) => n + 1)}>
          Tving re-render
        </button>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Wait until the first image has actually loaded (spinner gone, img visible)
    const firstImage = await waitFor(() => {
      const img = canvasElement.querySelector('img');
      expect(img).not.toBeNull();
      expect(img!.complete).toBe(true);
      return img!;
    });
    await waitFor(() => {
      expect(getComputedStyle(firstImage).opacity).toBe('1');
    });

    // Force two parent re-renders with fresh array identity
    const rerenderButton = canvas.getByRole('button', { name: 'Tving re-render' });
    await userEvent.click(rerenderButton);
    await userEvent.click(rerenderButton);

    // The slide must stay visible — no spinner, no opacity reset
    expect(getComputedStyle(firstImage).opacity).toBe('1');
    expect(canvas.queryByLabelText(/laster bilde/i)).not.toBeInTheDocument();
  },
};

/**
 * WCAG 2.2.2: autoplay exposes a pause control; pausing stops rotation and
 * resuming starts it again.
 */
export const TestAutoplayPauseControl: Story = {
  name: 'Test: Autoplay Pause Control',
  args: {
    images: localImages,
    showArrows: false,
    showDots: true,
    autoPlay: true,
    autoDelay: 0.4,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const pauseButton = await canvas.findByRole('button', { name: /pause automatisk/i });
    expect(pauseButton).not.toHaveAttribute('aria-pressed');

    // Pause immediately, then verify the carousel stays on slide 1
    await userEvent.click(pauseButton);
    expect(canvas.getByRole('button', { name: /start automatisk/i })).toBeInTheDocument();

    const dots = canvas.getAllByRole('button', { name: /gå til bilde/i });
    await new Promise((resolve) => setTimeout(resolve, 1000));
    expect(dots[0]).toHaveAttribute('aria-current', 'true');

    // Resume: rotation advances within a couple of delays.
    // Move the pointer away first — hover on the carousel also pauses it.
    const resumeButton = canvas.getByRole('button', { name: /start automatisk/i });
    await userEvent.click(resumeButton);
    // Focus and hover on the control also pause — release both before waiting.
    resumeButton.blur();
    await userEvent.unhover(resumeButton);
    await waitFor(
      () => {
        expect(dots[1]).toHaveAttribute('aria-current', 'true');
      },
      { timeout: 3000 },
    );
  },
};

export const TestControlContrastInDarkMode: Story = {
  name: 'Test: Play/Pause Control Stays Legible In Dark Mode',
  args: {
    images: localImages,
    showArrows: false,
    showDots: true,
    autoPlay: true,
    autoDelay: 0.4,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    // Set the scheme here rather than in a decorator: themeDecorator writes
    // data-color-scheme during render and would overwrite it. play runs after.
    document.documentElement.setAttribute('data-color-scheme', 'dark');
    try {
      const control = await waitFor(() => {
        const el = canvasElement.querySelector('.rk-carousel__play-pause');
        expect(el, 'play/pause control not found').not.toBeNull();
        return el as HTMLElement;
      });

      const parse = (colour: string) => colour.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      const luminance = ([r = 0, g = 0, b = 0]: number[]) => {
        const f = (c: number) => {
          const v = c / 255;
          return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const style = getComputedStyle(control);
      const [hi = 0, lo = 0] = [luminance(parse(style.color)), luminance(parse(style.backgroundColor))].sort(
        (a, b) => b - a,
      );
      const contrast = (hi + 0.05) / (lo + 0.05);

      // The pill is a hardcoded translucent white because it overlays the
      // slides, so the icon must be pinned dark to match. On the neutral text
      // token it went light in dark mode: 1.18:1.
      expect(
        contrast,
        `dark: icon ${style.color} on pill ${style.backgroundColor} is ${contrast.toFixed(2)}:1`,
      ).toBeGreaterThan(3);
    } finally {
      document.documentElement.removeAttribute('data-color-scheme');
    }
  },
};

/**
 * Regression test: the pause control is a requirement of autoplay itself
 * (WCAG 2.2.2), not of the dots. It used to render inside the dots branch,
 * so autoPlay with showDots={false} produced motion nobody could stop.
 */
export const TestPauseControlWithoutDots: Story = {
  name: 'Test: Pause Control Renders Without Dots',
  args: {
    images: localImages,
    showArrows: true,
    showDots: false,
    autoPlay: true,
    autoDelay: 0.4,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const pauseButton = await canvas.findByRole('button', { name: /pause automatisk/i });
    expect(pauseButton).toBeInTheDocument();
    // No dots, and no empty "Bildeposisjon" group wrapping the pause button
    expect(canvas.queryAllByRole('button', { name: /gå til bilde/i })).toHaveLength(0);
    expect(canvas.queryByRole('group', { name: /bildeposisjon/i })).not.toBeInTheDocument();

    // The changing accessible name describes the next action. Rotation
    // mechanics are covered by "Test: Autoplay Pause Control".
    await userEvent.click(pauseButton);
    expect(canvas.getByRole('button', { name: /start automatisk/i })).toBeInTheDocument();
  },
};

/**
 * Tests the APG carousel semantics: a labelled region with the carousel role
 * description, each slide a labelled "slide" group, only the visible slide
 * exposed to assistive technology, and a polite position status that
 * follows navigation.
 */
export const TestCarouselSemantics: Story = {
  name: 'Test: Carousel ARIA Semantics',
  args: {
    images: localImages,
    showArrows: true,
    showDots: true,
    autoPlay: false,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const region = canvas.getByRole('region', { name: /bildekarusell/i });
    await waitFor(() => expect(region).toHaveAttribute('aria-roledescription', 'carousel'));

    // Wait for Embla to report what is in view
    await waitFor(() => {
      expect(canvas.getAllByRole('button', { name: /gå til bilde/i }).length).toBe(3);
    });

    // Slides are groups labelled by position; hidden slides leave the tree,
    // so the accessible query only finds the visible one.
    const slideNodes = Array.from(canvasElement.querySelectorAll('[aria-roledescription="slide"]'));
    expect(slideNodes).toHaveLength(3);
    expect(slideNodes[0]).toHaveAttribute('aria-label', 'Bilde 1 av 3');
    expect(slideNodes[0]).not.toHaveAttribute('aria-hidden', 'true');
    expect(slideNodes[1]).toHaveAttribute('aria-hidden', 'true');
    expect(slideNodes[2]).toHaveAttribute('aria-hidden', 'true');
    expect(canvas.getAllByRole('group', { name: /bilde \d av 3/i })).toHaveLength(1);

    // The status region announces the position (polite when not autoplaying)
    const status = canvas.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveTextContent('Bilde 1 av 3');

    // Navigating moves both the exposed slide and the announcement
    await userEvent.click(canvas.getByRole('button', { name: /neste/i }));
    await waitFor(() => {
      expect(status).toHaveTextContent('Bilde 2 av 3');
    });
    await waitFor(() => {
      expect(slideNodes[1]).not.toHaveAttribute('aria-hidden', 'true');
      expect(slideNodes[0]).toHaveAttribute('aria-hidden', 'true');
    });
  },
};

/**
 * Regression test: images are plain <img> requests unless the consumer opts
 * in. crossOrigin="anonymous" used to be forced, which made every image from
 * a host without CORS headers fail to load.
 */
export const TestNoForcedCrossOrigin: Story = {
  name: 'Test: crossOrigin Is Opt-In',
  args: {
    images: localImages,
    showArrows: false,
    showDots: false,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const imgs = Array.from(canvasElement.querySelectorAll('img'));
    expect(imgs.length).toBeGreaterThan(0);
    imgs.forEach((img) => {
      expect(img).not.toHaveAttribute('crossorigin');
    });
  },
};

/**
 * Tests the WCAG 2.5.8 target size of the dots: the visible dot stays small,
 * but each button's hit area is at least 24x24 CSS pixels.
 */
export const TestDotTargetSize: Story = {
  name: 'Test: Dot Targets Are 24px',
  args: {
    images: localImages,
    showArrows: false,
    showDots: true,
  },
  render: (args) => (
    <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const dots = await waitFor(() => {
      const found = canvas.getAllByRole('button', { name: /gå til bilde/i });
      expect(found.length).toBe(3);
      return found;
    });
    dots.forEach((dot) => {
      const rect = dot.getBoundingClientRect();
      expect(rect.width, 'dot target width').toBeGreaterThanOrEqual(24);
      expect(rect.height, 'dot target height').toBeGreaterThanOrEqual(24);
    });
  },
};

const plainHtml = (label: string, style: string) => `
  <div class="rk-carousel" role="region" aria-label="${label}" style="${style}">
    <div class="rk-carousel__viewport" tabindex="-1">
      <div class="rk-carousel__slides">
        ${localImages
          .map(
            (image, index) => `
          <div class="rk-carousel__slide" role="group" tabindex="0" aria-label="Bilde ${index + 1} av ${localImages.length}">
            <div class="rk-carousel__slide-inner"><img class="rk-carousel__image" src="${image.src}" alt="${image.alt}"></div>
          </div>`,
          )
          .join('')}
      </div>
    </div>
  </div>`;

const layoutOf = (root: Element) =>
  ['.rk-carousel', '.rk-carousel__viewport', '.rk-carousel__slides', '.rk-carousel__slide', '.rk-carousel__slide-inner', '.rk-carousel__image'].map(
    (selector) => {
      const element = root.matches(selector) ? root : root.querySelector(selector)!;
      const rect = element.getBoundingClientRect();
      const base = root.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        selector,
        box: [rect.left - base.left, rect.top - base.top, rect.width, rect.height].map(Math.round),
        styles: [style.display, style.overflowX, style.padding, style.margin, style.borderRadius, style.backgroundColor, style.objectFit],
      };
    },
  );

/**
 * Tests that plain HTML with the stable classes lays out like the React
 * gallery (without controls), for the defaults and for custom layout values
 * set through the --rk-carousel-* properties, on the carousel or on a parent.
 */
export const TestPlainHtmlMatchesReact: Story = {
  name: 'Test: Plain HTML Matches React',
  render: () => (
    <div style={{ display: 'grid', gap: 16, width: 600 }}>
      {[
        { props: {}, style: '' },
        {
          props: { slidesPerView: 2, slideSpacing: 24, cornerRadius: 12 },
          style: '--rk-carousel-slides-per-view: 2; --rk-carousel-slide-spacing: 24px; --rk-carousel-corner-radius: 12px',
        },
        {
          props: { slidesPerView: 2, slideSpacing: 24, cornerRadius: 12 },
          style: '',
          parentStyle: 'height: 100%; --rk-carousel-slides-per-view: 2; --rk-carousel-slide-spacing: 24px; --rk-carousel-corner-radius: 12px',
        },
      ].map(({ props, style, parentStyle }, index) => (
        <div key={index} data-case={index} style={{ display: 'grid', gap: 16 }}>
          <div data-react style={{ height: 200 }}>
            <Carousel images={localImages} showArrows={false} showDots={false} aria-label={`React ${index + 1}`} {...props} />
          </div>
          <div data-plain style={{ height: 200 }} dangerouslySetInnerHTML={{
              __html: parentStyle
                ? `<div style="${parentStyle}">${plainHtml(`HTML ${index + 1}`, style)}</div>`
                : plainHtml(`HTML ${index + 1}`, style),
            }}
          />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const cases = canvasElement.querySelectorAll('[data-case]');
    expect(cases.length).toBe(3);
    await waitFor(() => {
      canvasElement.querySelectorAll('img').forEach((img) => expect(img.complete).toBe(true));
    });
    cases.forEach((testCase) => {
      const react = testCase.querySelector('[data-react] .rk-carousel')!;
      const plain = testCase.querySelector('[data-plain] .rk-carousel')!;
      expect(layoutOf(plain)).toEqual(layoutOf(react));
    });
    ['1', '2'].forEach((index) => {
      const custom = canvasElement.querySelector(`[data-case="${index}"] [data-plain] .rk-carousel__slide`)!;
      expect(getComputedStyle(custom).paddingLeft).toBe('12px');
      expect(getComputedStyle(custom.firstElementChild!).borderRadius).toBe('12px');
    });
  },
};

/**
 * Tests that the active dot is styled from aria-current alone, so plain HTML
 * only needs the attribute.
 */
export const TestActiveDotFromAriaCurrent: Story = {
  name: 'Test: Active Dot From aria-current',
  render: () => (
    <div className="rk-carousel" style={{ width: 600, height: 200 }}>
      <div className="rk-carousel__dots">
        <div className="rk-carousel__dot-group">
          <button type="button" className="rk-carousel__dot" aria-label="Bilde 1" aria-current="true" />
          <button type="button" className="rk-carousel__dot" aria-label="Bilde 2" />
        </div>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [first, second] = Array.from(canvasElement.querySelectorAll('.rk-carousel__dot')) as [HTMLElement, HTMLElement];
    const fill = (dot: Element) => getComputedStyle(dot, '::before').backgroundColor;
    await waitFor(() => expect(fill(first)).not.toBe(fill(second)));
    const active = fill(first);
    const inactive = fill(second);
    first.removeAttribute('aria-current');
    second.setAttribute('aria-current', 'true');
    await waitFor(() => {
      expect(fill(second)).toBe(active);
      expect(fill(first)).toBe(inactive);
    });
  },
};
