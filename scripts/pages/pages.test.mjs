import { createServer as httpServer } from 'node:http';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createServer } from 'vite';
import { PNG } from 'pngjs';

// Use Vite's TS loader so this suite also runs on the deployment Node version.
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: { server: httpServer() } },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());
const load = (path) => vite.ssrLoadModule('/' + path + '.ts');
const { selection } = await load('src/pages/garden');
const { garden } = await load('scripts/pages/render');
const { preview } = await load('scripts/pages/fixtures');
const { parseArticle, escapeHtml } = await load('src/data/articles');
const html = (path) => readFile('dist' + path + (path.endsWith('/') ? 'index.html' : ''), 'utf8');

test('every article is listed newest first and links to its older neighbour', async () => {
  const files = (await readdir('content/articles')).filter((file) => file.endsWith('.md'));
  const posts = await Promise.all(
    files.map(async (file) => parseArticle(file, await readFile('content/articles/' + file, 'utf8'))),
  );
  posts.sort((a, b) => b.date - a.date || a.slug.localeCompare(b.slug));
  const urls = posts.map((p) => '/garden/' + encodeURIComponent(p.slug) + '/');
  const index = await html('/garden/');
  assert.deepEqual(
    [...index.matchAll(/href="(\/garden\/[^"]+\/)"/g)].map((m) => m[1]),
    urls,
  );
  for (const [i, url] of urls.entries()) {
    const body = await html(decodeURIComponent(url));
    assert.ok(body.includes(posts[i].date.toISOString().slice(0, 10)));
    if (urls[i + 1]) assert.ok(body.includes('class="next" href="' + urls[i + 1] + '"'));
    else {
      assert.match(body, /href="\/garden\/"[^>]*>.*See the whole garden/);
      assert.doesNotMatch(body, /Next flower/);
    }
  }
});

test('ten at a time including the newest, and ten matching a topic', () => {
  const tags = Array.from({ length: 40 }, (_, i) => [i % 3 ? 'thoughts' : 'learning']);
  const all = selection(tags, '', 10);
  assert.equal(all.total, 40);
  assert.equal(all.visible.length, 10);
  assert.equal(all.more, 10);
  assert.equal(selection(tags.slice(0, 12), '', 10).more, 2);
  const filtered = selection(tags, 'learning', 10);
  assert.deepEqual(filtered.visible, [0, 3, 6, 9, 12, 15, 18, 21, 24, 27]);
  assert.equal(filtered.more, 4);
  assert.equal(selection(tags, 'learning', 20).more, 0);
  const article = { tags: ['other'], date: new Date('2026-01-01'), title: 'A & B', slug: 'a' };
  const nine = Array.from({ length: 9 }, (_, i) => ({ ...article, slug: 'post-' + i }));
  assert.deepEqual(preview(new URLSearchParams(), nine).articles, nine);
  assert.doesNotMatch(garden(nine, '', ''), /class="filters"/);
  assert.match(garden([...nine, article], '', ''), /class="filters"/);
  assert.match(garden([article], '', ''), /thoughts.png/);
});

test('resource metadata, collections, safe links, field diagnostics and legacy redirect', async () => {
  const { parseResource, resourcePath, collectionPath } = await load('scripts/pages/resources');
  const index = await html('/resources/');
  assert.match(index, /AI Fluency/);
  for (const file of await readdir('content/resources')) {
    if (!file.endsWith('.md')) continue;
    const source = await readFile('content/resources/' + file, 'utf8');
    const r = parseResource(file, source);
    const page = await html(resourcePath(r));
    assert.ok(page.includes('<title>' + escapeHtml(r.title) + ' · zerosicx'));
    assert.ok(page.includes('property="og:description" content="' + escapeHtml(r.summary) + '"'));
    assert.ok(page.includes('href="' + escapeHtml(r.link) + '"'));
    if (r.key) assert.ok((await html(collectionPath(r))).includes(resourcePath(r)));
    for (const key of [
      'title',
      'kind',
      'maker',
      'link',
      'time',
      'cost',
      'what you get',
      'catch',
      'date',
      'summary',
    ]) {
      if (key === 'maker' && r.kind === 'template') continue;
      assert.throws(
        () => parseResource(file, source.replace('\n' + key + ':', '\nignored:')),
        (e) => e.message.includes(file) && e.message.includes(key),
      );
    }
    assert.throws(() => parseResource(file, source.replace(r.link, 'javascript:alert(1)')), /link/);
  }
  assert.match(await html('/courses/'), /http-equiv="refresh" content="0; url=\/resources\/"/);
});

