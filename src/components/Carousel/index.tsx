import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import './carousel.css';
import type { DefaultProps } from '../../types';
import type { MergeRight } from '../../utilities';
import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from '@navikt/aksel-icons';
import { Button } from '../Button';
import { useLanguageOptional } from '../../context/LanguageContext';

export type CarouselProps = MergeRight<
  DefaultProps,
  {
    images: { src: string; alt: string }[];
    autoPlay?: boolean;
    autoDelay?: number; // Seconds.
    showArrows?: boolean;
    showDots?: boolean;
    variant?: string;
    slidesPerView?: number;
    slideSpacing?: number; // px
    cornerRadius?: number; // px
    /**
     * Accessible name for the carousel region (APG carousel pattern).
     * Falls back to the translated "Bildekarusell"; pass something specific
     * when a page has more than one carousel.
     */
    'aria-label'?: string;
    /**
     * Forwarded to every <img>. OFF by default: it used to be forced to
     * "anonymous", which makes the browser send a CORS request — and images
     * from any host that does not answer with CORS headers then fail to
     * load entirely, even though a plain <img> would have shown them. Opt in
     * only when the images are known to be CORS-enabled (e.g. for canvas
     * readback).
     */
    crossOrigin?: 'anonymous' | 'use-credentials';
  }
>;

/**
 * Shows a series of images using embla-carousel-react.
 */
