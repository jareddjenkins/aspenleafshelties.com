import { readFile } from 'node:fs/promises';
import { Firestore } from '@google-cloud/firestore';
import { Storage } from '@google-cloud/storage';

const prodBucketName = 'aspenleafshelties.appspot.com';
const demoProject = 'demo-aspenleafshelties';
const demoBucketName = `${demoProject}.appspot.com`;
const emulatorDownloadToken = 'local-seed';
const collections = ['dogs', 'pages', 'litters'];

function storageObject(urlString) {
  if (!URL.canParse(urlString)) return null;
  const url = new URL(urlString);
  const prefix = `/v0/b/${prodBucketName}/o/`;
  if (
    url.origin !== 'https://firebasestorage.googleapis.com' ||
    !url.pathname.startsWith(prefix)
  )
    return null;
  return decodeURIComponent(url.pathname.slice(prefix.length));
}

// Several fields can refer to the same default photo, including across documents.
export function localizeMedia(collection, data, objects) {
  function rewrite(record, fields) {
    for (const field of fields) {
      const path = storageObject(record[field]);
      if (path) {
        objects.add(path);
        record[field] =
          `http://127.0.0.1:9199/v0/b/${demoBucketName}/o/${encodeURIComponent(path)}?alt=media&token=${emulatorDownloadToken}`;
      }
    }
  }
  if (collection === 'dogs') {
    rewrite(data, [
      'profileImageUrl',
      'profileCardImageUrl',
      'profileDetailImageUrl',
    ]);
    for (const photo of data.photos ?? [])
      rewrite(photo, ['cardUrl', 'detailUrl']);
    for (const ancestor of data.pedigree ?? []) rewrite(ancestor, ['photo']);
  } else if (collection === 'litters') {
    for (const update of data.updates ?? []) rewrite(update, ['photo']);
  }
}

async function readPublicCollections(db) {
  const data = {};
  for (const name of collections) {
    const snapshot = await db.collection(name).get();
    data[name] = Object.fromEntries(
      snapshot.docs.map((doc) => [doc.id, doc.data()]),
    );
  }
  return data;
}

async function copyMedia(source, target, paths) {
  for (const path of paths) {
    const file = source.file(path);
    const [metadata] = await file.getMetadata();
    const [contents] = await file.download();
    await target.file(path).save(contents, {
      metadata: {
        contentType: metadata.contentType,
        cacheControl: metadata.cacheControl,
        metadata: {
          ...metadata.metadata,
          firebaseStorageDownloadTokens: emulatorDownloadToken,
        },
      },
    });
  }
}

async function replacePublicCollections(db, data) {
  // Write the full incoming dataset before removing stale local records.
  // Each operation can be repeated if a previous run was interrupted.
  for (const name of collections) {
    for (const [id, record] of Object.entries(data[name])) {
      await db.collection(name).doc(id).set(record);
    }
  }
  for (const name of collections) {
    for (const doc of await db.collection(name).listDocuments()) {
      if (!Object.hasOwn(data[name], doc.id)) await doc.delete();
    }
  }
}

async function main() {
  const [source, flag, ...extra] = process.argv.slice(2);
  if (
    !source ||
    (source.startsWith('-') && source !== '--fixtures') ||
    (flag !== undefined && flag !== '--dry-run') ||
    extra.length
  ) {
    throw new Error(
      'Usage: node scripts/seed-prod-to-emulators.mjs <service-account.json | --fixtures> [--dry-run]',
    );
  }

  const fixtures = source === '--fixtures';
  const host = process.env.SEED_EMULATOR_HOST || 'host.docker.internal';
  if (
    !fixtures &&
    (process.env.FIRESTORE_EMULATOR_HOST || process.env.STORAGE_EMULATOR_HOST)
  ) {
    throw new Error(
      'Unset SDK emulator overrides when copying production data. Use SEED_EMULATOR_HOST for the local destination.',
    );
  }
  const data = fixtures
    ? JSON.parse(
        await readFile(
          new URL('./fixtures/public-data.json', import.meta.url),
          'utf8',
        ),
      )
    : await readPublicCollections(
        new Firestore({ projectId: 'aspenleafshelties', keyFilename: source }),
      );
  const objects = new Set();
  for (const name of collections) {
    const records = Object.values(data[name]);
    for (const record of records) localizeMedia(name, record, objects);
    console.log(name + ': ' + records.length + ' documents');
  }
  console.log('Storage objects to mirror: ' + objects.size);
  if (flag === '--dry-run') return;

  if (objects.size) {
    const prod = new Storage({ keyFilename: source });
    const demo = new Storage({
      apiEndpoint: 'http://' + host + ':9199',
      projectId: demoProject,
    });
    await copyMedia(
      prod.bucket(prodBucketName),
      demo.bucket(demoBucketName),
      objects,
    );
  }
  const db = new Firestore({
    projectId: demoProject,
    host: host + ':8080',
    ssl: false,
  });
  await replacePublicCollections(db, data);
  console.log('Replaced local public data in ' + demoProject + '.');
}

if (import.meta.main) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
