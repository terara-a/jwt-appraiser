import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm, access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildPages} from '../scripts/build-pages.ts';

test('Pages serves all game assets and the share card under /jwt-appraiser/', async t => {
  const root = await mkdtemp(join(tmpdir(), 'jwt-appraiser-'));
  t.after(() => rm(root, {recursive:true, force:true}));
  await buildPages(root);
  for (const file of ['client.js', 'dom.js', 'progress.js', 'medals.js', 'album.js', 'pay.js', 'payslip.js', 'medals.svg', 'game.js', 'tokens.js', 'crisis.js', 'passage.js', 'style.css', 'crew.svg', 'harbor.svg', 'sign.svg']) {
    await access(join(root, file));
  }
  for (const file of ['index.html', 'client.js', 'style.css']) {
    assert.doesNotMatch(await readFile(join(root, file), 'utf8'), /\.\.\//);
  }
  const game = await readFile(`${root}/index.html`, 'utf8');
  assert.doesNotMatch(game, /<header\b|MINI GAMES/i);
  assert.match(game, /<h1><a href="\.\/"[^>]*>JWT鑑定士<\/a><\/h1>/);
  const version = game.match(/src="\.\/client\.js\?v=([a-f0-9]{16})"/)?.[1];
  assert.ok(version);
  assert.ok(game.includes(`href="./style.css?v=${version}"`));
  const seen = new Set<string>();
  async function checkImports(file: string) {
    if (seen.has(file)) return;
    seen.add(file);
    const source = await readFile(join(root, file), 'utf8');
    for (const [, module, suffix] of source.matchAll(/from ['"]\.\/([\w-]+\.js)([^'"]*)['"]/g)) {
      assert.equal(suffix, `?v=${version}`, file + ' imports ' + module);
      await checkImports(module);
    }
  }
  await checkImports('client.js');
  assert.ok(!game.includes('desk.html'));
  const desk = await readFile(join(root, 'desk.html'), 'utf8');
  assert.ok(desk.includes('<meta name="robots" content="noindex, nofollow">'));
  assert.ok(desk.includes('./desk.js?v=' + version));
  assert.ok(desk.includes('./desk.css?v=' + version));
  await checkImports('desk.js');
  assert.ok(seen.has('three.js'));
  await access(join(root, 'three-LICENSE.txt'));
  for (const file of ['pay.js','payslip.js','game.js']) assert.ok(seen.has(file));
  const meta = Object.fromEntries([...game.split('</head>')[0].matchAll(
    /<meta (?:name|property)="([^"]+)" content="([^"]+)"/g
  )].map(([, key, value]) => [key, value]));
  const url = `https://terara-a.github.io/jwt-appraiser/`;
  assert.ok(game.includes(`<link rel="canonical" href="${url}">`));
  assert.equal(meta['og:url'], url);
  assert.equal(meta['og:image'], url + 'og.png');
  assert.equal(meta['twitter:card'], 'summary_large_image');
  for (const field of ['title', 'description', 'image', 'image:alt']) {
    assert.ok(meta['og:' + field]);
    assert.equal(meta['twitter:' + field], meta['og:' + field]);
  }
  const png = await readFile(`${root}/og.png`);
  assert.equal(png.readUInt32BE(16), Number(meta['og:image:width']));
  assert.equal(png.readUInt32BE(20), Number(meta['og:image:height']));
});
