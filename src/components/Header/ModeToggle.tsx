import { Switch } from '../Switch';

/**
 * Header-internal molecule (not exported from the package): the labelled
 * dark-mode switch that sits in the extension bar and in the mobile menu.
 * It's always drawn in the light scheme, because both places it sits in have
 * a light background regardless of the page's scheme.
 */
export function ModeToggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <div className="rk-header__extension-content">
      <Switch data-size="sm" checked={checked} onChange={onChange} label={label} color="neutral" data-color-scheme="light" />
    </div>
  );
}
