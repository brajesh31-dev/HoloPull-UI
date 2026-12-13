import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { normalizeStars, normalizePower, normalizeWake, createFrameScheduler, createResourceCache } from '../engine/interaction.js';
import { normalizeTheme, normalizeLevel, segmentFill } from '../engine/control-utils.js';
import { validateCatalog, stickerAssetPath } from '../engine/catalog-tools.js';
import { classifyLocalFile, acceptableDimensions, validateLocalGlb, MAX_MEDIA_BYTES } from '../engine/media-safety.js';

const json = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

test('registry is unique and every scene has a local entry point', () => {
  const registry = json('../registry.json');
  const slugs = new Set();
  assert.ok(Object.keys(registry).length > 0);
  for (const [tag, item] of Object.entries(registry)) {
    assert.match(tag, /^holopull-[a-z0-9-]+$/);
    assert.match(item.slug, /^[a-z0-9-]+$/);
    assert.equal(slugs.has(item.slug), false);
    slugs.add(item.slug);
    assert.ok(readFileSync(new URL('../' + item.slug + '/index.html', import.meta.url)).length);
    assert.equal(typeof item.event, 'string');
  }
});

test('catalog has unique valid IDs and exactly matches local sticker filenames', () => {
  const items = json('../stickers/catalog.json');
  assert.equal(validateCatalog(items), items);
  const expected = items.map(item => item.id + '.webp').sort();
  const actual = readdirSync(new URL('../stickers/', import.meta.url)).filter(name => name.endsWith('.webp')).sort();
  assert.deepEqual(actual, expected);
  assert.throws(() => validateCatalog([items[0], items[0]]));
  assert.throws(() => stickerAssetPath('../escape'));
});

test('numeric and theme normalization reject invalid values and clamp bounds', () => {
  assert.equal(normalizeStars(NaN), 5);
  assert.equal(normalizeStars(-1), 1);
  assert.equal(normalizeStars(99), 5);
  assert.equal(normalizePower(Infinity), .95);
  assert.equal(normalizePower(0), .15);
  assert.equal(normalizeWake(99999), 15000);
  assert.equal(normalizeWake(-1), 0);
  assert.equal(normalizeLevel(''), 50);
  assert.equal(normalizeTheme('unknown'), 'classic');
  assert.equal(segmentFill(25, 2), 50);
  assert.throws(() => segmentFill(25, 10));
});

test('frame scheduler coalesces work and cancels pending callbacks', () => {
  let queued, canceled = 0, calls = 0;
  const schedule = createFrameScheduler(() => calls++, fn => { queued = fn; return 1; }, () => canceled++);
  schedule(); schedule();
  assert.equal(schedule.snapshot().pending, true);
  queued(10);
  assert.equal(calls, 1);
  schedule(); schedule.dispose(); schedule.dispose();
  assert.equal(canceled, 1);
  queued(20); schedule();
  assert.equal(calls, 1);
  assert.equal(schedule.snapshot().pending, false);
});

test('resource cache deduplicates loading and disposes once', async () => {
  let created = 0, disposed = 0;
  const cache = createResourceCache({dispose: () => disposed++});
  const factory = () => { created++; return {}; };
  const [a, b] = await Promise.all([cache.load('a', factory), cache.load('a', factory)]);
  assert.equal(a, b); assert.equal(created, 1);
  cache.dispose(); cache.dispose();
  assert.equal(disposed, 1);
  await assert.rejects(cache.load('b', factory));
});

test('resource cache retries failures and releases a late resource', async () => {
  let disposed = 0;
  const cache = createResourceCache({dispose: () => disposed++});
  await assert.rejects(cache.load('a', () => { throw Error('test'); }));
  await cache.load('a', () => ({}));
  let resolve;
  const late = cache.load('b', () => new Promise(r => { resolve = r; }));
  await Promise.resolve();
  cache.dispose(); resolve({});
  await assert.rejects(late);
  assert.equal(disposed, 2);
});

test('local media checks reject excessive dimensions, sizes and malformed GLB', () => {
  assert.equal(classifyLocalFile({name:'sample.svg', size:10, type:'image/svg+xml'}), 'mascot');
  assert.equal(classifyLocalFile({name:'sample.png', size:MAX_MEDIA_BYTES+1}), 'mascot');
  assert.equal(acceptableDimensions(4096, 4096), true);
  assert.equal(acceptableDimensions(4097, 4096), false);
  assert.equal(acceptableDimensions(NaN, 20), false);
  assert.throws(() => validateLocalGlb(new ArrayBuffer(20)));
});

test('source manifest prevents npm publishing', () => {
  assert.equal(json('../package.json').private, true);
});
