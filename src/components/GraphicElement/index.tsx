import { forwardRef } from 'react';
import type { Color, DefaultProps } from '../../types';
import type { MergeRight } from '../../utilities';
import './graphic-element.css';
import graphicElementCss from './graphic-element.css?inline';

// Fallback for apps that don't import styles.css.
const GRAPHIC_ELEMENT_STYLE = `@layer ds.theme, ds.base, ds.components, rk.fallback;
@layer rk.fallback {
${graphicElementCss}
}`;

/** Shapes, all built from the arm squares of the cross. */
export type GraphicElementShape =
  | 'corner'
  | 'square'
  | 'angle'
  | 'heart'
  | 'tee'
  | 'bar'
  | 'cross';

/** `isometric` is only available for the shapes in GraphicElementIsoShape. */
export type GraphicElementVariant = 'solid' | 'outline' | 'isometric';

export type GraphicElementIsoShape = 'square' | 'corner' | 'angle' | 'heart' | 'bar';

type GraphicElementIsoFace = 'front' | 'top' | 'right';

type IsoGeometry = {
  w: number;
  h: number;
  faces: { face: GraphicElementIsoFace; d: string }[];
};

export type GraphicElementPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export type GraphicElementSize = 'sm' | 'md' | 'lg';

export type GraphicElementProps = MergeRight<
  DefaultProps,
  {
    /**
     * Which corner the graphic points to. Isometric corner and angle stand
     * (top-*) or lie (bottom-*); isometric bar is vertical (top-left,
     * bottom-right) or horizontal (top-right, bottom-left).
     * @default 'top-left'
     */
    position?: GraphicElementPosition;
    /**
     * For the corner shape: sm 48px, md 68px, lg 96px. Other shapes scale with it.
     * @default 'md'
     */
    size?: GraphicElementSize;
    /** Color scope from the theme. Inherits from the surrounding scope, red by default. */
    'data-color'?: Color;
    className?: string;
    /** Accessible name, used together with `aria-hidden={false}`. */
    'aria-label'?: string;
    /**
     * Hides the graphic from assistive technologies.
     * @default true
     */
    'aria-hidden'?: boolean;
  } & (
    | {
        /**
         * Filled (`solid`) or thin stroke (`outline`).
         * @default 'solid'
         */
        variant?: 'solid' | 'outline';
        /**
         * Which graphic element to render.
         * @default 'corner'
         */
        shape?: GraphicElementShape;
        mirrored?: never;
      }
    | {
        /** 3D variant built from cubes, for square, corner, angle, heart and bar. */
        variant: 'isometric';
        /** @default 'corner' */
        shape?: Exclude<GraphicElementIsoShape, 'heart'>;
        mirrored?: never;
      }
    | {
        variant: 'isometric';
        shape: 'heart';
        /**
         * Isometric heart only: puts the depth on the left.
         * @default false
         */
        mirrored?: boolean;
      }
  )
>;

const UNIT_MAP: Record<GraphicElementSize, number> = {
  sm: 24,
  md: 34,
  lg: 48,
};

const ROTATION_MAP: Record<GraphicElementPosition, number> = {
  'top-left': 270,
  'top-right': 0,
  'bottom-right': 90,
  'bottom-left': 180,
};

const SHAPE_MAP: Record<
  GraphicElementShape,
  { viewBoxW: number; viewBoxH: number; solid: string; outline: string }
> = {
  square: {
    viewBoxW: 34,
    viewBoxH: 34,
    solid: 'M0 0H34V34H0V0Z',
    outline: 'M0 34H34',
  },
  corner: {
    viewBoxW: 68,
    viewBoxH: 68,
    solid: 'M34 0H68V68H0V34H34V0Z',
    outline: 'M0 68H68V0',
  },
  angle: {
    viewBoxW: 68,
    viewBoxH: 68,
    solid: 'M0 0H68V68H34V34H0V0Z',
    outline: 'M0 0H68V68',
  },
  heart: {
    viewBoxW: 96,
    viewBoxH: 72,
    solid: 'M24 0L48 24L72 0L96 24L48 72L0 24L24 0Z',
    outline: 'M0 24L48 72L96 24',
  },
  tee: {
    viewBoxW: 102,
    viewBoxH: 68,
    solid: 'M34 0H68V34H102V68H0V34H34V0Z',
    outline: 'M17 68H85M51 34V68',
  },
  bar: {
    viewBoxW: 102,
    viewBoxH: 34,
    solid: 'M0 0H102V34H0V0Z',
    outline: 'M0 34H102',
  },
  cross: {
    viewBoxW: 102,
    viewBoxH: 102,
    solid:
      'M34 0H68V34H34V0ZM0 34H34V68H0V34ZM68 34H102V68H68V34ZM34 68H68V102H34V68Z',
    outline: 'M51 0V102M0 51H34M68 51H102',
  },
};

