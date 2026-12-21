import { Children, forwardRef, ReactNode } from 'react';
import {
  Alert as DigDirAlert,
  type AlertProps as DigDirAlertProps,
} from '@digdir/designsystemet-react';
import { Heading } from '../Heading';

/**
 * Shows important messages to users. Extends Digdir's Alert with a visible title.
 */
export interface AlertProps extends DigDirAlertProps {
  children?: ReactNode;
  /**
   * Visible title at the top of the alert. Without `titleLevel`, it appears as emphasized
   * text with no heading role, preserving the document's heading order.
   */
  title?: string;
  /**
   * Semantic heading level (2–6) for the title. Match the page's heading hierarchy
   * where the alert appears.
   */
  titleLevel?: 2 | 3 | 4 | 5 | 6;
}

export const Alert = forwardRef<HTMLDivElement, AlertProps>((props, ref) => {
  const { title, titleLevel, children, ...rest } = props;
  // The title gets spacing only when another element follows it.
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
