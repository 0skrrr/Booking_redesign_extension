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
  loader: { '.css': 'text' },
  target: 'chrome120',
  outdir: outputFolder,
});

const pageStyles = await Promise.all(
  ['page/page.css', 'results/results.css'].map((file) => readFile(`src/features/${file}`, 'utf8')),
);
await writeFile(`${outputFolder}/content.css`, pageStyles.join('\n'));
await cp('LICENSE', `${outputFolder}/LICENSE`);
await cp('src/popup/popup.html', `${outputFolder}/popup.html`);
await cp('src/popup/popup.css', `${outputFolder}/popup.css`);

const manifest = await readJson('src/manifest.json');
const languages = ['en', 'cs'];
for (const language of languages) {
  const texts = await readJson(`locales/${language}.json`);
  const names = {
    appName: { message: texts['app.name'] },
    appDescription: { message: texts['app.description'] },
  };
  await mkdir(`${outputFolder}/_locales/${language}`, { recursive: true });
  await writeFile(
    `${outputFolder}/_locales/${language}/messages.json`,
    JSON.stringify(names, null, 2),
  );
}
const { version } = await readJson('package.json');
const finished = {
  ...manifest,
  version,
};
await writeFile(`${outputFolder}/manifest.json`, JSON.stringify(finished, null, 2));
