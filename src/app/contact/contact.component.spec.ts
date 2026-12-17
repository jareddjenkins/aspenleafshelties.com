import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ContactComponent } from './contact.component';

describe('ContactComponent', () => {
  it('offers the questionnaire before direct contact methods', () => {
    TestBed.configureTestingModule({
      imports: [ContactComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(ContactComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    const links = Array.from(view.querySelectorAll('a'), (link) =>
      link.getAttribute('href'),
    );
    expect(links[0]).toBe('/questionnaire');
    expect(links.some((link) => link.startsWith('mailto:'))).toBeTrue();
    expect(links.some((link) => link.startsWith('tel:'))).toBeTrue();
  });
});