test('real HTML contains no empty socials, fixtures, template code or game entry on new pages', async () => {
  assert.ok((await html('/village/')).includes('https://www.instagram.com/hana.tsx/'));
  assert.doesNotMatch(await html('/village/'), />TikTok<|href=""/);
  for (const file of await readdir('dist', { recursive: true })) {
    if (!/\.(html|js|css)$/.test(file)) continue;
    const body = await readFile('dist/' + file, 'utf8');
    assert.doesNotMatch(
      body,
      /Sample (post|course)|\[(YOUR POST|YOUR FIRST LINE|LINK \d|SCHOOL|CATCH|TIME|COST|WHAT YOU GET)\]|dc-import|_blob\//i,
    );
    if (!file.endsWith('.html')) continue;
    assert.equal((body.match(/<h1\b/g) ?? []).length, 1);
    for (const token of ['<title>', 'name="description"', 'property="og:title"', 'data-music'])
      assert.ok(body.includes(token), file);
    if (file !== 'index.html') assert.doesNotMatch(body, /assets\/game-|phaser\.js/);
  }
});

test('the theme has a full-length loop with quiet boundaries and no clipping', async () => {
  const { compose } = await load('src/theme');
  const { samples, rate } = compose({
    createBuffer(channels, length, rate) {
      assert.equal(channels, 1);
      return {
        rate,
        samples: new Float32Array(length),
        getChannelData() {
          return this.samples;
        },
      };
    },
  });
  assert.ok(samples.length / rate >= 45);
  assert.equal(samples[0], 0);
  assert.equal(samples.at(-1), 0);
  const peak = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  assert.ok(peak > 0 && peak < 1);
});

async function villageArt(name) {
  return PNG.sync.read(await readFile(`dist/assets/pages/${name}.png`));
}

test('the school and its phone icon use the complete five-frame bell with a fixed arch', async () => {
  const village = await html('/village/');
  const school = village.split('data-id="resources"')[1].split('</a>')[0];
  assert.match(school, /class="house pixel"[^>]*><span class="bell"/);
  assert.match(school, /<i class="pixel"><span class="bell"/);
  const { data, width, height } = await villageArt('bell');
  assert.deepEqual([width, height], [65, 13]);
  for (let y = 0; y < height; y++) {
    const row = y * width * 4;
    for (let frame = 0; frame < 5; frame++) {
      const start = row + frame * 13 * 4;
      if (y < 2) assert.deepEqual(data.subarray(start, start + 52), data.subarray(row, row + 52));
      // Only the two upper corners outside the arch can be transparent.
      const margin = Math.max(0, 2 - y);
      for (let x = margin; x < 13 - margin; x++) assert.equal(data[start + 4 * x + 3], 255);
    }
  }
});

test('the hill layers overlap the fully opaque hedge across the whole street', async () => {
  const file = (await readdir('dist/assets')).find((name) => /^pages-.*\.css$/.test(name));
  const css = await readFile('dist/assets/' + file, 'utf8');
  function opaqueFrom({ data, width, height }) {
    let i = data.length - 1;
    while (i >= 0 && data[i] === 255) i -= 4;
    return (Math.floor(i / (4 * width)) + 1) / height;
  }
  const hedge = opaqueFrom(await villageArt('village_cut'));
  const hills = opaqueFrom(await villageArt('hills_near'));
  const [, top, size] = css.match(/\.near \{ --d:[^;]+; top:(\d+)%; height:(\d+)%; [^}]*auto 100% repeat-x/);
  const [, mobileTop, mobileSize] = css.match(/\.near \{ top:(\d+)px; height:(\d+)px \}/);
  for (const [start, height, street] of [
    [Number(top), Number(size), hedge * 100],
    [Number(mobileTop), Number(mobileSize), hedge * 518 - 137],
  ]) {
    assert.ok(start + hills * height <= street, 'near hills must become solid above the hedge');
    assert.ok(start + height > street, 'near hills must continue below the hedge');
  }
});

