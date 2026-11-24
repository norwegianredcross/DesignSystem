import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStylesWarning, warnIfStylesMissing } from './warnIfStylesMissing';

describe('warnIfStylesMissing', () => {
  let sentinel = '';
  const element = () =>
    ({ ownerDocument: { defaultView: { getComputedStyle: () => ({ getPropertyValue: () => sentinel }) } } }) as unknown as Element;
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

  beforeEach(() => {
    resetStylesWarning();
    warn.mockClear();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('warns once when the stylesheet is missing', () => {
    sentinel = '';
    warnIfStylesMissing('Footer', element());
    warnIfStylesMissing('Header', element());
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("Import '@norwegianredcross/designsystem/styles'");
  });

  it('stays quiet when the stylesheet is loaded', () => {
    sentinel = ' 1';
    warnIfStylesMissing('Footer', element());
    expect(warn).not.toHaveBeenCalled();
  });

  it('stays quiet in production', () => {
    sentinel = '';
    vi.stubEnv('NODE_ENV', 'production');
    warnIfStylesMissing('Footer', element());
    expect(warn).not.toHaveBeenCalled();
  });

  it('stays quiet without a mounted element', () => {
    sentinel = '';
    warnIfStylesMissing('Footer', null);
    expect(warn).not.toHaveBeenCalled();
  });
});
