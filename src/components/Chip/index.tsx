import {
  Chip as DigDirChip,
  ChipRadioProps as DigDirChipRadioProps,
  ChipCheckboxProps as DigDirChipCheckboxProps,
  ChipRemovableProps as DigDirChipRemovableProps,
  ChipButtonProps as DigDirChipButtonProps,
} from '@digdir/designsystemet-react';
import {
  ChipButton as DigDirChipButton,
  ChipCheckbox as DigDirChipCheckbox,
  ChipRadio as DigDirChipRadio,
  ChipRemovable as DigDirChipRemovable,
} from '@digdir/designsystemet-react';


/**
 * Chip-komponent for filtrering, valg eller handlinger.
 */
// Without explicit typeof, the declaration bundler can emit chip values as types (TS2749).
export const Chip: typeof DigDirChip = DigDirChip;
export type ChipRadioProps = DigDirChipRadioProps;
export type ChipCheckboxProps = DigDirChipCheckboxProps;
export type ChipRemovableProps = DigDirChipRemovableProps;
export type ChipButtonProps = DigDirChipButtonProps;

// Server components need named imports because they cannot access Chip.* across the client boundary.
export const ChipButton: typeof DigDirChipButton = DigDirChipButton;
export const ChipCheckbox: typeof DigDirChipCheckbox = DigDirChipCheckbox;
export const ChipRadio: typeof DigDirChipRadio = DigDirChipRadio;
export const ChipRemovable: typeof DigDirChipRemovable = DigDirChipRemovable;
