import { forwardRef, type FormHTMLAttributes } from 'react';
import styles from './styles.module.css';

/**
 * Form-komponent for skjemaer med Røde Kors' oppsett: feltene fyller kolonnen og har luft mellom
 * ledetekst, felt og feilmelding, og en ledetekst med «Valgfritt» (Tag) har merket til høyre.
 * Knapper beholder sin egen bredde. Lenkene i en ErrorSummary glir mykt til feltene.
 */
export type FormProps = FormHTMLAttributes<HTMLFormElement>;

export const Form = forwardRef<HTMLFormElement, FormProps>(({ className, ...props }, ref) => (
  <form
    {...props}
    ref={ref}
    className={[styles.form, className].filter(Boolean).join(' ')}
  />
));

Form.displayName = 'Form';
