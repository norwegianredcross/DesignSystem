import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
  Fieldset as DigDirFieldset,
  type FieldsetProps as DigDirFieldsetProps,
} from '@digdir/designsystemet-react';
import {
  FieldsetDescription as DigDirFieldsetDescription,
  type FieldsetDescriptionProps as DigDirFieldsetDescriptionProps,
  FieldsetLegend as DigDirFieldsetLegend,
  type FieldsetLegendProps as DigDirFieldsetLegendProps,
} from '@digdir/designsystemet-react';

const ATTR = 'aria-labelledby';

// designsystemet-web names the fieldset by the legend, the description and a
// <p> right after the legend. A ValidationMessage there is also each field's
// description, so screen readers would read it twice. Keep it out of the name.
const dropValidationFromName = (fieldset: HTMLFieldSetElement) => {
  const ids = fieldset.getAttribute(ATTR)?.split(/\s+/).filter(Boolean) ?? [];
  const kept = ids.filter(
    (id) => fieldset.ownerDocument.getElementById(id)?.getAttribute('data-field') !== 'validation',
  );
  if (kept.length === ids.length) return;
  if (kept.length) fieldset.setAttribute(ATTR, kept.join(' '));
  else fieldset.removeAttribute(ATTR);
};

/**
 * Fieldset-komponent for å gruppere relaterte skjemafelter.
 */
export type FieldsetProps = DigDirFieldsetProps;

const FieldsetRoot = forwardRef<HTMLFieldSetElement, FieldsetProps>(function Fieldset(props, ref) {
  const ownRef = useRef<HTMLFieldSetElement>(null);
  useImperativeHandle(ref, () => ownRef.current as HTMLFieldSetElement);
  const ownLabelledBy = props[ATTR] !== undefined;

  useEffect(() => {
    const fieldset = ownRef.current;
    if (!fieldset || ownLabelledBy) return;
    dropValidationFromName(fieldset);
    const observer = new MutationObserver(() => dropValidationFromName(fieldset));
    observer.observe(fieldset, { attributes: true, attributeFilter: [ATTR] });
    return () => observer.disconnect();
  }, [ownLabelledBy]);

  return <DigDirFieldset ref={ownRef} {...props} />;
});

export const Fieldset = Object.assign(FieldsetRoot, {
  Legend: DigDirFieldsetLegend,
  Description: DigDirFieldsetDescription,
});

// Flat exports of the compound's members, in addition to `Fieldset.*`. A server
// component cannot reach `Fieldset.Member` across the client boundary the way
// client code can, so consumers composing on the server need the members as
// named imports. Digdir exports them this way; the facade passes them on.
export type FieldsetDescriptionProps = DigDirFieldsetDescriptionProps;
export const FieldsetDescription: typeof DigDirFieldsetDescription = DigDirFieldsetDescription;
export type FieldsetLegendProps = DigDirFieldsetLegendProps;
export const FieldsetLegend: typeof DigDirFieldsetLegend = DigDirFieldsetLegend;
