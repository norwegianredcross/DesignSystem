import { forwardRef, type FormHTMLAttributes } from 'react';

export type FormProps = FormHTMLAttributes<HTMLFormElement>;

/**
 * Form-komponent for skjemaer med Røde Kors' oppsett: feltene fyller kolonnen og har luft mellom
 * ledetekst, felt og feilmelding, og en ledetekst med «Valgfritt» (Tag) har merket rett etter teksten.
 * Knapper beholder sin egen bredde. Lenkene i en ErrorSummary glir mykt til feltene.
 */
export const Form = forwardRef<HTMLFormElement, FormProps>(({ className, ...props }, ref) => (
  <form
    {...props}
    ref={ref}
    className={['rk-form', className].filter(Boolean).join(' ')}
  />
));

Form.displayName = 'Form';
