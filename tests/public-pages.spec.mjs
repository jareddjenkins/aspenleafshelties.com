import { test, expect } from '@playwright/test';

// Test the document returned by Hosting as well as the running app. Angular
// can recover from an empty prerender, hiding an incomplete deployment.
const pages = [
  ['/', 'home'],
  ['/home/', 'home'],
  ['/about/', 'about'],
  ['/contact/', 'contact'],
  ['/our-shelties/', 'our-shelties'],
  ['/litters/', 'litters'],
  ['/available/', 'available'],
  ['/getting-a-sheltie/', 'getting-a-sheltie'],
  ['/faq/', 'faq'],
  ['/questionnaire/', 'questionnaire'],
];

test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => expect.soft(error.message, 'Uncaught browser error').toBe(''));
  page.on('console', message => {
    if (message.type() === 'warning') {
      expect.soft(message.text()).not.toMatch(/NG05001|NG0505/);
    } else if (message.type() === 'error') {
      expect.soft(message.text()).not.toMatch(/NG\d{4,5}/);
    }
  });
});

// Prerendered controls are visible before Angular attaches their handlers.
// Angular removes the ngh marker as it hydrates each component.
async function loadPage(page, path, component) {
  const response = await page.goto(path);
  expect(response.status()).toBe(200);
  if (component) {
    const html = await response.text();
    expect(new RegExp(`<app-${component}[ >]`).test(html), `Missing prerender for ${path}`).toBe(true);
    expect(html).toMatch(/<app-root\b[^>]*\sngh="/);
  }
  await expect(page.locator('app-root:not([ngh]) main > router-outlet + :not([ngh])')).toBeAttached();
}

for (const [path, component] of pages) {
  test(`loads ${path} with prerendered content`, async ({ page }) => {
    await loadPage(page, path, component);
    const main = page.getByRole('main');
    await expect(main.locator(`app-${component}`)).toBeVisible();
    await expect(main).toContainText(/\S/);
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
  });
}

test('opens a direct link from a client-rendered shell', async ({ page, request }) => {
  const shell = await request.get('/index.original.html');
  expect(await shell.text()).toContain('<app-root></app-root>');
  await page.route('**/faq/', route => route.fulfill({ response: shell }));
  await loadPage(page, '/faq/');
  await expect(page.locator('main app-faq')).toBeVisible();
});

test('retired resource links lead home', async ({ request, page }) => {
  for (const path of ['/resources', '/resources/']) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(new URL(response.headers().location, response.url()).pathname).toBe('/');
  }
  await loadPage(page, '/');
  await expect(page.locator('a[href^="/resources"]')).toHaveCount(0);
});

test('primary links match the footer across the menu breakpoint', async ({ page }) => {
  await loadPage(page, '/');
  const menu = page.getByRole('button', { name: 'Toggle navigation menu' });
  const links = page.locator('nav a:not(.brand)');
  const footer = page.locator('footer a[href^="/"]:not([href="/home"], [href="/contact"])');
  const destinations = items => items.evaluateAll(anchors =>
    anchors.map(a => [a.textContent.trim(), a.pathname])
  );
  const expected = await destinations(footer);
  expect(expected.length).toBeGreaterThan(0);
  for (const width of [899, 900]) {
    await page.setViewportSize({ width, height: 844 });
    if (width < 900) {
      await expect(links.first()).toBeHidden();
      await menu.click();
    } else {
      await expect(menu).toBeHidden();
    }
    await expect(links.first()).toBeVisible();
    expect(await destinations(links)).toEqual(expected);
    expect(await links.evaluateAll(items => items.every(a => a.offsetHeight >= 44))).toBe(true);
  }
});

