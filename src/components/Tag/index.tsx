import { Tag as DigDirTag } from '@digdir/designsystemet-react';
import type { Color, SeverityColors } from '@digdir/designsystemet-types';
import { forwardRef, type HTMLAttributes } from 'react';

export type TagVariant = 'default' | 'outline';
/** @deprecated Every Tag is rounded now. Will be removed in the next major version. */
export type TagShape = 'squared' | 'rounded';

/**
 * Props mirror @digdir/designsystemet-react Tag and add a `shape` axis.
 * Built from `HTMLAttributes<HTMLSpanElement>` rather than `Omit<DigDirTagProps, …>`
 * — TS Omit on intersection-of-mapped types collapses the shape and loses
 * standard HTML attrs like `className`/`style`.
 */
export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  /**
   * Color scheme. Follows Digdir's `data-color` cascade.
   */
  'data-color'?: Color | SeverityColors;
  /**
   * Changes size for descendant Designsystemet components.
   */
  'data-size'?: 'sm' | 'md' | 'lg';
  /**
   * Visual variant.
   * @default 'default'
   */
  variant?: TagVariant;
  /**
   * @deprecated Every Tag is rounded now, matching Figma. Has no visual effect;
   * `'rounded'` still sets `data-shape`. Will be removed in the next major version.
   */
  shape?: TagShape;
}

export const Tag = forwardRef<HTMLSpanElement, TagProps>(function Tag({ shape, ...rest }, ref) {
  const shapeAttr = shape === 'rounded' ? { 'data-shape': 'rounded' } : undefined;
  return <DigDirTag ref={ref} {...shapeAttr} {...rest} />;
});

Tag.displayName = 'Tag';
