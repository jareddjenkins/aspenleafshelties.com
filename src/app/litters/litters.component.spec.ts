import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DOGS_ROUTES } from '../dogs/dogs.routes';
import { Litter, LitterStage, newLitter } from './litter';
import { LitterReader } from './litter-reader.service';

describe('Litter pages', () => {
  let litter: Litter;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    litter = {
      ...newLitter('autumn'),
      title: 'Autumn litter',
      sire: { id: '7', name: 'Aspenleaf sire' },
      updates: [
        {
          date: '2026-10-02',
          note: 'The puppies are here.',
          photo: '',
          photoPath: '',
          caption: '',
        },
      ],
    };
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        provideRouter(DOGS_ROUTES),
        {
          provide: LitterReader,
          useValue: {
            list: async () => [litter],
            detail: async (id: string) =>
              id === litter.id ? litter : undefined,
          },
        },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('lists the same profile link in the selected lifecycle stage', async () => {
    for (const stage of ['Upcoming', 'Current', 'Past'] as LitterStage[]) {
      litter.stage = stage;
      await harness.navigateByUrl('/litters?tab=' + stage.toLowerCase());
      const listing = harness.routeNativeElement;
      expect(
        listing.querySelector('[aria-selected="true"]').textContent.trim(),
      ).toBe(stage);
      expect(listing.querySelector('h2 a').getAttribute('href')).toBe(
        '/litters/autumn',
      );
      await harness.navigateByUrl('/litters/autumn');
      expect(harness.routeNativeElement.querySelector('h1').textContent).toBe(
        litter.title,
      );
      expect(harness.routeNativeElement.textContent).toContain(
        'The puppies are here.',
      );
    }
  });

  it('opens the litter gallery on its cover, a shared photo, or a dated update', async () => {
    const update = litter.updates[0];
    litter.updates.push(
      {
        ...update,
        photo: 'park.jpg',
        photoPath: 'litters/autumn/park.webp',
        caption: 'Day at the park',
      },
      {
        ...update,
        photo: 'home.jpg',
        photoPath: 'litters/autumn/home.webp',
        caption: 'At home',
        isCover: true,
      },
    );
    await harness.navigateByUrl('/litters/autumn');
    const page = harness.routeNativeElement;
    expect(page.querySelector('figcaption').textContent).toContain('At home');
    await harness.navigateByUrl('/litters/autumn?photo=park.webp');
    expect(page.querySelector('figcaption').textContent).toContain(
      'Day at the park',
    );
    expect(page.querySelector('.photo-position').textContent).toContain(
      '2 of 2',
    );
    page
      .querySelector<HTMLButtonElement>(
        'button[aria-label="Enlarge photo: At home"]',
      )
      .click();
    harness.detectChanges();
    const viewer = page.querySelector('dialog');
    expect(viewer.open).toBeTrue();
    expect(viewer.innerText).toContain('At home');
    viewer.close();
    const original = Object.getOwnPropertyDescriptor(navigator, 'share');
    const share = jasmine.createSpy('share').and.resolveTo();
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: share,
    });
    try {
      page.querySelector<HTMLButtonElement>('app-detail-share button').click();
      expect(
        new URL(share.calls.mostRecent().args[0].url).searchParams.get('photo'),
      ).toBe('home.webp');
    } finally {
      if (original) Object.defineProperty(navigator, 'share', original);
      else Reflect.deleteProperty(navigator, 'share');
    }
    await harness.navigateByUrl('/litters/autumn?photo=removed');
    expect(page.querySelector('figcaption').textContent).toContain('At home');
  });

  it('shows just the sire and links to his profile when known', async () => {
    await harness.navigateByUrl('/litters/autumn');
    expect(
      harness.routeNativeElement.querySelector('dd a').getAttribute('href'),
    ).toBe('/detail/7');
    expect(harness.routeNativeElement.textContent).not.toContain('Dam');
  });

  it('shows an outside sire by name and handles a missing litter', async () => {
    litter.sire = { id: null, name: 'Visiting sire' };
    await harness.navigateByUrl('/litters/autumn');
    expect(
      harness.routeNativeElement.querySelector('dd').textContent.trim(),
    ).toBe('Visiting sire');
    expect(harness.routeNativeElement.querySelector('dd a')).toBeNull();
    await harness.navigateByUrl('/litters/missing');
    expect(harness.routeNativeElement.querySelector('h1').textContent).toBe(
      'Litter not found',
    );
  });
});
