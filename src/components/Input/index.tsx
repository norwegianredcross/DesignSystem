import {
  Input as DigDirInput,
  type InputProps as DigDirInputProps,
} from '@digdir/designsystemet-react';

/**
 * An input for text fields.
 */
export type InputProps = DigDirInputProps;
export const Input: typeof DigDirInput = DigDirInput;

Input.displayName = 'Input';