test('mobile menu opens, closes with Escape and navigates to the FAQ', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await loadPage(page, '/');
  const menu = page.getByRole('button', { name: 'Toggle navigation menu' });
  const target = await menu.boundingBox();
  expect(target.width).toBeGreaterThanOrEqual(44);
  expect(target.height).toBeGreaterThanOrEqual(44);
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'FAQ' }).click();
  await expect(page.locator('main app-faq')).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('home leads to one shared questionnaire invitation on Available', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await loadPage(page, '/');
  const main = page.getByRole('main');
  await main.getByRole('link', { name: 'View available Shelties' }).click();
  await expect(main.getByRole('heading', { name: 'Available Shelties' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const invitation = main.getByRole('link', { name: 'Start questionnaire' });
  for (const name of ['Companions', 'Show', 'Adults']) {
    const tab = main.getByRole('tab', { name, exact: true });
    await expect(tab).toBeInViewport({ ratio: 0.99 });
    await tab.click();
    await expect(invitation).toHaveCount(1);
    await expect(main.locator('a[href="/contact"], a[href^="tel:"]')).toHaveCount(0);
  }
  await invitation.click();
  await expect(main.locator('app-questionnaire')).toBeVisible();
  const hint = main.locator('mat-hint');
  const heading = main.getByRole('heading', { name: 'Before you submit' });
  await expect(hint).toBeVisible();
  const hintBox = await hint.boundingBox();
  expect(hintBox.y + hintBox.height).toBeLessThan((await heading.boundingBox()).y);
  await expect(main.getByRole('link', { name: 'Contact Aspenleaf' })).toHaveAttribute('href', '/contact');
});

test('the puppy process and FAQ guide families to the questionnaire', async ({ page }) => {
  await loadPage(page, '/home/');
  const main = page.getByRole('main');
  await main.getByRole('link', { name: 'How placement works' }).click();
  await expect(main.getByRole('link', { name: 'Start questionnaire' })).toHaveAttribute('href', '/questionnaire');
  await main.getByRole('link', { name: 'Pricing and common questions' }).click();
  const question = main.locator('summary').filter({ hasText: 'How do I join the waiting list?' });
  await question.focus();
  await page.keyboard.press('Enter');
  await main.getByRole('link', { name: 'Start the questionnaire' }).click();
  await expect(main.locator('app-questionnaire')).toBeVisible();
});

test('contact links work and the questionnaire rejects an invalid email', async ({ page }) => {
  await loadPage(page, '/home/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Contact' }).click();
  await expect(page.locator('main a[href^="mailto:"]').first()).toBeVisible();
  await expect(page.locator('main a[href^="tel:"]').first()).toBeVisible();
  await page.locator('main a[href="/questionnaire"]').first().click();
  const email = page.locator('main input[type="email"]');
  await email.fill('invalid');
  await email.blur();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('mat-error').first()).toBeVisible();
});

for (const [path, labels] of [
  ['/our-shelties/', ['Boys', 'Girls']],
  ['/available/', ['Companions', 'Show', 'Adults']],
]) {
  test(`listing tabs show dogs or an empty state on ${path}`, async ({ page }) => {
    await loadPage(page, path);
    for (const name of labels) {
      const tab = page.getByRole('tab', { name, exact: true });
      await tab.click();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      const panel = page.getByRole('tabpanel', { name, exact: true });
      await expect(panel.getByRole('heading').first()).toHaveText(/\S/);
    }
  });
}

test('a listed dog opens its own profile', async ({ page }) => {
  await loadPage(page, '/our-shelties/');
  const card = page.locator('main app-dogs').first();
  if (!(await card.isVisible())) {
    await page.getByRole('tab', { name: 'Girls' }).click();
    await expect(page.getByRole('tabpanel', { name: 'Girls' }).getByRole('heading').first()).toBeVisible();
    test.skip(!(await card.isVisible()), 'No dogs are currently listed on either tab.');
  }
  const name = await card.getByRole('heading').innerText();
  await card.click();
  await expect(page).toHaveURL(/\/detail\/[^/]+$/);
  await expect(page.locator('app-dog-detail').getByRole('heading', { level: 1 })).toHaveText(name);
  const share = page.getByRole('button', { name: 'Share', exact: true });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(share.locator('svg')).toBeVisible();
    await expect(share).toHaveText(width === 390 ? '' : 'Share', { useInnerText: true });
  }
  await page.locator('app-dog-detail').getByRole('link', { name: /Our Shelties/ }).click();
  await expect(page.locator('main app-dogs').first().getByRole('heading')).toHaveText(name);
});

for (const [old, destination] of [
  ['boys', '/our-shelties/'],
  ['girls', '/our-shelties/'],
  ['available', '/available/'],
  ['faq', '/faq/'],
]) {
  test(`legacy /dogs/${old} redirects permanently`, async ({ request, page }) => {
    for (const suffix of ['', '/']) {
      const response = await request.get(`/dogs/${old}${suffix}`, { maxRedirects: 0 });
      expect(response.status()).toBe(301);
      const target = new URL(response.headers().location, response.url());
      expect(target.pathname).toBe(destination);
    }
    if (old === 'girls') {
      await loadPage(page, '/dogs/girls');
      await expect(page.getByRole('tab', { name: 'Girls' })).toHaveAttribute('aria-selected', 'true');
    }
  });
}
