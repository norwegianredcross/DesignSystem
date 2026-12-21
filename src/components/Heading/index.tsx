import { forwardRef, ReactNode } from 'react';
import {
  Heading as DigDirHeading,
  type HeadingProps as DigDirHeadingProps,
} from '@digdir/designsystemet-react';

/**
 * Renders a section heading at the level set by `level`.
 */
export interface HeadingProps extends DigDirHeadingProps {
  /** Required: Semantic heading level (1-6) */
  level: 1 | 2 | 3 | 4 | 5 | 6;
  children?: ReactNode;
}

export const Heading = forwardRef<HTMLHeadingElement, HeadingProps>((props, ref) => {
  return <DigDirHeading ref={ref} {...props} />;
});

Heading.displayName = 'Heading';