// Faces are listed back-to-front so overlaps paint correctly.
const ISO_GEOMETRY = {
  cube: {
    w: 58.89,
    h: 68,
    faces: [
      { face: 'top', d: 'M0 17L29.44 0L58.89 17L29.44 34Z' },
      { face: 'right', d: 'M29.44 34L58.89 17L58.89 51L29.44 68Z' },
      { face: 'front', d: 'M0 17L29.44 34L29.44 68L0 51Z' },
    ],
  },
  cornerStanding: {
    w: 88.33,
    h: 102,
    faces: [
      { face: 'top', d: 'M0 34L29.44 17L58.89 34L29.44 51Z' },
      { face: 'front', d: 'M0 34L29.44 51L29.44 85L0 68Z' },
      { face: 'right', d: 'M58.89 68L88.33 51L88.33 85L58.89 102Z' },
      { face: 'front', d: 'M29.44 51L58.89 68L58.89 102L29.44 85Z' },
      { face: 'top', d: 'M29.44 17L58.89 0L88.33 17L58.89 34Z' },
      { face: 'right', d: 'M58.89 34L88.33 17L88.33 51L58.89 68Z' },
      { face: 'front', d: 'M29.44 17L58.89 34L58.89 68L29.44 51Z' },
    ],
  },
  cornerLying: {
    w: 117.78,
    h: 85,
    faces: [
      { face: 'front', d: 'M0 17L29.44 34L29.44 68L0 51Z' },
      { face: 'top', d: 'M0 17L29.44 34L58.89 17L29.44 0Z' },
      { face: 'right', d: 'M88.33 34L117.78 17L117.78 51L88.33 68Z' },
      { face: 'top', d: 'M58.89 17L88.33 34L117.78 17L88.33 0Z' },
      { face: 'front', d: 'M29.44 34L58.89 51L58.89 85L29.44 68Z' },
      { face: 'right', d: 'M58.89 51L88.33 34L88.33 68L58.89 85Z' },
      { face: 'top', d: 'M29.44 34L58.89 51L88.33 34L58.89 17Z' },
    ],
  },
  angleStanding: {
    w: 88.33,
    h: 119,
    faces: [
      { face: 'top', d: 'M0 17L29.44 0L58.89 17L29.44 34Z' },
      { face: 'front', d: 'M0 17L29.44 34L29.44 68L0 51Z' },
      { face: 'right', d: 'M58.89 85L88.33 68L88.33 102L58.89 119Z' },
      { face: 'front', d: 'M29.44 68L58.89 85L58.89 119L29.44 102Z' },
      { face: 'top', d: 'M29.44 34L58.89 17L88.33 34L58.89 51Z' },
      { face: 'right', d: 'M58.89 51L88.33 34L88.33 68L58.89 85Z' },
      { face: 'front', d: 'M29.44 34L58.89 51L58.89 85L29.44 68Z' },
    ],
  },
  angleLying: {
    w: 88.33,
    h: 102,
    faces: [
      { face: 'right', d: 'M58.89 34L88.33 17L88.33 51L58.89 68Z' },
      { face: 'top', d: 'M29.44 17L58.89 34L88.33 17L58.89 0Z' },
      { face: 'front', d: 'M0 34L29.44 51L29.44 85L0 68Z' },
      { face: 'top', d: 'M0 34L29.44 51L58.89 34L29.44 17Z' },
      { face: 'front', d: 'M29.44 51L58.89 68L58.89 102L29.44 85Z' },
      { face: 'right', d: 'M58.89 68L88.33 51L88.33 85L58.89 102Z' },
      { face: 'top', d: 'M29.44 51L58.89 68L88.33 51L58.89 34Z' },
    ],
  },
  heart: {
    w: 102,
    h: 88.33,
    faces: [
      { face: 'front', d: 'M17 0L34 29.44L17 58.89L0 29.44Z' },
      { face: 'top', d: 'M17 0L51 0L68 29.44L34 29.44Z' },
      { face: 'right', d: 'M51 58.89L85 58.89L68 88.33L34 88.33Z' },
      { face: 'front', d: 'M34 29.44L51 58.89L34 88.33L17 58.89Z' },
      { face: 'right', d: 'M68 29.44L102 29.44L85 58.89L51 58.89Z' },
      { face: 'front', d: 'M51 0L68 29.44L51 58.89L34 29.44Z' },
      { face: 'top', d: 'M51 0L85 0L102 29.44L68 29.44Z' },
    ],
  },
  heartMirrored: {
    w: 102,
    h: 88.33,
    faces: [
      { face: 'front', d: 'M85 0L68 29.44L85 58.89L102 29.44Z' },
      { face: 'top', d: 'M85 0L51 0L34 29.44L68 29.44Z' },
      { face: 'right', d: 'M51 58.89L17 58.89L34 88.33L68 88.33Z' },
      { face: 'front', d: 'M68 29.44L51 58.89L68 88.33L85 58.89Z' },
      { face: 'right', d: 'M34 29.44L0 29.44L17 58.89L51 58.89Z' },
      { face: 'front', d: 'M51 0L34 29.44L51 58.89L68 29.44Z' },
      { face: 'top', d: 'M51 0L17 0L0 29.44L34 29.44Z' },
    ],
  },
  barHorizontal: {
    w: 117.78,
    h: 102,
    faces: [
      { face: 'top', d: 'M0 17L29.44 0L58.89 17L29.44 34Z' },
      { face: 'front', d: 'M0 17L29.44 34L29.44 68L0 51Z' },
      { face: 'top', d: 'M29.44 34L58.89 17L88.33 34L58.89 51Z' },
      { face: 'front', d: 'M29.44 34L58.89 51L58.89 85L29.44 68Z' },
      { face: 'top', d: 'M58.89 51L88.33 34L117.78 51L88.33 68Z' },
      { face: 'right', d: 'M88.33 68L117.78 51L117.78 85L88.33 102Z' },
      { face: 'front', d: 'M58.89 51L88.33 68L88.33 102L58.89 85Z' },
    ],
  },
  barVertical: {
    w: 58.89,
    h: 136,
    faces: [
      { face: 'right', d: 'M29.44 102L58.89 85L58.89 119L29.44 136Z' },
      { face: 'front', d: 'M0 85L29.44 102L29.44 136L0 119Z' },
      { face: 'right', d: 'M29.44 68L58.89 51L58.89 85L29.44 102Z' },
      { face: 'front', d: 'M0 51L29.44 68L29.44 102L0 85Z' },
      { face: 'top', d: 'M0 17L29.44 0L58.89 17L29.44 34Z' },
      { face: 'right', d: 'M29.44 34L58.89 17L58.89 51L29.44 68Z' },
      { face: 'front', d: 'M0 17L29.44 34L29.44 68L0 51Z' },
    ],
  },
} satisfies Record<string, IsoGeometry>;

