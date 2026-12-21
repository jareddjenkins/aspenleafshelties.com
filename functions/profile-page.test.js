const assert = require("node:assert/strict");
const { test } = require("node:test");
const { profilePage } = require("./profile-page");

const shell = `<!doctype html><html><head><base href="/"><title>Homepage</title>
  <meta property="og:title" content="Homepage"><link rel="canonical" href="/">
  <meta name="twitter:card" content="summary_large_image"></head>
  <body><app-root></app-root><script src="main.hashed.js"></script></body></html>`;

async function request(handler, path, photo) {
  const response = {
    code: 200,
    headers: {},
    set(key, value) {
      this.headers[key] = value;
      return this;
    },
    status(code) {
      this.code = code;
      return this;
    },
    type() {
      return this;
    },
    send(body) {
      this.body = body;
      return this;
    },
    sendStatus(code) {
      return this.status(code);
    },
  };
  return handler({ method: "GET", path, query: { photo } }, response);
}

test("the first HTML response reflects a new dog, edits and deletion at the same URL", async () => {
  const records = new Map();
  const handler = profilePage(
    (collection, id) => records.get(collection + "/" + id),
    () => shell,
  );
  const path = "/detail/dog%201";
  assert.equal((await request(handler, path)).code, 404);
  records.set("dogs/dog 1", {
    rname: "Scout & Co.",
    cname: "Scout",
    comments: "Plays <fetch>.",
    photos: [
      { id: "a", detailUrl: "/a.jpg" },
      { id: "b", detailUrl: "/b.jpg" },
    ],
  });
  const first = await request(handler, path, "b");
  assert.equal(first.code, 200);
  assert.equal(first.headers["Cache-Control"], "private, no-store");
  assert.doesNotMatch(first.body, /Homepage/);
  assert.match(
    first.body,
    /<title>Scout &amp; Co\. \| Aspenleaf Shelties<\/title>/,
  );
  assert.match(first.body, /<h1>Scout<\/h1>/);
  assert.match(
    first.body,
    /property="og:description" content="Plays <fetch>\."/,
  );
  assert.match(
    first.body,
    /name="twitter:image" content="https:\/\/aspenleafshelties.com\/b.jpg"/,
  );
  assert.match(
    first.body,
    /property="og:url" content="https:\/\/aspenleafshelties.com\/detail\/dog%201\?photo=b"/,
  );
  assert.match(
    first.body,
    /rel="canonical" href="https:\/\/aspenleafshelties.com\/detail\/dog%201"/,
  );
  assert.match(first.body, /src="main.hashed.js"/);
  records.set("dogs/dog 1", {
    cname: "New name",
    photos: [],
    profileImageUrl: "/removed.jpg",
  });
  const edited = await request(handler, path, "b");
  assert.match(edited.body, /New name \| Aspenleaf Shelties/);
  assert.match(edited.body, /dog-photo-unavailable-square.png/);
  assert.doesNotMatch(edited.body, /removed.jpg|photo=b/);
  records.clear();
  assert.match((await request(handler, path)).body, /noindex/);
});

test("litter links use their cover or the requested update", async () => {
  const handler = profilePage(
    () => ({
      title: "Spring litter",
      updates: [
        { date: "2026-01-01", photo: "/cover.jpg", isCover: true },
        { date: "2026-02-01", photo: "/week2.jpg", photoPath: "updates/week2" },
      ],
    }),
    () => shell,
  );
  const cover = await request(handler, "/litters/spring/", "unknown");
  assert.match(
    cover.body,
    /property="og:image" content="https:\/\/aspenleafshelties.com\/cover.jpg"/,
  );
  assert.doesNotMatch(cover.body, /photo=unknown|Homepage/);
  const selected = await request(handler, "/litters/spring", "week2");
  assert.match(
    selected.body,
    /name="twitter:title" content="Spring litter \| Aspenleaf Shelties"/,
  );
  assert.match(
    selected.body,
    /property="og:image" content="https:\/\/aspenleafshelties.com\/week2.jpg"/,
  );
});

test("unsupported paths cannot select another Firestore collection", async () => {
  const handler = profilePage(
    () => assert.fail("unexpected read"),
    () => shell,
  );
  for (const path of [
    "/inquiries/private",
    "/litters/spring/extra",
    "/detail/a%2Fb",
  ]) {
    assert.equal((await request(handler, path)).code, 404);
  }
});
