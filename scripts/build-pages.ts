import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {cp, rm, readdir, readFile, writeFile} from 'node:fs/promises';
import {buildInspectorCard} from './jwt-inspector-card.ts';

async function versionAssets(target: string) {
  // Version the whole module graph together, including imports of unchanged files.
  const files = (await readdir(target)).filter(f => /\.(html|js|css)$/.test(f)).sort();
  const hash = createHash('sha256');
  const sources = new Map<string, string>();
  for (const file of files) {
    const source = await readFile(join(target, file), 'utf8');
    sources.set(file, source);
    hash.update(file).update(source);
  }
  const version = hash.digest('hex').slice(0, 16);
  for (const [file, source] of sources) {
    const versioned = source.replace(/(['"])(\.\/[\w-]+\.(?:js|css))\1/g, `$1$2?v=${version}$1`);
    if (versioned !== source) await writeFile(join(target, file), versioned);
  }
}

// Can also build the chart as a standalone site at a future Pages root.
export async function buildChart(target: string, source = 'chart') {
  await cp(source, target, {recursive:true});
  await cp('site/crew.svg', join(target, 'crew.svg'));
  await cp('site/sign.svg', join(target, 'sign.svg'));
  await versionAssets(target);
}

export async function buildPages(target: string, demoSource = 'demo', chartSource = 'chart') {
  await cp('site', target, {recursive:true});
  await versionAssets(target);
  await buildInspectorCard(target);

  // Copy unversioned sources so the demo needs no runtime imports from the main site.
  const demo = join(target, '3d');
  await cp(demoSource, demo, {recursive:true});
  for (const file of ['game.js', 'tokens.js', 'pay.js', 'crisis.js', 'passage.js']) {
    await cp(join('site', file), join(demo, file));
  }
  await cp('node_modules/three/build/three.module.min.js', join(demo, 'three.js'));
  await cp('node_modules/three/LICENSE', join(demo, 'three-LICENSE.txt'));
  await versionAssets(demo);
  await buildChart(join(target, 'chart'), chartSource);
}

if (import.meta.main) {
  await rm('dist', {recursive: true, force: true});
  await buildPages('dist');
}
