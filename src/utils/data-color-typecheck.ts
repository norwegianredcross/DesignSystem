// Without the token augmentation, Color widens to string. These expected errors
// make type checking fail if unsupported scopes compile.
import type { ButtonProps } from '../components/Button';
import type { TagProps } from '../components/Tag';

// @ts-expect-error -- 'accent' is a dead scope: it matches no RK theme scope
export const deadAccent: ButtonProps = { 'data-color': 'accent' };
// @ts-expect-error -- 'main' is a dead scope: it matches no RK theme scope
export const deadMain: TagProps = { 'data-color': 'main' };
export const alive: ButtonProps = { 'data-color': 'primary-color-red' };
