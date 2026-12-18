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
});
