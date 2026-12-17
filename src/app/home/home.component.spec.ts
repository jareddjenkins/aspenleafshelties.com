import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  it('leads with available dogs and links to the puppy process', () => {
    TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(HomeComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    const links = Array.from(view.querySelectorAll('.page-actions a'));
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/available',
      '/getting-a-sheltie',
    ]);
  });
});
