import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { DogsComponent } from './dogs.component';

describe('DogsComponent', () => {
  it('shows a safe pedigree link on the profile and preview only', () => {
    TestBed.configureTestingModule({
      imports: [DogsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogsComponent);
    const view: HTMLElement = fixture.nativeElement;
    const url = 'https://dogs.pedigreeonline.com/example-id/pedigree';
    fixture.componentRef.setInput('dog', { id: 'example', pedigreeUrl: url });
    fixture.detectChanges();
    expect(view.querySelector('a[target="_blank"]')).toBeNull();
    fixture.componentRef.setInput('clickTarget', 'none');
    fixture.detectChanges();
    expect(view.querySelector('a')?.href).toBe(url);
    for (const pedigreeUrl of [
      '',
      'javascript:alert(1)',
      'https://user:password@example.com',
    ]) {
      fixture.componentRef.setInput('dog', { pedigreeUrl });
      fixture.detectChanges();
      expect(view.querySelector('a')).toBeNull();
    }
  });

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