test('village travel starts at the live point, reverses five times and caps slow frames', async () => {
  const { journey } = await load('src/pages/village');
  let x = 612;
  for (const dest of [1315, 221, 976, 221, 1315, 221]) {
    const next = journey(x, dest);
    for (let i = 0; i < 20; i++) {
      const start = x;
      x = next(x, i ? 1000 / 60 : 100);
      assert.ok(Math.abs(x - start) <= 12);
      if (i) assert.ok(Math.abs(Math.abs(x - start) - 1000 / 60 / 1.7) < 1e-6);
    }
  }
  assert.equal(journey(612, 621)(612, 90), 616.5);
});

test('room routes reach every interaction and avoid blockers on floor clicks', async () => {
  const { objects, route, clear, distance } = await load('src/data/room');
  let start = { x: 576, y: 690 };
  for (const goal of [
    ...objects,
    ...Array.from({ length: 10 }, (_, i) => ({ x: 80 + ((i * 293) % 1000), y: 376 + ((i * 167) % 420) })),
  ]) {
    const points = route(start, goal);
    assert.ok(points.length);
    for (const point of points) {
      const length = Math.ceil(distance(start, point));
      for (let i = 1; i <= length; i++)
        assert.ok(
          clear(start.x + ((point.x - start.x) * i) / length, start.y + ((point.y - start.y) * i) / length),
          JSON.stringify(goal),
        );
      start = point;
    }
    if ('id' in goal) assert.ok(distance(start, goal) < 5, goal.id + JSON.stringify(start));
  }
});

test('every spot in the house garden can be reached from the door', async () => {
  const { route, distance } = await load('src/data/room');
  const { yard, yardObjects, bloomSpot } = await load('src/data/yard');
  const blooms = Array.from({ length: 10 }, (_, i) => ({ id: 'bloom' + i, ...bloomSpot(i).stand }));
  let start = { x: 576, y: 330 };
  for (const goal of [...yardObjects, ...blooms]) {
    const end = route(start, goal, yard).at(-1) ?? start;
    assert.ok(distance(end, goal) < 5, goal.id + JSON.stringify(end));
    start = end;
  }
});

