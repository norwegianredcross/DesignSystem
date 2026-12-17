import { Switch } from '../Switch';

/** Header-internal. Always light: both places it sits have a light background. */
export function ModeToggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <div className="rk-header__extension-content">
      <Switch data-size="sm" checked={checked} onChange={onChange} label={label} color="neutral" data-color-scheme="light" />
    </div>
  );
}
