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
    fixture.componentRef.setInput('dog', {
      id: 'example',
      cname: 'Scout',
      pedigreeUrl: 'https://example.com/tree',
    });
    fixture.componentRef.setInput('fromAvailable', true);
    fixture.detectChanges();
    expect(view.querySelector('app-pedigree')).toBeNull();
    const link = view.querySelector('h2 a');
    expect(link?.textContent.trim()).toBe('Scout');
    expect(link?.getAttribute('href')).toBe('/detail/example?from=available');
  });

  it('shows a link or image independently while keeping the parent names', () => {
    TestBed.configureTestingModule({
      imports: [DogsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(DogsComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('clickTarget', 'none');
    fixture.componentRef.setInput('dog', {
      sireName: 'Finn',
      pedigreeUrl: 'https://example.com/tree',
    });
    fixture.detectChanges();
    expect(view.querySelector('app-pedigree a')?.getAttribute('href')).toBe(
      'https://example.com/tree',
    );
    expect(view.querySelector('dd')?.textContent.trim()).toBe('Finn');
    fixture.componentRef.setInput('dog', {
      sireName: 'Finn',
      pedigreeImageUrl: 'assets/images/aspenleafshelties.png',
    });
    fixture.detectChanges();
    expect(view.querySelector('app-pedigree img')?.getAttribute('src')).toBe(
      'assets/images/aspenleafshelties.png',
    );
    expect(view.querySelector('app-pedigree a')?.getAttribute('href')).toBe(
      'assets/images/aspenleafshelties.png',
    );
  });
});
