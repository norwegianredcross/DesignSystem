import { forwardRef, type ReactNode } from 'react';
import {
  Paragraph as DigDirParagraph,
  type ParagraphProps as DigDirParagraphProps,
} from '@digdir/designsystemet-react';
import './paragraph.css';

/** Paragraph-komponent for avsnittstekst. */
export interface ParagraphProps extends DigDirParagraphProps {
  children?: ReactNode;
  /** Font weight. Defaults to Digdir's standard weight. */
  weight?: 'regular' | 'medium' | 'bold';
  /** Italicizes text without changing font weight. */
  italic?: boolean;
}

export const Paragraph = forwardRef<HTMLParagraphElement, ParagraphProps>(
  ({ weight, italic = false, ...props }, ref) => (
    <DigDirParagraph
      {...props}
      ref={ref}
      data-weight={weight}
      data-italic={italic || undefined}
    />
  )
);

Paragraph.displayName = 'Paragraph';