export const Carousel: React.FC<CarouselProps> = ({
  images,
  autoPlay = false,
  autoDelay = 5,
  showArrows = true,
  showDots = true,
  variant,
  slidesPerView = 1,
  slideSpacing = 16,
  cornerRadius = 0,
  'aria-label': ariaLabel,
  crossOrigin,
  'data-color': dataColor,
  'data-size': dataSize,
}) => {
  const { t } = useLanguageOptional();

  // The first client render must match the server gallery to avoid hydration errors.
  const [motionAllowed, setMotionAllowed] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const update = () => setMotionAllowed(preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const [stylesReady, setStylesReady] = useState(false);
  const initialSlide = useRef(0);
  useEffect(() => {
    const track = viewport?.firstElementChild;
    if (!viewport || !(track instanceof HTMLElement) || typeof ResizeObserver === 'undefined') return;
    const checkLayout = () => {
      const ready = getComputedStyle(track).display === 'flex';
      const slides = Array.from(track.children);
      const focused = slides.findIndex((slide) => slide.contains(document.activeElement));
      if (focused >= 0) {
        initialSlide.current = focused;
      } else if (ready && viewport.scrollLeft) {
        const first = slides[0]?.getBoundingClientRect().left ?? 0;
        let nearest = Infinity;
        slides.forEach((slide, index) => {
          const distance = Math.abs(slide.getBoundingClientRect().left - first - viewport.scrollLeft);
          if (distance < nearest) {
            nearest = distance;
            initialSlide.current = index;
          }
        });
      }
      setStylesReady(ready);
    };
    checkLayout();
    // The track changes size when styles load late or disappear.
    const observer = new ResizeObserver(checkLayout);
    observer.observe(viewport);
    observer.observe(track);
    return () => observer.disconnect();
  }, [viewport]);

  const options = {
    active: stylesReady && (showArrows || showDots),
    duration: motionAllowed ? 25 : 0,
    loop: true,
    align: 'start' as const,
    containScroll: 'trimSnaps' as const,
    slidesToScroll: 1,
  };

  const [emblaRef, emblaApi] = useEmblaCarousel(options);
  const attachViewport = useCallback((node: HTMLDivElement | null) => {
    setViewport(node);
    emblaRef(node);
  }, [emblaRef]);
  const enhanced = stylesReady && (showArrows || showDots) && Boolean(emblaApi);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);
  // In a looping gallery, several slides can be visible at the same selected index.
  const [slidesInView, setSlidesInView] = useState<number[]>([]);

  const autoDelayMs = useMemo(() => autoDelay * 1000, [autoDelay]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setScrollSnaps(emblaApi.scrollSnapList());
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setSlidesInView(emblaApi.slidesInView());
  }, [emblaApi]);

  // Keyboard focus stops rotation until an explicit restart (APG).
  // Hover suspends it only while the pointer is inside.
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const pointerPauseAction = useRef<boolean | null>(null);

  const scrollTo = useCallback((index: number) => {
    setUserPaused(true);
    emblaApi?.scrollTo(index);
  }, [emblaApi]);
  const scrollPrev = useCallback(() => {
    setUserPaused(true);
    emblaApi?.scrollPrev();
  }, [emblaApi]);
  const scrollNext = useCallback(() => {
    setUserPaused(true);
    emblaApi?.scrollNext();
  }, [emblaApi]);

  useEffect(() => {
    if (!enhanced || !emblaApi) return;
    const stopRotation = () => setUserPaused(true);
    const rememberSelection = () => { initialSlide.current = emblaApi.selectedScrollSnap(); };
    emblaApi.on('select', rememberSelection);
    emblaApi.on('pointerDown', stopRotation);
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    // A drag can change which slides screen readers should reach before the next snap.
    emblaApi.on('slidesInView', onSelect);
    const root = emblaApi.rootNode();
    root.scrollLeft = 0;
    emblaApi.scrollTo(initialSlide.current, true);
    onSelect();
    // Focus acquired before hydration must also stop automatic rotation.
    if (root.parentElement?.contains(document.activeElement)) setUserPaused(true);
    return () => {
      emblaApi.off('select', rememberSelection);
      emblaApi.off('pointerDown', stopRotation);
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
      emblaApi.off('slidesInView', onSelect);
    };
  }, [emblaApi, enhanced, onSelect]);

  useEffect(() => {
    if (emblaApi) {
      emblaApi.reInit();
      setScrollSnaps(emblaApi.scrollSnapList());
    }
  }, [emblaApi, images, slidesPerView, slideSpacing]);

  const autoplayActive = enhanced && autoPlay && motionAllowed && !userPaused && !hoverPaused;

  useEffect(() => {
    if (!autoplayActive || !emblaApi || !images || images.length <= 1) return;
    const timer = window.setInterval(() => {
      if (emblaApi.canScrollNext()) {
        emblaApi.scrollNext();
      }
    }, autoDelayMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [autoplayActive, autoDelayMs, emblaApi, images]);

  const safeSlideCount = Math.max(1, slidesPerView);
  // Defaults live in carousel.css, so plain HTML lays out the same.
  const layoutStyle = {
    ...(safeSlideCount !== 1 && { '--rk-carousel-slides-per-view': safeSlideCount }),
    ...(slideSpacing !== 16 && { '--rk-carousel-slide-spacing': `${slideSpacing}px` }),
    ...(cornerRadius > 0 && { '--rk-carousel-corner-radius': `${cornerRadius}px` }),
  } as React.CSSProperties;

  // Keep every slide accessible until the carousel controls work.
  const isSlideVisible = (index: number) =>
    !enhanced || (slidesInView.length > 0 ? slidesInView.includes(index) : index < safeSlideCount);
  const imageCount = images?.length ?? 0;
  const slideOf = (index: number) =>
    t('carousel.slideOf').replace('{index}', String(index + 1)).replace('{total}', String(imageCount));
  const hasMultiple = imageCount > 1;
  // Autoplay needs a pause control even when the dots are hidden (WCAG 2.2.2).
  const showPauseControl = autoPlay && hasMultiple;
  const showDotControls = showDots && hasMultiple;

  return (
    <div
      className="rk-carousel"
      role="region"
      aria-roledescription={enhanced ? 'carousel' : undefined}
      data-enhanced={enhanced || undefined}
      aria-label={ariaLabel ?? t('carousel.label')}
      data-color={dataColor}
      data-size={dataSize}
      data-variant={variant}
      style={layoutStyle}
      onMouseEnter={autoPlay ? () => setHoverPaused(true) : undefined}
      onMouseLeave={autoPlay ? () => setHoverPaused(false) : undefined}
      onFocus={autoPlay ? (event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setUserPaused(true);
      } : undefined}
    >
      {enhanced && (showArrows || showDotControls || showPauseControl) && (
        <div className="rk-carousel__controls" aria-hidden="false">

          {(showDotControls || showPauseControl) && (
            // Screen readers should announce only the dots as part of the position picker.
            <div className="rk-carousel__dots">
              {showPauseControl && (
                <button
                  type="button"
                  className="rk-carousel__play-pause"
                  disabled={!motionAllowed}
                  onPointerDown={() => { pointerPauseAction.current = !userPaused; }}
                  onPointerCancel={() => { pointerPauseAction.current = null; }}
                  onClick={(event) => {
                    setUserPaused(event.detail > 0 ? pointerPauseAction.current ?? !userPaused : !userPaused);
                    pointerPauseAction.current = null;
                  }}
                  aria-label={!motionAllowed || userPaused ? t('carousel.resumeAutoplay') : t('carousel.pauseAutoplay')}
                >
                  {!motionAllowed || userPaused ? <PlayIcon aria-hidden /> : <PauseIcon aria-hidden />}
                </button>
              )}
              {showDotControls && (
                <div className="rk-carousel__dot-group" role="group" aria-label={t('carousel.imagePosition')}>
                  {scrollSnaps.map((_, index) => {
                    const isActive = index === selectedIndex;
                    return (
                      <button
                        key={`dot-${index}`}
                        type="button"
                        className="rk-carousel__dot"
                        onClick={isActive ? undefined : () => scrollTo(index)}
                        aria-disabled={isActive || undefined}
                        aria-label={`${t('carousel.goToImage')} ${index + 1}`}
                        aria-current={isActive || undefined}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}
          {showArrows && (
            <div className="rk-carousel__arrows">
              <Button
                variant="primary"
                icon={true}
                aria-label={t('carousel.previousImage')}
                onClick={scrollPrev}
                disabled={!hasMultiple}
              >
                <ChevronLeftIcon aria-hidden />
              </Button>
              <Button
                variant="primary"
                icon={true}
                aria-label={t('carousel.nextImage')}
                onClick={scrollNext}
                disabled={!hasMultiple}
              >
                <ChevronRightIcon aria-hidden />
              </Button>
            </div>
          )}

        </div>
      )}

      <div className="rk-carousel__viewport" ref={attachViewport} tabIndex={-1}>
        <div className="rk-carousel__slides">
          {images && images.length > 0 ? (
            images.map((image, index) => (
              <div
                className="rk-carousel__slide"
                key={`image-${index}-${image.src}`}
                role="group"
                // Before enhancement, tabbing to a slide scrolls its image into view.
                tabIndex={enhanced ? -1 : 0}
                aria-roledescription={enhanced ? 'slide' : undefined}
                aria-label={slideOf(index)}
                aria-hidden={isSlideVisible(index) ? undefined : true}
              >
                <div className="rk-carousel__slide-inner">
                  {/* Images and alt text must be available before hydration. */}
                  <img
                    className="rk-carousel__image"
                    src={image.src}
                    alt={image.alt}
                    loading={index < safeSlideCount ? 'eager' : 'lazy'}
                    crossOrigin={crossOrigin}
                  />
                </div>
              </div>
            ))
          ) : (
            <div className="rk-carousel__slide">
              <div className="rk-carousel__empty">{t('carousel.empty')}</div>
            </div>
          )}
        </div>
      </div>

      {/* Silence autoplay announcements so they do not interrupt screen readers. */}
      {enhanced && hasMultiple && (
        <div role="status" aria-live={autoplayActive ? 'off' : 'polite'} className="rk-carousel__status">
          {slideOf(selectedIndex)}
          {images[selectedIndex]?.alt ? `: ${images[selectedIndex].alt}` : ''}
        </div>
      )}


    </div>
  );
};

Carousel.displayName = 'Carousel';
