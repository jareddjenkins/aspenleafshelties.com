import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { DogsComponent } from './dogs.component';

describe('DogsComponent', () => {
  it('preserves the available listing as the profile origin', () => {
    TestBed.configureTestingModule({
      imports: [DogsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogsComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('dog', { id: 'example', cname: 'Scout' });
    fixture.componentRef.setInput('fromAvailable', true);
    fixture.detectChanges();
    const link = view.querySelector('h2 a');
    expect(link?.textContent.trim()).toBe('Scout');
    expect(link?.getAttribute('href')).toBe('/detail/example?from=available');
  });

  it('links a long listing excerpt to the full description and preserves the available return path', () => {
    TestBed.configureTestingModule({
      imports: [DogsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogsComponent);
    const view: HTMLElement = fixture.nativeElement;
    const first = 'Walks in the woods. '.repeat(11).trimEnd();
    const description =
      first + '\n\nEspecially fond of familiar trails near home.';
    fixture.componentRef.setInput('dog', {
      id: 'scout',
      cname: 'Scout',
      comments: description,
    });
    fixture.componentRef.setInput('fromAvailable', true);
    fixture.detectChanges();

    expect(view.innerText).toContain(first + '\n\nEspecially fond of…');
    expect(view.innerText).not.toContain('trails near home.');
    const link = Array.from(view.querySelectorAll('a')).find((a) =>
      a.textContent.includes('Read more about Scout'),
    );
    expect(link?.getAttribute('href')).toBe('/detail/scout?from=available');

    fixture.componentRef.setInput('imageVariant', 'detail');
    fixture.detectChanges();
    expect(view.innerText).toContain(description);
    expect(view.innerText).not.toContain('Read more');
  });

  it('shows a complete short description without a read-more link', () => {
    TestBed.configureTestingModule({
      imports: [DogsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogsComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('dog', {
      id: 'scout',
      cname: 'Scout',
      comments: 'At home.\n\nOut walking.',
    });
    fixture.detectChanges();
    expect(view.innerText).toContain('At home.\n\nOut walking.');
    expect(view.innerText).not.toContain('Read more');
  });

  it('opens on the default photo and switches the larger image and its comment together', () => {
    TestBed.configureTestingModule({
      imports: [DogsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogsComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('dog', {
      id: 'scout',
      cname: 'Scout',
      accomplishments: [],
      photos: [
        {
          id: 'show',
          cardUrl: 'show-card',
          detailUrl: 'show-detail',
          comment: 'At the show',
        },
        {
          id: 'park',
          cardUrl: 'park-card',
          detailUrl: 'park-detail',
          comment: 'In the park',
        },
      ],
    });
    fixture.detectChanges();
    expect(view.querySelector('img')?.getAttribute('src')).toBe('show-card');
    expect(view.querySelector('button')).toBeNull();
    fixture.componentRef.setInput('imageVariant', 'detail');
    fixture.detectChanges();
    expect(view.querySelector('figure img')?.getAttribute('src')).toBe(
      'show-detail',
    );
    expect(view.querySelector('figcaption')?.textContent).toContain(
      'At the show',
    );
    const next = view.querySelector<HTMLButtonElement>(
      'button[aria-label="Show photo 2, In the park"]',
    );
    next.click();
    fixture.detectChanges();
    expect(next.getAttribute('aria-pressed')).toBe('true');
    expect(view.querySelector('figure img')?.getAttribute('src')).toBe(
      'park-detail',
    );
    expect(view.querySelector('figcaption')?.textContent).toContain(
      'In the park',
    );
  });

  it('shares the selected photo by stable ID and falls back to the default if the photo was removed', async () => {
    TestBed.configureTestingModule({
      imports: [DogsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogsComponent);
    const view: HTMLElement = fixture.nativeElement;
    const photos = ['portrait', 'in the park'].map((id) => ({
      id,
      comment: id,
      detailUrl: id + '.jpg',
      cardUrl: id + '.jpg',
    }));
    fixture.componentRef.setInput('imageVariant', 'detail');
    fixture.componentRef.setInput('dog', {
      id: 'scout',
      cname: 'Scout',
      photos,
    });
    fixture.componentRef.setInput('initialPhotoId', 'in the park');
    fixture.detectChanges();
    expect(view.querySelector('figcaption').textContent).toContain(
      'in the park',
    );

    const original = Object.getOwnPropertyDescriptor(navigator, 'share');
    const share = jasmine.createSpy('share').and.resolveTo();
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: share,
    });
    try {
      view.querySelector<HTMLButtonElement>('.share-photo').click();
      await fixture.whenStable();
      const url = new URL(share.calls.mostRecent().args[0].url);
      expect(url.pathname).toBe('/detail/scout');
      expect(url.searchParams.get('photo')).toBe('in the park');
    } finally {
      if (original) Object.defineProperty(navigator, 'share', original);
      else Reflect.deleteProperty(navigator, 'share');
    }
    fixture.componentRef.setInput('dog', {
      id: 'scout',
      cname: 'Scout',
      photos: [photos[0]],
    });
    fixture.detectChanges();
    expect(view.querySelector('figcaption').textContent).toContain('portrait');
  });

  it('swipes between photos while allowing a vertical scroll or a tap on the photo', () => {
    TestBed.configureTestingModule({
      imports: [DogsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogsComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('dog', {
      id: 'scout',
      cname: 'Scout',
      accomplishments: [],
      photos: ['Portrait', 'In the park'].map((comment) => ({
        id: comment,
        cardUrl: comment,
        detailUrl: comment,
        comment,
      })),
    });
    fixture.componentRef.setInput('imageVariant', 'detail');
    fixture.detectChanges();
    const photo = view.querySelector<HTMLButtonElement>(
      'button[aria-haspopup="dialog"]',
    );
    function gesture(endX: number, endY: number) {
      const start = new Touch({
        identifier: 1,
        target: photo,
        clientX: 150,
        clientY: 100,
      });
      const end = new Touch({
        identifier: 1,
        target: photo,
        clientX: endX,
        clientY: endY,
      });
      photo.dispatchEvent(new TouchEvent('touchstart', { touches: [start] }));
      const event = new TouchEvent('touchend', {
        changedTouches: [end],
        cancelable: true,
      });
      photo.dispatchEvent(event);
      fixture.detectChanges();
      return event.defaultPrevented;
    }
    expect(gesture(145, 100)).toBeFalse();
    expect(gesture(70, 220)).toBeFalse();
    expect(view.querySelector('figcaption')?.textContent).toContain('Portrait');
    expect(gesture(50, 105)).toBeTrue();
    expect(view.querySelector('figcaption')?.textContent).toContain(
      'In the park',
    );
    expect(gesture(230, 105)).toBeTrue();
    expect(view.querySelector('figcaption')?.textContent).toContain('Portrait');
  });

  it('opens the selected photo, cycles in either direction and closes the viewer', () => {
    TestBed.configureTestingModule({
      imports: [DogsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogsComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('dog', {
      id: 'scout',
      cname: 'Scout',
      accomplishments: [],
      photos: ['Portrait', 'Show', 'Park'].map((comment) => ({
        id: comment,
        detailUrl: comment + '-full',
        cardUrl: comment + '-small',
        comment,
      })),
    });
    fixture.componentRef.setInput('imageVariant', 'detail');
    fixture.detectChanges();
    const click = (selector: string) => {
      view.querySelector<HTMLButtonElement>(selector).click();
      fixture.detectChanges();
    };
    const expectArrowsBesidePhoto = (container: Element) => {
      const image = container.querySelector('img').getBoundingClientRect();
      const previous = container
        .querySelector('[aria-label="Previous photo"]')
        .getBoundingClientRect();
      const next = container
        .querySelector('[aria-label="Next photo"]')
        .getBoundingClientRect();
      expect(previous.right).toBeLessThanOrEqual(image.left);
      expect(next.left).toBeGreaterThanOrEqual(image.right);
    };
    expectArrowsBesidePhoto(view.querySelector('.profile-photo'));
    expect(view.innerText).toContain('Photo 1 of 3');
    click('.profile-photo > button[aria-label="Previous photo"]');
    expect(view.innerText).toContain('Photo 3 of 3');
    expect(view.querySelector('figcaption')?.textContent).toContain('Park');
    click('.profile-photo > button[aria-label="Next photo"]');
    expect(view.innerText).toContain('Photo 1 of 3');
    click('button[aria-label="Show photo 3, Park"]');
    expect(view.innerText).not.toContain('View photo');
    click('button[aria-label="View photo"]');
    const viewer = view.querySelector('dialog');
    expect(viewer.open).toBeTrue();
    expectArrowsBesidePhoto(viewer);
    expect(viewer.innerText).toContain('Photo 3 of 3');
    click('dialog button[aria-label="Next photo"]');
    expect(viewer.innerText).toContain('Portrait');
    expect(viewer.querySelector('img')?.getAttribute('src')).toBe(
      'Portrait-full',
    );
    click('dialog button[aria-label="Previous photo"]');
    expect(viewer.innerText).toContain('Park');
    click('.viewer-toolbar button');
    expect(viewer.open).toBeFalse();
  });

  it('only shows side navigation for multiple photos', () => {
    TestBed.configureTestingModule({
      imports: [DogsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogsComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('imageVariant', 'detail');
    for (const photos of [
      [],
      [{ id: 'portrait', detailUrl: 'portrait.jpg' }],
    ]) {
      fixture.componentRef.setInput('dog', { id: 'scout', photos });
      fixture.detectChanges();
      view.querySelector<HTMLButtonElement>('.open-photo')?.click();
      fixture.detectChanges();
      expect(
        view.querySelector('button[aria-label="Previous photo"]'),
      ).toBeNull();
      expect(view.querySelector('button[aria-label="Next photo"]')).toBeNull();
    }
  });

  it('preserves line breaks and blank lines in descriptions, photo comments and accomplishment notes', () => {
    TestBed.configureTestingModule({
      imports: [DogsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogsComponent);
    const view: HTMLElement = fixture.nativeElement;
    const description =
      'Scout loves walks.\nEspecially in the woods.\n\nAt home she likes a nap.';
    const comment = 'At the show.\n\nWith her handler.';
    const note = 'First in her class.\n\nJudge’s comments follow.';
    fixture.componentRef.setInput('dog', {
      id: 'scout',
      cname: 'Scout',
      comments: description,
      photos: [{ id: 'show', comment }],
      accomplishments: [{ title: 'First win', date: '', note }],
    });
    fixture.detectChanges();
    expect(view.innerText).toContain(description);

    fixture.componentRef.setInput('imageVariant', 'detail');
    fixture.detectChanges();
    for (const text of [description, comment, note]) {
      expect(view.innerText).toContain(text);
    }
  });

  it('shows accomplishments only in the detail view', () => {
    TestBed.configureTestingModule({
      imports: [DogsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogsComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('dog', {
      id: 'example',
      cname: 'Scout',
      accomplishments: [
        { title: 'First win', date: '2026', note: 'Best of Breed' },
      ],
    });

    fixture.detectChanges();
    expect(view.textContent).not.toContain('First win');

    fixture.componentRef.setInput('imageVariant', 'detail');
    fixture.detectChanges();
    const accomplishment = view.querySelector('.achievement');
    expect(accomplishment?.textContent).toContain('First win');
    expect(accomplishment?.textContent).toContain('2026');
    expect(accomplishment?.textContent).toContain('Best of Breed');
  });
});
