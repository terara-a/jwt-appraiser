import {test} from 'node:test';
import assert from 'node:assert/strict';
import {appendFile, cp, readdir, mkdtemp, readFile, rm, access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildPages,buildChart} from '../scripts/build-pages.ts';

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
  assert.doesNotMatch(game, /3d\/|desk\.html/);
  const seen = await checkGraph(root, 'client.js', version);
  assert.ok(!seen.has('three.js'));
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

async function checkGraph(root: string, entry: string, version: string) {
  const seen = new Set<string>();
  async function checkImports(file: string) {
    if (seen.has(file)) return;
    seen.add(file);
    const source = await readFile(join(root, file), 'utf8');
    assert.doesNotMatch(source, /from ['"]\.\.\//);
    for (const [, module, suffix] of source.matchAll(/from ['"]\.\/([\w-]+\.js)([^'"]*)['"]/g)) {
      assert.equal(suffix, `?v=${version}`, file + ' imports ' + module);
      await checkImports(module);
    }
  }
  await checkImports(entry);
  return seen;
}

test('3D demo ships independently and demo edits preserve every main file', async t => {
  const tmp = await mkdtemp(join(tmpdir(), 'jwt-demo-'));
  t.after(() => rm(tmp, {recursive:true, force:true}));
  const source = join(tmp, 'source');
  const before = join(tmp, 'before');
  const after = join(tmp, 'after');
  await cp('demo', source, {recursive:true});
  await buildPages(before, source);
  const demo = join(before, '3d');
  const desk = await readFile(join(demo, 'index.html'), 'utf8');
  assert.ok(desk.includes('<meta name="robots" content="noindex, nofollow">'));
  const version = desk.match(/src="\.\/desk\.js\?v=([a-f0-9]{16})"/)?.[1];
  assert.ok(version);
  assert.ok(desk.includes('./desk.css?v=' + version));
  const seen = await checkGraph(demo, 'desk.js', version);
  for (const file of ['three.js', 'game.js', 'tokens.js', 'pay.js', 'drag.js', 'rules.js']) assert.ok(seen.has(file));
  await access(join(demo, 'three-LICENSE.txt'));

  await appendFile(join(source, 'harbor.js'), '\n// demo-only change');
  await buildPages(after, source);
  const updated = await readFile(join(after, '3d', 'index.html'), 'utf8');
  assert.ok(!updated.includes('?v=' + version));
  const main = (await readdir(before)).filter(name => name !== '3d' && name !== 'chart');
  assert.deepEqual(main.sort(), (await readdir('site')).concat('og.png').sort());
  for (const file of main) {
    assert.deepEqual(await readFile(join(before, file)), await readFile(join(after, file)), file);
  }
});

test('3D notebook appends new rules in effective-date order without revealing answers', async t => {
  const root = await mkdtemp(join(tmpdir(), 'jwt-rules-'));
  t.after(() => rm(root, {recursive:true, force:true}));
  await buildPages(root);
  const {pagesFor} = await import(join(root, '3d', 'rules.js'));
  const initial = [
    {date:1, key:'signature', name:'署名照合', rule:'一致のみ'},
    {date:1, key:'exp', name:'有効期限', rule:'現在より後'}
  ];
  assert.deepEqual(pagesFor(1), initial);
  assert.deepEqual(pagesFor(2), [...initial, {date:2, key:'nbf', name:'利用開始', rule:'現在以前'}]);
  assert.deepEqual(pagesFor(6).map(({key}: {key:string}) => key),
    ['signature','exp','nbf','iss','aud','kid','alg','typ']);
  assert.deepEqual(pagesFor(7), pagesFor(6));
});

test('3D ledger revises trust independently of the signature result', async t => {
  const root = await mkdtemp(join(tmpdir(), 'jwt-ledger-'));
  t.after(() => rm(root, {recursive:true, force:true}));
  await buildPages(root);
  const {ledgerRows} = await import(join(root, '3d', 'rules.js'));
  const {visitor, judge} = await import(join(root, '3d', 'game.js'));
  const {issue, verify} = await import(join(root, '3d', 'tokens.js'));
  assert.ok(ledgerRows(1).every((row: {old:string|null}) => row.old === null));
  assert.deepEqual(ledgerRows(3)[2], {iss:'nagi',kid:'N1',old:'有効',state:'協定停止'});
  assert.deepEqual(ledgerRows(5).slice(0,2), [
    {iss:'akari',kid:'A1',old:'有効',state:'失効'},
    {iss:'akari',kid:'A2',old:'待機中',state:'有効'}
  ]);
  const pass = visitor(Array(13).fill(false));
  const token = await issue(pass);
  assert.equal((await verify(token,'akari/A2',5)).checked, false);
  assert.equal((await verify(token,'akari/A1',5)).valid, true);
  assert.equal(judge(pass).field, 'kid');
});

test('chart has a portable module graph and an independent cache version', async t => {
  const dir = await mkdtemp(join(tmpdir(),'jwt-chart-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const before = join(dir,'before');
  const after = join(dir,'after');
  const source = join(dir,'source');
  await cp('chart',source,{recursive:true});
  await buildPages(before);
  const chart = join(before,'chart');
  const html = await readFile(join(chart,'index.html'),'utf8');
  const version = html.match(/play\.js\?v=([a-f0-9]{16})/)?.[1];
  assert.ok(version);
  assert.ok(html.includes('chart.css?v='+version));
  assert.doesNotMatch(html,/\.\.\//);
  const graph = await checkGraph(chart,'play.js',version);
  assert.deepEqual([...graph].sort(),['desk.js','operations.js','panels.js','play.js','proof.js','story.js','voyage.js']);
  for (const f of ['crew.svg','sign.svg','coast.svg']) await access(join(chart,f));
  await appendFile(join(source,'story.js'),'\n// story change');
  await buildPages(after,'demo',source);
  assert.ok(!(await readFile(join(after,'chart','index.html'),'utf8')).includes(version));
  const files = await readdir(before,{recursive:true,withFileTypes:true});
  for (const entry of files) {
    if (!entry.isFile() || entry.parentPath===chart) continue;
    const file = join(entry.parentPath,entry.name);
    assert.deepEqual(await readFile(file),await readFile(join(after,file.slice(before.length))),file);
  }
});

test('standalone chart at the root ships the same files as the nested version', async t => {
  const dir = await mkdtemp(join(tmpdir(),'jwt-standalone-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const root = join(dir,'root');
  const pages = join(dir,'pages');
  await buildChart(root);
  await buildPages(pages);
  for (const file of await readdir(root)) {
    assert.deepEqual(await readFile(join(root,file)),await readFile(join(pages,'chart',file)));
  }
});