const ISO_MAP: Record<GraphicElementIsoShape, Record<GraphicElementPosition, IsoGeometry>> = {
  square: {
    'top-left': ISO_GEOMETRY.cube,
    'top-right': ISO_GEOMETRY.cube,
    'bottom-left': ISO_GEOMETRY.cube,
    'bottom-right': ISO_GEOMETRY.cube,
  },
  corner: {
    'top-left': ISO_GEOMETRY.cornerStanding,
    'top-right': ISO_GEOMETRY.cornerStanding,
    'bottom-left': ISO_GEOMETRY.cornerLying,
    'bottom-right': ISO_GEOMETRY.cornerLying,
  },
  angle: {
    'top-left': ISO_GEOMETRY.angleStanding,
    'top-right': ISO_GEOMETRY.angleStanding,
    'bottom-left': ISO_GEOMETRY.angleLying,
    'bottom-right': ISO_GEOMETRY.angleLying,
  },
  heart: {
    'top-left': ISO_GEOMETRY.heart,
    'top-right': ISO_GEOMETRY.heart,
    'bottom-left': ISO_GEOMETRY.heart,
    'bottom-right': ISO_GEOMETRY.heart,
  },
  bar: {
    'top-left': ISO_GEOMETRY.barVertical,
    'top-right': ISO_GEOMETRY.barHorizontal,
    'bottom-left': ISO_GEOMETRY.barHorizontal,
    'bottom-right': ISO_GEOMETRY.barVertical,
  },
};

