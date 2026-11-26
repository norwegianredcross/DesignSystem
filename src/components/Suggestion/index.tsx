import { type ComponentProps } from 'react';
import {
  EXPERIMENTAL_Suggestion as DigDirSuggestion,
  type SuggestionProps as DigDirSuggestionProps,
} from '@digdir/designsystemet-react';

export type SuggestionProps = DigDirSuggestionProps;

export type SuggestionInputProps = ComponentProps<typeof DigDirSuggestion.Input>;
export type SuggestionListProps = ComponentProps<typeof DigDirSuggestion.List>;
export type SuggestionOptionProps = ComponentProps<typeof DigDirSuggestion.Option>;
export type SuggestionEmptyProps = ComponentProps<typeof DigDirSuggestion.Empty>;
export type SuggestionClearProps = ComponentProps<typeof DigDirSuggestion.Clear>;

/** Experimental Digdir Suggestion. */
// Keep the peer's public type; inferred types leak a transitive web-package import.
export const Suggestion: typeof DigDirSuggestion = DigDirSuggestion;

Suggestion.displayName = 'Suggestion';
