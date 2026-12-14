import { Switch } from '../Switch';

/** Header-internal. Follows the colour scheme, like the extension and the menu it sits in. */
export function ModeToggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <div className="rk-header__extension-content">
      <Switch data-size="sm" checked={checked} onChange={onChange} label={label} color="neutral" />
    </div>
  );
}