const VIEWBOX_UNIT = 34;

function isIsoShape(shape: GraphicElementShape): shape is GraphicElementIsoShape {
  return shape in ISO_MAP;
}

/** Decorative brand graphic built from the arms of the cross. */
export const GraphicElement = forwardRef<SVGSVGElement, GraphicElementProps>(
  (
    {
      shape = 'corner',
      variant = 'solid',
      position = 'top-left',
      size = 'md',
      mirrored = false,
      className,
      'aria-label': ariaLabel,
      'aria-hidden': ariaHidden = true,
      'data-color': dataColor,
      'data-size': dataSize,
      ...rest
    },
    ref
  ) => {
    const unit = UNIT_MAP[size];
    const geometry = SHAPE_MAP[shape];
    const iso =
      variant === 'isometric' && isIsoShape(shape)
        ? shape === 'heart' && mirrored
          ? ISO_GEOMETRY.heartMirrored
          : ISO_MAP[shape][position]
        : undefined;
    const effectiveVariant: GraphicElementVariant =
      variant === 'isometric' && !iso ? 'solid' : variant;
    if (variant === 'isometric' && !iso && import.meta.env.DEV) {
      console.warn(
        `GraphicElement: shape="${shape}" finnes ikke i isometrisk variant (kun ${Object.keys(
          ISO_MAP
        ).join(', ')}). Rendrer solid i stedet.`
      );
    }
    if (mirrored && !(variant === 'isometric' && shape === 'heart') && import.meta.env.DEV) {
      console.warn(
        'GraphicElement: `mirrored` gjelder kun variant="isometric" med shape="heart" og ignoreres her.'
      );
    }
    // Rotating an isometric projection breaks the shading.
    const rotation = iso ? 0 : ROTATION_MAP[position];
    const viewBoxW = iso ? iso.w : geometry.viewBoxW;
    const viewBoxH = iso ? iso.h : geometry.viewBoxH;

    // Rotated inside the SVG: a CSS transform would keep the unrotated layout box.
    const swapAxes = rotation === 90 || rotation === 270;
    const boxW = swapAxes ? viewBoxH : viewBoxW;
    const boxH = swapAxes ? viewBoxW : viewBoxH;
    const width = Math.round((unit * boxW) / VIEWBOX_UNIT);
    const height = Math.round((unit * boxH) / VIEWBOX_UNIT);
    const groupTransform =
      rotation === 90
        ? `rotate(90) translate(0 ${-viewBoxH})`
        : rotation === 180
          ? `rotate(180) translate(${-viewBoxW} ${-viewBoxH})`
          : rotation === 270
            ? `rotate(-90) translate(${-viewBoxW} 0)`
            : undefined;

    return (
      <>
        {/* Not children: React 18 HTML-escapes them, which breaks selectors. */}
        <style
          href="rk-graphic-element"
          precedence="rk"
          dangerouslySetInnerHTML={{ __html: GRAPHIC_ELEMENT_STYLE }}
        />
        <svg
          ref={ref}
          className={className ? `rk-graphic-element ${className}` : 'rk-graphic-element'}
          width={width}
          height={height}
          viewBox={`0 0 ${boxW} ${boxH}`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label={ariaLabel}
          aria-hidden={ariaHidden}
          role={ariaHidden ? undefined : 'img'}
          data-shape={shape}
          data-variant={effectiveVariant}
          data-color={dataColor}
          data-size={dataSize}
          {...rest}
        >
          <g transform={groupTransform}>
            {iso ? (
              iso.faces.map((face, index) => (
                <path
                  key={index}
                  d={face.d}
                  className="rk-graphic-element__face"
                  data-face={face.face}
                />
              ))
            ) : (
              <path
                d={effectiveVariant === 'outline' ? geometry.outline : geometry.solid}
                className="rk-graphic-element__shape"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </g>
        </svg>
      </>
    );
  }
);

GraphicElement.displayName = 'GraphicElement';
