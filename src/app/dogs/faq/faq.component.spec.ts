import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { FaqComponent } from './faq.component';

describe('FaqComponent', () => {
  it('links the waiting list answer directly to the questionnaire', () => {
    TestBed.configureTestingModule({
      imports: [FaqComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(FaqComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    expect(view.querySelector('details a')?.getAttribute('href')).toBe(
      '/questionnaire',
    );
  });
});
