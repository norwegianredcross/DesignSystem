import { Children, forwardRef, ReactNode } from 'react';
import {
  Alert as DigDirAlert,
  type AlertProps as DigDirAlertProps,
} from '@digdir/designsystemet-react';
import { Heading } from '../Heading';

/**
 * Alert-komponent for å vise viktige meldinger til brukeren.
 * Utvider DigDir sin Alert med en synlig tittel.
 */
export interface AlertProps extends DigDirAlertProps {
  children?: ReactNode;
  /**
   * Synlig tittel øverst i varselet. Uten `titleLevel` rendres den som
   * visuelt fremhevet tekst (ikke en overskrift), slik at dokumentets
   * overskriftsrekkefølge ikke brytes.
   */
  title?: string;
  /**
   * Semantisk overskriftsnivå (2–6) for tittelen. Angi nivået som passer
   * inn i sidens overskriftshierarki der varselet vises.
   */
  titleLevel?: 2 | 3 | 4 | 5 | 6;
}

export const Alert = forwardRef<HTMLDivElement, AlertProps>((props, ref) => {
  const { title, titleLevel, children, ...rest } = props;
  // A text-only body is wrapped so the title is not the last child, which is what gives it its spacing.
  const parts = Children.toArray(children);
  const textOnly = parts.length > 0 && parts.every((part) => typeof part === 'string' || typeof part === 'number');
  const body = title && textOnly ? <span>{children}</span> : children;

  return (
    <DigDirAlert ref={ref} {...rest}>
      {title &&
        (titleLevel ? (
          <Heading level={titleLevel}>
            {title}
          </Heading>
        ) : (
          <p className="ds-heading">
            {title}
          </p>
        ))}
      {body}
    </DigDirAlert>
  );
});

Alert.displayName = 'Alert';
