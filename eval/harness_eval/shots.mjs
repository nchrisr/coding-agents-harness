// Renders a task's screens in a real browser: screenshots at desktop and phone width, and axe's
// colour-contrast check, which jsdom can't run. Called by shots.py after a run is scored.
//
//   node shots.mjs <workspace> <shots file> <out dir>
//
// The shots file (a task's shots.ts) exports `shots`: [{ name, element }], React elements built
// from the workspace's screens, imported as '@app/...'. Every package comes from the workspace's own
// node_modules, the same pinned set the run used. Writes <out>/<name>-<width>.png and
// <out>/shots.json, and prints the JSON.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [ws, shotsFile, outDir] = process.argv.slice(2).map((p) => path.resolve(p));
const require = createRequire(path.join(ws, 'package.json'));
const WIDTHS = [1280, 390];

async function renderHtml() {
  const esbuild = require('esbuild');
  const tmp = mkdtempSync(path.join(outDir, '.render-'));
  const entry = path.join(tmp, 'entry.mjs');
  writeFileSync(entry, `
    import { renderToStaticMarkup } from 'react-dom/server';
    import { shots } from ${JSON.stringify(shotsFile)};
    export const html = shots.map((shot) => ({ name: shot.name, html: renderToStaticMarkup(shot.element) }));
  `);
  const bundle = path.join(tmp, 'bundle.mjs');
  await esbuild.build({
    entryPoints: [entry], outfile: bundle, bundle: true, format: 'esm', platform: 'node',
    jsx: 'automatic', absWorkingDir: ws, nodePaths: [path.join(ws, 'node_modules')],
    alias: { '@app': path.join(ws, 'src') }, logLevel: 'silent',
    // The bundle's own require() (for React's CommonJS build) needs one in scope.
    banner: { js: `import { createRequire as __cr } from 'node:module'; const require = __cr(${JSON.stringify(path.join(ws, 'package.json'))});` },
  });
  const { html } = await import(pathToFileURL(bundle).href);
  rmSync(tmp, { recursive: true, force: true });
  return html;
}

async function buildCss(pages) {
  const { compile } = require('@tailwindcss/node');
  const { Scanner } = require('@tailwindcss/oxide');
  const themePath = path.join(ws, 'src/styles/theme.css');
  const compiler = await compile(readFileSync(themePath, 'utf8'), {
    base: path.dirname(themePath), onDependency: () => {},
  });
  const scanner = new Scanner({ sources: [{ base: path.join(ws, 'src'), pattern: '**/*', negated: false }] });
  const candidates = new Set(scanner.scan());
  // Classes only in the rendered markup (built at runtime) count too.
  for (const page of pages) {
    for (const match of page.html.matchAll(/class="([^"]*)"/g)) {
      for (const name of match[1].split(/\s+/)) if (name) candidates.add(name);
    }
  }
  return compiler.build([...candidates]);
}

async function launch() {
  const { chromium } = require('playwright-core');
  // The installed Chrome first (no download); Playwright's own Chromium if Chrome is missing.
  try {
    return { browser: await chromium.launch({ channel: 'chrome' }), name: 'chrome' };
  } catch (first) {
    try {
      return { browser: await chromium.launch(), name: 'playwright-chromium' };
    } catch {
      throw new Error(`no browser for screenshots: install Google Chrome, or run \`npx playwright install chromium\` in eval/app (${first.message.split('\n')[0]})`);
    }
  }
}

mkdirSync(outDir, { recursive: true });
const pages = await renderHtml();
const css = await buildCss(pages);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const { browser, name: browserName } = await launch();
const result = { browser: browserName, browser_version: browser.version(), shots: [] };
try {
  for (const page of pages) {
    for (const width of WIDTHS) {
      const tab = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
      await tab.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${page.name}</title>`
        + `<style>${css}</style></head><body class="bg-background text-foreground">${page.html}</body></html>`);
      const file = `${page.name}-${width}.png`;
      await tab.screenshot({ path: path.join(outDir, file), fullPage: true });
      await tab.addScriptTag({ content: axeSource });
      const contrast = await tab.evaluate(async () => {
        const run = await window.axe.run(document, { runOnly: ['color-contrast'] });
        return run.violations.flatMap((v) => v.nodes.map((n) => ({ html: n.html.slice(0, 200), summary: n.failureSummary })));
      });
      // A page wider than the viewport scrolls sideways: things overflow at that width.
      const overflow = await tab.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      result.shots.push({ name: page.name, width, file, contrast, overflow });
      await tab.close();
    }
  }
} finally {
  await browser.close();
}
writeFileSync(path.join(outDir, 'shots.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
