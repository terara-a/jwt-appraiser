import {cp, rm} from 'node:fs/promises';
import {buildInspectorCard} from './jwt-inspector-card.ts';

export async function buildPages(target: string) {
  await cp('site', target, {recursive: true});
  await buildInspectorCard(target);
}

if (import.meta.main) {
  await rm('dist', {recursive: true, force: true});
  await buildPages('dist');
}
