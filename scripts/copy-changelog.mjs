// The design portal renders "Hva er nytt" from the CHANGELOG.md published with Storybook.
import { copyFileSync, existsSync } from 'node:fs';

if (!existsSync('storybook-build')) {
  console.error('storybook-build/ finnes ikke - kjør storybook build først.');
  process.exit(1);
}
copyFileSync('CHANGELOG.md', 'storybook-build/CHANGELOG.md');
