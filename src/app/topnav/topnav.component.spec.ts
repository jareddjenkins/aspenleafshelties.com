import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { TopnavComponent } from './topnav.component';

describe('TopnavComponent', () => {
  it('closes the mobile menu on Escape', () => {
    TestBed.configureTestingModule({
      imports: [TopnavComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(TopnavComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    const toggle = view.querySelector('button');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });
});
