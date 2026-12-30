import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const guides = ['console', 'portal'];
const selected = process.argv[2];
if (selected && !guides.includes(selected)) throw new Error('Unknown design guide ' + selected);

for (const guide of selected ? [selected] : guides) {
  const source = new URL('designs/' + guide + '/DESIGN.md', root);
  const target = new URL('packages/' + guide + '-kit/DESIGN.md', root);
  const text = readFileSync(source, 'utf8');
  // Links into the implementation become package-local when embedded in npm.
  writeFileSync(target, text.replaceAll('](../../packages/' + guide + '-kit/', ']('));
}
