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

  it('opens a photo by stable ID and falls back to the default if it was removed', () => {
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

    fixture.componentRef.setInput('dog', {
      id: 'scout',
      cname: 'Scout',
      photos: [photos[0]],
    });
    fixture.detectChanges();
    expect(view.querySelector('figcaption').textContent).toContain('portrait');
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

  it('links to the saved OFA record on the detail page only', () => {
    TestBed.configureTestingModule({
      imports: [DogsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogsComponent);
    const view: HTMLElement = fixture.nativeElement;
    const ofaUrl = 'https://ofa.org/advanced-search/?appnum=2';
    const dog = { id: 'scout', cname: 'Scout' };
    fixture.componentRef.setInput('dog', { ...dog, ofaUrl });
    fixture.detectChanges();
    expect(view.textContent).not.toContain('View OFA health record');

    fixture.componentRef.setInput('imageVariant', 'detail');
    fixture.detectChanges();
    const link = view.querySelector('a');
    expect(link?.textContent.trim()).toBe('View OFA health record');
    expect(link?.getAttribute('href')).toBe(ofaUrl);

    fixture.componentRef.setInput('dog', dog);
    fixture.detectChanges();
    expect(view.textContent).not.toContain('View OFA health record');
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