test('meadow wraps after five, fits each archive size and keeps path continuous', async () => {
  const { clearing, lawnHeight, pathX } = await load('src/pages/meadow');
  for (const count of [0, 1, 2, 5, 10, 11, 40]) {
    const { articles } = preview(new URLSearchParams('posts=' + count), []);
    const body = garden(articles, '', '');
    assert.equal(body.match(/class="letter /g)?.length ?? 0, count);
    let previous = -250;
    for (let i = 0; i < count; i++) {
      const { x, y } = clearing(i, count);
      assert.ok(x >= 250 && x + 330 <= 1190);
      assert.ok(y - previous >= 250 && y + 200 <= lawnHeight(count));
      previous = y;
    }
    // Newest is always just under the header. The oldest never moves from the fountain.
    if (count) {
      assert.equal(clearing(0, count).y, 230);
      assert.equal(lawnHeight(count) - clearing(count - 1, count).y, 371);
    }
  }
  for (let y = 0; y < 3840; y++) {
    assert.ok(Math.abs(pathX(y) - pathX(y + 1)) <= 2);
    assert.equal(pathX(y), pathX(y + 1920));
    assert.equal(pathX(y, 662), pathX(y + 1258));
  }
});

test('nine distinct discoveries reward once and survive another visit', async () => {
  const { discover } = await load('src/data/discoveries');
  const store = new Map();
  globalThis.localStorage = { setItem: (k, v) => store.set(k, v), getItem: (k) => store.get(k) };
  try {
    for (const key of [
      'computer',
      'books',
      'dresser',
      'notes',
      'clock',
      'window',
      'bed',
      'tea',
      'tea',
    ])
      assert.equal(discover(key).reward, false);
    assert.deepEqual(discover('cat'), { reward: true, complete: true });
    assert.deepEqual(discover('cat'), { reward: false, complete: true });
    assert.equal(discover('').complete, true);
  } finally {
    delete globalThis.localStorage;
  }
});

test('terminal answers the two hidden commands only', async () => {
  const { command } = await load('src/ui/ComputerPanel');
  assert.equal(command('yuumi'), '=^._.^=');
  assert.equal(command('sudo'), 'Yuumi has root. You do not.');
  assert.equal(command('other'), '');
});

test('single-kind launch, mixed tab order, author requirements, collection and note', async () => {
  const { parseResource, resources, collectionPath } = await load('scripts/pages/resources');
  const item = parseResource('one.md', await readFile('content/resources/ai-fluency.md', 'utf8'));
  const solo = resources([item]);
  assert.doesNotMatch(solo, /class="tab"|From my latest post/);
  assert.match(solo, /class="personal"/);
  const input = (await readFile('GUIDE.md', 'utf8')).split('```markdown\n')[2].split('```')[0];
  const tool = parseResource('phaser.md', input);
  assert.equal(collectionPath(tool), '/resources/collections/game-tools/');
  const withoutMaker = input.replace('maker: Phaser Studio\n', '');
  const template = parseResource('template.md', withoutMaker.replace('kind: tool', 'kind: template'));
  assert.equal(template.maker, 'Hannah');
  assert.throws(
    () => parseResource('read.md', withoutMaker.replace('kind: tool', 'kind: read')),
    /read.md.*maker/,
  );
  const read = parseResource('read.md', input.replace('kind: tool', 'kind: read'));
  const mix = resources([item, tool, template, read]);
  assert.deepEqual(
    [...mix.matchAll(/class="tab" aria-label="([^"]+)"/g)].map((m) => m[1]),
    ['Everything', 'Tools', 'Courses', 'Templates', 'Good reads'],
  );
});

test('2B launch shows the open AI Fluency detail, note and seven empty slots', async () => {
  const { parseResource, resources } = await load('scripts/pages/resources');
  const source = await readFile('content/resources/ai-fluency.md', 'utf8');
  const course = parseResource('ai-fluency.md', source);
  assert.equal(course.title, 'AI Fluency');
  assert.equal(course.maker, 'Anthropic');
  assert.equal(course.link, 'https://academy.claude.com/courses/ai-fluency-framework-foundations');
  assert.deepEqual(
    [course.time, course.cost, course.reward, course.catch],
    ['About 4 hours', 'Free', 'Completion badge', 'None found'],
  );
  assert.equal(
    course.note,
    "I'm 25% of the way through and it's really good so far. The concepts and exercises are really valuable.",
  );
  const page = resources([course]);
  assert.match(page, /class="kind">Courses<\/h2><p class="hint">Only ones Hannah rates/);
  assert.equal((page.match(/class="hollow m" aria-hidden="true" >/g) ?? []).length, 7);
  assert.match(page, /class="detail lift" >.*?AI Fluency/s);
  assert.ok(page.includes(escapeHtml(course.note)));
  assert.doesNotMatch(page, /class="mail"|class="tabs?"/);
  assert.match(page, /class="personal"><img [^>]*alt="Hannah"[^>]*><div class="ink m"><p class="m">/);
  assert.match(page, /data-solo/);
  const second = parseResource('another.md', source.replace('title: AI Fluency', 'title: Another course'));
  assert.doesNotMatch(resources([course, second]), /data-solo|class="tabs?"/);
  for (const route of ['/resources/', '/resources/ai-fluency/']) {
    const built = await html(route);
    assert.ok(built.includes(escapeHtml(course.note)));
    assert.ok(built.includes('aria-label="AI Fluency by Anthropic"'));
    if ((await readdir('content/resources')).filter((name) => name.endsWith('.md')).length === 1) {
      assert.equal((built.match(/class="slot"/g) ?? []).length, 1);
      assert.match(built, /class="detail lift" >.*?AI Fluency/s);
      assert.doesNotMatch(built, /class="mail"|class="tabs?"|From my latest post/);
    }
  }
  for (const [kind, hint] of [
    ['tool', 'AI skills, repos and useful blogs'],
    ['template', 'Things Hannah made'],
    ['read', "Links to other people's writing"],
  ]) {
    const resource = parseResource(kind + '.md', source.replace('kind: course', 'kind: ' + kind));
    assert.ok(resources([resource]).includes('<p class="hint">' + escapeHtml(hint) + '</p>'));
    assert.ok(resources([course, resource]).includes('data-hint="' + escapeHtml(hint) + '"'));
  }
});
