import {
  Field as DigDirField, 
  type FieldProps as DigDirFieldProps,
  FieldDescription as DigDirFieldDescription,
  FieldCounter as DigDirFieldCounter,
  type FieldDescriptionProps as DigDirFieldDescriptionProps,
  type FieldCounterProps as DigDirFieldCounterProps,
} from '@digdir/designsystemet-react';
import {
  FieldAffix as DigDirFieldAffix,
  type FieldAffixProps as DigDirFieldAffixProps,
  FieldAffixes as DigDirFieldAffixes,
  type FieldAffixesProps as DigDirFieldAffixesProps,
} from '@digdir/designsystemet-react';

/**
 * Field-komponent for å omslutte skjemafelter.
 * Inkluderer støtte for beskrivelse og tegn-teller.
 */
export const Field: typeof DigDirField = DigDirField;
export const FieldDescription: typeof DigDirFieldDescription = DigDirFieldDescription;
export const FieldCounter: typeof DigDirFieldCounter = DigDirFieldCounter;

export type FieldDescriptionProps = DigDirFieldDescriptionProps;
export type FieldCounterProps = DigDirFieldCounterProps;
export type FieldProps = DigDirFieldProps;


FieldDescription.displayName = 'Field.Description';
FieldCounter.displayName = 'Field.Counter';

// Server components need named imports because they cannot access Field.* across the client boundary.
export type FieldAffixProps = DigDirFieldAffixProps;
export const FieldAffix: typeof DigDirFieldAffix = DigDirFieldAffix;
export type FieldAffixesProps = DigDirFieldAffixesProps;
export const FieldAffixes: typeof DigDirFieldAffixes = DigDirFieldAffixes;
