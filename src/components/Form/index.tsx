import { forwardRef, type FormHTMLAttributes } from 'react';

export type FormProps = FormHTMLAttributes<HTMLFormElement>;

/**
 * Røde Kors form layout. Fields fill the column, with space between label, input and error message.
 * The “Optional” Tag follows the label text directly. Buttons keep their own width.
 * ErrorSummary links scroll smoothly to the fields.
 */
export const Form = forwardRef<HTMLFormElement, FormProps>(({ className, ...props }, ref) => (
  <form
    {...props}
    ref={ref}
    className={['rk-form', className].filter(Boolean).join(' ')}
  />
));

Form.displayName = 'Form';
