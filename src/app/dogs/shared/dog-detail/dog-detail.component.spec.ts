import { Clipboard } from '@angular/cdk/clipboard';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';

import { DogDetailComponent } from './dog-detail.component';

describe('DogDetailComponent', () => {
  it('returns to the girls tab for a female dog', () => {
    TestBed.configureTestingModule({
      imports: [DogDetailComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogDetailComponent);
    const view: HTMLElement = fixture.nativeElement;
    TestBed.inject(ActivatedRoute).snapshot.data = {
      dog: { gender: false, cname: 'Scout' },
    };
    fixture.detectChanges();
    expect(view.querySelector('a')?.getAttribute('href')).toBe(
      '/our-shelties?tab=girls',
    );
  });

  it('links a dog of unknown gender back to Our Shelties', () => {
    TestBed.configureTestingModule({
      imports: [DogDetailComponent],
      providers: [provideRouter([])],
    });
    TestBed.inject(ActivatedRoute).snapshot.data = {
      dog: { gender: null, cname: 'Scout' },
    };
    const fixture = TestBed.createComponent(DogDetailComponent);
    fixture.detectChanges();
    const link = fixture.nativeElement.querySelector('a');
    expect(link.getAttribute('href')).toBe('/our-shelties');
    expect(link.textContent.trim()).toBe('← Our Shelties');
  });

  it('shares the current photo from the page header after closing the viewer', async () => {
    TestBed.configureTestingModule({
      imports: [DogDetailComponent],
      providers: [provideRouter([])],
    });
    TestBed.inject(ActivatedRoute).snapshot.data = {
      dog: {
        id: 'scout',
        cname: 'Scout',
        photos: ['portrait', 'park'].map((id) => ({
          id,
          cardUrl: id + '.jpg',
          detailUrl: id + '.jpg',
          comment: id,
        })),
      },
    };
    const fixture = TestBed.createComponent(DogDetailComponent);
    fixture.detectChanges();
    const view: HTMLElement = fixture.nativeElement;
    const click = (selector: string) => {
      view.querySelector<HTMLButtonElement>(selector).click();
      fixture.detectChanges();
    };
    click('button[aria-label="View photo"]');
    click('dialog button[aria-label="Next photo"]');
    click('dialog .viewer-toolbar button');
    const copy = spyOn(TestBed.inject(Clipboard), 'copy').and.returnValue(true);
    click('app-detail-share button');
    await fixture.whenStable();
    const [url] = copy.calls.mostRecent().args;
    expect(new URL(url).searchParams.get('photo')).toBe('park');
    expect(view.querySelector('app-photo-gallery').textContent).not.toContain(
      'Share',
    );
  });
});
