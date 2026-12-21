import { forwardRef, ReactNode } from 'react';
import {
  ValidationMessage as DigDirHelpText,
  type ValidationMessageProps as DigDirHelpTextProps,
} from '@digdir/designsystemet-react';

/**
 * Shows validation errors or help text.
 */
export interface ValidationMessageProps extends DigDirHelpTextProps {
  children?: ReactNode;
}

export const ValidationMessage = forwardRef<
  HTMLParagraphElement,
  ValidationMessageProps
>((props, ref) => {
  return <DigDirHelpText ref={ref} {...props} />;
});

ValidationMessage.displayName = 'ValidationMessage';
