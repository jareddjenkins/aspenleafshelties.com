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
});
