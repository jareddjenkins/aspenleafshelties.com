import { TestBed } from '@angular/core/testing';

import { AboutComponent } from './about.component';

describe('AboutComponent', () => {
  it('provides a single page heading and descriptions for its photos', () => {
    TestBed.configureTestingModule({
      imports: [AboutComponent],
    });
    const fixture = TestBed.createComponent(AboutComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    expect(view.querySelectorAll('h1').length).toBe(1);
    const photos = Array.from(view.querySelectorAll('img'));
    expect(photos.length).toBeGreaterThan(0);
    expect(photos.every((photo) => photo.alt.trim().length > 0)).toBeTrue();
  });
});
