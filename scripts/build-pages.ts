import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {cp, rm, readdir, readFile, writeFile} from 'node:fs/promises';
import {buildInspectorCard} from './jwt-inspector-card.ts';

export async function buildPages(target: string) {
  await cp('site', target, {recursive: true});
  await cp('node_modules/three/build/three.module.min.js', join(target, 'three.js'));
  await cp('node_modules/three/LICENSE', join(target, 'three-LICENSE.txt'));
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
  await buildInspectorCard(target);
}

if (import.meta.main) {
  await rm('dist', {recursive: true, force: true});
  await buildPages('dist');
}
