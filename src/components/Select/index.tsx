import {
  Select as DigDirSelect,
  type SelectProps as DigDirSelectProps,
} from '@digdir/designsystemet-react';
import {
  SelectOptgroup as DigDirSelectOptgroup,
  type SelectOptgroupProps as DigDirSelectOptgroupProps,
  SelectOption as DigDirSelectOption,
  type SelectOptionProps as DigDirSelectOptionProps,
} from '@digdir/designsystemet-react';

/**
 * Select-komponent som er en wrapper rundt DigDir sin Select.
 * Brukes for nedtrekkslister.
 */
export type SelectProps = DigDirSelectProps;
export const Select: typeof DigDirSelect = DigDirSelect;

// Server components cannot access `Select.*` across the client boundary.
export type SelectOptgroupProps = DigDirSelectOptgroupProps;
export const SelectOptgroup: typeof DigDirSelectOptgroup = DigDirSelectOptgroup;
export type SelectOptionProps = DigDirSelectOptionProps;
export const SelectOption: typeof DigDirSelectOption = DigDirSelectOption;
