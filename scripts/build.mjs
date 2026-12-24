import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const outputFolder = 'dist';
const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));

await rm(outputFolder, { recursive: true, force: true });
await mkdir(outputFolder);

await build({
  entryPoints: {
    content: 'src/content/main.ts',
    background: 'src/background/main.ts',
    popup: 'src/popup/popup.ts',
  },
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'chrome120',
  outdir: outputFolder,
});

await cp('src/features/results/results.css', `${outputFolder}/content.css`);
await cp('src/popup/popup.html', `${outputFolder}/popup.html`);
await cp('src/popup/popup.css', `${outputFolder}/popup.css`);

const manifest = await readJson('src/manifest.json');
const messages = await readJson('locales/en.json');
const { version } = await readJson('package.json');
const finished = {
  ...manifest,
  name: messages[manifest.name],
  description: messages[manifest.description],
  version,
};
await writeFile(`${outputFolder}/manifest.json`, JSON.stringify(finished, null, 2));
