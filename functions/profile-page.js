const { parse, parseFragment, serialize } = require('parse5');
const {
  dogPreview,
  litterPreview,
  siteOrigin,
  socialMetadata,
} = require('./shared/profile-preview.ts');

const routes = {
  detail: {
    collection: 'dogs',
    preview: dogPreview,
    back: '/our-shelties',
    label: 'Our Shelties',
  },
  litters: {
    collection: 'litters',
    preview: litterPreview,
    back: '/litters',
    label: 'Litters',
  },
};

function escapeHtml(text) {
  return text.replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        char
      ],
  );
}

function renderProfile(shell, profile, route) {
  const document = parse(shell);
  const html = document.childNodes.find((node) => node.tagName === 'html');
  const head = html.childNodes.find((node) => node.tagName === 'head');
  const body = html.childNodes.find((node) => node.tagName === 'body');
  const root = body.childNodes.find((node) => node.tagName === 'app-root');
  if (!root || root.childNodes.length)
    throw new Error('Expected the unrendered Angular shell.');

  const metadata = socialMetadata(profile);
  head.childNodes = head.childNodes.filter((node) => {
    const attr = (key) => node.attrs?.find((a) => a.name === key)?.value;
    if (
      node.tagName === 'title' ||
      (node.tagName === 'link' && attr('rel') === 'canonical')
    )
      return false;
    return (
      node.tagName !== 'meta' ||
      !Object.hasOwn(metadata, attr('name') || attr('property'))
    );
  });
  const tags = Object.entries(metadata).map(
    ([key, value]) =>
      `<meta ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${escapeHtml(value)}">`,
  );
  head.childNodes.push(
    ...parseFragment(
      `<title>${escapeHtml(profile.title)}</title><link rel="canonical" href="${escapeHtml(profile.canonical)}">${tags.join('')}`,
    ).childNodes,
  );

  // Bootstrap replaces this preview with the interactive profile. Reuse the deployed
  // shell so script and stylesheet hashes always match the current Hosting release.
  root.childNodes = parseFragment(
    `<main class="container section public-page stack">
      <a class="text-link" href="${route.back}">← ${route.label}</a>
      <h1>${escapeHtml(profile.heading)}</h1>
      <img class="photo" width="640" height="640" src="${escapeHtml(profile.image)}" alt="${escapeHtml(profile.heading)}">
      <p>${escapeHtml(profile.description)}</p>
    </main>`,
  ).childNodes;
  return serialize(document);
}

async function shellOrigin(req) {
  if (process.env.FUNCTIONS_EMULATOR === 'true') return 'http://127.0.0.1:5000';
  // Only request templates from our own Hosting site and its preview channels.
  const host = (req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (/^aspenleafshelties--[a-z0-9-]+\.web\.app$/.test(host)) {
    // Hosting owns /__/firebase. Confirm project ownership before using a
    // preview channel's HTML as the page template.
    const origin = 'https://' + host;
    const config = await fetch(origin + '/__/firebase/init.json', {
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (!config.ok || (await config.json()).projectId !== 'aspenleafshelties')
      throw new Error('Unrecognized Hosting channel.');
    return origin;
  }
  return siteOrigin;
}

async function loadShell(req) {
  const result = await fetch((await shellOrigin(req)) + '/index.original.html', {
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  });
  if (!result.ok) throw new Error('Could not load the Hosting shell.');
  return result.text();
}

function profilePage(readProfile, readShell = loadShell) {
  return async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    if (req.method !== 'GET' && req.method !== 'HEAD')
      return res.set('Allow', 'GET, HEAD').sendStatus(405);
    const match = /^\/(detail|litters)\/([^/]+)\/?$/.exec(req.path);
    if (!match) return res.sendStatus(404);
    let id;
    try {
      id = decodeURIComponent(match[2]);
    } catch {
      return res.sendStatus(400);
    }
    if (
      id.includes('/') ||
      id === '.' ||
      id === '..' ||
      Buffer.byteLength(id) > 1500
    )
      return res.sendStatus(404);
    const route = routes[match[1]];
    try {
      const record = await readProfile(route.collection, id);
      if (!record) {
        return res
          .status(404)
          .type('html')
          .send(
            `<!doctype html><html lang="en"><title>Profile not found | Aspenleaf Shelties</title><meta name="robots" content="noindex"><main><h1>Profile not found</h1><a href="${route.back}">${route.label}</a></main></html>`,
          );
      }
      const photo =
        typeof req.query.photo === 'string' ? req.query.photo : null;
      const profile = route.preview(id, record, photo);
      return res
        .type('html')
        .send(renderProfile(await readShell(req), profile, route));
    } catch (error) {
      console.error('Unable to render a profile preview.', error.message);
      return res
        .status(503)
        .type('text')
        .send('This profile could not be loaded. Please try again.');
    }
  };
}

module.exports = { profilePage };
