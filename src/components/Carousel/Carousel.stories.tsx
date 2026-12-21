import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import React from 'react';
import { Carousel, type CarouselProps } from './index';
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

// Local images keep these tests independent of external services.
const localImages = [
  { src: demo1, alt: 'Rød vinkelform på lys rosa bakgrunn' },
  { src: demo2, alt: 'Rødt kors med mellomrom på lys beige bakgrunn' },
  { src: demo3, alt: 'Rosa hjerte på mørk rød bakgrunn' },
];

export const Default: Story = {
  args: {
    images: localImages,
    autoPlay: false,
    autoDelay: 5,
    showArrows: true,
    showDots: true,
    slidesPerView: 1,
    slideSpacing: 16,
    cornerRadius: 0,
  },
  render: (args) => (
    <div style={{ width: '100%', maxWidth: '900px', height: '520px', margin: '0 auto' }}>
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
    <div style={{ width: '100%', maxWidth: '1000px', height: '400px', margin: '0 auto' }}>
      <Carousel {...args} />
    </div>
  ),
};



export const TestArrowNavigation: Story = {
  name: 'Test: Arrow Navigation',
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

    await waitFor(() => {
      expect(canvas.getByRole('button', { name: /neste/i })).toBeInTheDocument();
    });

    const nextButton = canvas.getByRole('button', { name: /neste/i });
    const prevButton = canvas.getByRole('button', { name: /forrige/i });

    const dots = canvas.getAllByRole('button', { name: /gå til bilde/i });
    expect(dots.length).toBe(3);

    expect(dots[0]).toHaveAttribute('aria-current', 'true');

    await userEvent.click(nextButton);

    await waitFor(() => {
      expect(dots[1]).toHaveAttribute('aria-current', 'true');
    });

    await userEvent.click(nextButton);

    await waitFor(() => {
      expect(dots[2]).toHaveAttribute('aria-current', 'true');
    });

    await userEvent.click(prevButton);

    await waitFor(() => {
      expect(dots[1]).toHaveAttribute('aria-current', 'true');
    });
  },
};

export const TestDotNavigation: Story = {
  name: 'Test: Dot Navigation',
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

    await waitFor(() => {
      expect(canvas.getAllByRole('button', { name: /gå til bilde/i }).length).toBe(3);
    });

    const dots = canvas.getAllByRole('button', { name: /gå til bilde/i });

    expect(dots[0]).toHaveAttribute('aria-current', 'true');

    await userEvent.click(dots[2]!);

    await waitFor(() => {
      expect(dots[2]).toHaveAttribute('aria-current', 'true');
    });

    await userEvent.click(dots[0]!);

    await waitFor(() => {
      expect(dots[0]).toHaveAttribute('aria-current', 'true');
    });
  },
};

export const TestSingleImageDisabledArrows: Story = {
  name: 'Test: Single Image (Disabled Arrows)',
  args: {
    images: [localImages[0]!],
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

    await waitFor(() => {
      expect(canvas.getByRole('button', { name: /neste/i })).toBeInTheDocument();
    });

    const nextButton = canvas.getByRole('button', { name: /neste/i });
    const prevButton = canvas.getByRole('button', { name: /forrige/i });

    expect(nextButton).toBeDisabled();
    expect(prevButton).toBeDisabled();

    const dots = canvas.queryAllByRole('button', { name: /gå til bilde/i });
    expect(dots.length).toBe(0);
  },
};

export const TestHiddenArrows: Story = {
  name: 'Test: Hidden Arrows',
  args: {
    images: localImages,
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

    await waitFor(() => {
      expect(canvas.getAllByRole('button', { name: /gå til bilde/i }).length).toBe(3);
    });

    const nextButton = canvas.queryByRole('button', { name: /neste/i });
    const prevButton = canvas.queryByRole('button', { name: /forrige/i });

    expect(nextButton).not.toBeInTheDocument();
    expect(prevButton).not.toBeInTheDocument();

    const dots = canvas.getAllByRole('button', { name: /gå til bilde/i });
    expect(dots.length).toBe(3);
  },
};

export const TestHiddenDots: Story = {
  name: 'Test: Hidden Dots',
  args: {
    images: localImages,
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

    await waitFor(() => {
      expect(canvas.getByRole('button', { name: /neste/i })).toBeInTheDocument();
    });

    const dots = canvas.queryAllByRole('button', { name: /gå til bilde/i });
    expect(dots.length).toBe(0);

    const nextButton = canvas.getByRole('button', { name: /neste/i });
    expect(nextButton).toBeInTheDocument();
  },
};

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
    expect(canvasElement.textContent).toContain('Ingen bilder');
  },
};

