import assert from 'node:assert/strict';
import test from 'node:test';
import { localizeMedia } from './seed-prod-to-emulators.mjs';

test('mirrors each owned object once and preserves gallery IDs, order, paths and captions', () => {
  const path = 'dogs/example/photos/a/detail image.webp';
  const prod =
    'https://firebasestorage.googleapis.com/v0/b/aspenleafshelties.appspot.com/o/' +
    encodeURIComponent(path);
  const external = 'https://example.org/ancestor.jpg';
  const objects = new Set();
  const dog = {
    profileImageUrl: prod,
    profileCardImageUrl: prod,
    profileDetailImageUrl: prod,
    photos: [
      {
        id: 'first',
        cardUrl: prod,
        detailUrl: prod + '?token=old',
        detailPath: path,
      },
      { id: 'second', cardUrl: '/assets/photo.webp' },
    ],
    pedigree: [{ photo: external }, { photo: prod }],
  };
  const litter = {
    updates: [{ photo: prod, photoPath: path, caption: 'First photo' }],
  };
  localizeMedia('dogs', dog, objects);
  localizeMedia('litters', litter, objects);
  const local = dog.profileImageUrl;
  assert.equal(new URL(local).origin, 'http://127.0.0.1:9199');
  assert.equal(
    decodeURIComponent(new URL(local).pathname),
    '/v0/b/demo-aspenleafshelties.appspot.com/o/' + path,
  );
  assert.deepEqual([...objects], [path]);
  assert.equal(dog.profileCardImageUrl, local);
  assert.equal(dog.profileDetailImageUrl, local);
  assert.deepEqual(dog.photos, [
    { id: 'first', cardUrl: local, detailUrl: local, detailPath: path },
    { id: 'second', cardUrl: '/assets/photo.webp' },
  ]);
  assert.deepEqual(dog.pedigree, [{ photo: external }, { photo: local }]);
  assert.deepEqual(litter.updates, [
    { photo: local, photoPath: path, caption: 'First photo' },
  ]);
});

test('preserves a missing gallery, an explicitly empty gallery, and another bucket’s URL', () => {
  const foreign =
    'https://firebasestorage.googleapis.com/v0/b/other.appspot.com/o/pic';
  const legacy = { profileImageUrl: foreign };
  const cleared = { photos: [] };
  const objects = new Set();
  localizeMedia('dogs', legacy, objects);
  localizeMedia('dogs', cleared, objects);
  assert.deepEqual(legacy, { profileImageUrl: foreign });
  assert.deepEqual(cleared, { photos: [] });
  assert.equal(objects.size, 0);
});