export const TestImageAltText: Story = {
  name: 'Test: Image Alt Text',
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
    // Check alt text on every slide, including slides hidden from role queries.
    await waitFor(() => {
      const imgs = canvasElement.querySelectorAll('img');
      expect(imgs.length).toBeGreaterThan(0);
    });

    const imgs = canvasElement.querySelectorAll('img');
    imgs.forEach((img) => {
      expect(img).toHaveAttribute('alt');
      expect(img.getAttribute('alt')).not.toBe('');
    });
  },
};

export const TestDotsAccessibility: Story = {
  name: 'Test: Dots Accessibility',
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

    await waitFor(() => {
      expect(canvas.getAllByRole('button', { name: /gå til bilde/i }).length).toBe(3);
    });

    const group = canvas.getByRole('group', { name: /bildeposisjon/i });
    expect(group).toBeInTheDocument();

    const dots = canvas.getAllByRole('button', { name: /gå til bilde/i });
    dots.forEach((dot) => {
      expect(dot).toHaveAttribute('aria-label');
    });
    const current = dots.filter((dot) => dot.getAttribute('aria-current') === 'true');
    expect(current.length).toBe(1);
  },
};

export const TestRerenderKeepsSlides: Story = {
  name: 'Test: Re-render Keeps Slides Visible',
  render: () => {
    const [, setTick] = React.useState(0);
    return (
      <div style={{ width: '600px', height: '400px', margin: '0 auto' }}>
        {/* Keep the array inline so each render passes the same images in a new array. */}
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

    const firstImage = await waitFor(() => {
      const img = canvasElement.querySelector('img');
      expect(img).not.toBeNull();
      expect(img!.complete).toBe(true);
      return img!;
    });
    await waitFor(() => {
      expect(getComputedStyle(firstImage).opacity).toBe('1');
    });

    const rerenderButton = canvas.getByRole('button', { name: 'Tving re-render' });
    await userEvent.click(rerenderButton);
    await userEvent.click(rerenderButton);

    expect(getComputedStyle(firstImage).opacity).toBe('1');
    expect(canvas.queryByLabelText(/laster bilde/i)).not.toBeInTheDocument();
  },
};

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

    await userEvent.click(pauseButton);
    expect(canvas.getByRole('button', { name: /start automatisk/i })).toBeInTheDocument();

    const dots = canvas.getAllByRole('button', { name: /gå til bilde/i });
    await new Promise((resolve) => setTimeout(resolve, 1000));
    expect(dots[0]).toHaveAttribute('aria-current', 'true');

    const resumeButton = canvas.getByRole('button', { name: /start automatisk/i });
    await userEvent.click(resumeButton);
    // Hover pauses rotation even after the user presses play.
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
    // The preview root can keep its own color scheme even when the page is dark.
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

      // The control stays white over photos, so its icon must stay dark in every theme.
      expect(
        contrast,
        `dark: icon ${style.color} on pill ${style.backgroundColor} is ${contrast.toFixed(2)}:1`,
      ).toBeGreaterThan(3);
    } finally {
      document.documentElement.removeAttribute('data-color-scheme');
    }
  },
};

// WCAG 2.2.2 requires a way to pause autoplay even when the dots are hidden.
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
    expect(canvas.queryAllByRole('button', { name: /gå til bilde/i })).toHaveLength(0);
    expect(canvas.queryByRole('group', { name: /bildeposisjon/i })).not.toBeInTheDocument();

    await userEvent.click(pauseButton);
    expect(canvas.getByRole('button', { name: /start automatisk/i })).toBeInTheDocument();
  },
};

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

    await waitFor(() => {
      expect(canvas.getAllByRole('button', { name: /gå til bilde/i }).length).toBe(3);
    });

    // Only visible slides belong in the accessibility tree.
    const slideNodes = Array.from(canvasElement.querySelectorAll('[aria-roledescription="slide"]'));
    expect(slideNodes).toHaveLength(3);
    expect(slideNodes[0]).toHaveAttribute('aria-label', 'Bilde 1 av 3');
    expect(slideNodes[0]).not.toHaveAttribute('aria-hidden', 'true');
    expect(slideNodes[1]).toHaveAttribute('aria-hidden', 'true');
    expect(slideNodes[2]).toHaveAttribute('aria-hidden', 'true');
    expect(canvas.getAllByRole('group', { name: /bilde \d av 3/i })).toHaveLength(1);

    const status = canvas.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveTextContent('Bilde 1 av 3');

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

// Forcing a CORS request breaks images from hosts without CORS headers.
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

// WCAG 2.5.8 calls for a 24 × 24 CSS pixel target even when the dot is smaller.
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

// Plain HTML must be able to mark the active dot with aria-current alone.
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
